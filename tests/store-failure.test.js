// HB-04: ha a mentett haladás tárolója nem nyitható meg vagy nem olvasható be, az app nem indul el üres haladással. Hibaképernyő
// jön, a helyi tárban és a felhőben semmi sem változik, és a hiba elmúltával minden ott folytatódik, ahol abbamaradt.
// A régi kódon az app ilyenkor üres haladással elindult. Az újraindítás: vi.resetModules() és új betöltés, ugyanazzal a lemezzel.
// A valódi könyvtár és a valódi IndexedDB: tools/browser-check.mjs, „store” csoport.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';
import { trackPage } from './harness/page.js';
import { createCloudStore } from '../js/app/cloud-store.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (check, ms = 8000) => { for (let t = 0; t < ms; t += 25) { if (await check()) return true; await wait(25); } return false; };
const clone = v => JSON.parse(JSON.stringify(v));
const USER = { uid: 'u1', email: 'teszt@example.com' };
const KEYS = { words: 'lexi_words', stats: 'lexi_stats', playlists: 'lexi_playlists', settings: 'lexi_settings', rev: 'lexi_rev', profiles: 'lexi_profiles' };

const unloadPage = trackPage();
let f = createFakeFirestore();
let saved;          // a tanuló haladása a hiba előtt: { disk, ls, cloud, ids }
let lf, writes, win, api;

const lsDump = () => Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).sort().map(k => [k, localStorage.getItem(k)]));
const cloudDump = () => clone(Object.fromEntries([...f.docs].sort(([a], [b]) => (a < b ? -1 : 1))));
const screen = () => document.getElementById('store-error');
const text = () => screen()?.textContent.replace(/\s+/g, ' ') || '';

// Egy újratöltés a megadott lemezzel. fault(lf): a hiba; library: false: a könyvtár nem érkezett meg
async function restart({ disk = saved.disk, ls = saved.ls, cloud = cloudDump(), fault = null, library = true, beforeStart = null, signIn = true } = {}) {
  unloadPage();
  vi.resetModules();
  f = createFakeFirestore();
  Object.entries(cloud).forEach(([k, v]) => f.docs.set(k, v));
  globalThis.__fakeFirestore = f;
  localStorage.clear();
  Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v));
  const boot = await bootApp({ mayFail: true, beforeStart, before: async w => {
    lf = w.localforage;
    for (const [k, v] of Object.entries(disk)) await lf.setItem(k, v);
    writes = [];
    ['setItem', 'removeItem', 'clear'].forEach(name => {
      const real = lf[name];
      lf[name] = async (...args) => { writes.push(`${name} ${args[0] ?? ''}`.trim()); return real(...args); };
    });
    fault?.(lf);
    if (!library) { delete window.localforage; delete globalThis.localforage; }
  } });
  ({ win, api } = boot);
  await import('../firebase-sync.js');
  if (signIn) globalThis.__fakeAuth.emit(USER); // nem várjuk meg: hibás indulásnál a fiókváltás sem fejeződhet be
  await wait(250);
  return boot;
}

// Amit egy tanuló vagy a rendszer a hibaképernyő alatt is kiválthat: egyik sem írhat sehova
async function pokeEverything() {
  win.appData.japanese.words.slice(0, 2).forEach(w => { w.bookmarked = true; });
  await Promise.all([win.saveWords?.(), win.saveStats?.(), win.savePlaylists?.(), api.saveSettings(), api.saveState(), api.saveGroup('core'), win.saveWords?.('spanish')].map(p => Promise.resolve(p).catch(() => {})));
  win.toggleTheme();
  win.toggleTheme();
  await win.LexiFirebase.forcePush();
  await win.LexiFirebase.forcePull();
  win.LexiFirebase.triggerPush();
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('pagehide'));
  window.dispatchEvent(new Event('online'));
  await wait(150);
}

function expectUntouched(disk = saved.disk) {
  expect(writes).toEqual([]);
  expect(lf.__dump()).toEqual(disk);
  expect(lsDump()).toEqual(saved.ls);
  expect(cloudDump()).toEqual(saved.cloud);
}

