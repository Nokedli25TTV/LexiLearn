// V13.141: nyelvtan gyakorlás. Az olvasó utolsó lépésén „Gyakorold”: az egység minden gyakorolható szerkezete
// egy körben (elolvasottnak jelöl). A Nyelvtan képernyőn a gyakorlópanel (elolvasott / mind, jelentés /
// kiegészítés / vegyes). A válaszok a japán napi naplóba kerülnek és a nap tanult nap; 3 egymás utáni helyes
// válasz után a szerkezet begyakorolt. A körből megnyitott olvasóban az Escape csak az olvasót zárja.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Nyelvtan gyakorlás: olvasó végéről és a panelről, napló, konzisztencia, begyakorolt, eredmény', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.openGrammarScreen();

  // A panel: elolvasott egység nélkül az indítás nem él
  const panel = () => doc.querySelector('#gs-body .gp-panel');
  expect(panel()).not.toBeNull();
  expect(text(panel())).toContain('0 / 147 begyakorolva');
  expect(panel().querySelector('.cta-learn').disabled).toBe(true);
  expect(api.startGrammarPractice()).toBe(false);

  // Az olvasó utolsó lépésén a Gyakorold gomb
  api.openGrammar('n3-ido');
  api.grammarGo(9);
  const btn = doc.querySelector('#gr-after .gr-practice-btn');
  expect(btn.getAttribute('onclick')).toBe("practiceGrammarUnit('n3-ido')");
  expect(text(btn)).toBe('Gyakorold · 10 kérdés');

  // Indítás: elolvasottnak jelöl, bezárja az olvasót, 10 kérdés
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  expect(api.practiceGrammarUnit('n3-ido')).toBe(true);
  expect(doc.getElementById('grammar-modal').classList.contains('open')).toBe(false);
  expect(ja.globalStats.grammarRead['n3-ido']).toBe(today);
  expect(doc.body.dataset.screen).toBe('grammarquiz');
  expect(text(doc.getElementById('gq-count'))).toBe('1 / 10');
  const st = () => api.grammarQuizState();
  expect(new Set(st().items.map(it => it.i)).size).toBe(10);

  const answer = ok => {
    const it = st().cur.it;
    expect(it.options).toHaveLength(4);
    api.grammarQuizPick(it.options.findIndex(o => (ok ? o.ok : !o.ok)));
    return it;
  };
  // Az első rossz: a mondatban a helyes szerkezet, a fordítás, a buktató, a Megnézem és a Tovább
  const first = answer(false);
  expect(doc.querySelector('#gq-ja .gq-mark.is-reveal')).not.toBeNull();
  expect(doc.getElementById('gq-hu').hidden).toBe(false);
  expect(text(doc.getElementById('gq-feedback'))).toContain(first.p.name);
  expect(doc.getElementById('gq-next').hidden).toBe(false);
  // A Megnézem a kör fölött nyitja az olvasót; az Escape csak azt zárja
  api.openGrammarFromQuiz();
  expect(doc.getElementById('grammar-modal').classList.contains('open')).toBe(true);
  expect(text(doc.getElementById('gr-count'))).toBe(`${first.i + 1} / 10`);
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  expect(doc.getElementById('grammar-modal').classList.contains('open')).toBe(false);
  expect(doc.body.dataset.screen).toBe('grammarquiz');
  api.grammarQuizNext();
  for (let i = 1; i < 10; i++) { answer(true); api.grammarQuizNext(); }

  // Vége: összesítés, a napló és a konzisztencia, a kör mentve
  const end = doc.querySelector('#gq-body .gq-end');
  expect(end).not.toBeNull();
  expect(text(end.querySelector('.re-score'))).toContain('90%');
  expect(text(end.querySelector('.re-errors'))).toContain(first.p.name);
  const daily = ja.globalStats.daily[today];
  expect(daily.a - (daily0.a || 0)).toBe(10);
  expect(daily.c - (daily0.c || 0)).toBe(9);
  expect(ja.globalStats.studyDays[today]).toBe(true);
  expect(ja.globalStats.grammarPractice.rounds).toHaveLength(1);
  expect(ja.globalStats.grammarPractice.rounds[0]).toMatchObject({ total: 10, correct: 9, unit: 'n3-ido' });

  // Hibásak újra: egy kérdés ugyanarról
  api.grammarQuizRetry();
  expect(text(doc.getElementById('gq-count'))).toBe('1 / 1');
  expect(st().cur.it.i).toBe(first.i);
  api.quitGrammarQuiz();
  expect(doc.body.dataset.screen).toBe('grammar'); // ahonnan az olvasót nyitottuk

  // Begyakorolt: 3 egymás utáni helyes; a Nyelvtan lista sora mutatja
  const id = `n3-ido|${first.p.pattern}`;
  ['ok', 'ok', 'ok'].forEach(() => api.recordGrammarAnswer(id, true));
  expect(api.grammarPointLevel(id)).toBe('mastered');
  api.openGrammarScreen();
  const row = doc.querySelector('#gs-body .gs-row[onclick="openGrammar(\'n3-ido\')"]');
  expect(text(row)).toMatch(/\d+ \/ 10 begyakorolva/);

  // A panel: most már van elolvasott; kiegészítés, a kör az elolvasottból
  expect(panel().querySelector('.cta-learn').disabled).toBe(false);
  api.setGrammarPracticeType('fill');
  expect(ja.practiceOptions.grammar).toMatchObject({ type: 'fill', scope: 'read' });
  expect(api.startGrammarPractice()).toBe(true);
  expect(st().items.every(it => it.key === 'n3-ido' && it.type === 'fill')).toBe(true);
  expect(doc.querySelector('#gq-ja .gq-blank')).not.toBeNull();
  expect(doc.getElementById('gq-hu').hidden).toBe(false);
  // V13.147: a rossz válaszok más egységekből jönnek, ezért válasz előtt az egység neve nem látszik
  const kind = () => text(doc.getElementById('gq-kind'));
  expect(kind()).toBe('N3 · Kiegészítés');
  api.grammarQuizPick(st().cur.it.options.findIndex(o => o.ok));
  expect(kind()).toMatch(/^N3 · .+/);
  expect(kind()).not.toBe('N3 · Kiegészítés');
  api.quitGrammarQuiz();
  expect(doc.body.dataset.screen).toBe('grammar');

  // Dekiru fül, minden lecke, jelentés
  api.setGrammarTab('dekiru');
  api.setGrammarPracticeScope('all');
  api.setGrammarPracticeType('meaning');
  expect(api.startGrammarPractice()).toBe(true);
  expect(st().items).toHaveLength(10);
  expect(st().items.every(it => typeof it.key === 'number' && it.type === 'meaning')).toBe(true);
  expect(doc.querySelector('#gq-ja .gq-mark')).not.toBeNull();
  expect(text(doc.getElementById('gq-kind'))).toMatch(/^\d+\. lecke · /); // jelentésnél az egység neve marad
  api.quitGrammarQuiz();

  // Angol módban nem indul
  api.setMode('english');
  expect(api.startGrammarPractice()).toBe(false);
});
