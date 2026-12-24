// LexiLearn – practice/engine.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { JAPANESE_SENTENCES, english_sentences2 } from '../core/data.js';
import { todayKey } from '../core/dates.js';
import { hasText } from '../core/merge.js';
import { byLang, modeInfo } from '../core/modes.js';
import { currentMode, diffOrder, isCharMode, langOf, srcLang, state, unitOf } from '../core/state.js';
import { saveStats, saveWords } from '../core/storage.js';
import { escHtml, escRegex, jsArg, jsStr, optionAttrs, shuffle } from '../core/util.js';
import { checkDailyReset, renderDailyQuests, updateQuestProgress } from '../features/quests.js';
import { getPracticeOptions, practiceTypesFor } from '../library/dock.js';
import { statusFilter } from '../library/filters.js';
import { sortName } from '../library/list.js';
import { UI_ICONS, closeLibraryOverlays } from '../library/menus.js';
import { hasLessonFocus, lessonFocusTitle } from '../features/bookmarks.js';
import { markPracticeLearned } from '../goal/jlpt.js';
import { initFlashcard3DSwipe, resetFlashcardState } from './flashcard.js';
import { hasStrokeData } from '../features/strokes.js';
import { logActivity } from '../habit/goal.js';
import { _currentTTSAudio, setTtsOnEnd, speakWord } from './tts.js';
import { initWriting, isWritingCorrect, resetWritingOutline, writingHtml } from './writing.js';
import { buildableSentences, initSentenceBuild, sentenceBuildHtml, sentenceDb } from './sentence-build.js';
import { clearPracticeRun, closePausedRun, savePracticeProgress } from './resume.js';
import { hasKatakana, romajiToHiragana, toKatakana } from '../core/romaji.js';
import { checkJapanese, checkMeaning } from '../core/answer.js';
import { counterTagHtml } from '../core/counters.js';
import { fillMissNote, infoButtonHtml } from '../features/word-info.js';
import { applyLessonTestKind, finishLessonTestRound, lessonTestBadge, lessonTestSavedText, recordLessonTestAnswer } from './lesson-test.js';
import { wordWriting } from '../features/kanji-links.js';
import { letterKeysHtml, spanishExample, spanishVerdictHtml } from '../spanish/cards.js';
import { checkSpanishMeaning, checkSpanishWord, sameAnswer } from '../spanish/words.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { GOOD, EASY, HARD } from '../srs/fsrs.js';
import { fmtInterval, newCardPreview, practiceLapse, rescheduleNewCard } from '../srs/schedule.js';

/* ══════════════════════════════════════════════════════
   PRACTICE LOGIC (V6.7: SZEM IKON + MONDAT MOTOR)
══════════════════════════════════════════════════════ */
let eyeState = 0; 

// V13.19: ha a válasz épp megtanulttá tette a szót, a kártya egy kicsit tovább marad (látszódjon a jelvény)
const LEARNED_HOLD_MS = 1000;
let _learnedHold = false;
const learnedHold = () => (_learnedHold ? LEARNED_HOLD_MS : 0);

// Önellenőrző / szórend-gyakorló módok: a szó statisztikáját és a pontosságot nem érintik
const UNSCORED_TYPES = ['flashcard3d', 'sentenceBuild'];

// Az ötödik helyes szabad gyakorlóválasznál a szó belép a JLPT-haladásba.
// V13.27: most kap egy új ismétlőkártyát Jó értékeléssel, így akkor is visszajön, ha kilépsz a körből;
// a kör végén Nehéz / Jó / Könnyű gombbal átállítható. V13.30: a napi tanulásból még Tanulás alatt álló
// szónál is (a "Tudom" kártyáját felváltja), csak a kézzel szüneteltetett kártyához nem nyúl.
// Ha a „Még nem tanult” vagy „Tanulás alatt” szűrővel jelölted ki a szavakat, a megtanult szó kikerül a
// kijelölésből is (a listából már eltűnik), így a dokk számlálója vele együtt csökken.
// V13.19: a kártyán azonnal jelezzük, és a gyakorlás végén (meg az előzményekben) felsoroljuk.
function registerPracticeMastery(word, isCorrect) {
  if (!isCorrect || !markPracticeLearned(word)) return;
  if (['new', 'learning'].includes(statusFilter())) state.selectedIds.delete(word.id);
  const p = state.practice;
  const ratable = !word.stats.srsSuspended;
  if (ratable) rescheduleNewCard(word, GOOD);
  if (p) {
    if (!p.learnedNow) p.learnedNow = [];
    if (!p.learnedNow.includes(word.id)) p.learnedNow.push(word.id);
    if (ratable) {
      if (!p.ratableIds) p.ratableIds = [];
      if (!p.ratableIds.includes(word.id)) p.ratableIds.push(word.id);
    }
  }
  _learnedHold = true;
  showLearnedBadge();
}

// V13.124: egy pontozott válasz könyvelése. A kör számlálói és a napi napló mindig változnak; a szó tanulási
// adatai (egymás utáni találatok, megtanulás, ismétlési beosztás) és a napi feladatok csak sima gyakorlásban.
// A Lecke-zárás mérés, nem tanulás: közben egyetlen szó sem lesz megtanult, és a hibás sem kerül vissza holnapra.
// V13.175: a zárás válasza a mentés (logActivity) előtt a lecke tartós folyamatába kerül.
function recordAnswer(p, word, isCorrect) {
  p.answeredAt = p.currentIdx; // V13.170: félbehagyáskor a folytatás a következő kérdésnél indul
  if (isCorrect) { p.roundCorrect++; p.sessionCorrect++; }
  else { p.roundWrong++; p.sessionWrong++; if (!p.errorList.includes(word.id)) p.errorList.push(word.id); }
  if (p.lessonTest) { recordLessonTestAnswer(p, word, isCorrect); logActivity({ correct: !!isCorrect }); return; }
  if (isCorrect) { word.stats.streak++; word.stats.totalCorrect++; }
  else { word.stats.streak = 0; word.stats.totalWrong++; }
  word.stats.lastAttempt = Date.now();
  registerPracticeMastery(word, isCorrect);
  if (!isCorrect) practiceLapse(word); // V13.5: a hibás szó holnap visszajön ismétlésre
  updateQuestProgress('wordAnswered', { word, isCorrect });
}

function showLearnedBadge() {
  const card = document.getElementById('q-card');
  if (!card || card.querySelector('.learned-badge')) return;
  card.insertAdjacentHTML('beforeend', `
    <div class="learned-badge" role="status">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
      Megtanult szó
    </div>`);
}

// V13.27: a most megtanult, új kártyás szó első ismétlési köze. Alapból Jó, az Újra itt értelmetlen
// (öt találat után jön), ezért csak három gomb van.
const LEARNED_RATINGS = [[HARD, 'Nehéz'], [GOOD, 'Jó'], [EASY, 'Könnyű']];

function learnedRatingHtml(w, chosen) {
  const preview = newCardPreview();
  return `<div class="re-rate" role="group" aria-label="${escHtml(w.en)}: mikor kérdezzem vissza?">${LEARNED_RATINGS.map(([rating, label]) => `
    <button class="rate-btn re-rate-btn" data-word="${escHtml(w.id)}" data-rating="${rating}" aria-pressed="${rating === chosen}" onclick="setLearnedRating(${jsArg(w.id)}, ${rating})">
      <span class="rate-label">${label}</span><span class="rate-when">${fmtInterval(preview[rating].days)}</span>
    </button>`).join('')}</div>`;
}

