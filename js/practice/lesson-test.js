// LexiLearn – practice/lesson-test.js (V13.35, V13.124, V13.175)
// Lecke-zárás japán módban: egy Dekiru-lecke szavai vegyes kérdésekkel (jelentés, magyarból választva, gépelve,
// hallás után). A végén látszik, melyik szó nem ül még, és milyen kérdésnél bukott el. Az eredmény leckénként
// mentődik (globalStats.lessonTests, a statisztikával együtt szinkronizál); 90%-tól a lecke lezárt.
// V13.124: zárni csak olyan leckét lehet, aminek minden szava megtanult, és a zárás csak mér: a válaszok
// nem változtatják a szavak tanulási adatait (ezt a gyakorlómotor recordAnswer-e intézi). A hallásos
// kérdések kikapcsolhatók, és a mentett eredmény a próbálkozásokat és a legutóbb elrontott szavakat is tartja.
// V13.175: a zárás 10 szavas részkörökben halad, és bármikor abbahagyható. Az első felmérés minden szót egyszer
// kérdez; utána csak a hibás szavak jönnek vissza javításra. A 90% a teljes leckére számít (felfelé kerekítve), és
// a lecke abban a pillanatban lezárul, amikor megvan. A folyamat válaszonként mentődik (practice/lesson-test-run.js),
// másik eszközön is folytatható; a jutalom csak a valódi, első lezárásért jár, egyszer.
import { fmtDay, todayKey } from '../core/dates.js';
import { currentMode, state, unitOf } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml, shuffle } from '../core/util.js';
import { isLearnedWord, isStartedWord } from '../goal/jlpt.js';
import { wordLessons } from '../library/filters.js';
import { closeLibraryOverlays } from '../library/menus.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { finishSession, showQuestion } from './engine.js';
import { closePausedRun, loadPracticeRun, resumePracticeRun, setLessonTestRunCheck } from './resume.js';
import { grammarRowHtml } from '../features/grammar.js';
import { registerLessonWordsLine } from '../features/lesson-status.js';
import { grantRestore } from '../features/streak.js';
import { moduleCardHtml } from '../ui/module-card.js';
import {
  CHUNK_SIZE, KINDS, PASS_PCT, ROTATION, answerRun, bestOf, checkRun, createRun, nextRoundIds,
  recordAssessment, runProgress, updateAttempt
} from './lesson-test-run.js';

const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';

const hasLessonTest = () => currentMode === 'japanese';
const inLesson = lesson => w => wordLessons(w).includes(String(lesson));

// A lecke összes szava (V13.124 előtt csak az elkezdettek)
function lessonTestWords(lesson, words = state.words) {
  return words.filter(inLesson(lesson));
}

// Zárható-e a lecke: minden szava megtanult. A hiányzók elöl a tanulás alattiak, utánuk a még újak.
function lessonReadiness(lesson, words = state.words) {
  const all = lessonTestWords(lesson, words);
  const missing = all.filter(w => !isLearnedWord(w));
  missing.sort((a, b) => Number(isStartedWord(b)) - Number(isStartedWord(a)));
  return { total: all.length, learned: all.length - missing.length, missing, ready: all.length > 0 && missing.length === 0 };
}

// A szótár Dekiru-leckéi növekvő sorrendben
function lessonNumbers(words = state.words) {
  return [...new Set(words.flatMap(w => wordLessons(w).map(Number)))]
    .filter(n => Number.isInteger(n) && n >= 1).sort((a, b) => a - b);
}

function lessonTestResult(lesson) {
  const r = (state.globalStats.lessonTests || {})[String(lesson)];
  return r && typeof r === 'object' && !Array.isArray(r) ? r : null;
}

const isLessonClosed = lesson => bestOf(lessonTestResult(lesson)) >= PASS_PCT;

/* ── A zárás folyamata (V13.175) ───────────────────────── */

// A lecke tárolt folyamata, ellenőrizve: { status: 'ok' | 'changed', run } vagy null (nincs, vagy hibás)
function lessonTestRun(lesson) {
  if (!hasLessonTest()) return null;
  const runs = state.globalStats.lessonTestRuns;
  if (!runs || typeof runs !== 'object' || Array.isArray(runs)) return null;
  const raw = runs[String(lesson)];
  if (raw === undefined) return null;
  return checkRun(raw, Number(lesson), lessonTestWords(lesson).map(w => w.id));
}

