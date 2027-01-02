// LexiLearn – exam/practice.js (V13.165)
// A dolgozatok japán módban, a NihonCore Dolgozatok oldalából: a Modulok képernyő alképernyője (V13.174)
// (#screen-exam: a dolgozatok listája és egy dolgozat lobbija) és a kör (#screen-exam-quiz, fejléc és alsó menü nélkül).
//   · Lista: a dolgozatok (kis teszt, nagy dolgozat, a két könyv végén próbavizsga) a fajtájukkal, idejükkel,
//     kérdésszámukkal, a legjobb eredménnyel, a kitöltések számával és az utolsó nappal.
//   · Lobbi: a félbehagyott dolgozat (Folytatom, Eldobom), Mielőtt elkezded (hány lecke, ismétlés), Miből áll
//     (részenként a kérdésszám, a leckék), a beállítások (vizsga-mód: időre, romaji, magyar segítség, hang), a korábbi
//     eredmények (az utolsó öt, a legjobb, a változás az első óta), Kezdés.
//   · A kör: vizsga-módban fut az óra (az utolsó öt percben kiemelve), a választás a Tovább-ig módosítható, és csak a
//     végén látszik, mi volt jó; gyakorló módban nincs idő, és minden kérdés után jön a magyarázat. Kérdések: négy
//     válasz, mondat összerakása, beírás (romajival is: élőben kana). Ami az idő lejártáig nem került sorra,
//     megválaszolatlan (hibának számít).
//   · A próbavizsga (N5, N4) külön mért részekből áll (nyelvtan és olvasás, hallás): mindegyik a saját idejével indul,
//     a lejárt idő csak az adott részt zárja le. A részek között szünet van: az óra áll, a következő rész a gombbal
//     indul, és az előzőhöz nem lehet visszatérni. Hang nélkül a hallás rész kimarad (más kérdés nem kerül a helyére).
//   · LL-036: az N3 próbavizsga (exam/n3.js) ugyanebben a körben fut, de a kérdései kérdésbankból jönnek (exam/bank.js), saját
//     nézetekkel (exam/bank-view.js). Vizsga-módban az 1. és a 2. részén belül szabad a lépkedés: egy kérdés kihagyható, a válasz a rész
//     lezárásáig módosítható, és az Áttekintés mutatja, mi üres még. A válaszok a rész lezárásakor kerülnek az eredménybe és a napi
//     naplóba, hogy egy javítás ne számítson kétszer. Romaji és magyar segítség ott csak gyakorló módban van.
//   · Az eredmény: eltalált kérdések és százalék (60%-tól megvan), az előző kitöltéshez mérve, az idő és a mód,
//     részenként és leckénként (a gyenge leckék megnyithatók), a hibák a helyes válasszal, az olvasott szövegek
//     fordítása; Hibáim újra (gyakorló módban, nem számít kitöltésnek), Megírom újra, Minden dolgozat (az útról nyitva
//     Vissza az útra is).
//   · LL-037: az N3 eredménye területenként (nyelvi ismeretek, olvasás, hallás), becsült felkészültséggel, a korábbi kitöltések
//     táblázatával és a gyenge szavak, szerkezetek listájával (exam/score.js, exam/score-view.js). Hogy egy kitöltés sikeres-e, azt minden
//     dolgozatnál és minden felületen az exam/score.js mondja meg.
// Tárolás: a kitöltések a japán globalStats.exams-ben (legfeljebb 200, a statisztikával szinkronizál), a beállítások
// a practiceOptions.exam-ben, a futó dolgozat az eszközön (localStorage, dolgozatonként egy, 7 napig: kilépés vagy
// újratöltés után a lobbiból folytatható, a szünetben is). Az óra a távollét alatt és a szünetben áll: kilépve, és akkor
// is, ha a lap csak háttérbe kerül (lezárt telefon, másik alkalmazás). A válaszok a napi naplóba kerülnek, és a nap
// tanult nap. A dolgozat a tanulási út nem kötelező lépése: 60%-tól kész, akárhonnan nyílt meg.
import { slotKey } from '../core/profile.js';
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
import { openModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { pathRecordInto, pathStepById } from '../path/engine.js';
import { currentPathView, pathEndHtml, pathStore } from '../path/session.js';
import { bankTasksOfPart, buildBankExam, examCleanDraft, examPartOverview, examPartRange } from './bank.js';
import { loadBank, loadedBank } from './bank-load.js';
import { bankFeedbackHtml, bankQuestionHtml, bankReviewHtml, bankSourcesHtml } from './bank-view.js';
import {
  EXAM_PASS, EXAM_SECTIONS, EXAM_SEC_ORDER, EXAM_SEC_SHORT, buildExam, examAnswerText, examById, examCheckPuzzle, examCheckTyped,
  examCount, examIds, examInputKana, examIsBank, examIsMock, examIsShown, examKindName, examLessonChip, examLessonName, examMinutes, examOptionRomaji, examParts,
  examPartMinutes, examPct, examPlanSummary, examPushAttempt, EXAM_LESSON_ORDER, examReviewLessons, examRomaji, examRunMinutes, examRunParts, examSecName, examsShown,
  examTally, examTrendText, examWeakLessons
} from './engine.js';
import { BANK_KINDS } from './n3.js';
import { examBest, examChange, examCompact, examHasAreas, examScore } from './score.js';
import { AREA_RULE, areaVerdict, areasHtml, compareHtml, examAttempts, readinessHtml, weakHtml } from './score-view.js';

const RUN_KEY = 'lexi_exam_run'; // dolgozatonként lexi_exam_run_<id> (runKey)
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
// távollét alatt áll: a (rész) hátralévő ideje mentődik, nem a lejárat időpontja. Két rész között a szünet mentődik
// (inBreak): a folytatás a szünetkártyáról indul. A javító kör nem mentődik.
// V13.178: dolgozatonként külön mentés, így egy másik dolgozat a félbehagyottat nem írja felül. V13.177-ig egyetlen
// volt (a kulcsban nincs azonosító): ami a frissítéskor még ott van, a saját dolgozatánál folytatható.
const runKey = id => slotKey(`${RUN_KEY}_${id}`);
const readRun = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } };
const oldRun = id => { const st = readRun(slotKey(RUN_KEY)); return st?.exam === id ? st : null; };
const dropOldRun = id => { if (oldRun(id)) localStorage.removeItem(slotKey(RUN_KEY)); };
function saveRun() {
  if (!R || R.done || R.retry || !R.items.length) return;
  const now = R.pausedAt || Date.now(); // háttérben az óra áll: a megállás pillanatának állása mentődik
  const upTo = R.inBreak ? R.breakTs || now : now; // a szünet ideje nem számít bele a kitöltés idejébe
  try {
    localStorage.setItem(runKey(R.exam.id), JSON.stringify({
      exam: R.exam.id, savedTs: Date.now(), examMode: R.examMode, score: R.score, inBreak: !!R.inBreak,
      elapsedMs: upTo - R.startTs, leftMs: R.examMode && !R.inBreak ? Math.max(0, R.endTs - now) : 0,
      items: R.items.map(({ picked, order, tray, ...it }) => it),
      results: R.results.map(({ item, ...r }) => ({ ...r, i: R.items.indexOf(item) })),
      ...(R.sources ? { sources: R.sources } : {}), // a szövegek is: a folytatás nem függ a kérdésbanktól
      ...(isFree() && !R.inBreak ? { at: R.idx, draft: R.draft } : {}) // a még le nem zárt rész válaszai és a nyitott kérdés
    }));
    dropOldRun(R.exam.id);
  } catch (e) { /* privát mód vagy betelt tár */ }
}
function loadRun(id) {
  const own = readRun(runKey(id));
  const old = oldRun(id);
  const st = old && !(own?.savedTs >= old.savedTs) ? old : own; // egy régi verziójú ablak közben frissebbet is menthetett
  if (!st || st.exam !== id || !Array.isArray(st.items) || !st.items.length) return null;
  // minden kérdés megválaszolva is lehet: gyakorló módban az utolsó magyarázatnál maradt abba, és az eredménye vár
  if (Date.now() - st.savedTs > RUN_MAX_AGE || (st.results || []).length > st.items.length) return null;
  return st;
}
function clearRun(id) { try { localStorage.removeItem(runKey(id)); dropOldRun(id); } catch (e) { /* privát mód */ } }
// a mentett kör két rész között áll-e (a szünetben, vagy az előző rész utolsó válasza után zárult be a lap)
function runInBreak(st) {
  if (st.draft) return false; // szabad lépkedésű rész közepén: a válaszai még nincsenek az eredmények között
  const at = (st.results || []).length;
  return !!st.inBreak || (at > 0 && at < st.items.length && (st.items[at].part || 0) !== (st.items[at - 1].part || 0));
}
// a megválaszolt kérdések száma a mentésben (a le nem zárt rész válaszaival együtt)
const runDone = st => (st.results || []).length + Object.keys(st.draft || {}).length;
const multiPart = items => new Set(items.map(it => it.part || 0)).size > 1;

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
  const p = (examIsBank(ex) ? loadBank(ex) : Promise.all([loadSentences(), loadPatterns(), ...lessonsOf(ex).map(id => loadCourseLesson(id))]))
    .then(() => { _ready.add(ex.id); _pendingData.delete(ex.id); })
    .catch(e => { _pendingData.delete(ex.id); _failed = ex.id; throw e; });
  _pendingData.set(ex.id, p);
  return p;
}
// A folytatáshoz a dolgozat olvasott szövegei kellenek (a leckék adatából); minden más a mentésben van. A már
// megválaszolt kérdéseké is: az eredmény a szöveg fordítását, a Hibáim újra kör magát a szöveget mutatja.
// A kérdésbankos dolgozat mentése a szövegeit is tartalmazza, ott nincs mire várni.
const canResume = (ex, st) => examIsBank(ex) || _ready.has(ex.id) || st.items.every(it => it.kind !== 'passage' || loadedCourseLesson(it.lesson));
// van-e olvasmány a dolgozat (vagy a korábbi) leckéinél (a betöltés előtt: igen, minden dolgozatnál van)
const hasPassages = ex => !_ready.has(ex.id) || lessonsOf(ex).some(id => { const r = loadedCourseLesson(id)?.reading; return !!(r?.text?.length && r.questions?.length); });
// kérdésbankos dolgozat: vizsga-módban a hallás rész csak kész hangfájlokkal van (exam/n3.js, voice), gyakorló módban a szövege olvasható
const bankAudio = (ex, o) => !o.examMode || (ex.voice && o.audio);
const planOpts = (ex, o = examOpts()) => (examIsBank(ex) ? { audio: bankAudio(ex, o) } : { audio: o.audio, passages: hasPassages(ex) });