// A kör végén: a gyakorlásban (minden eddigi körében) megtanult szavak, egymás után beúszva
function renderLearnedNow(p) {
  const sec = document.getElementById('learned-section');
  const list = document.getElementById('learned-list-items');
  const ids = p.learnedNow || [];
  const ratable = p.ratableIds || [];
  if (sec) sec.hidden = ids.length === 0;
  if (!list || ids.length === 0) return;
  const unit = unitOf();
  const title = document.getElementById('learned-title');
  if (title) title.textContent = `${ids.length} új megtanult ${unit}`;
  const sub = document.getElementById('learned-sub');
  if (sub) sub.textContent = ratable.length
    ? `Mikor kérdezzem vissza? Ha nem választasz, ${fmtInterval(newCardPreview()[GOOD].days).replace(' n', ' nap')} múlva jön.`
    : `Bekerültek a megtanultak közé${langOf() === 'spanish' ? '' : ' és a JLPT-haladásba'}.`;
  list.innerHTML = ids.map((id, i) => {
    const w = state.words.find(x => x.id === id);
    if (!w) return '';
    const rate = ratable.includes(id) ? learnedRatingHtml(w, (p.learnedRatings || {})[id] || GOOD) : '';
    return `<li class="re-err re-learned-item${rate ? ' has-rate' : ''}" style="--i:${i}">
      <span class="re-learned-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
      <span class="re-err-word"${srcLang()}>${escHtml(w.en)}</span><span class="re-err-meaning">${escHtml(w.hu)}</span>${rate}</li>`;
  }).join('');
}

// Az értékelés azonnal érvényes; a gombok helyben váltanak, hogy a lista ne ússzon be újra
function setLearnedRating(id, rating) {
  const p = state.practice;
  const word = state.words.find(w => w.id === id);
  if (!p || !word || !(p.ratableIds || []).includes(id)) return;
  rescheduleNewCard(word, rating);
  if (!p.learnedRatings) p.learnedRatings = {};
  p.learnedRatings[id] = rating;
  saveWords();
  document.querySelectorAll('#learned-list-items .re-rate-btn').forEach(btn => {
    if (btn.dataset.word === String(id)) btn.setAttribute('aria-pressed', String(Number(btn.dataset.rating) === rating));
  });
}

function startPractice() {
  const selectedWords = state.words.filter(w => state.selectedIds.has(w.id) && hasText(w));
  if (selectedWords.length === 0) return;
  
  // V13.1: a beállítások a Gyakorlás dokkból (state.practiceOptions) jönnek
  closeLibraryOverlays();
  const o = getPracticeOptions();
  const qCount = o.count === 'all' ? selectedWords.length : Math.min(Number(o.count) || 20, selectedWords.length);
  const order = o.order || 'random';
  // Az írásgyakorlás csak kandzsi módban van (ott érhető el vonásadat), a hallás kandzsi módban nincs
  const type = practiceTypesFor(currentMode).some(t => t.value === o.type) ? o.type : 'classic';

  let orderedWords = [...selectedWords];

  if (type === 'writing') {
    orderedWords = orderedWords.filter(w => hasStrokeData(w.en));
    if (orderedWords.length === 0) {
      showToast('A kiválasztott kandzsikhoz nincs vonásadat.');
      return;
    }
    resetWritingOutline(); // minden gyakorlás emlékezetből indul; a körvonal menet közben kapcsolható be
  }

  if (type === 'sentenceFill') {
    // BUG #1 JAVÍTVA: Angol mód most már támogatott – english_sentences2-t használja
    const sentenceDB = sentenceDb(currentMode);

    orderedWords = orderedWords.filter(w =>
      sentenceDB && sentenceDB.some(s => s.baseWord === w.en)
    );

    if (orderedWords.length === 0) {
      showToast('A kiválasztott szavakhoz még nincs példamondat.');
      return;
    }
  }

  if (type === 'sentenceBuild') {
    orderedWords = orderedWords.filter(w => buildableSentences(w, currentMode).length > 0);
    if (orderedWords.length === 0) {
      showToast('A kiválasztott szavakhoz nincs kirakható példamondat.');
      return;
    }
  }

  if (order === 'random') orderedWords = shuffle(orderedWords);
  else if (order === 'az') orderedWords.sort((a,b) => sortName(a).localeCompare(sortName(b)));
  else if (order === 'za') orderedWords.sort((a,b) => sortName(b).localeCompare(sortName(a)));
  else if (order === 'diff-asc') orderedWords.sort((a,b) => diffOrder(a.diff) - diffOrder(b.diff));
  else if (order === 'diff-desc') orderedWords.sort((a,b) => diffOrder(b.diff) - diffOrder(a.diff));

  closePausedRun(); // V13.170: új kör indul, a mód félbehagyott köre az előzmények közé kerül
  state.practice = {
    roundNumber: 1, roundWords: orderedWords.slice(0, qCount).map(w => w.id),
    currentIdx: 0, errorList: [], roundCorrect: 0, roundWrong: 0,
    roundStartTime: Date.now(), sessionStartTime: Date.now(), sessionCorrect: 0, sessionWrong: 0,
    type: type, currentSentenceObj: null, _combo: 0,
    ...(type === 'listening' ? { direction: 'en-hu' } : {}), // hallásnál mindig hang → jelentés
    flashcardHistory: []  // V11: vissza gomb-hoz – csak flashcard3d módban használt
  };

  if (selectedWords.length > 0) {
    const freq = {}; selectedWords.flatMap(w => w.tags).forEach(t => freq[t] = (freq[t]||0)+1);
    if(Object.keys(freq).length > 0) state.globalStats.lastStudiedTopic = Object.entries(freq).sort((a,b)=>b[1]-a[1])[0][0];
  }
  showScreen('practice'); showQuestion();
}

/* ══════════════════════════════════════════════════════
   V9: OKOS HAMIS VÁLASZ GENERÁTOR (Smart Distractors)
   Prioritás: 1) Azonos témakör (tags) → 2) Azonos nehézség → 3) Véletlen
══════════════════════════════════════════════════════ */
function getSmartDistractors(targetWord, count, isEnHu, exclude = null) {
  const isSpanish = langOf() === 'spanish';
  const allWords = state.words.filter(w => w.id !== targetWord.id && hasText(w) && !(exclude && exclude(w)) && !(isSpanish && sameAnswer(targetWord, w)));
  const distractors = [];
  const usedIds = new Set();

  // 0. Spanyolnál előbb az azonos szófaj, azon belül a közös témakör: egy névelős főnév három számnév közt elárulná a választ
  if (isSpanish) {
    const near = w => w.topic === targetWord.topic;
    shuffle(allWords.filter(w => w.pos === targetWord.pos)).sort((a, b) => near(b) - near(a)).slice(0, count)
      .forEach(w => { distractors.push(isEnHu ? w.hu : w.en); usedIds.add(w.id); });
  }

  // 1. Elsődleges szűrés: azonos témakör/tag egyezés
  if (targetWord.tags && targetWord.tags.length > 0) {
    const targetTagsLower = targetWord.tags.map(t => t.toLowerCase());
    const sameTagPool = shuffle(allWords.filter(w =>
      w.tags && w.tags.some(t => targetTagsLower.includes(t.toLowerCase()))
    ));
    for (const w of sameTagPool) {
      if (distractors.length >= count) break;
      if (!usedIds.has(w.id)) {
        distractors.push(isEnHu ? w.hu : w.en);
        usedIds.add(w.id);
      }
    }
  }

  // 2. Másodlagos szűrés: azonos nehézségi szint (fallback)
  if (distractors.length < count) {
    const sameDiffPool = shuffle(allWords.filter(w => w.diff === targetWord.diff && !usedIds.has(w.id)));
    for (const w of sameDiffPool) {
      if (distractors.length >= count) break;
      distractors.push(isEnHu ? w.hu : w.en);
      usedIds.add(w.id);
    }
  }

  // 3. Végső védelem: teljesen véletlenszerű szótár
  if (distractors.length < count) {
    const randomPool = shuffle(allWords.filter(w => !usedIds.has(w.id)));
    for (const w of randomPool) {
      if (distractors.length >= count) break;
      distractors.push(isEnHu ? w.hu : w.en);
      usedIds.add(w.id);
    }
  }

  return distractors.slice(0, count);
}

