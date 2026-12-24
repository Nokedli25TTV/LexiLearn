// Olvasmányok 2.0, integráció: a könyvtár képernyője (renderReadingHome) a teljes appban, mind a tizennyolc szöveggel: a
// könyvtár tizenöt szövege és a három még be nem kötött N5-ös (olvasmanyok-2/src, az index végére fűzve). A valódi,
// tizenöt szöveges könyvtár: tests/reading-area.test.js.
//  - szintcsoportok a szövegek számával, szintszűrő, alcím; a szöveghez nem kötött mentett szint Mind;
//  - a sorban a műfaj és a becsült idő, az ismert szavak aránya (csak ha van megtanult szó) és a Lektorálatlan jelölés;
//  - a Lektorálatlan pontosan a review: none szövegeken áll, a hat lektorált szövegen soha;
//  - a képernyő kirajzolása semmit nem ír, és az Olvasás gomb az első olvasatlan szöveg marad.
import { beforeAll, beforeEach, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OLD = ['n5-ame-no-hi', 'n5-pan-no-mise', 'n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru', 'n4-yama-no-ue-no-mise'];
const TODAY = '2026-09-29';

let api, win, ja, INDEX;
const home = () => document.getElementById('reading-home');
const rows = () => [...home().querySelectorAll('.rd-row')];
const row = id => home().querySelector(`[data-text="${id}"]`);
const notes = () => [...home().querySelectorAll('.lt-note')].map(text);
const levelButtons = () => [...home().querySelectorAll('.rd-levels button')].map(b => `${text(b)}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`);
const learn = kanas => ja.words.forEach(w => { delete w.stats.practiceLearnedAt; if (kanas === 'all' || kanas.includes(w.en)) w.stats.practiceLearnedAt = TODAY; });

beforeAll(async () => {
  ({ api, win } = await bootApp({ readingFixtures: 'olvasmanyok-2/src' }));
  ja = win.appData.japanese;
  for (let i = 0; i < 200 && !ja.words.length; i++) await wait(10);
  INDEX = win.LEXI_DATA.readingIndex;
  api.setMode('reading');
}, 30000);

beforeEach(() => {
  learn([]);
  ja.practiceOptions.reading = {};
  ja.globalStats.reading = { v: 1, texts: {}, last: null };
  api.renderReadingHome();
});

it('szintcsoportok: N5, N4, N3 a szövegek számával; minden szöveg egyszer, a saját szintje alatt', () => {
  expect(INDEX.length).toBe(18);
  const groups = [...home().querySelectorAll('.rd-group')];
  expect(groups.map(g => text(g.querySelector('h2')))).toEqual(['N5 6 szöveg', 'N4 6 szöveg', 'N3 6 szöveg']);
  for (const g of groups) {
    const h = g.querySelector('h2');
    expect(g.getAttribute('aria-labelledby')).toBe(h.id);
    const level = h.id.replace('rd-lv-', '');
    expect([...g.querySelectorAll('.rd-row')].map(r => r.dataset.text)).toEqual(INDEX.filter(m => m.jlpt === level).map(m => m.id));
  }
  expect(rows().map(r => r.dataset.text).sort()).toEqual(INDEX.map(m => m.id).sort());
  expect(text(home().querySelector('.kana-sub'))).toBe('18 szöveg · N5, N4 és N3');
});

it('szintszűrő: Mind, N5, N4, N3; a szűrt lista egyetlen csoport, a választás megmarad', () => {
  expect(levelButtons()).toEqual(['Mind*', 'N5', 'N4', 'N3']);
  for (const l of ['N3', 'N4', 'N5']) {
    api.setReadingLevel(l);
    expect(ja.practiceOptions.reading.level).toBe(l);
    expect(levelButtons().filter(b => b.endsWith('*'))).toEqual([`${l}*`]);
    expect([...home().querySelectorAll('.rd-group-title')].map(text)).toEqual([`${l} 6 szöveg`]);
    expect(rows().map(r => r.dataset.text)).toEqual(INDEX.filter(m => m.jlpt === l).map(m => m.id));
  }
  api.setReadingLevel('N9'); // ismeretlen szint nem kerül be
  expect(ja.practiceOptions.reading.level).toBe('N5');
  ja.practiceOptions.reading.level = 'N2'; // egy másik változat mentett szintje: Mind
  api.renderReadingHome();
  expect(levelButtons()[0]).toBe('Mind*');
  expect(rows().length).toBe(18);
});

it('szint, amelyhez nincs szöveg: nincs gombja, és ha mégis ez van elmentve, a Mind látszik', () => {
  const n3 = INDEX.filter(m => m.jlpt === 'N3'), rest = INDEX.filter(m => m.jlpt !== 'N3'), all = [...INDEX];
  ja.practiceOptions.reading = { level: 'N3' };
  try {
    INDEX.splice(0, INDEX.length, ...rest);
    api.renderReadingHome();
    expect(levelButtons()).toEqual(['Mind*', 'N5', 'N4']);
    expect(rows().length).toBe(12);
    expect(text(home().querySelector('.kana-sub'))).toBe('12 szöveg · N5 és N4');
  } finally { INDEX.splice(0, INDEX.length, ...all); }
  api.renderReadingHome();
  expect(rows().length).toBe(n3.length);
});

it('a sor: műfaj, fejezetszám és becsült idő; a szint és a szószám nincs benne', () => {
  const meta = id => text(row(id).querySelector('small'));
  expect(meta('n5-ame-no-hi')).toBe('Történet · kb. 3 perc'); // 96 szó, N5: 40 szó percenként
  expect(meta('n4-toshokan-yoru')).toBe('Hír · kb. 2 perc'); // 100 szó, N4: 50
  expect(meta('n4-yama-no-ue-no-mise')).toBe('Folytatásos, 3 fejezet · kb. 7 perc'); // 334 szó
  for (const m of INDEX) {
    const want = Math.ceil(m.words / { N5: 40, N4: 50, N3: 60 }[m.jlpt]);
    expect(meta(m.id), m.id).toMatch(new RegExp(`^(Történet|Hír|Folytatásos|Levél|Párbeszéd|Hirdetmény|Napló|Ismertető)(, \\d fejezet)? · kb\\. ${want} perc$`));
    expect(want).toBeGreaterThanOrEqual(2); expect(want).toBeLessThanOrEqual(7);
  }
});

it('Lektorálatlan: pontosan a tizenkét új szöveg sorában, a hat lektorált szövegében soha; a jelölés az adatból jön', () => {
  const marked = rows().filter(r => r.querySelector('.rd-unrev')).map(r => r.dataset.text);
  expect([...marked].sort()).toEqual(INDEX.filter(m => m.review === 'none').map(m => m.id).sort()); // a sorok szintenként állnak, az index a források sorrendjében
  expect(marked.length).toBe(12);
  expect(marked.filter(id => OLD.includes(id))).toEqual([]);
  expect(INDEX.filter(m => !OLD.includes(m.id)).every(m => m.review === 'none')).toBe(true);
  expect(INDEX.filter(m => OLD.includes(m.id)).every(m => !('review' in m))).toBe(true);
  for (const r of rows()) expect(text(r).includes('Lektorálatlan'), r.dataset.text).toBe(marked.includes(r.dataset.text));
  // elolvasás után is ott marad
  ja.globalStats.reading.texts[marked[0]] = { s: 'done', c: 'c1', p: 'p1', t: TODAY, d: TODAY, n: 1 };
  api.renderReadingHome();
  expect(text(row(marked[0]).querySelector('.rd-status'))).toBe('Elolvasva');
  expect(text(row(marked[0]).querySelector('.rd-unrev'))).toBe('Lektorálatlan');
});

it('lábjegyzet: mit mér a százalék; a Lektorálatlan magyarázata csak akkor, ha a listában van ilyen szöveg', () => {
  const BASE = 'A szövegek a szint szavaira és kandzsijaira épülnek, a többi szó a fejezet végén szómagyarázatot kap. Az ismert szavak aránya csak a szókincset méri, a nyelvtant nem.';
  const NONE = 'Az ismert szavak aránya akkor jelenik meg, amikor már van megtanult szavad.';
  const REVIEW = 'A Lektorálatlan jelölésű szöveget anyanyelvi lektor még nem ellenőrizte.';
  expect(notes()).toEqual([BASE, NONE, REVIEW]);
  learn(['かさ']);
  api.renderReadingHome();
  expect(notes()).toEqual([BASE, REVIEW]);
  const all = [...INDEX];
  try {
    INDEX.splice(0, INDEX.length, ...all.filter(m => OLD.includes(m.id)));
    api.renderReadingHome();
    expect(notes()).toEqual([BASE]);
    expect(home().querySelector('.rd-unrev')).toBeNull();
  } finally { INDEX.splice(0, INDEX.length, ...all); }
});

it('ismert szavak aránya: megtanult szó nélkül sehol; utána minden sorban, a fedettség számával', () => {
  expect(home().querySelector('.rd-cov')).toBeNull();
  expect(text(home())).not.toMatch(/\d%|NaN|null|undefined/);
  ja.words[0].stats.introducedAt = TODAY; // Tudom: elkezdett szó, nem megtanult
  api.renderReadingHome();
  expect(home().querySelector('.rd-cov')).toBeNull();
  const seen = new Set();
  for (const set of [['かさ', 'あめ', 'いく'], ja.words.filter(w => w.lesson?.some(l => l <= 24)).map(w => w.en), 'all']) {
    learn(set);
    api.renderReadingHome();
    for (const m of INDEX) {
      const c = api.textCoverage(m.id);
      expect(text(row(m.id).querySelector('.rd-cov')), m.id).toBe(`${c.percent}% ismert szó`);
      seen.add(c.percent);
    }
  }
  expect(seen.size).toBeGreaterThan(20);
  learn(ja.words.filter(w => w.en === 'ききゅう' || w.en === 'ちきゅう').map(w => w.en).slice(0, 1)); // van megtanult szó, de egyik régi szövegben sincs
  api.renderReadingHome();
  expect(text(row('n5-ame-no-hi').querySelector('.rd-cov'))).toBe('0% ismert szó');
});

it('az Olvasás gomb: a sorrend szerinti első olvasatlan szöveg, a szűrt szinten belül; a százalék nem változtat rajta', () => {
  const cta = () => text(home().querySelector('.rd-cta'));
  expect(cta()).toBe('Olvasás Esős nap · N5');
  learn('all');
  api.renderReadingHome();
  expect(cta()).toBe('Olvasás Esős nap · N5');
  for (const l of ['N4', 'N3']) { api.setReadingLevel(l); expect(cta()).toBe(`Olvasás ${INDEX.find(m => m.jlpt === l).titleHu} · ${l}`); }
  api.setReadingLevel('all');
  for (const id of OLD) ja.globalStats.reading.texts[id] = { s: 'done', c: 'c1', p: 'p1', t: TODAY, d: TODAY, n: 1 };
  api.renderReadingHome();
  expect(cta()).toBe(`Olvasás ${INDEX.find(m => !OLD.includes(m.id)).titleHu} · ${INDEX.find(m => !OLD.includes(m.id)).jlpt}`);
  expect(text(home().querySelector('.kana-sub'))).toBe('18 szöveg · N5, N4 és N3 · 6 elolvasva');
});

it('minden szöveg elolvasva: a szűrt szintnél csak arról a szintről szól a mondat', () => {
  const read = l => INDEX.filter(m => l === 'all' || m.jlpt === l).forEach(m => { ja.globalStats.reading.texts[m.id] = { s: 'done', c: 'c1', p: 'p1', t: TODAY, d: TODAY, n: 1 }; });
  read('N4');
  api.setReadingLevel('N4');
  expect(notes()[0]).toBe('Az N4 szint minden szövegét elolvastad. Újraolvasáshoz válassz a listából.');
  api.setReadingLevel('all');
  expect(home().querySelector('.rd-cta')).not.toBeNull();
  read('all');
  api.renderReadingHome();
  expect(notes()[0]).toBe('Mind a 18 szöveget elolvastad. Újraolvasáshoz válassz a listából.');
  expect(home().querySelector('.rd-cta')).toBeNull();
});

it('a statisztika szintenként az N3-at is mutatja, ha van N3-as szöveg', () => {
  const id = INDEX.find(m => m.jlpt === 'N3').id;
  ja.globalStats.reading.texts[id] = { s: 'done', c: 'c1', p: 'p1', t: TODAY, d: TODAY, n: 1 };
  api.renderReadingStats();
  expect([...document.querySelectorAll('#reading-stats .perf-name')].map(text)).toEqual(['N50 / 6 szöveg elolvasva', 'N40 / 6 szöveg elolvasva', 'N31 / 6 szöveg elolvasva']);
  expect(api.readingSummary().levels).toEqual({ N5: { done: 0, total: 6 }, N4: { done: 0, total: 6 }, N3: { done: 1, total: 6 } });
});

it('a könyvtár kirajzolása semmit nem ír: a szavak, a haladás és a beállítás betűre ugyanaz', async () => {
  learn(ja.words.filter((w, i) => i % 3 === 0).map(w => w.en));
  const writes = [];
  for (const k of ['setItem', 'removeItem', 'clear']) { const f = win.localforage[k]; if (f) win.localforage[k] = (...a) => { writes.push([k, a[0]]); return f.apply(win.localforage, a); }; }
  const snapshot = () => JSON.stringify([win.appData, { ...win.localStorage }], (k, v) => (v instanceof Set ? [...v] : v));
  await wait(50);
  writes.length = 0;
  const before = snapshot();
  api.renderReadingHome(); api.renderReadingHome();
  await wait(50);
  expect(snapshot()).toBe(before);
  expect(writes).toEqual([]);
});
