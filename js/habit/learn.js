// LexiLearn – habit/learn.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { todayKey } from '../core/dates.js';
import { kanjiLinksHtml, wordWriting } from '../features/kanji-links.js';
import { appData, currentMode, isCharMode, srcLang, state, unitOf } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { az, escHtml, shuffle } from '../core/util.js';
import { calcStreak } from '../features/streak.js';
import { LEARN_BATCH_SIZE, getDailyGoal, getNewWordPool, getTodayWords, logActivity, markWordIntroduced } from './goal.js';
import { dueForecast } from '../srs/schedule.js';
import { crossedMilestones, isLearnedWord } from '../goal/jlpt.js';
import { completedLessons, coverageOf, kanjiUnlockStatus } from '../goal/radical-path.js';
import { mountStrokes, playStrokes, stopStrokes, strokeFigureHtml } from '../features/strokes.js';
import { japaneseBackLine } from '../core/util.js';
import { counterTagHtml } from '../core/counters.js';
import { infoButtonHtml, isWordInfoOpen, watchLineHtml } from '../features/word-info.js';
import { renderHome } from './home.js';
import { getExampleSentence, showQuestion, updatePracticeTop } from '../practice/engine.js';
import { closePausedRun } from '../practice/resume.js';
import { speakWord } from '../practice/tts.js';
import { spanishBackHtml } from '../spanish/cards.js';
import { launchConfetti } from '../ui/confetti.js';
import { showScreen } from '../ui/screens.js';
import { mountRomajiPeek, romajiPeekHtml } from '../ui/romaji-peek.js';
import { attachSwipe, flyOut } from '../ui/swipe.js';
import { showToast } from '../ui/toast.js';

/* ── ÚJ SZAVAK TANULÁSA (húzható kártyák) ─────────────── */
let _learnFlipped = false;

function startLearnSession() {
  const remaining = getDailyGoal() - getTodayWords().length;
  if (remaining <= 0) { renderHome(); return; }
  const batch = getNewWordPool().slice(0, Math.min(remaining, LEARN_BATCH_SIZE));
  if (batch.length === 0) { showToast('Nincs több új szó ebben a válogatásban.'); renderHome(); return; }

  const ids = batch.map(w => w.id);
  state.practice = {
    type: 'learn', origin: 'home',
    queue: [...ids], batchIds: ids, learnedIds: [], againIds: [],
    roundNumber: 1, roundWords: [], currentIdx: 0, errorList: [],
    roundCorrect: 0, roundWrong: 0, roundStartTime: Date.now(),
    sessionStartTime: Date.now(), sessionCorrect: 0, sessionWrong: 0,
    ...progressBaseline()
  };
  showScreen('practice');
  showLearnCard();
}

// A kezdeti állapot a tanulás / ismétlés végi jelzésekhez (mérföldkő, kész útvonal-lecke, megnyílt kandzsik).
// V13.27: megtanulttá az ismétlés tesz, ezért a mérföldkő jellemzően ott következik be.
function progressBaseline() {
  return {
    jlptBefore: jlptLearnedCount(),
    lessonsBefore: currentMode === 'radicals' ? completedLessons(state.words) : null,
    kanjiReadyBefore: currentMode === 'radicals' ? readyKanjiChars() : null
  };
}

// V13.6: a JLPT sávba számító (N5-N3) megtanult szavak száma a mostani módban
function jlptLearnedCount() {
  if (currentMode !== 'japanese' && currentMode !== 'kanji') return null; // a radikálok nem számítanak a JLPT-be
  return state.words.filter(w => ['N5', 'N4', 'N3'].includes(w.diff) && isLearnedWord(w)).length;
}

function milestoneNoteHtml(p) {
  if (Array.isArray(p.lessonsBefore)) return pathLessonNoteHtml(p);
  if (p.jlptBefore === null || p.jlptBefore === undefined) return '';
  const kind = currentMode === 'kanji' ? 'kanji' : 'words';
  const crossed = crossedMilestones(kind, p.jlptBefore, jlptLearnedCount());
  if (!crossed.length) return '';
  const m = crossed[crossed.length - 1];
  const unit = kind === 'kanji' ? 'kandzsi' : 'szó';
  return `<button class="learn-milestone" onclick="showGoalScreen()">Mérföldkő: ${m.n.toLocaleString('hu-HU')} ${unit}${m.levelEnd ? ` · ${m.level} szint` : ''}</button>`;
}

