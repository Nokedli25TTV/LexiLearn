// Olvasmányok 2.0: a 12 új szöveg összesített auditja (docs/OLVASMANYOK-AUDIT.md) a forrásból újraszámolva
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { readSources } from '../tools/build-reading.mjs';
import { cardId, contentWords, knownUpToLesson, wordKinds } from '../tools/reading-cards.mjs';
import { ALL_WORDS } from '../tools/reading-lib.mjs';
import { coverage } from '../tools/vocab-coverage.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// A három N5-ös az olvasmanyok-2/src mappában várja a jóváhagyást, a kilenc N4-es és N3-as 2026-12-24 óta a könyvtárban van
const items = [...readSources(path.join(ROOT, 'olvasmanyok-2/src')), ...readSources().filter(x => x.t.format === 2)];
const doc = readFileSync(path.join(ROOT, 'docs/OLVASMANYOK-AUDIT.md'), 'utf8');
const TYPE = { story: 'történet', article: 'ismertető', diary: 'napló', news: 'fiktív hír', dialogue: 'párbeszéd', serial: 'folytatásos' };
const every = new Set(ALL_WORDS.map(w => cardId(w.kana)));
const LEARNERS = [6, 12, 24, 48].map(knownUpToLesson).concat(every);
const questions = t => Object.values(t.questions).flat();
const longest = q => q.a[0].length > Math.max(q.a[1].length, q.a[2].length);
const shortest = q => q.a[0].length < Math.min(q.a[1].length, q.a[2].length);

// A fedettség külön, szóegységenként összeadva: a vocab-coverage.mjs és a contentWords nélkül
function byHand(t, known) {
  const words = new Map();
  let all = 0, hit = 0;
  for (const w of wordKinds(t)) {
    if (w.kind !== 'card' && w.kind !== 'gloss') continue;
    const is = w.kind === 'card' && known.has(w.id);
    all++; hit += is;
    words.set(w.id || w.lemma, is);
  }
  return [Math.floor((100 * hit) / all), Math.floor((100 * [...words.values()].filter(Boolean).length) / words.size)];
}

describe('a 12 új szöveg összesített auditja', () => {
  it('12 hibátlan szöveg: 3 N5, 3 N4, 6 N3, mind lektorálatlan, egyedi azonosítóval', () => {
    expect(items.map(x => x.check.errors).flat()).toEqual([]);
    expect(items.map(x => x.t.jlpt)).toEqual(['N5', 'N5', 'N5', 'N4', 'N4', 'N4', 'N3', 'N3', 'N3', 'N3', 'N3', 'N3']);
    expect(new Set(items.map(x => x.t.id)).size).toBe(12);
    expect(items.every(x => x.t.review === 'none')).toBe(true);
  });

  it('az összesítő tábla minden sora a forrásból számolt', () => {
    for (const { t, text, check } of items) {
      const cw = contentWords(t);
      const row = `| ${t.titleHu} | ${t.jlpt} | ${TYPE[t.type]} | \`${createHash('sha256').update(text).digest('hex').slice(0, 12)}\` | ${check.words} | ${cw.reduce((s, w) => s + w.n, 0)} / ${cw.length} | ${t.chapters.length} | ${questions(t).length} | ${Object.values(t.notes).flat().length} |`;
      expect(doc).toContain(row);
    }
    expect(doc).toContain(`Összesen ${items.reduce((s, x) => s + x.check.words, 0)} szóegység`);
  });

  it('a fedettségi tábla két külön számítással ugyanaz (12 szöveg, 5 tanulói állapot, 2 mutató)', () => {
    let same = 0;
    for (const { t } of items) {
      const cells = LEARNERS.map(known => {
        const c = coverage(contentWords(t), known);
        expect(byHand(t, known)).toEqual([c.percent, c.uniquePercent]);
        same += 2;
        return `${c.percent} / ${c.uniquePercent}`;
      });
      expect(doc).toContain(`| ${t.titleHu} | ${cells.join(' | ')} |`);
    }
    expect(same).toBe(120);
  });

  it('a helyes válasz hossza szintenként kiegyenlített: legfeljebb a kérdések harmadánál a leghosszabb vagy a legrövidebb', () => {
    const of = lv => items.filter(x => x.t.jlpt === lv).flatMap(x => questions(x.t));
    const [n5, n4, n3] = ['N5', 'N4', 'N3'].map(of);
    expect(doc).toContain(`| kérdés | ${n5.length} | ${n4.length} | ${n3.length} | ${n5.length + n4.length + n3.length} |`);
    expect(doc).toContain(`| a helyes válasz a leghosszabb | ${n5.filter(longest).length} | ${n4.filter(longest).length} | ${n3.filter(longest).length} |`);
    expect(doc).toContain(`| a helyes válasz a legrövidebb | ${n5.filter(shortest).length} | ${n4.filter(shortest).length} | ${n3.filter(shortest).length} |`);
    for (const qs of [n5, n4, n3]) for (const kind of [longest, shortest]) expect(qs.filter(kind).length / qs.length).toBeLessThanOrEqual(1 / 3);
  });

  it('ugyanaz a szó a 12 szövegben ugyanazzal a jelentéssel áll', () => {
    const hu = new Map(), differs = [];
    for (const { t } of items) for (const [w, v] of Object.entries(t.vocab.words)) {
      const m = `${v.hu}|${v.here || ''}`;
      if (hu.has(w) && hu.get(w) !== m) differs.push(`${w}: ${hu.get(w)} ≠ ${m} (${t.id})`);
      hu.set(w, m);
    }
    expect(differs).toEqual([]);
  });
});
