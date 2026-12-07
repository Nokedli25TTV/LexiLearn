// V13.145: ragozás gyakorló. A Gyakorlás fülön japán módban a „Ragozás” sor; a képernyőn az alakcsoportok
// (alapból udvarias, て-alak, egyszerű), a szavak köre (a tanultak, kevés esetén a Dekiru első leckéivel),
// a válaszadás. A körben gépelve (romaji vagy kana, élő előnézet) vagy választósan; a válaszok a japán napi
// naplóba kerülnek és a nap tanult nap, a szavak tanulási adatai nem változnak. 3 egymás utáni helyes = begyakorolt.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Ragozás: belépő sor, képernyő, gépelős és választós kör, napló, begyakorolt', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('dashboard'); api.setPracticeView('modules');

  // A belépő kártya a Gyakorlás Modulok nézetében, a Nyelvtan után
  const entry = doc.querySelector('#practice-modules .conj-entry-btn');
  expect(entry.getAttribute('onclick')).toBe('openConjScreen()');
  expect(text(entry)).toContain('Ragozás');

  // A képernyő: alakcsoportok, alapból három bekapcsolva; szavak: a tanultak (kevés esetén Dekiru)
  api.openConjScreen();
  expect(doc.body.dataset.screen).toBe('conj');
  const on = () => [...doc.querySelectorAll('#cj-body .cj-group.is-on')].map(b => text(b.querySelector('b')));
  expect(on()).toEqual(['Udvarias', 'て-alak', 'Egyszerű']);
  expect(api.scopeWords('learned').length).toBeGreaterThanOrEqual(12);
  api.toggleConjGroup('adj');
  expect(ja.practiceOptions.conj.groups).toEqual(['polite', 'adj', 'te', 'plain']);
  api.toggleConjGroup('adj');
  api.toggleConjGroup('polite'); api.toggleConjGroup('te'); api.toggleConjGroup('plain'); // az utolsó nem kapcsolható ki
  expect(ja.practiceOptions.conj.groups).toEqual(['plain']);
  api.toggleConjGroup('polite'); api.toggleConjGroup('te');

  // Gépelős kör: az első rossz, a többi kanával vagy romajival jó
  const wordsBefore = JSON.stringify(ja.words.map(w => w.stats));
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  expect(api.startConjRound()).toBe(true);
  expect(doc.body.dataset.screen).toBe('conjquiz');
  expect(text(doc.getElementById('cq-count'))).toBe('1 / 10');
  const st = () => api.conjQuizState();
  const input = () => doc.getElementById('cq-input');
  input().value = 'xyz';
  api.conjSubmitTyped({ preventDefault() {} });
  const first = st().answers[0];
  expect(first.ok).toBe(false);
  expect(text(doc.getElementById('cq-feedback'))).toContain(`Helyesen: ${first.right}`);
  expect(doc.getElementById('cq-next').hidden).toBe(false);
  api.conjNext();
  // romaji élő előnézettel
  input().value = 'taberu';
  api.conjPreview();
  expect(doc.getElementById('cq-preview').textContent).toBe('たべる');
  for (let i = 1; i < 10; i++) {
    const q = st().cur.q;
    input().value = api.conjugateFor(q);
    api.conjSubmitTyped({ preventDefault() {} });
    expect(st().answers[i].ok).toBe(true);
    api.conjNext();
  }

  // Vége: összesítés, a napló és a konzisztencia; a szavak tanulási adatai változatlanok
  const end = doc.querySelector('#cq-body .gq-end');
  expect(end).not.toBeNull();
  expect(text(end.querySelector('.re-score'))).toContain('90%');
  const daily = ja.globalStats.daily[today];
  expect(daily.a - (daily0.a || 0)).toBe(10);
  expect(daily.c - (daily0.c || 0)).toBe(9);
  expect(ja.globalStats.studyDays[today]).toBe(true);
  expect(ja.globalStats.conjugation.rounds).toHaveLength(1);
  expect(JSON.stringify(ja.words.map(w => w.stats))).toBe(wordsBefore);

  // Hibásak újra, majd vissza a képernyőre
  api.conjRetryWrong();
  expect(text(doc.getElementById('cq-count'))).toBe('1 / 1');
  api.quitConjQuiz();
  expect(doc.body.dataset.screen).toBe('conj');
  expect(text(doc.getElementById('cj-body'))).toContain('Haladás alakonként');

  // Választós: négy különböző lehetőség, köztük a helyes
  api.setConjInput('choice');
  api.startConjRound();
  const c = st().cur;
  expect(c.options).toHaveLength(4);
  expect(new Set(c.options).size).toBe(4);
  expect(c.options).toContain(api.conjugateFor(c.q));
  api.conjPick(c.options.indexOf(api.conjugateFor(c.q)));
  expect(st().answers[0].ok).toBe(true);
  api.quitConjQuiz();

  // Begyakorolt: 3 egymás utáni helyes
  ['a', 'b', 'c'].forEach(() => api.recordConjAnswer('たべる', 'te', 'te', true));
  expect(api.conjLevel('たべる|te')).toBe('mastered');
  api.showScreen('dashboard'); api.setPracticeView('modules');
  expect(text(doc.querySelector('#practice-modules .conj-entry-btn'))).toMatch(/\d+ alak begyakorolva/);

  // Angol módban nem indul, és nincs belépő
  api.setMode('english');
  expect(api.startConjRound()).toBe(false);
  expect(doc.querySelector('#practice-modules .conj-entry-btn')).toBeNull();
});
