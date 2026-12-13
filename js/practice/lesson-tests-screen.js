// LexiLearn – practice/lesson-tests-screen.js (V13.124)
// Lecke-zárások: a Gyakorlás alképernyője. A lista a Dekiru-leckéket mutatja a zárási állapotukkal
// (lezárva, zárható, még nem zárható X / Y megtanult szóval); egy leckét megnyitva látszik, mi hiányzik
// még a záráshoz, innen indul a zárás (a hallásos kérdések előtte kikapcsolhatók), és a lecke eddigi
// zárásainak statisztikája: legjobb, legutóbbi, próbálkozások, előzmények, a legutóbb elrontott szavak.
// V13.175: a zárás 10 szavas részkörökben halad. A lista öt állapotot mutat (még nem zárható, zárható, folyamatban,
// javításra vár, lezárva); a lecke oldalán a folyamat kártyája: ellenőrzött, helyes, javítandó és hátralévő szavak,
// a 90%-os határ a sávon, a fő gomb az állapot szerint (indítás, folytatás, javítás). Az újrakezdés kétlépéses
// megerősítéssel, a lapon belül; ha a lecke szólistája közben megváltozott, a zárás csak újraindítható.
import { fmtDay } from '../core/dates.js';
import { currentMode, state, unitOf } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { PRACTICE_LEARNED_CORRECT, isStartedWord } from '../goal/jlpt.js';
import { openModules, showScreen } from '../ui/screens.js';
import {
  LESSON_TEST_KINDS, PASS_PCT, lessonNumbers, lessonReadiness, lessonStateLine, lessonTestListen, lessonTestState,
  lessonTestSummary, setLessonTestListen, startLessonTest
} from './lesson-test.js';
import { lessonTestNeed } from './lesson-test-run.js';

const BOOKS = [
  { name: 'Dekiru 1', has: n => n <= 24 },
  { name: 'Dekiru 2', has: n => n >= 25 }
];
const MISSING_SHOWN = 12;
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

let _lesson = null; // a megnyitott lecke; null: a lista
let _confirmRestart = false; // az újrakezdés megerősítése látszik

const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };

// Belépés: lecke nélkül a lista, leckeszámmal annak részletei
function openLessonTests(lesson) {
  _lesson = Number.isInteger(Number(lesson)) && lesson !== undefined && lesson !== null ? Number(lesson) : null;
  _confirmRestart = false;
  showScreen('lessons');
}

function lessonTestsBack() {
  if (_lesson !== null) { _lesson = null; _confirmRestart = false; renderLessonsScreen(); window.scrollTo(0, 0); return; }
  openModules(); // V13.174: a Modulok képernyőre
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
  const st = lessonTestState(n);
  const { rd, prog, result: r } = st;
  const unit = unitOf();
  let cls = 'is-waiting';
  let side = `<span class="lt-meter" style="--p:${rd.total ? rd.learned / rd.total : 0}" aria-hidden="true"><span></span></span><span class="lt-count">${rd.learned} / ${rd.total}</span>`;
  let sub = 'Még nem zárható';
  if (st.closed) {
    cls = 'is-closed';
    side = `<span class="lt-score">${r.best}%</span>`;
    sub = prog ? `Lezárva · újrazárás ${prog.asked} / ${prog.total}` : `Lezárva · ${fmtDay(r.date)}`;
  } else if (st.kind === 'progress') {
    cls = 'is-progress';
    side = `<span class="lt-count">${prog.asked} / ${prog.total}</span>`;
    sub = `Folyamatban · ${prog.chunksDone} / ${prog.chunks} részkör`;
  } else if (st.kind === 'fix') {
    cls = 'is-fix';
    side = `<span class="lt-score is-muted">${prog.pct}%</span>`;
    sub = `Javításra vár · ${prog.wrong} ${unit}`;
  } else if (rd.ready) {
    cls = 'is-ready';
    side = r ? `<span class="lt-score is-muted">${r.pct}%</span>` : '';
    sub = st.changed ? 'Zárható · a szólista megváltozott'
      : r ? `Zárható · legutóbb ${fmtDay(r.date)}` : `Zárható · ${rd.total} ${unit}`;
  }
  return `
    <li><button class="lt-row ${cls}" onclick="openLessonTests(${n})">
      <span class="lt-num">${st.closed ? CHECK : n}</span>
      <span class="lt-main"><b>${n}. lecke</b><span>${escHtml(sub)}</span></span>
      <span class="lt-side">${side}</span>
      ${CHEVRON}
    </button></li>`;
}