/* ── A Dolgozatok képernyő: lista és lobbi ─────────────────── */

let _view = { exam: null, origin: 'modules' };

function openExamScreen() { _view = { exam: null, origin: 'modules' }; showScreen('exam'); }
// egy dolgozat lobbija (origin: 'path', ha a tanulási útról nyílt)
function openExam(id, origin = 'modules') {
  const ex = examById(id);
  if (!isJa() || !ex || !examIsShown(ex)) return false;
  _view = { exam: ex.id, origin };
  showScreen('exam');
  return true;
}
function examScreenBack() {
  if (_view.exam && _view.origin === 'path') { showScreen('path'); return; }
  if (_view.exam) { _view = { exam: null, origin: 'modules' }; renderExamScreen(); window.scrollTo?.(0, 0); return; }
  openModules();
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
  if (sub) sub.innerHTML = `<span><b>${shown.length}</b> dolgozat</span><span>JLPT N5–${shown.some(ex => ex.level === 'N3') ? 'N3' : 'N4'}</span><span>Nem kötelező</span>`;
  const rows = shown.map(ex => {
    const mine = atts.filter(a => a.exam === ex.id);
    const { best, passed } = examBest(ex, mine);
    const last = mine[mine.length - 1];
    return `
      <button type="button" class="ex-row${ex.kind === 'big' ? ' is-big' : examIsMock(ex) ? ' is-big is-mock' : ''}${passed ? ' is-passed' : ''}" onclick="openExam('${ex.id}')">
        <span class="ex-glyph" lang="ja" aria-hidden="true">${escHtml(ex.glyph)}</span>
        <span class="ex-row-text">
          <span class="ex-row-kicker">${examKindName(ex)} · ${examMinutes(ex, planOpts(ex))} perc${ex.hidden ? ' · fejlesztés alatt' : ''}</span>
          <span class="ex-row-title">${escHtml(ex.title)}</span>
          <span class="ex-row-sub">${examCount(ex, planOpts(ex))} kérdés · ${mine.length ? `${mine.length} kitöltés · utoljára ${fmtDate(last.ts)}` : 'még nem írtad meg'}</span>
        </span>
        <span class="ex-row-score"${best !== null ? ` aria-label="Legjobb: ${best}%"` : mine.length ? ' aria-label="Teljes kitöltés még nincs"' : ''}>${best !== null ? `${best}%` : '–'}</span>
        ${CHEV}
      </button>`;
  }).join('');
  body.innerHTML = `
    <p class="pf-text ex-intro">Négy leckénként egy kis teszt (30 perc), tizenkét leckénként egy nagy dolgozat (60 perc), a két könyv végén egy-egy próbavizsga a JLPT mintájára. Minden kitöltés más kérdésekből áll, és elmentődik: látod, mennyit fejlődtél.</p>
    <div class="ex-list">${rows}</div>`;
}

