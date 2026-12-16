// V13.176: az olvasmányok adatai. A forrás a reading-src/*.txt (a pilot jóváhagyott jegyzetei), ebből a
// tools/build-reading.mjs írja a reading/<id>.json-t és a reading_index.js-t. Itt ellenőrizzük, hogy:
//  - minden szöveg átmegy a szint-ellenőrzésen (kandzsi, olvasat, szókincs a leckékből, nem tanított jelentés, a
//    szómagyarázatok aránya), és a generált fájlok frissek (a forrás változása után a buildet futtatni kell);
//  - az ellenőrzés tényleg jelzi a pilotban kipróbált 13 hibát, és nem jelzi a 3 helyes esetet (mutációs próba);
//  - a hat jóváhagyott szöveg betűre az, amit a felhasználó 2026-12-16-án véglegesnek fogadott el.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { checkText, UNTAUGHT_SENSES, SENSE_EXCEPTIONS, vocabLevel } from '../tools/reading-lib.mjs';
import { INDEX_FILE, indexSource, readSources } from '../tools/build-reading.mjs';
import { senseList } from '../tools/reading-senses.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const sha = text => createHash('sha256').update(text).digest('hex');
const items = readSources();
const ctx = {}; vm.createContext(ctx);
vm.runInContext(readFileSync(INDEX_FILE, 'utf8') + '\nthis.READING_INDEX = READING_INDEX;', ctx);
const INDEX = ctx.READING_INDEX;

// A jóváhagyott szövegek (a pilot FROZEN.sha256 listája, LF sorvéggel)
const APPROVED = {
  'reading-src/1-n5-ame.txt': 'e9aeb2354839fdccf48b44ff34ece6980aa0b2229a7ba8030207149ec4b24593',
  'reading-src/2-n5-pan.txt': '37d0a6bbc0387efe9c9dac612e5060a2c99431829aca35639193693997db9379',
  'reading-src/3-n5-tomo.txt': '590ff68ad04c6aa0a409f582c53692a587939928daf2c9f6ee6c264670ebe8db',
  'reading-src/4-n4-tegami.txt': '74aaa347f7d2a5746af6351b1ce705abffdb23daa220ebb8fe9e34e8cea2d206',
  'reading-src/5-n4-tosho.txt': '264132d0acaf3c80a4c341a610c375cff0dc87276fc2be9077b6864752b285ad',
  'reading-src/6-n4-yama.txt': '9bb46183eb23a52737ad9d6c3bcec123c9f7625a74b2debc7d1f14cfe51fc48b',
  'reading/n4-densha-no-tegami.json': 'fb7e1ae298be2cee81a8aec410026e498b112a60a769045942576223466e5cdb',
  'reading/n4-toshokan-yoru.json': '2f70e35bec472397d851fef5535c8f7f32923936a0e41a5aeebcf7c3c0dd1e0b',
  'reading/n4-yama-no-ue-no-mise.json': '3de4e47b196a6e790af7a0fc0281f1a61d2aca7ad0bd3f695c81436000b5afe4',
  'reading/n5-ame-no-hi.json': 'c7e5556783e509c24210885afbe2093c8ba33e6e7a541f5d00f6ed0567e1d7d1',
  'reading/n5-atarashii-tomodachi.json': '84810bfab5e8a653a618daf0be9b17716cc03b739c73c2bb8fb733177243d686',
  'reading/n5-pan-no-mise.json': '8753cf4441777aad9d7da0cf705f8c922af6f4866cdf21436bb05d09e37b4f92'
};

describe('olvasmányok: a szövegek', () => {
  it('hat szöveg, három N5 és három N4, mindhárom műfajjal; az azonosítók egyediek', () => {
    expect(items.map(x => x.t.id)).toEqual(['n5-ame-no-hi', 'n5-pan-no-mise', 'n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru', 'n4-yama-no-ue-no-mise']);
    expect(items.map(x => x.t.jlpt)).toEqual(['N5', 'N5', 'N5', 'N4', 'N4', 'N4']);
    expect(new Set(items.map(x => x.t.type))).toEqual(new Set(['story', 'news', 'serial']));
  });

  it('minden szöveg átmegy az ellenőrzésen (kandzsi, olvasat, szókincs, jelentés, szómagyarázat-arány)', () => {
    expect(Object.fromEntries(items.map(x => [x.t.id, x.check.errors]))).toEqual(Object.fromEntries(items.map(x => [x.t.id, []])));
  });

  it('a jóváhagyott hat szöveg forrása és JSON-ja betűre változatlan', () => {
    const files = [...readdirSync(path.join(ROOT, 'reading-src')).filter(f => f.endsWith('.txt')).map(f => `reading-src/${f}`),
      ...readdirSync(path.join(ROOT, 'reading')).filter(f => f.endsWith('.json')).map(f => `reading/${f}`)].sort();
    expect(Object.fromEntries(files.map(f => [f, sha(read(f))]))).toEqual(APPROVED);
  });

  it('a reading/<id>.json a forrásból generált, és friss', () => {
    for (const { t, text } of items) expect(read(`reading/${t.id}.json`), t.id).toBe(text);
  });

  it('a reading_index.js friss (tools/build-reading.mjs), a kivonat a JSON-é', () => {
    expect(read('reading_index.js')).toBe(indexSource(items));
    for (const { t, text } of items) {
      const e = INDEX.find(x => x.id === t.id);
      expect(e.h).toBe(createHash('sha1').update(text).digest('hex').slice(0, 10));
      expect(e.ch.map(c => c.id)).toEqual(t.chapters.map(c => c.id));
      expect(e.ch.map(c => c.paras)).toEqual(t.chapters.map(c => c.paras.map(p => p.id)));
    }
  });

  it('az index: a kana nézet egyértelműsítése csak a yama két bekezdésében', () => {
    expect(Object.fromEntries(INDEX.filter(e => e.ks).map(e => [e.id, e.ks]))).toEqual({ 'n4-yama-no-ue-no-mise': { 'c2/p1': [10], 'c3/p3': [2] } });
  });

  it('a folytatásos szövegnek több fejezete van, címmel; a többi egy fejezet', () => {
    for (const { t } of items) {
      if (t.type === 'serial') {
        expect(t.chapters.length, t.id).toBeGreaterThan(1);
        expect(t.chapters.every(c => c.title && c.titleHu), t.id).toBe(true);
      } else expect(t.chapters.length, t.id).toBe(1);
    }
  });

  it('a magyar szövegekben nincs gondolatjel és felkiáltójel', () => {
    for (const { t } of items) {
      const hu = [t.titleHu, t.lead, ...t.chapters.flatMap(c => [c.titleHu || '', ...c.paras.map(p => p.hu)]), ...Object.values(t.gloss || {})];
      expect(hu.filter(s => /[—!]/.test(s)), t.id).toEqual([]);
    }
  });
});

