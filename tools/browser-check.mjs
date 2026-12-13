// Böngészős ellenőrzés a valódi appon (index.html), valódi kattintásokkal:
//
//   npm run check:browser
//
// A jsdom-os tesztek (npm test) a logikát nézik; ez azt, amit a felhasználó lát és megnyom, egy valódi Chromiumban,
// service workerrel, IndexedDB-vel és újratöltéssel. A csoportok:
//   1. Betöltés: az app betölt, a service worker átveszi az oldalt, a gyorsítótár neve a sw.js szerinti, a tároló működik.
//   2. Gyakorlókör: szavak kijelölése a listában, Indítás, Nem tudom és Tovább, a kör vége, Befejezés, újratöltés után
//      megvan az eredmény.
//   3. Kilépés és folytatás (V13.170): a Kilépés megerősítés nélkül ment, értesítő, a Gyakorlás „Félbehagyott kör” sora,
//      újratöltés, Folytatom ugyanonnan, háttérbe kerülés, a lap bezárása a kör végén, Elvetem és az előzmény, a dupla
//      Nem tudom egy hiba, válasz nélkül nincs mentés, a Tanulás nem hagy mentést.
//   3b. A modulok köre (V13.171, V13.172): a Kana kör Kilépése értesítővel, a Gyakorlás „Félbehagyott kör” sávja,
//      újratöltés után a válaszok és a sáv, Folytatom ugyanonnan; a Ragozás sávja és az Elvetem; az Alap igék köre a lap
//      bezárása után új lapon folytatható; a Mondat-Mester köre (betöltendő mondatok) újratöltés után ugyanazokkal a
//      mondatokkal folytatódik; a tanulási útról indított kör a Tanulási úton folytatható, és a lépés egyszer kap
//      eredményt; a lecke köre az olvasóból és a Nyelvtan oldaláról folytatható; asztali szélességen (1280 px) is, és a
//      sáv 360 és 1280 px-en sem lóg ki.
//   3c. Zászló és romaji (V13.172.1): az ismétlő kártya zászlója helyes válasz után is látszik és jelöl, a fókusz a Jó
//      gombon marad (az Enter értékel), az ütemezés nem változik; a lecke körének Romaji gombja alapból rejtve, bekapcsolva
//      a romaji látszik, és újratöltés után is bekapcsolva marad; 360 és 1280 px-en a kártya nem lóg ki.
//   3d. A lecke állapota (V13.173): az 1. lecke végiglapozása valódi kattintással (minden lap, minden gyors kérdés)
//      teljesíti a tananyagot; az Ellenőrizd magad lapon a blokk és a körök két csoportja; újratöltés után a Leckék
//      listájában is megvan; az ellenőrző kör eredményoldala (cím, egy fő gomb, a blokk) és a Következő lecke gomb;
//      360 és 1280 px-en az olvasó lapja és az eredményoldal nem lóg ki.
//   4. Tanulás: a Kezdőlap gombja, Tudom, a mentés újratöltés után, a Kilépés gomb.
//   5. Navigáció és gombok (V13.166, V13.168): a logó, az öt tanulási terület és a négy fő képernyő a fejléc és az alsó
//      menü valódi kattintásával, a modulok vissza gombja, a Profil Új szó ablaka, a Statisztika fülei, a párbeszéd
//      Fordítás gombja és a Csak japánul beállítás újratöltés után, a tanulási út, a csökkentett mozgás.
//   6. Dolgozat: indítás a listából, egy válasz, kilépés, újratöltés, Folytatom ugyanannál a kérdésnél, Eldobom.
//   7. Elrendezés: 360, 393, 768 és 1280 px széles ablak, világos és sötét téma: a fő képernyők nem lógnak ki oldalra,
//      a téma a választott.
//
// A külső szolgáltatásokat (kiejtés: Google TTS; felhő: Firebase; betűk: Google Fonts) a próba letiltja, így helyben és a
// GitHub Actionsben ugyanaz fut, és az eredmény nem függ a hálózattól. A tárolót adó localforage a cdnjs-ről jön (az app
// része); zárt hálózaton egy helyi példány adható meg: LOCALFORAGE=<localforage.min.js útvonala>. Hiba: kezeletlen
// kivétel, konzolhiba, a saját címről elbukott kérés, váratlan megerősítő ablak, vagy egy ellenőrzés, ami nem teljesül.
//
// Csak néhány csoport: ONLY=practice,resume (betoltes, practice, resume, rounds, focus, status, learn, nav, exam, layout). Képek az elrendezésről
// és a fő lépésekről: SHOTS=<mappa>. Kell hozzá a Playwright és a Chromium (npm ci, majd npx playwright install chromium).
// Kilépési kód: 0, ha minden rendben, 1, ha valami nem, 2, ha nincs Playwright.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LF_URL, ROOT, externalOf, loadPlaywright, startServer } from './browser-lib.mjs';

const LOCALFORAGE = process.env.LOCALFORAGE ? path.resolve(process.env.LOCALFORAGE) : null;
const SHOTS = process.env.SHOTS ? path.resolve(process.env.SHOTS) : null;
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',').map(s => s.trim()).filter(Boolean)) : null;
const CACHE_NAME = /const CACHE_NAME = '([^']+)'/.exec(readFileSync(path.join(ROOT, 'sw.js'), 'utf8'))[1];
const RUN_KEY = 'lexi_practice_run_japanese';

/* ── Jelentés ─────────────────────────────────────────── */
const results = []; // { group, name, ok, detail }
const issues = []; // az app hibái: { step, kind, text }
const blocked = new Map(); // külső szolgáltatás → letiltott kérések száma
let group = '';

function note(kind, text) { issues.push({ kind, text: String(text).replace(/\s+/g, ' ').slice(0, 300) }); }

async function check(name, fn) {
  const before = issues.length;
  let ok = false;
  let detail = '';
  try {
    const res = await fn();
    ok = res === true || (res && res.ok === true);
    if (res && typeof res === 'object' && res.detail !== undefined) detail = String(res.detail);
    else if (!ok && res !== false && res !== undefined) detail = JSON.stringify(res);
  } catch (e) {
    detail = String(e && e.message || e).split('\n')[0];
  }
  const own = issues.slice(before);
  if (own.length) { ok = false; detail = [detail, ...own.map(i => `${i.kind}: ${i.text}`)].filter(Boolean).join(' | '); }
  results.push({ group, name, ok, detail });
  console.log(`  ${ok ? 'rendben' : 'HIBA   '}  ${name}${detail ? `  (${detail.slice(0, 220)})` : ''}`);
  return ok;
}

function section(key, title) {
  if (ONLY && !ONLY.has(key)) return false;
  group = title;
  console.log(`\n${title}`);
  return true;
}

