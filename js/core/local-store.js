// LexiLearn – core/local-store.js
// V13.178: a haladás (szavak, statisztika, listák) mentése úgy, hogy két megnyitott ablak ne írja felül egymást.
//
// Minden mentés egy jelet is ír (lexi_rev: { words, stats, playlists }). Mentés előtt az ablak megnézi a jelet: ha nem az,
// amit utoljára látott, közben egy másik ablak mentett. Ilyenkor előbb beolvassa a tárat, háromutasan összefésüli a saját
// állapotával (core/merge.js; az alap az, amit ez az ablak utoljára a tárban látott), és csak utána ír. A jel az adat
// előtt íródik: ha a mentés félbeszakad, a következő összefésül, ami változatlan tárnál nem módosít semmit.
//
// Gyors bezárás: a mentés aszinkron. Ha az oldal elrejtésekor vagy bezárásakor még tart, a nem mentett haladás azonnal
// (szinkron) a localStorage-ba kerül (lexi_unsaved:<ablak>), és a következő betöltés összefésüli a tárral.
//
// _cloud a mentett objektumokban: hányadik felhő-összefésülést tartalmazza az állapot (firebase-sync.js). Azért van az
// adattal egy objektumban, hogy egy félbeszakadt mentés után is egyértelmű legyen, mi a közös alap a felhővel.
//
// Minden adatcsoportnak (core/modes.js: DATA_GROUPS) saját tára van: saját kulcsok, saját jelek, saját zár (createLocalStore,
// stores). A fenti kulcsnevek az angol, japán, kandzsi és radikál mód közös csoportjáéi (coreStore).
import { DATA_GROUPS } from './modes.js';
import { appData } from './state.js';
import { finder, FLAGS, isBlankWord, isBuiltIn, mergeIntoAppData, mergeStats, mergeWords, stableStringify } from './merge.js';
import { currentSlot, slotKey, slotKeyOf } from './profile.js';

const KINDS = ['words', 'stats', 'playlists'];
const LOCK_WAIT_MS = 3000;
const WRITE_HOLD_MS = 500; // a zár ennyit vár egy írásra; ami tovább tart, sorban az IndexedDB-ben fejeződik be, és nem tartja fel a következőt
// Nem Math.random: a mentés ne befolyásolja a körök (a tesztekben rögzített) véletlen sorrendjét
const uid = () => Date.now().toString(36) + '-' + [...crypto.getRandomValues(new Uint32Array(2))].map(n => n.toString(36)).join('');
const COUNTED = ['words', 'stats'];

/* ── Zár: egyszerre egy ablak ír ─────────────────────────── */
const chains = new Map();
function chained(name, fn) {
  const run = (chains.get(name) || Promise.resolve()).then(fn);
  chains.set(name, run.catch(() => {}));
  return run;
}
// Web Locks, ahol van (minden mai böngésző); nélküle csak ez az ablak sorosít. Ha a zár waitMs-ig nem szabadul fel (egy
// befagyasztott háttérablak tarthatja), force: mégis lefut (a helyi mentés nem maradhat el), egyébként null.
async function withLock(name, fn, { waitMs = LOCK_WAIT_MS, force = true } = {}) {
  const locks = typeof navigator !== 'undefined' && navigator.locks;
  if (!locks?.request || typeof AbortController !== 'function') return chained(name, fn);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), waitMs);
  let started = false;
  try {
    return await locks.request(name, { signal: ctl.signal }, () => { started = true; clearTimeout(timer); return fn(); });
  } catch (err) {
    if (started) throw err;
    return force ? chained(name, fn) : null;
  } finally { clearTimeout(timer); }
}

/* ── Közös segédek ───────────────────────────────────────── */
const wordState = w => (isBuiltIn(w) ? { id: w.id, en: w.en, source: w.source, stats: w.stats, bookmarked: !!w.bookmarked, lessonFocus: !!w.lessonFocus } : w);
const withoutMark = data => { if (!data || typeof data !== 'object') return data; const rest = { ...data }; ['_cloud', '_fresh', '_adopted', '_guest'].forEach(k => delete rest[k]); return rest; };
const dropKeys = keys => keys.forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* nincs localStorage */ } });

