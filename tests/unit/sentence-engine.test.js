// V13.157: a Mondat-Mester motorja (js/sentence/engine.js) a NihonCore mondatain (mondat/sentences.json). Az adat
// (627 mondat, a szintek, a kivonat, a 16 partikula, a 8 hibaszabály, a LexiLearn tipográfiája), a szűrés (szint,
// mód, funkció, idő, stílus), a partikula-hely elemzése (a rossz és a helyes partikula, miért itt, a
// hibaszabály; az adat minden szerepére saját magyarázat) és a mondat-puzzle ellenőrzése (az eredeti sorrend
// mindig jó, a „szó + partikula” párok felcserélhetők, az összetett állítmány kötött; az ige helye, a partikula
// helye, a szétválasztott pár).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ERROR_RULES, PARTICLES, SENTENCE_COUNT, SENTENCE_LEVELS, SENTENCES_HASH, SENTENCES_URL } from '../../js/sentence/data.js';
import { DIMS, LEVELS, analyseSlot, checkParticles, explainRole, extractPhrases, filterSentences, metaLabel, particleSolvable, sentenceFunction, sentenceJp, slotIndices, validatePuzzle } from '../../js/sentence/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = readFileSync(path.join(ROOT, SENTENCES_URL), 'utf8');
const LIST = JSON.parse(RAW);
const byId = id => LIST.find(s => s.id === id);
const allOn = values => Object.fromEntries(Object.keys(values).map(k => [k, true]));
const ALL = { fn: allOn(DIMS.fn.values), tense: allOn(DIMS.tense.values), reg: allOn(DIMS.reg.values) };
const idx = (s, ...jp) => jp.map(j => s.tokens.findIndex(t => t.jp === j));