// A folytatható folyamat és az állása, vagy null
function openLessonTestRun(lesson) {
  const found = lessonTestRun(lesson);
  return found && found.status === 'ok' ? { run: found.run, prog: runProgress(found.run) } : null;
}

// A gyakorlókörhöz tartozó folyamat (ugyanaz az azonosító), vagy null: közben újraindult, lezárult vagy megváltozott
function runOfPractice(p) {
  if (!p || !p.lessonTest || typeof p.runId !== 'string') return null;
  const found = lessonTestRun(p.lessonTest);
  return found && found.status === 'ok' && found.run.id === p.runId ? found.run : null;
}

function storeRun(run) {
  const gs = state.globalStats;
  if (!gs.lessonTestRuns || typeof gs.lessonTestRuns !== 'object' || Array.isArray(gs.lessonTestRuns)) gs.lessonTestRuns = {};
  gs.lessonTestRuns[String(run.lesson)] = run;
}

function dropRun(lesson) {
  const runs = state.globalStats.lessonTestRuns;
  if (runs && typeof runs === 'object') delete runs[String(lesson)];
}

// A lecke állapota a listához és a leckeoldalhoz: waiting, ready, progress, fix, changed, closed
function lessonTestState(lesson) {
  const rd = lessonReadiness(lesson);
  const found = lessonTestRun(lesson);
  const run = found && found.status === 'ok' ? found.run : null;
  const prog = run ? runProgress(run) : null;
  const closed = isLessonClosed(lesson);
  let kind = rd.ready ? 'ready' : 'waiting';
  if (closed) kind = 'closed';
  else if (found && found.status === 'changed') kind = 'changed';
  else if (prog) kind = prog.phase === 'assess' ? 'progress' : 'fix';
  return { kind, rd, run, prog, changed: !!found && found.status === 'changed', closed, result: lessonTestResult(lesson) };
}

// Kezdőlap: a folyamatban lévő (még le nem zárt) lecke előbb, utána a legelső zárható, még le nem zárt
function suggestedLessonTest() {
  if (!hasLessonTest()) return null;
  const lessons = lessonNumbers();
  return lessons.find(n => !isLessonClosed(n) && openLessonTestRun(n))
    ?? lessons.find(n => !isLessonClosed(n) && lessonReadiness(n).ready) ?? null;
}

// A hallásos kérdések a zárásban (alapból be; módonként a gyakorlás beállításai közt mentődik)
const lessonTestListen = () => state.practiceOptions?.lessonTestListen !== false;
function setLessonTestListen(on) {
  state.practiceOptions = { ...(state.practiceOptions || {}), lessonTestListen: !!on };
  saveSettings();
}

// A lecke zárási állapota egy sorban (a Gyakorlás fül és a Kezdőlap sora)
function lessonStateLine(lesson) {
  const st = lessonTestState(lesson);
  const r = st.result;
  const unit = unitOf();
  if (st.closed) return `Lezárva · legjobb ${r.best}% · utoljára ${fmtDay(r.date)}${st.prog ? ' · újrazárás folyamatban' : ''}`;
  if (st.kind === 'progress') return `Folyamatban · ${st.prog.asked} / ${st.prog.total} ${unit} ellenőrizve · ${st.prog.chunksDone} / ${st.prog.chunks} részkör`;
  if (st.kind === 'fix') return `Első felmérés kész · ${st.prog.wrong} ${unit} javítandó · még ${st.prog.missing} helyes kell`;
  if (!st.rd.ready) return `${st.rd.learned} / ${st.rd.total} ${unit} megtanult · a záráshoz mind kell`;
  if (st.kind === 'changed') return 'A lecke szólistája megváltozott · új zárás indítható';
  if (r) return `Legutóbb ${r.pct}%, ${fmtDay(r.date)} · ${PASS_PCT}% kell a záráshoz`;
  return `Zárható · ${st.rd.total} ${unit}, 10 szavas részkörökben`;
}