/* ══════════════════════════════════════════════════════
   EGY ADATCSOPORT TÁRA
   group: a DATA_GROUPS egy eleme. Két csoport tára semmin sem osztozik: az egyik mentése, olvasása, törlése vagy
   összefésülése a másik kulcsaihoz, jeleihez és módjaihoz nem nyúl.
══════════════════════════════════════════════════════ */
function createLocalStore(group) {
  const { modes, keys: KEY, lock, keepUnknown = false } = group;
  // Fiókonként külön kulcsok (profile.js): mindig slotKey-jel
  const DATA_KEY = { words: KEY.words, stats: KEY.stats, playlists: KEY.playlists };
  const unsavedPrefix = (of = currentSlot()) => slotKeyOf(KEY.unsaved, of) + ':';
  let winId = '';

  const seen = { words: '', stats: '', playlists: '' };      // a tár jele, ahogy ez az ablak utoljára látta
  const base = { words: null, stats: null, playlists: null }; // a tár akkori tartalma, tömören, JSON-ban
  const marks = { words: 0, stats: 0, playlists: 0 };        // _cloud
  // A szavak és a statisztika két további jele. Részenként külön, az adattal egy objektumban mentve, így egy félbeszakadás
  // után is hozzá tartoznak (a két rész közül az egyik a tárban lehet, amikor a másik még nem):
  // _fresh: a fiók ezen az eszközön még nem találkozott a felhőjével, tehát a helyi haladás külön szerzett: az első
  //   összefésüléskor a számlálók összeadódnak. _adopted: a már beleszámított vendég átvétel azonosítója.
  const fresh = { words: false, stats: false }, adopted = { words: '', stats: '' };
  // _guest: a vendégként adott, a fiókba átvett csillagok és zászlók ({ mód: { szó: [mező] } }), amíg a fiók először nem találkozik
  // a felhőjével: ott ezeknél a helyi állapot dönt (keepGuestFlags). null: nem volt átvétel. A szavakkal együtt mentődik.
  let guestFlags = null;
  const issued = new Map();                                  // saját, még vissza nem igazolt mentések: jel → { seq, rész: tömör tartalom }
  const unsaved = new Set();                                 // kért, de még be nem fejezett mentések
  let onExternalChange = () => {};

  /* ── A tár tömör képe (az összefésülés alapja) ───────────── */
  function compact(kind, data) {
    const out = {};
    modes.forEach(lang => {
      const d = data?.[lang];
      if (d) out[lang] = kind === 'words' ? d.filter(w => !isBuiltIn(w) || !isBlankWord(w)).map(wordState) : d;
    });
    return JSON.stringify(out);
  }

  function snapshotOf(kind) {
    const out = marks[kind] ? { _cloud: marks[kind] } : {};
    if (fresh[kind]) out._fresh = true;
    if (adopted[kind]) out._adopted = adopted[kind];
    if (kind === 'words' && guestFlags) out._guest = guestFlags;
    modes.forEach(lang => {
      out[lang] = kind === 'words' ? appData[lang].words
        : kind === 'playlists' ? appData[lang].playlists
        : { globalStats: appData[lang].globalStats, dailyQuests: appData[lang].dailyQuests };
    });
    return out;
  }

  const readRev = async () => (await localforage.getItem(slotKey(KEY.rev))) || {};

  /* ── Olvasás: egy másik ablak mentésének beolvasása ──────── */
  async function pullKinds(kinds, rev) {
    const data = await Promise.all(kinds.map(k => localforage.getItem(slotKey(DATA_KEY[k]))));
    let changed = false;
    kinds.forEach((k, i) => {
      seen[k] = rev[k] || '';
      if (!data[i]) return;
      const next = compact(k, data[i]); // az összefésülés előtt: az átvett objektumokat az app később módosítja
      if (mergeIntoAppData(appData, { [k]: data[i] }, base[k] && { [k]: JSON.parse(base[k]) }, { langs: modes, keepUnknown })) changed = true;
      base[k] = next;
      marks[k] = Math.max(marks[k], data[i]._cloud || 0);
      if (COUNTED.includes(k)) { fresh[k] = !marks[k] && (fresh[k] || !!data[i]._fresh); adopted[k] = data[i]._adopted || adopted[k]; }
      if (k === 'words') guestFlags = marks[k] ? null : data[i]._guest || guestFlags;
    });
    return changed;
  }

  async function pullStale() {
    const rev = await readRev();
    // Egy saját írás, amelynek a visszaigazolása késik: nem másik ablak, az alap az, amit akkor kiírtunk
    KINDS.forEach(k => { const own = rev[k] !== seen[k] && issued.get(rev[k])?.[k]; if (own) { seen[k] = rev[k]; base[k] = own; } });
    const stale = KINDS.filter(k => (rev[k] || '') !== seen[k]);
    if (!stale.length) return { rev, changed: false };
    const changed = await pullKinds(stale, rev);
    if (changed) onExternalChange();
    return { rev, changed };
  }

  // Friss-e ez az ablak: ha közben egy másik mentett, beolvassa. Igaz, ha változott valami.
  function refreshLocal() {
    return withLock(lock, async () => (await pullStale()).changed).catch(err => { console.warn('[LexiLearn] Beolvasási hiba:', err); return false; });
  }

  /* ── Mentés ──────────────────────────────────────────────── */
  let queued = null;
  let writeSeq = 0;

  // A kért részek mentése. Az egyszerre kért mentések egy körben mennek; az ígéret akkor teljesül, amikor a tárban vannak.
  function saveLocal(...kinds) {
    kinds.forEach(k => unsaved.add(k));
    if (!queued) {
      const job = { kinds: new Set() };
      let landing = null;
      job.promise = withLock(lock, async () => {
        queued = null;
        landing = (await flush([...job.kinds])).landed;
        await Promise.race([landing.catch(() => {}), new Promise(ok => setTimeout(ok, WRITE_HOLD_MS))]);
      }).then(() => landing)
        .catch(err => { if (queued === job) queued = null; console.warn('[LexiLearn] Mentési hiba:', err); return false; });
      queued = job;
    }
    kinds.forEach(k => queued.kinds.add(k));
    return queued.promise;
  }

  // Kiadja az írásokat; a landed ígéret akkor teljesül, ha a tárban vannak (objektumban, hogy a hívó a kiadásra várjon, ne erre)
  async function flush(kinds) {
    const { rev } = await pullStale();
    const token = uid();
    const next = { ...rev };
    kinds.forEach(k => { next[k] = token; });
    const data = kinds.map(snapshotOf);
    issued.set(token, { seq: ++writeSeq, ...Object.fromEntries(kinds.map((k, i) => [k, compact(k, data[i])])) });
    if (issued.size > 5) issued.delete(issued.keys().next().value); // beragadt írások: ne gyűljenek a memóriában
    kinds.forEach(k => unsaved.delete(k)); // ami ezután változik, új mentést kér
    // Egyszerre kiadva: az IndexedDB a kiadás sorrendjében írja (előbb a jel), és egy bezárás már nem szakítja szét
    const writes = Promise.allSettled([localforage.setItem(slotKey(KEY.rev), next), ...kinds.map((k, i) => localforage.setItem(slotKey(DATA_KEY[k]), data[i]))]);
    return { landed: writes.then(([mark, ...parts]) => {
      const lost = kinds.filter((k, i) => parts[i].status === 'rejected');
      confirm(token, lost);
      announce();
      const failed = [mark, ...parts].find(x => x.status === 'rejected');
      if (!failed) return true;
      (lost.length ? lost : kinds).forEach(k => unsaved.add(k));
      throw failed.reason;
    }) };
  }

  // A visszaigazolt írás az új alap; ha közben egy későbbi is beért, az az érvényes. Részenként: ha csak az egyik rész ért
  // be, az is a mi írásunk, nem egy másik ablaké, különben a következő mentés még egyszer hozzáadná a számait.
  const confirmedSeq = { words: 0, stats: 0, playlists: 0 };
  function confirm(token, lost = []) {
    const { seq, ...own } = issued.get(token) || {};
    Object.keys(own).forEach(k => {
      if (seq < confirmedSeq[k]) return;
      if (lost.includes(k)) {
        if (seen[k] === token) { seen[k] = ''; base[k] = null; } // közben beértnek vettük: nem tudni, mi van a tárban
        return;
      }
      confirmedSeq[k] = seq;
      seen[k] = token;
      base[k] = own[k];
    });
    issued.delete(token);
  }

  /* ── Gyors bezárás ───────────────────────────────────────── */
  let inFlight = 0;
  const trackedSave = (...kinds) => { inFlight++; return saveLocal(...kinds).finally(() => { inFlight--; if (!inFlight && !unsaved.size) dropOwnUnsaved(); }); };

  function dropOwnUnsaved() {
    try { if (winId) localStorage.removeItem(unsavedPrefix() + winId); } catch (e) { /* nincs localStorage */ }
  }

  // Az oldal elrejtésekor: ha van be nem fejezett mentés, a tárhoz képest megváltozott szavak és a statisztika
  function keepUnsaved() {
    if (!inFlight && !unsaved.size) return false;
    try {
      const was = new Map();
      Object.values(JSON.parse(base.words || '{}')).forEach(list => list.forEach(w => was.set(w.id, stableStringify(w))));
      const words = {};
      modes.forEach(lang => {
        const list = appData[lang].words.filter(w => (was.has(w.id) || !isBuiltIn(w) || !isBlankWord(w)) && was.get(w.id) !== stableStringify(wordState(w)));
        if (list.length) words[lang] = list.map(wordState);
      });
      winId = winId || uid();
      localStorage.setItem(unsavedPrefix() + winId, JSON.stringify({ seen: { ...seen }, marks: { ...marks }, fresh: { ...fresh }, adopted: { ...adopted }, guest: guestFlags, words, stats: snapshotOf('stats'), playlists: snapshotOf('playlists') }));
      return true;
    } catch (err) { console.warn('[LexiLearn] Gyorsmentés:', err); return false; }
  }

  function unsavedKeys(of = currentSlot()) {
    const keys = [], prefix = unsavedPrefix(of);
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(prefix)) keys.push(k); } } catch (e) { return []; }
    return keys;
  }

  // Betöltéskor: a félbeszakadt mentések összefésülése. Ha a tár jele még az, amit a bezárt ablak látott, a gyorsmentés
  // pontosan a tár folytatása (a tár az alap). Ha nem, vagy maga a mentés is beért, vagy más írt azóta: alap nélkül
  // a frissebb ismétlés és a nagyobb számláló marad, egyébként a tár tartalma; semmi sem számolódik kétszer.
  function takeUnsaved() {
    const keys = unsavedKeys();
    if (!keys.length) return null;
    keys.forEach(k => {
      try {
        const kept = JSON.parse(localStorage.getItem(k));
        KINDS.forEach(kind => {
          const ahead = (kept.seen?.[kind] || '') === seen[kind];
          mergeIntoAppData(appData, { [kind]: kept[kind] }, ahead ? { [kind]: JSON.parse(base[kind] || '{}') } : null, { langs: modes, keepUnknown, keepLocal: true });
          // Ha a mentés már egy újabb felhő-összefésülést is tartalmazott, a közös alap is az: különben kétszer számolna
          marks[kind] = Math.max(marks[kind], kept.marks?.[kind] || 0);
        });
        COUNTED.forEach(k => { fresh[k] = fresh[k] && !!kept.fresh?.[k]; adopted[k] = kept.adopted?.[k] || adopted[k]; });
        guestFlags = marks.words ? null : kept.guest || guestFlags;
      } catch (err) { console.warn('[LexiLearn] Gyorsmentés olvasása:', err); }
    });
    return () => dropKeys(keys);
  }

  /* ── Betöltés ────────────────────────────────────────────── */
  // A tár tartalma az indításhoz; innentől ez az ablak alapja. A jel előbb: ha közben más ír, a következő mentés beolvassa.
  async function readLocal() {
    const rev = await readRev();
    const [words, stats, playlists] = await Promise.all(KINDS.map(k => localforage.getItem(slotKey(DATA_KEY[k]))));
    const data = { words, stats, playlists };
    KINDS.forEach(k => {
      seen[k] = rev[k] || '';
      base[k] = data[k] ? compact(k, data[k]) : null;
      marks[k] = data[k]?._cloud || 0;
    });
    // Amelyik rész még egyszer sem mentődött, arra a másiké érvényes
    COUNTED.forEach(k => { fresh[k] = !!(data[k] || words || stats)?._fresh; adopted[k] = data[k]?._adopted || ''; });
    guestFlags = marks.words ? null : words?._guest || null;
    return data;
  }

  // Az egész tár cseréje (biztonsági mentés betöltése): a többi ablak is észreveszi, a felhő-jel nélkül
  async function replaceLocal(data) {
    await withLock(lock, async () => {
      const rev = { ...(await readRev()) }, token = uid();
      const kinds = KINDS.filter(k => data[k]);
      kinds.forEach(k => { rev[k] = token; });
      const write = k => localforage.setItem(slotKey(DATA_KEY[k]), withoutMark(data[k]));
      await Promise.all([localforage.setItem(slotKey(KEY.rev), rev), ...kinds.filter(k => k !== 'words').map(write)]);
      // HB-04: a szavak utoljára: a meglétük jelzi egy régi mentés kész átalakítását (storage.js)
      if (data.words) await write('words');
    });
    announce();
  }
  /* ── Egy másik tár átvétele (bejelentkezés nélküli haladás → fiók) ── */
  // Összefésüli a from tárat a nyitottba: a frissebb ismétlés marad, a szavak és a statisztika számlálói összeadódnak. id: az átvétel
  // azonosítója; mindkét összeadott résszel együtt mentődik (_adopted), ezért egy félbeszakadt átvétel megismételve nem
  // számol kétszer. renamed: az átnevezett szavak (a mentés még a régi alakot tartalmazhatja). A visszaadott függvény törli a forrást; csak mentés után hívható.
  async function absorbSlot(from, id, renamed = {}) {
    const data = await Promise.all(KINDS.map(k => localforage.getItem(slotKeyOf(DATA_KEY[k], from))));
    const shared = await sharedPart(from);
    const rev = (await localforage.getItem(slotKeyOf(KEY.rev, from))) || {};
    if (COUNTED.some(isFresh)) await setSharedPart(shared); // a felhővel is ez lehet közös, az első szinkronkor számít
    const keys = unsavedKeys(from);
    const parts = [Object.fromEntries(KINDS.map((k, i) => [k, data[i]]))];
    keys.forEach(k => { try { parts.push(JSON.parse(localStorage.getItem(k))); } catch (e) { /* olvashatatlan gyorsmentés */ } });
    const take = (part, base, opts) => mergeIntoAppData(appData, part, base, { langs: modes, keepUnknown, keepLocal: true, renamed, ...opts });
    // Egy visszatöltött mentés jelölése csak akkor kerül át, ha a fiókban nem vehették le: a fiók még üres, vagy itt még nem
    // találkozott a felhőjével (akkor majd az első szinkron dönt)
    const takeAll = isFresh('words') || modes.every(lang => appData[lang].words.every(w => isBuiltIn(w) && isBlankWord(w)));
    if (isFresh('words') && adopted.words !== id) guestFlags = guestFlags || {};
    // Ami már bele van számolva, annál nincs közös alap: a nagyobb szám marad, semmi sem adódik hozzá
    const add = (kind, lang, data) => {
      const again = !!id && adopted[kind] === id;
      const common = shared[kind]?.[lang] || (kind === 'words' ? [] : {});
      // A csillagok és zászlók átvétele is csak egyszer: amit a fiókban azóta levettek, azt az ismétlés nem hozza vissza
      const adopt = kind === 'words' && !again ? { all: takeAll, took: (w, flag) => noteGuestFlag(lang, w, flag) } : null;
      take({ [kind]: { [lang]: data } }, again ? null : { [kind]: { [lang]: common } }, { disjoint: !again, adopt });
    };
    parts.forEach(part => { if (part.playlists) take({ playlists: part.playlists }, null); });
    // A forrás gyorsmentései ugyanannak a haladásnak a későbbi állapotai: előbb egymással, és csak egyszer adódnak hozzá
    modes.forEach(lang => {
      // ahead: a gyorsmentés pontosan a tár folytatása, tehát az utolsó csillag és zászló ebben van
      const lists = parts.map(part => part.words?.[lang] && Object.assign(part.words[lang], { ahead: !!part.seen && (part.seen.words || '') === (rev.words || '') })).filter(Boolean);
      if (lists.length) {
        add('words', lang, lists.reduce((l, r) => {
          mergeWords(null, l, r, { keepLocal: true });
          const ids = new Set(l.map(w => w.id)), later = finder(r);
          if (r.ahead) l.forEach(w => { const x = later(w); if (x) FLAGS.forEach(k => { if (x[k] !== undefined) w[k] = !!x[k]; }); });
          return l.concat(r.filter(w => !ids.has(w.id)));
        }));
      }
      const all = parts.map(part => part.stats?.[lang]).filter(Boolean);
      if (!all.length) return;
      const globalStats = all.map(x => x.globalStats || {}).reduce((l, r) => mergeStats(null, l, r, { keepLocal: true }));
      add('stats', lang, { globalStats, dailyQuests: all[all.length - 1].dailyQuests });
    });
    if (id) COUNTED.forEach(k => { adopted[k] = id; });
    return () => clearSlot(from);
  }

  // Van-e mentett haladás a tárban (vagy félbeszakadt mentés mellette). Minden mentés a jelet is írja, ezért azt elég nézni
  const hasData = async (of = currentSlot()) => unsavedKeys(of).length > 0 || !!(await localforage.getItem(slotKeyOf(KEY.rev, of)));

  async function clearSlot(of) {
    dropKeys(unsavedKeys(of));
    await Promise.all([...Object.values(DATA_KEY), KEY.rev, KEY.shared, KEY.settings, KEY.syncBase, KEY.syncMeta].map(k => localforage.removeItem(slotKeyOf(k, of))));
  }

  /* ── Felhő-jel (firebase-sync.js) ────────────────────────── */
  const cloudMarks = () => ({ ...marks });
  function setCloudMark(n) { KINDS.forEach(k => { marks[k] = n; }); COUNTED.forEach(k => { fresh[k] = false; }); guestFlags = null; }

  /* ── Külön szerzett haladás (vendég, vagy a fiók első napjai egy új eszközön) ── */
  // A megosztott rész (KEY.shared): { words, stats, backup }: ami máshol is meglehet; backup: egy visszatöltött mentésből való
  const markFresh = () => { COUNTED.forEach(k => { fresh[k] = true; }); };
  const isFresh = kind => fresh[kind] && !marks[kind];
  const sharedPart = async (of = currentSlot()) => (await localforage.getItem(slotKeyOf(KEY.shared, of))) || {};
  // Csak a megadott részt cseréli
  async function setSharedPart({ words, stats, backup } = {}, of = currentSlot()) {
    const next = { ...(await sharedPart(of)) };
    if (words) next.words = JSON.parse(compact('words', words));
    if (stats) next.stats = withoutMark(stats);
    if (words) { if (backup) next.backup = true; else delete next.backup; }
    await localforage.setItem(slotKeyOf(KEY.shared, of), next);
  }

  /* ── A vendégként adott csillagok és zászlók ─────────────── */
  function noteGuestFlag(lang, w, flag) {
    if (!guestFlags) return;
    const of = guestFlags[lang] = guestFlags[lang] || {}, list = Object.hasOwn(of, w.id) ? of[w.id] : [];
    if (!list.includes(flag)) of[w.id] = [...list, flag];
  }

  // A vendég tár helyben lesz a fióké (js/app/accounts.js): ami nem egy visszatöltött mentésből való, az vendégként adott jelölés
  async function claimGuestFlags() {
    const { words = {} } = await sharedPart();
    guestFlags = {};
    modes.forEach(lang => {
      const old = finder(words[lang]);
      appData[lang].words.forEach(w => FLAGS.forEach(k => { if (w[k] && !old(w)?.[k]) noteGuestFlag(lang, w, k); }));
    });
  }

  /**
   * A fiók első találkozása a felhőjével egy vendég átvétel után; a felhő összefésülése előtt hívandó, a visszaadott
   * függvény utána. Az átvett jelöléseknél a helyi állapot marad (ha azóta levették, levéve); a visszatöltött mentésből való
   * jelölés nem éled újra, ha a felhő már nem ismeri. Minden más jelölésről a szokásos összefésülés dönt.
   */
  function keepGuestFlags(remoteWords, shared = {}, renamed = {}) {
    if (!guestFlags) return () => false;
    const keep = [];
    const known = modes.some(lang => remoteWords?.[lang]?.length);
    modes.forEach(lang => {
      const ofGuest = guestFlags[lang] || {}, old = finder(shared.backup ? shared.words?.[lang] : []), cloud = finder(remoteWords?.[lang], renamed[lang]);
      appData[lang].words.forEach(w => FLAGS.forEach(k => {
        if (Object.hasOwn(ofGuest, w.id) && ofGuest[w.id].includes(k)) keep.push([w, k, !!w[k]]);
        else if (w[k] && known && old(w)?.[k] && !cloud(w)) keep.push([w, k, false]);
      }));
    });
    return () => { let changed = false; keep.forEach(([w, k, v]) => { if (!!w[k] !== v) { w[k] = v; changed = true; } }); return changed; };
  }

  /* ── A többi ablak értesítése ────────────────────────────── */
  let channel = null, pullTimer = null;
  function announce() { try { channel?.postMessage('saved'); } catch (e) { /* lezárt csatorna */ } }

  function initLocalStore({ onExternal } = {}) {
    if (onExternal) onExternalChange = onExternal;
    if (channel || typeof window === 'undefined') return;
    const visible = () => document.visibilityState !== 'hidden';
    const soon = () => { if (!visible()) return; clearTimeout(pullTimer); pullTimer = setTimeout(refreshLocal, 250); };
    if (typeof window.BroadcastChannel === 'function') {
      channel = new window.BroadcastChannel(slotKey(lock));
      channel.onmessage = soon;
      channel.unref?.(); // Node (tesztek): ne tartsa életben a folyamatot
    }
    window.addEventListener('pagehide', keepUnsaved);
    window.addEventListener('pageshow', e => { if (e.persisted) refreshLocal(); });
    window.addEventListener('focus', soon);
    document.addEventListener('visibilitychange', () => { if (visible()) refreshLocal(); else keepUnsaved(); });
  }

  const _storeTest = { seen, base, marks, unsaved, keepUnsaved, compact };

  return {
    absorbSlot, claimGuestFlags, clearSlot, cloudMarks, hasData, initLocalStore, isFresh, keepGuestFlags, markFresh, readLocal, refreshLocal,
    replaceLocal, saveLocal: trackedSave, setCloudMark, setSharedPart, sharedPart, snapshotOf, takeUnsaved, _storeTest
  };
}

// Adatcsoportonként egy tár; a core az angol, japán, kandzsi és radikál módé
const stores = Object.fromEntries(Object.entries(DATA_GROUPS).map(([name, group]) => [name, createLocalStore(group)]));
const coreStore = stores.core;
const {
  absorbSlot, claimGuestFlags, clearSlot, cloudMarks, initLocalStore, isFresh, keepGuestFlags, markFresh, readLocal, refreshLocal,
  replaceLocal, saveLocal, setCloudMark, setSharedPart, sharedPart, snapshotOf, takeUnsaved, _storeTest
} = coreStore;

export { absorbSlot, claimGuestFlags, clearSlot, cloudMarks, coreStore, createLocalStore, uid as storeId, initLocalStore, isFresh, keepGuestFlags, markFresh, readLocal, refreshLocal, replaceLocal, saveLocal, setCloudMark, setSharedPart, sharedPart, snapshotOf, stores, takeUnsaved, withLock, withoutMark, _storeTest };
