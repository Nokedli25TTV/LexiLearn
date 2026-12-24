// Olvasmányok 2.0, 2. fázis, első adag: a három új, lektorálatlan N5-ös szöveg (olvasmanyok-2/src).
//  - hibátlanok, lektorálatlannak jelöltek, és NINCSENEK a könyvtárban: a végleges tartalmi jóváhagyásuk külön döntés
//    (2026-12-24); a kilenc N4-es és N3-as már a reading-src mappában van;
//  - a tartalmuk az, amit a docs/OLVASMANYOK-ATNEZES-N5.md jegyzőkönyve átnézett (ujjlenyomat);
//  - a fedettségük a jegyzőkönyv táblázata, az ütköző szavak kártyája kézzel eldöntött;
//  - az app megjeleníti őket (a próbában az index végére fűzve), és közben a szókártyák, az ismétlés és a régi szövegek haladása nem változik.
import { beforeAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';
import { readSources } from '../tools/build-reading.mjs';
import { ALL_WORDS } from '../tools/reading-lib.mjs';
import { cardId, collisions, contentWords, knownUpToLesson, wordKinds } from '../tools/reading-cards.mjs';
import { coverage, knownIds } from '../tools/vocab-coverage.mjs';
import { kanaText, kanjiText } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const items = readSources(path.join(ROOT, 'olvasmanyok-2/src'));
const DOC = read('docs/OLVASMANYOK-ATNEZES-N5.md'), FIX = read('docs/OLVASMANYOK-N5-JAVITAS.md');
const DAY = 'n5-watashi-no-ichinichi', KONBINI = 'n5-nihon-no-konbini', SEA = 'n5-shuumatsu-umi-e';
const text = id => items.find(x => x.t.id === id).t;
const wait = ms => new Promise(r => setTimeout(r, ms));

describe('a három szöveg', () => {
  it('hibátlan, N5-ös, saját, lektorálatlan; fejezetenként négy kérdés, mindegyikhez magyarázat', () => {
    expect(items.map(x => [x.t.id, x.t.type, x.t.topic, x.check.errors])).toEqual([[DAY, 'story', 'daily', []], [KONBINI, 'article', 'food', []], [SEA, 'story', 'travel', []]]);
    for (const { t } of items) {
      expect(t).toMatchObject({ format: 2, jlpt: 'N5', origin: 'own', review: 'none' });
      const qs = Object.values(t.questions).flat();
      expect(qs.length).toBe(4);
      for (const q of qs) { expect(q.a.length).toBe(3); expect(new Set(q.a).size).toBe(3); expect(q.why).toMatch(/「.+」/); }
      expect(Object.values(t.notes).flat().length).toBe(2);
    }
  });

  it('a 2026-12-24-i első javítás: a két vitatott állítás nincs a konbinis szövegben, a jegyzőkönyv a mostani változaté', () => {
    const paras = text(KONBINI).chapters[0].paras, ja = paras.map(p => kanaText(p.w, new Set()).replace(/ /g, '')).join(''), hu = paras.map(p => p.hu).join(' ');
    expect(ja).toContain('おおきいまちにも、ちいさいまちにもあります。');
    expect(ja).not.toMatch(/やす[いくか]|えき/);
    expect(hu).not.toMatch(/olcsó|állomás/i);
    expect(JSON.stringify(text(KONBINI).questions)).not.toMatch(/olcsó|állomás/i);
    for (const x of items) expect(FIX, x.t.id).toMatch(new RegExp(`\\| \`${x.t.id}\` \\| \`[0-9a-f]{12}\` \\| \`${createHash('sha256').update(x.text).digest('hex').slice(0, 12)}\` \\|`));
  });

  it('a második javítás: az „Egy napom” sétáló mondatának két alanya van; a コンビニ mindenhol japán kényelmi üzlet, nem kisbolt vagy éjjel-nappali', () => {
    const day = text(DAY).chapters[0].paras.find(p => p.id === 'p2'), kon = text(KONBINI);
    expect(kanjiText(day.w)).toContain('大きくて白いいぬがいます。おじいさんと白いいぬがいっしょにさんぽしています。');
    expect(day.hu).toContain('Egy idős bácsi és a fehér kutya együtt sétál.');
    expect(text(DAY).vocab.senses['*']['おじいさん']).toEqual({ l: 13, hu: 'nagypapa (másé)', here: 'idős bácsi' });
    expect(kanjiText(kon.chapters[0].paras.find(p => p.id === 'p2').w)).toContain('あたたかくておいしいコーヒー');
    expect(kon.titleHu).toBe('Japán konbinijei');
    expect(kon.chapters[0].paras[0].hu).toContain('Japánban sok a konbini (japán kényelmi üzlet).');
    expect(kon.vocab.words['コンビニ']).toEqual({ l: 3, hu: 'japán kényelmi üzlet' });
    expect(JSON.stringify(kon)).not.toMatch(/kisbolt|közért|éjjel-nappali|[^a-zíűáéúőóüö]bolt[^i]/i);
  });

  it('a helyes válasz nem árulja el magát a hosszával: legfeljebb a kérdések harmadánál a leghosszabb, és ugyanennyinél a legrövidebb', () => {
    const qs = items.flatMap(x => Object.values(x.t.questions).flat()), len = qs.map(q => q.a.map(a => a.length));
    expect(qs.length).toBe(12);
    expect(len.filter(([a, b, c]) => a > Math.max(b, c)).length).toBe(3);
    expect(len.filter(([a, b, c]) => a < Math.min(b, c)).length).toBe(3);
  });

  it('nincs a könyvtárban: sem az indexben, sem a reading/ és a reading-src/ mappában, sem az előtöltésben', () => {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext(read('reading_index.js') + '\nthis.I = READING_INDEX;', ctx);
    expect(ctx.I.length).toBe(15);
    for (const { t, file } of items) {
      expect(existsSync(path.join(ROOT, 'reading-src', file)), file).toBe(false);
      expect(existsSync(path.join(ROOT, 'reading-src/extra', file)), file).toBe(false);
      expect(ctx.I.some(x => x.id === t.id)).toBe(false);
      expect(existsSync(path.join(ROOT, `reading/${t.id}.json`))).toBe(false);
      for (const f of ['sw.js', 'index.html']) expect(read(f).includes(t.id)).toBe(false);
    }
  });

  it('a tartalom az, amit a jegyzőkönyv átnézett: bármelyik változás új átnézést kér', () => {
    for (const x of items) expect(DOC, x.t.id).toContain(`| \`${x.t.id}\` | \`${createHash('sha256').update(x.text).digest('hex').slice(0, 12)}\` |`);
  });

  it('a kandzsi és a kana nézet ugyanaz a mondat: a kandzsi nélküli részek betűre egyeznek', () => {
    for (const { t } of items) for (const p of t.chapters[0].paras) {
      const pattern = kanjiText(p.w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[一-龯々]+/g, '[ぁ-ん]+');
      expect(kanaText(p.w, new Set()).replace(/ /g, ''), `${t.id} ${p.id}`).toMatch(new RegExp(`^${pattern}$`));
    }
  });
});

describe('szókártyák és fedettség', () => {
  it('leckénként haladó mintatanulók: a jegyzőkönyv táblázata', () => {
    const every = new Set(ALL_WORDS.map(w => cardId(w.kana)));
    const row = t => [...[6, 12, 24, 48].map(l => knownUpToLesson(l)), every].map(known => { const c = coverage(contentWords(t), known); return `${c.percent} / ${c.uniquePercent}`; });
    for (const { t } of items) expect(DOC, t.id).toContain(`| ${t.titleHu} | ${row(t).join(' | ')} |`);
  });

  it('a 今 nem kapja meg a nappali kártyáját, a most ezért a konbinis szövegben mindig ismeretlen', () => {
    const now = wordKinds(text(KONBINI)).filter(w => w.lemma === 'いま');
    expect(now.map(w => [w.kind, w.id])).toEqual([['gloss', null]]);
    expect(items.flatMap(x => collisions(x.t).filter(c => c.kind === 'blocked').map(c => `${c.lemma}: ${c.hu.join()}`))).toEqual(['いま: nappali']);
    // a megmelegít szómagyarázatot is kap (N4-es leckeszó), de a kártyája ugyanaz a szó, ezért számít
    expect(wordKinds(text(KONBINI)).filter(w => w.lemma === 'あたためる').every(w => w.id === cardId('あたためる'))).toBe(true);
  });
});

describe('az appban, próbaszövegként', () => {
  let api, win, $;
  beforeAll(async () => {
    ({ api, win } = await bootApp({ readingFixtures: 'olvasmanyok-2/src' }));
    $ = s => document.querySelector(s);
    for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  }, 30000);
  const open = async id => { win.setMode('reading'); await win.openReading(id); };

  it('a könyvtár tizenöt szövege mellé téve; megnyitva a teljes szöveg, kandzsival és kanával', async () => {
    win.setMode('reading');
    expect(document.querySelectorAll('#reading-home .rd-row').length).toBe(15 + items.length);
    for (const { t } of items) {
      await open(t.id);
      for (const p of t.chapters[0].paras) {
        win.setReadingScript('kanji');
        expect($(`#rd-c1-${p.id} .rd-ja`).textContent.replace(/\s/g, ''), `${t.id} ${p.id}`).toBe(kanjiText(p.w));
        win.setReadingScript('kana');
        expect($(`#rd-c1-${p.id} .rd-ja`).textContent.replace(/\s/g, ''), `${t.id} ${p.id} kana`).toBe(kanaText(p.w, new Set()).replace(/ /g, ''));
      }
      win.setReadingScript('kanji');
      expect(document.querySelectorAll('#rd-quiz .rd-q').length).toBe(4);
    }
  });

  it('a szólap minden szónál a helyes jelentést adja: lecke nélküli kártya, több jelentésű szó, tulajdonnév', async () => {
    const bad = [];
    for (const { t } of items) {
      await open(t.id);
      for (const p of t.chapters[0].paras) for (const el of document.querySelectorAll(`#rd-c1-${p.id} .rd-w`)) {
        el.click();
        const hu = $('#rd-word-body')?.textContent.replace(/\s+/g, ' ').trim() || '';
        if (!$('#rd-word-modal').classList.contains('open') || hu.length < 3 || /undefined|null|NaN/.test(hu)) bad.push(`${t.id} ${p.id} ${el.textContent}: ${hu}`);
        win.closeReadingWord();
      }
    }
    expect(bad).toEqual([]);
    const meaning = async (id, para, word) => {
      await open(id);
      [...document.querySelectorAll(`#rd-c1-${para} .rd-w`)].find(e => e.textContent.replace(/\s/g, '') === word).click();
      const s = $('#rd-word-body').textContent.replace(/\s+/g, ' ');
      win.closeReadingWord();
      return s;
    };
    expect(await meaning(SEA, 'p3', '水')).toContain('víz');
    expect(await meaning(SEA, 'p3', 'かぜ')).toMatch(/szél/);
    expect(await meaning(SEA, 'p1', 'みお')).toContain('Mio (női név)');
    expect(await meaning(KONBINI, 'p5', '今')).toContain('most');
    expect(await meaning(KONBINI, 'p5', '今')).not.toContain('nappali');
    expect(await meaning(KONBINI, 'p1', 'コンビニ')).toContain('japán kényelmi üzlet');
    expect(await meaning(DAY, 'p2', 'おじいさん')).toContain('Itt: idős bácsi');
    win.toggleReadingPanel('w', 'c1/p2');
    // a bekezdés Szavak listája is a szövegbeli jelentést mondja, nem csak a kártyáét; ahol nincs eltérés, nincs „Itt:” sor
    const rows = [...document.querySelectorAll('#rd-words-c1-p2 .rd-wrow')].map(r => [r.querySelector('b').textContent, r.querySelector('.rd-wmean').textContent]);
    expect(rows.find(r => r[0] === 'おじいさん')).toEqual(['おじいさん', 'nagypapa (másé) Itt: idős bácsi']);
    expect(rows.filter(r => r[1].includes('Itt:')).length).toBe(1);
  });

  it('végigolvasva és megválaszolva csak a saját eredményük mentődik: a kártyák, az ismétlés és a régi szövegek állása változatlan', async () => {
    const ja = win.appData.japanese;
    ja.words.forEach((w, i) => { if (i % 4 === 0) { w.stats.practiceLearnedAt = '2026-09-01'; w.stats.srs = { due: '2026-10-05', s: 5, d: 5, last: '2026-09-01', reps: 1, lapses: 0 }; } });
    ja.globalStats.reading = { texts: { 'n5-ame-no-hi': { s: 'done', n: 1, q: { c1: { l: { k: 2, n: 3 }, b: { k: 3, n: 3 }, a: { k: 5, n: 6 } } } } } };
    const others = () => { const { reading, ...rest } = ja.globalStats; return JSON.stringify([ja.words, rest, reading.texts['n5-ame-no-hi']]); };
    const before = others();
    const percent = t => coverage(contentWords(t), knownIds(ja.words, w => cardId(w.en), api.isLearnedWord)).percent;
    const cov = items.map(x => percent(x.t));
    for (const { t } of items) {
      await open(t.id);
      for (let i = 0; i < 4; i++) api.answerReadingQuiz(i, 0); // a jsdomban az onclick szövege nem fut: a kattintás a böngészős próbáé (3i)
      expect($('#rd-quiz-result').textContent).toContain('4 / 4');
      api.finishReading();
      await wait(20);
      expect(ja.globalStats.reading.texts[t.id]).toMatchObject({ s: 'done', q: { c1: { l: { k: 4, n: 4 } } } });
    }
    expect(others()).toBe(before);
    expect(items.map(x => percent(x.t))).toEqual(cov); // az elolvasás önmagában nem tesz szót ismertté
  });
});
