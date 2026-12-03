// V13.142: az ismétlő kártyán (V13.143-tól a Tanulás kártyáján is) a japán szó romajija nincs kiírva, hogy a kanát olvasd. A szem gombbal lehet
// megnézni (mint a Gyakorlásban): a gomb nem fordítja meg a kártyát, újra koppintva elrejti, és minden új
// kártya rejtve indul. A hátoldalon (a válasz után) a romaji továbbra is ott van; a fordított kártya
// előoldalán (magyar jelentés) nincs mit felfedni.
import { it, expect } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const TODAY = '2026-09-29';
const FAR = '2027-01-01';

it('ismétlés: a romaji csak a szem gombra látszik, kártyánként újra rejtve', async () => {
  const { api, win } = await bootApp();
  for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  api.setMode('japanese');
  const doc = win.document;
  const ja = win.appData.japanese;
  ja.globalStats.reviewStyle = 'self';
  ja.globalStats.reverseSeeded = { day: TODAY, n: 99 }; // fordított kártyát csak kézzel adunk
  const srs = due => ({ due, s: 8, d: 5, last: '2026-09-20', reps: 2, lapses: 0 });
  const kana = /^[぀-ゟ゠-ヿー]+$/;
  const [a, b, c, r] = ja.words.filter(w => w.romaji && kana.test(w.en) && w.en !== w.romaji).slice(0, 4);
  ja.words.forEach(w => { if (w.stats.srs) w.stats.srs.due = FAR; if (w.stats.srsRev) w.stats.srsRev.due = FAR; });
  [a, b, c, r].forEach(w => { w.stats.learnedAt = '2026-09-01'; });
  a.stats.srs = srs('2026-09-26');
  b.stats.srs = srs('2026-09-27');
  c.stats.srs = srs('2026-09-28');
  r.stats.srs = srs(FAR);
  r.stats.srsRev = srs(TODAY);

  win.startReviewSession();
  expect(ja.practice.queue).toEqual([a.id, b.id, c.id, `r:${r.id}`]);
  const card = () => doc.getElementById('review-card');
  const front = () => card().querySelector('.learn-front');
  const eye = () => front().querySelector('.romaji-peek');
  const romaji = () => eye().querySelector('.romaji-peek-text');

  // Előoldal: a kana igen, a romaji nem látszik; a szem gomb kikapcsolva
  expect(front().querySelector('.learn-word').textContent).toBe(a.en);
  expect(front().querySelector('.learn-reading')).toBeNull();
  expect(eye().getAttribute('onclick')).toBe('toggleRomajiPeek(this)'); // a jsdom az inline kezelőt nem futtatja
  expect(eye().hasAttribute('data-no-swipe')).toBe(true);
  expect(eye().getAttribute('aria-pressed')).toBe('false');
  expect(eye().getAttribute('aria-label')).toBe('Romaji felfedése');
  expect(romaji().hidden).toBe(true);
  expect(romaji().textContent).toBe(a.romaji);

  // A gombon kezdődő koppintás nem fordítja meg a kártyát (a kártyán kezdődő igen, ld. lent)
  const tap = el => {
    el.dispatchEvent(new win.Event('pointerdown', { bubbles: true }));
    el.dispatchEvent(new win.Event('pointerup', { bubbles: true }));
  };
  tap(eye());
  expect(card().classList.contains('flipped')).toBe(false);

  // Felfedés, majd elrejtés; közben a kártya és az értékelés érintetlen
  win.toggleRomajiPeek(eye());
  expect(romaji().hidden).toBe(false);
  expect(eye().getAttribute('aria-pressed')).toBe('true');
  expect(eye().getAttribute('aria-label')).toBe('Romaji elrejtése');
  expect(eye().classList.contains('is-on')).toBe(true);
  expect(card().classList.contains('flipped')).toBe(false);
  expect(doc.querySelector('.review-controls.is-revealed')).toBeNull();
  win.toggleRomajiPeek(eye());
  expect(romaji().hidden).toBe(true);
  expect(eye().getAttribute('aria-pressed')).toBe('false');
  win.toggleRomajiPeek(eye());

  // A hátoldalon a válasszal együtt a romaji is ott van; a kártyára koppintás fordít
  tap(card());
  expect(card().classList.contains('flipped')).toBe(true);
  expect(card().querySelector('.learn-back .learn-back-src').textContent).toContain(a.romaji);
  win.rateReview(3);
  await wait(300);

  // A következő kártya újra rejtve indul, akkor is, ha az előzőnél fel volt fedve
  expect(ja.practice.queue[0]).toBe(b.id);
  expect(romaji().textContent).toBe(b.romaji);
  expect(romaji().hidden).toBe(true);
  expect(eye().getAttribute('aria-pressed')).toBe('false');

  // Gépelésnél ugyanígy: a gomb nem válaszol, és a beírt szöveghez sem nyúl
  api.setReviewStyle('type');
  win.flipReviewCard();
  win.rateReview(3);
  await wait(300);
  expect(ja.practice.queue[0]).toBe(c.id);
  expect(ja.practice.card.style).toBe('type');
  expect(doc.querySelector('.review-stage').classList.contains('is-type')).toBe(true);
  expect(romaji().hidden).toBe(true);
  const input = doc.getElementById('review-input');
  input.value = 'valami';
  win.toggleRomajiPeek(eye());
  expect(romaji().hidden).toBe(false);
  expect(input.value).toBe('valami');
  expect(ja.practice.card.answer).toBeNull();
  expect(card().classList.contains('flipped')).toBe(false);
  win.submitReviewAnswer(true);
  win.rateReview(1);
  await wait(300);

  // Fordított kártya: elöl a magyar jelentés, nincs szem gomb; a válasz után a romaji ott van
  expect(ja.practice.queue[0]).toBe(`r:${r.id}`); // a c az Újra miatt a sor végére került
  expect(eye()).toBeNull();
  win.submitReviewAnswer(true);
  expect(card().querySelector('.learn-back .learn-reading').textContent).toContain(r.romaji);
  await wait(10);

  // V13.143: választós ismétlésnél a négy lehetőség rácsa és az eredmény helye (a stílus ehhez kötődik)
  api.setReviewStyle('choice');
  a.stats.srs.due = TODAY;
  win.startReviewSession();
  expect(ja.practice.card.style).toBe('choice');
  expect(doc.querySelector('.review-stage').classList.contains('is-choice')).toBe(true);
  expect(doc.getElementById('review-controls').classList.contains('is-choice')).toBe(true);
  expect(doc.querySelectorAll('#review-controls .review-options .opt-btn')).toHaveLength(4);
  expect(romaji().hidden).toBe(true);

  // V13.143: a Tanulás kártyáján is a szem gomb mögött a romaji
  api.showScreen('home');
  ja.globalStats.dailyGoal = 500;
  win.startLearnSession();
  const lw = ja.words.find(w => w.id === ja.practice.queue[0]);
  const lcard = doc.getElementById('learn-card');
  const lfront = lcard.querySelector('.learn-front');
  expect(lfront.querySelector('.learn-word').textContent).toBe(lw.en);
  expect(lfront.querySelector('.learn-reading')).toBeNull();
  const leye = lfront.querySelector('.romaji-peek');
  expect(lw.romaji).toBeTruthy();
  expect(leye.querySelector('.romaji-peek-text').textContent).toBe(lw.romaji);
  expect(leye.querySelector('.romaji-peek-text').hidden).toBe(true);
  tap(leye);
  expect(lcard.classList.contains('flipped')).toBe(false);
  win.toggleRomajiPeek(leye);
  expect(leye.querySelector('.romaji-peek-text').hidden).toBe(false);
  expect(lcard.classList.contains('flipped')).toBe(false);
  tap(lcard);
  expect(lcard.classList.contains('flipped')).toBe(true);
  expect(lcard.querySelector('.learn-back .learn-back-src').textContent).toContain(lw.romaji);
});
