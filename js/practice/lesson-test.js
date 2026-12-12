// LexiLearn – practice/lesson-test.js (V13.35, V13.124)
// Lecke-zárás japán módban: egy Dekiru-lecke szavai egyszer, vegyes kérdésekkel (jelentés, magyarból
// választva, gépelve, hallás után). A végén látszik, melyik szó nem ül még, és milyen kérdésnél bukott el.
// Az első kör eredménye leckénként mentődik (globalStats.lessonTests, a statisztikával együtt szinkronizál);
// 90%-tól a lecke lezárt.
// V13.124: zárni csak olyan leckét lehet, aminek minden szava megtanult, és a zárás csak mér: a válaszok
// nem változtatják a szavak tanulási adatait (ezt a gyakorlómotor recordAnswer-e intézi). A hallásos
// kérdések kikapcsolhatók, és a mentett eredmény a próbálkozásokat és a legutóbb elrontott szavakat is tartja.
import { fmtDay, todayKey } from '../core/dates.js';
import { currentMode, state, unitOf } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml, shuffle } from '../core/util.js';
import { isLearnedWord, isStartedWord } from '../goal/jlpt.js';
import { wordLessons } from '../library/filters.js';
import { closeLibraryOverlays } from '../library/menus.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { showQuestion } from './engine.js';
import { closePausedRun } from './resume.js';
import { grammarRowHtml } from '../features/grammar.js';
import { registerLessonWordsLine } from '../features/lesson-status.js';
import { grantRestore } from '../features/streak.js';
import { moduleCardHtml } from '../ui/module-card.js';

const PASS_PCT = 90;
const HISTORY_MAX = 12;

// Kérdésfajták: a gyakorlómotor meglévő típusai, szavanként más iránnyal
const KINDS = {
  meaning: { type: 'classic',   direction: 'en-hu', label: 'jelentés' },
  reverse: { type: 'classic',   direction: 'hu-en', label: 'magyarból' },
  typed:   { type: 'hardcore',  direction: 'hu-en', label: 'gépelés' },
  listen:  { type: 'listening', direction: 'en-hu', label: 'hallás' }
};
const ROTATION = ['meaning', 'reverse', 'typed', 'listen'];

const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';

// A toldalék (~さい) és a több alakú szó (なに/なん) gépelve és hallásból nem kérdezhető egyértelműen
const isAffix = w => /^[~〜]|[~〜]$/.test(w.en);
const hasVariants = w => /[/／]/.test(w.en);

function kindFor(word, wanted) {
  if (wanted === 'typed' && (isAffix(word) || hasVariants(word))) return 'reverse';
  if (wanted === 'listen' && (isAffix(word) || hasVariants(word))) return 'meaning';
  return wanted;
}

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
  return (state.globalStats.lessonTests || {})[String(lesson)] || null;
}

const isLessonClosed = lesson => (lessonTestResult(lesson)?.best || 0) >= PASS_PCT;

// Kezdőlap: a legelső zárható, még le nem zárt lecke (a Lecke-zárások képernyőn bármelyik)
function suggestedLessonTest() {
  if (!hasLessonTest()) return null;
  return lessonNumbers().find(n => !isLessonClosed(n) && lessonReadiness(n).ready) ?? null;
}

// A hallásos kérdések a zárásban (alapból be; módonként a gyakorlás beállításai közt mentődik)
const lessonTestListen = () => state.practiceOptions?.lessonTestListen !== false;
function setLessonTestListen(on) {
  state.practiceOptions = { ...(state.practiceOptions || {}), lessonTestListen: !!on };
  saveSettings();
}

// A lecke zárási állapota egy sorban (a Gyakorlás fül és a Kezdőlap sora, a Lecke-zárások listája)
function lessonStateLine(lesson) {
  const r = lessonTestResult(lesson);
  const rd = lessonReadiness(lesson);
  const unit = unitOf();
  if (r && r.best >= PASS_PCT) return `Lezárva · legjobb ${r.best}% · utoljára ${fmtDay(r.date)}`;
  if (!rd.ready) return `${rd.learned} / ${rd.total} ${unit} megtanult · a záráshoz mind kell`;
  if (r) return `Legutóbb ${r.pct}%, ${fmtDay(r.date)} · ${PASS_PCT}% kell a záráshoz`;
  return `Zárható · ${rd.total} ${unit} egyszer, vegyes kérdésekkel`;
}

