// LL-037: a próbavizsga kiértékelése (js/exam/score.js), képernyő nélkül. Három terület külön, egyetlen közös sikerességi szabály, és a
// felkészültségi becslés. Ami a hangfájlokig nem mérhető (a hallás), az nem nulla, hanem nem mért; nélküle sem siker, sem becslés nincs.
import { describe, expect, it } from 'vitest';
import { EXAM_AREA_MIN, READY_ATTEMPTS, examBest, examChange, examCompact, examMisses, examReadiness, examScore, examWeakSources } from '../../js/exam/score.js';
import { EXAM_PASS, examById, examCount, examsShown } from '../../js/exam/engine.js';
import { PATH_PASS } from '../../js/path/engine.js';

const N3 = examById('n3');
const DAY = 86400000;
// Egy tárolt kitöltés: [nyelvi ismeretek, olvasás, hallás] helyes válaszai; hallás nélkül (null) a rész kimaradt
function att(lang, read, listen, more = {}) {
  const vocab = Math.min(35, lang);
  const sections = { vocab: [vocab, 35], gram: [lang - vocab, 23], read: [read, 16], ...(listen === null ? {} : { listen: [listen, 28] }) };
  const sum = i => Object.values(sections).reduce((s, v) => s + v[i], 0);
  return { id: `e${lang}-${read}-${listen}`, ts: 1000, exam: 'n3', kind: 'mock', examMode: true, total: sum(1), correct: sum(0), sections, ...(listen === null ? {} : { heard: true }), wrong: [], ...more };
}
const score = (...a) => examScore(N3, att(...a));
const state = s => [s.full, s.passed];

describe('a három terület', () => {
  it('a terv: 58, 16 és 28 kérdés, együtt 102', () => {
    const s = score(58, 16, 28);
    expect(s.areas.map(a => [a.title, a.correct, a.total, a.pct])).toEqual([['Nyelvi ismeretek', 58, 58, 100], ['Olvasás', 16, 16, 100], ['Hallás', 28, 28, 100]]);
    expect([s.correct, s.total, s.need, s.pct]).toEqual([102, 102, 102, 100]);
  });
  it('a nyelvi ismeretek a szókincs és a nyelvtan összege', () => {
    const s = examScore(N3, att(0, 11, 14, { sections: { vocab: [20, 35], gram: [9, 23], read: [11, 16], listen: [14, 28] } }));
    expect(s.areas.map(a => [a.correct, a.total, a.pct])).toEqual([[29, 58, 50], [11, 16, 68], [14, 28, 50]]);
  });
  it('a számlálás a részek számaiból jön, nem a kitöltés mellé írt összegből', () => {
    expect(examScore(N3, att(29, 8, 14, { total: 102, correct: 102 })).correct).toBe(51);
  });
});

describe('a közös sikerességi szabály: összesen 60%, területenként 40%', () => {
  it('a két határ értéke', () => { expect([EXAM_PASS, EXAM_AREA_MIN]).toEqual([0.6, 0.4]); });
  it('az összesített határ mindkét oldala: 61 / 102 még nem, 62 / 102 már igen', () => {
    const under = score(37, 10, 14), at = score(38, 10, 14);
    expect([under.correct, under.pct, under.passed]).toEqual([61, 59, false]);
    expect([at.correct, at.pct, at.passed]).toEqual([62, 60, true]);
  });
  it('a területi határ mindkét oldala mindhárom területen, magas összeg mellett is', () => {
    expect([score(23, 16, 28), score(24, 16, 28)].map(s => [s.correct, s.areas[0].pct, s.areas[0].ok, s.passed])).toEqual([[67, 39, false, false], [68, 41, true, true]]);
    expect([score(58, 6, 28), score(58, 7, 28)].map(s => [s.areas[1].pct, s.areas[1].ok, s.passed])).toEqual([[37, false, false], [43, true, true]]);
    expect([score(58, 16, 11), score(58, 16, 12)].map(s => [s.areas[2].pct, s.areas[2].ok, s.passed])).toEqual([[39, false, false], [42, true, true]]);
  });
  it('a kiírt százalék és a döntés sosem mond ellent egymásnak', () => {
    for (let l = 0; l <= 58; l++) for (let r = 0; r <= 16; r++) for (let h = 0; h <= 28; h += 3) {
      const s = score(l, r, h);
      expect(s.passed).toBe(s.pct >= 60 && s.areas.every(a => a.pct >= 40));
      expect(s.passed).toBe((l + r + h) / 102 >= 0.6 && l / 58 >= 0.4 && r / 16 >= 0.4 && h / 28 >= 0.4);
    }
  });
  it('a többi dolgozatnál a szabály változatlan: összesen 60%, kerekítve, területek nélkül', () => {
    for (const ex of examsShown()) {
      const of = (correct, total) => examScore(ex, { exam: ex.id, correct, total, sections: { gram: [correct, total] } });
      expect([of(18, 30), of(17, 30), of(28, 47), of(0, 30)].map(s => [s.full, s.pct, s.passed])).toEqual([[true, 60, true], [true, 57, false], [true, 60, true], [true, 0, false]]);
      expect(of(18, 30).areas).toEqual([]);
    }
  });
});

