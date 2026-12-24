// LexiLearn – ui/screens.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { currentMode, setCurrentMode, state } from '../core/state.js';
import { groupOfMode, modeInfo } from '../core/modes.js';
import { openContent, saveGroup, saveSettings } from '../core/storage.js';
import { renderProfile } from '../features/profile.js';
import { renderHome } from '../habit/home.js';
import { validateDayFilter } from '../library/filters.js';
import { renderDashboard } from '../library/list.js';
import { closeLibraryOverlays, resetTagQuery } from '../library/menus.js';
import { renderStats } from '../stats/view.js';
import { renderGoalScreen } from '../goal/view.js';
import { renderWeekScreen } from '../stats/week.js';
import { renderLessonsScreen } from '../practice/lesson-tests-screen.js';
import { renderGrammarScreen } from '../features/grammar-screen.js';
import { renderKanaSelect } from '../kana/views.js';
import { renderConjScreen } from '../conj/practice.js';
import { renderCounterScreen } from '../counter/practice.js';
import { renderDatetimeScreen } from '../datetime/practice.js';
import { renderSentenceScreen } from '../sentence/practice.js';
import { renderListeningScreen } from '../listening/practice.js';
import { renderPatternsScreen } from '../patterns/practice.js';
import { renderProductionScreen } from '../production/practice.js';
import { renderMasuScreen } from '../masu/practice.js';
import { renderModulesScreen } from '../features/modules-screen.js';
import { renderEsGrammar, renderEsModule } from '../spanish/modules.js';
import { pathOnScreen } from '../path/session.js';
import { renderPathScreen } from '../path/view.js';
import { examOnScreen, renderExamScreen } from '../exam/practice.js';
import { renderNavPickers } from './nav.js';
import { readingOnScreen } from '../reading/views.js';

/* ══════════════════════════════════════════════════════
   MÓD VÁLTÁSA ÉS ZÁSZLÓK CSERÉJE
══════════════════════════════════════════════════════ */
// V13.166: a fejlécben a nyelv és a tanulási terület választója mutatja a módot (az öt módgomb helyett)
function applyMode(mode) {
  if (!setCurrentMode(mode)) return false; // ismeretlen mód: minden marad
  renderNavPickers();
  renderNavBar(); // V13.174: a Modulok menüpont csak ott, ahol vannak modulok (japán szókincs, spanyol)
  // V13.139: Kana módban a Kezdőlap, a Gyakorlás és a Statisztika a saját kana nézetét mutatja
  document.body.classList.toggle('mode-kana', mode === 'kana');
  // V13.176: Olvasmányok módban a Kezdőlap a könyvtár, a Statisztika az olvasás haladása
  document.body.classList.toggle('mode-reading', mode === 'reading');

  // V13.1: a szűrők állapota a state-ben él (a pillák és menük abból renderelnek);
  // itt csak a keresőmezőt és a nyitott menüket / dokkot igazítjuk az új módhoz
  closeLibraryOverlays();
  resetTagQuery();
  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.value = state.filters.search || '';
  validateDayFilter();
  openContent(groupOfMode(mode)); // az igény szerint letöltött tananyag (spanyol); a képernyők a megérkezésekor frissülnek
  return true;
}

// Másik adatcsoportba (japánról spanyolra) váltva az eddigi haladása is a tárba kerül: a további mentések már az újnak szólnak
function saveLeft(from) {
  if (groupOfMode(from) !== groupOfMode(currentMode)) saveGroup(groupOfMode(from));
}

