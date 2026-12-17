// V13.178: a szövegértés félbehagyott próbálkozása az eszközön (js/reading/attempts.js; a terv G pontja és 4.3).
// Fejezetenként a válaszok sorrendje és az eddigi választás, a localStorage saját kulcsán, 7 napig; a felhőbe nem kerül
// (nem része az appData-nak). Olvasáskor minden mező ellenőrizve: a hibás, lejárt vagy ismeretlen fejezethez tartozó
// mentés törlődik, és új próbálkozás kezdődik. Befejezéskor és az Újra gombra törlődik; ha a tár nem írható, az állás
// a memóriában marad. A legutóbbi, a legjobb és az összesítés csak a befejezett próbálkozásból íródik, egyszer
// (a felhasználó 1. feltétele).
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const KEY = 'lexi_reading_attempts_v1';
const DAY = 24 * 60 * 60 * 1000;
const ID = 'n5-ame-no-hi', YAMA = 'n4-yama-no-ue-no-mise', PAN = 'n5-pan-no-mise';
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
let api, win, doc, t, qh, now;
const ja = () => win.appData.japanese;
const rec = id => ja().globalStats.reading?.texts?.[id];
const stored = () => JSON.parse(localStorage.getItem(KEY));
const store = all => localStorage.setItem(KEY, JSON.stringify(all));
const wrongOf = qi => api.quizRun().order[qi].find(oi => oi !== 0);
const isPerm = o => [...o].sort().join() === '0,1,2';
// Egy érvényes mentés az esős nap fejezetére (az első kérdés megválaszolva)
const valid = () => ({ v: 1, h: qh, o: [[0, 1, 2], [2, 0, 1], [1, 2, 0]], p: [0, null, null], t: now });

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  api.setMode('japanese');
  api.openAreaPicker();
  api.chooseArea('reading');
  t = await api.loadReadingText(ID);
  qh = api.textMeta(ID).ch[0].qh;
  now = Date.now();
});

beforeEach(() => {
  api.readingBack();
  for (const [id, c] of [[ID, 'c1'], [YAMA, 'c1'], [YAMA, 'c2'], [PAN, 'c1']]) api.clearAttempt(id, c);
  localStorage.removeItem(KEY);
  if (ja().globalStats.reading) ja().globalStats.reading.texts = {};
});

