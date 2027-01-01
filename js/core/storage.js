// LexiLearn – core/storage.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { DEKIRU_LESSONS, JAPANESE_WORDS, KANJI_DATA, MY_CUSTOM_LISTS, RADICALS_DATA, SAMPLE_WORDS } from './data.js';
import { DATA_GROUPS, DEFAULT_MODE, groupOfLang, groupOfMode, modeInfo } from './modes.js';
import { isShownMode } from './preview.js';
import { hasProgress } from './progress.js';
import { appData, createEmptyState, currentMode, lastArea, lastMode, rememberMode, setLastArea } from './state.js';
import { renderHome } from '../habit/home.js';
import { renderDashboard } from '../library/list.js';
import { setMode } from '../ui/screens.js';
import { dropLearningCards, seedMissing, seedPracticeBacklog, seedReverseCards, trimReverseCards } from '../srs/schedule.js';
import { backfillPracticeLearned } from '../goal/jlpt.js';
import { loadSpanishCourse } from '../spanish/lessons.js';
import { fillSpanishWords, loadSpanishWords, spanishContentState } from '../spanish/words.js';
import { applyTheme } from '../ui/theme.js';
import { renderStats } from '../stats/view.js';
import { markFresh, readLocal, replaceLocal, snapshotOf, stores, withLock } from './local-store.js';
import { currentSlot, isGuestSlot, markLoaded, moveRuns, openProfile, readProfiles, slotKey, writeProfiles } from './profile.js';
import { checkShape, openStore, reading } from './store-check.js';

// Az angol, japán, kandzsi és radikál mód közös adatcsoportja: ez minden megnyitáskor betöltődik, és a régi formátumok
// átalakítása csak erre vonatkozik. A többi csoport (ma a spanyol) külön töltődik és külön mentődik (openGroup).
const { modes: MODES, keys: KEY } = DATA_GROUPS.core;
const EXTRA_GROUPS = Object.keys(DATA_GROUPS).filter(name => name !== 'core');
const KINDS = ['words', 'stats', 'playlists'];

