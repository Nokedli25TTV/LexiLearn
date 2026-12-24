// LexiLearn – habit/home.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { todayKey } from '../core/dates.js';
import { hasText } from '../core/merge.js';
import { groupOfMode } from '../core/modes.js';
import { currentMode, MODE_LABELS, NEW_ITEMS, state, unitOf } from '../core/state.js';
import { az, escHtml } from '../core/util.js';
import { checkDailyReset, renderDailyQuests } from '../features/quests.js';
import { RESTORE_ICON, applyRestore, calcStreak, renderWeekTracker, restoreWindow, restoresLeft } from '../features/streak.js';
import { contentState, saveStats } from '../core/storage.js';
import { describePoolSource, getCurrentLessonProgress, todayPlan } from './goal.js';
import { applyFilters, contentNote } from '../library/list.js';
import { closeFilterMenu, renderFilterBar } from '../library/menus.js';
import { showToast } from '../ui/toast.js';
import { countTo, pulse } from '../ui/motion.js';
import { goalLineHtml } from '../goal/view.js';
import { weekHomeRowHtml } from '../stats/week.js';
import { leechHomeRowHtml, lessonHardWords } from '../features/leeches.js';
import { lessonTestHomeRowHtml } from '../practice/lesson-test.js';
import { renderKanaHome } from '../kana/views.js';
import { renderReadingHome } from '../reading/views.js';
import { renderPathHome } from '../path/view.js';

/* ── KEZDŐLAP ─────────────────────────────────────────── */
// V13.156: új felépítés (a felhasználó terve szerint): egy kérdésre felel, mit érdemes most tanulni.
// 1. üdvözlés és konzisztencia egy sorban, 2. a hét, 3. Napi cél (ismétlés és új szavak együtt), 4. Ismétlés (korall),
// 5. Új szavak (a haladás halvány zöldjén), 6. Aktuális lecke, 7. Továbbiak: összecsukható (napi feladatok, a lecke
// nehéz szavai és zárása, makacs szavak, N3 felé, a múlt hét, az ismétlési sor). A számok a meglévő forrásokból:
// todayPlan() (goal.js), a napi feladatok, a heti sor, a JLPT-sor.
// V13.65: melyik módban láttuk már a mai napot tanulás nélkül (a pötty kiemeléséhez)
const _studiedSeen = new Map();
const MORE_KEY = 'lexi_home_more';
const readMoreOpen = () => { try { return localStorage.getItem(MORE_KEY) === '1'; } catch (e) { return false; } };

const CHEV = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const ICON_REVIEW = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>';
const ICON_BOOK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/></svg>';

// Ma ismételt kártyák (mindkét irány): a kártya mai értékelése, ha nem az első (az új szavak külön számítanak)
function reviewedToday(today = todayKey()) {
  let n = 0;
  state.words.forEach(w => ['srs', 'srsRev'].forEach(f => {
    const s = w.stats?.[f];
    if (s && s.last === today && (s.reps || 0) > 1) n++;
  }));
  return n;
}

