// Olvasmányok 2.0, integráció: a szókincsfedettség az appban (js/reading/coverage.js), a szövegek indexbeli szólistájából
// (READING_WORDS, tools/build-reading.mjs wordsEntry), a hat megjelent és a tizenkét új szövegen, a teljes appban.
//  - az app számai egyeznek az eszközével (contentWords + vocab-coverage.mjs), minden szövegre és szókincsre;
//  - tulajdonnév nincs a listában, a ragozott alak a szótári alak kártyáján számít, más szó kártyája soha;
//  - megtanult szó nélkül, törölt kártyával, üres szótárral és ismeretlen szöveggel sincs NaN vagy hiba;
//  - a számítás és a szólap semmit nem ír;
//  - a szólap állapotcímkéje pontosan a fedettségbe számító kártyás szavaknál áll, és a kártya állapotát mondja.
import { beforeAll, describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';
import { makeRandom } from './harness/env.js';
import { readSources, wordsEntry } from '../tools/build-reading.mjs';
import { OLD_NAMES, cardId, cardKana, contentWords, knownUpToLesson, wordKinds } from '../tools/reading-cards.mjs';
import { coverage, knownIds } from '../tools/vocab-coverage.mjs';
import { kanaView, lemmaOf } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXTS = [...new Map([...readSources(), ...readSources(path.join(ROOT, 'olvasmanyok-2/src'))].map(x => [x.t.id, x.t])).values()];
const byId = id => TEXTS.find(t => t.id === id);
const TODAY = '2026-09-29';
const wait = ms => new Promise(r => setTimeout(r, ms));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

let api, win, ja, fresh, lists;
const card = kana => ja.words.find(w => w.en === kana);
const learn = pick => { ja.words = JSON.parse(fresh); ja.words.filter(pick).forEach(w => { w.stats.practiceLearnedAt = TODAY; }); };
const cov = id => api.textCoverage(id);
const byTool = t => coverage(contentWords(t), knownIds(ja.words, w => cardId(w.en), api.isLearnedWord));

beforeAll(async () => {
  ({ api, win } = await bootApp({ readingFixtures: 'olvasmanyok-2/src' }));
  ja = win.appData.japanese;
  for (let i = 0; i < 200 && !ja.words.length; i++) await wait(10);
  fresh = JSON.stringify(ja.words);
  lists = win.LEXI_DATA.readingWords;
}, 30000);

describe('a szólista az indexben', () => {
  it('mind a 18 szöveghez megvan, a számolandó szavak hiánytalanul és egyszer; minden kártyás szóhoz van kártya az appban', () => {
    expect(TEXTS.length).toBe(18);
    expect(Object.keys(lists).sort()).toEqual(TEXTS.map(t => t.id).sort());
    const kanas = new Set(JSON.parse(fresh).map(w => w.en));
    for (const t of TEXTS) {
      const e = lists[t.id], words = contentWords(t);
      expect(e, t.id).toEqual(wordsEntry(t));
      const count = part => Object.entries(part).reduce((s, [n, l]) => s + n * l.length, 0), flat = part => Object.values(part).flat();
      expect(count(e.w), t.id).toBe(words.filter(w => w.id).reduce((s, w) => s + w.n, 0));
      expect(count(e.g), t.id).toBe(words.filter(w => !w.id).reduce((s, w) => s + w.n, 0));
      expect(new Set(flat(e.w)).size, t.id).toBe(flat(e.w).length);
      expect(flat(e.w).filter(k => !kanas.has(k)), t.id).toEqual([]);
    }
  });

  it('a tulajdonnevek egyik listában sincsenek', () => {
    let names = 0;
    for (const t of TEXTS) {
      const all = [...Object.values(lists[t.id].w), ...Object.values(lists[t.id].g)].flat();
      const inText = new Set(wordKinds(t).filter(w => w.kind === 'name').flatMap(w => [w.form, w.lemma]));
      expect([...(t.names || OLD_NAMES[t.id] || [])].filter(n => !inText.has(n)), t.id).toEqual([]);
      for (const n of inText) { names++; expect(all, `${t.id} ${n}`).not.toContain(n); }
    }
    expect(names).toBeGreaterThan(20);
  });

  it('a ragozott alakok a szótári alak kártyáján állnak: nincs olyan bejegyzés, amely ne szótári alak vagy kártya kanája volna', () => {
    let inflected = 0;
    for (const t of TEXTS) {
      const w = new Set(Object.values(lists[t.id].w).flat()), g = new Set(Object.values(lists[t.id].g).flat());
      for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
        if (!Array.isArray(u) || u[1] === '#' || kanaView(u[0]) === u[1]) continue;
        const kind = wordKinds({ ...t, chapters: [{ ...c, paras: [{ ...p, w: [u] }] }] })[0]?.kind;
        if (kind === 'card') { inflected++; expect(w.has(cardKana(lemmaOf(u))), `${t.id} ${u}`).toBe(true); }
        else if (kind === 'gloss' || kind === 'nocard') expect(g.has(lemmaOf(u)), `${t.id} ${u}`).toBe(true);
      }
    }
    expect(inflected).toBeGreaterThan(400);
  });
});