describe('Mondat-Mester: az adat', () => {
  it('627 mondat három szinten, egyedi azonosítókkal; a kivonat a fájlé', () => {
    expect(LIST).toHaveLength(SENTENCE_COUNT);
    expect(SENTENCE_COUNT).toBe(627);
    expect(SENTENCE_LEVELS).toEqual({ N5: 224, N4: 301, N3: 102 });
    LEVELS.forEach(l => expect(LIST.filter(s => s.level === l)).toHaveLength(SENTENCE_LEVELS[l]));
    expect(new Set(LIST.map(s => s.id)).size).toBe(LIST.length);
    expect(createHash('sha1').update(RAW).digest('hex').slice(0, 10)).toBe(SENTENCES_HASH);
  });

  it('minden mondatnak van fordítása, ige vagy állítmány, és minden szava ismert típusú', () => {
    LIST.forEach(s => {
      expect(s.translation.length).toBeGreaterThan(2);
      expect(s.tokens.length).toBeGreaterThan(1);
      expect(s.tokens.every(t => ['word', 'particle', 'verb'].includes(t.type) && t.jp && t.romaji)).toBe(true);
      expect(['Non-Past', 'Past', 'Progressive']).toContain(s.metadata.tense);
      expect(['Polite', 'Casual']).toContain(s.metadata.register);
      expect(Object.keys(DIMS.fn.values)).toContain(sentenceFunction(s));
    });
    // a partikulák mind a tálcán vannak; 22 mondatban nincs partikula (csak a puzzle-ben)
    expect(LIST.filter(particleSolvable)).toHaveLength(605);
  });

  it('16 partikula és 8 hibaszabály, a LexiLearn tipográfiájával', () => {
    expect(PARTICLES.map(p => p.jp)).toEqual(['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の', 'から', 'まで', 'か', 'ね', 'よ', 'なら', 'でも']);
    expect(ERROR_RULES).toHaveLength(8);
    const texts = [...PARTICLES.flatMap(p => [p.hint, p.short, p.explain]), ...ERROR_RULES.map(r => r.message)];
    texts.forEach(t => {
      expect(t).not.toMatch(/—|!|<\/?strong>/);
      expect(t).not.toMatch(/"/);
    });
    expect(PARTICLES.find(p => p.id === 'to').hint).toBe('Társ („X-szel”)');
    // a fordításokban nincs gondolatjel és HTML
    LIST.forEach(s => expect(s.translation).not.toMatch(/—|<[a-z]/));
  });

  it('az adat minden partikula-szerepére saját magyarázat (nem az általános)', () => {
    const roles = new Set(LIST.flatMap(s => s.tokens.filter(t => t.type === 'particle').map(t => t.role)));
    const s = byId('s_n5_001');
    const generic = explainRole('???', s, 1, PARTICLES[0]);
    roles.forEach(role => {
      const t = explainRole(role, s, 1, PARTICLES[0]);
      expect(t, role).not.toBe(generic);
      expect(t, role).not.toMatch(/—|!/);
    });
  });
});

describe('Mondat-Mester: szűrés', () => {
  it('szint, mód, funkció, idő, stílus', () => {
    const n5 = filterSentences(LIST, { level: 'N5', mode: 'puzzle', ...ALL });
    expect(n5).toHaveLength(224);
    const n5p = filterSentences(LIST, { level: 'N5', mode: 'particles', ...ALL });
    expect(n5p.length).toBeLessThan(224);
    expect(n5p.every(particleSolvable)).toBe(true);
    const neg = filterSentences(LIST, { level: 'N5', mode: 'puzzle', ...ALL, fn: { Affirmative: false, Negative: true, Question: false } });
    expect(neg.length).toBeGreaterThan(0);
    expect(neg.every(s => sentenceFunction(s) === 'Negative')).toBe(true);
    const past = filterSentences(LIST, { level: 'N4', mode: 'puzzle', ...ALL, tense: { 'Non-Past': false, Past: true, Progressive: false } });
    expect(past.every(s => s.metadata.tense === 'Past')).toBe(true);
    const casual = filterSentences(LIST, { level: 'N3', mode: 'puzzle', ...ALL, reg: { Polite: false, Casual: true } });
    expect(casual.every(s => s.metadata.register === 'Casual')).toBe(true);
    expect(filterSentences(null, { level: 'N5', mode: 'puzzle', ...ALL })).toEqual([]);
  });

  it('a részletes funkció-címkék a három alapértékre képződnek', () => {
    const f = fn => sentenceFunction({ metadata: { function: fn } });
    expect([f('Affirmative'), f('Negative'), f('Question')]).toEqual(['Affirmative', 'Negative', 'Question']);
    expect([f('Audibility (Negative)'), f('Experience (Question)'), f('Permission (Asking)'), f('Desire'), f('')]).toEqual(['Negative', 'Question', 'Question', 'Affirmative', 'Affirmative']);
    expect([metaLabel('Non-Past'), metaLabel('Casual'), metaLabel('Question'), metaLabel('Masu')]).toEqual(['Jelen / jövő', 'Bizalmas', 'Kérdő', 'Masu']);
  });
});

describe('Mondat-Mester: partikula-kitöltő', () => {
  const s = byId('s_n5_001'); // 私 は 寿司 を 食べます

  it('a helyek, a helyes és a hibás kitöltés', () => {
    expect(sentenceJp(s)).toBe('私は寿司を食べます');
    expect(slotIndices(s)).toEqual([1, 3]);
    expect(checkParticles(s, { 1: 'wa', 3: 'wo' })).toEqual({ ok: true, perSlot: [{ slotIdx: 1, expectedId: 'wa', fillId: 'wa', ok: true }, { slotIdx: 3, expectedId: 'wo', fillId: 'wo', ok: true }] });
    const bad = checkParticles(s, { 1: 'ga' });
    expect(bad.ok).toBe(false);
    expect(bad.perSlot.map(x => [x.fillId, x.ok])).toEqual([['ga', false], [null, false]]);
  });

  it('a hiba elemzése: rossz, helyes, miért itt, hibaszabály', () => {
    const a = analyseSlot(s, 1, 'ga');
    expect(a.placed.jp).toBe('が');
    expect(a.expected.jp).toBe('は');
    expect(a.context).toBe('A **は** azért helyes, mert „én” itt a mondat témája: róla beszélünk.'.replace('„én”', `„${s.tokens[0].hu}”`));
    expect(a.rule).toMatch(/^A \*\*が\*\* új információt/);
    const b = analyseSlot(s, 3, 'wa');
    expect(b.expected.jp).toBe('を');
    expect(b.context).toContain('közvetlen tárgy');
    expect(b.rule).toBeNull();
    // üres hely (Nem tudom): nincs rossz partikula, nincs szabály
    const c = analyseSlot(s, 3, null);
    expect([c.placed, c.rule]).toEqual([null, null]);
    // a に a cselekvés helyszínén: a hibaszabály csak a felsorolt cselekvő igékkel (走ります igen, 遊びます nem)
    const run = byId('s_n5_007'); // 犬 が 庭 で 走ります
    expect(analyseSlot(run, 3, 'ni').rule).toMatch(/Cselekvés helyszínéhez a \*\*で\*\* kell\.$/);
    expect(analyseSlot(byId('s_n5_039'), 3, 'ni').rule).toBeNull();
  });
});

describe('Mondat-Mester: mondat-puzzle', () => {
  const s = byId('s_n5_001'); // 私 は 寿司 を 食べます

  it('az eredeti sorrend és a felcserélt párok jók', () => {
    expect(validatePuzzle([0, 1, 2, 3, 4], s)).toEqual({ valid: true });
    expect(validatePuzzle([2, 3, 0, 1, 4], s)).toEqual({ valid: true });
    expect(extractPhrases(s.tokens).map(p => p.map(t => t.jp).join(''))).toEqual(['私は', '寿司を', '食べます']);
  });

  it('a hibák: hiányos, ige nem a végén, partikula elöl, két partikula, szétválasztott pár', () => {
    expect(validatePuzzle([0, 1, 2], s).errorType).toBe('incomplete');
    expect(validatePuzzle([4, 0, 1, 2, 3], s).errorType).toBe('verb_not_at_end');
    expect(validatePuzzle([1, 0, 2, 3, 4], s).errorType).toBe('particle_first');
    expect(validatePuzzle([0, 2, 1, 3, 4], s).errorType).toBe('particle_after_particle');
    expect(validatePuzzle([2, 1, 0, 3, 4], s)).toMatchObject({ valid: false, errorType: 'pair_broken' });
    const msg = validatePuzzle([4, 0, 1, 2, 3], s);
    expect(msg.message).toContain('**mindig a mondat végén**');
    expect(msg.hint).toContain('**食べます**');
  });

  it('összetett állítmány: a vége kötött, előtte a párok szabadok', () => {
    const c = byId('s_n5_121'); // その 写真 は きれい です ね
    expect(validatePuzzle(c.tokens.map((_, i) => i), c)).toEqual({ valid: true });
    const [de, ne] = idx(c, 'です', 'ね');
    const head = c.tokens.map((_, i) => i).filter(i => i !== de && i !== ne);
    expect(validatePuzzle([...head, ne, de], c)).toMatchObject({ valid: false, errorType: 'predicate_order' });
    expect(validatePuzzle([...head, ne, de], c).message).toContain('**です ね**');
    // mellékmondat (作る なら …): az első igétől kötött, előtte szabad
    const d = byId('s_n4_cnd_003'); // ３Ｄゲーム を 作る なら ゴドー が 一番 いい です
    const swapped = [4, 5, 0, 1, 2, 3, 6, 7, 8];
    const r = validatePuzzle(swapped, d);
    expect(r).toMatchObject({ valid: false, errorType: 'predicate_order' });
    expect(r.message).toBe('Az első igétől kezdve a sorrend kötött: **作る なら ゴドー が 一番 いい です**. Ezek ebben a sorrendben zárják a mondatot.');
  });

  it('minden mondat eredeti sorrendje jó, a fordított (ha más) nem', () => {
    LIST.forEach(s2 => {
      const order = s2.tokens.map((_, i) => i);
      expect(validatePuzzle(order, s2).valid, s2.id).toBe(true);
      const rev = [...order].reverse();
      if (rev.some((x, i) => s2.tokens[x].jp !== s2.tokens[i].jp)) expect(validatePuzzle(rev, s2).valid, s2.id).toBe(false);
    });
  });
});
