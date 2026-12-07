// LexiLearn – practice/lesson-tests-screen.js (V13.124)
// Lecke-zárások: a Gyakorlás alképernyője. A lista a Dekiru-leckéket mutatja a zárási állapotukkal
// (lezárva, zárható, még nem zárható X / Y megtanult szóval); egy leckét megnyitva látszik, mi hiányzik
// még a záráshoz, innen indul a zárás (a hallásos kérdések előtte kikapcsolhatók), és a lecke eddigi
// zárásainak statisztikája: legjobb, legutóbbi, próbálkozások, előzmények, a legutóbb elrontott szavak.
import { fmtDay } from '../core/dates.js';
import { currentMode, state, unitOf } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { PRACTICE_LEARNED_CORRECT, isStartedWord } from '../goal/jlpt.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import {
  LESSON_TEST_KINDS, PASS_PCT, isLessonClosed, lessonNumbers, lessonReadiness, lessonStateLine, lessonTestListen,
  lessonTestResult, lessonTestSummary, setLessonTestListen, startLessonTest
} from './lesson-test.js';

const BOOKS = [
  { name: 'Dekiru 1', has: n => n <= 24 },
  { name: 'Dekiru 2', has: n => n >= 25 }
];
const MISSING_SHOWN = 12;
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

let _lesson = null; // a megnyitott lecke; null: a lista

const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };

// Belépés: lecke nélkül a lista, leckeszámmal annak részletei
function openLessonTests(lesson) {
  _lesson = Number.isInteger(Number(lesson)) && lesson !== undefined && lesson !== null ? Number(lesson) : null;
  showScreen('lessons');
}

function lessonTestsBack() {
  if (_lesson !== null) { _lesson = null; renderLessonsScreen(); window.scrollTo(0, 0); return; }
  openPracticeModules(); // V13.155: a Gyakorlás Modulok nézetébe
}

function renderLessonsScreen() {
  const back = _lesson !== null ? 'Lecke-zárások' : 'Modulok';
  setText('lt-back-label', back);
  const backBtn = document.getElementById('lt-back');
  if (backBtn) backBtn.setAttribute('aria-label', `Vissza: ${back}`);
  if (currentMode !== 'japanese') {
    setText('lt-title', 'Lecke-zárások');
    setHtml('lt-sub', '');
    setHtml('lt-body', '<p class="lt-note">A Lecke-zárás a japán Dekiru-leckékhez tartozik. Válts japán módra a fejlécben.</p>');
    return;
  }
  if (_lesson !== null && lessonReadiness(_lesson).total === 0) _lesson = null;
  if (_lesson === null) renderList(); else renderDetail(_lesson);
}

/* ── Lista ─────────────────────────────────────────────── */

function rowHtml(n) {
  const rd = lessonReadiness(n);
  const r = lessonTestResult(n);
  const closed = isLessonClosed(n);
  let cls = 'is-waiting';
  let side = `<span class="lt-meter" style="--p:${rd.total ? rd.learned / rd.total : 0}" aria-hidden="true"><span></span></span><span class="lt-count">${rd.learned} / ${rd.total}</span>`;
  let sub = 'Még nem zárható';
  if (closed) {
    cls = 'is-closed';
    side = `<span class="lt-score">${r.best}%</span>`;
    sub = `Lezárva · ${fmtDay(r.date)}`;
  } else if (rd.ready) {
    cls = 'is-ready';
    side = r ? `<span class="lt-score is-muted">${r.pct}%</span>` : '';
    sub = r ? `Zárható · legutóbb ${fmtDay(r.date)}` : `Zárható · ${rd.total} ${unitOf()}`;
  }
  return `
    <li><button class="lt-row ${cls}" onclick="openLessonTests(${n})">
      <span class="lt-num">${closed ? CHECK : n}</span>
      <span class="lt-main"><b>${n}. lecke</b><span>${escHtml(sub)}</span></span>
      <span class="lt-side">${side}</span>
      ${CHEVRON}
    </button></li>`;
}