describe('hang nélkül: a 74 kérdéses kitöltés nem teljes vizsga', () => {
  it('a hallás nem mért, nem nulla; nincs se siker, se sikertelenség', () => {
    const s = score(58, 16, null);
    expect(s.areas[2]).toMatchObject({ title: 'Hallás', need: 28, measured: false, correct: null, total: null, pct: null, ok: null });
    expect([s.correct, s.total, s.need, s.pct]).toEqual([74, 74, 102, 100]);
    expect(state(s)).toEqual([false, null]);
    expect(state(score(0, 0, null))).toEqual([false, null]); // a rossz eredmény sem „nem sikerült” vizsga
  });
  it('a leírva olvasott hallás (gyakorló mód) sem hallás', () => {
    const s = score(58, 16, 20, { examMode: false, heard: undefined });
    expect(s.areas[2]).toMatchObject({ measured: false, pct: null, ok: null, read: [20, 28] });
    expect([s.correct, s.total, s.full, s.passed]).toEqual([74, 74, false, null]);
  });
  it('csonka vagy hibás részből nem lesz mért terület', () => {
    const bad = [undefined, null, [], [5], ['5', '28'], [29, 28], [-1, 28], [5, 27], [5.5, 28], [NaN, 28], { 0: 5, 1: 28 }, 'x'];
    for (const listen of bad) {
      const s = examScore(N3, att(58, 16, 20, { sections: { vocab: [35, 35], gram: [23, 23], read: [16, 16], listen } }));
      expect([s.areas[2].measured, ...state(s)], JSON.stringify(listen)).toEqual([false, false, null]);
    }
    // a szókincs nem pótolja a hiányzó nyelvtant
    expect(examScore(N3, att(58, 16, 20, { sections: { vocab: [58, 58], read: [16, 16], listen: [20, 28] } })).areas[0].measured).toBe(false);
    expect(examScore(N3, {})).toMatchObject({ full: false, passed: null, total: 0, pct: null });
    expect(examScore(N3, null)).toMatchObject({ full: false, passed: null });
  });
});

describe('a legjobb eredmény és a megvan jelölés', () => {
  it('csak teljes kitöltésből; a részleges nem számít legjobbnak', () => {
    const list = [att(58, 16, null, { ts: 1 }), att(40, 10, 15, { ts: 2 }), att(30, 8, 10, { ts: 3 })];
    expect(examBest(N3, list)).toMatchObject({ count: 3, full: 2, best: 63, passed: true });
    expect(examBest(N3, list.slice(0, 1))).toMatchObject({ count: 1, full: 0, best: null, passed: false });
    expect(examBest(N3, [])).toMatchObject({ count: 0, full: 0, best: null, passed: false });
  });
  it('a magas összeg önmagában nem elég', () => {
    expect(examBest(N3, [att(58, 6, 28)])).toMatchObject({ best: 90, passed: false });
  });
});

