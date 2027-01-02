// Offline ellenőrzés valódi böngészőben (V13.167): az app hálózat nélkül is betölt, és a fő részei működnek.
//
//   npm run check:offline
//
// A menete:
//   1. Online, tiszta profillal: a service worker települ, átveszi az oldalt (V13.178: újratöltés nélkül, egyetlen
//      betöltéssel), és az előtöltési lista (sw.js, STATIC_ASSETS) minden fájlja a gyorsítótárban van, a Firebase SDK is.
//   2. Első offline kör, csak az app héjával: a helyi szerver leáll, a böngésző offline módba kerül, újratöltés.
//      V13.178: az index.html minden verziózott (?v=) fájlja és minden modul (az import map ?v= címén) a service
//      workerből jön, és a felhő-szinkron modulja (firebase-sync.js a Firebase SDK-val) is betölt.
//      A hat tanulási terület (Angol, Szókincs, Kandzsi, Radikál, Kana, V13.176-tól Olvasmányok) és a fő képernyők
//      megnyílnak, egy megtanult kártya offline elmentődik, és egy újabb offline újratöltés után is megvan. A még le nem
//      töltött lecke és olvasmány helyett hibaüzenet jön, az app nem omlik össze.
//   3. Újra online: a szokásos használat letölti a menet közben töltődő adatokat (az első megnyitott lecke az összes
//      leckét, a modulok a mondataikat, az első kandzsi kártya a vonássorrendet, a Kana mód a kanák vonásait, az
//      Olvasmányok könyvtára mind a tizennyolc szöveget).
//   4. Második offline kör: a lecke, a modulok körei, a dolgozat és a vonássorrend hálózat nélkül is megy; V13.172: a
//      félbehagyott kör (a Mondat-Mester és a lecke köre) offline újratöltés után is folytatható; V13.175: a félbehagyott
//      Lecke-zárás is, a lecke oldaláról, ugyanannál a kérdésnél; V13.176: egy olvasmány offline végigolvasható (Kana
//      nézet, fejezetek, Elolvastam), és az eredmény offline újratöltés után is megvan; V13.177: a szólap, a Megjelölöm, a
//      Szavak, a Nyelvtan és a kérdések offline is mennek, és a jelölés meg a kérdések eredménye offline újratöltés után is
//      megvan (a Szókincs fókusz listája is mutatja a jelölt szót); V13.178: a félbehagyott szövegértési próbálkozás
//      (n5-pan-no-mise) offline újratöltés után ugyanazzal a válaszsorrenddel és a válaszokkal folytatódik, közben nincs
//      eredmény, a befejezés egyszer számít, és a helyi mentés törlődik. Olvasmányok 2.0: offline mind a tizennyolc szöveg
//      megnyílik, és egy N3-as napló végigolvasható: állandó furigana, Lektorálatlan, szólap, válaszmagyarázat.
//   A spanyol (rejtett, fejlesztői kapcsolóval nyíló) tananyag nincs előtöltve: a 2. körben üzenet jön helyette, a kapcsolat
//   visszatérésekor magától letöltődik, és a 4. körben kapcsolat nélkül is tanulható. A többi lépés rejtett spanyollal fut.
//
// A külső szolgáltatások (kiejtés: Google TTS; felhő: Firebase; betűk: Google Fonts) offline nem érhetők el. Ezeket a
// jelentés külön sorolja, és nem számítanak hibának. A Firebase SDK három fájlja (www.gstatic.com) kivétel: az app
// előtölti, mert nélküle a firebase-sync.js offline be sem tölt. Ezek helyett a próba online egy helyi csonkot ad (a
// firebase-sync.js által használt nevekkel), így a próba nem függ a Google elérhetőségétől; offline a kérésük elbukik,
// tehát csak a service worker gyorsítótárából jöhetnek. Az app saját hibája: kezeletlen kivétel, konzolhiba, a saját
// címéről elbukott kérés, egy képernyő, ami nem jelent meg, vagy egy hiányzó fájl a gyorsítótárban. A tárolót adó
// localforage a tárolóból jön (vendor/, HB-04): offline a service worker adja, a cdnjs-hez menő kérés hiba.
//
// Kell hozzá a Playwright (fejlesztői függőség: npm ci) és a Chromium (npx playwright install chromium).
// Képek a lépésekről: SHOTS=<mappa>. Kilépési kód: 0, ha az app saját offline működése rendben van, különben 1.
/* global localforage, COURSE_INDEX, READING_INDEX -- a lapon belül futó kódban (page.evaluate): az app globálisai */
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, externalOf, isOldCdn, loadPlaywright, startServer } from './browser-lib.mjs';

const SHOTS = process.env.SHOTS ? path.resolve(process.env.SHOTS) : null;

// A service worker gyorsítótárai és az előtöltési lista, ahogy a sw.js-ben áll
const SW_SRC = readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const swConst = name => new RegExp(`const ${name} = '([^']+)'`).exec(SW_SRC)[1];
const CACHE_NAME = swConst('CACHE_NAME');
const COURSE_CACHE = swConst('COURSE_CACHE');
const KANJIVG_CACHE = swConst('KANJIVG_CACHE');
const ASSETS_BLOCK = SW_SRC.slice(SW_SRC.indexOf('const STATIC_ASSETS'), SW_SRC.indexOf('];', SW_SRC.indexOf('const STATIC_ASSETS')));
const STATIC_ASSETS = [...ASSETS_BLOCK.matchAll(/'((?:\.\/|https:)[^']+)'/g)].map(m => m[1]);

