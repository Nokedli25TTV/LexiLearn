// V13.175: a Lecke-zárás részkörökben (js/practice/lesson-test-run.js, js/practice/lesson-test.js).
// - 10 szavas részkörök, az 1–2 szavas maradék az utolsó részkörbe kerül; az első felmérés minden szót egyszer kérdez,
//   rögzített sorrendben.
// - A 90% a teljes leckére számít, felfelé kerekítve (60 → 54, 70 → 63, 75 → 68, 80 → 72); pontosan a küszöbnél lezár.
// - A felmérés után csak a hibás szavak jönnek vissza, legfeljebb 10-esével; a kijavított szó egyszer számít, a helyes
//   szó nem kerül vissza.
// - A folyamat válaszonként mentődik a japán statisztikába (szinkronizál); kilépés, újratöltés, részkörök közti szünet
//   után a jó helyen folytatódik; a kérdésfajták és a hallás beállítása megmarad; a szavak adatai nem változnak.
// - A tárolt adatot ellenőrizzük: sérült folyamat nincs, megváltozott szólistájú nem folytatható; a régi eredmények
//   épek maradnak, a jutalom egyszer jár.
import { beforeAll, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import {
  answerRun, checkRun, chunkSizes, chunksOf, createRun, lessonTestNeed, nextRoundIds, recordAssessment, runProgress, updateAttempt
} from '../js/practice/lesson-test-run.js';

const KEY = 'lexi_practice_run_japanese';
const words = n => Array.from({ length: n }, (_, i) => ({ id: `ja_w${i}`, en: `w${i}`, hu: `szó ${i}` }));
const newRun = (n, opts = {}) => createRun(9, words(n), { listen: true, offset: 0, now: 1_700_000_000_000, nonce: 'abc', ...opts });

// A teljes első felmérés: a hibásnak jelölt szavak rosszak, a többi jó; visszaadja a kérdezés sorrendjét körönként
function assess(run, isWrong = () => false) {
  const rounds = [];
  for (let guard = 0; guard < 100 && runProgress(run).phase === 'assess'; guard++) {
    const ids = nextRoundIds(run);
    rounds.push(ids);
    ids.forEach(id => answerRun(run, id, !isWrong(id)));
  }
  return rounds;
}

describe('számítás (DOM nélkül)', () => {
  it('részkörök: 10-esével, a kis utolsó részkör nincs kitöltve, az 1–2 szavas maradék az előzőbe kerül', () => {
    expect(chunkSizes(60)).toEqual([10, 10, 10, 10, 10, 10]);
    expect(chunkSizes(65)).toEqual([10, 10, 10, 10, 10, 10, 5]);
    expect(chunkSizes(70)).toEqual([10, 10, 10, 10, 10, 10, 10]);
    expect(chunkSizes(75)).toEqual([10, 10, 10, 10, 10, 10, 10, 5]);
    expect(chunkSizes(80)).toEqual([10, 10, 10, 10, 10, 10, 10, 10]);
    expect(chunkSizes(73)).toEqual([10, 10, 10, 10, 10, 10, 10, 3]);
    expect(chunkSizes(41)).toEqual([10, 10, 10, 11]);
    expect(chunkSizes(42)).toEqual([10, 10, 10, 12]);
    expect(chunkSizes(31)).toEqual([10, 10, 11]);
    expect(chunkSizes(29)).toEqual([10, 10, 9]);
    expect(chunkSizes(12)).toEqual([12]);
    expect(chunkSizes(7)).toEqual([7]);
    expect(chunkSizes(1)).toEqual([1]);
    expect(chunkSizes(0)).toEqual([]);
    for (let n = 1; n <= 200; n++) {
      const sizes = chunkSizes(n);
      expect(sizes.reduce((a, b) => a + b, 0)).toBe(n);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(12);
      if (n >= 3) expect(Math.min(...sizes)).toBeGreaterThanOrEqual(3);
    }
    const ids = words(65).map(w => w.id);
    expect(chunksOf(ids).flat()).toEqual(ids);
    expect(chunksOf(ids).at(-1)).toEqual(ids.slice(60));
  });

  it('a 90% a teljes leckére, felfelé kerekítve, egész számokkal', () => {
    expect([60, 65, 70, 75, 80].map(lessonTestNeed)).toEqual([54, 59, 63, 68, 72]);
    expect([29, 39, 48, 49, 58, 77].map(lessonTestNeed)).toEqual([27, 36, 44, 45, 53, 70]);
    for (let n = 1; n <= 300; n++) {
      const need = lessonTestNeed(n);
      expect(need * 100).toBeGreaterThanOrEqual(n * 90);
      expect((need - 1) * 100).toBeLessThan(n * 90);
    }
    expect(lessonTestNeed(0)).toBe(0);
    expect(lessonTestNeed(-5)).toBe(0);
  });

  it('az első felmérés minden szót pontosan egyszer kérdez, rögzített részkör-sorrendben', () => {
    const run = newRun(73);
    const rounds = assess(run);
    expect(rounds).toEqual(chunksOf(run.ids));
    expect(rounds.flat()).toEqual(run.ids);
    expect(new Set(rounds.flat()).size).toBe(73);
    expect(runProgress(run)).toMatchObject({ phase: 'pass', asked: 73, right: 73, chunksDone: 8, chunks: 8 });
    // a már megkérdezett szó újabb válasza nem számít
    const again = newRun(20);
    expect(answerRun(again, again.ids[0], false).changed).toBe(true);
    expect(answerRun(again, again.ids[0], true)).toEqual({ changed: false, assessed: false, passed: false });
    expect(answerRun(again, 'ja_nincs', true).changed).toBe(false);
    expect(again).toMatchObject({ right: [], wrong: [again.ids[0]] });
    // félbehagyott részkör: a következő kör ugyanannak a részkörnek a még nem kérdezett szavai
    answerRun(again, again.ids[1], true);
    expect(nextRoundIds(again)).toEqual(again.ids.slice(2, 10));
    expect(runProgress(again)).toMatchObject({ phase: 'assess', chunk: 1, chunksDone: 0, asked: 2 });
  });

  it('pontosan 90%-nál lezár; alatta csak a hibás szavak mennek javításra, legfeljebb 10-esével', () => {
    // 70 szó, 63 helyes: pontosan 90%, a felmérés végén lezárható
    const exact = newRun(70);
    const exactWrong = new Set(exact.ids.slice(0, 7));
    let last;
    exact.ids.forEach(id => { last = answerRun(exact, id, !exactWrong.has(id)); });
    expect(last).toEqual({ changed: true, assessed: true, passed: true });
    expect(runProgress(exact)).toMatchObject({ right: 63, need: 63, missing: 0, pct: 90, phase: 'pass' });
    expect(nextRoundIds(exact)).toEqual([]);

    // 70 szó, 59 helyes (84%): 11 hibás, 4 javítás kell; csak a hibás szavak jönnek, 10-esével
    const run = newRun(70);
    const wrong = new Set(run.ids.filter((_, i) => i % 6 === 0)); // 12 szó
    wrong.delete(run.ids[0]);
    expect(wrong.size).toBe(11);
    assess(run, id => wrong.has(id));
    expect(runProgress(run)).toMatchObject({ phase: 'fix', right: 59, wrong: 11, need: 63, missing: 4, pct: 84, firstPct: 84 });
    expect(run.firstRight).toBe(59);
    const fix1 = nextRoundIds(run);
    expect(fix1).toHaveLength(10);
    fix1.forEach(id => expect(wrong.has(id)).toBe(true));
    // a még hibás szó a lista végére kerül: a következő javítókör a még nem próbáltakkal kezd
    expect(answerRun(run, fix1[0], false)).toEqual({ changed: true, assessed: false, passed: false });
    expect(run.wrong.at(-1)).toBe(fix1[0]);
    expect(nextRoundIds(run)[0]).toBe(fix1[1]);
    // 4 javítás után lezárható; a kijavított szó egyszer számít, a helyes szó nem kerül vissza
    const results = fix1.slice(1, 5).map(id => answerRun(run, id, true));
    expect(results.map(r => r.passed)).toEqual([false, false, false, true]);
    expect(runProgress(run)).toMatchObject({ right: 63, wrong: 7, phase: 'pass', pct: 90 });
    expect(answerRun(run, fix1[1], true).changed).toBe(false);
    expect(answerRun(run, run.right[0], false).changed).toBe(false);
    expect(run.right).toHaveLength(63);
    expect(new Set([...run.right, ...run.wrong]).size).toBe(70);
  });

  it('a tárolt folyamat ellenőrzése: hibás adat nincs, megváltozott szólista nem folytatható', () => {
    const run = newRun(30);
    const ids = run.ids;
    const copy = () => JSON.parse(JSON.stringify(run));
    expect(checkRun(copy(), 9, ids)).toEqual({ status: 'ok', run: copy() });
    expect(checkRun(copy(), 9, [...ids].reverse()).status).toBe('ok'); // a sorrend a folyamaté
    expect(checkRun(copy(), 9, ids.slice(1)).status).toBe('changed');
    expect(checkRun(copy(), 9, [...ids, 'ja_uj']).status).toBe('changed');
    const bad = [
      null, [], 'x', { ...copy(), v: 2 }, { ...copy(), lesson: 8 }, { ...copy(), lesson: '9' }, { ...copy(), id: 5 },
      { ...copy(), ids: [] }, { ...copy(), ids: [...ids.slice(1), ids[1]] }, { ...copy(), ids: [...ids.slice(1), 7] },
      { ...copy(), right: [ids[0]], wrong: [ids[0]] }, { ...copy(), right: ['ja_idegen'] }, { ...copy(), right: [ids[0], ids[0]] },
      { ...copy(), right: 'x' }, { ...copy(), kinds: { ...run.kinds, [ids[0]]: 'drawing' } }, { ...copy(), kinds: {} },
      { ...copy(), kinds: { ...run.kinds, [ids[0]]: 'toString' } }, { ...copy(), listen: 'igen' },
      { ...copy(), listen: false, kinds: { ...run.kinds, [ids[0]]: 'listen' } },
      { ...copy(), fixRounds: -1 }, { ...copy(), started: 'tegnap' }, { ...copy(), updated: NaN },
      { ...copy(), firstRight: 3 }, // a felmérés még nem kész
      { ...copy(), right: [...ids], firstRight: null } // kész felmérés első eredmény nélkül
    ];
    bad.forEach(raw => expect(checkRun(raw, 9, ids)).toBeNull());
    // JSON-on (szinkronon) át is ugyanaz
    const done = newRun(12);
    assess(done, id => id === done.ids[3]);
    expect(checkRun(JSON.parse(JSON.stringify(done)), 9, done.ids)?.status).toBe('ok');
  });

  it('eredmények: a régi bejegyzés és a legjobb megmarad, a javítás a próbálkozást frissíti', () => {
    const run = newRun(20);
    const wrong = new Set(run.ids.slice(0, 4));
    assess(run, id => wrong.has(id)); // 16 / 20 = 80%
    const tests = { 9: { date: '2026-09-01', pct: 95, total: 20, best: 95 } }; // V13.124 előtti, előzmény nélkül
    recordAssessment(tests, run, '2026-09-29');
    expect(tests['9']).toEqual({
      date: '2026-09-29', pct: 80, total: 20, best: 95, attempts: 2,
      history: [{ date: '2026-09-01', pct: 95, total: 20 }, { date: '2026-09-29', pct: 80, total: 20, listen: true, first: 80 }],
      missed: run.wrong.map(id => ({ id, kind: run.kinds[id] })), run: run.id
    });
    answerRun(run, run.wrong[0], true);
    answerRun(run, run.wrong[0], true); // 18 / 20 = 90%
    updateAttempt(tests, run, '2026-09-30');
    expect(tests['9']).toMatchObject({ date: '2026-09-30', pct: 90, best: 95, attempts: 2, missed: run.wrong.map(id => ({ id, kind: run.kinds[id] })) });
    expect(tests['9'].history.at(-1)).toEqual({ date: '2026-09-30', pct: 90, total: 20, listen: true, first: 80 });
    expect(tests['9'].history[0]).toEqual({ date: '2026-09-01', pct: 95, total: 20 });
    // más folyamat próbálkozását nem írja át
    const other = newRun(20, { nonce: 'xyz' });
    expect(updateAttempt(tests, other, '2026-10-01')).toBeNull();
    expect(tests['9'].date).toBe('2026-09-30');
  });
});

describe('a zárás a gyakorlásban', () => {
  let api, win, ja, doc;
  const P = () => ja.practice;
  const runOf = n => ja.globalStats.lessonTestRuns?.[String(n)];
  const inLesson = n => w => (Array.isArray(w.lesson) ? w.lesson : [w.lesson]).map(String).includes(String(n));
  const text = el => el.textContent.replace(/\s+/g, ' ').trim();
  const local = () => JSON.parse(win.localStorage.getItem(KEY) || 'null');
  const legend = () => [...doc.querySelectorAll('.lt-run-legend li')].map(text);
  const answerOne = ok => {
    const p = P();
    const word = ja.words.find(w => w.id === p.roundWords[p.currentIdx]);
    if (p.type === 'hardcore') {
      if (ok) { doc.getElementById('hardcore-input').value = word.en; api.checkHardcoreAnswer(word.id); } else api.revealHardcoreAnswer(word.id);
    } else {
      const correct = p.direction === 'hu-en' ? word.en : word.hu;
      api.checkAnswer(null, ok ? correct : null, correct);
    }
    p.currentIdx++;
    if (p.currentIdx >= p.roundWords.length) api.showRoundEnd(); else api.showQuestion();
    return word;
  };
  const play = oks => oks.map(ok => { if (doc.body.dataset.screen === 'roundend') api.nextLessonTestRound(); return answerOne(ok); });

  beforeAll(async () => {
    ({ api, win } = await bootApp());
    doc = win.document;
    api.setMode('japanese');
    ja = win.appData.japanese;
    // az 5. (73 szó) és a 6. lecke (60 szó) minden szava megtanult
    ja.words.filter(w => inLesson(5)(w) || inLesson(6)(w)).forEach(w => Object.assign(w.stats, { introducedAt: '2026-09-01', practiceLearnedAt: '2026-09-02' }));
    ja.globalStats.lessonTests = {};
    ja.globalStats.lessonTestRuns = {};
  }, 30000);

  it('kilépés, újratöltés, szünet a részkörök között: a jó helyen folytatódik, a fajták és a hallás megmaradnak', async () => {
    const before = JSON.stringify(ja.words.map(w => w.stats));
    api.openLessonTests(5);
    expect(text(doc.querySelector('#lt-body .cta-learn'))).toBe('Lecke-zárás indítása · 73 szó');
    api.startLessonTestFromScreen();
    const run = runOf(5);
    const kinds = { ...run.kinds };
    expect(run.listen).toBe(true);
    expect(P()).toMatchObject({ chunk: 1, chunks: 8, phase: 'assess' });
    // az első részkör (10) és a második elejéből 3 válasz; a folyamat minden válasz után a tárolóba kerül
    play([false, ...Array(12).fill(true)]);
    expect(P()).toMatchObject({ chunk: 2, currentIdx: 3 });
    for (let i = 0; i < 40; i++) await Promise.resolve(); // V13.178: a mentés a tár jelének ellenőrzése után ér be, időzítő nélkül
    const stored = win.localforage.__dump().lexi_stats.japanese.globalStats.lessonTestRuns['5'];
    expect(stored.right.length + stored.wrong.length).toBe(13);
    // Kilépés a részkör közepén: a Gyakorlásban és a lecke oldalán is folytatható
    api.confirmQuit();
    expect(local().p).toMatchObject({ lessonTest: 5, runId: run.id, chunk: 2, phase: 'assess', currentIdx: 3 });
    api.showScreen('dashboard');
    expect(text(doc.getElementById('practice-resume'))).toContain('5. lecke zárása · 2. részkör · 3 / 10 szó');
    // a hallás kapcsolója közben átállítva: a folyamat a sajátjával megy tovább
    api.setLessonTestListen(false);
    // "újratöltés": a memóriában lévő kör elveszik, a helyi mentésből pontosan ott folytatódik
    ja.practice = null;
    api.openLessonTests(5);
    expect(text(doc.querySelector('.lt-run-title'))).toBe('Folyamatban · 1 / 8 részkör kész');
    expect(text(doc.querySelector('#lt-body .lt-run .cta-learn'))).toBe('Folytatás · 2. részkör');
    expect(legend()).toEqual(['12 helyes', '1 javítandó', '60 még hátra', '66 kell (90%)']);
    // a folyamat saját beállítása (hallással) és a kérdezett szavakhoz mért eredmény, nem a teljes leckéhez
    expect(text(doc.querySelector('.lt-run .lt-note'))).toBe('Hallásos kérdésekkel, a 2. részkörnél folytatod. Eddig 13 kérdésből 12 helyes. A hibásakat a felmérés végén javíthatod.');
    api.startLessonTestFromScreen();
    expect(P()).toMatchObject({ chunk: 2, currentIdx: 3, runId: run.id, listen: true, phase: 'assess' });
    expect(P().roundWords).toEqual(run.ids.slice(10, 20));
    expect(P().mix).toEqual(kinds);
    // a második részkör vége, majd szünet a részkörök között (Később folytatom)
    play(Array(7).fill(true));
    expect(doc.getElementById('re-title').textContent).toBe('2. részkör kész');
    api.finishSession();
    expect(doc.getElementById('toast').textContent).toBe('Mentve · 20 / 73 szó ellenőrizve');
    expect(local()).toBeNull();
    // a helyi mentés nélkül is (másik eszköz, törölt böngészőadat) a következő részkörrel folytatódik
    api.startLessonTest(5);
    expect(P()).toMatchObject({ chunk: 3, currentIdx: 0, roundNumber: 1 });
    expect(P().roundWords).toEqual(run.ids.slice(20, 30));
    expect(P().mix).toEqual(kinds);
    expect(runOf(5).kinds).toEqual(kinds);
    expect(runOf(5).listen).toBe(true);
    // a szavak tanulási adatai és ismétlései nem változtak
    expect(JSON.stringify(ja.words.map(w => w.stats))).toBe(before);
    api.confirmQuit();
    api.setLessonTestListen(true);
  });

  it('másik gyakorlás közben: a félbehagyott zárás az előzményekbe kerül, a haladás megmarad', () => {
    const asked = () => runOf(5).right.length + runOf(5).wrong.length;
    const start = asked();
    api.startLessonTest(5);
    play([true, true]);
    api.confirmQuit();
    expect(local().p.lessonTest).toBe(5);
    const sessions = ja.globalStats.sessionHistory.length;
    // egy másik japán gyakorlókör indul: a mód félbehagyott köre lezárul (előzmények, félbehagyva)
    ja.selectedIds = new Set(ja.words.slice(0, 4).map(w => w.id));
    ja.practiceOptions = { ...ja.practiceOptions, type: 'classic', count: 4, order: 'az' };
    api.showScreen('dashboard');
    api.startPractice();
    expect(ja.globalStats.sessionHistory.length).toBe(sessions + 1);
    expect(ja.globalStats.sessionHistory.at(-1).partial).toBe(true);
    api.finishSession();
    // a lecke oldalán ugyanonnan folytatható
    expect(asked()).toBe(start + 2);
    api.startLessonTest(5);
    expect(P()).toMatchObject({ chunk: 3, phase: 'assess' });
    expect(P().roundWords).toEqual(runOf(5).ids.slice(22, 30));
    api.confirmQuit();
  });

  it('a helyben tárolt kört nem fogadjuk el vakon', () => {
    const run = runOf(5);
    api.startLessonTest(5);
    expect(P().roundWords).toEqual(run.ids.slice(22, 30));
    play([true]);
    api.confirmQuit();
    const saved = local();
    expect(saved.p).toMatchObject({ chunk: 3, currentIdx: 1 });
    // idegen és már megválaszolt szavak a mentett körben: csak a még nyitott szavak maradnak
    const tampered = { ...saved, p: { ...saved.p, roundWords: [...saved.p.roundWords.slice(0, saved.p.currentIdx), run.ids[0], 'ja_idegen', ...saved.p.roundWords.slice(saved.p.currentIdx)], mix: { [run.ids[0]]: 'drawing' } } };
    win.localStorage.setItem(KEY, JSON.stringify(tampered));
    expect(api.resumePracticeRun()).toBe(true);
    expect(P().roundWords).toEqual(run.ids.slice(22, 30));
    expect(P().currentIdx).toBe(1);
    expect(P().mix).toEqual(run.kinds);
    api.confirmQuit();
    // más folyamathoz tartozó kör: nem folytatható, az előzményekbe kerül, a folyamat érintetlen
    const sessions = ja.globalStats.sessionHistory.length;
    win.localStorage.setItem(KEY, JSON.stringify({ ...saved, p: { ...saved.p, runId: 'lt5-regi' } }));
    expect(api.resumePracticeRun()).toBe(false);
    expect(doc.getElementById('toast').textContent).toBe('Ez a zárás itt már nem folytatható. A lecke oldalán látod, hol tart.');
    expect(ja.globalStats.sessionHistory.length).toBe(sessions + 1);
    expect(local()).toBeNull();
    expect(runOf(5)).toBe(run);
    // a folyamat máshol továbbhaladt (másik eszköz): a mentett kör helyett a folyamat következő köre
    win.localStorage.setItem(KEY, JSON.stringify({ ...saved, p: { ...saved.p, chunk: 2, roundWords: run.ids.slice(10, 20), currentIdx: 4 } }));
    expect(api.resumePracticeRun()).toBe(true);
    expect(P()).toMatchObject({ chunk: 3, currentIdx: 0, roundCorrect: 0, roundWrong: 0 });
    expect(P().roundWords).toEqual(nextRoundIds(run));
    api.confirmQuit();
  });

  it('a lista, a Kezdőlap, a Modulok és a Statisztika a folyamatban lévő zárást mutatja', () => {
    api.openLessonTests();
    const row = n => doc.querySelector(`.lt-row[onclick="openLessonTests(${n})"]`);
    const asked = runOf(5).right.length + runOf(5).wrong.length;
    expect(asked).toBe(23);
    expect(row(5).classList.contains('is-progress')).toBe(true);
    expect(text(row(5).querySelector('.lt-main span'))).toBe('Folyamatban · 2 / 8 részkör');
    expect(text(row(5).querySelector('.lt-side'))).toBe('23 / 73');
    expect(row(6).classList.contains('is-ready')).toBe(true);
    expect([...doc.querySelectorAll('#lt-sub span')].map(text)).toEqual(['0 / 48 lezárva', '1 folyamatban', '1 zárható most']);
    expect(api.suggestedLessonTest()).toBe(5);
    api.showScreen('home');
    expect(text(doc.querySelector('#home-more-rows .lesson-test-btn .lesson-hard-sub'))).toBe('Folyamatban · 23 / 73 szó ellenőrizve · 2 / 8 részkör');
    api.showScreen('modules');
    expect(text(doc.querySelector('#modules-body .lesson-tests-card .module-meta'))).toBe('0 lezárva · 1 folyamatban · 1 zárható most');
    expect(api.lessonTestNote(5)).toBe(' · zárás folyamatban');
    expect(api.lessonMenuHtml()).toMatch(/5\. lecke[\s\S]*?73 szó · zárás folyamatban/);
    expect(api.lessonWordsLine(5).text).toBe('A lecke szavai: 73 / 73 megtanult · Lecke-zárás: folyamatban, 23 / 73 ellenőrizve');
    api.showScreen('dashboard');
  });

  it('a 6. lecke: javítás, 90%-os lezárás egyszer, a jutalom nem jár kétszer', () => {
    ja.globalStats.streakRestores = 0;
    api.startLessonTest(6, { listen: false });
    // 60 szó, 54 kell: 9 hibával 51 / 60 = 85%, javításra vár
    play([...Array(9).fill(false), ...Array(51).fill(true)]);
    expect(doc.getElementById('re-title').textContent).toBe('Első felmérés kész');
    api.finishSession();
    api.openLessonTests();
    const row = doc.querySelector('.lt-row[onclick="openLessonTests(6)"]');
    expect(row.classList.contains('is-fix')).toBe(true);
    expect(text(row)).toContain('Javításra vár · 9 szó');
    expect(text(row)).toContain('85%');
    api.openLessonTests(6);
    expect(doc.getElementById('lt-sub').textContent).toBe('Javításra vár · 9 szó');
    expect(legend()).toEqual(['51 helyes', '9 javítandó', '54 kell (90%)']);
    api.startLessonTestFromScreen();
    expect(P()).toMatchObject({ phase: 'fix', fixNo: 1 });
    expect(P().roundWords).toHaveLength(9);
    // a javítókör közben a kilépés és a folytatás is ugyanott tart
    play([true]);
    api.confirmQuit();
    expect(api.resumePracticeRun()).toBe(true);
    expect(P()).toMatchObject({ phase: 'fix', fixNo: 1, currentIdx: 1 });
    play([true, true]);
    expect(doc.getElementById('re-title').textContent).toBe('6. lecke lezárva');
    expect(api.restoresLeft()).toBe(1);
    expect(runOf(6)).toBeUndefined();
    expect(ja.globalStats.lessonTests['6']).toMatchObject({ pct: 90, best: 90, attempts: 1, history: [{ pct: 90, first: 85 }] });
    // az app a kör végén bezárul, majd a mentett kör vége újra megjelenik: nem jár újabb jutalom, a lezárás látszik
    api.autoSavePractice();
    expect(local().p.closedRun).toMatchObject({ right: 54, total: 60, pct: 90 });
    ja.practice = null;
    api.showScreen('dashboard');
    expect(api.resumePracticeRun()).toBe(true);
    expect(doc.getElementById('re-title').textContent).toBe('6. lecke lezárva');
    expect(api.restoresLeft()).toBe(1);
    api.finishSession();
    expect(local()).toBeNull();
    expect(api.isLessonClosed(6)).toBe(true);
  });

  it('régi eredmények épek maradnak; a részeredmény nem írja felül, az újrakezdés nem csökkenti a legjobbat', () => {
    // a régi szabállyal (kerekítve) 90%-on lezárt lecke lezárt marad
    ja.globalStats.lessonTests['7'] = { date: '2026-08-01', pct: 90, total: 48, best: 90 };
    expect(api.isLessonClosed(7)).toBe(true);
    const old6 = JSON.parse(JSON.stringify(ja.globalStats.lessonTests['6']));
    api.startLessonTest(6, { listen: false });
    play(Array(15).fill(false)); // félbe: 15 hibás válasz, a felmérés nincs kész
    api.confirmQuit();
    expect(ja.globalStats.lessonTests['6']).toEqual(old6);
    api.openLessonTests(6);
    expect(text(doc.querySelector('.lt-run-title'))).toBe('Újrazárás folyamatban · 1 / 6 részkör kész');
    // a felmérés gyenge eredménnyel ér véget: új próbálkozás, a legjobb (90%) marad, a lecke lezárt marad
    api.startLessonTestFromScreen();
    play(Array(45).fill(true));
    expect(ja.globalStats.lessonTests['6']).toMatchObject({ pct: 75, best: 90, attempts: 2 });
    expect(api.isLessonClosed(6)).toBe(true);
    api.finishSession();
  });

  it('ha a lecke szólistája megváltozott, a zárás nem folytatható, csak újraindítható', () => {
    // a 6. lecke folyamata közben egy szó kikerül a leckéből (adatfrissítés)
    const run = runOf(6);
    const moved = ja.words.find(w => w.id === run.ids[0]);
    const lessonBefore = moved.lesson;
    moved.lesson = (Array.isArray(moved.lesson) ? moved.lesson : [moved.lesson]).filter(l => String(l) !== '6');
    if (!moved.lesson.length) moved.lesson = '99';
    expect(api.lessonTestState(6)).toMatchObject({ kind: 'closed', changed: true, run: null });
    api.openLessonTests(6);
    expect(text(doc.querySelector('.lt-changed'))).toBe('A lecke szólistája megváltozott, ezért a félbehagyott zárás nem folytatható. Az eddigi eredményeid megmaradnak.');
    expect(doc.querySelector('.lt-run')).toBeNull();
    const results = JSON.stringify(ja.globalStats.lessonTests['6']);
    api.startLessonTestFromScreen();
    expect(runOf(6).id).not.toBe(run.id);
    expect(runOf(6).ids).toHaveLength(59);
    expect(runOf(6).ids).not.toContain(moved.id);
    expect(JSON.stringify(ja.globalStats.lessonTests['6'])).toBe(results);
    api.confirmQuit();
    moved.lesson = lessonBefore;
    // a visszaállított szólistával a most indított zárás változott: az sem folytatható
    expect(api.lessonTestState(6).changed).toBe(true);
  });
});