// V13.26: a radikálokból kész, még nem megtanult N5–N3 kandzsik
const readyKanjiChars = () => kanjiUnlockStatus(appData.radicals.words || [], appData.kanji.words || []).ready.map(w => w.en);
const UNLOCK_SHOWN = 6;

// V13.24: ha a tanulással egy Radikál-útvonal lecke teljessé vált, egy csendes sor jelzi a mostani lefedettséggel.
// V13.26: ha új kandzsik váltak taníthatóvá (minden radikáljukat tudod), azokat is; koppintásra a Kandzsi mód jön.
function pathLessonNoteHtml(p) {
  const before = new Set(p.lessonsBefore);
  const done = completedLessons(state.words).filter(n => !before.has(n));
  let html = '';
  if (done.length) {
    const known = new Set(state.words.filter(isLearnedWord).map(w => w.en));
    const text = Math.floor(coverageOf(known).text * 100);
    html += `<button class="learn-milestone" onclick="showGoalScreen()">Kész ${az(done.at(-1))} ${done.at(-1)}. lecke · a szövegek kandzsijainak ${text}%-a lefedve</button>`;
  }
  if (Array.isArray(p.kanjiReadyBefore)) {
    const was = new Set(p.kanjiReadyBefore);
    const fresh = readyKanjiChars().filter(k => !was.has(k));
    if (fresh.length) {
      const more = fresh.length > UNLOCK_SHOWN ? ` +${fresh.length - UNLOCK_SHOWN}` : '';
      html += `<button class="learn-milestone learn-unlock" onclick="setMode('kanji')" aria-label="${fresh.length} új kandzsi tanulható: minden radikáljukat tudod. Megnyitja a Kandzsi módot.">Új kandzsik: <span lang="ja">${escHtml(fresh.slice(0, UNLOCK_SHOWN).join(' '))}</span>${more}</button>`;
    }
  }
  return html;
}

function showLearnCard() {
  const p = state.practice;
  updatePracticeTop('Új szavak', p.learnedIds.length, p.batchIds.length);
  if (p.queue.length === 0) { showLearnComplete(); return; }

  const word = state.words.find(w => w.id === p.queue[0]);
  if (!word) { p.queue.shift(); showLearnCard(); return; }
  _learnFlipped = false;

  const isKanji = isCharMode(); // V13.23: radikálnál is egy írásjegy
  const frontReading = currentMode === 'japanese' ? (word.romaji || '') : '';
  const backSrc = japaneseBackLine(word, currentMode, wordWriting(word));
  const links = kanjiLinksHtml(word, currentMode); // V13.18: kandzsi ↔ szó
  const strokes = isKanji ? strokeFigureHtml(word.en) : ''; // V13.9: vonássorrend a hátoldalon
  const kanjiReadings = isKanji
    ? `<div class="learn-readings">${currentMode === 'radicals' && word.romaji ? `${escHtml(word.romaji)} · ` : ''}On: ${escHtml(word.onyomi || '–')} · Kun: ${escHtml(word.kunyomi || '–')}</div>`
    : '';
  const example = getExampleSentence(word);
  const isAgain = p.againIds.includes(word.id);
  const left = p.queue.length - 1;

  const qArea = document.getElementById('question-area');
  if (!qArea) return;
  qArea.innerHTML = `
    <div class="learn-stage">
      <div class="learn-card" id="learn-card" role="button" tabindex="0" aria-label="Kártya: ${escHtml(word.en)}. Koppints a jelentésért.">
        <div class="learn-card-inner">
          <div class="learn-face learn-front">
            <span class="learn-pill ${isAgain ? 'is-again' : ''}">${isAgain ? 'Újra' : (isKanji ? 'Új kanji' : 'Új szó')}</span>
            <div class="learn-word ${isKanji ? 'learn-word-kanji' : ''}"${srcLang()}>${escHtml(word.en)}</div>
            ${frontReading ? romajiPeekHtml(frontReading) : ''}
            ${counterTagHtml(word)}
            <div class="learn-tap-hint">Koppints a jelentésért</div>
          </div>
          <div class="learn-face learn-back${strokes ? ' has-strokes' : ''}">
            ${infoButtonHtml(word)}
            ${strokes || `<div class="learn-back-src"${srcLang()}>${escHtml(backSrc)}</div>`}
            <div class="learn-meaning">${escHtml(word.hu)}</div>
            ${currentMode === 'spanish' ? spanishBackHtml(word) : ''}
            ${counterTagHtml(word)}
            ${watchLineHtml(word)}
            ${kanjiReadings}
            ${links}
            ${example.html ? `
              <div class="learn-example">
                <div class="learn-example-src">${example.html}</div>
                ${example.hu && example.hu !== word.hu ? `<div class="learn-example-hu">${escHtml(example.hu)}</div>` : ''}
              </div>` : ''}
          </div>
        </div>
        <div class="swipe-stamp swipe-stamp-yes" aria-hidden="true">Tudom</div>
        <div class="swipe-stamp swipe-stamp-no" aria-hidden="true">Még nem</div>
      </div>

      <div class="learn-controls">
        <button class="swipe-btn swipe-btn-no" onclick="learnSwipe('left')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Még nem
        </button>
        <button class="swipe-speak" onclick="speakLearnWord()" aria-label="Kiejtés">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
        </button>
        <button class="swipe-btn swipe-btn-yes" onclick="learnSwipe('right')">
          Tudom
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
      </div>
      <p class="learn-left">${left > 0 ? `Még ${left} kártya` : 'Utolsó kártya'} · jobbra, ha megy, balra, ha még nem</p>
    </div>`;

  const card = document.getElementById('learn-card');
  if (strokes) mountStrokes(card);
  mountRomajiPeek(card); // V13.143: a romaji itt is a szem gomb mögött
  attachSwipe(card, {
    onTap: flipLearnCard,
    onSwipe: dir => { learnSwipe(dir); return true; }
  });
  setTimeout(() => speakWord(word.en, false), 250);
}

