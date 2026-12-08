// V13.156: az új Kezdőlap (a felhasználó terve szerint). Sorrend: üdvözlés és konzisztencia (SVG láng), a hét,
// Napi cél (a mai ismétlés és az új szavak együtt, a todayPlan() adataiból), Ismétlés (korall fő gomb), Új szavak
// (másodlagos, a haladás halvány zöldjén), Aktuális lecke (tömör), végül a Továbbiak: összecsukható, alapból
// zárva, az állapota megmarad (localStorage), a fejlécében egy sorban a tartalma.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const TODAY = '2026-09-29';
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Kezdőlap: sorrend, Napi cél, fő gombok, tömör lecke, Továbbiak', async () => {
  const { api, win } = await bootApp();
  for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  const doc = win.document;
  api.setMode('japanese');
  const ja = win.appData.japanese;
  ja.globalStats.reverseSeeded = { day: TODAY, n: 99 }; // fordított kártya nélkül
  const [a, b, c] = ja.words;
  [a, b, c].forEach(w => { w.stats.learnedAt = '2026-09-01'; });
  a.stats.srs = { due: '2026-09-27', s: 8, d: 5, last: '2026-09-20', reps: 2, lapses: 0 };
  b.stats.srs = { due: TODAY, s: 8, d: 5, last: '2026-09-20', reps: 2, lapses: 0 };
  c.stats.srs = { due: '2026-10-05', s: 9, d: 5, last: TODAY, reps: 3, lapses: 0 }; // ma ismételve

  api.showScreen('home');
  const home = doc.querySelector('#screen-home .home');
  expect([...home.children].map(el => el.id || el.className))
    .toEqual(['home-hello', 'home-goal', 'home-actions', 'home-current-lesson', 'home-path', 'home-more']);

  // Fejléc: üdvözlés, egy rövid mondat, jobbra a konzisztencia jelvénye SVG lánggal
  expect(doc.getElementById('home-greeting').tagName).toBe('H1');
  expect(doc.querySelector('.streak-badge svg.streak-flame')).not.toBeNull();
  expect(doc.querySelector('.streak-badge #home-streak-text')).not.toBeNull();
  expect(doc.querySelectorAll('#week-tracker .week-day')).toHaveLength(7);

  // Napi cél: a mai ismétlés (a ma ismételt és a még esedékes kártyák) és az új szavak együtt
  const plan = api.todayPlan();
  expect(plan.due).toBe(2);
  const newDone = Math.min(plan.learnedToday, plan.goal);
  expect(text(doc.getElementById('goal-label'))).toBe('Napi cél');
  expect(doc.getElementById('goal-total').textContent).toBe(String(1 + 2 + plan.goal));
  const bar = doc.getElementById('goal-bar');
  expect(bar.getAttribute('aria-valuemax')).toBe(String(1 + 2 + plan.goal));
  expect(bar.getAttribute('aria-valuenow')).toBe(String(1 + newDone));
  expect(text(doc.getElementById('goal-source'))).toBe(`1 / 3 ismétlés · ${newDone} / ${plan.goal} új szó`);

  // Fő gombok: előbb az Ismétlés (korall), utána az Új szavak (másodlagos); ikon és nyíl mindkettőn
  const actions = doc.getElementById('home-actions');
  const [rev, learn] = actions.querySelectorAll('button');
  expect(rev.className).toBe('cta-learn');
  expect(rev.getAttribute('onclick')).toBe('startReviewSession()');
  expect(text(rev.querySelector('.cta-main'))).toBe('Ismétlés 2');
  expect(learn.className).toBe('cta-review');
  expect(learn.getAttribute('onclick')).toBe('startLearnSession()');
  expect(text(learn.querySelector('.cta-main'))).toBe('Új szavak tanulása');
  expect(text(learn.querySelector('.cta-sub'))).toBe(`${plan.nextBatch} szó · kb. ${plan.learnMins} perc`);
  [rev, learn].forEach(btn => {
    expect(btn.querySelector('.cta-ico svg')).not.toBeNull();
    expect(btn.lastElementChild.tagName.toLowerCase()).toBe('svg');
  });
  expect(actions.querySelector('.home-forecast')).not.toBeNull();
  // a másodlagos sorok nem itt vannak
  expect(actions.querySelector('.home-jlpt, .wk-link, .lesson-hard-btn, .review-queue-link')).toBeNull();

  // Aktuális lecke: tömör kártya ikonnal, haladással, a következő adaggal; részletsor nélkül
  const card = doc.querySelector('#home-current-lesson .lesson-card');
  expect(card.querySelector('.lesson-card-ico svg')).not.toBeNull();
  expect(text(card.querySelector('.lesson-card-kicker'))).toBe('Aktuális lecke · Dekiru 1. könyv');
  expect(card.querySelector('.lesson-progress[role="progressbar"]')).not.toBeNull();
  expect(text(card.querySelector('.lesson-card-next'))).toMatch(/^Következő adag: /);
  expect(card.querySelector('.lesson-card-meta')).toBeNull();

  // Továbbiak: alapból zárva, a fejlécében a tartalma; kinyitva a napi feladatok és az ismétlési sor
  const btn = doc.getElementById('home-more-btn');
  const body = doc.getElementById('home-more-body');
  expect(btn.getAttribute('aria-expanded')).toBe('false');
  expect(body.hidden).toBe(true);
  expect(text(doc.getElementById('home-more-sum'))).toMatch(/^Napi feladatok \d \/ 3 kész · .*N3 felé/);
  win.toggleHomeMore();
  expect(btn.getAttribute('aria-expanded')).toBe('true');
  expect(body.hidden).toBe(false);
  expect(doc.getElementById('home-more').classList.contains('is-open')).toBe(true);
  expect(localStorage.getItem('lexi_home_more')).toBe('1');
  expect(body.querySelectorAll('#daily-quests-container .dq-item')).toHaveLength(3);
  expect(body.querySelector('#home-more-rows .review-queue-link').getAttribute('onclick')).toBe('openReviewQueue()');
  expect(body.querySelector('#home-more-rows .home-jlpt')).not.toBeNull();
  // fülváltás után is nyitva marad
  api.showScreen('stats');
  api.showScreen('home');
  expect(doc.getElementById('home-more-btn').getAttribute('aria-expanded')).toBe('true');
  expect(doc.getElementById('home-more-body').hidden).toBe(false);
  win.toggleHomeMore();
  expect(localStorage.getItem('lexi_home_more')).toBe('0');
  expect(body.hidden).toBe(true);

  // Írásjel-szabály a Kezdőlap saját szövegeiben: nincs felkiáltójel és gondolatjel
  ['.home-hello', '#home-goal', '#home-actions', '#home-current-lesson', '.home-more-btn'].forEach(sel => {
    expect(doc.querySelector(sel).textContent).not.toMatch(/[!—–]/);
  });

  // Nincs esedékes: az Új szavak a fő (korall) gomb; a mai ismétlés a Napi célban marad
  a.stats.srs.due = '2026-10-10';
  b.stats.srs.due = '2026-10-10';
  api.showScreen('stats');
  api.showScreen('home');
  const only = actions.querySelectorAll('button');
  expect(only).toHaveLength(1);
  expect(only[0].className).toBe('cta-learn');
  expect(only[0].getAttribute('onclick')).toBe('startLearnSession()');
  expect(text(actions.querySelector('.home-forecast'))).toContain('Mára nincs esedékes ismétlés.');
  expect(text(doc.getElementById('goal-source'))).toBe(`1 / 1 ismétlés · ${newDone} / ${plan.goal} új szó`);

  // Angol mód: nincs leckekártya, az új szavak sora a forrást is mondja
  api.setMode('english');
  api.showScreen('home');
  expect(doc.getElementById('home-current-lesson').hidden).toBe(true);
  expect(text(doc.querySelector('#home-actions .cta-learn .cta-sub'))).toContain('Teljes angol szótár · szint szerint');
  api.setMode('japanese');
});
