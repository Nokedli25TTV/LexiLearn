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
    caches: { match: () => Promise.resolve(undefined), open: () => Promise.resolve({ put: () => Promise.resolve() }) },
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
  expect(handled('https://cdnjs.cloudflare.com/ajax/libs/localforage/1.10.0/localforage.min.js')).toBe(true);
  expect(handled('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js')).toBe(true);
});

// V13.167: a telepítés a külső fájlt (localforage) CORS-kéréssel tölti a cache-be. A korábbi no-cors kérés átlátszatlan
// (0-s állapotú) választ adott, amit a cache.add() mindig elutasít: a tároló így sosem került a cache-be, és offline csak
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
  expect(added.map(r => [r.url, r.mode, r.credentials])).toEqual([['https://cdnjs.cloudflare.com/ajax/libs/localforage/1.10.0/localforage.min.js', 'cors', 'omit']]);
  expect(addedAll.map(r => r.url.slice(2))).toEqual(local);
  expect(addedAll.every(r => r.cache === 'reload')).toBe(true);
});

// V13.167: a zászlók a V13.166 óta az index.html SVG-i; a régi kiszolgálójuk (flagcdn.com) kikerült a listáról
it('a zászlók helyiek: a flagcdn.com kérését a service worker nem veszi át', async () => {
  const vm = await import('node:vm');
  const handlers = {};
  const ctx = {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, location: { origin: 'https://nokedli25ttv.github.io' } },
    caches: { match: () => Promise.resolve(undefined), open: () => Promise.resolve({ put: () => Promise.resolve() }) },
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
