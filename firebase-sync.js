/* ══════════════════════════════════════════════════════
   LexiLearn V13.4 – Firebase Sync (Auth + Cloud Sync)
   Stratégia:
     - Google Auth (popup)
     - Cloud: users/{uid}/data/v2_* (több dokumentum, lásd js/app/cloud-store.js);
       a régi users/{uid}/data/snapshot csak migrációhoz / biztonsági mentésnek
     - Sync hatókör: words + stats + playlists (settings NEM)
     - V13.178, háromutas összefésülés (js/core/merge.js): a közös alap az az állapot, amit ez az
       eszköz utoljára a felhővel egyeztetett (lexi_cloudsync_base). Szavanként a frissebb ismétlés
       marad, a számlálók összeadódnak; a friss helyi értékelést a felhő nem írja felül.
     - V13.178: minden fióknak saját helyi tára van (js/core/profile.js). Szinkron csak akkor indul, ha a lapon
       a bejelentkezett fiók tára van nyitva (js/app/accounts.js); másik fiókba lépéskor az oldal újratöltődik.
     - V13.178: az adatcsoport (js/core/modes.js: DATA_GROUPS) adja meg a módokat, a helyi kulcsokat és a felhődokumentumokat;
       a szinkronkör a CORE oldallal fut (angol, japán, kandzsi, radikál).
     - Egy kör (syncCycle): a felhő betöltése és összefésülése, majd mentés tranzakcióban. Ha közben
       más eszköz írt, a mentés nem ír, hanem a kör újraindul.
     - Mikor: bejelentkezéskor, helyi mentés után (3 s), háttérbe kerüléskor azonnal, a hálózat
       visszatérésekor, előtérbe kerüléskor, más eszköz mentésekor; hiba után egyre ritkábban újra.
══════════════════════════════════════════════════════ */

// ─── 1. FIREBASE CONFIG ─────────────────────────────────
// A Firebase Console-ról másolt értékek. Browser-modul-friendly formátum.
const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyA86EgV9ueBswDu9KY0K30BJnq9Z-mNAEc",
  authDomain:        "weboldal1-961a3.firebaseapp.com",
  projectId:         "weboldal1-961a3",
  storageBucket:     "weboldal1-961a3.firebasestorage.app",
  messagingSenderId: "912488756591",
  appId:             "1:912488756591:web:f8ed3c5d1afbd96efa249a",
  measurementId:     "G-EK25R4LQ0J"
};

// ─── 2. SDK IMPORTOK (Firebase v10 modular CDN — böngészőbarát) ───
// FONTOS: bare specifier-ek ("firebase/app") csak Node/bundler-rel mennek.
// Böngészőben a teljes gstatic.com URL kell, type="module" script-ben.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, runTransaction, serverTimestamp, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";
import { createCloudStore } from "./js/app/cloud-store.js";
import { DATA_GROUPS } from "./js/core/modes.js";
import { coreStore, storeId, withLock } from "./js/core/local-store.js";
import { isBlankWord, mergeIntoAppData } from "./js/core/merge.js";
import { slotKey } from "./js/core/profile.js";
import { settleAccount } from "./js/app/accounts.js";

// ─── 3. ÁLLAPOT ───
let _firebaseApp = null;
let _auth        = null;
let _db          = null;
let _currentUser = null;
let _isConfigured = false;
let _pushDebounceTimer = null;
let _authTurn = 0;               // V13.178: a bejelentkezési állapot hányadik változása
let _signInAsked = false;        // ezen a lapon kértek-e bejelentkezést (különben a megnyitáskor talált állapot)

// V12.2: race condition + real-time sync javítás
let _dirty = false;              // V13.178: van helyi változás, ami még nem ért fel
let _changes = 0;                // a helyi mentések száma (egy kör közben jött-e új)
let _needLoad = true;            // a következő kör előbb töltse be a felhőt
let _retryTimer = null;
let _retryCount = 0;
let _running = null;             // az éppen futó kör; az utána kértek összevonva, egy következő körben
let _again = null;
let _snapshotUnsubscribe = null; // Firestore real-time listener leiratkozási függvénye
let _store = null;               // V13.4: a bejelentkezett felhasználó felhő tárolója (cloud-store.js)

