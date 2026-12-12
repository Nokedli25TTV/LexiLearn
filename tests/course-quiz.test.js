// V13.149: a lecke körei az olvasó „Ellenőrizd magad” lapjáról. Ellenőrző kör (10 kérdés: 6 a lecke saját
// kérdéseiből, 4 a példamondatokból, felváltva japán → magyar és magyar → japán), hallás utáni kör, olvasás (a szöveg
// minden kérdés fölött, a fordítás az összesítőben). 60%-tól megvan; a „Hibáim újra” nem számít eredménynek.
// A válaszok a napi naplóba mennek, az eredmény a japán statisztikába (courseRounds). Az előkészítő leckénél csak
// az ellenőrző kör van, a saját kérdéseivel.
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lessonFile = id => JSON.parse(readFileSync(path.join(ROOT, 'course', `${id}.json`), 'utf8'));
const key = (win, k) => win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

it('a lecke körei: ellenőrző, hibák újra, hallás, olvasás, eredmény, előkészítő lecke', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('grammar');
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  const l4 = lessonFile('l4');
  const body = () => doc.getElementById('lq-body');
  const R = () => api.courseQuizState();
  const right = () => R().cards[R().idx].options.indexOf(R().cards[R().idx].q.a);

  // Az olvasó az Ellenőrizd magad lapon
  await api.openGrammar(4, 'rounds');
  expect(api.grammarReaderState().laps[api.grammarStepIndex()].kind).toBe('rounds');
  expect(api.grammarReadOn(4)).toBeNull();

  // Ellenőrző kör: az olvasó bezárul; 10 kérdés, 6 saját, 4 a példákból. V13.173: a kör indítása már nem jelöli
  // elolvasottnak a leckét, és a tananyag sem lesz teljesített (azt csak a lapkövetés igazolja)
  expect(api.startCourseRound(4, 'check')).toBe(true);
  expect(doc.body.dataset.screen).toBe('coursequiz');
  expect(api.isGrammarOpen()).toBe(false);
  expect(api.grammarReadOn(4)).toBeNull();
  expect(api.lessonStatus(4).content.done).toBe(false);
  expect(R().cards).toHaveLength(10);
  const own = R().cards.filter(c => !c.q.gen);
  expect(own).toHaveLength(6);
  own.forEach(c => expect(l4.quiz).toContainEqual(c.q));
  const gen = R().cards.filter(c => c.q.gen).map(c => c.q);
  expect(gen.filter(q => q.q === 'Mit jelent ez a mondat?')).toHaveLength(2);
  expect(gen.filter(q => /^„.+” Melyik a japán mondat\?$/.test(q.q))).toHaveLength(2);
  R().cards.forEach(c => {
    expect(new Set(c.options).size).toBe(4);
    expect(c.options).toContain(c.q.a);
  });
  expect(doc.getElementById('lq-count').textContent).toBe('1 / 10');
  expect(body().querySelector('.kq-kind').textContent).toBe('4. lecke · Ellenőrzés');
  expect(body().querySelectorAll('.gq-opt')).toHaveLength(4);
  expect(doc.getElementById('lq-next').hidden).toBe(true);

  // Rossz válasz: visszajelzés, a gombok lezárva, a Tovább látszik; a nap tanult nap
  api.courseQuizPick((right() + 1) % 4);
  expect(body().querySelector('#lq-feedback .gq-fb-wrong').textContent).toBe('Nézzük meg együtt');
  expect(body().querySelectorAll('.gq-opt:disabled')).toHaveLength(4);
  expect(body().querySelectorAll('.gq-opt.is-wrong')).toHaveLength(1);
  expect(body().querySelectorAll('.gq-opt.is-correct')).toHaveLength(1);
  expect(body().querySelector('.lq-why').textContent.length).toBeGreaterThan(0);
  expect(doc.getElementById('lq-next').hidden).toBe(false);
  expect(doc.getElementById('lq-dunno').hidden).toBe(true);
  expect(ja.globalStats.studyDays[today]).toBe(true);
  api.courseQuizPick(0); // a második válasz nem számít
  expect(R().answers).toHaveLength(1);
  key(win, 'Enter');
  expect(doc.getElementById('lq-count').textContent).toBe('2 / 10');

  // Nem tudom, aztán a többi helyesen, billentyűvel (1–4, Enter)
  api.courseQuizPick(-1);
  expect(body().querySelector('#lq-feedback .gq-fb-wrong').textContent).toBe('Ez a helyes válasz');
  key(win, 'Enter');
  for (let i = 2; i < 10; i++) { key(win, String(right() + 1)); key(win, 'Enter'); }

  // Összesítő: 8 / 10, megvan; a két hiba a listában; Hibáim újra az első gomb; az eredmény a statisztikában.
  // V13.173: a cím „Ellenőrzés teljesítve”; a csendes gombok közt a következő lépés (a tananyag még hiányzik), a
  // hallás utáni kör a lecke állapota blokk kiegészítő gyakorlásában (tests/lesson-result.test.js)
  expect(doc.getElementById('screen-course-quiz').classList.contains('is-end')).toBe(true);
  expect(body().querySelector('.re-title').textContent).toBe('Ellenőrzés teljesítve');
  expect(body().querySelector('.goal-count').textContent).toBe('8 / 10 · 80%');
  expect(body().querySelectorAll('.lq-end-row')).toHaveLength(2);
  expect(body().querySelector('.re-actions .cta-learn').textContent).toBe('Hibáim újra · 2 kérdés');
  expect([...body().querySelectorAll('.re-actions .btn-quiet')].map(b => b.textContent)).toEqual(['A tananyag elolvasása', 'Új kör', 'Vissza a leckéhez']);
  expect(ja.globalStats.courseRounds.l4.check).toEqual({ best: 80, last: 80, n: 1, t: today, passed: today });

  // Hibáim újra: a két kérdés; nem számít eredménynek; utána a következő lépés a fő gomb (V13.173: a tananyag)
  api.courseQuizRetry();
  expect(R().cards).toHaveLength(2);
  expect(body().querySelector('.kq-kind').textContent).toBe('4. lecke · Ellenőrzés · Hibáim újra');
  for (let i = 0; i < 2; i++) { api.courseQuizPick(right()); api.courseQuizNext(); }
  expect(body().querySelector('.re-title').textContent).toBe('Kijavítottad a hibáidat');
  expect(ja.globalStats.courseRounds.l4.check.n).toBe(1);
  expect(body().querySelector('.re-actions .cta-learn').getAttribute('onclick')).toBe('courseQuizContent()');

  // Hallás utáni kör: lejátszás gomb, leírva csak kérésre; a válasz után az „Ezt hallottad”
  api.courseQuizGo('listen');
  expect(R().kind).toBe('listen');
  expect(R().cards).toHaveLength(10);
  expect(R().cards.every(c => c.q.listen && c.options.length === 4)).toBe(true);
  expect(body().querySelector('.kq-kind').textContent).toBe('4. lecke · Hallás');
  expect(body().querySelector('.lq-play')).not.toBeNull();
  expect(doc.getElementById('lq-listen-text').hidden).toBe(true);
  api.courseQuizShowText();
  expect(doc.getElementById('lq-listen-text').hidden).toBe(false);
  expect(() => api.courseQuizPlay()).not.toThrow();
  for (let i = 0; i < 10; i++) {
    api.courseQuizPick((right() + 1) % 4);
    if (i === 0) expect(body().querySelector('.lq-heard .gq-ja').textContent.length).toBeGreaterThan(0);
    api.courseQuizNext();
  }
  expect(body().querySelector('.re-title').textContent).toBe('Még egy kör, és megvan');
  expect(body().querySelector('.re-actions .cta-learn').textContent).toBe('Hibáim újra · 10 kérdés');
  expect(ja.globalStats.courseRounds.l4.listen).toMatchObject({ best: 0, last: 0, n: 1, passed: null });

  // Vissza a leckéhez: az olvasó az Ellenőrizd magad lapon, a sorokon az eredmény
  api.courseQuizBack();
  expect(doc.body.dataset.screen).toBe('grammar');
  expect(api.isGrammarOpen()).toBe(true);
  expect(api.grammarReaderState().laps[api.grammarStepIndex()].kind).toBe('rounds');
  const states = [...doc.querySelectorAll('#gr-slot .cr-round')].map(b => b.querySelector('.cr-round-state'));
  expect(states[0].textContent).toBe('80%');
  expect(states[0].classList.contains('is-done')).toBe(true);
  expect(states[1].textContent).toBe('0%');
  expect(states[1].classList.contains('is-done')).toBe(false);
  expect(states[2]).toBeNull();

  // Olvasás: a szöveg minden kérdés fölött, a kérdések sorrendben; a fordítás az összesítőben
  api.startCourseRound(4, 'read');
  expect(R().cards.map(c => c.q.no)).toEqual(l4.reading.questions.map((_, i) => i));
  expect(body().querySelector('.lq-passage .lq-passage-text p')).not.toBeNull();
  expect(body().querySelector('.kq-kind').textContent).toBe('4. lecke · Olvasás');
  for (let i = 0; i < R().cards.length; i++) {
    expect(body().querySelector('.lq-passage')).not.toBeNull();
    api.courseQuizPick(right());
    api.courseQuizNext();
  }
  expect(body().querySelector('.re-title').textContent).toBe('Megvan az olvasás');
  expect(body().querySelectorAll('.lq-trans-list li')).toHaveLength(l4.reading.text.length);
  // V13.173: a fő gomb a lecke következő lépése (a tananyag még hiányzik); a hallás utáni kör kiegészítő gyakorlás
  expect(body().querySelector('.re-actions .cta-learn').getAttribute('onclick')).toBe('courseQuizContent()');

  // Kilépés a kör közepén (Escape): vissza a leckéhez, a félbehagyott kör nem eredmény
  api.courseQuizAgain();
  api.courseQuizPick(right());
  key(win, 'Escape');
  expect(api.isGrammarOpen()).toBe(true);
  expect(ja.globalStats.courseRounds.l4.read.n).toBe(1);
  api.closeGrammar();

  // Az előkészítő lecke: csak az ellenőrző kör, csak a saját kérdéseivel, gyakorlás nélkül
  const l0 = lessonFile('l0');
  await api.openGrammar('l0', 'rounds');
  expect([...doc.querySelectorAll('#gr-slot .cr-round')].map(b => b.getAttribute('onclick'))).toEqual(["startCourseRound('l0', 'check')"]);
  expect(api.startCourseRound('l0', 'listen')).toBe(false);
  expect(api.startCourseRound('l0', 'check')).toBe(true);
  expect(R().cards).toHaveLength(10);
  expect(R().cards.every(c => !c.q.gen && l0.quiz.some(q => q.q === c.q.q && q.a === c.q.a))).toBe(true);
  expect(body().querySelector('.kq-kind').textContent).toBe('Előkészítő lecke · Ellenőrzés');
  api.quitCourseQuiz();
  api.closeGrammar();

  // N3 témakörnek és betöltetlen leckének nincs köre
  expect(api.startCourseRound('n3-ido', 'check')).toBe(false);
  expect(api.startCourseRound(48, 'check')).toBe(false);
});