function setMode(mode, isInit = false) {
  const from = currentMode;
  if (!applyMode(mode)) return;
  if (!isInit) {
    saveLeft(from);
    saveSettings(); // Módváltás csak beállítást érint
    renderDashboard();
    renderModulesScreen(); // V13.174: más területen a kártyák helyett egy mondat (régi kártya nem marad a képernyőn)
    // V13: a módváltó a globális fejlécben van → az éppen látható képernyőt is frissítjük
    const active = document.body.dataset.screen;
    // V13.174: a modulok csak a saját területükön vannak: máshol a Modulok képernyőről és a modulok
    // képernyőiről a Kezdőlap nyílik (az alsó sávban sincs Modulok)
    if (!opensIn(active, mode)) { showScreen('home'); return; }
    // V13.176: az olvasó csak az Olvasmányok területen, a Gyakorlás ott nincs: mindkettőről a Kezdőlap nyílik
    if ((active === 'reader' && mode !== 'reading') || (mode === 'reading' && READING_HIDDEN.has(active))) { showScreen('home'); return; }
    if (active === 'home')    renderHome();
    if (active === 'stats')   renderStats();
    if (active === 'profile') renderProfile();
    if (active === 'goal')    renderGoalScreen();
    if (active === 'week')    renderWeekScreen();
    if (active === 'lessons') renderLessonsScreen();
    if (active === 'grammar') renderGrammarScreen();
    if (active === 'kanasel') renderKanaSelect();
    if (active === 'kanaquiz') showScreen('dashboard'); // módváltáskor a kana kör véget ér
    if (active === 'grammarquiz') showScreen('dashboard');
    if (active === 'coursequiz') showScreen('dashboard'); // V13.149
    if (active === 'conj') renderConjScreen();
    if (active === 'conjquiz') openModules();
    if (active === 'counter') renderCounterScreen(); // V13.152
    if (active === 'counterquiz') openModules();
    if (active === 'datetime') renderDatetimeScreen(); // V13.153
    if (active === 'datetimequiz') openModules();
    if (active === 'sentence') renderSentenceScreen(); // V13.157
    if (active === 'sentencequiz') openModules();
    if (active === 'listening') renderListeningScreen(); // V13.158
    if (active === 'listeningquiz') openModules();
    if (active === 'patterns') renderPatternsScreen(); // V13.159
    if (active === 'patternsquiz') openModules();
    if (active === 'production') renderProductionScreen(); // V13.160
    if (active === 'productionquiz') openModules();
    if (active === 'masu') renderMasuScreen(); // V13.161
    if (active === 'masuquiz') openModules();
    if (active === 'path') { if (mode === 'japanese') renderPathScreen(); else showScreen('home'); } // V13.163: az út csak japán módban
    if (active === 'exam') renderExamScreen(); // V13.164
    if (active === 'examquiz') openModules();
  }
}

