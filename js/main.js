// LexiLearn – belépési pont (V13.177)
// 1) betölti az összes modult, 2) az inline eseménykezelőknek (onclick="…") és a
// firebase-sync.js-nek a window-ra teszi a szükséges függvényeket, 3) elindítja az appot
// ugyanabban a sorrendben, ahogy az egykori app.js tette.
import { googleSignIn, manualCloudSync, signOutCloud } from './app/auth-ui.js';
import { activateNewSW } from './app/sw.js';
import './core/dates.js';
import './core/state.js';
import { loadState, retryContent, savePlaylists, saveStats, saveWords } from './core/storage.js';
import { escHtml, jsArg } from './core/util.js';
import { clearAllBookmarks, clearLessonFocus, toggleBookmark, toggleLessonFocus } from './features/bookmarks.js';
import { openLeeches, practiceLessonHard } from './features/leeches.js';
import { doAddWord, doImport, exportData, exportSelectedToAnki, importData, openAddModal, openImportModal } from './features/import-export.js';
import { openReviewQueue, openStatsBreakdown, openStatsExplanation, openWordInspector, postponeReviewWord, restoreReviewWord, suspendReviewWord, practiceInspected } from './features/learning-inspector.js';
import { setDailyGoal, setReviewBatch, setReviewStyle, tapVersion, toggleMixAudio } from './features/profile.js';
import { downloadReminder, setReminderTime } from './features/reminder.js';
import { replayStrokes } from './features/strokes.js';
import { closeWordInfo, openWordInfo, wordInfoBack } from './features/word-info.js';
import { typeSpanishLetter } from './spanish/cards.js';
import {
  esGrammarBack, esModuleBack, esQuizAgain, openEsGrammar, openEsModule, setEsFilter, setEsInput, setEsScope, setEsSize, speakEsExample,
  startEsModule, startEsPoint, toggleVosotros
} from './spanish/modules.js';
import {
  esQuizBuildCheck, esQuizDone, esQuizDontKnow, esQuizMove, esQuizNext, esQuizPick, esQuizRetryWrong, esQuizSubmit, quitEsQuiz, speakEsQuiz
} from './spanish/practice.js';
import { closeGrammar, discardLessonRound, grammarGo, grammarStep, openGrammar, resumeLessonRound, speakGrammar, startCourseRound, toggleGrammarToc } from './features/grammar.js';
import { courseDialogueJp, courseDialoguePlay, courseLinePeek, courseQuickPick, courseSay } from './features/course-reader.js';
import { toggleCourseRomaji } from './features/course-text.js';
import { courseQuizAgain, courseQuizBack, courseQuizContent, courseQuizGo, courseQuizNext, courseQuizNextLesson, courseQuizPick, courseQuizPlay, courseQuizRetry, courseQuizShowText, courseQuizSpeak, quitCourseQuiz } from './features/course-quiz.js';
import { grammarScreenBack, openGrammarScreen, setGrammarTab } from './features/grammar-screen.js';
import { practiceWeakEsForms, practiceWeakEsPoints } from './spanish/stats.js';
import { practiceHardestConj, practiceHardestGrammar } from './stats/grammar-stats.js';
import { conjBuildCheck, conjBuildStem, conjBuildSuffix, conjDontKnow, conjHint, conjNext, conjPick, conjPreview, conjQuizDone, conjRetryWrong, conjScreenBack, conjSubmitTyped, openConjScreen, quitConjQuiz, setConjInput, setConjScope, speakConj, startConjRound, toggleConjGroup, toggleConjTheme } from './conj/practice.js';
import { counterChoose, counterDontKnow, counterHint, counterNext, counterPick, counterPreview, counterQuizDone, counterRetryWrong, counterScreenBack, counterSubmitTyped, openCounterScreen, quitCounterQuiz, setCounterInput, speakCounter, startCounterRound, toggleCounter } from './counter/practice.js';
import { datetimeBuildCheck, datetimeBuildPart, datetimeBuildUnit, datetimeDontKnow, datetimeHint, datetimeNext, datetimePick, datetimePreview, datetimeQuizDone, datetimeRetryWrong, datetimeScreenBack, datetimeSubmitTyped, openDatetimeScreen, quitDatetimeQuiz, setDatetimeInput, speakDatetime, startDatetimeRound, toggleDtCategory } from './datetime/practice.js';
import { openSentenceScreen, quitSentenceQuiz, renderSentenceScreen, sentenceCheck, sentenceDontKnow, sentenceMove, sentenceNext, sentencePick, sentenceQuizDone, sentenceRetryWrong, sentenceScreenBack, sentenceSlot, setSentenceCount, setSentenceLevel, setSentenceMode, speakSentence, startSentenceRound, toggleSentenceFocus, toggleSentenceHelper } from './sentence/practice.js';
import { openPatternsScreen, patternsCheck, patternsDontKnow, patternsHint, patternsMove, patternsNext, patternsPick, patternsPreview, patternsQuizDone, patternsRetryWrong, patternsScreenBack, patternsSpeak, patternsSubmit, quitPatternsQuiz, resetPatternsSchedule, setPatternsCategories, setPatternsCount, setPatternsMode, startPatternsRound, togglePatternsCategory, togglePatternsLevel, togglePatternsOption } from './patterns/practice.js';
import { masuCheckTask, masuDemoSpeak, masuDrillAgain, masuDrillPick, masuNext, masuPickCell, masuPickVerb, masuQuizDone, masuRetryWrong, masuScreenBack, masuSpeak, openMasuScreen, quitMasuQuiz, setMasuCount, setMasuDemoPolarity, setMasuDemoTense, setMasuDemoVerb, setMasuMode, setMasuTime, startMasuRound, toggleMasuCategory, toggleMasuDemoQuestion, toggleMasuFilter, toggleMasuQuestion, toggleMasuVerb } from './masu/practice.js';
import { openProductionScreen, productionAccept, productionDontKnow, productionInput, productionKey, productionNext, productionQuizDone, productionRetryWrong, productionScreenBack, productionSpeak, productionSubmit, quitProductionQuiz, setProductionCount, startProductionRound, toggleProductionLevel, toggleProductionRomaji, toggleProductionSource } from './production/practice.js';
import { listeningDontKnow, listeningNext, listeningPick, listeningPlay, listeningPreview, listeningQuizDone, listeningReplay, listeningRetryWrong, listeningScreenBack, listeningSubmit, openListeningScreen, quitListeningQuiz, setListeningCount, setListeningMode, setListeningTier, startListeningRound, toggleListeningAdaptive } from './listening/practice.js';
import { grammarQuizAgain, grammarQuizDone, grammarQuizNext, grammarQuizPick, grammarQuizRetry, openGrammarFromQuiz, practiceGrammarUnit, quitGrammarQuiz, setGrammarPracticeScope, setGrammarPracticeType, speakGrammarQuiz, startGrammarPractice } from './features/grammar-practice.js';
import { closeKanaInfo, kanaSelectBack, openKanaInfo, openKanaSelect, practiceHardestKana, setKanaInput, setKanaOrder, setKanaSelTable, setKanaTable, speakKana, stepKanaCount, toggleKanaChar, toggleKanaDir, toggleKanaGroup, toggleKanaRow, writeKanaRow } from './kana/views.js';
import {
  answerReadingQuiz, closeReadingWord, dismissReadingTip, finishReading, openReading, openReadingWord, readingBack, readingChapter, readingInlineJump, readingJump,
  restartReadingQuiz, setReadingLevel, setReadingScript, speakReadingWord, toggleReadingInline, toggleReadingInlineMode, toggleReadingPanel, toggleReadingPara,
  toggleReadingMark, toggleReadingTr, toggleReadingWordFocus
} from './reading/views.js';
import { kanaDontKnow, kanaMatchPick, kanaNewRound, kanaNext, kanaPick, kanaQuizDone, kanaRetryWrong, kanaSubmitTyped, quitKanaQuiz, startKanaRound, startKanaWriteRow } from './kana/quiz.js';
import { openQuest } from './features/quests.js';
import { practiceHardestWords } from './stats/insights.js';
import { closeQuestLauncher, openQuestLauncher, qlAnyLesson, qlSetStatus, qlToggleLesson, startQuestPractice } from './features/quest-launcher.js';
import './features/streak.js';
import './habit/goal.js';
import { clearFilters, openCurrentLesson, openPoolSource, renderHome, restoreStreak, toggleHomeMore } from './habit/home.js';
import { learnSwipe, speakLearnWord, startLearnSession, startTodayReview } from './habit/learn.js';
import { acceptReviewAnswer, flipReviewCard, pickReviewOption, rateReview, speakReviewWord, startReviewSession, submitReviewAnswer } from './habit/review.js';
import { toggleRomajiPeek } from './ui/romaji-peek.js';
import { RENAMED_WORDS, seedSrsAll } from './core/storage.js';
import { setGoalDate, setPathGoalDate, setPathTarget, showGoalScreen } from './goal/view.js';
import { setDirection, setPracticeOption, toggleDockSettings } from './library/dock.js';
import './library/filters.js';
import { applyFilters, initLibraryEvents, renderDashboard, selectNone, switchViewTab, toggleSelectAll } from './library/list.js';
import { clearDiff, clearLessons, closeFilterMenu, closeLibraryOverlays, onTagSearch, setDayFilter, setLessonFilter, setListFilter, setSort, setStatusFilter, setTags, toggleDiff, toggleFilterMenu, toggleLesson, toggleTag } from './library/menus.js';
import { deletePlaylist, expandPlaylist, savePlaylist } from './library/playlists.js';
import { checkAnswer, checkHardcoreAnswer, checkSentenceAnswer, confirmQuit, finishSession, manualNextQuestion, revealHardcoreAnswer, setLearnedRating, speakQuestionWord, startNextRound, startPractice, toggleEye, toggleSentenceTranslation } from './practice/engine.js';
import { nextLessonTestRound, practiceLessonTestMissed, startLessonTest } from './practice/lesson-test.js';
import {
  askRestartLessonTest, cancelRestartLessonTest, lessonTestsBack, openLessonTests, practiceLessonMissing, practiceLessonTestMissedWords,
  restartLessonTestFromScreen, startLessonTestFromScreen, toggleLessonTestListen
} from './practice/lesson-tests-screen.js';
import { sbGiveUp, sbPick, sbUnpick } from './practice/sentence-build.js';
import { prevFlashcard3D, rateFlashcard3D, speakFlashcard3D } from './practice/flashcard.js';
import './practice/tts.js';
import { writingHint, writingRestart, writingReveal, writingToggleOutline } from './practice/writing.js';
import './stats/model.js';
import { renderDekiruLessonStats, renderStats, switchStatsTab } from './stats/view.js';
import { practiceWeekWords, shiftWeek, showWeekScreen } from './stats/week.js';
import './ui/confetti.js';
import { openModules, setMode, showScreen } from './ui/screens.js';
import { chooseArea, chooseLang, closeAreaPicker, closeLangSheet, openAreaPicker, openLangSheet } from './ui/nav.js';
import { openPathScreen, pathStepAgain, setPathLevel, startPathStep, togglePathUnit, togglePathUnitsAll } from './path/view.js';
import {
  discardExamRun, examAgain, examClosePart, examDontKnow, examGoto, examInput, examKey, examMove, examNext, examOverview, examPick, examPlay, examReload, examRetry, examScreenBack,
  examShowText, examStartPart, examStep, examSubmit, examToList, examToPath, openExam, openExamLesson, openExamScreen, quitExamQuiz, resumeExam, startExam, toggleExamSetting
} from './exam/practice.js';
import { discardPracticeRun, resumePracticeRun } from './practice/resume.js';
import { discardRound, resumeRound, settleRounds } from './core/round-runs.js';
import './ui/swipe.js';
import { initV6Features, toggleTheme } from './ui/theme.js';
import { initViewportFix } from './ui/viewport-fix.js';
import { guardStart } from './ui/store-error.js';
import { closeDevCenter, closeDevPanel, goToSignIn, openDevCenter, toggleDevDiag, uploadDevData } from './app/dev-panel.js';
import { closeModal, showToast } from './ui/toast.js';

