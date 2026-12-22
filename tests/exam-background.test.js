// V13.164: a dolgozat órája háttérben áll. Ha a lap háttérbe kerül (lezárt telefon, másik alkalmazás vagy fül), az óra
// megáll, és a dolgozat a megállás pillanatának állásával mentődik (a bezárás is ezt menti); visszatéréskor onnan
// folytatódik, a távollét alatt nem jár le, és a kitöltés idejébe sem számít bele (gyakorló módban sem). A kilépés
// és a folytatás a háttérben töltött idő után is a megállás állásával megy tovább, és az idő lejárta utána is működik.
import { expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const tick = () => new Promise(r => setTimeout(r, 0));
const wait = ms => new Promise(r => setTimeout(r, ms));
const MIN = 60000;

it('Dolgozatok: háttérben megáll az óra, visszatéréskor onnan folytatódik; kilépés, folytatás, lejárat', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  let hidden = false;
  Object.defineProperty(doc, 'hidden', { configurable: true, get: () => hidden });
  Object.defineProperty(doc, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  const setHidden = h => { hidden = h; doc.dispatchEvent(new win.Event('visibilitychange')); };
  const later = ms => vi.setSystemTime(Date.now() + ms);
  const R = () => api.examQuizState();
  const clock = () => text(doc.getElementById('exq-clock'));
  const saved = () => JSON.parse(localStorage.getItem('lexi_exam_run_t04'));
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});

  api.setMode('japanese');
  api.openExam('t04');
  await api.loadExamData(api.examById('t04'));
  await tick();

  // Vizsga-mód: 30 perc; egy válasz, két perc
  expect(api.startExam()).toBe(true);
  expect(R().examMode).toBe(true);
  expect(clock()).toBe('30:00');
  api.examDontKnow();
  later(2 * MIN);
  await wait(1100); // az óra másodpercenként frissül
  expect(clock()).toBe('28:00');

  // Háttérbe: az óra leáll, a dolgozat a hátralévő idővel mentődik
  setHidden(true);
  expect(R().timer).toBeNull();
  expect(saved()).toMatchObject({ exam: 't04', examMode: true, leftMs: 28 * MIN, elapsedMs: 2 * MIN });
  expect(saved().results).toHaveLength(1);

  // 40 perc távol (több, mint a hátralévő idő): nem jár le, az óra áll
  later(40 * MIN);
  await wait(1100);
  expect(R().done).toBe(false);
  expect(doc.body.dataset.screen).toBe('examquiz');
  expect(clock()).toBe('28:00');
  // a bezárás (pagehide) is a megállás pillanatának állását menti
  win.dispatchEvent(new win.Event('pagehide'));
  expect(saved()).toMatchObject({ leftMs: 28 * MIN, elapsedMs: 2 * MIN });

  // Visszatérés: onnan folytatódik, és újra jár
  setHidden(false);
  expect(clock()).toBe('28:00');
  expect(R().endTs - Date.now()).toBe(28 * MIN);
  expect(R().timer).not.toBeNull();
  later(MIN);
  await wait(1100);
  expect(clock()).toBe('27:00');
  // egy második visszatérés-jelzés (pageshow) nem tolja tovább a lejáratot
  win.dispatchEvent(new win.Event('pageshow'));
  setHidden(false);
  expect(R().endTs - Date.now()).toBe(27 * MIN);
  // a válasz a folytatás után is a dolgozatba kerül
  api.examDontKnow();
  expect(R().results).toHaveLength(2);
  expect(text(doc.getElementById('exq-count'))).toBe('3 / 30');

  // Háttérben, aztán kilépés (mint egy újratöltés): a lobbiból a megállás állásával folytatható
  setHidden(true);
  later(5 * MIN);
  api.quitExamQuiz();
  setHidden(false);
  expect(doc.body.dataset.screen).toBe('exam');
  expect(text(doc.querySelector('#ex-body .ex-resume-sub'))).toBe('2 / 30 kérdés megvan · 27:00 van hátra (vizsga-mód)');
  expect(saved()).toMatchObject({ leftMs: 27 * MIN, elapsedMs: 3 * MIN });
  api.resumeExam();
  expect(doc.body.dataset.screen).toBe('examquiz');
  expect(text(doc.getElementById('exq-count'))).toBe('3 / 30');
  expect(clock()).toBe('27:00');
  later(MIN);
  await wait(1100);
  expect(clock()).toBe('26:00');

  // Az idő lejárta a szünetek után is: pontosan a 30. percben, a távollét nélkül
  later(26 * MIN);
  await wait(1100);
  expect(text(doc.querySelector('#exq-body .re-title'))).toBe('Lejárt az idő');
  const att = ja.globalStats.exams.at(-1);
  expect(att).toMatchObject({ exam: 't04', examMode: true, timeUp: true, durationMs: 30 * MIN, limitMs: 30 * MIN, total: 30 });
  expect(localStorage.getItem('lexi_exam_run_t04')).toBeNull();
  // a lezárt dolgozatnál a háttér és a visszatérés már nem csinál semmit
  setHidden(true);
  setHidden(false);
  expect(ja.globalStats.exams).toHaveLength(1);
  expect(localStorage.getItem('lexi_exam_run_t04')).toBeNull();

  // Gyakorló mód: nincs óra, de a távollét a kitöltés idejébe sem számít bele
  api.examAgain();
  api.toggleExamSetting('examMode');
  api.startExam();
  expect(R().examMode).toBe(false);
  later(MIN);
  setHidden(true);
  expect(saved()).toMatchObject({ examMode: false, elapsedMs: MIN, leftMs: 0 });
  later(10 * MIN);
  setHidden(false);
  expect(clock()).toBe('Helyes: 0');
  later(MIN);
  for (let n = 0; n < 30; n++) { api.examDontKnow(); api.examNext(); }
  expect(ja.globalStats.exams).toHaveLength(2);
  expect(ja.globalStats.exams.at(-1)).toMatchObject({ examMode: false, timeUp: false, durationMs: 2 * MIN, limitMs: 0 });
});
