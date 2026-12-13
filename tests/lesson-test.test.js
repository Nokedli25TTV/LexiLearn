// V13.35: Lecke-zárás. Egy Dekiru-lecke szavai egyszer, vegyes kérdésekkel (jelentés, magyarból, gépelés,
// hallás); a végén a "Még nem ül" lista a kérdésfajtával, az első kör eredménye leckénként mentődik,
// 90%-tól a lecke lezárt (a Kezdőlapról eltűnik, a menüben "lezárva").
// V13.124: csak az a lecke zárható, aminek minden szava megtanult; a zárás nem tanít (a szavak adatai nem
// változnak); a hallásos kérdések kikapcsolhatók; a Lecke-zárások képernyő listázza a leckéket és mutatja
// egy lecke zárásainak statisztikáját.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const inLesson = n => w => (Array.isArray(w.lesson) ? w.lesson : [w.lesson]).map(String).includes(String(n));
const text = el => el.textContent.replace(/\s+/g, ' ').trim();

it('Lecke-zárás: csak megtanult lecke, mérés tanítás nélkül, hallás kikapcsolva, Lecke-zárások képernyő', async () => {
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
  expect(text(row)).toContain(`Zárható · ${lesson2.length} szó egyszer, vegyes kérdésekkel`);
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
  expect(text(doc.querySelector('#lt-body .cta-learn'))).toBe(`Zárás indítása · ${lesson2.length} szó`);
  api.toggleLessonTestListen();
  expect(sw().getAttribute('aria-checked')).toBe('false');
  expect(ja.practiceOptions.lessonTestListen).toBe(false);
  expect(text(doc.getElementById('lt-listen-text'))).toContain('jelentés, magyarból és gépelve');
  const before = JSON.stringify(ja.words.map(w => w.stats));
  api.startLessonTestFromScreen();
  const p = ja.practice;
  expect(doc.body.dataset.screen).toBe('practice');
  expect(p).toMatchObject({ lessonTest: 2, origin: 'lessons', listen: false });
  expect([...p.roundWords].sort()).toEqual(lesson2.map(w => w.id).sort());
  const kinds = Object.values(p.mix);
  expect(new Set(kinds)).toEqual(new Set(['meaning', 'reverse', 'typed']));
  const tricky = lesson2.filter(w => /^[~〜]|[~〜]$|\//.test(w.en));
  tricky.forEach(w => expect(['typed', 'listen']).not.toContain(p.mix[w.id]));
  expect(doc.getElementById('round-badge').textContent).toBe('2. lecke zárása');

  // Minden kérdés a saját fajtájával és irányával jelenik meg
  const expectKind = () => {
    const word = ja.words.find(w => w.id === p.roundWords[p.currentIdx]);
    const k = api.LESSON_TEST_KINDS[p.mix[word.id]];
    expect([p.type, p.direction]).toEqual([k.type, k.direction]);
    if (k.type === 'hardcore') expect(doc.getElementById('hardcore-input')).not.toBeNull();
    return word;
  };
  const answer = (word, right) => {
    if (p.type === 'hardcore') {
      if (right) { doc.getElementById('hardcore-input').value = word.en; api.checkHardcoreAnswer(word.id); } else api.revealHardcoreAnswer(word.id);
    } else {
      const correct = p.direction === 'hu-en' ? word.en : word.hu;
      api.checkAnswer(null, right ? correct : null, correct);
    }
  };
  for (let i = 0; i < 3; i++) { p.currentIdx = i; api.showQuestion(); expectKind(); }

  // Az első kérdés rossz, a második jó: a kör számol, de a szavak tanulási adatai nem változnak
  p.currentIdx = 0; api.showQuestion();
  const first = expectKind();
  answer(first, false);
  p.currentIdx = 1; api.showQuestion();
  const second = expectKind();
  answer(second, true);
  expect(p.errorList).toEqual([first.id]);
  expect([p.roundCorrect, p.roundWrong]).toEqual([1, 1]);
  expect(JSON.stringify(ja.words.map(w => w.stats))).toBe(before);

  p.currentIdx = p.roundWords.length;
  p.roundCorrect = p.roundWords.length - 1;
  api.showRoundEnd();
  const pct = Math.round((p.roundWords.length - 1) / p.roundWords.length * 100);
  expect(ja.globalStats.lessonTests['2']).toEqual({
    date: '2026-09-29', pct, total: lesson2.length, best: pct, attempts: 1,
    history: [{ date: '2026-09-29', pct, total: lesson2.length, listen: false }],
    missed: [{ id: first.id, kind: p.mix[first.id] }]
  });
  expect(doc.querySelector('#screen-round-end .round-end').classList.contains('is-lesson-test')).toBe(true);
  expect(doc.getElementById('re-title').textContent).toBe(pct >= 90 ? '2. lecke lezárva' : '2. lecke zárása');
  expect(doc.getElementById('err-title').textContent).toBe('Még nem ül');
  const missed = doc.querySelector('#error-list-items .re-err');
  expect(missed.querySelector('.re-err-word').firstChild.textContent).toBe(first.en);
  expect(missed.querySelector('.re-err-kind').textContent).toBe(api.LESSON_TEST_KINDS[p.mix[first.id]].label);
  expect(doc.getElementById('re-actions').textContent).toContain('Hibásak még egyszer · 1 szó');

  // A hibás szavak köre ugyanazzal a kérdésfajtával; a második kör nem írja felül az eredményt
  api.startNextRound();
  const p2 = ja.practice;
  expect(p2.roundWords).toEqual([first.id]);
  expect(doc.getElementById('round-badge').textContent).toBe('2. kör · hibásak');
  expect(api.LESSON_TEST_KINDS[p2.mix[first.id]].type).toBe(p2.type);
  p2.currentIdx = 1; p2.roundCorrect = 1;
  api.showRoundEnd();
  expect(ja.globalStats.lessonTests['2'].attempts).toBe(1);
  expect(doc.getElementById('re-title').textContent).toBe('A hibásak is mennek');

  // Befejezés: vissza a lecke részleteihez, ahol már látszik az eredmény
  api.finishSession();
  expect(doc.body.dataset.screen).toBe('lessons');
  expect(doc.getElementById('toast').textContent).toContain('2. lecke zárása mentve');
  expect(doc.getElementById('lt-title').textContent).toBe('2. lecke');
  expect([...doc.querySelectorAll('.lt-kpis .kpi-value')].map(text)).toEqual([`${pct}%`, `${pct}%`, '1']);
  expect(text(doc.querySelector('.lt-history'))).toContain(`${lesson2.length} szó · hallás nélkül`);
  expect(text(doc.querySelector('#lt-body .re-err-list'))).toContain(first.en);
  // Lezárt leckénél az újrazárás semleges gomb a statisztika után (korall nélkül)
  expect(text(doc.querySelector(pct >= 90 ? '#lt-body .lt-again' : '#lt-body .cta-learn'))).toBe(`Zárás újra · ${lesson2.length} szó`);
  if (pct >= 90) expect(doc.querySelector('#lt-body .cta-learn')).toBeNull();

  // Előzmény nélküli régi eredmény: egy ismert próbálkozás; az új zárás mellé kerül, a legjobb marad
  api.openLessonTests(1);
  expect([...doc.querySelectorAll('.lt-kpis .kpi-value')].map(text)).toEqual(['95%', '95%', '1']);
  expect(doc.querySelectorAll('.lt-history .perf-row')).toHaveLength(1);
  expect(doc.querySelector('#lt-body .re-err-list')).toBeNull();
  expect(api.startLessonTest(1, { listen: true })).toBe(true);
  const p3 = ja.practice;
  expect(p3.origin).toBe('lessons');
  expect(Object.values(p3.mix)).toContain('listen');
  p3.currentIdx = p3.roundWords.length; p3.roundCorrect = Math.round(p3.roundWords.length * 0.8);
  api.showRoundEnd();
  const pct1 = Math.round(p3.roundCorrect / p3.roundWords.length * 100);
  expect(ja.globalStats.lessonTests['1']).toMatchObject({
    pct: pct1, best: 95, attempts: 2,
    history: [{ date: '2026-09-20', pct: 95, total: lesson1.length }, { date: '2026-09-29', pct: pct1, total: lesson1.length, listen: true }],
    missed: []
  });
  api.finishSession();
  expect(text(doc.getElementById('lt-body'))).toContain('Legutóbb minden szó ült.');

  // Gyakorlás fül: egy lecke kiválasztva → a lecke nyelvtana és a zárás sora; a modulok (V13.155 óta) a Modulok nézetben
  api.setLessonFilter('2');
  const slot = doc.getElementById('lesson-tools-slot');
  expect(slot.hidden).toBe(false);
  expect(text(slot)).toContain('2. lecke zárása');
  expect([...slot.querySelectorAll('button')].map(b => b.getAttribute('onclick')).at(-1)).toBe('openLessonTests(2)');
  expect(slot.querySelector('.module-card')).toBeNull();
  if (pct < 90) expect(text(slot)).toContain(`Legutóbb ${pct}%`);
  api.setLessonFilter('3');
  expect(text(slot)).toContain(`${lesson3All.length - 1} / ${lesson3All.length} szó megtanult · a záráshoz mind kell`);
  api.setLessonFilter('all');
  expect(slot.hidden).toBe(true);
  // Modulok képernyő (V13.174): a Lecke-zárások kártyája az utolsó (a Számonkérés csoportban), a zárások állásával
  api.showScreen('modules');
  const modCards = [...doc.querySelectorAll('#modules-body .module-card')];
  expect(modCards.map(b => b.getAttribute('onclick'))).toEqual(['openGrammarScreen()', 'openPatternsScreen()', 'openSentenceScreen()', 'openProductionScreen()', 'openMasuScreen()', 'openConjScreen()', 'openCounterScreen()', 'openDatetimeScreen()', 'openListeningScreen()', 'openExamScreen()', 'openLessonTests()']);
  // a 2. lecke első köre 90%-tól lezárta a leckét, alatta zárható maradt
  expect(text(modCards.at(-1).querySelector('.module-meta'))).toBe(pct >= 90 ? '2 / 48 lecke lezárva' : '1 lezárva · 1 zárható most');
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