function historyHtml(ex) {
  const mine = attemptsOf(ex.id);
  if (!mine.length) return '<p class="pf-text ex-history-empty">Ezt a dolgozatot még nem írtad meg.</p>';
  const { best, full } = examBest(ex, mine);
  if (examHasAreas(ex)) {
    return `
      <p class="pf-text ex-history-head">${full ? `Legjobb teljes vizsga: <b>${best}%</b> · ` : ''}${mine.length} kitöltés${full ? '' : ', teljes vizsga még nincs köztük'}</p>
      ${compareHtml(ex, mine)}`;
  }
  const rows = mine.slice(-5).reverse().map(a => `
        <li class="ex-att">
          <span class="ex-att-date">${fmtDate(a.ts)}</span>
          <span class="ex-att-mode">${a.examMode ? 'vizsga' : 'gyakorló'}</span>
          <span class="ex-att-time">${fmtTime(a.durationMs)}${a.timeUp ? ' · lejárt' : ''}</span>
          <strong class="ex-att-score${examScore(ex, a).passed ? ' is-ok' : ''}">${a.correct} / ${a.total} · ${examPct(a.correct, a.total)}%</strong>
        </li>`).join('');
  const trend = examTrendText(mine);
  return `
      <p class="pf-text ex-history-head">Legjobb: <b>${best}%</b> · ${mine.length} kitöltés</p>
      <ul class="ex-att-list">${rows}</ul>
      ${trend ? `<p class="pf-text cj-note">${trend}</p>` : ''}`;
}

// a területes dolgozat (N3) lobbijában a becslés és a gyenge pontok; kitöltés nélkül egyik sem
function areaSections(ex) {
  const mine = attemptsOf(ex.id);
  if (!mine.length) return '';
  return `<section class="pf-section" aria-labelledby="ex-ready">
      <h2 class="pf-title" id="ex-ready">Becsült felkészültség</h2>
      ${readinessHtml(ex, mine)}
    </section>
    <section class="pf-section" aria-labelledby="ex-weak-t">
      <h2 class="pf-title" id="ex-weak-t">Gyenge szavak és szerkezetek</h2>
      ${weakHtml(ex, mine)}
    </section>`;
}

// a lobbi leírása: a fajta, az idő és a kérdésszám a fejlécben van, itt csak a tartalom („Az 5–8. lecke anyaga …”)
const heroDesc = ex => ex.desc.replace(/^(?:Kis teszt|Nagy dolgozat), \d+ perc, \d+ kérdés: (\S)/, (_, c) => c.toUpperCase());

