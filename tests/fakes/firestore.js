// Memóriában futó Firestore utánzat a felhő szinkron tesztjeihez.
// Csak azt tudja, amit a cloud-store.js / firebase-sync.js használ: doc, getDoc, writeBatch, runTransaction,
// onSnapshot, serverTimestamp. V13.178: net.offline = true: minden kérés elbukik, a figyelők hallgatnak (a visszatéréskor
// az akkori állapotot kapják meg); net.gate: egy ígéret, amíg nem teljesül, a feltöltés vár (lassú hálózat). A visszaolvasott objektumok kulcssorrendjét szándékosan
// megfordítja (a valódi Firestore sem őrzi meg), és 1 MiB fölötti dokumentumot elutasít.

const clone = v => JSON.parse(JSON.stringify(v));
const reverseKeys = v => {
  if (Array.isArray(v)) return v.map(reverseKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).reverse().map(k => [k, reverseKeys(v[k])]));
  return v;
};

export function createFakeFirestore() {
  const docs = new Map();      // path → data
  const listeners = new Map(); // path → Set(cb)
  const stats = { reads: 0, writes: 0, commits: 0, byDoc: {} }; // byDoc: írások dokumentumonként
  const net = { offline: false, gate: null, denied: null }; // denied: (útvonal) => igaz, ha arra a dokumentumra minden kérés elbukik
  const online = () => { if (net.offline) throw new Error('Failed to get document because the client is offline.'); };
  const allowed = path => { if (net.denied?.(path)) throw Object.assign(new Error(`Missing or insufficient permissions: ${path}`), { code: 'permission-denied' }); };
  const tell = path => { if (!net.offline) (listeners.get(path) || []).forEach(cb => cb(snapOf(path))); };

  const snapOf = path => ({
    exists: () => docs.has(path),
    data: () => (docs.has(path) ? reverseKeys(clone(docs.get(path))) : undefined),
    metadata: { hasPendingWrites: false }
  });

  const fs = {
    doc: (_db, ...segments) => segments.join('/'),
    serverTimestamp: () => ({ __serverTimestamp: true }),
    async getDoc(path) { online(); allowed(path); stats.reads++; return snapOf(path); },
    writeBatch() {
      const ops = [];
      return {
        set(path, data) { ops.push([path, clone(data)]); },
        async commit() {
          if (net.gate) await net.gate;
          online();
          for (const [path, data] of ops) {
            allowed(path);
            if (JSON.stringify(data).length > 1024 * 1024) throw new Error(`Dokumentum túl nagy: ${path}`);
          }
          ops.forEach(([path, data]) => docs.set(path, data));
          stats.writes += ops.length; stats.commits++;
          ops.forEach(([path]) => { const id = path.split('/').at(-1); stats.byDoc[id] = (stats.byDoc[id] || 0) + 1; });
          await Promise.resolve();
          ops.forEach(([path]) => tell(path));
        }
      };
    },
    // Mint a valódi: a függvény előbb olvas, utána ír; ha közben más írta az olvasott dokumentumot, elölről fut
    async runTransaction(db, fn) {
      for (let attempt = 0; attempt < 5; attempt++) {
        online();
        const seen = new Map();
        const batch = fs.writeBatch(db);
        const result = await fn({
          async get(path) { online(); allowed(path); stats.reads++; seen.set(path, JSON.stringify(docs.get(path))); return snapOf(path); },
          set(path, data) { batch.set(path, data); return this; }
        });
        if (net.gate) await net.gate;
        online();
        if ([...seen].some(([path, was]) => JSON.stringify(docs.get(path)) !== was)) continue;
        await batch.commit();
        return result;
      }
      throw new Error('A tranzakció nem sikerült');
    },
    onSnapshot(path, cb) {
      if (!listeners.has(path)) listeners.set(path, new Set());
      listeners.get(path).add(cb);
      if (docs.has(path)) Promise.resolve().then(() => cb(snapOf(path)));
      return () => listeners.get(path).delete(cb);
    }
  };
  const setOffline = v => { net.offline = v; if (!v) [...listeners.keys()].forEach(path => { if (docs.has(path)) tell(path); }); };
  return { fs, db: {}, docs, stats, net, setOffline, put: (path, data) => docs.set(path, clone(data)) };
}