describe('felkészültségi becslés', () => {
  const level = (...list) => examReadiness(N3, list.map((a, i) => ({ ...a, id: `e${i}`, ts: (i + 1) * DAY })))?.level ?? null;
  it('Felkészült: 75% összesen (77 / 102) és minden terület legalább 60%', () => {
    expect([level(att(43, 12, 22)), level(att(42, 12, 22))]).toEqual(['ready', 'near']); // 77 és 76
    expect([level(att(35, 16, 28)), level(att(34, 16, 28))]).toEqual(['ready', 'near']); // 60,3% és 58,6%
    expect([level(att(58, 10, 28)), level(att(58, 9, 28))]).toEqual(['ready', 'near']); // 62,5% és 56,3%
    expect([level(att(58, 16, 17)), level(att(58, 16, 16))]).toEqual(['ready', 'near']); // 60,7% és 57,1%
  });
  it('Közel vagy: 60% összesen (62 / 102) és minden terület legalább 40%; a többi: még gyakorolni kell', () => {
    expect([level(att(38, 10, 14)), level(att(37, 10, 14))]).toEqual(['near', 'practice']);
    expect([level(att(24, 16, 28)), level(att(23, 16, 28))]).toEqual(['near', 'practice']);
    expect([level(att(58, 7, 28)), level(att(58, 6, 28))]).toEqual(['near', 'practice']);
    expect([level(att(58, 16, 12)), level(att(58, 16, 11))]).toEqual(['near', 'practice']);
    expect(level(att(0, 0, 0))).toBe('practice');
  });
  it('a legutóbbi legfeljebb három teljes, vizsga-módú kitöltés összegéből, az idő szerint', () => {
    const old = att(0, 0, 0, { id: 'a', ts: 1 }), b = att(30, 8, 14, { id: 'b', ts: 2 }), c = att(40, 10, 20, { id: 'c', ts: 3 }), d = att(50, 15, 26, { id: 'd', ts: 4 });
    const r = examReadiness(N3, [d, old, c, b]); // a tárolt sorrend nem az idő sorrendje
    expect(READY_ATTEMPTS).toBe(3);
    expect(r.used.map(a => a.id)).toEqual(['b', 'c', 'd']);
    expect(r.areas.map(a => [a.title, a.correct, a.total])).toEqual([['Nyelvi ismeretek', 120, 174], ['Olvasás', 33, 48], ['Hallás', 60, 84]]);
    expect([r.correct, r.total, r.pct, r.level]).toEqual([213, 306, 69, 'near']);
    expect(examReadiness(N3, [old]).used).toHaveLength(1);
  });
  it('a gyakorló mód és a részleges kitöltés nem számít bele, és a helyét sem foglalja', () => {
    const full = att(58, 16, 28, { id: 'full', ts: 1 });
    const noise = [2, 3, 4, 5].flatMap(ts => [att(0, 0, 0, { id: `p${ts}`, ts, examMode: false }), att(0, 0, null, { id: `r${ts}`, ts })]);
    const r = examReadiness(N3, [full, ...noise]);
    expect([r.used.map(a => a.id), r.level, r.pct]).toEqual([['full'], 'ready', 100]);
  });
  it('teljes vizsga-módú kitöltés nélkül nincs becslés, akármilyen jó a többi', () => {
    for (const list of [[], [att(58, 16, null)], [att(58, 16, 28, { examMode: false })], [att(58, 16, 28, { heard: undefined })]]) {
      const r = examReadiness(N3, list);
      expect([r.level, r.used, r.pct, r.areas]).toEqual([null, [], null, []]);
    }
  });
  it('a többi dolgozatnál nincs felkészültségi becslés, más dolgozat kitöltése nem számít bele', () => {
    expect(examReadiness(examById('n4'), [{ exam: 'n4', examMode: true, ts: 1, total: 30, correct: 30 }])).toBeNull();
    expect(examReadiness(N3, [att(58, 16, 28, { exam: 'n4' })]).level).toBeNull();
  });
});