// V13.173: a lecke állapota blokkban egy tájékoztató sor (a Lecke-zárás külön funkció marad, a lecke állapotához nem
// kell): csak japán módban, a Dekiru-leckéknél, ha a leckének vannak szavai
function lessonWordsLine(key) {
  if (!hasLessonTest() || !Number.isInteger(key) || key < 1) return null;
  const st = lessonTestState(key);
  if (!st.rd.total) return null;
  const close = st.closed ? `lezárva, ${st.result.best}%`
    : st.kind === 'progress' ? `folyamatban, ${st.prog.asked} / ${st.prog.total} ellenőrizve`
      : st.kind === 'fix' ? `javításra vár, még ${st.prog.missing} helyes kell`
        : st.rd.ready ? 'zárható' : 'még nem zárható';
  return { text: `A lecke szavai: ${st.rd.learned} / ${st.rd.total} megtanult · Lecke-zárás: ${close}`, lesson: key };
}
registerLessonWordsLine(lessonWordsLine);

function testRowHtml(lesson) {
  if (lessonTestWords(lesson).length === 0) return '';
  return `
    <button class="lesson-hard-btn lesson-test-btn${isLessonClosed(lesson) ? ' is-closed' : ''}" onclick="openLessonTests(${Number(lesson)})">
      <span class="lesson-hard-main">${lesson}. lecke zárása</span>
      <span class="lesson-hard-sub">${escHtml(lessonStateLine(lesson))}</span>
      ${CHEVRON}
    </button>`;
}

// Összesítés a Lecke-zárások belépő sorához és a képernyő fejlécéhez
function lessonTestSummary() {
  const lessons = lessonNumbers();
  let closed = 0, open = 0, ready = 0;
  lessons.forEach(n => {
    if (isLessonClosed(n)) closed++;
    else if (openLessonTestRun(n)) open++;
    else if (lessonReadiness(n).ready) ready++;
  });
  return { lessons: lessons.length, closed, open, ready };
}

function summaryLine(s) {
  const parts = [`${s.closed} lezárva`];
  if (s.open) parts.push(`${s.open} folyamatban`);
  if (s.ready) parts.push(`${s.ready} zárható most`);
  return parts.length > 1 ? parts.join(' · ') : `${s.closed} / ${s.lessons} lecke lezárva`;
}

function overviewRowHtml() {
  const s = lessonTestSummary();
  return `
    <button class="lesson-hard-btn lesson-test-btn" onclick="openLessonTests()">
      <span class="lesson-hard-main">Lecke-zárások</span>
      <span class="lesson-hard-sub">${escHtml(summaryLine(s))}</span>
      ${CHEVRON}
    </button>`;
}

// V13.154: kártyaként a Modulok között (V13.155 óta a Modulok fülön; a Statisztikában sor marad)
function lessonTestsCardHtml() {
  if (!hasLessonTest()) return '';
  return moduleCardHtml({
    cls: 'lesson-tests-card', onclick: 'openLessonTests()', icon: '試', tone: 'amber', phase: 'Számonkérés', title: 'Lecke-zárások',
    desc: 'Ha egy lecke minden szava megtanult, rövid részkörökben lezárod.',
    meta: summaryLine(lessonTestSummary())
  });
}

// Kezdőlap: a leckekártya alatt
function lessonTestHomeRowHtml() {
  const lesson = suggestedLessonTest();
  return lesson ? testRowHtml(lesson) : '';
}

// A Lecke-zárások belépője (Gyakorlás fül, Statisztika Dekiru-fül); japán módon kívül üres
const lessonTestsEntryHtml = () => (hasLessonTest() ? overviewRowHtml() : '');

// Statisztika Dekiru-fül: a lecke sorának végén
function lessonTestNote(lesson) {
  const st = lessonTestState(lesson);
  if (st.closed) return ` · lezárva ${st.result.best}%`;
  if (st.prog) return ' · zárás folyamatban';
  return st.result ? ` · zárás ${st.result.pct}%` : '';
}

// Gyakorlás fül: ha pontosan egy lecke van kiválasztva, a lecke nyelvtana és a zárása (V13.155 óta a Nyelvtan és a
// Lecke-zárások belépője a többi modullal a Modulok fülön)
function renderLessonTools() {
  const slot = document.getElementById('lesson-tools-slot');
  if (!slot) return;
  const f = state.filters || {};
  const lessons = Array.isArray(f.lesson) ? f.lesson : [];
  let html = '';
  // V13.155: a modulok (Nyelvtan, Ragozás, Számlálók, Dátum és idő, Lecke-zárások) a Modulok fülön; itt csak a
  // kiválasztott lecke sorai maradnak (a szűrőhöz tartoznak)
  if (hasLessonTest() && lessons.length === 1) html = grammarRowHtml(lessons[0]) + testRowHtml(lessons[0]);
  slot.innerHTML = html.trim();
  slot.hidden = !slot.innerHTML;
}

