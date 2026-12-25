// Fejlesztői panel (LL-048): a Profil verziószámára öt koppintás. A képernyő-diagnosztika kapcsolója megmarad; a központ csak akkor nyílik
// meg, ha a Firestore kiadja az adatát. A rejtett koppintás nem véd: más fiók, bejelentkezés nélküli vagy hálózat nélküli megnyitás semmit
// nem kap. (A szabályt magát az emulátoros próba nézi: tools/rules-check.mjs.)
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';

const REG = 'dev/registry', ME = { uid: 'u1', email: 'teszt@example.com' }, OTHER = { uid: 'u2', email: 'mas@example.com' };
const devs = new Set(); // a felvett fejlesztők; ugyanaz a bejelentkezett fiók egyszer benne van, máskor nincs
const MARK = 'csak-a-kozpont-adata';
const data = Object.fromEntries(['settings', 'projects', 'roadmap', 'tasks', 'worklog', 'releases', 'tests', 'history'].map(k => [k, k === 'settings' ? { jel: MARK } : []]));
const packText = (o = {}) => JSON.stringify({ _format: 'lexilearn_kozpont_1', at: '2026-12-25T10:00:00.000Z', data, snapshot: { at: 'x' }, ...o });
const wait = (ms = 30) => new Promise(r => setTimeout(r, ms));

let api, win, doc, f, T;
const $ = id => doc.getElementById(id);
const auth = async user => { await globalThis.__fakeAuth.emit(user); await wait(60); };
// A gomb onclick-jében megnevezett függvény fut (a jsdom sorközi kezelői az app függvényeit nem látják); letiltott gombnál semmi
const press = el => (el.disabled ? undefined : api[/^(\w+)\(\)$/.exec(el.getAttribute('onclick'))[1]]());
const tap = n => { for (let i = 0; i < n; i++) api.tapVersion(); };
const shown = () => ['dev-login', 'dev-open', 'dev-upload'].filter(id => !$(id).hidden);
const frame = () => $('dev-center-body').querySelector('iframe');
const open = async () => { tap(5); press($('dev-open')); await wait(); };
const isOpen = id => $(id).classList.contains('open');
const upload = async text => { await api.uploadDevData({ target: { files: [new Blob([text])], value: 'x' } }); await wait(); };
const toast = () => $('toast').textContent;

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  f = globalThis.__fakeFirestore = createFakeFirestore();
  ({ api, win } = await bootApp());
  doc = win.document;
  T = api._devTest;
  await import('../firebase-sync.js');
  for (let i = 0; i < 300 && !win.appData.japanese.words.length; i++) await wait(10);
  // Mint a valódi szabály: a dev/registry csak a felvett fióké
  f.net.denied = path => path === REG && !devs.has(win.LexiFirebase.getCurrentUser()?.uid);
}, 60000);
beforeEach(async () => {
  api.closeDevPanel(); api.closeDevCenter();
  f.docs.delete(REG); f.setOffline(false); T.env.waitMs = 15000; devs.clear();
  api.showScreen('profile');
});

it('négy koppintás semmit nem tesz, az ötödik megnyitja a panelt; a diagnosztika kapcsolója megmaradt', () => {
  tap(4);
  expect(isOpen('dev-sheet')).toBe(false);
  tap(1);
  expect(isOpen('dev-sheet')).toBe(true);
  const sw = $('dev-diag');
  expect(doc.activeElement).toBe(sw);
  expect(sw.getAttribute('aria-checked')).toBe('false');
  press(sw);
  expect(sw.getAttribute('aria-checked')).toBe('true');
  expect(doc.querySelector('.vv-debug')).not.toBeNull();
  // a panel bezárása után is bekapcsolva marad, és újranyitva a valós állapotot mutatja
  api.closeDevPanel();
  expect(doc.querySelector('.vv-debug')).not.toBeNull();
  tap(5);
  expect(sw.getAttribute('aria-checked')).toBe('true');
  press(sw);
  expect(doc.querySelector('.vv-debug')).toBeNull();
});

