// LexiLearn – practice/resume.js
// V13.170: a félbehagyott gyakorlókör mentése és folytatása.
// - Kilépéskor (Kilépés gomb), és ha a kör közben az app háttérbe kerül vagy bezárul, a megválaszolt kérdések
//   hatása a szavakra (sorozat, megtanult, holnapi ismétlés) azonnal mentődik, a kör állása pedig az eszközre
//   kerül (localStorage, módonként egy, 7 napig). Korábban a szavak adatai ilyenkor csak a memóriában maradtak.
// - A Gyakorlás tetején: Félbehagyott kör, Folytatom / Elvetem. A folytatás a következő megválaszolatlan
//   kérdésnél indul, ugyanazzal a körrel, hibalistával és számlálókkal.
// - A kör egyszer kerül az előzmények közé: befejezéskor teljes körként, vagy ha végleg félbemarad (Elvetem,
//   új kör indul ugyanabban a módban, 7 nap után lejár) „félbehagyva” jelöléssel, az addigi eredménnyel.
// A Tanulás és az Ismétlés minden választ azonnal ment, ezekre nem vonatkozik.
// V13.175: a Lecke-zárás haladása válaszonként a lecke tartós folyamatában van (practice/lesson-test.js); itt csak a
// részkörön belüli hely. Folytatáskor a helyi mentést a folyamattal egyeztetjük (lessonTestRunCheck).
import { slotKey } from '../core/profile.js';
import { dateKey, savedWhen } from '../core/dates.js';
import { hasText } from '../core/merge.js';
import { currentMode, state, unitOf } from '../core/state.js';
import { contentState, saveStats, saveWords } from '../core/storage.js';
import { PRACTICE_TYPES } from '../library/dock.js';
import { closeLibraryOverlays } from '../library/menus.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { UNSCORED_TYPES, showQuestion, showRoundEnd } from './engine.js';
import { resetWritingOutline } from './writing.js';

const RUN_PREFIX = 'lexi_practice_run_';
const RUN_VERSION = 1;
const RUN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// A kör állapotának menthető (sima adat) mezői. A többi kérdésenként újra készül (pl. a mondat-kiegészítő mondata),
// az időket pedig eltelt időként mentjük, hogy a folytatás után se számoljon bele a szünet.
const RUN_FIELDS = ['type', 'origin', 'direction', 'roundNumber', 'roundWords', 'uniqueCount', 'currentIdx', 'errorList',
  'roundCorrect', 'roundWrong', 'sessionCorrect', 'sessionWrong', 'learnedNow', 'ratableIds', 'learnedRatings',
  'lessonTest', 'mix', 'listen', 'runId', 'phase', 'chunk', 'chunks', 'fixNo', 'closedRun', 'flashcardHistory', '_combo',
  '_roundEndLogged'];

const runKey = mode => slotKey(RUN_PREFIX + mode);
const isResumable = p => !!p && Array.isArray(p.roundWords) && p.type !== 'learn' && p.type !== 'review';
// Megválaszolt, de még nem továbblépett kérdés (a hibás válasz után a Tovább gombra vár, a helyes még látszik)
const answeredHere = p => p.answeredAt === p.currentIdx;
const hasProgress = p => p.roundNumber > 1 || p.currentIdx > 0 || answeredHere(p);

// V13.175: a Lecke-zárás köre csak a lecke folyamatával egyeztetve folytatható (lesson-test.js adja meg)
let _lessonTestRunCheck = null;
function setLessonTestRunCheck(fn) { _lessonTestRunCheck = typeof fn === 'function' ? fn : null; }

function readRun(mode) {
  try { return JSON.parse(localStorage.getItem(runKey(mode)) || 'null'); } catch (e) { return null; }
}
function clearPracticeRun(mode = currentMode) {
  try { localStorage.removeItem(runKey(mode)); } catch (e) { /* privát mód */ }
}