function renderList() {
  const s = lessonTestSummary();
  setText('lt-title', 'Lecke-zárások');
  setHtml('lt-sub', `<span><b>${s.closed}</b> / ${s.lessons} lezárva</span>${s.ready ? `<span><b>${s.ready}</b> zárható most</span>` : ''}`);
  const lessons = lessonNumbers();
  const groups = BOOKS.map(b => ({ ...b, lessons: lessons.filter(b.has) })).filter(b => b.lessons.length);
  setHtml('lt-body', `
    <p class="lt-note">Egy lecke akkor zárható, ha minden szava megtanult. A zárás csak mér: minden szót egyszer kérdez, vegyes kérdésekkel, és ${PASS_PCT}%-tól lezárja a leckét. Közben egy szó sem lesz megtanult, és az ismétléseid sem változnak.</p>
    ${groups.map(g => `
      <h2 class="detail-title">${g.name}</h2>
      <ul class="lt-list">${g.lessons.map(rowHtml).join('')}</ul>`).join('')}`);
}

/* ── Részletek ─────────────────────────────────────────── */

function missingHtml(lesson, rd) {
  const unit = unitOf();
  const shown = rd.missing.slice(0, MISSING_SHOWN);
  const rest = rd.missing.length - shown.length;
  return `
    <h2 class="detail-title">Még nem megtanult · ${rd.missing.length}</h2>
    <ol class="hw-list lt-missing">${shown.map(w => {
      const started = isStartedWord(w);
      const streak = Math.min(w.stats?.streak || 0, PRACTICE_LEARNED_CORRECT - 1);
      return `
      <li class="hw-row">
        <span class="hw-main"><b>${escHtml(w.en)}</b><span>${escHtml(w.hu)}</span></span>
        <span class="hw-side">${started ? `<b>${streak}</b> / ${PRACTICE_LEARNED_CORRECT} egymás után` : 'új'}</span>
      </li>`;
    }).join('')}</ol>
    ${rest > 0 ? `<p class="lt-more">és még ${rest} ${unit}</p>` : ''}
    <p class="lt-note">Gyakorlásban ${PRACTICE_LEARNED_CORRECT} egymás utáni helyes válasz után lesz egy szó megtanult.</p>
    <button type="button" class="hw-practice" onclick="practiceLessonMissing()">Gyakorlás ezekkel · ${rd.missing.length} ${unit}</button>`;
}

// A zárás indítója. Lezárt leckénél az újrazárás nem sürgős: semleges gomb a statisztika alatt, korall nélkül.
function startPanelHtml(lesson, rd) {
  const listen = lessonTestListen();
  const again = !!lessonTestResult(lesson);
  const label = `${again ? 'Zárás újra' : 'Zárás indítása'} · ${rd.total} ${unitOf()}`;
  const kinds = listen ? 'jelentés, magyarból, gépelve és hallás után' : 'jelentés, magyarból és gépelve';
  return `
    <section class="lt-start" aria-label="A zárás indítása">
      <button class="pf-toggle" id="lt-listen-switch" role="switch" aria-checked="${listen}" aria-describedby="lt-listen-text" onclick="toggleLessonTestListen()">
        <span>Hallásos kérdések</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
      <p class="lt-note" id="lt-listen-text">Minden szó egyszer, vegyesen: ${kinds}. ${PASS_PCT}% kell a záráshoz.</p>
      ${isLessonClosed(lesson)
    ? `<button class="lt-again" onclick="startLessonTestFromScreen()">${label}</button>`
    : `<button class="cta-learn cta-compact" onclick="startLessonTestFromScreen()"><span class="cta-main">${label}</span></button>`}
    </section>`;
}

