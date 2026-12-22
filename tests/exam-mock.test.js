// V13.165: a próbavizsgák (N5, N4) a Dolgozatok képernyőn. A próbavizsga két, külön mért részből áll (nyelvtan és
// olvasás 40 perc, hallás 30 perc az N5-nél): mindegyik rész a saját idejével indul, a lejárt idő csak az aktuális részt
// zárja le (ami belőle nem került sorra, megválaszolatlan). A két rész között szünetkártya van: az óra áll (a háttérben
// is), a következő rész a gombbal indul, és az előzőhöz nem lehet visszatérni. Kilépés, újratöltés vagy háttérbe
// helyezés után a kör pontosan a megfelelő részhez vagy a szünetkártyához tér vissza. Hang nélkül a hallás rész
// kimarad, és a helyére nem kerül más kérdés. Az eredmény (részenként, leckénként, a hibák, Hibáim újra szünet nélkül),
// a kitöltés a statisztikában, a napi napló és a tanulási út lépése a dolgozatokéval egyezően frissül.
import { expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const words = el => [...el.children].map(text).join(' ');
const tick = () => new Promise(r => setTimeout(r, 0));
const wait = ms => new Promise(r => setTimeout(r, ms));
const MIN = 60000;

it('Próbavizsga: lobbi részenként, rész-óra, szünetkártya, mentés és folytatás a szünetben, háttér, lejárat, hang nélkül', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  let hidden = false;
  Object.defineProperty(doc, 'hidden', { configurable: true, get: () => hidden });
  Object.defineProperty(doc, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  const setHidden = h => { hidden = h; doc.dispatchEvent(new win.Event('visibilitychange')); };
  const later = ms => vi.setSystemTime(Date.now() + ms);
  const R = () => api.examQuizState();
  const body = doc.getElementById('ex-body');
  const qbody = () => doc.getElementById('exq-body');
  const clock = () => text(doc.getElementById('exq-clock'));
  const sec = () => text(doc.getElementById('exq-sec'));
  const count = () => text(doc.getElementById('exq-count'));
  const saved = () => JSON.parse(localStorage.getItem('lexi_exam_run_n5'));
  const key = k => doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true }));
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});
  const answer = good => {
    const it = R().items[R().idx];
    if (it.type === 'choice') {
      api.examPick(good ? it.options.indexOf(it.answer) : it.options.findIndex(o => o !== it.answer));
      if (R().examMode) api.examSubmit();
    } else if (it.type === 'tokens') {
      const order = it.tokens.map((_, i) => i);
      if (!good) order.reverse();
      order.forEach(i => api.examMove(i));
      api.examSubmit();
    } else throw new Error(`beírós kérdés a próbavizsgában: ${it.kind}`);
  };
  const inBreak = () => !!qbody().querySelector('.ex-break');

  api.setMode('japanese');

  // A lista: a két próbavizsga a dolgozatok végén
  api.openExamScreen();
  const rows = [...body.querySelectorAll('.ex-row')];
  expect(rows.slice(-2).map(r => text(r.querySelector('.ex-row-title')))).toEqual(['N5 próbavizsga', 'N4 próbavizsga']);
  expect(text(rows[12].querySelector('.ex-row-kicker'))).toBe('Próbavizsga · 70 perc');
  expect(rows[12].classList.contains('is-mock')).toBe(true);

  // A lobbi: a részek a saját idejükkel, a próbavizsga szabályai
  api.openExam('n5');
  expect(text(doc.getElementById('ex-title'))).toBe('N5 próbavizsga');
  expect(words(doc.getElementById('ex-sub'))).toBe('Próbavizsga 70 perc 50 kérdés');
  await api.loadExamData(api.examById('n5'));
  await tick();
  expect([...body.querySelectorAll('.ex-part')].map(words)).toEqual([
    '1. rész: Nyelvtan és olvasás 40 perc', 'Nyelvtan és mondatértés 14 kérdés', 'Partikulák és mondatépítés 10 kérdés', 'Olvasásértés 12 kérdés',
    '2. rész: Hallás 30 perc', 'Hallás 14 kérdés'
  ]);
  expect(body.querySelectorAll('.ex-part.is-head')).toHaveLength(2);
  const before = () => text(doc.getElementById('ex-before').nextElementSibling);
  expect(before()).toBe('70 perced van (40 perc + 30 perc), és csak a végén látod, mit találtál el. A részek ideje külön fut, és a következő részből nem lehet visszalépni: ahogy a valódi vizsgán. A vizsga szókincs- és írásjegy-része itt nincs benne. Ha közben kilépsz, innen folytathatod. A próbavizsgához 60% kell, és minden kitöltés más kérdésekből áll.');
  expect(text(doc.getElementById('ex-examMode-text'))).toBe('Fut az óra (40 perc + 30 perc, részenként külön), és csak a végén látod, mit találtál el: mint a JLPT-n. Kikapcsolva nincs idő, és minden kérdés után jön a magyarázat.');
  expect(text(doc.getElementById('ex-audio-text'))).toBe('Van hallás rész: a mondatot meghallgatod. Kikapcsolva a hallás rész kimarad.');
  expect(text(body.querySelector('.kana-start'))).toBe('Kezdés · 50 kérdés');
  expect(body.querySelectorAll('.ex-lesson-chip')).toHaveLength(28);
  expect(text(body)).not.toMatch(/—|!/);

  // Hang nélkül: a hallás rész kimarad, a helyére nem kerül más kérdés, és nincs szünet
  api.toggleExamSetting('audio');
  expect(words(doc.getElementById('ex-sub'))).toBe('Próbavizsga 40 perc 36 kérdés');
  expect([...body.querySelectorAll('.ex-part.is-head')].map(words)).toEqual(['1. rész: Nyelvtan és olvasás 40 perc']);
  expect(text(body.querySelector('.ex-parts'))).not.toContain('Hallás');
  expect(before()).toBe('40 perced van, és csak a végén látod, mit találtál el. A vizsga szókincs- és írásjegy-része itt nincs benne. Ha közben kilépsz, innen folytathatod. A próbavizsgához 60% kell, és minden kitöltés más kérdésekből áll.');
  expect(text(doc.getElementById('ex-examMode-text'))).toMatch(/^Fut az óra \(40 perc\), /);
  expect(text(body.querySelector('.kana-start'))).toBe('Kezdés · 36 kérdés');
  expect(api.startExam()).toBe(true);
  expect(R().items).toHaveLength(36);
  expect(R().items.some(it => it.sec === 'listen' || it.part !== 0)).toBe(false);
  expect(clock()).toBe('40:00');
  expect(sec()).toMatch(/^(Nyelvtan|Partikulák|Olvasás)$/); // egy rész: a fejlécben nincs rész-szám
  for (let n = 0; n < 36; n++) { expect(inBreak()).toBe(false); api.examDontKnow(); }
  let end = qbody().querySelector('.ex-end');
  expect(text(end.querySelector('.re-title'))).toBe('Ez most még nem lett meg');
  expect(text(end.querySelector('.ex-note'))).toBe('A próbavizsgához itt 60% kell. Nézd át a hibáidat és a gyengébb leckéket, aztán írd meg újra: más kérdéseket kapsz.');
  let att = ja.globalStats.exams.at(-1);
  expect(att).toMatchObject({ exam: 'n5', kind: 'mock', examMode: true, timeUp: false, total: 36, correct: 0, limitMs: 40 * MIN, opts: { audio: false } });
  expect(Object.keys(att.sections).sort()).toEqual(['gram', 'part', 'read']);
  expect(words(end.querySelector('.ex-chips'))).toBe('Idő: 0:00 / 40:00 Vizsga-mód');
  api.examAgain();
  api.toggleExamSetting('audio');
  expect(text(body.querySelector('.kana-start'))).toBe('Kezdés · 50 kérdés');

  // Vizsga-mód, hanggal: az 1. rész 40 perccel indul
  api.startExam();
  expect(R().items).toHaveLength(50);
  expect(R().parts.map(p => [p.title, p.minutes, p.count])).toEqual([['Nyelvtan és olvasás', 40, 36], ['Hallás', 30, 14]]);
  expect(clock()).toBe('40:00');
  expect(sec()).toMatch(/^1\. rész · (Nyelvtan|Partikulák|Olvasás)$/);
  answer(false);
  answer(false);
  for (let n = 2; n < 10; n++) answer(true);
  later(5 * MIN);
  await wait(1100);
  expect(clock()).toBe('35:00');
  // háttérben az óra a részben is áll
  setHidden(true);
  expect(R().timer).toBeNull();
  expect(saved()).toMatchObject({ exam: 'n5', inBreak: false, leftMs: 35 * MIN, elapsedMs: 5 * MIN });
  later(20 * MIN);
  await wait(1100);
  setHidden(false);
  expect(clock()).toBe('35:00');
  for (let n = 10; n < 36; n++) answer(true);

  // Az 1. rész vége: szünetkártya, az óra áll
  expect(inBreak()).toBe(true);
  expect(R().inBreak).toBe(true);
  expect(R().timer).toBeNull();
  expect(R().results).toHaveLength(36);
  expect(clock()).toBe('–');
  expect(sec()).toBe('Szünet');
  expect(count()).toBe('37 / 50');
  const brk = () => qbody().querySelector('.ex-break');
  expect(text(brk().querySelector('.kq-kind'))).toBe('Rész vége');
  expect(text(doc.getElementById('exq-break-title'))).toBe('Vége: Nyelvtan és olvasás');
  expect(text(brk().querySelector('.ex-break-text'))).toBe('Ehhez a részhez már nem lehet visszatérni. Ha készen állsz, indítsd el a következőt: az óra akkor indul újra.');
  expect(words(brk().querySelector('.ex-break-next'))).toBe('Következik 2. rész: Hallás 14 kérdés · 30 perc');
  expect(text(doc.getElementById('exq-part-start'))).toBe('A következő rész indítása');
  expect(qbody().querySelector('.gq-opt, .mm-pool, #exq-input')).toBeNull();
  expect(text(qbody())).not.toMatch(/—|!/);
  // a szünet mentődik: hátralévő idő nélkül, a kitöltés ideje a szünet kezdetén áll
  expect(saved()).toMatchObject({ inBreak: true, leftMs: 0, elapsedMs: 5 * MIN });
  expect(saved().results).toHaveLength(36);
  // a szünetben nem jár le semmi, és a Tovább (Enter) sem lép tovább
  later(60 * MIN);
  await wait(1100);
  expect(inBreak()).toBe(true);
  expect(clock()).toBe('–');
  api.examNext();
  key('Enter');
  expect(inBreak()).toBe(true);
  expect(R().idx).toBe(36);
  // háttérben a szünetben: az óra továbbra is áll, és a szünetkártya marad
  setHidden(true);
  expect(saved()).toMatchObject({ inBreak: true, leftMs: 0, elapsedMs: 5 * MIN });
  later(10 * MIN);
  setHidden(false);
  expect(inBreak()).toBe(true);
  expect(R().timer).toBeNull();
  expect(clock()).toBe('–');

  // Kilépés (Esc) a szünetben, mint egy újratöltés: a lobbiból a szünetkártyára tér vissza
  key('Escape');
  expect(doc.body.dataset.screen).toBe('exam');
  expect(text(body.querySelector('.ex-resume-sub'))).toBe('36 / 50 kérdés megvan · a következő rész előtt (vizsga-mód)');
  // ha a lap az 1. rész utolsó válasza után, a szünet mentése előtt zárult be, akkor is a szünetről indul
  localStorage.setItem('lexi_exam_run_n5', JSON.stringify({ ...saved(), inBreak: false, leftMs: 12 * MIN }));
  api.renderExamScreen();
  expect(text(body.querySelector('.ex-resume-sub'))).toBe('36 / 50 kérdés megvan · a következő rész előtt (vizsga-mód)');
  api.resumeExam();
  expect(doc.body.dataset.screen).toBe('examquiz');
  expect(inBreak()).toBe(true);
  expect(text(brk().querySelector('.kq-kind'))).toBe('Rész vége');
  expect(clock()).toBe('–');
  expect(R().timer).toBeNull();
  expect(saved()).toMatchObject({ inBreak: true, leftMs: 0 });

  // A 2. rész a saját idejével indul, és nincs visszaút az 1. részbe
  later(3 * MIN);
  api.examStartPart();
  expect(inBreak()).toBe(false);
  expect(R().inBreak).toBe(false);
  expect(R().timer).not.toBeNull();
  expect(clock()).toBe('30:00');
  expect(sec()).toBe('2. rész · Hallás');
  expect(count()).toBe('37 / 50');
  expect(R().items[R().idx].part).toBe(1);
  expect(qbody().querySelector('.lq-play')).not.toBeNull();
  expect(saved()).toMatchObject({ inBreak: false, leftMs: 30 * MIN, elapsedMs: 5 * MIN });
  api.examStartPart(); // a szünet már véget ért: nem indítja újra az órát
  expect(R().endTs - Date.now()).toBe(30 * MIN);
  for (let n = 0; n < 4; n++) answer(true);
  later(10 * MIN);
  await wait(1100);
  expect(clock()).toBe('20:00');
  setHidden(true);
  expect(saved()).toMatchObject({ inBreak: false, leftMs: 20 * MIN, elapsedMs: 15 * MIN });
  later(5 * MIN);
  setHidden(false);
  expect(clock()).toBe('20:00');

  // Kilépés a 2. részben: a rész hátralévő idejével folytatható
  api.quitExamQuiz();
  expect(text(body.querySelector('.ex-resume-sub'))).toBe('40 / 50 kérdés megvan · 20:00 van hátra a részből (vizsga-mód)');
  api.resumeExam();
  expect(inBreak()).toBe(false);
  expect(clock()).toBe('20:00');
  expect(sec()).toBe('2. rész · Hallás');
  expect(count()).toBe('41 / 50');

  // A 2. (utolsó) rész ideje lejár: a dolgozat lezárul, a maradék megválaszolatlan
  later(20 * MIN);
  await wait(1100);
  end = qbody().querySelector('.ex-end');
  expect(text(end.querySelector('.re-title'))).toBe('Lejárt az idő');
  expect(words(end.querySelector('.ex-chips'))).toBe('Idő: 35:00 / 70:00 Vizsga-mód');
  expect(text(end.querySelector('.ex-note'))).toBe('A próbavizsgához itt 60% kell: megvan. A valódi vizsgán a részekben külön is el kell érni egy minimumot: nézd meg lent, melyik részed a leggyengébb. Az előző kitöltésed 0% volt: +76 százalékpont.');
  att = ja.globalStats.exams.at(-1);
  expect(att).toMatchObject({ exam: 'n5', examMode: true, timeUp: true, total: 50, correct: 38, durationMs: 35 * MIN, limitMs: 70 * MIN, opts: { audio: true } });
  expect(att.sections.listen).toEqual([4, 14]);
  expect(att.sections.gram[1] + att.sections.part[1] + att.sections.read[1]).toBe(36);
  expect(att.wrong.filter(w => w.c === 'timeout')).toHaveLength(10);
  expect([...end.querySelectorAll('#ex-by-sec ~ .perf-row .perf-name')].map(text)).toEqual(['Nyelvtan és mondatértés', 'Partikulák és mondatépítés', 'Olvasásértés', 'Hallás']);
  expect(end.querySelectorAll('.ex-lesson').length).toBeGreaterThan(0);
  expect(localStorage.getItem('lexi_exam_run_n5')).toBeNull();
  expect(ja.globalStats.studyDays[today]).toBe(true);
  expect(ja.globalStats.path.steps.n5).toMatchObject({ best: 0.76, done: true });
  expect([...end.querySelectorAll('.re-actions button')].map(text)).toEqual(['Hibáim újra · 12', 'Megírom újra', 'Minden dolgozat']);

  // Hibáim újra: mindkét rész hibái, gyakorló módban, szünet nélkül; nem számít kitöltésnek
  api.examRetry();
  expect(R().retry).toBe(true);
  expect(R().items).toHaveLength(12);
  expect(new Set(R().items.map(it => it.part))).toEqual(new Set([0, 1]));
  for (let n = 0; n < 12; n++) {
    expect(inBreak()).toBe(false);
    expect(sec()).not.toMatch(/rész/);
    api.examDontKnow();
    api.examNext();
  }
  expect(text(qbody().querySelector('.re-title'))).toBe('Hibáid újra');
  expect(ja.globalStats.exams).toHaveLength(2);
  expect(localStorage.getItem('lexi_exam_run_n5')).toBeNull();

  // Az 1. rész ideje lejár: csak az 1. rész zárul le, a maradéka megválaszolatlan, és jön a szünet
  api.examAgain();
  api.startExam();
  for (let n = 0; n < 5; n++) api.examDontKnow();
  later(40 * MIN);
  await wait(1100);
  expect(inBreak()).toBe(true);
  expect(R().done).toBe(false);
  expect(text(brk().querySelector('.kq-kind'))).toBe('Lejárt az idő');
  expect(text(brk().querySelector('.ex-break-text'))).toBe('Ami nem került sorra, az megválaszolatlan marad. Ehhez a részhez már nem lehet visszatérni. Ha készen állsz, indítsd el a következőt: az óra akkor indul újra.');
  expect(R().results).toHaveLength(36);
  expect(R().results.slice(5).every(r => r.errorCode === 'timeout')).toBe(true);
  expect(saved()).toMatchObject({ inBreak: true, leftMs: 0, elapsedMs: 40 * MIN });
  expect(saved().results).toHaveLength(36);
  later(2 * MIN);
  api.examStartPart();
  expect(clock()).toBe('30:00');
  later(MIN);
  for (let n = 0; n < 14; n++) api.examDontKnow();
  end = qbody().querySelector('.ex-end');
  expect(text(end.querySelector('.re-title'))).toBe('Ez most még nem lett meg');
  att = ja.globalStats.exams.at(-1);
  expect(att).toMatchObject({ exam: 'n5', timeUp: false, total: 50, correct: 0, durationMs: 41 * MIN, limitMs: 70 * MIN });
  expect(att.wrong.filter(w => w.c === 'timeout')).toHaveLength(31);
  expect(ja.globalStats.path.steps.n5).toMatchObject({ best: 0.76, done: true }); // a legjobb marad

  // Gyakorló mód: szünet itt is van, de óra nélkül
  api.examAgain();
  api.toggleExamSetting('examMode');
  expect(before()).toBe('Nincs idő, és minden kérdés után jön a magyarázat. A részek között szünet van, és a következő részből nem lehet visszalépni. A vizsga szókincs- és írásjegy-része itt nincs benne. Ha közben kilépsz, innen folytathatod. A próbavizsgához 60% kell, és minden kitöltés más kérdésekből áll.');
  api.startExam();
  expect(R().examMode).toBe(false);
  for (let n = 0; n < 36; n++) { api.examDontKnow(); api.examNext(); }
  expect(inBreak()).toBe(true);
  expect(clock()).toBe('Helyes: 0');
  expect(text(brk().querySelector('.ex-break-text'))).toBe('Ehhez a részhez már nem lehet visszatérni. Ha készen állsz, indítsd el a következőt.');
  expect(words(brk().querySelector('.ex-break-next'))).toBe('Következik 2. rész: Hallás 14 kérdés');
  api.quitExamQuiz();
  expect(text(body.querySelector('.ex-resume-sub'))).toBe('36 / 50 kérdés megvan · a következő rész előtt · gyakorló mód');
  api.resumeExam();
  expect(inBreak()).toBe(true);
  api.examStartPart();
  expect(sec()).toBe('2. rész · Hallás');
  for (let n = 0; n < 14; n++) { api.examDontKnow(); api.examNext(); }
  expect(ja.globalStats.exams.at(-1)).toMatchObject({ exam: 'n5', examMode: false, total: 50, limitMs: 0 });

  // Az N4 próbavizsga: 55 + 35 perc
  api.examToList();
  api.openExam('n4');
  api.toggleExamSetting('examMode');
  expect(words(doc.getElementById('ex-sub'))).toBe('Próbavizsga 90 perc 60 kérdés');
  await api.loadExamData(api.examById('n4'));
  await tick();
  expect([...body.querySelectorAll('.ex-part.is-head')].map(words)).toEqual(['1. rész: Nyelvtan és olvasás 55 perc', '2. rész: Hallás 35 perc']);
  api.startExam();
  expect(clock()).toBe('55:00');
  for (let n = 0; n < 44; n++) api.examDontKnow();
  expect(words(brk().querySelector('.ex-break-next'))).toBe('Következik 2. rész: Hallás 16 kérdés · 35 perc');
  api.examStartPart();
  expect(clock()).toBe('35:00');
  api.quitExamQuiz();
});
