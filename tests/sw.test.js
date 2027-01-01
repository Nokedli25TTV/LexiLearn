// A service worker telepítése (cache.addAll) egyetlen hiányzó fájl miatt is elbukik, és akkor az app
// egyáltalán nem működik offline (V13.9 előtt a nem létező favicon-32.png miatt így volt).
import { it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const block = src.slice(src.indexOf('const STATIC_ASSETS'), src.indexOf('];', src.indexOf('const STATIC_ASSETS')));
const local = [...block.matchAll(/'(\.\/[^']+)'/g)].map(m => m[1].slice(2));

function listModules(dir) {
  return readdirSync(path.join(ROOT, dir)).flatMap(name => {
    const rel = `${dir}/${name}`;
    return statSync(path.join(ROOT, rel)).isDirectory() ? listModules(rel) : name.endsWith('.js') ? [rel] : [];
  });
}

it('az előtöltési lista minden helyi fájlja létezik', () => {
  expect(local.length).toBeGreaterThan(40);
  expect(local.filter(f => !existsSync(path.join(ROOT, f)))).toEqual([]);
});

it('minden ES modul (js/) benne van az előtöltésben, különben offline nem indul az app', () => {
  expect(listModules('js').filter(f => !local.includes(f))).toEqual([]);
});

// V13.25: a hangkérés (Range fejléc / audio) és a nem listázott külső kérés nem megy át a service workeren.
// iOS-en a továbbadott hangkérésből nem szólt semmi, ezért volt néma a kiejtés.
it('a kiejtés hangját és a külső kéréseket a service worker nem veszi át', async () => {
  const vm = await import('node:vm');
  const handlers = {};
  const ctx = {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, location: { origin: 'https://nokedli25ttv.github.io' } },
    caches: { match: () => Promise.resolve(undefined), open: () => Promise.resolve({ match: () => Promise.resolve(undefined), put: () => Promise.resolve() }) },
    fetch: () => Promise.resolve(new Response('x')), URL, Request, Response, Headers, console
  };
  vm.runInNewContext(src, ctx);
  const handled = (url, { destination = 'script', range = false, mode = 'cors' } = {}) => {
    let taken = false;
    handlers.fetch({
      request: { method: 'GET', url, mode, destination, headers: new Headers(range ? { range: 'bytes=0-1' } : {}) },
      respondWith: () => { taken = true; }
    });
    return taken;
  };
  const app = 'https://nokedli25ttv.github.io/LexiLearn/';
  expect(handled('https://translate.googleapis.com/translate_tts?q=x&tl=ja', { destination: 'audio', mode: 'no-cors', range: true })).toBe(false);
  expect(handled('https://translate.googleapis.com/translate_tts?q=x&tl=en', { destination: 'audio', mode: 'no-cors' })).toBe(false);
  expect(handled('https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/channel?x=1', { destination: '' })).toBe(false);
  expect(handled(`${app}js/main.js`, { range: true })).toBe(false);
  expect(handled(`${app}js/main.js`)).toBe(true);
  expect(handled(`${app}index.html`, { destination: 'document', mode: 'navigate' })).toBe(true);
  // HB-04: a tárolást végző könyvtár az app saját fájlja, a cdnjs-hez már nincs közünk
  expect(handled(`${app}vendor/localforage-1.10.0.min.js`)).toBe(true);
  expect(handled('https://cdnjs.cloudflare.com/ajax/libs/localforage/1.10.0/localforage.min.js')).toBe(false);
  expect(handled('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js')).toBe(true);
});

// V13.167: a telepítés a külső fájlt CORS-kéréssel tölti a cache-be. A korábbi no-cors kérés átlátszatlan
// (0-s állapotú) választ adott, amit a cache.add() mindig elutasít: a fájl így sosem került a cache-be, és offline csak
// a böngésző saját gyorsítótára adhatta (a valódi böngészős ellenőrzés: tools/offline-check.mjs).
it('a telepítés a külső fájlt CORS-kéréssel teszi a cache-be, a helyieket a böngésző gyorsítótárát megkerülve', async () => {
  const vm = await import('node:vm');
  const handlers = {};
  const added = [];
  const addedAll = [];
  class FakeRequest {
    constructor(url, init = {}) { Object.assign(this, { url, mode: init.mode || 'cors', cache: init.cache || 'default', credentials: init.credentials || 'same-origin' }); }
  }
  const cache = {
    addAll: reqs => { addedAll.push(...reqs); return Promise.resolve(); },
    add: req => { added.push(req); return Promise.resolve(); }
  };
  const ctx = {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting: () => {}, location: { origin: 'https://nokedli25ttv.github.io' } },
    caches: { open: () => Promise.resolve(cache) },
    fetch: () => Promise.reject(new Error('nincs hálózat')), URL, Request: FakeRequest, Response, Headers, console
  };
  vm.runInNewContext(src, ctx);
  let installing;
  handlers.install({ waitUntil: p => { installing = p; } });
  await installing;
  // V13.178: a Firebase SDK is (a firebase-sync.js importjai), ugyanúgy CORS-szal: újratöltés nélkül is offline elérhető
  expect(added.map(r => [r.url, r.mode, r.credentials])).toEqual([
    ['https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js', 'cors', 'omit'],
    ['https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js', 'cors', 'omit'],
    ['https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js', 'cors', 'omit']
  ]);
  expect(addedAll.map(r => r.url.slice(2))).toEqual(local);
  expect(addedAll.every(r => r.cache === 'reload')).toBe(true);
});