function renderHome() {
  if (!document.getElementById('screen-home')) return;
  if (currentMode === 'kana') { renderKanaHome(); return; } // V13.139
  if (currentMode === 'reading') { renderReadingHome(); return; } // V13.176: az olvasmányok könyvtára
  checkDailyReset();

  const today = todayKey();
  const streak = calcStreak();
  if (streak > (state.globalStats.recordStreak || 0)) state.globalStats.recordStreak = streak;
  const studiedToday = !!(state.globalStats.studyDays && state.globalStats.studyDays[today]);

  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Jó éjszakát' : hour < 10 ? 'Jó reggelt' : hour < 18 ? 'Szia' : 'Jó estét';
  const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  setText('home-greeting', greeting);
  // V13.65: a konzisztencia a legutóbb mutatott értékről pörög fel, és egy finom kiemelést kap
  const streakEl = document.getElementById('home-streak-text');
  if (countTo(streakEl, `streak:${currentMode}`, streak, v => `${v} nap`)) pulse(streakEl);
  setText('home-streak-hint',
    studiedToday ? `A mai ${currentMode === 'radicals' ? 'radikál' : MODE_LABELS[currentMode].toLowerCase()} adag megvan.`
    : streak > 0 ? 'Egy rövid alkalom ma is elég a folytonossághoz.'
    : 'Egy rövid alkalom ma: ebből épül a rutin.');
  renderWeekTracker();
  renderStreakRestore();
  // a mai nap pöttye egyszer kiemelkedik, amikor a mai alkalom megvan
  const todayKeyMode = `${currentMode}:${today}`;
  if (studiedToday && _studiedSeen.get(todayKeyMode) === false) pulse(document.querySelector('#week-tracker .today-studied'), 'is-popped');
  _studiedSeen.set(todayKeyMode, studiedToday);

  // ── Napi cél: a mai ismétlés és az új szavak együtt ──
  const plan = todayPlan();
  const { goal, learnedToday, goalReached, pool, forecast, due, batch } = plan;
  const unit = unitOf();
  const revDone = reviewedToday(today);
  const revTarget = revDone + due;
  const newDone = Math.min(learnedToday, goal);
  const done = revDone + newDone;
  const total = revTarget + goal;
  const pct = total ? Math.min(1, done / total) : 1;
  const goalDoneEl = document.getElementById('goal-done');
  if (countTo(goalDoneEl, `goal:${currentMode}`, done)) pulse(goalDoneEl);
  setText('goal-total', total);
  setText('goal-unit', '');
  const goalSection = document.getElementById('home-goal');
  if (goalSection) { goalSection.classList.toggle('is-done', done >= total); goalSection.hidden = !state.words.some(hasText); } // tananyag nélkül nincs napi cél
  const bar = document.getElementById('goal-bar');
  if (bar) {
    bar.setAttribute('aria-valuemax', total);
    bar.setAttribute('aria-valuenow', Math.min(done, total));
    bar.style.setProperty('--p', pct);
  }
  const source = document.getElementById('goal-source');
  if (source) {
    source.innerHTML = (revTarget > 0 ? `<span><b>${escHtml(revDone)} / ${escHtml(revTarget)}</b> ismétlés</span> · ` : '') +
      `<span><b>${escHtml(newDone)} / ${escHtml(goal)}</b> új ${unit}</span>`;
  }
  renderCurrentLesson();
  renderPathHome(); // V13.163: a tanulási út kártyája (japán módban)

  // ── Fő cselekvések ──
  // V13.5: előbb az esedékes ismétlés (korall fő gomb), utána az új szavak (másodlagos, a haladás halvány zöldjén).
  // Ha nincs esedékes, az új szavak tanulása a fő gomb.
  let reviewHtml = '';
  if (due > 0) {
    reviewHtml = `
      <button class="cta-learn" onclick="startReviewSession()">
        <span class="cta-ico">${ICON_REVIEW}</span>
        <span class="cta-main">Ismétlés <span class="count-chip">${due}</span></span>
        <span class="cta-sub">${due > batch ? `${batch} kártya most` : `${batch} esedékes`} · kb. ${plan.reviewMins} perc</span>
        ${CHEV}
      </button>`;
  }

  const nextBatch = plan.nextBatch;
  let learnHtml;
  if (goalReached) {
    learnHtml = `
      <div class="home-note is-success" role="status">
        <span class="home-note-icon" aria-hidden="true">✓</span>
        <div>
          <p class="home-note-title">A napi limit teljesítve.</p>
          <p class="home-note-sub">Az új szavak holnap folytatódnak.</p>
        </div>
      </div>`;
  } else if (pool.length === 0 && contentState() !== 'ready') {
    learnHtml = contentNoteHtml();
  } else if (pool.length === 0) {
    const completed = currentMode === 'japanese' ? 'Minden Dekiru-szót elkezdtél.' : 'Ebben a módban minden szót elkezdtél.';
    learnHtml = `<div class="home-note">
       <span class="home-note-icon" aria-hidden="true">✓</span>
       <div>
         <p class="home-note-title">${completed}</p>
         <p class="home-note-sub">Az ismétlések gondoskodnak a rögzítésről.</p>
       </div>
     </div>`;
  } else {
    // a forrás ott, ahol nincs leckekártya (a japán és a radikál mód a leckekártyán mutatja)
    const src = currentMode === 'japanese' || currentMode === 'radicals' ? '' : ` · ${escHtml(describePoolSource())}`;
    learnHtml = `
      <button class="${due > 0 ? 'cta-review' : 'cta-learn'}" onclick="startLearnSession()">
        <span class="cta-ico">${ICON_BOOK}</span>
        <span class="cta-main">Új ${NEW_ITEMS[currentMode] || 'szavak'} tanulása</span>
        <span class="cta-sub">${nextBatch} ${unit} · kb. ${plan.learnMins} perc${src}</span>
        ${CHEV}
      </button>`;
  }

  // Előrejelzés: mi jön a következő napokban (nincs meglepetés-hegy)
  const hasSchedule = due > 0 || forecast.week > 0 || state.words.some(w => w.stats && w.stats.srs);
  const forecastHtml = hasSchedule
    ? `<p class="home-forecast">${due > 0 ? '' : '<span>Mára nincs esedékes ismétlés.</span> '}<span>Holnap <b>${forecast.tomorrow}</b> · a következő 7 napban <b>${forecast.week}</b></span></p>`
    : '';
  const actions = document.getElementById('home-actions');
  if (actions) actions.innerHTML = reviewHtml + learnHtml + forecastHtml;

  renderDailyQuests();
  renderHomeMore();
}

