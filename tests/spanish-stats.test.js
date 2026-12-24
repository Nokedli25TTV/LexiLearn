// A Statisztika „Nyelvtan és ragozás” kártyája spanyolul (js/spanish/stats.js): letöltés előtt, válasz nélkül, válaszokkal; a
// „Gyakorlás ezekkel” körök. A japán kártya tartalma közben változatlan.
import { beforeAll, expect, it, vi } from 'vitest';
import { bootSpanish, copy, until } from './harness/spanish.js';

let api, win, es, doc, course, state, hold;
const $ = id => doc.getElementById(id);
const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
const card = () => $('grammar-stats-card');
const col = i => doc.querySelectorAll('#grammar-stats .gst-col')[i];
const all = (sel, root) => [...root.querySelectorAll(sel)].map(text);

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  ({ api, win, es } = await bootSpanish({ cloud: false }));
  doc = win.document;
  course = await import('../js/spanish/lessons.js');
  ({ esQuizState: state } = await import('../js/spanish/practice.js'));
  const real = globalThis.fetch;
  let open;
  hold = new Promise(ok => { open = ok; });
  hold.open = open;
  globalThis.fetch = async (url, ...rest) => { if (String(url).startsWith('es/grammar')) await hold; return real(url, ...rest); };
}, 60000);

it('letöltés közben ezt mondja, utána magától megtelik; angolul és kandzsinál nincs', async () => {
  api.setMode('spanish');
  win.showScreen('stats');
  expect(card().hidden).toBe(false);
  expect(text($('grammar-stats'))).toContain('A spanyol nyelvtan betöltése');
  hold.open();
  expect(await until(() => course.courseState() === 'ready', 3000)).toBe(true);
  expect(text(card())).toBe('Nyelvtan és ragozás Még nincs nyelvtani vagy ragozási válasz. A Modulok menüben indíthatsz kört.');
  for (const mode of ['english', 'kanji', 'kana']) { api.setMode(mode); win.showScreen('stats'); expect(card().hidden, mode).toBe(true); }
});

it('begyakorolt szerkezetek és alakok, pontosság fajtánként, a leggyengébb három; ismeretlen elem kimarad', () => {
  api.setMode('spanish');
  const task = (id, kind, point, answers) => answers.forEach(ok => api.recordSpanishAnswer({ area: 'tasks', id, kind, point }, ok));
  const conj = (id, answers) => answers.forEach(ok => api.recordSpanishAnswer({ area: 'conj', id, kind: id.split('|')[1] }, ok));
  task('es001-06', 'choice', 'ser', [false, true, true, true]);              // begyakorolt lett: nem gyenge
  task('es001-05', 'cloze', 'nevmas', [false]);
  task('es003-01', 'mean', 'nem-szam', [true]);
  task('zz999-01', 'mean', 'jovobeli-elem', [false]);                        // egy frissebb verzió eleme
  conj('ser|pres|1s', [true, true, true]);
  conj('ser|pres|2s', [false, true]);
  conj('ser|pres|3s', [false]);
  conj('llamarse|pres|1s', [false, false]);
  conj('ser|pres|1p', [true, true, false, true]);
  conj('ir|pres|1s', [false]);
  win.showScreen('stats');
  const points = course.spanishCourse().points;
  expect(all('.perf-name', col(0))).toEqual([`Szerkezetek1 / ${points.length} begyakorolt`, 'Jelentés2 válasz', 'Választás4 válasz', 'Kiegészítés1 válasz']);
  expect(text(col(0).querySelector('.gst-line'))).toBe('Pontosság: 57% · 7 válasz');
  const known = points.find(p => p.id === 'nevmas');
  expect(all('.hw-row', col(0))).toEqual([`${known.title}${known.pattern} 1 hiba · 0%`]);
  expect(all('.perf-name', col(1))).toEqual(['Jelen idő13 válasz']);
  expect(text(col(1).querySelector('.gst-line'))).toBe('1 alak begyakorolt (3 egymás után helyes)');
  expect(all('.hw-row', col(1))).toEqual([
    'llamarse → me llamoJelen idő, yo 2 hiba · 0%', 'ser → esJelen idő, él, ella, usted 1 hiba · 0%', 'ser → eresJelen idő, tú 1 hiba · 50%']);
  expect(card().textContent).not.toMatch(/undefined|NaN|null/);
});

it('Gyakorlás ezekkel: a kör a leggyengébbekből, a vége a Statisztikába tér vissza; a szavak nem változnak', () => {
  const words = JSON.stringify(es.words);
  win.practiceWeakEsForms();
  expect(doc.body.dataset.screen).toBe('esquiz');
  expect(state().items.map(x => x.id).sort()).toEqual(['llamarse|pres|1s', 'ser|pres|2s', 'ser|pres|3s']);
  win.quitEsQuiz();
  expect(doc.body.dataset.screen).toBe('stats');
  win.practiceWeakEsPoints();
  expect(state().items.length).toBeGreaterThan(2);
  expect(state().items.every(x => x.task.g[0] === 'nevmas')).toBe(true);
  while (!state().ended) { win.esQuizDontKnow(); if (!state().cur.done) win.esQuizPick(0); win.esQuizNext(); }
  expect(all('.re-actions button', $('esq-body')).map(t => t.split(' ·')[0])).toEqual(['Hibásak újra', 'Vissza']);
  win.esQuizDone();
  expect(doc.body.dataset.screen).toBe('stats');
  expect(JSON.stringify(es.words)).toBe(words);
});

it('a japán kártya spanyol válaszok mellett is a japán eredményeket mutatja', () => {
  const before = copy(es.globalStats.conj);
  api.setMode('japanese');
  win.showScreen('stats');
  expect(text($('grammar-stats'))).toContain('Még nincs nyelvtani vagy ragozási válasz. A Gyakorlás fülön');
  api.recordConjAnswer('のむ', 'masu', 'polite', true);
  win.showScreen('stats');
  expect(all('.gst-title', card())).toEqual(['Nyelvtan', 'Ragozás']);
  expect(text(col(1))).toContain('Udvarias');
  expect(es.globalStats.conj).toEqual(before);
});