/* ══════════════════════════════════════════════════════
   V12.4: STABIL SZÓ ID GENERÁTOR (cloud sync alapfeltétele)
   A korábbi 'en_5_1717...' Date.now-os ID-k miatt a két eszköz
   közötti szó-párosítás nem működött. Mostantól a szó ID-je
   stabilan az en/kana/kanji érték alapján generálódik.
══════════════════════════════════════════════════════ */
function stableWordId(prefix, srcStr) {
  // Firestore-friendly + URL-safe: veszélyes karaktereket cseréljük
  const safe = String(srcStr || '')
    .replace(/[\/.#$\[\]\s]/g, '_')  // Firestore tiltott + space
    .slice(0, 200);                   // doc field max 1500 byte, biztosra megyek
  return prefix + '_' + safe;
}

// Egyszeri migráció: régi Date.now-os ID-ket cseréli stabil ID-re,
// frissíti a hozzájuk tartozó referenciákat (selectedIds, playlists, dailyQuests).
function migrateToStableIds() {
  const oldToNew = new Map();
  const _isOldId = (id) => id && /_\d{13}/.test(id); // 13 jegyű timestamp benne

  // ── ANGOL ──
  appData.english.words.forEach(w => {
    if (w.source === 'data_js' && _isOldId(w.id)) {
      const newId = stableWordId('en', w.en);
      oldToNew.set(w.id, newId);
      w.id = newId;
    }
  });

  // ── JAPÁN (data_js + dekiru egyaránt 'ja_' prefix-szel) ──
  appData.japanese.words.forEach(w => {
    if ((w.source === 'data_js' || w.source === 'dekiru') && _isOldId(w.id)) {
      const newId = stableWordId('ja', w.en);
      oldToNew.set(w.id, newId);
      w.id = newId;
    }
  });

  // ── KANJI ──
  appData.kanji.words.forEach(w => {
    if (w.source === 'data_js' && _isOldId(w.id)) {
      const newId = stableWordId('kj', w.en);
      oldToNew.set(w.id, newId);
      w.id = newId;
    }
  });

  if (oldToNew.size === 0) return false;

  console.log(`[LexiLearn] V12.4 ID migráció: ${oldToNew.size} szó ID-je stabil ID-re cserélve.`);
  remapWordReferences(oldToNew);
  return true;
}

// Szó-azonosító csere után a hivatkozások (kijelölés, listák, napi feladatok) frissítése
function remapWordReferences(oldToNew) {
  MODES.forEach(lang => {
    // selectedIds (Set)
    if (appData[lang].selectedIds) {
      const newSelected = new Set();
      appData[lang].selectedIds.forEach(id => newSelected.add(oldToNew.get(id) || id));
      appData[lang].selectedIds = newSelected;
    }
    // playlists.wordIds
    (appData[lang].playlists || []).forEach(p => {
      if (Array.isArray(p.wordIds)) {
        p.wordIds = p.wordIds.map(id => oldToNew.get(id) || id);
      }
    });
    // dailyQuests params (DailyWord, MistakeCleanup, GhostHunter)
    const q = appData[lang].dailyQuests;
    if (q && Array.isArray(q.list)) {
      q.list.forEach(quest => {
        if (!quest.params) return;
        if (quest.params.wordId) {
          quest.params.wordId = oldToNew.get(quest.params.wordId) || quest.params.wordId;
        }
        if (Array.isArray(quest.params.wordIds)) {
          quest.params.wordIds = quest.params.wordIds.map(id => oldToNew.get(id) || id);
        }
        if (Array.isArray(quest.params.ghostIds)) {
          quest.params.ghostIds = quest.params.ghostIds.map(id => oldToNew.get(id) || id);
        }
      });
    }
  });
}

// V13.18: adatjavításból átnevezett beépített szavak (régi kana → új kana). A szó azonosítója a
// kanából képződik, ezért a mentett haladás (statisztika, ismétlés, csillag, zászló, listák,
// kijelölés) átköltözik az új azonosítóra; különben a szinkron a régit törölné, az újat üresen hozná.
const RENAMED_WORDS = {
  japanese: { 'ハンがリー': 'ハンガリー', 'ブルがリア': 'ブルガリア', 'がス': 'ガス', 'しゅっえんする': 'しゅつえんする',
    // V13.33: latin betű a kanában (a kana mező most teszttel védett)
    'おototoi': 'おととい', 'きょねn': 'きょねん', 'でnき': 'でんき', 'うde': 'うで',
    // V13.37: ぶんぽう (nyelvtan) helyett ぶんぼう állt (a ぶんぼうぐ írószer más szó)
    'ぶんぼう': 'ぶんぽう',
    // V13.41: せっけいする (megtervez) kis っ nélkül állt, a romaji is (setsukeisuru)
    'せつけいする': 'せっけいする',
    // V13.42: (お)としより (idős ember) kis ょ-val állt
    '(お)としょり': '(お)としより',
    // V13.44: kis っ / zöngésség hiányzott; a javított alak az N3 szóval egyesül
    'てんきゅう': 'でんきゅう', 'じつけん': 'じっけん',
    // V13.45: マイペース (a ペース tempó) ベ-vel állt
    'マイベース(な)': 'マイペース(な)', 'はつけん': 'はっけん' },
  // V13.110: fordítás-ellenőrzés, elírt angol szavak (a mondataik is javultak)
  english: { 'assesment': 'assessment', 'artielly unit': 'artillery unit', 'despite , - of': 'despite', 'apenty': 'aplenty' }
};

// V13.45: elírt kana, ami egy másik, valódi szóval olvadt össze. A Dekiru 1 villamosa しでん, nem
// してん; a Dekiru 2 してん (szempont) önálló szó. Csak a régi, összevont mentett szó költözik (amelyikben
// még a villamos jelentés van), a haladásával együtt; a szempont újként jön, így nem fut le újra.
const SPLIT_RENAMES = {
  japanese: [{ from: 'してん', to: 'しでん', when: w => /villamos/.test(w.hu || '') }]
};

// V13.39: elírt jelentésrész a Dekiru-szavakban (kana → { régi rész: új rész }). A betöltés a mentett
// jelentéshez fűzi az adatfájlét, ezért a javítás nélkül a régi alak a mentett szóban megmaradna.
// Üres új rész = a rész törlése (V13.41: az あう két leckéje ugyanazt a jelentést kétszer adta).
const MEANING_FIXES = {
  'はし': { 'hid': 'híd' },
  'あう': { 'megfelel, illik': '' },
  'いじょう': { 'több, mint. ..': 'több, mint...' },
  // V13.42: a korszaknevekben elírás (Shöwa) és gondolatjel; a がくもん egy szó
  'へいあんじだい': { 'Heian-korszak (794—1192)': 'Heian-korszak (794–1192)' },
  'えどじだい': { 'Edo-korszak (1603-1868)': 'Edo-korszak (1603–1868)' },
  'しょうわ': { 'Shöwa-korszak (1926—1989)': 'Shôwa-korszak (1926–1989)' },
  'たいしょう': { 'Taishô-korszak (1912—1926)': 'Taishô-korszak (1912–1926)' },
  'めいじじだい': { 'Meiji-korszak (1868—1912)': 'Meiji-korszak (1868–1912)' },
  'がくもん': { 'tudomány terület': 'tudományterület' },
  'ぼうはん': { 'búnmegelőzés': 'bűnmegelőzés' },  // V13.43
  'くさ': { 'fú': 'fű' },                          // V13.44
  'であい': { '(sorsszerú) találkozás': '(sorsszerű) találkozás' },
  // V13.45: a szétválasztott しでん mentett jelentéséből kikerül a szempont; két pontozási elírás
  'しでん': { 'szempont': '' },
  '～だて': { '.. .szintes (épület)': '...szintes (épület)' },
  '～せい': { '. gyártmányú': '...gyártmányú' },
  // V13.108: fordítás-ellenőrzés, 1. adag (Dekiru-szavak): téves vagy pontatlan jelentések, elírások
  '~さい': { '- éves': '...éves' },
  'としょしつ': { 'könyvolvasó, könyvtárszoba': 'iskolai könyvtár, könyvtárterem' },
  'あんな': { 'olyan': '(am)olyan' },
  'ドラマ': { 'TV sorozat': 'tévésorozat' },
  'はやい': { 'korai / gyors': 'korai' },
  'ひつじ': { 'bárány': 'juh, birka' },
  'かれ': { 'barát': '(fiú)barát' },
  'かっこいい': { 'jól néz ki, aranyos': 'jól néz ki, menő' },
  'もも': { 'barack': 'őszibarack' },
  'ライブ': { 'live, élő (koncert)': 'élő koncert, élő fellépés' },
  'さらいげつ': { 'a jövő hónap utáni hó': 'a jövő hónap utáni hónap' },
  'ころ/ごろ': { '- körül (idő)': '...körül (idő)' },
  'すてき': { 'helyes, édes': 'csodás, nagyszerű, helyes' },
  'てる': { '(a hold) feljön / fénylik': 'süt, ragyog (nap, hold)' },
  'たからくじ': { 'szerencsejáték': 'sorsjáték, sorsjegy' },
  'エアコン': { 'légkondicionáló készülék': '' },
  'エビ': { 'tengeri rák, homár': 'garnélarák, rák' },
  'たてなおす': { 'átépít, ujjáépít': 'átépít, újjáépít' },
  'トルコ': { 'Törökország, török': 'török' },
  'カフェテリア': { 'kávézó': 'önkiszolgáló étterem, menza' },
  '(お)としより': { 'idős': 'idős ember' },
  // Olvasmányok 2.0 (2026-12-24, a felhasználó javítása): a konbini nem feltétlenül éjjel-nappali. A „konbini” szó szándékosan
  // nincs a jelentésben: a magyarról japánra kérdezésnél elárulná a választ.
  'コンビニ': { 'éjjel-nappali': 'japán kényelmi üzlet' }
};
const fixMeaning = (kana, hu) => {
  const fixes = MEANING_FIXES[kana];
  return fixes ? String(hu || '').split(';').map(s => fixes[s.trim()] ?? s.trim()).join('; ') : hu;
};
const hasWordProgress = w => !!(w && (w.bookmarked || w.lessonFocus || (w.stats && (w.stats.lastAttempt || w.stats.learnedAt || w.stats.introducedAt || w.stats.srs || w.stats.totalCorrect || w.stats.totalWrong))));

function migrateRenamedWords() {
  const oldToNew = new Map();
  let changed = false;
  Object.entries(RENAMED_WORDS).forEach(([lang, renames]) => {
    const words = appData[lang].words;
    Object.entries(renames).forEach(([oldEn, newEn]) => {
      const old = words.find(w => w.en === oldEn);
      if (!old) return;
      const oldId = old.id;
      const newId = stableWordId(modeInfo(lang).idPrefix, newEn);
      const current = words.find(w => w.en === newEn);
      if (current) {
        // Az új alak már megvan (pl. másik eszközről): a régi haladás csak akkor költözik, ha az újnak nincs
        if (!hasWordProgress(current) && hasWordProgress(old)) {
          current.stats = old.stats;
          current.bookmarked = !!old.bookmarked;
          if (old.lessonFocus) current.lessonFocus = true;
        }
        appData[lang].words = appData[lang].words.filter(w => w !== old);
      } else {
        old.en = newEn;
        old.id = newId;
      }
      oldToNew.set(oldId, newId);
      changed = true;
    });
  });
  Object.entries(SPLIT_RENAMES).forEach(([lang, splits]) => {
    const words = appData[lang].words;
    splits.forEach(({ from, to, when }) => {
      const old = words.find(w => w.en === from && when(w));
      if (!old || words.some(w => w.en === to)) return;
      const oldId = old.id;
      old.en = to;
      old.id = stableWordId(modeInfo(lang).idPrefix, to);
      oldToNew.set(oldId, old.id);
      changed = true;
    });
  });
  if (oldToNew.size) remapWordReferences(oldToNew);
  if (changed) console.log(`[LexiLearn] Adatjavítás: ${oldToNew.size} átnevezett szó haladása átköltöztetve.`);
  return changed;
}

/* ══════════════════════════════════════════════════════
   STORAGE & INIT  –  V10.5 SPLIT-DB ARCHITEKTÚRA
   4 külön IndexedDB kulcs a gyors, célzott mentésekhez:
     lexi_words     → szótár (csak ritkán változik)
     lexi_stats     → pontszámok, streakek, küldetések
     lexi_playlists → saját listák
     lexi_settings  → mód, téma, szűrők, irányok
══════════════════════════════════════════════════════ */

// V13: beállítás-séma verzió. Az ez alatti verzióról érkezőknél egyszer átállunk sötét módra
// (korábban a világos volt az alapértelmezés, így az elmentett 'light' nem tudatos választás).
const UI_VERSION = 13;

// ── Belső segéd: a beállítások mentési objektuma ────────────────
const _modeSettings = modes => Object.fromEntries(modes.map(lang => [lang, {
  direction:   appData[lang].direction,
  filters:     { ...appData[lang].filters, diff: Array.from(appData[lang].filters.diff) },
  selectedIds: Array.from(appData[lang].selectedIds),
  practiceOptions: appData[lang].practiceOptions
}]));
function _buildSettings() {
  const areas = Object.fromEntries(Object.entries(lastArea).filter(([lang]) => groupOfLang(lang) === 'core'));
  return { lastMode: lastMode.core, lastArea: areas, theme: document.documentElement.getAttribute('data-theme') || 'dark', uiVersion: UI_VERSION, ..._modeSettings(MODES) };
}
// Egy másik adatcsoporté: open, ha a tanuló éppen ezt használja (a következő megnyitás itt folytatja)
const _buildGroupSettings = name => ({ open: groupOfMode(currentMode) === name, ..._modeSettings(DATA_GROUPS[name].modes) });

// Az aktuális állapot a 4 mentési objektumként (a mentés részenként: local-store.js)
const _buildSaveObjects = () => ({ words: snapshotOf('words'), stats: snapshotOf('stats'), playlists: snapshotOf('playlists'), settings: _buildSettings() });

// ── Célzott mentő függvények (processzorkímélő) ──────────────────
// V12: a sync-relevant mentések (words/stats/playlists) trigger-elik a felhő push-t
// V13.178: a mentés a local-store.js-é: egy másik ablak közben mentett haladását nem írja felül
// Mindig egy adatcsoportot mentenek: alapból a nyitott módét
const openGroupName = () => groupOfMode(currentMode);
// HB-04: amíg a mentett haladás nincs beolvasva, a memóriában nem az van: semmi sem írható ki. Hibás indulás után sosem igaz.
let loaded = false;
const canSave = name => loaded || (name !== 'core' && openGroups.has(name));
const pushAfter = async (kind, name = openGroupName()) => { if (!canSave(name)) return; await stores[name].saveLocal(kind); if (window.LexiFirebase) window.LexiFirebase.triggerPush(name); };
const saveWords = name => pushAfter('words', name);
const saveStats = name => pushAfter('stats', name);
const savePlaylists = name => pushAfter('playlists', name);
// Ami a tanuló lépése nélkül keletkezik (a mai napi feladatok): egy megnyitott, de még nem használt nyelvnek ettől nem lesz tára
const saveDaily = (name = openGroupName()) => (name === 'core' ? saveStats(name) : worthSaving(name).then(worth => (worth ? saveStats(name) : undefined)));
async function saveSettings() { /* settings NEM sync-elt */
  if (!loaded) return;
  try {
    // Egy rejtett nyelv beállításai nem változhattak: a helyükön maradnak
    const others = EXTRA_GROUPS.filter(name => DATA_GROUPS[name].modes.some(isShownMode));
    await Promise.all([localforage.setItem(slotKey(KEY.settings), _buildSettings()),
      ...others.map(name => localforage.setItem(slotKey(DATA_GROUPS[name].keys.settings), _buildGroupSettings(name)))]);
  } catch(e) { console.warn('[LexiLearn] saveSettings hiba:', e); }
}

// Egy megnyitott, de még nem használt nyelvnek ne legyen üres tára: a core mindig mentődik, a többi csak, ha van mit
const worthSaving = async name => name === 'core' || hasProgress(DATA_GROUPS[name].modes) || stores[name].hasData();
// Egy csoport minden része; a másik nyelvre váltáskor is (ui/screens.js): onnantól a mentések már annak a csoportnak szólnak
async function saveGroup(name) {
  if (!canSave(name) || !(await worthSaving(name))) return;
  await stores[name].saveLocal(...KINDS);
  if (window.LexiFirebase) window.LexiFirebase.triggerPush(name);
}

// ── Teljes mentés – pl. frissítés előtt ─────────────────────────
async function saveState() {
  if (!loaded) return;
  const others = EXTRA_GROUPS.filter(isGroupOpen).map(async name => { if (await worthSaving(name)) await stores[name].saveLocal(...KINDS); });
  await Promise.all([stores.core.saveLocal(...KINDS), saveSettings(), ...others]);
}

// ── Betöltő segéd: parsed objektumból appData feltöltése ────────
function _applyParsedData(words, stats, playlists, settings, modes = MODES) {
  if (settings?.lastArea) setLastArea(settings.lastArea); // V13.166: nyelvenként az utolsó terület
  modes.forEach(lang => {
    if (words?.[lang])     appData[lang].words = words[lang];
    if (playlists?.[lang]) appData[lang].playlists = playlists[lang];
    if (stats?.[lang]) {
      appData[lang].globalStats  = stats[lang].globalStats  || createEmptyState().globalStats;
      appData[lang].dailyQuests  = stats[lang].dailyQuests  || { date: '', list: [] };
    }
    if (settings?.[lang]) {
      appData[lang].direction = settings[lang].direction || 'en-hu';
      if (settings[lang].filters) {
        // Defaultokkal merge-elünk, hogy új szűrőkulcsok (pl. day) is meglegyenek
        appData[lang].filters = { ...createEmptyState().filters, ...settings[lang].filters };
        appData[lang].filters.diff = new Set(settings[lang].filters.diff || []);
      }
      if (settings[lang].selectedIds) {
        appData[lang].selectedIds = new Set(settings[lang].selectedIds);
      }
      if (settings[lang].practiceOptions) {
        appData[lang].practiceOptions = { ...createEmptyState().practiceOptions, ...settings[lang].practiceOptions };
      }
    }
  });
}

// ── Migrációs lépés: régi monolit objektum → 4 kulcs ────────────
async function _migrateMonolithToSplit(monolit) {
  console.log('[LexiLearn] Migráció: monolit → 4 split kulcs...');
  const words = {}, stats = {}, playlists = {}, settings = {
    lastMode: monolit.lastMode || DEFAULT_MODE,
    theme:    monolit.theme    || 'light'
  };
  MODES.forEach(lang => {
    const d = monolit[lang] || {};
    words[lang]     = d.words     || [];
    playlists[lang] = d.playlists || [];
    stats[lang]     = { globalStats: d.globalStats || createEmptyState().globalStats, dailyQuests: d.dailyQuests || { date: '', list: [] } };
    settings[lang]  = {
      direction:   d.direction   || 'en-hu',
      filters:     { ...(d.filters || createEmptyState().filters), diff: Array.isArray(d.filters?.diff) ? d.filters.diff : [] },
      selectedIds: d.selectedIds || []
    };
  });
  // HB-04: a szavak utoljára (a replaceLocal így írja). A szavak megléte jelzi a kész átalakítást: ha előbb bármelyik írás
  // elbukik, a következő indulás a még meglévő régi mentésből elölről kezdi, és nem marad el a statisztika vagy egy lista
  await localforage.setItem(slotKey(KEY.settings), settings);
  await replaceLocal({ words, stats, playlists });
  // Régi monolit kulcs törlése
  await localforage.removeItem('lexilearn_v5');
  console.log('[LexiLearn] Migráció kész, lexilearn_v5 törölve.');
  return { words, stats, playlists, settings };
}

// ── Fő betöltő ──────────────────────────────────────────────────
// HB-04: ha a mentett haladás nem olvasható be, kivételt dob (StoreError, core/store-check.js), és semmit sem ír. Az app ilyenkor nem
// indul el: az appLoaded nem teljesül, így fiókváltás és szinkron sincs (js/main.js, ui/store-error.js).
async function loadState() {
  try { await openSaved(); } catch (err) {
    loaded = false; // a feldolgozás közben elakadt állapot sem menthető
    openGroups.clear();
    throw err;
  }
}
async function openSaved() {
  await openStore();
  // V13.178: melyik fiók tára van nyitva (profile.js); a régi formátumok csak az utótag nélküli tárban lehetnek
  const profiles = await reading(openProfile);
  const core = reading(readCore);
  const extras = openExtraGroups(profiles, core); // a közös csoporttal egyszerre, hogy az indulás ne legyen lassabb
  const [saved] = await Promise.all([core, extras]);
  loaded = true; // innentől a memóriában a tár tartalma van

  let savedMode = DEFAULT_MODE;
  let savedTheme = 'dark';
  if (saved) {
    savedMode  = saved.settings?.lastMode || DEFAULT_MODE;
    savedTheme = (saved.settings?.uiVersion || 0) < UI_VERSION ? 'dark' : (saved.settings?.theme || 'dark');
    _applyParsedData(saved.words, saved.stats, saved.playlists, saved.settings);
  } else if (currentSlot()) {
    savedTheme = deviceTheme(); // egy fiók első megnyitása: a téma az eszközé marad
    if (!isGuestSlot(currentSlot())) markFresh();
  }

  // V12.4: stabil ID migráció ELŐSZÖR (mielőtt a syncNewWords új szavakat ad hozzá)
  const migrated = migrateToStableIds();
  const renamed = migrateRenamedWords(); // V13.18: a syncNewWords előtt, különben a régi alakot törölné
  syncNewWords();
  syncCustomLists();
  if (migrated || renamed) await saveWords(); // mentsük a migrált ID-ket

  settleLoaded('core');
  if (profiles?.adopt) await adoptProgress().catch(err => console.warn('[LexiLearn] Átvétel:', err)); // a következő megnyitás újra megpróbálja
  applyTheme(savedTheme);
  // V13.176: a mentett módot ellenőrizzük (csak ismert mód; egy ismeretlen vagy sérült érték miatt ne álljon le az app)
  if (groupOfMode(savedMode) !== 'core') savedMode = DEFAULT_MODE;
  rememberMode(savedMode);
  setMode(leftOpen || savedMode, true);
  renderDashboard();
  renderHome();
  renderStorageInfo(); // Tárhely kijelző frissítése
  markLoaded();
  // Amit egy lemaradt ablak egy már átvett vendég tárba írt vissza
  if (profiles) (profiles.spent || []).filter(s => isGuestSlot(s) && s !== currentSlot() && s !== profiles.adopt?.from)
    .forEach(s => Object.values(stores).forEach(store => store.clearSlot(s).catch(() => {})));
}

// A közös csoport a tárból: { words, stats, playlists, settings }, vagy null, ha itt még nincs mentett haladás. Az appData-hoz nem nyúl.
async function readCore() {
  // ═══ 1. LÉPÉS: már split-DB-ben van? (V10.5 formátum) ═══════
  if (!(await localforage.getItem(slotKey(KEY.words))) && !(await migrateOldSave())) return null;
  const [local, settings] = await Promise.all([readLocal(), localforage.getItem(slotKey(KEY.settings))]);
  checkShape(local, MODES);
  return { ...local, settings };
}

// A régi, egyetlen objektumos mentés átalakítása. Igaz, ha volt ilyen. A régi példány csak a kész átalakítás után törlődik.
async function migrateOldSave() {
  if (currentSlot()) return false;
  // ═══ 2. LÉPÉS: V10 monolit localForage kulcs? ═══════════
  const monolitIDB = await localforage.getItem('lexilearn_v5');
  if (monolitIDB) { await _migrateMonolithToSplit(monolitIDB); return true; }
  // ═══ 3. LÉPÉS: V9 localStorage JSON? ═══════════════════
  let old = null;
  try { old = JSON.parse(localStorage.getItem('lexilearn_v5') || 'null'); } catch (err) {
    console.warn('[LexiLearn] V9 mentés: olvashatatlan, a helyén marad:', err); // a recover.html megmutatja
  }
  if (!old || typeof old !== 'object') return false;
  console.log('[LexiLearn] Migráció: localStorage (V9) → split IndexedDB...');
  await _migrateMonolithToSplit(old);
  localStorage.removeItem('lexilearn_v5');
  console.log('[LexiLearn] localStorage törölve.');
  return true;
}

// Egy frissen beolvasott csoport rendbetétele
function settleLoaded(name) {
  const store = stores[name];
  cleanTags(name);
  // V13.178: ha az előző bezárás félbeszakított egy mentést, a haladás innen kerül vissza
  const dropUnsaved = store.takeUnsaved();
  seedSrsAll(name);
  if (dropUnsaved) store.saveLocal(...KINDS).then(ok => { if (ok) dropUnsaved(); });
  store.initLocalStore({ onExternal: () => { CONTENT[name]?.fill(); renderExternal(); } });
}

/* ══════════════════════════════════════════════════════
   A TÖBBI ADATCSOPORT (ma a spanyol)
   Csak ott töltődik be, ahol használatban van: a nyelv látható (core/preview.js), vagy a nyitott tárban már van haladása. Ahol
   nincs használatban, egyetlen kulcsa és felhődokumentuma sem jön létre.
══════════════════════════════════════════════════════ */
const openGroups = new Set(['core']);
const loading = new Map();
let leftOpen = null; // a legutóbb nyitva hagyott, a közös csoporton kívüli mód
const isGroupOpen = name => loaded && openGroups.has(name); // HB-04: egy be nem töltött tár csoportjával sem fiókváltás, sem szinkron nincs

// Igaz, ha a csoport nyitva van. force: akkor is, ha ebben a tárban még nincs haladása (egy átvétel most hozza ide)
function openGroup(name, profiles, { force = false, after = null } = {}) {
  if (openGroups.has(name)) return Promise.resolve(true);
  if (!loading.has(name)) loading.set(name, loadGroup(name, profiles, force, after).finally(() => loading.delete(name)));
  return loading.get(name);
}
async function loadGroup(name, profiles, force, after) {
  const { modes, keys } = DATA_GROUPS[name], store = stores[name];
  const [local, settings] = await reading(async () => {
    if (!force && !modes.some(isShownMode) && !(await store.hasData())) return [];
    return Promise.all([store.readLocal(), localforage.getItem(slotKey(keys.settings))]);
  });
  await after; // induláskor a közös csoport beolvasása: ha az elbukik, ez sem kerül az appba, és nem ír
  if (!local) return false;
  checkShape(local, modes);
  _applyParsedData(local.words, local.stats, local.playlists, settings, modes);
  // Egy fiók tárában, ahol ebből a nyelvből még nincs semmi: ami itt gyűlik, azt a fiók a felhőjével még nem egyeztette
  const ofAccount = currentSlot() ? !isGuestSlot(currentSlot()) : !!profiles?.owner;
  if (ofAccount && !local.words && !local.stats) store.markFresh();
  openGroups.add(name);
  settleLoaded(name);
  if (settings?.open && modes.some(isShownMode)) leftOpen = modes.find(isShownMode);
  return true;
}
// A tananyag, amelyik nem az app része, hanem igény szerint töltődik le
// (more: ami a szavak után, a háttérben jön: a nyelvtan és a feladatok; a hibája a szavakat nem érinti)
const CONTENT = { spanish: { load: loadSpanishWords, fill: fillSpanishWords, state: spanishContentState, more: loadSpanishCourse } };
// Egy terület megnyitásakor (ui/screens.js): a tananyaga letöltődik, beépül, és a képernyők frissülnek. Az indulás erre nem vár.
async function openContent(name) {
  const content = CONTENT[name];
  if (!content || !isGroupOpen(name)) return;
  if (content.state() !== 'ready') {
    if (await content.load()) seedSrsAll(name);
    renderExternal();
  }
  if (content.state() === 'ready') content.more?.();
}
// Hol tart a nyitott terület tananyaga: 'ready' (vagy az app része), 'loading', 'failed'
const contentState = () => CONTENT[openGroupName()]?.state() || 'ready';
function retryContent() {
  openContent(openGroupName());
  renderExternal(); // a letöltés állapota azonnal látszik
}
if (typeof window !== 'undefined') window.addEventListener('online', () => { if (contentState() === 'failed') retryContent(); else CONTENT[openGroupName()]?.more?.(); });

// HB-04: a hibája induláskor az egész indulást megállítja, mint a közös csoporté: egy nyelv haladása sem tűnhet üresnek
async function openExtraGroups(profiles, after = null) {
  for (const name of EXTRA_GROUPS) await openGroup(name, profiles, { after });
}

const deviceTheme = () => { try { return localStorage.getItem('lexi_theme') === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; } };

// V13.178: a bejelentkezés nélküli haladás átvétele a fiókba (js/app/accounts.js kérdezte meg). A forrás csak azután
// törlődik, hogy az összefésült haladás a tárban van; egyszerre egy ablak végzi.
const adoptProgress = () => withLock('lexi-profiles', async () => {
  const rec = await readProfiles();
  if (!rec?.adopt || rec.adopt.to !== currentSlot()) return;
  const { from, to, id } = rec.adopt;
  // Minden csoport, amelyikben a vendégnek van haladása, a rejtett nyelvé is. Bármelyik hibájánál semmi sem törlődik, és a
  // következő megnyitás az egészet megismétli; ami már átkerült, az nem számolódik kétszer (absorbSlot, id)
  const names = ['core'];
  for (const name of EXTRA_GROUPS) if (await stores[name].hasData(from)) { await openGroup(name, rec, { force: true }); names.push(name); }
  const clears = [];
  for (const name of names) {
    const renamed = Object.fromEntries(DATA_GROUPS[name].modes.map(lang => [lang, new Map(Object.entries(RENAMED_WORDS[lang] || {}).map(([was, now]) => [now, was]))]));
    clears.push(await stores[name].absorbSlot(from, id, renamed));
    seedSrsAll(name);
    if (!(await stores[name].saveLocal(...KINDS))) throw new Error('A mentés nem sikerült');
  }
  for (const clear of clears) await clear();
  moveRuns(from, to);
  const next = { ...rec, spent: [...(rec.spent || []), from].filter(isGuestSlot).slice(-5) };
  delete next.adopt;
  await writeProfiles(next);
});

// Egy másik ablakból átvett haladás: ugyanazok a felületek frissülnek, mint a felhőből érkező változásnál
function renderExternal() {
  renderDashboard();
  renderHome();
  if (document.getElementById('screen-stats')?.classList.contains('active')) renderStats();
}

// ── Tárhely méret kijelző ────────────────────────────────────────
async function renderStorageInfo() {
  const el = document.getElementById('storage-info');
  if (!el) return;
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const { usage, quota } = await navigator.storage.estimate();
      const usedMB  = (usage  / 1024 / 1024).toFixed(2);
      const quotaMB = (quota  / 1024 / 1024).toFixed(0);
      const pct     = Math.round((usage / quota) * 100);
      el.innerHTML = `
        <div style="margin-top:10px; padding:10px 0; border-top:1px solid var(--border);">
          <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text-2); margin-bottom:6px;">
            <span>Helyi tárhely (IndexedDB)</span>
            <strong>${usedMB} MB / ${quotaMB} MB (${pct}%)</strong>
          </div>
          <div style="height:6px; background:var(--surface-2); border-radius:3px; overflow:hidden;">
            <div style="width:${pct}%; height:100%; background:${pct > 80 ? 'var(--accent)' : 'var(--primary)'}; border-radius:3px; transition:width 0.5s;"></div>
          </div>
        </div>`;
    }
  } catch(e) { /* storage API nem elérhető */ }
}

