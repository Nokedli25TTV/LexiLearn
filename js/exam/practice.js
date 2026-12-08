// LexiLearn – exam/practice.js (V13.164)
// A dolgozatok japán módban, a NihonCore Dolgozatok oldalából: a Gyakorlás Modulok nézetének alképernyője
// (#screen-exam: a dolgozatok listája és egy dolgozat lobbija) és a kör (#screen-exam-quiz, fejléc és alsó menü nélkül).
//   · Lista: a dolgozatok (kis teszt, nagy dolgozat) a fajtájukkal, idejükkel, kérdésszámukkal, a legjobb
//     eredménnyel, a kitöltések számával és az utolsó nappal.
//   · Lobbi: a félbehagyott dolgozat (Folytatom, Eldobom), Mielőtt elkezded (hány lecke, ismétlés), Miből áll
//     (részenként a kérdésszám, a leckék), a beállítások (vizsga-mód: időre, romaji, magyar segítség, hang), a korábbi
//     eredmények (az utolsó öt, a legjobb, a változás az első óta), Kezdés.
//   · A kör: vizsga-módban fut az óra (az utolsó öt percben kiemelve), a választás a Tovább-ig módosítható, és csak a
//     végén látszik, mi volt jó; gyakorló módban nincs idő, és minden kérdés után jön a magyarázat. Kérdések: négy
//     válasz, mondat összerakása, beírás (romajival is: élőben kana). Ami az idő lejártáig nem került sorra,
//     megválaszolatlan (hibának számít).
//   · Az eredmény: eltalált kérdések és százalék (60%-tól megvan), az előző kitöltéshez mérve, az idő és a mód,
//     részenként és leckénként (a gyenge leckék megnyithatók), a hibák a helyes válasszal, az olvasott szövegek
//     fordítása; Hibáim újra (gyakorló módban, nem számít kitöltésnek), Megírom újra, Minden dolgozat (az útról nyitva
//     Vissza az útra is).
// Tárolás: a kitöltések a japán globalStats.exams-ben (legfeljebb 200, a statisztikával szinkronizál), a beállítások
// a practiceOptions.exam-ben, a futó dolgozat az eszközön (localStorage, 7 napig: kilépés vagy újratöltés után a
// lobbiból folytatható). Az óra a távollét alatt áll: kilépve, és akkor is, ha a lap csak háttérbe kerül (lezárt
// telefon, másik alkalmazás). A válaszok a napi naplóba kerülnek, és a nap tanult nap. A dolgozat a tanulási út nem
// kötelező lépése: 60%-tól kész, akárhonnan nyílt meg.
import { todayKey } from '../core/dates.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { courseKey, loadCourseLesson, loadedCourseLesson } from '../features/course.js';
import { hasJa, ja, rich } from '../features/course-text.js';
import { openGrammar } from '../features/grammar.js';
import { logActivity } from '../habit/goal.js';
import { playSpeed } from '../listening/engine.js';
import { loadPatterns, loadedPatterns } from '../patterns/practice.js';
import { speakWord } from '../practice/tts.js';
import { loadSentences, loadedSentences } from '../sentence/practice.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { pathRecordInto, pathStepById } from '../path/engine.js';
import { currentPathView, pathEndHtml, pathStore } from '../path/session.js';
import {
  EXAM_PASS, EXAM_SECTIONS, EXAM_SEC_ORDER, EXAM_SEC_SHORT, buildExam, examAnswerText, examById, examCheckPuzzle, examCheckTyped, examCount,
  examInputKana, examKindName, examLessonChip, examLessonName, examMinutes, examOptionRomaji, examPct, examPlanSummary, examPushAttempt,
  EXAM_LESSON_ORDER, examReviewLessons, examRomaji, examsShown, examTally, examTrendText, examWeakLessons
} from './engine.js';

const RUN_KEY = 'lexi_exam_run';
const RUN_MAX_AGE = 7 * 86400000;
const LOW_MS = 5 * 60000;
const PLAY = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5z"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const CHEV = '<svg class="ex-row-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';

const $ = id => document.getElementById(id);
const isJa = () => currentMode === 'japanese';
const fmtTime = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtDate = ts => { const d = new Date(ts); return `${d.getFullYear()}. ${String(d.getMonth() + 1).padStart(2, '0')}. ${String(d.getDate()).padStart(2, '0')}.`; };
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PASS100 = EXAM_PASS * 100;

/* ── Tárolás ──────────────────────────────────────────────── */

function examAttempts() {
  const list = appData.japanese.globalStats?.exams;
  return Array.isArray(list) ? list.filter(a => a && a.exam && a.total) : [];
}
const attemptsOf = id => examAttempts().filter(a => a.exam === id);

function examOpts() {
  const saved = appData.japanese.practiceOptions?.exam || {};
  return { examMode: saved.examMode !== false, romaji: saved.romaji !== false, hu: saved.hu !== false, audio: saved.audio !== false };
}
function setExamOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.exam = { ...examOpts(), ...patch };
  saveSettings();
}

// A futó dolgozat (eszköz-helyi): újratöltés, véletlen bezárás vagy kilépés után a lobbiból folytatható. Az óra a
// távollét alatt áll: a hátralévő idő mentődik, nem a lejárat időpontja. A javító kör nem mentődik.
function saveRun() {
  if (!R || R.done || R.retry || !R.items.length) return;
  const now = R.pausedAt || Date.now(); // háttérben az óra áll: a megállás pillanatának állása mentődik
  try {
    localStorage.setItem(RUN_KEY, JSON.stringify({
      exam: R.exam.id, savedTs: Date.now(), examMode: R.examMode, score: R.score,
      elapsedMs: now - R.startTs, leftMs: R.examMode ? Math.max(0, R.endTs - now) : 0,
      items: R.items.map(({ picked, order, tray, ...it }) => it),
      results: R.results.map(({ item, ...r }) => ({ ...r, i: R.items.indexOf(item) }))
    }));
  } catch (e) { /* privát mód vagy betelt tár */ }
}
function loadRun(examId) {
  try {
    const st = JSON.parse(localStorage.getItem(RUN_KEY) || 'null');
    if (!st || st.exam !== examId || !Array.isArray(st.items) || !st.items.length) return null;
    if (Date.now() - st.savedTs > RUN_MAX_AGE || (st.results || []).length >= st.items.length) return null;
    return st;
  } catch (e) { return null; }
}
function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) { /* privát mód */ } }

/* ── A dolgozat adatai (a leckék, a mondatok és a minták; a képernyő első megnyitásakor töltődnek be) ── */