// V13.34: a 3D kártya főszövege a hosszával arányosan kisebb, hogy a hosszú magyar jelentés
// ("van, létezik (élőlény); szükség van (vmire)") se lógjon ki a kártyából. A kana / kandzsi
// bárhol törhet, de a szó közepén törve csúnya, ezért ott jóval kevesebb karakter számít hosszúnak.
const CJK_CHAR = /[぀-ヿ㐀-鿿ｦ-ﾟ]/;
function fcMainSizeClass(text) {
  const chars = [...String(text || '')];
  const isCjk = chars.filter(c => CJK_CHAR.test(c)).length * 2 > chars.length;
  const [long, veryLong] = isCjk ? [8, 10] : [16, 30];
  if (chars.length > veryLong) return 'is-very-long';
  if (chars.length > long) return 'is-long';
  return '';
}

function showQuestion() {
  _learnedHold = false;
  const p = state.practice;
  p.answeredAt = -1; // V13.170: új kérdés, még nincs rá válasz (egy feltett kérdésre egy válasz számít)
  const word = state.words.find(w => w.id === p.roundWords[p.currentIdx]);
  if (!word) return;
  applyLessonTestKind(p, word); // V13.35: Lecke-zárás – szavanként más kérdésfajta és irány

  // V13: a gyors ismétlésnél a hibás szavak a sor végére kerülnek, így a haladást
  // a helyesen megválaszolt EGYEDI szavakhoz mérjük, nem a (növekvő) sor hosszához.
  if (p.type === 'quickQuiz') updatePracticeTop('Mai szavak', p.roundCorrect, p.uniqueCount, p.roundWrong);
  else updatePracticeTop(p.lessonTest ? lessonTestBadge(p) : `${p.roundNumber}. kör`, p.currentIdx, p.roundWords.length, p.roundWrong);

  const isEnHu = practiceDir() === 'en-hu';
  const isJapanMode = langOf() === 'japanese';
  eyeState = 0; 

  // V13.8: az irány felirata zászlóképek nélkül (azok külső szerverről jöttek, offline nem töltődtek be)
  const { ask: SOURCE_LABEL, answer: TARGET_LABEL } = modeInfo(currentMode);
  let hintText = isEnHu ? `${SOURCE_LABEL} &rarr; MAGYAR` : `MAGYAR &rarr; ${TARGET_LABEL}`;

  const questionText = isEnHu ? word.en : word.hu;
  const correctText  = isEnHu ? word.hu : word.en;
  // A tanult nyelvű szöveg jelölése a kérdésen, illetve a lehetőségeken
  const askLang = isEnHu ? srcLang() : '', answerLang = isEnHu ? '' : srcLang();
  let contentHtml = '';

 if (p.type === 'sentenceFill') {
    hintText = `MONDAT-KIEGÉSZÍTŐ · ${isEnHu ? 'OLVASÁS' : 'ÍRÁS'}`;
    
    // 1. Dinamikusan kiválasztjuk, hogy angol vagy japán mondatokat használunk
    const sentencesDB = sentenceDb(currentMode);
    
    // 2. Kikeressük az adott szóhoz tartozó mondatokat
    const matchingSentences = sentencesDB.filter(s => s.baseWord === word.en);
    
    // BIZTONSÁGI VONAL: Ha a szóhoz (még) nem generáltunk mondatot, 
    // átvált sima feleletválasztós módra, hogy ne fagyjon le az app!
    if (matchingSentences.length === 0) {
      console.warn("Nincs mondat ehhez a szóhoz: " + word.en);
      p.type = 'classic';
      // BUG #2 JAVÍTVA: return nélkül az sObj undefined lenne → crash
      showQuestion();
      return;
    }

    const sObj = matchingSentences[Math.floor(Math.random() * matchingSentences.length)];
    p.currentSentenceObj = sObj;

    const sentenceDisplay = sObj.sentenceWithBlank.replace('___BLANK___', `<span class="blank-space" id="blank-space">...</span>`);
    
    // V9: Okos hamis opciók – azonos témakör/nehézség alapján (!isEnHu: mondat kitöltésénél a forrás mezőt kell distraktornak)
    const fakeOptions = getSmartDistractors(word, 3, !isEnHu);
    // V13.94: a helyes lehetőség ugyanolyan alakú, mint a többi (a szó kana alakja), különben a kandzsis
    // correctAnswer (学校 a kana lehetőségek között) elárulná a választ; a mondatba az írott alak kerül
    const options = shuffle([isEnHu ? word.en : word.hu, ...fakeOptions]);

    contentHtml = `
      <div class="q-word" style="font-size: 22px; margin-bottom:15px; line-height: 1.6;">${sentenceDisplay}</div>
      <div class="translation-container" style="margin-top: 15px; color: var(--text-2); font-size: 14px; display:flex; align-items:center; justify-content:center; gap: 8px;">
        
        <button class="eye-btn" onclick="toggleSentenceTranslation(this)" title="Magyar fordítás mutatása/elrejtése">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        </button>

        <span class="hidden-translation" style="display: none; font-style: italic;">
          ${escHtml(sObj.hungarian)}
        </span>
      </div>
      
      <div class="options-grid" style="margin-top: 25px;">
        ${options.map(opt => `<button ${optionAttrs(opt)} onclick="checkSentenceAnswer(this, ${jsStr(opt)})">${escHtml(opt)}</button>`).join('')}
      </div>
      <button class="dont-know" onclick="checkSentenceAnswer(null, null)">Nem tudom</button>
    `;
  }
  else if (p.type === 'classic' || p.type === 'quickQuiz') {
    if (p.type === 'quickQuiz') hintText = `GYORS ISMÉTLÉS · ${hintText}`;
    const options = shuffle([correctText, ...getSmartDistractors(word, 3, isEnHu)]);

    contentHtml = `
      <div class="q-word ${isCharMode() && isEnHu ? 'kanji-display' : ''}"${askLang}>${escHtml(questionText)}</div>
      ${isJapanMode && isEnHu ? '<div id="reveal-text" class="reveal-text"></div>' : ''}
      <div class="q-tools">
        ${isJapanMode && isEnHu ? `
          <button class="eye-btn" onclick="toggleEye(${jsStr(word.id)})" title="Olvasat felfedése" aria-label="Olvasat felfedése"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>
        ` : ''}
        <button class="speak-btn" id="speak-btn" onclick="speakQuestionWord()" aria-label="Kiejtés">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
        </button>
      </div>
      <div class="options-grid">
        ${options.map(opt => `<button ${optionAttrs(opt, answerLang)} onclick="checkAnswer(this,${jsStr(opt)},${jsStr(correctText)})">${escHtml(opt)}</button>`).join('')}
      </div>
      <button class="dont-know" onclick="checkAnswer(null,null,${jsStr(correctText)})">Nem tudom</button>
    `;
  }
  else if (p.type === 'listening') {
    /* ══ V13.18: HALLÁS – a szót csak hallod, a jelentését választod ══ */
    hintText = `HALLÁS · ${SOURCE_LABEL === 'KANA' ? 'JAPÁN' : SOURCE_LABEL} &rarr; MAGYAR`;
    // Az azonos hangzású (vagy azonos jelentésű) szó nem lehet rossz válasz: hallásból nem dönthető el
    const sound = w => w.ipa || (w.romaji || '').toLowerCase().replace(/[^a-z]/g, '');
    const sameSound = w => w.en === word.en || (!!sound(word) && sound(w) === sound(word)) || w.hu === word.hu;
    const options = shuffle([word.hu, ...getSmartDistractors(word, 3, true, sameSound)]);
    contentHtml = `
      <div class="listen-stage">
        <button class="listen-play" id="speak-btn" onclick="speakQuestionWord()" aria-label="Meghallgatás újra" title="Meghallgatás újra">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
        </button>
        <p class="listen-hint">Koppints az újrahallgatáshoz</p>
        <div class="listen-word" id="listen-word" aria-live="polite"></div>
      </div>
      <div class="options-grid">
        ${options.map(opt => `<button ${optionAttrs(opt)} onclick="checkAnswer(this,${jsStr(opt)},${jsStr(word.hu)})">${escHtml(opt)}</button>`).join('')}
      </div>
      <button class="dont-know" onclick="checkAnswer(null,null,${jsStr(word.hu)})">Nem tudom</button>
    `;
  }
  else if (p.type === 'sentenceBuild') {
    /* ══ V13.18: MONDATÉPÍTŐ (a csempéket a sentence-build.js kezeli) ══ */
    hintText = 'MONDATÉPÍTŐ';
    const sentences = buildableSentences(word, currentMode);
    if (sentences.length === 0) { p.type = 'classic'; showQuestion(); return; } // mint a mondat-kiegészítőnél
    p.currentSentenceObj = sentences[Math.floor(Math.random() * sentences.length)];
    contentHtml = sentenceBuildHtml(p.currentSentenceObj, currentMode);
  }
  else if (p.type === 'writing') {
    /* ══ V13.13: ÍRÁSGYAKORLÁS (a rajzfelületet a writing.js kezeli) ══ */
    hintText = `ÍRÁS · MAGYAR &rarr; ${TARGET_LABEL}`;
    contentHtml = writingHtml(word);
  }
  else if (p.type === 'flashcard3d') {
    /* ══ V11: 3D FLASHCARD MÓD ══════════════════════════ */
    hintText = `3D KÁRTYA`;
    resetFlashcardState();

    // Előlap (forrás)
    const frontMain = isEnHu ? word.en : word.hu;
    let frontReading = '';
    if (isEnHu && isCharMode()) frontReading = `On: ${word.onyomi || '–'} | Kun: ${word.kunyomi || '–'}`;
    else if (isEnHu && currentMode === 'japanese' && word.romaji) frontReading = word.romaji;
    else if (isEnHu && word.ipa) frontReading = word.ipa;

    // Hátlap (cél)
    const backMain = isEnHu ? word.hu : word.en;
    let backReading = '';
    if (!isEnHu && isCharMode()) backReading = `On: ${word.onyomi || '–'} | Kun: ${word.kunyomi || '–'}`;
    else if (!isEnHu && currentMode === 'japanese' && word.romaji) backReading = word.romaji;
    else if (!isEnHu && word.ipa) backReading = word.ipa;

    // Példamondat (highlight + magyar)
    const { html: exampleSentenceHTML, hu: exampleHU } = getExampleSentence(word);

    const isKanjiFront = isCharMode() && isEnHu;
    const isKanjiBack  = isCharMode() && !isEnHu;
    const frontClass = isKanjiFront ? 'kanji-display' : fcMainSizeClass(frontMain);
    const backClass  = isKanjiBack  ? 'kanji-display' : fcMainSizeClass(backMain);

    // V13.34: a lap tartalma egy .fc-body-ban, ami auto margóval zár középre (túl hosszúnál görgethető);
    // a sarokjelölő, az "i" gomb és az alsó tipp kívül marad, abszolút helyen.
    contentHtml = `
      <div class="flashcard-3d" id="flashcard-3d">
        <div class="flashcard-3d-inner">
          <div class="flashcard-3d-front">
            <div class="fc-corner-hint">${isEnHu ? 'Forrás' : 'Magyar'}</div>
            <div class="fc-body">
              <div class="fc-main ${frontClass}"${askLang}>${escHtml(frontMain)}</div>
              ${frontReading ? `<div class="fc-reading">${escHtml(frontReading)}</div>` : ''}
              ${counterTagHtml(word)}
            </div>
            <div class="fc-bottom-hint">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 8"/><polyline points="21 3 21 8 16 8"/><path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-6-2.3L3 16"/><polyline points="8 16 3 16 3 21"/></svg>
              Koppints vagy húzd el
            </div>
          </div>
          <div class="flashcard-3d-back">
            ${infoButtonHtml(word)}
            <div class="fc-corner-hint">${isEnHu ? 'Magyar' : 'Forrás'}</div>
            <div class="fc-body">
              <div class="fc-main fc-main-back ${backClass}"${answerLang}>${escHtml(backMain)}</div>
              ${backReading ? `<div class="fc-reading">${escHtml(backReading)}</div>` : ''}
              ${counterTagHtml(word)}
              ${exampleSentenceHTML ? `
                <div class="fc-example">
                  <div class="fc-example-sentence">${exampleSentenceHTML}</div>
                  ${exampleHU && exampleHU !== backMain && exampleHU !== frontMain ? `<div class="fc-example-hu">${escHtml(exampleHU)}</div>` : ''}
                </div>
              ` : '<div class="fc-no-example">— Nincs példamondat ehhez a szóhoz —</div>'}
            </div>
          </div>
        </div>
      </div>

      <div class="flashcard-3d-nav">
        <button class="flashcard-back-btn" onclick="prevFlashcard3D()" ${p.currentIdx === 0 ? 'disabled' : ''} title="${p.currentIdx === 0 ? 'Ez az első kártya' : 'Előző kártya'}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Előző
        </button>
        <button class="flashcard-speak-btn" onclick="speakFlashcard3D()" title="Kiejtés (előlap: szó, hátlap: példamondat forrásnyelven)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
        </button>
        <div class="flashcard-3d-actions" id="flashcard-3d-actions">
          <button class="btn flashcard-rating flashcard-wrong" onclick="rateFlashcard3D(false)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            Nem tudtam
          </button>
          <button class="btn flashcard-rating flashcard-correct" onclick="rateFlashcard3D(true)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Tudtam
          </button>
        </div>
      </div>
    `;
  }
  else {
    const placeholderText = isEnHu ? 'Gépeld be magyarul...' : byLang(currentMode, {
      english: 'Gépeld be angolul...', japanese: 'Gépeld be japánul vagy romajival...', spanish: 'Gépeld be spanyolul...'
    });
    const inSpanish = !isEnHu && langOf() === 'spanish';
    contentHtml = `
      <div class="q-word" style="margin-bottom:26px;"${askLang}>${escHtml(questionText)}</div>
      ${inSpanish ? letterKeysHtml() : ''}
      <div style="margin-bottom: 20px;"><input type="text" id="hardcore-input" class="search-input" placeholder="${placeholderText}" autocomplete="off" autocapitalize="off" spellcheck="false"${inSpanish ? ' autocorrect="off" lang="es"' : ''} style="text-align:center; font-size:18px; padding: 14px; border-width: 3px;">
        ${isJapanMode && !isEnHu ? '<div class="kana-preview" id="kana-preview" aria-live="polite"></div>' : ''}</div>
      <button class="btn btn-primary btn-lg" style="width:100%; justify-content:center; margin-bottom: 10px;" onclick="checkHardcoreAnswer(${jsStr(word.id)})">Ellenőrzés</button>
      <button class="dont-know" onclick="revealHardcoreAnswer(${jsStr(word.id)})">Nem tudom</button>
      <div id="hardcore-feedback" style="margin-top: 16px; font-weight: 800; font-size: 16px; display:none;"></div>
    `;
  }

  const qArea = document.getElementById('question-area');
  if (qArea) {
    const bookmarkBtnHtml = `
      <button class="bookmark-btn ${word.bookmarked ? 'bookmarked' : ''}" id="bookmark-btn-${escHtml(word.id)}"
              onclick="event.stopPropagation(); toggleBookmark(${jsStr(word.id)})"
              title="${word.bookmarked ? 'Eltávolítás a Fókusz Listából' : 'Hozzáadás a Fókusz Listához'}">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      </button>
    `;

    // V13.17: zászló – a nehéz szó a saját leckéjének fókusz listájába kerül
    const focusTitle = hasLessonFocus() ? escHtml(lessonFocusTitle(word)) : '';
    const lessonFocusBtnHtml = focusTitle ? `
      <button class="bookmark-btn lesson-focus-btn ${word.lessonFocus ? 'is-on' : ''}" id="lesson-focus-btn-${escHtml(word.id)}"
              onclick="event.stopPropagation(); toggleLessonFocus(${jsStr(word.id)})"
              aria-pressed="${!!word.lessonFocus}" aria-label="${focusTitle}" title="${focusTitle}">${UI_ICONS.flag}</button>` : '';

    qArea.innerHTML = `
      <div class="q-card" id="q-card">
        ${bookmarkBtnHtml}${lessonFocusBtnHtml}
        <div class="q-hint" style="display:flex; justify-content:center; align-items:center; margin-bottom:14px;">
          <span style="letter-spacing:0.1em; color:var(--text-3); font-weight:800; font-size:11px; text-transform:uppercase;">${hintText}</span>
          <span style="margin: 0 8px; color: var(--border);">|</span>
          <span class="diff-pill d${escHtml(word.diff)}" style="font-size:11px; padding:2px 8px;">${escHtml(word.diff)}</span>
        </div>
        ${p.type !== 'flashcard3d' && counterTagHtml(word) ? `<div class="q-note">${counterTagHtml(word)}</div>` : ''}
        ${contentHtml}
        <div class="miss-slot" id="miss-note" aria-live="polite"></div>
      </div>
      <!-- V13.2: hibás válasz után a Tovább a képernyő aljára rögzül, hüvelykujjal elérhető -->
      <div id="next-btn-container" class="next-bar" style="display: none;">
        <button class="next-btn" onclick="manualNextQuestion()">
          Tovább
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        </button>
      </div>
    `;
  }

  if (p.type === 'hardcore') {
    setTimeout(() => {
      const input = document.getElementById('hardcore-input');
      if(input) {
        input.focus();
        input.addEventListener('keypress', function (e) {
          if (e.key === 'Enter') checkHardcoreAnswer(word.id);
        });
        // V13.18: romajival gépelve élőben látszik kanával (katakana szónál katakanával)
        const preview = document.getElementById('kana-preview');
        if (preview) input.addEventListener('input', () => updateKanaPreview(input, preview, word));
      }
    }, 100);
  }

  if ((p.type === 'classic' || p.type === 'quickQuiz') && isEnHu) {
    setTimeout(() => { speakWord(questionText, false); }, 300);
  }

  if (p.type === 'listening') {
    setTimeout(() => { if (state.practice === p && p.roundWords[p.currentIdx] === word.id) speakWord(word.en, false); }, 300);
  }

  if (p.type === 'flashcard3d') {
    initFlashcard3DSwipe();
    if (isEnHu) setTimeout(() => { speakWord(questionText, false); }, 300);
  }

  if (p.type === 'writing') initWriting(word, result => finishWriting(word, result));
  if (p.type === 'sentenceBuild') initSentenceBuild(currentMode, (ok, sObj) => finishSentenceBuild(word, ok, sObj));
}