function renderLobby(ex, body, sub) {
  const o = examOpts();
  const bank = examIsBank(ex);
  const ready = _ready.has(ex.id);
  if (!ready && !_pendingData.has(ex.id) && _failed !== ex.id) {
    const again = () => { if (document.body?.dataset.screen === 'exam' && _view.exam === ex.id) renderExamScreen(); };
    loadExamData(ex).then(again, again);
  }
  const plan = examPlanSummary(ex, planOpts(ex, o));
  const count = examCount(ex, planOpts(ex, o));
  const mins = examMinutes(ex, planOpts(ex, o));
  const mock = examIsMock(ex);
  const lparts = examParts(ex, planOpts(ex, o)); // a próbavizsga részei (hang nélkül a hallás nélkül)
  const multi = lparts.length > 1;
  const partMins = lparts.map(pt => `${pt.minutes} perc`).join(' + ');
  if (sub) sub.innerHTML = `<span>${examKindName(ex)}</span><span><b>${mins}</b> perc</span><span><b>${count}</b> kérdés</span>`;
  const saved = loadRun(ex.id);
  const waits = !!saved && !canResume(ex, saved); // a szöveg nélkül a kérdés nem volna megválaszolható
  const savedBreak = saved && runInBreak(saved);
  const allDone = !!saved && saved.results.length >= saved.items.length;
  const savedLeft = !saved ? '' : allDone ? `, az eredmény vár · <span class="ex-nw">${saved.examMode ? 'vizsga-mód' : 'gyakorló mód'}</span>` : saved.examMode
    ? (savedBreak ? ' · a következő rész előtt <span class="ex-nw">(vizsga-mód)</span>' : ` · ${fmtTime(saved.leftMs)} van hátra${multiPart(saved.items) ? ' a részből' : ''} <span class="ex-nw">(vizsga-mód)</span>`)
    : `${savedBreak ? ' · a következő rész előtt' : ''} · <span class="ex-nw">gyakorló mód</span>`;
  const resume = !saved ? '' : `
    <section class="ex-resume" aria-labelledby="ex-resume-title">
      <div class="ex-resume-text">
        <p class="ex-resume-title" id="ex-resume-title">Félbehagyott dolgozatod van</p>
        <p class="ex-resume-sub">${runDone(saved)} / ${saved.items.length} kérdés megvan${savedLeft}</p>
      </div>
      <div class="ex-resume-actions">
        <button type="button" class="btn-quiet ex-resume-go" onclick="resumeExam()"${waits ? ' disabled' : ''}>${waits && _failed !== ex.id ? 'Betöltés' : allDone ? 'Eredmény' : 'Folytatom'}</button>
        <button type="button" class="btn-quiet" onclick="discardExamRun()">Eldobom</button>
      </div>
    </section>`;
  const toggle = (key, name, note) => `
      <button class="pf-toggle" role="switch" aria-checked="${o[key]}" aria-describedby="ex-${key}-text" onclick="toggleExamSetting('${key}')">
        <span>${name}</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
      <p class="pf-text cj-note" id="ex-${key}-text">${note}</p>`;
  const secRow = s => `
        <li class="ex-part"><span class="ex-part-name">${EXAM_SECTIONS[s]}</span><span class="ex-part-n">${plan[s]} kérdés</span></li>`;
  const taskRow = t => `
        <li class="ex-part"><span class="ex-part-name">${escHtml(t.name)}</span><span class="ex-part-n">${t.n} kérdés</span></li>`;
  // a próbavizsgánál részenként: a rész neve és ideje, alatta a kérdésfajták
  const parts = !ex.parts ? EXAM_SEC_ORDER.filter(s => plan[s] > 0).map(secRow).join('')
    : lparts.map((pt, i) => `
        <li class="ex-part is-head"><span class="ex-part-name">${i + 1}. rész: ${escHtml(pt.title)}</span><span class="ex-part-n">${pt.minutes} perc</span></li>${bank ? bankTasksOfPart(ex, pt, planOpts(ex, o)).map(taskRow).join('') : EXAM_SEC_ORDER.filter(s => pt.secs.includes(s) && plan[s] > 0).map(secRow).join('')}`).join('');
  const timeText = o.examMode ? `${mins} perced van${multi ? ` (${partMins})` : ''}, és csak a végén látod, mit találtál el.` : 'Nincs idő, és minden kérdés után jön a magyarázat.';
  const mockText = !mock ? '' : `${multi ? (o.examMode ? ' A részek ideje külön fut, és a következő részből nem lehet visszalépni: ahogy a valódi vizsgán.' : ' A részek között szünet van, és a következő részből nem lehet visszalépni.') : ''} A vizsga szókincs- és írásjegy-része itt nincs benne.`;
  let cta;
  if (!ready) {
    cta = _failed === ex.id
      ? `<p class="lt-note">${bank ? 'A vizsga kérdései' : 'A kérdésekhez szükséges leckék'} most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.${waits ? ' A félbehagyott dolgozatod megmarad.' : ''}</p><button type="button" class="btn-quiet ex-retry-load" onclick="examReload()">Újra</button>`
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
      ${bank ? bankIntroHtml(ex, o, { mins, partMins, multi }) : `<p class="pf-text">${timeText}${mockText} Ha közben kilépsz, innen folytathatod. ${mock ? 'A próbavizsgához' : 'A dolgozathoz'} ${PASS100}% kell, és minden kitöltés más kérdésekből áll.</p>`}
    </section>
    <section class="pf-section" aria-labelledby="ex-parts">
      <h2 class="pf-title" id="ex-parts">Miből áll</h2>
      <ul class="ex-parts">${parts}</ul>
      ${ex.lessons.length ? `<p class="ex-lessons${ex.lessons.length > 12 ? ' is-many' : ''}">${ex.lessons.map(id => `<span class="ex-lesson-chip">${escHtml(examLessonChip(id))}</span>`).join('')}</p>` : ''}
    </section>
    <section class="pf-section" aria-labelledby="ex-settings">
      <h2 class="pf-title" id="ex-settings">Beállítások</h2>
      ${toggle('examMode', 'Vizsga-mód: időre', `Fut az óra (${multi ? `${partMins}, részenként külön` : `${mins} perc`}), és csak a végén látod, mit találtál el: mint a JLPT-n. Kikapcsolva nincs idő, és minden kérdés után jön a magyarázat.`)}
      ${toggle('romaji', 'Romaji segítség', bank ? 'Gyakorló módban a kanával írt válaszok alatt látszik az átírás. Vizsga-módban nincs.' : 'A japán szavak alatt látszik az átírás. Kikapcsolva csak a kana és a kanji marad.')}
      ${toggle('hu', 'Magyar segítség', bank ? 'Gyakorló módban látszik a fordítás, ahol az nem maga a feladat. Vizsga-módban nincs.' : 'A mondatok alatt látszik a fordítás, ahol az nem maga a feladat.')}
      ${bank && !ex.voice ? '' : toggle('audio', 'Hanggal', `Van hallás rész: a mondatot meghallgatod. Kikapcsolva a hallás rész kimarad${mock ? '.' : ', a helyére olvasós kérdés kerül.'}`)}
    </section>
    <section class="pf-section" aria-labelledby="ex-history">
      <h2 class="pf-title" id="ex-history">Korábbi eredményeid</h2>
      ${historyHtml(ex)}
    </section>
    ${examHasAreas(ex) ? areaSections(ex) : ''}
    <div class="kana-start">${cta}</div>`;
}
// A kérdésbankos dolgozat (N3) menete a lobbiban: a többi próbavizsga mondatai itt nem igazak (a kérdéssor egyelőre egy, lehet visszalépni)
function bankIntroHtml(ex, o, { mins, partMins, multi }) {
  const noVoice = !ex.voice;
  const how = o.examMode
    ? `${mins} perced van${multi ? ` (${partMins})` : ''}, és csak a végén látod, mit találtál el. Egy részen belül kihagyhatsz kérdést, visszaléphetsz, és a lezárásig módosíthatsz. A lezárt részhez már nem lehet visszatérni.`
    : 'Nincs idő, és minden kérdés után jön a magyarázat. A részek között szünet van.';
  const voice = !noVoice ? '' : o.examMode ? ' A hallás hanganyaga még készül, ezért ez a rész most kimarad.' : ' A hallás hanganyaga még készül, ezért a párbeszédeket most olvasod.';
  return `<p class="pf-text">${how}${voice} Ha közben kilépsz, innen folytathatod.</p>
      <p class="pf-text">${AREA_RULE}.${noVoice ? ' Amíg a hallás nem mérhető, ez nem teljes vizsga, és nem derül ki belőle, hogy sikerülne-e.' : ''}</p>
      <p class="pf-text">A kérdések saját szövegek a JLPT N3 szerkezete szerint. Anyanyelvi lektor nem nézte át őket.</p>`;
}
function examReload() {
  _failed = null;
  renderExamScreen();
}

// A Modulok képernyő kártyája (japán módban mindig)
function examEntryHtml() {
  if (!isJa()) return '';
  const shown = examsShown();
  const all = examAttempts();
  const each = shown.map(ex => examBest(ex, all.filter(a => a.exam === ex.id)));
  const written = each.reduce((n, b) => n + b.count, 0);
  const best = Math.max(-1, ...each.map(b => b.best ?? -1));
  const mins = shown.map(ex => examMinutes(ex));
  return moduleCardHtml({
    cls: 'exam-entry-btn', onclick: 'openExamScreen()', icon: '験', tone: 'indigo', phase: 'Időre is', title: 'Dolgozatok',
    desc: 'Kis tesztek, nagy dolgozatok és két JLPT-próbavizsga.',
    meta: written ? `${written} kitöltés${best < 0 ? '' : ` · legjobb ${best}%`}` : `${shown.length} dolgozat · ${Math.min(...mins)}–${Math.max(...mins)} perc`
  });
}

/* ── A kör ────────────────────────────────────────────────── */

let R = null; // { exam, items, idx, results, startTs, endTs, timer, examMode, retry, score, done, cur, origin, opts, parts, inBreak, breakTs, pausedAt, sources, draft, overview }

// Szabad lépkedésű részben vagyunk-e (csak vizsga-módban, csak ahol a rész engedi: exam/n3.js, free). Itt a válaszok a lezárásig a
// draftban állnak (kérdés sorszáma → választott lehetőség), az eredmények között csak a korábbi részeké vannak.
const isFree = () => !!(R && R.examMode && !R.retry && R.items[R.idx] && R.exam.parts?.[R.items[R.idx].part || 0]?.free);

function startExam() {
  const ex = _view.exam ? examById(_view.exam) : null;
  if (!isJa() || !ex || !_ready.has(ex.id)) return false;
  const o = examOpts();
  const built = examIsBank(ex) ? buildBankExam(ex, loadedBank(), { audio: bankAudio(ex, o) }) : { items: buildExam(ex, examCtx(), { audio: o.audio }) };
  const items = built?.items || [];
  if (!items.length) { showToast('Ehhez a dolgozathoz most nincs kérdés.'); return false; }
  // új kitöltés: ennek a dolgozatnak a félbehagyottja lezárul; a többié megmarad, csak a már nem folytatható törlődik
  examIds().forEach(id => { if (id === ex.id || !loadRun(id)) clearRun(id); });
  R = { exam: ex, items, idx: 0, results: [], score: 0, examMode: o.examMode, retry: false, origin: _view.origin, done: false, startTs: Date.now(), inBreak: false, sources: built.sources || null, draft: {} };
  // az óra részenként indul (részek nélkül a dolgozat teljes idejével)
  R.endTs = R.examMode ? R.startTs + examPartMinutes(ex, items[0].part || 0) * 60000 : 0;
  beginRun();
  saveRun();
  return true;
}
function resumeExam() {
  const ex = _view.exam ? examById(_view.exam) : null;
  const st = ex && loadRun(ex.id);
  if (!st || !canResume(ex, st)) { renderExamScreen(); return false; }
  const items = st.items;
  R = {
    exam: ex, items, results: st.results.map(r => ({ ...r, item: items[r.i] })), score: st.score || 0, examMode: !!st.examMode, retry: false,
    origin: _view.origin, done: false, startTs: Date.now() - (st.elapsedMs || 0), sources: st.sources || null, draft: {}
  };
  R.idx = R.results.length;
  if (isFree()) {
    const [from, to] = examPartRange(items, R.idx);
    R.results.length = from; // a le nem zárt rész válaszai csak a draftban lehetnek, különben kétszer számítanának
    R.draft = examCleanDraft(items, st.draft, from, to);
    R.idx = Number.isInteger(st.at) && st.at >= from && st.at < to ? st.at : from;
  }
  // két rész között maradt abba: a következő rész a szünetkártyáról indul (az óra addig áll)
  R.inBreak = runInBreak(st);
  R.breakTs = R.inBreak ? Date.now() : 0;
  R.endTs = R.examMode && !R.inBreak ? Date.now() + (st.leftMs || 0) : 0;
  beginRun();
  return true;
}
function discardExamRun() { if (_view.exam) clearRun(_view.exam); renderExamScreen(); }
// „Hibáim újra”: a hibás kérdések gyakorló módban (idő nélkül, visszajelzéssel); nem számít kitöltésnek
function startRetry(items) {
  if (!R || !items.length) return;
  const ex = R.exam;
  R = {
    exam: ex, items: items.map(({ picked, order, tray, ...it }) => ({ ...it, ...(it.options ? { options: shuffle(it.options) } : {}) })),
    idx: 0, results: [], score: 0, examMode: false, retry: true, origin: R.origin, done: false, startTs: Date.now(), endTs: 0, inBreak: false, sources: R.sources || null, draft: {}
  };
  beginRun();
}
function examRetry() { if (R?.wrong?.length) startRetry(R.wrong.map(r => r.item)); }

function beginRun() {
  R.opts = examOpts();
  if (examIsBank(R.exam) && R.examMode) R.opts = { ...R.opts, romaji: false, hu: false }; // mint a valódi vizsgán
  R.parts = R.retry ? [] : examRunParts(R.exam, R.items); // a javító körben nincsenek részek
  showScreen('examquiz');
  $('screen-exam-quiz')?.classList.remove('is-end');
  clearInterval(R.timer);
  if (R.examMode && !R.inBreak) R.timer = setInterval(tick, 1000);
  tick();
  if (R.idx >= R.items.length) finish(false); else if (R.inBreak) showBreak(false); else renderCard();
}
function tick() {
  if (!R) return;
  const v = $('exq-clock');
  if (!R.examMode) {
    if (v) { v.textContent = `Helyes: ${R.results.filter(r => r.correct).length}`; v.classList.remove('is-low'); }
    return;
  }
  if (R.inBreak) { if (v) { v.textContent = '–'; v.classList.remove('is-low'); } return; } // két rész között az óra áll
  const left = R.endTs - (R.pausedAt || Date.now());
  if (v) { v.textContent = fmtTime(left); v.classList.toggle('is-low', left <= LOW_MS); }
  if (left <= 0 && !R.done && !R.pausedAt) timeUp();
}
// Lejárt az idő. Részekre bontott vizsgánál csak az a rész zárul le: ami belőle nem került sorra, megválaszolatlan
// (hibának számít), és jön a szünet, utána a következő rész a saját idejével.
function timeUp() {
  if (isFree()) { closePart(true); return; }
  const cur = R.items[R.idx]?.part || 0;
  let end = R.idx;
  while (end < R.items.length && (R.items[end].part || 0) === cur) end++;
  if (R.retry || end >= R.items.length) { finish(true); return; }
  for (let i = R.results.length; i < end; i++) pushTimeout(R.items[i]);
  R.idx = end;
  showBreak(true);
}
// Két rész között: az óra áll, a következő rész a gombbal indul; az előzőhöz nem lehet visszatérni. A szünet ideje
// nem számít bele a kitöltés idejébe.
function showBreak(wasTimeUp) {
  if (!R.inBreak) R.breakTs = Date.now();
  R.inBreak = true;
  clearInterval(R.timer);
  R.timer = null;
  R.endTs = 0;
  R.cur = null;
  speakWord('');
  saveRun();
  updateBar();
  tick();
  const ex = R.exam;
  const it = R.items[R.idx];
  const prevIt = R.items[R.idx - 1];
  const pt = R.parts.find(p => p.i === (it.part || 0));
  const prev = prevIt ? ex.parts?.[prevIt.part || 0] : null;
  $('exq-body').innerHTML = `
    <section class="kq-card ex-card ex-break" aria-labelledby="exq-break-title">
      <p class="kq-kind">${wasTimeUp ? 'Lejárt az idő' : 'Rész vége'}</p>
      <h2 class="ex-break-title" id="exq-break-title">${prev ? `Vége: ${escHtml(prev.title)}` : 'Vége az előző résznek'}</h2>
      <p class="pf-text ex-break-text">${wasTimeUp ? 'Ami nem került sorra, az megválaszolatlan marad. ' : ''}Ehhez a részhez már nem lehet visszatérni. Ha készen állsz, indítsd el a következőt${R.examMode ? ': az óra akkor indul újra.' : '.'}</p>
      <div class="ex-break-next">
        <span class="wi-label">Következik</span>
        <strong>${(it.part || 0) + 1}. rész: ${escHtml(pt?.title || '')}</strong>
        <span class="ex-break-meta">${pt?.count || 0} kérdés${R.examMode && pt ? ` · ${pt.minutes} perc` : ''}</span>
      </div>
    </section>
    <div class="next-bar"><button class="next-btn" id="exq-part-start" onclick="examStartPart()">A következő rész indítása ${ARROW}</button></div>`;
  if (typeof window !== 'undefined') window.scrollTo?.(0, 0);
  setTimeout(() => $('exq-part-start')?.focus({ preventScroll: true }), 30);
}
// A következő rész indítása a szünetkártyáról: az óra a rész saját idejével indul
function examStartPart() {
  if (!R || R.done || !R.inBreak || R.pausedAt) return;
  const now = Date.now();
  R.startTs += Math.max(0, now - (R.breakTs || now));
  R.inBreak = false;
  R.breakTs = 0;
  R.endTs = R.examMode ? now + examPartMinutes(R.exam, R.items[R.idx].part || 0) * 60000 : 0;
  clearInterval(R.timer);
  if (R.examMode) R.timer = setInterval(tick, 1000);
  tick();
  saveRun();
  renderCard();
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
  // a szünetben az óra amúgy is áll: a szünet ideje (a távollétet is beleértve) a következő rész indításakor esik ki
  if (R.inBreak) { tick(); return; }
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
  const it = R.items[R.idx];
  // a kérdésbankos vizsgánál a részen belüli sorszám látszik: minden rész külön feladatlap
  const [from, to] = examIsBank(R.exam) && !R.retry && it ? examPartRange(R.items, R.idx) : [0, R.items.length];
  const n = to - from;
  const at = R.idx - from;
  const fill = $('exq-fill');
  if (fill) fill.style.transform = `scaleX(${at / n})`;
  const count = $('exq-count');
  if (count) count.textContent = `${Math.min(at + 1, n)} / ${n}`;
  const sec = $('exq-sec');
  if (sec) sec.textContent = !it ? '' : R.inBreak ? 'Szünet' : `${R.parts?.length > 1 ? `${(it.part || 0) + 1}. rész · ` : ''}${EXAM_SEC_SHORT[it.sec]}${R.retry ? ' · Hibáim újra' : ''}`;
}

const kindLine = it => (BANK_KINDS[it.kind] && examIsBank(R.exam) ? `${examSecName(R.exam, it.sec)} · ${BANK_KINDS[it.kind].name}` : `${EXAM_SECTIONS[it.sec]}${it.lesson ? ` · ${examLessonName(it.lesson)}` : ''}`);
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
  const free = isFree();
  const bank = examIsBank(R.exam);
  R.cur = { item: it, done: false, ...(free && R.draft[R.idx] !== undefined ? { picked: R.draft[R.idx] } : {}) };
  R.overview = false;
  updateBar();
  speakWord(''); // az előző kártya hangja ne szóljon tovább
  const last = R.idx + 1 >= R.items.length;
  let main = '';
  let below = '';
  const optionsHtml = () => {
    const long = it.options.some(o => String(o).length > 14);
    return `
    <div class="gq-options ex-options${long ? ' is-long' : ''}" role="group" aria-label="Lehetőségek">
      ${it.options.map((o, i) => `<button type="button" class="gq-opt${hasJa(o) ? ' is-ja' : ''}${R.cur.picked === i ? ' is-picked' : ''}" data-i="${i}"${free ? ` aria-pressed="${R.cur.picked === i}"` : ''} onclick="examPick(${i})"><span${hasJa(o) ? ' lang="ja"' : ''}>${ja(o)}</span>${roHtml(examOptionRomaji(it, o))}</button>`).join('')}
    </div>`;
  };
  if (bank) {
    main = bankQuestionHtml(it, R.sources?.[it.source], { hu: R.opts.hu });
    below = optionsHtml();
  } else if (it.type === 'choice') {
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
    main = `
      ${set ? passageHtml(set) : ''}
      <p class="lq-ask" id="exq-ask">${ja(it.prompt)}</p>
      ${jpBlock}${listen}
      ${it.kind === 'particle' || it.kind === 'pattern' ? huLine(it) : ''}`;
    below = optionsHtml();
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
  const submitBar = free ? freeBarHtml() : it.type !== 'choice' || R.examMode
    ? `<div class="next-bar" id="exq-submitbar"><button class="next-btn" id="exq-submit" onclick="examSubmit()" disabled>${R.examMode ? 'Tovább' : 'Ellenőrzés'}</button></div>` : '';
  $('exq-body').innerHTML = `
    <div class="kq-card gq-card lq-card ex-card${bank ? ' is-bank' : ''} is-${it.kind}">
      <p class="kq-kind">${escHtml(kindLine(it))}</p>
      ${main}
      <div class="gq-feedback ex-feedback" id="exq-feedback" aria-live="polite"></div>
    </div>
    ${below}
    ${free ? '' : '<button type="button" class="kq-dunno lq-dunno" id="exq-dunno" onclick="examDontKnow()">Nem tudom</button>'}
    ${submitBar}
    <div class="next-bar" id="exq-next" hidden><button class="next-btn" onclick="examNext()">${last ? 'Eredmény' : 'Következő'} ${ARROW}</button></div>`;
  if (it.type === 'tokens') renderPuzzle();
  if (it.type === 'typed') setTimeout(() => $('exq-input')?.focus({ preventScroll: true }), 60);
  if (it.kind === 'listen') examPlay();
  // ugyanannak a szövegnek a következő kérdése: a kérdéshez görget (a szöveg fölötte marad); számozott hiánynál magához a hiányhoz
  const prev = R.items[R.idx - 1];
  const gap = it.gap ? document.querySelector('#exq-body .ex-num.is-active') : null;
  if (gap) gap.scrollIntoView?.({ block: 'center' });
  else if ((it.kind === 'passage' && prev?.kind === 'passage' && prev.lesson === it.lesson) || (it.source && prev?.source === it.source)) $('exq-ask')?.scrollIntoView?.({ block: 'start' });
  else if (typeof window !== 'undefined') window.scrollTo?.(0, 0);
}

/* ── Szabad lépkedés egy részen belül (N3, vizsga-mód) ─────── */

const answeredIn = (from, to) => { let n = 0; for (let i = from; i < to; i++) if (R.draft[i] !== undefined) n++; return n; };
function freeBarHtml() {
  const [from, to] = examPartRange(R.items, R.idx);
  const end = R.idx + 1 >= to;
  return `
    <button type="button" class="btn-quiet ex-over-open" id="exq-overview" onclick="examOverview()"><span>Áttekintés · <b id="exq-answered">${answeredIn(from, to)}</b> / ${to - from} megvan</span></button>
    <div class="next-bar ex-step" id="exq-submitbar">
      <button type="button" class="btn-quiet ex-step-prev" id="exq-prev" onclick="examStep(-1)"${R.idx <= from ? ' disabled' : ''}>Előző</button>
      <button type="button" class="next-btn" id="exq-step" onclick="examStep(1)">${end ? 'Áttekintés' : `Következő ${ARROW}`}</button>
    </div>`;
}
// Előző vagy következő kérdés a részen belül; az utolsó után az áttekintés jön
function examStep(d) {
  if (!R || R.done || R.inBreak || R.overview || !isFree()) return;
  const [from, to] = examPartRange(R.items, R.idx);
  const i = R.idx + (d < 0 ? -1 : 1);
  if (i < from) return;
  if (i >= to) { examOverview(); return; }
  examGoto(i);
}
function examGoto(i) {
  i = Number(i);
  if (!R || R.done || R.inBreak || !isFree()) return;
  const [from, to] = examPartRange(R.items, R.idx);
  if (!(i >= from && i < to)) return;
  R.idx = i;
  saveRun();
  renderCard();
}
// Áttekintés: melyik kérdés van megválaszolva, melyik üres; innen zárható le a rész
function examOverview(confirm = false) {
  if (!R || R.done || R.inBreak || !isFree()) return;
  const [from, to] = examPartRange(R.items, R.idx);
  const total = to - from;
  const empty = total - answeredIn(from, to);
  const lastPart = to >= R.items.length;
  R.overview = true;
  R.cur = null;
  updateBar();
  const part = R.exam.parts[R.items[R.idx].part || 0];
  const after = lastPart ? 'Utána az eredmény jön.' : 'Utána ehhez a részhez nem lehet visszatérni.';
  $('exq-body').innerHTML = `
    <section class="kq-card ex-card ex-over" aria-labelledby="exq-over-title">
      <p class="kq-kind">${(R.items[R.idx].part || 0) + 1}. rész: ${escHtml(part.title)}</p>
      <h2 class="ex-break-title" id="exq-over-title" tabindex="-1">${total - empty} / ${total} kérdés megvan</h2>
      <p class="pf-text ex-break-text">Egy számra koppintva a kérdéshez ugrasz, és a lezárásig módosíthatsz.</p>
      ${examPartOverview(R.items, R.draft, from, to).map(g => `
      <h3 class="ex-over-name">${escHtml(g.name)}</h3>
      <div class="ex-over-grid">
        ${g.list.map(q => `<button type="button" class="ex-over-q${q.done ? ' is-done' : ''}${q.i === R.idx ? ' is-here' : ''}" onclick="examGoto(${q.i})" aria-label="${q.no}. kérdés, ${q.done ? 'megválaszolva' : 'üres'}${q.i === R.idx ? ', itt tartasz' : ''}">${q.no}</button>`).join('')}
      </div>`).join('')}
      <p class="ex-over-key"><span class="ex-over-q is-done" aria-hidden="true"></span> megválaszolva <span class="ex-over-q" aria-hidden="true"></span> üres</p>
    </section>
    ${confirm && empty ? `<p class="ex-over-warn" id="exq-over-warn" role="alert">${empty} kérdés üres, és hibának számít. ${after}</p>` : ''}
    <div class="next-bar ex-step">
      <button type="button" class="btn-quiet ex-step-prev" onclick="examGoto(${R.idx})">Vissza</button>
      <button type="button" class="next-btn" id="exq-close-part" onclick="examClosePart()">${confirm && empty ? 'Lezárom így' : lastPart ? 'A vizsga befejezése' : 'A rész lezárása'}</button>
    </div>`;
  if (typeof window !== 'undefined') window.scrollTo?.(0, 0);
  setTimeout(() => $(confirm ? 'exq-close-part' : 'exq-over-title')?.focus({ preventScroll: true }), 30);
}
// A rész lezárása az áttekintésből; üres kérdéssel előbb rákérdez
function examClosePart() {
  if (!R || R.done || !R.overview || R.pausedAt || !isFree()) return;
  const [from, to] = examPartRange(R.items, R.idx);
  if (answeredIn(from, to) < to - from && !$('exq-over-warn')) { examOverview(true); return; }
  closePart(false);
}
// A rész válaszai egyszerre kerülnek az eredménybe és a napi naplóba. Ami üres maradt, hibának számít, de a naplóban nem válasz.
function closePart(wasTimeUp) {
  const [from, to] = examPartRange(R.items, R.idx);
  const draft = R.draft;
  R.draft = {};
  R.overview = false;
  R.cur = null;
  let any = false;
  for (let i = from; i < to; i++) {
    const it = R.items[i];
    const given = it.options[draft[i]];
    if (given === undefined) { pushEmpty(it, wasTimeUp ? 'timeout' : 'dont_know'); continue; }
    pushAnswer(it, given === it.answer, given, null);
    any = true;
  }
  R.idx = to;
  if (any) { logStudyDay(); R.results.slice(from).filter(r => r.given).forEach(r => logActivity({ correct: r.correct })); }
  if (to >= R.items.length) finish(wasTimeUp); else showBreak(wasTimeUp);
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
  if (isFree()) {
    R.draft[R.idx] = i;
    logActivity(); // csak a tanulási idő: a válasz a rész lezárásakor számít
    saveRun();
    const n = $('exq-answered');
    if (n) n.textContent = answeredIn(...examPartRange(R.items, R.idx));
  }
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
  if (!c || c.done || isFree()) return;
  const it = c.item;
  if (it.type === 'choice') { if (c.picked != null) answer(it.options[c.picked], false, c.picked); return; }
  if (it.type === 'tokens') { if (c.order.length === it.tokens.length) answer(c.order.slice(), false); return; }
  const v = $('exq-input')?.value || '';
  if (v.trim()) answer(v, false);
}
function examDontKnow() {
  const c = R?.cur;
  if (c && !c.done && !isFree()) answer(null, true);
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

function pushAnswer(it, ok, given, errorCode) {
  R.results.push({ key: it.key, sec: it.sec, lesson: it.lesson, kind: it.kind, correct: ok, errorCode: ok ? null : errorCode || 'wrong_choice', given, answer: examAnswerText(it), item: it });
  if (ok) R.score += 10;
}
function logStudyDay() {
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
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
  pushAnswer(it, ok, shown, dontKnow ? 'dont_know' : null);
  logStudyDay();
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
  const head = `
      <div class="gq-fb-line"><span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${title}</span></div>`;
  if (fb && examIsBank(R.exam)) {
    fb.innerHTML = head + bankFeedbackHtml(it, { ok, given: shown, shownHu: R.opts.hu && !!BANK_KINDS[it.kind]?.hu });
    // a szövegben (vagy a leiratban) a bizonyíték: ebből derül ki a válasz
    (it.from || []).forEach(n => document.querySelector(`#exq-body .ex-text [data-s="${Number(n)}"]`)?.classList.add('is-proof'));
  } else if (fb) {
    fb.innerHTML = `${head}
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
  // új, külön mért rész kezdődik: előbb szünet (a javító körben nincsenek részek)
  if (!R.retry && (R.items[R.idx].part || 0) !== (R.items[R.idx - 1].part || 0)) { showBreak(false); return; }
  renderCard();
}

/* ── Befejezés, mentés, eredmény ──────────────────────────── */

const pushEmpty = (it, errorCode) => R.results.push({ key: it.key, sec: it.sec, lesson: it.lesson, kind: it.kind, correct: false, errorCode, given: '', answer: examAnswerText(it), item: it });
const pushTimeout = it => pushEmpty(it, 'timeout');

function finish(timeUp) {
  if (!R || R.done) return;
  R.done = true;
  R.inBreak = false;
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
  clearRun(R.exam.id);
  const ex = R.exam;
  const bank = examIsBank(ex);
  const att = {
    id: `e${Date.now()}${Math.random().toString(36).slice(2, 7)}`, ts: Date.now(), exam: ex.id, kind: ex.kind,
    examMode: !!R.examMode, timeUp: !!timeUp, durationMs, limitMs: R.examMode ? examRunMinutes(ex, R.items) * 60000 : 0,
    total, correct, sections, lessons, opts: { romaji: !!R.opts.romaji, hu: !!R.opts.hu, audio: !!R.opts.audio },
    // hallás csak az, amihez a hanganyag szólt; a leírva olvasott párbeszéd nem az (exam/score.js)
    ...(bank && sections.listen && ex.voice && R.opts.audio ? { heard: true } : {}),
    ...(bank ? examCompact(R.results) : { wrong: R.wrong.slice(0, 60).map(r => ({ k: r.key, s: r.sec, l: r.lesson, c: r.errorCode })) })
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
  const bank = examIsBank(R.exam) ? bankReviewHtml(it, R.sources?.[it.source], r.given) : null;
  const q = bank ? bank.q : it.kind === 'conj' ? `<span lang="ja">${escHtml(it.word.kanji)}</span> → ${escHtml(it.formName)}`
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
        ${r.given ? `<p class="ex-rev-g"><span class="wi-label">A te válaszod</span><span${hasJa(r.given) ? ' lang="ja"' : ''}>${bank ? ja(r.given) : escHtml(r.given)}</span></p>`
          : `<p class="ex-rev-g"><span class="wi-label">${r.errorCode === 'timeout' ? 'Nem jutott rá idő' : 'Nem válaszoltál'}</span></p>`}
        ${bank?.note ? `<p class="ex-rev-why">${rich(bank.note)}</p>` : ''}
        ${it.why && it.kind !== 'read' && it.kind !== 'listen' ? `<p class="ex-rev-why">${rich(it.why)}</p>` : ''}
        <p class="ex-rev-meta">${bank ? kindLine(it) : EXAM_SECTIONS[r.sec]}${r.lesson ? ` · ${escHtml(examLessonName(r.lesson))}` : ''}${set?.titleHu ? ` · ${escHtml(set.titleHu)}` : ''}</p>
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
  const byArea = examHasAreas(ex);
  const score = examScore(ex, att);
  const { pct: p, passed } = score;
  const prev = attemptsOf(ex.id).filter(a => a.id !== att.id).at(-1);
  const prevP = prev ? examPct(prev.correct, prev.total) : null;
  const weak = examWeakLessons(att.lessons);
  const wrong = R.wrong;
  const readIds = [];
  R.items.forEach(it => { if (it.kind === 'passage' && !readIds.includes(it.lesson) && passageOf(it)) readIds.push(it.lesson); });
  const mock = examIsMock(ex);
  const bank = examIsBank(ex);
  const note = byArea ? areaVerdict(ex, att)
    : (mock
    ? (passed ? `A próbavizsgához itt ${PASS100}% kell: megvan. A valódi vizsgán a részekben külön is el kell érni egy minimumot: nézd meg lent, melyik részed a leggyengébb.`
      : `A próbavizsgához itt ${PASS100}% kell. Nézd át a hibáidat és a gyengébb leckéket, aztán írd meg újra: más kérdéseket kapsz.`)
    : passed ? `A dolgozathoz ${PASS100}% kell: megvan.` : `A dolgozathoz ${PASS100}% kell. Nézd át a hibáidat, és írd meg újra: más kérdéseket kapsz.`)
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
        <h1 class="re-title">${timeUp ? 'Lejárt az idő' : !score.full ? 'Vége a próbavizsgának' : passed ? (mock ? 'Megvan a próbavizsga' : 'Megvan a dolgozat') : 'Ez most még nem lett meg'}</h1>
        <p class="re-subtitle">${escHtml(ex.title)}</p>
      </header>
      ${pathHtml}
      <section class="goal re-score${passed ? ' is-done' : ''}" aria-label="Eredmény">
        <div class="goal-head"><span class="goal-label">${score.full ? 'Eredmény' : 'A mért területek'}</span><span class="goal-count"><strong>${score.correct} / ${score.total}</strong> · ${p ?? 0}%</span></div>
        <div class="goal-bar" style="--p:${score.total ? score.correct / score.total : 0}"><div class="goal-bar-fill"></div></div>
      </section>
      <p class="pf-text ex-note">${note}</p>
      <p class="ex-chips"><span class="ex-chip">Idő: ${fmtTime(att.durationMs)}${att.limitMs ? ` / ${fmtTime(att.limitMs)}` : ''}</span><span class="ex-chip">${att.examMode ? 'Vizsga-mód' : 'Gyakorló mód'}</span></p>
      ${byArea ? `<section class="ex-block" aria-labelledby="ex-by-area">
        <h2 class="detail-title" id="ex-by-area">Területenként</h2>
        ${areasHtml(ex, att, examChange(ex, examAttempts(), att))}
      </section>
      <section class="ex-block" aria-labelledby="ex-ready">
        <h2 class="detail-title" id="ex-ready">Becsült felkészültség</h2>
        ${att.examMode ? '' : '<p class="pf-text">A gyakorló kitöltés nem számít bele.</p>'}${readinessHtml(ex, examAttempts())}
      </section>
      <section class="ex-block" aria-labelledby="ex-weak-t">
        <h2 class="detail-title" id="ex-weak-t">Gyenge szavak és szerkezetek</h2>
        ${weakHtml(ex, [att])}
      </section>` : `<section class="ex-block" aria-labelledby="ex-by-sec">
        <h2 class="detail-title" id="ex-by-sec">Részenként</h2>
        ${EXAM_SEC_ORDER.filter(s => att.sections[s]).map(s => barRow(examSecName(ex, s), att.sections[s])).join('')}
      </section>`}
      ${lessonKeys.length ? `<section class="ex-block" aria-labelledby="ex-by-lesson">
        <h2 class="detail-title" id="ex-by-lesson">Leckénként</h2>
        <div class="ex-lesson-grid">
          ${lessonKeys.map(l => { const v = att.lessons[l]; const q = examPct(v[0], v[1]); return `<button type="button" class="ex-lesson${q >= PASS100 ? ' is-ok' : ' is-weak'}" onclick="openExamLesson('${l}')" aria-label="${escHtml(`${examLessonName(l)}: ${v[0]} / ${v[1]}, megnyitás`)}"><span class="ex-lesson-name">${escHtml(examLessonName(l))}</span><span class="ex-lesson-val">${v[0]} / ${v[1]}</span></button>`; }).join('')}
        </div>
        ${weak.length ? `<p class="pf-text ex-weak">Ezeket érdemes átismételni: ${weak.map(l => escHtml(examLessonName(l))).join(', ')}. A lecke nevére koppintva megnyílik.</p>` : ''}
      </section>` : ''}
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
      ${bank ? bankSourcesHtml(R.items, R.sources) : ''}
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
  discardExamRun, examAgain, examClosePart, examDontKnow, examEntryHtml, examGoto, examInput, examKey, examMove, examNext, examOnScreen, examOverview, examPick, examPlay, examQuizState,
  examReload, examRetry, examScreenBack, examShowText, examStartPart, examStep, examSubmit, examToList, examToPath, finish as finishExam, loadExamData, openExam,
  openExamLesson, openExamScreen, quitExamQuiz, renderExamScreen, resumeExam, startExam, toggleExamSetting
};