describe('a tömör tárolás és a hibák', () => {
  const r = (key, errorCode) => ({ key, sec: 'vocab', kind: 'kanji_read', correct: !errorCode, errorCode: errorCode || null, given: 'hosszú válasz', answer: 'x', item: { jp: 'hosszú mondat' } });
  it('csak azonosítók; ami nem került sorra, az külön', () => {
    expect(examCompact([r('n3-kr-001'), r('n3-kr-002', 'wrong_choice'), r('n3-kr-003', 'dont_know'), r('n3-kr-004', 'timeout')]))
      .toEqual({ wrong: ['n3-kr-002', 'n3-kr-003'], late: ['n3-kr-004'] });
    expect(examCompact([r('n3-kr-001')])).toEqual({ wrong: [] });
  });
  it('az utolsó három kitöltés hibái: a többször hibás elöl, az idő miatt kimaradt nem gyengeség', () => {
    const of = (id, ts, wrong, late) => ({ ...att(0, 0, null, { id, ts }), wrong, ...(late ? { late } : {}) });
    const list = [of('1', 1, ['regi']), of('4', 4, ['b', 'c'], ['x']), of('2', 2, ['a', 'b']), of('3', 3, ['b', 'a', 'a'])];
    expect(examMisses(N3, list)).toEqual({ of: 3, ids: [['b', 3], ['a', 2], ['c', 1]] });
    expect(examMisses(N3, [])).toEqual({ of: 0, ids: [] });
    // régi vagy sérült alakú hibalista
    expect(examMisses(N3, [{ ...att(0, 0, null), wrong: [{ k: 'n3-kr-001', s: 'vocab' }, null, 5, 'jo'] }, { ...att(0, 0, null), wrong: 'x' }]).ids).toEqual([['jo', 1]]);
  });
});

describe('összehasonlítás az előző kitöltéssel', () => {
  const seq = (...list) => list.map((a, i) => ({ ...a, id: `e${i}`, ts: i + 1 }));
  it('területenként és összesen, százalékpontban', () => {
    const list = seq(att(29, 8, 14), att(40, 4, 14));
    expect(examChange(N3, list, list[1])).toMatchObject({ prev: { id: 'e0' }, areas: [18, -25, 0], total: 6 });
    expect(examChange(N3, list, list[0])).toBeNull();
  });
  it('nem mért terület nem hasonlítható össze, és eltérő mért területeknél összeg sincs', () => {
    const list = seq(att(29, 8, null), att(40, 8, 14), att(41, 8, null), att(41, 9, null));
    expect(examChange(N3, list, list[1])).toMatchObject({ areas: [18, 0, null], total: null });
    expect(examChange(N3, list, list[3])).toMatchObject({ prev: { id: 'e2' }, areas: [0, 6, null], total: 1 });
  });
  it('a gyakorló mód a gyakorló módhoz mérhető, más dolgozathoz semmi', () => {
    const list = seq(att(20, 5, null), att(50, 15, null, { examMode: false }), { exam: 't04', examMode: true, total: 30, correct: 30 }, att(29, 5, null));
    expect(examChange(N3, list, list[3]).prev.id).toBe('e0');
    expect(examChange(N3, list, list[1])).toBeNull();
  });
});

it('gyenge szavak és szerkezetek: a bank forrásjelei szerint, kitöltésenként egyszer, a többször hibás elöl', () => {
  const bank = { items: [{ id: 'a', src: 'くばる' }, { id: 'b', src: 'ido:～たびに' }, { id: 'c' }, { id: 'd', src: 'ido:～たびに' }] };
  expect(examWeakSources(bank, { of: 3, ids: [['c', 3], ['a', 2], ['b', 1], ['d', 2], ['nincs', 1]] })).toEqual([{ type: 'grammar', src: 'ido:～たびに', n: 3 }, { type: 'word', src: 'くばる', n: 2 }]);
  expect(examWeakSources(null, { of: 0, ids: [] })).toEqual([]);
});

it('a 14 meglévő dolgozatnál a dolgozat és a tanulási út ugyanazt mondja sikeresnek', () => {
  // az út a pontos aránnyal számol (PATH_PASS), a dolgozat a kerekített százalékkal: a valódi kérdésszámoknál a kettő egyezik
  expect(PATH_PASS).toBe(EXAM_PASS);
  for (const ex of examsShown()) for (const audio of [true, false]) {
    const total = examCount(ex, { audio });
    for (let correct = 0; correct <= total; correct++) expect(examScore(ex, { correct, total }).passed, `${ex.id} ${correct} / ${total}`).toBe(correct / total >= PATH_PASS);
  }
});