it('bejelentkezés nélkül a központ nem nyitható, a gomb a bejelentkezéshez visz', async () => {
  f.put(REG, { at: 'x', json: packText() });
  tap(5);
  expect(shown()).toEqual(['dev-login']);
  await api.openDevCenter(); // közvetlenül hívva sem
  expect([isOpen('dev-center'), frame(), T.state().pack]).toEqual([false, null, null]);
  await expect(win.LexiFirebase.readDev()).rejects.toMatchObject({ code: 'unauthenticated' });
  await expect(win.LexiFirebase.writeDev({ at: 'x', json: '{}' })).rejects.toMatchObject({ code: 'unauthenticated' });
  press($('dev-login'));
  expect(isOpen('dev-sheet')).toBe(false);
  expect($('auth-login-block').contains(doc.activeElement)).toBe(true);
});

it('más bejelentkezett fiók semmit nem kap: se adatot, se keretet, se feltöltést', async () => {
  f.put(REG, { at: 'x', json: packText() });
  await auth(ME); // a jelen fájl innentől ezzel a fiókkal van bejelentkezve
  const reads = f.stats.reads;
  tap(5);
  expect(shown()).toEqual(['dev-open']);
  expect(f.stats.reads).toBe(reads); // a panel megnyitása még nem kérdez semmit
  press($('dev-open'));
  await wait();
  expect($('dev-text').textContent).toContain('nincs fejlesztői jogosultsága');
  expect([isOpen('dev-center'), frame(), T.state().pack]).toEqual([false, null, null]);
  expect(doc.documentElement.outerHTML).not.toContain(MARK);
  const before = f.docs.get(REG);
  await upload(packText({ at: '2027-01-01T00:00:00.000Z' }));
  expect(f.docs.get(REG)).toBe(before);
  expect(toast()).toContain('nincs fejlesztői jogosultsága');
  expect(isOpen('dev-center')).toBe(false);
});

it('hálózat nélkül és beragadt kérésnél nem nyílik meg, és ezt kimondja', async () => {
  f.put(REG, { at: 'x', json: packText() });
  devs.add(ME.uid);
  f.setOffline(true);
  await open();
  expect($('dev-text').textContent).toContain('Internetkapcsolat kell');
  expect([isOpen('dev-center'), shown()]).toEqual([false, ['dev-open']]);
  f.setOffline(false);
  const real = win.LexiFirebase.readDev;
  T.env.waitMs = 40;
  win.LexiFirebase.readDev = () => new Promise(() => {});
  press($('dev-open'));
  expect($('dev-open').disabled).toBe(true);
  await wait(90);
  win.LexiFirebase.readDev = real;
  expect($('dev-text').textContent).toContain('Internetkapcsolat kell');
  expect($('dev-open').disabled).toBe(false);
});

it('az engedélyezett fióknál elszigetelt keretben nyílik meg, és csak a saját keretének ad adatot', async () => {
  f.put(REG, { at: 'x', json: packText() });
  devs.add(ME.uid);
  await open();
  expect([isOpen('dev-sheet'), isOpen('dev-center')]).toEqual([false, true]);
  const fr = frame();
  expect(fr.getAttribute('sandbox')).toBe('allow-scripts');
  expect(fr.getAttribute('src')).toBe('admin/?tema=dark');
  expect($('dev-center-at').textContent).toContain('2026');
  const sent = [];
  fr.contentWindow.postMessage = (...a) => sent.push(a);
  const say = (source, tipus) => win.dispatchEvent(new win.MessageEvent('message', { data: { tipus }, source }));
  say(win, 'kozpont:kesz'); say(null, 'kozpont:kesz'); say(win, 'kozpont:bezar'); // idegen ablak
  expect([sent, isOpen('dev-center')]).toEqual([[], true]);
  say(fr.contentWindow, 'kozpont:kesz');
  expect(sent).toEqual([[{ tipus: 'kozpont:adat', data, snapshot: { at: 'x' } }, '*']]);
  // Az adat nem kerül a készülék táraiba
  const stored = JSON.stringify(win.localforage.__dump()) + JSON.stringify(Array.from({ length: localStorage.length }, (_, i) => localStorage.getItem(localStorage.key(i))));
  expect(stored).not.toContain(MARK);
  say(fr.contentWindow, 'kozpont:bezar');
  expect([isOpen('dev-center'), frame(), T.state().pack]).toEqual([false, null, null]);
});

