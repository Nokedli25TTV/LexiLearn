// V13.175: a Lecke-zárás részkörökben (js/practice/lesson-test-run.js).
// - 10 szavas részkörök, az 1–2 szavas maradék az utolsó részkörbe kerül; az első felmérés minden szót egyszer kérdez,
//   rögzített sorrendben.
// - A 90% a teljes leckére számít, felfelé kerekítve (60 → 54, 70 → 63, 75 → 68, 80 → 72); pontosan a küszöbnél lezár.
// - A felmérés után csak a hibás szavak jönnek vissza, legfeljebb 10-esével; a kijavított szó egyszer számít, a helyes
//   szó nem kerül vissza.
// - A folyamat válaszonként mentődik a japán statisztikába (szinkronizál); kilépés, újratöltés, részkörök közti szünet
//   után a jó helyen folytatódik; a kérdésfajták és a hallás beállítása megmarad; a szavak adatai nem változnak.
// - A tárolt adatot ellenőrizzük: sérült folyamat nincs, megváltozott szólistájú nem folytatható; a régi eredmények
//   épek maradnak, a jutalom egyszer jár.
import { describe, expect, it } from 'vitest';
import {
  answerRun, checkRun, chunkSizes, chunksOf, createRun, lessonTestNeed, nextRoundIds, recordAssessment, runProgress, updateAttempt
} from '../js/practice/lesson-test-run.js';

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
