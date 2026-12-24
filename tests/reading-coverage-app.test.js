// Olvasmányok 2.0 (docs/OLVASMANYOK-2.md, 7. pont): a szókincsfedettség az app valódi kártyáival és tanulói
// állapotaival. A kártyákat az app szinkronja (syncNewWords) hozza létre, az állapotokat az app saját függvényei
// (gyakorlás, Tudom, régi szabály) vagy a mentett mezők adják, és az isLearnedWord dönt, ahogy a Statisztikában.
//  - minden kártya azonosítója egyezik, a szövegek minden szavához megvan a kártya;
//  - csak a megtanult szó számít; az elkezdett, a megjelölt, a majdnem megtanult nem; az esedékes és az elrontott
//    megtanult szó igen; a törölt kártya nem;
//  - leckék, témakör, véletlen szókincs: a számok egyeznek egy független, egyszerű számlálással, és több megtanult
//    szótól soha nem lesznek kisebbek;
//  - a számítás semmit nem ír: sem a kártyát, sem az ismétlési beosztást, sem a haladást, sem a tárolót.
import { beforeAll, describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';
import { makeRandom } from './harness/env.js';
import { readSources } from '../tools/build-reading.mjs';
import { cardId, contentWords, knownUpToLesson, wordKinds } from '../tools/reading-cards.mjs';
import { coverage, knownIds } from '../tools/vocab-coverage.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXTS = [...readSources(), ...readSources(path.join(ROOT, 'tests/fixtures/reading-2'))].map(x => x.t);
const minta = TEXTS.find(t => t.id === 'n5-proba-minta');
const TODAY = '2026-09-29';
const wait = ms => new Promise(r => setTimeout(r, ms));

let api, win, ja, fresh;
const card = kana => ja.words.find(w => w.en === kana);
// Az app adataiból: a kártya azonosítója a kanájából, a megtanultság az app szabálya szerint
const known = (words = ja.words) => knownIds(words, w => cardId(w.en), api.isLearnedWord);
const cov = (t, words) => coverage(contentWords(t), known(words));
const reset = () => { ja.words = JSON.parse(fresh); };
const set = (kana, stats) => Object.assign(card(kana).stats, stats);

beforeAll(async () => {
  ({ api, win } = await bootApp());
  ja = win.appData.japanese;
  for (let i = 0; i < 200 && !ja.words.length; i++) await wait(10);
  fresh = JSON.stringify(ja.words);
});

describe('azonosítók', () => {
  it('az app minden kártyájának azonosítója az, amit a szövegek használnak, és egyedi', () => {
    reset();
    expect(ja.words.length).toBeGreaterThan(4000);
    expect(ja.words.filter(w => w.id !== cardId(w.en)).map(w => w.id)).toEqual([]);
    expect(ja.words.filter(w => cardId(w.en) !== api.stableWordId('ja', w.en))).toEqual([]);
    expect(new Set(ja.words.map(w => w.id)).size).toBe(ja.words.length);
  });

  it('a szövegek minden kártyás szavához megvan a kártya, és az olvasó is ugyanazt találja', () => {
    reset();
    const byId = new Map(ja.words.map(w => [w.id, w]));
    for (const t of TEXTS) for (const w of wordKinds(t).filter(x => x.kind === 'card')) {
      const c = byId.get(w.id);
      expect(c, `${t.id} ${w.lemma}`).toBeTruthy();
      expect(c.en.split('/'), `${t.id} ${w.lemma}`).toContain(w.lemma);
    }
  });

  it('a kézzel felvett szó, amelyből később szótári szó lett, a régi id-jával is számít', () => {
    reset();
    Object.assign(card('みず'), { id: 'jp_man_みず' });
    set('みず', { practiceLearnedAt: TODAY });
    api.syncNewWords();
    expect(card('みず').id).toBe('jp_man_みず');
    expect(cov(minta).known).toBe(6);
  });

  it('a saját szó, amelynek a szövegben nincs kártyája, nem köti össze magát a szómagyarázatos szóval', () => {
    reset();
    ja.words.push({ id: 'jp_man_おはよう', en: 'おはよう', hu: 'jó reggelt', tags: [], diff: 'N5', stats: { practiceLearnedAt: TODAY } });
    expect(cov(minta).known).toBe(0);
  });
});

describe('tanulói állapotok (a próbaszöveg みず szava hatszor fordul elő)', () => {
  const learned = { known: 6, total: 45, percent: 13, uniqueKnown: 1, uniquePercent: 3 };
  const none = { known: 0, total: 45, percent: 0, uniqueKnown: 0, uniquePercent: 0 };

  it.each([
    ['új tanuló, egyetlen megtanult szó nélkül', () => {}, none],
    ['Tudom: elkezdve, de nem megtanult', () => set('みず', { introducedAt: TODAY }), none],
    ['megjelölve és kedvencek között', () => Object.assign(card('みず'), { lessonFocus: true, bookmarked: true }), none],
    ['négy egymás utáni találat', () => { set('みず', { streak: 4, totalCorrect: 4 }); api.markPracticeLearned(card('みず')); }, none],
    ['kilenc találat, de sosem öt egymás után', () => { set('みず', { streak: 2, totalCorrect: 9, totalWrong: 6 }); api.markPracticeLearned(card('みず')); }, none],
    ['öt egymás utáni találat', () => { set('みず', { streak: 5, totalCorrect: 5 }); api.markPracticeLearned(card('みず')); }, learned],
    ['a régi szabállyal megtanult (dátum nélkül)', () => set('みず', { practiceLearnedLegacy: true }), learned],
    ['két ismétléssel megtanult (V13.97 előtt)', () => set('みず', { learnedAt: '2026-09-01' }), learned],
    ['megtanult, aztán elrontva: a sorozat nulla', () => set('みず', { practiceLearnedAt: TODAY, streak: 0, totalWrong: 3 }), learned],
    ['megtanult, az ismétlése rég esedékes', () => set('みず', { practiceLearnedAt: '2026-05-01', srs: { due: '2026-06-01', s: 6, d: 5, last: '2026-05-01', reps: 1, lapses: 2 } }), learned],
    ['megtanult, az ismétlése felfüggesztve', () => set('みず', { practiceLearnedAt: TODAY, srsSuspended: true }), learned],
    ['ismétlőkártya megtanulás nélkül', () => set('みず', { srs: { due: TODAY, s: 1, d: 5, last: TODAY, reps: 1, lapses: 0 } }), none],
    ['megtanult, de a kártya törölve', () => { set('みず', { practiceLearnedAt: TODAY }); ja.words = ja.words.filter(w => w.en !== 'みず'); }, none],
    ['hiányzó statisztika a kártyán', () => { delete card('みず').stats; }, none],
    ['csak a 居間 (nappali) és a 火 (tűz) megtanulva', () => { set('いま', { practiceLearnedAt: TODAY }); set('ひ', { practiceLearnedAt: TODAY }); }, none],
    ['a kandzsi megtanulva, a szó nem', () => { const k = win.appData.kanji.words.find(w => w.en === '水'); k.stats.practiceLearnedAt = TODAY; }, none]
  ])('%s', (_, change, want) => {
    reset();
    change();
    expect(cov(minta)).toMatchObject(want);
    win.appData.kanji.words.forEach(w => { if (w.stats) delete w.stats.practiceLearnedAt; });
  });

  it('szavanként követve: az ötödik egymás utáni találat teszi ismertté, és egy későbbi hiba nem veszi vissza', () => {
    reset();
    const w = card('みず');
    for (let i = 1; i <= 5; i++) {
      w.stats.streak++; w.stats.totalCorrect++;
      api.markPracticeLearned(w, TODAY);
      expect(cov(minta).known, `${i}. találat`).toBe(i < 5 ? 0 : 6);
    }
    w.stats.streak = 0; // későbbi hiba
    expect(cov(minta).known).toBe(6);
  });
});

describe('szókincsek', () => {
  // Független számlálás: végig a szöveg szavain, a kártyák listájában keresve
  const naive = t => {
    const list = wordKinds(t).filter(w => ['card', 'gloss', 'nocard'].includes(w.kind));
    const is = w => w.kind === 'card' && ja.words.some(c => cardId(c.en) === w.id && api.isLearnedWord(c));
    // a kártya nélküli szó ragozott alakjai (立てて, 立てない) egy szó, a külön írásmóddal magyarázott 今 és 日 külön szó
    const keyOf = w => w.id || `${w.lemma}|${t.gloss?.[w.form] ? w.form : ''}`;
    const hit = list.filter(is);
    return { total: list.length, known: hit.length, unique: new Set(list.map(keyOf)).size, uniqueKnown: new Set(hit.map(keyOf)).size };
  };
  const learn = pick => { reset(); ja.words.filter(pick).forEach(w => { w.stats.practiceLearnedAt = TODAY; }); };

  it('leckénként haladó tanuló: az app kártyáival ugyanaz, mint a leckék adataiból', () => {
    for (const lesson of [1, 6, 12, 24, 36, 48]) {
      learn(w => Array.isArray(w.lesson) && w.lesson.some(l => l <= lesson));
      for (const t of TEXTS) expect(cov(t), `${t.id}, ${lesson}. lecke`).toEqual(coverage(contentWords(t), knownUpToLesson(lesson)));
    }
  });

  it('témakör szerint tanuló (csak ételek) és csak N3-as szavakat tudó: kevés, de pontos', () => {
    for (const pick of [w => w.tags?.includes('ételek'), w => w.diff === 'N3']) {
      learn(pick);
      expect(known().size).toBeGreaterThan(50);
      for (const t of TEXTS) { expect(cov(t)).toMatchObject(naive(t)); expect(cov(t).percent).toBeLessThan(40); }
    }
  });

  it('húsz véletlen szókincs (3–90%): egyezik a független számlálással, és sosem több az elérhetőnél', () => {
    const max = new Map(TEXTS.map(t => { learn(() => true); return [t.id, cov(t)]; }));
    const spread = new Set();
    for (let seed = 1; seed <= 20; seed++) {
      const rnd = makeRandom(seed), share = 0.03 + (seed - 1) * 0.0458;
      learn(() => rnd() < share);
      for (const t of TEXTS) {
        const c = cov(t);
        expect(c, `${t.id}, ${seed}. szókincs`).toMatchObject(naive(t));
        expect(c.percent).toBeLessThanOrEqual(max.get(t.id).percent);
        expect(c.known === c.total).toBe(c.percent === 100);
        spread.add(Math.floor(c.percent / 10));
      }
    }
    expect(spread.size).toBeGreaterThanOrEqual(8); // a próba tényleg a teljes skálát bejárja
  });

  it('szavanként tanulva egyik mutató sem csökken, és minden új szó legfeljebb a saját előfordulásaival növel', () => {
    for (const t of TEXTS) {
      reset();
      const words = contentWords(t).filter(w => w.id);
      const rnd = makeRandom(7), order = words.map(w => [rnd(), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      let prev = cov(t);
      for (const w of order) {
        ja.words.find(c => cardId(c.en) === w.id).stats.practiceLearnedAt = TODAY;
        const now = cov(t);
        expect(now.known - prev.known).toBe(w.n);
        expect(now.uniqueKnown - prev.uniqueKnown).toBe(1);
        prev = now;
      }
    }
  });
});

it('a számítás semmit nem ír: a kártyák, az ismétlési beosztás, a haladás és a tároló betűre változatlan', async () => {
  reset();
  ja.words.forEach((w, i) => { if (i % 3 === 0) Object.assign(w.stats, { practiceLearnedAt: TODAY, srs: { due: '2026-10-02', s: 3 + i % 7, d: 5, last: TODAY, reps: 1, lapses: 0 } }); });
  ja.globalStats.reading = { texts: { 'n5-ame-no-hi': { s: 'done', h: 'c22eb1a70a' } } };
  const writes = [];
  for (const k of ['setItem', 'removeItem', 'clear']) { const f = win.localforage[k]; if (f) win.localforage[k] = (...a) => { writes.push([k, a[0]]); return f.apply(win.localforage, a); }; }
  const snapshot = () => JSON.stringify(win.appData, (k, v) => (v instanceof Set ? [...v] : v));
  await wait(50);
  writes.length = 0;
  const before = [snapshot(), JSON.stringify({ ...win.localStorage }), JSON.stringify(TEXTS)];
  const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
  const frozen = deepFreeze(JSON.parse(JSON.stringify(ja.words))); // fagyasztott kártyákkal is lefut: írási kísérlet hibát dobna
  for (const t of TEXTS) { expect(cov(t).total).toBeGreaterThan(30); expect(cov(t, frozen)).toEqual(cov(t)); }
  await wait(50);
  expect([snapshot(), JSON.stringify({ ...win.localStorage }), JSON.stringify(TEXTS)]).toEqual(before);
  expect(writes).toEqual([]);
  // a figyelő él: az app saját mentése látszik benne
  await api.saveStats();
  expect(writes.length).toBeGreaterThan(0);
});
