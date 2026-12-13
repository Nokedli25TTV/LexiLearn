// LexiLearn – features/practice-views.js (V13.155, V13.174)
// A Gyakorlás fül teteje: a lecke kártyája (választó gomb a lecke-szűrő menüjével, alatta a megtanult szavak sávja;
// egyetlen alacsony gomb), a kiválasztott lecke sorai (nyelvtan, zárás), az Ismétlés és az Új szavak indítója egymás
// mellett, utánuk a keresés, a szűrők és a szólista. Mind alacsony, hogy a lista közel maradjon.
// V13.155–V13.173 között a fülnek két nézete volt (Szavak, Modulok); V13.174 óta a modulok az alsó sáv saját
// képernyőjén vannak (features/modules-screen.js), a Gyakorlás csak a szavaké.
import { COURSE_INDEX } from '../core/data.js';
import { currentMode, NEW_ITEMS, state, unitOf } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { isLearnedWord } from '../goal/jlpt.js';
import { todayPlan } from '../habit/goal.js';
import { getLessonOptions, lessonsLabel, selectedLessons, wordLessons } from '../library/filters.js';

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

export { renderPracticePanel };