// V13.18: egy mondat kirakásának vége. A kör eredményébe és a napi naplóba számít, a szó
// statisztikájába nem (a szórendet gyakorolja). Helyesnél a mondat elhangzik, aztán tovább.
function finishSentenceBuild(word, isCorrect, sObj) {
  const p = state.practice;
  if (!p || p.type !== 'sentenceBuild' || p.roundWords[p.currentIdx] !== word.id) return;
  p.answeredAt = p.currentIdx;
  if (isCorrect) p.roundCorrect++;
  else { p.roundWrong++; if (!p.errorList.includes(word.id)) p.errorList.push(word.id); }
  logActivity({ known: isCorrect });
  speakWord(sObj.ttsSentence || '', false);
  const qCard = document.getElementById('q-card');
  if (qCard) qCard.classList.add(isCorrect ? 'bounce' : 'shake');

  if (isCorrect) {
    let advanced = false;
    const advance = () => {
      if (advanced || state.practice !== p || p.roundWords[p.currentIdx] !== word.id) return;
      advanced = true;
      setTtsOnEnd(null);
      p.currentIdx++;
      if (p.currentIdx >= p.roundWords.length) showRoundEnd(); else showQuestion();
    };
    setTtsOnEnd(() => setTimeout(advance, 400));
    setTimeout(advance, 7000); // biztonsági felső korlát, ha a hang nem szól
  } else {
    setTimeout(() => {
      const nextBtn = document.getElementById('next-btn-container');
      if (nextBtn) nextBtn.style.display = 'block';
    }, 500);
  }
}

