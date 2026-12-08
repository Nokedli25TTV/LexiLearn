// V13.159: a Nyelvtani minták motorja (js/patterns/engine.js) a NihonCore Nyelvtani minták adatán (js/patterns/data.js
// és mondat/patterns.json). Az adat (283 minta, 1065 példamondat, 32 kategória, a jegyzék, a kivonat, a furigana
// LexiLearn-jelöléssel, a kiemelés és a tokenek), a készlet és az ütemező elemei, az ismétlés-ütemező (lépcsők, súgóval
// egy lépcső, hibára vissza), a kör (ismétlés nélkül, esedékesek és újak előre, adaptív súly), a négy lehetőség (a
// rokon minták köztük), a fordítás tálcája (legfeljebb két csapda), a kiegészítés és a fordítás kiértékelése, a pont
// és a hibák szövege.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_COUNT, PATTERN_CATEGORIES, PATTERN_COUNT, PATTERN_ERRORS, PATTERN_INDEX, PATTERN_LEVELS, PATTERNS_HASH, PATTERNS_URL } from '../../js/patterns/data.js';
import {
  BOX_LABELS, INTERVALS_DAYS, PATTERN_ADAPTIVE_MIN, PATTERN_MODES, activePool, adaptiveWeight, clozeKana, diagnoseCloze, diagnoseTranslate, highlightParts,
  itemIdsFor, kanaDiff, normKana, patternCategoryName, patternErrorText, patternOptions, patternPoints, pickRound, srsBoxes, srsDue, srsQuality, srsRecord,
  translateTray
} from '../../js/patterns/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = readFileSync(path.join(ROOT, PATTERNS_URL), 'utf8');
const ALL = JSON.parse(RAW);
const byId = id => ALL.find(p => p.id === id);
const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const DAY = 86400000;
const ALL_LEVELS = { N5: true, N4: true, N3: true };
const ALL_CATS = Object.fromEntries(PATTERN_CATEGORIES.map(c => [c.id, true]));