// V13.178: az index.html verziózott hivatkozásai (az import map nélkül) és a modulok, amelyeket a js/main.js és a
// firebase-sync.js statikusan betölt. Offline mind a service workerből jön.
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const INDEX_SRC = read('index.html');
const IM_AT = INDEX_SRC.indexOf('<script type="importmap">');
const INDEX_REST = IM_AT < 0 ? INDEX_SRC : INDEX_SRC.slice(0, IM_AT) + INDEX_SRC.slice(INDEX_SRC.indexOf('</script>', IM_AT));
const VERSIONED = [...INDEX_REST.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g)].map(m => m[1]);
const VERSION = /js\/main\.js\?v=([^"]+)"/.exec(INDEX_SRC)[1];
function importsOf(file) {
  const text = read(file);
  const specs = [
    ...[...text.matchAll(/(?:^|[;\n])\s*(?:import|export)\s[^;]*?\sfrom\s*['"]([^'"]+)['"]/g)].map(m => m[1]),
    ...[...text.matchAll(/(?:^|[;\n])\s*import\s*['"]([^'"]+)['"]/g)].map(m => m[1])
  ];
  return specs.map(spec => (/^https?:/.test(spec) ? spec : path.posix.normalize(path.posix.join(path.posix.dirname(file), spec))));
}
const MODULES = new Set();
const EXT_IMPORTS = new Set(); // a firebase-sync.js külső importjai: a Firebase SDK
for (const todo = ['js/main.js', 'firebase-sync.js']; todo.length;) {
  const f = todo.pop();
  if (MODULES.has(f)) continue;
  MODULES.add(f);
  for (const dep of importsOf(f)) (/^https?:/.test(dep) ? EXT_IMPORTS.add(dep) : todo.push(dep));
}
// A Firebase SDK helyi csonkja: ugyanazok a nevek, amelyeket a firebase-sync.js importál (kijelentkezett állapot)
const SDK_STUB = {
  'firebase-app.js': 'export function initializeApp(options) { return { options, stub: true }; }',
  'firebase-auth.js': 'export function getAuth(app) { return { app, currentUser: null }; }\nexport class GoogleAuthProvider {}\n'
    + 'export async function signInWithPopup() { throw new Error(\'offline próba: csonk\'); }\nexport async function signOut() {}\n'
    + 'export function onAuthStateChanged(auth, cb) { setTimeout(() => cb(null), 0); return () => {}; }',
  'firebase-firestore.js': 'export function getFirestore(app) { return { app }; }\nexport function doc() { return {}; }\n'
    + 'export async function getDoc() { return { exists: () => false, data: () => null }; }\n'
    + 'export async function runTransaction() {}\n'
    + 'export async function getDocFromServer() {}\n'
    + 'export function serverTimestamp() { return null; }\nexport function onSnapshot() { return () => {}; }'
};

// A külső szolgáltatások (Kiejtés, Felhő-szinkron, Betűtípusok), a helyi szerver és a Playwright betöltése:
// tools/browser-lib.mjs. Offline a külső szolgáltatás elérhetetlensége nem hiba.

/* ── Jelentés ─────────────────────────────────────────── */
const results = []; // { phase, name, ok, detail }
const issues = []; // az app saját hibái: { phase, step, kind, text }
const external = new Map(); // szolgáltatás → elbukott kérések száma
let phase = '';
let step = '';
let expectLocalFail = null; // a szándékosan offline kért, még le nem töltött fájl (a hibaüzenet ellenőrzése)
// Az első offline körben a menet közben töltődő tartalom (leckék, a modulok mondatai, vonássorrend) még nincs meg: ha
// az app a háttérben kéri, az nem hiba, csak feljegyezzük
const ON_DEMAND = /^(?:course|mondat|kanjivg|reading|n3|es)\//;
let onDemandMissing = null; // fájl → kérések száma (csak az első offline körben)

function note(kind, text) {
  issues.push({ phase, step, kind, text: String(text).slice(0, 300) });
}

async function check(name, fn) {
  step = name;
  const before = issues.length;
  let ok = false;
  let detail = '';
  try {
    const res = await fn();
    ok = res === true || (res && res.ok === true);
    if (res && typeof res === 'object' && res.detail) detail = res.detail;
    else if (!ok && res !== false) detail = JSON.stringify(res);
  } catch (e) {
    detail = String(e && e.message || e).split('\n')[0];
  }
  const own = issues.slice(before);
  if (own.length) { ok = false; detail = [detail, ...own.map(i => `${i.kind}: ${i.text}`)].filter(Boolean).join(' | '); }
  results.push({ phase, name, ok, detail });
  console.log(`  ${ok ? 'rendben' : 'HIBA   '}  ${name}${detail ? `  (${detail})` : ''}`);
  return ok;
}

async function main() {
  const pw = loadPlaywright();
  if (!pw) {
    console.error('Ehhez a Playwright kell: npm i -D playwright, majd npx playwright install chromium');
    process.exit(2);
  }
  let srv = await startServer();
  const PORT = srv.port;
  const BASE = `http://127.0.0.1:${PORT}/`;
  const isLocal = url => url.startsWith(BASE);
  let online = true;

  const browser = await pw.chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'allow' });
  // HB-04: a tárolást végző könyvtár a tárolóból jön, a cdnjs az egész próba alatt elérhetetlen
  await ctx.route(url => isOldCdn(url.href), route => { note('kérés a cdnjs-hez', route.request().url()); return route.abort('internetdisconnected'); });
  // V13.178: a Firebase SDK online a helyi csonk, offline elérhetetlen (lásd fent)
  for (const url of EXT_IMPORTS) {
    const stub = SDK_STUB[url.split('/').pop()];
    if (!stub) throw new Error(`ismeretlen külső import a firebase-sync.js-ben: ${url}`);
    await ctx.route(url, route => (online
      ? route.fulfill({ body: stub, contentType: 'text/javascript; charset=utf-8', headers: { 'access-control-allow-origin': '*' } })
      : route.abort('internetdisconnected')));
  }
  const page = await ctx.newPage();
  let loads = 0; // a lap betöltéseinek száma (V13.178: az első átvétel nem tölt újra)
  page.on('load', () => { loads++; });
  let versioned = null; // az offline indulás helyi ?v= válaszai: cím → { sw, status }
  let shot = 0;
  const snap = async name => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${String(++shot).padStart(2, '0')}-${name}.png`) }); } };

  page.on('pageerror', e => {
    const text = String(e && e.message || e);
    if (externalOf(text)) return;
    note('kivétel', text);
  });
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const text = m.text();
    if (/^Failed to load resource/.test(text)) return; // a kérések sorsát a requestfailed / response figyeli
    if (externalOf(text) || externalOf(m.location()?.url || '') || /firebase|firestore/i.test(text)) return;
    note('konzolhiba', text);
  });
  page.on('requestfailed', req => {
    const url = req.url();
    const svc = externalOf(url);
    if (svc) { if (!online) external.set(svc, (external.get(svc) || 0) + 1); return; }
    const local = isLocal(url) ? url.slice(BASE.length) : null;
    if (local && expectLocalFail && expectLocalFail.test(local)) return;
    if (local && onDemandMissing && ON_DEMAND.test(local)) { const f = local.split('?')[0]; onDemandMissing.set(f, (onDemandMissing.get(f) || 0) + 1); return; }
    if (isLocal(url)) note('elbukott kérés', `${url.replace(BASE, '/')} (${req.failure()?.errorText})`);
    else if (!online) external.set('Egyéb külső cím', (external.get('Egyéb külső cím') || 0) + 1);
  });
  page.on('response', res => {
    if (isLocal(res.url()) && res.status() >= 400) note('HTTP ' + res.status(), res.url().replace(BASE, '/'));
    if (versioned && isLocal(res.url()) && /\?v=/.test(res.url())) versioned.set(res.url().slice(BASE.length), { sw: res.fromServiceWorker(), status: res.status() });
  });

  const P = (fn, arg) => page.evaluate(fn, arg);
  const wait = ms => page.waitForTimeout(ms);
  // Vár, amíg a (lapon belül futó, akár aszinkron) feltétel teljesül; a waitForFunction az ígéretet rögtön igaznak venné.
  // Ha közben az oldal újratöltődik, az a kör nem számít, a következő újra kérdez.
  const until = async (fn, arg, ms = 30000) => {
    for (const end = Date.now() + ms; Date.now() < end; await wait(250)) {
      if (await P(fn, arg).catch(() => false)) return true;
    }
    return false;
  };
  const appReady = () => page.waitForFunction(() => typeof window.openAreaPicker === 'function' && typeof window.showScreen === 'function'
    && window.appData?.japanese?.words?.length > 0 && !!document.body.dataset.screen, null, { timeout: 30000 });
  // A gyorsítótár tartalma (a cím a lapon belüli útvonallal, a külső cím teljes egészében)
  const cacheKeys = name => P(async n => (await (await caches.open(n)).keys()).map(r => r.url), name);
  const rel = url => (isLocal(url) ? './' + url.slice(BASE.length).split('?')[0] : url);

  // Az aktív képernyő és a fejléc
  const view = () => P(() => {
    const scr = document.querySelector('.screen.active');
    return {
      screen: document.body.dataset.screen,
      id: scr?.id || null,
      text: (scr?.innerText || '').replace(/\s+/g, ' ').trim().length,
      lang: document.querySelector('#lang-pick .nav-pick-label')?.textContent.trim(),
      area: document.querySelector('#area-pick .nav-pick-label')?.textContent.trim(),
      kana: document.body.classList.contains('mode-kana')
    };
  });
  const goLang = async lang => {
    await page.click('#lang-pick');
    await page.click(`.nav-lang[data-lang="${lang}"]`);
    await wait(500);
  };
  const goArea = async area => {
    await page.click('#area-pick');
    await page.click(`.area-card[data-area="${area}"]`);
    await wait(500);
  };
  // V13.174: a Profil a fejléc fiókgombjáról nyílik, a többi fő képernyő az alsó menüből
  const goNav = async screen => {
    await page.click(screen === 'profile' ? '#account-btn' : `.bottom-nav .nav-item[data-screen="${screen}"]`);
    await wait(400);
  };
  const screenOk = (v, screen, minText = 30) => ({ ok: v.screen === screen && !!v.id && v.text >= minText, detail: `${v.screen}, ${v.id}, ${v.text} betű` });

  const goOffline = async () => {
    online = false;
    await srv.stop(); // a helyi cím nem válaszol: a kérés valóban nem ér célba
    await ctx.setOffline(true); // navigator.onLine = false, a külső címek sem érhetők el
  };
  const goOnline = async () => {
    srv = await startServer(PORT);
    await ctx.setOffline(false);
    online = true;
  };
  const reloadOffline = async () => {
    const res = await page.reload({ waitUntil: 'load' });
    await appReady();
    await wait(800);
    return { fromSw: !!res && res.fromServiceWorker(), status: res ? res.status() : null };
  };
  // A rejtett spanyol nyelv fejlesztői kapcsolója; újratöltés után él
  const showSpanish = async on => {
    await P(v => { if (v) localStorage.setItem('lexi_preview_spanish', '1'); else localStorage.removeItem('lexi_preview_spanish'); }, on);
    await page.reload({ waitUntil: 'load' });
    await appReady();
    await wait(800);
  };
  // A rejtett N3 próbavizsga (LL-036) ugyanígy; a lobbi, amikor a kérdései megjöttek, vagy kiderült, hogy nem érhetők el
  const showN3 = async on => {
    await P(v => { if (v) localStorage.setItem('lexi_preview_n3', '1'); else localStorage.removeItem('lexi_preview_n3'); }, on);
    await page.reload({ waitUntil: 'load' });
    await appReady();
    await wait(600);
  };
  const n3Lobby = async () => {
    await P(() => { window.setMode('japanese'); window.openExam('n3'); });
    await until(() => !!document.querySelector('#screen-exam #ex-start, #screen-exam .ex-retry-load'));
    return P(() => document.querySelector('#screen-exam .kana-start')?.innerText.replace(/\s+/g, ' ').trim() || '');
  };
  const esState = () => P(() => ({ words: window.appData.spanish.words.filter(w => w.hu).length, home: document.getElementById('screen-home').innerText.replace(/\s+/g, ' ') }));

  const AREAS = [
    { lang: 'english', area: 'english', label: 'Angol · Szókincs' },
    { lang: 'japanese', area: 'japanese', label: 'Japán · Szókincs' },
    { lang: 'japanese', area: 'kanji', label: 'Japán · Kandzsi' },
    { lang: 'japanese', area: 'radicals', label: 'Japán · Radikál' },
    { lang: 'japanese', area: 'kana', label: 'Japán · Kana' },
    { lang: 'japanese', area: 'reading', label: 'Japán · Olvasás' }
  ];
  const LANG_LABEL = { english: 'Angol', japanese: 'Japán' };
  const AREA_LABEL = { english: 'Szókincs', japanese: 'Szókincs', kanji: 'Kandzsi', radicals: 'Radikál', kana: 'Kana', reading: 'Olvasás' };
  const MAIN = [['home', 'Kezdőlap'], ['dashboard', 'Gyakorlás'], ['stats', 'Statisztika'], ['profile', 'Profil']];
  // V13.174: japán szókincsnél a Modulok is az alsó menüben
  // V13.176: az Olvasmányok területen nincs Gyakorlás
  const mainOf = area => (area === 'japanese' ? [MAIN[0], MAIN[1], ['modules', 'Modulok'], ...MAIN.slice(2)] : area === 'reading' ? MAIN.filter(([s]) => s !== 'dashboard') : MAIN);
  const rdState = id => P(i => window.appData.japanese.globalStats.reading?.texts?.[i] || null, id);

  /* ── 1. Online: telepítés ──────────────────────────── */
  phase = '1. Online, telepítés';
  console.log(`\n${phase} (${BASE})`);
  await page.goto(BASE + 'index.html', { waitUntil: 'load' });
  await check('az app betölt', async () => { await appReady(); return true; });
  await check('a service worker aktív és átveszi az oldalt, újratöltés nélkül (egyetlen betöltés, a navigáció „navigate”)', async () => {
    await until(async () => !!(await navigator.serviceWorker.ready).active && !!navigator.serviceWorker.controller);
    await wait(1500); // V13.178: az átvétel után sincs újratöltés (js/app/sw.js)
    await appReady();
    const r = await P(() => ({ ctrl: !!navigator.serviceWorker.controller, nav: performance.getEntriesByType('navigation')[0]?.type }));
    return { ok: r.ctrl && r.nav === 'navigate' && loads === 1, detail: `betöltés: ${loads}, navigáció: ${r.nav}` };
  });
  await check(`a felhő-szinkron modulja online betölt (firebase-sync.js, a Firebase SDK ${EXT_IMPORTS.size} fájlja a helyi csonkból)`, async () => {
    const r = await P(() => ({ api: typeof window.LexiFirebase?.triggerPush === 'function', conf: window.LexiFirebase?.isConfigured?.() }));
    return { ok: r.api && EXT_IMPORTS.size === 3, detail: `LexiFirebase: ${r.api}, beállítva: ${r.conf}` };
  });
  await check(`az előtöltési lista mind a ${STATIC_ASSETS.length} fájlja a gyorsítótárban (${CACHE_NAME})`, async () => {
    const have = new Set((await cacheKeys(CACHE_NAME)).map(rel));
    const missing = STATIC_ASSETS.filter(a => !have.has(a));
    return { ok: missing.length === 0, detail: missing.length ? `hiányzik: ${missing.join(', ')}` : '' };
  });
  await check('a tároló (localforage, IndexedDB) működik', () => P(async () => typeof localforage !== 'undefined' && localforage.driver() === 'asyncStorage'));
  await snap('online');

  /* ── 2. Első offline kör: az app héja ──────────────── */
  phase = '2. Offline, csak az app héja';
  console.log(`\n${phase}`);
  onDemandMissing = new Map();
  await goOffline();
  await check('újratöltés hálózat nélkül: az oldal a service workerből jön', async () => {
    versioned = new Map();
    const r = await reloadOffline();
    const onLine = await P(() => navigator.onLine);
    return { ok: r.fromSw && r.status === 200 && onLine === false, detail: `service worker: ${r.fromSw}, állapot: ${r.status}, navigator.onLine: ${onLine}` };
  });
  await check(`az offline indulás: az index.html ${VERSIONED.length} verziózott fájlja és ${MODULES.size} modulja (?v=${VERSION}) mind a service workerből jön`, async () => {
    const seen = versioned;
    versioned = null;
    const want = new Set([...VERSIONED, ...[...MODULES].map(f => `${f}?v=${VERSION}`)]);
    const missing = [...want].filter(u => !seen.has(u));
    const bad = [...seen].filter(([, x]) => !x.sw || x.status !== 200).map(([u, x]) => `${u} (${x.sw ? 'sw' : 'nem sw'}, ${x.status})`);
    return { ok: missing.length === 0 && bad.length === 0, detail: `${seen.size} válasz${missing.length ? `; nem jött: ${missing.slice(0, 5).join(', ')}` : ''}${bad.length ? `; ${bad.slice(0, 5).join(', ')}` : ''}` };
  });
  await check('a felhő-szinkron modulja offline is betölt (a Firebase SDK a gyorsítótárból): window.LexiFirebase megvan', async () => {
    const r = await P(() => ({ api: typeof window.LexiFirebase?.triggerPush === 'function' }));
    return { ok: r.api, detail: `LexiFirebase: ${r.api}` };
  });
  await check('a tárolást végző könyvtár a tárolóból jön, offline is, és nincs hibaképernyő (HB-04)', () => P(() => {
    const got = performance.getEntriesByType('resource').map(r => r.name).filter(n => /localforage/.test(n));
    return got.length === 1 && got[0] === `${location.origin}/vendor/localforage-1.10.0.min.js` && !document.getElementById('store-error');
  }));
  await check('a tároló offline is működik', () => P(async () => typeof localforage !== 'undefined' && localforage.driver() === 'asyncStorage' && Array.isArray(await localforage.keys())));
  await snap('offline-start');

  for (const a of AREAS) {
    await check(`${a.label}: a terület megnyílik`, async () => {
      if ((await view()).lang !== LANG_LABEL[a.lang]) await goLang(a.lang);
      if ((await view()).area !== AREA_LABEL[a.area]) await goArea(a.area);
      const v = await view();
      return { ok: v.lang === LANG_LABEL[a.lang] && v.area === AREA_LABEL[a.area] && v.kana === (a.area === 'kana') && v.screen === 'home', detail: `${v.lang} · ${v.area}, ${v.screen}` };
    });
    for (const [screen, label] of mainOf(a.area)) {
      await check(`${a.label}: ${label}`, async () => { await goNav(screen); return screenOk(await view(), screen); });
    }
    await snap(`offline-${a.area}`);
  }
  await goArea('japanese');
  await goNav('home');
  for (const [screen, label] of [['path', 'Tanulási út'], ['exam', 'Dolgozatok'], ['lessons', 'Leckék'], ['grammar', 'Nyelvtan'], ['week', 'A hét']]) {
    await check(`Japán: ${label}`, async () => { await P(s => window.showScreen(s), screen); await wait(500); return screenOk(await view(), screen); });
  }
  await snap('offline-path');

  await check('kiejtés offline: a tanulókártya hangja nem akasztja meg az appot (a hang külső szolgáltatás)', async () => {
    await P(() => window.showScreen('home'));
    await P(() => window.startLearnSession());
    await wait(600);
    await page.click('#screen-practice [onclick="speakLearnWord()"]');
    await wait(2500);
    const v = await view();
    return { ok: v.screen === 'practice' && (await page.locator('#learn-card').count()) === 1, detail: v.screen };
  });
  await check('egy új szó megtanulása offline elmentődik, és újratöltés után is megvan', async () => {
    const words = () => P(async () => JSON.stringify(await localforage.getItem('lexi_words')));
    const before = await words();
    await page.click(`#screen-practice [onclick="learnSwipe('right')"]`);
    await wait(1500);
    const saved = await words();
    await reloadOffline();
    const reloaded = await words();
    return { ok: saved !== before && reloaded === saved, detail: `mentve: ${saved !== before}, újratöltés után megvan: ${reloaded === saved}` };
  });

  await check('a még le nem töltött lecke: hibaüzenet, az app nem omlik össze', async () => {
    expectLocalFail = /^course\//;
    await P(() => window.showScreen('path'));
    await wait(300);
    const ok = await P(() => window.startPathStep('l1-lesson'));
    await wait(800);
    const st = await P(() => ({
      reader: (document.querySelector('.gr-reader.open')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120),
      toast: document.getElementById('toast')?.textContent.trim() || ''
    }));
    await snap('offline-lesson-missing');
    await P(() => window.closeGrammar && window.closeGrammar());
    expectLocalFail = null;
    const msg = /Nem sikerült|nem érhető el|offline|hálózat|internet/i.test(st.reader + ' ' + st.toast);
    return { ok: ok === false && msg, detail: `indult: ${ok}, üzenet: ${st.reader || st.toast}` };
  });

  await check('a még le nem töltött olvasmány: üzenet és vissza gomb, az app nem omlik össze', async () => {
    expectLocalFail = /^reading\//;
    await goArea('reading');
    await page.click('[data-text="n5-ame-no-hi"]');
    await wait(800);
    const st = await P(() => ({ screen: document.body.dataset.screen, msg: document.querySelector('#reader-root .rd-error')?.innerText.replace(/\s+/g, ' ').trim() || '' }));
    await snap('offline-reading-missing');
    await page.click('#reader-root .rd-error .btn-quiet');
    await wait(400);
    const back = await P(() => document.body.dataset.screen);
    await goArea('japanese');
    expectLocalFail = null;
    return { ok: st.screen === 'reader' && /még nincs letöltve/.test(st.msg) && back === 'home', detail: `${st.screen}: ${st.msg}; vissza: ${back}` };
  });

  await check('a még le nem töltött N3 próbavizsga: üzenet és Újra gomb, az app nem omlik össze (LL-036)', async () => {
    await showN3(true);
    const first = await n3Lobby();
    await page.click('#screen-exam .ex-retry-load');
    await wait(500);
    const again = await n3Lobby();
    await snap('offline-n3-missing');
    await P(() => window.showScreen('home'));
    const FAIL = /A vizsga kérdései most nem töltődtek be\. Ellenőrizd az internetkapcsolatot/;
    return { ok: FAIL.test(first) && FAIL.test(again), detail: again };
  });

  await check('a még le nem töltött spanyol tananyag: üzenet és Újra gomb, az app nem omlik össze', async () => {
    await showSpanish(true);
    await goLang('spanish');
    const FAIL = 'A spanyol tananyag első letöltéséhez kapcsolat kell.';
    const first = await esState();
    await page.click('#screen-home .home-note .menu-link');
    await wait(500);
    const again = await esState();
    for (const [screen] of mainOf('spanish')) { await goNav(screen); const v = screenOk(await view(), screen); if (!v.ok) return v; }
    await P(() => window.showScreen('modules'));
    const modules = await P(() => document.getElementById('modules-body').innerText.replace(/\s+/g, ' '));
    await goNav('home');
    await snap('offline-spanish-missing');
    return { ok: first.words === 0 && first.home.includes(FAIL) && again.home.includes(FAIL) && /nyelvtan első letöltéséhez kapcsolat kell.*Újra/.test(modules), detail: `${first.words} szó; ${FAIL}; Modulok: ${modules}` };
  });

  if (onDemandMissing.size) console.log(`  (még le nem töltött tartalom, a háttérben kérve: ${[...onDemandMissing.keys()].join(', ')})`);
  const pendingInfo = [...onDemandMissing.keys()];
  onDemandMissing = null;

  /* ── 3. Újra online: a menet közben töltődő adatok ─── */
  phase = '3. Újra online, a szokásos használat';
  console.log(`\n${phase}`);
  await goOnline();
  await check('a kapcsolat visszatérésekor a nyitott spanyol terület magától letölti a tananyagát, és a gyorsítótárba kerül', async () => {
    const ready = await until(() => window.appData.spanish.words.filter(w => w.hu).length === 144);
    // A szavak után a háttérben a nyelvtan, az igék és a tizenkét lecke feladatai is
    const files = async () => (await cacheKeys(COURSE_CACHE)).filter(u => /\/es\/(lessons\/)?[\w-]+\.json/.test(u)).map(u => u.split('/es/')[1].split('?')[0]).sort();
    const want = ['grammar.json', ...Array.from({ length: 12 }, (_, i) => `lessons/es${String(i + 1).padStart(3, '0')}.json`), 'verbs.json', 'words.json'].join();
    for (let i = 0; i < 100 && (await files()).join() !== want; i++) await wait(100);
    const es = await esState(), have = await files();
    await goLang('japanese');
    await showSpanish(false);
    await page.click('#lang-pick');
    const langs = await page.locator('#lang-sheet-list .nav-lang').count();
    await page.click('#lang-sheet-list .nav-lang[data-lang="japanese"]');
    await wait(300);
    return { ok: ready && /Új szavak tanulása/.test(es.home) && have.join() === want && langs === 2, detail: `${es.words} szó, ${have.length} fájl; a kapcsoló nélkül ${langs} nyelv` };
  });
  await check('az első megnyitott lecke után az összes lecke letöltődik (offline olvasáshoz)', async () => {
    await P(() => window.showScreen('path'));
    const opened = await P(() => window.startPathStep('l1-lesson')); // a tanulási út első leckéje az olvasóban
    const total = await P(() => (typeof COURSE_INDEX !== 'undefined' ? COURSE_INDEX.length : 0));
    await until(async ([n, want]) => (await (await caches.open(n)).keys()).filter(r => r.url.includes('/course/')).length >= want, [COURSE_CACHE, total], 60000);
    await P(() => window.closeGrammar());
    const have = (await cacheKeys(COURSE_CACHE)).filter(u => u.includes('/course/')).length;
    return { ok: opened === true && total > 0 && have >= total, detail: `${have}/${total} lecke` };
  });
  await check('a modulok adatai letöltődnek (Mondat-Mester, Nyelvtani minták, Hallás)', async () => {
    for (const id of ['first-sentences', 'l1-patterns', 'final-pro']) {
      await P(() => window.showScreen('path'));
      await P(s => window.startPathStep(s), id);
      await wait(600);
    }
    await P(() => window.showScreen('home'));
    const have = (await cacheKeys(COURSE_CACHE)).filter(u => u.includes('/mondat/')).map(u => u.split('/mondat/')[1].split('?')[0]).sort();
    return { ok: ['listening.json', 'patterns.json', 'sentences.json'].every(f => have.includes(f)), detail: have.join(', ') };
  });
  await check('az első kandzsi kártya letölti a vonássorrendet (minden szint), a Kana mód a kanákét', async () => {
    await goArea('kanji');
    await P(() => window.startLearnSession());
    await wait(600);
    await page.click('#learn-card'); // a megfordított kártyán a vonássorrend: az első betölti a többi szintet is
    await wait(800);
    await P(() => window.showScreen('home'));
    await goArea('kana');
    const want = ['kana.json', 'n1.json', 'n2.json', 'n3.json', 'n4.json', 'n5.json', 'radicals.json'];
    await until(async ([n, k]) => (await (await caches.open(n)).keys()).length >= k, [KANJIVG_CACHE, want.length]);
    const files = (await cacheKeys(KANJIVG_CACHE)).map(u => u.split('/kanjivg/')[1]).sort();
    await goArea('japanese');
    return { ok: want.every(f => files.includes(f)), detail: files.join(', ') };
  });

  await check('az N3 próbavizsga az első online megnyitáskor letölti a kérdéseit, és a gyorsítótárba kerülnek (LL-036)', async () => {
    const cta = await n3Lobby();
    const have = (await cacheKeys(COURSE_CACHE)).filter(u => /\/n3\/[\w-]+\.json/.test(u));
    await P(() => window.showScreen('home'));
    return { ok: cta === 'Kezdés · 74 kérdés' && have.length === 1, detail: `${cta}; ${have.map(u => u.split('/').pop()).join(', ')}` };
  });

  await check('az Olvasmányok könyvtára online letölti mind a tizennyolc szöveget (offline olvasáshoz)', async () => {
    await goArea('reading');
    const total = await P(() => document.querySelectorAll('#reading-home .rd-row').length);
    await until(async ([n, want]) => (await (await caches.open(n)).keys()).filter(r => /\/reading\/[\w-]+\.json/.test(r.url)).length >= want, [COURSE_CACHE, total], 60000);
    const have = (await cacheKeys(COURSE_CACHE)).filter(u => /\/reading\/[\w-]+\.json/.test(u)).length;
    await goArea('japanese');
    return { ok: total === 18 && have === total, detail: `${have}/${total} olvasmány` };
  });

  /* ── 4. Második offline kör: a letöltött tartalom ──── */
  phase = '4. Offline, a letöltött tartalommal';
  console.log(`\n${phase}`);
  await goOffline();
  await check('újratöltés hálózat nélkül', async () => { const r = await reloadOffline(); return { ok: r.fromSw && r.status === 200, detail: `service worker: ${r.fromSw}` }; });
  if (!(await view()).lang?.startsWith('Jap')) await goLang('japanese');
  if ((await view()).area !== 'Szókincs') await goArea('japanese');
  const PATH_STEPS = [
    ['l1-lesson', 'reader', 'lecke magyarázata (olvasó)'],
    ['first-sentences', 'sentencequiz', 'Mondat-Mester köre'],
    ['l1-patterns', 'patternsquiz', 'Nyelvtani minták köre'],
    ['final-pro', 'listeningquiz', 'Hallás (Pro) köre'],
    ['production', 'productionquiz', 'Szabad fordítás köre'],
    ['l2-read', 'coursequiz', 'olvasás köre'],
    ['basic-verbs', 'masuquiz', 'Alap igék köre'],
    ['l4-lesson', 'reader', 'egy másik lecke (az előtöltésből)'],
    ['n5', 'exam', 'N5 próbavizsga (lobbi)'],
    ['kana-hira', 'kanaquiz', 'Hiragana köre']
  ];
  for (const [id, want, label] of PATH_STEPS) {
    await check(`Tanulási út: ${label}`, async () => {
      await P(() => { if (document.querySelector('.gr-reader.open')) window.closeGrammar(); if (document.body.classList.contains('mode-kana')) window.setMode('japanese'); window.showScreen('path'); });
      await wait(200);
      const ok = await P(s => window.startPathStep(s), id);
      await wait(700);
      const st = await P(() => ({
        reader: !!document.querySelector('.gr-reader.open'),
        readerText: (document.querySelector('.gr-reader.open')?.innerText || '').replace(/\s+/g, ' ').trim().length,
        screen: document.body.dataset.screen
      }));
      const got = st.reader ? 'reader' : st.screen;
      if (id === 'l1-lesson') await snap('offline-lesson');
      return { ok: ok === true && got === want && (!st.reader || st.readerText > 200), detail: `${got}${st.reader ? `, ${st.readerText} betű` : ''}` };
    });
  }
  // V13.172: a félbehagyott kör offline újratöltés után is folytatható (a modul adata és a lecke a gyorsítótárból)
  const reset = () => P(() => { if (document.querySelector('.gr-reader.open')) window.closeGrammar(); if (document.body.classList.contains('mode-kana')) window.setMode('japanese'); });
  // a kör azonossága a mentésből: a folytatás után a következő válasz ugyanazokat a kérdéseket menti
  const saved = key => P(k => JSON.parse(localStorage.getItem(`lexi_round_${k}`) || 'null'), key);
  await check('félbehagyott kör offline: Mondat-Mester, Kilépés, újratöltés, Folytatom ugyanazokkal a mondatokkal', async () => {
    await reset();
    await P(() => window.openSentenceScreen());
    await page.waitForFunction(() => !!document.querySelector('#screen-sentence .cta-learn'), null, { timeout: 20000 });
    await P(() => window.startSentenceRound());
    await wait(300);
    await P(() => window.sentenceDontKnow());
    const ids = JSON.stringify((await saved('sentence'))?.resume?.ids);
    await P(() => window.quitSentenceQuiz());
    await wait(500);
    const r = await reloadOffline();
    await P(() => window.openSentenceScreen());
    await page.waitForFunction(() => !!document.querySelector('#screen-sentence .rr-resume'), null, { timeout: 20000 });
    const ok = await P(() => window.resumeRound('sentence'));
    await wait(300);
    const screen = await P(() => document.body.dataset.screen);
    await P(() => window.sentenceDontKnow());
    const after = await saved('sentence');
    await P(() => { window.quitSentenceQuiz(); window.discardRound('sentence'); });
    return { ok: r.fromSw && ok === true && screen === 'sentencequiz' && JSON.stringify(after?.resume?.ids) === ids && after?.where?.done === 2, detail: `${screen}, ${after?.where?.done} válasz` };
  });
  await check('félbehagyott kör offline: a lecke ellenőrző köre, Kilépés, újratöltés, Folytatom ugyanazokkal a kérdésekkel', async () => {
    await reset();
    await P(() => window.showScreen('grammar'));
    await P(() => window.openGrammar(4, 'rounds'));
    await wait(500);
    await P(() => { window.startCourseRound(4, 'check'); window.courseQuizPick(0); });
    const cards = JSON.stringify((await saved('lesson'))?.resume?.cards);
    await P(() => window.quitCourseQuiz());
    await wait(500);
    const r = await reloadOffline();
    await P(() => window.showScreen('grammar'));
    const ok = await P(() => window.resumeRound('lesson'));
    await wait(300);
    const screen = await P(() => document.body.dataset.screen);
    await P(() => window.courseQuizPick(0));
    const after = await saved('lesson');
    await P(() => { window.quitCourseQuiz(); window.discardRound('lesson'); });
    await wait(300);
    return { ok: r.fromSw && ok === true && screen === 'coursequiz' && JSON.stringify(after?.resume?.cards) === cards && after?.resume?.idx === 2, detail: `${screen}, ${after?.resume?.idx} válasz` };
  });
  // V13.175: a félbehagyott Lecke-zárás (a lecke szavai megtanultak) offline újratöltés után a lecke oldaláról folytatható
  await check('félbehagyott Lecke-zárás offline: 3 válasz, Kilépés, újratöltés, a lecke oldalán „Folyamatban”, Folytatás ugyanannál a kérdésnél', async () => {
    await reset();
    await P(async () => {
      const m = await import('./js/practice/lesson-test.js');
      window.setMode('japanese');
      m.lessonTestWords(41).forEach(w => { w.stats = { ...(w.stats || {}), practiceLearnedAt: '2026-01-01' }; });
      await window.saveWords();
      window.openLessonTests(41);
      window.startLessonTestFromScreen();
    });
    await wait(300);
    for (let i = 0; i < 3; i++) {
      await P(() => document.querySelector('#screen-practice .dont-know')?.click());
      await wait(150);
      await P(() => window.manualNextQuestion());
      await wait(150);
    }
    const now = () => P(() => { const p = window.appData.japanese.practice || {}; return { runId: p.runId, idx: p.currentIdx, id: p.roundWords?.[p.currentIdx], screen: document.body.dataset.screen }; });
    const before = await now();
    await P(() => window.confirmQuit());
    await wait(800);
    const r = await reloadOffline();
    await P(() => window.openLessonTests(41));
    await wait(300);
    const card = await P(() => ({
      title: document.querySelector('#screen-lessons .lt-run-title')?.textContent.replace(/\s+/g, ' ').trim() || '',
      cta: document.querySelector('#screen-lessons .lt-run .cta-learn')?.textContent.replace(/\s+/g, ' ').trim() || ''
    }));
    await P(() => window.startLessonTestFromScreen());
    await wait(300);
    const after = await now();
    await P(() => { window.confirmQuit(); window.discardPracticeRun(); window.showScreen('home'); });
    await wait(300);
    return {
      ok: r.fromSw && before.idx === 3 && card.title === 'Folyamatban · 0 / 3 részkör kész' && card.cta === 'Folytatás · 1. részkör'
        && after.screen === 'practice' && after.runId === before.runId && after.idx === 3 && after.id === before.id,
      detail: `${card.title}; ${card.cta}; ${after.screen}, a ${after.idx + 1}. kérdés, ugyanaz a szó: ${after.id === before.id}`
    };
  });
  await P(() => { if (document.querySelector('.gr-reader.open')) window.closeGrammar(); if (document.body.classList.contains('mode-kana')) window.setMode('japanese'); window.showScreen('home'); });
  await check('olvasmány offline: Kana nézet, három fejezet, Elolvastam; offline újratöltés után Elolvasva', async () => {
    await goArea('reading');
    await page.click('[data-text="n4-yama-no-ue-no-mise"]');
    await wait(600);
    await page.click('#reader-root .rd-tools .segmented button:nth-child(2)');
    await wait(200);
    const kana = await P(() => document.querySelector('#rd-c1-p1 .rd-ja')?.textContent || '');
    for (let i = 0; i < 2; i++) { await page.click('#reader-root .rd-next'); await wait(300); }
    await page.click('#reader-root .rd-done');
    await wait(1200);
    await reloadOffline();
    const st = await rdState('n4-yama-no-ue-no-mise');
    const status = await P(() => document.querySelector('[data-text="n4-yama-no-ue-no-mise"] .rd-status')?.textContent.trim() || '');
    await snap('offline-reading-done');
    await P(() => window.setReadingScript('kanji'));
    await goArea('japanese');
    return { ok: kana.startsWith('なつやすみに、') && st?.s === 'done' && st.n === 1 && status === 'Elolvasva', detail: `${kana.slice(0, 20)}; ${JSON.stringify(st)}; ${status}` };
  });
  // Olvasmányok 2.0: a könyvtár minden szövege megnyílik hálózat nélkül; egy új, N3-as szöveg minden új eleme offline is megvan
  await check('mind a tizennyolc olvasmány megnyílik offline; az N3-as napló négy fejezete furiganával, Lektorálatlan jelöléssel, válaszmagyarázattal; offline újratöltés után Elolvasva', async () => {
    const SNS = 'n3-sns-to-wakamono';
    await goArea('reading');
    const opened = await P(async () => {
      const out = [];
      for (const m of READING_INDEX) {
        await window.openReading(m.id);
        out.push([m.id, document.querySelectorAll('#reader-root .rd-ja').length === m.ch[0].paras.length || !!document.querySelector('#reader-root .rd-prev'), !!document.querySelector('#reader-root .rd-title-hu .rd-unrev') === (m.review === 'none')]);
      }
      window.readingBack();
      return out;
    });
    const bad = opened.filter(x => !x[1] || !x[2]).map(x => x[0]);
    await page.click(`[data-text="${SNS}"]`);
    await wait(600);
    const rubyHere = () => P(() => document.querySelectorAll('#reader-root .rd-ja ruby rt').length);
    const ruby = [await rubyHere()];
    await page.click('#rd-c1-p1 .rd-w');
    await wait(300);
    const meaning = await P(() => document.querySelector('#rd-word-body .wi-meaning')?.textContent.trim() || '');
    await page.keyboard.press('Escape');
    await wait(200);
    await page.click('#rd-q-0 .rd-opt[onclick$=", 0)"]');
    await wait(200);
    const why = await P(() => document.querySelector('#rd-q-0 .rd-q-why')?.textContent.trim() || '');
    // a fejezet többi kérdése is megválaszolva: a félbehagyott állás az eszközön maradna, és a lenti próba üres tárat vár
    for (let i = 1; i < await P(() => document.querySelectorAll('#rd-quiz .rd-q').length); i++) { await page.click(`#rd-q-${i} .rd-opt[onclick$=", 0)"]`); await wait(200); }
    for (let i = 0; i < 3; i++) { await page.click('#reader-root .rd-next'); await wait(300); ruby.push(await rubyHere()); }
    await snap('offline-reading-n3');
    await page.click('#reader-root .rd-done');
    await wait(1200);
    await reloadOffline();
    const st = await rdState(SNS);
    const status = await P(i => document.querySelector(`[data-text="${i}"] .rd-status`)?.textContent.trim() || '', SNS);
    await goArea('japanese');
    return { ok: opened.length === 18 && !bad.length && ruby.join() === '0,3,3,1' && meaning.length > 1 && why.includes('「') && st?.s === 'done' && status === 'Elolvasva',
      detail: `${opened.length} szöveg, hibás: ${bad.join(', ') || 'nincs'}; furigana fejezetenként: ${ruby.join(', ')}; ${meaning}; ${why.slice(0, 40)}; ${status}` };
  });
  // V13.177: az interaktív olvasás hálózat nélkül: a szólap, a Megjelölöm (a japán szókártya), a Szavak, a Nyelvtan és a
  // kérdések; offline újratöltés után a jelölés és a kérdések eredménye megvan, a Szókincs fókusz listája is mutatja
  await check('interaktív olvasás offline: szólap, Megjelölöm, Szavak, Nyelvtan, kérdések; offline újratöltés után a jelölés, az eredmény és a Szókincs fókusz listája megvan', async () => {
    const ame = () => P(() => window.appData.japanese.words.find(w => w.en === 'あめ'));
    await goArea('reading');
    await page.click('[data-text="n5-ame-no-hi"]');
    await wait(600);
    await page.click('#rd-c1-p1 .rd-w[data-i="4"]');
    await wait(300);
    const sheet = await P(() => ({
      open: document.getElementById('rd-word-modal').classList.contains('open'),
      title: document.getElementById('rd-word-title')?.textContent.trim(), meaning: document.querySelector('#rd-word-body .wi-meaning')?.textContent.trim()
    }));
    await page.click('#rd-word-modal .rd-flag');
    await wait(300);
    const pressed = await P(() => document.querySelector('#rd-word-modal .rd-flag')?.getAttribute('aria-pressed'));
    await page.keyboard.press('Escape');
    await wait(200);
    await page.click('#rd-c1-p1 .rd-words-btn');
    await page.click('#rd-c1-p3 .rd-note-btn');
    const panels = await P(() => ({ words: document.querySelectorAll('#rd-words-c1-p1 .rd-wrow').length, notes: document.querySelectorAll('#rd-notes-c1-p3 .rd-note').length }));
    for (let i = 0; i < 3; i++) await page.click(`#rd-q-${i} .rd-opt[onclick$=", 0)"]`);
    await wait(300);
    const result = await P(() => document.getElementById('rd-quiz-result')?.textContent.replace(/\s+/g, ' ').trim() || '');
    await snap('offline-reading-quiz');
    await reloadOffline();
    const tag = await P(() => document.querySelector('[data-text="n5-ame-no-hi"] .rd-qtag')?.textContent.trim() || '');
    const q = await P(() => window.appData.japanese.globalStats.reading.texts['n5-ame-no-hi']?.q?.c1 || null);
    const card = await ame();
    await page.click('[data-text="n5-ame-no-hi"]');
    await wait(600);
    await page.click('#rd-c1-p1 .rd-w[data-i="4"]');
    await wait(300);
    const after = await P(() => document.querySelector('#rd-word-modal .rd-flag')?.getAttribute('aria-pressed'));
    await P(() => { window.closeReadingWord(); window.readingBack(); });
    await goArea('japanese');
    await P(() => { window.showScreen('dashboard'); window.setListFilter('__lesson:8'); });
    await wait(400);
    const rows = await P(() => [...document.querySelectorAll('#word-list .word-row')].map(r => r.dataset.id));
    await P(() => { window.setListFilter('all'); window.showScreen('home'); });
    return {
      ok: sheet.open && sheet.title === '雨' && sheet.meaning === 'eső' && pressed === 'true' && panels.words === 7 && panels.notes === 1 && result.startsWith('3 / 3 helyes válasz')
        && tag === 'Kérdések 3/3' && q?.l?.k === 3 && q?.a?.n === 3 && card?.lessonFocus === true && after === 'true' && rows.length === 1 && rows[0] === card.id,
      detail: `${sheet.title}: ${sheet.meaning}; jelölve: ${pressed}; ${panels.words} szó, ${panels.notes} megjegyzés; ${result}; újratöltés után: ${tag}, jelölve: ${after}; Szókincs: ${rows.join(',')}`
    };
  });
  // V13.178: a félbehagyott szövegértési próbálkozás az eszközön marad (localStorage), hálózat nélkül is: offline
  // újratöltés után ugyanazzal a válaszsorrenddel és a válaszokkal folytatódik, közben nincs eredmény; a befejezés egyszer
  // számít, és a helyi mentés törlődik
  await check('félbehagyott szövegértés offline (V13.178): két válasz, offline újratöltés: a könyvtárban nincs eredmény, a válaszsorrend és a válaszok visszajönnek; a befejezés egyszer menti (3/4), a helyi mentés törlődik, a könyvtárban Kérdések 3/4', async () => {
    const PAN = 'n5-pan-no-mise', KEY = 'lexi_reading_attempts_v1';
    const state = () => P(() => [...document.querySelectorAll('#rd-quiz .rd-q')].map(li => ({
      order: [...li.querySelectorAll('.rd-opt')].map(b => Number(/,\s*(\d+)\)$/.exec(b.getAttribute('onclick'))?.[1])),
      st: li.classList.contains('is-right') ? 'right' : li.classList.contains('is-wrong') ? 'wrong' : '-',
      done: [...li.querySelectorAll('.rd-opt')].every(b => b.disabled)
    })));
    const tag = () => P(i => document.querySelector(`[data-text="${i}"]`) ? document.querySelector(`[data-text="${i}"] .rd-qtag`)?.textContent.trim() || 'nincs' : 'nincs sor', PAN);
    await goArea('reading');
    await page.click(`[data-text="${PAN}"]`);
    await wait(600);
    const order = JSON.stringify((await state()).map(x => x.order));
    await page.click('#rd-q-0 .rd-opt[onclick$=", 0)"]');
    await page.click('#rd-q-1 .rd-opt[onclick$=", 1)"]');
    await wait(300);
    const e = await P(([k, id]) => JSON.parse(localStorage.getItem(k) || 'null')?.[`${id}/c1`] || null, [KEY, PAN]);
    const r = await reloadOffline();
    const halfTag = await tag();
    await page.click(`[data-text="${PAN}"]`);
    await wait(600);
    const after = await state();
    const mid = (await rdState(PAN))?.q || null;
    await page.click('#rd-q-2 .rd-opt[onclick$=", 0)"]');
    await page.click('#rd-q-3 .rd-opt[onclick$=", 0)"]');
    await wait(300);
    const q = (await rdState(PAN))?.q?.c1 || null;
    const left = await P(k => localStorage.getItem(k), KEY);
    await snap('offline-reading-attempt');
    await P(() => window.readingBack());
    await wait(300);
    const doneTag = await tag();
    await goArea('japanese');
    const same = JSON.stringify(after.map(x => x.order)) === order;
    return {
      ok: r.fromSw && e?.v === 1 && /^[0-9a-f]{10}$/.test(e.h) && JSON.stringify(e.o) === order && JSON.stringify(e.p) === '[0,1,null,null]' && Number.isFinite(e.t)
        && halfTag === 'nincs' && same && after.length === 4 && after.map(x => x.st).join() === 'right,wrong,-,-' && after[0].done && after[1].done && !after[2].done && !after[3].done
        && mid === null && q?.l?.k === 3 && q.l.n === 4 && q.b?.k === 3 && q.a?.k === 3 && q.a.n === 4 && left === null && doneTag === 'Kérdések 3/4',
      detail: `mentve: v${e?.v}, ${JSON.stringify(e?.p)}; offline újratöltés után a könyvtárban: ${halfTag}, a sorrend azonos: ${same}, ${after.map(x => x.st).join(',')}; eredmény közben: ${JSON.stringify(mid)}; befejezve: legutóbbi ${q?.l ? `${q.l.k}/${q.l.n}` : 'nincs'}, összesen ${q?.a ? `${q.a.k}/${q.a.n}` : 'nincs'}; helyi mentés: ${left}; a könyvtárban: ${doneTag}`
    };
  });
  await check('az N3 próbavizsga kapcsolat nélkül: indul, két válasz, offline újratöltés után onnan folytatható (LL-036), és az eredménye újabb újratöltés után is megvan (LL-037)', async () => {
    const cta = await n3Lobby();
    await page.click('#ex-start');
    await wait(300);
    await P(() => { document.querySelectorAll('#exq-body .gq-opt')[1].click(); window.examGoto(8); document.querySelectorAll('#exq-body .gq-opt')[2].click(); });
    const prompt = () => P(() => document.querySelector('#exq-body .ex-card')?.innerText.replace(/\s+/g, ' ').trim() || '');
    const before = await prompt();
    const r = await reloadOffline();
    await n3Lobby();
    const sub = await P(() => document.querySelector('#screen-exam .ex-resume-sub')?.textContent.replace(/\s+/g, ' ').trim() || '');
    await page.click('#screen-exam .ex-resume-go');
    await wait(300);
    const at = await P(() => document.getElementById('exq-count').textContent.trim()), same = (await prompt()) === before;
    await snap('offline-n3');
    await P(() => { window.examOverview(); window.examClosePart(); window.examClosePart(); window.examStartPart(); window.examOverview(); window.examClosePart(); window.examClosePart(); });
    await wait(400);
    const none = await P(() => document.querySelector('#exq-body .ex-area.is-none')?.textContent.replace(/\s+/g, ' ').trim() || '');
    const again = await reloadOffline();
    await n3Lobby();
    const kept = await P(() => [...document.querySelectorAll('#screen-exam .ex-cmp tbody tr')].length + '; ' + (document.querySelector('#screen-exam .ex-history-head')?.textContent.trim() || ''));
    await P(() => { const gs = window.appData.japanese.globalStats; gs.exams = gs.exams.filter(a => a.exam !== 'n3'); });
    await showN3(false);
    await P(() => window.openExamScreen());
    const rows = await P(() => document.querySelectorAll('#screen-exam .ex-row').length);
    await P(() => window.showScreen('home'));
    return { ok: cta === 'Kezdés · 74 kérdés' && r.fromSw && /^2 \/ 74 kérdés megvan/.test(sub) && at === '9 / 35' && same && /^Hallás ?nem mért/.test(none) && again.fromSw && kept === '1; 1 kitöltés, teljes vizsga még nincs köztük' && rows === 14, detail: `${sub}; ${at}, ugyanaz a kérdés: ${same}; ${none}; offline újratöltés után: ${kept}; a kapcsoló nélkül ${rows} dolgozat` };
  });
  await check('a vonássorrend offline is megvan (kandzsi és kana)', () => P(async () => {
    const get = async f => { const r = await fetch(`kanjivg/${f}.json`); return r.ok ? r.json() : null; };
    const [n5, kana] = [await get('n5'), await get('kana')];
    return !!n5 && Array.isArray(n5['日']) && !!kana && Array.isArray(kana['あ']);
  }));
  await check('a spanyol kapcsolat nélkül: a letöltött 144 szó, egy új szó elkezdése, gépelős kör hibajelzéssel; offline újratöltés után a haladás megvan', async () => {
    await showSpanish(true);
    await goLang('spanish');
    await until(() => window.appData.spanish.words.filter(w => w.hu).length === 144);
    const es = await esState();
    await P(() => window.startLearnSession());
    await wait(400);
    await page.click(`#screen-practice [onclick="learnSwipe('right')"]`);
    await wait(800);
    await P(() => {
      const d = window.appData.spanish;
      d.practice = null;
      d.direction = 'hu-en';
      Object.assign(d.practiceOptions, { type: 'hardcore', count: 'all' });
      d.selectedIds = new Set(d.words.filter(w => w.en === 'la mesa').map(w => w.id));
      window.startPractice();
    });
    await until(() => document.activeElement?.id === 'hardcore-input');
    await page.keyboard.type('la meza');
    await page.keyboard.press('Enter');
    await wait(800);
    const feedback = await P(() => document.getElementById('hardcore-feedback').innerText.replace(/\s+/g, ' '));
    await snap('offline-spanish');
    await P(() => window.appData.spanish.practice && window.confirmQuit());
    await wait(500);
    const r = await reloadOffline();
    // A gyakorlómodulok az újratöltés után, kapcsolat nélkül: egy ragozás és a magyarázat; a kör folytatható, a haladás megvan
    await P(() => window.showScreen('modules'));
    const cards = await until(() => document.querySelectorAll('#modules-body .module-card').length === 4);
    await P(() => { window.openEsModule('conj'); window.startEsModule(); });
    await until(() => document.activeElement?.id === 'esq-input');
    await page.keyboard.type('hola');
    await page.keyboard.press('Enter');
    await wait(300);
    const conj = await P(() => document.getElementById('esq-feedback').innerText.replace(/\s+/g, ' ').trim());
    await snap('offline-spanish-module');
    await P(() => window.quitEsQuiz());
    await P(() => window.openEsGrammar('ser'));
    const point = await P(() => document.querySelectorAll('#eg-body tbody tr').length);
    await wait(500);
    await reloadOffline();
    const kept = await P(() => Object.values(window.appData.spanish.globalStats.conj?.items || {}).map(s => `${s.c}/${s.w}`).join());
    await P(() => window.openEsModule('conj'));
    const paused = await until(() => /1 \/ \d+ kérdés/.test(document.querySelector('#em-body .rr-resume')?.innerText || ''));
    await P(() => window.showScreen('stats'));
    const stats = await P(() => document.getElementById('grammar-stats').innerText.replace(/\s+/g, ' '));
    const modules = cards && /Jelen idő 1 válasz 0% Leggyengébb alakok/i.test(stats) && /^Helyesen: .*Ez egy másik szó: hola \(szia/.test(conj) && point === 6 && kept === '0/1' && paused;
    const after = await P(() => window.appData.spanish.words.filter(w => w.stats.introducedAt || w.stats.totalCorrect + w.stats.totalWrong).map(w => `${w.en} ${w.stats.introducedAt ? 'elkezdve' : `${w.stats.totalCorrect}/${w.stats.totalWrong}`}`).sort().join(', '));
    await goLang('japanese');
    await showSpanish(false);
    return { ok: modules && es.words === 144 && r.fromSw && /la mesa/.test(feedback) && /hola elkezdve/.test(after) && /la mesa \d\/\d/.test(after), detail: `${es.words} szó; „${feedback.trim()}”; ${after}; modulok: ${cards}, „${conj}”, ${point} sor, ${kept}, folytatható: ${paused}; statisztika: ${stats.slice(0, 200)}` };
  });
  await snap('offline-end');

  await browser.close();
  await srv.stop().catch(() => {});

  /* ── Összesítés ────────────────────────────────────── */
  const failed = results.filter(r => !r.ok);
  console.log(`\nAz app saját offline működése: ${results.length - failed.length}/${results.length} ellenőrzés rendben`);
  failed.forEach(r => console.log(`  HIBA  [${r.phase}] ${r.name}: ${r.detail}`));
  if (pendingInfo.length) console.log(`\nAz első offline körben még nem volt letöltve (menet közben töltődik, nem hiba): ${pendingInfo.join(', ')}`);
  console.log('\nKülső szolgáltatások offline (tájékoztató, nem hiba):');
  if (!external.size) console.log('  offline egyikhez sem ment kérés');
  for (const [svc, n] of external) console.log(`  ${svc}: nem érhető el (${n} elbukott kérés)`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch(e => { console.error(e); process.exit(1); });