// V13.173: a lecke állapota blokkban egy tájékoztató sor (a Lecke-zárás külön funkció marad, a lecke állapotához nem
// kell): csak japán módban, a Dekiru-leckéknél, ha a leckének vannak szavai
function lessonWordsLine(key) {
  if (!hasLessonTest() || !Number.isInteger(key) || key < 1) return null;
  const rd = lessonReadiness(key);
  if (!rd.total) return null;
  const r = lessonTestResult(key);
  const close = isLessonClosed(key) ? `lezárva, ${r.best}%` : rd.ready ? 'zárható' : 'még nem zárható';
  return { text: `A lecke szavai: ${rd.learned} / ${rd.total} megtanult · Lecke-zárás: ${close}`, lesson: key };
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
  const closed = lessons.filter(isLessonClosed).length;
  const ready = lessons.filter(n => !isLessonClosed(n) && lessonReadiness(n).ready).length;
  return { lessons: lessons.length, closed, ready };
}

function overviewRowHtml() {
  const s = lessonTestSummary();
  const sub = s.ready ? `${s.closed} lezárva · ${s.ready} zárható most` : `${s.closed} / ${s.lessons} lecke lezárva`;
  return `
    <button class="lesson-hard-btn lesson-test-btn" onclick="openLessonTests()">
      <span class="lesson-hard-main">Lecke-zárások</span>
      <span class="lesson-hard-sub">${escHtml(sub)}</span>
      ${CHEVRON}
    </button>`;
}

// V13.154: kártyaként a Modulok között (V13.155 óta a Modulok fülön; a Statisztikában sor marad)
function lessonTestsCardHtml() {
  if (!hasLessonTest()) return '';
  const s = lessonTestSummary();
  return moduleCardHtml({
    cls: 'lesson-tests-card', onclick: 'openLessonTests()', icon: '試', tone: 'amber', phase: 'Számonkérés', title: 'Lecke-zárások',
    desc: 'Ha egy lecke minden szava megtanult, vegyes körrel lezárod.',
    meta: s.ready ? `${s.closed} lezárva · ${s.ready} zárható most` : `${s.closed} / ${s.lessons} lecke lezárva`
  });
}

// Kezdőlap: a leckekártya alatt
function lessonTestHomeRowHtml() {
  const lesson = suggestedLessonTest();
  return lesson ? testRowHtml(lesson) : '';
}

// A Lecke-zárások belépője (Gyakorlás fül, Statisztika Dekiru-fül); japán módon kívül üres
const lessonTestsEntryHtml = () => (hasLessonTest() ? overviewRowHtml() : '');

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

function startLessonTest(lesson, opts = {}) {
  const rd = lessonReadiness(lesson);
  const unit = unitOf();
  if (rd.total === 0) { showToast('Ebben a leckében nincs szó.'); return false; }
  if (!rd.ready) {
    showToast(`A zárás akkor indul, ha a lecke minden szava megtanult. Még ${rd.missing.length} ${unit} hiányzik.`);
    return false;
  }
  const listen = opts.listen ?? lessonTestListen();
  const rotation = listen ? ROTATION : ROTATION.filter(k => k !== 'listen');
  const words = shuffle(lessonTestWords(lesson));
  const screen = document.body.dataset.screen;
  const origin = opts.origin || (screen === 'home' || screen === 'lessons' ? screen : 'dashboard');
  const offset = Math.floor(Math.random() * rotation.length);
  const mix = Object.fromEntries(words.map((w, i) => [w.id, kindFor(w, rotation[(offset + i) % rotation.length])]));
  closeLibraryOverlays();
  closePausedRun(); // V13.170: új kör indul, a mód félbehagyott köre az előzmények közé kerül
  state.practice = {
    type: 'classic', lessonTest: Number(lesson), mix, origin, listen,
    roundNumber: 1, roundWords: words.map(w => w.id), currentIdx: 0, errorList: [], roundCorrect: 0, roundWrong: 0,
    roundStartTime: Date.now(), sessionStartTime: Date.now(), sessionCorrect: 0, sessionWrong: 0,
    currentSentenceObj: null, _combo: 0, flashcardHistory: []
  };
  showScreen('practice');
  showQuestion();
  return true;
}