describe('Nyelvtani minták: az adat', () => {
  it('283 minta, 1065 példamondat, a szintek, 32 kategória; a jegyzék és a kivonat az adathoz illik', () => {
    expect(ALL).toHaveLength(283);
    expect(PATTERN_COUNT).toBe(283);
    expect(EXAMPLE_COUNT).toBe(1065);
    expect(ALL.reduce((s, p) => s + p.examples.length, 0)).toBe(1065);
    expect(PATTERN_LEVELS).toEqual({ N5: 92, N4: 138, N3: 53 });
    expect(PATTERN_CATEGORIES).toHaveLength(32);
    expect(new Set(ALL.map(p => p.id)).size).toBe(283);
    expect(PATTERN_INDEX).toEqual(ALL.map(p => ({ id: p.id, label: p.label, jlpt: p.jlpt, category: p.category, n: p.examples.length })));
    expect(createHash('sha1').update(RAW).digest('hex').slice(0, 10)).toBe(PATTERNS_HASH);
    const cats = new Set(PATTERN_CATEGORIES.map(c => c.id));
    ALL.forEach(p => {
      expect(cats.has(p.category)).toBe(true);
      expect(p.examples.length).toBeGreaterThanOrEqual(2);
      (p.contrasts || []).forEach(cid => expect(byId(cid)).toBeTruthy());
      expect(p.summary.length).toBeGreaterThan(5);
      expect(p.structure.length).toBeGreaterThan(2);
    });
    expect(PATTERN_CATEGORIES.slice(0, 3)).toEqual([
      { id: 'desire', name: 'Vágy', hint: 'akarni / szeretne' },
      { id: 'conditional', name: 'Feltétel', hint: 'ha …, akkor' },
      { id: 'obligation', name: 'Kötelesség', hint: 'muszáj / kell' }
    ]);
    expect(patternCategoryName('conditional')).toBe('Feltétel');
    expect(patternCategoryName('nincs')).toBe('nincs');
  });

  it('a furigana LexiLearn-jelöléssel (漢字[かな]), HTML nélkül; a kiemelés és a tokenek minden példán működnek', () => {
    const tara = byId('tara');
    expect(tara).toMatchObject({ label: '〜たら', jlpt: 'N4', category: 'conditional', contrasts: ['eba', 'nara', 'to_omou'] });
    expect(tara.examples[0]).toEqual({
      jp: '雨[あめ]が降[ふ]ったら、家[うち]にいます。', kana: 'あめがふったら、うちにいます。', romaji: 'ame ga futtara, uchi ni imasu.', hu: 'Ha esik, otthon maradok.',
      cloze: ['雨[あめ]が降[ふ]', '、家[うち]にいます。'], answer: 'ったら', tokens: ['あめが', 'ふったら', '、', 'うちに', 'います', '。']
    });
    expect(highlightParts(tara.examples[0])).toEqual(['雨[あめ]が降[ふ]', 'ったら', '、家[うち]にいます。']);
    ALL.forEach(p => {
      [p.label, p.summary, p.structure, p.explanation || ''].forEach(t => expect(t).not.toMatch(/<|—|"/));
      p.examples.forEach(ex => {
        expect(ex.jp).not.toMatch(/<|>/);
        (ex.jp.match(/\[[^\]]*\]/g) || []).forEach(r => expect(r).toMatch(/^\[[ぁ-ゖー]+\]$/));
        const parts = highlightParts(ex);
        expect(parts).not.toBeNull();
        expect(parts[1].startsWith('[')).toBe(false);
        expect(ex.tokens.join('')).toBe(ex.kana);
        expect(ex.answer.length).toBeGreaterThan(0);
      });
    });
    // a nem illeszkedő kiegészítés: nincs kiemelés
    expect(highlightParts({ jp: 'あいう', cloze: ['x', 'y'] })).toBeNull();
  });

  it('a hibák szövege a LexiLearn tipográfiájával; a választott minta neve az összefoglalója előtt', () => {
    Object.values(PATTERN_ERRORS).forEach(e => expect(`${e.title} ${e.message}`).not.toMatch(/—|!|"/));
    expect(patternErrorText('wrong_pattern', { correct: '〜たら', chosen: '〜なら', summary: 'Feltétel a hallott dolog alapján.' })).toEqual({
      title: 'Másik mintázat', message: 'Ez egy másik mintázat. A **〜なら**: Feltétel a hallott dolog alapján. Itt a helyes: **〜たら**.'
    });
    expect(patternErrorText('contrast_confused', { correct: 'ったら', chosen: '〜なら', summary: 'Ha már így van.' })).toEqual({
      title: 'Rokon mintázattal kevered', message: 'A **〜なら** hasonló, de itt a **ったら** kell. A **〜なら**: Ha már így van.'
    });
    expect(patternErrorText('typo', { correct: 'ったら' }).message).toBe('Pár karakter csúszott el. Helyes: **ったら**.');
    expect(patternErrorText('empty', { correct: '〜たい' })).toEqual({ title: 'Nincs válasz', message: 'A helyes: **〜たい**.' });
    expect(patternErrorText('nincs', { correct: 'x' }).title).toBe('Másik morféma');
  });
});

describe('Nyelvtani minták: a készlet és az ismétlés-ütemező', () => {
  it('a készlet a szintek és a kategóriák szerint; az ütemező elemei módonként', () => {
    expect(PATTERN_MODES).toEqual({ recognition: 'Felismerés', cloze: 'Kiegészítés', translate: 'Fordítás' });
    const pool = activePool(ALL, { jlpt: { N4: true }, cats: { conditional: true } });
    expect(pool.map(p => p.id)).toEqual(['tara', 'eba', 'nara', 'to_conditional', 'baai_wa']);
    expect(activePool(PATTERN_INDEX, { jlpt: { N4: true }, cats: { conditional: true } }).map(p => p.id)).toEqual(pool.map(p => p.id));
    expect(activePool(ALL, { jlpt: ALL_LEVELS, cats: ALL_CATS })).toHaveLength(283);
    expect(activePool(ALL, { jlpt: ALL_LEVELS, cats: {} })).toEqual([]);
    expect(itemIdsFor(pool, 'recognition')).toEqual(['tara', 'eba', 'nara', 'to_conditional', 'baai_wa']);
    expect(itemIdsFor(pool, 'translate')).toEqual(itemIdsFor(pool, 'recognition'));
    expect(itemIdsFor(pool, 'cloze').slice(0, 3)).toEqual(['tara:0', 'tara:1', 'eba:0']);
    expect(itemIdsFor(pool, 'cloze')).toHaveLength(10);
    expect(itemIdsFor(activePool(PATTERN_INDEX, { jlpt: { N4: true }, cats: { conditional: true } }), 'cloze')).toHaveLength(10);
  });

  it('lépcsők: helyes súgó nélkül kettővel, súgóval eggyel feljebb, hibára vissza az elejére (azonnal esedékes)', () => {
    expect(INTERVALS_DAYS).toEqual([0, 1, 3, 7, 14, 30]);
    expect(BOX_LABELS).toHaveLength(6);
    expect([srsQuality(true, 0), srsQuality(true, 1), srsQuality(true, 2), srsQuality(false, 0)]).toEqual([2, 1, 1, 0]);
    const store = {};
    const t0 = Date.UTC(2026, 11, 8, 10);
    expect(srsRecord(store, 'tara', 2, t0)).toEqual({ b: 2, r: 1, l: 0, t: t0, d: t0 + 3 * DAY });
    expect(srsRecord(store, 'tara', 1, t0 + DAY)).toEqual({ b: 3, r: 2, l: 0, t: t0 + DAY, d: t0 + 8 * DAY });
    srsRecord(store, 'tara', 2, t0 + 2 * DAY);
    srsRecord(store, 'tara', 2, t0 + 3 * DAY);
    expect(store.tara.b).toBe(5);
    expect(srsRecord(store, 'tara', 2, t0 + 4 * DAY)).toMatchObject({ b: 5, d: t0 + 34 * DAY });
    expect(srsRecord(store, 'tara', 0, t0 + 5 * DAY)).toEqual({ b: 0, r: 6, l: 1, t: t0 + 5 * DAY, d: t0 + 5 * DAY });
    srsRecord(store, 'eba', 2, t0);
    expect(srsDue(store, ['tara', 'eba', 'nara'], t0 + 5 * DAY)).toEqual({ due: ['tara', 'eba'], seen: ['tara', 'eba'], unseen: ['nara'] });
    expect(srsDue(store, ['tara', 'eba', 'nara'], t0 + DAY)).toEqual({ due: [], seen: ['tara', 'eba'], unseen: ['nara'] });
    expect(srsBoxes(store)).toEqual([1, 0, 1, 0, 0, 0]);
    expect(srsBoxes(undefined)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe('Nyelvtani minták: a kör', () => {
  const pool = activePool(ALL, { jlpt: { N4: true }, cats: { conditional: true } });

  it('egy körben egy minta csak egyszer, amíg a készlet engedi; utána elölről; a példa a minta példái közül', () => {
    const r = pickRound(pool, { count: 5, rnd: seeded(3) });
    expect(r).toHaveLength(5);
    expect(new Set(r.map(c => c.pattern.id)).size).toBe(5);
    r.forEach(c => expect(c.ex).toBeLessThan(c.pattern.examples.length));
    const long = pickRound(pool, { count: 12, rnd: seeded(5) });
    expect(long).toHaveLength(12);
    expect(new Set(long.slice(0, 5).map(c => c.pattern.id)).size).toBe(5);
    expect(new Set(long.slice(5, 10).map(c => c.pattern.id)).size).toBe(5);
    expect(pickRound([], { count: 5 })).toEqual([]);
    expect(pickRound(pool, { count: 0 })).toEqual([]);
  });

  it('ismétlés-ütemezéssel előbb az esedékesek, aztán az újak, a maradék véletlenül; kiegészítésnél a példa az elemé', () => {
    const t0 = Date.UTC(2026, 11, 8, 10);
    const store = {};
    srsRecord(store, 'nara', 0, t0 - DAY); // esedékes
    srsRecord(store, 'eba', 2, t0 - DAY); // még nem esedékes (3 nap)
    const r = pickRound(pool, { srs: true, store, count: 4, rnd: seeded(9), now: t0 });
    expect(r[0].pattern.id).toBe('nara');
    expect(r.slice(1, 4).map(c => c.pattern.id).sort()).toEqual(['baai_wa', 'tara', 'to_conditional']);
    // mind esedékes vagy új, de több kártya kell: a maradék a még nem szerepelt mintákból (az eba)
    const r5 = pickRound(pool, { srs: true, store, count: 5, rnd: seeded(9), now: t0 });
    expect(r5[4].pattern.id).toBe('eba');
    // kiegészítés: példánként; az esedékes példa jön elsőnek, a saját példájával
    const cs = {};
    srsRecord(cs, 'tara:1', 0, t0 - DAY);
    const rc = pickRound(pool, { mode: 'cloze', srs: true, store: cs, count: 3, rnd: seeded(2), now: t0 });
    expect(rc[0]).toMatchObject({ ex: 1 });
    expect(rc[0].pattern.id).toBe('tara');
  });

  it('adaptívan (legalább 10 válasz után) a gyengébb minták gyakrabban jönnek', () => {
    expect(PATTERN_ADAPTIVE_MIN).toBe(10);
    expect(adaptiveWeight(undefined)).toBeCloseTo(1.8);
    expect(adaptiveWeight({ c: 0, w: 4 })).toBe(3);
    expect(adaptiveWeight({ c: 4, w: 0 })).toBe(1);
    const stats = { tara: { c: 0, w: 10 }, eba: { c: 10, w: 0 }, nara: { c: 10, w: 0 }, to_conditional: { c: 10, w: 0 }, baai_wa: { c: 10, w: 0 } };
    const firsts = mode => {
      const rnd = seeded(11);
      let n = 0;
      for (let i = 0; i < 400; i++) if (pickRound(pool, { count: 1, adaptive: true, stats, attempts: mode, rnd })[0].pattern.id === 'tara') n++;
      return n / 400;
    };
    expect(firsts(10)).toBeGreaterThan(0.33); // 3 / 7 körül
    expect(firsts(9)).toBeLessThan(0.3); // 1 / 5 körül: még nem adaptív
  });

  it('négy lehetőség: a helyes és három másik, a rokon minták előbb; szűk készletnél a teljes adatból', () => {
    const tara = byId('tara');
    const opts = patternOptions(tara, pool, ALL, seeded(4));
    expect(opts).toHaveLength(4);
    expect(opts.filter(o => o.correct).map(o => o.pattern.id)).toEqual(['tara']);
    expect(new Set(opts.map(o => o.pattern.id)).size).toBe(4);
    expect(opts.map(o => o.pattern.id)).toEqual(expect.arrayContaining(['eba', 'nara']));
    // csak egy minta a készletben: a rokonok a teljes adatból
    const solo = patternOptions(tara, [tara], ALL, seeded(4));
    expect(solo).toHaveLength(4);
    expect(solo.map(o => o.pattern.id)).toEqual(expect.arrayContaining(['tara', 'eba', 'nara', 'to_omou']));
  });

  it('a fordítás tálcája: a mondat tokenjei és legfeljebb két csapda (nem írásjel, nem a mondat része)', () => {
    const tara = byId('tara');
    const ex = tara.examples[0];
    const tray = translateTray(tara, ex, pool, ALL, seeded(4));
    expect(tray.correct).toEqual(ex.tokens);
    expect(tray.traps.length).toBeLessThanOrEqual(2);
    expect(tray.traps.length).toBeGreaterThan(0);
    tray.traps.forEach(t => {
      expect(ex.tokens).not.toContain(t);
      expect(t).not.toMatch(/^[、。・？！]$/);
      expect(t.length).toBeGreaterThanOrEqual(2);
    });
    expect(tray.items.filter(i => i.trap).map(i => i.kana)).toEqual(tray.traps);
    expect(tray.items.filter(i => !i.trap).map(i => i.kana)).toEqual(ex.tokens);
    ALL.slice(0, 60).forEach(p => {
      const t = translateTray(p, p.examples[0], ALL, ALL, seeded(1));
      expect(t.traps.length).toBeLessThanOrEqual(2);
      expect(new Set(t.items.map(i => i.kana)).size).toBe(t.items.length);
    });
  });
});

describe('Nyelvtani minták: a válasz kiértékelése', () => {
  const tara = byId('tara');
  const ex = tara.examples[0];

  it('kana, romaji (kiejtés szerinti partikulával), katakana: mind a hiragana alakra', () => {
    expect(normKana(' ッタラ ')).toBe('ったら');
    expect(clozeKana('ttara', 'ったら')).toBe('ったら');
    expect(clozeKana('ッタラ', 'ったら')).toBe('ったら');
    expect(clozeKana('wa', 'は')).toBe('は');
    expect(clozeKana('o', 'を')).toBe('を');
    expect(kanaDiff('ったらば', 'ったら').map(o => `${o.type}:${o.ch}`)).toEqual(['eq:っ', 'eq:た', 'eq:ら', 'del:ば']);
    expect(kanaDiff('たら', 'ったら').map(o => o.type)).toEqual(['ins', 'eq', 'eq']);
  });

  it('kiegészítés: helyes, rokon minta, másik minta, elírás, másik morféma, üres (a NihonCore sorrendjében)', () => {
    expect(diagnoseCloze(tara, ex, 'ったら', ALL)).toMatchObject({ match: true, code: null });
    expect(diagnoseCloze(tara, ex, 'ttara', ALL)).toMatchObject({ match: true });
    expect(diagnoseCloze(tara, ex, 'なら', ALL)).toMatchObject({ match: false, code: 'contrast_confused', other: { id: 'nara' } });
    expect(diagnoseCloze(tara, ex, 'ければ', ALL)).toMatchObject({ code: 'contrast_confused', other: { id: 'eba' } });
    expect(diagnoseCloze(tara, ex, 'ても', ALL)).toMatchObject({ code: 'wrong_pattern', other: { id: 'temo' } });
    expect(diagnoseCloze(tara, ex, 'ったらば', ALL)).toMatchObject({ code: 'typo', distance: 1 });
    expect(diagnoseCloze(tara, ex, 'xyz', ALL)).toMatchObject({ code: 'wrong_form', distance: 6 });
    expect(diagnoseCloze(tara, ex, '  ', ALL)).toMatchObject({ match: false, code: 'empty' });
  });

  it('fordítás: pontos sorrend, jó elemek rossz sorrendben, más elemek, üres; részpont a helyén állókért', () => {
    const c = ex.tokens;
    expect(diagnoseTranslate(c.slice(), c)).toEqual({ match: true, code: null, posOk: 6, slots: 6 });
    expect(diagnoseTranslate(['ふったら', 'あめが', '、', 'うちに', 'います', '。'], c)).toEqual({ match: false, code: 'wrong_order', posOk: 4, slots: 6 });
    expect(diagnoseTranslate(['あめが', 'ふったら', '、', 'うちに'], c)).toEqual({ match: false, code: 'wrong_form', posOk: 4, slots: 6 });
    expect(diagnoseTranslate([], c)).toEqual({ match: false, code: 'empty', posOk: 0, slots: 6 });
  });

  it('pont: felismerés 10, kiegészítés 12, fordítás 14; súgónként 3-mal kevesebb; hibás fordításnál részpont', () => {
    expect([patternPoints('recognition', true), patternPoints('cloze', true), patternPoints('translate', true)]).toEqual([10, 12, 14]);
    expect(patternPoints('cloze', true, 2)).toBe(6);
    expect(patternPoints('recognition', true, 4)).toBe(0);
    expect(patternPoints('recognition', false)).toBe(0);
    expect(patternPoints('translate', false, 0, { posOk: 4, slots: 6 })).toBe(4);
    expect(patternPoints('translate', false, 1, { posOk: 4, slots: 6 })).toBe(1);
    expect(patternPoints('translate', false, 0, { posOk: 0, slots: 6 })).toBe(0);
  });
});
