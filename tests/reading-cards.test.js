// Olvasmányok 2.0 (docs/OLVASMANYOK-2.md, 7. pont): a szó és a szókártya összekötése (tools/reading-cards.mjs) és a
// személyes szókincsfedettség (tools/vocab-coverage.mjs), az app nélkül. A valódi app-kártyákkal és tanulói
// állapotokkal: tests/reading-coverage-app.test.js.
//  - kézzel kiszámolt fedettség a próbaszövegen (tests/fixtures/reading-2) többféle szókinccsel;
//  - a partikula, a szám és a név nem számít; kerekítés lefelé; kártya nélkül mindig ismeretlen;
//  - azonos kana, más szó: a 居間 (nappali), a 火 (tűz) és a többi más szó kártyája nem tesz ismertté semmit;
//  - a hat lektorált szöveg számai a tervben rögzített értékek (mintatanulók leckék szerint); a tizenkét új szövegéi a
//    jegyzőkönyvekben (reading-n5-new, reading-n4-new, reading-n3-new), itt csak az, hogy minden szavuknak van fajtája.
import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_WORDS } from '../tools/reading-lib.mjs';
import { readSources } from '../tools/build-reading.mjs';
import { GLOSS_CARDS, OLD_NAMES, cardId, cardKana, collisions, contentWords, knownUpToLesson, wordKinds } from '../tools/reading-cards.mjs';
import { coverage, knownIds } from '../tools/vocab-coverage.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [fixture] = readSources(path.join(ROOT, 'tests/fixtures/reading-2'));
const LIBRARY = readSources(), OLD = LIBRARY.filter(x => x.t.format !== 2); // a hat lektorált szöveg a régi formátumú
const old = id => OLD.find(x => x.t.id === id).t;
const ids = (...kana) => new Set(kana.map(cardId));
const every = new Set(ALL_WORDS.map(w => cardId(w.kana)));
const clone = o => JSON.parse(JSON.stringify(o));
const both = (words, known) => { const c = coverage(words, known); return [c.percent, c.uniquePercent]; };

describe('a számítás (nyelvtől független)', () => {
  const words = [{ id: 'es_casa', key: 'casa', n: 3 }, { id: 'es_agua', key: 'agua', n: 1 }, { id: null, key: 'Zaragoza', n: 2 }];

  it('a fő mutató az előfordulásokat, a kiegészítő a különböző szavakat számolja; kártya nélkül mindig ismeretlen', () => {
    expect(coverage(words, new Set(['es_casa']))).toEqual({ total: 6, known: 3, percent: 50, unique: 3, uniqueKnown: 1, uniquePercent: 33 });
    expect(both(words, new Set(['es_casa', 'es_agua']))).toEqual([66, 66]);
    // a hiányzó kártyát semmilyen halmazelem nem teheti ismertté
    expect(coverage(words, new Set([null, undefined, 'null', 'undefined', 'Zaragoza', '?Zaragoza'])).known).toBe(0);
  });

  it('lefelé kerekít: a 100% csak akkor jön ki, ha minden szó ismert', () => {
    expect(both([{ id: 'a', n: 999 }, { id: 'b', n: 1 }], new Set(['a']))).toEqual([99, 50]);
    expect(both([{ id: 'a', n: 999 }, { id: 'b', n: 1 }], new Set(['a', 'b']))).toEqual([100, 100]);
    expect(both([{ id: 'a', n: 1 }, { id: 'b', n: 999 }], new Set(['a']))[0]).toBe(0);
  });

  it('üres szólistánál nincs százalék; ugyanaz a kártya két sorban egy különböző szó', () => {
    expect(coverage([], new Set(['a']))).toEqual({ total: 0, known: 0, percent: null, unique: 0, uniqueKnown: 0, uniquePercent: null });
    expect(coverage([{ id: 'a' }, { id: 'a' }, { id: null, key: 'x' }, { id: null, key: 'y' }], new Set(['a']))).toMatchObject({ total: 4, known: 2, unique: 3, uniqueKnown: 1 });
  });

  it('a bemenetet nem módosítja', () => {
    const frozen = Object.freeze(words.map(w => Object.freeze({ ...w })));
    const known = new Set(['es_casa']);
    coverage(frozen, known);
    expect([...known]).toEqual(['es_casa']);
    const cards = Object.freeze([Object.freeze({ en: 'casa', ok: true }), Object.freeze({ en: 'agua', ok: false })]);
    expect([...knownIds(cards, c => `es_${c.en}`, c => c.ok)]).toEqual(['es_casa']);
  });
});