// Az inline HTML eseménykezelők globális függvényeket várnak
Object.assign(window, {
  activateNewSW,
  applyFilters,
  checkAnswer,
  closeGrammar,
  grammarGo,
  openQuest,
  practiceHardestWords,
  openQuestLauncher,
  closeQuestLauncher,
  qlAnyLesson,
  qlSetStatus,
  qlToggleLesson,
  startQuestPractice,
  grammarStep,
  toggleGrammarToc,
  checkHardcoreAnswer,
  checkSentenceAnswer,
  clearAllBookmarks,
  clearLessonFocus,
  openLeeches,
  practiceLessonHard,
  clearDiff,
  clearFilters,
  clearLessons,
  closeFilterMenu,
  closeLibraryOverlays,
  closeModal,
  confirmQuit,
  deletePlaylist,
  doAddWord,
  doImport,
  escHtml,
  expandPlaylist,
  exportData,
  exportSelectedToAnki,
  finishSession,
  googleSignIn,
  importData,
  jsArg,
  learnSwipe,
  manualCloudSync,
  manualNextQuestion,
  onTagSearch,
  openAddModal,
  openCurrentLesson,
  openGrammar,
  openImportModal,
  openPoolSource,
  openReviewQueue,
  openStatsBreakdown,
  openStatsExplanation,
  openWordInspector,
  postponeReviewWord,
  practiceWeekWords,
  prevFlashcard3D,
  rateFlashcard3D,
  renderDashboard,
  renderDekiruLessonStats,
  renderHome,
  renderStats,
  restoreReviewWord,
  restoreStreak,
  replayStrokes,
  revealHardcoreAnswer,
  savePlaylist,
  savePlaylists,
  saveStats,
  saveWords,
  selectNone,
  setDailyGoal,
  setReviewBatch,
  setReviewStyle,
  tapVersion,
  closeDevCenter, closeDevPanel, goToSignIn, openDevCenter, toggleDevDiag, uploadDevData, // a fejlesztői panel
  toggleMixAudio,
  toggleHomeMore, // V13.156: a Kezdőlap Továbbiak szekciója
  downloadReminder,
  setReminderTime,
  setDayFilter,
  setDirection,
  setLearnedRating,
  setLessonFilter,
  setListFilter,
  setMode,
  openLangSheet, closeLangSheet, chooseLang, openAreaPicker, closeAreaPicker, chooseArea, // V13.166: nyelv és tanulási terület
  setPracticeOption,
  setSort,
  setStatusFilter,
  setTags,
  shiftWeek,
  showScreen,
  showToast,
  showWeekScreen,
  signOutCloud,
  speakFlashcard3D,
  speakLearnWord,
  speakQuestionWord,
  startLearnSession,
  startLessonTest,
  startLessonTestFromScreen,
  lessonTestsBack,
  openLessonTests,
  practiceLessonMissing,
  toggleLessonTestListen,
  nextLessonTestRound, practiceLessonTestMissed, askRestartLessonTest, cancelRestartLessonTest, restartLessonTestFromScreen,
  practiceLessonTestMissedWords, // V13.175: a Lecke-zárás részkörei, javítás, újrakezdés
  speakGrammar,
  courseDialogueJp, courseDialoguePlay, courseLinePeek, courseQuickPick, courseSay, toggleCourseRomaji, // V13.148: a lecke-olvasó
  startCourseRound, courseQuizAgain, courseQuizBack, courseQuizGo, courseQuizNext, courseQuizPick, courseQuizPlay, courseQuizRetry, courseQuizShowText, courseQuizSpeak, quitCourseQuiz, // V13.149: a lecke körei
  courseQuizContent, courseQuizNextLesson, // V13.173: a kör végén a következő lépés
  openGrammarScreen,
  openModules,
  grammarScreenBack,
  setGrammarTab,
  practiceHardestConj, practiceHardestGrammar, // V13.146
  // V13.145: ragozás gyakorló
  conjDontKnow, conjNext, conjPick, conjPreview, conjQuizDone, conjRetryWrong, conjScreenBack, conjSubmitTyped, openConjScreen, quitConjQuiz,
  setConjInput, setConjScope, speakConj, startConjRound, toggleConjGroup,
  conjBuildCheck, conjBuildStem, conjBuildSuffix, conjHint, toggleConjTheme, // V13.150: alapigék, Építés, súgó
  // V13.152: számlálók
  counterChoose, counterDontKnow, counterHint, counterNext, counterPick, counterPreview, counterQuizDone, counterRetryWrong, counterScreenBack, counterSubmitTyped,
  openCounterScreen, quitCounterQuiz, setCounterInput, speakCounter, startCounterRound, toggleCounter,
  // V13.153: dátum és idő
  datetimeBuildCheck, datetimeBuildPart, datetimeBuildUnit, datetimeDontKnow, datetimeHint, datetimeNext, datetimePick, datetimePreview, datetimeQuizDone, datetimeRetryWrong,
  datetimeScreenBack, datetimeSubmitTyped, openDatetimeScreen, quitDatetimeQuiz, setDatetimeInput, speakDatetime, startDatetimeRound, toggleDtCategory,
  // V13.157: Mondat-Mester
  openSentenceScreen, quitSentenceQuiz, renderSentenceScreen, sentenceCheck, sentenceDontKnow, sentenceMove, sentenceNext, sentencePick, sentenceQuizDone,
  sentenceRetryWrong, sentenceScreenBack, sentenceSlot, setSentenceCount, setSentenceLevel, setSentenceMode, speakSentence, startSentenceRound,
  toggleSentenceFocus, toggleSentenceHelper,
  // V13.158: Hallás & Kiejtés
  listeningDontKnow, listeningNext, listeningPick, listeningPlay, listeningPreview, listeningQuizDone, listeningReplay, listeningRetryWrong, listeningScreenBack,
  listeningSubmit, openListeningScreen, quitListeningQuiz, setListeningCount, setListeningMode, setListeningTier, startListeningRound, toggleListeningAdaptive,
  // V13.159: Nyelvtani minták
  openPatternsScreen, patternsCheck, patternsDontKnow, patternsHint, patternsMove, patternsNext, patternsPick, patternsPreview, patternsQuizDone, patternsRetryWrong,
  patternsScreenBack, patternsSpeak, patternsSubmit, quitPatternsQuiz, resetPatternsSchedule, setPatternsCategories, setPatternsCount, setPatternsMode, startPatternsRound,
  togglePatternsCategory, togglePatternsLevel, togglePatternsOption,
  // V13.160: Szabad fordítás
  openProductionScreen, productionAccept, productionDontKnow, productionInput, productionKey, productionNext, productionQuizDone, productionRetryWrong,
  productionScreenBack, productionSpeak, productionSubmit, quitProductionQuiz, setProductionCount, startProductionRound, toggleProductionLevel,
  toggleProductionRomaji, toggleProductionSource,
  // V13.163: tanulási út
  openPathScreen, pathStepAgain, setPathLevel, startPathStep, togglePathUnit, togglePathUnitsAll,
  // V13.170: a félbehagyott gyakorlókör
  discardPracticeRun, resumePracticeRun,
  discardRound, resumeRound, // V13.171: a modulok félbehagyott köre
  discardLessonRound, resumeLessonRound, // V13.172: a lecke köre az olvasóból
  // V13.164: dolgozatok (V13.165: próbavizsgák, a részek közti szünet)
  discardExamRun, examAgain, examClosePart, examDontKnow, examGoto, examInput, examKey, examMove, examNext, examOverview, examPick, examPlay, examReload, examRetry, examScreenBack,
  examShowText, examStartPart, examStep, examSubmit, examToList, examToPath, openExam, openExamLesson, openExamScreen, quitExamQuiz, resumeExam, startExam, toggleExamSetting,
  // V13.161: Alap igék
  masuCheckTask, masuDemoSpeak, masuDrillAgain, masuDrillPick, masuNext, masuPickCell, masuPickVerb, masuQuizDone, masuRetryWrong, masuScreenBack, masuSpeak,
  openMasuScreen, quitMasuQuiz, setMasuCount, setMasuDemoPolarity, setMasuDemoTense, setMasuDemoVerb, setMasuMode, setMasuTime, startMasuRound,
  toggleMasuCategory, toggleMasuDemoQuestion, toggleMasuFilter, toggleMasuQuestion, toggleMasuVerb,
  // V13.141: nyelvtan gyakorlás
  grammarQuizAgain, grammarQuizDone, grammarQuizNext, grammarQuizPick, grammarQuizRetry, openGrammarFromQuiz, practiceGrammarUnit, quitGrammarQuiz,
  setGrammarPracticeScope, setGrammarPracticeType, speakGrammarQuiz, startGrammarPractice,
  // V13.139: Kana mód
  kanaSelectBack, openKanaSelect, practiceHardestKana, setKanaInput, setKanaOrder, setKanaSelTable, setKanaTable, speakKana, stepKanaCount,
  toggleKanaChar, toggleKanaDir, toggleKanaGroup, toggleKanaRow,
  kanaDontKnow, kanaMatchPick, kanaNewRound, kanaNext, kanaPick, kanaQuizDone, kanaRetryWrong, kanaSubmitTyped, quitKanaQuiz, startKanaRound,
  // V13.140: kana írás (a kana lapja, a sor írása)
  closeKanaInfo, openKanaInfo, startKanaWriteRow, writeKanaRow,
  // V13.176: Olvasmányok
  finishReading, openReading, readingBack, readingChapter, setReadingLevel, setReadingScript, toggleReadingPara, toggleReadingTr, toggleReadingMark,
  // V13.177: interaktív olvasás (szólap, Szavak, Nyelvtan, tipp, szövegértési kérdések)
  answerReadingQuiz, closeReadingWord, dismissReadingTip, openReadingWord, readingJump, restartReadingQuiz, speakReadingWord, toggleReadingPanel,
  toggleReadingWordFocus,
  // V13.178: szövegbeli kérdések (a sor, az ugrás, a kapcsoló)
  readingInlineJump, toggleReadingInline, toggleReadingInlineMode,
  startNextRound,
  startPractice,
  sbGiveUp,
  sbPick,
  sbUnpick,
  startTodayReview,
  startReviewSession,
  flipReviewCard,
  rateReview,
  submitReviewAnswer,
  pickReviewOption,
  acceptReviewAnswer,
  speakReviewWord,
  toggleRomajiPeek, // V13.142: a romaji csak a szem gombra látszik (ismétlés, tanulás)
  seedSrsAll,
  lexiRenamedWords: RENAMED_WORDS, // V13.18: a firebase-sync.js így a régi alakú felhőszót is párosítja
  showGoalScreen,
  openWordInfo, closeWordInfo, wordInfoBack,
  retryContent, typeSpanishLetter, // a spanyol tananyag letöltése újra; ékezetes betű a válaszmezőbe
  // A spanyol gyakorlómodulok
  esGrammarBack, esModuleBack, esQuizAgain, openEsGrammar, openEsModule, setEsFilter, setEsInput, setEsScope, setEsSize, speakEsExample,
  startEsModule, startEsPoint, toggleVosotros, practiceWeakEsForms, practiceWeakEsPoints,
  esQuizBuildCheck, esQuizDone, esQuizDontKnow, esQuizMove, esQuizNext, esQuizPick, esQuizRetryWrong, esQuizSubmit, quitEsQuiz, speakEsQuiz,
  practiceInspected,
  setGoalDate,
  setPathGoalDate,
  setPathTarget,
  switchStatsTab,
  switchViewTab,
  suspendReviewWord,
  toggleBookmark,
  toggleLessonFocus,
  toggleDiff,
  toggleDockSettings,
  toggleEye,
  toggleFilterMenu,
  toggleLesson,
  toggleSelectAll,
  toggleSentenceTranslation,
  toggleTag,
  toggleTheme,
  writingHint,
  writingRestart,
  writingReveal,
  writingToggleOutline,
});
/* ══════════════════════════════════════════════════════
   DEBUG ÉS BIZTONSÁGI ELLENŐRZÉS
══════════════════════════════════════════════════════ */
console.log("[LexiLearn] V13.177 indítása...");
initV6Features();
initViewportFix(); // V13.20: iOS 26 standalone – a fix sávok ne csússzanak el a billentyűzet után
initLibraryEvents();

/* ══════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════ */
(async () => {
  // HB-04: ha a mentett haladás nem olvasható be, hibaképernyő jön, és semmi más nem indul el
  if (!(await guardStart(loadState))) return;
  settleRounds(); // V13.171: a modulok le nem zárt, nem folytatható vagy lejárt köre a körök közé kerül
})();