const PUSH_DEBOUNCE_MS = 3000;
const CYCLE_LIMIT_MS = 30000;                 // ennyi után egy beragadt kör elengedi a zárat (a késve beérő mentést a writers jelzi)
const RETRY_MS = [10000, 30000, 60000, 300000];
const SIGN_OUT_WAIT_MS = 3000;
// Mit szinkronizál egy kör: az adatcsoport leírása (kulcsok, módok, felhődokumentumok) és a helyi tára
const CORE = { group: DATA_GROUPS.core, local: coreStore };

// ─── 4. INIT ───
function isConfigValid() {
  // Minden mezőnek ki kell legyen töltve és nem placeholder
  const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
  return required.every(k => {
    const v = FIREBASE_CONFIG[k];
    return v && typeof v === 'string' && !v.startsWith('REPLACE_');
  });
}

function initFirebase() {
  if (_firebaseApp) return true;
  if (!isConfigValid()) {
    console.warn('[FirebaseSync] Config nincs kitöltve – a felhő szinkronizáció le van tiltva.');
    return false;
  }
  try {
    _firebaseApp = initializeApp(FIREBASE_CONFIG);
    _auth = getAuth(_firebaseApp);
    _db   = getFirestore(_firebaseApp);
    _isConfigured = true;
    console.log('[FirebaseSync] Inicializálva. Project:', FIREBASE_CONFIG.projectId);

    // Auth állapot figyelés
    onAuthStateChanged(_auth, async (user) => {
      const turn = ++_authTurn;
      _currentUser = null;      // a fiókváltás végéig nincs szinkron
      stopCloudListener();      // előző listener leiratkozás (ha volt)
      _store = null;
      clearTimeout(_pushDebounceTimer);
      clearTimeout(_retryTimer);
      // Csak a fiók saját tárával szabad továbbmenni; ha nem az van nyitva, az oldal újratöltődik
      const { stay, saved } = await settleAccount(user, { restored: turn === 1 && !_signInAsked });
      if (!stay || turn !== _authTurn) return;
      _currentUser = user;

      if (user) {
        console.log('[FirebaseSync] Bejelentkezve:', user.email || user.displayName);
        window.dispatchEvent(new CustomEvent('lexi:authChanged', { detail: { user } }));
        const store = createCloudStore({
          fs: { doc, getDoc, runTransaction, serverTimestamp, onSnapshot }, db: _db, uid: user.uid, device: (await readBase(CORE)).device, group: CORE.group
        });
        if (_currentUser !== user) return; // közben kijelentkezett vagy fiókot váltott
        _store = store;
        // 1. Bejelentkezéskor: betöltés, összefésülés, feltöltés
        await initialSyncFromCloud();
        if (_currentUser !== user) return;
        // 2. Real-time listener indítása a másik eszközökről érkező változásokhoz
        startCloudListener();
      } else {
        console.log('[FirebaseSync] Kijelentkezve.');
        window.dispatchEvent(new CustomEvent('lexi:authChanged', { detail: { user: null, saved } }));
      }
    });
    return true;
  } catch (err) {
    console.error('[FirebaseSync] Init hiba:', err);
    return false;
  }
}

// ─── 5. AUTH FUNKCIÓK ───
async function signInGoogle() {
  if (!_isConfigured) {
    if (!initFirebase()) {
      throw new Error('Firebase nincs konfigurálva – nézd meg a firebase-sync.js fájlt.');
    }
  }
  _signInAsked = true;
  const provider = new GoogleAuthProvider();
  // V13.178: mindig jöjjön a fiókválasztó; enélkül a Google az egyetlen bejelentkezett fiókkal kérdés nélkül beléptet
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(_auth, provider);
    return result.user;
  } catch (err) {
    console.error('[FirebaseSync] Bejelentkezés hiba:', err);
    throw err;
  }
}

async function signOutUser() {
  if (!_auth) return;
  // Ami még nem ért fel, arra röviden várunk; ha nem sikerül (offline), a fiók tárában marad, és a következő belépés feltölti
  if (_dirty && _store) await Promise.race([requestSync(), new Promise(ok => setTimeout(ok, SIGN_OUT_WAIT_MS))]);
  await signOut(_auth);
}

function getCurrentUser() {
  return _currentUser;
}