/* ══════════════════════════════════════════════════════
   SCREEN MANAGEMENT & DASHBOARD
══════════════════════════════════════════════════════ */
const SCREENS = {
  home: 'screen-home', dashboard: 'screen-dashboard', practice: 'screen-practice',
  modules: 'screen-modules', // V13.174: Modulok (az alsó sáv saját menüpontja, japán szókincs és spanyol módban)
  roundend: 'screen-round-end', stats: 'screen-stats', profile: 'screen-profile',
  goal: 'screen-goal', // V13.6: a Statisztika alképernyője (a navigációban a Statisztika marad kiemelve)
  week: 'screen-week', // V13.13: heti összefoglaló, szintén a Statisztika alatt
  lessons: 'screen-lessons', // V13.124: Lecke-zárások, a Gyakorlás alatt
  grammar: 'screen-grammar', // V13.134: Nyelvtan (N3 témakörök és a Dekiru leckéi), a Gyakorlás alatt
  kanaquiz: 'screen-kana-quiz', // V13.139: a kana kör (fejléc és alsó menü nélkül)
  kanasel: 'screen-kana-select', // V13.139: kanák kiválasztása a táblából, a Gyakorlás alatt
  grammarquiz: 'screen-grammar-quiz', // V13.141: a nyelvtani gyakorlás köre (fejléc és alsó menü nélkül)
  coursequiz: 'screen-course-quiz', // V13.149: a lecke körei (fejléc és alsó menü nélkül)
  conj: 'screen-conj', // V13.145: Ragozás (a Gyakorlás alatt)
  conjquiz: 'screen-conj-quiz', // V13.145: a ragozás köre (fejléc és alsó menü nélkül)
  counter: 'screen-counter', // V13.152: Számlálók (a Gyakorlás alatt)
  counterquiz: 'screen-counter-quiz', // V13.152: a számlálók köre (fejléc és alsó menü nélkül)
  datetime: 'screen-datetime', // V13.153: Dátum és idő (a Gyakorlás alatt)
  datetimequiz: 'screen-datetime-quiz', // V13.153: a dátum és idő köre (fejléc és alsó menü nélkül)
  sentence: 'screen-sentence', // V13.157: Mondat-Mester (a Gyakorlás alatt)
  sentencequiz: 'screen-sentence-quiz', // V13.157: a Mondat-Mester köre (fejléc és alsó menü nélkül)
  listening: 'screen-listening', // V13.158: Hallás & Kiejtés (a Gyakorlás alatt)
  listeningquiz: 'screen-listening-quiz', // V13.158: a Hallás & Kiejtés köre (fejléc és alsó menü nélkül)
  patterns: 'screen-patterns', // V13.159: Nyelvtani minták (a Gyakorlás alatt)
  patternsquiz: 'screen-patterns-quiz', // V13.159: a Nyelvtani minták köre (fejléc és alsó menü nélkül)
  production: 'screen-production', // V13.160: Szabad fordítás (a Gyakorlás alatt)
  productionquiz: 'screen-production-quiz', // V13.160: a Szabad fordítás köre (fejléc és alsó menü nélkül)
  masu: 'screen-masu', // V13.161: Alap igék (a Gyakorlás alatt)
  masuquiz: 'screen-masu-quiz', // V13.161: az Alap igék köre (fejléc és alsó menü nélkül)
  path: 'screen-path', // V13.163: a tanulási út (a Kezdőlap alatt)
  exam: 'screen-exam', // V13.164: Dolgozatok (a Gyakorlás alatt)
  examquiz: 'screen-exam-quiz', // V13.164: a dolgozat köre (fejléc és alsó menü nélkül)
  esmodule: 'screen-es-module', // egy spanyol modul oldala (a Modulok alatt)
  esgrammar: 'screen-es-grammar', // egy spanyol nyelvtani elem magyarázata (a Modulok alatt)
  esquiz: 'screen-es-quiz', // a spanyol modulok köre (fejléc és alsó menü nélkül)
  reader: 'screen-reader' // V13.176: az olvasmány olvasója (a Kezdőlap, azaz a könyvtár alatt)
};
// Az alképernyők szülője az alsó sávban (az ő menüpontja kiemelt). V13.174: a modulok képernyői a Modulok alatt
// (onnan nyílnak, és oda térnek vissza); a kanák kiválasztása a Gyakorlás alatt marad
const NAV_PARENT = { goal: 'stats', week: 'stats', lessons: 'modules', grammar: 'modules', kanasel: 'dashboard', conj: 'modules', counter: 'modules', datetime: 'modules', sentence: 'modules', listening: 'modules', patterns: 'modules', production: 'modules', masu: 'modules', path: 'home', exam: 'modules', esmodule: 'modules', esgrammar: 'modules', reader: 'home' };
// A Modulok képernyő és a modulok képernyői: a spanyoléi csak spanyol, a többi csak japán szókincs módban nyílik, maga a
// Modulok képernyő mindkettőben
const MODULE_SCREENS = new Set(['modules', ...Object.keys(NAV_PARENT).filter(k => NAV_PARENT[k] === 'modules')]);
const SPANISH_SCREENS = new Set(['esmodule', 'esgrammar', 'esquiz']);
function opensIn(key, mode) {
  if (key === 'modules') return !!modeInfo(mode)?.modules;
  if (SPANISH_SCREENS.has(key)) return mode === 'spanish';
  return !MODULE_SCREENS.has(key) || mode === 'japanese';
}
// V13.176: az Olvasmányok területen nincs Gyakorlás (és a hozzá tartozó kör-képernyők)
const READING_HIDDEN = new Set(['dashboard', 'practice', 'roundend', 'kanasel', 'kanaquiz', 'grammarquiz', 'coursequiz']);