describe('V13.178: a félbehagyott próbálkozás mentése', () => {
  it('válaszonként mentődik a saját kulcsán; újranyitva ugyanott folytatódik, ugyanazzal a válaszsorrenddel', async () => {
    expect(api.ATTEMPTS_KEY).toBe(KEY);
    expect(api.ATTEMPT_MAX_AGE_MS).toBe(7 * DAY);
    await api.openReading(ID);
    const run = api.quizRun();
    expect(localStorage.getItem(KEY)).toBeNull(); // amíg nincs válasz, nincs mentés
    const w1 = wrongOf(1);
    api.answerReadingQuiz(1, w1);
    expect(stored()).toEqual({ [`${ID}/c1`]: { v: 1, h: qh, o: run.order, p: [null, w1, null], t: now } });
    // az eredmények közé nem kerül, és az appData-ban (a felhővel szinkronizált adatban) sincs nyoma
    expect(rec(ID).q).toBeUndefined();
    expect(JSON.stringify(win.appData)).not.toContain(KEY);
    api.readingBack();
    await api.openReading(ID);
    expect(api.quizRun()).toEqual({ ...run, picked: [null, w1, null] });
    expect(text(doc.querySelector('#rd-q-1 .rd-q-fb'))).toBe(`Nem jó. A helyes válasz: ${t.questions.c1[1].a[0]}`);
    expect(text(doc.getElementById('rd-quiz-result'))).toBe('');
    // újrarajzolás (nézetváltás) után is ugyanaz a próbálkozás
    api.setReadingScript('kana');
    expect(api.quizRun()).toEqual({ ...run, picked: [null, w1, null] });
    api.setReadingScript('kanji');
  });

  it('több fejezet: fejezetenként külön mentés; fejezetváltás után mindegyik a sajátjánál folytatódik', async () => {
    await api.openReading(YAMA);
    const c1 = api.quizRun();
    api.answerReadingQuiz(0, 0);
    api.readingChapter(1);
    const c2 = api.quizRun();
    expect(c2).toMatchObject({ c: 'c2', picked: [null, null] });
    api.answerReadingQuiz(1, wrongOf(1));
    const p2 = api.quizRun().picked;
    expect(Object.keys(stored()).sort()).toEqual([`${YAMA}/c1`, `${YAMA}/c2`]);
    api.readingChapter(-1);
    expect(api.quizRun()).toEqual({ ...c1, picked: [0, null] });
    api.readingChapter(1);
    expect(api.quizRun()).toEqual({ ...c2, picked: p2 });
  });

  it('befejezéskor egyszer számít, és a mentés törlődik; utána a válaszok nem számítanak újra', async () => {
    store({ [`${ID}/c1`]: valid() });
    await api.openReading(ID);
    expect(api.quizRun()).toMatchObject({ order: valid().o, picked: [0, null, null], saved: false });
    api.answerReadingQuiz(1, 1);
    expect(stored()[`${ID}/c1`].p).toEqual([0, 1, null]);
    expect(rec(ID).q).toBeUndefined();
    api.answerReadingQuiz(2, 0);
    const done = { c1: { l: { k: 2, n: 3, d: api.todayKey(), h: qh }, b: { k: 2, n: 3, d: api.todayKey(), h: qh }, a: { k: 2, n: 3 } } };
    expect(rec(ID).q).toEqual(done);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(api.quizRun().saved).toBe(true);
    for (const [qi, oi] of [[0, 1], [1, 0], [2, 2]]) api.answerReadingQuiz(qi, oi);
    expect(rec(ID).q).toEqual(done);
    expect(localStorage.getItem(KEY)).toBeNull();
    // újranyitva új próbálkozás kezdődik (a befejezett nem jön vissza)
    api.readingBack();
    await api.openReading(ID);
    expect(api.quizRun()).toMatchObject({ picked: [null, null, null], saved: false });
    expect(rec(ID).q).toEqual(done);
  });

  it('az Újra törli a mentést és új próbálkozást kezd; annak a válaszai már az új sorrenddel mentődnek', async () => {
    await api.openReading(ID);
    for (let i = 0; i < 3; i++) api.answerReadingQuiz(i, 0);
    api.restartReadingQuiz();
    expect(localStorage.getItem(KEY)).toBeNull();
    const run = api.quizRun();
    expect(run).toMatchObject({ picked: [null, null, null], saved: false });
    api.answerReadingQuiz(0, 0);
    expect(stored()[`${ID}/c1`]).toMatchObject({ o: run.order, p: [0, null, null] });
    // a félbehagyott próbálkozás Újrája is törli a mentést
    api.restartReadingQuiz();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(rec(ID).q.c1.a).toEqual({ k: 3, n: 3 });
  });

  it('a mentés nem írja a legutóbbi, a legjobb és az összesített eredményt (1. feltétel)', async () => {
    await api.openReading(ID);
    api.answerReadingQuiz(0, 0); api.answerReadingQuiz(1, wrongOf(1)); api.answerReadingQuiz(2, 0);
    api.restartReadingQuiz();
    for (let i = 0; i < 3; i++) api.answerReadingQuiz(i, 0);
    const q = JSON.stringify(rec(ID).q);
    const st = api.quizState(ID, 'c1');
    expect(st).toMatchObject({ l: { k: 3, n: 3 }, b: { k: 3, n: 3 }, a: { k: 5, n: 6 } });
    api.restartReadingQuiz();
    api.answerReadingQuiz(0, wrongOf(0));
    api.readingBack();
    expect(text(doc.querySelector(`[data-text="${ID}"] .rd-qtag`))).toBe('Kérdések 3/3');
    await api.openReading(ID);
    api.answerReadingQuiz(1, wrongOf(1));
    api.readingBack();
    await api.openReading(ID);
    expect(api.quizRun().picked.filter(p => p !== null)).toHaveLength(2);
    expect(JSON.stringify(rec(ID).q)).toBe(q);
    expect(api.quizState(ID, 'c1')).toEqual(st);
    expect(api.readingSummary().quiz).toEqual({ k: 5, n: 6 });
    // a gyengébb, befejezett próbálkozás: a legutóbbi 1/3, a legjobb marad, az összesítés egyszer nő
    api.answerReadingQuiz(2, 0);
    expect(api.quizState(ID, 'c1')).toMatchObject({ l: { k: 1, n: 3 }, b: { k: 3, n: 3 }, a: { k: 6, n: 9 } });
  });
});