const _ready = new Set();
const _pendingData = new Map();
let _failed = null;
const lessonsOf = ex => [...ex.lessons, ...examReviewLessons(ex)];
const examCtx = () => ({ lesson: id => loadedCourseLesson(id), sentences: loadedSentences() || [], patterns: loadedPatterns() || [] });
function loadExamData(ex) {
  if (_ready.has(ex.id)) return Promise.resolve();
  if (_pendingData.has(ex.id)) return _pendingData.get(ex.id);
  _failed = null;
  const p = Promise.all([loadSentences(), loadPatterns(), ...lessonsOf(ex).map(id => loadCourseLesson(id))])
    .then(() => { _ready.add(ex.id); _pendingData.delete(ex.id); })
    .catch(e => { _pendingData.delete(ex.id); _failed = ex.id; throw e; });
  _pendingData.set(ex.id, p);
  return p;
}
// van-e olvasmány a dolgozat (vagy a korábbi) leckéinél (a betöltés előtt: igen, minden dolgozatnál van)
const hasPassages = ex => !_ready.has(ex.id) || lessonsOf(ex).some(id => { const r = loadedCourseLesson(id)?.reading; return !!(r?.text?.length && r.questions?.length); });
const planOpts = (ex, o = examOpts()) => ({ audio: o.audio, passages: hasPassages(ex) });

/* ── A Dolgozatok képernyő: lista és lobbi ─────────────────── */

let _view = { exam: null, origin: 'modules' };

function openExamScreen() { _view = { exam: null, origin: 'modules' }; showScreen('exam'); }
// egy dolgozat lobbija (origin: 'path', ha a tanulási útról nyílt)
function openExam(id, origin = 'modules') {
  const ex = examById(id);
  if (!isJa() || !ex) return false;
  _view = { exam: ex.id, origin };
  showScreen('exam');
  return true;
}
function examScreenBack() {
  if (_view.exam && _view.origin === 'path') { showScreen('path'); return; }
  if (_view.exam) { _view = { exam: null, origin: 'modules' }; renderExamScreen(); window.scrollTo?.(0, 0); return; }
  openPracticeModules();
}
function toggleExamSetting(key) {
  if (!['examMode', 'romaji', 'hu', 'audio'].includes(key)) return;
  setExamOpts({ [key]: !examOpts()[key] });
  renderExamScreen();
}

function renderExamScreen() {
  const body = $('ex-body');
  if (!body) return;
  const sub = $('ex-sub');
  const back = $('ex-back-label');
  const title = $('ex-title');
  if (!isJa()) {
    if (sub) sub.innerHTML = '';
    body.innerHTML = '<p class="lt-note">A dolgozatok a japán módhoz tartoznak. Válts japán módra a fejlécben.</p>';
    return;
  }
  const ex = _view.exam ? examById(_view.exam) : null;
  if (back) back.textContent = !ex ? 'Modulok' : _view.origin === 'path' ? 'Az út' : 'Dolgozatok';
  const backBtn = back?.closest('button');
  if (backBtn) backBtn.setAttribute('aria-label', `Vissza: ${back.textContent}`);
  if (title) title.textContent = ex ? ex.title : 'Dolgozatok';
  if (ex) renderLobby(ex, body, sub); else renderIndex(body, sub);
}

function renderIndex(body, sub) {
  const shown = examsShown();
  const atts = examAttempts();
  if (sub) sub.innerHTML = `<span><b>${shown.length}</b> dolgozat</span><span>JLPT N5–N4</span><span>Nem kötelező</span>`;
  const rows = shown.map(ex => {
    const mine = atts.filter(a => a.exam === ex.id);
    const best = mine.reduce((m, a) => Math.max(m, examPct(a.correct, a.total)), -1);
    const last = mine[mine.length - 1];
    return `
      <button type="button" class="ex-row${ex.kind === 'big' ? ' is-big' : ''}${best >= PASS100 ? ' is-passed' : ''}" onclick="openExam('${ex.id}')">
        <span class="ex-glyph" lang="ja" aria-hidden="true">${escHtml(ex.glyph)}</span>
        <span class="ex-row-text">
          <span class="ex-row-kicker">${examKindName(ex)} · ${examMinutes(ex)} perc</span>
          <span class="ex-row-title">${escHtml(ex.title)}</span>
          <span class="ex-row-sub">${examCount(ex, planOpts(ex))} kérdés · ${mine.length ? `${mine.length} kitöltés · utoljára ${fmtDate(last.ts)}` : 'még nem írtad meg'}</span>
        </span>
        <span class="ex-row-score"${mine.length ? ` aria-label="Legjobb: ${best}%"` : ''}>${mine.length ? `${best}%` : '–'}</span>
        ${CHEV}
      </button>`;
  }).join('');
  body.innerHTML = `
    <p class="pf-text ex-intro">Négy leckénként egy kis teszt (30 perc), tizenkét leckénként egy nagy dolgozat (60 perc). Minden kitöltés más kérdésekből áll, és elmentődik: látod, mennyit fejlődtél.</p>
    <div class="ex-list">${rows}</div>`;
}

function historyHtml(ex) {
  const mine = attemptsOf(ex.id);
  if (!mine.length) return '<p class="pf-text ex-history-empty">Ezt a dolgozatot még nem írtad meg.</p>';
  const best = mine.reduce((m, a) => Math.max(m, examPct(a.correct, a.total)), 0);
  const rows = mine.slice(-5).reverse().map(a => `
        <li class="ex-att">
          <span class="ex-att-date">${fmtDate(a.ts)}</span>
          <span class="ex-att-mode">${a.examMode ? 'vizsga' : 'gyakorló'}</span>
          <span class="ex-att-time">${fmtTime(a.durationMs)}${a.timeUp ? ' · lejárt' : ''}</span>
          <strong class="ex-att-score${examPct(a.correct, a.total) >= PASS100 ? ' is-ok' : ''}">${a.correct} / ${a.total} · ${examPct(a.correct, a.total)}%</strong>
        </li>`).join('');
  const trend = examTrendText(mine);
  return `
      <p class="pf-text ex-history-head">Legjobb: <b>${best}%</b> · ${mine.length} kitöltés</p>
      <ul class="ex-att-list">${rows}</ul>
      ${trend ? `<p class="pf-text cj-note">${trend}</p>` : ''}`;
}

// a lobbi leírása: a fajta, az idő és a kérdésszám a fejlécben van, itt csak a tartalom („Az 5–8. lecke anyaga …”)
const heroDesc = ex => ex.desc.replace(/^(?:Kis teszt|Nagy dolgozat), \d+ perc, \d+ kérdés: (\S)/, (_, c) => c.toUpperCase());

