// Memóriabeli felhő a böngészős próbákhoz (V13.178): a Firebase SDK három fájlja helyett egy kis csonk, amely a Firestore
// dokumentumait a próba folyamatában tartja. Így egy valódi lap, két ablak vagy egy újranyitott lap ugyanazt a „felhőt”
// látja, valódi hálózat és fiók nélkül. A tranzakció úgy viselkedik, mint a valódi: ha az olvasott dokumentumot közben
// más írta, elölről fut. cloud.offline = true: minden kérés elbukik. cloud.block: a feltöltések nem jutnak el (a lap
// bezárása a feltöltés előtt).
const URL_BASE = 'https://firestore.googleapis.com/lexi-proba/';
const SDK = {
  'firebase-app.js': 'export const initializeApp = options => ({ options });',
  'firebase-auth.js': `export const getAuth = () => ({}); export class GoogleAuthProvider {}
    export async function signInWithPopup() { throw new Error('próba'); } export async function signOut() {}
    export function onAuthStateChanged(auth, cb) { setTimeout(() => cb({ uid: 'proba', email: 'proba@example.com' }), 0); return () => {}; }`,
  // A writeBatch-et az app már nem használja: a V13.177-es kód is lefuttatható vele (összehasonlításhoz)
  'firebase-firestore.js': `
    const call = async (op, body) => { const r = await fetch('${URL_BASE}' + op, { method: 'POST', body: JSON.stringify(body) }); if (!r.ok) throw new Error('client is offline'); return r.json(); };
    const snap = x => ({ exists: () => !!x.data, data: () => x.data, metadata: { hasPendingWrites: false } });
    export const getFirestore = () => ({}); export const doc = (db, ...p) => p.join('/'); export const serverTimestamp = () => 0;
    export const getDoc = async p => snap(await call('get', { p }));
    export async function runTransaction(db, fn) {
      for (let i = 0; i < 5; i++) {
        const reads = [], writes = [];
        const out = await fn({ async get(p) { const x = await call('get', { p }); reads.push([p, x.rev]); return snap(x); }, set(p, d) { writes.push([p, d]); return this; } });
        if (!writes.length || (await call('commit', { reads, writes })).ok) return out;
      }
      throw new Error('tranzakció');
    }
    export function writeBatch() { const writes = []; return { set(p, d) { writes.push([p, d]); return this; }, commit: () => call('commit', { reads: [], writes }) }; }
    export function onSnapshot(p, cb) {
      let last = -1;
      const t = setInterval(async () => { try { const x = await call('get', { p }); if (x.rev !== last) { last = x.rev; cb(snap(x)); } } catch (e) { /* offline: hallgat */ } }, 400);
      return () => clearInterval(t);
    }`
};

export function createCloud() {
  const docs = new Map(); // út → { rev, data }
  const get = p => docs.get(p) || { rev: 0, data: null };
  const cloud = {
    docs, offline: false, block: false, commits: 0,
    word: (lang, id) => { for (const { data } of docs.values()) { const w = data.lang === lang && data.kind === 'words' && data.words.find(x => x.id === id); if (w) return w; } return null; },
    stats: lang => [...docs.values()].find(x => x.data.lang === lang && x.data.kind === 'meta')?.data.stats.globalStats || null,
    async attach(ctx) {
      for (const [file, body] of Object.entries(SDK)) {
        await ctx.route(url => url.href.includes('gstatic.com/firebasejs') && url.pathname.endsWith('/' + file), route => (cloud.offline
          ? route.abort('internetdisconnected')
          : route.fulfill({ body, contentType: 'text/javascript; charset=utf-8', headers: { 'access-control-allow-origin': '*' } })));
      }
      await ctx.route(url => url.href.startsWith(URL_BASE), route => {
        const op = route.request().url().slice(URL_BASE.length);
        if (cloud.offline || (cloud.block && op === 'commit')) return route.abort('internetdisconnected');
        const body = JSON.parse(route.request().postData());
        const reply = json => route.fulfill({ body: JSON.stringify(json), contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } });
        if (op === 'get') return reply(get(body.p));
        if (body.reads.some(([p, rev]) => get(p).rev !== rev)) return reply({ ok: false });
        body.writes.forEach(([p, data]) => docs.set(p, { rev: get(p).rev + 1, data }));
        cloud.commits++;
        return reply({ ok: true });
      });
    }
  };
  return cloud;
}
