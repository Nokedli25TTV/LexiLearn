// LexiLearn – ui/screens.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { currentMode, setCurrentMode, state } from '../core/state.js';
import { saveSettings } from '../core/storage.js';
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
import { setPracticeViewValue } from '../features/practice-views.js';
import { pathOnScreen } from '../path/session.js';
import { renderPathScreen } from '../path/view.js';
import { examOnScreen, renderExamScreen } from '../exam/practice.js';
import { renderNavPickers } from './nav.js';

/* ══════════════════════════════════════════════════════
   MÓD VÁLTÁSA ÉS ZÁSZLÓK CSERÉJE
══════════════════════════════════════════════════════ */
// V13.166: a fejlécben a nyelv és a tanulási terület választója mutatja a módot (az öt módgomb helyett)
function applyMode(mode) {
  setCurrentMode(mode);
  renderNavPickers();
  // V13.139: Kana módban a Kezdőlap, a Gyakorlás és a Statisztika a saját kana nézetét mutatja
  document.body.classList.toggle('mode-kana', mode === 'kana');

  // V13.1: a szűrők állapota a state-ben él (a pillák és menük abból renderelnek);
  // itt csak a keresőmezőt és a nyitott menüket / dokkot igazítjuk az új módhoz
  closeLibraryOverlays();
  resetTagQuery();
  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.value = state.filters.search || '';
  validateDayFilter();
}

function setMode(mode, isInit = false) {
  applyMode(mode);
  if (!isInit) {
    saveSettings(); // Módváltás csak beállítást érint
    renderDashboard();
    // V13: a módváltó a globális fejlécben van → az éppen látható képernyőt is frissítjük
    const active = document.body.dataset.screen;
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
    if (active === 'conjquiz') openPracticeModules();
    if (active === 'counter') renderCounterScreen(); // V13.152
    if (active === 'counterquiz') openPracticeModules();
    if (active === 'datetime') renderDatetimeScreen(); // V13.153
    if (active === 'datetimequiz') openPracticeModules();
    if (active === 'sentence') renderSentenceScreen(); // V13.157
    if (active === 'sentencequiz') openPracticeModules();
    if (active === 'listening') renderListeningScreen(); // V13.158
    if (active === 'listeningquiz') openPracticeModules();
    if (active === 'patterns') renderPatternsScreen(); // V13.159
    if (active === 'patternsquiz') openPracticeModules();
    if (active === 'production') renderProductionScreen(); // V13.160
    if (active === 'productionquiz') openPracticeModules();
    if (active === 'masu') renderMasuScreen(); // V13.161
    if (active === 'masuquiz') openPracticeModules();
    if (active === 'path') { if (mode === 'japanese') renderPathScreen(); else showScreen('home'); } // V13.163: az út csak japán módban
    if (active === 'exam') renderExamScreen(); // V13.164
    if (active === 'examquiz') openPracticeModules();
  }
}

/* ══════════════════════════════════════════════════════
   SCREEN MANAGEMENT & DASHBOARD
══════════════════════════════════════════════════════ */
const SCREENS = {
  home: 'screen-home', dashboard: 'screen-dashboard', practice: 'screen-practice',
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
  examquiz: 'screen-exam-quiz' // V13.164: a dolgozat köre (fejléc és alsó menü nélkül)
};
// A modulok alképernyői a Gyakorlás alatt (V13.155: a Modulok nézetből nyílnak, és oda térnek vissza)
const NAV_PARENT = { goal: 'stats', week: 'stats', lessons: 'dashboard', grammar: 'dashboard', kanasel: 'dashboard', conj: 'dashboard', counter: 'dashboard', datetime: 'dashboard', sentence: 'dashboard', listening: 'dashboard', patterns: 'dashboard', production: 'dashboard', masu: 'dashboard', path: 'home', exam: 'dashboard' };

function showScreen(name) {
  const key = SCREENS[name] ? name : 'home';
  pathOnScreen(key); // V13.163: a tanulási út lépésének munkamenete a kör képernyőjén kívül véget ér
  examOnScreen(key); // V13.164: a futó dolgozat a kör képernyőjén kívül elmentődik és megáll
  closeLibraryOverlays();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(SCREENS[key]);
  if (target) target.classList.add('active');

  // A body data-screen attribútuma vezérli a fejléc / alsó navigáció láthatóságát (CSS)
  document.body.dataset.screen = key;
  const navItems = [...document.querySelectorAll('.bottom-nav [data-screen]')];
  const navKey = NAV_PARENT[key] || key;
  navItems.forEach(btn => {
    const isActive = btn.dataset.screen === navKey;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
  });
  // A navigáció üveg "lencséje" az aktív elem mögé csúszik
  const navIndex = navItems.findIndex(btn => btn.dataset.screen === navKey);
  const nav = document.getElementById('bottom-nav');
  if (nav && navIndex >= 0) nav.style.setProperty('--nav-i', navIndex);
  window.scrollTo(0, 0);

  if (key === 'home') renderHome();
  if (key === 'dashboard') renderDashboard();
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
  if (key === 'path') renderPathScreen();
  if (key === 'exam') renderExamScreen();
}

// V13.166: a nyelv- és a területválasztó ide visz: a terület kezdőoldala, az alsó menüben a Kezdőlap.
// Más módnál a mód vált (a mentett adatokhoz nem nyúl), az éppen látható képernyőt nem rajzolja újra fölöslegesen.
function openArea(mode) {
  if (mode !== currentMode) {
    applyMode(mode);
    saveSettings();
    renderDashboard();
  }
  showScreen('home');
}

// V13.155: a Gyakorlás fül Modulok nézete (a modulok vissza gombja és a körből kilépés ide visz)
function openPracticeModules() {
  setPracticeViewValue('modules');
  showScreen('dashboard');
}

export { SCREENS, openArea, openPracticeModules, setMode, showScreen };