describe('olvasmányok: a szint szabályai', () => {
  it('a szó szintje az első tanítási helyéé: az N4 címkés, de a Dekiru 1-ben tanított szó N5', () => {
    expect(vocabLevel('いっしょに')).toMatchObject({ lv: 1 });
    expect(vocabLevel('こたえる')).toMatchObject({ lv: 1 });
    expect(vocabLevel('ひっこす')).toMatchObject({ lv: 2 });
    expect(vocabLevel('みず')).toBeFalsy();
  });

  it('a nem tanított jelentések listája: いつか, なくなる, おく; kivétel jelenleg nincs', () => {
    expect(Object.keys(UNTAUGHT_SENSES).sort()).toEqual(['いつか', 'おく', 'なくなる']);
    expect(SENSE_EXCEPTIONS).toEqual({});
  });

  it('a szűrőlista: a három szó szómagyarázattal kikerült belőle', () => {
    const list = senseList();
    expect(list.filter(l => l.startsWith('c')).length).toBeGreaterThan(300);
    for (const w of ['いつか', 'なくなる', 'おく']) expect(list.some(l => l.includes(`→${w}  ::`)), w).toBe(false);
  });
});

describe('olvasmányok: az ellenőrzés jelzi a hibákat (mutációs próba)', () => {
  const base = () => JSON.parse(read('reading/n5-ame-no-hi.json'));
  const yama = () => JSON.parse(read('reading/n4-yama-no-ue-no-mise.json'));
  const errorCases = {
    'elírt olvasat (電車[でんさ])': t => { t.chapters[0].paras[0].w[14] = '電車[でんさ]'; },
    'szint feletti kandzsi (駅 N4 egy N5 szövegben)': t => { t.chapters[0].paras[0].w[10] = '駅[えき]'; },
    'zárójel nélküli kandzsi (雨)': t => { t.chapters[0].paras[0].w[4] = '雨'; },
    'katakana a zárójelben (雨[アメ])': t => { t.chapters[0].paras[0].w[4] = '雨[アメ]'; },
    'ismeretlen szó, szómagyarázat nélkül': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ぴよぴよ'); },
    'szint feletti szó (ひっこす, először a 26. leckében)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ひっこす'); },
    'N5 címkés, de csak a Dekiru 2-ben (さる, 38. lecke)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'さる'); },
    'N5 címkés, de leckéhez nincs rendelve (みず)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'みず'); },
    'ismétlődő bekezdés-azonosító': t => { t.chapters[0].paras[1].id = 'p1'; },
    'hiányzó fordítás': t => { t.chapters[0].paras[2].hu = ''; },
    'rossz műfaj': t => { t.type = 'poem'; },
    'túl sok szómagyarázat': t => { t.gloss = { ...t.gloss, かさ: 'esernyő', えき: 'állomás', あさ: 'reggel', まど: 'ablak' }; },
    'nem tanított jelentés szómagyarázat nélkül (おく, yama)': () => { const t = yama(); delete t.gloss['おく']; return t; }
  };
  for (const [name, fn] of Object.entries(errorCases)) {
    it(`jelzi: ${name}`, () => {
      let t = base(); t = fn(t) || t;
      expect(checkText(t).errors.length).toBeGreaterThan(0);
    });
  }
  const fineCases = {
    'いっしょに (N4 címke, 5. lecke) N5 szövegben': t => { t.chapters[0].paras[0].w.splice(2, 1, 'いっしょに'); },
    'こたえる (N4 címke, 22. lecke) N5 szövegben': t => { t.chapters[0].paras[0].w.splice(2, 1, ['こたえました', 'こたえる']); },
    'ありがとう (leckére hivatkozó kivétel)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ありがとう'); }
  };
  for (const [name, fn] of Object.entries(fineCases)) {
    it(`nem jelzi: ${name}`, () => {
      const t = base(); fn(t);
      expect(checkText(t).errors).toEqual([]);
    });
  }
});
