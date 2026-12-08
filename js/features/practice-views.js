// LexiLearn – features/practice-views.js (V13.155)
// A Gyakorlás fül két nézete egy helyen (a felhasználó terve szerint, új alsó menüpont nélkül):
// - Szavak (alapból): felül a lecke kártyája (választó gomb a lecke-szűrő menüjével, alatta a megtanult szavak
//   sávja; egyetlen alacsony gomb), a kiválasztott lecke sorai (nyelvtan, zárás), az Ismétlés és az Új szavak
//   indítója egymás mellett, utánuk a keresés, a szűrők és a szólista. Mind alacsony, hogy a lista közel maradjon.
// - Modulok (csak japán módban): a modulok kártyái (Nyelvtan, Mondat-Mester, Ragozás, Számlálók, Dátum és idő,
//   V13.158: Hallás & Kiejtés, V13.159: Nyelvtani minták a Nyelvtan után, V13.160: Szabad fordítás a Dátum és idő
//   után, V13.161: Alap igék a Mondat-Mester után, a Ragozás előtt, V13.164: Dolgozatok a Hallás & Kiejtés után,
//   Lecke-zárások; később a többi NihonCore-modul is ide kerül).
// A váltás csak a nézetet cseréli: a lecke, a szűrők, a keresés és a kijelölés megmarad, és semmi nem indul el.
// A nézet a munkamenetben megmarad (a modulok képernyői ide térnek vissza), indításkor mindig Szavak.
import { conjEntryHtml } from '../conj/practice.js';
import { COURSE_INDEX } from '../core/data.js';
import { currentMode, NEW_ITEMS, state, unitOf } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { counterEntryHtml } from '../counter/practice.js';
import { datetimeEntryHtml } from '../datetime/practice.js';
import { sentenceEntryHtml } from '../sentence/practice.js';
import { listeningEntryHtml } from '../listening/practice.js';
import { patternsEntryHtml } from '../patterns/practice.js';
import { productionEntryHtml } from '../production/practice.js';
import { masuEntryHtml } from '../masu/practice.js';
import { examEntryHtml } from '../exam/practice.js';
import { isLearnedWord } from '../goal/jlpt.js';
import { todayPlan } from '../habit/goal.js';
import { getLessonOptions, lessonsLabel, selectedLessons, wordLessons } from '../library/filters.js';
import { lessonTestsCardHtml } from '../practice/lesson-test.js';
import { moduleListHtml } from '../ui/module-card.js';
import { grammarEntryHtml } from './grammar.js';

let _view = 'words';
const hasModules = () => currentMode === 'japanese';
const practiceView = () => (hasModules() ? _view : 'words');

// csak az állapot (a képernyők közti átlépéshez: a vissza gomb a Modulok nézetbe visz)
function setPracticeViewValue(v) { _view = v === 'modules' ? 'modules' : 'words'; }

function setPracticeView(v) {
  setPracticeViewValue(v);
  renderPracticeViews();
}

function modulesCards() {
  return [grammarEntryHtml(), patternsEntryHtml(), sentenceEntryHtml(), masuEntryHtml(), conjEntryHtml(), counterEntryHtml(), datetimeEntryHtml(), productionEntryHtml(), listeningEntryHtml(), examEntryHtml(), lessonTestsCardHtml()].filter(Boolean);
}

function renderPracticeViews() {
  const seg = document.getElementById('practice-views');
  const words = document.getElementById('practice-words');
  const mods = document.getElementById('practice-modules');
  if (!seg || !words || !mods) return;
  const view = practiceView();
  seg.hidden = !hasModules();
  [['pv-words', 'words'], ['pv-modules', 'modules']].forEach(([id, v]) => {
    const b = document.getElementById(id);
    if (!b) return;
    b.classList.toggle('active', view === v);
    b.setAttribute('aria-selected', view === v ? 'true' : 'false');
  });
  words.hidden = view === 'modules';
  mods.hidden = view !== 'modules';
  document.getElementById('screen-dashboard')?.classList.toggle('is-modules', view === 'modules');
  if (view === 'modules') {
    const cards = modulesCards();
    mods.innerHTML = `
      <p class="pv-intro">${cards.length} modul. Mindegyik külön is megnyitható: te választod a módot, a szűrőket és a kör hosszát.</p>
      ${moduleListHtml(cards)}`;
  } else {
    mods.innerHTML = '';
    renderPracticePanel();
  }
}

