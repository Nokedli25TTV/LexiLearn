// HB-03 a teljes appal, a valódi firebase-sync.js-szel és memóriabeli Firestore-ral: két, egyszerre nyitott eszköz, amelyek azonos típusú,
// de eltérő témájú napi feladatokat sorsoltak. Itt az app fut; a „telefon” a másik eszköz: ugyanaz a felhőtár és összefésülő kód, saját
// állapottal, és minden változásra azonnal szinkronizál, ahogy egy nyitva hagyott app. A szabályok részletei: tests/unit/quest-devices.test.js.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';
import { mergeIntoAppData } from '../js/core/merge.js';

const LANGS = ['english', 'japanese', 'kanji'], MODES = ['english', 'japanese', 'kanji', 'radicals'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const copy = v => JSON.parse(JSON.stringify(v));
// Egy másik eszköz ugyanazzal a fiókkal, az app felhőtár-kódjával
const device = (api, net, name) => api.createCloudStore({ ...net, uid: 'u1', device: name });
const loadFrom = async store => (await store.load({ firstOnThisDevice: false })).snap;
let api, win, f, today, stamp = 0;

const quest = (type, target, label, params = {}, progress = 0) => ({ type, target, progress, completed: progress >= target, label, params });
const theme = (tag, progress) => quest('TagMaster', 10, `Tematikus nap: „${tag}”`, { tag }, progress);
const fast = (progress, windowStart) => quest('Speed5in30', 5, '5 helyes válasz 30 mp alatt', { windowStart }, progress);
const day = (...list) => ({ date: today, list: list.map((q, i) => ({ id: `q${i}`, ...q })) });

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  f = createFakeFirestore();
  globalThis.__fakeFirestore = f;
  ({ api, win } = await bootApp());
  await import('../firebase-sync.js');
  today = api.todayKey();
}, 60000);
afterAll(() => vi.restoreAllMocks());

describe.each(LANGS)('két egyszerre nyitott eszköz, %s', lang => {
  const cloud = async () => (await loadFrom(device(api, f, 'leolvaso'))).stats[lang].dailyQuests;
  const sync = async () => { expect(await win.LexiFirebase.forcePush()).toBe(true); };
  const setHere = async quests => { win.appData[lang].dailyQuests = copy(quests); await win.saveStats(); };

  // A másik eszköz: a felhő jegyzékét figyeli, és minden változásra betölt, összefésül, és ha marad eltérés, feltölt
  function phone(quests) {
    const store = device(api, f, `telefon-${lang}`);
    const own = { d: null, base: null, writes: 0, stop: null };
    let running = Promise.resolve();
    const cycle = async () => {
      if (own.writes >= 20) return; // ha a két eszköz nem jut nyugalomra, a próba elbukjon, ne ragadjon be
      await wait(5); // hálózati késés: nélküle a két fél egyetlen lélegzetvétel nélkül írna oda-vissza
      for (let i = 0; i < 5; i++) {
        const snap = await loadFrom(store);
        own.d ||= Object.fromEntries(MODES.map(m => [m, { words: [], globalStats: copy(snap.stats[m].globalStats), dailyQuests: m === lang ? copy(quests) : copy(snap.stats[m].dailyQuests), playlists: [] }]));
        mergeIntoAppData(own.d, copy(snap), own.base, { langs: MODES });
        const out = { ...copy(snap), stats: Object.fromEntries(MODES.map(m => [m, copy({ globalStats: own.d[m].globalStats, dailyQuests: own.d[m].dailyQuests })])), updatedAt: stamp = Math.max(stamp + 1, Date.now()) };
        const plan = store.diff(out);
        if (plan.same) { own.base = copy(snap); return; }
        if ((await store.save(out, plan)).conflict) continue;
        own.writes++;
        own.base = copy(out);
        return;
      }
    };
    own.sync = () => (running = running.then(cycle));
    own.open = async () => { await own.sync(); own.stop = store.watch(() => { own.sync(); }); };
    own.quests = () => own.d[lang].dailyQuests;
    return own;
  }

  // Meddig írnak: a feltöltések száma egymás utáni szakaszokban, az utolsóban már semminek sem szabad történnie
  const quiet = async () => { const out = []; for (let i = 0; i < 4; i++) { const n = f.stats.commits; await wait(150); out.push(f.stats.commits - n); } return out; };

  let p;
  beforeEach(async () => {
    p?.stop?.();
    f.docs.clear();
    await win.localforage.removeItem('lexi_cloudsync_base');
    // Egy elkezdett szó, hogy a nyelvnek legyen haladása
    const w = win.appData[lang].words[0];
    Object.assign(w.stats, { totalCorrect: 1, streak: 1, lastAttempt: 1790000000000 });
    await win.saveWords();
    await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
    await wait(60);
    api.setMode(lang);
  }, 30000);
  afterAll(() => p?.stop?.());

  const check = async (here, there, want) => {
    await setHere(here);
    await sync();
    p = phone(there);
    await p.open();
    const writes = await quiet();
    expect(writes.at(-1)).toBe(0);
    expect(writes.reduce((a, b) => a + b, 0) + p.writes).toBeLessThanOrEqual(4);
    expect(win.appData[lang].dailyQuests).toEqual(want);
    expect(p.quests()).toEqual(want);
    expect(await cloud()).toEqual(want);
    expect((await win.localforage.getItem('lexi_stats'))[lang].dailyQuests).toEqual(want);
  };

  it('eltérő téma, haladás nélkül: a felhőben lévő marad mindkettőn, és nincs több írás', async () => {
    const here = day(theme('étel', 0), fast(0, null));
    await check(here, day(theme('utazás', 0), fast(0, null)), here);
  });

  it('eltérő téma és haladás: a haladottabb marad, a saját témájával, és a két eszköz nyugalomba jut', async () => {
    await check(day(theme('étel', 2), fast(3, 1790000000000)), day(theme('utazás', 6), fast(1, 1790000009000)), day(theme('utazás', 6), fast(3, 1790000000000)));
  });

  it('azonos sorsolás, de a 30 másodperc máskor indult: itt sincs oda-vissza írás', async () => {
    const here = day(theme('étel', 1), fast(1, 1790000000000));
    await check(here, day(theme('étel', 1), fast(1, 1790000009000)), here);
  });

  it('a nyugalom után adott válasz mindkét eszközre átér, és utána megint csend van', async () => {
    const here = day(theme('étel', 0));
    await check(here, day(theme('utazás', 0)), here);
    Object.assign(win.appData[lang].dailyQuests.list[0], { progress: 4 });
    await win.saveStats();
    await sync();
    expect((await quiet()).at(-1)).toBe(0);
    expect(p.quests()).toEqual(day(theme('étel', 4)));
    expect(await cloud()).toEqual(day(theme('étel', 4)));
  });
});