// A kör állása az eszközre (a szavak adatait a savePracticeProgress menti)
function savePracticeRun(p = state.practice) {
  if (!isResumable(p) || !hasProgress(p)) return false;
  const now = Date.now();
  const run = {
    v: RUN_VERSION, mode: currentMode, savedAt: now,
    sessionMs: Math.max(0, now - (p.sessionStartTime || now)), roundMs: Math.max(0, now - (p.roundStartTime || now)), p: {}
  };
  RUN_FIELDS.forEach(k => { if (p[k] !== undefined) run.p[k] = p[k]; });
  run.p.currentIdx = answeredHere(p) ? p.currentIdx + 1 : p.currentIdx;
  try { localStorage.setItem(runKey(currentMode), JSON.stringify(run)); return true; } catch (e) { return false; }
}

// Kilépéskor, háttérbe tételkor: a szavak és a statisztika mentése, és a kör állása. Igaz, ha van folytatható kör.
function savePracticeProgress() {
  const p = state.practice;
  if (!isResumable(p) || !hasProgress(p)) return false;
  saveWords();
  saveStats();
  return savePracticeRun(p);
}

// "2026. 12. 10. 15:40:12" (hu-HU) → időbélyeg; az előzmények dátuma ilyen szöveg
function parseHuDateTime(s) {
  const m = /(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(s || ''));
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime() : NaN;
}

// A végleg félbemaradt kör az előzmények közé (a dátuma szerinti helyre), és a tanulási napba
function commitRun(run) {
  const p = run.p;
  const gs = state.globalStats;
  const correct = p.sessionCorrect || 0, wrong = p.sessionWrong || 0;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[dateKey(new Date(run.savedAt))] = true;
  // Pontozott válasz nélkül (3D kártya, mondatépítő) nincs kvízelőzmény, mint a befejezett körnél sem
  if (correct + wrong > 0 && !UNSCORED_TYPES.includes(p.type)) {
    gs.totalSessions = (gs.totalSessions || 0) + 1;
    gs.totalCorrect = (gs.totalCorrect || 0) + correct;
    gs.totalWrong = (gs.totalWrong || 0) + wrong;
    if (!gs.sessionHistory) gs.sessionHistory = [];
    const entry = {
      date: new Date(run.savedAt).toLocaleString('hu-HU'), correct, wrong, rounds: p.roundNumber || 1,
      duration: Math.round((run.sessionMs || 0) / 1000), partial: true,
      ...(p.learnedNow && p.learnedNow.length ? { learned: [...p.learnedNow] } : {})
    };
    let at = gs.sessionHistory.length;
    while (at > 0 && parseHuDateTime(gs.sessionHistory[at - 1].date) > run.savedAt) at--;
    gs.sessionHistory.splice(at, 0, entry);
  }
  saveStats();
}

// A mostani mód mentett köre, ellenőrizve. A már nem létező szavak kimaradnak; ha nem maradt kérdés, vagy
// 7 napnál régebbi, a kör lezárul (az előzmények közé kerül).
function loadPracticeRun() {
  const run = readRun(currentMode);
  // A letöltött tananyag (spanyol) nélkül a kör szavai nem ellenőrizhetők: a mentett kör megmarad, és a letöltés után folytatható
  if (!run || contentState() !== 'ready') return null;
  const p = run.p;
  const valid = run.v === RUN_VERSION && run.mode === currentMode && Number.isFinite(run.savedAt) && p
    && Array.isArray(p.roundWords) && Number.isInteger(p.currentIdx) && p.currentIdx >= 0;
  if (!valid) { clearPracticeRun(); return null; }
  const ids = new Set(state.words.filter(hasText).map(w => w.id));
  const kept = p.roundWords.filter(id => ids.has(id));
  if (kept.length !== p.roundWords.length) {
    p.currentIdx = p.roundWords.slice(0, p.currentIdx).filter(id => ids.has(id)).length;
    p.roundWords = kept;
    p.flashcardHistory = [];
  }
  p.errorList = (p.errorList || []).filter(id => ids.has(id));
  if (Date.now() - run.savedAt > RUN_MAX_AGE_MS || p.roundWords.length === 0) {
    commitRun(run);
    clearPracticeRun();
    return null;
  }
  return run;
}

// Új kör indul ugyanebben a módban: a félbehagyott lezárul
function closePausedRun() {
  const run = loadPracticeRun();
  if (run) commitRun(run);
  clearPracticeRun();
}