// V13.167: a zászlók a V13.166 óta az index.html SVG-i; a régi kiszolgálójuk (flagcdn.com) kikerült a listáról
it('a zászlók helyiek: a flagcdn.com kérését a service worker nem veszi át', async () => {
  const vm = await import('node:vm');
  const handlers = {};
  const ctx = {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, location: { origin: 'https://nokedli25ttv.github.io' } },
    caches: { match: () => Promise.resolve(undefined), open: () => Promise.resolve({ match: () => Promise.resolve(undefined), put: () => Promise.resolve() }) },
    fetch: () => Promise.resolve(new Response('x')), URL, Request, Response, Headers, console
  };
  vm.runInNewContext(src, ctx);
  let taken = false;
  handlers.fetch({
    request: { method: 'GET', url: 'https://flagcdn.com/w40/jp.png', mode: 'no-cors', destination: 'image', headers: new Headers() },
    respondWith: () => { taken = true; }
  });
  expect(taken).toBe(false);
  expect(/const CACHEABLE_HOSTS = new Set\(\[([^\]]*)\]/.exec(src)[1]).not.toMatch(/flagcdn/i);
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  expect(html).toMatch(/<symbol id="flag-jp"/);
  expect(html).toMatch(/<symbol id="flag-gb"/);
  expect(html).not.toMatch(/flagcdn/i);
});

// V13.176: az olvasmányok indexe és modulja az előtöltésben; a szövegek (reading/<id>.json?v=…) a leckékkel
// közös, cache-first tárba kerülnek (offline olvasható, ami egyszer letöltődött), a js/reading/ modulok nem.
it('az olvasmányok: az index előtöltve, a szöveg a leckék tárába kerül, a modul a statikus tárba', async () => {
  expect(local).toEqual(expect.arrayContaining(['reading_index.js', 'js/reading/text.js', 'js/reading/store.js', 'js/reading/views.js']));
  const vm = await import('node:vm');
  const handlers = {};
  const opened = [];
  const ctx = {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, location: { origin: 'https://nokedli25ttv.github.io' } },
    caches: { match: () => Promise.resolve(undefined), open: name => { opened.push(name); return Promise.resolve({ match: () => Promise.resolve(undefined), put: () => Promise.resolve(), keys: () => Promise.resolve([]), delete: () => Promise.resolve() }); } },
    fetch: () => Promise.resolve(new Response('{}')), URL, Request, Response, Headers, console
  };
  vm.runInNewContext(src, ctx);
  const courseCache = /const COURSE_CACHE = '([^']+)'/.exec(src)?.[1];
  const run = async url => {
    opened.length = 0;
    let p = null;
    handlers.fetch({ request: { method: 'GET', url, mode: 'cors', destination: '', headers: new Headers() }, respondWith: r => { p = r; } });
    await p;
    return [...opened];
  };
  const app = 'https://nokedli25ttv.github.io/LexiLearn/';
  expect(await run(`${app}reading/n5-ame-no-hi.json?v=abc`)).toEqual([courseCache]);
  expect(await run(`${app}js/reading/views.js?v=13.176`)).not.toContain(courseCache);
});

/* ── V13.178: verzióhű gyorsítótár, navigáció tárolás nélkül, verziókérdés, aktiválás ──────────────────────────
   A service worker egy hamis gyorsítótár-környezetben fut (név szerinti tárak, URL-kulcsok). A globális caches.match
   hívás hibát dob: a statikus kérés csak a saját verzió tárából jöhet. */
const BASE = 'https://nokedli25ttv.github.io/LexiLearn/';
const CACHE = /const CACHE_NAME = '([^']+)'/.exec(src)[1];
const SW_VERSION = CACHE.slice('lexilearn-v'.length).replace(/-/g, '.');
const externals = [...block.matchAll(/'(https:\/\/[^']+)'/g)].map(m => m[1]);

