// HB-04: az indulás és a szinkron határesetei. A régi formátum félbeszakadt átalakítása, a beragadt tár, az új tanuló, a böngésző által
// kiürített tár, és a szinkron közben elbukó olvasás. Egyiknél sem veszhet el haladás, és érvénytelen állapot nem mehet a felhőbe.
// A hibás tárral induló app: tests/store-failure.test.js.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';
import { trackPage } from './harness/page.js';
import { createCloudStore } from '../js/app/cloud-store.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (check, ms = 8000) => { for (let t = 0; t < ms; t += 25) { if (await check()) return true; await wait(25); } return false; };
const clone = v => JSON.parse(JSON.stringify(v));
const USER = { uid: 'u1', email: 'teszt@example.com' };
const screen = () => document.getElementById('store-error');
const unloadPage = trackPage();
let f, lf, win, api;

async function start({ disk = {}, ls = {}, fault = null, beforeStart = null } = {}) {
  unloadPage();
  vi.resetModules();
  localStorage.clear();
  Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v));
  f = createFakeFirestore();
  globalThis.__fakeFirestore = f;
  const boot = await bootApp({ mayFail: true, beforeStart, before: async w => {
    lf = w.localforage;
    for (const [k, v] of Object.entries(disk)) await lf.setItem(k, v);
    fault?.(lf);
  } });
  ({ win, api } = boot);
  return boot;
}
// Egyszer hibázik a megadott kulcs írása vagy olvasása
const failing = (name, keys, times = Infinity) => x => {
  const real = x[name];
  let left = times;
  x[name] = async (k, ...rest) => { if (keys.includes(k) && left-- > 0) throw new Error(`${name} ${k}: UnknownError`); return real(k, ...rest); };
};

const STATS = { streak: 3, totalCorrect: 7, totalWrong: 1, lastAttempt: 1790000000000, learnedAt: '2026-09-01' };
const daily = { '2026-09-20': { a: 9, c: 8, k: 0, g: 0, s: 60, r: 0, rp: 0 } };
const own = { id: 'sajat_1', en: 'てんぷらや', hu: 'tempurás étterem', tags: [], diff: 'N3', syn: '', sentence: '', source: 'manual', bookmarked: true, stats: STATS };
const monolith = () => ({
  lastMode: 'japanese', theme: 'dark',
  japanese: { words: [own], playlists: [{ id: 'p1', name: 'Régi lista', words: ['sajat_1'] }], globalStats: { streak: 4, daily, studyDays: { '2026-09-20': true }, sessionHistory: [] }, dailyQuests: { date: '', list: [] } }
});
function expectOldProgress() {
  const ja = win.appData.japanese, w = ja.words.find(x => x.en === own.en);
  expect(w.stats.totalCorrect).toBe(7);
  expect(w.bookmarked).toBe(true);
  expect(ja.globalStats.daily['2026-09-20'].a).toBe(9);
  expect(ja.playlists.some(p => p.name === 'Régi lista')).toBe(true);
}

beforeAll(() => { ['log', 'warn', 'error'].forEach(name => vi.spyOn(console, name).mockImplementation(() => {})); });

describe('a régi formátum átalakítása', () => {
  it.each(['lexi_words', 'lexi_stats', 'lexi_playlists', 'lexi_settings', 'lexi_rev'])('V10: ha közben a %s írása elbukik, a régi mentés megmarad, és a következő indulás befejezi', async key => {
    let { started } = await start({ disk: { lexilearn_v5: monolith() }, fault: failing('setItem', [key]) });
    expect(started).toBe(false);
    expect(lf.__dump().lexilearn_v5).toEqual(monolith());
    ({ started } = await start({ disk: clone(lf.__dump()) }));
    expect(started).toBe(true);
    expectOldProgress();
    expect(lf.__dump().lexilearn_v5).toBe(undefined);
  }, 30000);

  it('V9 (localStorage): elbukott írásnál a régi mentés a helyén marad, és a következő indulás befejezi', async () => {
    const ls = { lexilearn_v5: JSON.stringify(monolith()) };
    let { started } = await start({ ls, fault: failing('setItem', ['lexi_stats']) });
    expect(started).toBe(false);
    expect(localStorage.getItem('lexilearn_v5')).toBe(ls.lexilearn_v5);
    ({ started } = await start({ ls, disk: clone(lf.__dump()) }));
    expect(started).toBe(true);
    expectOldProgress();
    expect(localStorage.getItem('lexilearn_v5')).toBe(null);
  }, 30000);

  it('V9, olvashatatlan szöveg: az app elindul, és a régi szöveg érintetlenül megmarad', async () => {
    const { started } = await start({ ls: { lexilearn_v5: '{"japanese":{"words":[' } });
    expect(started).toBe(true);
    await win.saveWords('core');
    expect(localStorage.getItem('lexilearn_v5')).toBe('{"japanese":{"words":[');
  }, 30000);
});