function renderList() {
  const s = lessonTestSummary();
  setText('lt-title', 'Lecke-zárások');
  setHtml('lt-sub', `<span><b>${s.closed}</b> / ${s.lessons} lezárva</span>${s.open ? `<span><b>${s.open}</b> folyamatban</span>` : ''}${s.ready ? `<span><b>${s.ready}</b> zárható most</span>` : ''}`);
  const lessons = lessonNumbers();
  const groups = BOOKS.map(b => ({ ...b, lessons: lessons.filter(b.has) })).filter(b => b.lessons.length);
  setHtml('lt-body', `
    <p class="lt-note">Egy lecke akkor zárható, ha minden szava megtanult. A zárás 10 szavas részkörökben halad, bármikor abbahagyhatod. Minden szót egyszer kérdez, vegyes kérdésekkel, a hibásakat utána javíthatod, és a lecke ${PASS_PCT}%-ától lezárul. Közben egy szó sem lesz megtanult, és az ismétléseid sem változnak.</p>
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
function startPanelHtml(lesson, st) {
  const { rd } = st;
  const listen = lessonTestListen();
  const unit = unitOf();
  const label = st.closed ? `Zárás újra · ${rd.total} ${unit}` : `Lecke-zárás indítása · ${rd.total} ${unit}`;
  const kinds = listen ? 'jelentés, magyarból, gépelve és hallás után' : 'jelentés, magyarból és gépelve';
  const changed = st.changed ? `
      <p class="lt-note lt-changed" role="status">A lecke szólistája megváltozott, ezért a félbehagyott zárás nem folytatható. Az eddigi eredményeid megmaradnak.</p>` : '';
  return `
    <section class="lt-start" aria-label="A zárás indítása">${changed}
      <button class="pf-toggle" id="lt-listen-switch" role="switch" aria-checked="${listen}" aria-describedby="lt-listen-text" onclick="toggleLessonTestListen()">
        <span>Hallásos kérdések</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
      <p class="lt-note" id="lt-listen-text">10 szavas részkörökben, bármikor abbahagyhatod. Minden szó egyszer, vegyesen: ${kinds}. A lezáráshoz ${lessonTestNeed(rd.total)} helyes válasz kell (${PASS_PCT}%), a hibásakat a felmérés után javíthatod.</p>
      ${st.closed
    ? `<button class="lt-again" onclick="startLessonTestFromScreen()">${label}</button>`
    : `<button class="cta-learn cta-compact" onclick="startLessonTestFromScreen()"><span class="cta-main">${st.changed ? `Új zárás indítása · ${rd.total} ${unit}` : label}</span></button>`}
    </section>`;
}

// A folyamatban lévő zárás kártyája: a lecke állása, a 90%-os határ, a fő gomb és az újrakezdés
function runCardHtml(lesson, st) {
  const { prog, rd } = st;
  const unit = unitOf();
  const assess = prog.phase === 'assess';
  const head = st.closed ? 'Újrazárás folyamatban' : assess ? 'Folyamatban' : 'Javításra vár';
  const where = assess ? `${prog.chunksDone} / ${prog.chunks} részkör kész` : `elsőre ${prog.firstPct}%`;
  const count = assess ? `${prog.asked} / ${prog.total} ${unit} ellenőrizve` : `${prog.right} / ${prog.total} helyes · ${prog.pct}%`;
  const share = n => `${(n / prog.total * 100).toFixed(2)}%`;
  const legend = [
    `<li><b>${prog.right}</b> helyes</li>`,
    `<li><b>${prog.wrong}</b> javítandó</li>`,
    assess ? `<li><b>${prog.left}</b> még hátra</li>` : '',
    `<li><b>${prog.need}</b> kell (${PASS_PCT}%)</li>`
  ].join('');
  const listen = prog.listen ? 'Hallásos kérdésekkel' : 'Hallás nélkül';
  const note = assess
    ? `${listen}, a ${prog.chunk}. részkörnél folytatod. Eddig ${prog.asked} kérdésből ${prog.right} helyes. A hibásakat a felmérés végén javíthatod.`
    : `Az első felmérés kész. A ${PASS_PCT}%-os lezáráshoz még ${prog.missing} helyes válasz kell. Csak a hibás szavak jönnek vissza, legfeljebb 10-esével.`;
  const label = assess ? `Folytatás · ${prog.chunk}. részkör` : `Hibás szavak javítása · ${Math.min(10, prog.wrong)} ${unit}`;
  const restart = !rd.ready ? '' : _confirmRestart ? `
      <div class="lt-confirm" role="group" aria-labelledby="lt-confirm-text">
        <p class="lt-note" id="lt-confirm-text">Az eddigi ${prog.asked} válasz ebből a zárásból elvész, a korábbi eredményeid megmaradnak. Újrakezded?</p>
        <div class="lt-confirm-actions">
          <button type="button" class="btn-quiet lt-confirm-yes" onclick="restartLessonTestFromScreen()">Igen, újrakezdem</button>
          <button type="button" class="btn-quiet" onclick="cancelRestartLessonTest()">Mégse</button>
        </div>
      </div>` : '<button type="button" class="btn-quiet lt-restart" onclick="askRestartLessonTest()">Újrakezdés</button>';
  return `
    <section class="lt-run${assess ? '' : ' is-fix'}" aria-labelledby="lt-run-title">
      <div class="lt-run-head">
        <h2 class="lt-run-title" id="lt-run-title">${head}<span> · ${where}</span></h2>
        <span class="lt-run-count">${count}</span>
      </div>
      <div class="lt-run-bar" role="img" aria-label="${prog.right} helyes, ${prog.wrong} javítandó, ${prog.left} még hátra a ${prog.total} szóból; ${prog.need} helyes kell a lezáráshoz">
        ${prog.right ? `<span class="lt-run-ok" style="width:${share(prog.right)}"></span>` : ''}${prog.wrong ? `<span class="lt-run-bad" style="width:${share(prog.wrong)}"></span>` : ''}
        <span class="lt-run-tick" style="left:${share(prog.need)}"></span>
      </div>
      <ul class="lt-run-legend">${legend}</ul>
      <p class="lt-note">${note}</p>
      <div class="lt-run-actions">
        <button class="cta-learn cta-compact" onclick="startLessonTestFromScreen()"><span class="cta-main">${label}</span></button>
        ${restart}
      </div>
    </section>`;
}

function statsHtml(st) {
  const r = st.result;
  if (!r) return '';
  const unit = unitOf();
  const history = (Array.isArray(r.history) ? r.history : [{ date: r.date, pct: r.pct, total: r.total }]).slice().reverse();
  const attempts = r.attempts || history.length;
  const missed = (Array.isArray(r.missed) ? r.missed : []).map(m => ({ w: state.words.find(x => x.id === m?.id), kind: LESSON_TEST_KINDS[m?.kind] })).filter(m => m.w);
  const kpi = (label, value, sub = '') => `
    <div class="kpi"><span class="kpi-label">${label}</span><span class="kpi-value">${value}</span>${sub ? `<span class="kpi-sub">${escHtml(sub)}</span>` : ''}</div>`;
  // V13.175: ha a javítással jobb lett, mint elsőre, az első eredmény is látszik
  const firstNote = h => (Number.isFinite(h.first) && h.first !== h.pct ? ` · elsőre ${h.first}%` : '');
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
        <span class="perf-name">${escHtml(fmtDay(h.date))}<small>${h.total} ${unit}${h.listen === false ? ' · hallás nélkül' : ''}${firstNote(h)}</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${(h.pct || 0) / 100})"></span></span>
        <span class="perf-pct">${h.pct}%</span>
      </div>`).join('')}
    </div>
    ${r.missed ? `
    <h2 class="detail-title">Legutóbb nem ült · ${missed.length}</h2>
    ${missed.length ? `<ul class="re-err-list">${missed.map(m => `
      <li class="re-err"><span class="re-err-word">${escHtml(m.w.en)}${m.kind ? `<span class="re-err-kind">${m.kind.label}</span>` : ''}</span><span class="re-err-meaning">${escHtml(m.w.hu)}</span></li>`).join('')}
    </ul>
    ${st.prog ? '' : `<button type="button" class="hw-practice lt-missed-practice" onclick="practiceLessonTestMissedWords()">Gyakorlás ezekkel · ${missed.length} ${unit}</button>`}` : '<p class="lt-note">Legutóbb minden szó ült.</p>'}` : ''}`;
}

function detailLine(st) {
  const { prog } = st;
  if (prog && prog.phase === 'assess') return `${st.closed ? 'Újrazárás' : 'Lecke-zárás'} folyamatban · ${prog.asked} / ${prog.total} ${unitOf()} ellenőrizve`;
  if (prog) return `${st.closed ? 'Újrazárás: javításra vár' : 'Javításra vár'} · ${prog.wrong} ${unitOf()}`;
  return lessonStateLine(_lesson);
}

function renderDetail(lesson) {
  const st = lessonTestState(lesson);
  const { rd } = st;
  setText('lt-title', `${lesson}. lecke`);
  setHtml('lt-sub', `<span>${escHtml(detailLine(st))}</span>`);
  if (!st.prog) _confirmRestart = false;
  const goal = `
    <section class="goal${rd.ready ? ' is-done' : ''}" aria-label="Megtanult szavak">
      <div class="goal-head">
        <span class="goal-label">Megtanult szavak</span>
        <span class="goal-count"><strong>${rd.learned}</strong> / ${rd.total}</span>
      </div>
      <div class="goal-bar" style="--p:${rd.total ? rd.learned / rd.total : 0}"><div class="goal-bar-fill"></div></div>
    </section>`;
  // A folyamatban lévő zárás a sáv alatt; zárható leckénél az indító; lezártnál előbb az eredmények, az újrazárás a végén
  if (st.prog) {
    setHtml('lt-body', `${goal}${runCardHtml(lesson, st)}${statsHtml(st)}`);
    return;
  }
  const action = rd.ready ? startPanelHtml(lesson, st) : missingHtml(lesson, rd);
  const changedNote = st.changed && !rd.ready
    ? '<p class="lt-note lt-changed" role="status">A lecke szólistája megváltozott, ezért a félbehagyott zárás nem folytatható. Új zárás akkor indítható, ha a lecke minden szava megtanult.</p>' : '';
  setHtml('lt-body', `
    ${goal}${changedNote}
    ${st.closed ? statsHtml(st) + action : action + statsHtml(st)}`);
}

/* ── Műveletek ─────────────────────────────────────────── */

function toggleLessonTestListen() {
  setLessonTestListen(!lessonTestListen());
  if (_lesson !== null) renderDetail(_lesson);
  document.getElementById('lt-listen-switch')?.focus({ preventScroll: true });
}

// Indítás vagy folytatás: a folyamatban lévő zárás folytatódik; megváltozott szólistánál új zárás indul
function startLessonTestFromScreen() {
  if (_lesson === null) return;
  _confirmRestart = false;
  startLessonTest(_lesson, { listen: lessonTestListen(), origin: 'lessons', restart: lessonTestState(_lesson).changed });
}

// Újrakezdés: előbb a lapon belüli megerősítés (felugró ablak nélkül)
function askRestartLessonTest() {
  if (_lesson === null) return;
  _confirmRestart = true;
  renderDetail(_lesson);
  document.querySelector('#lt-body .lt-confirm-yes')?.focus({ preventScroll: true });
}

function cancelRestartLessonTest() {
  if (_lesson === null) return;
  _confirmRestart = false;
  renderDetail(_lesson);
  document.querySelector('#lt-body .lt-restart')?.focus({ preventScroll: true });
}

function restartLessonTestFromScreen() {
  if (_lesson === null) return;
  _confirmRestart = false;
  startLessonTest(_lesson, { listen: lessonTestListen(), origin: 'lessons', restart: true });
}

// A legutóbbi zárásban hibás szavak gyakorlása a közös indító lappal (ez tanít; a zárás csak mér)
function practiceLessonTestMissedWords() {
  if (_lesson === null || typeof window === 'undefined' || !window.openQuestLauncher) return;
  const r = lessonTestState(_lesson).result;
  const ids = (Array.isArray(r?.missed) ? r.missed : []).map(m => m?.id).filter(id => state.words.some(w => w.id === id));
  if (!ids.length) return;
  window.openQuestLauncher({ title: `${_lesson}. lecke: nem ült`, fixedIds: ids, fixedLabel: 'A zárásban hibás szavak' });
}

// A hiányzó szavak gyakorlása a közös indító lappal (típus, irány, kérdésszám ott állítható)
function practiceLessonMissing() {
  if (_lesson === null || typeof window === 'undefined' || !window.openQuestLauncher) return;
  const rd = lessonReadiness(_lesson);
  if (!rd.missing.length) return;
  window.openQuestLauncher({ title: `${_lesson}. lecke: hiányzó szavak`, fixedIds: rd.missing.map(w => w.id), fixedLabel: 'A még nem megtanult szavak' });
}

export {
  askRestartLessonTest, cancelRestartLessonTest, lessonTestsBack, openLessonTests, practiceLessonMissing, practiceLessonTestMissedWords,
  renderLessonsScreen, restartLessonTestFromScreen, startLessonTestFromScreen, toggleLessonTestListen
};