function renderLobby(ex, body, sub) {
  const o = examOpts();
  const ready = _ready.has(ex.id);
  if (!ready && !_pendingData.has(ex.id) && _failed !== ex.id) {
    const again = () => { if (document.body?.dataset.screen === 'exam' && _view.exam === ex.id) renderExamScreen(); };
    loadExamData(ex).then(again, again);
  }
  const plan = examPlanSummary(ex, planOpts(ex, o));
  const count = examCount(ex, planOpts(ex, o));
  if (sub) sub.innerHTML = `<span>${examKindName(ex)}</span><span><b>${examMinutes(ex)}</b> perc</span><span><b>${count}</b> kérdés</span>`;
  const saved = loadRun(ex.id);
  const resume = !saved ? '' : `
    <section class="ex-resume" aria-labelledby="ex-resume-title">
      <div class="ex-resume-text">
        <p class="ex-resume-title" id="ex-resume-title">Félbehagyott dolgozatod van</p>
        <p class="ex-resume-sub">${saved.results.length} / ${saved.items.length} kérdés megvan${saved.examMode ? ` · ${fmtTime(saved.leftMs)} van hátra <span class="ex-nw">(vizsga-mód)</span>` : ' · <span class="ex-nw">gyakorló mód</span>'}</p>
      </div>
      <div class="ex-resume-actions">
        <button type="button" class="btn-quiet ex-resume-go" onclick="resumeExam()">Folytatom</button>
        <button type="button" class="btn-quiet" onclick="discardExamRun()">Eldobom</button>
      </div>
    </section>`;
  const toggle = (key, name, note) => `
      <button class="pf-toggle" role="switch" aria-checked="${o[key]}" aria-describedby="ex-${key}-text" onclick="toggleExamSetting('${key}')">
        <span>${name}</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
      <p class="pf-text cj-note" id="ex-${key}-text">${note}</p>`;
  const parts = EXAM_SEC_ORDER.filter(s => plan[s] > 0).map(s => `
        <li class="ex-part"><span class="ex-part-name">${EXAM_SECTIONS[s]}</span><span class="ex-part-n">${plan[s]} kérdés</span></li>`).join('');
  let cta;
  if (!ready) {
    cta = _failed === ex.id
      ? '<p class="lt-note">A kérdésekhez szükséges leckék most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p><button type="button" class="btn-quiet ex-retry-load" onclick="examReload()">Újra</button>'
      : '<button class="cta-learn cta-compact" disabled><span class="cta-main">Kérdések betöltése</span></button>';
  } else {
    cta = `<button class="cta-learn cta-compact${saved ? ' is-secondary' : ''}" id="ex-start" onclick="startExam()"><span class="cta-main">${saved ? 'Új kitöltés' : 'Kezdés'} · ${count} kérdés</span></button>`;
  }
  body.innerHTML = `
    ${resume}
    <section class="ex-hero" aria-label="A dolgozat">
      <span class="ex-glyph is-lg" lang="ja" aria-hidden="true">${escHtml(ex.glyph)}</span>
      <p class="ex-hero-desc">${escHtml(heroDesc(ex))}</p>
    </section>
    <section class="pf-section" aria-labelledby="ex-before">
      <h2 class="pf-title" id="ex-before">Mielőtt elkezded</h2>
      <p class="pf-text">${o.examMode ? `${examMinutes(ex)} perced van, és csak a végén látod, mit találtál el.` : 'Nincs idő, és minden kérdés után jön a magyarázat.'} Ha közben kilépsz, innen folytathatod. A dolgozathoz ${PASS100}% kell, és minden kitöltés más kérdésekből áll.</p>
    </section>
    <section class="pf-section" aria-labelledby="ex-parts">
      <h2 class="pf-title" id="ex-parts">Miből áll</h2>
      <ul class="ex-parts">${parts}</ul>
      <p class="ex-lessons${ex.lessons.length > 12 ? ' is-many' : ''}">${ex.lessons.map(id => `<span class="ex-lesson-chip">${escHtml(examLessonChip(id))}</span>`).join('')}</p>
    </section>
    <section class="pf-section" aria-labelledby="ex-settings">
      <h2 class="pf-title" id="ex-settings">Beállítások</h2>
      ${toggle('examMode', 'Vizsga-mód: időre', `Fut az óra (${examMinutes(ex)} perc), és csak a végén látod, mit találtál el: mint a JLPT-n. Kikapcsolva nincs idő, és minden kérdés után jön a magyarázat.`)}
      ${toggle('romaji', 'Romaji segítség', 'A japán szavak alatt látszik az átírás. Kikapcsolva csak a kana és a kanji marad.')}
      ${toggle('hu', 'Magyar segítség', 'A mondatok alatt látszik a fordítás, ahol az nem maga a feladat.')}
      ${toggle('audio', 'Hanggal', 'Van hallás rész: a mondatot meghallgatod. Kikapcsolva a hallás rész kimarad, a helyére olvasós kérdés kerül.')}
    </section>
    <section class="pf-section" aria-labelledby="ex-history">
      <h2 class="pf-title" id="ex-history">Korábbi eredményeid</h2>
      ${historyHtml(ex)}
    </section>
    <div class="kana-start">${cta}</div>`;
}
function examReload() {
  _failed = null;
  renderExamScreen();
}

// A Modulok nézet kártyája (japán módban mindig)
function examEntryHtml() {
  if (!isJa()) return '';
  const atts = examAttempts();
  const shown = examsShown();
  const best = atts.reduce((m, a) => Math.max(m, examPct(a.correct, a.total)), 0);
  return moduleCardHtml({
    cls: 'exam-entry-btn', onclick: 'openExamScreen()', icon: '験', tone: 'indigo', phase: 'Időre is', title: 'Dolgozatok',
    desc: 'Négy leckénként kis teszt, tizenkét leckénként nagy dolgozat.',
    meta: atts.length ? `${atts.length} kitöltés · legjobb ${best}%` : `${shown.length} dolgozat · 30 vagy 60 perc`
  });
}

/* ── A kör ────────────────────────────────────────────────── */

let R = null; // { exam, items, idx, results, startTs, endTs, timer, examMode, retry, score, done, cur, origin, opts }