// V13.174: az alsó sáv: Kezdőlap, Gyakorlás, Modulok (japán szókincs és spanyol módban), Statisztika. Az aktív menüpont
// (vagy az alképernyő szülője) kiemelt, mögötte az üveg lencse a látható menüpontok közt csúszik (--nav-i, --nav-n).
// Ha a képernyőnek nincs menüpontja (Profil), a lencse eltűnik.
function renderNavBar(screen) {
  if (typeof document === 'undefined') return;
  const key = screen || document.body.dataset.screen || 'home';
  // V13.174: a Profil a fejléc fiókgombjáról nyílik, a Profil képernyőn a gomb jelzi az aktív helyet
  const acct = document.getElementById('account-btn');
  if (acct) {
    const onProfile = key === 'profile';
    acct.classList.toggle('is-active', onProfile);
    if (onProfile) acct.setAttribute('aria-current', 'page'); else acct.removeAttribute('aria-current');
  }
  const nav = document.getElementById('bottom-nav');
  if (!nav) return;
  const mods = nav.querySelector('[data-screen="modules"]');
  if (mods) mods.hidden = !opensIn('modules', currentMode);
  const dash = nav.querySelector('[data-screen="dashboard"]');
  if (dash) dash.hidden = currentMode === 'reading'; // V13.176: olvasásnál csak a Kezdőlap és a Statisztika
  const items = [...nav.querySelectorAll('.nav-item[data-screen]')];
  const navKey = NAV_PARENT[key] || key;
  items.forEach(btn => {
    const isActive = !btn.hidden && btn.dataset.screen === navKey;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
  });
  const shown = items.filter(btn => !btn.hidden);
  const navIndex = shown.findIndex(btn => btn.dataset.screen === navKey);
  nav.style.setProperty('--nav-n', shown.length);
  if (navIndex >= 0) nav.style.setProperty('--nav-i', navIndex);
  nav.classList.toggle('no-lens', navIndex < 0);
}

function showScreen(name) {
  let key = SCREENS[name] ? name : 'home';
  if (!opensIn(key, currentMode)) key = 'home'; // V13.174: a modulok csak a saját területükön
  if ((key === 'reader' && currentMode !== 'reading') || (currentMode === 'reading' && READING_HIDDEN.has(key))) key = 'home'; // V13.176
  readingOnScreen(key); // V13.176: az olvasóból elmenve a pozíció mentődik
  pathOnScreen(key); // V13.163: a tanulási út lépésének munkamenete a kör képernyőjén kívül véget ér
  examOnScreen(key); // V13.164: a futó dolgozat a kör képernyőjén kívül elmentődik és megáll
  closeLibraryOverlays();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(SCREENS[key]);
  if (target) target.classList.add('active');

  // A body data-screen attribútuma vezérli a fejléc / alsó navigáció láthatóságát (CSS)
  document.body.dataset.screen = key;
  renderNavBar(key);
  window.scrollTo(0, 0);

  if (key === 'home') renderHome();
  if (key === 'dashboard') renderDashboard();
  if (key === 'modules') renderModulesScreen();
  if (key === 'stats') renderStats();
  if (key === 'profile') renderProfile();
  if (key === 'goal') renderGoalScreen();
  if (key === 'week') renderWeekScreen();
  if (key === 'lessons') renderLessonsScreen();
  if (key === 'grammar') renderGrammarScreen();
  if (key === 'kanasel') renderKanaSelect();
  if (key === 'conj') renderConjScreen();
  if (key === 'counter') renderCounterScreen();
  if (key === 'datetime') renderDatetimeScreen();
  if (key === 'sentence') renderSentenceScreen();
  if (key === 'listening') renderListeningScreen();
  if (key === 'patterns') renderPatternsScreen();
  if (key === 'production') renderProductionScreen();
  if (key === 'masu') renderMasuScreen();
  if (key === 'esmodule') renderEsModule();
  if (key === 'esgrammar') renderEsGrammar();
  if (key === 'path') renderPathScreen();
  if (key === 'exam') renderExamScreen();
}

// V13.166: a nyelv- és a területválasztó ide visz: a terület kezdőoldala, az alsó menüben a Kezdőlap.
// Más módnál a mód vált (a mentett adatokhoz nem nyúl), az éppen látható képernyőt nem rajzolja újra fölöslegesen.
function openArea(mode) {
  if (mode !== currentMode) {
    const from = currentMode;
    if (!applyMode(mode)) return; // ismeretlen vagy rejtett terület: marad minden, ahogy volt
    saveLeft(from);
    saveSettings();
    renderDashboard();
  }
  showScreen('home');
}

// V13.174: a Modulok képernyő (a modulok vissza gombja és a körből kilépés ide visz; más területen a Kezdőlap)
function openModules() {
  showScreen('modules');
}

export { MODULE_SCREENS, NAV_PARENT, SCREENS, openArea, openModules, renderNavBar, setMode, showScreen };