describe('a fedettség az appban', () => {
  it('egyezik az eszközével: 18 szöveg, 4 leckeállás, 4 véletlen szókincs, üres és teljes szókincs, mindkét mutató', () => {
    const states = [() => false, () => true, ...[6, 12, 24, 48].map(l => w => Array.isArray(w.lesson) && w.lesson.some(x => x <= l)),
      ...[0.1, 0.35, 0.6, 0.85].map((share, i) => { const rnd = makeRandom(i + 1); return () => rnd() < share; })];
    let numbers = 0;
    for (const [i, pick] of states.entries()) {
      learn(pick);
      const cards = api.cardMap();
      for (const t of TEXTS) {
        const got = api.textCoverage(t.id, cards);
        expect(got, `${t.id}, ${i}. szókincs`).toEqual(byTool(t));
        expect(cov(t.id)).toEqual(got);
        numbers += 2;
      }
    }
    expect(numbers).toBe(360);
  });

  it('a leckénként haladó tanuló számai a leckék adataiból is ugyanazok', () => {
    for (const lesson of [6, 24]) {
      learn(w => Array.isArray(w.lesson) && w.lesson.some(l => l <= lesson));
      for (const t of TEXTS) expect(cov(t.id), `${t.id}, ${lesson}. lecke`).toEqual(coverage(contentWords(t), knownUpToLesson(lesson)));
    }
  });

  it('tulajdonnév és más szó kártyája nem számít: ゆき (hó), 居間 (nappali), 火 (tűz) megtanulva semmit nem változtat', () => {
    learn(() => false);
    const base = Object.fromEntries(TEXTS.map(t => [t.id, cov(t.id).known]));
    learn(w => ['ゆき', 'いま', 'ひ'].includes(w.en));
    expect(ja.words.filter(api.isLearnedWord).map(w => w.en).sort()).toEqual(['いま', 'ひ', 'ゆき'].sort());
    for (const id of ['n5-watashi-no-ichinichi', 'n4-yama-no-ue-no-mise', 'n5-nihon-no-konbini', 'n5-atarashii-tomodachi', 'n4-toshokan-yoru']) expect(cov(id).known, id).toBe(base[id]);
  });

  it('a szótári alak kártyája minden ragozott előfordulást ismertté tesz, a よい az いい/よい kártyájával', () => {
    const t = byId('n5-watashi-no-ichinichi');
    const uses = lemma => wordKinds(t).filter(w => w.lemma === lemma);
    expect(uses('いく').map(w => w.form)).toEqual(['行きます', '行きました']);
    learn(w => w.en === 'いく');
    expect(cov(t.id)).toMatchObject({ known: 2, uniqueKnown: 1 });
    const sea = byId('n5-shuumatsu-umi-e');
    expect(wordKinds(sea).filter(w => w.lemma === 'よい').map(w => w.form)).toEqual(['よかった']);
    learn(w => w.en === 'いい/よい');
    expect(cov(sea.id)).toMatchObject({ known: 1, uniqueKnown: 1 });
  });

  it('csak a megtanult szó ismert: az elkezdett (Tudom), a megjelölt és a csak ismétlőkártyás nem', () => {
    const id = 'n5-ame-no-hi';
    learn(() => false);
    Object.assign(card('かさ').stats, { introducedAt: TODAY }); card('あめ').lessonFocus = true;
    card('えき').stats.srs = { due: TODAY, s: 1, d: 5, last: TODAY, reps: 1, lapses: 0 };
    expect(cov(id).known).toBe(0);
    card('かさ').stats.practiceLearnedAt = TODAY;
    expect(cov(id)).toMatchObject({ known: 4, uniqueKnown: 1 });
    card('かさ').stats.streak = 0; card('かさ').stats.totalWrong = 5; // egy későbbi hiba nem veszi vissza
    expect(cov(id).known).toBe(4);
  });

  it('szélső esetek: nincs megtanult szó, törölt kártya, hiányzó statisztika, üres szótár, ismeretlen szöveg', () => {
    const id = 'n5-ame-no-hi';
    learn(() => false);
    expect(api.hasLearned()).toBe(false);
    expect(cov(id)).toMatchObject({ known: 0, percent: 0, uniquePercent: 0 });
    learn(w => w.en === 'かさ');
    expect(api.hasLearned()).toBe(true);
    const all = cov(id);
    ja.words = ja.words.filter(w => w.en !== 'かさ');
    expect(cov(id)).toEqual({ ...all, known: 0, percent: 0, uniqueKnown: 0, uniquePercent: 0 });
    learn(() => true);
    delete card('かさ').stats;
    expect(cov(id).known).toBe(all.total - 4 - Object.entries(lists[id].g).reduce((s, [n, l]) => s + n * l.length, 0));
    for (const words of [[], undefined]) {
      ja.words = words;
      expect(api.hasLearned()).toBe(false);
      expect(cov(id)).toMatchObject({ known: 0, total: all.total, percent: 0 });
      expect(api.textWordState(id, 'かさ')).toBeNull();
    }
    learn(() => true);
    for (const bad of ['nincs-ilyen', '__proto__', 'constructor', '', null, undefined]) { expect(cov(bad), String(bad)).toBeNull(); expect(api.textWordState(bad, 'かさ')).toBeNull(); }
  });

  it('a kézzel felvett, régi id-jú szó is számít; a magyarázatos szóval azonos kanájú saját szó nem', () => {
    learn(w => w.en === 'かさ');
    card('かさ').id = 'jp_man_かさ';
    expect(cov('n5-ame-no-hi').known).toBe(4);
    const t = byId('n5-watashi-no-ichinichi');
    expect(Object.values(lists[t.id].g).flat()).toContain('おはよう');
    learn(() => false);
    ja.words.push({ id: 'jp_man_おはよう', en: 'おはよう', hu: 'jó reggelt', tags: [], diff: 'N5', stats: { practiceLearnedAt: TODAY } });
    expect(cov(t.id).known).toBe(0);
    expect(api.textWordState(t.id, 'おはよう')).toBeNull();
  });

  it('semmit nem ír: fagyasztott kártyákkal is lefut, a tároló és a haladás betűre változatlan', async () => {
    learn((w, i) => i % 3 === 0);
    ja.globalStats.reading = { texts: { 'n5-ame-no-hi': { s: 'done', n: 1 } } };
    const writes = [];
    for (const k of ['setItem', 'removeItem', 'clear']) { const f = win.localforage[k]; if (f) win.localforage[k] = (...a) => { writes.push([k, a[0]]); return f.apply(win.localforage, a); }; }
    const snapshot = () => JSON.stringify([win.appData, { ...win.localStorage }], (k, v) => (v instanceof Set ? [...v] : v));
    await wait(50);
    writes.length = 0;
    const before = snapshot();
    const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
    const live = ja.words, want = TEXTS.map(t => cov(t.id));
    ja.words = deepFreeze(JSON.parse(JSON.stringify(live)));
    expect(TEXTS.map(t => cov(t.id))).toEqual(want);
    for (const t of TEXTS) for (const k of Object.values(lists[t.id].w).flat()) api.textWordState(t.id, k);
    ja.words = live;
    await wait(50);
    expect(snapshot()).toBe(before);
    expect(writes).toEqual([]);
    await api.saveStats(); // a figyelő él
    expect(writes.length).toBeGreaterThan(0);
  });
});