function startExam() {
  const ex = _view.exam ? examById(_view.exam) : null;
  if (!isJa() || !ex || !_ready.has(ex.id)) return false;
  const o = examOpts();
  const items = buildExam(ex, examCtx(), { audio: o.audio });
  if (!items.length) { showToast('Ehhez a dolgozathoz most nincs kérdés.'); return false; }
  clearRun(); // új kitöltés: a korábbi félbehagyott lezárul
  R = { exam: ex, items, idx: 0, results: [], score: 0, examMode: o.examMode, retry: false, origin: _view.origin, done: false, startTs: Date.now() };
  R.endTs = R.examMode ? R.startTs + examMinutes(ex) * 60000 : 0;
  beginRun();
  saveRun();
  return true;
}
function resumeExam() {
  const ex = _view.exam ? examById(_view.exam) : null;
  const st = ex && loadRun(ex.id);
  if (!st) { renderExamScreen(); return false; }
  const items = st.items;
  R = {
    exam: ex, items, results: st.results.map(r => ({ ...r, item: items[r.i] })), score: st.score || 0, examMode: !!st.examMode, retry: false,
    origin: _view.origin, done: false, startTs: Date.now() - (st.elapsedMs || 0)
  };
  R.idx = R.results.length;
  R.endTs = R.examMode ? Date.now() + (st.leftMs || 0) : 0;
  beginRun();
  return true;
}
function discardExamRun() { clearRun(); renderExamScreen(); }
// „Hibáim újra”: a hibás kérdések gyakorló módban (idő nélkül, visszajelzéssel); nem számít kitöltésnek
function startRetry(items) {
  if (!R || !items.length) return;
  const ex = R.exam;
  R = {
    exam: ex, items: items.map(({ picked, order, tray, ...it }) => ({ ...it, ...(it.options ? { options: shuffle(it.options) } : {}) })),
    idx: 0, results: [], score: 0, examMode: false, retry: true, origin: R.origin, done: false, startTs: Date.now(), endTs: 0
  };
  beginRun();
}
function examRetry() { if (R?.wrong?.length) startRetry(R.wrong.map(r => r.item)); }

function beginRun() {
  R.opts = examOpts();
  showScreen('examquiz');
  $('screen-exam-quiz')?.classList.remove('is-end');
  clearInterval(R.timer);
  if (R.examMode) R.timer = setInterval(tick, 1000);
  tick();
  if (R.idx >= R.items.length) finish(false); else renderCard();
}
function tick() {
  if (!R) return;
  const v = $('exq-clock');
  if (!R.examMode) {
    if (v) { v.textContent = `Helyes: ${R.results.filter(r => r.correct).length}`; v.classList.remove('is-low'); }
    return;
  }
  const left = R.endTs - (R.pausedAt || Date.now());
  if (v) { v.textContent = fmtTime(left); v.classList.toggle('is-low', left <= LOW_MS); }
  if (left <= 0 && !R.done && !R.pausedAt) finish(true);
}
// A lap háttérbe kerülésekor (lezárt telefon, másik alkalmazás vagy fül) az óra megáll: a megállás pillanata
// rögzül, az óra leáll, és a dolgozat elmentődik (a hátralévő idővel). Visszatéréskor az óra a megállás óta eltelt
// idővel később jár le, és újraindul; a távollét a kitöltés idejébe sem számít bele (gyakorló módban sem).
function pauseExamClock() {
  if (!R || R.done || R.pausedAt) return;
  R.pausedAt = Date.now();
  clearInterval(R.timer);
  R.timer = null;
  saveRun();
}
function resumeExamClock() {
  if (!R || R.done || !R.pausedAt) return;
  const away = Math.max(0, Date.now() - R.pausedAt);
  R.pausedAt = 0;
  R.startTs += away;
  if (R.examMode) {
    R.endTs += away;
    clearInterval(R.timer);
    R.timer = setInterval(tick, 1000);
  }
  tick();
}
// A kör képernyőjét elhagyva (a kilépés gombja nélkül is) a futó dolgozat elmentődik és megáll
function examOnScreen(key) {
  if (key === 'examquiz' || !R || R.done) return;
  saveRun();
  clearInterval(R.timer);
  speakWord('');
  R.done = true;
  R.suspended = true;
}