function updateKanaPreview(input, preview, word) {
  const typed = input.value.trim();
  if (!/[a-z]/i.test(typed)) { preview.textContent = ''; return; }
  const katakana = hasKatakana(word.en);
  const kana = romajiToHiragana(typed, { dash: katakana ? 'ー' : '' });
  preview.textContent = katakana ? toKatakana(kana) : kana;
}

// V13.13: egy kandzsi megrajzolásának vége. Hibátlanul vagy javítással kész: helyes válasz;
// segítséggel vagy "Nem tudom" után: hibás, a következő körbe kerül. Körvonallal átrajzolva
// (vagy ha nincs vonásadat) nem pontozunk: gyakorlás volt, a szó statisztikája nem változik.
function finishWriting(word, result) {
  const p = state.practice;
  if (!p || p.type !== 'writing' || p.roundWords[p.currentIdx] !== word.id) return;
  p.answeredAt = p.currentIdx;
  checkDailyReset();
  const isCorrect = isWritingCorrect(result);
  if (result === 'traced' || result === 'skipped') {
    if (result === 'traced') p.roundCorrect++; // a kör végi sávban késznek számít
    logActivity();                             // csak az aktív időt növeli
  } else {
    recordAnswer(p, word, isCorrect);
  }
  if (result !== 'skipped') speakWord(word.en, false);
  const qCard = document.getElementById('q-card');
  if (qCard && isCorrect) qCard.classList.add('bounce');

  if (isCorrect || result === 'traced') {
    setTimeout(() => {
      if (state.practice !== p || p.roundWords[p.currentIdx] !== word.id) return; // közben kiléptek
      p.currentIdx++;
      if (p.currentIdx >= p.roundWords.length) showRoundEnd(); else showQuestion();
    }, 1100 + learnedHold());
  } else {
    setTimeout(() => {
      const nextBtn = document.getElementById('next-btn-container');
      if (nextBtn) nextBtn.style.display = 'block';
    }, 500);
  }
}
// A kérdés szavának felolvasása (állapotból, így az aposztrófos szavak sem törik el az onclick-et)
function speakQuestionWord() {
  const p = state.practice;
  const word = p && p.roundWords ? state.words.find(w => w.id === p.roundWords[p.currentIdx]) : null;
  if (!word) return;
  const isEnHu = practiceDir() === 'en-hu';
  speakWord(isEnHu ? word.en : word.hu, !isEnHu);
}

// Kézi továbbléptetés rontás után
function manualNextQuestion() {
  const p = state.practice;
  p.currentIdx++;
  if (p.currentIdx >= p.roundWords.length) showRoundEnd(); 
  else showQuestion();
}
// A 👁️ IKON LOGIKÁJA
function toggleSentenceTranslation(btnElement) {
  const translationSpan = btnElement.nextElementSibling;
  if (translationSpan.style.display === "none") {
    translationSpan.style.display = "inline";
    btnElement.style.opacity = "0.5";
  } else {
    translationSpan.style.display = "none";
    btnElement.style.opacity = "1";
  }
}

