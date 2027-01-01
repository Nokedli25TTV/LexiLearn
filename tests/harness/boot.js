// Az ES modul verzió elindítása a Vitest jsdom környezetében, ugyanolyan determinisztikus
// beállításokkal, mint amivel a régi app.js-ből a golden master készült.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { vi } from 'vitest';
import { ENV_SETUP_CODE, FIXED_NOW, makeRandom, bodyWithoutScripts } from './env.js';

// Node path/url (a jsdom környezet URL-je nem kezel file: sémát)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const abs = f => path.join(ROOT, f);
const read = f => readFileSync(abs(f), 'utf8');
export const DATA_FILES = ['data.js', 'japanese_words.js', 'jlpt_n3_words.js', 'dekiru.js', 'dekiru2.js', 'kanji_data.js', 'radicals_data.js', 'japanese_sentences.js', 'japanese_sentences2.js', 'japanese_sentences3.js', 'english_sentences2.js', 'word_notes.js', 'course_index.js', 'reading_index.js', 'grammar_n3.js', 'kanji_notes.js', 'data-registry.js'];

function listModules(dir) {
  return readdirSync(abs(dir)).flatMap(name => {
    const rel = `${dir}/${name}`;
    return statSync(abs(rel)).isDirectory() ? listModules(rel) : name.endsWith('.js') ? [rel] : [];
  });
}

/**
 * Felépíti az oldalt (index.html body), betölti az adatokat, importálja az összes modult
 * (a main.js-t utoljára, ez indítja az appot), és visszaadja az exportált függvényeket.
 * V13.178: readingFixtures: egy próbaszöveg-mappa (pl. 'tests/fixtures/reading-v178'). A szövegei a build
 * függvényeivel épülnek fel (tools/build-reading.mjs), az olvasmányok indexének végére kerülnek, a JSON-juk a
 * memóriából jön. Így a felület a valódi tartalom (reading-src/) érintése nélkül próbálható ki.
 * before(win): az adatok betöltése után, az app indulása előtt fut (pl. egy korábban elmentett állapot a tárba).
 * HB-04: mayFail: az indulás szándékosan elbukhat (hibás tár): ekkor a hibaképernyő megjelenéséig vár (started: false).
 * beforeStart(api): a modulok betöltése után, az indulás (js/main.js) előtt. Ugyanabban a tesztfájlban egy vi.resetModules()
 * után az app újra indítható, mint egy újratöltésnél; az adatszkriptek ilyenkor már bent vannak.
 */
export async function bootApp({ seed = 1, readingFixtures = null, before = null, beforeStart = null, mayFail = false } = {}) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(FIXED_NOW));

  let rnd = makeRandom(seed);
  Math.random = () => rnd();
  const reseed = n => { rnd = makeRandom(n); };

  const { body, bodyAttrs } = bodyWithoutScripts(read('index.html'));
  document.documentElement.setAttribute('data-theme', 'dark');
  document.body.innerHTML = body;
  const screenAttr = /data-screen="([^"]+)"/.exec(bodyAttrs);
  if (screenAttr) document.body.dataset.screen = screenAttr[1];

  vm.runInThisContext(ENV_SETUP_CODE);
  // Node 26 saját (kísérleti) localStorage-a --localstorage-file nélkül használhatatlan, és
  // eltakarja a jsdom-ét: memóriabeli Storage-ot adunk helyette (üres tár, mint a régi harnessben)
  if (!globalThis.localStorage || typeof globalThis.localStorage.getItem !== 'function') {
    const mem = new Map();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)),
      removeItem: k => mem.delete(k), clear: () => mem.clear(), key: i => [...mem.keys()][i] ?? null,
      get length() { return mem.size; } } });
  }
  if (typeof globalThis.requestAnimationFrame !== 'function') globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  if (!window.LEXI_DATA) for (const f of DATA_FILES) vm.runInThisContext(read(f), { filename: f });
  // V13.178: a próbaszövegek az index végére (hibás próbaszöveg esetén az indítás hibát dob)
  const fixtureTexts = new Map();
  if (readingFixtures) {
    const { indexEntry, readSources, wordsEntry } = await import('../../tools/build-reading.mjs');
    const index = window.LEXI_DATA.readingIndex, words = window.LEXI_DATA.readingWords;
    for (const x of readSources(abs(readingFixtures))) {
      if (x.check.errors.length) throw new Error(`Hibás próbaszöveg (${x.file}): ${x.check.errors.join('; ')}`);
      if (!index.some(m => m.id === x.t.id)) { index.push(indexEntry(x.t, x.text)); words[x.t.id] = wordsEntry(x.t); }
      fixtureTexts.set(`reading/${x.t.id}.json`, x.text);
    }
  }
  // V13.148: a leckék (course/<id>.json?v=…) a lemezről jönnek; V13.157: a Mondat-Mester mondatai
  // (mondat/sentences.json?v=…) is; V13.176: az olvasmányok (reading/<id>.json?v=…) is; minden más a valódi fetch-hez megy
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, ...rest) => {
    const u = String(url);
    const fx = fixtureTexts.get(u.split('?')[0]);
    if (fx) return { ok: true, status: 200, json: async () => JSON.parse(fx), text: async () => fx };
    if (u.startsWith('course/') || u.startsWith('mondat/') || u.startsWith('reading/')) {
      const text = read(u.split('?')[0]);
      return { ok: true, status: 200, json: async () => JSON.parse(text), text: async () => text };
    }
    return realFetch ? realFetch(url, ...rest) : Promise.reject(new Error('Nincs fetch'));
  };

  if (before) await before(window);
  const modules = listModules('js').filter(f => f !== 'js/main.js');
  const api = {};
  for (const f of modules) Object.assign(api, await import(/* @vite-ignore */ pathToFileURL(abs(f)).href));
  if (beforeStart) await beforeStart(api);
  await import(/* @vite-ignore */ pathToFileURL(abs('js/main.js')).href);
  // a betöltés végéig várunk, ne a mikrofeladatok számán múljon, hogy kész-e a Kezdőlap
  let started = true;
  if (mayFail) {
    started = await new Promise(ok => {
      const timer = setInterval(() => { if (document.getElementById('store-error')) { clearInterval(timer); ok(false); } }, 20);
      api.appLoaded.then(() => { clearInterval(timer); ok(true); });
    });
  } else await api.appLoaded;
  return { api, reseed, win: window, started };
}
