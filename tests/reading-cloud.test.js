// V13.177: az olvasó jelölése és a kérdések eredménye a felhővel is szinkronizál (a valódi firebase-sync.js a teljes
// appal, memóriabeli Firestore-ral). A Megjelölöm a japán szókártya lessonFocus mezője (a módosult szavakkal utazik), a
// kérdések eredménye a japán statisztikában (globalStats.reading.texts[id].q). Egy másik eszköz változása az olvasóban
// is látszik: a szólap jelölése, a legutóbbi és a legjobb eredmény, a könyvtár sora.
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

  expect(errors).toEqual([]);
});