function checkSentenceAnswer(btn, chosen) {
  const p = state.practice; 
  if (p.answeredAt === p.currentIdx) return; // V13.170: a már megválaszolt kérdés (dupla Nem tudom) nem könyvelődik újra
  const word = state.words.find(w => w.id === p.roundWords[p.currentIdx]);
  const sObj = p.currentSentenceObj;
  
  document.querySelectorAll('.opt-btn').forEach(b => b.disabled = true);

  checkDailyReset();

  const isEnHu = practiceDir() === 'en-hu';
  const correctOptionText = isEnHu ? word.en : word.hu;
  const isCorrect = (chosen === correctOptionText);
  const qCard = document.getElementById('q-card');
  const blankSpace = document.getElementById('blank-space');

  if (isCorrect && btn) { 
    btn.classList.add('correct'); 
    if(qCard) qCard.classList.add('bounce'); 
    if(blankSpace) {
      blankSpace.classList.add('filled');
      blankSpace.innerHTML = isEnHu ? sObj.correctAnswer : escHtml(word.hu);
    }
  } else {
    if (btn) btn.classList.add('wrong');
    document.querySelectorAll('.opt-btn').forEach(b => { if (b.textContent === correctOptionText) b.classList.add('correct'); });
    if(qCard) qCard.classList.add('shake');
    if(blankSpace) {
      blankSpace.style.borderBottomColor = 'var(--error)';
      blankSpace.style.color = 'var(--error)';
      blankSpace.innerHTML = isEnHu ? sObj.correctAnswer : escHtml(word.hu);
    }
  }

  recordAnswer(p, word, isCorrect);

  setTimeout(() => {
    if (isEnHu && sObj.fullSentenceHTML) {
      const sentenceContainer = document.querySelector('.q-word');
      if(sentenceContainer) {
        sentenceContainer.innerHTML = sObj.fullSentenceHTML;
        sentenceContainer.style.animation = 'popIn 0.3s';
      }
    }
    speakWord(sObj.ttsSentence, false);
  }, 100);

  if (isCorrect) {
    // V9: A mondat felolvasása fusson végig, utána lépünk tovább
    let hasAdvanced = false;
    const doAdvance = () => {
      if (hasAdvanced) return;
      hasAdvanced = true;
      setTtsOnEnd(null);
      p.currentIdx++;
      if (p.currentIdx >= p.roundWords.length) showRoundEnd(); else showQuestion();
    };
    // A speakWord 100ms múlva indul → _ttsOnEnd-et ráhagyjuk, hogy az onend-et elkapja
    setTtsOnEnd(() => setTimeout(doAdvance, 400 + learnedHold()));
    setTimeout(doAdvance, 6000); // Biztonsági timeout (hosszú mondatoknál is elég)
  } else {
    // Hibásnál megáll és felugrik a Tovább gomb
    setTimeout(() => {
      const nextBtn = document.getElementById('next-btn-container');
      if (nextBtn) nextBtn.style.display = 'block';
    }, 500);
  }
}


function checkHardcoreAnswer(wordId) {
  const p = state.practice;
  if (p.answeredAt === p.currentIdx) return; // V13.170: a már megválaszolt kérdés (dupla Nem tudom) nem könyvelődik újra
  const word = state.words.find(w => w.id === wordId);
  const inputEl = document.getElementById('hardcore-input');
  const feedbackEl = document.getElementById('hardcore-feedback');
  if (!word || !inputEl) return;

  const userAnswer = inputEl.value.trim();
  if (userAnswer === '') return;
  inputEl.disabled = true;
  document.querySelectorAll('.es-key').forEach(b => { b.disabled = true; });

  checkDailyReset();
  const isEnHu = practiceDir() === 'en-hu';
  const answerLang = isEnHu ? '' : srcLang();
  const correctText = isEnHu ? word.hu : word.en;
  
  // V13.31: hibatűrő ellenőrzés (ékezet, írásjel, névelő, egy jelentés a többől, kis elírás; japánnál kana,
  // kandzsi vagy romaji, a hosszú magánhangzó mindegy)
  const result = byLang(currentMode, {
    english: () => (isEnHu ? checkMeaning(userAnswer, word.hu, 'hu') : checkMeaning(userAnswer, word.en, 'en')),
    spanish: () => (isEnHu ? checkSpanishMeaning(userAnswer, word) : checkSpanishWord(userAnswer, word)),
    japanese: () => (isEnHu ? checkMeaning(userAnswer, word.hu, 'hu') : checkJapanese(userAnswer, { kana: word.en, writing: currentMode === 'japanese' ? wordWriting(word) : null, romaji: word.romaji }))
  })();
  const isCorrect = result.ok;
  // Spanyolul azt is kiírja, mi volt az eltérés (ékezet, névelő, regionális alak, másik szó)
  const verdict = langOf() === 'spanish' && !isEnHu && !result.exact && result.kind !== 'wrong' ? spanishVerdictHtml(result) : '';

  if (feedbackEl) feedbackEl.style.display = 'block';
  const romajiAdd = (!isEnHu && word.romaji) ? `(${word.romaji})` : '';

  const qCard = document.getElementById('q-card');
  if (isCorrect) {
    if (qCard) qCard.classList.add('bounce');
    if (feedbackEl) {
      feedbackEl.style.color = 'var(--success)';
      const shown = verdict.includes(`>${escHtml(correctText)}</b>`); // a hibajelzés már kiírta a kártya alakját
      feedbackEl.innerHTML = shown ? verdict : `${verdict || 'Helyes'} <span style="font-weight:400; font-size:14px; display:block; color:var(--text-2); margin-top:4px;"${answerLang}>${escHtml(correctText)} ${escHtml(romajiAdd)}</span>`;
    }
    inputEl.style.borderColor = 'var(--success)';
    inputEl.style.backgroundColor = 'var(--success-bg)';
  } else {
    if (qCard) qCard.classList.add('shake');
    if (feedbackEl) {
      feedbackEl.style.color = 'var(--error)';
      feedbackEl.innerHTML = `A helyes válasz:<br><span style="font-size:22px; margin-top:6px; display:block;"${answerLang}>${escHtml(correctText)}</span>${verdict ? `<span class="es-verdict">${verdict}</span>` : ''}<span style="font-weight:400; font-size:14px; color:var(--text-2);">${escHtml(romajiAdd)}</span>`;
    }
    inputEl.style.borderColor = 'var(--error)';
    inputEl.style.backgroundColor = 'var(--error-bg)';
    fillMissNote('miss-note', word); // V13.33: mire figyelj, tudnivalók
  }

  speakWord(word.en, false);
  recordAnswer(p, word, isCorrect);

  if (isCorrect) {
    // V9: Bevárjuk a hang végét
    let hasAdvanced = false;
    const doAdvance = () => {
      if (hasAdvanced) return;
      hasAdvanced = true;
      setTtsOnEnd(null);
      if (state.practice !== p || p.roundWords[p.currentIdx] !== word.id) return; // V13.175: közben kiléptek vagy továbbléptek
      p.currentIdx++;
      if (p.currentIdx >= p.roundWords.length) showRoundEnd(); else showQuestion();
    };
    setTtsOnEnd(() => setTimeout(doAdvance, 400 + learnedHold()));
    setTimeout(doAdvance, 5000); // Biztonsági timeout
  } else {
    setTimeout(() => {
      const nextBtn = document.getElementById('next-btn-container');
      if (nextBtn) nextBtn.style.display = 'block';
    }, 500);
  }
}

function revealHardcoreAnswer(wordId) {
  const inputEl = document.getElementById('hardcore-input');
  if(inputEl) inputEl.value = "???";
  checkHardcoreAnswer(wordId);
}