describe('ami nem hiba', () => {
  it('új tanuló üres tárral: az app elindul, hibaképernyő nélkül', async () => {
    const { started } = await start();
    expect(started).toBe(true);
    expect(screen()).toBe(null);
    expect(win.appData.japanese.words.length).toBeGreaterThan(1000);
    await win.saveWords('core');
    expect(lf.__dump().lexi_words.japanese.length).toBeGreaterThan(1000);
  }, 30000);

  it('a böngésző kiürítette a tárat: a belépés a felhőből visszahozza a haladást, üres állapot nem megy fel', async () => {
    await start();
    const [a, b] = win.appData.japanese.words;
    const phone = createCloudStore({ ...f, uid: 'u1' });
    const item = (w, n) => ({ id: w.id, en: w.en, source: w.source, bookmarked: true, lessonFocus: false, stats: { ...STATS, totalCorrect: n } });
    await phone.save({ words: { japanese: [item(a, 21), item(b, 22), own] }, stats: { japanese: { globalStats: { daily, studyDays: {}, sessionHistory: [] }, dailyQuests: { date: '', list: [] } } }, playlists: { japanese: [{ id: 'p1', name: 'Régi lista', words: [a.id] }] }, updatedAt: 1790000000000 });
    await import('../firebase-sync.js');
    await globalThis.__fakeAuth.emit(USER);
    expect(await until(() => win.LexiFirebase.forcePush())).toBe(true);
    expect([a, b].map(w => [w.stats.totalCorrect, w.bookmarked])).toEqual([[21, true], [22, true]]);
    const { snap } = await createCloudStore({ ...f, uid: 'u1' }).load({ firstOnThisDevice: false });
    const inCloud = id => snap.words.japanese.find(w => w.id === id);
    expect([a.id, b.id, own.id].map(id => inCloud(id)?.stats.totalCorrect)).toEqual([21, 22, 7]);
    expect(snap.stats.japanese.globalStats.daily['2026-09-20'].a).toBe(9);
    expect(snap.playlists.japanese.map(p => p.name)).toEqual(['Régi lista']);
  }, 30000);
});

describe('a tár nem válaszol', () => {
  it('a hosszú betöltésről üzenet jön; ha a tár mégis válaszol, az app a teljes haladással megnyílik', async () => {
    await start({ disk: { lexilearn_v5: monolith() } });
    await wait(100);
    const disk = clone(lf.__dump());
    let release;
    const held = new Promise(ok => { release = ok; });
    const hold = x => { const get = x.getItem; x.getItem = async k => { if (k === 'lexi_words') await held; return get(k); }; };
    const { started } = await start({ disk, fault: hold, beforeStart: a => { if (a._storeErrorPage) a._storeErrorPage.slowMs = 150; } });
    expect(started).toBe(false);
    expect(screen().textContent).toContain('a szokásosnál tovább tart');
    expect(document.getElementById('app-header').hasAttribute('inert')).toBe(true);
    expect(clone(lf.__dump())).toEqual(disk);
    release();
    await api.appLoaded;
    expect(await until(() => !screen())).toBe(true);
    expect(document.getElementById('app-header').hasAttribute('inert')).toBe(false);
    expectOldProgress();
  }, 30000);
});

describe('szinkron közben elbukó olvasás', () => {
  const META = 'lexi_cloudsync_meta', BASE = 'lexi_cloudsync_base';
  async function signedIn() {
    await start();
    await import('../firebase-sync.js');
    await globalThis.__fakeAuth.emit(USER);
    const w = win.appData.japanese.words[0];
    w.stats = { ...STATS };
    await win.saveWords('core');
    expect(await until(() => win.LexiFirebase.forcePush())).toBe(true);
    return w;
  }
  const cloudWord = async id => (await createCloudStore({ ...f, uid: 'u1' }).load({ firstOnThisDevice: false })).snap.words.japanese.find(w => w.id === id);

  it.each([[BASE], [META]])('%s: a kör elbukik, semmi nem megy fel, és az egyeztetés alapja megmarad', async key => {
    const w = await signedIn();
    const before = clone(lf.__dump()[key]), docs = JSON.stringify([...f.docs]);
    const real = lf.getItem;
    lf.getItem = async k => { if (k === key) throw new Error('UnknownError'); return real(k); };
    w.stats.totalCorrect = 8;
    await win.saveWords('core');
    expect(await win.LexiFirebase.forcePush()).toBe(false);
    expect(JSON.stringify([...f.docs])).toBe(docs);
    expect(lf.__dump()[key]).toEqual(before);
    lf.getItem = real;
    expect(await until(() => win.LexiFirebase.forcePush())).toBe(true);
    expect((await cloudWord(w.id)).stats.totalCorrect).toBe(8);
    if (key === BASE) expect(lf.__dump()[BASE].device).toBe(before.device);
  }, 30000);

  it('belépéskor elbukó olvasás: nem jön létre új, üres alap, és a szinkron magától újraindul', async () => {
    const w = await signedIn();
    const device = lf.__dump()[BASE].device, real = lf.getItem;
    let down = true, asked = 0;
    lf.getItem = async k => { if (k === BASE && down) { asked++; throw new Error('UnknownError'); } return real(k); };
    const statuses = [];
    window.addEventListener('lexi:syncStatus', e => statuses.push(e.detail.status));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    globalThis.__fakeAuth.emit(USER);
    await vi.advanceTimersByTimeAsync(500);
    expect(asked).toBeGreaterThan(0);
    expect(statuses.at(-1)).toBe('error');
    expect(lf.__dump()[BASE].device).toBe(device);
    down = false;
    w.stats.totalCorrect = 9;
    await vi.advanceTimersByTimeAsync(11000);
    vi.useFakeTimers({ toFake: ['Date'] });
    await win.saveWords('core');
    expect(await until(() => win.LexiFirebase.forcePush())).toBe(true);
    expect((await cloudWord(w.id)).stats.totalCorrect).toBe(9);
    expect(lf.__dump()[BASE].device).toBe(device);
  }, 40000);
});
