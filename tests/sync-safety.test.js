// V13.178: a friss értékelés nem veszhet el. Az audit által talált öt eset (gyors bezárás, offline használat, két
// eszköz, lassú feltöltés, két ablak) a teljes appal és a valódi firebase-sync.js-szel, memóriabeli Firestore-ral.
// A régi kódon mind elbukott: a megnyitáskor és a másik eszköz mentésekor a felhő állapota felülírta a frissebb helyit.
// Az „újranyitás” a bejelentkezés utáni betöltő út (ezt futtatja az app minden indításkor); a lemezen lévő és a futó
// állapot közben azonos. A valódi bezárás, az offline mód és a két ablak böngészőben: tools/browser-check.mjs, 3b3.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';
import { bucketOf, createCloudStore, splitSnapshot, hashParts, MANIFEST_ID } from '../js/app/cloud-store.js';

const TODAY = '2026-09-29';
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (check, ms = 9000) => { for (let t = 0; t < ms; t += 25) { if (await check()) return true; await wait(25); } return false; };
const PUSH = 3700; // a 3 mp-es késleltetett feltöltés és egy kis ráhagyás

let f, api, win, ja, w, sameBucket, other, clockShift = 0;
const card = due => ({ due, s: 15, d: 5, last: '2026-09-14', reps: 3, lapses: 0 });
const reset = x => { x.stats = { streak: 5, totalCorrect: 6, totalWrong: 0, lastAttempt: 1790000000000, learnedAt: '2026-08-01', srs: card(TODAY) }; x.bookmarked = false; };
const disk = async x => (await win.localforage.getItem('lexi_words')).japanese.find(v => v.id === x.id);
const diskDue = async x => (await disk(x)).stats.srs.due;
const device = () => createCloudStore({ ...f, uid: 'u1' });
const cloudSnap = async () => (await device().load({ firstOnThisDevice: false })).snap;
const inCloud = (snap, x) => snap.words.japanese.find(v => v.id === x.id);
const cloudDue = async x => inCloud(await cloudSnap(), x)?.stats.srs.due;
const save = async () => { await win.saveWords(); await win.saveStats(); };
const reopen = async () => { await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' }); await wait(700); };
const push = () => win.LexiFirebase.forcePush(); // a 3 mp kivárása helyett (a késleltetett feltöltést az első tesztek nézik)
const later = () => Date.now() + (clockShift += 10);
const day = () => ja.globalStats.daily?.[TODAY] || {};

// Valódi ismétlés a felületen: az esedékes kártya felfordítva és értékelve
async function review(x, rating = 3) {
  const due = [w, sameBucket, other].filter(y => y !== x).map(y => [y, y.stats.srs.due]);
  due.forEach(([y]) => { y.stats.srs.due = '2027-01-01'; });
  win.startReviewSession();
  due.forEach(([y, d]) => { y.stats.srs.due = d; });
  expect(ja.practice.queue).toEqual([x.id]);
  win.flipReviewCard();
  win.rateReview(rating);
  await until(() => x.stats.srs.last === TODAY, 2000);
  await wait(30);
}

beforeAll(async () => {
  f = createFakeFirestore();
  globalThis.__fakeFirestore = f;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  ({ api, win } = await bootApp());
  await until(() => win.appData.japanese.words.length > 0);
  api.setMode('japanese');
  ja = win.appData.japanese;
  w = ja.words[0];
  sameBucket = ja.words.find((x, i) => i > 0 && bucketOf(x.id) === bucketOf(w.id));
  other = ja.words.find((x, i) => i > 0 && bucketOf(x.id) !== bucketOf(w.id));
  await import('../firebase-sync.js');
}, 60000);

// Kiindulás: mindhárom szó ma esedékes, a helyi és a felhő állapot egyezik
beforeEach(async () => {
  f.net.offline = false;
  f.net.gate = null;
  f.docs.clear();
  await win.localforage.removeItem('lexi_cloudsync_base');
  [w, sameBucket, other].forEach(reset);
  ja.globalStats.reviewStyle = 'self';
  ja.globalStats.reverseSeeded = { day: TODAY, n: 99 };
  ja.globalStats.daily = { '2026-09-28': { a: 12, c: 10, k: 0, g: 0, s: 300, r: 8, rp: 7 } };
  ja.globalStats.studyDays = { '2026-09-28': true };
  ja.globalStats.sessionHistory = [{ date: '2026. 09. 28. 10:00:00', type: 'classic', correct: 9, total: 10 }];
  await save();
  await reopen();
  await push();
  expect(await cloudDue(w)).toBe(TODAY);
}, 30000);

describe('a friss helyi értékelés megmarad', () => {
  it('gyors bezárás: a feltöltés előtt újranyitva az értékelés, a napi statisztika és az előzmény is megvan, majd feltöltődik', async () => {
    await review(w);
    const due = w.stats.srs.due;
    expect(due > TODAY).toBe(true);
    expect(await diskDue(w)).toBe(due);
    expect(await cloudDue(w)).toBe(TODAY); // még nem ment fel
    await reopen();
    expect(w.stats.srs).toMatchObject({ due, last: TODAY, reps: 4 });
    expect(await diskDue(w)).toBe(due);
    expect(day()).toMatchObject({ r: 1, rp: 1 });
    expect(ja.globalStats.studyDays).toEqual({ '2026-09-28': true, [TODAY]: true });
    expect(ja.globalStats.daily['2026-09-28']).toMatchObject({ a: 12, r: 8 });
    expect(ja.globalStats.sessionHistory).toHaveLength(1);
    await wait(PUSH);
    expect(await cloudDue(w)).toBe(due);
    expect((await cloudSnap()).stats.japanese.globalStats.daily[TODAY].r).toBe(1);
  }, 30000);

  it('offline ismétlés: a következő online megnyitás nem írja vissza, és pontosan egyszer számolja', async () => {
    f.setOffline(true);
    await review(w, 3);
    await review(other, 4);
    const due = [w.stats.srs.due, other.stats.srs.due];
    await wait(PUSH);
    f.net.offline = false;
    await reopen();
    expect([w.stats.srs.due, other.stats.srs.due]).toEqual(due);
    expect(day().r).toBe(2);
    await wait(PUSH);
    expect([await cloudDue(w), await cloudDue(other)]).toEqual(due);
    await reopen();
    await reopen();
    expect(day().r).toBe(2);
    expect([w.stats.srs.due, other.stats.srs.due]).toEqual(due);
  }, 40000);

  it('offline ismétlés, majd visszatér a hálózat: újranyitás nélkül, magától feltöltődik', async () => {
    f.setOffline(true);
    await review(w);
    await wait(PUSH);
    f.setOffline(false);
    win.dispatchEvent(new win.Event('online'));
    expect(await until(async () => await cloudDue(w) === w.stats.srs.due, 5000)).toBe(true);
    expect(w.stats.srs.last).toBe(TODAY);
  }, 30000);

  it('a másik eszköz másik szót ment, mielőtt a mi értékelésünk felment: mindkettő megmarad', async () => {
    const phone = device();
    const { snap } = await phone.load({ firstOnThisDevice: false });
    inCloud(snap, other).stats.srs = { ...card('2026-11-11'), last: TODAY, reps: 4 };
    await review(w);
    const due = w.stats.srs.due;
    await phone.save({ ...snap, updatedAt: later() });
    expect(await until(() => other.stats.srs.due === '2026-11-11')).toBe(true);
    expect(w.stats.srs.due).toBe(due);
    await push();
    expect([await cloudDue(w), await cloudDue(other)]).toEqual([due, '2026-11-11']);
  }, 30000);

  it('lassú feltöltés közben adott értékelés: a feltöltés végén magától felmegy', async () => {
    let open;
    f.net.gate = new Promise(r => { open = r; });
    await review(other);
    await wait(3300);
    await review(w);
    await wait(3300);
    f.net.gate = null;
    open();
    await wait(4200);
    expect([await cloudDue(other), await cloudDue(w)]).toEqual([other.stats.srs.due, w.stats.srs.due]);
    expect(day().r).toBe(2);
  }, 30000);

  it('elavult, régi verziójú eszköz vakon ír azonos részbe: a frissebb értékelés és a napi napló nem íródik vissza', async () => {
    const stale = await cloudSnap(); // ezt látta utoljára
    await review(w);
    const due = w.stats.srs.due;
    await push();
    expect(await cloudDue(w)).toBe(due);
    inCloud(stale, sameBucket).stats.srs = { ...card('2026-12-12'), last: TODAY, reps: 4 };
    // V13.177 és korábbi: a részek és a manifest felülírása, a felhő mostani állapotának megnézése nélkül
    const parts = splitSnapshot(stale), batch = f.fs.writeBatch({});
    Object.entries(parts).forEach(([id, p]) => batch.set(`users/u1/data/${id}`, p));
    batch.set(`users/u1/data/${MANIFEST_ID}`, { version: 2, updatedAt: later(), parts: hashParts(parts) });
    await batch.commit();
    expect(await until(() => sameBucket.stats.srs.due === '2026-12-12')).toBe(true);
    expect(w.stats.srs.due).toBe(due);
    expect(day().r).toBe(1);
    await push();
    expect([await cloudDue(w), await cloudDue(sameBucket)]).toEqual([due, '2026-12-12']);
  }, 30000);

  it('két eszköz ugyanazon a napon: a napi számlálók összeadódnak, szavanként a frissebb ismétlés marad', async () => {
    const phone = device();
    const { snap } = await phone.load({ firstOnThisDevice: false });
    const gs = snap.stats.japanese.globalStats;
    gs.daily[TODAY] = { a: 0, c: 0, k: 2, g: 0, s: 40, r: 2, rp: 2 };
    gs.studyDays[TODAY] = true;
    gs.sessionHistory.push({ date: '2026. 09. 29. 08:00:00', type: 'classic', correct: 5, total: 5 });
    inCloud(snap, other).stats.srs = { ...card('2026-12-24'), last: TODAY, reps: 4 };
    inCloud(snap, w).stats.srs = { ...card('2026-10-10'), last: '2026-09-28', reps: 4 }; // tegnap; nálunk ma lett értékelve
    f.setOffline(true);
    await review(w);
    const due = w.stats.srs.due;
    await wait(200);
    f.net.offline = false;
    await phone.save({ ...snap, updatedAt: later() });
    await reopen();
    expect(w.stats.srs).toMatchObject({ due, last: TODAY });
    expect(other.stats.srs.due).toBe('2026-12-24');
    expect(day()).toMatchObject({ r: 3, rp: 3, k: 3 });
    expect(ja.globalStats.sessionHistory).toHaveLength(2);
    await push();
    await reopen();
    expect(day()).toMatchObject({ r: 3, rp: 3, k: 3 });
    expect((await cloudSnap()).stats.japanese.globalStats.daily[TODAY]).toMatchObject({ r: 3 });
  }, 40000);

  it('a másik eszköz frissebb értékelését továbbra is átveszi', async () => {
    const phone = device();
    const { snap } = await phone.load({ firstOnThisDevice: false });
    inCloud(snap, w).stats.srs = { ...card('2026-12-01'), last: TODAY, reps: 4 };
    inCloud(snap, w).bookmarked = true;
    snap.stats.japanese.globalStats.dailyGoal = 17;
    await phone.save({ ...snap, updatedAt: later() });
    expect(await until(() => w.stats.srs.due === '2026-12-01' && w.bookmarked && ja.globalStats.dailyGoal === 17)).toBe(true);
    await reopen();
    expect(w.stats.srs.due).toBe('2026-12-01');
  }, 30000);
});

describe('félbeszakadt és első szinkron', () => {
  it('a mentés beért, de a válasz már nem (bezárás közben), utána másik eszköz is írt: semmi sem számolódik kétszer', async () => {
    const real = f.fs.runTransaction;
    f.fs.runTransaction = async (...a) => { await real(...a); throw new Error('megszakadt a kapcsolat'); };
    await review(w);
    const due = w.stats.srs.due;
    expect(await until(async () => await cloudDue(w) === due, 5000)).toBe(true);
    f.fs.runTransaction = real;
    const phone = device();
    const { snap } = await phone.load({ firstOnThisDevice: false });
    snap.stats.japanese.globalStats.daily[TODAY].r += 1;
    inCloud(snap, other).stats.srs = { ...card('2026-12-24'), last: TODAY, reps: 4 };
    await phone.save({ ...snap, updatedAt: later() });
    await reopen();
    expect(day().r).toBe(2);
    expect([w.stats.srs.due, other.stats.srs.due]).toEqual([due, '2026-12-24']);
    await push();
    expect((await cloudSnap()).stats.japanese.globalStats.daily[TODAY].r).toBe(2);
  }, 30000);

  it('a V13.177-ről frissülő eszköz első szinkronja (nincs még közös alap): a fel nem ment helyi értékelés megmarad', async () => {
    f.setOffline(true);
    await review(w);
    const due = w.stats.srs.due;
    await wait(200);
    await win.localforage.removeItem('lexi_cloudsync_base');
    f.net.offline = false;
    await reopen();
    expect(w.stats.srs.due).toBe(due);
    expect(day().r).toBe(1);
    expect(ja.globalStats.sessionHistory).toHaveLength(1);
    await push();
    expect(await cloudDue(w)).toBe(due);
  }, 30000);

  it('másik fiókba lépve ez az ablak semmit sem tölt fel az új fiók nevében, és újratöltődik a másik fiók tárával', async () => {
    await review(w);
    const due = w.stats.srs.due, reload = vi.spyOn(api._accountsPage, 'reload').mockImplementation(() => {});
    await globalThis.__fakeAuth.emit({ uid: 'u2', email: 'masik@example.com' });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(await win.localforage.getItem('lexi_profiles')).toMatchObject({ active: 'u.u2', owner: 'u1', accounts: ['u2'] });
    await save(); // az újratöltésig még mentett haladás is az első fióké marad
    await wait(PUSH);
    expect([...f.docs.keys()].filter(k => k.startsWith('users/u2/'))).toEqual([]);
    expect(await win.localforage.getItem('lexi_words@u.u2')).toBeNull();
    expect(await diskDue(w)).toBe(due);
    await reopen(); // vissza az első fiókba: ugyanez a tár, újratöltés nélkül
    expect(reload).toHaveBeenCalledTimes(1);
    await wait(PUSH);
    expect(await cloudDue(w)).toBe(due);
    expect(day()).toMatchObject({ r: 1 });
    reload.mockRestore();
  }, 30000);

  it('ha a fiókváltás feljegyzése nem sikerül, a másik fiókkal nincs szinkron, és az első fiók haladása sértetlen', async () => {
    const real = win.localforage.setItem, reload = vi.spyOn(api._accountsPage, 'reload').mockImplementation(() => {});
    await review(w);
    const due = w.stats.srs.due;
    win.localforage.setItem = async (k, v) => { if (k === 'lexi_profiles') throw new Error('betelt a tár'); return real(k, v); };
    await globalThis.__fakeAuth.emit({ uid: 'u3', email: 'harmadik@example.com' });
    win.localforage.setItem = real;
    await save();
    await wait(PUSH);
    expect(reload).not.toHaveBeenCalled();
    expect([...f.docs.keys()].filter(k => k.startsWith('users/u3/'))).toEqual([]);
    expect(await diskDue(w)).toBe(due);
    await reopen();
    await push();
    expect(await cloudDue(w)).toBe(due);
    reload.mockRestore();
  }, 30000);

  it('egy másik fiókhoz tartozó helyi tár (sérült nyilvántartás): nincs feltöltés és nincs összefésülés', async () => {
    await win.localforage.setItem('lexi_cloudsync_base', { uid: 'u9', device: 'd', bases: [], pending: [] });
    const before = f.stats.writes;
    await review(w);
    await push();
    await reopen();
    expect(f.stats.writes).toBe(before);
    expect(w.stats.srs.last).toBe(TODAY);
  }, 30000);

  it('a csak „Tudom”-mal elkezdett szó is feltöltődik; nem lesz belőle ismétlés, és a másik oldal hiánya nem törli', async () => {
    const x = ja.words.find(v => v !== w && v !== other && v !== sameBucket && !v.bookmarked && !Object.values(v.stats).some(Boolean));
    const kept = JSON.stringify([w, sameBucket, other].map(v => v.stats));
    api.markWordIntroduced(x);
    await win.saveWords();
    await push();
    expect(inCloud(await cloudSnap(), x).stats).toEqual(x.stats);
    expect(x.stats).toMatchObject({ introducedAt: TODAY, totalCorrect: 0, totalWrong: 0, lastAttempt: null });
    // Egy régi verziójú eszköz a szó nélkül írja vissza a részt
    const snap = await cloudSnap();
    snap.words.japanese = snap.words.japanese.filter(v => v.id !== x.id);
    await device().save({ ...snap, updatedAt: later() });
    await reopen();
    await push();
    expect(x.stats.introducedAt).toBe(TODAY);
    expect(x.stats.srs || x.stats.srsRev || x.stats.learnedAt).toBeFalsy();
    expect(day().r || 0).toBe(0);
    expect(inCloud(await cloudSnap(), x).stats.introducedAt).toBe(TODAY);
    expect(JSON.stringify([w, sameBucket, other].map(v => v.stats))).toBe(kept);
    delete x.stats.introducedAt;
  }, 30000);
});

describe('két ablak ugyanazon az eszközön', () => {
  it('a másik ablak értékelése nem íródik vissza, amikor ez az ablak egy másik szót ment', async () => {
    // A másik ablak a közös tárba ír: w értékelve, a napi napló nő (a mentés jele a lexi_rev-ben változik)
    const words = await win.localforage.getItem('lexi_words'), stats = await win.localforage.getItem('lexi_stats');
    words.japanese.find(x => x.id === w.id).stats.srs = { ...card('2026-11-16'), last: TODAY, reps: 4 };
    stats.japanese.globalStats.daily[TODAY] = { a: 0, c: 0, k: 1, g: 0, s: 5, r: 1, rp: 1 };
    await win.localforage.setItem('lexi_rev', { words: 'masik-1', stats: 'masik-1' });
    await win.localforage.setItem('lexi_words', words);
    await win.localforage.setItem('lexi_stats', stats);
    // Ez az ablak még a régi állapotot látja, és közben egy másik szót értékel
    await review(other);
    await until(async () => await diskDue(other) === other.stats.srs.due);
    await wait(100);
    expect(await diskDue(w)).toBe('2026-11-16');
    expect(w.stats.srs.due).toBe('2026-11-16');
    expect((await win.localforage.getItem('lexi_stats')).japanese.globalStats.daily[TODAY]).toMatchObject({ r: 2, rp: 2, k: 2 });
  }, 30000);

  it('lassú tároló: egymás utáni értékelések, mielőtt az első mentés visszaigazolódna; semmi sem számolódik kétszer', async () => {
    const real = win.localforage.setItem;
    // Az írás a kiadás sorrendjében érvényesül (mint az IndexedDB-ben), de a visszaigazolás 1,2 s múlva jön
    win.localforage.setItem = async (k, v) => { const done = real(k, v); await done; await wait(1200); return v; };
    await review(w);
    await wait(700); // a zár már szabad, az első mentés még nincs visszaigazolva
    await review(other);
    await wait(700);
    await review(sameBucket);
    await win.saveStats();
    win.localforage.setItem = real;
    await win.saveWords();
    expect(day()).toMatchObject({ r: 3, rp: 3, k: 3 });
    expect((await win.localforage.getItem('lexi_stats')).japanese.globalStats.daily[TODAY]).toMatchObject({ r: 3, rp: 3, k: 3 });
    expect(await Promise.all([w, other, sameBucket].map(diskDue))).toEqual([w, other, sameBucket].map(x => x.stats.srs.due));
  }, 30000);
});

// A végén, mert az app újratölti a szavait (az eddigi hivatkozások utána nem élnek)
it('bezárás a felhő összefésülése közben: a másik eszköz ismétlései a következő szinkronnál sem számolódnak kétszer', async () => {
  await review(w);
  await push();
  const snap = await cloudSnap(), d = snap.stats.japanese.globalStats.daily[TODAY];
  Object.assign(d, { r: d.r + 2, rp: d.rp + 2 });
  const remote = device();
  await remote.load({ firstOnThisDevice: false });
  await remote.save({ ...snap, updatedAt: later() });
  const real = win.localforage.setItem;
  win.localforage.setItem = async (k, v) => { if (/^lexi_(words|stats|playlists|rev)$/.test(k)) throw new Error('bezárás'); return real(k, v); };
  await reopen();
  expect(day().r).toBe(3);                                    // a memóriában már összefésülve
  win.dispatchEvent(new win.Event('pagehide'));
  win.localforage.setItem = real;
  expect((await win.localforage.getItem('lexi_stats')).japanese.globalStats.daily[TODAY].r).toBe(1); // a tárban még nem
  await api.loadState();
  expect(day().r).toBe(3);
  for (let i = 0; i < 2; i++) await reopen();
  await push();
  expect(day().r).toBe(3);
  expect((await cloudSnap()).stats.japanese.globalStats.daily[TODAY].r).toBe(3);
}, 30000);