// ─── 6. META (utolsó sync timestamp) ───
async function getMeta({ group }) {
  try {
    const m = await localforage.getItem(slotKey(group.keys.syncMeta));
    return m || { lastLocalChangeAt: 0, lastSyncAt: 0 };
  } catch { return { lastLocalChangeAt: 0, lastSyncAt: 0 }; }
}

async function setMeta({ group }, meta) {
  try { await localforage.setItem(slotKey(group.keys.syncMeta), meta); } catch (e) { console.warn(e); }
}

// V13.178: az utoljára egyeztetett állapot. Az epoch a felhő-összefésülések sorszáma; a mentett haladásban lévő _cloud
// jel (js/core/local-store.js) mondja meg, melyik alap tartozik hozzá, akkor is, ha a mentés félbeszakadt.
// Az alap: { uid, device, bases: [{ epoch, at, snap }], pending: [ugyanígy] }
async function readBase(side) {
  let rec = null;
  try { rec = await localforage.getItem(slotKey(side.group.keys.syncBase)); } catch (e) { console.warn(e); }
  if (rec?.device && Array.isArray(rec.bases)) return rec;
  rec = { uid: null, device: storeId(), bases: [], pending: [] };
  await writeBase(side, rec);
  return rec;
}
const writeBase = ({ group }, rec) => localforage.setItem(slotKey(group.keys.syncBase), rec);
const copyOf = v => JSON.parse(JSON.stringify(v));

// ─── 7. SNAPSHOT BUILDER ───
// V12.3: a Firestore doc limit 1 MiB. Az alkalmazás 4000+ szót tartalmaz,
// így MINDEN szó mentése ~700 KB-ot eredményez, ami már veszélyesen közel van.
// Optimalizáció: csak azokat a BEÉPÍTETT szavakat mentjük, amiket módosítottál
// (gyakoroltál vagy csillagoztál). A többi szó a data.js-ből úgyis előáll.
// Plus: sessionHistory-t utolsó 100-ra trimeljük.

const MAX_SESSION_HISTORY = 100;

// V13.178: minden szó, aminek van bármilyen állapota; a csak „Tudom”-mal elkezdett (introducedAt) is
const _isWordModified = w => !!w && !isBlankWord(w);

let _lastStamp = 0;
function buildCloudSnapshot({ group }) {
  const appData = window.appData;
  if (!appData) return null;

  const snap = {
    words: {},
    stats: {},
    playlists: {},
    updatedAt: _lastStamp = Math.max(Date.now(), _lastStamp + 1)  // kliens timestamp: egyben a mentés azonosítója
  };

  group.modes.forEach(lang => {
    // ── WORDS ── (méret-tudatos)
    const words = appData[lang].words || [];
    snap.words[lang] = words
      .filter(w => {
        const isBuiltIn = (w.source === 'data_js' || w.source === 'dekiru');
        // Manuális szó: MINDIG (a felhasználó hozzáadta vagy importálta)
        if (!isBuiltIn) return true;
        // Beépített szó: csak ha módosult
        return _isWordModified(w);
      })
      .map(w => {
        const isBuiltIn = (w.source === 'data_js' || w.source === 'dekiru');
        if (isBuiltIn) {
          // Beépített: csak az állapot mezők
          return {
            id: w.id,
            en: w.en,
            source: w.source,
            stats: w.stats,
            bookmarked: !!w.bookmarked,
            lessonFocus: !!w.lessonFocus
          };
        }
        // Manuális/importált: teljes objektum
        return { ...w, bookmarked: !!w.bookmarked, lessonFocus: !!w.lessonFocus };
      });

    // ── STATS (globalStats + dailyQuests) ── sessionHistory limit
    const gs = appData[lang].globalStats || {};
    const trimmedGs = { ...gs };
    if (Array.isArray(gs.sessionHistory) && gs.sessionHistory.length > MAX_SESSION_HISTORY) {
      trimmedGs.sessionHistory = gs.sessionHistory.slice(-MAX_SESSION_HISTORY);
    }
    snap.stats[lang] = {
      globalStats: trimmedGs,
      dailyQuests: appData[lang].dailyQuests || { date: '', list: [] }
    };

    // ── PLAYLISTS (csak nem data.js eredetűek) ──
    snap.playlists[lang] = (appData[lang].playlists || []).filter(p => p.source !== 'data_js');
  });

  return copyOf(snap); // önálló példány: a feltöltés közben az app tovább módosíthatja az élőt
}