function resumePracticeRun() {
  const run = loadPracticeRun();
  if (!run) {
    renderPracticeResume();
    showToast('Ez a kör már nem folytatható.');
    return false;
  }
  let p = run.p;
  if (p.lessonTest) {
    p = _lessonTestRunCheck ? _lessonTestRunCheck(p) : null;
    if (!p) {
      commitRun(run);
      clearPracticeRun();
      renderPracticeResume();
      showToast('Ez a zárás itt már nem folytatható. A lecke oldalán látod, hol tart.');
      return false;
    }
  }
  const { roundMsReset, ...rest } = p;
  const now = Date.now();
  closeLibraryOverlays();
  if (rest.type === 'writing') resetWritingOutline();
  state.practice = {
    ...rest, currentSentenceObj: null, answeredAt: -1,
    sessionStartTime: now - (run.sessionMs || 0), roundStartTime: roundMsReset ? now : now - (run.roundMs || 0)
  };
  showScreen('practice');
  if (state.practice.currentIdx >= state.practice.roundWords.length) showRoundEnd();
  else showQuestion();
  return true;
}

function discardPracticeRun() {
  const run = loadPracticeRun();
  if (run) commitRun(run);
  clearPracticeRun();
  renderPracticeResume();
  showToast('A kört elvetetted. Az eddigi válaszaid mentve maradnak.');
}

function runName(p) {
  if (p.lessonTest) return `${p.lessonTest}. lecke zárása`;
  if (p.type === 'quickQuiz') return 'Mai szavak ismétlése';
  return PRACTICE_TYPES.find(t => t.value === p.type)?.name || 'Gyakorlás';
}

function practiceResumeHtml() {
  const run = loadPracticeRun();
  if (!run) return '';
  const p = run.p;
  const quick = p.type === 'quickQuiz';
  const total = quick ? (p.uniqueCount || p.roundWords.length) : p.roundWords.length;
  const done = quick ? Math.min(p.roundCorrect || 0, total) : Math.min(p.currentIdx, total);
  // V13.175: a Lecke-zárás részkörei és javítókörei a saját nevükön
  const part = p.lessonTest && p.phase === 'fix' && Number.isInteger(p.fixNo) ? `${p.fixNo}. javítókör`
    : p.lessonTest && Number.isInteger(p.chunk) ? `${p.chunk}. részkör` : `${p.roundNumber}. kör`;
  const lessonPart = p.lessonTest && part !== `${p.roundNumber}. kör`;
  const where = p.currentIdx >= p.roundWords.length
    ? `${part} vége, az összegzés vár`
    : lessonPart ? `${part} · ${done} / ${total} ${unitOf()}` : `${done} / ${total} ${unitOf()}${quick ? '' : ` · ${part}`}`;
  return `
    <section class="ex-resume pr-resume" aria-labelledby="pr-resume-title">
      <div class="ex-resume-text">
        <p class="ex-resume-title" id="pr-resume-title">Félbehagyott kör</p>
        <p class="ex-resume-sub">${runName(p)} · ${where} · <span class="ex-nw">mentve ${savedWhen(run.savedAt)}</span></p>
      </div>
      <div class="ex-resume-actions">
        <button type="button" class="btn-quiet ex-resume-go" onclick="resumePracticeRun()">Folytatom</button>
        <button type="button" class="btn-quiet" onclick="discardPracticeRun()">Elvetem</button>
      </div>
    </section>`;
}

function renderPracticeResume() {
  const slot = document.getElementById('practice-resume');
  if (!slot) return;
  slot.innerHTML = currentMode === 'kana' || currentMode === 'reading' ? '' : practiceResumeHtml(); // V13.176: olvasásnál sincs
}

// Háttérbe tételkor és bezáráskor (a kör közben vagy a kör végén) automatikus mentés
function autoSavePractice() {
  const screen = document.body && document.body.dataset.screen;
  if (screen === 'practice' || screen === 'roundend') savePracticeProgress();
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoSavePractice(); });
  window.addEventListener('pagehide', autoSavePractice);
}

export {
  autoSavePractice, clearPracticeRun, closePausedRun, discardPracticeRun, loadPracticeRun, parseHuDateTime,
  practiceResumeHtml, renderPracticeResume, resumePracticeRun, savePracticeProgress, savePracticeRun, setLessonTestRunCheck
};
