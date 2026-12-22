// V13.164: Dolgozatok a NihonCore Dolgozatok oldalából. A Gyakorlás Modulok nézetében a Hallás & Kiejtés után (験,
// indigó csempe); a képernyőn a dolgozatok listája (a V13.165-től a próbavizsgákkal), egy dolgozat lobbija (Mielőtt
// elkezded, Miből áll, beállítások, korábbi eredmények, Kezdés), a kör gyakorló módban (minden kérdés után magyarázat)
// és vizsga-módban (óra, a választás a Tovább-ig módosítható, visszajelzés nélkül), kilépés és folytatás (az eszközön),
// eldobás, az idő lejárta (a hátralévő kérdés hibának számít), az eredmény (részenként, leckénként, hibák), Hibáim újra
// (nem számít kitöltésnek), a kitöltések a statisztikában, a napi napló és a tanulási út lépése.
import { expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const tick = () => new Promise(r => setTimeout(r, 0));
// az egymás melletti címkék szövege (a sablonban köztük nincs szóköz)
const words = el => [...el.children].map(text).join(' ');

it('Dolgozatok: lista, lobbi, beállítások, gyakorló és vizsga-mód, folytatás, eredmény, Hibáim újra, mentés, út', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('modules');
  const screen = () => doc.body.dataset.screen;
  const body = doc.getElementById('ex-body');

  // A kártya a Modulok nézetben, a Hallás & Kiejtés után
  const entry = () => doc.querySelector('#modules-body .exam-entry-btn');
  expect(entry().getAttribute('onclick')).toBe('openExamScreen()');
  // V13.174: a Számonkérés csoport első kártyája, utána a Lecke-zárások
  expect(entry().closest('.mods-group').getAttribute('aria-labelledby')).toBe('mods-check');
  expect(entry().previousElementSibling).toBeNull();
  expect(entry().nextElementSibling.classList.contains('lesson-tests-card')).toBe(true);
  expect(text(entry().querySelector('.module-meta'))).toBe('14 dolgozat · 30–90 perc');

  // A lista: 14 dolgozat (a V13.165-től a két próbavizsgával), még egyik sincs megírva
  api.openExamScreen();
  expect(screen()).toBe('exam');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  expect(text(doc.getElementById('ex-title'))).toBe('Dolgozatok');
  expect(text(doc.getElementById('ex-back-label'))).toBe('Modulok');
  expect([...doc.querySelectorAll('#ex-sub > span')].map(text)).toEqual(['14 dolgozat', 'JLPT N5–N4', 'Nem kötelező']);
  const rows = [...body.querySelectorAll('.ex-row')];
  expect(rows).toHaveLength(14);
  expect(rows.map(r => r.getAttribute('onclick'))).toEqual(['t04', 't08', 'd12', 't16', 't20', 'd24', 't28', 't32', 'd36', 't40', 't44', 'd48', 'n5', 'n4'].map(id => `openExam('${id}')`));
  expect(text(rows[0].querySelector('.ex-row-kicker'))).toBe('Kis teszt · 30 perc');
  expect(text(rows[0].querySelector('.ex-row-title'))).toBe('1. teszt: 1–4. lecke');
  expect(text(rows[0].querySelector('.ex-row-sub'))).toBe('30 kérdés · még nem írtad meg');
  expect(text(rows[0].querySelector('.ex-row-score'))).toBe('–');
  expect(text(rows[2].querySelector('.ex-row-kicker'))).toBe('Nagy dolgozat · 60 perc');
  expect(text(rows[2].querySelector('.ex-row-sub'))).toBe('60 kérdés · még nem írtad meg');
  expect(rows[2].classList.contains('is-big')).toBe(true);
  expect(text(rows[12].querySelector('.ex-row-kicker'))).toBe('Próbavizsga · 70 perc');
  expect(text(rows[12].querySelector('.ex-row-sub'))).toBe('50 kérdés · még nem írtad meg');
  expect(text(rows[13].querySelector('.ex-row-kicker'))).toBe('Próbavizsga · 90 perc');
  expect(text(rows[13].querySelector('.ex-row-sub'))).toBe('60 kérdés · még nem írtad meg');
  expect(rows[13].classList.contains('is-mock')).toBe(true);
  expect(text(body)).not.toMatch(/—|!/);
  expect(text(body.querySelector('.ex-intro'))).toContain('a két könyv végén egy-egy próbavizsga a JLPT mintájára');

  // A lobbi: amíg a leckék töltődnek, a Kezdés nem nyomható
  api.openExam('t04');
  expect(screen()).toBe('exam');
  expect(text(doc.getElementById('ex-title'))).toBe('1. teszt: 1–4. lecke');
  expect(text(doc.getElementById('ex-back-label'))).toBe('Dolgozatok');
  expect(doc.querySelector('button[onclick="examScreenBack()"]').getAttribute('aria-label')).toBe('Vissza: Dolgozatok');
  expect(text(body.querySelector('.kana-start'))).toBe('Kérdések betöltése');
  expect(body.querySelector('.kana-start button').disabled).toBe(true);
  await api.loadExamData(api.examById('t04'));
  await tick();
  const cta = () => body.querySelector('#ex-start');
  expect(text(cta())).toBe('Kezdés · 30 kérdés');
  expect([...doc.querySelectorAll('#ex-sub > span')].map(text)).toEqual(['Kis teszt', '30 perc', '30 kérdés']);
  expect([...body.querySelectorAll('.pf-title')].map(text)).toEqual(['Mielőtt elkezded', 'Miből áll', 'Beállítások', 'Korábbi eredményeid']);
  expect(text(body.querySelector('.ex-hero-desc'))).toBe('Az 1–4. lecke anyaga vegyesen.');
  expect(text(body.querySelector('#ex-before + .pf-text'))).toBe('30 perced van, és csak a végén látod, mit találtál el. Ha közben kilépsz, innen folytathatod. A dolgozathoz 60% kell, és minden kitöltés más kérdésekből áll.');
  const parts = () => [...body.querySelectorAll('.ex-part')].map(words);
  expect(parts()).toEqual(['Nyelvtan és mondatértés 11 kérdés', 'Partikulák és mondatépítés 7 kérdés', 'Ragozás és beírás 5 kérdés', 'Olvasásértés 4 kérdés', 'Hallás 3 kérdés']);
  expect([...body.querySelectorAll('.ex-lesson-chip')]).toHaveLength(4);
  const switches = () => [...body.querySelectorAll('.pf-toggle[role="switch"]')];
  expect(switches().map(s => [text(s), s.getAttribute('aria-checked')])).toEqual([['Vizsga-mód: időre', 'true'], ['Romaji segítség', 'true'], ['Magyar segítség', 'true'], ['Hanggal', 'true']]);
  expect(text(body)).toContain('Ezt a dolgozatot még nem írtad meg.');
  expect(text(body)).not.toMatch(/—|!/);
  expect(body.querySelector('.ex-resume')).toBeNull();

  // Hang nélkül a hallás rész kimarad, a helyére olvasós kérdés kerül (a kérdésszám marad)
  api.toggleExamSetting('audio');
  expect(ja.practiceOptions.exam).toEqual({ examMode: true, romaji: true, hu: true, audio: false });
  expect(parts()).toEqual(['Nyelvtan és mondatértés 14 kérdés', 'Partikulák és mondatépítés 7 kérdés', 'Ragozás és beírás 5 kérdés', 'Olvasásértés 4 kérdés']);
  expect(text(cta())).toBe('Kezdés · 30 kérdés');
  api.toggleExamSetting('audio');
  api.toggleExamSetting('nincs');
  api.toggleExamSetting('examMode');
  expect(ja.practiceOptions.exam).toEqual({ examMode: false, romaji: true, hu: true, audio: true });
  expect(api._buildSaveObjects().settings.japanese.practiceOptions.exam.examMode).toBe(false);
  expect(text(body.querySelector('#ex-before + .pf-text'))).toBe('Nincs idő, és minden kérdés után jön a magyarázat. Ha közben kilépsz, innen folytathatod. A dolgozathoz 60% kell, és minden kitöltés más kérdésekből áll.');

  // A hang ne induljon el valójában
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});

  // Válaszadás a kérdés típusa szerint (jó vagy rossz válasszal)
  const answerItem = (it, good) => {
    if (it.type === 'choice') {
      const i = good ? it.options.indexOf(it.answer) : it.options.findIndex(o => o !== it.answer);
      api.examPick(i);
      if (R().examMode) api.examSubmit();
    } else if (it.type === 'tokens') {
      const order = it.tokens.map((_, i) => i);
      if (!good) order.reverse();
      order.forEach(i => api.examMove(i));
      expect(doc.getElementById('exq-submit').disabled).toBe(false);
      api.examSubmit();
    } else {
      const input = doc.getElementById('exq-input');
      input.value = good ? it.answerRomaji || it.answerKana : 'zzz';
      api.examInput();
      expect(doc.getElementById('exq-submit').disabled).toBe(false);
      api.examSubmit();
    }
  };
  const R = () => api.examQuizState();
  const fbTitle = () => text(doc.querySelector('#exq-feedback .gq-fb-line'));

  // Gyakorló mód: nincs óra, minden kérdés után magyarázat
  expect(api.startExam()).toBe(true);
  expect(screen()).toBe('examquiz');
  expect(R().items).toHaveLength(30);
  expect(R().examMode).toBe(false);
  expect(text(doc.getElementById('exq-count'))).toBe('1 / 30');
  expect(text(doc.getElementById('exq-clock'))).toBe('Helyes: 0');
  expect(text(doc.getElementById('exq-sec'))).toBe('Nyelvtan');
  expect(localStorage.getItem('lexi_exam_run_t04')).not.toBeNull();
  const seen = new Set();
  const plan = { 0: 'wrong', 1: 'dunno' };
  for (let n = 0; n < 30; n++) {
    const it = R().items[R().idx];
    seen.add(it.type);
    expect(text(doc.getElementById('exq-count'))).toBe(`${n + 1} / 30`);
    expect(text(doc.querySelector('#exq-body .kq-kind'))).toMatch(/^(Nyelvtan és mondatértés|Partikulák és mondatépítés|Ragozás és beírás|Olvasásértés|Hallás)/);
    if (it.kind === 'passage') expect(doc.querySelector('#exq-body .lq-passage')).not.toBeNull();
    if (it.kind === 'listen') expect(doc.querySelector('#exq-body .lq-play')).not.toBeNull();
    if (it.type === 'choice') expect(doc.querySelectorAll('#exq-body .gq-opt').length).toBe(it.options.length);
    if (plan[n] === 'dunno') api.examDontKnow(); else answerItem(it, plan[n] !== 'wrong');
    expect(fbTitle()).toBe(plan[n] === 'wrong' ? 'Nézzük meg együtt' : plan[n] === 'dunno' ? 'Ez a helyes válasz' : 'Így van');
    if (plan[n]) expect(text(doc.getElementById('exq-feedback'))).toContain('Helyes');
    expect(doc.getElementById('exq-next').hidden).toBe(false);
    expect(text(doc.getElementById('exq-next'))).toBe(n === 29 ? 'Eredmény' : 'Következő');
    api.examNext();
  }
  expect([...seen].sort()).toEqual(['choice', 'tokens', 'typed']);

  // Az eredmény: 28 / 30, a kitöltés a statisztikában, a napi naplóban 30 válasz, az út lépése kész
  expect(doc.getElementById('screen-exam-quiz').classList.contains('is-end')).toBe(true);
  const end = doc.querySelector('#exq-body .ex-end');
  expect(text(end.querySelector('.re-title'))).toBe('Megvan a dolgozat');
  expect(text(end.querySelector('.goal-count'))).toBe('28 / 30 · 93%');
  expect(text(end.querySelector('.ex-note'))).toBe('A dolgozathoz 60% kell: megvan.');
  expect(words(end.querySelector('.ex-chips'))).toMatch(/^Idő: \d+:\d\d Gyakorló mód$/);
  expect([...end.querySelectorAll('#ex-by-sec ~ .perf-row .perf-name')].map(text)).toEqual(['Nyelvtan és mondatértés', 'Partikulák és mondatépítés', 'Ragozás és beírás', 'Olvasásértés', 'Hallás']);
  expect(end.querySelectorAll('.ex-lesson').length).toBeGreaterThanOrEqual(4);
  expect(end.querySelector('.ex-review').open).toBe(true);
  expect(end.querySelectorAll('.ex-rev')).toHaveLength(2);
  expect(text(end)).toContain('Nem válaszoltál');
  expect(end.querySelector('.path-end')).toBeNull(); // a Modulokból nyílt
  expect([...end.querySelectorAll('.re-actions button')].map(text)).toEqual(['Hibáim újra · 2', 'Megírom újra', 'Minden dolgozat']);
  expect(text(end)).not.toMatch(/—|!/);
  expect(ja.globalStats.exams).toHaveLength(1);
  const att = ja.globalStats.exams[0];
  expect(att).toMatchObject({ exam: 't04', kind: 'quick', examMode: false, timeUp: false, limitMs: 0, total: 30, correct: 28, opts: { romaji: true, hu: true, audio: true } });
  expect(att.wrong.map(w => w.c)).toEqual(['wrong_choice', 'dont_know']);
  expect(Object.values(att.sections).reduce((a, v) => a + v[1], 0)).toBe(30);
  expect(ja.globalStats.daily[today]).toMatchObject({ a: 30, c: 28 });
  expect(ja.globalStats.studyDays[today]).toBe(true);
  expect(ja.globalStats.path.steps.t04).toEqual({ best: 28 / 30, done: true, t: today });
  expect(localStorage.getItem('lexi_exam_run_t04')).toBeNull();
  for (let i = 0; i < 40; i++) await Promise.resolve(); // V13.178: a mentés a tár jelének ellenőrzése után ér be, időzítő nélkül
  expect((await win.localforage.getItem('lexi_stats')).japanese.globalStats.exams).toHaveLength(1);

  // Hibáim újra: a két hibás kérdés gyakorló módban; nem számít kitöltésnek
  api.examRetry();
  expect(screen()).toBe('examquiz');
  expect(R().retry).toBe(true);
  expect(R().items).toHaveLength(2);
  expect(text(doc.getElementById('exq-count'))).toBe('1 / 2');
  expect(text(doc.getElementById('exq-sec'))).toMatch(/ · Hibáim újra$/);
  for (let n = 0; n < 2; n++) { answerItem(R().items[R().idx], true); api.examNext(); }
  expect(text(doc.querySelector('#exq-body .re-title'))).toBe('Hibáid újra');
  expect(text(doc.querySelector('#exq-body .ex-note'))).toBe('Most mindegyik megvan. A dolgozat eredménye ettől nem változik: ha javítanál rajta, írd meg újra.');
  expect(ja.globalStats.exams).toHaveLength(1);
  expect(localStorage.getItem('lexi_exam_run_t04')).toBeNull();

  // Vissza a dolgozathoz: a lobbiban a korábbi eredmény; a listában a legjobb
  api.examAgain();
  expect(screen()).toBe('exam');
  expect(text(body.querySelector('.ex-history-head'))).toBe('Legjobb: 93% · 1 kitöltés');
  expect(words(body.querySelector('.ex-att'))).toMatch(/^\d{4}\. \d\d\. \d\d\. gyakorló \d+:\d\d 28 \/ 30 · 93%$/);

  // Vizsga-mód: fut az óra, a választás a Tovább-ig módosítható, nincs visszajelzés
  api.toggleExamSetting('examMode');
  api.startExam();
  expect(R().examMode).toBe(true);
  expect(text(doc.getElementById('exq-clock'))).toBe('30:00');
  const first = R().items[0];
  expect(first.type).toBe('choice');
  api.examPick(0);
  expect(doc.querySelector('#exq-body .gq-opt[data-i="0"]').classList.contains('is-picked')).toBe(true);
  expect(text(doc.getElementById('exq-submit'))).toBe('Tovább');
  api.examPick(1);
  expect(doc.querySelector('#exq-body .gq-opt[data-i="0"]').classList.contains('is-picked')).toBe(false);
  expect(doc.querySelector('#exq-body .gq-opt[data-i="1"]').getAttribute('aria-pressed')).toBe('true');
  expect(R().results).toHaveLength(0);
  api.examSubmit();
  expect(R().results).toHaveLength(1);
  expect(R().results[0].given).toBe(first.options[1]);
  expect(text(doc.getElementById('exq-count'))).toBe('2 / 30');
  answerItem(R().items[1], true);
  expect(text(doc.getElementById('exq-count'))).toBe('3 / 30');
  const runItems = R().items.map(it => it.key);

  // Kilépés: a lobbiból folytatható (az eszközön), az óra áll
  api.quitExamQuiz();
  expect(screen()).toBe('exam');
  expect(text(body.querySelector('.ex-resume-sub'))).toBe('2 / 30 kérdés megvan · 30:00 van hátra (vizsga-mód)');
  expect(text(cta())).toBe('Új kitöltés · 30 kérdés');
  expect(JSON.parse(localStorage.getItem('lexi_exam_run_t04'))).toMatchObject({ exam: 't04', examMode: true, leftMs: 30 * 60000 });
  api.resumeExam();
  expect(screen()).toBe('examquiz');
  expect(R().items.map(it => it.key)).toEqual(runItems);
  expect(text(doc.getElementById('exq-count'))).toBe('3 / 30');
  answerItem(R().items[2], true);

  // A kör képernyőjét elhagyva (kilépés nélkül) is elmentődik
  api.showScreen('dashboard');
  expect(JSON.parse(localStorage.getItem('lexi_exam_run_t04')).results).toHaveLength(3);
  api.openExam('t04');
  expect(text(body.querySelector('.ex-resume-sub'))).toBe('3 / 30 kérdés megvan · 30:00 van hátra (vizsga-mód)');
  api.resumeExam();
  expect(text(doc.getElementById('exq-count'))).toBe('4 / 30');

  // Lejár az idő: ami nem került sorra, hibának számít
  vi.setSystemTime(Date.now() + 31 * 60000);
  await new Promise(r => setTimeout(r, 1100));
  const end2 = doc.querySelector('#exq-body .ex-end');
  expect(text(end2.querySelector('.re-title'))).toBe('Lejárt az idő');
  expect(words(end2.querySelector('.ex-chips'))).toMatch(/^Idő: \d+:\d\d \/ 30:00 Vizsga-mód$/);
  expect(text(end2)).toContain('Nem jutott rá idő');
  expect(text(end2.querySelector('.ex-note'))).toMatch(/^A dolgozathoz 60% kell\. Nézd át a hibáidat, és írd meg újra: más kérdéseket kapsz\. Az előző kitöltésed 93% volt\.$/);
  expect(ja.globalStats.exams).toHaveLength(2);
  const att2 = ja.globalStats.exams[1];
  expect(att2).toMatchObject({ exam: 't04', examMode: true, timeUp: true, limitMs: 30 * 60000, total: 30 });
  expect(att2.correct).toBeLessThanOrEqual(3);
  expect(att2.wrong.filter(w => w.c === 'timeout')).toHaveLength(27);
  expect(ja.globalStats.path.steps.t04).toMatchObject({ best: 28 / 30, done: true });
  expect(localStorage.getItem('lexi_exam_run_t04')).toBeNull();

  // Új kitöltés, kilépés, eldobás
  api.examAgain();
  api.startExam();
  answerItem(R().items[0], true);
  api.quitExamQuiz();
  expect(body.querySelector('.ex-resume')).not.toBeNull();
  api.discardExamRun();
  expect(body.querySelector('.ex-resume')).toBeNull();
  expect(localStorage.getItem('lexi_exam_run_t04')).toBeNull();
  expect(text(cta())).toBe('Kezdés · 30 kérdés');

  // Vissza: lobbi → lista → Modulok
  api.examScreenBack();
  expect(screen()).toBe('exam');
  expect(body.querySelectorAll('.ex-row')).toHaveLength(14);
  expect(text(body.querySelector('.ex-row .ex-row-sub'))).toMatch(/^30 kérdés · 2 kitöltés · utoljára \d{4}\. \d\d\. \d\d\.$/);
  expect(text(body.querySelector('.ex-row .ex-row-score'))).toBe('93%');
  expect(body.querySelector('.ex-row .ex-row-score').getAttribute('aria-label')).toBe('Legjobb: 93%');
  expect(body.querySelector('.ex-row').classList.contains('is-passed')).toBe(true);
  api.examScreenBack();
  expect(screen()).toBe('modules'); // V13.174: a Modulok képernyő
  expect(text(entry().querySelector('.module-meta'))).toBe('2 kitöltés · legjobb 93%');

  // A tanulási útról: vissza az útra, az eredmény alatt az út kártyája
  api.setPathLevel('kana');
  api.openExam('t08', 'path');
  expect(text(doc.getElementById('ex-back-label'))).toBe('Az út');
  await api.loadExamData(api.examById('t08'));
  await tick();
  api.toggleExamSetting('examMode');
  api.startExam();
  for (let n = 0; n < 30; n++) { api.examDontKnow(); api.examNext(); }
  const end3 = doc.querySelector('#exq-body .ex-end');
  expect(text(end3.querySelector('.re-title'))).toBe('Ez most még nem lett meg');
  expect(text(end3.querySelector('.path-end-title'))).toBe(api.pathStepById('t08').title);
  expect(text(end3.querySelector('.path-end-sub'))).toBe('Most 0%. A lépéshez 60% kell, egy újabb körrel meglesz.');
  expect(ja.globalStats.path.steps.t08).toEqual({ best: 0, done: false, t: today });
  expect([...end3.querySelectorAll('.re-actions button')].map(text)).toEqual(['Hibáim újra · 30', 'Megírom újra', 'Vissza az útra', 'Minden dolgozat']);
  expect(end3.querySelector('.ex-review').open).toBe(false); // sok hibánál becsukva
  api.examToPath();
  expect(screen()).toBe('path');
  api.openExam('d12', 'path');
  api.examScreenBack();
  expect(screen()).toBe('path');

  // Angol módban nincs dolgozat; a képernyő helyett a Kezdőlap nyílik (V13.174), a képernyő maga figyelmeztet
  api.setMode('english');
  expect(api.openExam('t04')).toBe(false);
  api.openExamScreen();
  expect(screen()).toBe('home');
  api.renderExamScreen();
  expect(text(body)).toBe('A dolgozatok a japán módhoz tartoznak. Válts japán módra a fejlécben.');
});
