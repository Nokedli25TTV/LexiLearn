// Memóriabeli felhő a böngészős próbákhoz (V13.178): a Firebase SDK három fájlja helyett egy kis csonk, amely a Firestore
// dokumentumait a próba folyamatában tartja. Így egy valódi lap, két ablak vagy egy újranyitott lap ugyanazt a „felhőt”
// látja, valódi hálózat és fiók nélkül. A tranzakció úgy viselkedik, mint a valódi: ha az olvasott dokumentumot közben
// más írta, elölről fut. cloud.offline = true: minden kérés elbukik. cloud.block: a feltöltések nem jutnak el (a lap
// bezárása a feltöltés előtt). cloud.away: azok a böngészőprofilok (ctx), amelyek épp nem érik el a felhőt, miközben a többi igen.
// Fiókok: a bejelentkezés a profil localStorage-ában él (proba_auth), minden ablak látja, és újratöltés után is megvan, mint
// a valódi SDK-nál. A Google-ablak helyett a window.__nextUser lép be
// (akit a felhasználó a fiókválasztóban kiválaszt). proba_google: az egyetlen fiók, amely a böngészőben a Google-nál be van
// jelentkezve; ha az app nem kéri a fiókválasztót, a valódihoz hasonlóan kérdés nélkül ez lép be. Más fiók mappáját (users/<uid>/) a csonk elutasítja,
// ahogy a valódi szabályok; ezeket a cloud.denied számolja. A dev/registry csak a cloud.devs fiókjainak nyitott (a valódi szabályt az
// emulátoros próba nézi: tools/rules-check.mjs). cloud.dbOffline: csak az adatbázis nem érhető el.
const URL_BASE = 'https://firestore.googleapis.com/lexi-proba/';
const SDK = {
  'firebase-app.js': 'export const initializeApp = options => ({ options });',
  'firebase-auth.js': `const KEY = 'proba_auth', cbs = [];
    const read = () => { const v = localStorage.getItem(KEY); return v === null ? { uid: 'proba', email: 'proba@example.com' } : JSON.parse(v); };
    let user = read();
    const auth = window.__auth = { get currentUser() { return user; } };
    // Az értesítés még ugyanabban a lépésben megy ki, mint a fiók váltása: a kettő közé így nem eshet a régi fiók figyelőjének lekérdezése.
    // Amelyik figyelőt az app nem állítja le, annak a következő kérését a cloud.denied továbbra is számolja.
    const set = next => { user = next; cbs.forEach(cb => queueMicrotask(() => cb(user))); };
    window.addEventListener('storage', e => { if (e.key === KEY) set(read()); });
    export const getAuth = () => auth; export class GoogleAuthProvider { params = {}; setCustomParameters(p) { this.params = p; return this; } }
    export async function signInWithPopup(a, provider) { const only = JSON.parse(localStorage.getItem('proba_google') || 'null'), next = only && provider?.params?.prompt !== 'select_account' ? only : window.__nextUser; if (!next) throw new Error('próba'); localStorage.setItem(KEY, JSON.stringify(next)); set(next); return { user: next }; }
    export async function signOut() { localStorage.setItem(KEY, 'null'); set(null); }
    export function onAuthStateChanged(a, cb) { cbs.push(cb); setTimeout(() => cb(user), 0); return () => {}; }`,
  // A writeBatch-et az app már nem használja: a V13.177-es kód is lefuttatható vele (összehasonlításhoz)
  'firebase-firestore.js': `
    const call = async (op, body) => { const r = await fetch('${URL_BASE}' + op, { method: 'POST', body: JSON.stringify({ ...body, uid: window.__auth?.currentUser?.uid || '' }) }); if (!r.ok) throw Object.assign(new Error(r.status === 403 ? 'Missing or insufficient permissions' : 'client is offline'), { code: r.status === 403 ? 'permission-denied' : 'unavailable' }); return r.json(); };
    const snap = x => ({ exists: () => !!x.data, data: () => x.data, metadata: { hasPendingWrites: false } });
    export const getFirestore = () => ({}); export const doc = (db, ...p) => p.join('/'); export const serverTimestamp = () => 0;
    export const getDoc = async p => snap(await call('get', { p })); export const getDocFromServer = getDoc;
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
    docs, away: new Set(), devs: new Set(), offline: false, dbOffline: false, block: false, commits: 0, denied: 0,
    of: uid => [...docs].filter(([p]) => p.startsWith(`users/${uid}/`)).map(([, x]) => x.data),
    word: (lang, id, uid = 'proba') => { for (const data of cloud.of(uid)) { const w = data.lang === lang && data.kind === 'words' && data.words.find(x => x.id === id); if (w) return w; } return null; },
    stats: (lang, uid = 'proba') => cloud.of(uid).find(x => x.lang === lang && x.kind === 'meta')?.stats.globalStats || null,
    async attach(ctx) {
      for (const [file, body] of Object.entries(SDK)) {
        await ctx.route(url => url.href.includes('gstatic.com/firebasejs') && url.pathname.endsWith('/' + file), route => (cloud.offline || cloud.away.has(ctx)
          ? route.abort('internetdisconnected')
          : route.fulfill({ body, contentType: 'text/javascript; charset=utf-8', headers: { 'access-control-allow-origin': '*' } })));
      }
      await ctx.route(url => url.href.startsWith(URL_BASE), route => {
        const op = route.request().url().slice(URL_BASE.length);
        if (cloud.offline || cloud.away.has(ctx) || cloud.dbOffline || (cloud.block && op === 'commit')) return route.abort('internetdisconnected');
        const body = JSON.parse(route.request().postData());
        const reply = json => route.fulfill({ body: JSON.stringify(json), contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } });
        const paths = op === 'get' ? [body.p] : [...body.reads, ...body.writes].map(x => x[0]);
        if (paths.some(p => !p.startsWith(`users/${body.uid}/`) && !(p === 'dev/registry' && cloud.devs.has(body.uid)))) { cloud.denied++; return route.fulfill({ status: 403, body: '{}', headers: { 'access-control-allow-origin': '*' } }); }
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