function contentNoteHtml() {
  const note = contentNote();
  return `<div class="home-note" role="status">
       <span class="home-note-icon" aria-hidden="true">${ICON_BOOK}</span>
       <div>
         <p class="home-note-title">${note.title}</p>
         <p class="home-note-sub">${note.sub}</p>
         ${note.retry}
       </div>
     </div>`;
}

// ── Továbbiak: összecsukható; fejlécében a tartalma egy sorban (a napi feladatok állása elöl) ──
function renderHomeMore() {
  const rows = document.getElementById('home-more-rows');
  const host = document.getElementById('home-more');
  if (!rows || !host) return;
  const p = getCurrentLessonProgress();
  const hasReviewCards = state.words.some(w => w.stats?.srs || w.stats?.srsSuspended);
  const queueHtml = hasReviewCards
    ? '<button class="review-queue-link" onclick="openReviewQueue()">Ismétlési sor megtekintése és kezelése</button>'
    : '';
  const parts = [
    ['lesson-hard', p ? lessonHardButtonHtml(p.lesson) : ''],
    ['lesson-test', lessonTestHomeRowHtml()],
    ['leech', leechHomeRowHtml()],
    ['goal', goalLineHtml()],
    ['week', weekHomeRowHtml()]
  ];
  // V13.13: hetente egyszer egy csendes sor a lezárt hétről (megnézés után eltűnik)
  rows.innerHTML = parts.map(([, h]) => h).join('') + queueHtml;
  const quests = document.getElementById('quests-done')?.textContent.trim();
  const has = key => !!parts.find(([k]) => k === key)[1];
  const goalWord = currentMode === 'radicals' ? 'útvonal' : currentMode === 'kanji' ? 'kandzsik' : 'N3 felé';
  const sum = [
    quests ? `Napi feladatok ${quests}` : '',
    has('lesson-hard') || has('leech') ? 'nehéz szavak' : '',
    has('lesson-test') ? 'lecke-zárás' : '',
    has('goal') ? goalWord : '',
    has('week') ? 'múlt hét' : ''
  ].filter(Boolean);
  const sumEl = document.getElementById('home-more-sum');
  if (sumEl) sumEl.textContent = sum.join(' · ');
  setHomeMoreOpen(readMoreOpen());
}

function setHomeMoreOpen(open) {
  const btn = document.getElementById('home-more-btn');
  const body = document.getElementById('home-more-body');
  if (!btn || !body) return;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  body.hidden = !open;
  document.getElementById('home-more')?.classList.toggle('is-open', open);
}

function toggleHomeMore() {
  const open = !readMoreOpen();
  try { localStorage.setItem(MORE_KEY, open ? '1' : '0'); } catch (e) { /* privát mód */ }
  setHomeMoreOpen(open);
}

// V13.101: konzisztencia-visszaállítás a heti sáv alatt, csak a kimaradt nap utáni napon. Ugyanaz a sor, mint a
// leckekártya alatti soroké, a haladás zöldjével; korall nem lehet (a Kezdőlapon a fő gomb az egyetlen).
// Ha nincs visszaállítás, nem gomb: elmondja, mivel lehet szerezni.
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function streakRestoreHtml() {
  const w = restoreWindow();
  if (!w) return '';
  const left = restoresLeft();
  const lost = `${az(w.lost)} ${w.lost} napos konzisztencia`;
  if (left < 1) {
    return `
    <div class="lesson-hard-btn restore-row is-empty" role="note">
      <span class="lesson-hard-main">Tegnap kimaradt</span>
      <span class="lesson-hard-sub">${cap(lost)} egy visszaállítással menthető lenne, de most nincs.${groupOfMode(currentMode) === 'core' ? ' Egy Dekiru-lecke lezárásáért kapsz egyet.' : ''}</span>
    </div>`;
  }
  return `
    <button class="lesson-hard-btn restore-row" onclick="restoreStreak()">
      <span class="lesson-hard-main">Konzisztencia visszaállítása</span>
      <span class="lesson-hard-sub">Tegnap kimaradt; ${lost} ma még menthető. ${left} visszaállításod van.</span>
      ${RESTORE_ICON(16)}
    </button>`;
}