// V13.5: a már tanult, de még ütemezés nélküli szavak beosztása (az SRS bevezetésekor egyszer,
// utána csak ha pl. régi eszközről szinkronizált szó érkezik)
// name: csak ez az adatcsoport; nélküle minden megnyitott. Mindegyik a saját tárába ment.
function seedSrsAll(name) {
  return (name ? [name] : [...openGroups]).reduce((n, g) => n + seedGroup(g), 0);
}
function seedGroup(name) {
  CONTENT[name]?.fill(); // a felhőből vagy egy átvételből most jött szavak szövege
  let seeded = 0, backlog = 0, backfilled = 0, reverse = 0, dropped = 0, trimmed = 0;
  DATA_GROUPS[name].modes.forEach(lang => {
    // V13.97: a még meg nem tanult (Tanulás alatt) szó nem lehet az ismétlésben; a régi "Tudom"-kártyák lekerülnek
    dropped += dropLearningCards(appData[lang].words);
    // V13.17: egyszeri átállás az egymás utáni 5 helyes válasz szabályára (a régi, összesítve
    // megtanult szavak megmaradnak). A jelző a statisztikával együtt a felhőbe is szinkronizálódik.
    const gs = appData[lang].globalStats;
    if (gs && !gs.practiceStreakRule) {
      backfilled += backfillPracticeLearned(appData[lang].words);
      gs.practiceStreakRule = true;
    }
    seeded += seedMissing(appData[lang].words);
    backlog += seedPracticeBacklog(appData[lang].words); // V13.27: a régi, csak gyakorlásból megtanult szavak
    // V13.31: fordított kártyák a stabil szavakhoz (kandzsinál az Írás gyakorlás a fordított irány)
    const { reverse: hasReverse, reversePerDay: perDay } = modeInfo(lang);
    if (hasReverse && gs) reverse += seedReverseCards(appData[lang].words, gs, undefined, perDay);
    if (hasReverse) trimmed += trimReverseCards(appData[lang].words, perDay);
  });
  if (seeded > 0) console.log(`[LexiLearn] Ismétlésütemezés: ${seeded} napi tanulásból származó szó beosztva.`);
  if (backlog > 0) console.log(`[LexiLearn] Ismétlésütemezés: ${backlog} gyakorlásból megtanult szó beosztva, napi adagokban.`);
  if (backfilled > 0) console.log(`[LexiLearn] Átállás: ${backfilled} gyakorlásból már megtanult szó megtartva.`);
  if (dropped > 0) console.log(`[LexiLearn] Ismétlésütemezés: ${dropped} tanulás alatti szó kártyája levéve (megtanulás után kap újat).`);
  if (seeded > 0 || backlog > 0 || backfilled > 0 || reverse > 0 || dropped > 0 || trimmed > 0) saveWords(name);
  if (backfilled > 0 || reverse > 0) saveStats(name);
  return seeded + backlog;
}