function makeCache(entries = {}) {
  const map = new Map(Object.entries(entries).map(([u, body]) => [new URL(u, BASE).href, body]));
  const strip = u => { const x = new URL(u); x.search = ''; return x.href; };
  const keyOf = req => new URL(typeof req === 'string' ? req : req.url, BASE).href;
  return {
    map, puts: [],
    match(req, opts = {}) {
      const u = keyOf(req);
      if (map.has(u)) return Promise.resolve(new Response(map.get(u)));
      if (opts.ignoreSearch) for (const [k, body] of map) if (strip(k) === strip(u)) return Promise.resolve(new Response(body));
      return Promise.resolve(undefined);
    },
    async put(req, res) { this.puts.push(keyOf(req)); map.set(keyOf(req), await res.text()); },
    keys: () => Promise.resolve([...map.keys()].map(url => ({ url }))),
    delete: req => Promise.resolve(map.delete(keyOf(req)))
  };
}

async function loadSw({ stores = {}, net = url => Promise.resolve(new Response(`hálózat:${url}`)) } = {}) {
  const vm = await import('node:vm');
  const handlers = {};
  const log = { fetched: [], deleted: [], claimed: 0, skipped: 0, order: [] };
  const caches = {
    open: name => { stores[name] ||= makeCache(); return Promise.resolve(stores[name]); },
    keys: () => Promise.resolve(Object.keys(stores)),
    delete: name => { log.deleted.push(name); log.order.push(`törölve:${name}`); delete stores[name]; return Promise.resolve(true); },
    match: () => { throw new Error('globális caches.match: a statikus kérés csak a saját verzió tárából jöhet'); }
  };
  const self = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    location: { origin: 'https://nokedli25ttv.github.io', href: `${BASE}sw.js` },
    skipWaiting: () => { log.skipped++; },
    clients: { claim: () => { log.claimed++; log.order.push('claim'); return Promise.resolve(); } }
  };
  const ctx = {
    self, caches, URL, Request, Response, Headers, console: { log() {}, warn() {} },
    fetch: req => { const u = typeof req === 'string' ? req : req.url; log.fetched.push(u); return net(u); }
  };
  vm.runInNewContext(src, ctx);
  const request = async (url, { mode = 'cors', destination = 'script' } = {}) => {
    let p = null;
    handlers.fetch({ request: { method: 'GET', url, mode, destination, headers: new Headers() }, respondWith: r => { p = r; } });
    if (!p) return null;
    const res = await p;
    await new Promise(r => setTimeout(r, 0)); // a háttérben futó cache.put is lefut
    return res ? await res.text() : undefined;
  };
  return { handlers, stores, log, request };
}