describe('a próbaszöveg, kézzel kiszámolva', () => {
  const t = fixture.t, words = contentWords(t);
  const count = kind => wordKinds(t).filter(w => w.kind === kind).length;

  it('hibátlan, és a 86 szóegységből 45 számít: a partikula, a szám és a név nem', () => {
    expect(fixture.check.errors).toEqual([]);
    // 86 szó: 36 funkciószó, 1 szám (八時), 4 név (ミラ), 45 tartalmi szó, ebből 2 kártya nélküli szómagyarázat (今, おはよう)
    expect([wordKinds(t).length, count('func'), count('number'), count('name'), count('gloss'), count('nocard'), count('card')]).toEqual([86, 36, 1, 4, 2, 0, 43]);
    expect(coverage(words, new Set())).toMatchObject({ total: 45, unique: 32 });
    expect(Object.fromEntries(words.filter(w => w.n > 1).map(w => [w.key, w.n]))).toEqual({ みず: 6, のむ: 2, いう: 2, ほん: 5, いい: 2, ともだち: 2 });
  });

  it.each([
    ['üres szókincs', new Set(), 0, 0],
    ['csak a víz és a könyv (6 + 5 előfordulás)', ids('みず', 'ほん'), 24, 6],
    ['minden, ami elérhető: 43/45 és 30/32', every, 95, 93],
    ['minden, csak a víz nem: 37/45 és 29/32', new Set([...every].filter(x => x !== cardId('みず'))), 82, 90],
    ['csak a szövegben nem szereplő szavak', ids('ぎんこう', 'てがみ', 'くるま'), 0, 0],
    ['csak a más szó kártyái (居間, 火, 五日, 置く)', ids('いま', 'ひ', 'いつか', 'おく'), 0, 0]
  ])('%s', (_, known, percent, unique) => expect(both(words, known)).toEqual([percent, unique]));

  it('a szómagyarázatos szó: ha a kártya ugyanaz a szó (@card), számít; ha más (@other), soha', () => {
    const at = k => words.find(w => w.key.split('|')[0] === k);
    expect(at('あたためる').id).toBe(cardId('あたためる'));
    expect(at('いま').id).toBe(null);
    expect(at('おはよう').id).toBe(null);
    expect(t.vocab.linked).toEqual(['あたためる']);
    // a védelem nélkül (a 今 szómagyarázata nélkül) az 居間 kártyája tévesen ismertté tenné a „most” szót
    const naive = clone(t); delete naive.gloss['今'];
    expect(coverage(contentWords(naive), ids('いま')).known).toBe(1);
  });

  it('az ütközések listája: más szó kártyája, több jelentésű és egyesített kártya', () => {
    expect(collisions(t).map(c => `${c.kind}:${c.lemma}`)).toEqual(['senses:のむ', 'blocked:いま', 'senses:あげる', 'senses:いる']);
    const x = clone(t); x.chapters[0].paras[0].w.push(['いか', 'いか']);
    expect(collisions(x).find(c => c.lemma === 'いか')).toMatchObject({ kind: 'merged' });
  });
});

