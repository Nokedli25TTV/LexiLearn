// V13.177: az olvasó jelölése és a kérdések eredménye a felhővel is szinkronizál (a valódi firebase-sync.js a teljes
// appal, memóriabeli Firestore-ral). A Megjelölöm a japán szókártya lessonFocus mezője (a módosult szavakkal utazik), a
// kérdések eredménye a japán statisztikában (globalStats.reading.texts[id].q). Egy másik eszköz változása az olvasóban
// is látszik: a szólap jelölése, a legutóbbi és a legjobb eredmény, a könyvtár sora.
// V13.178: a félbehagyott próbálkozás állása az eszközön marad (localStorage, js/reading/attempts.js): nem kerül fel a
// felhőbe, a letöltés nem írja felül, és befejezve az eredménye a megszokott módon szinkronizál.
import { expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';
import { createCloudStore } from '../js/app/cloud-store.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(check, ms = 9000) {
  for (let t = 0; t < ms; t += 25) { if (await check()) return; await wait(25); }
  throw new Error('Időtúllépés: ' + check);
}
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('az olvasó jelölése és a kérdések eredménye két irányban szinkronizál', async () => {
  const f = createFakeFirestore();
  globalThis.__fakeFirestore = f;
  const errors = [];
  vi.spyOn(console, 'error').mockImplementation((...a) => errors.push(a.join(' ')));

  const { api, win } = await bootApp();
  await until(() => win.appData.japanese.words.length > 0);
  const doc = win.document;
  const ja = () => win.appData.japanese;
  const ID = 'n5-ame-no-hi';
  const today = api.todayKey();
  const qh = api.textMeta(ID).ch[0].qh;
  const cloud = async () => (await createCloudStore({ ...f, uid: 'u1' }).load({ firstOnThisDevice: false })).snap;

  await import('../firebase-sync.js');
  await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
  await until(async () => (await win.localforage.getItem('lexi_cloudsync_meta'))?.cloudV2Uid === 'u1');

  // 1. Az olvasóban: 雨 megjelölve, a kérdésekre válaszolva (2 helyes)
  api.setMode('japanese');
  api.openAreaPicker();
  api.chooseArea('reading');
  await api.openReading(ID);
  api.openReadingWord('c1/p1', 4);
  api.toggleReadingWordFocus();
  api.closeReadingWord();
  const ame = ja().words.find(w => w.en === 'あめ');
  const densha = ja().words.find(w => w.en === 'でんしゃ');
  expect(ame.lessonFocus).toBe(true);
  api.answerReadingQuiz(0, api.quizRun().order[0].find(oi => oi !== 0));
  api.answerReadingQuiz(1, 0);
  api.answerReadingQuiz(2, 0);
  // 3 mp múlva feltöltés: a jelölés a szavakkal, az eredmény a japán statisztikával
  await until(async () => {
    const s = await cloud();
    return s.words.japanese.find(w => w.id === ame.id)?.lessonFocus === true && !!s.stats.japanese.globalStats.reading?.texts?.[ID]?.q;
  });
  const up = await cloud();
  expect(up.stats.japanese.globalStats.reading.texts[ID].q).toEqual({ c1: { l: { k: 2, n: 3, d: today, h: qh }, b: { k: 2, n: 3, d: today, h: qh }, a: { k: 2, n: 3 } } });

  // 2. Egy másik eszköz: 雨 levéve, 電車 megjelölve, és ott 3/3-ra válaszolt (összesen 5/6)
  const phone = createCloudStore({ ...f, uid: 'u1' });
  const { snap } = await phone.load({ firstOnThisDevice: false });
  snap.words.japanese = snap.words.japanese.map(w => (w.id === ame.id ? { ...w, lessonFocus: false } : w));
  snap.words.japanese.push({ id: densha.id, en: densha.en, source: densha.source, stats: densha.stats, bookmarked: false, lessonFocus: true });
  const r = snap.stats.japanese.globalStats.reading.texts[ID];
  r.q = { c1: { l: { k: 3, n: 3, d: today, h: qh }, b: { k: 3, n: 3, d: today, h: qh }, a: { k: 5, n: 6 } } };
  await phone.save({ ...snap, updatedAt: Date.now() + 1 });
  await until(() => ame.lessonFocus === false && densha.lessonFocus === true && ja().globalStats.reading?.texts?.[ID]?.q?.c1?.a?.k === 5);

  // 3. Az olvasóban látszik: a szólap jelölése, a kérdések sora, a könyvtár sora, a statisztika
  api.readingBack();
  expect(text(doc.querySelector(`[data-text="${ID}"] .rd-qtag`))).toBe('Kérdések 3/3');
  await api.openReading(ID);
  api.openReadingWord('c1/p1', 12); // 電車
  expect(doc.querySelector('#rd-word-body .rd-flag').getAttribute('aria-pressed')).toBe('true');
  api.openReadingWord('c1/p1', 4); // 雨
  expect(doc.querySelector('#rd-word-body .rd-flag').getAttribute('aria-pressed')).toBe('false');
  api.closeReadingWord();
  expect(text(doc.getElementById('rd-quiz-sub'))).toBe('3 kérdés · Legutóbb: 3/3');
  expect(api.readingSummary().quiz).toEqual({ k: 5, n: 6 });

  // 4. V13.178: a kenyérbolt kérdéseiből egy megválaszolva, a szöveg elhagyva. A megnyitás pozíciója feltöltődik, a
  // félbehagyott állás nem (az eszközön marad); egy másik eszköz változásának letöltése sem törli
  const PAN = 'n5-pan-no-mise', KEY = 'lexi_reading_attempts_v1';
  api.readingBack();
  await api.openReading(PAN);
  const half = api.quizRun();
  api.answerReadingQuiz(0, 0);
  api.readingBack();
  const local = localStorage.getItem(KEY);
  expect(JSON.parse(local)).toEqual({ [`${PAN}/c1`]: { v: 1, h: api.textMeta(PAN).ch[0].qh, o: half.order, p: [0, null, null, null], t: Date.now() } });
  await until(async () => !!(await cloud()).stats.japanese.globalStats.reading?.texts?.[PAN]);
  const mid = await cloud();
  expect(mid.stats.japanese.globalStats.reading.texts[PAN].q).toBeUndefined();
  expect(JSON.stringify(mid)).not.toContain(KEY);
  expect(JSON.stringify(mid)).not.toContain(JSON.stringify(half.order));
  const { snap: other } = await phone.load({ firstOnThisDevice: false });
  other.stats.japanese.globalStats.reading.texts[ID].q.c1.a = { k: 7, n: 9 };
  await phone.save({ ...other, updatedAt: Date.now() + 2 });
  await until(() => ja().globalStats.reading?.texts?.[ID]?.q?.c1?.a?.k === 7);
  expect(localStorage.getItem(KEY)).toBe(local);
  // újranyitva folytatódik; befejezve az eredmény egyszer íródik, feltöltődik, és a helyi állás törlődik
  await api.openReading(PAN);
  expect(api.quizRun()).toEqual({ ...half, picked: [0, null, null, null] });
  for (let i = 1; i < 4; i++) api.answerReadingQuiz(i, 0);
  expect(localStorage.getItem(KEY)).toBeNull();
  const qPan = { c1: { l: { k: 4, n: 4, d: today, h: api.textMeta(PAN).ch[0].qh }, b: { k: 4, n: 4, d: today, h: api.textMeta(PAN).ch[0].qh }, a: { k: 4, n: 4 } } };
  expect(ja().globalStats.reading.texts[PAN].q).toEqual(qPan);
  await until(async () => !!(await cloud()).stats.japanese.globalStats.reading?.texts?.[PAN]?.q);
  expect((await cloud()).stats.japanese.globalStats.reading.texts[PAN].q).toEqual(qPan);

  expect(errors).toEqual([]);
});