beforeAll(async () => {
  globalThis.__fakeFirestore = f;
  ['log', 'warn', 'error'].forEach(name => vi.spyOn(console, name).mockImplementation(() => {}));
  ({ api, win } = await bootApp());
  lf = win.localforage;
  await import('../firebase-sync.js');
  await globalThis.__fakeAuth.emit(USER);
  const { japanese: ja, english: en } = win.appData;
  const ids = ja.words.slice(0, 3).map(w => w.id);
  ja.words.slice(0, 3).forEach((w, i) => {
    w.stats = { streak: 5, totalCorrect: 10 + i, totalWrong: i, lastAttempt: 1790000000000 + i, learnedAt: '2026-09-01', srs: { due: '2026-10-05', s: 15, d: 5, last: '2026-09-20', reps: 3, lapses: 0 } };
  });
  ja.words[0].bookmarked = true;
  en.words[0].stats = { streak: 2, totalCorrect: 2, totalWrong: 0, lastAttempt: 1790000000000 };
  ja.globalStats.daily = { '2026-09-28': { a: 12, c: 10, k: 1, g: 0, s: 300, r: 8, rp: 7 } };
  ja.globalStats.studyDays = { '2026-09-28': true };
  ja.playlists.push({ id: 'sajat', name: 'Saját lista', words: ids.slice(0, 2) });
  await Promise.all([win.saveWords('core'), win.saveStats('core'), win.savePlaylists('core')]);
  await win.LexiFirebase.forcePush();
  // Félbehagyott kör és egy beállítás a localStorage-ban: a hibás indulás ezeket sem zárhatja le
  localStorage.setItem('lexi_round_conj', JSON.stringify({ v: 1, at: 1, q: ['x'], i: 0 }));
  await wait(3300); // a késleltetett feltöltés is lecseng
  saved = { disk: clone(lf.__dump()), ls: lsDump(), cloud: cloudDump(), ids };
  expect(JSON.stringify(saved.cloud)).toContain('"totalCorrect":12');
}, 60000);

afterEach(() => { window.localforage = lf; });

describe('a könyvtár nem töltődött le', () => {
  it('bejelentkezett tanuló: az app nem indul el, a tár és a felhő bájtra ugyanaz marad', async () => {
    const { started } = await restart({ library: false });
    expect(started).toBe(false);
    await pokeEverything();
    expectUntouched();
  }, 30000);

  it('a hibaképernyő megmondja, mi történt, megnyugtat, és újra lehet próbálni', async () => {
    await restart({ library: false });
    expect(screen().getAttribute('role')).toBe('alertdialog');
    expect(document.getElementById(screen().getAttribute('aria-labelledby')).textContent).toBe('A haladásod most nem tölthető be');
    expect(text()).toContain('nem töltődött le');
    expect(text()).toContain('Az app nem törölt és nem írt felül semmit');
    const buttons = [...screen().querySelectorAll('button')];
    expect(buttons.map(b => b.textContent.trim())).toEqual(['Újrapróbálom']);
    expect(document.activeElement).toBe(buttons[0]);
    // az app többi része nem érhető el mögötte
    [...document.body.children].filter(x => x !== screen() && !/^(SCRIPT|STYLE)$/.test(x.tagName)).forEach(x => expect(x.inert || x.hasAttribute('inert')).toBe(true));
    const reload = vi.fn();
    api._storeErrorPage.reload = reload;
    buttons[0].click();
    expect(reload).toHaveBeenCalledTimes(1);
  }, 30000);

  it('bejelentkezés nélkül ugyanígy', async () => {
    const { started } = await restart({ library: false, signIn: false });
    expect(started).toBe(false);
    expectUntouched();
  }, 30000);
});