function renderStreakRestore() {
  const host = document.getElementById('streak-restore');
  if (host) host.innerHTML = streakRestoreHtml();
}

function restoreStreak() {
  const done = applyRestore();
  if (!done) { renderHome(); return; }
  saveStats();
  renderHome();
  const left = restoresLeft();
  showToast(`Konzisztencia visszaállítva: ${calcStreak()} nap. ${left > 0 ? `Még ${left} visszaállításod van.` : 'Több visszaállításod most nincs.'}`);
}

// Régi globális kezelő kompatibilitásához megtartva; a napi sorrend már automatikus.
function openPoolSource() {
  showToast('A napi új szavak automatikusan, lecke szerint következnek.');
}

function renderCurrentLesson() {
  const host = document.getElementById('home-current-lesson');
  if (!host) return;
  const p = getCurrentLessonProgress();
  host.hidden = !p;
  if (!p) { host.innerHTML = ''; return; }
  const pct = p.total ? p.learned / p.total : 0;
  const unit = unitOf();
  // V13.24: Radikál módban a saját útvonal leckéi, japánban a Dekiru könyvek
  const radical = currentMode === 'radicals';
  const kicker = radical ? 'Radikál-útvonal' : `Dekiru ${p.lesson >= 25 ? '2. könyv' : '1. könyv'}`;
  const next = p.complete
    ? (radical ? 'Az útvonal minden radikálja elkezdve.' : 'Minden Dekiru-lecke szava elkezdve.')
    : p.next.length
      ? `Következő adag: ${p.next.map(x => `${x.count} ${unit} ${az(x.lesson)} ${x.lesson}. leckéből`).join(' és ')}`
      : `${p.remaining} ${unit} van hátra · a mai penzum teljesítve`;
  // V13.156: tömör kártya (ikon, a lecke, a haladás, a következő adag, nyíl); a nehéz szavak és a zárás a Továbbiakban
  host.innerHTML = `
    <button class="lesson-card" onclick="openCurrentLesson(${p.lesson})">
      <span class="lesson-card-ico">${ICON_BOOK}</span>
      <span class="lesson-card-kicker">Aktuális lecke · ${kicker}</span>
      <span class="lesson-card-head"><b>${p.lesson}. lecke</b><span>${p.learned} / ${p.total} megtanult</span></span>
      <span class="lesson-progress" style="--p:${pct}" role="progressbar" aria-label="${p.lesson}. lecke haladása" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.learned}"><i></i></span>
      <span class="lesson-card-next">${escHtml(next)}</span>
      ${CHEV}
    </button>`;
}

// V13.18: egy koppintással a lecke nehéz szavai (zászlós, makacs, elrontott), ha van ilyen
function lessonHardButtonHtml(lesson) {
  const n = lessonHardWords(lesson).length;
  if (n === 0) return '';
  return `
    <button class="lesson-hard-btn" onclick="practiceLessonHard(${Number(lesson)})">
      <span class="lesson-hard-main">${lesson}. lecke: nehéz ${currentMode === 'radicals' ? 'radikálok' : 'szavak'}</span>
      <span class="lesson-hard-sub">${n} ${unitOf()} gyakorlása most</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>
    </button>`;
}

function openCurrentLesson(lesson) {
  if (window.setLessonFilter) window.setLessonFilter(String(lesson));
  if (window.showScreen) window.showScreen('dashboard');
}

// Minden szerkezeti szűrő törlése (Kezdőlap és Gyakorlás fül közös)
function clearFilters() {
  Object.assign(state.filters, { tags: [], diff: new Set(), lesson: 'all', status: 'all', day: 'all', list: 'all' });
  closeFilterMenu();
  renderFilterBar();
  applyFilters();
  if (document.body.dataset.screen === 'home') renderHome();
  showToast('Szűrők törölve');
}

export { clearFilters, openCurrentLesson, openPoolSource, renderCurrentLesson, renderHome, renderHomeMore, restoreStreak, streakRestoreHtml, toggleHomeMore };