// A gyakorlómotor minden kérdés előtt hívja: a szóhoz sorsolt típus és irány
function applyLessonTestKind(p, word) {
  const kind = p && p.mix && KINDS[p.mix[word.id]];
  if (!kind) return;
  p.type = kind.type;
  p.direction = kind.direction;
}

const lessonTestBadge = p => (p.roundNumber === 1 ? `${p.lessonTest}. lecke zárása` : `${p.roundNumber}. kör · hibásak`);

// Az első kör eredményének mentése. A V13.124 előtti bejegyzésnek nincs előzménye: az egyetlen ismert
// próbálkozás lesz az első eleme.
function saveLessonTestResult(p, pct) {
  const all = state.globalStats.lessonTests || (state.globalStats.lessonTests = {});
  const key = String(p.lessonTest);
  const prev = all[key];
  const history = prev ? (prev.history || [{ date: prev.date, pct: prev.pct, total: prev.total }]) : [];
  const entry = { date: todayKey(), pct, total: p.roundWords.length, listen: p.listen !== false };
  all[key] = {
    date: entry.date, pct, total: entry.total, best: Math.max(pct, prev?.best || 0),
    attempts: (prev ? (prev.attempts || 1) : 0) + 1,
    history: [...history, entry].slice(-HISTORY_MAX),
    missed: p.errorList.map(id => ({ id, kind: p.mix[id] || null }))
  };
  return prev;
}

// A kör vége képernyő: az első kör eredménye mentődik, a hibás szavak mellett a kérdésfajta
function finishLessonTestRound(p, pct) {
  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const lesson = p.lessonTest;
  const first = p.roundNumber === 1;
  let earned = 0; // V13.101: a lecke első lezárásáért egy konzisztencia-visszaállítás jár
  if (first && !p.resultSaved) {
    const prev = saveLessonTestResult(p, pct);
    if (pct >= PASS_PCT && !(prev && prev.best >= PASS_PCT)) earned = grantRestore();
    p.resultSaved = true;
    saveStats();
  }

  if (first) {
    setEl('re-title', pct >= PASS_PCT ? `${lesson}. lecke lezárva` : `${lesson}. lecke zárása`);
    setEl('re-subtitle', pct >= PASS_PCT
      ? (p.errorList.length ? 'A lecke szavai ülnek. A lenti néhányat még érdemes átvenni.' : 'A lecke minden szava ül.')
        + (earned ? ` A lezárásért kaptál egy konzisztencia-visszaállítást (most ${earned} van).` : '')
      : pct >= 70 ? `Majdnem kész, a záráshoz ${PASS_PCT}% kell. A lenti szavakat érdemes még átvenni.`
        : 'Ezt a leckét érdemes még gyakorolni, mielőtt újra nekifutsz.');
  } else {
    setEl('re-title', p.errorList.length ? `${p.roundNumber}. kör vége` : 'A hibásak is mennek');
  }
  setEl('err-title', first ? 'Még nem ül' : 'Következő körbe kerül');

  const list = document.getElementById('error-list-items');
  if (list) {
    list.innerHTML = p.errorList.map(id => {
      const w = state.words.find(x => x.id === id);
      const kind = KINDS[p.mix[id]];
      return w ? `<li class="re-err"><span class="re-err-word">${escHtml(w.en)}${kind ? `<span class="re-err-kind">${kind.label}</span>` : ''}</span><span class="re-err-meaning">${escHtml(w.hu)}</span></li>` : '';
    }).join('');
  }

  const actions = document.getElementById('re-actions');
  if (actions && p.errorList.length) {
    actions.innerHTML = `<button class="cta-learn cta-compact" id="re-next-btn" onclick="startNextRound()"><span class="cta-main" id="re-next-label">Hibásak még egyszer · ${p.errorList.length} ${unitOf()}</span></button>
      <button class="btn-quiet" onclick="finishSession()">Befejezés</button>`;
  }
}

export {
  KINDS as LESSON_TEST_KINDS, PASS_PCT, applyLessonTestKind, finishLessonTestRound, isLessonClosed, lessonNumbers,
  lessonReadiness, lessonStateLine, lessonTestBadge, lessonTestHomeRowHtml, lessonTestsCardHtml, lessonTestsEntryHtml, lessonTestListen, lessonTestResult,
  lessonTestSummary, lessonTestWords, renderLessonTools, setLessonTestListen, startLessonTest, suggestedLessonTest
};