function cleanTags(name = 'core') {
  let needsSave = false;
  DATA_GROUPS[name].modes.forEach(lang => {
    appData[lang].words.forEach(w => {
      let originalTags = JSON.stringify(w.tags);
      w.tags = (w.tags || []).map(t => {
        let clean = t.trim().toLowerCase();
        if (clean === 'psziog' || clean === 'pszichológ') return 'pszichológia';
        if (clean === 'filosz') return 'filozófia';
        return clean;
      });
      w.tags = [...new Set(w.tags)];
      if (originalTags !== JSON.stringify(w.tags)) needsSave = true;
    });
  });
  if (needsSave) saveWords(name);
}

function syncNewWords() {
  // --- ANGOL SZINKRONIZÁLÁS ÉS TÖRLÉS ---
  if (SAMPLE_WORDS.length > 0) {
    const sampleEnSet = new Set(SAMPLE_WORDS.map(w => w.en));
    
    // MIGRÁCIÓ: A régi system szavak megjelölése az ID alapján
    appData.english.words.forEach(w => {
      if (w.id && (w.id.startsWith('en_') || w.id.startsWith('en_new_'))) {
        if (!w.source) w.source = 'data_js';
      }
    });

    // V13.110: hét angol szó kétszer szerepelt az adatban (alert, celestial, emblem …), egy friss telepítés
    // mindkét példányt elmentette, azonos azonosítóval. Egy marad; a haladás azé, amelyiknek van.
    const firstByEn = new Map();
    appData.english.words = appData.english.words.filter(w => {
      if (w.source !== 'data_js') return true;
      const first = firstByEn.get(w.en);
      if (!first) { firstByEn.set(w.en, w); return true; }
      if (!hasWordProgress(first) && hasWordProgress(w)) { first.stats = w.stats; first.bookmarked = !!w.bookmarked; }
      return false;
    });

    if (appData.english.words.length === 0) {
      appData.english.words = SAMPLE_WORDS.map((w, i) => ({
        id: stableWordId('en', w.en), en: w.en, hu: w.hu, tags: w.tags, diff: w.diff || 'B2', syn: w.syn || '', sentence: w.sentence || '',
        source: 'data_js',
        bookmarked: false,
        stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }
      }));
    } else {
      SAMPLE_WORDS.forEach((srcWord, i) => {
        const existing = appData.english.words.find(w => w.en === srcWord.en);
        if (existing) {
          existing.hu       = srcWord.hu;
          existing.tags     = srcWord.tags;
          existing.diff     = srcWord.diff || 'B2';
          existing.syn      = srcWord.syn || '';
          existing.sentence = srcWord.sentence || '';
          existing.source   = 'data_js';
          if (existing.bookmarked === undefined) existing.bookmarked = false;
        } else {
          appData.english.words.push({
            id: stableWordId('en', srcWord.en),
            en: srcWord.en, hu: srcWord.hu, tags: srcWord.tags,
            diff: srcWord.diff || 'B2', syn: srcWord.syn || '', sentence: srcWord.sentence || '',
            source: 'data_js',
            bookmarked: false,
            stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }
          });
        }
      });
      // TÖRLÉS: Most már a "pherhaps" is törlődni fog, mert a fenti migráció megjelölte
      appData.english.words = appData.english.words.filter(w =>
        w.source !== 'data_js' || sampleEnSet.has(w.en)
      );
    }
  }
  
  // --- JAPÁN ÉS KANDZSI SZINKRONIZÁLÁS (Javítva) ---
  // V13.3: eval helyett a data-registry.js által összegyűjtött leckék
  const mergeText = (left, right) => {
    const parts = [...String(left || '').split(';'), ...String(right || '').split(';')].map(s => s.trim()).filter(Boolean);
    return [...new Set(parts)].join('; ');
  };
  const lessonValues = value => (Array.isArray(value) ? value : [value])
    .map(Number).filter(n => Number.isFinite(n) && n >= 1);
  // V13.45: írásmódok egyesítése (以下 + 烏賊 → 以下・烏賊), ismétlés nélkül
  const joinWritings = (...writings) => [...new Set(writings.flatMap(w => String(w || '').split('・')).map(s => s.trim()).filter(Boolean))].join('・');
  // Homográfnál a másik szó jelentései a lecke jelentése után; ami a leckében már szerepel
  // (zárójeles megjegyzés nélkül is, pl. cikk = cikk (újságban)), nem ismétlődik
  const meaningCore = s => s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const appendMeanings = (first, second) => {
    const parts = String(first || '').split(';').map(s => s.trim()).filter(Boolean);
    const cores = new Set(parts.map(meaningCore));
    String(second || '').split(';').map(s => s.trim()).filter(Boolean).forEach(p => {
      if (!cores.has(meaningCore(p))) { parts.push(p); cores.add(meaningCore(p)); }
    });
    return parts.join('; ');
  };
  // A két könyvben ismétlődő olvasatok egyetlen alkalmazásbeli rekordot kapnak.
  // A jelentések, témakörök és leckecímkék összeadódnak, így pl. ugyanaz a szó
  // mindkét érintett lecke szűrőjében megjelenik.
  const dekiruByKana = new Map();
  DEKIRU_LESSONS.flat().forEach(w => {
    const merged = dekiruByKana.get(w.kana) || { ...w, lesson: [], tags: [] };
    merged.lesson = [...new Set([...lessonValues(merged.lesson), ...lessonValues(w.lesson)])].sort((a, b) => a - b);
    merged.tags = [...new Set([...(merged.tags || []), ...(w.tags || [])])];
    merged.hu = mergeText(merged.hu, w.hu);
    merged.kanji = joinWritings(merged.kanji, w.kanji); // V13.45: csak a homográfoknál van (lásd lent)
    if (!merged.romaji && w.romaji) merged.romaji = w.romaji;
    if (!merged.jlpt || Number(w.jlpt?.slice(1)) < Number(merged.jlpt?.slice(1))) merged.jlpt = w.jlpt;
    dekiruByKana.set(w.kana, merged);
  });
  const DEKIRU_WORDS = [...dekiruByKana.values()];

  // Megjelöljük a régi japán/kandzsi szavakat is a törléshez
  appData.japanese.words.forEach(w => {
    if (w.id && (w.id.startsWith('ja_') || w.id.startsWith('ja_dek_'))) {
      if (!w.source) w.source = w.id.includes('dek') ? 'dekiru' : 'data_js';
    }
  });

  DEKIRU_WORDS.forEach(w => {
    const lessons = lessonValues(w.lesson);
    let existingWord = appData.japanese.words.find(x => x.en === w.kana);
    if (!existingWord) {
      appData.japanese.words.push({
        id: stableWordId('ja', w.kana),
        en: w.kana, hu: w.hu, romaji: w.romaji, tags: w.tags || [], diff: w.jlpt || 'N5',
        ...(w.kanji ? { kanji: w.kanji } : {}),
        lesson: lessons, source: 'dekiru', sentence: '',
        bookmarked: false,
        stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }
      });
    } else {
      // V13.45: a lecke az adatfájlból jön (a két könyv már egyesítve); a mentettel összefésülve egy
      // adatjavítás után a régi lecke megmaradna (pl. a szétválasztott しでん a 47. leckében is ott maradt volna)
      existingWord.lesson = lessons;
      existingWord.source = 'dekiru';
      existingWord.hu = mergeText(fixMeaning(existingWord.en, existingWord.hu), w.hu);
      // V13.45: a témakör az adatfájlból jön (a két könyv címkéi már egyesítve). Korábban a mentett
      // címkékhez fűződött, így egy téves címke (pl. いか: ételek) a javítás után is megmaradt.
      existingWord.tags = [...(w.tags || [])];
      if (w.kanji) existingWord.kanji = w.kanji;
      if (w.romaji) existingWord.romaji = w.romaji; // V13.18: az adatfájl az irányadó (romaji-javítások)
      if (existingWord.bookmarked === undefined) existingWord.bookmarked = false;
    }
  });

  // V13.45: ha egy Dekiru-szó kanája egy JAPANESE_WORDS / N3 szóéval egyezik, egy kártya lesz belőlük.
  // Ugyanaz a szó (もくてき = 目的): a jelentés és az írásmód az N3 adatából jön, ahogy eddig. Más szó
  // (homográf, a Dekiru-rekordnak saját, eltérő írásmódja van, pl. いか = 以下 / 烏賊): a lecke
  // jelentése marad elöl, utána a másik szóé, ahogy az いる / かける több leckés jelentései is
  // egymás után állnak, és mindkét írásmód látszik. A szó mindkét esetben Dekiru-szó marad (source),
  // így a Statisztika lecke-nézete is számolja. Listázás: node tools/homographs.mjs
  JAPANESE_WORDS.forEach((w, i) => {
    let existingWord = appData.japanese.words.find(x => x.en === w.kana);
    const lessonWord = dekiruByKana.get(w.kana);
    if (existingWord && lessonWord?.kanji && lessonWord.kanji !== (w.kanji || '')) {
      existingWord.hu = appendMeanings(lessonWord.hu, w.hu);
      existingWord.kanji = joinWritings(lessonWord.kanji, w.kanji);
      if (existingWord.bookmarked === undefined) existingWord.bookmarked = false;
      return;
    }
    if (!existingWord) {
      appData.japanese.words.push({
        id: stableWordId('ja', w.kana),
        en: w.kana, hu: w.hu, romaji: w.romaji, tags: w.tags || [], diff: w.jlpt || 'N5',
        ...(w.kanji ? { kanji: w.kanji } : {}), // V13.7: írásmód (az N3 szavaknál)
        source: 'data_js', sentence: '',
        bookmarked: false,
        stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }
      });
    } else {
      existingWord.hu = w.hu;
      existingWord.source = lessonWord ? 'dekiru' : 'data_js';
      if (w.kanji) existingWord.kanji = w.kanji;
      // V13.47: a nem Dekiru-szavak romajija is az adatfájlból jön (romaji-javítás, pl. あんないじょ)
      if (!lessonWord && w.romaji) existingWord.romaji = w.romaji;
      if (existingWord.bookmarked === undefined) existingWord.bookmarked = false;
    }
  });

  // Japán törlési logika
  const sampleJpSet = new Set(JAPANESE_WORDS.map(w => w.kana));
  const dekiruSet = new Set(DEKIRU_WORDS.map(w => w.kana));
  appData.japanese.words = appData.japanese.words.filter(w => 
    (w.source !== 'data_js' && w.source !== 'dekiru') || 
    (w.source === 'data_js' && sampleJpSet.has(w.en)) ||
    (w.source === 'dekiru' && dekiruSet.has(w.en))
  );

  // Kandzsi frissítés és törlés
  const sampleKjSet = new Set(KANJI_DATA.map(w => w.kanji));
  appData.kanji.words.forEach(w => {
    if (w.id && w.id.startsWith('kj_') && !w.source) w.source = 'data_js';
  });

  KANJI_DATA.forEach((w, i) => {
    let existingWord = appData.kanji.words.find(x => x.en === w.kanji);
    if (!existingWord) {
      appData.kanji.words.push({
        id: stableWordId('kj', w.kanji),
        en: w.kanji, hu: w.meaning, romaji: w.romaji, onyomi: w.onyomi, kunyomi: w.kunyomi,
        tags: w.tags || [], lesson: w.lesson, diff: w.jlpt || 'N5',
        source: 'data_js', sentence: '',
        bookmarked: false,
        stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }
      });
    } else {
      existingWord.hu = w.meaning;
      existingWord.lesson = w.lesson;
      existingWord.tags = w.tags || []; // tags szinkronizálása az adatbázisból
      existingWord.source = 'data_js';
      if (existingWord.bookmarked === undefined) existingWord.bookmarked = false;
    }
  });

  appData.kanji.words = appData.kanji.words.filter(w => 
    w.source !== 'data_js' || sampleKjSet.has(w.en)
  );

  // --- V13.23: RADIKÁLOK (radicals_data.js) ---
  // en: a radikál, hu: magyar jelentés, romaji: a busu-név (pl. ninben), lecke: a Radikál-útvonal leckéje
  // (V13.24; path: a helye az útvonalon), diff: a JLPT-szint, ha a radikál önálló kandzsiként is az, különben '–'
  const kanjiChars = new Set(KANJI_DATA.map(k => k.kanji));
  const radicalSet = new Set(RADICALS_DATA.map(r => r.radical));
  RADICALS_DATA.forEach(r => {
    const fields = {
      hu: r.hu, romaji: r.romaji, onyomi: r.onyomi || '', kunyomi: r.kunyomi || '',
      diff: r.jlpt || '–', lesson: r.lesson, path: r.path, strokes: r.strokes, kangxi: r.id,
      tags: [kanjiChars.has(r.radical) ? 'önálló kandzsi is' : 'csak elemként']
    };
    const existing = appData.radicals.words.find(x => x.en === r.radical);
    if (!existing) {
      appData.radicals.words.push({
        id: stableWordId('rad', r.radical), en: r.radical, ...fields, source: 'data_js', sentence: '',
        bookmarked: false, stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }
      });
    } else {
      Object.assign(existing, fields, { source: 'data_js' });
      if (existing.bookmarked === undefined) existing.bookmarked = false;
    }
  });
  appData.radicals.words = appData.radicals.words.filter(w => w.source !== 'data_js' || radicalSet.has(w.en));
}