async function main() {
  const pw = loadPlaywright();
  if (!pw) {
    console.error('Ehhez a Playwright kell: npm ci, majd npx playwright install chromium');
    process.exit(2);
  }
  const srv = await startServer();
  const BASE = `http://127.0.0.1:${srv.port}/`;
  const browser = await pw.chromium.launch();

  // Egy böngészőprofil (tiszta tárolóval) és benne egy lap, a figyelőkkel
  async function open({ width = 393, height = 852, reducedMotion = 'no-preference', serviceWorkers = 'allow' } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers });
    await ctx.route(url => !!externalOf(url.href), route => {
      const svc = externalOf(route.request().url());
      blocked.set(svc, (blocked.get(svc) || 0) + 1);
      return route.abort('blockedbyclient');
    });
    if (LOCALFORAGE) {
      await ctx.route(LF_URL, route => route.fulfill({ path: LOCALFORAGE, contentType: 'text/javascript; charset=utf-8', headers: { 'access-control-allow-origin': '*' } }));
    }
    const t = { ctx, dialogs: [] };
    t.attach = page => {
      page.on('pageerror', e => { const text = String(e && e.message || e); if (!externalOf(text)) note('kivétel', text); });
      page.on('console', m => {
        if (m.type() !== 'error') return;
        const text = m.text();
        if (/^Failed to load resource/.test(text) || externalOf(text) || externalOf(m.location()?.url || '') || /firebase|firestore/i.test(text)) return;
        note('konzolhiba', text);
      });
      page.on('requestfailed', req => {
        const url = req.url();
        if (externalOf(url)) return;
        if (url.startsWith(BASE) || url === LF_URL) note('elbukott kérés', `${url.replace(BASE, '/')} (${req.failure()?.errorText})`);
      });
      page.on('response', res => { if (res.url().startsWith(BASE) && res.status() >= 400) note('HTTP ' + res.status(), res.url().replace(BASE, '/')); });
      page.on('dialog', d => { t.dialogs.push(d.message()); note('megerősítő ablak', d.message()); d.accept().catch(() => {}); });
      t.page = page;
    };
    t.attach(await ctx.newPage());
    t.P = (fn, arg) => t.page.evaluate(fn, arg);
    t.wait = ms => t.page.waitForTimeout(ms);
    // Vár, amíg a (lapon belül futó, akár aszinkron) feltétel teljesül; közben újratöltődhet az oldal
    t.until = async (fn, arg, ms = 15000) => {
      for (const end = Date.now() + ms; Date.now() < end; await t.wait(150)) {
        if (await t.P(fn, arg).catch(() => false)) return true;
      }
      return false;
    };
    t.ready = () => t.page.waitForFunction(() => typeof window.showScreen === 'function' && typeof window.resumePracticeRun === 'function'
      && window.appData?.japanese?.words?.length > 0 && !!document.body.dataset.screen, null, { timeout: 45000 });
    t.goto = async () => { await t.page.goto(BASE + 'index.html', { waitUntil: 'load' }); await t.ready(); await t.wait(600); };
    t.reload = async () => { await t.page.reload({ waitUntil: 'load' }); await t.ready(); await t.wait(600); };
    t.screen = () => t.P(() => document.body.dataset.screen);
    t.toast = () => t.P(() => document.getElementById('toast')?.textContent.trim() || '');
    t.shot = async name => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await t.page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
    return t;
  }

  /* ── Közös lépések ─────────────────────────────────── */
  const visible = (t, sel) => t.page.locator(sel).filter({ visible: true }).first();
  const click = async (t, sel, after = 300) => {
    const el = visible(t, sel);
    await el.waitFor({ timeout: 10000 });
    await el.evaluate(n => n.scrollIntoView({ block: 'center' }));
    await el.click();
    await t.wait(after);
  };
  // A Gyakorlás, japán szókincs, a lista első n szava kijelölve (valódi kattintással)
  const selectWords = async (t, n) => {
    await t.P(() => { window.setMode('japanese'); window.showScreen('dashboard'); window.selectNone?.(); });
    await t.wait(300);
    for (let i = 0; i < n; i++) {
      const row = t.page.locator('#word-list .word-row .word-toggle').nth(i);
      await row.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await row.click();
      await t.wait(120);
    }
    await t.P(() => window.scrollTo(0, 0));
    return t.P(() => window.appData.japanese.selectedIds.size);
  };
  const practice = t => t.P(() => { const p = window.appData.japanese.practice || {}; return { type: p.type, idx: p.currentIdx, wrong: p.roundWrong, right: p.roundCorrect, total: p.roundWords?.length }; });
  // Nem tudom, majd Tovább (a Tovább a visszajelzés után jelenik meg)
  const dontKnow = async (t, twice = false) => {
    await click(t, '#screen-practice .dont-know', 0);
    if (twice) { await t.wait(60); await visible(t, '#screen-practice .dont-know').click(); }
    await click(t, '#screen-practice .next-btn', 400);
  };
  const run = t => t.P(k => JSON.parse(localStorage.getItem(k) || 'null'), RUN_KEY);
  const resumeRow = t => t.P(() => document.querySelector('#practice-resume .pr-resume')?.textContent.replace(/\s+/g, ' ').trim() || '');
  const practised = (t, ids) => t.P(list => window.appData.japanese.words.filter(w => list.includes(w.id) && (w.stats.totalWrong || w.stats.totalCorrect)).length, ids);
  const stats = t => t.P(() => { const g = window.appData.japanese.globalStats; return { sessions: g.totalSessions || 0, wrong: g.totalWrong || 0, history: (g.sessionHistory || []).length, last: (g.sessionHistory || []).slice(-1)[0] || null }; });

  let main = null; // az 1–4. csoport közös profilja (service workerrel)
  // Az első megnyitáskor a service worker átveszi az oldalt, és az app egyszer újratölt: ezt kivárjuk
  const mainTab = async () => {
    if (!main) {
      main = await open();
      await main.goto();
      await main.until(() => !!navigator.serviceWorker.controller, null, 30000);
      await main.ready();
      await main.wait(1000);
    }
    return main;
  };

  /* ── 1. Betöltés ───────────────────────────────────── */
  if (section('betoltes', '1. Betöltés (tiszta profil, service worker)')) {
    const t = await mainTab();
    await check('az app betölt, a Kezdőlap látszik', async () => ({ ok: (await t.screen()) === 'home', detail: await t.screen() }));
    await check(`a service worker átveszi az oldalt, a gyorsítótár neve a sw.js szerinti (${CACHE_NAME})`, async () => {
      const ok = await t.until(async name => !!navigator.serviceWorker.controller && (await caches.keys()).includes(name), CACHE_NAME, 30000);
      return { ok, detail: (await t.P(async () => (await caches.keys()).join(', '))) };
    });
    await check('a tároló (localforage, IndexedDB) működik', () => t.P(() => typeof localforage !== 'undefined' && localforage.driver() === 'asyncStorage'));
    await t.shot('01-betoltes');
  }

  /* ── 2. Gyakorlókör ────────────────────────────────── */
  if (section('practice', '2. Gyakorlókör (valódi kattintások, mentés, újratöltés)')) {
    const t = await mainTab();
    let ids = [];
    await check('3 szó kijelölése a listában', async () => {
      const n = await selectWords(t, 3);
      ids = await t.P(() => [...window.appData.japanese.selectedIds]);
      return { ok: n === 3, detail: `${n} kijelölve` };
    });
    const before = await stats(t);
    await check('Indítás: a kör a 3 szóval indul', async () => {
      await click(t, '.dock-start', 600);
      const p = await practice(t);
      return { ok: (await t.screen()) === 'practice' && p.total === 3, detail: `${await t.screen()}, ${p.type}, ${p.total} szó` };
    });
    await check('Nem tudom és Tovább mindhárom kérdésnél, a kör végére ér', async () => {
      for (let k = 0; k < 3; k++) await dontKnow(t);
      return { ok: (await t.screen()) === 'roundend', detail: await t.screen() };
    });
    await t.shot('02-kor-vege');
    await check('a kör végén a Befejezés gomb keretes, legalább 44 px magas', () => visible(t, '#re-actions .btn-quiet').evaluate(el => ({
      ok: el.textContent.trim() === 'Befejezés' && getComputedStyle(el).borderTopStyle === 'solid' && el.getBoundingClientRect().height >= 44,
      detail: `${el.textContent.trim()}, ${Math.round(el.getBoundingClientRect().height)} px`
    })));
    await check('a Befejezés ment: értesítő, egy új előzmény, 3 hibás válasz az összesítésben', async () => {
      await click(t, '#re-actions .btn-quiet', 500);
      const after = await stats(t);
      const toast = await t.toast();
      return { ok: (await t.screen()) !== 'roundend' && /Gyakorlás mentve/.test(toast) && after.history === before.history + 1 && after.wrong === before.wrong + 3, detail: `${toast}, előzmény ${before.history} -> ${after.history}` };
    });
    await check('újratöltés után a 3 szó eredménye és az előzmény megvan', async () => {
      await t.wait(1200);
      await t.reload();
      const n = await practised(t, ids);
      const after = await stats(t);
      return { ok: n === 3 && after.history === before.history + 1, detail: `gyakorolt szavak: ${n}, előzmények: ${after.history}` };
    });
  }

  /* ── 3. Kilépés és folytatás (V13.170) ─────────────── */
  if (section('resume', '3. Gyakorlókör: Kilépés, folytatás, Elvetem (V13.170)')) {
    const t = await mainTab();
    await t.P(k => localStorage.removeItem(k), RUN_KEY);
    let ids = [];
    await check('5 szó, 3 válasz (az elsőnél dupla Nem tudom: egy hiba)', async () => {
      await selectWords(t, 5);
      ids = await t.P(() => [...window.appData.japanese.selectedIds]);
      await click(t, '.dock-start', 600);
      await dontKnow(t, true); await dontKnow(t); await dontKnow(t);
      const p = await practice(t);
      return { ok: p.idx === 3 && p.wrong === 3, detail: `${p.type}, a ${p.idx + 1}. kérdésnél, ${p.wrong} hiba` };
    });
    await check('Kilépés: nincs megerősítő ablak, a Gyakorlásra visz, értesítő', async () => {
      const dialogs = t.dialogs.length;
      await click(t, '#screen-practice .practice-top .btn-ghost', 500);
      const toast = await t.toast();
      return { ok: t.dialogs.length === dialogs && (await t.screen()) === 'dashboard' && toast === 'Mentve. A kört a Gyakorlásban folytathatod.', detail: toast };
    });
    await t.shot('03-felbehagyott-kor');
    await check('a Félbehagyott kör sora: hol tart, mikor mentve', async () => {
      const row = await resumeRow(t);
      return { ok: /^Félbehagyott kör /.test(row) && /3 \/ 5 szó · 1\. kör/.test(row) && /mentve ma \d{1,2}:\d{2}/.test(row) && (await run(t))?.p?.currentIdx === 3, detail: row };
    });
    await check('újratöltés után a 3 megválaszolt szó haladása és a sor megvan', async () => {
      await t.wait(1200);
      await t.reload();
      await t.P(() => { window.setMode('japanese'); window.showScreen('dashboard'); });
      await t.wait(300);
      const n = await practised(t, ids.slice());
      const row = await resumeRow(t);
      return { ok: n >= 3 && /3 \/ 5 szó/.test(row), detail: `gyakorolt szavak: ${n}, ${row}` };
    });
    await check('Folytatom: a 4. kérdéssel, ugyanazzal a szóval folytatódik', async () => {
      const saved = (await run(t)).p.roundWords[3];
      await click(t, '#practice-resume .ex-resume-go', 600);
      const p = await practice(t);
      const word = await t.P(() => window.appData.japanese.practice.roundWords[window.appData.japanese.practice.currentIdx]);
      return { ok: (await t.screen()) === 'practice' && p.idx === 3 && word === saved, detail: `${await t.screen()}, a ${p.idx + 1}. kérdés` };
    });
    await check('háttérbe kerüléskor (visibilitychange) a kör mentődik, a gyakorlás megy tovább', async () => {
      await dontKnow(t);
      // a fej nélküli Chromium lapváltáskor nem rejti el a lapot: a rejtett állapotot a lapon állítjuk be, és a böngésző
      // saját eseményét küldjük, így az app valódi figyelője fut le
      await t.P(() => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.visibilityState; delete document.hidden;
      });
      return { ok: (await run(t))?.p?.currentIdx === 4 && (await t.screen()) === 'practice', detail: `mentett kérdés: ${(await run(t))?.p?.currentIdx + 1}` };
    });
    await check('a lap bezárásakor (pagehide) a kör vége mentődik, új lapon az összegzés vár', async () => {
      await dontKnow(t);
      const atEnd = (await t.screen()) === 'roundend';
      await t.wait(1000);
      await t.page.close({ runBeforeUnload: true });
      t.attach(await t.ctx.newPage());
      await t.goto();
      await t.P(() => { window.setMode('japanese'); window.showScreen('dashboard'); });
      await t.wait(300);
      const r = await run(t);
      const row = await resumeRow(t);
      return { ok: atEnd && r?.p?.currentIdx === 5 && r?.p?._roundEndLogged === true && /1\. kör vége, az összegzés vár/.test(row), detail: row };
    });
    await check('Folytatom: a kör végi összegzés jön vissza', async () => {
      await click(t, '#practice-resume .ex-resume-go', 600);
      const label = await t.P(() => document.getElementById('re-next-label')?.textContent.trim() || '');
      return { ok: (await t.screen()) === 'roundend' && /Következő kör · 5/.test(label), detail: label };
    });
    const before = await stats(t);
    await check('Elvetem: értesítő, a sor eltűnik, egy félbehagyott előzmény 5 hibával', async () => {
      await t.P(() => window.showScreen('dashboard'));
      await t.wait(300);
      await click(t, '#practice-resume .ex-resume-actions .btn-quiet:not(.ex-resume-go)', 500);
      const after = await stats(t);
      const toast = await t.toast();
      return {
        ok: toast === 'A kört elvetetted. Az eddigi válaszaid mentve maradnak.' && (await resumeRow(t)) === '' && (await run(t)) === null
          && after.history === before.history + 1 && after.sessions === before.sessions + 1 && after.wrong === before.wrong + 5 && after.last?.partial === true,
        detail: `${toast}, előzmény ${before.history} -> ${after.history}, hibás ${before.wrong} -> ${after.wrong}`
      };
    });
    await check('újratöltés után a Statisztika Előzmények fülén: 1 kör · félbehagyva', async () => {
      await t.wait(1200);
      await t.reload();
      await t.P(() => { window.setMode('japanese'); window.showScreen('stats'); });
      await click(t, '#screen-stats [data-tab="history"]', 400);
      const text = await t.P(() => document.getElementById('history-list')?.textContent.replace(/\s+/g, ' ') || '');
      return { ok: /1 kör · félbehagyva/.test(text), detail: text.trim().slice(0, 90) };
    });
    await check('válasz nélküli kilépés: nincs mentés, nincs sor', async () => {
      await t.P(() => window.showScreen('dashboard'));
      await click(t, '.dock-start', 600);
      await click(t, '#screen-practice .practice-top .btn-ghost', 400);
      return { ok: (await run(t)) === null && (await resumeRow(t)) === '', detail: await resumeRow(t) };
    });
  }

  /* ── 3b. A modulok köre (V13.171, V13.172) ──────────── */
  if (section('rounds', '3b. A modulok köre: Kilépés, folytatás, Elvetem, bezárás (V13.171, V13.172)')) {
    const t = await mainTab();
    const bar = (t, host) => t.P(h => document.querySelector(`${h} .rr-resume`)?.textContent.replace(/\s+/g, ' ').trim() || '', host);
    const saved = (t, key) => t.P(k => JSON.parse(localStorage.getItem(`lexi_round_${k}`) || 'null'), key);
    const modRounds = (t, data) => t.P(d => window.appData.japanese.globalStats[d]?.rounds || [], data);
    const kanaAnswers = t => t.P(() => Object.values(window.appData.japanese.globalStats.kana?.totals || {}).reduce((n, x) => n + x.c + x.w, 0));
    // Nem tudom, majd Tovább a modul kör-képernyőjén
    const modDontKnow = async (t, quiz) => {
      await click(t, `#${quiz} .kq-dunno:has-text("Nem tudom")`, 0); // a Ragozás Súgó gombja is kq-dunno
      await click(t, `#${quiz} .next-btn`, 300);
    };
    let k0 = 0;
    await check('Kana kör: 3 válasz, Kilépés: a Gyakorlásra visz, értesítő, a Félbehagyott kör sáv', async () => {
      await t.P(() => { window.setMode('kana'); window.showScreen('dashboard'); });
      await t.wait(300);
      k0 = await kanaAnswers(t);
      await click(t, '#kana-practice .cta-learn', 500);
      for (let i = 0; i < 3; i++) await modDontKnow(t, 'screen-kana-quiz');
      await click(t, '#screen-kana-quiz .kq-close', 500);
      const toast = await t.toast();
      const row = await bar(t, '#kana-practice');
      return {
        ok: (await t.screen()) === 'dashboard' && toast === 'Mentve. A kört a Gyakorlásban folytathatod.' && /^Félbehagyott kör 3 \/ \d+ kérdés · mentve ma \d{1,2}:\d{2} Folytatom Elvetem$/.test(row),
        detail: `${toast} | ${row}`
      };
    });
    await t.shot('03b-kana-felbehagyott-kor');
    await check('újratöltés után a 3 kana válasz megvan, a sáv is', async () => {
      await t.wait(1200);
      await t.reload();
      await t.P(() => { window.setMode('kana'); window.showScreen('dashboard'); });
      await t.wait(300);
      const n = await kanaAnswers(t);
      const row = await bar(t, '#kana-practice');
      return { ok: n === k0 + 3 && /3 \/ \d+ kérdés/.test(row), detail: `kana válaszok: ${k0} -> ${n}, ${row}` };
    });
    await check('Folytatom: a 4. kérdéssel folytatódik, a mentett kérdéssel', async () => {
      const next = (await saved(t, 'kana'))?.resume?.items?.[3];
      await click(t, '#kana-practice .rr-resume .ex-resume-go', 600);
      const q = await t.P(() => ({
        count: document.getElementById('kq-count')?.textContent.trim(),
        kind: document.querySelector('#kq-body .kq-kind')?.textContent.trim() || '',
        prompt: document.querySelector('#kq-body .kq-prompt')?.textContent.trim() || ''
      }));
      const DIR = { read: 'olvasás', rec: 'felismerés', write: 'írás', match: 'párosítás' };
      const same = !!next && q.kind.endsWith(DIR[next.dir]) && (next.dir !== 'read' || q.prompt === next.ch);
      return { ok: (await t.screen()) === 'kanaquiz' && /^4 \//.test(q.count) && same, detail: `${q.count}, ${q.kind}, ${q.prompt}` };
    });
    await check('Ragozás: Kilépés után a sáv a képernyő tetején; Elvetem: értesítő, félbehagyott kör, a sáv eltűnik', async () => {
      await click(t, '#screen-kana-quiz .kq-close', 400);
      await t.P(() => { window.discardRound('kana'); window.setMode('japanese'); window.showScreen('conj'); window.setConjScope('all'); });
      await t.wait(300);
      const r0 = (await modRounds(t, 'conjugation')).length;
      await click(t, '#cj-body .cta-learn', 500);
      await modDontKnow(t, 'screen-conj-quiz');
      await modDontKnow(t, 'screen-conj-quiz');
      await click(t, '#screen-conj-quiz .kq-close', 500);
      const toast1 = await t.toast();
      const row = await bar(t, '#cj-body');
      await click(t, '#cj-body .rr-resume .ex-resume-actions .btn-quiet:not(.ex-resume-go)', 500);
      const toast2 = await t.toast();
      const rounds = await modRounds(t, 'conjugation');
      return {
        ok: toast1 === 'Mentve. A kört a Ragozás oldalán folytathatod.' && /^Félbehagyott kör 2 \/ \d+ kérdés/.test(row)
          && toast2 === 'A kört elvetetted. Az eddigi válaszaid mentve maradnak.' && (await bar(t, '#cj-body')) === ''
          && rounds.length === r0 + 1 && rounds.at(-1).partial === true && rounds.at(-1).total === 2 && (await saved(t, 'conj')) === null,
        detail: `${row} | ${toast2} | körök ${r0} -> ${rounds.length}`
      };
    });
    await check('Alap igék (V13.172): a lap bezárásakor a kör az eszközre kerül, új lapon a sáv, Folytatom a 2. kártyával', async () => {
      await t.P(() => { window.showScreen('masu'); window.setMasuMode('drill'); window.setMasuTime('0'); });
      await t.wait(300);
      const r0 = (await modRounds(t, 'masu')).length;
      await click(t, '#screen-masu .cta-learn', 500);
      await click(t, '#screen-masu-quiz .md-opt', 400);
      const items = JSON.stringify((await saved(t, 'masu'))?.resume?.items);
      await t.wait(1000);
      await t.page.close({ runBeforeUnload: true });
      t.attach(await t.ctx.newPage());
      await t.goto();
      const rounds = await modRounds(t, 'masu');
      await t.P(() => window.showScreen('masu'));
      await t.wait(300);
      const row = await bar(t, '#screen-masu');
      const kept = (await saved(t, 'masu'))?.where?.done === 1;
      await click(t, '#screen-masu .rr-resume .ex-resume-go', 600);
      const count = await t.P(() => document.getElementById('msq-count')?.textContent.trim());
      // a következő válasz ugyanannak a körnek az állását menti (ugyanazok a kártyák, 2 válasz)
      await click(t, '#screen-masu-quiz .md-opt', 400);
      const after = await saved(t, 'masu');
      const now = { items: JSON.stringify(after?.resume?.items), count };
      return {
        ok: rounds.length === r0 && kept && /^Félbehagyott kör Gyorskör · 1 \/ \d+ kérdés/.test(row)
          && /^2 \//.test(now.count) && now.items === items && after?.where?.done === 2,
        detail: `körök ${r0} -> ${rounds.length} | ${row} | ${now.count}`
      };
    });
    await check('Alap igék: Kilépés és Elvetem után egyszer, félbehagyva a körök közé', async () => {
      const r0 = (await modRounds(t, 'masu')).length;
      await click(t, '#screen-masu-quiz .kq-close', 500);
      const toast = await t.toast();
      await click(t, '#screen-masu .rr-resume .ex-resume-actions .btn-quiet:not(.ex-resume-go)', 500);
      const rounds = await modRounds(t, 'masu');
      return {
        ok: toast === 'Mentve. A kört az Alap igék oldalán folytathatod.' && rounds.length === r0 + 1 && rounds.at(-1).partial === true && rounds.at(-1).total === 2 && (await saved(t, 'masu')) === null,
        detail: `${toast} | körök ${r0} -> ${rounds.length}`
      };
    });
    let sentIds = '';
    await check('Mondat-Mester (V13.172): 2 válasz, Kilépés, újratöltés, Folytatom ugyanazokkal a mondatokkal a 3. kérdésnél', async () => {
      await t.P(() => { window.setMode('japanese'); window.openSentenceScreen(); });
      await visible(t, '#screen-sentence .cta-learn').waitFor({ timeout: 20000 });
      await click(t, '#screen-sentence .cta-learn', 500);
      await modDontKnow(t, 'screen-sentence-quiz');
      await click(t, '#screen-sentence-quiz .kq-dunno', 300);
      sentIds = JSON.stringify((await saved(t, 'sentence'))?.resume?.ids);
      await click(t, '#screen-sentence-quiz .kq-close', 500);
      const toast = await t.toast();
      await t.wait(800);
      await t.reload();
      await t.P(() => window.openSentenceScreen());
      await visible(t, '#screen-sentence .rr-resume .ex-resume-go').waitFor({ timeout: 20000 });
      const row = await bar(t, '#screen-sentence');
      await click(t, '#screen-sentence .rr-resume .ex-resume-go', 0);
      await t.until(() => document.body.dataset.screen === 'sentencequiz');
      await t.wait(300);
      const count = await t.P(() => document.getElementById('mmq-count')?.textContent.trim());
      await click(t, '#screen-sentence-quiz .kq-dunno', 300);
      const after = await saved(t, 'sentence');
      const now = { ids: JSON.stringify(after?.resume?.ids), count };
      return {
        ok: toast === 'Mentve. A kört a Mondat-Mester oldalán folytathatod.' && /2 \/ \d+ kérdés/.test(row) && now.ids === sentIds && /^3 \//.test(now.count) && after?.where?.done === 3,
        detail: `${toast} | ${row} | ${now.count}`
      };
    });
    await t.shot('03b-mondat-mester-folytatas');
    await check('Mondat-Mester: a kör végén egy teljes kör a körök közé, a mentés törlődik', async () => {
      const r0 = (await modRounds(t, 'sentences')).length;
      await click(t, '#screen-sentence-quiz .next-btn', 300); // a 3. kérdés már megválaszolva
      for (let i = 0; i < 30 && (await t.screen()) === 'sentencequiz' && !(await t.P(() => document.getElementById('screen-sentence-quiz').classList.contains('is-end'))); i++) {
        await modDontKnow(t, 'screen-sentence-quiz');
      }
      const rounds = await modRounds(t, 'sentences');
      return { ok: rounds.length === r0 + 1 && !rounds.at(-1).partial && (await saved(t, 'sentence')) === null, detail: `körök ${r0} -> ${rounds.length}` };
    });
    await check('Tanulási út (V13.172): a lépés köre a Tanulási úton folytatható, a lépés egyszer kap eredményt', async () => {
      await t.P(() => {
        window.sentenceQuizDone();
        const gs = window.appData.japanese.globalStats;
        gs.path = { ...(gs.path || {}), level: gs.path?.level || 'kana', steps: { ...(gs.path?.steps || {}) } };
        delete gs.path.steps['l5-masu'];
        window.showScreen('path');
      });
      await t.wait(300);
      await t.P(() => window.startPathStep('l5-masu'));
      await t.until(() => document.body.dataset.screen === 'conjquiz');
      await modDontKnow(t, 'screen-conj-quiz');
      await click(t, '#screen-conj-quiz .kq-close', 500);
      const toast = await t.toast();
      const onPath = (await t.screen()) === 'path';
      const row = await bar(t, '#path-body');
      await t.wait(800);
      await t.reload();
      await t.P(() => window.showScreen('path'));
      await t.wait(300);
      const row2 = await bar(t, '#path-body');
      await t.P(() => document.querySelector('#path-body .rr-resume')?.scrollIntoView({ block: 'center' }));
      await t.shot('03b-tanulasi-ut-felbehagyott');
      await click(t, '#path-body .rr-resume .ex-resume-go', 600);
      const resumed = (await t.screen()) === 'conjquiz' && /^2 \//.test(await t.P(() => document.getElementById('cq-count')?.textContent.trim()));
      for (let i = 0; i < 40 && !(await t.P(() => !!document.querySelector('#cq-body .gq-end'))); i++) await modDontKnow(t, 'screen-conj-quiz');
      const end = await t.P(() => document.querySelector('#cq-body .path-end-title')?.textContent.trim() || '');
      const step = await t.P(() => window.appData.japanese.globalStats.path.steps['l5-masu'] || null);
      await click(t, '#cq-body button[onclick="conjQuizDone()"]', 500);
      return {
        ok: toast === 'Mentve. A kört a Tanulási úton folytathatod.' && onPath && /Tanulási út · A ます-alak négy formája · 1 \/ \d+ kérdés/.test(row) && /Tanulási út · A ます-alak négy formája · 1 \/ \d+ kérdés/.test(row2)
          && resumed && end === 'A ます-alak négy formája' && step && step.best === 0 && (await t.screen()) === 'path' && (await saved(t, 'conj')) === null,
        detail: `${toast} | ${row2} | lépés: ${JSON.stringify(step)}`
      };
    });
    await check('Lecke (V13.172): az ellenőrző kör 2 válasz után; a sáv az olvasóban, újratöltés után a Nyelvtan oldalán; Folytatom a 3. kérdésnél', async () => {
      await t.P(() => { window.setMode('japanese'); window.showScreen('grammar'); });
      await t.wait(300);
      await t.P(() => window.openGrammar(4, 'rounds'));
      await visible(t, '#gr-slot .cr-round').waitFor({ timeout: 20000 });
      await click(t, '#gr-slot .cr-round', 500);
      await click(t, '#lq-body .gq-opt', 200);
      await click(t, '#lq-next .next-btn', 300);
      await click(t, '#lq-body .gq-opt', 200);
      const cards = JSON.stringify((await saved(t, 'lesson'))?.resume?.cards);
      await click(t, '#screen-course-quiz .kq-close', 0);
      await visible(t, '#gr-slot .rr-resume').waitFor({ timeout: 20000 });
      const toast = await t.toast();
      const inReader = await bar(t, '#gr-slot');
      await t.wait(900); // az olvasó nyitó animációja
      await t.P(() => document.querySelector('#gr-slot .rr-resume')?.scrollIntoView({ block: 'center' }));
      await t.shot('03b-lecke-olvaso-felbehagyott');
      await t.wait(800);
      await t.reload();
      await t.P(() => { window.setMode('japanese'); window.showScreen('grammar'); });
      await t.wait(300);
      if (!(await bar(t, '#gs-body'))) await t.P(() => window.setGrammarTab?.('dekiru'));
      await t.wait(200);
      const onScreen = await bar(t, '#gs-body');
      await t.shot('03b-nyelvtan-lecke-felbehagyott');
      await click(t, '#gs-body .rr-resume .ex-resume-go', 0);
      await t.until(() => document.body.dataset.screen === 'coursequiz');
      await t.wait(300);
      const count = await t.P(() => document.getElementById('lq-count')?.textContent.trim());
      await click(t, '#lq-body .gq-opt', 200);
      const after = await saved(t, 'lesson');
      const now = { cards: JSON.stringify(after?.resume?.cards), count };
      return {
        ok: toast === 'Mentve. A kört a lecke Ellenőrizd magad lapján és a Nyelvtan oldalán folytathatod.' && /4\. lecke · Ellenőrzés · 2 \/ 10 kérdés/.test(inReader)
          && /4\. lecke · Ellenőrzés · 2 \/ 10 kérdés/.test(onScreen) && now.cards === cards && now.count === '3 / 10' && after?.resume?.idx === 3,
        detail: `${toast} | ${onScreen} | ${now.count}`
      };
    });
    await check('Lecke: Kilépés, Elvetem az olvasóból; a courseRounds nem változik', async () => {
      const before = await t.P(() => JSON.stringify(window.appData.japanese.globalStats.courseRounds?.l4 || null));
      await click(t, '#screen-course-quiz .kq-close', 0);
      await visible(t, '#gr-slot .rr-resume').waitFor({ timeout: 20000 });
      await click(t, '#gr-slot .rr-resume .ex-resume-actions .btn-quiet:not(.ex-resume-go)', 500);
      const after = await t.P(() => JSON.stringify(window.appData.japanese.globalStats.courseRounds?.l4 || null));
      const left = await bar(t, '#gr-slot');
      await t.P(() => window.closeGrammar());
      return { ok: before === after && left === '' && (await saved(t, 'lesson')) === null, detail: `${before} -> ${after}` };
    });
    // asztali szélesség: egy másik profil 1280 × 800-as ablakkal
    const d = await open({ width: 1280, height: 800, serviceWorkers: 'block' });
    await d.goto();
    await check('asztali (1280 px): Nyelvtani minták kör, Kilépés, Folytatom a 3. kártyánál; a sáv nem lóg ki', async () => {
      await d.P(() => { window.setMode('japanese'); window.openPatternsScreen(); });
      await visible(d, '#screen-patterns .cta-learn').waitFor({ timeout: 20000 });
      await click(d, '#screen-patterns .cta-learn', 500);
      await click(d, '#ptq-dunno', 200);
      await click(d, '#ptq-next .next-btn', 300);
      await click(d, '#ptq-dunno', 200);
      const ids = await d.P(() => JSON.stringify(JSON.parse(localStorage.getItem('lexi_round_patterns') || 'null')?.resume?.cards));
      await click(d, '#screen-patterns-quiz .kq-close', 500);
      const fit = await d.P(() => { const el = document.querySelector('#screen-patterns .rr-resume'); const r = el?.getBoundingClientRect(); return !!r && r.right <= window.innerWidth && document.documentElement.scrollWidth <= window.innerWidth; });
      await d.shot('03b-asztali-felbehagyott-kor');
      await click(d, '#screen-patterns .rr-resume .ex-resume-go', 600);
      const count = await d.P(() => document.getElementById('ptq-count')?.textContent.trim());
      await click(d, '#ptq-dunno', 200);
      const after = await d.P(() => JSON.parse(localStorage.getItem('lexi_round_patterns') || 'null'));
      return { ok: fit && (await d.screen()) === 'patternsquiz' && JSON.stringify(after?.resume?.cards) === ids && after?.where?.done === 3 && /^3 \//.test(count), detail: `kifér: ${fit}, ${count}` };
    });
    await d.ctx.close();
    await check('telefon (360 px): a Félbehagyott kör sáv nem lóg ki, a gombjai láthatók', async () => {
      const m = await open({ width: 360, height: 780, serviceWorkers: 'block' });
      await m.goto();
      await m.P(() => { window.setMode('japanese'); window.showScreen('conj'); window.setConjScope?.('all'); });
      await m.wait(300);
      await click(m, '#cj-body .cta-learn', 500);
      await modDontKnow(m, 'screen-conj-quiz');
      await click(m, '#screen-conj-quiz .kq-close', 500);
      const fit = await m.P(() => {
        const el = document.querySelector('#cj-body .rr-resume');
        const btns = [...el.querySelectorAll('button')].map(b => b.getBoundingClientRect());
        return document.documentElement.scrollWidth <= window.innerWidth && btns.length === 2 && btns.every(r => r.width > 0 && r.left >= 0 && r.right <= window.innerWidth);
      });
      await m.shot('03b-telefon-felbehagyott-kor');
      await m.ctx.close();
      return { ok: fit, detail: `kifér: ${fit}` };
    });
  }

  /* ── 3c. Zászló és romaji (V13.172.1) ───────────────── */
  if (section('focus', '3c. Zászló az ismétlésben, romaji a lecke köreiben (V13.172.1)')) {
    await check('Ismétlés: helyes válasz után a zászló látszik és jelöl; a fókusz a Jó gombon marad, az Enter értékel', async () => {
      const t = await open({ serviceWorkers: 'block' });
      await t.goto();
      const id = await t.P(() => {
        window.setMode('japanese');
        window.setReviewStyle('type');
        const ja = window.appData.japanese;
        const d = new Date();
        const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        ja.globalStats.reverseSeeded = { day: today, n: 99 };
        ja.words.forEach(w => { if (w.stats.srs) w.stats.srs.due = '2099-01-01'; });
        const w = ja.words.find(x => x.romaji && x.lesson && !x.lessonFocus && !/[,;/(]/.test(x.hu) && x.hu.length > 3);
        w.stats.learnedAt = '2026-01-01';
        w.stats.srs = { due: today, s: 3, d: 5, last: '2026-01-01', reps: 4, lapses: 0 };
        window.startReviewSession();
        document.getElementById('review-input').value = w.hu;
        return w.id;
      });
      const hiddenBefore = await t.P(() => getComputedStyle(document.querySelector('#review-card .focus-flag-btn')).visibility);
      await t.page.press('#review-input', 'Enter');
      await t.wait(700); // a kártya megfordul
      const shown = await t.P(() => getComputedStyle(document.querySelector('#review-card .focus-flag-btn')).visibility);
      const srs = await t.P(w => JSON.stringify(window.appData.japanese.words.find(x => x.id === w).stats), id);
      await click(t, '#review-card .focus-flag-btn', 300);
      const after = await t.P(w => ({
        on: window.appData.japanese.words.find(x => x.id === w).lessonFocus === true,
        same: JSON.stringify(window.appData.japanese.words.find(x => x.id === w).stats),
        pressed: document.querySelector('#review-card .focus-flag-btn').getAttribute('aria-pressed'),
        focusJo: document.activeElement?.classList.contains('rate-3')
      }), id);
      await t.shot('03c-ismetles-zaszlo-helyes-valasz');
      await t.page.keyboard.press('Enter');
      await t.wait(700);
      const rated = await t.P(w => !window.appData.japanese.practice?.queue?.includes(w), id);
      await t.ctx.close();
      return {
        ok: hiddenBefore === 'hidden' && shown === 'visible' && after.on && after.pressed === 'true' && after.same === srs && after.focusJo && rated,
        detail: `előtte ${hiddenBefore}, utána ${shown}, jelölve: ${after.on}, fókusz a Jó gombon: ${after.focusJo}, értékelve: ${rated}`
      };
    });

    // a lecke köre: a romajis kártyáig „Nem tudom” és Tovább
    const toRomajiCard = async t => {
      for (let i = 0; i < 10 && !(await t.P(() => !!document.querySelector('#lq-body .lq-head .cr-romaji-btn'))); i++) {
        await click(t, '#lq-dunno', 200);
        await click(t, '#lq-next .next-btn', 300);
      }
      return t.P(() => !!document.querySelector('#lq-body .lq-head .cr-romaji-btn'));
    };
    const romajiShown = t => t.P(() => [...document.querySelectorAll('#lq-body .lq-romaji')].filter(e => e.offsetHeight > 0).map(e => e.textContent.trim()));
    const startCheck = async t => {
      await t.P(() => { window.setMode('japanese'); window.showScreen('grammar'); });
      await t.wait(300);
      await t.P(() => window.openGrammar(4, 'rounds'));
      await visible(t, '#gr-slot .cr-round').waitFor({ timeout: 20000 });
      await click(t, '#gr-slot .cr-round', 500);
    };
    await check('Lecke köre: Romaji gomb a kártyán, alapból rejtve; bekapcsolva látszik, és újratöltés után is bekapcsolva marad', async () => {
      const t = await open({ serviceWorkers: 'block' });
      await t.goto();
      await startCheck(t);
      const found = await toRomajiCard(t);
      const off = await romajiShown(t);
      await click(t, '#lq-body .lq-head .cr-romaji-btn', 300);
      const on = await romajiShown(t);
      const pressed = await t.P(() => document.querySelector('#lq-body .cr-romaji-btn').getAttribute('aria-pressed'));
      await t.shot('03c-lecke-kor-romaji');
      await t.until(async () => (await window.localforage.getItem('lexi_settings'))?.japanese?.practiceOptions?.courseRomaji === true, null, 5000);
      await t.reload();
      await startCheck(t);
      const again = await toRomajiCard(t);
      const kept = await romajiShown(t);
      const pressed2 = await t.P(() => document.querySelector('#lq-body .cr-romaji-btn')?.getAttribute('aria-pressed'));
      await t.ctx.close();
      return {
        ok: found && off.length === 0 && on.length > 0 && on.every(Boolean) && pressed === 'true' && again && kept.length > 0 && pressed2 === 'true',
        detail: `rejtve: ${off.length}, bekapcsolva: ${on.length} sor (${on[0] || ''}), újratöltés után: ${kept.length} sor`
      };
    });
    for (const [w, h, name] of [[360, 780, 'telefon (360 px)'], [1280, 800, 'asztali (1280 px)']]) {
      await check(`${name}: a romajis kártya nem lóg ki, a Romaji gomb a fejléc sorában`, async () => {
        const t = await open({ width: w, height: h, serviceWorkers: 'block' });
        await t.goto();
        await startCheck(t);
        await toRomajiCard(t);
        await click(t, '#lq-body .lq-head .cr-romaji-btn', 300);
        const fit = await t.P(() => {
          const b = document.querySelector('#lq-body .lq-head .cr-romaji-btn').getBoundingClientRect();
          const k = document.querySelector('#lq-body .lq-head .kq-kind').getBoundingClientRect();
          return document.documentElement.scrollWidth <= window.innerWidth && b.right <= window.innerWidth && b.left >= k.right - 1 && Math.abs((b.top + b.bottom) - (k.top + k.bottom)) < 30;
        });
        await t.shot(`03c-lecke-kor-romaji-${w}`);
        await t.ctx.close();
        return { ok: fit, detail: `kifér: ${fit}` };
      });
    }
  }

  /* ── 3d. A lecke állapota ──────────────────────────── */
  if (section('status', '3d. A lecke állapota: tananyag, ellenőrzés, eredményoldal (V13.173)')) {
    const lsRows = t => t.P(sel => [...document.querySelectorAll(`${sel} .ls-block .ls-row`)].map(r => r.classList.contains('is-done')), '#gr-slot');
    const endRows = t => t.P(() => [...document.querySelectorAll('#lq-body .ls-block .ls-row')].map(r => r.classList.contains('is-done')));
    // a lecke köre: a jó válasz a kör állapotából (ugyanaz a modulpéldány, amit az app használ), kattintás a gombra
    const answerRound = async (t, wrong = 0) => {
      for (let i = 0; i < 40; i++) {
        const at = await t.P(async () => {
          const m = await import('./js/features/course-quiz.js');
          const R = m.courseQuizState();
          if (!R || R.idx >= R.cards.length || document.querySelector('#lq-body .round-end')) return null;
          const c = R.cards[R.idx];
          return { ok: c.options.indexOf(c.q.a), n: c.options.length };
        });
        if (!at) break;
        await click(t, `#lq-body .gq-opt[data-i="${i < wrong ? (at.ok + 1) % at.n : at.ok}"]`, 150);
        await click(t, '#lq-next .next-btn', 250);
      }
      return t.P(() => !!document.querySelector('#lq-body .round-end'));
    };
    const fits = t => t.P(() => {
      const w = window.innerWidth;
      const out = [...document.querySelectorAll('.ls-block, .ls-block button, .re-actions button')].filter(e => e.offsetHeight > 0 && e.getBoundingClientRect().right > w + 1);
      return document.documentElement.scrollWidth <= w && out.length === 0;
    });

    await check('Az 1. lecke végiglapozása valódi kattintással: minden lap és gyors kérdés, a teljesítés értesítője, az Ellenőrizd magad lapon a blokk; újratöltés után a listában is', async () => {
      const t = await open({ serviceWorkers: 'block' });
      await t.goto();
      await t.P(() => { window.setMode('japanese'); window.showScreen('grammar'); window.openGrammar(1); }); // az első lapon (tiszta profil)
      await visible(t, '#gr-next').waitFor({ timeout: 20000 });
      let quick = 0;
      let toast = '';
      for (let i = 0; i < 80 && !(await t.P(() => !!document.querySelector('#gr-slot .cr-rounds'))); i++) {
        if (await t.P(() => !!document.querySelector('#gr-slot .gq-opt:not(:disabled)'))) { await click(t, '#gr-slot .gq-opt', 150); quick++; }
        await click(t, '#gr-next', 150);
        const tx = await t.toast();
        if (/^Tananyag teljesítve/.test(tx)) toast = tx;
      }
      const block = await t.P(() => {
        const b = document.querySelector('#gr-slot .ls-block');
        return {
          title: b?.querySelector('h4.ls-title')?.textContent || '',
          go: !!b?.querySelector('.ls-go'),
          groups: [...document.querySelectorAll('#gr-slot .cr-round-group')].map(h => h.textContent),
          content: window.appData.japanese.globalStats.courseContent?.l1 || null
        };
      });
      const rows = await lsRows(t);
      await t.wait(500); // az olvasó lapváltása
      await t.shot('03d-olvaso-ellenorizd-magad');
      await t.until(async () => JSON.stringify(await window.localforage.getItem('lexi_stats') || {}).includes('"courseContent"'), null, 5000);
      await t.reload();
      await t.P(() => { window.setMode('japanese'); window.showScreen('grammar'); window.setGrammarTab('dekiru'); });
      await t.wait(300);
      const row = await t.P(() => document.querySelectorAll('#gs-body .gs-row')[1]?.textContent.replace(/\s+/g, ' ').trim() || '');
      const seen = await t.P(() => !!JSON.parse(localStorage.getItem('lexi_course_seen_v1') || '{}').l1?.d);
      await t.ctx.close();
      return {
        ok: quick > 0 && toast === 'Tananyag teljesítve: 1. lecke' && block.title === 'A lecke állapota' && !block.go && !!block.content
          && rows.join() === 'true,false,false' && block.groups.length === 2 && row.includes('Tananyag megvan · jöhet az ellenőrző kör') && seen,
        detail: `gyors kérdés: ${quick}, értesítő: ${toast || 'nincs'}, sorok: ${rows.join('/')}, csoportok: ${block.groups.length}, a listában: ${row.slice(0, 60)}`
      };
    });

    await check('Ellenőrző kör valódi kattintással: „Ellenőrzés teljesítve”, egy fő gomb (Következő lecke), a lecke állapota blokk; a gomb a 2. leckét nyitja', async () => {
      const t = await open({ serviceWorkers: 'block' });
      await t.goto();
      await t.P(() => {
        const d = new Date();
        const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        window.setMode('japanese');
        window.appData.japanese.globalStats.courseContent = { l1: today };
        window.showScreen('grammar');
        window.openGrammar(1, 'rounds');
      });
      await visible(t, '#gr-slot .ls-block').waitFor({ timeout: 20000 });
      await click(t, '#gr-slot .cr-round', 500);
      const ended = await answerRound(t, 0);
      const end = await t.P(() => ({
        title: document.querySelector('#lq-body .re-title')?.textContent || '',
        cta: [...document.querySelectorAll('#lq-body .re-actions .cta-learn')].map(b => b.textContent.trim()),
        quiet: [...document.querySelectorAll('#lq-body .re-actions .btn-quiet')].map(b => b.textContent.trim()),
        extra: document.querySelectorAll('#lq-body .ls-extra-btn').length
      }));
      const rows = await endRows(t);
      await t.shot('03d-eredmeny-ellenorzes');
      await click(t, '#lq-body .re-actions .cta-learn', 600);
      await t.until(() => window.isGrammarOpen?.() !== false && !!document.querySelector('#grammar-modal.open #gr-next'), null, 15000);
      const opened = await t.P(async () => ({ screen: document.body.dataset.screen, unit: (await import('./js/features/grammar.js')).grammarReaderState().unit }));
      await t.ctx.close();
      return {
        ok: ended && end.title === 'Ellenőrzés teljesítve' && end.cta.length === 1 && end.cta[0] === 'Következő lecke: 2. lecke'
          && end.quiet.join('|') === 'Új kör|Vissza a leckéhez' && rows.join() === 'true,true,false' && end.extra >= 1
          && opened.screen === 'grammar' && opened.unit === 2,
        detail: `${end.title}; fő gomb: ${end.cta.join('/')}; csendes: ${end.quiet.join('/')}; sorok: ${rows.join('/')}; utána az olvasóban: ${opened.unit}`
      };
    });

    for (const [w, h, name] of [[360, 780, 'telefon (360 px)'], [1280, 800, 'asztali (1280 px)']]) {
      await check(`${name}: az Ellenőrizd magad lap és az eredményoldal (a blokk, a gombok) nem lóg ki`, async () => {
        const t = await open({ width: w, height: h, serviceWorkers: 'block' });
        await t.goto();
        await t.P(() => { window.setMode('japanese'); window.showScreen('grammar'); window.openGrammar(4, 'rounds'); });
        await visible(t, '#gr-slot .ls-block').waitFor({ timeout: 20000 });
        const reader = await fits(t);
        const go = await t.P(() => document.querySelector('#gr-slot .ls-go')?.textContent.trim() || '');
        await t.wait(700); // az olvasó nyitó áttűnése
        await t.shot(`03d-olvaso-${w}`);
        await click(t, '#gr-slot .cr-round', 500);
        const ended = await answerRound(t, 2);
        await t.P(() => window.scrollTo(0, 0));
        const result = await fits(t);
        const cta = await t.P(() => [...document.querySelectorAll('#lq-body .re-actions .cta-learn')].map(b => b.textContent.trim()));
        await t.shot(`03d-eredmeny-${w}`);
        await t.page.evaluate(() => document.querySelector('#lq-body .ls-block')?.scrollIntoView({ block: 'center' }));
        await t.shot(`03d-eredmeny-blokk-${w}`);
        await t.ctx.close();
        return {
          ok: reader && go === 'A tananyag elolvasása' && ended && result && cta.length === 1 && cta[0] === 'Hibáim újra · 2 kérdés',
          detail: `olvasó kifér: ${reader}, eredményoldal kifér: ${result}, fő gomb: ${cta.join('/')}`
        };
      });
    }
  }

  /* ── 4. Tanulás ────────────────────────────────────── */
  if (section('learn', '4. Tanulás (Kezdőlap, Tudom, mentés, Kilépés)')) {
    const t = await mainTab();
    await check('a Kezdőlap gombja indítja a napi új szavakat', async () => {
      await t.P(() => { window.setMode('japanese'); window.showScreen('home'); });
      await t.wait(300);
      await click(t, '#screen-home [onclick="startLearnSession()"]', 600);
      return { ok: (await t.screen()) === 'practice' && (await t.page.locator('#learn-card').count()) === 1, detail: await t.screen() };
    });
    await check('Tudom: a szó elmentődik, újratöltés után is megvan', async () => {
      const words = () => t.P(async () => JSON.stringify(await localforage.getItem('lexi_words')));
      const before = await words();
      await click(t, '#screen-practice .swipe-btn-yes', 1500);
      const saved = await words();
      await t.reload();
      const reloaded = await words();
      return { ok: saved !== before && reloaded === saved, detail: `mentve: ${saved !== before}, újratöltés után megvan: ${reloaded === saved}` };
    });
    await check('a Kilépés gomb látszik, keretes, és megerősítés nélkül kivisz; nem hagy folytatható kört', async () => {
      await t.P(() => { window.setMode('japanese'); window.showScreen('home'); window.startLearnSession(); });
      await t.wait(600);
      const btn = visible(t, '#screen-practice .practice-top .btn-ghost');
      const framed = await btn.evaluate(el => getComputedStyle(el).borderTopStyle === 'solid');
      await btn.click();
      await t.wait(400);
      await t.P(() => window.showScreen('dashboard'));
      return { ok: framed && (await run(t)) === null && (await resumeRow(t)) === '', detail: `keretes: ${framed}` };
    });
  }

  /* ── 5. Navigáció és gombok ────────────────────────── */
  if (section('nav', '5. Navigáció és gombok (fejléc, alsó menü, modulok, Profil, Statisztika, olvasó, út)')) {
    const t = await mainTab();
    const v = () => t.P(() => ({
      screen: document.body.dataset.screen,
      text: (document.querySelector('.screen.active')?.innerText || '').replace(/\s+/g, ' ').trim().length,
      lang: document.querySelector('#lang-pick .nav-pick-label')?.textContent.trim(),
      area: document.querySelector('#area-pick .nav-pick-label')?.textContent.trim()
    }));
    await check('a logó a Kezdőlapra visz', async () => {
      await t.P(() => window.showScreen('stats'));
      await click(t, '.app-header .logo', 300);
      return { ok: (await t.screen()) === 'home', detail: await t.screen() };
    });
    const AREAS = [['english', 'english', 'Angol', 'Szókincs'], ['japanese', 'japanese', 'Japán', 'Szókincs'], ['japanese', 'kanji', 'Japán', 'Kandzsi'], ['japanese', 'radicals', 'Japán', 'Radikál'], ['japanese', 'kana', 'Japán', 'Kana']];
    for (const [lang, area, langLabel, areaLabel] of AREAS) {
      // V13.174: az alsó menü a fő képernyők (japán szókincsnél a Modulok is), a Profil a fejléc fiókgombjáról
      const screens = area === 'japanese' ? ['home', 'dashboard', 'modules', 'stats'] : ['home', 'dashboard', 'stats'];
      await check(`${langLabel} · ${areaLabel}: a fejléccel megnyílik, ${screens.length} fő képernyő az alsó menüből, a Profil a fejlécből`, async () => {
        if ((await v()).lang !== langLabel) { await click(t, '#lang-pick', 300); await click(t, `.nav-lang[data-lang="${lang}"]`, 500); }
        if ((await v()).area !== areaLabel) { await click(t, '#area-pick', 300); await click(t, `.area-card[data-area="${area}"]`, 500); }
        const head = await v();
        const bad = [];
        const shown = await t.P(() => [...document.querySelectorAll('.bottom-nav .nav-item')].filter(b => !b.hidden && b.offsetWidth > 0).map(b => b.dataset.screen).join(','));
        if (shown !== screens.join(',')) bad.push(`menü: ${shown}`);
        for (const scr of screens) {
          await click(t, `.bottom-nav .nav-item[data-screen="${scr}"]`, 350);
          const s = await v();
          if (s.screen !== scr || s.text < 30) bad.push(`${scr}: ${s.screen}, ${s.text} betű`);
        }
        await click(t, '#account-btn', 350);
        const p = await v();
        if (p.screen !== 'profile' || p.text < 30) bad.push(`profil: ${p.screen}, ${p.text} betű`);
        return { ok: head.lang === langLabel && head.area === areaLabel && !bad.length, detail: bad.join('; ') || `${head.lang} · ${head.area}` };
      });
    }
    await t.P(() => window.setMode('japanese'));
    await t.wait(300);
    await check('a modulok képernyőjéről a vissza gomb a Modulok képernyőre visz (mindegyik modul)', async () => {
      const n = await t.P(() => { window.openModules(); return document.querySelectorAll('#modules-body .module-card').length; });
      let tried = 0;
      const bad = [];
      for (let i = 0; i < n; i++) {
        await t.P(() => { window.openModules(); });
        await t.wait(250);
        const card = t.page.locator('#modules-body .module-card').nth(i);
        const title = (await card.innerText()).split('\n').filter(Boolean)[1] || String(i + 1);
        await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
        await card.click();
        await t.wait(600);
        const scr = await t.screen();
        const back = t.page.locator(`#screen-${scr} .goal-back`).first();
        if (!(await back.count()) || !(await back.isVisible())) continue;
        tried++;
        await back.click();
        await t.wait(350);
        if ((await t.screen()) !== 'modules') bad.push(`${title}: ${await t.screen()}`);
      }
      return { ok: tried >= 8 && !bad.length, detail: bad.join('; ') || `${tried}/${n} modul` };
    });
    await check('Profil: az Új szó hozzáadása ablak megnyílik, a Mégse bezárja', async () => {
      await t.P(() => window.showScreen('profile'));
      await click(t, '#screen-profile .pf-item', 300);
      const opened = await t.P(() => document.getElementById('add-modal')?.classList.contains('open'));
      await click(t, '#add-modal .btn-outline', 300);
      const closed = await t.P(() => !document.querySelector('.modal-overlay.open, .modal-overlay.show, .modal-overlay.active'));
      return { ok: opened && closed, detail: `megnyílt: ${opened}, bezárult: ${closed}` };
    });
    await check('Statisztika: a fülek váltanak (Szavak, Előzmények, Szintek és témakörök)', async () => {
      await t.P(() => window.showScreen('stats'));
      const bad = [];
      for (const tab of ['words', 'history', 'topics']) {
        await click(t, `#screen-stats .detail-tabs [data-tab="${tab}"]`, 300);
        const st = await t.P(k => ({ shown: !document.getElementById(`stats-${k}-tab`)?.hidden, sel: document.querySelector(`#screen-stats .detail-tabs [data-tab="${k}"]`)?.getAttribute('aria-selected') }), tab);
        if (!st.shown || st.sel !== 'true') bad.push(`${tab}: ${JSON.stringify(st)}`);
      }
      return { ok: !bad.length, detail: bad.join('; ') };
    });
    await check('olvasó: a párbeszéd Fordítás gombja megmutatja a sort, a Csak japánul újratöltés után is megmarad', async () => {
      await t.P(async () => {
        window.showScreen('home');
        await window.openGrammar(1);
        for (let k = 0; k < 20 && !document.querySelector('#cr-dialogue')?.closest('.gr-step.is-active, .gr-step:not([hidden])'); k++) window.grammarStep(1);
        if (!document.querySelector('#cr-dialogue.is-jp-only')) window.courseDialogueJp();
      });
      await t.wait(400);
      const peek = t.page.locator('#cr-dialogue .gr-ex').nth(1).locator('.cr-peek');
      await peek.click();
      await t.wait(150);
      const shown = await t.P(() => document.querySelectorAll('#cr-dialogue .gr-ex')[1]?.classList.contains('is-peek'));
      await t.P(() => window.closeGrammar());
      await t.wait(1200);
      await t.reload();
      const kept = await t.P(() => window.appData.japanese.practiceOptions?.courseDlgJp === true);
      return { ok: shown && kept, detail: `a sor látszik: ${shown}, a beállítás megmaradt: ${kept}` };
    });
    await check('tanulási út: a Minden fejezet gomb vált, a következő lépés elindul', async () => {
      await t.P(() => { window.setMode('japanese'); window.openPathScreen(); if (!document.querySelector('.path-foot')) window.setPathLevel('zero'); });
      await t.wait(400);
      const t0 = (await visible(t, '.path-foot .btn-quiet').textContent()).trim();
      await click(t, '.path-foot .btn-quiet', 300);
      const t1 = (await visible(t, '.path-foot .btn-quiet').textContent()).trim();
      await click(t, '.path-foot .btn-quiet', 300);
      const started = await t.P(() => window.startPathStep('first-sentences'));
      await t.wait(600);
      const scr = await t.screen();
      await t.P(() => window.showScreen('home'));
      return { ok: t0 !== t1 && started === true && scr === 'sentencequiz', detail: `${t0} -> ${t1}, lépés: ${scr}` };
    });
    await check('csökkentett mozgásnál a lenyomott gomb nem húzódik össze', async () => {
      const rm = await open({ reducedMotion: 'reduce', serviceWorkers: 'block' });
      await rm.goto();
      await rm.P(() => { window.setMode('japanese'); window.openGrammarScreen(); });
      await rm.wait(300);
      await rm.page.hover('#screen-grammar .goal-back');
      await rm.page.mouse.down();
      await rm.wait(200);
      const tf = await rm.page.$eval('#screen-grammar .goal-back', el => getComputedStyle(el).transform);
      await rm.page.mouse.up();
      await rm.ctx.close();
      return { ok: tf === 'none', detail: tf };
    });
  }

  /* ── 5b. Modulok képernyő és fiókgomb (V13.174) ───── */
  if (section('nav2', '5b. Modulok képernyő, fiókgomb és Profil csoportok (V13.174)')) {
    const t = await mainTab();
    const pick = async (area) => {
      await click(t, '#area-pick', 300);
      await click(t, `.area-card[data-area="${area}"]`, 500);
    };
    await check('a Modulok képernyő: négy csoport, 11 modul, a menüpont aktív', async () => {
      await t.P(() => { window.setMode('japanese'); window.showScreen('home'); });
      await click(t, '.bottom-nav .nav-item[data-screen="modules"]', 400);
      const st = await t.P(() => ({
        screen: document.body.dataset.screen,
        groups: [...document.querySelectorAll('#modules-body .mods-group')].map(g => `${g.querySelector('h2')?.textContent.trim()}:${g.querySelectorAll('.module-card').length}`).join(', '),
        active: document.querySelector('.bottom-nav .nav-item.active')?.dataset.screen,
        current: document.querySelector('.bottom-nav [aria-current="page"]')?.dataset.screen
      }));
      const want = 'Nyelvtan és mondatok:4, Szavak és alakok:4, Hallás:1, Számonkérés:2';
      return { ok: st.screen === 'modules' && st.groups === want && st.active === 'modules' && st.current === 'modules', detail: `${st.screen}; ${st.groups}; aktív: ${st.active}` };
    });
    await check('területváltás a Modulokról: a Kezdőlap nyílik, a Modulok menüpont eltűnik, majd visszajön', async () => {
      await t.P(() => { window.setMode('japanese'); window.openModules(); });
      await t.wait(300);
      await pick('kanji');
      const a = await t.P(() => ({ screen: document.body.dataset.screen, hidden: document.querySelector('.bottom-nav [data-screen="modules"]').hidden, n: getComputedStyle(document.getElementById('bottom-nav')).getPropertyValue('--nav-n').trim() }));
      await pick('japanese');
      const b = await t.P(() => ({ hidden: document.querySelector('.bottom-nav [data-screen="modules"]').hidden, n: getComputedStyle(document.getElementById('bottom-nav')).getPropertyValue('--nav-n').trim() }));
      return { ok: a.screen === 'home' && a.hidden && a.n === '3' && !b.hidden && b.n === '4', detail: `kandzsi: ${a.screen}, rejtve: ${a.hidden}, ${a.n} elem; japán: rejtve: ${b.hidden}, ${b.n} elem` };
    });
    await check('fiókgomb: a látható kör 38 px, a kör szélén kívül 2 px-re kattintva is a Profil nyílik', async () => {
      await t.P(() => window.showScreen('home'));
      await t.wait(300);
      const box = await t.page.locator('#account-btn').boundingBox();
      const hit = await t.P(() => {
        const a = document.getElementById('account-btn');
        const r = a.getBoundingClientRect();
        const af = getComputedStyle(a, '::after');
        const x = r.left - 2;
        const y = r.top + r.height / 2;
        const el = document.elementFromPoint(x, y);
        return { size: `${Math.round(r.width)}x${Math.round(r.height)}`, after: `${af.width}x${af.height}`, inside: !!el && a.contains(el) };
      });
      await t.page.mouse.click(box.x - 2, box.y + box.height / 2);
      await t.wait(400);
      const st = await t.P(() => {
        const a = document.getElementById('account-btn');
        return { screen: document.body.dataset.screen, current: a.getAttribute('aria-current'), active: a.classList.contains('is-active'), navActive: document.querySelectorAll('.bottom-nav .nav-item.active').length };
      });
      return { ok: hit.size === '38x38' && hit.after === '44pxx44px' && hit.inside && st.screen === 'profile' && st.current === 'page' && st.active && st.navActive === 0,
        detail: `kör: ${hit.size}, érintési felület: ${hit.after}, a széle a gombé: ${hit.inside}, ${st.screen}, aria-current: ${st.current}` };
    });
    await check('fiókgomb: a felirata a fiókot mondja ki, a Profilról elmenve a kiemelés eltűnik', async () => {
      await t.P(() => window.showScreen('profile'));
      const label = await t.P(() => document.getElementById('account-btn').getAttribute('aria-label') || '');
      await click(t, '.bottom-nav .nav-item[data-screen="stats"]', 350);
      const st = await t.P(() => { const a = document.getElementById('account-btn'); return { current: a.hasAttribute('aria-current'), active: a.classList.contains('is-active') }; });
      return { ok: label.startsWith('Profil és beállítások') && !st.current && !st.active, detail: `${label}; aria-current: ${st.current}` };
    });
    await check('Profil: Fiók és szinkron, alatta a Beállítások öt csoportja; Kana módban a Tanulás rejtve', async () => {
      await t.P(() => { window.setMode('japanese'); window.showScreen('profile'); });
      await t.wait(300);
      const titles = () => t.P(() => [...document.querySelectorAll('#screen-profile .pf-group')].filter(g => g.offsetHeight > 0).map(g => g.querySelector('h2, h3').textContent.trim()).join(', '));
      const ja = await titles();
      await pick('kana');
      await t.P(() => window.showScreen('profile'));
      await t.wait(300);
      const kana = await titles();
      await pick('japanese');
      await t.P(() => window.showScreen('home'));
      return { ok: ja === 'Fiók és szinkron, Tanulás, Megjelenés és hang, Emlékeztető, Adatok, Névjegy' && kana === 'Fiók és szinkron, Megjelenés és hang, Emlékeztető, Adatok, Névjegy', detail: `japán: ${ja} | kana: ${kana}` };
    });
  }

  /* ── 6. Dolgozat ───────────────────────────────────── */
  if (section('exam', '6. Dolgozat (indítás, kilépés, újratöltés, folytatás)')) {
    const t = await mainTab();
    let title = '';
    await check('a lista első dolgozata megnyílik, a Kezdés elindítja', async () => {
      await t.P(() => { window.setMode('japanese'); window.openExamScreen(); });
      await t.wait(400);
      title = (await visible(t, '#screen-exam .ex-row').innerText()).split('\n')[0];
      await click(t, '#screen-exam .ex-row', 500);
      await visible(t, '#ex-start').waitFor({ timeout: 20000 });
      await click(t, '#ex-start', 600);
      const count = await t.P(() => document.getElementById('exq-count')?.textContent.trim());
      return { ok: (await t.screen()) === 'examquiz' && /^1 \/ \d+$/.test(count || ''), detail: `${title}: ${count}` };
    });
    await check('egy válasz (Nem tudom), majd kilépés: a lobbiban a félbehagyott dolgozat', async () => {
      await click(t, '#exq-dunno', 300);
      // gyakorló módban a magyarázat után a Következő gomb lép tovább, vizsga-módban (alapból) a válasz rögtön
      if (await t.P(() => !!document.querySelector('#exq-next:not([hidden])'))) await click(t, '#exq-next .next-btn', 400);
      const count = await t.P(() => document.getElementById('exq-count')?.textContent.trim());
      await click(t, '#screen-exam-quiz .kq-close', 500);
      const sub = await t.P(() => document.querySelector('#screen-exam .ex-resume-sub')?.textContent.replace(/\s+/g, ' ').trim() || '');
      return { ok: /^2 \//.test(count || '') && (await t.screen()) === 'exam' && /^1 \/ \d+ kérdés megvan/.test(sub), detail: `${count}; ${sub}` };
    });
    await check('újratöltés után a Folytatom a 2. kérdésnél folytatja', async () => {
      await t.reload();
      await t.P(() => { window.setMode('japanese'); window.openExamScreen(); });
      await t.wait(300);
      await click(t, '#screen-exam .ex-row', 500);
      await visible(t, '#screen-exam .ex-resume-go').waitFor({ timeout: 20000 });
      await click(t, '#screen-exam .ex-resume-go', 600);
      const count = await t.P(() => document.getElementById('exq-count')?.textContent.trim());
      return { ok: (await t.screen()) === 'examquiz' && /^2 \//.test(count || ''), detail: count };
    });
    await check('kilépés, majd Eldobom: a félbehagyott dolgozat eltűnik', async () => {
      await click(t, '#screen-exam-quiz .kq-close', 500);
      await click(t, '#screen-exam .ex-resume-actions .btn-quiet:not(.ex-resume-go)', 400);
      const left = await t.P(() => !!document.querySelector('#screen-exam .ex-resume') || !!localStorage.getItem('lexi_exam_run'));
      return { ok: !left, detail: left ? 'megmaradt' : '' };
    });
  }

  if (main) { await main.ctx.close(); main = null; }

  /* ── 7. Elrendezés ─────────────────────────────────── */
  if (section('layout', '7. Elrendezés (360, 393, 768, 1280 px; világos és sötét)')) {
    const SCREENS = [['home', 'Kezdőlap'], ['dashboard', 'Gyakorlás'], ['modules', 'Modulok'], ['stats', 'Statisztika'], ['profile', 'Profil'], ['path', 'Tanulási út'], ['exam', 'Dolgozatok']];
    for (const theme of ['light', 'dark']) {
      for (const width of [360, 393, 768, 1280]) {
        await check(`${width} px, ${theme === 'light' ? 'világos' : 'sötét'}: a fő képernyők nem lógnak ki, a téma a választott`, async () => {
          const t = await open({ width, height: width >= 768 ? 900 : 852, serviceWorkers: 'block' });
          try {
            await t.goto();
            await t.P(() => window.setMode('japanese'));
            const bad = [];
            // friss profilban sötét az alap; a világos témát a Profil kapcsolója állítja be (valódi kattintással)
            if ((await t.P(() => document.documentElement.getAttribute('data-theme'))) !== theme) {
              await t.P(() => window.showScreen('profile'));
              await click(t, '#theme-switch', 400);
            }
            const got = await t.P(() => document.documentElement.getAttribute('data-theme'));
            if (got !== theme) bad.push(`téma: ${got}`);
            for (const [scr, label] of SCREENS) {
              await t.P(s => { if (s === 'path') window.openPathScreen(); else if (s === 'exam') window.openExamScreen(); else window.showScreen(s); window.scrollTo(0, 0); }, scr);
              await t.wait(350);
              const m = await t.P(() => ({ screen: document.body.dataset.screen, over: document.documentElement.scrollWidth - innerWidth }));
              if (m.screen !== scr) bad.push(`${label}: ${m.screen}`);
              if (m.over > 1) bad.push(`${label}: ${m.over} px-szel kilóg`);
              await t.shot(`layout-${theme}-${width}-${scr}`);
            }
            return { ok: !bad.length, detail: bad.join('; ') };
          } finally {
            await t.ctx.close();
          }
        });
      }
    }
  }

  await browser.close();
  await srv.stop().catch(() => {});

  /* ── Összesítés ────────────────────────────────────── */
  const failed = results.filter(r => !r.ok);
  console.log(`\nBöngészős ellenőrzés: ${results.length - failed.length}/${results.length} rendben`);
  failed.forEach(r => console.log(`  HIBA  [${r.group}] ${r.name}: ${r.detail}`));
  if (blocked.size) console.log(`\nLetiltott külső szolgáltatások (szándékosan, nem hiba): ${[...blocked].map(([s, n]) => `${s} (${n})`).join(', ')}`);
  process.exitCode = failed.length || !results.length ? 1 : 0;
}

main().catch(e => { console.error(e); process.exit(1); });