function toggleEye(wordId) {
  const word = state.words.find(w => w.id === wordId);
  if(!word) return;
  
  const rt = document.getElementById('reveal-text');
  if (!rt) return;

  eyeState++;
  
  if (currentMode === 'japanese') {
    if (eyeState > 1) eyeState = 0;
    rt.innerHTML = eyeState === 1 ? `<span style="color:var(--primary-h)">${escHtml(word.romaji)}</span>` : '';
  } else if (isCharMode()) {
    if (eyeState > 2) eyeState = 0;
    if (eyeState === 0) rt.innerHTML = '';
    if (eyeState === 1) rt.innerHTML = `<span style="color:var(--primary-h)">On: ${escHtml(word.onyomi)} | Kun: ${escHtml(word.kunyomi)}</span>`;
    if (eyeState === 2) rt.innerHTML = `<span style="color:var(--primary-h)">On: ${escHtml(word.onyomi)} | Kun: ${escHtml(word.kunyomi)}</span><br><span style="font-size:13px;color:var(--text-3)">${escHtml(word.romaji)}</span>`;
  }
}

function checkAnswer(btn, chosen, correct) {
  const p = state.practice; const word = state.words.find(w => w.id === p.roundWords[p.currentIdx]);
  if (p.answeredAt === p.currentIdx) return; // V13.170: a már megválaszolt kérdés (dupla Nem tudom) nem könyvelődik újra
  document.querySelectorAll('.opt-btn').forEach(b => b.disabled = true);
  checkDailyReset();
  const isCorrect = chosen === correct;
  const qCard = document.getElementById('q-card');

  if (isCorrect && btn) { 
    btn.classList.add('correct'); 
    if(qCard) qCard.classList.add('bounce'); 
  }
  else {
    if (btn) btn.classList.add('wrong');
    document.querySelectorAll('.opt-btn').forEach(b => { if (b.textContent === correct) b.classList.add('correct'); });
    if (word && !isCorrect) fillMissNote('miss-note', word, chosen); // V13.33: mit választottál helyette, mire figyelj
    if(qCard) qCard.classList.add('shake');
    if(langOf() === 'japanese' && practiceDir() === 'en-hu') {
      eyeState = isCharMode() ? 1 : 0; 
      toggleEye(word.id);
    }
  }

  if (word) {
    recordAnswer(p, word, isCorrect);
    // V13: gyors ismétlésnél a hibás szó a sor végére kerül, amíg egyszer el nem találod
    if (!isCorrect && p.type === 'quickQuiz') p.roundWords.push(word.id);
  }

  if (!isCorrect && practiceDir() === 'hu-en') {
      speakWord(word.en, false);
  }

  // Hallásnál a válasz után látszik, mit hallottál; hibánál még egyszer meg is szólal
  if (p.type === 'listening' && word) {
    const lw = document.getElementById('listen-word');
    const reading = word.romaji || word.ipa;
    if (lw) lw.innerHTML = `<span class="listen-src"${srcLang()}>${escHtml(word.en)}</span>${reading ? `<span class="listen-romaji">${escHtml(reading)}</span>` : ''}`;
    if (!isCorrect) speakWord(word.en, false);
  }

  if (isCorrect) {
    // V9: Bevárjuk a szó hangjának végét, mielőtt továbblépünk
    let hasAdvanced = false;
    const doAdvance = () => {
      if (hasAdvanced) return;
      hasAdvanced = true;
      setTtsOnEnd(null);
      if (state.practice !== p || (word && p.roundWords[p.currentIdx] !== word.id)) return; // V13.175: közben kiléptek vagy továbbléptek
      p.currentIdx++;
      if (p.currentIdx >= p.roundWords.length) showRoundEnd(); else showQuestion();
    };
    // Ellenőrizzük, hogy fut-e még hang (az auto-speak-ből showQuestion-ban)
    const isAudioPlaying = (_currentTTSAudio && !_currentTTSAudio.ended && !_currentTTSAudio.paused)
                        || (window.speechSynthesis && window.speechSynthesis.speaking);
    if (isAudioPlaying) {
      setTtsOnEnd(() => setTimeout(doAdvance, 350 + learnedHold())); // Hang végén + kis szünet
      setTimeout(doAdvance, 5000);                  // Biztonsági max. várakozás
    } else {
      setTimeout(doAdvance, 800 + learnedHold());
    }
  } else {
    setTimeout(() => {
      const nextBtn = document.getElementById('next-btn-container');
      if (nextBtn) nextBtn.style.display = 'block';
    }, 500);
  }
}

function showRoundEnd() {
  const p = state.practice;
  const total = p.roundWords.length;
  const pct = total > 0 ? Math.round(p.roundCorrect / total * 100) : 0;
  const elapsed = Math.round((Date.now() - p.roundStartTime) / 1000);

  // A 3D kártya önértékelés, a mondatépítő szórend-gyakorlás, nem kvízeredmény: aktív tanulási
  // napnak számít, de nem írjuk bele a küldetés- vagy pontossági statisztikába.
  // V13.170: a kör végi könyvelés egyszer történik (a folytatott, már összegzett kör nem számít újra)
  if (!p._roundEndLogged) {
    if (UNSCORED_TYPES.includes(p.type)) {
      if (!state.globalStats.studyDays) state.globalStats.studyDays = {};
      state.globalStats.studyDays[todayKey()] = true;
      saveStats();
    } else {
      checkDailyReset();
      updateQuestProgress('roundEnd', {
        roundCorrect: p.roundCorrect,
        roundWrong: p.roundWrong,
        roundLength: total,
        elapsed: elapsed
      });
      saveStats(); // Csak a statisztikát kell menteni kör végén
      renderDailyQuests();
    }
    p._roundEndLogged = true;
  }

  const setEl = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };

  const isQuickQuiz = p.type === 'quickQuiz';
  if (isQuickQuiz) setEl('re-title', p.roundWrong === 0 ? 'Hibátlan ismétlés' : 'Mai szavak átismételve');
  else setEl('re-title', p.roundNumber === 1 && p.errorList.length === 0 ? 'Hibátlan kör' : `${p.roundNumber}. kör vége`);
  setEl('err-title', isQuickQuiz ? 'Elsőre nem ment' : 'Következő körbe kerül');
  setEl('re-subtitle', pct >= 80 ? 'Stabil tudás.' : pct >= 50 ? 'Fejlődik. A hibásakat érdemes még egyszer átvenni.' : 'Ezt a kört érdemes megismételni.');
  setEl('re-correct', p.roundCorrect);
  setEl('re-wrong', p.roundWrong);
  // V13.175: a Lecke-zárás a sávon a lecke haladását mutatja; a többi kör a pontosságot
  setEl('re-score-label', 'Pontosság');
  const countEl = document.getElementById('re-count');
  if (countEl) countEl.innerHTML = `<strong id="re-pct">${pct}%</strong> helyes`;
  const timeEl = document.getElementById('re-time');
  if (timeEl) timeEl.innerHTML = fmtRoundTime(elapsed);

  // V13.8: egyszínű meter-sáv (a tanulás vége képernyővel azonos), piros szakasz nélkül
  const bar = document.getElementById('re-bar');
  if (bar) {
    bar.style.setProperty('--p', pct / 100);
    bar.setAttribute('aria-label', `Pontosság: ${pct}%, ${p.roundCorrect} helyes, ${p.roundWrong} hibás`);
  }

  const errSec = document.getElementById('error-list-section');
  const errList = document.getElementById('error-list-items');
  if (errList) {
    errList.innerHTML = p.errorList.map(id => {
      const w = state.words.find(x => x.id === id);
      return w ? `<li class="re-err"><span class="re-err-word"${srcLang()}>${escHtml(w.en)}</span><span class="re-err-meaning">${escHtml(w.hu)}</span></li>` : '';
    }).join('');
  }
  if (errSec) errSec.hidden = p.errorList.length === 0;
  renderLearnedNow(p);

  // Gyors ismétlésnél nincs következő kör: a hibás szavak már a soron belül ismétlődtek.
  // Ha van következő kör, az a korall fő lépés; különben a befejezés.
  const hasNextRound = p.errorList.length > 0 && !isQuickQuiz;
  const unit = unitOf();
  const actions = document.getElementById('re-actions');
  if (actions) {
    actions.innerHTML = hasNextRound
      ? `<button class="cta-learn cta-compact" id="re-next-btn" onclick="startNextRound()"><span class="cta-main" id="re-next-label">Következő kör · ${p.errorList.length} ${unit}</span></button>
         <button class="btn-quiet" onclick="finishSession()">Befejezés</button>`
      : `<button class="cta-learn cta-compact" onclick="finishSession()"><span class="cta-main">Befejezés</span></button>`;
  }
  // V13.35: Lecke-zárás – eredmény mentése; a "Még nem ül" lista a megtanultak elé kerül
  document.querySelector('#screen-round-end .round-end')?.classList.toggle('is-lesson-test', !!p.lessonTest);
  if (p.lessonTest) finishLessonTestRound(p);

  showScreen('roundend');
}