/* ── Indítás és körök ──────────────────────────────────── */

// A folyamat következő köre: felmérésben a nyitott részkör, javításban a hibás szavak (összekeverve)
function roundOf(run) {
  const prog = runProgress(run);
  const ids = nextRoundIds(run);
  if (prog.phase === 'fix') {
    run.fixRounds++;
    return { phase: 'fix', fixNo: run.fixRounds, chunk: prog.chunks, chunks: prog.chunks, roundWords: shuffle([...ids]) };
  }
  return { phase: 'assess', fixNo: 0, chunk: prog.chunk, chunks: prog.chunks, roundWords: ids };
}

// Folytatás: ha ugyanennek a folyamatnak van helyben félbehagyott köre, pontosan ott; különben a folyamat
// következő köre (a már megválaszolt szavak nélkül)
function continueRun(run, opts = {}) {
  const local = loadPracticeRun();
  if (local && local.p.lessonTest === run.lesson && local.p.runId === run.id && resumePracticeRun()) return true;
  const screen = document.body.dataset.screen;
  const origin = opts.origin || (screen === 'home' || screen === 'lessons' ? screen : 'dashboard');
  const round = roundOf(run);
  if (!round.roundWords.length) return false;
  closeLibraryOverlays();
  closePausedRun(); // V13.170: új kör indul, a mód félbehagyott köre az előzmények közé kerül
  const now = Date.now();
  state.practice = {
    type: 'classic', lessonTest: run.lesson, runId: run.id, mix: { ...run.kinds }, origin, listen: run.listen,
    roundNumber: 1, currentIdx: 0, errorList: [], roundCorrect: 0, roundWrong: 0,
    roundStartTime: now, sessionStartTime: now, sessionCorrect: 0, sessionWrong: 0,
    currentSentenceObj: null, _combo: 0, flashcardHistory: [], ...round
  };
  saveStats();
  showScreen('practice');
  showQuestion();
  return true;
}

// Indítás: a folyamatban lévő zárás folytatódik (opts.restart: az eddigi folyamat elvetése és új zárás).
// Új zárás csak akkor indul, ha a lecke minden szava megtanult.
function startLessonTest(lesson, opts = {}) {
  const key = Number(lesson);
  const found = lessonTestRun(key);
  if (found && found.status === 'ok' && !opts.restart) return continueRun(found.run, opts);
  const rd = lessonReadiness(key);
  const unit = unitOf();
  if (rd.total === 0) { showToast('Ebben a leckében nincs szó.'); return false; }
  if (!rd.ready) {
    showToast(`A zárás akkor indul, ha a lecke minden szava megtanult. Még ${rd.missing.length} ${unit} hiányzik.`);
    return false;
  }
  const listen = opts.listen ?? lessonTestListen();
  const rotation = listen ? ROTATION.length : ROTATION.length - 1;
  const run = createRun(key, shuffle(lessonTestWords(key)), { listen, offset: Math.floor(Math.random() * rotation) });
  storeRun(run);
  return continueRun(run, opts);
}

// A következő részkör vagy javítókör ugyanabban a gyakorlásban (az előzményekben egy ülés marad)
function nextLessonTestRound() {
  const p = state.practice;
  const run = runOfPractice(p);
  if (!run) { finishSession(); return; }
  const round = roundOf(run);
  if (!round.roundWords.length) { finishSession(); return; }
  state.practice = {
    ...p, ...round, mix: { ...run.kinds }, roundNumber: p.roundNumber + 1, currentIdx: 0, errorList: [], roundCorrect: 0, roundWrong: 0,
    roundStartTime: Date.now(), answeredAt: -1, _roundEndLogged: false
  };
  saveStats();
  showScreen('practice');
  showQuestion();
}