describe('V13.178: a mentett állás ellenőrzése betöltéskor', () => {
  // Egy hibás mezőjű mentés: eldobja, új (érvényes, kevert) próbálkozás kezdődik, a mentés törlődik
  const bad = {
    'más kérdéssor kivonata': e => ({ ...e, h: 'masik' }),
    'hiányzó kivonat': ({ h, ...e }) => e,
    'más változat': e => ({ ...e, v: 2 }),
    'hiányzó változat': ({ v, ...e }) => e,
    'rövidebb sorrendlista': e => ({ ...e, o: e.o.slice(0, 2) }),
    'hosszabb választáslista': e => ({ ...e, p: [...e.p, null] }),
    'rövidebb választáslista': e => ({ ...e, p: e.p.slice(0, 2) }),
    'ismétlődő válasz a sorrendben': e => ({ ...e, o: [e.o[0], [0, 0, 1], e.o[2]] }),
    'hiányzó válasz a sorrendben': e => ({ ...e, o: [e.o[0], [0, 1], e.o[2]] }),
    'nem létező válasz a sorrendben': e => ({ ...e, o: [e.o[0], [0, 1, 3], e.o[2]] }),
    'nem egész szám a sorrendben': e => ({ ...e, o: [e.o[0], [0, 1, 1.5], e.o[2]] }),
    'szöveg a sorrendben': e => ({ ...e, o: [e.o[0], [0, '1', 2], e.o[2]] }),
    'a sorrend nem lista': e => ({ ...e, o: [e.o[0], '012', e.o[2]] }),
    'túl nagy választás': e => ({ ...e, p: [0, 3, null] }),
    'negatív választás': e => ({ ...e, p: [0, -1, null] }),
    'nem egész választás': e => ({ ...e, p: [0, 0.5, null] }),
    'szöveg választás': e => ({ ...e, p: ['0', null, null] }),
    'logikai választás': e => ({ ...e, p: [true, null, null] }),
    'minden kérdés megválaszolva (az már eredmény)': e => ({ ...e, p: [0, 1, 2] }),
    'lejárt (7 nap és 1 ms)': e => ({ ...e, t: now - 7 * DAY - 1 }),
    'jövőbeli időpont': e => ({ ...e, t: now + 1 }),
    'hiányzó időpont': ({ t: _, ...e }) => e,
    'szöveg időpont': e => ({ ...e, t: String(now) }),
    'a mentés szöveg': () => 'sérült',
    'a mentés lista': () => [],
    'a mentés null': () => null
  };
  for (const [name, fn] of Object.entries(bad)) {
    it(`eldobja: ${name}`, async () => {
      store({ [`${ID}/c1`]: fn(valid()) });
      await api.openReading(ID);
      const run = api.quizRun();
      expect(run).toMatchObject({ id: ID, c: 'c1', picked: [null, null, null], saved: false });
      expect(run.order.every(isPerm)).toBe(true);
      expect(localStorage.getItem(KEY)).toBeNull();
      expect(doc.querySelectorAll('#rd-quiz .rd-opt:disabled')).toHaveLength(0);
    });
  }

  for (const raw of ['{sérült', '[1,2]', '"szöveg"', 'null', '5']) {
    it(`eldobja a sérült tárat: ${raw}`, async () => {
      localStorage.setItem(KEY, raw);
      await api.openReading(ID);
      expect(api.quizRun().picked).toEqual([null, null, null]);
      expect(localStorage.getItem(KEY)).toBeNull();
      // a következő válasz rendben mentődik
      api.answerReadingQuiz(0, 0);
      expect(stored()[`${ID}/c1`].p).toEqual([0, null, null]);
    });
  }

  it('a határ: a pontosan 7 napos mentés még visszajön', async () => {
    store({ [`${ID}/c1`]: { ...valid(), t: now - 7 * DAY } });
    await api.openReading(ID);
    expect(api.quizRun()).toMatchObject({ order: valid().o, picked: [0, null, null] });
  });

  it('ismeretlen szöveg, fejezet és hibás kulcs törlődik; a többi szöveg érvényes mentése megmarad', async () => {
    const yama2 = { v: 1, h: api.textMeta(YAMA).ch[1].qh, o: [[1, 0, 2], [0, 2, 1]], p: [null, 2], t: now - DAY };
    store({
      [`${ID}/c1`]: valid(),
      [`${YAMA}/c2`]: yama2,
      [`${PAN}/c1`]: { ...valid(), h: api.textMeta(PAN).ch[0].qh }, // a hossza nem egyezik (a kenyérboltban 4 kérdés van)
      'nincs-ilyen/c1': valid(),
      [`${ID}/c9`]: valid(),
      [ID]: valid(),
      '/c1': valid(),
      ['__proto__']: valid()
    });
    expect(Object.keys(stored())).toHaveLength(8);
    await api.openReading(ID);
    expect(api.quizRun()).toMatchObject({ order: valid().o, picked: [0, null, null] });
    expect(stored()).toEqual({ [`${ID}/c1`]: valid(), [`${YAMA}/c2`]: yama2 });
    // a hegyi bolt 2. fejezete a saját megnyitásakor a teljes ellenőrzéssel jön vissza
    api.readingBack();
    await api.openReading(YAMA);
    api.readingChapter(1);
    expect(api.quizRun()).toMatchObject({ c: 'c2', order: yama2.o, picked: [null, 2] });
  });

  it('ismeretlen szöveg vagy kérdés nélküli fejezet állása nem mentődik', () => {
    api.saveAttempt({ id: 'nincs-ilyen' }, 'c1', [[0, 1, 2]], [0]);
    api.saveAttempt(t, 'c9', [[0, 1, 2]], [0]);
    api.saveAttempt(null, 'c1', [[0, 1, 2]], [0]);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(api.loadAttempt({ id: 'nincs-ilyen', questions: {} }, 'c1')).toBeNull();
  });
});