const CHEV_DOWN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
const ICON_REVIEW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>';
const ICON_BOOK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/></svg>';

// A választó gomb felirata: japánban „Dekiru 1 · 15. lecke” és a lecke címe; több lecke vagy minden lecke
function lessonPickLabel(sel) {
  if (sel.length === 0) return { main: 'Minden lecke', sub: 'Válassz leckét a szűréshez' };
  if (sel.length > 1) return { main: lessonsLabel(sel), sub: `${sel.length} lecke kiválasztva` };
  const n = Number(sel[0]);
  if (currentMode === 'japanese' && Number.isFinite(n)) {
    const meta = COURSE_INDEX.find(l => l.id === `l${n}`);
    return { main: `Dekiru ${n >= 25 ? 2 : 1} · ${n}. lecke`, sub: meta?.title || '' };
  }
  return { main: lessonsLabel(sel), sub: '' };
}

function practiceLessonHtml() {
  if (getLessonOptions().length === 0) return ''; // pl. angol mód: nincs lecke
  const sel = selectedLessons();
  const words = state.words.filter(w => {
    const ls = wordLessons(w);
    return sel.length ? ls.some(l => sel.includes(l)) : ls.length > 0;
  });
  const learned = words.filter(isLearnedWord).length;
  const pct = words.length ? learned / words.length : 0;
  const { main, sub } = lessonPickLabel(sel);
  const what = sel.length === 1 ? 'a lecke szavaiból' : 'a leckék szavaiból';
  // Egyetlen alacsony gomb: a lecke és a címe, jobbra a megtanult szavak, alatta vékony sáv; a lecke-szűrő
  // menüjét a gomb alá nyitja
  return `
    <button class="pl-pick" id="pl-pick" aria-haspopup="true" aria-label="Lecke: ${escHtml(main)}${sub && sel.length === 1 ? `, ${escHtml(sub)}` : ''}. ${learned} / ${words.length} megtanult ${what}. Lecke választása" onclick="toggleFilterMenu('lesson', '#pl-pick')">
      <span class="pl-main"><b>${escHtml(main)}</b>${sub ? ` <small>${escHtml(sub)}</small>` : ''}</span>
      <span class="pl-count"><b>${learned}</b> / ${words.length}</span>${CHEV_DOWN}
      <span class="lesson-progress" style="--p:${pct}" aria-hidden="true"><i></i></span>
    </button>`;
}

// Az Ismétlés és az Új szavak indítója, egymás mellett (a Kezdőlap fő gombjainak adataiból)
function practiceActionsHtml() {
  const p = todayPlan();
  const unit = unitOf();
  let html = '';
  if (p.due > 0) {
    html += `
      <button class="pa-row is-review" onclick="startReviewSession()">
        <span class="pa-head">${ICON_REVIEW}<b>Ismétlés</b></span> <small>${p.batch} kártya · kb. ${p.reviewMins} perc</small>
      </button>`;
  }
  if (!p.goalReached && p.nextBatch > 0) {
    html += `
      <button class="pa-row is-learn" onclick="startLearnSession()">
        <span class="pa-head">${ICON_BOOK}<b>Új ${NEW_ITEMS[currentMode] || 'szavak'}</b></span> <small>${p.nextBatch} ${unit} · kb. ${p.learnMins} perc</small>
      </button>`;
  }
  return html;
}

function renderPracticePanel() {
  const lesson = document.getElementById('practice-lesson');
  const actions = document.getElementById('practice-actions');
  if (lesson) lesson.innerHTML = practiceLessonHtml();
  if (actions) actions.innerHTML = practiceActionsHtml();
}

export { practiceView, renderPracticePanel, renderPracticeViews, setPracticeView, setPracticeViewValue };