// A gyakorlómotor minden kérdés előtt hívja: a szóhoz sorsolt típus és irány
function applyLessonTestKind(p, word) {
  const kind = p && p.mix && KINDS[p.mix[word.id]];
  if (!kind) return;
  p.type = kind.type;
  p.direction = kind.direction;
}

const lessonTestBadge = p => (p.phase === 'fix' ? `${p.fixNo}. javítókör`
  : p.chunk && p.chunks ? `${p.chunk} / ${p.chunks} részkör` : `${p.lessonTest}. lecke zárása`);

// Egy válasz a zárásban (a gyakorlómotor recordAnswer-e hívja, a mentés előtt): a folyamatba kerül, a felmérés végén
// az eredmények közé, javításkor frissíti azt. Ha megvan a 90%, a lecke azonnal lezárul: a kör itt véget ér, a
// folyamat törlődik, és az első lezárásért egy konzisztencia-visszaállítás jár.
function recordLessonTestAnswer(p, word, isCorrect) {
  const run = runOfPractice(p);
  if (!run) return;
  const prevBest = bestOf(lessonTestResult(run.lesson));
  const res = answerRun(run, word.id, !!isCorrect);
  if (!res.changed) return;
  const gs = state.globalStats;
  const tests = gs.lessonTests && typeof gs.lessonTests === 'object' ? gs.lessonTests : (gs.lessonTests = {});
  if (res.assessed) recordAssessment(tests, run, todayKey());
  else if (Number.isInteger(run.firstRight)) updateAttempt(tests, run, todayKey());
  if (!res.passed) return;
  const prog = runProgress(run);
  dropRun(run.lesson);
  const earned = prevBest < PASS_PCT ? grantRestore() : 0;
  p.closedRun = {
    right: prog.right, total: prog.total, pct: prog.pct, firstRight: prog.firstRight, firstPct: prog.firstPct,
    wrong: [...run.wrong], kinds: Object.fromEntries(run.wrong.map(id => [id, run.kinds[id]])), earned
  };
  p.roundWords = p.roundWords.slice(0, p.currentIdx + 1);
}

/* ── A kör vége ─────────────────────────────────────────── */

function errorsHtml(ids, kinds) {
  return ids.map(id => {
    const w = state.words.find(x => x.id === id);
    const kind = KINDS[kinds[id]];
    return w ? `<li class="re-err"><span class="re-err-word">${escHtml(w.en)}${kind ? `<span class="re-err-kind">${kind.label}</span>` : ''}</span><span class="re-err-meaning">${escHtml(w.hu)}</span></li>` : '';
  }).join('');
}