describe('a szólap állapotcímkéje', () => {
  const STATE = /^(Megtanult|Tanulás alatt|Még nem tanult)$/;
  const chips = () => [...document.querySelectorAll('#rd-word-body .wi-chip')].map(text);

  it.each([['n5'], ['n4'], ['n3']])('%s: pontosan a fedettségbe számító kártyás szavaknál áll, a kártya állapotával; a többi szó címkéje a régi', async level => {
    learn((w, i) => i % 3 === 0);
    ja.words.forEach((w, i) => { if (i % 3 === 1) w.stats.introducedAt = TODAY; });
    const cards = new Map(ja.words.map(w => [w.en, w])), bad = [], seen = new Set();
    for (const t of TEXTS.filter(x => x.id.startsWith(`${level}-`))) {
      win.setMode('reading'); await win.openReading(t.id);
      while (document.querySelector('.rd-prev')) api.readingChapter(-1);
      for (const [k, c] of t.chapters.entries()) {
        if (k) api.readingChapter(1);
        for (const p of c.paras) p.w.forEach((u, i) => {
          if (!api.isTappable(u)) return;
          const [w] = wordKinds({ ...t, chapters: [{ ...c, paras: [{ ...p, w: [u] }] }] });
          const kana = w.kind === 'card' ? cardKana(w.lemma) : null, x = kana && cards.get(kana);
          const want = !x ? null : api.isLearnedWord(x) ? 'Megtanult' : x.stats.introducedAt ? 'Tanulás alatt' : 'Még nem tanult';
          api.openReadingWord(`${c.id}/${p.id}`, i);
          const got = chips(), state = got.filter(s => STATE.test(s)), rest = got.filter(s => !STATE.test(s));
          if (state.join() !== (want || '')) bad.push(`${t.id} ${c.id}/${p.id} ${w.form}: ${got.join(', ')} (várt: ${want})`);
          if (rest.length > 1 || !rest.every(s => /^(Szómagyarázat|Dekiru \d+\. lecke.*|JLPT N[345])$/.test(s))) bad.push(`${t.id} ${w.form}: ${rest.join(', ')}`);
          got.forEach(s => seen.add(s.replace(/\d+\. lecke.*/, 'lecke')));
          api.closeReadingWord();
        });
      }
    }
    expect(bad).toEqual([]);
    for (const s of ['Megtanult', 'Tanulás alatt', 'Még nem tanult', 'Szómagyarázat', 'Dekiru lecke']) expect([...seen]).toContain(s);
    if (level === 'n3') expect([...seen]).toContain('JLPT N3');
  }, 60000);
});
