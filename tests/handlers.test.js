// Minden képernyőn, menüben és gyakorlás-típusban kirajzolt inline eseménykezelő
// (onclick="…", oninput="…", …) létező, window-ra tett függvényt hív.
// Ha egy új gomb olyan függvényt hív, amit a js/main.js nem tesz ki, ez a teszt elbukik.
import { it, expect } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

function collectHandlerCalls(doc) {
  const calls = new Set();
  doc.querySelectorAll('*').forEach(el => {
    for (const attr of el.attributes) {
      if (!/^on[a-z]+$/.test(attr.name)) continue;
      for (const m of attr.value.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)) calls.add(m[2]);
    }
  });
  return calls;
}

it('minden inline eseménykezelő létező window függvényt hív', async () => {
  const { api, win } = await bootApp();
  for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  const seen = new Set();
  const snap = () => collectHandlerCalls(win.document).forEach(n => seen.add(n));

  api.setMode('japanese');
  const ja = win.appData.japanese;
  for (const screen of ['home', 'dashboard', 'stats', 'profile', 'grammar']) { api.showScreen(screen); snap(); }
  api.showScreen('dashboard'); api.setPracticeView('modules'); snap(); api.setPracticeView('words'); // V13.155: a Modulok nézet kártyái
  api.showScreen('dashboard');
  for (const menu of ['lesson', 'status', 'day', 'tags', 'diff', 'list', 'sort']) { api.toggleFilterMenu(menu); snap(); api.closeFilterMenu(); }
  api.toggleDockSettings(true); snap(); api.toggleDockSettings(false);
  api.switchViewTab('sentences'); snap(); api.switchViewTab('words');
  ['topics', 'words', 'history', 'dekiru', 'exams'].forEach(t => { api.showScreen('stats'); api.switchStatsTab(t); snap(); });

  ja.words.slice(0, 12).forEach(w => ja.selectedIds.add(w.id));
  for (const type of ['classic', 'hardcore', 'sentenceFill', 'flashcard3d']) {
    ja.practiceOptions = { type, count: 10, order: 'random' };
    api.showScreen('dashboard'); api.startPractice(); snap();
  }
  api.showRoundEnd(); snap();
  api.showScreen('home'); api.startLearnSession(); snap();
  api.showLearnComplete(); snap();
  api.openAddModal(); snap(); api.closeModal('add-modal');

  // V13.5: esedékes ismétlés (Kezdőlap fő gomb, kártya, értékelő gombok, összegzés)
  ja.words.slice(0, 3).forEach(w => {
    w.stats.learnedAt = '2026-09-01';
    w.stats.srs = { due: '2026-09-28', s: 5, d: 5, last: '2026-09-20', reps: 1, lapses: 0 };
  });
  api.showScreen('home'); snap();
  api.startReviewSession(); snap();
  api.flipReviewCard(); snap();
  api.showReviewComplete(); snap();

  // V13.6: JLPT haladás képernyő (Statisztika kártya már a stats képernyőn látszik japán módban)
  api.showScreen('goal'); snap();

  // V13.13: heti összefoglaló (lapozó, "Gyakorlás ezekkel" gomb) és a Kezdőlap múlt heti sora
  Object.assign(ja.words[5].stats, { totalWrong: 2, streak: 0, lastAttempt: new Date(2026, 8, 22, 12).getTime() });
  ja.globalStats.daily = { ...(ja.globalStats.daily || {}), '2026-09-22': { a: 6, c: 4, k: 0, g: 0, s: 200 } };
  ja.globalStats.studyDays = { ...(ja.globalStats.studyDays || {}), '2026-09-22': true };
  api.showScreen('home'); snap();
  expect(win.document.querySelector('#home-more-rows .wk-link')).not.toBeNull();
  api.showWeekScreen(-1); snap();
  expect(win.document.querySelector('#week-body .wk-practice')).not.toBeNull();
  api.showScreen('home');
  expect(win.document.querySelector('#home-more-rows .wk-link')).toBeNull(); // megnézted, eltűnik

  // V13.9: kandzsi kártya (a hátoldalon a vonássorrend újrajátszás gombja)
  api.setMode('kanji');
  api.showScreen('home'); api.startLearnSession(); snap();
  expect(win.document.querySelector('#learn-card .ks-replay')).not.toBeNull();

  // V13.13: írásgyakorlás (Körvonal, Segítség, Elölről, Nem tudom) és a kandzsi dokk öt típusa
  const kj = win.appData.kanji;
  kj.words.slice(0, 4).forEach(w => kj.selectedIds.add(w.id));
  kj.practiceOptions = { type: 'writing', count: 10, order: 'random' };
  api.showScreen('dashboard'); api.toggleDockSettings(true); snap(); api.toggleDockSettings(false);
  api.startPractice(); snap();
  expect(win.document.querySelector('#question-area .wr-tools')).not.toBeNull();

  // V13.145: ragozás (a képernyő, gépelős és választós kör, eredmény)
  api.setMode('japanese');
  api.openConjScreen(); snap();
  api.startConjRound(); snap();
  api.conjDontKnow(); snap();
  api.setConjInput('choice'); api.startConjRound(); snap();
  for (let i = 0; i < 20 && !win.document.getElementById('screen-conj-quiz').classList.contains('is-end'); i++) { api.conjDontKnow(); api.conjNext(); }
  snap();
  api.quitConjQuiz();
  api.showScreen('stats'); snap(); // V13.146: a nyelvtan és ragozás kártya (gyakorlás ezekkel)

  // V13.152: számlálók (a képernyő, mindhárom válaszadás, a visszajelzés, az eredmény)
  api.openCounterScreen(); snap();
  api.startCounterRound(); snap();
  api.counterDontKnow(); snap();
  api.setCounterInput('two'); api.startCounterRound(); snap();
  api.setCounterInput('type'); api.startCounterRound(); api.counterHint(); snap();
  for (let i = 0; i < 20 && !win.document.getElementById('screen-counter-quiz').classList.contains('is-end'); i++) { api.counterDontKnow(); api.counterNext(); }
  snap();
  api.quitCounterQuiz();

  // V13.153: dátum és idő (a képernyő, mindhárom válaszadás, a visszajelzés, az eredmény)
  api.openDatetimeScreen(); snap();
  api.startDatetimeRound(); snap();
  api.datetimeDontKnow(); snap();
  api.setDatetimeInput('build'); api.runDatetimeItems([{ id: 'm4', item: api.dtItem('m4') }], 'build'); api.datetimeBuildPart(0); api.datetimeBuildUnit(0); snap();
  api.datetimeBuildCheck(); snap();
  api.setDatetimeInput('type'); api.startDatetimeRound(); api.datetimeHint(); snap();
  for (let i = 0; i < 20 && !win.document.getElementById('screen-datetime-quiz').classList.contains('is-end'); i++) { api.datetimeDontKnow(); api.datetimeNext(); }
  snap();
  api.quitDatetimeQuiz();

  // V13.157: Mondat-Mester (a betöltés, a képernyő, mindkét mód, a visszajelzés, az eredmény)
  api.openSentenceScreen(); snap();
  await api.loadSentences(); await wait(0); snap();
  const s1 = api.loadedSentences().find(s => s.id === 's_n5_001');
  api.runSentenceItems([s1], 'particles'); snap();
  api.sentencePick('ga'); api.sentencePick('wo'); api.sentenceCheck(); snap();
  api.sentenceNext(); snap();
  api.runSentenceItems([s1], 'puzzle'); [4, 0, 1, 2, 3].forEach(api.sentenceMove); snap();
  api.sentenceCheck(); snap();
  api.quitSentenceQuiz();

  // V13.158: Hallás & Kiejtés (a képernyő, a három mód, a lejátszás, a visszajelzés, az eredmény)
  api.openListeningScreen(); snap();
  api.toggleListeningAdaptive(); api.setListeningTier('advanced'); api.setListeningCount('5'); snap();
  api.startListeningRound(); api.listeningPlay(); api.listeningPlay(true); snap();
  api.listeningPick(0); api.listeningReplay(); snap();
  api.listeningNext(); api.listeningDontKnow(); snap();
  api.setListeningMode('dictation'); api.startListeningRound();
  win.document.getElementById('lsq-input').value = 'tooka'; api.listeningPreview(); snap();
  api.listeningSubmit(); snap();
  for (let i = 0; i < 20 && !win.document.getElementById('screen-listening-quiz').classList.contains('is-end'); i++) { api.listeningDontKnow(); api.listeningNext(); }
  snap();
  api.listeningRetryWrong(); snap();
  api.quitListeningQuiz();
  api.setListeningMode('pro'); snap();
  await api.loadProSentences(); await wait(0); snap();
  api.startListeningRound(); snap();
  api.quitListeningQuiz();
  api.setListeningMode('recognition');

  // V13.141: nyelvtan gyakorlás (a Nyelvtan panelje, az olvasó vége, a kör, a visszajelzés, az eredmény)
  api.setMode('japanese');
  api.openGrammarScreen(); snap();
  api.openGrammar('n3-ido'); api.grammarGo(9); snap();
  api.practiceGrammarUnit('n3-ido'); snap();
  api.grammarQuizPick(0); snap();
  for (let i = 0; i < 20 && !win.document.getElementById('screen-grammar-quiz').classList.contains('is-end'); i++) { if (!api.grammarQuizState().cur?.done) api.grammarQuizPick(0); api.grammarQuizNext(); }
  snap();
  api.quitGrammarQuiz();

  // V13.139: Kana mód (tábla, gyakorlás beállításai, válogatás, kör, eredmény, statisztika)
  api.setMode('kana');
  for (const screen of ['home', 'dashboard', 'kanasel', 'stats']) { api.showScreen(screen); snap(); }
  api.showScreen('dashboard'); api.startKanaRound(); snap();
  api.kanaDontKnow(); snap();
  for (let i = 0; i < 40 && !win.document.getElementById('screen-kana-quiz').classList.contains('is-end'); i++) { api.kanaDontKnow(); api.kanaNext(); }
  snap();
  api.showScreen('stats'); snap();
  // V13.140: kana írás (a kana lapja, írás-kérdés a körben)
  api.showScreen('home'); api.openKanaInfo('か'); snap(); api.closeKanaInfo();
  api.showScreen('dashboard'); api.toggleKanaDir('write'); snap();
  api.startKanaWriteRow('か'); snap();
  api.quitKanaQuiz();
  api.setMode('japanese');

  expect(seen.size).toBeGreaterThan(40);
  const missing = [...seen].filter(n => typeof win[n] !== 'function' && !['event', 'document'].includes(n));
  expect(missing).toEqual([]);
  // V13.145: a teszt az összes képernyőt bejárja (egyedül ~10 mp); a teljes, párhuzamos futásban ennek többszöröse is lehet
}, 120000);