function speakLearnWord() {
  const p = state.practice;
  const word = p && p.queue ? state.words.find(w => w.id === p.queue[0]) : null;
  if (word) speakWord(word.en, false);
}

function flipLearnCard() {
  const card = document.getElementById('learn-card');
  if (!card || card.dataset.swipeLocked) return;
  _learnFlipped = !_learnFlipped;
  card.classList.toggle('flipped', _learnFlipped);
  if (_learnFlipped) playStrokes(card); else stopStrokes(card);
}

function learnSwipe(dir) {
  const p = state.practice;
  if (!p || p.type !== 'learn' || p.queue.length === 0) return;
  const card = document.getElementById('learn-card');
  if (!card || card.dataset.swipeLocked) return;
  // V13.178: a döntés a koppintáskor mentődik, nem a kirepülés után (azonnali bezárás)
  recordLearnCard(dir === 'right');
  flyOut(card, dir, () => { if (state.practice === p) showLearnCard(); });
}

function resolveLearnCard(known) {
  recordLearnCard(known);
  showLearnCard();
}

function recordLearnCard(known) {
  const p = state.practice;
  const id = p.queue.shift();
  const word = state.words.find(w => w.id === id);
  logActivity({ known });
  if (word) {
    if (known) {
      // V13.97: a "Tudom" csak elkezdi a szót (Tanulás alatt), ismétlőkártyát nem ad. Megtanult akkor lesz,
      // ha gyakorlásban ötször egymás után eltalálod; a kártyát is az ötödik találat adja.
      markWordIntroduced(word);
      p.learnedIds.push(id);
    } else {
      // "Még nem megy": vissza a sor végére, amíg egyszer jobbra nem húzod
      p.queue.push(id);
      if (!p.againIds.includes(id)) p.againIds.push(id);
    }
  }
}