describe('az adatbázis nem nyílik meg', () => {
  // A localforage ilyenkor csendben a localStorage-ra vált: ott nincs meg a haladás
  it('tartalék tárral az app nem indul el, és a tartalék tárba sem ír', async () => {
    const { started } = await restart({ disk: {}, fault: x => { x.driver = () => 'localStorageWrapper'; } });
    expect(started).toBe(false);
    await pokeEverything();
    expectUntouched({});
    expect(text()).toContain('nem tudta megnyitni');
  }, 30000);

  it('egyetlen tároló sem érhető el', async () => {
    const { started } = await restart({ fault: x => { x.ready = async () => { throw new Error('No available storage method found.'); }; } });
    expect(started).toBe(false);
    expectUntouched();
  }, 30000);

  it('ahol a böngészőben nincs IndexedDB, ott mindig a tartalék tár volt a haladásé: az app elindul', async () => {
    const { started } = await restart({ signIn: false, fault: x => { x.driver = () => 'localStorageWrapper'; x.supports = name => name !== 'asyncStorage'; } });
    expect(started).toBe(true);
    expect(win.appData.japanese.words.find(w => w.id === saved.ids[2]).stats.totalCorrect).toBe(12);
  }, 30000);
});

describe('egy adat nem olvasható be', () => {
  it.each(Object.entries(KEYS))('olvasási hiba (%s): nem indul el, és semmi sem változik', async (name, key) => {
    const { started } = await restart({ fault: x => { const get = x.getItem; x.getItem = async k => { if (k === key) throw new Error('UnknownError: beolvasás'); return get(k); }; } });
    expect(started).toBe(false);
    await pokeEverything();
    expectUntouched();
    expect(text()).toContain('nem sikerült beolvasni');
  }, 30000);

  it.each([['words', 'sérült'], ['words', { japanese: { 0: 'x' } }], ['stats', ['x']], ['stats', { japanese: 'x' }], ['playlists', { japanese: 'x' }],
    ['words', { japanese: [null, { id: 'x' }] }]])(
    'sérült tartalom (%s: %j): nem indul el, és a sérült adatot nem írja felül', async (name, value) => {
      const disk = { ...saved.disk, [KEYS[name]]: value };
      const { started } = await restart({ disk });
      expect(started).toBe(false);
      await pokeEverything();
      expectUntouched(disk);
    }, 30000);
});

// A beolvasás sikerül, de a feldolgozás a szavak átvétele előtt elakad: a memória ilyenkor üres
it('a betöltött adat feldolgozása közben elakadt indulás: a félkész állapot nem menthető', async () => {
  const disk = { ...saved.disk, [KEYS.settings]: { ...saved.disk[KEYS.settings], english: { filters: { diff: 5 } } } };
  const { started } = await restart({ disk });
  expect(started).toBe(false);
  expect(win.appData.japanese.words.some(w => w.stats?.totalCorrect)).toBe(false);
  await pokeEverything();
  expectUntouched(disk);
  expect(text()).toContain('Mentett adatok ellenőrzése');
}, 30000);

describe('a hiba elmúltával', () => {
  it('a következő indulás mindent megtalál, és a mentés meg a szinkron folytatódik', async () => {
    await restart({ library: false });
    await pokeEverything();
    const { started } = await restart({ disk: clone(lf.__dump()), ls: lsDump() });
    expect(started).toBe(true);
    expect(screen()).toBe(null);
    const ja = win.appData.japanese, [a, b, c] = saved.ids.map(id => ja.words.find(w => w.id === id));
    expect([a, b, c].map(w => w.stats.totalCorrect)).toEqual([10, 11, 12]);
    expect([a, b, c].map(w => w.stats.srs.due)).toEqual(['2026-10-05', '2026-10-05', '2026-10-05']);
    expect([a, b, c].map(w => w.bookmarked)).toEqual([true, false, false]);
    expect(ja.globalStats.daily['2026-09-28'].a).toBe(12);
    expect(ja.playlists.some(p => p.id === 'sajat')).toBe(true);
    b.stats.totalCorrect++;
    await win.saveWords('core');
    expect(await until(() => win.LexiFirebase.forcePush())).toBe(true);
    const { snap } = await createCloudStore({ ...f, uid: 'u1' }).load({ firstOnThisDevice: false });
    expect(saved.ids.map(id => snap.words.japanese.find(w => w.id === id).stats.totalCorrect)).toEqual([10, 12, 12]);
  }, 40000);
});