it('kijelentkezéskor és fiókváltáskor azonnal bezárul, az adat eldobva; a későn érkező válasz sem nyitja meg', async () => {
  f.put(REG, { at: 'x', json: packText() });
  devs.add(ME.uid);
  for (const next of [null, OTHER]) {
    await auth(ME);
    await open();
    expect(isOpen('dev-center')).toBe(true);
    const done = globalThis.__fakeAuth.emit(next); // még a fiókváltás (és a lap újratöltése) előtt
    expect([isOpen('dev-center'), frame(), T.state().pack]).toEqual([false, null, null]);
    await done;
  }
  await auth(ME);
  const real = win.LexiFirebase.readDev; let answer;
  win.LexiFirebase.readDev = () => new Promise(ok => { answer = ok; });
  tap(5); press($('dev-open'));
  await auth(null);
  answer({ at: 'x', json: packText() });
  await wait();
  win.LexiFirebase.readDev = real;
  expect([isOpen('dev-center'), T.state().pack, $('dev-open').disabled]).toEqual([false, null, false]);
  await auth(ME);
}, 40000);

it('üres és hibás adatnál feltöltést kér; csak a saját adatfájlt fogadja el, a tanulói dokumentumokhoz nem nyúl', async () => {
  devs.add(ME.uid);
  await wait(300);
  const learner = () => JSON.stringify([...f.docs].filter(([k]) => k !== REG));
  await open();
  expect($('dev-text').textContent).toContain('még nincs feltöltött adat');
  expect(shown()).toEqual(['dev-upload']);
  const before = learner();
  for (const bad of ['', 'nem json', '{}', packText({ _format: 'mas' }), packText({ at: 'nem nap' }), packText({ data: { ...data, tasks: undefined } }), JSON.stringify({ version: 1, words: {} })]) {
    await upload(bad);
    expect(f.docs.has(REG), bad.slice(0, 30)).toBe(false);
  }
  expect(toast()).toContain('nem a fejlesztői központ adatfájlja');
  await upload(packText({ snapshot: 'á'.repeat(460000) }));
  expect([f.docs.has(REG), toast()]).toEqual([false, 'Az adatfájl túl nagy a feltöltéshez']);
  await upload(packText());
  expect(f.docs.get(REG)).toEqual({ at: '2026-12-25T10:00:00.000Z', json: packText() });
  expect(isOpen('dev-center')).toBe(true);
  // Frissítés a megnyitott központból: új keret az új adattal
  const old = frame();
  await upload(packText({ at: '2026-12-26T10:00:00.000Z' }));
  expect(frame()).not.toBe(old);
  expect(T.state().pack.at).toBe('2026-12-26T10:00:00.000Z');
  expect(learner()).toBe(before);
  api.closeDevCenter();
  f.put(REG, { at: 'x', json: '{"csonka":' });
  await open();
  expect($('dev-text').textContent).toContain('hibás');
  expect(shown()).toEqual(['dev-upload']);
}, 40000);

it('a panel szövegében nincs gondolatjel, felkiáltójel és emodzsi, és minden gombnak van neve', () => {
  tap(5);
  for (const id of ['dev-sheet', 'dev-center']) {
    expect($(id).textContent).not.toMatch(/[–—!]|\p{Extended_Pictographic}/u);
    for (const b of $(id).querySelectorAll('button')) expect((b.getAttribute('aria-label') || b.textContent).trim()).not.toBe('');
  }
});
