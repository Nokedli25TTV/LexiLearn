// V13.146: a japán Statisztika „Nyelvtan és ragozás” kártyája. Más módban rejtve; adat nélkül egy mondat.
// Nyelvtan: N3 és Dekiru begyakorolt / gyakorolható szerkezet, pontosság, a legtöbbet rontott szerkezetek;
// ragozás: begyakorolt alakok, csoportonként a pontosság, a legtöbbet rontott ragozások. A „Gyakorlás ezekkel”
// körök a Statisztikába térnek vissza.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Statisztika: nyelvtan és ragozás kártya, legtöbbet rontottak, gyakorlás ezekkel', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const card = () => doc.getElementById('grammar-stats-card');

  // Angol módban rejtve, japánban adat nélkül egy útmutató mondat
  api.setMode('english');
  api.showScreen('stats');
  expect(card().hidden).toBe(true);
  api.setMode('japanese');
  api.showScreen('stats');
  expect(card().hidden).toBe(false);
  expect(text(card())).toContain('Még nincs nyelvtani vagy ragozási válasz');

  // Nyelvtan: egy rontott és egy begyakorolt szerkezet
  const rontott = 'n3-ido|～最中[さいちゅう]に';
  const jo = 'n3-ido|～たびに';
  api.recordGrammarAnswer(rontott, false);
  api.recordGrammarAnswer(rontott, true);
  [1, 2, 3].forEach(() => api.recordGrammarAnswer(jo, true));
  // Ragozás: egy rontott és egy begyakorolt alak
  api.recordConjAnswer('たべる', 'te', 'te', false);
  [1, 2, 3].forEach(() => api.recordConjAnswer('のむ', 'masu', 'polite', true));
  api.showScreen('stats');
  const grammar = doc.querySelector('#grammar-stats .gst-col:first-child');
  const conj = doc.querySelector('#grammar-stats .gst-col:last-child');
  expect(text(grammar)).toContain('Pontosság: 80% · 5 válasz');
  expect(text(grammar)).toContain('1 / 147 begyakorolt');
  const hardG = [...grammar.querySelectorAll('.hw-row')];
  expect(hardG).toHaveLength(1);
  expect(text(hardG[0])).toContain('最中');
  expect(text(hardG[0])).toContain('1 hiba · 50%');
  expect(text(conj)).toContain('1 alak begyakorolt');
  expect(text(conj)).toContain('Udvarias');
  const hardC = [...conj.querySelectorAll('.hw-row')];
  expect(hardC).toHaveLength(1);
  expect(text(hardC[0])).toContain('たべる → たべて');

  // Gyakorlás ezekkel: a kör a rontottakból, a vége a Statisztikába tér vissza
  api.practiceHardestGrammar();
  expect(doc.body.dataset.screen).toBe('grammarquiz');
  expect(api.grammarQuizState().items.map(it => it.id)).toEqual([rontott]);
  api.quitGrammarQuiz();
  expect(doc.body.dataset.screen).toBe('stats');
  api.practiceHardestConj();
  expect(doc.body.dataset.screen).toBe('conjquiz');
  expect(api.conjQuizState().items.map(q => q.id)).toEqual(['たべる|te']);
  api.quitConjQuiz();
  expect(doc.body.dataset.screen).toBe('stats');
});
