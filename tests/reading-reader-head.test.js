// Olvasmányok 2.0, integráció: az olvasó fejléce (becsült idő, Lektorálatlan, az ismert szavak aránya) és az Ismeretlen
// szavak jelölése kapcsoló, a teljes appban, a hat megjelent és a tizenkét új szöveggel.
//  - a Lektorálatlan minden fejezet fejlécében ott van a review: none szövegeknél, a hat lektorált szövegnél soha;
//  - a jelölt szavak száma pontosan annyi, amennyi a százalékból hiányzik, mindkét nézetben;
//  - tulajdonnév, szám és nyelvtani elem soha nem jelölt; megtanult szó nélkül nincs se százalék, se jelölés;
//  - a kapcsoló csak a saját beállítását írja, a szókártyákat, a haladást és a naplót nem.
import { beforeAll, beforeEach, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';
import { makeRandom } from './harness/env.js';
import { readSources } from '../tools/build-reading.mjs';
import { wordKinds } from '../tools/reading-cards.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXTS = [...new Map([...readSources(), ...readSources(path.join(ROOT, 'olvasmanyok-2/src'))].map(x => [x.t.id, x.t])).values()];
const OLD = ['n5-ame-no-hi', 'n5-pan-no-mise', 'n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru', 'n4-yama-no-ue-no-mise'];
const TODAY = '2026-09-29';
const wait = ms => new Promise(r => setTimeout(r, ms));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const plain = el => { const c = el.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent.replace(/\s/g, ''); };

let api, win, ja;
const $ = sel => document.querySelector(`#reader-root ${sel}`);
const $$ = sel => [...document.querySelectorAll(`#reader-root ${sel}`)];
const learn = pick => ja.words.forEach((w, i) => { delete w.stats.practiceLearnedAt; if (pick(w, i)) w.stats.practiceLearnedAt = TODAY; });
const opts = () => ja.practiceOptions.reading;
// A szöveg minden fejezete sorban, az elsőtől
const eachChapter = async (id, fn) => {
  await api.openReading(id);
  while ($('.rd-prev')) api.readingChapter(-1);
  const n = TEXTS.find(t => t.id === id).chapters.length;
  for (let i = 0; i < n; i++) { if (i) api.readingChapter(1); fn(i); }
};

beforeAll(async () => {
  ({ api, win } = await bootApp({ readingFixtures: 'olvasmanyok-2/src' }));
  ja = win.appData.japanese;
  for (let i = 0; i < 200 && !ja.words.length; i++) await wait(10);
  api.setMode('reading');
}, 30000);

beforeEach(() => {
  api.readingBack();
  learn(() => false);
  ja.practiceOptions.reading = { tip: true };
  ja.globalStats.reading = { v: 1, texts: {}, last: null };
});

it('Lektorálatlan: a tizenkét új szöveg minden fejezetének fejlécében, a hat lektorált szövegben sehol', async () => {
  const got = {};
  for (const t of TEXTS) await eachChapter(t.id, () => {
    (got[t.id] ||= new Set()).add(text($('.rd-title-hu .rd-unrev')));
    if (OLD.includes(t.id)) expect(text(document.getElementById('reader-root')), t.id).not.toMatch(/lektor/i);
  });
  for (const t of TEXTS) expect([...got[t.id]], t.id).toEqual([OLD.includes(t.id) ? '' : 'Lektorálatlan']);
  expect(TEXTS.length).toBe(18);
});

it('a fejléc sora: szint, műfaj, fejezetszám, szószám és becsült idő', async () => {
  await api.openReading('n4-yama-no-ue-no-mise');
  expect(text($('.rd-title-hu span'))).toBe('N4 · Folytatásos · 3 fejezet · 334 szó · kb. 7 perc');
  await api.openReading('n5-ame-no-hi');
  expect(text($('.rd-title-hu'))).toBe('Esős nap · N5 · Történet · 96 szó · kb. 3 perc');
});

it('megtanult szó nélkül nincs százalék, kapcsoló és jelölés, akkor sem, ha a kapcsoló korábban be volt kapcsolva', async () => {
  opts().mark = true;
  ja.words[0].stats.introducedAt = TODAY; // Tudom: elkezdett, nem megtanult
  await api.openReading('n5-ame-no-hi');
  expect($('.rd-cover')).toBeNull();
  expect($$('.rd-unk').length).toBe(0);
  delete ja.words[0].stats.introducedAt;
});

it('az ismert szavak aránya lenyitható sorban, alapból csukva; a számok a fedettségéi', async () => {
  learn(w => w.lesson?.some(l => l <= 12));
  for (const t of TEXTS) {
    await api.openReading(t.id);
    const c = api.textCoverage(t.id), d = $('.rd-cover');
    expect(d.open, t.id).toBe(false);
    expect(text(d.querySelector('summary'))).toBe(`${c.percent}% ismert szó`);
    expect(text(d.querySelector('p'))).toBe(`Megtanult szavaid a szövegben: ${c.total} szóból ${c.known}, a különböző szavakat egyszer számolva ${c.unique} szóból ${c.uniqueKnown}. A nevek, a számok és a nyelvtani elemek nem számítanak bele, és a százalék a nyelvtan ismeretét nem méri.`);
    expect(d.querySelector('.rd-mark').getAttribute('aria-checked')).toBe('false');
    expect($$('.rd-unk').length).toBe(0);
  }
});

it('bekapcsolva pontosan annyi szó jelölt, amennyi a százalékból hiányzik: 18 szöveg, négy szókincs, két nézet', async () => {
  const rnd = makeRandom(5);
  const states = [w => w.en === 'ききゅう' || w.en === 'かさ', w => w.lesson?.some(l => l <= 24), () => rnd() < 0.5, () => true];
  let checked = 0, marks = 0;
  for (const [i, pick] of states.entries()) {
    learn(pick);
    for (const script of ['kanji', 'kana']) {
      ja.practiceOptions.reading = { tip: true, mark: true, script };
      for (const t of TEXTS) {
        let n = 0;
        await eachChapter(t.id, () => { n += $$('.rd-unk').length; });
        const c = api.textCoverage(t.id);
        expect(n, `${t.id}, ${i}. szókincs, ${script}`).toBe(c.total - c.known);
        checked++; marks += n;
      }
    }
  }
  expect(checked).toBe(144);
  expect(marks).toBeGreaterThan(4000);
}, 60000);

it('tulajdonnév, szám és nyelvtani elem soha nem jelölt; a jelölt szó nem pontozott; a név pontozott aláhúzása megmarad', async () => {
  learn(w => w.en === 'かさ');
  ja.practiceOptions.reading = { tip: true, mark: true };
  let names = 0;
  for (const t of TEXTS) {
    const never = new Set(wordKinds(t).filter(w => ['name', 'number', 'func'].includes(w.kind)).map(w => w.form));
    const may = new Set(wordKinds(t).filter(w => ['card', 'gloss', 'nocard'].includes(w.kind)).map(w => w.form));
    await eachChapter(t.id, () => {
      const marked = $$('.rd-unk').map(plain);
      expect(marked.filter(f => never.has(f) && !may.has(f)), t.id).toEqual([]);
      expect($$('.rd-unk.rd-gl').length).toBe(0);
      names += $$('.rd-gl').length;
    });
  }
  expect(names).toBeGreaterThan(20);
});

it('a kapcsoló: beállításba kerül, a lenyitott sor nyitva és a fókusz a helyén marad; kikapcsolva a jelölés eltűnik', async () => {
  learn(w => w.en === 'かさ');
  await api.openReading('n5-ame-no-hi');
  $('.rd-cover').open = true;
  api.toggleReadingMark();
  expect(opts().mark).toBe(true);
  expect(api._buildSaveObjects().settings.japanese.practiceOptions.reading.mark).toBe(true);
  expect($('.rd-cover').open).toBe(true);
  expect($('.rd-mark').getAttribute('aria-checked')).toBe('true');
  expect(document.activeElement).toBe($('.rd-mark'));
  expect($$('.rd-unk').length).toBeGreaterThan(20);
  expect($$('.rd-unk').map(plain)).not.toContain('傘');
  api.setReadingScript('kana'); // nézetváltás után is
  expect($('.rd-cover').open).toBe(true);
  expect($$('.rd-unk').length).toBeGreaterThan(20);
  api.toggleReadingMark();
  expect(opts().mark).toBe(false);
  expect($$('.rd-unk').length).toBe(0);
  expect($$('.rd-gl').length).toBeGreaterThan(0);
  await api.openReading('n5-pan-no-mise'); // másik szöveg: a sor újra csukva
  expect($('.rd-cover').open).toBe(false);
});

it('régi vagy hibás beállítás: a mark hiánya és minden nem igaz érték kikapcsolt; a többi beállítás megmarad', () => {
  for (const [saved, want] of [[undefined, false], ['true', false], [1, false], [null, false], [true, true]]) {
    ja.practiceOptions.reading = { script: 'kana', tr: true, level: 'N4', tip: true, iq: false, ...(saved === undefined ? {} : { mark: saved }) };
    expect(api.readingOpts()).toEqual({ script: 'kana', tr: true, level: 'N4', tip: true, iq: false, mark: want });
  }
  ja.practiceOptions.reading = 'hibás';
  expect(api.readingOpts()).toEqual({ script: 'kanji', tr: false, level: 'all', tip: false, iq: true, mark: false });
});

it('a kapcsoló a szókártyákhoz, a haladáshoz, a naplóhoz és a konzisztenciához nem nyúl', async () => {
  learn((w, i) => i % 3 === 0);
  await api.openReading('n4-toshokan-yoru');
  const snap = () => JSON.stringify([ja.words, ja.globalStats, win.appData.kanji.words]);
  const before = snap();
  api.toggleReadingMark(); api.toggleReadingMark(); api.toggleReadingMark();
  await wait(50);
  expect(snap()).toBe(before);
});

it('a szólap a jelölt szóra koppintva is ugyanaz: a megtanult szó nem jelölt, az állapotcímke Megtanult', async () => {
  learn(w => w.en === 'かさ');
  ja.practiceOptions.reading = { tip: true, mark: true };
  await api.openReading('n5-ame-no-hi');
  const words = $$('.rd-w'), state = () => [...document.querySelectorAll('#rd-word-body .wi-chip')].map(text).at(-1);
  let marked = 0, known = 0;
  for (const el of words) {
    api.openReadingWord(`${el.closest('.rd-para').dataset.c}/${el.closest('.rd-para').dataset.p}`, Number(el.dataset.i));
    if (el.classList.contains('rd-unk')) { marked++; expect(state(), plain(el)).not.toBe('Megtanult'); }
    else if (state() === 'Megtanult') known++;
    api.closeReadingWord();
  }
  expect(known).toBe(4);
  expect(marked).toBe(api.textCoverage('n5-ame-no-hi').total - 4);
});