// ─── 8. A FELHŐ ÁLLAPOTÁNAK ÖSSZEFÉSÜLÉSE + HELYI MENTÉS + UI ───
// Beépített szavakon a haladás és a jelölések, saját szavakon minden mező; a data.js-listák a helyiek.
// bases: részenként (words / stats / playlists) a közös alap vagy null.
// shared: { words, stats }, részenként csak akkor, ha a fiók ezen az eszközön most találkozik először a felhőjével: a két
// oldal számlálói (napi számok, szavankénti találatok) összeadódnak, kivéve, ami egy visszatöltött mentésből
// mindkettőben meglehet (js/core/local-store.js, _fresh). part: a visszatöltött mentés része (sharedPart).
function mergeCloud({ group, local }, remote, bases, { trusted, shared, part }) {
  // V13.18: adatjavításból átnevezett szavak – a még régi alakú felhőszó is párt talál (új kana → régi kana)
  const renamed = Object.fromEntries(group.modes.map(lang => [lang,
    new Map(Object.entries(window.lexiRenamedWords?.[lang] || {}).map(([oldEn, newEn]) => [newEn, oldEn]))]));
  let changed = false;
  const settle = local.keepGuestFlags(remote.words, part, renamed); // a bejelentkezéskor átvett csillagok és zászlók
  ['words', 'stats', 'playlists'].forEach(kind => {
    const disjoint = !bases[kind] && !!shared[kind];
    const base = disjoint ? shared : bases[kind];
    if (mergeIntoAppData(window.appData, { [kind]: remote[kind] }, base && { [kind]: base[kind] }, { langs: group.modes, trusted, renamed, disjoint })) changed = true;
  });
  if (settle()) changed = true;
  return changed;
}

async function persistMerged() {
  // V13.5: régi verziójú eszközről jött, még ütemezés nélküli tanult szavak beosztása
  if (window.seedSrsAll) window.seedSrsAll();
  await Promise.all([window.saveWords?.(), window.saveStats?.(), window.savePlaylists?.()]);
}

function renderAfterMerge() {
  if (window.renderDashboard) window.renderDashboard();
  if (window.renderHome) window.renderHome();
  if (window.renderStats && document.getElementById('screen-stats')?.classList.contains('active')) {
    window.renderStats();
  }
}