describe('a hat lektorált szöveg', () => {
  const kinds = k => OLD.reduce((s, { t }) => s + wordKinds(t).filter(w => w.kind === k).length, 0);

  it('948 szó: a terv összesítése (2. és 7. pont), és minden szónak van fajtája', () => {
    expect(OLD).toHaveLength(6);
    expect(['func', 'number', 'name', 'nocard'].map(kinds)).toEqual([413, 21, 50, 0]);
    // 464 számolandó: 447 leckeszó és 17 szómagyarázatos; ezek közül a なくなる (1 előfordulás) kézzel összekötve
    expect(kinds('card') + kinds('gloss')).toBe(464);
    expect(kinds('card')).toBe(448);
    expect(OLD.reduce((s, { t }) => s + wordKinds(t).length, 0)).toBe(948);
  });

  it('a tizenkét új szöveg minden szava besorolt: kártya, szómagyarázat, név, szám vagy nyelvtani elem; kártya nélküli, magyarázatlan szó nincs', () => {
    const fresh = LIBRARY.filter(x => x.t.format === 2);
    expect(fresh).toHaveLength(12);
    for (const { t, check } of fresh) {
      const w = wordKinds(t);
      expect(w.length, t.id).toBe(check.words);
      expect(w.filter(x => !['func', 'number', 'name', 'card', 'gloss'].includes(x.kind)).map(x => x.form), t.id).toEqual([]);
      expect(w.filter(x => x.kind === 'name' && x.id), t.id).toEqual([]);
    }
  });

  it('a kézi táblák élnek: minden név és minden összekötött szómagyarázat tényleg a szövegben van', () => {
    expect(Object.keys(OLD_NAMES).sort()).toEqual(OLD.map(x => x.t.id).sort());
    for (const [id, names] of Object.entries(OLD_NAMES)) for (const n of names) {
      expect(old(id).gloss[n], `${id} ${n}`).toMatch(/név|bolt neve/);
      expect(wordKinds(old(id)).some(w => w.kind === 'name' && w.form === n), `${id} ${n}`).toBe(true);
    }
    // és fordítva: minden névként magyarázott szó a táblában van
    for (const { t } of OLD) for (const [g, hu] of Object.entries(t.gloss || {})) if (/név|a bolt neve/.test(hu)) expect(OLD_NAMES[t.id], `${t.id} ${g}`).toContain(g);
    for (const [id, o] of Object.entries(GLOSS_CARDS)) for (const k of Object.keys(o)) {
      expect(wordKinds(old(id)).some(w => w.kind === 'card' && w.lemma === k)).toBe(true);
      expect(ALL_WORDS.filter(w => w.kana === k).map(w => w.hu).join('; ')).toContain('meghal');
    }
  });

  it('más szó kártyája egyik szövegben sem tesz ismertté semmit', () => {
    const blocked = OLD.flatMap(({ t }) => collisions(t).filter(c => c.kind === 'blocked').map(c => `${t.id} ${c.form}→${c.lemma}`));
    expect(blocked).toEqual([
      'n5-atarashii-tomodachi 今→いま', 'n5-atarashii-tomodachi 日→ひ', 'n5-atarashii-tomodachi いつか→いつか',
      'n4-densha-no-tegami 日→ひ', 'n4-toshokan-yoru 今→いま', 'n4-yama-no-ue-no-mise おく→おく'
    ]);
    for (const { t } of OLD) expect(coverage(contentWords(t), ids('いま', 'ひ', 'いつか', 'おく')).known, t.id).toBe(0);
  });

  // Mintatanulók, akik az adott leckéig minden szót megtanultak: [szövegfedettség, egyedi szavak]. Ezek példák, nem
  // garanciák: aki más sorrendben tanul, más számot kap (lásd a véletlen szókincsű próbát az app-tesztben).
  it.each([
    ['n5-ame-no-hi', [50, 54], [70, 75], [97, 96], [97, 96], [100, 100]],
    ['n5-pan-no-mise', [80, 70], [88, 83], [97, 95], [97, 95], [100, 100]],
    ['n5-atarashii-tomodachi', [73, 65], [89, 83], [95, 92], [95, 92], [96, 94]],
    ['n4-densha-no-tegami', [54, 49], [77, 70], [90, 86], [92, 90], [96, 95]],
    ['n4-toshokan-yoru', [47, 43], [71, 71], [95, 96], [95, 96], [95, 96]],
    ['n4-yama-no-ue-no-mise', [52, 40], [73, 68], [92, 91], [94, 94], [95, 95]]
  ])('%s: 6., 12., 24., 48. leckéig és minden kártyával', (id, ...rows) => {
    const words = contentWords(old(id));
    expect([6, 12, 24, 48].map(l => both(words, knownUpToLesson(l))).concat([both(words, every)])).toEqual(rows);
  });
});

describe('a szó kártyája', () => {
  it('a pontos kana, különben a több alakú kártya (いい/よい); ami nincs, az nincs', () => {
    expect(cardKana('みず')).toBe('みず');
    const slash = ALL_WORDS.find(w => w.kana.includes('/')).kana;
    for (const k of slash.split('/')) if (!ALL_WORDS.some(w => w.kana === k)) expect(cardKana(k)).toBe(slash);
    expect(cardKana('おかね')).toBe(null);
    expect(cardKana('')).toBe(null);
  });

  it('minden kanának saját azonosítója van (a tiltott jelek cseréje sem von össze két szót)', () => {
    const kana = [...new Set(ALL_WORDS.map(w => w.kana))];
    expect(new Set(kana.map(cardId)).size).toBe(kana.length);
  });
});