it('a service worker verziója a gyorsítótár nevéből jön, és egyezik az index.html ?v= paraméterével', () => {
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  expect(src).toContain("const VERSION = CACHE_NAME.slice('lexilearn-v'.length).replace(/-/g, '.');");
  expect(/js\/main\.js\?v=([^"]+)"/.exec(html)[1]).toBe(SW_VERSION);
});

it('a saját verziójú ?v= kérés az előtöltött fájlt kapja, hálózat nélkül (első megnyitás után offline is)', async () => {
  const sw = await loadSw({ stores: { [CACHE]: makeCache({ './style.css': 'előtöltött css', './js/app/sw.js': 'előtöltött modul' }) }, net: () => Promise.reject(new TypeError('offline')) });
  expect(await sw.request(`${BASE}style.css?v=${SW_VERSION}`, { destination: 'style' })).toBe('előtöltött css');
  expect(await sw.request(`${BASE}js/app/sw.js?v=${SW_VERSION}`)).toBe('előtöltött modul');
  expect(sw.log.fetched).toEqual([]);
  expect(sw.stores[CACHE].puts).toEqual([]);
});

it('más verziójú kérés a hálózatról jön, és nem kerül a gyorsítótárba (régi és új fájl nem keveredhet)', async () => {
  const sw = await loadSw({ stores: { [CACHE]: makeCache({ './js/app/sw.js': 'saját modul' }) } });
  expect(await sw.request(`${BASE}js/app/sw.js?v=1.0.0`)).toBe(`hálózat:${BASE}js/app/sw.js?v=1.0.0`);
  expect(sw.stores[CACHE].puts).toEqual([]);
  expect(await sw.request(`${BASE}js/app/sw.js?v=1.0.0`)).toBe(`hálózat:${BASE}js/app/sw.js?v=1.0.0`);
  expect(sw.log.fetched).toHaveLength(2);
});

it('verzió nélküli kérés: pontos egyezés a saját tárban, különben hálózat és tárolás; régi verzió tára nem használható', async () => {
  const old = 'lexilearn-v13-1';
  const sw = await loadSw({ stores: { [old]: makeCache({ './js/app/sw.js': 'régi modul', './icon-192.png': 'régi ikon' }), [CACHE]: makeCache({ './js/app/sw.js': 'saját modul' }) } });
  expect(await sw.request(`${BASE}js/app/sw.js`)).toBe('saját modul');
  expect(await sw.request(`${BASE}icon-192.png`, { destination: 'image' })).toBe(`hálózat:${BASE}icon-192.png`);
  expect(sw.stores[CACHE].puts).toEqual([`${BASE}icon-192.png`]);
  expect(await sw.request(`${BASE}icon-192.png`, { destination: 'image' })).toBe(`hálózat:${BASE}icon-192.png`);
  expect(sw.log.fetched).toEqual([`${BASE}icon-192.png`]);
  // a külső (engedélyezett) fájl ugyanígy a saját tárba kerül
  expect(await sw.request('https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js')).toMatch(/^hálózat:/);
  expect(sw.stores[CACHE].puts).toContain('https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js');
});

it('navigáció: hálózat először, a válasz nem kerül a gyorsítótárba; offline a saját verzió előtöltött lapja jön', async () => {
  let online = true;
  const sw = await loadSw({
    stores: { 'lexilearn-v13-1': makeCache({ './index.html': 'régi lap' }), [CACHE]: makeCache({ './index.html': 'előtöltött lap', './recover.html': 'előtöltött visszaállító' }) },
    net: url => (online ? Promise.resolve(new Response(`friss:${url}`)) : Promise.reject(new TypeError('offline')))
  });
  const nav = url => sw.request(url, { mode: 'navigate', destination: 'document' });
  expect(await nav(`${BASE}index.html`)).toBe(`friss:${BASE}index.html`);
  expect(await nav(`${BASE}`)).toBe(`friss:${BASE}`);
  expect(sw.stores[CACHE].puts).toEqual([]);
  online = false;
  expect(await nav(`${BASE}index.html`)).toBe('előtöltött lap');
  expect(await nav(`${BASE}`)).toBe('előtöltött lap');
  expect(await nav(`${BASE}index.html?lang=ja`)).toBe('előtöltött lap');
  expect(await nav(`${BASE}recover.html`)).toBe('előtöltött visszaállító');
});

it('verziókérdés (GET_VERSION): a válasz a saját verzió; a SKIP_WAITING továbbra is aktivál', async () => {
  const sw = await loadSw();
  const replies = [];
  sw.handlers.message({ data: { type: 'GET_VERSION' }, ports: [{ postMessage: m => replies.push(m) }] });
  expect(replies).toEqual([{ type: 'VERSION', version: SW_VERSION }]);
  expect(sw.log.skipped).toBe(0);
  sw.handlers.message({ data: { type: 'SKIP_WAITING' }, ports: [] });
  expect(sw.log.skipped).toBe(1);
  sw.handlers.message({ data: { type: 'GET_VERSION' }, ports: [] }); // port nélkül sem dob hibát
  sw.handlers.message({ data: null });
});

it('aktiválás: csak a régi verziók tára törlődik (a leckék és a vonássorrend tára marad), utána jön az átvétel', async () => {
  const kanjivg = /const KANJIVG_CACHE = '([^']+)'/.exec(src)[1];
  const course = /const COURSE_CACHE = '([^']+)'/.exec(src)[1];
  expect([kanjivg, course]).toEqual(['lexilearn-kanjivg-1', 'lexilearn-course-1']);
  const sw = await loadSw({ stores: { 'lexilearn-v13-1': makeCache(), [kanjivg]: makeCache(), [course]: makeCache(), [CACHE]: makeCache() } });
  let activating;
  sw.handlers.activate({ waitUntil: p => { activating = p; } });
  await activating;
  expect(sw.log.deleted).toEqual(['lexilearn-v13-1']);
  expect(Object.keys(sw.stores).sort()).toEqual([CACHE, course, kanjivg].sort());
  expect(sw.log.order).toEqual(['törölve:lexilearn-v13-1', 'claim']);
});

it('az index.html minden ?v= fájlja és a firebase-sync.js minden külső importja előtöltött (offline indulás)', () => {
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const versioned = [...new Set([...html.matchAll(/(?:src|href)="([^"?]+)\?v=/g), ...html.matchAll(/": "\.\/([^"?]+)\?v=/g)].map(m => m[1].replace(/^\.\//, '')))];
  expect(versioned.length).toBeGreaterThan(130);
  expect(versioned.filter(f => !local.includes(f))).toEqual([]);
  const fb = readFileSync(path.join(ROOT, 'firebase-sync.js'), 'utf8');
  const fbExternal = [...fb.matchAll(/from\s+["'](https:\/\/[^"']+)["']/g)].map(m => m[1]);
  expect(fbExternal).toHaveLength(3);
  expect(fbExternal.filter(u => !externals.includes(u))).toEqual([]);
  expect(local).toContain('recover.html');
});
