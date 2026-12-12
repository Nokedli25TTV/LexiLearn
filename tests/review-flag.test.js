// V13.172.1: az ismétlő kártya zászlója (lecke fókusz lista) a válasz után mindig látszik, a helyes válasznál is.
// A jelölés csak a szó lecke fókusz jelét változtatja: a válasz eredményét, az értékelést, az ütemezést és a napi
// naplót nem. Angol módban nincs zászló.
import { beforeAll, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const TODAY = '2026-09-29';
const FAR = '2099-01-01';

let api, win, doc, ja;
const srs = (due = TODAY) => ({ due, s: 3, d: 5, last: '2026-09-01', reps: 4, lapses: 0 });
const cardEl = () => doc.getElementById('review-card');
const flag = () => doc.querySelector('#review-card .focus-flag-btn');
const controls = () => doc.getElementById('review-controls');
const current = () => ja.practice.queue[0];
const shown = () => cardEl().classList.contains('show-flag');
const frozen = w => JSON.stringify({ stats: w.stats, daily: ja.globalStats.daily?.[TODAY] || null, card: ja.practice.card });

// egy esedékes, egyszerű jelentésű szó (a többi nem esedékes)
function only(word) {
  ja.words.forEach(w => { if (w.stats.srs) w.stats.srs.due = FAR; });
  word.stats.learnedAt = '2026-08-01';
  word.stats.srs = srs();
  win.startReviewSession();
  expect(current()).toBe(word.id);
}

beforeAll(async () => {
  ({ api, win } = await bootApp());
  for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  doc = win.document;
  api.setMode('japanese');
  ja = win.appData.japanese;
  ja.globalStats.reverseSeeded = { day: TODAY, n: 99 }; // fordított kártya nélkül
});

describe('Ismétlés: a zászló a válasz után', () => {
  const words = () => ja.words.filter(w => w.romaji && w.lesson && !/[,;/(]/.test(w.hu) && w.hu.length > 3);

  it('gépelés, helyes válasz: a zászló látszik; a jelölés nem változtat a válaszon, az ütemezésen és a naplón', async () => {
    const w = words()[0];
    w.lessonFocus = false;
    api.setReviewStyle('type');
    only(w);
    expect(shown()).toBe(false); // a válasz előtt rejtve
    doc.getElementById('review-input').value = w.hu;
    win.submitReviewAnswer();
    expect(controls().classList.contains('is-pass')).toBe(true);
    expect(shown()).toBe(true);
    expect(flag().getAttribute('aria-pressed')).toBe('false');
    expect(flag().classList.contains('is-on')).toBe(false);

    const before = frozen(w);
    win.toggleLessonFocus(w.id); // jsdom-ban az inline onclick nem látja az ablak függvényeit
    expect(w.lessonFocus).toBe(true);
    expect(flag().classList.contains('is-on')).toBe(true);
    expect(flag().getAttribute('aria-pressed')).toBe('true');
    expect(frozen(w)).toBe(before);
    expect(ja.practice.card.answer).toBe('pass');
    expect(controls().classList.contains('is-pass')).toBe(true);
    expect(controls().classList.contains('is-miss')).toBe(false);
    win.toggleLessonFocus(w.id); // vissza
    expect(w.lessonFocus).toBe(false);
    expect(frozen(w)).toBe(before);

    // az értékelés ugyanúgy megy: Jó, a kártya kész
    win.rateReview(3);
    await wait(300);
    expect(ja.practice.queue).not.toContain(w.id);
  });

  it('a zászlóra kattintva a fókusz marad (az egér lenyomása nem veszi el)', () => {
    const w = words()[1];
    api.setReviewStyle('type');
    only(w);
    doc.getElementById('review-input').value = w.hu;
    win.submitReviewAnswer();
    const ev = new win.MouseEvent('mousedown', { bubbles: true, cancelable: true });
    flag().dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
  });

  it('a már megjelölt szónál a válasz után az aktív állapot látszik, és levehető', () => {
    const w = words()[2];
    w.lessonFocus = true;
    api.setReviewStyle('type');
    only(w);
    expect(flag().classList.contains('is-on')).toBe(true);
    doc.getElementById('review-input').value = w.hu;
    win.submitReviewAnswer();
    expect(shown()).toBe(true);
    expect(flag().getAttribute('aria-pressed')).toBe('true');
    win.toggleLessonFocus(w.id);
    expect(w.lessonFocus).toBe(false);
    expect(flag().classList.contains('is-on')).toBe(false);
  });

  it('gépelés, hibás válasz: a zászló látszik (mint eddig)', () => {
    const w = words()[3];
    api.setReviewStyle('type');
    only(w);
    doc.getElementById('review-input').value = 'teljesen más szó';
    win.submitReviewAnswer();
    expect(controls().classList.contains('is-miss')).toBe(true);
    expect(shown()).toBe(true);
  });

  it('választás, helyes válasz: a zászló látszik', () => {
    const w = words()[4];
    api.setReviewStyle('choice');
    only(w);
    expect(shown()).toBe(false);
    const before = frozen(w);
    win.pickReviewOption(ja.practice.card.correct);
    expect(controls().classList.contains('is-pass')).toBe(true);
    expect(shown()).toBe(true);
    const after = frozen(w);
    win.toggleLessonFocus(w.id);
    expect(frozen(w)).toBe(after);
    expect(after).not.toBe(before); // a válasz maga beíródott (a jelölés nem)
    win.toggleLessonFocus(w.id);
  });

  it('önértékelés: a jelentés megnézése előtt rejtve, utána látszik', () => {
    const w = words()[5];
    api.setReviewStyle('self');
    only(w);
    expect(shown()).toBe(false);
    win.flipReviewCard();
    expect(shown()).toBe(true);
  });

  it('angol módban nincs zászló', async () => {
    api.setReviewStyle('type');
    api.setMode('english');
    for (let i = 0; i < 200 && !win.appData.english.words.length; i++) await wait(10);
    const en = win.appData.english;
    const w = en.words.find(x => x.hu && !/[,;/(]/.test(x.hu));
    en.words.forEach(x => { if (x.stats.srs) x.stats.srs.due = FAR; });
    w.stats.learnedAt = '2026-08-01';
    w.stats.srs = srs();
    win.startReviewSession();
    expect(en.practice.queue[0]).toBe(w.id);
    doc.getElementById('review-input').value = w.hu;
    win.submitReviewAnswer();
    expect(flag()).toBeNull();
    api.setMode('japanese');
  });
});
