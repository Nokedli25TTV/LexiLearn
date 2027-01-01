// LexiLearn – core/store-check.js
// HB-04: a mentett haladás tárolójának ellenőrzése, mielőtt az app bármit olvasna vagy írna. Ha a tároló nem használható, az
// app nem indulhat el: az üresnek látszó haladás félrevezető, és a mentések vagy a szinkron rossz állapotot vinnének tovább.
//
// A localForage könyvtár a tárolóból jön (vendor/). Ha az IndexedDB megnyitása hibázik, a könyvtár szó nélkül a localStorage-ra
// vált, ahol a tanuló haladása nincs meg: ez itt hiba. Kivétel az a böngésző, amelyikben egyáltalán nincs IndexedDB: ott
// a haladás mindig is a tartalék tárban volt.
//
// Import nélküli modul, mert a recover.html is ezt használja.

// reason: 'library' (a könyvtár nem töltődött le), 'database' (a tár nem nyílik meg), 'read' (egy adat nem olvasható)
class StoreError extends Error {
  constructor(reason, message, cause) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'StoreError';
    this.reason = reason;
  }
}

async function openStore() {
  const lf = globalThis.localforage;
  if (typeof lf?.getItem !== 'function') throw new StoreError('library', 'A tárolást végző könyvtár nem töltődött be');
  try { await lf.ready(); } catch (err) { throw new StoreError('database', 'Egyetlen tároló sem nyitható meg', err); }
  if (lf.driver() !== lf.INDEXEDDB && lf.supports(lf.INDEXEDDB)) throw new StoreError('database', `Az IndexedDB nem nyílt meg (helyette: ${lf.driver()})`);
}

// Egy olvasás vagy átalakítás, amelynek a hibája azt jelenti, hogy a mentett haladás most nem ismert
async function reading(run) {
  try { return await run(); } catch (err) { throw err instanceof StoreError ? err : new StoreError('read', 'A mentett haladás beolvasása nem sikerült', err); }
}

const isRecord = v => !!v && typeof v === 'object' && !Array.isArray(v);
// Az adat alakja: ami hiányzik, az nem hiba (új tanuló, új nyelv); ami megvan, de nem olvasható ki belőle a haladás, az igen
function checkShape({ words, stats, playlists }, modes) {
  const fits = (data, ofMode) => data == null || (isRecord(data) && modes.every(mode => data[mode] == null || ofMode(data[mode])));
  const bad = [['words', words, Array.isArray], ['stats', stats, isRecord], ['playlists', playlists, Array.isArray]].filter(([, data, ofMode]) => !fits(data, ofMode));
  if (bad.length) throw new StoreError('read', `Sérült adat a tárban: ${bad.map(([name]) => name).join(', ')}`);
}

export { StoreError, checkShape, openStore, reading };