function updateBar() {
  const n = R.items.length;
  const it = R.items[R.idx];
  const fill = $('exq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / n})`;
  const count = $('exq-count');
  if (count) count.textContent = `${Math.min(R.idx + 1, n)} / ${n}`;
  const sec = $('exq-sec');
  if (sec) sec.textContent = it ? `${EXAM_SEC_SHORT[it.sec]}${R.retry ? ' · Hibáim újra' : ''}` : '';
}

const kindLine = it => `${EXAM_SECTIONS[it.sec]}${it.lesson ? ` · ${examLessonName(it.lesson)}` : ''}`;
const huLine = it => (it.hu && R.opts.hu ? `<p class="ex-hint-hu">${escHtml(it.hu)}</p>` : '');
const roHtml = s => (s && R.opts.romaji ? `<small class="ex-ro">${escHtml(s)}</small>` : '');

// az olvasott szöveg (mondatonként; a par jelű mondat új bekezdést kezd); a kanás szövegnél (1–4. lecke) a kana-darabok
// fölött romaji, ha kéred
function passageHtml(set) {
  const paras = [];
  set.text.forEach(s => { if (s.par || !paras.length) paras.push([]); paras[paras.length - 1].push(s); });
  const spaced = set.text.some(s => /\s/.test(s.jp));
  const kanaOnly = !set.text.some(s => /\[/.test(s.jp)) && R.opts.romaji;
  const jp = s => (!kanaOnly ? ja(s) : s.split(/(\s+)/).map(w => (/^[ぁ-ゖァ-ヺー]+$/.test(w)
    ? `<ruby class="ex-rj">${escHtml(w)}<rt>${escHtml(examRomaji(w, { particle: true }))}</rt></ruby>` : escHtml(w))).join(''));
  return `
    <section class="lq-passage">
      <p class="wi-label">Olvasd el a szöveget</p>
      ${set.title ? `<h2 class="lq-passage-title" lang="ja">${jp(set.title)}</h2>` : ''}
      <div class="lq-passage-text${kanaOnly ? ' is-romaji' : ''}" lang="ja">${paras.map(p => `<p>${p.map(s => jp(s.jp)).join(spaced ? ' ' : '')}</p>`).join('')}</div>
      ${set.words?.length ? `<dl class="lq-words">${set.words.map(w => `<div><dt lang="ja">${ja(w.jp)}</dt><dd>${escHtml(w.hu)}</dd></div>`).join('')}</dl>` : ''}
    </section>`;
}
const passageOf = it => loadedCourseLesson(it.lesson)?.reading || null;

// a mondat tokenjei egy hiánnyal (partikula-kérdés)
function blankSentenceHtml(it) {
  return `<div class="mm-sentence ex-sentence" role="group" aria-label="A mondat">${it.tokens.map((t, i) => (i === it.blank
    ? '<span class="mm-slot is-active ex-blank" aria-label="hiányzó partikula"><span lang="ja">？</span></span>'
    : `<span class="mm-tok is-${t.type}"><span class="mm-jp" lang="ja">${escHtml(t.jp)}</span>${R.opts.romaji ? `<small class="mm-ro">${escHtml(t.romaji)}</small>` : ''}</span>`)).join('')}</div>`;
}
const patternSentence = it => `${ja(it.cloze[0])}<span class="ex-hl">${ja(it.fill)}</span>${ja(it.cloze[1])}`;
const clozeSentence = it => `${ja(it.cloze[0])}<span class="ex-gap" aria-label="hiányzó rész">＿＿</span>${ja(it.cloze[1])}`;

function renderCard() {
  const it = R.items[R.idx];
  R.cur = { item: it, done: false };
  updateBar();
  speakWord(''); // az előző kártya hangja ne szóljon tovább
  const last = R.idx + 1 >= R.items.length;
  let main = '';
  let below = '';
  if (it.type === 'choice') {
    const set = it.kind === 'passage' ? passageOf(it) : null;
    const jpBlock = it.kind === 'particle' ? blankSentenceHtml(it)
      : it.kind === 'pattern' ? `<p class="gq-ja lq-ja ex-jp" lang="ja">${patternSentence(it)}</p>`
        : it.jp ? `<p class="gq-ja lq-ja ex-jp" lang="ja">${ja(it.jp)}</p>${it.kind === 'read' && it.romaji && R.opts.romaji ? `<p class="ex-jp-ro">${escHtml(it.romaji)}</p>` : ''}` : '';
    const listen = it.kind === 'listen' ? `
      <div class="lq-listen ex-listen">
        <button type="button" class="lq-play" onclick="examPlay()" aria-label="Lejátszás">${PLAY}</button>
        <button type="button" class="lq-show ex-slow" onclick="examPlay(true)">Lassabban</button>
        <button type="button" class="lq-show" id="exq-show" onclick="examShowText()">Nem szól? Mutasd leírva</button>
      </div>
      <p class="gq-ja lq-ja lq-listen-text" id="exq-listen-text" lang="ja" hidden>${ja(it.ex.jp)}</p>` : '';
    const long = it.options.some(o => String(o).length > 14);
    main = `
      ${set ? passageHtml(set) : ''}
      <p class="lq-ask" id="exq-ask">${ja(it.prompt)}</p>
      ${jpBlock}${listen}
      ${it.kind === 'particle' || it.kind === 'pattern' ? huLine(it) : ''}`;
    below = `
    <div class="gq-options ex-options${long ? ' is-long' : ''}" role="group" aria-label="Lehetőségek">
      ${it.options.map((o, i) => `<button type="button" class="gq-opt${hasJa(o) ? ' is-ja' : ''}" data-i="${i}" onclick="examPick(${i})"><span${hasJa(o) ? ' lang="ja"' : ''}>${ja(o)}</span>${roHtml(examOptionRomaji(it, o))}</button>`).join('')}
    </div>`;
  } else if (it.type === 'tokens') {
    let tray = shuffle(it.tokens.map((_, i) => i));
    if (tray.length > 1 && tray.every((x, i) => x === i)) tray = [...tray.slice(1), tray[0]];
    R.cur.tray = tray;
    R.cur.order = [];
    main = `
      <p class="lq-ask">${escHtml(it.prompt)}</p>
      <p class="mm-tr">${escHtml(it.hu)}</p>
      <p class="cj-build-label mm-area-label">A mondat</p>
      <div class="mm-answer" id="exq-answer" role="group" aria-label="A mondatod"></div>`;
    below = `
    <p class="cj-build-label" id="exq-pool-label">Szavak <span>koppints rájuk sorban</span></p>
    <div class="mm-pool" id="exq-pool" role="group" aria-label="Szavak"></div>`;
  } else {
    const target = it.kind === 'conj' ? `
      <div class="ex-word">
        <span class="ex-word-jp" lang="ja">${escHtml(it.word.kanji)}</span>
        ${it.word.kanji !== it.word.kana ? `<span class="ex-word-kana" lang="ja">${escHtml(it.word.kana)}</span>` : ''}
        ${roHtml(it.word.romaji)}
        <span class="ex-word-hu">${escHtml(it.word.hu)}</span>
      </div>
      <p class="ex-target"><span>Alak</span> <b>${escHtml(it.formName)}</b></p>`
      : `<p class="gq-ja lq-ja ex-jp" lang="ja">${clozeSentence(it)}</p>${huLine(it)}`;
    main = `
      <p class="lq-ask">${escHtml(it.prompt)}</p>
      ${target}`;
    below = `
    <div class="ex-typed">
      <input id="exq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="kanával vagy romajival" aria-label="A válaszod" oninput="examInput()" onkeydown="examKey(event)">
      <div class="kana-preview ex-preview" id="exq-preview" aria-live="polite"></div>
    </div>`;
  }
  const submitBar = it.type !== 'choice' || R.examMode
    ? `<div class="next-bar" id="exq-submitbar"><button class="next-btn" id="exq-submit" onclick="examSubmit()" disabled>${R.examMode ? 'Tovább' : 'Ellenőrzés'}</button></div>` : '';
  $('exq-body').innerHTML = `
    <div class="kq-card gq-card lq-card ex-card is-${it.kind}">
      <p class="kq-kind">${escHtml(kindLine(it))}</p>
      ${main}
      <div class="gq-feedback ex-feedback" id="exq-feedback" aria-live="polite"></div>
    </div>
    ${below}
    <button type="button" class="kq-dunno lq-dunno" id="exq-dunno" onclick="examDontKnow()">Nem tudom</button>
    ${submitBar}
    <div class="next-bar" id="exq-next" hidden><button class="next-btn" onclick="examNext()">${last ? 'Eredmény' : 'Következő'} ${ARROW}</button></div>`;
  if (it.type === 'tokens') renderPuzzle();
  if (it.type === 'typed') setTimeout(() => $('exq-input')?.focus({ preventScroll: true }), 60);
  if (it.kind === 'listen') examPlay();
  // ugyanannak a szövegnek a következő kérdése: a kérdéshez görget (a szöveg fölötte marad)
  const prev = R.items[R.idx - 1];
  if (it.kind === 'passage' && prev?.kind === 'passage' && prev.lesson === it.lesson) $('exq-ask')?.scrollIntoView?.({ block: 'start' });
  else if (typeof window !== 'undefined') window.scrollTo?.(0, 0);
}

function renderPuzzle() {
  const c = R.cur;
  const it = c.item;
  const piece = (i, area) => {
    const t = it.tokens[i];
    return `<button type="button" class="cj-piece mm-piece is-${t.type}" data-i="${i}" data-area="${area}" onclick="examMove(${i})"${c.done ? ' disabled' : ''}><span lang="ja">${escHtml(t.jp)}</span>${R.opts.romaji ? `<small>${escHtml(t.romaji)}</small>` : ''}</button>`;
  };
  const ans = $('exq-answer');
  const pool = $('exq-pool');
  if (ans) ans.innerHTML = c.order.length ? c.order.map(i => piece(i, 'answer')).join('') : '<span class="mm-empty">Koppints a szavakra a kívánt sorrendben.</span>';
  if (pool) pool.innerHTML = c.tray.filter(i => !c.order.includes(i)).map(i => piece(i, 'tray')).join('');
  const sb = $('exq-submit');
  if (sb) sb.disabled = c.done || c.order.length !== it.tokens.length;
}
// Koppintás: a tálcáról a válasz végére, a válaszból vissza a tálcára
function examMove(i) {
  const c = R?.cur;
  i = Number(i);
  if (!c || c.done || c.item.type !== 'tokens' || !(i >= 0 && i < c.item.tokens.length)) return;
  c.order = c.order.includes(i) ? c.order.filter(x => x !== i) : [...c.order, i];
  renderPuzzle();
}

// Választás: gyakorló módban azonnal válasz; vizsga-módban kijelölés, a Tovább-ig módosítható
function examPick(i) {
  const c = R?.cur;
  i = Number(i);
  if (!c || c.done || c.item.type !== 'choice' || c.item.options[i] === undefined) return;
  if (!R.examMode) { answer(c.item.options[i], false, i); return; }
  c.picked = i;
  document.querySelectorAll('#exq-body .gq-opt').forEach(b => {
    const on = Number(b.dataset.i) === i;
    b.classList.toggle('is-picked', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const sb = $('exq-submit');
  if (sb) sb.disabled = false;
}
function examSubmit() {
  const c = R?.cur;
  if (!c || c.done) return;
  const it = c.item;
  if (it.type === 'choice') { if (c.picked != null) answer(it.options[c.picked], false, c.picked); return; }
  if (it.type === 'tokens') { if (c.order.length === it.tokens.length) answer(c.order.slice(), false); return; }
  const v = $('exq-input')?.value || '';
  if (v.trim()) answer(v, false);
}
function examDontKnow() {
  const c = R?.cur;
  if (c && !c.done) answer(null, true);
}
// Gépelés közben: romajinál élőben a kana
function examInput() {
  const input = $('exq-input');
  if (!input) return;
  const v = input.value.trim();
  const prev = $('exq-preview');
  if (prev) prev.textContent = /[a-z]/i.test(v) ? examInputKana(v) : '';
  const sb = $('exq-submit');
  if (sb) sb.disabled = !!R?.cur?.done || !v;
}
function examKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  examSubmit();
}

function examPlay(slow = false) {
  const it = R?.cur?.item;
  if (it?.kind !== 'listen') return;
  speakWord(it.say, false, { speed: playSpeed({ slow: !!slow }), onError: () => { if (R?.cur?.item === it) examShowText(); } });
}
function examShowText() {
  const el = $('exq-listen-text');
  if (el) el.hidden = false;
  const btn = $('exq-show');
  if (btn) btn.hidden = true;
}

function answer(given, dontKnow, pickIdx = null) {
  const c = R.cur;
  const it = c.item;
  c.done = true;
  let ok = false;
  let shown = '';
  if (!dontKnow) {
    if (it.type === 'choice') { ok = given === it.answer; shown = given; } else if (it.type === 'tokens') { ok = examCheckPuzzle(it, given); shown = given.map(i => it.tokens[i].jp).join(' '); } else { const r = examCheckTyped(it, given); ok = r.ok; shown = r.shown; }
  }
  const correctText = examAnswerText(it);
  R.results.push({ key: it.key, sec: it.sec, lesson: it.lesson, kind: it.kind, correct: ok, errorCode: ok ? null : dontKnow ? 'dont_know' : 'wrong_choice', given: shown, answer: correctText, item: it });
  if (ok) R.score += 10;
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
  speakWord('');
  saveRun();
  if (R.examMode) { examNext(); return; }
  showFeedback(it, ok, dontKnow, shown, correctText, pickIdx);
}

function showFeedback(it, ok, dontKnow, shown, correctText, pickIdx) {
  tick();
  if (it.type === 'choice') {
    const right = it.options.indexOf(it.answer);
    document.querySelectorAll('#exq-body .gq-opt').forEach(b => {
      const k = Number(b.dataset.i);
      b.disabled = true;
      b.classList.add(k === right ? 'is-correct' : k === pickIdx ? 'is-wrong' : 'is-dim');
    });
    if (it.kind === 'listen') { const t = $('exq-listen-text'); if (t) t.hidden = true; }
  } else if (it.type === 'tokens') {
    renderPuzzle();
    $('exq-answer')?.classList.add(ok ? 'is-correct' : 'is-wrong');
    const label = $('exq-pool-label');
    if (label && !$('exq-pool')?.children.length) label.hidden = true;
  } else {
    const input = $('exq-input');
    if (input) { input.disabled = true; if (!dontKnow) input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
    const prev = $('exq-preview');
    if (prev) prev.hidden = true;
  }
  ['exq-dunno', 'exq-show'].forEach(id => { const el = $(id); if (el) el.hidden = true; });
  const bar = $('exq-submitbar');
  if (bar) bar.hidden = true;
  const title = ok ? 'Így van' : dontKnow ? 'Ez a helyes válasz' : 'Nézzük meg együtt';
  const jpAns = hasJa(correctText);
  const row = (label, html, cls = '') => `<p class="ex-fb-row${cls}"><span class="wi-label">${label}</span><span>${html}</span></p>`;
  const fb = $('exq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line"><span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${title}</span></div>
      ${ok && it.type !== 'tokens' ? '' : row('Helyes', `<b${jpAns ? ' lang="ja"' : ''}>${ja(correctText)}</b>${it.answerRomaji && R.opts.romaji ? ` <small class="ex-ro">(${escHtml(it.answerRomaji)})</small>` : ''}`)}
      ${!ok && shown ? row('A te válaszod', `<span${hasJa(shown) ? ' lang="ja"' : ''}>${escHtml(shown)}</span>`, ' is-wrong') : ''}
      ${it.kind === 'listen'
        ? row('A mondat', `<span lang="ja">${ja(it.ex.jp)}</span>${it.ex.romaji && R.opts.romaji ? ` <small class="ex-ro">(${escHtml(it.ex.romaji)})</small>` : ''}`)
        : it.kind !== 'puzzle' && it.why ? `<p class="lq-why">${rich(it.why)}</p>` : ''}`;
  }
  const next = $('exq-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

function examNext() {
  if (!R || R.done || !R.cur?.done) return;
  R.idx++;
  if (R.idx >= R.items.length) { finish(false); return; }
  renderCard();
}

/* ── Befejezés, mentés, eredmény ──────────────────────────── */

const pushTimeout = it => R.results.push({ key: it.key, sec: it.sec, lesson: it.lesson, kind: it.kind, correct: false, errorCode: 'timeout', given: '', answer: examAnswerText(it), item: it });

function finish(timeUp) {
  if (!R || R.done) return;
  R.done = true;
  clearInterval(R.timer);
  speakWord('');
  // ami az idő lejártáig nem került sorra, az megválaszolatlan (hibának számít)
  for (let i = R.results.length; i < R.items.length; i++) pushTimeout(R.items[i]);
  const { total, correct, sections, lessons } = examTally(R.results);
  const durationMs = Math.max(0, Date.now() - R.startTs);
  R.wrong = R.results.filter(r => !r.correct);
  const fill = $('exq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-exam-quiz')?.classList.add('is-end');
  if (R.retry) { showRetrySummary(); return; }
  clearRun();
  const ex = R.exam;
  const att = {
    id: `e${Date.now()}${Math.random().toString(36).slice(2, 7)}`, ts: Date.now(), exam: ex.id, kind: ex.kind,
    examMode: !!R.examMode, timeUp: !!timeUp, durationMs, limitMs: R.examMode ? examMinutes(ex) * 60000 : 0,
    total, correct, sections, lessons, opts: { romaji: !!R.opts.romaji, hu: !!R.opts.hu, audio: !!R.opts.audio },
    wrong: R.wrong.slice(0, 60).map(r => ({ k: r.key, s: r.sec, l: r.lesson, c: r.errorCode }))
  };
  const gs = appData.japanese.globalStats;
  gs.exams = examPushAttempt(gs.exams, att);
  // a dolgozat a tanulási út (nem kötelező) lépése: 60%-tól kész, akárhonnan nyílt meg
  const step = pathStepById(ex.id);
  const pct = total ? correct / total : 0;
  const rec = step ? pathRecordInto(pathStore(), step.id, pct, todayKey()) : null;
  saveStats();
  const pathHtml = step && R.origin === 'path' ? pathEndHtml(step, pct, rec.wasDone, currentPathView()) : '';
  showSummary(att, timeUp, pathHtml);
}

function reviewRow(r) {
  const it = r.item;
  const q = it.kind === 'conj' ? `<span lang="ja">${escHtml(it.word.kanji)}</span> → ${escHtml(it.formName)}`
    : it.kind === 'particle' ? `<span lang="ja">${it.tokens.map((t, i) => (i === it.blank ? '＿' : escHtml(t.jp))).join(' ')}</span>`
      : it.kind === 'puzzle' ? escHtml(it.hu)
        : it.kind === 'listen' ? `<span lang="ja">${ja(it.ex.jp)}</span>`
          : it.kind === 'pattern' ? `<span lang="ja">${patternSentence(it)}</span>`
            : it.kind === 'cloze' ? `<span lang="ja">${clozeSentence(it)}</span>`
              : it.jp ? `${ja(it.prompt)} <span lang="ja">${ja(it.jp)}</span>` : ja(it.prompt);
  const set = it.kind === 'passage' ? passageOf(it) : null;
  return `
      <li class="ex-rev">
        <p class="ex-rev-q">${q}</p>
        <p class="ex-rev-a"><span class="wi-label">Helyes</span><b${hasJa(r.answer) ? ' lang="ja"' : ''}>${ja(r.answer)}</b></p>
        ${r.given ? `<p class="ex-rev-g"><span class="wi-label">A te válaszod</span><span${hasJa(r.given) ? ' lang="ja"' : ''}>${escHtml(r.given)}</span></p>`
          : `<p class="ex-rev-g"><span class="wi-label">${r.errorCode === 'timeout' ? 'Nem jutott rá idő' : 'Nem válaszoltál'}</span></p>`}
        ${it.why && it.kind !== 'read' && it.kind !== 'listen' ? `<p class="ex-rev-why">${rich(it.why)}</p>` : ''}
        <p class="ex-rev-meta">${EXAM_SECTIONS[r.sec]}${r.lesson ? ` · ${escHtml(examLessonName(r.lesson))}` : ''}${set?.titleHu ? ` · ${escHtml(set.titleHu)}` : ''}</p>
      </li>`;
}
const transHtml = set => `
        ${set.title ? `<p class="lq-trans-title"><span lang="ja">${ja(set.title)}</span>${set.titleHu ? `<span>${escHtml(set.titleHu)}</span>` : ''}</p>` : ''}
        <ol class="lq-trans-list">${set.text.map(s => `<li><span class="lq-trans-ja" lang="ja">${ja(s.jp)}</span><span class="lq-trans-hu">${escHtml(s.hu)}</span></li>`).join('')}</ol>`;
const barRow = (name, v) => {
  const q = examPct(v[0], v[1]);
  return `
      <div class="perf-row ex-bar${q >= PASS100 ? ' is-ok' : ''}">
        <span class="perf-name"><span>${name}</span></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${v[1] ? v[0] / v[1] : 0})"></span></span>
        <span class="perf-pct">${v[0]} / ${v[1]}</span>
      </div>`;
};

const backBtns = () => `${R.origin === 'path' ? '<button class="btn-quiet" onclick="examToPath()">Vissza az útra</button>' : ''}<button class="btn-quiet" onclick="examToList()">Minden dolgozat</button>`;

function showSummary(att, timeUp, pathHtml) {
  const ex = R.exam;
  const p = examPct(att.correct, att.total);
  const passed = p >= PASS100;
  const mine = attemptsOf(ex.id);
  const prev = mine.length > 1 ? mine[mine.length - 2] : null;
  const prevP = prev ? examPct(prev.correct, prev.total) : null;
  const weak = examWeakLessons(att.lessons);
  const wrong = R.wrong;
  const readIds = [];
  R.items.forEach(it => { if (it.kind === 'passage' && !readIds.includes(it.lesson) && passageOf(it)) readIds.push(it.lesson); });
  const note = (passed ? 'A dolgozathoz 60% kell: megvan.' : 'A dolgozathoz 60% kell. Nézd át a hibáidat, és írd meg újra: más kérdéseket kapsz.')
    + (prevP !== null ? ` Az előző kitöltésed ${prevP}% volt${p > prevP ? `: +${p - prevP} százalékpont.` : p < prevP ? '.' : ', most is annyi.'}` : '');
  const lessonKeys = Object.keys(att.lessons).sort((a, b) => EXAM_LESSON_ORDER.indexOf(a) - EXAM_LESSON_ORDER.indexOf(b));
  // a fő gomb a Hibáim újra (hibátlanul a Megírom újra), alatta egy sorban a többi; az út csak az útról nyitva
  const actions = (wrong.length
    ? `<button class="cta-learn cta-compact" onclick="examRetry()"><span class="cta-main">Hibáim újra · ${wrong.length}</span></button>`
    : '<button class="cta-learn cta-compact" onclick="examAgain()"><span class="cta-main">Megírom újra</span></button>')
    + `<div class="ex-more">${wrong.length ? '<button class="btn-quiet" onclick="examAgain()">Megírom újra</button>' : ''}${backBtns()}</div>`;
  $('exq-body').innerHTML = `
    <div class="round-end gq-end ex-end">
      <header class="re-head">
        <h1 class="re-title">${timeUp ? 'Lejárt az idő' : passed ? 'Megvan a dolgozat' : 'Ez most még nem lett meg'}</h1>
        <p class="re-subtitle">${escHtml(ex.title)}</p>
      </header>
      ${pathHtml}
      <section class="goal re-score${passed ? ' is-done' : ''}" aria-label="Eredmény">
        <div class="goal-head"><span class="goal-label">Eredmény</span><span class="goal-count"><strong>${att.correct} / ${att.total}</strong> · ${p}%</span></div>
        <div class="goal-bar" style="--p:${att.total ? att.correct / att.total : 0}"><div class="goal-bar-fill"></div></div>
      </section>
      <p class="pf-text ex-note">${note}</p>
      <p class="ex-chips"><span class="ex-chip">Idő: ${fmtTime(att.durationMs)}${att.limitMs ? ` / ${fmtTime(att.limitMs)}` : ''}</span><span class="ex-chip">${att.examMode ? 'Vizsga-mód' : 'Gyakorló mód'}</span></p>
      <section class="ex-block" aria-labelledby="ex-by-sec">
        <h2 class="detail-title" id="ex-by-sec">Részenként</h2>
        ${EXAM_SEC_ORDER.filter(s => att.sections[s]).map(s => barRow(EXAM_SECTIONS[s], att.sections[s])).join('')}
      </section>
      <section class="ex-block" aria-labelledby="ex-by-lesson">
        <h2 class="detail-title" id="ex-by-lesson">Leckénként</h2>
        <div class="ex-lesson-grid">
          ${lessonKeys.map(l => { const v = att.lessons[l]; const q = examPct(v[0], v[1]); return `<button type="button" class="ex-lesson${q >= PASS100 ? ' is-ok' : ' is-weak'}" onclick="openExamLesson('${l}')" aria-label="${escHtml(`${examLessonName(l)}: ${v[0]} / ${v[1]}, megnyitás`)}"><span class="ex-lesson-name">${escHtml(examLessonName(l))}</span><span class="ex-lesson-val">${v[0]} / ${v[1]}</span></button>`; }).join('')}
        </div>
        ${weak.length ? `<p class="pf-text ex-weak">Ezeket érdemes átismételni: ${weak.map(l => escHtml(examLessonName(l))).join(', ')}. A lecke nevére koppintva megnyílik.</p>` : ''}
      </section>
      ${wrong.length ? `
      <details class="ex-review"${wrong.length <= 6 ? ' open' : ''}>
        <summary class="ex-review-sum">Hibáid és a helyes válaszok (${wrong.length})</summary>
        <ul class="ex-rev-list">${wrong.map(reviewRow).join('')}</ul>
      </details>` : '<p class="pf-text ex-weak">Hibátlan: minden kérdést eltaláltál.</p>'}
      ${readIds.length ? `
      <details class="ex-review lq-trans">
        <summary class="ex-review-sum">Az olvasott ${readIds.length > 1 ? 'szövegek' : 'szöveg'} fordítása</summary>
        ${readIds.map(id => transHtml(loadedCourseLesson(id).reading)).join('')}
      </details>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  R.cur = null;
  if (typeof window !== 'undefined') window.scrollTo?.(0, 0);
}

function showRetrySummary() {
  const total = R.results.length;
  const correct = R.results.filter(r => r.correct).length;
  const still = R.wrong;
  $('exq-body').innerHTML = `
    <div class="round-end gq-end ex-end">
      <header class="re-head">
        <h1 class="re-title">Hibáid újra</h1>
        <p class="re-subtitle">${escHtml(R.exam.title)}</p>
      </header>
      <section class="goal re-score${still.length ? '' : ' is-done'}" aria-label="Eredmény">
        <div class="goal-head"><span class="goal-label">Most</span><span class="goal-count"><strong>${correct} / ${total}</strong></span></div>
        <div class="goal-bar" style="--p:${total ? correct / total : 0}"><div class="goal-bar-fill"></div></div>
      </section>
      <p class="pf-text ex-note">${still.length ? `Még ${still.length} kérdés nem ment: ezeket újra megnézheted.` : 'Most mindegyik megvan. A dolgozat eredménye ettől nem változik: ha javítanál rajta, írd meg újra.'}</p>
      <div class="re-actions">
        ${still.length ? `<button class="cta-learn cta-compact" onclick="examRetry()"><span class="cta-main">A maradék újra · ${still.length}</span></button>` : '<button class="cta-learn cta-compact" onclick="examAgain()"><span class="cta-main">Vissza a dolgozathoz</span></button>'}
        <div class="ex-more">${still.length ? '<button class="btn-quiet" onclick="examAgain()">Vissza a dolgozathoz</button>' : ''}${R.origin === 'path' ? '<button class="btn-quiet" onclick="examToPath()">Vissza az útra</button>' : ''}</div>
      </div>
    </div>`;
  R.cur = null;
  if (typeof window !== 'undefined') window.scrollTo?.(0, 0);
}

// A dolgozat lobbija (Megírom újra, Vissza a dolgozathoz)
function examAgain() {
  const ex = R?.exam;
  const origin = R?.origin || 'modules';
  R = null;
  if (ex) openExam(ex.id, origin); else openExamScreen();
}
function examToPath() { R = null; showScreen('path'); }
function examToList() { R = null; openExamScreen(); }
function openExamLesson(id) {
  const key = courseKey(id);
  if (key !== null) openGrammar(key);
}
// Kilépés a körből: a dolgozat állása elmentve marad, a lobbiból folytatható
function quitExamQuiz() {
  if (R && !R.done) saveRun();
  if (R) { clearInterval(R.timer); R.done = true; }
  speakWord('');
  const ex = R?.exam;
  const origin = R?.origin || 'modules';
  R = null;
  if (ex) openExam(ex.id, origin); else openExamScreen();
}

const examQuizState = () => R;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'examquiz' || !R || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitExamQuiz(); return; }
    if (e.key !== 'Enter' || !R.cur?.done || e.target?.closest?.('button, input')) return;
    e.preventDefault();
    examNext();
  });
  // háttérben az óra áll (és a dolgozat elmentődik), visszatéréskor onnan folytatódik; bezáráskor is mentődik
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', saveRun);
    window.addEventListener('pageshow', () => { if (!document.hidden) resumeExamClock(); });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseExamClock(); else resumeExamClock(); });
}

export {
  discardExamRun, examAgain, examDontKnow, examEntryHtml, examInput, examKey, examMove, examNext, examOnScreen, examPick, examPlay, examQuizState,
  examReload, examRetry, examScreenBack, examShowText, examSubmit, examToList, examToPath, finish as finishExam, loadExamData, openExam,
  openExamLesson, openExamScreen, quitExamQuiz, renderExamScreen, resumeExam, startExam, toggleExamSetting
};
