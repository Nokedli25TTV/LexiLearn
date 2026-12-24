// HB-01 a teljes appal, a valódi firebase-sync.js-szel és memóriabeli Firestore-ral: fordított (magyar → idegen nyelvű) kártyák két
// eszközön, japánul és angolul külön-külön. Itt az app fut; a „telefon” a másik eszköz: ugyanaz a felhőtár, ütemező és
// összefésülő kód, saját állapottal és saját közös alappal. Az óra napokat lép előre.
// A szabályok részletei és hat hét véletlen használat: tests/unit/reverse-devices.test.js. Két valódi böngészővel: tools/browser-check.mjs, 3b6.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';
import { isBlankWord, isBuiltIn, mergeIntoAppData } from '../js/core/merge.js';
import { getDueCards, rateWord, seedReverseCards, shiftKey, trimReverseCards } from '../js/srs/schedule.js';

const LANGS = [['japanese', 5], ['english', 5]];
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (check, ms = 9000) => { for (let t = 0; t < ms; t += 25) { if (await check()) return true; await wait(25); } return false; };
const copy = v => JSON.parse(JSON.stringify(v));
// Egy másik eszköz ugyanazzal a fiókkal, az app felhőtár-kódjával
const device = (api, net, name) => api.createCloudStore({ ...net, uid: 'u1', device: name });
const loadFrom = async store => (await store.load({ firstOnThisDevice: false })).snap;
const N = 60;
let api, win, f, today, stamp = 0;
const go = key => { today = key; vi.setSystemTime(new Date(`${key}T10:00:00`)); };
const next = (n = 1) => go(shiftKey(today, n));

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  f = createFakeFirestore();
  globalThis.__fakeFirestore = f;
  ({ api, win } = await bootApp());
  await import('../firebase-sync.js');
  go('2026-09-29');
}, 60000);
afterAll(() => vi.useRealTimers());