/* ══════════════════════════════════════════════════════
   MY_CUSTOM_LISTS BEOLVASÓ (data.js → playlists)
   Ha a data.js-ben definiálsz MY_CUSTOM_LISTS tömböt,
   ez a függvény automatikusan betölti őket mint saját listákat.
   Mindig szinkronizál, tehát ha módosítod a data.js-t, az 
   app is frissül a következő betöltéskor.
══════════════════════════════════════════════════════ */
function syncCustomLists() {
  // Először töröljük az összes korábban data.js-ből betöltött listát.
  // Így ha törölsz egyet a data.js-ből, a localStorage-ból is eltűnik.
  appData.english.playlists = appData.english.playlists.filter(p => p.source !== 'data_js');

  if (typeof MY_CUSTOM_LISTS === 'undefined' || !Array.isArray(MY_CUSTOM_LISTS)) return;

  MY_CUSTOM_LISTS.forEach(list => {
    if (!list.id || !list.name || !Array.isArray(list.words)) return;
    const wordIds = list.words
      .map(enWord => appData.english.words.find(w => w.en === enWord))
      .filter(Boolean)
      .map(w => w.id);
    appData.english.playlists.push({
      id: list.id,
      name: list.name,
      icon: list.icon || '',
      wordIds: wordIds,
      source: 'data_js'
    });
  });
}

export { UI_VERSION, _applyParsedData, _buildSaveObjects, _migrateMonolithToSplit, cleanTags, contentState, isGroupOpen, loadState, migrateToStableIds, openContent, openExtraGroups, renderStorageInfo, retryContent, saveDaily, saveGroup, savePlaylists, saveSettings, saveState, saveStats, saveWords, stableWordId, syncCustomLists, syncNewWords, seedSrsAll, worthSaving, RENAMED_WORDS, migrateRenamedWords };