describe('V13.178: ha a tár nem írható vagy nem olvasható', () => {
  // A tár a mentés kulcsára hibát dob (jsdom Storage: a prototípuson; a teszt saját tára: a példányon), mint a round-runs
  // tesztjében; a többi kulcs (az app többi része) működik
  function failing(method) {
    const ls = win.localStorage;
    const own = Object.prototype.hasOwnProperty.call(ls, method);
    const target = own ? ls : Object.getPrototypeOf(ls);
    const orig = target[method];
    const impl = function (k, ...rest) { if (k === KEY) throw new Error('QuotaExceededError'); return orig.call(this, k, ...rest); };
    const spy = own ? null : vi.spyOn(target, method).mockImplementation(impl);
    if (own) ls[method] = impl;
    return () => { if (own) ls[method] = orig; else spy.mockRestore(); };
  }

  it('nem írható: az állás a memóriában marad, a tárban maradt régebbi állás nem jön vissza helyette', async () => {
    store({ [`${ID}/c1`]: valid() });
    await api.openReading(ID);
    const restore = failing('setItem');
    try {
      api.answerReadingQuiz(1, 2);
      // a régi (egy válaszos) állás törlődött a tárból, az új a memóriában van
      expect(localStorage.getItem(KEY)).toBeNull();
      api.readingBack();
      await api.openReading(ID);
      expect(api.quizRun()).toMatchObject({ order: valid().o, picked: [0, 2, null] });
    } finally { restore(); }
    // ha a tár újra írható, a befejezés egyszer számít, és a memóriából is törlődik
    api.answerReadingQuiz(2, 0);
    expect(rec(ID).q.c1.a).toEqual({ k: 2, n: 3 });
    api.readingBack();
    await api.openReading(ID);
    expect(api.quizRun().picked).toEqual([null, null, null]);
  });

  it('nem írható és nem is törölhető: a memóriabeli, újabb állás jön vissza, nem a tárban maradt régebbi', async () => {
    store({ [`${ID}/c1`]: valid() });
    await api.openReading(ID);
    const restoreSet = failing('setItem'), restoreRemove = failing('removeItem');
    try {
      api.answerReadingQuiz(1, 2);
      expect(stored()[`${ID}/c1`].p).toEqual([0, null, null]); // a régi állás a tárban maradt
      api.readingBack();
      await api.openReading(ID);
      expect(api.quizRun()).toMatchObject({ order: valid().o, picked: [0, 2, null] });
    } finally { restoreRemove(); restoreSet(); }
    // ha a tár újra írható, a következő válasz a teljes állást írja, és a memóriából törlődik
    api.answerReadingQuiz(2, 0);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(rec(ID).q.c1.a).toEqual({ k: 2, n: 3 });
  });

  it('nem olvasható: a kérdések rendben működnek, az állás a memóriában marad', async () => {
    const restoreGet = failing('getItem');
    const restoreSet = failing('setItem');
    try {
      await api.openReading(ID);
      expect(api.quizRun().picked).toEqual([null, null, null]);
      api.answerReadingQuiz(0, 0);
      const run = api.quizRun();
      api.readingBack();
      await api.openReading(ID);
      expect(api.quizRun()).toEqual(run);
    } finally { restoreSet(); restoreGet(); }
  });
});