// "38 mp", "2:05 p" (a mértékegység kisebb, mint a Statisztika KPI sávjában)
function fmtRoundTime(sec) {
  return sec < 60
    ? `${sec}<span class="kpi-unit">mp</span>`
    : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}<span class="kpi-unit">p</span>`;
}

function startNextRound() {
  const p = state.practice;
  state.practice = { ...p, roundNumber: p.roundNumber + 1, roundWords: shuffle([...p.errorList]), currentIdx: 0, errorList: [], roundCorrect: 0, roundWrong: 0, roundStartTime: Date.now(), flashcardHistory: p.type === 'flashcard3d' ? [] : p.flashcardHistory, answeredAt: -1, _roundEndLogged: false };
  showScreen('practice'); showQuestion();
}

function finishSession() {
  const p = state.practice;
  const duration = Math.round((Date.now() - p.sessionStartTime) / 1000);
  clearPracticeRun(); // V13.170: a befejezett kör már nem folytatható (teljes körként kerül az előzmények közé)

  // A 3D kártya szabad önellenőrzés (és a mondatépítő szórend-gyakorlás): aktív tanulási napnak
  // számít, de nem hoz létre 0/0-s kvízelőzményt és nem módosítja a globális pontosságot.
  if (UNSCORED_TYPES.includes(p.type)) {
    if (!state.globalStats.studyDays) state.globalStats.studyDays = {};
    state.globalStats.studyDays[todayKey()] = true;
    saveStats();
    showScreen(p.origin || 'dashboard');
    showToast(p.type === 'sentenceBuild' ? 'Mondatok gyakorolva' : 'Kártyák áttekintve');
    return;
  }

  state.globalStats.studyDays[todayKey()] = true;
  state.globalStats.totalSessions++; 
  state.globalStats.totalCorrect += p.sessionCorrect; 
  state.globalStats.totalWrong += p.sessionWrong;
  
  if (!state.globalStats.sessionHistory) state.globalStats.sessionHistory = [];
  
  state.globalStats.sessionHistory.push({
    date: new Date().toLocaleString('hu-HU'),
    correct: p.sessionCorrect,
    wrong: p.sessionWrong,
    rounds: p.roundNumber,
    duration: duration,
    ...(p.learnedNow && p.learnedNow.length ? { learned: [...p.learnedNow] } : {}) // V13.19: megtanult szavak
  });

  const learnedCount = (p.learnedNow || []).length;
  saveStats(); saveWords(); showScreen(p.origin || 'dashboard'); // Statisztika + szó streak mentése
  const saved = p.lessonTest ? lessonTestSavedText(p) : 'Gyakorlás mentve';
  showToast(learnedCount ? `${saved} · ${learnedCount} új megtanult ${unitOf()}` : saved);
}

// V13: oda térünk vissza, ahonnan a gyakorlás indult (Kezdőlap vagy Gyakorlás fül)
// A gyakorló képernyő Kilépés gombja. Tanulás és ismétlés közben minden válasz azonnal mentődik.
// V13.170: a gyakorlókörből sem vész el semmi: a szavak adatai mentődnek, a kör a Gyakorlásban folytatható
// (js/practice/resume.js), ezért nincs megerősítő kérdés.
function confirmQuit() {
  const p = state.practice;
  const resumable = p.type !== 'learn' && p.type !== 'review' && savePracticeProgress();
  showScreen(p.origin || 'dashboard');
  if (resumable) showToast('Mentve. A kört a Gyakorlásban folytathatod.');
}

// Irány a gyakorláshoz: a gyors ismétlés mindig forrás → magyar, egyébként a felhasználó beállítása
function practiceDir() {
  return (state.practice && state.practice.direction) || state.direction;
}

// A gyakorló képernyő felső sávja (badge, haladás, hibaszámláló)
function updatePracticeTop(label, done, total, errors = 0) {
  const progBar = document.getElementById('prog-bar');
  const progLabel = document.getElementById('prog-label');
  const roundBadge = document.getElementById('round-badge');
  const errBadge = document.getElementById('error-badge');
  const errCount = document.getElementById('error-count-badge');
  if (progBar) progBar.style.width = (total > 0 ? Math.round(done / total * 100) : 0) + '%';
  if (progLabel) progLabel.textContent = done + ' / ' + total;
  if (roundBadge) roundBadge.textContent = label;
  if (errBadge) errBadge.style.display = errors > 0 ? '' : 'none';
  if (errCount) errCount.textContent = errors;
}

// Példamondat egy szóhoz (kiemelt HTML + magyar fordítás) – a 3D kártya és a tanuló kártya közös forrása
function getExampleSentence(word) {
  if (currentMode === 'spanish') return spanishExample(word);
  let html = '', hu = '';
  if (currentMode === 'english' && typeof english_sentences2 !== 'undefined') {
    const found = english_sentences2.find(s => s.baseWord === word.en);
    if (found) {
      html = (found.fullSentenceHTML || '').replace(/<strong>(.*?)<\/strong>/g, '<span class="fc-highlight">$1</span>');
      hu = found.hungarian || '';
    }
  } else if ((currentMode === 'japanese' || currentMode === 'kanji') && typeof JAPANESE_SENTENCES !== 'undefined') {
    const found = JAPANESE_SENTENCES.find(s => s.baseWord === word.en);
    if (found) {
      html = found.fullSentenceHTML || '';
      if (found.correctAnswer && html.includes(found.correctAnswer)) {
        const baseWordRegex = new RegExp(`(${escRegex(found.correctAnswer)})`, 'g');
        html = html.replace(baseWordRegex, '<span class="fc-highlight">$1</span>');
      } else if (found.correctAnswer) {
        // V13.94: okuriganás alak (<ruby>帰国<rt>きこく</rt></ruby>する): a szót tartalmazó szakasz kap kiemelést
        const baseText = t => t.replace(/<rt>[^<]*<\/rt>/g, '').replace(/<[^>]+>/g, '');
        html = html.split(' ').map(t => (baseText(t).includes(found.correctAnswer) ? `<span class="fc-highlight">${t}</span>` : t)).join(' ');
      }
      hu = found.hungarian || '';
    }
  }
  if (!html && word.sentence) html = escHtml(word.sentence);
  return { html, hu };
}

export { UNSCORED_TYPES, checkAnswer, checkHardcoreAnswer, checkSentenceAnswer, confirmQuit, eyeState, fcMainSizeClass, finishSession, finishWriting, getExampleSentence, getSmartDistractors, manualNextQuestion, practiceDir, revealHardcoreAnswer, setLearnedRating, showQuestion, showRoundEnd, speakQuestionWord, startNextRound, startPractice, updateKanaPreview, toggleEye, toggleSentenceTranslation, updatePracticeTop };