function statsHtml(lesson) {
  const r = lessonTestResult(lesson);
  if (!r) return '';
  const history = (r.history || [{ date: r.date, pct: r.pct, total: r.total }]).slice().reverse();
  const attempts = r.attempts || history.length;
  const missed = (r.missed || []).map(m => ({ w: state.words.find(x => x.id === m.id), kind: LESSON_TEST_KINDS[m.kind] })).filter(m => m.w);
  const kpi = (label, value, sub = '') => `
    <div class="kpi"><span class="kpi-label">${label}</span><span class="kpi-value">${value}</span>${sub ? `<span class="kpi-sub">${escHtml(sub)}</span>` : ''}</div>`;
  return `
    <h2 class="detail-title">Eddigi zárások</h2>
    <div class="kpi-strip lt-kpis">
      ${kpi('Legjobb', `${r.best}%`, r.best >= PASS_PCT ? 'lezárva' : `${PASS_PCT}% kell`)}
      ${kpi('Legutóbb', `${r.pct}%`, fmtDay(r.date))}
      ${kpi('Próbálkozás', attempts)}
    </div>
    <h2 class="detail-title">Előzmények</h2>
    <div class="lt-history">${history.map(h => `
      <div class="perf-row${h.pct >= PASS_PCT ? ' is-pass' : ''}">
        <span class="perf-name">${escHtml(fmtDay(h.date))}<small>${h.total} ${unitOf()}${h.listen === false ? ' · hallás nélkül' : ''}</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${(h.pct || 0) / 100})"></span></span>
        <span class="perf-pct">${h.pct}%</span>
      </div>`).join('')}
    </div>
    ${r.missed ? `
    <h2 class="detail-title">Legutóbb nem ült · ${missed.length}</h2>
    ${missed.length ? `<ul class="re-err-list">${missed.map(m => `
      <li class="re-err"><span class="re-err-word">${escHtml(m.w.en)}${m.kind ? `<span class="re-err-kind">${m.kind.label}</span>` : ''}</span><span class="re-err-meaning">${escHtml(m.w.hu)}</span></li>`).join('')}
    </ul>` : '<p class="lt-note">Legutóbb minden szó ült.</p>'}` : ''}`;
}

function renderDetail(lesson) {
  const rd = lessonReadiness(lesson);
  setText('lt-title', `${lesson}. lecke`);
  setHtml('lt-sub', `<span>${escHtml(lessonStateLine(lesson))}</span>`);
  const goal = `
    <section class="goal${rd.ready ? ' is-done' : ''}" aria-label="Megtanult szavak">
      <div class="goal-head">
        <span class="goal-label">Megtanult szavak</span>
        <span class="goal-count"><strong>${rd.learned}</strong> / ${rd.total}</span>
      </div>
      <div class="goal-bar" style="--p:${rd.total ? rd.learned / rd.total : 0}"><div class="goal-bar-fill"></div></div>
    </section>`;
  // Zárható leckénél az indító a sáv alatt; lezártnál előbb az eredmények, az újrazárás a végén
  const action = rd.ready ? startPanelHtml(lesson, rd) : missingHtml(lesson, rd);
  const closed = isLessonClosed(lesson);
  setHtml('lt-body', `
    ${goal}
    ${closed ? statsHtml(lesson) + action : action + statsHtml(lesson)}`);
}

/* ── Műveletek ─────────────────────────────────────────── */

function toggleLessonTestListen() {
  setLessonTestListen(!lessonTestListen());
  if (_lesson !== null) renderDetail(_lesson);
  document.getElementById('lt-listen-switch')?.focus({ preventScroll: true });
}

function startLessonTestFromScreen() {
  if (_lesson === null) return;
  startLessonTest(_lesson, { listen: lessonTestListen(), origin: 'lessons' });
}

// A hiányzó szavak gyakorlása a közös indító lappal (típus, irány, kérdésszám ott állítható)
function practiceLessonMissing() {
  if (_lesson === null || typeof window === 'undefined' || !window.openQuestLauncher) return;
  const rd = lessonReadiness(_lesson);
  if (!rd.missing.length) return;
  window.openQuestLauncher({ title: `${_lesson}. lecke: hiányzó szavak`, fixedIds: rd.missing.map(w => w.id), fixedLabel: 'A még nem megtanult szavak' });
}

export { lessonTestsBack, openLessonTests, practiceLessonMissing, renderLessonsScreen, startLessonTestFromScreen, toggleLessonTestListen };