// A kör vége képernyő a zárásban: részkör, első felmérés, javítókör vagy lezárás. A sáv a lecke haladását mutatja,
// nem a kör pontosságát, így a részkör vége nem tűnik végeredménynek.
function finishLessonTestRound(p) {
  const $ = id => document.getElementById(id);
  const setText = (id, val) => { const el = $(id); if (el) el.textContent = val; };
  const unit = unitOf();
  const lesson = p.lessonTest;
  const len = p.roundWords.length;
  const meter = (count, frac, label) => {
    setText('re-score-label', 'Lecke-zárás');
    const c = $('re-count');
    if (c) c.innerHTML = count;
    const bar = $('re-bar');
    if (bar) { bar.style.setProperty('--p', Math.max(0, Math.min(1, frac))); bar.setAttribute('aria-label', label); }
  };
  const errors = (title, ids, kinds) => {
    setText('err-title', title);
    const list = $('error-list-items');
    if (list) list.innerHTML = errorsHtml(ids, kinds);
    const sec = $('error-list-section');
    if (sec) sec.hidden = ids.length === 0;
  };
  const actions = html => { const el = $('re-actions'); if (el) el.innerHTML = html; };
  const later = '<button class="btn-quiet" onclick="finishSession()">Később folytatom</button>';
  const next = label => `<button class="cta-learn cta-compact" id="re-next-btn" onclick="nextLessonTestRound()"><span class="cta-main" id="re-next-label">${label}</span></button>`;

  const c = p.closedRun;
  if (c) {
    const fixed = Number.isInteger(c.firstRight) ? c.right - c.firstRight : 0;
    setText('re-title', `${lesson}. lecke lezárva`);
    setText('re-subtitle', `${c.right} / ${c.total} helyes, ${c.pct}%.`
      + (fixed > 0 ? ` Elsőre ${c.firstPct}%, a javítással ${fixed} ${unit} jött rendbe.` : ' Elsőre sikerült.')
      + (c.earned ? ` A lezárásért kaptál egy konzisztencia-visszaállítást (most ${c.earned} van).` : ''));
    meter(`<strong>${c.pct}%</strong> · ${c.right} / ${c.total}`, c.right / c.total, `A lecke lezárva: ${c.right} / ${c.total} helyes, ${c.pct}%`);
    errors(`Még nem ült · ${c.wrong.length}`, c.wrong, c.kinds || {});
    actions(`<button class="cta-learn cta-compact" onclick="finishSession()"><span class="cta-main">Befejezés</span></button>`
      + (c.wrong.length ? `<button class="btn-quiet" onclick="practiceLessonTestMissed()">Gyakorlás ezekkel · ${c.wrong.length} ${unit}</button>` : ''));
    return;
  }

  const run = runOfPractice(p);
  if (!run) {
    setText('re-title', `${lesson}. lecke zárása`);
    setText('re-subtitle', 'Ez a zárás közben újraindult vagy lezárult, ezért itt nem folytatható. A lecke oldalán látod az állását.');
    meter(`<strong>${p.roundCorrect}</strong> / ${len} helyes`, len ? p.roundCorrect / len : 0, `${p.roundCorrect} / ${len} helyes`);
    errors('Ebben a körben hibás', p.errorList, p.mix || {});
    actions('<button class="cta-learn cta-compact" onclick="finishSession()"><span class="cta-main">Befejezés</span></button>');
    return;
  }
  const prog = runProgress(run);
  const fixLen = Math.min(CHUNK_SIZE, prog.wrong);
  const toPass = `A ${PASS_PCT}%-os lezáráshoz még ${prog.missing} helyes válasz kell.`;
  const needMeter = () => meter(`<strong>${prog.right}</strong> / ${prog.need} helyes kell`, prog.right / prog.need,
    `${prog.right} helyes a szükséges ${prog.need}-ból, ${PASS_PCT}% kell a lezáráshoz`);

  if (p.phase === 'fix') {
    setText('re-title', `${p.fixNo}. javítókör kész`);
    setText('re-subtitle', `${p.roundCorrect} / ${len} ${unit} javítva. ${toPass}`);
    needMeter();
    errors(`Javítandó · ${prog.wrong}`, run.wrong, run.kinds);
    actions(next(`Következő javítókör · ${fixLen} ${unit}`) + later);
  } else if (prog.phase === 'assess') {
    setText('re-title', `${p.chunk}. részkör kész`);
    setText('re-subtitle', `${p.roundCorrect} / ${len} helyes. A lecke ${prog.asked} / ${prog.total} szava ellenőrizve, ez még nem a végeredmény.`);
    meter(`<strong>${prog.asked}</strong> / ${prog.total} ${unit}`, prog.asked / prog.total, `A lecke ${prog.asked} / ${prog.total} szava ellenőrizve`);
    errors(`Javításra félretéve · ${p.errorList.length}`, p.errorList, run.kinds);
    actions(next(`Következő részkör · ${prog.chunk} / ${prog.chunks}`) + later);
  } else {
    setText('re-title', 'Első felmérés kész');
    setText('re-subtitle', `${prog.right} / ${prog.total} helyes, elsőre ${prog.firstPct}%. ${toPass}`);
    needMeter();
    errors(`Javítandó · ${prog.wrong}`, run.wrong, run.kinds);
    actions(next(`Hibás szavak javítása · ${fixLen} ${unit}`) + later);
  }
}

// A befejezés üzenete (finishSession)
function lessonTestSavedText(p) {
  if (p.closedRun) return `${p.lessonTest}. lecke lezárva`;
  const run = runOfPractice(p);
  if (!run) return `${p.lessonTest}. lecke zárása mentve`;
  const prog = runProgress(run);
  return prog.phase === 'assess'
    ? `Mentve · ${prog.asked} / ${prog.total} ${unitOf()} ellenőrizve`
    : `Mentve · még ${prog.missing} helyes kell a lezáráshoz`;
}

