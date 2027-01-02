// LL-037: a dolgozatok kitöltései a mentésfájlban (js/core/backup.js). Az ép kitöltés betűre ugyanaz marad (különben a szinkron kétszer
// tartaná meg), a hibás mező vagy elem kimarad, és egy kézzel írt fájl sem hozhat be a korlátnál hosszabb listát.
import { describe, expect, it } from 'vitest';
import { LIMITS, readBackup, readableExams } from '../../js/core/backup.js';
import { MAX_EXAM_ATTEMPTS, stableStringify } from '../../js/core/merge.js';

const copy = v => JSON.parse(JSON.stringify(v));
const opts = { romaji: false, hu: true, audio: true };
const QUICK = { id: 'e1', ts: 1790000000000, exam: 't04', kind: 'quick', examMode: true, timeUp: false, durationMs: 900000, limitMs: 1800000, total: 30, correct: 28, sections: { vocab: [9, 10], gram: [19, 20] }, lessons: { l1: [14, 15], l2: [14, 15] }, opts, wrong: [{ k: 'vocab:いぬ', s: 'vocab', l: 'l1', c: 'wrong_choice' }, { k: 'x', s: 'gram', l: null, c: 'timeout' }] };
const N3 = { id: 'e2', ts: 1790000900000, exam: 'n3', kind: 'mock', examMode: true, timeUp: false, durationMs: 1, limitMs: 6000000, total: 74, correct: 72, sections: { vocab: [35, 35], gram: [22, 23], read: [15, 16] }, lessons: {}, opts, wrong: ['n3-gt-001-5'], late: ['n3-rs-001-1'] };
const load = exams => readBackup(JSON.stringify({ _format: 'lexilearn_v10_5', words: { japanese: [{ id: 'a', en: 'a', hu: 'a', tags: [], stats: {} }] }, stats: { japanese: { globalStats: { exams }, dailyQuests: {} } } })).data.stats.japanese.globalStats.exams;

describe('ép kitöltések', () => {
  it('betűre ugyanazok, a mezők sorrendjével együtt: a régi, a kérdésbankos és az ismeretlen új mezős is', () => {
    const list = [QUICK, N3, { ...N3, id: 'e3', heard: true }, { ...QUICK, id: 'e4', jovo: { a: 1 } }];
    expect(JSON.stringify(load(copy(list)))).toBe(JSON.stringify(list));
  });
  it('a lista nélküli mentésben nem jelenik meg üres lista', () => { expect(load(undefined)).toBeUndefined(); });
});

describe('hibás adat', () => {
  it('ami nem számolható kitöltés, az kimarad', () => {
    const bad = [null, 5, 'x', [], {}, { ...QUICK, exam: undefined }, { ...QUICK, exam: { a: 1 } }, { ...QUICK, total: 0 }, { ...QUICK, total: '30' }, { ...QUICK, correct: 31 }, { ...QUICK, correct: -1 }, { ...QUICK, correct: 2.5 }];
    expect(load([...bad, QUICK])).toEqual([QUICK]);
    for (const list of ['x', 5, { a: QUICK }, null]) expect(load(list)).toEqual([]);
  });
  it('a hibás mező kiesik, a kitöltés a jó részével megmarad', () => {
    const [a] = load([{ ...N3, ts: 'holnap', heard: 'igen', opts: 'x', examMode: 1, sections: { vocab: [36, 35], gram: [22, 23], read: '<b>' }, lessons: [1], wrong: [{ k: { x: 1 } }, 'n3-kr-001', 7, null, 'x'.repeat(500)], late: 'x' }]);
    for (const k of ['ts', 'heard', 'opts', 'examMode']) expect(a).not.toHaveProperty(k);
    expect(a).toMatchObject({ exam: 'n3', total: 74, correct: 72, sections: { gram: [22, 23] }, lessons: {}, wrong: ['n3-kr-001'], late: [] });
    expect(a.sections).toEqual({ gram: [22, 23] });
  });
  it('a HTML-jelek és a veszélyes nevű mezők nem jutnak át', () => {
    const raw = JSON.stringify([{ ...QUICK, id: '<img src=x>', lessons: { '"><script>': [1, 2] } }]).replace('"kind"', '"__proto__":{"x":1},"kind"');
    const out = load(JSON.parse(raw));
    expect(JSON.stringify(out)).not.toMatch(/[<>]|\\"|__proto__/);
    expect({}.x).toBeUndefined();
  });
});

it('a kiíráshoz is ugyanez a szűrés: a tárból vagy a felhőből jövő szám helyén nem állhat szöveg, és a tárolt lista nem változik', () => {
  const html = '<img src=x onerror=alert(1)>';
  const list = [QUICK, { ...QUICK, total: html }, { ...N3, ts: html, durationMs: html, sections: { vocab: [html, 35], gram: [22, 23] }, lessons: { l1: [html, html] } }, null];
  const before = JSON.stringify(list);
  const out = readableExams(list);
  expect(out.map(a => a.id)).toEqual(['e1', 'e2']);
  expect(out[0]).toEqual(QUICK);
  expect(out[1]).toMatchObject({ sections: { gram: [22, 23] }, lessons: {} });
  expect(JSON.stringify(out)).not.toMatch(/onerror/);
  expect(JSON.stringify(list)).toBe(before);
  for (const v of [undefined, null, 'x', { length: 3 }]) expect(readableExams(v)).toEqual([]);
});

it('a korlát: a fájlból is csak a legutóbbi 200 jön be, ugyanannyi, mint a szinkronnál', () => {
  expect(LIMITS.exams).toBe(MAX_EXAM_ATTEMPTS);
  const many = Array.from({ length: 260 }, (_, i) => ({ ...N3, id: `e${i}`, ts: 1000 + ((i * 7) % 260) }));
  const out = load(many);
  expect(out).toHaveLength(200);
  expect(Math.min(...out.map(a => a.ts))).toBe(1060);
  expect(stableStringify(load(many.slice(0, 200)))).toBe(stableStringify(many.slice(0, 200)));
});