// ─── 9. EGY SZINKRONKÖR ───
// 1. a másik ablak mentésének beolvasása, 2. a felhő betöltése, 3. összefésülés és helyi mentés, 4. feltöltés.
// alive(): a kör még érvényes-e (nem váltott fiókot, nem futott ki az időből); minden várakozás után ellenőrizve.
async function syncCycle(side, store, user, alive, load) {
  const { local } = side;
  const result = { source: null, changed: false, written: 0 };
  for (let attempt = 0; attempt < 5; attempt++) {
    await local.refreshLocal();
    const rec = await readBase(side);
    const meta = await getMeta(side);
    if (!alive()) return null;
    // Biztosíték: a tár egy másik fiókkal volt egyeztetve. Ilyen nem fordulhat elő; ha mégis, semmit sem töltünk fel.
    const owner = rec.uid || meta.cloudV2Uid;
    if (owner && owner !== user.uid) throw new Error('A helyi tár egy másik fiókhoz tartozik');

    if (load) {
      const remote = await store.load({ firstOnThisDevice: meta.cloudV2Uid !== user.uid });
      if (!alive()) return null;
      result.source = result.source || remote.source;
      _lastStamp = Math.max(_lastStamp, remote.snap?.updatedAt || 0); // az új mentés azonosítója ennél nagyobb legyen
      rec.uid = user.uid;

      // Egy korábbi mentésünk, amelynek a beérkezését már nem láttuk: ha beért, az a közös alap
      const landed = rec.pending.find(p => remote.writers?.[rec.device] === p.at);
      if (landed) rec.bases = rec.bases.filter(b => b.epoch !== landed.epoch).concat(landed);
      if (landed) rec.pending = [];

      const marks = local.cloudMarks();
      const baseOf = kind => rec.bases.find(b => b.epoch === marks[kind]) || null;
      const bases = { words: baseOf('words'), stats: baseOf('stats'), playlists: baseOf('playlists') };
      const inStep = Object.values(bases).every(b => b && b === bases.words);
      const upToDate = inStep && remote.source === 'v2' && bases.words.at === remote.snap.updatedAt;
      if (!upToDate && !(remote.source === 'empty' && inStep)) {
        // Sorrend: előbb az új alap (a régi is megmarad), utána az összefésült haladás az új jellel. Bárhol szakad
        // félbe, a jel eldönti, melyik alaphoz tartozik, ami a tárban van.
        const epoch = Math.max(0, ...Object.values(marks), ...rec.bases.map(b => b.epoch)) + 1;
        const snap = remote.snap || { words: {}, stats: {}, playlists: {}, updatedAt: null };
        rec.bases = [...rec.bases.filter(b => Object.values(marks).includes(b.epoch)), { epoch, at: snap.updatedAt, snap: copyOf(snap) }].slice(-3);
        await writeBase(side, rec);
        const part = await local.sharedPart(), shared = {};
        ['words', 'stats'].forEach(k => { if (local.isFresh(k)) shared[k] = part[k] || {}; });
        if (!alive()) return null;
        const unwrap = b => b && b.snap;
        if (remote.snap && mergeCloud(side, remote.snap, { words: unwrap(bases.words), stats: unwrap(bases.stats), playlists: unwrap(bases.playlists) },
          { trusted: remote.trusted === true, shared, part })) result.changed = true;
        local.setCloudMark(epoch);
        await persistMerged();
        if (result.changed) renderAfterMerge();
        if (!alive()) return null;
      } else if (landed) await writeBase(side, rec);
      load = false;
    }

    // Feltöltés: csak az eltérő részek. Előbb helyben feljegyezve (pending), hogy egy félbeszakadás után is tudjuk, mi ment fel.
    _dirty = false;
    const snap = buildCloudSnapshot(side);
    const plan = store.diff(snap);
    if (plan.same) return result;
    _dirty = true;
    const epoch = local.cloudMarks().words;
    // Ami felmegy, az előbb a tárban is legyen meg: különben egy bezárás után a tár régebbi lenne a közös alapnál
    if (!(await local.saveLocal('words', 'stats', 'playlists'))) throw new Error('A helyi mentés nem sikerült');
    await writeBase(side, { ...rec, pending: [...rec.pending, { epoch, at: snap.updatedAt, snap }].slice(-2) });
    if (!alive()) return null;
    const changedMeanwhile = _changes;
    const res = await store.save(snap, plan);
    if (res.conflict) { load = true; continue; }
    await writeBase(side, { ...rec, bases: [...rec.bases.filter(b => b.epoch !== epoch), { epoch, at: snap.updatedAt, snap }], pending: [] });
    if (_changes === changedMeanwhile) _dirty = false;
    console.log(`[FirebaseSync] Push kész: ${res.written} rész, ${(res.bytes / 1024).toFixed(1)} KB. updatedAt: ${snap.updatedAt}`);
    result.written += res.written;
    return result;
  }
  throw new Error('A felhő folyamatosan változik, a mentés később újraindul');
}

// ─── 10. A KÖRÖK INDÍTÁSA ───
// Egyszerre egy kör fut (ablakok között is: lexi-cloud zár). Ha közben új kérés jön, utána pontosan egy új kör indul,
// így a feltöltés alatt adott értékelés is felmegy. Sikertelen kör után egyre ritkábban újra.
function requestSync({ load = false } = {}) {
  if (load) _needLoad = true;
  if (!_currentUser || !_store) return Promise.resolve(null);
  if (_running) return _again || (_again = _running.then(() => { _again = null; return requestSync(); }));
  clearTimeout(_pushDebounceTimer);
  _running = runSync().finally(() => { _running = null; });
  return _running;
}