// Lezárás után a még hibás szavak gyakorlása a közös indító lappal (ez már tanít, a zárás csak mér)
function practiceLessonTestMissed() {
  const p = state.practice;
  const ids = (p?.closedRun?.wrong || []).filter(id => state.words.some(w => w.id === id));
  const lesson = p?.lessonTest;
  finishSession();
  if (ids.length && typeof window !== 'undefined' && window.openQuestLauncher) {
    window.openQuestLauncher({ title: `${lesson}. lecke: nem ült`, fixedIds: ids, fixedLabel: 'A zárásban hibás szavak' });
  }
}

// A félbehagyott kör helyi mentése (resume.js) a tartós folyamattal egyeztetve. A helyben tárolt kérdéslistában nem
// bízunk: a kör csak akkor folytatható, ha ugyanahhoz a folyamathoz tartozik; a még hátralévő kérdések a folyamat
// szerint még nyitott szavak; a kérdésfajták a folyamatból jönnek. Ha a folyamat közben továbbhaladt (másik eszköz),
// a kör a folyamat következő körével folytatódik. Eredmény: a folytatható kör, vagy null.
function checkLessonTestRun(p) {
  const total = Array.isArray(p.roundWords) ? p.roundWords.length : 0;
  const done = p.currentIdx >= total;
  if (p.closedRun && done) {
    const c = p.closedRun;
    const ok = c && typeof c === 'object' && [c.right, c.total, c.pct].every(Number.isInteger) && c.total > 0
      && Array.isArray(c.wrong) && c.wrong.every(id => typeof id === 'string');
    return ok ? { ...p, closedRun: { ...c, kinds: c.kinds && typeof c.kinds === 'object' ? c.kinds : {}, earned: Number.isInteger(c.earned) ? c.earned : 0 } } : null;
  }
  const run = runOfPractice({ lessonTest: Number.isInteger(p.lessonTest) ? p.lessonTest : null, runId: p.runId });
  if (!run) return null;
  const prog = runProgress(run);
  const base = { ...p, closedRun: undefined, mix: { ...run.kinds }, listen: run.listen, chunks: prog.chunks };
  if (done) return { ...base, phase: p.phase === 'fix' ? 'fix' : 'assess', chunk: Number.isInteger(p.chunk) ? p.chunk : prog.chunk, fixNo: Number.isInteger(p.fixNo) ? p.fixNo : 0 };
  const samePhase = (p.phase === 'fix') === (prog.phase === 'fix') && prog.phase !== 'pass';
  const open = new Set(nextRoundIds(run));
  if (samePhase && (prog.phase === 'fix' || p.chunk === prog.chunk)) {
    const answered = p.roundWords.slice(0, p.currentIdx);
    const rest = p.roundWords.slice(p.currentIdx).filter(id => open.has(id));
    const extra = prog.phase === 'assess' ? [...open].filter(id => !rest.includes(id) && !answered.includes(id)) : [];
    return { ...base, phase: prog.phase, chunk: prog.chunk, fixNo: Number.isInteger(p.fixNo) && p.fixNo > 0 ? p.fixNo : 1, roundWords: [...answered, ...rest, ...extra] };
  }
  if (prog.phase === 'pass') return null;
  const round = roundOf(run);
  return {
    ...base, ...round, roundNumber: (Number.isInteger(p.roundNumber) ? p.roundNumber : 1) + 1, currentIdx: 0,
    errorList: [], roundCorrect: 0, roundWrong: 0, _roundEndLogged: false, roundMsReset: true
  };
}
setLessonTestRunCheck(checkLessonTestRun);

export {
  KINDS as LESSON_TEST_KINDS, PASS_PCT, applyLessonTestKind, checkLessonTestRun, finishLessonTestRound, isLessonClosed,
  lessonNumbers, lessonReadiness, lessonStateLine, lessonTestBadge, lessonTestHomeRowHtml, lessonTestListen, lessonTestNote, lessonWordsLine,
  lessonTestResult, lessonTestRun, lessonTestSavedText, lessonTestState, lessonTestSummary, lessonTestWords, lessonTestsCardHtml,
  lessonTestsEntryHtml, nextLessonTestRound, openLessonTestRun, practiceLessonTestMissed, recordLessonTestAnswer, renderLessonTools,
  setLessonTestListen, startLessonTest, suggestedLessonTest
};
