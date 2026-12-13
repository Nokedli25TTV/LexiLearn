// V13.35: Lecke-zárás. Egy Dekiru-lecke szavai egyszer, vegyes kérdésekkel (jelentés, magyarból, gépelés,
// hallás); a végén a "Még nem ül" lista a kérdésfajtával, az első kör eredménye leckénként mentődik,
// 90%-tól a lecke lezárt (a Kezdőlapról eltűnik, a menüben "lezárva").
// V13.124: csak az a lecke zárható, aminek minden szava megtanult; a zárás nem tanít (a szavak adatai nem
// változnak); a hallásos kérdések kikapcsolhatók; a Lecke-zárások képernyő listázza a leckéket és mutatja
// egy lecke zárásainak statisztikáját.
// V13.175: a zárás 10 szavas részkörökben halad; az első felmérés után csak a hibás szavak jönnek vissza, és a lecke
// a 90%-nál (felfelé kerekítve) azonnal lezárul. A részletes esetek: lesson-test-run.test.js.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const inLesson = n => w => (Array.isArray(w.lesson) ? w.lesson : [w.lesson]).map(String).includes(String(n));
const text = el => el.textContent.replace(/\s+/g, ' ').trim();

it('Lecke-zárás: csak megtanult lecke, mérés tanítás nélkül, hallás kikapcsolva, részkörök, javítás, Lecke-zárások képernyő', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  api.setMode('japanese');
  const ja = win.appData.japanese;
  // Az 1–2. lecke minden szava megtanult, a 3. leckéből egy még tanulás alatt (2 találat egymás után)
  ja.words.forEach(w => Object.assign(w.stats, {
    introducedAt: undefined, learnedAt: undefined, practiceLearnedAt: undefined, practiceLearnedLegacy: undefined,
    srs: undefined, streak: 0, totalCorrect: 0, totalWrong: 0
  }));
  const lesson1 = ja.words.filter(inLesson(1));
  const lesson2 = ja.words.filter(inLesson(2));
  const lesson3 = ja.words.filter(w => inLesson(3)(w) && !inLesson(2)(w) && !inLesson(1)(w));
  [...lesson1, ...lesson2, ...lesson3].forEach(w => { w.stats.introducedAt = '2026-11-01'; w.stats.practiceLearnedAt = '2026-11-02'; w.stats.streak = 5; });
  const learning = lesson3[0];
  Object.assign(learning.stats, { practiceLearnedAt: undefined, streak: 2 });
  const lesson3All = ja.words.filter(inLesson(3));
  // Az 1. lecke V13.124 előtt lezárva (előzmény nélküli bejegyzés)
  ja.globalStats.lessonTests = { 1: { date: '2026-09-20', pct: 95, total: lesson1.length, best: 95 } };

  // Ajánlás: a legelső zárható, még le nem zárt lecke; a sor a Lecke-zárások részleteit nyitja
  expect(api.lessonReadiness(2)).toMatchObject({ total: lesson2.length, learned: lesson2.length, ready: true });
  expect(api.lessonReadiness(3)).toMatchObject({ total: lesson3All.length, learned: lesson3All.length - 1, ready: false });
  expect(api.lessonReadiness(3).missing.map(w => w.id)).toEqual([learning.id]);
  expect(api.suggestedLessonTest()).toBe(2);
  api.showScreen('home');
  const row = doc.querySelector('#home-more-rows .lesson-test-btn');
  expect(text(row)).toContain('2. lecke zárása');
  expect(text(row)).toContain(`Zárható · ${lesson2.length} szó, 10 szavas részkörökben`);
  expect(row.getAttribute('onclick')).toBe('openLessonTests(2)');

  // A tanulás alatti szót tartalmazó lecke nem zárható
  expect(api.startLessonTest(3)).toBe(false);
  expect(doc.body.dataset.screen).toBe('home');
  expect(doc.getElementById('toast').textContent).toBe('A zárás akkor indul, ha a lecke minden szava megtanult. Még 1 szó hiányzik.');

  // Lecke-zárások: lista könyvenként, állapottal
  api.openLessonTests();
  expect(doc.body.dataset.screen).toBe('lessons');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  expect(doc.getElementById('lt-title').textContent).toBe('Lecke-zárások');
  expect(doc.getElementById('lt-back-label').textContent).toBe('Modulok'); // V13.155
  expect(doc.getElementById('lt-back').getAttribute('aria-label')).toBe('Vissza: Modulok');
  expect([...doc.querySelectorAll('#lt-sub span')].map(text)).toEqual(['1 / 48 lezárva', '1 zárható most']);
  expect([...doc.querySelectorAll('#lt-body .detail-title')].map(text)).toEqual(['Dekiru 1', 'Dekiru 2']);
  const listRow = n => doc.querySelector(`.lt-row[onclick="openLessonTests(${n})"]`);
  expect(listRow(1).classList.contains('is-closed')).toBe(true);
  expect(text(listRow(1))).toContain('Lezárva');
  expect(text(listRow(1))).toContain('95%');
  expect(listRow(2).classList.contains('is-ready')).toBe(true);
  expect(text(listRow(2))).toContain(`Zárható · ${lesson2.length} szó`);
  expect(listRow(3).classList.contains('is-waiting')).toBe(true);
  expect(text(listRow(3))).toContain(`Még nem zárható ${lesson3All.length - 1} / ${lesson3All.length}`);
  expect(listRow(30).classList.contains('is-waiting')).toBe(true);

  // Nem zárható lecke részletei: a hiányzó szó, gyakorlás az indító lappal, nincs indító gomb
  api.openLessonTests(3);
  expect(doc.getElementById('lt-title').textContent).toBe('3. lecke');
  expect(doc.getElementById('lt-back-label').textContent).toBe('Lecke-zárások');
  expect(text(doc.querySelector('#lt-body .goal-count'))).toBe(`${lesson3All.length - 1} / ${lesson3All.length}`);
  const missingRow = doc.querySelector('.lt-missing .hw-row');
  expect([missingRow.querySelector('b'), missingRow.querySelector('.hw-main span'), missingRow.querySelector('.hw-side')].map(text))
    .toEqual([learning.en, learning.hu, '2 / 5 egymás után']);
  expect(doc.querySelector('#lt-body .cta-learn')).toBeNull();
  expect(text(doc.querySelector('#lt-body .hw-practice'))).toBe('Gyakorlás ezekkel · 1 szó');
  const launched = [];
  const realLauncher = win.openQuestLauncher;
  win.openQuestLauncher = o => launched.push(o);
  api.practiceLessonMissing();
  win.openQuestLauncher = realLauncher;
  expect(launched).toEqual([{ title: '3. lecke: hiányzó szavak', fixedIds: [learning.id], fixedLabel: 'A még nem megtanult szavak' }]);
  api.lessonTestsBack();
  expect(doc.getElementById('lt-title').textContent).toBe('Lecke-zárások');

  // Zárható lecke: a hallásos kérdések kikapcsolhatók (módonként mentődik), majd indítás a képernyőről
  api.openLessonTests(2);
  const sw = () => doc.getElementById('lt-listen-switch');
  expect(sw().getAttribute('aria-checked')).toBe('true');
  expect(text(doc.querySelector('#lt-body .cta-learn'))).toBe(`Lecke-zárás indítása · ${lesson2.length} szó`);
  expect(text(doc.getElementById('lt-listen-text'))).toContain('A lezáráshoz 59 helyes válasz kell (90%)');
  api.toggleLessonTestListen();
  expect(sw().getAttribute('aria-checked')).toBe('false');
  expect(ja.practiceOptions.lessonTestListen).toBe(false);
  expect(text(doc.getElementById('lt-listen-text'))).toContain('jelentés, magyarból és gépelve');
  const before = JSON.stringify(ja.words.map(w => w.stats));
  const restoresBefore = api.restoresLeft();
  api.startLessonTestFromScreen();
  const P = () => ja.practice;
  const run2 = () => ja.globalStats.lessonTestRuns?.['2'];
  expect(doc.body.dataset.screen).toBe('practice');
  // V13.175: a lecke minden szava egyszer, összekeverve, 10 szavas részkörökben (65 = 6 × 10 + 5)
  expect(P()).toMatchObject({ lessonTest: 2, origin: 'lessons', listen: false, phase: 'assess', chunk: 1, chunks: 7, runId: run2().id });
  expect([...run2().ids].sort()).toEqual(lesson2.map(w => w.id).sort());
  expect(P().roundWords).toEqual(run2().ids.slice(0, 10));
  expect(P().mix).toEqual(run2().kinds);
  const kinds = Object.values(run2().kinds);
  expect(new Set(kinds)).toEqual(new Set(['meaning', 'reverse', 'typed']));
  const tricky = lesson2.filter(w => /^[~〜]|[~〜]$|\//.test(w.en));
  tricky.forEach(w => expect(['typed', 'listen']).not.toContain(run2().kinds[w.id]));
  expect(doc.getElementById('round-badge').textContent).toBe('1 / 7 részkör');

  // Minden kérdés a saját fajtájával és irányával jelenik meg
  const expectKind = () => {
    const p = P();
    const word = ja.words.find(w => w.id === p.roundWords[p.currentIdx]);
    const k = api.LESSON_TEST_KINDS[p.mix[word.id]];
    expect([p.type, p.direction]).toEqual([k.type, k.direction]);
    if (k.type === 'hardcore') expect(doc.getElementById('hardcore-input')).not.toBeNull();
    return word;
  };
  const answer = (word, right) => {
    const p = P();
    if (p.type === 'hardcore') {
      if (right) { doc.getElementById('hardcore-input').value = word.en; api.checkHardcoreAnswer(word.id); } else api.revealHardcoreAnswer(word.id);
    } else {
      const correct = p.direction === 'hu-en' ? word.en : word.hu;
      api.checkAnswer(null, right ? correct : null, correct);
    }
  };
  // Válasz, majd továbblépés, ahogy a Tovább gomb (helyes válasznál az időzítő) teszi
  const step = right => {
    const word = expectKind();
    answer(word, right);
    const p = P();
    p.currentIdx++;
    if (p.currentIdx >= p.roundWords.length) api.showRoundEnd(); else api.showQuestion();
    return word;
  };
  const buttons = () => [...doc.querySelectorAll('#re-actions button')].map(text);

  // Az első kérdés rossz, a második jó: a kör és a folyamat számol, de a szavak tanulási adatai nem változnak
  const first = step(false);
  const second = step(true);
  expect(P().errorList).toEqual([first.id]);
  expect([P().roundCorrect, P().roundWrong]).toEqual([1, 1]);
  expect(run2()).toMatchObject({ right: [second.id], wrong: [first.id] });
  expect(JSON.stringify(ja.words.map(w => w.stats))).toBe(before);

  // Az első részkör többi szava jó: részkör vége, még nem végeredmény (eredmény sem mentődik)
  while (doc.body.dataset.screen === 'practice') step(true);
  expect(doc.body.dataset.screen).toBe('roundend');
  expect(ja.globalStats.lessonTests['2']).toBeUndefined();
  expect(doc.querySelector('#screen-round-end .round-end').classList.contains('is-lesson-test')).toBe(true);
  expect(doc.getElementById('re-title').textContent).toBe('1. részkör kész');
  expect(doc.getElementById('re-subtitle').textContent).toBe('9 / 10 helyes. A lecke 10 / 65 szava ellenőrizve, ez még nem a végeredmény.');
  expect(doc.getElementById('re-score-label').textContent).toBe('Lecke-zárás');
  expect(text(doc.getElementById('re-count'))).toBe('10 / 65 szó');
  expect(doc.getElementById('err-title').textContent).toBe('Javításra félretéve · 1');
  const missed = doc.querySelector('#error-list-items .re-err');
  expect(missed.querySelector('.re-err-word').firstChild.textContent).toBe(first.en);
  expect(missed.querySelector('.re-err-kind').textContent).toBe(api.LESSON_TEST_KINDS[run2().kinds[first.id]].label);
  expect(buttons()).toEqual(['Következő részkör · 2 / 7', 'Később folytatom']);

  // A következő részkör ugyanabban a gyakorlásban: a következő 10 szó, ugyanazokkal a kérdésfajtákkal
  api.nextLessonTestRound();
  expect(P()).toMatchObject({ roundNumber: 2, chunk: 2, phase: 'assess', errorList: [] });
  expect(P().roundWords).toEqual(run2().ids.slice(10, 20));
  expect(doc.getElementById('round-badge').textContent).toBe('2 / 7 részkör');
  // A felmérés többi része: még 7 hibás (összesen 8), a többi jó → 57 / 65 = 87%, a lezáráshoz 59 kell
  let wrongLeft = 7;
  while (run2().right.length + run2().wrong.length < 65) {
    if (doc.body.dataset.screen === 'roundend') api.nextLessonTestRound();
    const ok = wrongLeft === 0;
    if (!ok) wrongLeft--;
    step(ok);
  }
  expect(doc.body.dataset.screen).toBe('roundend');
  expect(P().chunk).toBe(7);
  expect(run2()).toMatchObject({ firstRight: 57 });
  expect(ja.globalStats.lessonTests['2']).toEqual({
    date: '2026-09-29', pct: 87, total: lesson2.length, best: 87, attempts: 1,
    history: [{ date: '2026-09-29', pct: 87, total: lesson2.length, listen: false, first: 87 }],
    missed: run2().wrong.map(id => ({ id, kind: run2().kinds[id] })), run: run2().id
  });
  expect(doc.getElementById('re-title').textContent).toBe('Első felmérés kész');
  expect(doc.getElementById('re-subtitle').textContent).toBe('57 / 65 helyes, elsőre 87%. A 90%-os lezáráshoz még 2 helyes válasz kell.');
  expect(text(doc.getElementById('re-count'))).toBe('57 / 59 helyes kell');
  expect(doc.getElementById('err-title').textContent).toBe('Javítandó · 8');
  expect(buttons()).toEqual(['Hibás szavak javítása · 8 szó', 'Később folytatom']);

  // Később folytatom: vissza a lecke részleteihez, a folyamat megmarad (javításra vár)
  api.finishSession();
  expect(doc.body.dataset.screen).toBe('lessons');
  expect(doc.getElementById('toast').textContent).toBe('Mentve · még 2 helyes kell a lezáráshoz');
  expect(doc.getElementById('lt-title').textContent).toBe('2. lecke');
  expect(text(doc.querySelector('.lt-run-title'))).toBe('Javításra vár · elsőre 87%');
  expect(text(doc.querySelector('#lt-body .lt-run .cta-learn'))).toBe('Hibás szavak javítása · 8 szó');
  expect([...doc.querySelectorAll('.lt-kpis .kpi-value')].map(text)).toEqual(['87%', '87%', '1']);
  expect(text(doc.querySelector('.lt-history'))).toContain(`${lesson2.length} szó · hallás nélkül`);
  expect(text(doc.querySelector('#lt-body .re-err-list'))).toContain(first.en);

  // Javítás: csak a hibás szavak; egy újabb hiba után a második helyes válasznál a lecke azonnal lezárul
  // (59 / 65 = 90%), a kör maradéka már nem jön
  api.startLessonTestFromScreen();
  expect(P()).toMatchObject({ phase: 'fix', fixNo: 1, roundNumber: 1 });
  expect([...P().roundWords].sort()).toEqual([...run2().wrong].sort());
  expect(doc.getElementById('round-badge').textContent).toBe('1. javítókör');
  const again = step(false);
  expect(run2().wrong.at(-1)).toBe(again.id);
  const fixed = [step(true), step(true)];
  expect(doc.body.dataset.screen).toBe('roundend');
  expect(run2()).toBeUndefined();
  expect(P().roundWords).toHaveLength(3);
  expect(api.isLessonClosed(2)).toBe(true);
  expect(ja.globalStats.lessonTests['2']).toMatchObject({
    pct: 90, best: 90, attempts: 1, history: [{ date: '2026-09-29', pct: 90, total: lesson2.length, listen: false, first: 87 }]
  });
  expect(ja.globalStats.lessonTests['2'].missed).toHaveLength(6);
  // a kijavított szó egyszer számít és kikerül a hibásak közül; a még hibás marad
  const missedIds = ja.globalStats.lessonTests['2'].missed.map(m => m.id);
  fixed.forEach(w => expect(missedIds).not.toContain(w.id));
  expect(missedIds).toContain(again.id);
  expect(doc.getElementById('re-title').textContent).toBe('2. lecke lezárva');
  expect(doc.getElementById('re-subtitle').textContent).toBe(`59 / 65 helyes, 90%. Elsőre 87%, a javítással 2 szó jött rendbe. A lezárásért kaptál egy konzisztencia-visszaállítást (most ${restoresBefore + 1} van).`);
  expect(api.restoresLeft()).toBe(restoresBefore + 1);
  expect(doc.getElementById('err-title').textContent).toBe('Még nem ült · 6');
  expect(buttons()).toEqual(['Befejezés', 'Gyakorlás ezekkel · 6 szó']);
  expect(JSON.stringify(ja.words.map(w => w.stats))).toBe(before);

  // Befejezés: vissza a lecke részleteihez, ahol már látszik az eredmény
  api.finishSession();
  expect(doc.body.dataset.screen).toBe('lessons');
  expect(doc.getElementById('toast').textContent).toContain('2. lecke lezárva');
  expect(doc.getElementById('lt-title').textContent).toBe('2. lecke');
  expect([...doc.querySelectorAll('.lt-kpis .kpi-value')].map(text)).toEqual(['90%', '90%', '1']);
  expect(text(doc.querySelector('.lt-history'))).toContain(`${lesson2.length} szó · hallás nélkül · elsőre 87%`);
  expect(doc.querySelectorAll('#lt-body .re-err-list .re-err')).toHaveLength(6);
  // Lezárt leckénél az újrazárás semleges gomb a statisztika után (korall nélkül)
  expect(text(doc.querySelector('#lt-body .lt-again'))).toBe(`Zárás újra · ${lesson2.length} szó`);
  expect(doc.querySelector('#lt-body .cta-learn')).toBeNull();
  // A még hibás szavak gyakorlása a közös indítóval (ez már tanít)
  const launchedMissed = [];
  win.openQuestLauncher = o => launchedMissed.push(o);
  api.practiceLessonTestMissedWords();
  win.openQuestLauncher = realLauncher;
  expect(launchedMissed).toEqual([{ title: '2. lecke: nem ült', fixedIds: ja.globalStats.lessonTests['2'].missed.map(m => m.id), fixedLabel: 'A zárásban hibás szavak' }]);

  // Előzmény nélküli régi eredmény: egy ismert próbálkozás; az új zárás mellé kerül, a legjobb marad
  api.openLessonTests(1);
  expect([...doc.querySelectorAll('.lt-kpis .kpi-value')].map(text)).toEqual(['95%', '95%', '1']);
  expect(doc.querySelectorAll('.lt-history .perf-row')).toHaveLength(1);
  expect(doc.querySelector('#lt-body .re-err-list')).toBeNull();
  expect(api.startLessonTest(1, { listen: true })).toBe(true);
  const run1 = () => ja.globalStats.lessonTestRuns?.['1'];
  expect(P().origin).toBe('lessons');
  expect(Object.values(run1().kinds)).toContain('listen');
  const assess = wrong => {
    let left = wrong;
    while (run1() && run1().right.length + run1().wrong.length < lesson1.length) {
      if (doc.body.dataset.screen === 'roundend') api.nextLessonTestRound();
      const ok = left === 0;
      if (!ok) left--;
      step(ok);
    }
  };
  assess(12); // 46 / 58 = 79%
  expect(ja.globalStats.lessonTests['1']).toMatchObject({
    pct: 79, best: 95, attempts: 2,
    history: [{ date: '2026-09-20', pct: 95, total: lesson1.length }, { date: '2026-09-29', pct: 79, total: lesson1.length, listen: true, first: 79 }]
  });
  expect(ja.globalStats.lessonTests['1'].missed).toHaveLength(12);
  api.finishSession();
  // Újrakezdés a lapon belüli megerősítéssel: a folyamat elvész, a régi eredmények megmaradnak; az új zárás
  // hibátlan, a lecke már korábban is lezárt volt, ezért nem jár újabb visszaállítás
  expect(text(doc.querySelector('.lt-run-title'))).toBe('Újrazárás folyamatban · elsőre 79%');
  api.askRestartLessonTest();
  expect(text(doc.getElementById('lt-confirm-text'))).toBe(`Az eddigi ${lesson1.length} válasz ebből a zárásból elvész, a korábbi eredményeid megmaradnak. Újrakezded?`);
  api.cancelRestartLessonTest();
  expect(doc.getElementById('lt-confirm-text')).toBeNull();
  expect(doc.querySelector('#lt-body .lt-restart')).not.toBeNull();
  const oldRun = run1().id;
  api.askRestartLessonTest();
  api.restartLessonTestFromScreen();
  expect(run1().id).not.toBe(oldRun);
  expect(P()).toMatchObject({ chunk: 1, phase: 'assess', runId: run1().id });
  const restores = api.restoresLeft();
  assess(0);
  expect(run1()).toBeUndefined();
  expect(api.restoresLeft()).toBe(restores);
  expect(ja.globalStats.lessonTests['1']).toMatchObject({ pct: 100, best: 100, attempts: 3, missed: [] });
  expect(ja.globalStats.lessonTests['1'].history).toHaveLength(3);
  api.finishSession();
  expect(text(doc.getElementById('lt-body'))).toContain('Legutóbb minden szó ült.');

  // Gyakorlás fül: egy lecke kiválasztva → a lecke nyelvtana és a zárás sora; a modulok (V13.155 óta) a Modulok nézetben
  api.setLessonFilter('2');
  const slot = doc.getElementById('lesson-tools-slot');
  expect(slot.hidden).toBe(false);
  expect(text(slot)).toContain('2. lecke zárása');
  expect([...slot.querySelectorAll('button')].map(b => b.getAttribute('onclick')).at(-1)).toBe('openLessonTests(2)');
  expect(slot.querySelector('.module-card')).toBeNull();
  expect(text(slot)).toContain('Lezárva · legjobb 90%');
  api.setLessonFilter('3');
  expect(text(slot)).toContain(`${lesson3All.length - 1} / ${lesson3All.length} szó megtanult · a záráshoz mind kell`);
  api.setLessonFilter('all');
  expect(slot.hidden).toBe(true);
  // Modulok képernyő (V13.174): a Lecke-zárások kártyája az utolsó (a Számonkérés csoportban), a zárások állásával
  api.showScreen('modules');
  const modCards = [...doc.querySelectorAll('#modules-body .module-card')];
  expect(modCards.map(b => b.getAttribute('onclick'))).toEqual(['openGrammarScreen()', 'openPatternsScreen()', 'openSentenceScreen()', 'openProductionScreen()', 'openMasuScreen()', 'openConjScreen()', 'openCounterScreen()', 'openDatetimeScreen()', 'openListeningScreen()', 'openExamScreen()', 'openLessonTests()']);
  // a 2. lecke a javítással 90%-on lezárult
  expect(text(modCards.at(-1).querySelector('.module-meta'))).toBe('2 / 48 lecke lezárva');
  api.showScreen('dashboard');

  // Lezárt lecke: a Kezdőlapról eltűnik, a menüben és a Statisztikában "lezárva"
  ja.globalStats.lessonTests['2'] = { date: '2026-09-29', pct: 95, total: lesson2.length, best: 95 };
  expect(api.isLessonClosed(2)).toBe(true);
  expect(api.suggestedLessonTest()).toBeNull();
  api.showScreen('home');
  expect(doc.querySelector('#home-more-rows .lesson-test-btn')).toBeNull();
  expect(api.lessonMenuHtml()).toMatch(/2\. lecke[\s\S]*?lezárva/);
  api.setLessonFilter('2');
  expect(text(slot)).toContain('Lezárva · legjobb 95%');
  api.renderDekiruLessonStats();
  expect(doc.getElementById('dekiru-lesson-list').textContent).toContain('lezárva 95%');
  // V13.132: a Statisztika Dekiru-fülén is ott a belépő
  const statsEntry = doc.querySelector('#dekiru-tests-slot .lesson-test-btn');
  expect(text(statsEntry)).toContain('Lecke-zárások');
  expect(statsEntry.getAttribute('onclick')).toBe('openLessonTests()');

  // Sima gyakorlás: a válasz továbbra is tanít (egymás utáni találat, összes helyes)
  const plain = lesson3All.find(w => w.id === learning.id);
  ja.practice = { type: 'classic', direction: 'en-hu', roundNumber: 1, roundWords: [plain.id], currentIdx: 0, errorList: [], roundCorrect: 0, roundWrong: 0,
    sessionCorrect: 0, sessionWrong: 0, roundStartTime: Date.now(), sessionStartTime: Date.now(), currentSentenceObj: null };
  api.showScreen('practice');
  api.showQuestion();
  api.checkAnswer(null, plain.hu, plain.hu);
  expect([plain.stats.streak, plain.stats.totalCorrect]).toEqual([3, 1]);
  ja.practice.currentIdx = 1;
  api.showRoundEnd();
  expect(doc.querySelector('#screen-round-end .round-end').classList.contains('is-lesson-test')).toBe(false);

  // Angol módban nincs Lecke-zárás: a képernyő helyett a Kezdőlap nyílik (V13.174), a képernyő maga ezt mondja
  api.setMode('english');
  expect(api.suggestedLessonTest()).toBeNull();
  expect(doc.getElementById('lesson-tools-slot').hidden).toBe(true);
  api.openLessonTests();
  expect(doc.body.dataset.screen).toBe('home');
  api.renderLessonsScreen();
  expect(text(doc.getElementById('lt-body'))).toContain('japán módra');
  api.setMode('japanese');
  api.openLessonTests();
  expect(doc.body.dataset.screen).toBe('lessons');
  expect(doc.getElementById('lt-title').textContent).toBe('Lecke-zárások');
});
