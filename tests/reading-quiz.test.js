// V13.177: szövegértési kérdések a fejezet végén. Három válasz, próbálkozásonként keverve; válasz után visszajelzés és
// Megnézem a szövegben (a válasz bekezdéséhez ugrik, a tartományt kiemeli). A befejezett próbálkozás mentődik a japán
// statisztikába (globalStats.reading.texts[id].q[fejezet]): legutóbbi (l), legjobb (b), összesítés (a: minden befejezett
// próbálkozás). A félbehagyott nem számít. A könyvtár sora a legutóbbit mutatja, a Statisztika az összesítést. A mentett
// eredményt olvasáskor ellenőrizzük (a kérdéssor kivonata és kérdésszáma, a nap, a számok); a pozíció és az Elolvastam
// mentése a kérdések eredményét és az ismeretlen mezőket megőrzi.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Olvasmányok: szövegértési kérdések, legutóbbi, legjobb, összesítés, könyvtár, statisztika, ellenőrzött mentés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const $ = id => doc.getElementById(id);
  const ja = () => win.appData.japanese;
  const today = api.todayKey();
  const ID = 'n5-ame-no-hi';
  const rec = () => ja().globalStats.reading.texts[ID];

  api.setMode('japanese');
  api.openAreaPicker();
  api.chooseArea('reading');
  await api.openReading(ID);
  const t = await api.loadReadingText(ID);
  const qh = api.textMeta(ID).ch[0].qh;
  expect(api.textMeta(ID).ch[0].q).toBe(3);

  // A kérdések a fejezet végén: a szómagyarázat után, a lapozás előtt
  const quiz = $('rd-quiz');
  const order = [...$('reader-root').children].map(el => el.classList[0]);
  expect(order.indexOf('rd-quiz')).toBeGreaterThan(order.indexOf('rd-gloss'));
  expect(order.indexOf('rd-quiz')).toBeLessThan(order.indexOf('rd-nav'));
  expect(text(quiz.querySelector('.rd-quiz-title'))).toBe('Szövegértés');
  expect(text($('rd-quiz-sub'))).toBe('3 kérdés');
  const qs = () => [...doc.querySelectorAll('#rd-quiz .rd-q')];
  expect(qs().map(q => text(q.querySelector('.rd-q-text')))).toEqual([
    'Hol várta Maria a vonatot?', 'Miért tudott Maria esernyőt adni a gyereknek?', 'Amikor Maria már a vonaton volt, esett-e még, és milyen kedve volt?'
  ]);
  // három válasz kérdésenként, a próbálkozás keverésének sorrendjében
  const run = api.quizRun();
  expect(run).toMatchObject({ id: ID, c: 'c1', picked: [null, null, null], saved: false });
  expect(run.order.every(o => [...o].sort().join() === '0,1,2')).toBe(true);
  qs().forEach((q, qi) => expect([...q.querySelectorAll('.rd-opt')].map(b => b.textContent)).toEqual(run.order[qi].map(oi => t.questions.c1[qi].a[oi])));
  expect(qs()[0].querySelector('.rd-opts').getAttribute('aria-labelledby')).toBe('rd-q-text-0');
  expect(text($('rd-quiz-result'))).toBe('');
  const wrongOf = qi => api.quizRun().order[qi].find(oi => oi !== 0);

  // Rossz válasz: a választott piros, a helyes zöld, a harmadik halvány, mind letiltva; visszajelzés és ugrás a szöveghez
  const w0 = wrongOf(0);
  api.answerReadingQuiz(0, w0);
  const q0 = () => $('rd-q-0');
  expect(q0().querySelector('.rd-opt.is-wrong').textContent).toBe(t.questions.c1[0].a[w0]);
  expect(q0().querySelector('.rd-opt.is-correct').textContent).toBe('Az állomáson.');
  expect(q0().querySelectorAll('.rd-opt.is-dim')).toHaveLength(1);
  expect([...q0().querySelectorAll('.rd-opt')].every(b => b.disabled)).toBe(true);
  expect(text(q0().querySelector('.rd-q-fb'))).toBe('Nem jó. A helyes válasz: Az állomáson.');
  expect(doc.activeElement).toBe(q0().querySelector('.rd-q-fb'));
  expect(q0().querySelector('.rd-q-ref').getAttribute('onclick')).toBe('readingJump("c1", "p1", "p1")');
  expect(text(q0().querySelector('.rd-q-ref'))).toBe('Megnézem a szövegben');
  // ugyanarra a kérdésre a második válasz és a hibás indexek nem számítanak
  api.answerReadingQuiz(0, 0);
  for (const [qi, oi] of [[5, 0], [-1, 0], [1, 3], [1, -1], [1, 'x'], [1, 1.5], ['x', 0]]) api.answerReadingQuiz(qi, oi);
  expect(api.quizRun().picked).toEqual([w0, null, null]);
  // félbehagyva még nincs mentett eredmény
  expect(rec().q).toBeUndefined();
  expect(text($('rd-quiz-result'))).toBe('');

  // A többi helyes: a próbálkozás befejezve, egyszer mentve; a szöveg nem lesz Elolvasva tőle
  api.answerReadingQuiz(1, 0);
  expect(text($('rd-q-1').querySelector('.rd-q-fb'))).toBe('Helyes.');
  expect($('rd-q-1').classList.contains('is-right')).toBe(true);
  api.answerReadingQuiz(2, 0);
  expect(rec().q).toEqual({ c1: { l: { k: 2, n: 3, d: today, h: qh }, b: { k: 2, n: 3, d: today, h: qh }, a: { k: 2, n: 3 } } });
  expect(rec().s).toBe('progress');
  expect(api.quizRun().saved).toBe(true);
  expect(text($('rd-quiz-result'))).toBe('2 / 3 helyes válasz Újra');
  expect($('rd-quiz-result').getAttribute('role')).toBe('status');
  expect(text($('rd-quiz-sub'))).toBe('3 kérdés · Legutóbb: 2/3');
  expect(api.quizState(ID, 'c1')).toEqual({ l: { k: 2, n: 3, d: today }, b: { k: 2, n: 3, d: today }, a: { k: 2, n: 3 } });

  // Újra, mind helyes: legutóbbi és legjobb 3/3, az összesítés minden próbálkozást számol
  api.restartReadingQuiz();
  expect(api.quizRun().picked).toEqual([null, null, null]);
  expect(text($('rd-quiz-result'))).toBe('');
  expect(doc.activeElement).toBe(doc.querySelector('#rd-q-0 .rd-opt'));
  for (let i = 0; i < 3; i++) api.answerReadingQuiz(i, 0);
  expect(rec().q.c1).toEqual({ l: { k: 3, n: 3, d: today, h: qh }, b: { k: 3, n: 3, d: today, h: qh }, a: { k: 5, n: 6 } });
  expect(text($('rd-quiz-sub'))).toBe('3 kérdés · Legutóbb: 3/3');

  // Újra, gyengébben: a legjobb marad, az összesítés nő
  api.restartReadingQuiz();
  api.answerReadingQuiz(0, wrongOf(0));
  api.answerReadingQuiz(1, wrongOf(1));
  api.answerReadingQuiz(2, 0);
  expect(rec().q.c1).toEqual({ l: { k: 1, n: 3, d: today, h: qh }, b: { k: 3, n: 3, d: today, h: qh }, a: { k: 6, n: 9 } });
  expect(text($('rd-quiz-sub'))).toBe('3 kérdés · Legutóbb: 1/3 · Legjobb: 3/3');
  expect(text($('rd-quiz-result'))).toBe('1 / 3 helyes válasz A legjobb eredményed: 3 / 3 Újra');

  // Megnézem a szövegben: a tartomány bekezdései kiemelve, a fókusz az elsőn; hibás ugrás nem csinál semmit
  const flashed = () => [...doc.querySelectorAll('#reader-root .rd-para.is-flash')].map(e => e.id);
  api.readingJump('c1', 'p4', 'p6');
  expect(flashed()).toEqual(['rd-c1-p4', 'rd-c1-p5', 'rd-c1-p6']);
  expect(doc.activeElement.id).toBe('rd-c1-p4');
  api.readingJump('c1', 'p5', 'p2'); // fordított tartomány: csak a kezdő bekezdés
  expect(flashed()).toEqual(['rd-c1-p5']);
  for (const args of [['c1', 'p99'], ['c9', 'p1'], [null, null], ['c1', '__proto__']]) api.readingJump(...args);
  expect(flashed()).toEqual(['rd-c1-p5']);

  // Félbehagyott próbálkozás (V13.178, a terv 4.3 pontja; a V13.177-ben újranyitva új próbálkozás kezdődött): elmenve
  // nem számít, az eszközön marad (a localStorage saját kulcsán, nem az appData-ban), és újranyitva ugyanott
  // folytatódik, ugyanazzal a válaszsorrenddel. A legutóbbi, a legjobb és az összesítés érintetlen (a felhasználó
  // 1. feltétele); a befejezés egyszeri mentését a tests/reading-attempts.test.js ellenőrzi.
  api.restartReadingQuiz();
  api.answerReadingQuiz(0, 0);
  const half = api.quizRun();
  const qDone = JSON.stringify(rec().q);
  api.readingBack();
  expect(api.quizRun()).toBeNull();
  expect(rec().q.c1.a).toEqual({ k: 6, n: 9 });
  expect(JSON.stringify(rec().q)).toBe(qDone);
  const stored = () => JSON.parse(localStorage.getItem(api.ATTEMPTS_KEY));
  expect(stored()).toEqual({ [`${ID}/c1`]: { v: 1, h: qh, o: half.order, p: [0, null, null], t: Date.now() } });
  // A könyvtár sora a legutóbbi eredményt mutatja
  expect(text(doc.querySelector(`[data-text="${ID}"] .rd-qtag`))).toBe('Kérdések 1/3');
  expect(doc.querySelector('[data-text="n5-pan-no-mise"] .rd-qtag')).toBeNull();
  await api.openReading(ID);
  expect(api.quizRun()).toEqual(half);
  // a megválaszolt kérdés megválaszolva (letiltva, visszajelzéssel), a többi nyitott; a válaszok a mentett sorrendben
  expect(text($('rd-q-0').querySelector('.rd-q-fb'))).toBe('Helyes.');
  expect([...$('rd-q-0').querySelectorAll('.rd-opt')].every(b => b.disabled)).toBe(true);
  expect([...doc.querySelectorAll('#rd-q-1 .rd-opt, #rd-q-2 .rd-opt')].some(b => b.disabled)).toBe(false);
  qs().forEach((q, qi) => expect([...q.querySelectorAll('.rd-opt')].map(b => b.textContent)).toEqual(half.order[qi].map(oi => t.questions.c1[qi].a[oi])));
  expect(text($('rd-quiz-sub'))).toBe('3 kérdés · Legutóbb: 1/3 · Legjobb: 3/3');
  expect(text($('rd-quiz-result'))).toBe('');
  expect(JSON.stringify(rec().q)).toBe(qDone);
  api.readingBack();
  // Hibás mentés (itt: más kérdéssor kivonata) nem jön vissza: új próbálkozás kezdődik, a mentés törlődik
  localStorage.setItem(api.ATTEMPTS_KEY, JSON.stringify({ [`${ID}/c1`]: { ...stored()[`${ID}/c1`], h: 'masik' } }));
  await api.openReading(ID);
  expect(api.quizRun()).toMatchObject({ picked: [null, null, null], saved: false });
  expect(localStorage.getItem(api.ATTEMPTS_KEY)).toBeNull();
  expect(JSON.stringify(rec().q)).toBe(qDone);
  api.readingBack();

  // Több fejezet: fejezetenként külön kérdések; a könyvtár sora csak akkor mutat eredményt, ha mindegyikre van
  await api.openReading('n4-yama-no-ue-no-mise');
  expect(api.quizRun()).toMatchObject({ c: 'c1', picked: [null, null] });
  api.answerReadingQuiz(0, 0); api.answerReadingQuiz(1, 0);
  api.readingChapter(1);
  expect(api.quizRun()).toMatchObject({ c: 'c2', picked: [null, null] });
  api.answerReadingQuiz(0, 0); api.answerReadingQuiz(1, wrongOf(1));
  api.readingBack();
  expect(doc.querySelector('[data-text="n4-yama-no-ue-no-mise"] .rd-qtag')).toBeNull();
  expect(api.quizLatest('n4-yama-no-ue-no-mise')).toBeNull();
  await api.openReading('n4-yama-no-ue-no-mise'); // a 2. fejezetnél folytatódik
  api.readingChapter(1);
  api.answerReadingQuiz(0, 0); api.answerReadingQuiz(1, 0);
  // Az Elolvastam a kérdésektől független
  api.finishReading();
  expect(ja().globalStats.reading.texts['n4-yama-no-ue-no-mise']).toMatchObject({ s: 'done', q: { c1: { a: { k: 2, n: 2 } }, c2: { a: { k: 1, n: 2 } }, c3: { a: { k: 2, n: 2 } } } });
  expect(api.quizLatest('n4-yama-no-ue-no-mise')).toEqual({ k: 5, n: 6 });
  expect(text(doc.querySelector('[data-text="n4-yama-no-ue-no-mise"] .rd-qtag'))).toBe('Kérdések 5/6');

  // Statisztika: minden befejezett próbálkozás összesen (6/9 + 5/6)
  expect(api.readingSummary().quiz).toEqual({ k: 11, n: 15 });
  api.showScreen('stats');
  const st = doc.querySelector('#reading-stats .rd-quiz-stat');
  expect(text(st.querySelector('.detail-title'))).toBe('Szövegértés');
  expect(st.querySelector('.perf-name').firstChild.textContent).toBe('Helyes válasz');
  expect(text(st.querySelector('.perf-name small'))).toBe('11 / 15 kérdés');
  expect(text(st.querySelector('.perf-pct'))).toBe('73%');
  expect(text(st.querySelector('.lt-note'))).toBe('Minden befejezett próbálkozás beleszámít, az újrapróbált fejezeteké is.');
  api.showScreen('home');

  // A pozíció és az Elolvastam mentése a kérdések eredményét és az ismeretlen mezőket megőrzi
  rec().x = 'jövőbeli mező';
  const qBefore = JSON.stringify(rec().q);
  api.savePosition(ID, 'c1', 'p3');
  expect(rec()).toMatchObject({ p: 'p3', x: 'jövőbeli mező' });
  expect(JSON.stringify(rec().q)).toBe(qBefore);
  api.markDone(ID);
  expect(rec()).toMatchObject({ s: 'done', x: 'jövőbeli mező' });
  expect(JSON.stringify(rec().q)).toBe(qBefore);

  // Ellenőrzött mentett eredmény: hibás szám, kérdésszám, kivonat, nap, típus esetén nem számít
  const good = { k: 2, n: 3, d: '2026-09-01', h: qh };
  const setQ = q => { rec().q = q; };
  for (const bad of [
    { c1: { l: { ...good, k: 4 }, b: { ...good, h: 'masik' }, a: { k: 5, n: 2 } } },
    { c1: { l: { ...good, n: 4 }, b: { ...good, d: 'tegnap' }, a: { k: -1, n: 3 } } },
    { c1: { l: { ...good, k: 1.5 }, b: { ...good, k: '2' }, a: { k: 1, n: '3' } } },
    { c1: { l: [], b: null, a: [] } },
    { c1: 'sérült' },
    [1, 2],
    'sérült'
  ]) {
    setQ(bad);
    expect(api.quizState(ID, 'c1'), JSON.stringify(bad)).toEqual({});
  }
  setQ({ c1: { l: good, b: good, a: { k: 2, n: 3 }, x: 'ismeretlen' } });
  expect(api.quizState(ID, 'c1')).toEqual({ l: { k: 2, n: 3, d: '2026-09-01' }, b: { k: 2, n: 3, d: '2026-09-01' }, a: { k: 2, n: 3 } });
  expect(api.quizState(ID, 'c2')).toBeNull(); // nincs ilyen fejezet
  expect(api.quizState('nincs-ilyen', 'c1')).toBeNull();
  expect(api.quizState('n5-pan-no-mise', 'c1')).toEqual({}); // van kérdése, még nincs eredménye
  // a kérdéssor megváltozott (más kivonat): a legutóbbi és a legjobb nem számít, az összesítés marad
  setQ({ c1: { l: { ...good, h: 'regi' }, b: { ...good, h: 'regi' }, a: { k: 7, n: 9 } } });
  expect(api.quizState(ID, 'c1')).toEqual({ a: { k: 7, n: 9 } });
  expect(api.quizLatest(ID)).toBeNull();
  // hibás eredmény nem menthető, az adat nem változik
  const before = JSON.stringify(rec());
  for (const k of [4, -1, 1.5, '2', null, undefined, NaN]) expect(api.recordQuiz(ID, 'c1', k)).toBeNull();
  expect(api.recordQuiz(ID, 'c9', 1)).toBeNull();
  expect(api.recordQuiz('nincs-ilyen', 'c1', 1)).toBeNull();
  expect(JSON.stringify(rec())).toBe(before);
  // a régi kérdéssor legjobbja helyére az új próbálkozás lép; a hibás összesítés újraindul
  setQ({ c1: { b: { ...good, k: 3, h: 'regi' }, a: 'sérült' } });
  expect(api.recordQuiz(ID, 'c1', 1)).toEqual({ l: { k: 1, n: 3, d: today }, b: { k: 1, n: 3, d: today }, a: { k: 1, n: 3 } });
  // a sérült q mező helyére érvényes kerül, a többi fejezeté megmarad
  setQ({ c7: { a: { k: 1, n: 1 } } });
  api.recordQuiz(ID, 'c1', 3);
  expect(rec().q).toEqual({ c7: { a: { k: 1, n: 1 } }, c1: { l: { k: 3, n: 3, d: today, h: qh }, b: { k: 3, n: 3, d: today, h: qh }, a: { k: 3, n: 3 } } });
  // az összesítés csak az ismert fejezetek érvényes számait adja össze
  expect(api.readingSummary().quiz).toEqual({ k: 8, n: 9 }); // 3/3 + a hegyi bolt 5/6
});