function showLearnComplete() {
  const p = state.practice;
  const goal = getDailyGoal();
  const learnedToday = getTodayWords().length;
  const goalReached = learnedToday >= goal;
  const remaining = Math.max(0, goal - learnedToday);
  const nextBatch = goalReached ? 0 : Math.min(remaining, LEARN_BATCH_SIZE, getNewWordPool().length);
  const pct = Math.min(1, learnedToday / goal);
  const streak = calcStreak();
  const dueCount = dueForecast(state.words).due;

  const chips = p.learnedIds.map(id => {
    const w = state.words.find(x => x.id === id);
    return w ? `<span class="word-chip"${srcLang()}>${escHtml(w.en)} <span${srcLang() && ' lang="hu"'}>${escHtml(w.hu)}</span></span>` : '';
  }).join('');

  const qArea = document.getElementById('question-area');
  if (!qArea) return;
  qArea.innerHTML = `
    <div class="learn-done">
      <div class="learn-done-badge" aria-hidden="true">✓</div>
      <h2 class="learn-done-title">${p.learnedIds.length} új ${unitOf()} elkezdve</h2>
      <p class="learn-done-sub">${goalReached
        ? 'A napi limit teljesítve. Az új szavak holnap folytatódnak; addig gyakorold a maiakat.'
        : `Napi penzum: ${learnedToday}/${goal}. Még ${remaining} van hátra.`}</p>
      <p class="review-summary">${p.learnedIds.length === 1
        ? 'Tanulás alatt van. Ha gyakorlásban ötször egymás után eltalálod, megtanultnak számít, és csak utána kerül az ismétlésbe.'
        : 'Tanulás alatt vannak. Ha gyakorlásban ötször egymás után eltalálod őket, megtanultnak számítanak, és csak utána kerülnek az ismétlésbe.'}</p>
      <div class="learn-done-meter">
        <div class="goal-bar ${goalReached ? 'is-done' : ''}" style="--p:${pct}"><div class="goal-bar-fill"></div></div>
        <span class="learn-done-streak">Konzisztencia: ${streak} nap</span>
      </div>
      ${milestoneNoteHtml(p)}
      <div class="learn-done-words">${chips}</div>
      <div class="learn-done-actions">
        ${nextBatch > 0 ? `<button class="cta-learn cta-compact" onclick="startLearnSession()"><span class="cta-main">Még ${nextBatch} új ${unitOf()}</span></button>`
          : dueCount > 0 ? `<button class="cta-learn cta-compact" onclick="startReviewSession()"><span class="cta-main">Ismétlés · ${dueCount} esedékes</span></button>` : ''}
        <button class="btn-quiet" onclick="startTodayReview()">Gyors kvíz a mai szavakból</button>
        <button class="btn-quiet" onclick="showScreen('home')">Vissza a kezdőlapra</button>
      </div>
    </div>`;

  // Napi cél elérése: egyszer ünneplünk naponta (módonként)
  if (goalReached && state.globalStats.goalCelebrated !== todayKey()) {
    state.globalStats.goalCelebrated = todayKey();
    saveStats();
    launchConfetti();
  }
}

// Billentyűzet a tanuló kártyákhoz: ← még nem, → tudom, Szóköz/Enter fordít
document.addEventListener('keydown', e => {
  const p = state.practice;
  if (!p || p.type !== 'learn' || document.body.dataset.screen !== 'practice' || p.queue.length === 0) return;
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  if (isWordInfoOpen()) return; // V13.33: nyitott szómagyarázat alatt a kártya nem mozdul
  if (e.key === 'ArrowRight') { e.preventDefault(); learnSwipe('right'); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); learnSwipe('left'); }
  else if ((e.key === ' ' || e.key === 'Enter') && !(e.target.closest && e.target.closest('button'))) {
    e.preventDefault();
    flipLearnCard();
  }
});

/* ── MAI SZAVAK GYORS ISMÉTLÉSE ───────────────────────── */
function startTodayReview() {
  const words = getTodayWords();
  if (words.length === 0) { showToast('Ma még nem tanultál új szót.'); return; }
  const ids = shuffle(words).map(w => w.id);
  closePausedRun(); // V13.170: új kör indul, a mód félbehagyott köre az előzmények közé kerül
  state.practice = {
    type: 'quickQuiz', direction: 'en-hu', origin: 'home',
    roundNumber: 1, roundWords: ids, uniqueCount: ids.length, currentIdx: 0, errorList: [],
    roundCorrect: 0, roundWrong: 0, roundStartTime: Date.now(),
    sessionStartTime: Date.now(), sessionCorrect: 0, sessionWrong: 0,
    currentSentenceObj: null, _combo: 0
  };
  showScreen('practice');
  showQuestion();
}

export { _learnFlipped, flipLearnCard, learnSwipe, milestoneNoteHtml, progressBaseline, resolveLearnCard, showLearnCard, showLearnComplete, speakLearnWord, startLearnSession, startTodayReview };