describe.each(LANGS)('két eszköz, %s', (lang, perDay) => {
  const others = LANGS.map(([l]) => l).filter(l => l !== lang);
  const modes = () => ['english', 'japanese', 'kanji', 'radicals'];
  const here = () => win.appData[lang], list = () => here().words.slice(0, N);
  const rev = words => Object.fromEntries(words.filter(w => w.stats.srsRev).map(w => [w.id, w.stats.srsRev]));
  const fresh = () => ({ streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null });
  // Haladás a fordított kártyák nélkül: minden szó minden más adata, és a statisztika a napi számláló nélkül
  const progress = d => api.stableStringify([d.words.filter(w => !isBlankWord(w)).map(({ id, stats }) => [id, { ...stats, srsRev: undefined }]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), { ...d.globalStats, reverseSeeded: undefined }]);
  // A másik nyelv haladása az appban és a felhőben
  const plain = d => ({ words: d.words.filter(w => !isBlankWord(w)).map(w => [w.id, w.stats, !!w.bookmarked]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), stats: Object.fromEntries(Object.entries(d.globalStats).filter(([k, v]) => k !== 'reverseSeeded' && v !== null)) });
  const foreign = async () => {
    const out = {};
    for (const l of others) {
      Object.assign(out, { [`${l}, itt`]: plain(win.appData[l]), [`${l}, a felhőben`]: plain(await cloud(l)) });
    }
    return copy(out);
  };
  // A felhő mostani tartalma egy harmadik, mindig kapcsolatban lévő eszközről olvasva
  const cloud = async (l = lang) => {
    const net = createFakeFirestore();
    f.docs.forEach((v, k) => net.docs.set(k, copy(v)));
    const s = await loadFrom(device(api, net, 'leolvaso'));
    return { words: s.words[l], globalStats: s.stats[l].globalStats };
  };
  const disk = async () => (await win.localforage.getItem('lexi_words'))[lang];
  const everywhere = async want => until(async () => [rev(here().words), rev(await disk()), rev((await cloud()).words)].every(x => api.stableStringify(x) === api.stableStringify(want)), 8000);
  const online = () => { f.net.offline = false; win.dispatchEvent(new Event('online')); };
  const reopen = () => win.seedSrsAll(); // ami a megnyitáskor, még a szinkron előtt fut
  const sync = async () => { expect(await win.LexiFirebase.forcePush()).toBe(true); };

  // A másik eszköz. Saját hálózata van: f.net.offline csak azt jelenti, hogy ez az eszköz (az app) nincs kapcsolatban
  function phone(name = 'telefon') {
    const net = createFakeFirestore(), store = device(api, net, name);
    const copyDocs = (from, to) => { to.docs.clear(); from.docs.forEach((v, k) => to.docs.set(k, copy(v))); };
    const d = Object.fromEntries(modes().map(m => [m, { words: copy(m === lang ? list() : win.appData[m].words).map(w => ({ ...w, bookmarked: false, stats: fresh() })), globalStats: {}, dailyQuests: { date: '', list: [] }, playlists: [] }]));
    let base = null;
    const own = { d: d[lang] };
    own.open = () => { seedReverseCards(own.d.words, own.d.globalStats, today); trimReverseCards(own.d.words); };
    own.review = (rating = 3) => getDueCards(own.d.words, today).forEach(c => { rateWord(c.word, rating, today, c.rev); });
    own.sync = async () => {
      copyDocs(f, net);
      const snap = await loadFrom(store);
      if (snap) mergeIntoAppData(d, copy(snap), base, { langs: modes() });
      own.open();
      const out = { words: {}, stats: {}, playlists: {} };
      modes().forEach(m => {
        out.words[m] = copy(d[m].words.filter(w => !isBuiltIn(w) || !isBlankWord(w)).map(w => (isBuiltIn(w) ? { id: w.id, en: w.en, source: w.source, stats: w.stats, bookmarked: !!w.bookmarked, lessonFocus: !!w.lessonFocus } : w)));
        out.stats[m] = copy({ globalStats: d[m].globalStats, dailyQuests: d[m].dailyQuests });
        out.playlists[m] = [];
      });
      stamp = Math.max(stamp + 1, Date.now());
      expect((await store.save({ ...out, updatedAt: stamp })).conflict).toBeFalsy();
      base = copy(out);
      copyDocs(net, f);
      if (!f.net.offline) f.setOffline(false); // az app figyelői értesülnek
    };
    return own;
  }
  // Ez az eszköz kapcsolat nélkül más eredeti kártyákat ismételt: ezek lettek a legstabilabbak, tehát ezek kapnak fordított kártyát
  const studyOthers = () => list().slice(30, 54).forEach((w, i) => {
    Object.assign(w.stats, { totalCorrect: 9, streak: 7, lastAttempt: Date.now(), srs: { due: '2027-05-01', s: 300 - i, d: 5, last: today, reps: 5, lapses: 0 } });
  });

  let untouched;
  // Kiindulás: 60 stabil, megtanult szó, még fordított kártya nélkül, a felhőben is ez van
  beforeEach(async () => {
    next(3);
    f.net.offline = false;
    f.docs.clear();
    await win.localforage.removeItem('lexi_cloudsync_base');
    LANGS.forEach(([l, n], k) => {
      const d = win.appData[l];
      d.words.forEach(w => { w.stats = fresh(); });
      d.practice = null;
      d.words.slice(0, N).forEach((w, i) => { w.stats = { streak: 6, totalCorrect: 8, totalWrong: 1, lastAttempt: 1790000000000, learnedAt: '2026-08-01', srs: { due: '2027-06-01', s: 200 - i, d: 5, last: '2026-09-20', reps: 4, lapses: 1 } }; });
      Object.assign(d.globalStats, { reviewStyle: 'self', reverseSeeded: { day: today, n: 99 }, daily: { '2026-09-28': { a: 12 + k, c: 10, k: 0, g: 0, s: 300, r: 8, rp: 7 } }, studyDays: { '2026-09-28': true, '2026-09-27': true }, sessionHistory: [{ date: '2026. 09. 28. 10:00:00', type: 'classic', correct: 9, total: 10 }] });
      // A másik nyelv minden szavának van már fordított kártyája (egy napi adag új, a többi értékelt): ezek nem változhatnak
      if (l !== lang) d.words.slice(0, N).forEach((w, i) => { w.stats.srsRev = i < n ? { due: '2026-09-28', s: 0, d: 0, last: '2026-09-27', reps: 0, lapses: 0 } : { due: '2027-02-24', s: 20, d: 5, last: '2026-09-25', reps: 3, lapses: 0, from: '2026-09-10' }; });
    });
    await win.saveWords(); await win.saveStats();
    await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
    await wait(60);
    api.setMode(lang);
    api.renderHome(); // a mai napi feladatok is elkészülnek
    await sync();
    expect(rev(here().words)).toEqual({});
    next(); // a tesztek napja: ma még senki nem osztott ki semmit
    untouched = await foreign();
  }, 30000);

  it('a másikon már értékelt kártyát az itt kiosztott, értékeletlen példány nem írja felül; a haladás többi része betűre ugyanaz', async () => {
    const p = phone();
    f.net.offline = true;
    await p.sync();
    next(); p.open(); p.review(4); await p.sync();
    next(); p.open(); p.review(3); await p.sync();
    const before = progress(here());
    const theirs = rev((await cloud()).words), done = Object.values(theirs).filter(c => c.reps);
    expect(done.length).toBeGreaterThanOrEqual(perDay);
    // Itt a megnyitás ugyanazokat a szavakat osztja ki, mielőtt a felhőt látná
    reopen();
    const mine = rev(here().words);
    expect(Object.keys(mine)).toHaveLength(perDay);
    expect(Object.keys(mine).every(id => theirs[id]?.reps)).toBe(true);
    online();
    expect(await everywhere(theirs)).toBe(true);
    expect(progress(here())).toBe(before);
    expect(await foreign()).toEqual(untouched);
  }, 30000);

  it('két értékeletlen példányból a korábban kiosztott marad, itt és a másikon is', async () => {
    const p = phone();
    f.net.offline = true;
    await p.sync();
    const first = rev(p.d.words);
    expect(Object.values(first).map(c => c.last)).toEqual(Array(perDay).fill(today));
    next();
    reopen(); // ugyanazok a szavak, mai kiosztással
    expect(Object.values(rev(here().words)).map(c => c.last)).toEqual(Array(perDay).fill(today));
    online();
    expect(await everywhere(first)).toBe(true);
    await p.sync();
    expect(rev(p.d.words)).toEqual(first);
    expect(getDueCards(here().words, today).filter(c => c.rev)).toHaveLength(perDay); // a tegnapi adag ma jön, nem csúszik
    expect(await foreign()).toEqual(untouched);
  }, 30000);

  it('oda-vissza szinkron: mindkét eszköz értékelése átér, és egyik sem indul újra', async () => {
    const p = phone();
    reopen();
    await sync();
    await p.sync();
    expect(rev(p.d.words)).toEqual(rev(here().words));
    next();
    // Itt a felületen egy kártyát értékelünk, a másikon a többit
    win.startReviewSession();
    const first = here().practice.queue[0].replace(/^r:/, '');
    win.flipReviewCard();
    win.rateReview(3);
    await wait(320);
    here().practice = null;
    const rated = copy(here().words.find(w => w.id === first).stats.srsRev);
    expect(rated).toMatchObject({ reps: 1, last: today });
    await sync();
    await p.sync();
    expect(p.d.words.find(w => w.id === first).stats.srsRev).toEqual(rated);
    p.review();
    await p.sync();
    const all = rev(p.d.words);
    expect(Object.values(all).filter(c => c.reps)).toHaveLength(perDay);
    expect(await everywhere(all)).toBe(true);
    // Másnap mindkettő megnyílik, bármelyik sorrendben: az értékeltek maradnak, és csak egy új adag jön
    next();
    reopen();
    p.open();
    await sync();
    await p.sync();
    await sync();
    Object.entries(all).filter(([, c]) => c.reps).forEach(([id, c]) => [here(), p.d].forEach(d => expect(d.words.find(w => w.id === id).stats.srsRev).toEqual(c)));
    expect(Object.values(rev(here().words)).filter(c => c.last === today && !c.reps).length).toBeLessThanOrEqual(perDay);
    expect(rev(p.d.words)).toEqual(rev(here().words));
    expect(progress(p.d)).toBe(progress(here()));
    expect(await foreign()).toEqual(untouched);
  }, 30000);

  it('ugyanazon a napon két eszköz más szavaknak osztott: együtt is csak egy napi adag marad, itt és a felhőben is', async () => {
    const p = phone();
    f.net.offline = true;
    studyOthers();
    reopen();
    const mine = rev(here().words), before = progress(here());
    await p.sync();
    const theirs = rev(p.d.words);
    expect([Object.keys(mine).length, Object.keys(theirs).length, Object.keys(mine).filter(id => theirs[id]).length]).toEqual([perDay, perDay, 0]);
    online();
    expect(await until(async () => progress(await cloud()) === before)).toBe(true);
    await p.sync();
    const kept = rev(here().words);
    expect(Object.keys(kept)).toHaveLength(perDay); // eddig japánul és angolul 10
    expect(await everywhere(kept)).toBe(true);
    expect(rev(p.d.words)).toEqual(kept);
    expect(here().globalStats.reverseSeeded).toEqual({ day: today, n: perDay });
    reopen();
    expect(rev(here().words)).toEqual(kept);
    expect(progress(here())).toBe(before);
    expect(await foreign()).toEqual(untouched);
  }, 30000);

  it('két napig kapcsolat nélkül használt eszköz visszatér: a másik értékelései sértetlenek, naponta egy adag marad, az itteni tanulás átér', async () => {
    const p = phone();
    const [d1, d2, d3] = [today, shiftKey(today, 1), shiftKey(today, 2)];
    f.net.offline = true;
    studyOthers();
    reopen();                                                    // 1. nap, kapcsolat nélkül: más szavak
    await p.sync();
    next(); reopen(); p.review(); await p.sync();                // 2. nap
    next(); reopen(); p.review(); await p.sync();                // 3. nap
    const done = Object.entries(rev(p.d.words)).filter(([, c]) => c.reps), before = progress(here());
    expect(done).toHaveLength(2 * perDay);
    expect(Object.values(rev(here().words)).filter(c => !c.reps).length).toBeGreaterThanOrEqual(2 * perDay);

    online();
    expect(await until(async () => progress(await cloud()) === before)).toBe(true);
    await p.sync();
    await sync();
    const kept = rev(here().words);
    done.forEach(([id, c]) => expect(kept[id], id).toEqual(c));
    const perDays = Object.values(kept).reduce((m, c) => { const t = c.reps ? c.from : c.last; m[t] = (m[t] || 0) + 1; return m; }, {});
    expect(perDays).toEqual({ [d1]: perDay, [d2]: perDay, [d3]: perDay });
    expect(await everywhere(kept)).toBe(true);
    expect(rev(p.d.words)).toEqual(kept);
    expect(progress(p.d)).toBe(progress(here()));
    expect(await foreign()).toEqual(untouched);
  }, 30000);
});
