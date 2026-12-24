// LexiLearn – core/state.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
// V13.178: hogy milyen nyelv és mód van, azt a core/modes.js írja le; itt csak az állapotuk él
import { ALL_MODES, DATA_GROUPS, DEFAULT_MODE, LANG_AREAS, MODE_INFO, WORD_MODES, groupOfMode, isKnownMode, langOfMode, modeInfo } from './modes.js';
import { SHOWN_LANGS, isShownMode } from './preview.js';

/* ══════════════════════════════════════════════════════
   MULTI-LANGUAGE ÁLLAPOTTÉR & KÜLDETÉSEK
══════════════════════════════════════════════════════ */
function createEmptyState() {
  return {
    words: [], playlists: [], selectedIds: new Set(),
    // lesson: 'all' vagy a kiválasztott leckék tömbje; status: 'all' | 'new' | 'learning' | 'learned'
    filters: { search: '', tags: [], diff: new Set(), lesson: 'all', status: 'all', day: 'all', sort: 'az', list: 'all' },
    direction: 'en-hu', activeViewTab: 'words',
    practiceOptions: { type: 'classic', count: 20, order: 'random' }, // V13.1: a Gyakorlás dokk beállításai
    practice: { roundNumber: 0, roundWords: [], currentIdx: 0, errorList: [], roundCorrect: 0, roundWrong: 0, roundStartTime: 0, sessionStartTime: 0, sessionCorrect: 0, sessionWrong: 0, type: 'classic', currentSentenceObj: null },
    globalStats: { totalSessions: 0, totalCorrect: 0, totalWrong: 0, sessionHistory: [], studyDays: {}, recordStreak: 0, lastStudiedTopic: null },
    dailyQuests: { date: '', list: [] }
  };
}

// A szavas módok (saját szavakkal és mentett haladással)
const MODES = WORD_MODES;
// Minden módnak van állapota. A nem szavas módoké (V13.139 Kana, V13.176 Olvasmányok) nem mentődik és nem szinkronizál: csak azért
// van, hogy a módváltás egységes maradjon; a haladásuk a japán mód statisztikájában él (globalStats.kana, globalStats.reading)
let appData = Object.fromEntries(ALL_MODES.map(mode => [mode, createEmptyState()]));
// V12: a firebase-sync.js (type=module) ezen keresztül éri el az adatokat
window.appData = appData;

let currentMode = DEFAULT_MODE;
let state = appData[currentMode]; 

function diffOrder(d) {
  const map = {A1:0.5, A2:0.8, B1:1, B2:2, C1:3, C2:4, N5:1, N4:2, N3:3, N2:4, N1:5, '–':6}; // '–': JLPT-n kívüli radikál
  return map[d] ?? 0;
}
const MODE_LABELS = Object.fromEntries(ALL_MODES.map(mode => [mode, MODE_INFO[mode].label]));

// V13.23: az egy karakteres módok (kandzsi, radikál) közös megjelenése: nagy írásjegy, on/kun olvasat
const isCharMode = (mode = currentMode) => !!modeInfo(mode)?.char;
// Mértékegység a szövegekben: „12 kanji”, „12 radikál”, „12 szó”
const unitOf = (mode = currentMode) => modeInfo(mode)?.unit ?? 'szó';
// V13.26: a „Új … tanulása” gomb többes száma módonként (alapból: szavak)
const NEW_ITEMS = Object.fromEntries(WORD_MODES.map(mode => [mode, MODE_INFO[mode].newItems]));

// V13.166: kétlépcsős navigáció: előbb a nyelv (angol, japán), azon belül a tanulási terület (ez a mód).
// A japán nyelv területei: Szókincs (japanese), Kandzsi, Radikál, Kana, V13.176-tól Olvasmányok; az angolé csak a Szókincs.
// Az ismeretlen mód nyelve null, nem a japán
const langOf = (mode = currentMode) => langOfMode(mode);
// Nyelvenként az utoljára használt terület (a lexi_settings-ben mentődik, a tanulási adatokhoz nem nyúl); alapból az első
const lastArea = Object.fromEntries(SHOWN_LANGS.map(lang => [lang, LANG_AREAS[lang][0]]));
function setLastArea(src) {
  SHOWN_LANGS.forEach(lang => { if (LANG_AREAS[lang].includes(src?.[lang])) lastArea[lang] = src[lang]; });
}

// Adatcsoportonként az utoljára használt mód: a közös beállítások (lexi_settings) csak a saját csoportjuk módját tárolják
const lastMode = Object.fromEntries(Object.entries(DATA_GROUPS).map(([name, g]) => [name, g.modes[0]]));
const rememberMode = mode => { lastMode[groupOfMode(mode)] = mode; };

// V13.3: a módváltás egyetlen helye (ES modulban a state/currentMode élő kötés, kívülről nem írható)
// Ismeretlen vagy rejtett (core/preview.js) módra nem vált: a mostani marad, és hamisat ad vissza.
function setCurrentMode(mode) {
  if (!isKnownMode(mode)) { console.warn('[LexiLearn] Ismeretlen mód, a mostani marad:', mode); return false; }
  if (!isShownMode(mode)) { console.warn('[LexiLearn] Rejtett mód, a mostani marad:', mode); return false; }
  currentMode = mode;
  state = appData[currentMode];
  lastArea[langOf(mode)] = mode; // V13.166
  rememberMode(mode);
  return true;
}

// A tanult nyelvű szó lang jelölése, ahol a szó önmagában áll. A japán és az angol képernyők a saját, régi jelölésüket tartják.
const srcLang = () => (langOf() === 'spanish' ? ' lang="es"' : '');

export { LANG_AREAS, MODES, MODE_LABELS, NEW_ITEMS, appData, createEmptyState, currentMode, diffOrder, isCharMode, langOf, lastArea, lastMode, rememberMode, setCurrentMode, setLastArea, srcLang, state, unitOf };