async function runSync() {
  const store = _store, user = _currentUser, load = _needLoad;
  const mine = () => store === _store && user === _currentUser;
  let expired = false, timer = null;
  _needLoad = false;
  setSyncStatus('syncing');
  try {
    const result = await withLock(CORE.group.cloudLock, () => Promise.race([
      syncCycle(CORE, store, user, () => !expired && mine(), load),
      new Promise((ok, fail) => { timer = setTimeout(() => { expired = true; fail(new Error('A szinkron nem fejeződött be időben')); }, CYCLE_LIMIT_MS); })
    ]), { waitMs: CYCLE_LIMIT_MS, force: false });
    if (!mine()) return null;
    if (!result) throw new Error('Egy másik ablak éppen szinkronizál');
    clearTimeout(_retryTimer);
    _retryCount = 0;
    const meta = await getMeta(CORE);
    meta.lastSyncAt = Date.now();
    if (load) meta.cloudV2Uid = user.uid;
    await setMeta(CORE, meta);
    setSyncStatus(_dirty ? 'pending' : 'synced');
    return result;
  } catch (err) {
    if (!mine()) return null;
    console.error('[FirebaseSync] Szinkron hiba:', err);
    _needLoad = true;
    _dirty = true;
    setSyncStatus('error');
    clearTimeout(_retryTimer);
    _retryTimer = setTimeout(() => requestSync(), RETRY_MS[Math.min(_retryCount++, RETRY_MS.length - 1)]);
    return null;
  } finally { clearTimeout(timer); }
}

// ─── 11. BEJELENTKEZÉS / KÉZI SZINKRON ───
// V13.4: az első V2 szinkron eszközönként egyszer a régi "snapshot" doc-ot is megnézi:
// ha még nincs V2 adat, vagy egy régi verziójú eszköz frissebbet írt, onnan migrál.
async function initialSyncFromCloud() {
  const result = await requestSync({ load: true });
  if (!result) return false;
  if (result.source !== 'empty' && window.showToast) window.showToast('Felhőből szinkronizálva');
  return true;
}

async function pushToCloud() {
  return !!(await requestSync());
}

// ─── 11.5. REAL-TIME LISTENER (másik eszközökről érkező változások) ───
function startCloudListener() {
  if (!_currentUser || !_store) return;
  stopCloudListener();
  // V13.4: csak a kis manifest doc-ot figyeljük; változáskor a store csak a módosult részeket tölti le
  _snapshotUnsubscribe = _store.watch(async () => {
    const result = await requestSync({ load: true });
    if (result?.changed && window.showToast) window.showToast('Frissítve a másik eszközről');
  }, (err) => {
    console.error('[FirebaseSync] Snapshot listener hiba:', err);
    setSyncStatus('error');
  });
}

function stopCloudListener() {
  if (_snapshotUnsubscribe) {
    _snapshotUnsubscribe();
    _snapshotUnsubscribe = null;
  }
}

// ─── 12. DEBOUNCED PUSH (a js/core/storage.js mentő függvényeiből hívva) ───
function triggerCloudPush() {
  _changes++;
  _dirty = true;
  if (!_currentUser || !_store) return;
  clearTimeout(_pushDebounceTimer);
  if (!_running) setSyncStatus('pending');
  _pushDebounceTimer = setTimeout(() => { requestSync(); }, PUSH_DEBOUNCE_MS);
}

// V13.178: háttérbe kerüléskor és bezáráskor nem várunk a késleltetésre; ha mégsem ér be, a következő megnyitás pótolja
const flushPush = () => { if (_dirty && _store) requestSync(); };
document.addEventListener('visibilitychange', flushPush);
window.addEventListener('pagehide', flushPush);
window.addEventListener('online', () => { requestSync({ load: true }); });

// ─── 13. SYNC STÁTUSZ UI ESEMÉNY ───
function setSyncStatus(status) {
  // status: 'idle' | 'pending' | 'syncing' | 'synced' | 'error'
  window.dispatchEvent(new CustomEvent('lexi:syncStatus', { detail: { status } }));
}

// ─── 14. PUBLIC API (window-on keresztül elérhető a app.js-nek) ───
window.LexiFirebase = {
  init:           initFirebase,
  signInGoogle:   signInGoogle,
  signOut:        signOutUser,
  getCurrentUser: getCurrentUser,
  triggerPush:    triggerCloudPush,
  forcePull:      initialSyncFromCloud,
  forcePush:      pushToCloud,
  isConfigured:   () => isConfigValid()
};

// ─── 15. AUTOMATIKUS INIT (ha config valid) ───
if (isConfigValid()) {
  initFirebase();
} else {
  console.warn('[FirebaseSync] A felhő szinkronizáció le van tiltva – tölts ki a config-ot a firebase-sync.js-ben.');
  // Akkor is dispatch egy esemény, hogy a UI tudja: nincs config
  window.dispatchEvent(new CustomEvent('lexi:authChanged', { detail: { user: null, noConfig: true } }));
}
