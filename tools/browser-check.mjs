// Böngészős ellenőrzés a valódi appon (index.html), valódi kattintásokkal:
//
//   npm run check:browser
//
// A jsdom-os tesztek (npm test) a logikát nézik; ez azt, amit a felhasználó lát és megnyom, egy valódi Chromiumban,
// service workerrel, IndexedDB-vel és újratöltéssel. A csoportok:
//   1. Betöltés: az app betölt, a service worker átveszi az oldalt (V13.178: újratöltés nélkül), a gyorsítótár neve a
//      sw.js szerinti, a tároló működik.
//   1b. Service worker (V13.178): friss profilban egyetlen betöltés, a megnyitás után azonnal tett koppintás az átvétel
//      után is érvényes; frissítés futás közben két lappal (a szerver a következő verziót szolgálja ki: emelt ?v= és
//      gyorsítótárnév, és egy keveredésjelző export és import): az új lap hibátlan, értesítő nélkül; a régi lapon nincs
//      újratöltés, kör és olvasás közben értesítő sincs, a fő képernyőn igen (az alsó sáv fölött); a Frissítés hálózat
//      nélkül: előbb a mentés (a pagehide mentők, a tároló írásai megvárva), utána pontosan egy újratöltés; az új verzió
//      a gyorsítótárból indul, az olvasási pozíció, a félbehagyott próbálkozás, a kör és a V13.177-es eredmény megvan;
//      az import mapet nem ismerő böngésző utánzása: a keveredés után egyetlen javító újratöltés, hurok nélkül.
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
//   3b2. Kana kör telefonon (V13.178): 320, 360, 375 és 393 px-en, sötétben és világosban, olvasásnál és felismerésnél a
//      négy egyforma gomb a képernyő aljáig ér, nincs görgetés; a sorozat csak a helyes válasz után látszik, a következő
//      kérdésen már nem; hibánál a gombok a Tovább fölött maradnak, a dupla koppintás nem ugorja át a javítást;
//      a gépelés, az írás, a párosítás és az asztali nézet nem lóg ki.
//   3b3. A haladás megőrzése (V13.178): gyors bezárás (az értékelés után azonnal bezárt lap, lassú gépen és beragadt
//      tárolóval is), két ablak (egyszerre értékelve, elavult ablakból mentve, újratöltés után is), offline (service
//      workerrel, leállított szerverrel: értékelés, bezárás, újranyitás, visszatérés), és ugyanez egy memóriabeli felhővel
//      (tools/browser-cloud.mjs); a napi statisztika pontosan annyit nő, ahány értékelés volt.
//   3b4. Fiókok (V13.178): két fiók ugyanazon az eszközön, kijelentkezés és visszajelentkezés, offline fiókváltás, régi
//      verzióból maradt fel nem töltött haladás, bejelentkezés nélküli haladás, két ablak; a Tudom állapot két eszközön.
//   3b5. Napi számok összevonása (V13.178): ugyanaznap a fiókban 3, vendégként 2 ismétlés, összesen 5, ismételt szinkron,
//      megszakadt összevonás, új eszköz és vendégként visszatöltött mentés után is; a visszaállító lap felirata, mentése és
//      visszatöltése fiókonként.
//   3b6. A rejtett spanyol nyelv (1b fázis: van nyelv és saját adatcsoport, tananyag még nincs): a kapcsoló a címben, a nyelvválasztó és a
//      képernyők valódi kattintással, 360 és 1280 px-en; két fiók spanyol haladása külön helyben és a felhőben; vendégként szerzett
//      spanyol haladás átvétele, félbeszakítva is; offline; a visszaállító lap. A szavak a próbáé, az appban még nincs spanyol szó.
//   3b7. Fordított kártyák két eszközön (HB-01), japánul, angolul és spanyolul: két böngészőprofil négy napon át, az egyik két napig
//      nem éri el a felhőt; a visszatérése után a másikon értékelt kártyák sértetlenek, naponta egy adag új kártya marad.
//   3b8. Napi feladatok két eszközön (HB-03): két egyszerre nyitott böngészőprofil, azonos típusú, de eltérő témájú feladatokkal,
//      angolul és japánul; a két eszköz ugyanazt mutatja, és a szinkron nyugalomba jut, nem írnak vég nélkül a felhőbe.
//   3b9. Fejlesztői belépés (LL-048): öt valódi koppintás a verziószámon, a diagnosztika kapcsolója; a jogosultság nélküli fiók semmit nem
//      kap, és a központ kódját sem kéri le; az engedélyezett feltölti az adatfájlt, és a központ elszigetelt keretben nyílik meg (az app
//      táraihoz és ablakához nem fér hozzá), 360, 393 és 1280 px-en, két témában; vissza gomb, Escape, kijelentkezés, fiókváltás, offline;
//      a lap közvetlenül megnyitva, adat nélkül; a tanulói adat közben betűre változatlan.
//   3b10. A tárhely hibái (HB-04): a könyvtár, az adatbázis vagy a szavak nem érhetők el: hibaképernyő, a tár, a localStorage és a felhő betűre
//      változatlan, az Újrapróbálom után megvan a haladás; offline is, hiányzó gyorsítótárral is; az elrendezés három szélességen, két témában;
//      a visszaállító lap ugyanezeknél a hibáknál.
//   3c. Zászló és romaji (V13.172.1): az ismétlő kártya zászlója helyes válasz után is látszik és jelöl, a fókusz a Jó
//      gombon marad (az Enter értékel), az ütemezés nem változik; a lecke körének Romaji gombja alapból rejtve, bekapcsolva
//      a romaji látszik, és újratöltés után is bekapcsolva marad; 360 és 1280 px-en a kártya nem lóg ki.
//   3d. A lecke állapota (V13.173): az 1. lecke végiglapozása valódi kattintással (minden lap, minden gyors kérdés)
//      teljesíti a tananyagot; az Ellenőrizd magad lapon a blokk és a körök két csoportja; újratöltés után a Leckék
//      listájában is megvan; az ellenőrző kör eredményoldala (cím, egy fő gomb, a blokk) és a Következő lecke gomb;
//      360 és 1280 px-en az olvasó lapja és az eredményoldal nem lóg ki.
//   3e. Lecke-zárás részkörökben (V13.175): a 41. lecke (31 szó) zárása telefonon (360 px), a 46. leckéé (29 szó) asztali
//      szélességen (1280 px), valódi kattintásokkal a Modulok, Lecke-zárások útján: 10 szavas részkörök, Kilépés a részkör
//      közben és Később folytatom a részkör végén, újratöltés, Folytatás a lecke oldaláról ugyanannál a kérdésnél, az első
//      felmérés 90% alatt, a hibás szavak javítókörben, a lezárás a 90% elérésekor azonnal, a jutalom egyszer; a lista
//      állapotai (Zárható, Folyamatban, Javításra vár, Lezárva), a szavak válaszszáma nem változik, semmi nem lóg ki.
//   3f. Olvasmányok (V13.176): telefonon (360 px) a fejléc valódi kattintásával a japán Olvasmányok terület (alul csak a
//      Kezdőlap és a Statisztika), a könyvtár CTA-ja, Kandzsi és Kana nézet, a bekezdés Fordítás gombja, vissza és
//      Folytatás, a folytatásos szöveg fejezetei, a görgetés utáni pozíció újratöltés után ugyanott, az Elolvastam
//      értesítője és a Statisztika; 360, 393, 768 és 1280 px-en, sötét és világos témában a könyvtár, mind a tizennyolc szöveg
//      minden fejezete mindkét nézetben és a Statisztika nem lóg ki.
//   3g. Interaktív olvasás (V13.177): telefonon (393 px) valódi kattintással a szöveg egy szavára a szólap (jelentés,
//      lecke, kandzsi, a fókusz a bezáró gombon, az egyszeri tipp eltűnik), Megjelölöm és értesítő, Escape; billentyűzettel
//      a Szavak lista és a sor gombja (a fókusz visszatér); a Nyelvtan panel; a kérdések (rossz és jó válasz, mentett
//      eredmény, Megnézem a szövegben); a könyvtár sora; a teljes fókuszlista-út: a Szókincs lecke fókusz listája, a
//      gyakorlókártya zászlója (levéve), újratöltés után az olvasóban is levéve, újra jelölve és újratöltve jelölve;
//      360, 393, 768 és 1280 px-en, sötét és világos témában a szólap, a panelek és a kérdések nem lógnak ki.
//   3h. Az olvasmányok bővítése (V13.178), a próbaszövegekkel (tests/fixtures/reading-v178/; a valódi tartalom a
//      lektorálás után jön, addig a reading-src/ és a reading/ nem változik): a könyvtárban az új műfajok és a
//      fejezetszám; a hosszú fejezet szövegbeli kérdései (összecsukott sor, kinyitás, rossz válasz, felirat, összecsukás,
//      Ugrás a kérdéshez, újratöltés félúton és visszaállítás, egyszer mentett eredmény); a Kérdések olvasás közben
//      kapcsoló újratöltés után is; a párbeszéd beszélője, a levél és a hirdetmény sortörése. Két élő szövegen is
//      (n5-pan-no-mise, n5-ame-no-hi): a félbehagyott próbálkozás újratöltés után visszajön (válaszsorrend, válaszok), közben
//      nincs új eredmény, és a V13.177-es eredmény (legutóbbi, legjobb, összesítés) betűre változatlan; a befejezés egyszer
//      számít. 360, 393, 768 és 1280 px-en, sötét és világos témában, Kandzsi és Kana nézetben a párbeszéd, a levél, a
//      napló, a hirdetmény és a hosszú fejezet (nyitott kérdésekkel, fordítással) nem lóg ki.
//   3i. Olvasmányok 2.0: a könyvtár tizenkét új, lektorálatlan szövege (három N5, három N4, hat N3): a könyvtár sorai, a
//      teljes szöveg kandzsival és kanával, minden szó lapja telefonon, a
//      kérdések és az Elolvastam újratöltés után is, a szókártyák tárolója közben betűre változatlan; 360, 393, 768 és
//      1280 px-en, sötét és világos témában semmi nem lóg ki; valódi offline próba: külön helyi szerver, service worker,
//      a szerver leáll, mindegyik szöveg olvasható és megválaszolható, offline újratöltés után az eredmény megvan.
//   3j. Olvasmányok 2.0, a könyvtár és az olvasó fejléce mind a tizennyolc szöveggel: szintcsoportok, N3 szűrő, Lektorálatlan pontosan az új szövegeknél, az
//      ismert szavak aránya (megtanult szó nélkül nincs); a jelölt szavak száma minden szövegben annyi, amennyi a százalékból
//      hiányzik; 44 px-es célok, billentyűzetes út, 50 ms alatti számítás; 360 és 393 (mobil), 768 és 1280 px-en (asztali),
//      sötét és világos témában a kilógás, minden szövegelem kontrasztja (4,5) és a jelölés vonaláé (3).
//   4. Tanulás: a Kezdőlap gombja, Tudom, a mentés újratöltés után, a Kilépés gomb.
//   5. Navigáció és gombok (V13.166, V13.168): a logó, a hat tanulási terület (V13.176-tól az Olvasmányok is) és a négy fő képernyő a fejléc és az alsó
//      menü valódi kattintásával, a modulok vissza gombja, a Profil Új szó ablaka, a Statisztika fülei, a párbeszéd
//      Fordítás gombja és a Csak japánul beállítás újratöltés után, a tanulási út, a csökkentett mozgás.
//   6. Dolgozat: indítás a listából, egy válasz, kilépés, újratöltés, Folytatom ugyanannál a kérdésnél, Eldobom. V13.178:
//      másik dolgozat indítása és eldobása után az első félbehagyott megmarad; lassú kapcsolatnál a Folytatom a dolgozat
//      olvasott szövegeire vár, és utána a kérdés a szövegével együtt jelenik meg.
//   6b. N3 próbavizsga, hang nélkül (LL-036): kapcsoló nélkül sehol nincs, és a kérdései sem töltődnek le; ?n3=be után vizsga-módban válasz,
//      Előző és Következő, áttekintés, ugrás egy kérdéshez, billentyűzet, újratöltés és Folytatom, a rész lezárása rákérdezéssel, szünet, eredmény;
//      gyakorló módban mind a 102 kérdés a magyarázatával 320, 390 és 1280 px-en, két témában: semmi nem lóg ki, a gombok elég nagyok.
//   7. Elrendezés: 360, 393, 768 és 1280 px széles ablak, világos és sötét téma: a fő képernyők nem lógnak ki oldalra,
//      a téma a választott.
//
// A külső szolgáltatásokat (kiejtés: Google TTS; felhő: Firebase; betűk: Google Fonts) a próba letiltja, így helyben és a
// GitHub Actionsben ugyanaz fut, és az eredmény nem függ a hálózattól. A tárolót adó localforage a
// tárolóból jön (vendor/, HB-04); a cdnjs-hez menő kérés hiba. Hiba még: kezeletlen kivétel, konzolhiba, a saját címről elbukott kérés, váratlan megerősítő ablak, vagy egy ellenőrzés, ami nem teljesül.
//
// Csak néhány csoport: ONLY=practice,resume (betoltes, sw, practice, resume, rounds, sync, accounts, accounts2, accounts3, accounts4, accounts5, accounts6, spanish, focus, status, lessontest, reading, reading2, reading3, reading4, reading5, learn, nav,
// nav2, exam, examn3, layout, reverse, quests, dev, store). Képek az elrendezésről és a fő lépésekről: SHOTS=<mappa>. Kell hozzá a Playwright és a Chromium
// (npm ci, majd npx playwright install chromium).
// Kilépési kód: 0, ha minden rendben, 1, ha valami nem, 2, ha nincs Playwright.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LF_FILE, ROOT, externalOf, isOldCdn, loadPlaywright, startServer } from './browser-lib.mjs';
import { createCloud } from './browser-cloud.mjs';
import { buildPack } from './admin-export.mjs';
import { readData } from './admin-git.mjs';
import { contents, fingerprint } from '../admin/js/derive.js';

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

  const noCdn = ctx => ctx.route(url => isOldCdn(url.href), route => { note('kérés a cdnjs-hez', route.request().url()); return route.abort('blockedbyclient'); });
  // Egy böngészőprofil (tiszta tárolóval) és benne egy lap, a figyelőkkel
  async function open({ width = 393, height = 852, reducedMotion = 'no-preference', serviceWorkers = 'allow', base = BASE } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion, serviceWorkers });
    await ctx.route(url => !!externalOf(url.href), route => {
      const svc = externalOf(route.request().url());
      blocked.set(svc, (blocked.get(svc) || 0) + 1);
      return route.abort('blockedbyclient');
    });
    await noCdn(ctx);
    const t = { ctx, dialogs: [] };
    t.attach = page => {
      t.loads = 0;
      page.on('load', () => { t.loads++; });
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
        if (url.startsWith(base)) note('elbukott kérés', `${url.replace(base, '/')} (${req.failure()?.errorText})`);
      });
      page.on('response', res => { if (res.url().startsWith(base) && res.status() >= 400) note('HTTP ' + res.status(), res.url().replace(base, '/')); });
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
    t.goto = async () => { await t.page.goto(base + 'index.html', { waitUntil: 'load' }); await t.ready(); await t.wait(600); };
    // Service workerrel az első megnyitáskor a service worker átveszi az oldalt. V13.178-tól ez nem tölt újra (js/app/sw.js):
    // kivárjuk az átvételt és utána még 1,5 s-ot (ha valami mégis újratöltene, az most történne), és feljegyezzük,
    // hány betöltés volt (az 1. csoport ellenőrzi, hogy egy).
    t.swTakeover = async () => {
      const controlled = await t.until(() => !!navigator.serviceWorker.controller, null, 30000);
      await t.wait(1500);
      await t.ready();
      t.takeover = { controlled, loads: t.loads, nav: await t.P(() => performance.getEntriesByType('navigation')[0]?.type) };
      return t.takeover;
    };
    t.reload = async () => { await t.page.reload({ waitUntil: 'load' }); await t.ready(); await t.wait(600); };
    t.screen = () => t.P(() => document.body.dataset.screen);
    t.toast = () => t.P(() => document.getElementById('toast')?.textContent.trim() || '');
    t.shot = async name => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await t.page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
    return t;
  }

  // A könyvtáron kívüli olvasmányok (próbaszövegek, ki nem adott szövegek) a valódi appban: az index a végükkel bővül, a
  // JSON-juk a memóriából jön. withTexts: a kiszolgált index; textOpener: böngészőprofil nyitása velük (service worker
  // nélkül, hogy minden kérés a próbához jöjjön)
  const withTexts = (index, items, { indexEntry, wordsEntry }) => `${index}\n// böngészős próba: könyvtáron kívüli szövegek\nREADING_INDEX.push(...${JSON.stringify(items.map(x => indexEntry(x.t, x.text)))});\nObject.assign(READING_WORDS, ${JSON.stringify(Object.fromEntries(items.map(x => [x.t.id, wordsEntry(x.t)])))});\n`;
  const textOpener = (items, build) => {
    const json = new Map(items.map(x => [x.t.id, x.text]));
    const idOf = href => /\/reading\/([^/?]+)\.json/.exec(href)?.[1] || '';
    return async opts => {
      const t = await open({ ...opts, serviceWorkers: 'block' });
      await t.ctx.route(url => url.href.startsWith(BASE) && /\/reading_index\.js(\?|$)/.test(url.href), async route => {
        const res = await route.fetch();
        await route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: withTexts(await res.text(), items, build) });
      });
      await t.ctx.route(url => url.href.startsWith(BASE + 'reading/') && json.has(idOf(url.href)),
        route => route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: json.get(idOf(route.request().url())) }));
      return t;
    };
  };

  /* ── Közös lépések ─────────────────────────────────── */
  const visible = (t, sel) => t.page.locator(sel).filter({ visible: true }).first();
  const click = async (t, sel, after = 300) => {
    const el = visible(t, sel);
    await el.waitFor({ timeout: 10000 });
    await el.evaluate(n => n.scrollIntoView({ block: 'center' }));
    await el.click();
    await t.wait(after);
  };
  // A látható szöveg kontrasztja az összetett háttérhez mérve (átmenet nélkül), és a jelölés vonaláé; a leggyengébbek
  const contrast = (t, root) => t.P(sel => {
    const st = document.createElement('style');
    st.textContent = '* { transition: none !important; animation: none !important; }';
    document.head.append(st);
    const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const rgba = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const mix = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3]));
    const lum = c => { const [r, gr, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * gr + 0.0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const ground = el => {
      const layers = [];
      for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3]) layers.push(c); if (c[3] === 1) break; }
      return layers.reverse().reduce((b, c) => mix(c, b), rgba(getComputedStyle(document.body).backgroundColor).slice(0, 3));
    };
    const out = [];
    for (const el of document.querySelectorAll(`${sel} *`)) {
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!own || !el.getClientRects().length || !el.checkVisibility()) continue;
      const cs = getComputedStyle(el), bg = ground(el);
      let op = 1;
      for (let e = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      const fg = rgba(cs.color); fg[3] *= op;
      out.push([ratio(mix(fg, bg), bg), 4.5, el.className || el.tagName, el.textContent.trim().slice(0, 16)]);
      if (el.classList.contains('rd-unk')) out.push([ratio(mix(rgba(cs.textDecorationColor), bg), bg), 3, 'jelölés vonala', el.textContent.trim().slice(0, 16)]);
    }
    st.remove();
    return { n: out.length, bad: out.filter(x => x[0] < x[1]).map(x => `${x[2]} „${x[3]}” ${x[0].toFixed(2)}`), min: Math.min(...out.map(x => x[0])).toFixed(2) };
  }, root);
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
  // Az első megnyitáskor a service worker átveszi az oldalt (V13.178: újratöltés nélkül): ezt kivárjuk
  const mainTab = async () => {
    if (!main) {
      main = await open();
      await main.goto();
      await main.swTakeover();
      await main.wait(1000);
    }
    return main;
  };

  /* ── 1b. Service worker (V13.178) ─────────────────────
     Saját szerveren: a „transform” kampóval a lemez módosítása nélkül szolgálja ki a következő verziót (N+1): emelt ?v=
     és gyorsítótárnév, és egy keveredésjelző (a js/ui/toast.js új exportja, a main.js importálja; régi toast.js mellett
     a modulgráf elbukik). „N1-old”: ugyanez import map nélkül (az import mapet nem ismerő böngésző utánzása). */
  async function swSection() {
    const VERSION = CACHE_NAME.slice('lexilearn-v'.length).replace(/-/g, '.');
    const NEXT = `${VERSION}.9`;
    const NEXT_CACHE = `lexilearn-v${NEXT.replace(/\./g, '-')}`;
    const ATTEMPTS = 'lexi_reading_attempts_v1';
    const PAN = 'n5-pan-no-mise', AME = 'n5-ame-no-hi', YAMA = 'n4-yama-no-ue-no-mise';
    let mode = 'N';
    const transform = (rel, buf) => {
      if (mode === 'N') return null;
      const s = buf.toString('utf8');
      if (rel === '/index.html') {
        const html = s.split(`?v=${VERSION}`).join(`?v=${NEXT}`);
        return mode === 'N1-old' ? html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '') : html;
      }
      if (rel === '/sw.js') return s.replace(`const CACHE_NAME = '${CACHE_NAME}'`, `const CACHE_NAME = '${NEXT_CACHE}'`);
      if (rel === '/js/ui/toast.js') return `${s}\nexport const __swProbe = '${NEXT}';\n`;
      if (rel === '/js/main.js') return `import { __swProbe } from './ui/toast.js';\nwindow.__swProbe = __swProbe;\n${s}`;
      return null;
    };
    // Saját profil és lapok, saját hibagyűjtéssel (a régi böngésző utánzásában a keveredés hibája várt)
    const swOpen = async base => {
      const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'allow' });
      await ctx.route(url => !!externalOf(url.href), route => route.abort('blockedbyclient'));
      await noCdn(ctx);
      const tab = async () => {
        const page = await ctx.newPage();
        const p = { ctx, page, loads: 0, errs: [] };
        page.on('load', () => { p.loads++; });
        page.on('pageerror', e => { const text = String(e && e.message || e); if (!externalOf(text)) p.errs.push(`kivétel: ${text}`); });
        page.on('console', m => {
          if (m.type() !== 'error') return;
          const text = m.text();
          if (/^Failed to load resource/.test(text) || externalOf(text) || externalOf(m.location()?.url || '') || /firebase|firestore/i.test(text)) return;
          p.errs.push(`konzolhiba: ${text}`);
        });
        page.on('requestfailed', req => {
          const url = req.url();
          if (!externalOf(url) && url.startsWith(base)) p.errs.push(`elbukott kérés: ${url.replace(base, '/')} (${req.failure()?.errorText})`);
        });
        page.on('dialog', d => { p.errs.push(`megerősítő ablak: ${d.message()}`); d.accept().catch(() => {}); });
        p.P = (fn, arg) => page.evaluate(fn, arg);
        p.wait = ms => page.waitForTimeout(ms);
        p.until = async (fn, arg, ms = 15000) => {
          for (const end = Date.now() + ms; Date.now() < end; await p.wait(150)) if (await p.P(fn, arg).catch(() => false)) return true;
          return false;
        };
        p.ready = () => page.waitForFunction(() => typeof window.showScreen === 'function' && window.appData?.japanese?.words?.length > 0
          && !!document.body.dataset.screen, null, { timeout: 45000 });
        p.goto = async () => { await page.goto(base + 'index.html', { waitUntil: 'load' }); await p.ready(); };
        return p;
      };
      return { ctx, tab };
    };
    const cacheNames = p => p.P(async () => (await caches.keys()).sort());
    const toastState = p => p.P(() => {
      const t = document.getElementById('toast');
      const nav = document.getElementById('bottom-nav');
      const r = t.getBoundingClientRect(), n = nav?.getBoundingClientRect();
      return {
        shown: t.classList.contains('show') && t.classList.contains('toast-update') && !!t.querySelector('button.toast-action'),
        text: t.textContent.replace(/\s+/g, ' ').trim(),
        overlap: !!n && n.height > 0 && getComputedStyle(nav).display !== 'none' && r.bottom > n.top && r.top < n.bottom,
        gap: n ? Math.round(n.top - r.bottom) : null
      };
    });
    const rOpen = async (p, id) => { await p.P(async i => { window.setMode('reading'); await window.openReading(i); }, id); await p.wait(400); };
    const rPick = (p, qi, oi) => click(p, `#rd-q-${qi} .rd-opt[onclick$=", ${oi})"]`, 250);
    const rBack = async p => { await p.P(() => window.readingBack()); await p.wait(300); };
    const rState = p => p.P(() => [...document.querySelectorAll('#rd-quiz .rd-q')].map(li => ({
      order: [...li.querySelectorAll('.rd-opt')].map(b => Number(/,\s*(\d+)\)$/.exec(b.getAttribute('onclick'))?.[1])),
      st: li.classList.contains('is-right') ? 'right' : li.classList.contains('is-wrong') ? 'wrong' : '-'
    })));
    const snap = p => p.P(([k, pan, ame, run]) => {
      const r = window.appData.japanese.globalStats.reading?.texts || {};
      return { ame: JSON.stringify(r[ame]?.q ?? null), pan: JSON.stringify(r[pan]?.q ?? null), attempt: JSON.stringify(JSON.parse(localStorage.getItem(k) || 'null')?.[`${pan}/c1`] ?? null), run: localStorage.getItem(run) };
    }, [ATTEMPTS, PAN, AME, RUN_KEY]);

    let S = await startServer(0, { transform });
    let SB = `http://127.0.0.1:${S.port}/`;

    // 1. Friss profil, első látogatás: egyetlen betöltés, az azonnali koppintás megmarad
    {
      const prof = await swOpen(SB);
      const p = await prof.tab();
      await check('friss profil, első látogatás: egyetlen betöltés; a megnyitás után azonnal, még az átvétel előtt tett koppintás (Statisztika) az átvétel után is érvényes, értesítő nincs', async () => {
        await p.page.goto(SB + 'index.html', { waitUntil: 'load' });
        await p.ready();
        await p.P(() => { window.__takenAt = null; navigator.serviceWorker.addEventListener('controllerchange', () => { window.__takenAt = performance.now(); }); });
        const before = await p.P(() => ({ controlled: !!navigator.serviceWorker.controller, t: Math.round(performance.now()) }));
        await click(p, '.bottom-nav .nav-item[data-screen="stats"]', 0);
        const clickedAt = await p.P(() => Math.round(performance.now()));
        const taken = await p.until(() => !!navigator.serviceWorker.controller, null, 30000);
        await p.wait(3000);
        const after = await p.P(() => ({ screen: document.body.dataset.screen, nav: performance.getEntriesByType('navigation')[0]?.type, takenAt: Math.round(window.__takenAt || -1), toast: document.getElementById('toast').textContent }));
        const names = await cacheNames(p);
        return {
          ok: !before.controlled && taken && after.takenAt > clickedAt && after.screen === 'stats' && p.loads === 1 && after.nav === 'navigate'
            && !/Új verzió/.test(after.toast) && names.includes(CACHE_NAME) && p.errs.length === 0,
          detail: `betöltés: ${p.loads}, navigáció: ${after.nav}; kattintás ${before.t} és ${clickedAt} ms között, átvétel ${after.takenAt} ms-nál; képernyő: ${after.screen}${p.errs.length ? `; ${p.errs.join(' | ')}` : ''}`
        };
      });
      await prof.ctx.close();
    }

    // 2–4. Frissítés futás közben két lappal, értesítő, Frissítés hálózat nélkül
    const prof = await swOpen(SB);
    const A = await prof.tab();
    await A.goto();
    await A.until(async n => !!navigator.serviceWorker.controller && (await caches.keys()).includes(n), CACHE_NAME, 30000);
    let s0 = null, B = null;
    await check('az A lapon (V(N)) a kiinduló állapot: V13.177-es eredmény (Esős nap 2/3), félbehagyott próbálkozás (Pékség, 2 válasz), félbehagyott gyakorlókör', async () => {
      await rOpen(A, AME);
      await rPick(A, 0, 0); await rPick(A, 1, 0); await rPick(A, 2, 1);
      await rBack(A);
      await rOpen(A, PAN);
      await rPick(A, 0, 0); await rPick(A, 1, 1);
      await rBack(A);
      const n = await selectWords(A, 3);
      await click(A, '.dock-start', 600);
      await dontKnow(A);
      s0 = await snap(A);
      const q = JSON.parse(s0.ame);
      return {
        ok: n === 3 && q?.c1?.l?.k === 2 && q.c1.l.n === 3 && JSON.stringify(JSON.parse(s0.attempt)?.p) === '[0,1,null,null]' && (await A.P(() => document.body.dataset.screen)) === 'practice' && A.errs.length === 0,
        detail: `Esős nap: ${JSON.stringify(q?.c1?.l)}; Pékség: ${JSON.stringify(JSON.parse(s0.attempt)?.p)}${A.errs.length ? `; ${A.errs.join(' | ')}` : ''}`
      };
    });
    await check('kiadás (a szerver N+1-et ad), a B lap megnyílik: az új verzió hibátlanul fut (keveredésjelző), értesítő és újratöltés nincs (azonos verzió)', async () => {
      mode = 'N1';
      B = await prof.tab();
      await B.goto();
      const swapped = await A.until(async ([nn, on]) => { const k = await caches.keys(); return k.includes(nn) && !k.includes(on); }, [NEXT_CACHE, CACHE_NAME], 40000);
      await B.wait(3000);
      const b = await B.P(() => ({ probe: window.__swProbe, ctrl: !!navigator.serviceWorker.controller, toast: document.getElementById('toast').textContent }));
      return {
        ok: swapped && b.probe === NEXT && b.ctrl && !/Új verzió/.test(b.toast) && B.loads === 1 && B.errs.length === 0,
        detail: `új gyorsítótár: ${swapped}; keveredésjelző: ${b.probe}; B betöltés: ${B.loads}${B.errs.length ? `; ${B.errs.join(' | ')}` : ''}`
      };
    });
    await check('az A lapon (régi verzió, gyakorlókör közben): nincs újratöltés és nincs értesítő; az állapot érintetlen', async () => {
      await A.wait(1500);
      const st = await toastState(A);
      const now = await snap(A);
      return {
        ok: A.loads === 1 && !st.shown && (await A.P(() => document.body.dataset.screen)) === 'practice' && JSON.stringify(now) === JSON.stringify(s0) && A.errs.length === 0,
        detail: `betöltés: ${A.loads}; értesítő: ${st.shown}; állapot azonos: ${JSON.stringify(now) === JSON.stringify(s0)}`
      };
    });
    let runAfterExit = null;
    await check('a kör elhagyása után (Gyakorlás, a kör mentve) megjelenik az értesítő a Frissítés gombbal, az alsó sáv fölött; 8 s után eltűnik, újratöltés közben sincs', async () => {
      await click(A, '#screen-practice .practice-top .btn-ghost', 600);
      runAfterExit = await A.P(k => localStorage.getItem(k), RUN_KEY);
      const screen = await A.P(() => document.body.dataset.screen);
      const st = await toastState(A);
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await A.page.screenshot({ path: path.join(SHOTS, '01b-frissites-ertesito.png') }); }
      await A.wait(8600);
      const later = await toastState(A);
      return {
        ok: screen === 'dashboard' && !!runAfterExit && st.shown && st.text === 'Új verzió érhető el. Frissítés' && !st.overlap && st.gap >= 8 && !later.shown && A.loads === 1 && A.errs.length === 0,
        detail: `${screen}: „${st.text}”, az alsó sáv fölött ${st.gap} px; 8,6 s múlva látszik: ${later.shown}; betöltés: ${A.loads}`
      };
    });
    let pos = null;
    await check('olvasás közben (előtérbe kerülés után sem) nincs értesítő; a könyvtárba visszalépve újra megjelenik', async () => {
      await rOpen(A, YAMA);
      await A.P(() => document.dispatchEvent(new Event('visibilitychange'))); // az app előtérbe kerül: újra jár az értesítő
      await A.wait(300);
      const inReader = await toastState(A);
      // A tároló írásai naplózva (a munkamenet-tárban, az újratöltés után is olvasható) és lassítva: a kattintás előtt
      // indult írás függőben marad (lassú tároló), utána 400 ms. A kilépéskor mentett pozíció így csak akkor kerül a
      // tárolóba, ha a Frissítés a saját teljes mentését megvárja.
      await A.P(() => {
        window.__lfDelay = 600000;
        sessionStorage.setItem('__swlog', '[]');
        const log = x => { const l = JSON.parse(sessionStorage.getItem('__swlog') || '[]'); l.push(x); sessionStorage.setItem('__swlog', JSON.stringify(l)); };
        window.addEventListener('pagehide', e => log(`pagehide:${e.isTrusted ? 'valódi' : 'mentés'}`));
        const orig = localforage.setItem.bind(localforage);
        localforage.setItem = (k, v) => { log(`ír:${k}`); return new Promise(r => setTimeout(r, window.__lfDelay)).then(() => orig(k, v)).then(res => { log(`kész:${k}`); return res; }); };
      });
      await A.P(() => { const el = document.querySelector('#reader-root .rd-para:nth-child(5)'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90); });
      await A.wait(250); // a görgetés mentése (1 s) előtt lép vissza: a pozíciót a kilépés menti, lassú írással
      await rBack(A);
      pos = await A.P(id => { const x = window.appData.japanese.globalStats.reading.texts[id]; return `${x.c}/${x.p}`; }, YAMA);
      const ok = await A.until(() => document.getElementById('toast').classList.contains('toast-update'), null, 3000);
      const st = await toastState(A);
      return { ok: !inReader.shown && ok && st.shown && !st.overlap && pos !== 'c1/p1', detail: `olvasóban: ${inReader.shown}; a könyvtárban: ${st.shown}; a pozíció a memóriában: ${pos}` };
    });
    await check('Frissítés hálózat nélkül: előbb a pagehide mentők, a tároló minden írása befejeződik, utána pontosan egy újratöltés; az új verzió a gyorsítótárból indul', async () => {
      await A.wait(400); // a gomb a beúszás után kattintható
      await A.P(() => { window.__lfDelay = 400; });
      await S.stop();
      await prof.ctx.setOffline(true);
      const loaded = A.page.waitForEvent('load', { timeout: 30000 });
      await click(A, '#toast .toast-action', 0);
      await loaded;
      await A.ready();
      await A.wait(2500);
      const log = await A.P(() => JSON.parse(sessionStorage.getItem('__swlog') || '[]'));
      const a = await A.P(() => ({ probe: window.__swProbe, nav: performance.getEntriesByType('navigation')[0]?.type, ctrl: !!navigator.serviceWorker.controller }));
      const names = await cacheNames(A);
      const real = log.indexOf('pagehide:valódi');
      const flush = log.indexOf('pagehide:mentés');
      const pending = log.slice(0, flush).filter(x => x.startsWith('ír:')); // a kilépés függőben lévő írása
      const writes = log.slice(flush, real).filter(x => x.startsWith('ír:'));
      const done = log.slice(flush, real).filter(x => x.startsWith('kész:'));
      return {
        ok: flush >= 0 && real > flush && log.filter(x => x === 'pagehide:valódi').length === 1 && log.filter(x => x === 'pagehide:mentés').length === 1
          && pending.includes('ír:lexi_stats') && !log.slice(0, flush).includes('kész:lexi_stats')
          && ['lexi_words', 'lexi_stats', 'lexi_playlists', 'lexi_settings'].every(k => writes.includes(`ír:${k}`) && done.includes(`kész:${k}`)) && done.length === writes.length
          && A.loads === 2 && a.nav === 'reload' && a.probe === NEXT && a.ctrl && names.includes(NEXT_CACHE) && !names.includes(CACHE_NAME) && A.errs.length === 0,
        detail: `napló: ${log.join(' ')}; betöltés: ${A.loads}, ${a.nav}; verzió: ${a.probe}; tárak: ${names.join(', ')}${A.errs.length ? `; ${A.errs.join(' | ')}` : ''}`
      };
    });
    await check('az újratöltés után (hálózat nélkül) megvan: az olvasási pozíció, a félbehagyott próbálkozás (sorrend, válaszok), a gyakorlókör és a V13.177-es eredmény betűre', async () => {
      const now = await snap(A);
      const got = await A.P(id => { const x = window.appData.japanese.globalStats.reading?.texts?.[id]; return x ? `${x.c}/${x.p}` : null; }, YAMA);
      await rOpen(A, PAN);
      const half = await rState(A);
      const order = JSON.stringify(JSON.parse(s0.attempt)?.o);
      return {
        ok: got === pos && now.ame === s0.ame && now.pan === s0.pan && now.attempt === s0.attempt && now.run === runAfterExit
          && half.map(x => x.st).join(',') === 'right,wrong,-,-' && JSON.stringify(half.map(x => x.order)) === order && A.errs.length === 0,
        detail: `pozíció: ${got} (mentve: ${pos}); Esős nap azonos: ${now.ame === s0.ame}; Pékség: ${half.map(x => x.st).join(',')}, sorrend azonos: ${JSON.stringify(half.map(x => x.order)) === order}; kör azonos: ${now.run === runAfterExit}`
      };
    });
    await check('hálózat nélkül még egy hideg indulás: az új verzió a gyorsítótárból', async () => {
      await A.page.reload({ waitUntil: 'load' });
      await A.ready();
      const probe = await A.P(() => window.__swProbe);
      return { ok: probe === NEXT && A.loads === 3 && A.errs.length === 0, detail: `verzió: ${probe}; betöltés: ${A.loads}` };
    });
    await prof.ctx.close();

    // 5. Az import mapet nem ismerő böngésző utánzása: a V(N) service worker alatt a verzió nélküli modulok a régi
    // gyorsítótárból jönnek, a keveredésjelző elbuktatja az indulást; az új service worker átvétele után a védőháló
    // pontosan egyszer tölt újra
    mode = 'N';
    S = await startServer(0, { transform });
    SB = `http://127.0.0.1:${S.port}/`;
    {
      const old = await swOpen(SB);
      const p = await old.tab();
      await p.goto();
      await p.until(async n => !!navigator.serviceWorker.controller && (await caches.keys()).includes(n), CACHE_NAME, 30000);
      await check('import map nélküli böngésző a kiadás után: az első betöltés a keveredés miatt elbukik, a védőháló egyszer újratölt, utána az új verzió fut, több újratöltés nincs', async () => {
        mode = 'N1-old';
        const startLoads = p.loads;
        await p.page.reload({ waitUntil: 'load' });
        const healed = await p.until(n => window.__swProbe === n && typeof window.showScreen === 'function', NEXT, 40000);
        await p.wait(5000);
        const st = await p.P(() => ({ key: sessionStorage.getItem('lexi_sw_heal'), probe: window.__swProbe, nav: performance.getEntriesByType('navigation')[0]?.type, map: !!document.querySelector('script[type="importmap"]') }));
        const loads = p.loads - startLoads;
        const mixed = p.errs.filter(e => /__swProbe/.test(e));
        const other = p.errs.filter(e => !/__swProbe/.test(e));
        return {
          ok: healed && loads === 2 && st.probe === NEXT && st.key === null && !st.map && mixed.length >= 1 && other.length === 0,
          detail: `betöltés a kiadás után: ${loads}; fut: ${healed}, verzió: ${st.probe}; kulcs: ${st.key}; a keveredés hibája: ${mixed[0]?.slice(0, 90)}${other.length ? `; más hiba: ${other.join(' | ')}` : ''}`
        };
      });
      await old.ctx.close();
    }
    await S.stop();
  }

  /* ── 1. Betöltés ───────────────────────────────────── */
  if (section('betoltes', '1. Betöltés (tiszta profil, service worker)')) {
    const t = await mainTab();
    await check('az app betölt, a Kezdőlap látszik', async () => ({ ok: (await t.screen()) === 'home', detail: await t.screen() }));
    await check(`a service worker átveszi az oldalt, a gyorsítótár neve a sw.js szerinti (${CACHE_NAME})`, async () => {
      const ok = await t.until(async name => !!navigator.serviceWorker.controller && (await caches.keys()).includes(name), CACHE_NAME, 30000);
      return { ok, detail: (await t.P(async () => (await caches.keys()).join(', '))) };
    });
    await check('a tároló (localforage, IndexedDB) működik', () => t.P(() => typeof localforage !== 'undefined' && localforage.driver() === 'asyncStorage'));
    // V13.178: az átvétel nem tölt újra (az első koppintás nem vész el; részletesen: 1b. csoport)
    await check('az átvétel után sincs újratöltés: egyetlen betöltés, a lap navigációja „navigate”', async () => ({
      ok: t.takeover?.controlled === true && t.takeover.loads === 1 && t.takeover.nav === 'navigate',
      detail: `vezérelt: ${t.takeover?.controlled}, betöltés: ${t.takeover?.loads}, navigáció: ${t.takeover?.nav}`
    }));
    await t.shot('01-betoltes');
  }

  /* ── 1b. Service worker (V13.178) ───────────────────── */
  if (section('sw', '1b. Service worker: első megnyitás, frissítés futás közben, Frissítés hálózat nélkül, régi böngésző')) {
    await swSection();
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
  if (section('kana', '3b2. Kana kör telefonon: a négy válaszgomb, a sorozat a válasz után (V13.178)')) {
    const KANA_SIZES = [[320, 568], [360, 640], [375, 667], [393, 852]];
    // Egy pillanatkép: a gombok helye, mi látszik a kártyán, takar-e valamit a Tovább
    const kanaView = t => t.P(() => {
      const box = el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height, w: r.width }; };
      const next = document.getElementById('kq-next');
      return {
        card: box(document.querySelector('#kq-body .kq-card')), text: document.querySelector('#kq-body .kq-card').textContent.replace(/\s+/g, ' ').trim(),
        streak: document.querySelector('#kq-body .kq-streak')?.textContent || '', opts: [...document.querySelectorAll('#kq-body .kq-opt')].map(box),
        next: next && !next.hidden ? box(next) : null, count: document.getElementById('kq-count').textContent.trim(),
        over: [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth],
        cut: [...document.querySelectorAll('#kq-body .kq-opt, #kq-body .kq-card')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).length
      };
    });
    const HINT = /egymás után helyes|Legutóbb hibás|Új/;
    for (const [width, height] of KANA_SIZES) {
      await check(`${width}×${height}: a gombok kitöltik az alsó részt, a sorozat csak a helyes válasz után, hibánál a Tovább nem takar`, async () => {
        const t = await open({ width, height, reducedMotion: 'reduce' });
        try {
          await t.goto();
          const bad = [];
          let share = 0;
          for (const [dir, theme] of [['read', 'dark'], ['rec', 'light']]) {
            await t.P(([d, th]) => {
              document.documentElement.dataset.theme = th;
              window.setMode('kana');
              window.startKanaRound({ dirs: [d], input: 'choice' });
            }, [dir, theme]);
            await t.wait(400);
            const size = async (v, end, label) => {
              const hs = v.opts.map(o => o.h);
              if (v.opts.length !== 4 || Math.max(...hs) - Math.min(...hs) > 1) bad.push(`${label}: nem egyforma gombok (${hs.map(Math.round)})`);
              if (Math.abs(end - Math.max(...v.opts.map(o => o.bottom))) > 20) bad.push(`${label}: a gombok nem érnek le (${Math.round(Math.max(...v.opts.map(o => o.bottom)))} / ${Math.round(end)})`);
              if (v.over[0] > 0 || v.over[1] > 0 || v.cut) bad.push(`${label}: görget vagy kilóg (${v.over}, ${v.cut})`);
            };
            const v0 = await kanaView(t);
            await size(v0, height, `${dir} kérdés`);
            const area = v0.opts[3].bottom - v0.opts[0].top;
            share = area / height;
            if (area <= v0.card.h) bad.push(`${dir}: a kártya nagyobb, mint a válaszok`);
            if (v0.streak || HINT.test(v0.text)) bad.push(`${dir}: a válasz előtt látszik a sorozat (${v0.text})`);
            await t.shot(`03b2-kana-${dir}-${width}-kerdes`);
            // helyes válasz: a sorozat megjelenik, a kártya nem ugrik, a következő kérdésen megint nincs
            const right = await t.P(async () => { const c = (await import('/js/kana/quiz.js')).kanaQuizState().cur; return c.options.indexOf(c.k); });
            await click(t, `#kq-body .kq-opt[data-i="${right}"]`, 60);
            const v1 = await kanaView(t);
            if (!/^\d+ egymás után helyes$/.test(v1.streak)) bad.push(`${dir}: helyes után nincs sorozat (${v1.text})`);
            if (Math.abs(v1.card.h - v0.card.h) > 1) bad.push(`${dir}: helyes után a kártya ugrik (${v0.card.h} → ${v1.card.h})`);
            await t.shot(`03b2-kana-${dir}-${width}-helyes`);
            await t.wait(900);
            const v2 = await kanaView(t);
            if (v2.streak || HINT.test(v2.text) || v2.count === v0.count) bad.push(`${dir}: a következő kérdés (${v2.count}: ${v2.text})`);
            // hibás válasz: a gombok a Tovább fölött maradnak, és a dupla koppintás nem ugorja át
            const wrong = await t.P(async () => { const c = (await import('/js/kana/quiz.js')).kanaQuizState().cur; return c.options.findIndex(o => o !== c.k); });
            await click(t, `#kq-body .kq-opt[data-i="${wrong}"]`, 450);
            const v3 = await kanaView(t);
            if (v3.streak || !v3.text.includes('Helyesen')) bad.push(`${dir}: hibás után (${v3.text})`);
            if (!v3.next) bad.push(`${dir}: nincs Tovább`);
            else await size(v3, v3.next.top, `${dir} hibás`);
            if (v3.next && v3.opts.some(o => o.bottom > v3.next.top)) bad.push(`${dir}: a Tovább eltakar egy gombot`);
            await t.shot(`03b2-kana-${dir}-${width}-hibas`);
            await click(t, '#kq-next .next-btn', 200);
            if ((await kanaView(t)).count === v2.count) bad.push(`${dir}: a Tovább nem lép`);
          }
          return { ok: !bad.length, detail: bad.join('; ') || `a gombok a képernyő ${Math.round(share * 100)}%-a` };
        } finally {
          await t.ctx.close();
        }
      });
    }
    await check('dupla koppintás a jobb alsó gombra: a javítás nem ugrik át', async () => {
      const t = await open({ width: 393, height: 852 });
      try {
        await t.goto();
        await t.P(() => { window.setMode('kana'); window.startKanaRound({ dirs: ['read'], input: 'choice' }); });
        await t.wait(400);
        const at = await t.P(async () => {
          const s = (await import('/js/kana/quiz.js')).kanaQuizState().cur; // az import map miatt az app saját példánya
          if (s.options[3] === s.k) { [s.options[3], s.options[2]] = [s.options[2], s.options[3]]; } // a jobb alsó legyen rossz válasz
          const r = document.querySelector('#kq-body .kq-opt[data-i="3"]').getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.bottom - 12 };
        });
        await t.page.mouse.dblclick(at.x, at.y, { delay: 20 });
        await t.wait(500);
        const v = await kanaView(t);
        return { ok: /^1 \//.test(v.count) && v.text.includes('Helyesen'), detail: `${v.count}: ${v.text}` };
      } finally {
        await t.ctx.close();
      }
    });
    await check('gépelés, írás, párosítás és asztali nézet: nem lóg ki, a sorozat ott is csak a válasz után', async () => {
      const bad = [];
      for (const [width, height] of [[375, 667], [1280, 800]]) {
        const t = await open({ width, height, reducedMotion: 'reduce' });
        try {
          await t.goto();
          for (const [dir, input] of [['read', 'type'], ['write', 'choice'], ['match', 'choice'], ['read', 'choice']]) {
            await t.P(([d, i]) => { window.setMode('kana'); window.startKanaRound({ dirs: [d], input: i }); }, [dir, input]);
            await t.wait(500);
            const v = await kanaView(t);
            const label = `${width} ${dir}/${input}`;
            if (v.streak || HINT.test(v.text)) bad.push(`${label}: válasz előtt „${v.text}”`);
            if (v.over[1] > 0) bad.push(`${label}: vízszintesen kilóg`);
            if (width === 375 && dir === 'write') { // a rajzfelület és a gombjai görgetés nélkül látszanak (alatta csak a Tovább üres helye van)
              const end = await t.P(() => document.querySelector('#kq-body .kq-pad').getBoundingClientRect().bottom);
              if (end > height) bad.push(`${label}: a rajzfelület kilóg (${Math.round(end)})`);
            }
            await t.shot(`03b2-kana-${width}-${dir}-${input}`);
          }
        } finally {
          await t.ctx.close();
        }
      }
      return { ok: !bad.length, detail: bad.join('; ') };
    });
  }

  /* ── 3b3. A haladás megőrzése (V13.178) ─────────────── */
  // Saját szerver (leállítható) és saját profil próbánként; a lapokon négy ma esedékes kártya
  // Letiltott service workernél a Playwright szkriptje az elszigetelt keretben (fejlesztői központ) is a navigator.serviceWorkerhez nyúl, és elbukik: nem az app hibája
  const TOOL_NOISE = /Failed to read the 'serviceWorker' property from 'Navigator'.*sandboxed/;
  const world = async (fn, { cloud = null, sw = false, query = '' } = {}) => {
    let server = await startServer();
    const port = server.port, url = `http://127.0.0.1:${port}/index.html${query}`;
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: 'reduce', serviceWorkers: sw ? 'allow' : 'block' });
    let up = true;
    await ctx.route(u => !!externalOf(u.href), route => route.abort('blockedbyclient'));
    await noCdn(ctx);
    if (cloud) await cloud.attach(ctx);
    const w = {
      ctx, url,
      tab: async () => {
        const page = await ctx.newPage();
        page.on('pageerror', e => { const text = String(e && e.message || e); if (!externalOf(text) && (sw || !TOOL_NOISE.test(text))) note('kivétel', text); });
        await page.goto(url, { waitUntil: 'load' });
        await page.waitForFunction(() => window.appData?.japanese?.words?.length > 0 && !!document.body.dataset.screen && typeof window.startReviewSession === 'function', null, { timeout: 45000 });
        await page.waitForTimeout(cloud ? 1500 : 500);
        return page;
      },
      net: async on => {
        up = on;
        if (cloud) cloud.offline = !on;
        await ctx.setOffline(!on);
        if (on) server = await startServer(port); else await server.stop();
      }
    };
    try { return await fn(w); } finally { await ctx.close(); if (up) await server.stop(); }
  };
  const seed = page => page.evaluate(async () => {
    window.setMode('japanese');
    const ja = window.appData.japanese, d = new Date(), key = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    const today = key(d), last = key(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 15)), prev = key(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
    const words = ja.words.slice(0, 4);
    words.forEach(w => { w.stats = { streak: 5, totalCorrect: 6, totalWrong: 0, lastAttempt: Date.now() - 15 * 86400000, learnedAt: '2026-01-05', srs: { due: today, s: 15, d: 5, last, reps: 3, lapses: 0 } }; });
    Object.assign(ja.globalStats, { reviewStyle: 'self', reverseSeeded: { day: today, n: 99 }, daily: { [prev]: { a: 12, c: 10, k: 0, g: 0, s: 300, r: 8, rp: 7 } }, studyDays: { [prev]: true },
      sessionHistory: [{ date: '2026. 01. 05. 10:00:00', type: 'classic', correct: 9, total: 10 }] });
    await Promise.all([window.saveWords(), window.saveStats()]);
    return { ids: words.map(w => w.id), today, prev };
  });
  // Valódi koppintások: csak a kért szó esedékes ebben a lapban, a jelentés megnyitva, majd Jó
  const openCard = (page, id) => page.evaluate(want => {
    const ja = window.appData.japanese, others = ja.words.filter(w => w.id !== want && w.stats.srs).map(w => [w, w.stats.srs.due]);
    others.forEach(([w]) => { w.stats.srs.due = '2999-01-01'; });
    window.startReviewSession();
    others.forEach(([w, due]) => { w.stats.srs.due = due; });
    window.flipReviewCard();
    return ja.practice.queue[0] === want;
  }, id);
  const good = (page, opts) => page.locator('.rate-btn.rate-3').filter({ visible: true }).first().click(opts);
  // A lap állapota és a táré (friss olvasás): esedékesség szavanként, napi napló, előzmény
  const look = (page, s) => page.evaluate(async ({ ids, today, prev }) => {
    const view = (words, gs) => ({ last: ids.map(id => words.find(w => w.id === id).stats.srs.last === today), due: ids.map(id => words.find(w => w.id === id).stats.srs.due),
      r: gs.daily[today]?.r || 0, prev: gs.daily[prev]?.a, days: Object.keys(gs.studyDays).length, hist: gs.sessionHistory.length });
    const ja = window.appData.japanese, W = await window.localforage.getItem('lexi_words'), S = await window.localforage.getItem('lexi_stats');
    return { mem: view(ja.words, ja.globalStats), disk: view(W.japanese, S.japanese.globalStats) };
  }, s);
  // Fiókváltás után a tár kulcsa fiókonként más lehet: az app betöltött állapota számít, és az újratöltés után is ez legyen
  const look2 = (page, s) => page.evaluate(({ ids, today, prev }) => {
    const ja = window.appData.japanese, gs = ja.globalStats, srs = ids.map(id => ja.words.find(w => w.id === id).stats.srs || {});
    const view = { last: srs.map(c => c.last === today), due: srs.map(c => c.due), r: gs.daily?.[today]?.r || 0, prev: gs.daily?.[prev]?.a, days: Object.keys(gs.studyDays || {}).length, hist: (gs.sessionHistory || []).length };
    return { mem: view, disk: view };
  }, s);
  const expectRated = (v, rated, r, what) => {
    const want = [0, 1, 2, 3].map(i => rated.includes(i)).join();
    const ok = ['mem', 'disk'].every(k => v[k].last.join() === want && v[k].r === r && v[k].prev === 12 && v[k].days === 2 && v[k].hist === 1);
    return ok ? '' : `${what}: ${JSON.stringify(v)}`;
  };
  const eventually = async (fn, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise(ok => setTimeout(ok, 150))) if (await fn()) return true; return false; };

  if (section('sync', '3b3. A haladás megőrzése: gyors bezárás, két ablak, offline (V13.178)')) {
    await check('gyors bezárás: az értékelés után azonnal bezárt lap (rendes és hatszor lassabb gépen, 4 bezárás): minden értékelés megvan', () => world(async w => {
      let page = await w.tab();
      const s = await seed(page), bad = [];
      for (const [i, rate] of [[0, 1], [1, 6], [2, 1], [3, 6]]) {
        if (rate > 1) await (await w.ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate });
        if (!await openCard(page, s.ids[i])) bad.push('nem a kért kártya');
        await good(page, { noWaitAfter: true });
        await page.close({ runBeforeUnload: false });
        page = await w.tab();
        bad.push(expectRated(await look(page, s), [0, 1, 2, 3].slice(0, i + 1), i + 1, `${i + 1}. bezárás`));
      }
      const left = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('lexi_unsaved')).length);
      if (left) bad.push(`${left} beragadt gyorsmentés`);
      return { ok: !bad.some(Boolean), detail: bad.filter(Boolean).join(' | ') || '4 értékelés, 4 azonnali bezárás, napi napló: 4' };
    }));

    await check('gyors bezárás beragadt tárolóval: ami nem ért be az adatbázisba, a következő megnyitás visszahozza, pontosan egyszer számolva', () => world(async w => {
      let page = await w.tab();
      const s = await seed(page), bad = [];
      await page.evaluate(() => { window.localforage.setItem = () => new Promise(() => {}); }); // a lemezre innentől semmi sem jut
      if (!await openCard(page, s.ids[0])) bad.push('nem a kért kártya');
      await good(page);
      await page.waitForTimeout(300);
      if ((await look(page, s)).disk.last[0]) bad.push('a próba hibás: mégis beért');
      await page.goto('about:blank');
      await page.close();
      page = await w.tab();
      bad.push(expectRated(await look(page, s), [0], 1, 'újranyitás'));
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(1500);
      bad.push(expectRated(await look(page, s), [0], 1, 'második újranyitás'));
      return { ok: !bad.some(Boolean), detail: bad.filter(Boolean).join(' | ') };
    }));

    await check('két ablak: egyszerre értékelve, majd felváltva: egyik sem írja felül a másikat, mindkét ablak a közös állapotot mutatja', () => world(async w => {
      const a = await w.tab(), s = await seed(a), bad = [];
      const b = await w.tab();
      await b.evaluate(() => window.setMode('japanese'));
      if (!await openCard(a, s.ids[0]) || !await openCard(b, s.ids[1])) bad.push('nem a kért kártya');
      await Promise.all([good(a), good(b)]);
      const both = async (rated, r, what) => {
        const ok = await eventually(async () => !expectRated(await look(a, s), rated, r, '') && !expectRated(await look(b, s), rated, r, ''), 5000);
        if (!ok) bad.push(expectRated(await look(a, s), rated, r, `${what}, 1. ablak`), expectRated(await look(b, s), rated, r, `${what}, 2. ablak`));
      };
      await both([0, 1], 2, 'egyszerre');
      await openCard(a, s.ids[2]); await good(a);
      await openCard(b, s.ids[3]); await good(b); // rögtön utána, a másik mentését még nem látva
      await both([0, 1, 2, 3], 4, 'felváltva');
      await a.close();
      await b.reload({ waitUntil: 'load' });
      await b.waitForTimeout(1200);
      bad.push(expectRated(await look(b, s), [0, 1, 2, 3], 4, 'újratöltve'));
      return { ok: !bad.some(Boolean), detail: bad.filter(Boolean).join(' | ') || '4 értékelés, napi napló: 4' };
    }));

    await check('két ablak: a háttérben maradt, elavult ablak későbbi mentése sem írja vissza az értékelést', () => world(async w => {
      const old = await w.tab(), s = await seed(old), bad = [];
      await old.evaluate(() => { window.BroadcastChannel.prototype.postMessage = () => {}; });
      const fresh = await w.tab();
      await fresh.evaluate(() => { window.BroadcastChannel.prototype.postMessage = () => {}; window.setMode('japanese'); }); // a régi ablak nem kap értesítést (mint egy befagyasztott lap)
      await openCard(fresh, s.ids[0]); await good(fresh);
      await fresh.waitForTimeout(500);
      const before = await old.evaluate(id => window.appData.japanese.words.find(x => x.id === id).stats.srs.due, s.ids[0]);
      if (before !== s.today) bad.push('a próba hibás: a régi ablak már friss');
      await old.evaluate(async id => { window.appData.japanese.words.find(x => x.id === id).bookmarked = true; await Promise.all([window.saveWords(), window.saveStats()]); }, s.ids[1]);
      bad.push(expectRated(await look(old, s), [0], 1, 'a régi ablak mentése után'));
      return { ok: !bad.some(Boolean), detail: bad.filter(Boolean).join(' | ') };
    }));

    await check('offline: leállított szerverrel értékelve, bezárva, offline újranyitva, majd online: helyben és a felhőben is megvan', async () => {
      const cloud = createCloud();
      return world(async w => {
        let page = await w.tab();
        const s = await seed(page), bad = [];
        if (!await eventually(() => cloud.word('japanese', s.ids[0]))) bad.push('a kiindulás nem ért fel a felhőbe');
        if (!await eventually(() => page.evaluate(() => !!navigator.serviceWorker.controller), 30000)) bad.push('nincs service worker');
        await page.waitForTimeout(1500);
        await w.net(false);
        for (const i of [0, 1]) { await openCard(page, s.ids[i]); await good(page); await page.waitForTimeout(200); }
        await page.close();
        page = await w.tab();
        bad.push(expectRated(await look(page, s), [0, 1], 2, 'offline újranyitva'));
        if (cloud.word('japanese', s.ids[0]).stats.srs.last === s.today) bad.push('a próba hibás: offline is felért');
        await openCard(page, s.ids[2]); await good(page);
        await page.waitForTimeout(300);
        await page.close();
        await w.net(true);
        page = await w.tab();
        const up = () => [0, 1, 2].every(i => cloud.word('japanese', s.ids[i])?.stats.srs.last === s.today) && cloud.stats('japanese').daily[s.today]?.r === 3;
        if (!await eventually(up)) bad.push(`a felhő: ${s.ids.map(id => cloud.word('japanese', id)?.stats.srs.due).join()} r=${cloud.stats('japanese').daily[s.today]?.r}`);
        await page.reload({ waitUntil: 'load' });
        await page.waitForTimeout(2500);
        bad.push(expectRated(await look(page, s), [0, 1, 2], 3, 'online újranyitva'));
        return { ok: !bad.some(Boolean), detail: bad.filter(Boolean).join(' | ') || '3 értékelés offline, a felhőben 3, napi napló: 3' };
      }, { cloud, sw: true });
    });

    await check('offline, nyitva maradt lap: a hálózat visszatérésekor újranyitás nélkül feltöltődik', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page);
        await eventually(() => cloud.word('japanese', s.ids[0]));
        cloud.offline = true;
        await w.ctx.setOffline(true);
        await openCard(page, s.ids[0]); await good(page);
        await page.waitForTimeout(4000);
        const kept = expectRated(await look(page, s), [0], 1, 'offline');
        cloud.offline = false;
        await w.ctx.setOffline(false);
        const up = await eventually(() => cloud.word('japanese', s.ids[0]).stats.srs.last === s.today && cloud.stats('japanese').daily[s.today]?.r === 1, 8000);
        return { ok: !kept && up, detail: kept || (up ? '' : 'nem ért fel') };
      }, { cloud });
    });

    await check('gyors bezárás felhővel: a feltöltés előtt bezárva az újranyitás nem a felhő régi állapotát hozza, hanem feltölti a frisset', async () => {
      const cloud = createCloud();
      return world(async w => {
        let page = await w.tab();
        const s = await seed(page), bad = [];
        await eventually(() => cloud.word('japanese', s.ids[0]));
        await page.waitForTimeout(800);
        for (const i of [0, 1]) {
          cloud.block = true; // a bezáráskor indított feltöltés nem ér célba
          await openCard(page, s.ids[i]);
          await good(page, { noWaitAfter: true });
          await page.close();
          if (cloud.word('japanese', s.ids[i]).stats.srs.last === s.today) bad.push('a próba hibás: már felért');
          cloud.block = false;
          page = await w.tab();
          bad.push(expectRated(await look(page, s), [0, 1].slice(0, i + 1), i + 1, `${i + 1}. újranyitás`));
          if (!await eventually(() => cloud.word('japanese', s.ids[i]).stats.srs.last === s.today && cloud.stats('japanese').daily[s.today]?.r === i + 1)) bad.push('a felhőbe nem ért fel');
        }
        return { ok: !bad.some(Boolean), detail: bad.filter(Boolean).join(' | ') };
      }, { cloud });
    });

    await check('két ablak ugyanazzal a felhővel, egyszerre értékelve: a felhőben is mindkettő, a napi napló pontosan kettő, és elcsendesedik', async () => {
      const cloud = createCloud();
      return world(async w => {
        const a = await w.tab(), s = await seed(a), bad = [];
        await eventually(() => cloud.word('japanese', s.ids[0]));
        const b = await w.tab();
        await b.evaluate(() => window.setMode('japanese'));
        await openCard(a, s.ids[0]); await openCard(b, s.ids[1]);
        await Promise.all([good(a), good(b)]);
        const up = () => [0, 1].every(i => cloud.word('japanese', s.ids[i]).stats.srs.last === s.today) && cloud.stats('japanese').daily[s.today]?.r === 2;
        if (!await eventually(up)) bad.push(`a felhő r=${cloud.stats('japanese').daily[s.today]?.r}`);
        await a.waitForTimeout(4000);
        const commits = cloud.commits;
        await a.waitForTimeout(5000);
        if (cloud.commits !== commits) bad.push(`a két ablak visszhangozza egymást (${cloud.commits - commits} írás)`);
        bad.push(expectRated(await look(a, s), [0, 1], 2, '1. ablak'), expectRated(await look(b, s), [0, 1], 2, '2. ablak'));
        return { ok: !bad.some(Boolean), detail: bad.filter(Boolean).join(' | ') || `napi napló: 2, felhőírás: ${cloud.commits}` };
      }, { cloud });
    });
  }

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

  /* ── 3b4. Fiókok ugyanazon az eszközön, Tudom két eszközön (V13.178) ── */
  const A = { uid: 'proba', email: 'proba@example.com', displayName: 'Első' }, B = { uid: 'masik', email: 'masik@example.com', displayName: 'Második' };
  const V = v => v.filter(Boolean);
  const done = (bad, ok) => ({ ok: !V(bad).length, detail: V(bad).join(' | ') || ok });
  // A fiókváltás újratöltheti a lapot: kivárjuk, amíg a Profil a várt állapotot mutatja, és a szinkron lecseng
  const settled = async (page, user) => {
    await page.waitForTimeout(700);
    await page.waitForFunction(email => window.appData?.japanese?.words?.length > 0 && !!document.body.dataset.screen && typeof window.startReviewSession === 'function'
      && (email ? document.getElementById('auth-user-block').style.display !== 'none' && document.getElementById('user-menu-email').textContent === email
        : document.getElementById('auth-user-block').style.display === 'none'), user?.email || '', { timeout: 20000 });
    await page.waitForTimeout(1300);
    await page.evaluate(() => window.setMode('japanese'));
  };
  const signOut = async (page, wait = true) => {
    await page.evaluate(() => window.showScreen('profile'));
    await page.locator('.pf-signout').click({ noWaitAfter: true });
    if (wait) await settled(page, null);
  };
  const signIn = async (page, user, answer = null) => {
    await page.evaluate(u => { window.__nextUser = u; window.showScreen('profile'); }, user);
    await page.locator('#auth-login-btn').click({ noWaitAfter: true });
    if (answer) await page.locator(answer === 'igen' ? '#guest-yes' : '#guest-no').click({ timeout: 6000, noWaitAfter: true });
    else { await page.waitForTimeout(400); if (await page.locator('#guest-modal.open').count().catch(() => 0)) throw new Error('váratlan kérdés a bejelentkezéskor'); }
    await settled(page, user);
  };
  // Minden személyes haladás, ami a lapon látszik: szavak, napi napló, körök, listák, félbehagyott kör
  const personal = page => page.evaluate(() => {
    const ja = window.appData.japanese, gs = ja.globalStats;
    return { words: ja.words.filter(w => w.bookmarked || Object.values(w.stats || {}).some(Boolean)).map(w => w.id), r: Object.values(gs.daily || {}).reduce((n, d) => n + (d.r || 0), 0), days: Object.keys(gs.studyDays || {}).length,
      hist: (gs.sessionHistory || []).length, lists: ja.playlists.filter(p => p.source !== 'data_js').map(p => p.name) };
  });
  const empty = (v, what) => (v.words.length || v.r || v.days || v.hist || v.lists.length ? `${what}: idegen haladás ${JSON.stringify(v).slice(0, 160)}` : '');
  const rate = async (page, id) => { const ok = await openCard(page, id); await good(page); await page.waitForTimeout(250); return ok ? '' : 'nem a kért kártya'; };
  const inCloud = (cloud, s, i, uid) => cloud.word('japanese', s.ids[i], uid)?.stats.srs?.last === s.today;

  if (section('accounts', '3b4. Fiókok elkülönítése és a Tudom állapot szinkronja (V13.178)')) {
    await check('fiókválasztó: ha a böngészőben csak az egyik Google-fiók van bejelentkezve, belépéskor akkor is választható a másik', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rate(page, s.ids[0]));
        await eventually(() => inCloud(cloud, s, 0, 'proba'));
        await signOut(page);
        await page.evaluate(u => localStorage.setItem('proba_google', JSON.stringify(u)), A);
        await signIn(page, B).catch(() => {});
        const email = await page.evaluate(() => document.getElementById('user-menu-email').textContent);
        if (email !== B.email) return `a választott ${B.email} helyett ez lépett be: ${email}`;
        bad.push(empty(await personal(page), 'a második fiók'));
        await signOut(page);
        await signIn(page, A);
        bad.push(expectRated(await look2(page, s), [0], 1, 'vissza az első fiókba'));
        return done(bad, `${B.email}, majd ${A.email}`);
      }, { cloud });
    });

    await check('két fiók egy eszközön: egyik sem látja és nem tölti fel a másik haladását, felváltva is', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rate(page, s.ids[0]));
        await eventually(() => inCloud(cloud, s, 0, 'proba'));
        await signOut(page);
        bad.push(empty(await personal(page), 'kijelentkezve'));
        await signIn(page, B);
        bad.push(empty(await personal(page), 'a második fiók első belépése'));
        await seed(page);
        bad.push(await rate(page, s.ids[1]));
        if (!await eventually(() => inCloud(cloud, s, 1, 'masik'))) bad.push('a második fiók értékelése nem ért fel');
        bad.push(expectRated(await look2(page, s), [1], 1, 'második fiók'));
        await signOut(page);
        await signIn(page, A);
        bad.push(expectRated(await look2(page, s), [0], 1, 'vissza az első fiókba'));
        await signOut(page);
        await signIn(page, B);
        bad.push(expectRated(await look2(page, s), [1], 1, 'vissza a második fiókba'));
        await page.waitForTimeout(3500);
        if (inCloud(cloud, s, 1, 'proba') || inCloud(cloud, s, 0, 'masik')) bad.push('a felhőben keveredett a két fiók');
        if (cloud.stats('japanese', 'proba').daily[s.today].r !== 1 || cloud.stats('japanese', 'masik').daily[s.today].r !== 1) bad.push('napi napló a felhőben');
        if (cloud.denied) bad.push(`${cloud.denied} kérés más fiók mappájába`);
        return done(bad, 'fiókonként 1 értékelés, külön helyben és a felhőben');
      }, { cloud });
    });

    await check('kijelentkezés és visszajelentkezés: minden visszaáll (haladás, saját lista, félbehagyott kör, még fel nem töltött értékelés), a kettő között semmi sem látszik', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        await page.evaluate(ids => {
          window.appData.japanese.playlists.push({ id: 'pl_proba', name: 'Saját lista', wordIds: ids });
          return window.savePlaylists();
        }, s.ids);
        // Egy félbehagyott gyakorló kör (az első kártya után, mint a lap elrejtésekor)
        const paused = p => p.evaluate(() => { window.setMode('japanese'); window.showScreen('dashboard'); return document.getElementById('practice-resume').textContent.includes('Félbehagyott kör'); });
        await page.evaluate(() => {
          const ja = window.appData.japanese;
          ja.selectedIds = new Set(ja.words.slice(10, 16).map(x => x.id));
          window.showScreen('dashboard');
          window.startPractice();
          ja.practice.currentIdx = 1;
          window.dispatchEvent(new Event('pagehide'));
        });
        if (!await paused(page)) bad.push('a próba hibás: nincs félbehagyott kör');
        cloud.dbOffline = true; // az utolsó értékelés már nem jut fel a felhőbe
        bad.push(await rate(page, s.ids[2]));
        const before = await personal(page);
        await signOut(page);
        bad.push(empty(await personal(page), 'kijelentkezve'));
        if (await paused(page)) bad.push('kijelentkezve látszik a félbehagyott kör');
        cloud.dbOffline = false;
        await signIn(page, A);
        const after = await personal(page);
        bad.push(expectRated(await look2(page, s), [2], 1, 'visszajelentkezve'));
        if (JSON.stringify(before) !== JSON.stringify(after)) bad.push(`eltér: ${JSON.stringify(before).slice(0, 120)} → ${JSON.stringify(after).slice(0, 120)}`);
        if (!after.lists.includes('Saját lista')) bad.push('a saját lista hiányzik');
        if (!await paused(page)) bad.push('a félbehagyott kör elveszett');
        if (!await eventually(() => inCloud(cloud, s, 2, 'proba'))) bad.push('a fel nem töltött értékelés visszalépés után sem ment fel');
        return done(bad, `${after.words.length} szó, saját lista, félbehagyott kör, 1 utólag feltöltött értékelés`);
      }, { cloud });
    });

    await check('„Tudom” két eszköz között: átkerül, nem számít ismétlésnek, a meglévő kártyák változatlanok', async () => {
      const cloud = createCloud();
      return world(async w1 => world(async w2 => {
        const phone = await w1.tab(), s = await seed(phone), bad = [];
        await eventually(() => cloud.word('japanese', s.ids[3]));
        const laptop = await w2.tab();
        await laptop.evaluate(() => window.setMode('japanese'));
        const cards = page => page.evaluate(ids => JSON.stringify(ids.map(id => window.appData.japanese.words.find(x => x.id === id).stats)), s.ids);
        const cardsBefore = await cards(phone);
        await phone.evaluate(() => { window.setMode('japanese'); window.startLearnSession(); });
        for (let i = 0; i < 2; i++) {
          await phone.locator('button').filter({ hasText: /^\s*Tudom/ }).filter({ visible: true }).first().click();
          await phone.waitForTimeout(500);
        }
        const intro = page => page.evaluate(() => window.appData.japanese.words.filter(x => x.stats?.introducedAt).map(x => ({ id: x.id, s: x.stats })));
        const mine = await intro(phone);
        if (mine.length !== 2) bad.push(`a próba hibás: ${mine.length} elkezdett szó`);
        const got = await eventually(async () => (await intro(laptop)).length === 2, 10000);
        const theirs = await intro(laptop);
        if (!got) bad.push(`a másik eszközön ${theirs.length} elkezdett szó`);
        if (theirs.some(x => x.s.srs || x.s.srsRev || x.s.learnedAt || x.s.lastAttempt || x.s.totalCorrect || x.s.totalWrong)) bad.push('ismétlési előzmény keletkezett');
        if (JSON.stringify(theirs) !== JSON.stringify(mine) && got) bad.push('eltérő állapot');
        const st = await laptop.evaluate(t => { const g = window.appData.japanese.globalStats; return { r: g.daily?.[t]?.r || 0, a: g.daily?.[t]?.a || 0, hist: g.sessionHistory.length }; }, s.today);
        if (st.r || st.a || st.hist !== 1) bad.push(`statisztika: ${JSON.stringify(st)}`);
        if (await cards(phone) !== cardsBefore || await cards(laptop) !== cardsBefore) bad.push('egy meglévő kártya megváltozott');
        return done(bad, '2 szó átkerült, ismétlés: 0');
      }, { cloud }), { cloud });
    });

    await check('offline fiókváltás: hálózat nélkül értékelve és kijelentkezve, majd online a másik, végül az első fiók: minden a saját felhőjébe kerül', async () => {
      const cloud = createCloud();
      return world(async w => {
        let page = await w.tab();
        const s = await seed(page), bad = [];
        await eventually(() => cloud.word('japanese', s.ids[0]));
        if (!await eventually(() => page.evaluate(() => !!navigator.serviceWorker.controller), 30000)) bad.push('nincs service worker');
        await page.waitForTimeout(1500);
        await w.net(false);
        bad.push(await rate(page, s.ids[0]));
        await signOut(page);
        bad.push(empty(await personal(page), 'offline kijelentkezve'));
        await page.close();
        page = await w.tab();
        bad.push(empty(await personal(page), 'offline újranyitva'));
        await page.close();
        await w.net(true);
        page = await w.tab();
        await signIn(page, B);
        bad.push(empty(await personal(page), 'a második fiók'));
        cloud.dbOffline = true; // a második fiók is offline tanul, majd így vált vissza az elsőre
        await seed(page);
        bad.push(await rate(page, s.ids[1]));
        await signOut(page);
        await signIn(page, A);
        bad.push(expectRated(await look2(page, s), [0], 1, 'az első fiók, még offline'));
        cloud.dbOffline = false;
        await page.evaluate(() => window.dispatchEvent(new Event('online')));
        if (!await eventually(() => inCloud(cloud, s, 0, 'proba'))) bad.push('az első fiók offline értékelése nem ment fel');
        if (cloud.of('masik').some(d => d.kind === 'words' && d.words.length)) bad.push('a második fiók adata az első nevében ment fel');
        await signOut(page);
        await signIn(page, B);
        if (!await eventually(() => inCloud(cloud, s, 1, 'masik'))) bad.push('a második fiók offline értékelése nem ment fel');
        bad.push(expectRated(await look2(page, s), [1], 1, 'a második fiók vissza'));
        if (inCloud(cloud, s, 1, 'proba') || inCloud(cloud, s, 0, 'masik') || cloud.denied) bad.push('keveredés a felhőben');
        for (const uid of ['proba', 'masik']) if (cloud.stats('japanese', uid).daily[s.today].r !== 1) bad.push(`napi napló (${uid})`);
        return done(bad, 'fiókonként 1 offline értékelés, mindkettő a saját felhőjében');
      }, { cloud, sw: true });
    });

  }

  if (section('accounts2', '3b4. Fiókok: régi adatok, bejelentkezés nélküli haladás, két ablak (V13.178)')) {
    // A V13.177-es app által hagyott állapot: nincs jel, közös alap, gazda; csak az, hogy melyik fiókkal szinkronizált utoljára
    const asOldVersion = page => page.evaluate(async () => {
      for (const k of await window.localforage.keys()) if (!/^lexi_(words|stats|playlists|settings)$/.test(k)) await window.localforage.removeItem(k);
      for (const k of ['lexi_words', 'lexi_stats', 'lexi_playlists']) { const v = await window.localforage.getItem(k); delete v._cloud; await window.localforage.setItem(k, v); }
      await window.localforage.setItem('lexi_cloudsync_meta', { lastLocalChangeAt: Date.now(), lastSyncAt: Date.now() - 86400000, cloudV2Uid: 'proba' });
    });
    for (const [title, first] of [['frissítés bejelentkezve', A], ['frissítés után a másik fiók lép be előbb', B]]) {
      await check(`régi verzióból maradt, fel nem töltött haladás (${title}): a gazdájánál marad, és utólag felmegy`, async () => {
        const cloud = createCloud();
        return world(async w => {
          let page = await w.tab();
          const s = await seed(page), bad = [];
          await eventually(() => cloud.word('japanese', s.ids[0]));
          await page.waitForTimeout(800);
          cloud.dbOffline = true;
          bad.push(await rate(page, s.ids[0]));
          await page.waitForTimeout(500);
          await asOldVersion(page);
          if (first === B) await page.evaluate(() => localStorage.setItem('proba_auth', 'null'));
          await page.goto('about:blank');
          await page.close();
          cloud.dbOffline = false;
          page = await w.tab();
          if (first === B) {
            await settled(page, null);
            bad.push(empty(await personal(page), 'kijelentkezve'));
            await signIn(page, B);
            bad.push(empty(await personal(page), 'a másik fiók'));
            await page.waitForTimeout(3500);
            if (cloud.of('masik').some(d => d.kind === 'words' && d.words.length)) bad.push('a régi adat a másik fiókba ment fel');
            await signOut(page);
            await signIn(page, A);
          }
          if (!await eventually(() => inCloud(cloud, s, 0, 'proba'))) bad.push('nem ment fel');
          bad.push(expectRated(await look2(page, s), [0], 1, 'a gazdájánál'));
          if (cloud.stats('japanese').daily[s.today]?.r !== 1) bad.push('napi napló a felhőben');
          return done(bad, 'napi napló: 1');
        }, { cloud });
      });
    }

    await check('bejelentkezés nélküli haladás: belépéskor kérdez; Nem: külön marad; Igen: a fiókhoz kerül, egyszer', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), bad = [];
        await signOut(page);
        const s = await seed(page);
        bad.push(await rate(page, s.ids[0]));
        await signIn(page, B, 'nem');
        bad.push(empty(await personal(page), 'Nem után'));
        await signOut(page);
        bad.push(expectRated(await look2(page, s), [0], 1, 'kijelentkezve megvan'));
        await signIn(page, B); // ugyanarra nem kérdez újra
        await signOut(page);
        await signIn(page, A, 'igen');
        bad.push(expectRated(await look2(page, s), [0], 1, 'Igen után'));
        if (!await eventually(() => inCloud(cloud, s, 0, 'proba'))) bad.push('nem ment fel');
        await signOut(page);
        bad.push(empty(await personal(page), 'átvétel után kijelentkezve'));
        if (cloud.of('masik').some(d => d.kind === 'words' && d.words.length)) bad.push('a másik fiókba is bekerült');
        return done(bad, '');
      }, { cloud });
    });

    await check('bejelentkezés nélküli haladás: új eszközön az első fiók helyben átveszi; ha a fióknak is van haladása, mindkettő megmarad, visszaállító lapon is a nyitott tár látszik', async () => {
      const cloud = createCloud();
      return world(async w => {
        await w.ctx.addInitScript(() => { if (localStorage.getItem('proba_auth') === null) localStorage.setItem('proba_auth', 'null'); });
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rate(page, s.ids[0]));
        await signIn(page, B, 'igen');
        bad.push(expectRated(await look2(page, s), [0], 1, 'új eszköz, első belépés'));
        if (!await eventually(() => inCloud(cloud, s, 0, 'masik'))) bad.push('nem ment fel');
        await signOut(page);
        bad.push(empty(await personal(page), 'kijelentkezve'));
        // Kijelentkezve két másik szó, kör és lista; a fiók saját haladása közben érintetlen
        const extra = await page.evaluate(async () => {
          const ja = window.appData.japanese, d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          const two = ja.words.slice(20, 22);
          two.forEach(x => { x.stats = { streak: 1, totalCorrect: 1, totalWrong: 0, lastAttempt: Date.now(), introducedAt: t }; });
          Object.assign(ja.globalStats, { daily: { [t]: { a: 2, c: 2, k: 0, g: 0, s: 20 } }, studyDays: { [t]: true } });
          await Promise.all([window.saveWords(), window.saveStats()]);
          return two.map(x => x.id);
        });
        await signIn(page, B, 'igen');
        const got = await personal(page);
        bad.push(expectRated(await look2(page, s), [0], 1, 'összeadva'));
        if (!extra.every(id => got.words.includes(id)) || got.words.length !== 6) bad.push(`szavak: ${got.words.join()}`);
        if (cloud.denied) bad.push('más fiók mappája');
        const recover = await w.ctx.newPage();
        await signOut(page);
        await recover.goto(page.url().replace('index.html', 'recover.html'), { waitUntil: 'load' });
        await recover.waitForTimeout(800);
        const log = await recover.locator('#log').textContent();
        if (!log.includes('bejelentkezés nélküli') || log.includes('Hiba')) bad.push(`visszaállító lap: ${log.slice(0, 120)}`);
        return done(bad, '');
      }, { cloud });
    });

    await check('két ablak: az egyikben kijelentkezve a másik is vált; értékelés után azonnali kijelentkezés sem veszít és nem kever', async () => {
      const cloud = createCloud();
      return world(async w => {
        const a = await w.tab(), s = await seed(a), bad = [];
        const b = await w.tab();
        await b.evaluate(() => window.setMode('japanese'));
        await openCard(b, s.ids[1]); await openCard(a, s.ids[0]);
        await good(b, { noWaitAfter: true });
        await good(a, { noWaitAfter: true });
        await signOut(a);
        await settled(b, null);
        bad.push(empty(await personal(a), '1. ablak'), empty(await personal(b), '2. ablak'));
        await signIn(b, B);
        await settled(a, B);
        bad.push(empty(await personal(a), '1. ablak, második fiók'), empty(await personal(b), '2. ablak, második fiók'));
        await signOut(b);
        await settled(a, null);
        await signIn(a, A);
        await settled(b, A);
        bad.push(expectRated(await look2(a, s), [0, 1], 2, '1. ablak vissza'), expectRated(await look2(b, s), [0, 1], 2, '2. ablak vissza'));
        if (cloud.of('masik').some(d => d.kind === 'words' && d.words.length)) bad.push('a második fiókba is bekerült');
        return done(bad, '2 értékelés, napi napló: 2');
      }, { cloud });
    });
  }

  const OLDER = '2026-01-07'; // egy nap, amikor csak a vendég tanult
  // Vendég haladás: négy esedékes kártya, egy korábbi nap 5 ismétléssel
  const seedGuest = async page => {
    const s = await seed(page);
    await page.evaluate(async day => { const gs = window.appData.japanese.globalStats; gs.daily = { [day]: { a: 5, c: 4, k: 0, g: 0, s: 50, r: 5, rp: 4 } }; gs.studyDays = { [day]: true }; gs.sessionHistory = [];
      window.appData.japanese.words.slice(0, 4).forEach(w => Object.assign(w.stats, { totalCorrect: 2, totalWrong: 1 })); // a fiókban 6 / 0
      await Promise.all([window.saveWords(), window.saveStats()]); }, OLDER);
    return s;
  };
  const rateAll = async (page, s, list) => { const bad = []; for (const i of list) bad.push(await rate(page, s.ids[i])); return V(bad).join(); };
  const numbers = (page, s) => page.evaluate(([today, prev, older]) => { const d = window.appData.japanese.globalStats.daily || {}; return [today, prev, older].map(k => d[k]?.r || 0).join(' / '); }, [s.today, s.prev, OLDER]);
  // Szavankénti találat (jó-hibás)
  const hits = (page, s) => page.evaluate(ids => { const ws = ids.map(id => window.appData.japanese.words.find(w => w.id === id)); return ws.map(w => `${w.stats.totalCorrect || 0}-${w.stats.totalWrong || 0}`).join(' '); }, s.ids);
  const hitsInCloud = (cloud, s) => { const ws = s.ids.map(id => cloud.word('japanese', id)); return ws.map(w => `${w?.stats.totalCorrect || 0}-${w?.stats.totalWrong || 0}`).join(' '); };
  // Tárolási hiba: proba_hiba = 'put <kulcs>' vagy 'delete <kulcsrész>'; proba_gyors nélkül közben gyorsmentés sincs. A
  // proba_vege után a következő megnyitás már hibátlan. Az IndexedDB szintjén, mert
  // a localForage a saját metódusait indulás után lecseréli, így egy azokra tett hiba hatástalan maradna.
  const breakable = ctx => ctx.addInitScript(() => {
    if (localStorage.getItem('proba_vege')) ['proba_hiba', 'proba_vege', 'proba_gyors'].forEach(k => localStorage.removeItem(k));
    const broken = (op, k) => { const [o, what] = (localStorage.getItem('proba_hiba') || '').split(' '); return o === op && (op === 'put' ? k === what : String(k).includes(what)); };
    const store = IDBObjectStore.prototype, { put, delete: del } = store, set = Storage.prototype.setItem;
    store.put = function (v, k) { if (broken('put', k)) throw new Error('próba'); return put.apply(this, arguments); };
    store.delete = function (k) { if (broken('delete', k)) throw new Error('próba'); return del.apply(this, arguments); };
    Storage.prototype.setItem = function (k, v) { if (!localStorage.getItem('proba_hiba') || localStorage.getItem('proba_gyors') || !k.startsWith('lexi_unsaved')) set.call(this, k, v); };
  });
  const pending = page => page.evaluate(async () => !!(await window.localforage.getItem('lexi_profiles')).adopt);
  const SUM = '8-1 8-1 8-1 8-1';
  const inCloudNumbers = (cloud, s) => [s.today, s.prev, OLDER].map(k => cloud.stats('japanese')?.daily?.[k]?.r || 0).join(' / ');
  const same = (got, want, what) => (got === want ? '' : `${what}: ${got} (várt: ${want})`);
  const reopen = async (page, user) => { await page.reload({ waitUntil: 'load' }); await settled(page, user); };

  if (section('accounts3', '3b5. Napi számok összevonása, a visszaállító lap fiókonként (V13.178)')) {
    await check('azonos nap: a fiókban 3, vendégként 2 ismétlés, összevonva 5; a többi nap változatlan; ismételt szinkron, újratöltés, ki- és belépés és egy második eszköz után is 5', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rateAll(page, s, [0, 1, 2]));
        await eventually(() => cloud.stats('japanese')?.daily?.[s.today]?.r === 3);
        await signOut(page);
        await seedGuest(page);
        bad.push(await rateAll(page, s, [2, 3]), same(await numbers(page, s), '2 / 0 / 5', 'vendégként'));
        await signIn(page, A, 'igen');
        const want = '5 / 8 / 5';
        bad.push(same(await numbers(page, s), want, 'összevonva'), same(await hits(page, s), SUM, 'találatok összevonva'));
        await page.evaluate(async () => { for (let i = 0; i < 3; i++) await window.LexiFirebase.forcePull(); });
        bad.push(same(await numbers(page, s), want, 'három szinkron után'), same(inCloudNumbers(cloud, s), want, 'a felhőben'), same(await hits(page, s), SUM, 'találatok három szinkron után'), same(hitsInCloud(cloud, s), SUM, 'találatok a felhőben'));
        await reopen(page, A);
        bad.push(same(await numbers(page, s), want, 'újratöltve'), same(await hits(page, s), SUM, 'találatok újratöltve'));
        await signOut(page);
        bad.push(empty(await personal(page), 'összevonás után kijelentkezve'));
        await signIn(page, A);
        bad.push(same(await numbers(page, s), want, 'visszalépve'));
        await world(async w2 => {
          const second = await w2.tab();
          await second.waitForTimeout(1500);
          bad.push(same(await numbers(second, s), want, 'a második eszközön'), same(await hits(second, s), SUM, 'találatok a második eszközön'));
          await second.evaluate(() => window.LexiFirebase.forcePull());
        }, { cloud });
        await page.waitForTimeout(3500);
        bad.push(same(await numbers(page, s), want, 'a második eszköz szinkronja után'), same(inCloudNumbers(cloud, s), want, 'a felhőben a végén'), same(await hits(page, s), SUM, 'találatok a végén'), same(hitsInCloud(cloud, s), SUM, 'találatok a felhőben a végén'));
        const last = await page.evaluate(([ids, t]) => ids.map(id => window.appData.japanese.words.find(x => x.id === id).stats.srs.last === t).join(), [s.ids, s.today]);
        bad.push(same(last, 'true,true,true,true', 'kártyák'));
        return done(bad, `ma / tegnap / régebben: ${want}`);
      }, { cloud });
    });

    await check('új eszköz: vendégként 2, a fiók felhőjében 3 ismétlés ugyanaznap: az első belépés után mindkét eszközön 5', async () => {
      const cloud = createCloud();
      return world(async w1 => world(async w2 => {
        const first = await w1.tab(), s = await seed(first), bad = [];
        bad.push(await rateAll(first, s, [0, 1, 2]));
        await eventually(() => cloud.stats('japanese')?.daily?.[s.today]?.r === 3);
        await w2.ctx.addInitScript(() => { if (localStorage.getItem('proba_auth') === null) localStorage.setItem('proba_auth', 'null'); });
        const fresh = await w2.tab();
        await seedGuest(fresh);
        bad.push(await rateAll(fresh, s, [2, 3]));
        cloud.dbOffline = true; // a belépéskor a felhő még nem érhető el, és közben újratöltődik a lap
        await signIn(fresh, A, 'igen');
        await reopen(fresh, A);
        bad.push(same(await numbers(fresh, s), '2 / 0 / 5', 'még offline'));
        cloud.dbOffline = false;
        await fresh.evaluate(() => window.LexiFirebase.forcePull());
        const want = '5 / 8 / 5';
        bad.push(same(await numbers(fresh, s), want, 'az új eszközön'));
        await fresh.evaluate(async () => { for (let i = 0; i < 2; i++) await window.LexiFirebase.forcePull(); });
        await reopen(fresh, A);
        bad.push(same(await numbers(fresh, s), want, 'az új eszközön, ismételt szinkron és újratöltés után'), same(await hits(fresh, s), SUM, 'találatok az új eszközön'));
        if (!await eventually(async () => await numbers(first, s) === want, 8000)) bad.push(same(await numbers(first, s), want, 'az első eszközön'));
        bad.push(same(await hits(first, s), SUM, 'találatok az első eszközön'), same(hitsInCloud(cloud, s), SUM, 'találatok a felhőben'), same(inCloudNumbers(cloud, s), want, 'a felhőben'));
        return done(bad, `ma / tegnap / régebben: ${want}`);
      }, { cloud }), { cloud });
    });

  }

  if (section('accounts5', '3b5. Félig mentett összevonás (V13.178)')) {
    for (const part of ['lexi_words', 'lexi_stats']) for (const quick of ['', '1']) await check(`félbeszakadt összevonás: csak a ${part === 'lexi_words' ? 'szavak' : 'statisztika'} mentése nem sikerül, ${quick ? 'de van gyorsmentés' : 'gyorsmentés sincs'}: megismételve minden szám egyszer adódik hozzá`, async () => {
      const cloud = createCloud();
      return world(async w => {
        await breakable(w.ctx);
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rateAll(page, s, [0, 1, 2]));
        await eventually(() => cloud.stats('japanese')?.daily?.[s.today]?.r === 3);
        await signOut(page);
        await seedGuest(page);
        bad.push(await rateAll(page, s, [2, 3]));
        cloud.dbOffline = true;
        await page.evaluate(([k, q]) => { localStorage.setItem('proba_hiba', k); if (q) localStorage.setItem('proba_gyors', q); }, ['put ' + part, quick]);
        await signIn(page, A, 'igen');
        if (!await pending(page)) bad.push('az összevonás nem szakadt félbe');
        await page.evaluate(() => localStorage.setItem('proba_vege', '1'));
        await reopen(page, A);
        cloud.dbOffline = false;
        await reopen(page, A);
        bad.push(same(await numbers(page, s), '5 / 8 / 5', 'megismételve'), same(await hits(page, s), SUM, 'találatok megismételve'));
        await page.waitForTimeout(3500);
        bad.push(same(inCloudNumbers(cloud, s), '5 / 8 / 5', 'a felhőben'), same(hitsInCloud(cloud, s), SUM, 'találatok a felhőben'));
        return done(bad, `napi szám 5, találatok ${SUM}`);
      }, { cloud });
    });

    await check('félbeszakadt összevonás egy új, még üres fiókkal: csak a statisztika ért be; megismételve a vendég számai egyszer szerepelnek', async () => {
      const cloud = createCloud();
      return world(async w => {
        await breakable(w.ctx);
        const page = await w.tab(), s = await seed(page), bad = [], want = ['2 / 0 / 5', '2-1 2-1 2-1 2-1'];
        await signOut(page);
        await seedGuest(page);
        bad.push(await rateAll(page, s, [2, 3]));
        cloud.dbOffline = true;
        await page.evaluate(k => localStorage.setItem('proba_hiba', k), 'put lexi_words@u.masik');
        await signIn(page, B, 'igen');
        if (!await pending(page)) bad.push('az összevonás nem szakadt félbe');
        const kept = await page.evaluate(async () => [await window.localforage.getItem('lexi_words@u.masik'), await window.localforage.getItem('lexi_stats@u.masik')].map(Boolean).join());
        bad.push(same(kept, 'false,true', 'a tárban (szavak, statisztika)'));
        await page.evaluate(() => localStorage.setItem('proba_vege', '1'));
        await reopen(page, B);
        bad.push(same(await numbers(page, s), want[0], 'megismételve'), same(await hits(page, s), want[1], 'találatok megismételve'));
        cloud.dbOffline = false;
        await reopen(page, B);
        bad.push(same(await numbers(page, s), want[0], 'szinkron után'), same(await hits(page, s), want[1], 'találatok szinkron után'));
        return done(bad, want.join(', '));
      }, { cloud });
    });

    await check('a fiók mentése a visszaállító lappal vendégként visszatöltve: összevonáskor semmi sem számít kétszer', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rateAll(page, s, [0, 1]));
        await eventually(() => cloud.stats('japanese')?.daily?.[s.today]?.r === 2);
        const url = page.url().replace('index.html', 'recover.html');
        const open = async () => { const p = await w.ctx.newPage(); p.on('dialog', d => d.accept().catch(() => {})); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(700); return p; };
        let r = await open();
        const [file] = await Promise.all([r.waitForEvent('download'), r.locator('#export-btn').click()]);
        const json = readFileSync(await file.path(), 'utf8');
        await r.close();
        await signOut(page);
        r = await open();
        await r.setInputFiles('#file-import', { name: 'mentes.json', mimeType: 'application/json', buffer: Buffer.from(json) });
        await r.waitForTimeout(700);
        await r.close();
        await reopen(page, null);
        bad.push(same(await hits(page, s), '6-0 6-0 6-0 6-0', 'visszatöltve'));
        await signIn(page, A, 'igen');
        bad.push(same(await numbers(page, s), '2 / 8 / 0', 'összevonva'), same(await hits(page, s), '6-0 6-0 6-0 6-0', 'találatok összevonva'));
        return done(bad, 'napi szám 2, találat szavanként 6');
      }, { cloud });
    });
  }

  if (section('accounts6', '3b5. A vendég csillagai és zászlói (V13.178)')) {
    // Jelölések a próba szavain, a valódi kapcsolókkal: 'a' csillag, 'b' zászló, 'ab' mindkettő, '-' egyik sem
    const want = (page, s, list) => page.evaluate(([ids, list]) => ids.forEach((id, i) => {
      const w = window.appData.japanese.words.find(x => x.id === id);
      if (!!w.bookmarked !== list[i].includes('a')) window.toggleBookmark(id);
      if (!!w.lessonFocus !== list[i].includes('b')) window.toggleLessonFocus(id);
    }), [s.words, list.split(' ')]);
    const mark = w => `${w?.bookmarked ? 'a' : ''}${w?.lessonFocus ? 'b' : ''}` || '-';
    const flags = async (page, s) => (await page.evaluate(ids => ids.map(id => { const w = window.appData.japanese.words.find(x => x.id === id); return { bookmarked: w.bookmarked, lessonFocus: w.lessonFocus }; }), s.words)).map(mark).join(' ');
    const cloudFlags = (cloud, s, uid = 'proba') => s.words.map(id => mark(cloud.word('japanese', id, uid))).join(' ');
    // Négy szó haladással (a felhőben mindig megvan), két szó egyetlen válasz nélkül (jelölés nélkül a felhőből is kimarad)
    const start = async page => { const s = await seed(page); s.words = [...s.ids.slice(0, 4), ...await page.evaluate(() => window.appData.japanese.words.slice(30, 32).map(w => w.id))]; return s; };
    const uploaded = async (cloud, s, list, uid) => (await eventually(() => cloudFlags(cloud, s, uid) === list) ? '' : `a felhőben ${cloudFlags(cloud, s, uid)} (várt: ${list})`);
    const guestStart = ctx => ctx.addInitScript(() => { if (localStorage.getItem('proba_auth') === null) localStorage.setItem('proba_auth', 'null'); });
    const save = async page => { const [file] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => window.exportData())]); return readFileSync(await file.path(), 'utf8'); };
    const restore = async (page, json) => {
      await page.evaluate(text => window.importData({ target: { files: [new File([text], 'mentes.json')], value: '' } }), json);
      await page.waitForTimeout(3000);
      await settled(page, null);
    };

    await check('összevonás egy már ismert fiókkal: a vendég csillagai és zászlói átkerülnek, a fiókéi maradnak; a később levett jelölés sem ki- és belépés, sem egy második eszköz után nem jön vissza', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await start(page), bad = [];
        await want(page, s, 'a b ab - - -');
        bad.push(await uploaded(cloud, s, 'a b ab - - -'));
        await signOut(page);
        await seedGuest(page);
        await want(page, s, 'b - a ab a b');
        await signIn(page, A, 'igen');
        const sum = 'ab b ab ab a b';
        bad.push(same(await flags(page, s), sum, 'összevonva'), await uploaded(cloud, s, sum));
        await want(page, s, 'b b a - - b');
        const later = 'b b a - - b';
        bad.push(await uploaded(cloud, s, later));
        await reopen(page, A);
        await signOut(page);
        bad.push(empty(await personal(page), 'kijelentkezve'));
        await signIn(page, A);
        bad.push(same(await flags(page, s), later, 'levéve, újra belépve'));
        await world(async w2 => { const p2 = await w2.tab(); await settled(p2, A); await p2.waitForTimeout(1500); bad.push(same(await flags(p2, s), later, 'második eszköz')); }, { cloud });
        bad.push(same(cloudFlags(cloud, s), later, 'a felhőben a végén'));
        return done(bad, `${sum}, később ${later}`);
      }, { cloud });
    });

    for (const own of [true, false]) await check(`a fiók ${own ? 'ezen az eszközön új, és a vendég tárat helyben veszi át' : 'mellett az eszközön már van egy másik fiók'}: a felhő régi „nincs jelölve” állapota nem törli a vendég jelöléseit; amit a szinkron előtt levettek, levéve marad`, async () => {
      const cloud = createCloud();
      let s;
      await world(async w => { const page = await w.tab(); s = await start(page); await want(page, s, '- b a a - a'); await uploaded(cloud, s, '- b a a - a'); }, { cloud });
      return world(async w => {
        if (own) await guestStart(w.ctx);
        else await w.ctx.addInitScript(u => { if (localStorage.getItem('proba_auth') === null) localStorage.setItem('proba_auth', JSON.stringify(u)); }, B);
        const page = await w.tab(), bad = [];
        if (!own) { await settled(page, B); await page.waitForTimeout(1500); await signOut(page); }
        await seedGuest(page);
        await want(page, s, 'ab a - a a -');
        cloud.dbOffline = true;
        await signIn(page, A, 'igen');
        bad.push(same(await flags(page, s), 'ab a - a a -', 'átvéve, felhő nélkül'));
        await want(page, s, 'ab a - - a -'); // a 4. szó átvett csillaga a szinkron előtt lekerül
        await page.waitForTimeout(500);
        await reopen(page, A);
        cloud.dbOffline = false;
        await reopen(page, A);
        const sum = 'ab ab a - a a';
        if (!await eventually(async () => await flags(page, s) === sum)) bad.push(same(await flags(page, s), sum, 'szinkron után'));
        bad.push(await uploaded(cloud, s, sum));
        if (cloud.of('masik').some(d => d.kind === 'words' && d.words.some(x => x.bookmarked || x.lessonFocus))) bad.push('a másik fiókba is bekerült');
        return done(bad, sum);
      }, { cloud });
    });

    await check('félbeszakadt összevonás: megismételve sem hozza vissza, amit közben levettek', async () => {
      const cloud = createCloud();
      return world(async w => {
        await breakable(w.ctx);
        const page = await w.tab(), s = await start(page), bad = [];
        await eventually(() => cloud.word('japanese', s.ids[0]));
        await signOut(page);
        await seedGuest(page);
        await want(page, s, 'a b ab - a b');
        await page.evaluate(() => localStorage.setItem('proba_hiba', 'delete @guest'));
        await signIn(page, A, 'igen');
        bad.push(same(await flags(page, s), 'a b ab - a b', 'az első próbálkozás'));
        if (!await pending(page)) bad.push('az összevonás nem szakadt félbe');
        await want(page, s, '- b a - - b');
        await page.waitForTimeout(500);
        await reopen(page, A);
        bad.push(same(await flags(page, s), '- b a - - b', 'megismételve, újra hibával'));
        await page.evaluate(() => localStorage.setItem('proba_vege', '1'));
        await reopen(page, A);
        await reopen(page, A);
        if (await pending(page)) bad.push('az összevonás nem fejeződött be');
        bad.push(same(await flags(page, s), '- b a - - b', 'megismételve, sikerrel'), await uploaded(cloud, s, '- b a - - b'));
        return done(bad, '');
      }, { cloud });
    });

    await check('régi mentés vendégként visszatöltve: a fiókban azóta levett jelölés nem jön vissza, sem ismert, sem új eszközön; a vendégként újonnan adott átkerül', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await start(page), bad = [];
        await want(page, s, 'a b ab - a b');
        bad.push(await uploaded(cloud, s, 'a b ab - a b'));
        const old = await save(page);
        await want(page, s, '- - a - - -');
        bad.push(await uploaded(cloud, s, '- - a - - -'));
        const asGuest = async p => { await restore(p, old); bad.push(same(await flags(p, s), 'a b ab - a b', 'visszatöltve')); await want(p, s, 'a b ab ab a b'); };
        await signOut(page);
        await asGuest(page);
        await signIn(page, A, 'igen');
        bad.push(same(await flags(page, s), '- - a ab - -', 'ismert eszköz'));
        await want(page, s, '- - a - - -');
        bad.push(await uploaded(cloud, s, '- - a - - -'));
        await world(async w2 => {
          await guestStart(w2.ctx);
          const p2 = await w2.tab();
          await asGuest(p2);
          await signIn(p2, A, 'igen');
          if (!await eventually(async () => await flags(p2, s) === '- - a ab - -')) bad.push(same(await flags(p2, s), '- - a ab - -', 'új eszköz'));
          bad.push(await uploaded(cloud, s, '- - a ab - -'));
        }, { cloud });
        // Egy üres fiókban nem lehetett levenni semmit: oda a mentés jelölései is átkerülnek
        await world(async w3 => {
          await guestStart(w3.ctx);
          const p3 = await w3.tab();
          await asGuest(p3);
          await signIn(p3, B, 'igen');
          await p3.waitForTimeout(1500);
          bad.push(same(await flags(p3, s), 'a b ab ab a b', 'új fiók'), await uploaded(cloud, s, 'a b ab ab a b', 'masik'));
        }, { cloud });
        return done(bad, '- - a ab - -');
      }, { cloud });
    });

    await check('a normál szinkron és a Nem válasz változatlan: ütközésnél a szokásos szabály dönt, vendég jelölés nem kerül át', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await start(page), bad = [];
        await want(page, s, 'a b - - - -');
        bad.push(await uploaded(cloud, s, 'a b - - - -'));
        await signOut(page);
        await seedGuest(page);
        await want(page, s, 'b a ab a a b');
        await signIn(page, A, 'nem');
        await page.waitForTimeout(1500);
        bad.push(same(await flags(page, s), 'a b - - - -', 'Nem után'), same(cloudFlags(cloud, s), 'a b - - - -', 'a felhőben'));
        // Egy új eszközön, vendég haladás nélkül: a szinkron előtt adott jelölésnél a felhő dönt, mint eddig
        await world(async w2 => {
          cloud.dbOffline = true;
          const p2 = await w2.tab(); await settled(p2, A);
          await want(p2, s, '- a a - a -');
          await p2.waitForTimeout(500);
          cloud.dbOffline = false;
          await reopen(p2, A);
          await p2.waitForTimeout(2500);
          bad.push(same(await flags(p2, s), 'a b - - a -', 'új eszköz vendég nélkül'));
        }, { cloud });
        // Két élő eszköz: az egyik leveszi, a másik mást jelöl; mindkét változás megmarad
        await want(page, s, '- b - - a a');
        await page.waitForTimeout(5000);
        bad.push(same(await flags(page, s), '- b - - a a', 'levéve'), await uploaded(cloud, s, '- b - - a a'));
        return done(bad, '');
      }, { cloud });
    });
  }

  if (section('accounts4', '3b5. Megszakadt és ismételt összevonás, visszaállító lap (V13.178)')) {
    await check('félbeszakadt összevonás: a vendég tár törlése nem sikerül, a következő megnyitás megismétli: a napi szám 5 marad', async () => {
      const cloud = createCloud();
      return world(async w => {
        await breakable(w.ctx);
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rateAll(page, s, [0, 1, 2]));
        await eventually(() => cloud.stats('japanese')?.daily?.[s.today]?.r === 3);
        await signOut(page);
        await seedGuest(page);
        bad.push(await rateAll(page, s, [2, 3]));
        await page.evaluate(() => localStorage.setItem('proba_hiba', 'delete @guest'));
        await signIn(page, A, 'igen');
        bad.push(same(await numbers(page, s), '5 / 8 / 5', 'az első próbálkozás'), same(await hits(page, s), SUM, 'találatok elsőre'));
        if (!await pending(page)) bad.push('az összevonás nem szakadt félbe');
        await reopen(page, A);
        bad.push(same(await numbers(page, s), '5 / 8 / 5', 'megismételve, újra hibával'), same(await hits(page, s), SUM, 'találatok megismételve'));
        await page.evaluate(() => localStorage.removeItem('proba_hiba'));
        await reopen(page, A);
        await reopen(page, A);
        bad.push(same(await numbers(page, s), '5 / 8 / 5', 'megismételve, sikerrel'), same(await hits(page, s), SUM, 'találatok sikerrel'));
        if (await page.evaluate(async () => !!(await window.localforage.getItem('lexi_profiles')).adopt)) bad.push('az összevonás nem fejeződött be');
        await page.waitForTimeout(3500);
        bad.push(same(inCloudNumbers(cloud, s), '5 / 8 / 5', 'a felhőben'));
        await signOut(page);
        bad.push(empty(await personal(page), 'utána kijelentkezve'));
        return done(bad, 'három megnyitás, napi szám: 5');
      }, { cloud });
    });

    await check('a fiók saját mentése vendégként visszatöltve: összevonáskor csak a vendégként hozzátett ismétlés adódik hozzá', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rateAll(page, s, [0, 1, 2]));
        await eventually(() => cloud.stats('japanese')?.daily?.[s.today]?.r === 3);
        const [file] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => window.exportData())]);
        const json = readFileSync(await file.path(), 'utf8');
        await signOut(page);
        await page.evaluate(text => window.importData({ target: { files: [new File([text], 'mentes.json')], value: '' } }), json);
        await page.waitForTimeout(3000);
        await settled(page, null);
        bad.push(same(await numbers(page, s), '3 / 8 / 0', 'visszatöltve'), await rateAll(page, s, [3]));
        await page.evaluate(async id => { window.appData.japanese.words.find(w => w.id === id).stats.totalCorrect++; await window.saveWords(); }, s.ids[3]); // egy vendégként adott jó válasz
        await signIn(page, A, 'igen');
        bad.push(same(await numbers(page, s), '4 / 8 / 0', 'összevonva'), same(await hits(page, s), '6-0 6-0 6-0 7-0', 'találatok'));
        await reopen(page, A);
        await page.waitForTimeout(3500);
        bad.push(same(await numbers(page, s), '4 / 8 / 0', 'újratöltve'), same(await hits(page, s), '6-0 6-0 6-0 7-0', 'találatok újratöltve'), same(hitsInCloud(cloud, s), '6-0 6-0 6-0 7-0', 'találatok a felhőben'), same(inCloudNumbers(cloud, s), '4 / 8 / 0', 'a felhőben'));
        return done(bad, '3 a mentésből, 1 vendégként: 4');
      }, { cloud });
    });

    await check('visszaállító lap: a felirat a nyitott fiókot nevezi meg, csak azt menti és írja vissza; más fiók mentésénél rákérdez', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [], asked = [];
        bad.push(await rateAll(page, s, [0]));
        const url = page.url().replace('index.html', 'recover.html');
        let accept = true;
        const recover = async () => {
          const p = await w.ctx.newPage();
          p.on('pageerror', e => note('kivétel', e.message));
          p.on('dialog', d => { asked.push(d.message()); (accept ? d.accept() : d.dismiss()).catch(() => {}); });
          await p.goto(url, { waitUntil: 'load' });
          await p.waitForTimeout(700);
          return p;
        };
        const label = async (p, who, what) => {
          const text = await p.locator('#export-btn').textContent({ timeout: 3000 }), card = await p.locator('body').innerText();
          if (!text.includes(who) || /minden adat/i.test(card) || !card.includes('többi fiók')) bad.push(`${what}: „${text.trim()}”`);
        };
        const save = async p => { const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#export-btn').click()]); return readFileSync(await d.path(), 'utf8'); };
        const load = async (p, text) => { await p.setInputFiles('#file-import', { name: 'mentes.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await p.waitForTimeout(700); };
        const ratedIn = json => JSON.parse(json).lexi_words.japanese.filter(x => x.stats?.srs?.last === s.today).map(x => s.ids.indexOf(x.id)).join();

        let r = await recover();
        await label(r, A.email, 'első fiók');
        const fileA = await save(r);
        bad.push(same(ratedIn(fileA), '0', 'az első fiók mentése'));
        await r.close();
        await signOut(page);
        r = await recover();
        await label(r, 'bejelentkezés nélküli', 'kijelentkezve');
        await r.close();
        await signIn(page, B);
        await seed(page);
        bad.push(await rateAll(page, s, [1]));
        r = await recover();
        await label(r, B.email, 'második fiók');
        const fileB = await save(r);
        bad.push(same(ratedIn(fileB), '1', 'a második fiók mentése'));
        if (/_cloud|_fresh|_adopted/.test(fileB)) bad.push('belső jel került a mentésbe');

        // Más fiók mentése: rákérdez, elutasítva semmi sem változik
        accept = false;
        await load(r, fileA);
        if (asked.length !== 1 || !asked[0].includes(A.email) || !asked[0].includes(B.email)) bad.push(`kérdés: ${asked.join(' | ') || 'nem volt'}`);
        await reopen(page, B);
        bad.push(expectRated(await look2(page, s), [1], 1, 'elutasítás után'));

        // A saját mentés: a mentés óta elrontott haladás visszajön, közben nyitva van az app is
        accept = true;
        await page.evaluate(async id => { window.appData.japanese.words.find(x => x.id === id).stats = { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }; await window.saveWords(); }, s.ids[1]);
        await load(r, fileB);
        if (asked.length !== 1) bad.push('a saját mentésnél is kérdezett');
        await r.waitForTimeout(2500);
        await r.close();
        await reopen(page, B);
        bad.push(expectRated(await look2(page, s), [1], 1, 'visszatöltve'));
        await page.waitForTimeout(3500);
        await signOut(page);
        await signIn(page, A);
        bad.push(expectRated(await look2(page, s), [0], 1, 'az első fiók közben változatlan'));
        if (inCloud(cloud, s, 1, 'proba') || inCloud(cloud, s, 0, 'masik') || cloud.denied) bad.push('keveredés a felhőben');
        return done(bad, `${A.email}, ${B.email} és a vendég külön`);
      }, { cloud });
    });
  }

  /* ── 3b10. A tárhely hibái (HB-04) ───────────────────── */
  // A valódi könyvtárral és a valódi IndexedDB-vel. A hiba csak az adott lapon él (a lap neve kapcsolja ki), ezért egy másik, hibátlan
  // lap közben nyersen, a könyvtár nélkül olvassa a tárat. Az app többi határesete: tests/store-failure.test.js, tests/store-start.test.js
  if (section('store', '3b10. A tárhely hibái: hibaképernyő, semmi sem íródik, újrapróbálkozás, offline (HB-04)')) {
    const rawDump = async () => {
      const ask = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
      const names = (await indexedDB.databases()).map(d => `${d.name} ${d.version}`).sort();
      const db = await ask(indexedDB.open('localforage')), tables = [...db.objectStoreNames].join();
      const keys = await ask(db.transaction('keyvaluepairs').objectStore('keyvaluepairs').getAllKeys());
      const values = await ask(db.transaction('keyvaluepairs').objectStore('keyvaluepairs').getAll());
      db.close();
      return { where: `${names.join()} [${tables}]`, data: JSON.stringify(keys.map((k, i) => [k, values[i]])), ls: JSON.stringify(Object.entries({ ...localStorage }).sort()) };
    };
    const PLAIN = 'vendor/localforage-LICENSE.txt'; // egy lap az app címén, app nélkül
    const raw = async (w, url) => { const p = await w.ctx.newPage(); await p.goto(url.replace(/index\.html.*/, PLAIN)); const out = await p.evaluate(rawDump); await p.close(); return out; };
    const lfOff = page => page.route(`**/${LF_FILE}`, route => route.abort('connectionclosed'));
    const FAULTS = {
      library: { text: 'nem töltődött le', on: lfOff, off: page => page.unroute(`**/${LF_FILE}`) },
      database: { text: 'nem tudta megnyitni', on: page => page.addInitScript(() => {
        const real = IDBFactory.prototype.open;
        IDBFactory.prototype.open = function (...args) { if (window.name !== 'jo') throw new DOMException('próba', 'UnknownError'); return real.apply(this, args); };
      }) },
      read: { text: 'nem sikerült beolvasni', on: page => page.addInitScript(() => {
        const real = IDBObjectStore.prototype.get;
        IDBObjectStore.prototype.get = function (key) { if (window.name !== 'jo' && /^lexi_words/.test(key)) throw new DOMException('próba', 'UnknownError'); return real.call(this, key); };
      }) }
    };
    // Egy lap a hibával; before: a betöltés előtt még
    const faulty = async (w, url, fault, before = null) => {
      const page = await w.ctx.newPage();
      page.on('pageerror', e => { const text = String(e && e.message || e); if (!externalOf(text) && !TOOL_NOISE.test(text)) note('kivétel', text); });
      await fault.on(page);
      if (before) await before(page);
      await page.goto(url, { waitUntil: 'load' });
      return page;
    };
    const appReady = page => page.waitForFunction(() => window.appData?.japanese?.words?.length > 0 && !!document.body.dataset.screen && !document.getElementById('store-error'), null, { timeout: 45000 });
    const panel = page => page.locator('#store-error');

    for (const [name, fault] of Object.entries(FAULTS)) await check(`${{ library: 'a könyvtár nem töltődik le', database: 'az adatbázis nem nyílik meg', read: 'a szavak nem olvashatók be' }[name]}: hibaképernyő, a tár, a localStorage és a felhő bájtra változatlan; az Újrapróbálom után a haladás megvan`, async () => {
      const cloud = createCloud();
      return world(async w => {
        let page = await w.tab();
        const s = await seed(page), url = page.url(), bad = [];
        bad.push(await rate(page, s.ids[0]));
        if (!await eventually(() => inCloud(cloud, s, 0, 'proba'))) bad.push('a felhő a próba előtt sem működött');
        await page.waitForTimeout(3500);
        await page.close();
        const before = await raw(w, url), docs = JSON.stringify([...cloud.docs]), commits = cloud.commits;
        page = await faulty(w, url, fault);
        await panel(page).waitFor({ timeout: 20000 });
        const text = await panel(page).innerText();
        if (!text.includes(fault.text) || !text.includes('nem törölt és nem írt felül semmit')) bad.push(`üzenet: ${text.slice(0, 200)}`);
        // Amit az app ilyenkor még elindíthatna: mentés, szinkron, a lap elhagyása
        await page.evaluate(async () => {
          window.appData.japanese.words.slice(0, 3).forEach(x => { x.bookmarked = true; });
          await Promise.allSettled([window.saveWords(), window.saveStats(), window.savePlaylists(), window.LexiFirebase?.forcePush()]);
          window.LexiFirebase?.triggerPush();
          window.dispatchEvent(new Event('pagehide'));
        });
        await page.waitForTimeout(4000);
        const after = await raw(w, url);
        for (const k of ['where', 'data', 'ls']) if (after[k] !== before[k]) bad.push(`${k} megváltozott`);
        if (JSON.stringify([...cloud.docs]) !== docs || cloud.commits !== commits) bad.push('a felhő megváltozott');
        // A hiba elmúlik: a gomb újratölt, és minden ott folytatódik, ahol abbamaradt
        await fault.off?.(page);
        await page.evaluate(() => { window.name = 'jo'; });
        await Promise.all([page.waitForEvent('load'), page.locator('.se-retry').click()]);
        await appReady(page);
        await page.waitForTimeout(1500);
        bad.push(expectRated(await look2(page, s), [0], 1, 'újrapróbálva'));
        bad.push(await rate(page, s.ids[1]));
        if (!await eventually(() => inCloud(cloud, s, 1, 'proba'))) bad.push('a szinkron nem folytatódott');
        return done(bad, `${Math.round(before.data.length / 1024)} KB, ${cloud.docs.size} felhődokumentum`);
      }, { cloud });
    });

    await check('a tár helye és tartalma a megszokott: a könyvtár nélkül, nyersen beírt korábbi haladással az app elindul, és a cdnjs-hez nem fordul', async () => {
      let saved = null, s = null;
      const bad = [];
      await world(async w => { const page = await w.tab(); s = await seed(page); bad.push(await rate(page, s.ids[2])); await page.waitForTimeout(800); saved = await raw(w, page.url()); });
      if (saved.where !== 'localforage 2 [keyvaluepairs,local-forage-detect-blob-support]') bad.push(`a tár helye: ${saved.where}`);
      await world(async w => {
        const p = await w.ctx.newPage();
        await p.goto(w.url.replace(/index\.html.*/, PLAIN));
        await p.evaluate(async data => {
          const db = await new Promise((ok, no) => { const r = indexedDB.open('localforage', 2); r.onupgradeneeded = () => ['keyvaluepairs', 'local-forage-detect-blob-support'].forEach(n => r.result.createObjectStore(n)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
          const tx = db.transaction('keyvaluepairs', 'readwrite');
          JSON.parse(data).forEach(([k, v]) => tx.objectStore('keyvaluepairs').put(v, k));
          await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = () => no(tx.error); });
          db.close();
        }, saved.data);
        await p.close();
        const page = await w.tab();
        bad.push(expectRated(await look(page, s), [2], 1, 'nyersen beírt haladás'));
      });
      return done(bad, saved.where);
    });

    await check('offline: a könyvtárat a service worker adja, a haladás megvan; ha a gyorsítótárból is hiányzik, hibaképernyő jön, és a kapcsolat visszatérte után az app elindul', () => world(async w => {
      const page = await w.tab(), s = await seed(page), bad = [];
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
      bad.push(await rate(page, s.ids[0]));
      await page.waitForTimeout(800);
      await w.net(false);
      const from = page.waitForResponse(r => r.url().endsWith(LF_FILE));
      await page.reload({ waitUntil: 'load' });
      if (!(await from).fromServiceWorker()) bad.push('a könyvtár nem a service workerből jött');
      await appReady(page);
      bad.push(expectRated(await look(page, s), [0], 1, 'offline újratöltve'));
      const before = await page.evaluate(rawDump);
      const gone = await page.evaluate(async file => { let n = 0; for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) if (r.url.endsWith(file)) n += await (await caches.open(name)).delete(r); return n; }, LF_FILE);
      if (gone !== 1) bad.push(`${gone} példány volt a gyorsítótárban`);
      await page.reload({ waitUntil: 'load' });
      await panel(page).waitFor({ timeout: 20000 });
      await page.waitForTimeout(1000);
      const after = await page.evaluate(rawDump);
      if (after.data !== before.data || after.ls !== before.ls) bad.push('a tár megváltozott');
      await w.net(true);
      await Promise.all([page.waitForEvent('load'), page.locator('.se-retry').click()]);
      await appReady(page);
      bad.push(expectRated(await look(page, s), [0], 1, 'újra online'));
      return done(bad, '');
    }, { sw: true }));

    await check('a hibaképernyő 320, 393 és 1280 px-en, világos és sötét témában: elfér, a fókusz a gombon és a panelen belül marad, kontraszt és érintési méret', () => world(async w => {
      const bad = [];
      let texts = 0, min = 99;
      for (const [width, height] of [[320, 568], [393, 852], [1280, 800]]) for (const theme of ['dark', 'light']) for (const name of ['library', 'read']) {
        const what = `${width} px, ${theme}, ${name}`;
        const page = await faulty(w, w.url, FAULTS[name], p => Promise.all([p.setViewportSize({ width, height }), p.addInitScript(t => localStorage.setItem('lexi_theme', t), theme)]));
        await panel(page).waitFor({ timeout: 20000 });
        const m = await page.evaluate(() => {
          const box = document.getElementById('store-error'), retry = box.querySelector('.se-retry'), r = retry.getBoundingClientRect();
          return { theme: document.documentElement.getAttribute('data-theme'), over: Math.max(box.scrollWidth - box.clientWidth, document.documentElement.scrollWidth - innerWidth), tall: box.scrollHeight - box.clientHeight,
            full: box.getBoundingClientRect().width >= innerWidth && box.getBoundingClientRect().height >= innerHeight, focus: document.activeElement === retry, bottom: innerHeight - r.bottom,
            small: [...box.querySelectorAll('button, a')].filter(x => x.getBoundingClientRect().height < 44).length, links: [...box.querySelectorAll('a')].map(x => x.getAttribute('href')).join() };
        });
        if (m.theme !== theme || m.over > 0 || !m.full || !m.focus || m.small || m.links !== (name === 'read' ? 'recover.html' : '')) bad.push(`${what}: ${JSON.stringify(m)}`);
        if (m.tall > 0 && width > 320) bad.push(`${what}: ${m.tall} px-et görgetni kell`);
        for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); if (!await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('#store-error'))) bad.push(`${what}: a fókusz kiment a panelből`); }
        const c = await contrast({ P: (fn, arg) => page.evaluate(fn, arg) }, '#store-error');
        texts += c.n; min = Math.min(min, Number(c.min)); c.bad.slice(0, 3).forEach(b => bad.push(`${what}: ${b}`));
        if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `store-${theme}-${width}-${name}.png`) }); }
        await page.close();
      }
      return done(bad, `${texts} szöveg, a leggyengébb kontraszt ${min}`);
    }));

    await check('a visszaállító lap ugyanezeknél a hibáknál sem mutat üres haladást, és nem enged írni', () => world(async w => {
      const page = await w.tab(), s = await seed(page), url = page.url(), bad = [];
      bad.push(await rate(page, s.ids[0]));
      await page.waitForTimeout(800);
      await page.close();
      const before = await raw(w, url);
      for (const [name, fault] of Object.entries(FAULTS)) {
        const p = await faulty(w, url.replace('index.html', 'recover.html'), fault);
        await p.waitForTimeout(800);
        const text = await p.locator('body').innerText(), off = await p.evaluate(() => ['export-btn', 'import-btn'].map(id => document.getElementById(id).disabled).join());
        if (name === 'read') { if (!text.includes('OLVASÁSI HIBA') || off !== 'false,false') bad.push(`${name}: ${off} ${text.slice(0, 200)}`); }
        else if (!text.includes(fault.text) || !text.includes('Semmi sem változott') || /\bÜRES\b/.test(text) || off !== 'true,true') bad.push(`${name}: ${off} ${text.slice(0, 300)}`);
        if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `store-recover-${name}.png`) }); }
        await p.close();
      }
      const after = await raw(w, url);
      if (after.data !== before.data || after.ls !== before.ls) bad.push('a tár megváltozott');
      return done(bad, '');
    }));
  }

  /* ── 3b6. A rejtett spanyol nyelv ────────────────────── */
  if (section('spanish', '3b6. Spanyol nyelv: rejtett kapcsoló, letöltött szavak, tanulás, saját adatcsoport, fiókok')) {
    const BE = { query: '?spanyol=be' };
    // n jó válasz ma a tananyag megadott szavára, a saját adatcsoportba mentve
    const learn = (page, word, n) => page.evaluate(async ([en, k]) => {
      window.setMode('spanish');
      const es = window.appData.spanish, gs = es.globalStats, d = new Date();
      // A tananyag a terület megnyitásakor töltődik le (kapcsolat nélkül a gyorsítótárból)
      for (let i = 0; i < 100 && !es.words.some(x => x.en === en && x.hu); i++) await new Promise(ok => setTimeout(ok, 50));
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const w = es.words.find(x => x.en === en && x.hu);
      if (!w) throw new Error(`nincs meg a spanyol szó: ${en}`);
      Object.assign(w.stats, { totalCorrect: w.stats.totalCorrect + k, streak: w.stats.streak + k, lastAttempt: Date.now() });
      gs.daily = gs.daily || {};
      const day = gs.daily[today] = gs.daily[today] || { a: 0, c: 0, k: 0, g: 0, s: 0 };
      day.a += k; day.c += k;
      gs.studyDays[today] = true;
      await window.saveWords();
      await window.saveStats();
      window.setMode('japanese');
    }, [word, n]);
    const summary = (words, gs) => `${words.map(w => `${w.en} ${w.stats.totalCorrect}`).sort().join(', ') || 'nincs szó'}; ma ${Object.values(gs?.daily || {}).reduce((n, d) => n + d.a, 0)}`;
    const NONE = 'nincs szó; ma 0';
    const spanish = async page => { const x = await page.evaluate(() => { const es = window.appData.spanish; return { words: es.words.filter(w => w.stats.totalCorrect), gs: es.globalStats }; }); return summary(x.words, x.gs); };
    const above = (cloud, uid = 'proba') => summary(cloud.of(uid).filter(d => d.lang === 'spanish' && d.kind === 'words').flatMap(d => d.words), cloud.stats('spanish', uid));
    const docsOf = (cloud, uid) => [...cloud.docs.keys()].filter(p => p.startsWith(`users/${uid}/`) && /_es_|spanish/.test(p)).length;
    const keysOf = page => page.evaluate(async () => (await window.localforage.keys()).filter(k => k.startsWith('lexi_es_')).sort().join());

    await check('rejtve nincs nyoma; ?spanyol=be után valódi kattintással választható, minden képernyő működik és kifér, újratöltve ott folytatja; ?spanyol=ki után megint nincs', async () => {
      const bad = [];
      for (const [width, height] of [[360, 780], [1280, 800]]) for (const theme of ['dark', 'light']) {
        const t = await open({ width, height, reducedMotion: 'reduce', serviceWorkers: 'block' });
        try {
          const at = `${width} ${theme}`;
          await t.goto();
          const langs = async () => { await click(t, '#lang-pick', 300); return t.P(() => [...document.querySelectorAll('#lang-sheet-list .nav-lang-name')].map(e => e.textContent).join()); };
          bad.push(same(await langs(), 'Angol,Japán', `${at}: alapból`));
          const base = t.page.url().split('?')[0];
          const go = async query => { await t.page.goto(base + query, { waitUntil: 'load' }); await t.page.waitForFunction(() => window.appData?.japanese?.words?.length > 0 && !!document.body.dataset.screen, null, { timeout: 45000 }); await t.wait(600); };
          await go('?spanyol=be');
          bad.push(same(new URL(t.page.url()).search, '', `${at}: a paraméter a címben maradt`));
          await t.P(name => { if (document.documentElement.dataset.theme !== name) window.toggleTheme(); }, theme);
          bad.push(same(await langs(), 'Angol,Japán,Spanyol', `${at}: bekapcsolva`));
          await t.shot(`03b6-spanyol-nyelvvalaszto-${width}-${theme}`);
          await click(t, '#lang-sheet-list .nav-lang[data-lang="spanish"]', 600);
          for (const screen of ['home', 'dashboard', 'modules', 'stats', 'profile']) {
            if (screen === 'profile') await click(t, '#account-btn', 400); else await click(t, `#bottom-nav .nav-item[data-screen="${screen}"]`, 400);
            const v = await t.P(() => ({ screen: document.body.dataset.screen, over: document.documentElement.scrollWidth - innerWidth, text: document.querySelector('.screen.active').innerText }));
            if (v.screen !== screen || v.over > 0) bad.push(`${at} ${screen}: ${v.screen}, kilóg ${v.over} px`);
            if (/undefined|NaN|\[object/.test(v.text)) bad.push(`${at} ${screen}: hibás szöveg`);
            if (screen === 'home' && !/Új szavak tanulása[\s\S]*Spanyol 1\. lecke/.test(v.text)) bad.push(`${at}: a Kezdőlapon nincs új szó`);
            await t.shot(`03b6-spanyol-${screen}-${width}-${theme}`);
          }
          await t.reload();
          bad.push(same(await t.P(() => document.getElementById('lang-pick').getAttribute('aria-label')), 'Nyelv: Spanyol. Nyelv választása', `${at}: újratöltve`));
          await go('?spanyol=ki');
          bad.push(same(await langs(), 'Angol,Japán', `${at}: kikapcsolva`));
          if (/spanyol/i.test(await t.P(() => document.body.innerText + document.getElementById('lang-pick').getAttribute('aria-label')))) bad.push(`${at}: kikapcsolva is látszik`);
        } finally { await t.ctx.close(); }
      }
      return done(bad, '360 és 1280 px, sötét és világos téma');
    });

    await check('tanulás valódi kattintással: napi adag, gépelős gyakorlás az ékezetgombokkal, hibajelzés, szólap; minden szó minden kártyán elfér', async () => {
      const bad = [];
      await Promise.all([[360, 780, 'dark'], [1280, 800, 'light']].map(async ([width, height, theme]) => {
        const t = await open({ width, height, reducedMotion: 'reduce', serviceWorkers: 'block' });
        try {
          const at = `${width} ${theme}`;
          await t.goto();
          await t.page.goto(`${t.page.url().split('?')[0]}?spanyol=be`, { waitUntil: 'load' });
          await t.ready();
          await t.wait(500);
          await t.P(name => { if (document.documentElement.dataset.theme !== name) window.toggleTheme(); window.setMode('spanish'); window.showScreen('home'); }, theme);
          if (!await t.until(() => window.appData.spanish.words.length === 144)) { bad.push(`${at}: nem jött meg a tananyag`); return; }
          // Napi adag: a kártya megfordul, a Tudom elkezdi a szót
          await click(t, '#home-actions .cta-learn', 500);
          bad.push(same(await t.P(() => document.querySelector('.learn-front .learn-word').textContent), 'hola', `${at}: első kártya`));
          await click(t, '#learn-card', 500);
          await t.shot(`03b6-spanyol-uj-szo-${width}-${theme}`);
          await click(t, '.swipe-btn-yes', 500);
          bad.push(same(await t.P(() => window.appData.spanish.words.filter(w => w.stats.introducedAt).map(w => w.en).join()), 'hola', `${at}: elkezdve`));
          // Gépelős gyakorlás magyarról spanyolra
          await t.P(() => {
            const es = window.appData.spanish;
            es.practice = null;
            es.direction = 'hu-en';
            Object.assign(es.practiceOptions, { type: 'hardcore', count: 'all', order: 'az' });
            es.selectedIds = new Set(es.words.filter(w => ['el bolígrafo', 'la mesa'].includes(w.en)).map(w => w.id));
            window.startPractice();
          });
          await t.until(() => document.activeElement?.id === 'hardcore-input');
          await t.page.keyboard.type('el bol');
          await t.page.click('.es-key:nth-child(3)');
          await t.page.keyboard.type('grafo');
          const f = await t.P(() => {
            const input = document.getElementById('hardcore-input'), box = input.getBoundingClientRect();
            const keys = [...document.querySelectorAll('.es-key')].map(b => b.getBoundingClientRect());
            return { value: input.value, focus: document.activeElement === input, n: keys.length, rows: [...new Set(keys.map(k => k.top))].map(y => keys.filter(k => k.top === y).length).join('+'), small: keys.filter(k => k.width < 44 || k.height < 44).length,
              out: keys.filter(k => k.left < 0 || k.right > innerWidth).length, above: keys.every(k => k.bottom <= box.top), over: document.documentElement.scrollWidth - innerWidth };
          });
          bad.push(same(JSON.stringify(f), JSON.stringify({ value: 'el bolígrafo', focus: true, n: 7, rows: width < 420 ? '4+3' : '7', small: 0, out: 0, above: true, over: 0 }), `${at}: ékezetgombok`));
          await t.shot(`03b6-spanyol-gepelos-${width}-${theme}`);
          await t.page.keyboard.press('Enter');
          await t.wait(150);
          bad.push(same(await t.P(() => document.getElementById('hardcore-feedback').innerText.split('\n')[0].trim()), 'Helyes', `${at}: jó válasz`));
          if (!await t.until(() => /asztal/.test(document.querySelector('.q-word').textContent))) bad.push(`${at}: nem jött a következő szó`);
          await t.until(() => document.activeElement?.id === 'hardcore-input'); // a mező maga kap fókuszt, addig az Enter sem él
          await t.page.keyboard.type('el mesa');
          await t.page.keyboard.press('Enter');
          await t.wait(700);
          const wrong = await t.P(() => document.getElementById('hardcore-feedback').innerText);
          if (!wrong.includes('A szó jó, a névelője la.')) bad.push(`${at}: hibajelzés: ${wrong}`);
          await t.shot(`03b6-spanyol-hibas-valasz-${width}-${theme}`);
          // Szólap
          await t.P(() => window.openWordInfo('es_ser'));
          await t.wait(400);
          const sheet = await t.P(() => { const m = document.getElementById('word-info-modal'), b = m.getBoundingClientRect(); return { rows: m.querySelectorAll('.es-rows dd').length, over: m.scrollWidth - m.clientWidth, in: b.left >= 0 && b.right <= innerWidth }; });
          bad.push(same(JSON.stringify(sheet), JSON.stringify({ rows: 6, over: 0, in: true }), `${at}: szólap`));
          await t.shot(`03b6-spanyol-szolap-${width}-${theme}`);
          await t.P(() => window.closeWordInfo());
          // Minden szó hátlapja és 3D kártyája elfér: a szöveg nem lóg ki, és nem kerül a saroktól jobbra lévő gomb alá
          const clipped = await t.P(async () => {
            const { showLearnCard } = await import('./js/habit/learn.js');
            const es = window.appData.spanish, out = [];
            const fits = (face, name) => {
              const box = face.getBoundingClientRect(), info = face.querySelector('.info-btn')?.getBoundingClientRect();
              if (face.scrollHeight > face.clientHeight + 1 || face.scrollWidth > face.clientWidth + 1) out.push(`${name} görgetős`);
              const walk = document.createTreeWalker(face, NodeFilter.SHOW_TEXT), range = document.createRange();
              for (let n = walk.nextNode(); n; n = walk.nextNode()) {
                if (!n.textContent.trim() || n.parentElement.closest('button')) continue;
                range.selectNodeContents(n);
                for (const r of range.getClientRects()) {
                  if (r.left < box.left || r.right > box.right) out.push(`${name} kilóg: ${n.textContent.trim()}`);
                  if (info && r.right > info.left && r.left < info.right && r.top < info.bottom && r.bottom > info.top) out.push(`${name} a gomb alatt: ${n.textContent.trim()}`);
                }
              }
            };
            for (const w of es.words) {
              es.practice = { type: 'learn', queue: [w.id], batchIds: [w.id], learnedIds: [], againIds: [] };
              showLearnCard();
              document.getElementById('learn-card').classList.add('flipped');
              fits(document.querySelector('.learn-back'), w.en);
              es.direction = 'en-hu';
              es.practiceOptions.type = 'flashcard3d';
              es.selectedIds = new Set([w.id]);
              window.startPractice();
              fits(document.querySelector('.flashcard-3d-front'), `${w.en} (3D elöl)`);
              document.getElementById('flashcard-3d').classList.add('flipped');
              fits(document.querySelector('.flashcard-3d-back'), `${w.en} (3D hátul)`);
            }
            es.practice = null;
            window.showScreen('home');
            return out;
          });
          if (clipped.length) bad.push(`${at}: ${clipped.length} hiba: ${clipped.slice(0, 6).join('; ')}`);
        } finally { await t.ctx.close(); }
      }));
      return done(bad, '360 px sötét, 1280 px világos; 144 szó');
    });

    // A gyakorlómodulok: valódi kattintással végig, aztán minden kérdés minden válaszmóddal a saját képernyőjén
    const LOOKS = [[360, 780, 'dark'], [360, 640, 'light'], [768, 1024, 'dark'], [1280, 800, 'light']];
    await check('gyakorlómodulok: Modulok menü, magyarázatok, beállítások, egy-egy kérdés minden fajtából valódi kattintással és billentyűvel; kiférnek, az érintési célok legalább 44 px-esek, a szöveg olvasható', async () => {
      const bad = [];
      let texts = 0, min = 99;
      await Promise.all(LOOKS.map(async ([width, height, theme]) => {
        const t = await open({ width, height, reducedMotion: 'reduce', serviceWorkers: 'block' }), at = `${width}×${height} ${theme}`;
        try {
          await t.goto();
          await t.page.goto(`${t.page.url().split('?')[0]}?spanyol=be`, { waitUntil: 'load' });
          await t.ready();
          await t.wait(500);
          await t.P(name => { if (document.documentElement.dataset.theme !== name) window.toggleTheme(); window.setMode('spanish'); window.showScreen('home'); }, theme);
          const look = async (what, name = '', part = '.screen.active') => {
            await t.wait(450); // a Tovább sáv beúszása után
            const v = await t.P(sel => {
              const root = document.querySelector(sel);
              const cut = [...root.querySelectorAll('.module-desc, .btn-quiet, .cj-group-text, textarea')].filter(b => b.checkVisibility() && (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1)).map(b => (b.value || b.textContent).trim().slice(0, 30));
              const small = [...root.querySelectorAll('button, select, input, textarea')].filter(b => b.checkVisibility() && !b.disabled).map(b => [b, b.getBoundingClientRect()]).filter(([, r]) => r.height < 44 || r.width < 44).map(([b, r]) => `${b.className || b.id} ${Math.round(r.width)}×${Math.round(r.height)}`);
              // Egy sorcímkében sem törik ketté szó
              const label = (el, r = document.createRange()) => [...el.firstChild.textContent.matchAll(/\S+/g)].some(m => { r.setStart(el.firstChild, m.index); r.setEnd(el.firstChild, m.index + m[0].length); return new Set([...r.getClientRects()].map(b => Math.round(b.top))).size > 1; });
              cut.push(...[...root.querySelectorAll('.perf-name')].filter(b => b.checkVisibility() && label(b)).map(b => b.firstChild.textContent));
              return { over: document.documentElement.scrollWidth - innerWidth, small, cut, id: root.id, wrong: /undefined|null|NaN|\[object|[{}]/.test(root.innerText) };
            }, part);
            if (v.over > 0) bad.push(`${at} ${what}: kilóg ${v.over} px`);
            if (v.small.length) bad.push(`${at} ${what}: kicsi: ${v.small.slice(0, 3).join(', ')}`);
            if (v.cut.length) bad.push(`${at} ${what}: levágva: ${v.cut.slice(0, 3).join(', ')}`);
            if (v.wrong) bad.push(`${at} ${what}: hibás szöveg`);
            if (name) await t.shot(`03b6-modul-${name}-${width}-${theme}`);
            const c = await contrast(t, `#${v.id}`);
            texts += c.n; min = Math.min(min, Number(c.min));
            c.bad.slice(0, 4).forEach(b => bad.push(`${at} ${what}: ${b}`));
          };
          const text = sel => t.P(q => (document.querySelector(q)?.innerText || '').replace(/\s+/g, ' ').trim(), sel);
          await click(t, '#bottom-nav .nav-item[data-screen="modules"]', 400);
          if (!await t.until(() => document.querySelectorAll('#modules-body .module-card').length === 4)) { bad.push(`${at}: nem jöttek meg a modulok`); return; }
          await look('Modulok', 'lista');
          await click(t, '.es-grammar-card', 400);
          await look('Nyelvtani szerkezetek', 'nyelvtan');
          await click(t, '.es-point:nth-child(5)', 400);
          await look('magyarázat', 'magyarazat');
          await t.P(() => window.scrollTo(0, document.body.scrollHeight));
          await look('a magyarázat vége', 'magyarazat-vege');
          for (const i of await t.P(() => [...document.querySelectorAll('.es-steps button')].map((_, k) => k))) if (!i) await click(t, '.es-steps button:last-child', 300);
          await look('a következő magyarázat');
          await click(t, '#screen-es-grammar .goal-back', 300);
          await click(t, '#screen-es-module .goal-back', 300);
          // Ragozás gépelve: jó válasz után magától jön a következő; a rossz alak neve; utána a kör vége
          await click(t, '.es-conj-card', 400);
          await look('Igeragozás', 'ragozas');
          await click(t, '#em-body .cta-learn', 400);
          await t.until(() => document.activeElement?.id === 'esq-input');
          await look('ragozás, kérdés', 'ragozas-kerdes');
          const want = () => t.P(async () => { const [{ esQuizState }, { conjugate }] = await Promise.all([import('./js/spanish/practice.js'), import('./js/spanish/conjugate.js')]); const x = esQuizState().cur.item; return x.task ? x.task.a[0] : conjugate(x.verb, x.tense, x.person).form; });
          await t.page.keyboard.type(await want());
          await t.page.keyboard.press('Enter');
          await t.wait(150);
          await look('ragozás, jó válasz', 'ragozas-jo');
          if (!await t.until(() => document.getElementById('esq-count').textContent.startsWith('2 /'))) bad.push(`${at}: jó válasz után nem jött a következő`);
          await t.until(() => document.activeElement?.id === 'esq-input');
          await t.page.keyboard.type(await want() === 'eres' ? 'soy' : 'eres');
          await t.page.keyboard.press('Enter');
          await t.wait(150);
          if (!/Ez egy másik alak: (eres|soy) \(ser, jelen idő, (tú|yo)\)/.test(await text('#esq-feedback'))) bad.push(`${at}: ragozás hibajelzése: ${await text('#esq-feedback')}`);
          await look('ragozás, hibás válasz', 'ragozas-hiba');
          await t.page.keyboard.press('Enter');
          await t.wait(200);
          bad.push(same((await text('#esq-count')).slice(0, 3), '3 /', `${at}: Enter a Tovább`));
          await click(t, '.kq-close', 400);
          if (!/2 \/ \d+ kérdés/.test(await text('#em-body .rr-resume'))) bad.push(`${at}: nincs folytatható kör: ${await text('#em-body')}`);
          await look('félbehagyott kör', 'folytatas');
          // Egy kérdés minden feladattípusból, jó és rossz válasszal
          for (const [id, name] of [['es001-01', 'jelentes'], ['es001-06', 'valasztas'], ['es001-05', 'hianyos'], ['es001-13', 'javitas'], ['es001-09', 'epites']]) {
            await t.P(async i => { const m = await import('./js/spanish/practice.js'); m.startSpanishRound({ mod: 'cloze', title: 'Próba', items: [m.itemOf(i)], input: 'type' }); }, id);
            await t.wait(250);
            await look(name, name);
            const mode = await t.P(async () => (await import('./js/spanish/practice.js')).esQuizState().cur.mode);
            if (mode === 'choice') { const right = await want(); await click(t, `.gq-opt:nth-child(${(await t.P(r => [...document.querySelectorAll('.gq-opt')].findIndex(b => b.textContent !== r), right)) + 1})`, 200); }
            else if (mode === 'type') { await t.until(() => document.activeElement?.id === 'esq-input'); await t.page.keyboard.type(' es'); await t.page.keyboard.press('Enter'); }
            else { for (let i = 0; i < 3; i++) await click(t, '#esq-pool .es-piece', 80); await look(`${name}, félkész`, `${name}-kozben`); await click(t, '#esq-check', 200); }
            await look(`${name}, válasz után`, `${name}-valasz`);
            await click(t, '#esq-next .next-btn', 300);
          }
          await look('a kör vége', 'kor-vege');
          // A rontott mondatok a Hibáim közé kerültek
          await t.P(() => { window.esQuizDone(); window.showScreen('modules'); });
          bad.push(same(await text('.es-errors-card .module-meta'), '5 feladat vár javításra', `${at}: Hibáim`));
          await look('Modulok a Hibáimmal');
          await click(t, '.es-errors-card', 400);
          await look('Hibáim', 'hibaim');
          await click(t, '#bottom-nav .nav-item[data-screen="stats"]', 500);
          await t.P(() => document.getElementById('grammar-stats-card').scrollIntoView());
          if (!/Leggyengébb szerkezetek[\s\S]*Leggyengébb alakok/.test(await t.P(() => document.getElementById('grammar-stats').innerText))) bad.push(`${at}: hiányos statisztika: ${await text('#grammar-stats')}`);
          await look('Statisztika', 'statisztika', '#grammar-stats-card');
          await click(t, '#grammar-stats [onclick="practiceWeakEsForms()"]', 400);
          bad.push(same(await t.screen(), 'esquiz', `${at}: Gyakorlás ezekkel`));
          await click(t, '.kq-close', 300);
          bad.push(same(await t.screen(), 'stats', `${at}: a kör után`));
        } catch (e) { bad.push(`${at}: ${String(e.message).split('\n')[0]}`); } finally { await t.ctx.close(); }
      }));
      return done(bad, `${LOOKS.map(x => x.slice(0, 2).join('×')).join(', ')} px; ${texts} szöveg, a leggyengébb kontraszt ${min}`);
    });

    await check('gyakorlómodulok: mind a 139 feladat és minden ragozott alak választva és gépelve is kifér; a válasz után a magyarázat nem marad a Tovább gomb alatt', async () => {
      const bad = [];
      let n = 0;
      await Promise.all([[360, 640], [1280, 800]].map(async ([width, height]) => {
        const t = await open({ width, height, reducedMotion: 'reduce', serviceWorkers: 'block' });
        try {
          await t.goto();
          await t.page.goto(`${t.page.url().split('?')[0]}?spanyol=be`, { waitUntil: 'load' });
          await t.ready();
          await t.P(() => window.setMode('spanish'));
          if (!await t.until(async () => (await import('./js/spanish/lessons.js')).courseState() === 'ready')) { bad.push(`${width}: nincs meg a nyelvtan`); return; }
          const r = await t.P(async () => {
            const [q, { spanishCourse }, { conjItems }] = await Promise.all(['practice', 'lessons', 'tasks'].map(m => import(`./js/spanish/${m}.js`)));
            const { tasks, verbs, points } = spanishCourse(), out = [];
            const ids = [...tasks.keys(), ...conjItems(verbs, () => true, true).map(x => x.id)];
            const root = document.getElementById('screen-es-quiz');
            const fits = what => {
              if (document.documentElement.scrollWidth > innerWidth) out.push(`${what}: vízszintesen kilóg`);
              for (const el of root.querySelectorAll('button, p, input, textarea, .kq-card')) if (el.checkVisibility() && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.push(`${what}: kilógó szöveg: ${el.className}`);
            };
            let count = 0;
            for (const id of ids) for (const input of ['choice', 'type']) {
              q.startSpanishRound({ mod: 'cloze', title: 'Próba', items: [q.itemOf(id)], input });
              const { mode, options } = q.esQuizState().cur;
              if (mode !== 'type' && input === 'type') continue; // ugyanaz a kérdés, mint az előbb
              count++;
              fits(`${id} ${mode}`);
              if (mode === 'choice') window.esQuizPick(options.length - 1); else window.esQuizDontKnow();
              fits(`${id} ${mode}, válasz után`);
              const bar = document.getElementById('esq-next'), fb = document.getElementById('esq-feedback');
              if (bar.hidden) continue; // a jó ragozott alak után magától jön a következő
              window.scrollTo(0, document.documentElement.scrollHeight);
              const last = Math.max(fb.getBoundingClientRect().bottom, document.querySelector('.kq-card').getBoundingClientRect().bottom), top = bar.getBoundingClientRect().top;
              if (last > top + 1) out.push(`${id} ${mode}: a magyarázat a Tovább alatt (${Math.round(last - top)} px)`);
            }
            window.quitEsQuiz();
            for (const p of points) {
              window.openEsGrammar(p.id);
              if (document.documentElement.scrollWidth > innerWidth) out.push(`${p.id}: a magyarázat kilóg`);
            }
            return { out, count };
          });
          n += r.count;
          if (r.out.length) bad.push(`${width}: ${r.out.length} hiba: ${r.out.slice(0, 5).join('; ')}`);
        } finally { await t.ctx.close(); }
      }));
      return done(bad, `360 és 1280 px, ${n} kérdés`);
    });

    await check('végigjátszás két eszközön, öt napon át: napi adag a telefonon, gyakorlás a gépen, ismétlés mindkettőn, végül a fordított kártya; a két eszköz és a felhő egyezik, a japán és angol tár betűre a régi', async () => {
      const cloud = createCloud(), bad = [], day = n => new Date(2026, 9, 5 + n, 10);
      const core = page => page.evaluate(async () => { const out = {}; for (const k of (await window.localforage.keys()).sort()) if (/^lexi_(words|stats|playlists)/.test(k)) out[k] = JSON.stringify(await window.localforage.getItem(k)); return JSON.stringify(out); });
      const coreDocs = () => JSON.stringify([...cloud.docs].filter(([k]) => !/_es_|spanish/.test(k)).sort(([a], [b]) => (a < b ? -1 : 1)));
      const words = page => page.evaluate(() => window.appData.spanish.words.filter(w => w.stats.introducedAt || w.stats.totalCorrect).map(w => ({ id: w.id, en: w.en, stats: w.stats })));
      const state = async page => JSON.stringify((await words(page)).map(w => [w.id, Object.entries(w.stats).filter(([, v]) => v !== null && v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, v && typeof v === 'object' ? Object.entries(v).sort() : v])]).sort());
      const has = (page, sel, text) => eventually(() => page.evaluate(([q, t]) => (document.querySelector(q)?.innerText || '').replace(/\s+/g, ' ').includes(t), [sel, text]));
      const tap = async (page, sel) => { const el = page.locator(sel).filter({ visible: true }).first(); await el.waitFor({ timeout: 10000 }); await el.click(); };
      const theme = (page, name) => page.evaluate(t => { if (document.documentElement.dataset.theme !== t) window.toggleTheme(); }, name);
      const shot = async (page, name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `03b6-${name}.png`) }); } };
      // Egy eszköz egy napja: megnyitás, a spanyol terület, a felhő állapota beérkezett
      const start = async (w, n, look) => {
        await w.ctx.clock.setSystemTime(day(n));
        const page = await w.tab();
        await page.setViewportSize({ width: look === 'light' ? 1280 : 360, height: look === 'light' ? 800 : 780 });
        await theme(page, look);
        await page.evaluate(() => { window.setMode('spanish'); window.showScreen('home'); });
        if (!await eventually(() => page.evaluate(() => window.appData.spanish.words.filter(x => x.hu).length === 144))) bad.push(`${n}. nap: nincs meg a tananyag`);
        await page.evaluate(() => window.LexiFirebase.forcePull());
        return page;
      };
      const finish = async page => { await page.evaluate(() => window.LexiFirebase.forcePush()); await page.close(); };
      // Egy gyakorló kör valódi válaszokkal, mind helyes
      const practise = async (page, ids, type, direction) => {
        await page.evaluate(([list, t, dir]) => {
          const es = window.appData.spanish;
          es.practice = null;
          es.direction = dir;
          Object.assign(es.practiceOptions, { type: t, count: 'all' });
          es.selectedIds = new Set(list);
          window.startPractice();
        }, [ids, type, direction]);
        for (let i = 0; i < ids.length; i++) {
          await page.waitForFunction(n => window.appData.spanish.practice?.currentIdx === n && document.getElementById('screen-practice').classList.contains('active'), i, { timeout: 15000 });
          const w = await page.evaluate(() => { const es = window.appData.spanish, x = es.words.find(y => y.id === es.practice.roundWords[es.practice.currentIdx]); return { en: x.en, hu: x.hu }; });
          const right = direction === 'en-hu' ? w.hu : w.en;
          if (type === 'hardcore') {
            await eventually(() => page.evaluate(() => document.activeElement?.id === 'hardcore-input'));
            await page.keyboard.type(right.split(',')[0]);
            await page.keyboard.press('Enter');
          } else await page.locator('.opt-btn').filter({ hasText: new RegExp(`^\\s*${right.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).click();
        }
        await page.waitForFunction(() => document.getElementById('screen-round-end').classList.contains('active'), null, { timeout: 15000 });
      };
      // Az esedékes kártyák gépelve, Jó értékeléssel; a kártyák felirata
      const reviewAll = async page => {
        const seen = [];
        await page.evaluate(() => { window.appData.spanish.globalStats.reviewStyle = 'type'; window.showScreen('home'); });
        await tap(page, '#home-actions .cta-learn');
        for (let i = 0; i < 10 && await page.evaluate(() => !!document.getElementById('review-input')); i++) {
          const c = await page.evaluate(() => { const es = window.appData.spanish, key = es.practice.queue[0], rev = key.startsWith('r:'), x = es.words.find(y => y.id === key.replace(/^r:/, '')); return { rev, en: x.en, hu: x.hu, keys: document.querySelectorAll('.es-key').length }; });
          if (c.keys !== (c.rev ? 7 : 0)) bad.push(`${c.en}: ${c.keys} ékezetgomb`);
          await page.locator('#review-input').click();
          await page.keyboard.type(c.rev ? c.en : c.hu.split(',')[0]);
          if (!i && c.rev) await shot(page, 'spanyol-forditott-kartya');
          await page.keyboard.press('Enter');
          await tap(page, '.review-rate.is-three .rate-3');
          await page.waitForTimeout(400);
          seen.push(`${c.rev ? 'fordított ' : ''}${c.en}`);
        }
        return seen.sort().join(', ');
      };

      await world(phone => world(async desk => {
        // 0. nap, telefon: a teljes napi adag (12 szó, 5 + 5 + 2) valódi koppintásokkal
        let page = await start(phone, 0, 'dark');
        const corePhone = await core(page), docs0 = coreDocs();
        for (let round = 0; round < 3; round++) {
          await page.evaluate(() => window.showScreen('home'));
          await tap(page, '#home-actions .cta-learn');
          while (await page.evaluate(() => !!document.getElementById('learn-card'))) { await tap(page, '#learn-card'); await tap(page, '.swipe-btn-yes'); await page.waitForTimeout(350); }
        }
        await page.evaluate(() => window.showScreen('home'));
        if (!await has(page, '#screen-home', '12 / 12 új szó')) bad.push(`a napi cél: ${await page.evaluate(() => document.getElementById('screen-home').innerText.replace(/\s+/g, ' ').slice(0, 200))}`);
        await shot(page, 'spanyol-napi-adag-kesz');
        const first = (await words(page)).map(w => w.id);
        bad.push(same(first.length, 12, 'elkezdett szavak a telefonon'));
        await finish(page);

        // Ugyanaznap a gépen: megérkezett, és négy típussal öt jó válasz után három szó megtanult
        page = await start(desk, 0, 'light');
        const coreDesk = await core(page);
        if (!await eventually(async () => (await words(page)).length === 12)) bad.push(`a gépen ${(await words(page)).length} elkezdett szó`);
        // A gracias az 1., a másik kettő a 2. leckéből való: a gyakorlás ezeket is elkezdi
        const three = await page.evaluate(() => window.appData.spanish.words.filter(w => ['gracias', 'el país', 'Hungría'].includes(w.en)).map(w => w.id));
        for (const [type, dir] of [['classic', 'en-hu'], ['classic', 'hu-en'], ['hardcore', 'hu-en'], ['listening', 'en-hu'], ['hardcore', 'en-hu']]) await practise(page, three, type, dir);
        if (!await has(page, '#screen-round-end', '3 új megtanult szó')) bad.push('a kör vége nem írja ki a három megtanult szót');
        await shot(page, 'spanyol-kor-vege');
        await finish(page);

        // 3. nap, telefon: a három szó esedékes; a Jó után a közük legalább hét nap
        page = await start(phone, 3, 'dark');
        bad.push(same(await reviewAll(page), 'Hungría, el país, gracias', '3. nap, ismétlés a telefonon'));
        await finish(page);

        // 4. nap, gép: elkészülnek a fordított kártyák, de ma még nem jönnek; 5. nap: jönnek
        page = await start(desk, 4, 'light');
        await page.evaluate(() => window.seedSrsAll('spanish'));
        bad.push(same((await words(page)).filter(w => w.stats.srsRev).map(w => `${w.en} ${w.stats.srsRev.due}`).sort().join(', '), 'Hungría 2026-10-10, el país 2026-10-10, gracias 2026-10-10', 'a fordított kártyák'));
        await finish(page);
        page = await start(desk, 5, 'light');
        bad.push(same(await reviewAll(page), 'fordított Hungría, fordított el país, fordított gracias', '5. nap, ismétlés a gépen'));
        await finish(page);

        // A két eszköz ugyanazt mutatja, mint a felhő; a japán és angol tár és dokumentumok betűre a régiek
        const pages = [await start(phone, 5, 'dark'), await start(desk, 5, 'light')], states = [];
        for (const x of pages) states.push(await state(x));
        bad.push(same(states[0] === states[1], true, 'a két eszköz szavai egyeznek'));
        for (const x of pages) {
          bad.push(same((await words(x)).length, 14, 'elkezdett szavak a végén'));
          const stats = await x.evaluate(() => { const gs = window.appData.spanish.globalStats; return { days: Object.keys(gs.studyDays).sort().join(), r: Object.values(gs.daily).reduce((n, d) => n + (d.r || 0), 0), a: Object.values(gs.daily).reduce((n, d) => n + d.a, 0) }; });
          bad.push(same(JSON.stringify(stats), JSON.stringify({ days: '2026-10-05,2026-10-08,2026-10-10', r: 6, a: 15 }), 'a napok, az ismétlések és a gyakorló válaszok'));
        }
        await shot(pages[0], 'spanyol-otodik-nap-telefon');
        await pages[1].evaluate(() => window.showScreen('stats'));
        await pages[1].waitForTimeout(500);
        await shot(pages[1], 'spanyol-otodik-nap-statisztika');
        bad.push(same(await core(pages[0]) === corePhone, true, 'a telefon japán és angol tára változatlan'), same(await core(pages[1]) === coreDesk, true, 'a gép japán és angol tára változatlan'), same(coreDocs() === docs0, true, 'a japán és angol dokumentumok változatlanok'));
      }, { cloud, ...BE }), { cloud, ...BE });
      return done(bad, '12 szó a napi adagból és 2 a gyakorlásból, 3 megtanult szó, 6 ismétlés, ebből 3 fordított');
    });

    await check('gyakorlómodulok két eszközön: külön végzett körök jó és rossz válaszai összeadódnak, a statisztika mindkettőn ugyanaz, a félbehagyott kör az eszközén marad, kapcsolat nélküli kör is feltöltődik; a szavak, a japán és az angol változatlan', async () => {
      const cloud = createCloud(), bad = [];
      const core = page => page.evaluate(async () => { const out = {}; for (const k of (await window.localforage.keys()).sort()) if (/^lexi_(words|stats|playlists)/.test(k)) out[k] = JSON.stringify(await window.localforage.getItem(k)); return JSON.stringify(out); });
      const coreDocs = () => JSON.stringify([...cloud.docs].filter(([k]) => !/_es_|spanish/.test(k)).sort(([a], [b]) => (a < b ? -1 : 1)));
      const start = async w => {
        const page = await w.tab();
        await page.evaluate(() => { window.setMode('spanish'); window.showScreen('home'); });
        if (!await eventually(() => page.evaluate(async () => (await import('./js/spanish/lessons.js')).courseState() === 'ready'))) bad.push('nincs meg a nyelvtan');
        await page.evaluate(() => window.LexiFirebase.forcePull());
        return page;
      };
      // Egy kör a megadott kérdésekkel, választva; right: melyik válasz legyen jó
      const play = (page, mod, ids, right, end = true) => page.evaluate(async ([m, list, ok, finish]) => {
        const [q, { conjugate }] = await Promise.all([import('./js/spanish/practice.js'), import('./js/spanish/conjugate.js')]);
        q.startSpanishRound({ mod: m, title: 'Próba', items: list.map(q.itemOf), input: 'choice' });
        for (const good of ok) {
          const { item, options } = q.esQuizState().cur, a = item.task ? item.task.a[0] : conjugate(item.verb, item.tense, item.person).form;
          window.esQuizPick(options.findIndex(o => (o === a) === good));
          window.esQuizNext();
        }
        if (finish) window.esQuizDone(); else window.quitEsQuiz();
      }, [mod, ids, right, end]);
      const progress = page => page.evaluate(() => { const gs = window.appData.spanish.globalStats; return JSON.stringify(['conj', 'grammar', 'tasks'].map(k => Object.entries(gs[k]?.items || {}).map(([id, s]) => `${id} ${s.c}/${s.w} ${s.s}`).sort()).concat(Object.values(gs.daily || {}).map(d => `${d.a} válasz, ${d.c} jó`))); });
      const card = page => page.evaluate(() => { window.showScreen('stats'); return document.getElementById('grammar-stats').innerText.replace(/\s+/g, ' '); });
      await world(phone => world(async desk => {
        const [p, d] = [await start(phone), await start(desk)];
        // A kiindulás: a két eszköz első közös köre lezajlott, a japán és az angol adat már nem mozog
        for (const page of [d, p]) await page.evaluate(() => window.LexiFirebase.forcePull());
        const all = async () => [await core(p), await core(d), coreDocs()];
        let before = await all();
        if (!await eventually(async () => { await p.waitForTimeout(900); const now = await all(), still = now.join() === before.join(); before = now; return still; })) bad.push('a kiindulás nem nyugodott meg');
        const wordsOf = page => page.evaluate(() => JSON.stringify(window.appData.spanish.words)), words = [await wordsOf(p), await wordsOf(d)];
        await play(p, 'conj', ['ser|pres|1s', 'ser|pres|2s'], [true, false]);
        await play(p, 'grammar', ['es001-06', 'es001-07', 'es001-01'], [false, true], false); // félbehagyva
        await p.evaluate(() => window.LexiFirebase.forcePush());
        // A gépen közben, a telefon válaszai nélkül
        await play(d, 'conj', ['ser|pres|1s', 'ser|pres|3s'], [true, true]);
        await play(d, 'cloze', ['es001-06'], [true]);
        for (const page of [d, p, d, p]) { await page.evaluate(() => window.LexiFirebase.forcePull()); await page.evaluate(() => window.LexiFirebase.forcePush()); }
        const want = JSON.stringify([['ser|pres|1s 2/0 1', 'ser|pres|2s 0/1 0', 'ser|pres|3s 1/0 1'], ['nevmas 1/0 1', 'ser 1/1 0'], ['es001-06 1/1 0', 'es001-07 1/0 1'], '7 válasz, 5 jó']);
        if (!await eventually(async () => await progress(p) === want && await progress(d) === want)) bad.push(`telefon: ${await progress(p)}; gép: ${await progress(d)}`);
        const cards = [await card(p), await card(d)];
        bad.push(same(cards[0] === cards[1] && /Leggyengébb/.test(cards[0]), true, `a statisztika egyezik: ${cards.join(' | ')}`));
        const paused = page => page.evaluate(() => { window.openEsModule('grammar'); return document.querySelector('#em-body .rr-resume')?.innerText.replace(/\s+/g, ' ').match(/\d+ \/ \d+/)?.[0] || 'nincs'; });
        bad.push(same(`${await paused(p)}, ${await paused(d)}`, '2 / 3, nincs', 'félbehagyott kör a telefonon és a gépen'));
        // Kapcsolat nélkül a telefonon, aztán vissza
        await phone.net(false);
        await play(p, 'conj', ['ser|pres|2s'], [true]);
        await phone.net(true);
        await p.evaluate(() => window.LexiFirebase.forcePush());
        await d.evaluate(() => window.LexiFirebase.forcePull());
        if (!await eventually(async () => (await progress(d)).includes('ser|pres|2s 1/1 1'))) bad.push(`kapcsolat nélküli kör: ${await progress(d)}`);
        const after = await all();
        ['a telefon japán és angol tára', 'a gép japán és angol tára', 'a japán és angol dokumentumok'].forEach((name, i) => {
          let k = 0;
          while (k < after[i].length && after[i][k] === before[i][k]) k++;
          if (after[i] !== before[i]) bad.push(`${name} változott: ${before[i].slice(Math.max(0, k - 60), k + 40)} → ${after[i].slice(Math.max(0, k - 60), k + 40)}`);
        });
        bad.push(same([await wordsOf(p), await wordsOf(d)].join() === words.join(), true, 'a spanyol szavak változatlanok'));
      }, { cloud, ...BE }), { cloud, ...BE });
      return done(bad, '8 válasz két eszközről, egyszer számolva');
    });

    await check('két fiók egy eszközön: a spanyol haladás is külön él, helyben és a felhőben; spanyol nélküli fióknak nincs spanyol dokumentuma', async () => {
      const cloud = createCloud();
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        bad.push(await rate(page, s.ids[0]));
        await eventually(() => inCloud(cloud, s, 0, 'proba'));
        bad.push(same(docsOf(cloud, 'proba'), 0, 'spanyol dokumentum haladás nélkül'));
        await learn(page, 'la mesa', 3);
        if (!await eventually(() => above(cloud) === 'la mesa 3; ma 3')) bad.push(`az első fiók felhője: ${above(cloud)}`);
        await signOut(page);
        bad.push(same(await spanish(page), NONE, 'kijelentkezve'));
        await signIn(page, B);
        bad.push(same(await spanish(page), NONE, 'a második fiók első belépése'));
        await seed(page);
        bad.push(await rate(page, s.ids[1]));
        await eventually(() => inCloud(cloud, s, 1, 'masik'));
        bad.push(same(docsOf(cloud, 'masik'), 0, 'a második fiók spanyol dokumentuma'));
        await learn(page, 'el libro', 2);
        if (!await eventually(() => above(cloud, 'masik') === 'el libro 2; ma 2')) bad.push(`a második fiók felhője: ${above(cloud, 'masik')}`);
        await signOut(page);
        await signIn(page, A);
        bad.push(same(await spanish(page), 'la mesa 3; ma 3', 'vissza az első fiókba'), expectRated(await look2(page, s), [0], 1, 'a japán haladás'));
        await page.waitForTimeout(3500);
        bad.push(same(above(cloud), 'la mesa 3; ma 3', 'az első fiók felhője a végén'), same(above(cloud, 'masik'), 'el libro 2; ma 2', 'a második fióké'));
        if (cloud.denied) bad.push(`${cloud.denied} kérés más fiók mappájába`);
        return done(bad, 'la mesa 3 és el libro 2, külön');
      }, { cloud, ...BE });
    });

    await check('vendégként szerzett spanyol haladás: igen válasz után egyszer adódik a fiókéhoz, ismételt szinkron, újratöltés és egy második eszköz után is; nem válasznál a vendégé marad', async () => {
      const cloud = createCloud(), want = 'el libro 1, la mesa 5; ma 6';
      return world(async w => {
        const page = await w.tab(), bad = [];
        await learn(page, 'la mesa', 3);
        await eventually(() => above(cloud) === 'la mesa 3; ma 3');
        await signOut(page);
        await learn(page, 'la mesa', 2);
        await learn(page, 'el libro', 1);
        await signIn(page, B, 'nem');
        bad.push(same(await spanish(page), NONE, 'nem válasz után a második fiók'));
        await signOut(page);
        bad.push(same(await spanish(page), 'el libro 1, la mesa 2; ma 3', 'a vendégé megmaradt'));
        await signIn(page, A, 'igen');
        bad.push(same(await spanish(page), want, 'összevonva'));
        await page.evaluate(async () => { for (let i = 0; i < 3; i++) await window.LexiFirebase.forcePull(); });
        await reopen(page, A);
        bad.push(same(await spanish(page), want, 'három szinkron és újratöltés után'));
        if (!await eventually(() => above(cloud) === want)) bad.push(`a felhőben: ${above(cloud)}`);
        await world(async w2 => {
          const second = await w2.tab();
          if (!await eventually(async () => await spanish(second) === want)) bad.push(`a második eszközön: ${await spanish(second)}`);
        }, { cloud, ...BE });
        // Ahol a spanyol rejtve van, ott nem töltődik le, és a felhőben sem változik
        await world(async w3 => {
          const hidden = await w3.tab();
          await hidden.waitForTimeout(3500);
          bad.push(same(await spanish(hidden), NONE, 'ahol rejtve van'), same(await keysOf(hidden), '', 'ahol rejtve van, a kulcsok'));
        }, { cloud });
        bad.push(same(above(cloud), want, 'a felhőben a végén'));
        await signOut(page);
        bad.push(same(await spanish(page), NONE, 'összevonás után kijelentkezve'), same(docsOf(cloud, 'masik'), 0, 'a második fiók spanyol dokumentuma'));
        bad.push(same(await page.evaluate(async () => (await window.localforage.keys()).filter(k => k.startsWith('lexi_es_') && k.endsWith('@guest')).join()), '', 'a vendég spanyol tára'));
        return done(bad, want);
      }, { cloud, ...BE });
    });

    for (const [name, broken, quick] of [['a spanyol statisztika mentése', 'put lexi_es_stats', ''], ['a spanyol szavak mentése', 'put lexi_es_words', '1'], ['a vendég spanyol tárának törlése', 'delete lexi_es_words@guest', '']]) await check(`félbeszakadt átvétel (${name} nem sikerül${quick ? ', gyorsmentéssel' : ''}): megismételve minden egyszer adódik hozzá, a japán is`, async () => {
      const cloud = createCloud();
      return world(async w => {
        await breakable(w.ctx);
        const page = await w.tab(), s = await seed(page), bad = [], want = 'el libro 1, la mesa 5; ma 6';
        bad.push(await rateAll(page, s, [0, 1, 2]));
        await learn(page, 'la mesa', 3);
        await eventually(() => above(cloud) === 'la mesa 3; ma 3' && cloud.stats('japanese')?.daily?.[s.today]?.r === 3);
        await signOut(page);
        await seedGuest(page);
        bad.push(await rateAll(page, s, [2, 3]));
        await learn(page, 'la mesa', 2);
        await learn(page, 'el libro', 1);
        cloud.dbOffline = true;
        await page.evaluate(([k, q]) => { localStorage.setItem('proba_hiba', k); if (q) localStorage.setItem('proba_gyors', q); }, [broken, quick]);
        await signIn(page, A, 'igen');
        if (!await pending(page)) bad.push('az átvétel nem szakadt félbe');
        await page.evaluate(() => localStorage.setItem('proba_vege', '1'));
        await reopen(page, A);
        cloud.dbOffline = false;
        await reopen(page, A);
        bad.push(same(await spanish(page), want, 'megismételve'), same(await numbers(page, s), '5 / 8 / 5', 'a japán napi számai'), same(await hits(page, s), SUM, 'a japán találatok'));
        if (await pending(page)) bad.push('az átvétel nem fejeződött be');
        if (!await eventually(() => above(cloud) === want)) bad.push(`a felhőben: ${above(cloud)}`);
        await signOut(page);
        bad.push(same(await spanish(page), NONE, 'utána kijelentkezve'));
        return done(bad, want);
      }, { cloud, ...BE });
    });

    await check('offline: a spanyol haladás bezárás és hálózat nélküli újranyitás után is megvan, a hálózat visszatérésekor felmegy', async () => {
      const cloud = createCloud();
      return world(async w => {
        let page = await w.tab();
        const bad = [];
        if (!await eventually(() => page.evaluate(() => !!navigator.serviceWorker.controller), 30000)) bad.push('nincs service worker');
        await page.waitForTimeout(1500);
        const stored = () => page.evaluate(async () => { const all = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) if (/\/es\/[\w-]+\.json/.test(r.url)) all.push(r.url.split('/es/')[1].split('?')[0]); return all.join(); });
        bad.push(same(await stored(), '', 'a megnyitás előtt letöltve'));
        // Az első megnyitás tölti le; utána kapcsolat nélkül is megvan
        await page.evaluate(() => window.setMode('spanish'));
        if (!await eventually(stored)) bad.push('a tananyag nem került a gyorsítótárba');
        await page.evaluate(() => window.setMode('japanese'));
        await w.net(false);
        await learn(page, 'la mesa', 4);
        await page.close();
        page = await w.tab();
        bad.push(same(await spanish(page), 'la mesa 4; ma 4', 'offline újranyitva'), same(docsOf(cloud, 'proba'), 0, 'offline a felhőben'));
        await page.evaluate(() => { window.setMode('spanish'); window.showScreen('home'); });
        if (!await eventually(() => page.evaluate(() => /Új szavak tanulása[\s\S]*Spanyol 1\. lecke/.test(document.getElementById('screen-home').innerText)))) bad.push('offline nem indítható a napi adag');
        await page.evaluate(() => window.startLearnSession());
        bad.push(same(await page.evaluate(() => document.querySelector('.learn-front .learn-word')?.textContent), 'hola', 'az első kártya offline'));
        await page.evaluate(() => window.setMode('japanese'));
        await w.net(true);
        await page.reload({ waitUntil: 'load' });
        await page.waitForTimeout(1500);
        if (!await eventually(() => above(cloud) === 'la mesa 4; ma 4')) bad.push(`a felhőben: ${above(cloud)}`);
        return done(bad, 'la mesa 4');
      }, { cloud, sw: true, ...BE });
    });

    await check('visszaállító lap: a mentésben a spanyol is benne van és visszajön; egy spanyol nélküli mentés a spanyol haladást nem bántja; haladás nélkül a lap nem említi', async () => {
      return world(async w => {
        const page = await w.tab(), s = await seed(page), bad = [];
        const url = page.url().split('?')[0].replace('index.html', 'recover.html');
        const recover = async () => { const p = await w.ctx.newPage(); p.on('pageerror', e => note('kivétel', e.message)); p.on('dialog', d => d.accept().catch(() => {})); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(700); return p; };
        const save = async p => { const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#export-btn').click()]); return readFileSync(await d.path(), 'utf8'); };
        // A lap a siker után magától visszamegy az appba, ezért minden visszatöltés új lapon történik
        const load = async (text, langs) => {
          const p = await recover();
          await p.setInputFiles('#file-import', { name: 'mentes.json', mimeType: 'application/json', buffer: Buffer.from(text) });
          const log = p.locator('#log');
          if (!await log.filter({ hasText: 'Visszaállítás sikeres' }).waitFor({ timeout: 10000 }).then(() => true, () => false)) bad.push('a visszatöltés nem sikerült');
          else if (!(await log.innerText()).includes(`A fájlban lévő haladás: ${langs}.`)) bad.push(`a lap nem ezeket a nyelveket írja ki: ${langs}`);
          await p.close();
        };
        let r = await recover();
        if (/spanyol/i.test(await r.locator('body').innerText())) bad.push('haladás nélkül is említi a spanyolt');
        const plain = await save(r);
        if (/lexi_es_(words|stats|playlists)/.test(plain)) bad.push('haladás nélkül is van spanyol haladás-kulcs a fájlban');
        await r.close();
        await learn(page, 'la mesa', 3);
        r = await recover();
        const full = await save(r);
        bad.push(same(summary((JSON.parse(full).lexi_es_words?.spanish || []).filter(x => x.stats.totalCorrect), JSON.parse(full).lexi_es_stats?.spanish?.globalStats), 'la mesa 3; ma 3', 'a mentésben'));
        await r.close();
        await learn(page, 'la mesa', 4);
        await page.close();
        await load(plain, 'angol, japán');
        let p2 = await w.tab();
        bad.push(same(await spanish(p2), 'la mesa 7; ma 7', 'a régi, spanyol nélküli mentés után'));
        await p2.close();
        await load(full, 'angol, japán, spanyol');
        p2 = await w.tab();
        bad.push(same(await spanish(p2), 'la mesa 3; ma 3', 'a teljes mentés után'));
        const japanese = await p2.evaluate(ids => ids.map(id => window.appData.japanese.words.find(x => x.id === id).stats.totalCorrect).join(), s.ids);
        bad.push(same(japanese, '6,6,6,6', 'a japán haladás'));
        if (!(await keysOf(p2)).includes('lexi_es_words')) bad.push('a spanyol nem a saját kulcsában van');
        return done(bad, 'la mesa 3 → 7 → 3');
      }, BE);
    });
  }

  /* ── 3b7. Fordított kártyák két eszközön (HB-01) ───────── */
  if (section('reverse', '3b7. Fordított kártyák két eszközön: két napig kapcsolat nélküli eszköz, napi keret (HB-01)')) {
    // Két valódi böngészőprofil, négy nap. A gép az első szinkron után kapcsolat nélkül marad, és más szavakat ismétel;
    // a telefon közben valódi koppintásokkal értékeli a maga fordított kártyáit. A 3. napon a gép visszatér.
    const twoDevices = (name, lang, perDay, query = '') => check(`${name}: a két napig kapcsolat nélküli gép visszatérése után a telefonon értékelt kártyák sértetlenek, naponta ${perDay} új kártya marad a két eszközön együtt, a gépen tanultak átérnek`, async () => {
      const cloud = createCloud(), bad = [], day = n => new Date(2026, 9, 5 + n, 10), key = n => `2026-10-0${5 + n}`, opts = { cloud, query };
      const open = async (w, n) => {
        await w.ctx.clock.setSystemTime(day(n));
        const page = await w.tab();
        await page.evaluate(l => { window.setMode(l); window.showScreen('home'); }, lang);
        if (!await eventually(() => page.evaluate(l => window.appData[l].words.filter(x => x.hu).length > 60, lang))) bad.push(`${n}. nap: nincsenek szavak`);
        return page;
      };
      const settle = async page => { await page.evaluate(() => window.LexiFirebase.forcePull()); await page.evaluate(() => window.LexiFirebase.forcePush()); };
      // Rendezett kulcsokkal, hogy a két oldal betűre összevethető legyen
      const read = (page, disk = false) => page.evaluate(async ([l, fromDisk]) => {
        const sorted = v => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== null && v[k] !== undefined).map(k => [k, sorted(v[k])])) : v);
        const words = fromDisk ? (await window.localforage.getItem(l === 'spanish' ? 'lexi_es_words' : 'lexi_words'))[l] : window.appData[l].words;
        const out = { rev: {}, rest: {} };
        words.filter(w => w.stats.srs).forEach(w => { const { srsRev, ...rest } = w.stats; if (srsRev) out.rev[w.id] = JSON.stringify(sorted(srsRev)); out.rest[w.id] = JSON.stringify(sorted(rest)); });
        return JSON.parse(JSON.stringify(sorted(out)));
      }, [lang, disk]);
      const perDays = rev => JSON.stringify(Object.values(rev).map(c => JSON.parse(c)).reduce((m, c) => { const d = (c.reps ? c.from : c.last) || 'ismeretlen nap'; m[d] = (m[d] || 0) + 1; return m; }, {}), ['ismeretlen nap', key(0), key(1), key(2), key(3)]);
      const reviewAll = async page => {
        await page.evaluate(() => window.showScreen('home'));
        await page.locator('#home-actions .cta-learn').filter({ visible: true }).first().click();
        let n = 0;
        while (n < 30 && await page.evaluate(() => !!document.getElementById('review-card'))) {
          await page.locator('.review-reveal').filter({ visible: true }).first().click();
          await page.locator('.rate-btn.rate-3').filter({ visible: true }).first().click();
          await page.waitForTimeout(400);
          n++;
        }
        return n;
      };

      await world(phone => world(async desk => {
        // 0. nap: hatvan stabil szó, fordított kártya még nincs; mindkét eszközön ez a kiindulás
        let p = await open(phone, 0);
        await p.evaluate(async ([l, today]) => {
          const d = window.appData[l];
          d.words.slice(0, 60).forEach((w, i) => { w.stats = { streak: 6, totalCorrect: 8, totalWrong: 1, lastAttempt: 1790000000000, learnedAt: '2026-08-01', srs: { due: '2027-06-01', s: 200 - i, d: 5, last: '2026-09-20', reps: 4, lapses: 0 } }; });
          Object.assign(d.globalStats, { reviewStyle: 'self', reverseSeeded: { day: today, n: 99 }, daily: { '2026-10-04': { a: 12, c: 10, k: 0, g: 0, s: 300, r: 8, rp: 7 } }, studyDays: { '2026-10-04': true } });
          await Promise.all([window.saveWords(), window.saveStats()]);
        }, [lang, key(0)]);
        await settle(p);
        await p.close();
        let d = await open(desk, 0);
        await settle(d);
        bad.push(same(Object.keys((await read(d)).rest).length, 60, 'a gépre átért szavak'));
        // A gép innen két napig nem éri el a felhőt. Ma még egy napi adagnyi más szót ismétel, ezek lesznek a legstabilabbak: holnap ezeknek ad
        // fordított kártyát (eltérő adag), a visszatéréskor pedig azoknak, amelyeket a telefon tegnap már értékelt (ütközés)
        cloud.away.add(desk.ctx);
        await d.evaluate(async ([l, today, at, n]) => {
          window.appData[l].words.slice(30, 30 + n).forEach((w, i) => { Object.assign(w.stats, { totalCorrect: 9, streak: 7, lastAttempt: at, srs: { due: '2027-05-01', s: 400 - i, d: 5, last: today, reps: 5, lapses: 0 } }); });
          await Promise.all([window.saveWords(), window.saveStats()]);
        }, [lang, key(0), day(0).getTime(), perDay]);
        await d.close();

        // 1. nap: mindkettő kioszt, a telefon feltölt; 2–3. nap: a telefon értékeli az esedékeseket, a gép ki van kapcsolva
        let done = {};
        for (const n of [1, 2, 3]) {
          p = await open(phone, n);
          if (n > 1) bad.push(same(await reviewAll(p), perDay, `${n}. nap: a telefonon értékelt kártyák`));
          await settle(p);
          done = Object.fromEntries(Object.entries((await read(p)).rev).filter(([, c]) => JSON.parse(c).reps));
          await p.close();
          if (n > 1) continue;
          d = await open(desk, n);
          bad.push(same(Object.keys((await read(d)).rev).length, perDay, '1. nap: a gép saját kártyái'));
          await d.close();
        }
        bad.push(same(Object.keys(done).length, 2 * perDay, 'a telefonon értékelt kártyák száma'));

        // 3. nap: a gép visszatér. Megnyitáskor még a felhő nélkül kiosztja a mait is, utána jön a szinkron
        cloud.away.delete(desk.ctx);
        d = await open(desk, 3);
        await settle(d);
        p = await open(phone, 3);
        for (const x of [p, d, p]) await settle(x);
        const [mem, disk, other] = [await read(d), await read(d, true), await read(p)];
        const lost = Object.entries(done).filter(([id, c]) => mem.rev[id] !== c);
        if (lost.length) bad.push(`${lost.length} értékelt kártya változott, pl. ${lost[0][1]} → ${mem.rev[lost[0][0]]}`);
        bad.push(same(perDays(mem.rev), JSON.stringify({ [key(1)]: perDay, [key(2)]: perDay, [key(3)]: perDay }), 'naponta kiosztott kártyák'));
        bad.push(same(JSON.stringify(disk) === JSON.stringify(mem), true, 'a gép tára és az app egyezik'), same(JSON.stringify(other) === JSON.stringify(mem), true, 'a két eszköz egyezik'));
        const inCloudNow = Object.keys(mem.rest).filter(id => { const s = cloud.word(lang, id)?.stats; return s && !!s.srsRev === !!mem.rev[id] && (!s.srsRev || (s.srsRev.reps === JSON.parse(mem.rev[id]).reps && s.srsRev.last === JSON.parse(mem.rev[id]).last)); }).length;
        bad.push(same(inCloudNow, 60, 'a felhőben ugyanaz'));
        // Ami a gépen kapcsolat nélkül történt, megvan; a többi szó és a napló a régi
        const rest = Object.values(mem.rest).map(x => JSON.parse(x));
        bad.push(same([rest.filter(x => x.srs.last === key(0) && x.srs.reps === 5 && x.totalCorrect === 9 && x.totalWrong === 1).length, rest.filter(x => x.srs.last === '2026-09-20' && x.srs.reps === 4 && x.totalCorrect === 8).length].join(), `${perDay},${60 - perDay}`, 'a gépen ismételt és az érintetlen szavak'));
        const log = await d.evaluate(l => { const gs = window.appData[l].globalStats; return [gs.daily['2026-10-04'].a, Object.values(gs.daily).reduce((n, x) => n + (x.r || 0), 0), Object.keys(gs.studyDays).sort().join(' ')].join(); }, lang);
        bad.push(same(log, `12,${8 + 2 * perDay},2026-10-04 ${key(2)} ${key(3)}`, 'a napi napló'));
      }, opts), opts);
      return done(bad, `${2 * perDay} értékelt kártya sértetlen, naponta ${perDay} új`);
    });
    await twoDevices('japán', 'japanese', 5);
    await twoDevices('angol', 'english', 5);
    await twoDevices('spanyol', 'spanish', 8, '?spanyol=be');
  }

  /* ── 3b8. Napi feladatok két eszközön (HB-03) ──────────── */
  if (section('quests', '3b8. Napi feladatok két egyszerre nyitott eszközön: eltérő téma, nincs vég nélküli felülírás (HB-03)')) {
    await check('azonos típusú, eltérő témájú napi feladatok angolul és japánul: a szinkron nyugalomba jut, a két eszköz és a felhő ugyanazt mutatja, és egy új haladás is átér', async () => {
      const cloud = createCloud(), bad = [], at = new Date(2026, 9, 5, 10), LANGS = ['english', 'japanese'];
      // Mindkét eszköz a szinkron előtt sorsolt; a kör kezdete (windowStart) is eltér
      const put = (page, tag, theme, start) => page.evaluate(async ([langs, t, n, ms]) => {
        const d = new Date(), date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        langs.forEach(l => {
          window.appData[l].dailyQuests = { date, list: [
            { id: 'q0', type: 'TagMaster', target: 10, progress: n, completed: false, label: `Tematikus nap: „${t}”`, params: { tag: t } },
            { id: 'q1', type: 'Speed5in30', target: 5, progress: 1, completed: false, label: '5 helyes válasz 30 mp alatt', params: { windowStart: ms } },
            { id: 'q2', type: 'PerfectRound', target: 1, progress: 0, completed: false, label: 'Csinálj egy hibátlan kört', params: {} }] };
        });
        await window.saveStats();
      }, [LANGS, tag, theme, start]);
      const shown = page => page.evaluate(langs => langs.map(l => { window.setMode(l); window.showScreen('home'); return document.getElementById('daily-quests-container').innerText.replace(/\s+/g, ' ').trim(); }).join(' | '), LANGS);
      const held = page => page.evaluate(langs => JSON.stringify(langs.map(l => window.appData[l].dailyQuests.list.map(q => [q.label, q.progress, q.params.windowStart || 0]))), LANGS);
      const inCloud = () => JSON.stringify(LANGS.map(l => cloud.of('proba').find(x => x.lang === l && x.kind === 'meta')?.stats.dailyQuests.list.map(q => [q.label, q.progress, q.params.windowStart || 0])));
      // A feltöltések száma másfél másodpercenként, amíg két egymás utáni szakasz csendes nem lesz (legfeljebb 12 másodperc)
      const quiet = async (page, what) => {
        const out = [];
        while (out.length < 8 && !(out.length > 1 && !out.at(-1) && !out.at(-2))) { const n = cloud.commits; await page.waitForTimeout(1500); out.push(cloud.commits - n); }
        if (out.at(-1) || out.at(-2)) bad.push(`${what}: a két eszköz folyamatosan ír a felhőbe, másfél másodpercenként ${out.join(', ')}`);
      };
      let writes = 0;
      await world(phone => world(async desk => {
        for (const w of [phone, desk]) await w.ctx.clock.setSystemTime(at);
        cloud.dbOffline = true; // a két eszköz még nem látja egymást
        const p = await phone.tab(), d = await desk.tab();
        await put(p, 'étel', 2, at.getTime() - 9000);
        await put(d, 'utazás', 2, at.getTime() - 2000);
        cloud.dbOffline = false;
        for (const x of [p, d]) await x.evaluate(() => window.dispatchEvent(new Event('online')));
        if (!await eventually(() => cloud.commits > 0)) bad.push('semmi nem ért a felhőbe');
        await quiet(p, 'az első szinkron után');
        writes = cloud.commits;
        const [a, b] = [await held(p), await held(d)];
        bad.push(same(b, a, 'a gép és a telefon feladatai'), same(inCloud(), a, 'a felhő feladatai'), same(await shown(d), await shown(p), 'a Kezdőlap feladatkártyája'));
        if (!/„(étel|utazás)”/.test(await shown(p))) bad.push(`a Kezdőlapon: ${await shown(p)}`);
        // Új haladás a telefonon: a gépre magától átér, és utána megint csend van
        await p.evaluate(async langs => { langs.forEach(l => { window.appData[l].dailyQuests.list[0].progress = 5; }); await window.saveStats(); await window.LexiFirebase.forcePush(); }, LANGS);
        if (!await eventually(async () => await held(d) === await held(p))) bad.push(`az új haladás nem ért át: ${await held(d)}`);
        await quiet(p, 'az új haladás után');
        bad.push(same(JSON.parse(await held(d)).map(q => q[0][1]).join(), '5,5', 'a haladás a gépen'));
      }, { cloud }), { cloud });
      return done(bad, `${writes} feltöltés után csend`);
    });
  }

  /* ── 3b9. Fejlesztői belépés (LL-048) ──────────────── */
  if (section('dev', '3b9. Fejlesztői belépés: öt koppintás, jogosultság, elszigetelt központ (LL-048)')) {
    const shot = async (page, name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOTS, `03b9-${name}.png`) }); } };
    const ADMIN = '/admin/', pack = { name: 'lexilearn-kozpont-adat.json', mimeType: 'application/json', buffer: Buffer.from(buildPack(readData(), null)) };
    const toPanel = async page => { await page.locator('#account-btn').click(); for (let i = 0; i < 5; i++) await page.locator('#pf-version').click(); await page.locator('#dev-sheet.open').waitFor(); };
    const text = page => page.locator('#dev-text').innerText();
    const open = async page => { await page.locator('#dev-open').click(); await page.waitForFunction(() => !document.getElementById('dev-open').disabled || document.getElementById('dev-center').classList.contains('open')); };
    const frameOf = async page => { await page.locator('#dev-center.open iframe').waitFor(); const f = await (await page.locator('#dev-center iframe').elementHandle()).contentFrame(); await f.locator('#tartalom h1').waitFor(); return f; };
    const centerOpen = page => page.evaluate(() => [document.getElementById('dev-center').classList.contains('open'), document.querySelectorAll('#dev-center iframe').length].join());
    const learner = page => page.evaluate(async () => JSON.stringify([window.appData, await window.localforage.getItem('lexi_words')]).length + ':' + JSON.stringify(window.appData.japanese.words.slice(0, 40)));
    // A lekért központi fájlok, a böngésző összes keretéből
    const watch = ctx => { const seen = []; ctx.on('request', r => { const u = new URL(r.url()); if (u.pathname.startsWith(ADMIN)) seen.push(u.pathname); }); return seen; };

    await check('négy koppintás semmi, öt megnyitja; a diagnosztika kapcsolója működik; bejelentkezés nélkül és más fiókkal a központ zárva, a kódja sem töltődik le', async () => {
      const cloud = createCloud(), bad = [];
      cloud.docs.set('dev/registry', { rev: 1, data: { at: 'x', json: pack.buffer.toString() } });
      return world(async w => {
        const page = await w.tab(), seen = watch(w.ctx);
        await page.locator('#account-btn').click();
        for (let i = 0; i < 4; i++) await page.locator('#pf-version').click();
        if (await page.locator('#dev-sheet.open').count()) bad.push('négy koppintásra is megnyílt');
        await page.waitForTimeout(1600);
        await toPanel(page);
        await page.locator('#dev-diag').click();
        if (await page.locator('.vv-debug').count() !== 1) bad.push('a diagnosztika nem kapcsolt be');
        await shot(page, 'panel-diagnosztika');
        await page.locator('#dev-diag').click();
        if (await page.locator('.vv-debug').count()) bad.push('a diagnosztika nem kapcsolt ki');
        const denied = cloud.denied;
        await open(page);
        bad.push(same(await text(page), 'Ennek a fióknak nincs fejlesztői jogosultsága.', 'más fiók'), same(cloud.denied - denied, 1, 'elutasított kérések'), same(await centerOpen(page), 'false,0', 'a központ'));
        const small = await page.evaluate(() => [...document.querySelectorAll('#dev-sheet button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.id || b.className).join());
        bad.push(same(small, '', '44 px-nél alacsonyabb gombok'));
        await shot(page, 'panel-elutasitva');
        await page.keyboard.press('Escape');
        if (await page.locator('#dev-sheet.open').count()) bad.push('az Escape nem zárta be a panelt');
        await signOut(page);
        await toPanel(page);
        if (await page.locator('#dev-open').isVisible()) bad.push('kijelentkezve is van megnyitó gomb');
        await shot(page, 'panel-kijelentkezve');
        await page.locator('#dev-login').click();
        if (!await page.locator('#auth-login-block button').first().evaluate(b => b === document.activeElement)) bad.push('a gomb nem a bejelentkezéshez visz');
        bad.push(same(seen.join(), '', 'lekért központi fájlok'));
        return done(bad, 'egyetlen központi fájl sem töltődött le');
      }, { cloud });
    });

    await check('engedélyezett fiók: feltöltés, a központ elszigetelt keretben, oldalváltás, vissza gomb, Escape; a tanulói adat változatlan', async () => {
      const cloud = createCloud(), bad = [];
      cloud.devs.add('proba');
      return world(async w => {
        const page = await w.tab(), seen = watch(w.ctx);
        await seed(page);
        const users = () => [...cloud.docs].filter(([p]) => p.startsWith('users/')).map(([p, x]) => `${p}#${x.rev}`).join();
        await eventually(() => cloud.of('proba').length > 0);
        await page.evaluate(() => window.LexiFirebase.forcePush()); // a tanulói szinkron nyugalomban: innen semmi nem írhatja a felhőt
        await page.waitForTimeout(1500);
        const mine = users();
        const before = await learner(page);
        await toPanel(page);
        await open(page);
        bad.push(same(await text(page), 'A jogosultság rendben van, de még nincs feltöltött adat.', 'üres központ'));
        await shot(page, 'panel-ures');
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#dev-upload').click()]);
        await chooser.setFiles(pack);
        let f = await frameOf(page);
        bad.push(same(await f.locator('#tartalom h1').innerText(), 'Áttekintés', 'első oldal'), same(await f.locator('#menu a').count(), 7, 'menüpontok'), same(await f.locator('.brand').isVisible(), false, 'a keret saját fejléce'));
        // Frissítés a megnyitott központból: új keret, ugyanott
        const [again] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#dev-center .dev-bar .btn').click()]);
        await again.setFiles(pack);
        await eventually(() => cloud.docs.get('dev/registry')?.rev === 2);
        await page.waitForTimeout(500);
        f = await frameOf(page);
        // Az elszigetelés: a keret nem éri el az app ablakát és tárait
        const reach = await f.evaluate(async () => { const t = fn => { try { return String(fn()); } catch (e) { return e.name; } };
          return [t(() => window.parent.appData), t(() => window.localStorage.length), t(() => document.cookie), await new Promise(ok => { try { const r = indexedDB.open('LexiLearn'); r.onsuccess = () => ok('nyitva'); r.onerror = () => ok('SecurityError'); } catch (e) { ok(e.name); } })].join(); });
        bad.push(same(reach, 'SecurityError,SecurityError,SecurityError,SecurityError', 'amit a keret elér'));
        if (seen.some(p => /\/admin\/data/.test(p))) bad.push('a központ adatfájlja a hálózatról jött');
        const theme = () => f.evaluate(() => document.documentElement.dataset.theme);
        bad.push(same(await theme(), await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'téma'));
        await f.locator('#menu a', { hasText: 'Feladatok' }).click();
        await f.waitForFunction(() => document.querySelector('#tartalom h1')?.textContent === 'Feladatok');
        if (await f.locator('#tartalom details').count() < 20) bad.push('a feladatok nem látszanak');
        // A vissza gomb a központot zárja be, nem a benne lévő oldalt lépteti
        await page.goBack();
        await page.waitForTimeout(300);
        bad.push(same(await centerOpen(page), 'false,0', 'a vissza gomb után'), same(await page.evaluate(() => document.body.dataset.screen), 'profile', 'a képernyő a vissza gomb után'));
        await toPanel(page); await open(page); f = await frameOf(page);
        await f.locator('#menu a').first().focus();
        await page.keyboard.press('Escape');
        if (!await eventually(async () => await centerOpen(page) === 'false,0', 3000)) bad.push('a keretben nyomott Escape nem zárta be');
        // Kilógás, két témában, három szélességen, mind a hét oldalon
        for (const t of ['light', 'dark']) {
          await page.evaluate(x => { if (document.documentElement.getAttribute('data-theme') !== x) window.toggleTheme(); }, t);
          await toPanel(page); await open(page); f = await frameOf(page);
          bad.push(same(await theme(), t, 'a keret témája'));
          for (const [width, height] of [[360, 740], [393, 852], [1280, 800]]) {
            await page.setViewportSize({ width, height });
            for (const id of ['attekintes', 'roadmap', 'naplo', 'feladatok', 'kiadasok', 'statisztikak', 'technika']) {
              await f.evaluate(x => location.replace('#/' + x), id);
              await page.waitForTimeout(60);
              const over = await f.evaluate(() => document.documentElement.scrollWidth - innerWidth) + await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
              if (over > 0) bad.push(`${t}, ${width} px, ${id}: ${over} px kilóg`);
              if (SHOTS && ['attekintes', 'feladatok'].includes(id)) await shot(page, `kozpont-${t}-${width}-${id}`);
            }
          }
          await page.setViewportSize({ width: 393, height: 852 });
          await page.locator('#dev-center .area-back').click();
          await page.waitForTimeout(200);
        }
        await page.waitForTimeout(1500);
        bad.push(same(await learner(page) === before, true, 'a tanulói adat a gépen változatlan'), same(users().split(',').filter(x => !mine.split(',').includes(x)).join(), '', 'megváltozott tanulói dokumentumok a felhőben'));
        const stored = await page.evaluate(async () => JSON.stringify(await Promise.all((await window.localforage.keys()).map(k => window.localforage.getItem(k)))) + JSON.stringify({ ...localStorage }));
        if (stored.includes('lexilearn_kozpont_1') || stored.includes('LL-048')) bad.push('a központ adata a készülék tárában maradt');
        return done(bad, 'hét oldal, két téma, három szélesség');
      }, { cloud });
    });

    await check('a felhőből törölt dev/registry újraépítése: üres állapot, feltöltés, új megnyitás feltöltés nélkül; az azonosító az adatfájléval egyezik, a tanulói adat érintetlen', async () => {
      const cloud = createCloud(), bad = [], own = readData(), idOf = f => f.locator('#tartalom').innerText().then(t => /([0-9A-F]{4}-){3}[0-9A-F]{4}/.exec(t)?.[0]);
      const technika = async page => { const f = await frameOf(page); await f.evaluate(() => location.replace('#/technika')); await f.waitForFunction(() => document.querySelector('#tartalom h1')?.textContent === 'Technika'); return f; };
      cloud.devs.add('proba');
      cloud.docs.set('dev/registry', { rev: 1, data: { at: 'x', json: pack.buffer.toString() } });
      return world(async w => {
        const page = await w.tab();
        await seed(page);
        const users = () => [...cloud.docs].filter(([p]) => p !== 'dev/registry').map(([p, x]) => `${p}#${x.rev}`).sort().join();
        await eventually(() => cloud.of('proba').length > 0);
        await page.evaluate(() => window.LexiFirebase.forcePush());
        await page.waitForTimeout(1500);
        const restart = async () => {
          await page.reload({ waitUntil: 'load' });
          await page.waitForFunction(() => typeof window.startReviewSession === 'function' && !!window.LexiFirebase && !!document.body.dataset.screen, null, { timeout: 45000 });
          await page.waitForTimeout(1200);
        };
        await restart(); // az app az első újranyitáskor a próbaadatból a rekordját is kiszámolja és feltölti: ez még az alap része
        await page.evaluate(() => window.LexiFirebase.forcePush());
        await page.waitForTimeout(1500);
        const mine = users(), before = await learner(page);
        await toPanel(page); await open(page); await frameOf(page);
        await page.locator('#dev-center .area-back').click();
        cloud.docs.delete('dev/registry'); // a Console-ban kézzel törölve
        await toPanel(page); await open(page);
        bad.push(same(await text(page), 'A jogosultság rendben van, de még nincs feltöltött adat.', 'törlés után'), same(await centerOpen(page), 'false,0', 'törlés után a központ'));
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#dev-upload').click()]);
        await chooser.setFiles(pack);
        await frameOf(page);
        bad.push(same(cloud.docs.get('dev/registry')?.data.json === pack.buffer.toString(), true, 'a felhőben lévő adat az adatfájl'));
        // Új oldalbetöltés, feltöltés nélkül: amit most mutat, az csak a felhőből jöhet
        await restart();
        await toPanel(page); await open(page);
        const f = await technika(page);
        bad.push(same(await idOf(f), fingerprint(own), 'azonosító'), same((await f.locator('#tartalom').innerText()).includes(contents(own)), true, 'darabszámok'));
        await shot(page, 'ujraepitve');
        // Egy hiányos adatfájl azonosítója eltér: a hibás visszaállítás észrevehető
        const part = { ...own, worklog: own.worklog.slice(1) };
        cloud.docs.set('dev/registry', { rev: 9, data: { at: 'x', json: JSON.stringify({ ...JSON.parse(pack.buffer.toString()), data: part }) } });
        await page.locator('#dev-center .area-back').click();
        await toPanel(page); await open(page);
        if (await idOf(await technika(page)) === fingerprint(own)) bad.push('a hiányos másolat azonosítója is egyezik');
        await page.waitForTimeout(1500);
        bad.push(same(users(), mine, 'a többi dokumentum a felhőben'), same(await learner(page) === before, true, 'a tanulói adat a gépen változatlan'));
        return done(bad, `azonosító: ${fingerprint(own)}`);
      }, { cloud });
    });

    await check('fiókváltás, kijelentkezés és hálózat nélküli megnyitás: a központ bezárul, a másik fiók nem kap adatot', async () => {
      const cloud = createCloud(), bad = [];
      cloud.devs.add('proba');
      cloud.docs.set('dev/registry', { rev: 1, data: { at: 'x', json: pack.buffer.toString() } });
      return world(async w => {
        const page = await w.tab();
        await toPanel(page); await open(page); await frameOf(page);
        // Kijelentkezés egy másik ablakban: itt azonnal bezárul
        const other = await w.tab();
        await other.evaluate(() => localStorage.setItem('proba_auth', 'null'));
        if (!await eventually(async () => await centerOpen(page).catch(() => '') === 'false,0', 8000)) bad.push('a kijelentkezés után nyitva maradt');
        await other.close();
        await page.waitForTimeout(1500);
        await page.reload({ waitUntil: 'load' });
        await page.waitForFunction(() => typeof window.startReviewSession === 'function' && !!window.LexiFirebase && !!document.body.dataset.screen, null, { timeout: 45000 });
        await page.waitForTimeout(1200);
        await signIn(page, B);
        await toPanel(page); await open(page);
        bad.push(same(await text(page), 'Ennek a fióknak nincs fejlesztői jogosultsága.', 'a másik fiók'), same(await centerOpen(page), 'false,0', 'a másik fióknál a központ'));
        await page.keyboard.press('Escape');
        await signOut(page);
        await signIn(page, A);
        cloud.dbOffline = true;
        await toPanel(page); await open(page);
        bad.push(same(await text(page), 'Az ellenőrzés nem sikerült. Internetkapcsolat kell hozzá. Próbáld újra.', 'hálózat nélkül'), same(await centerOpen(page), 'false,0', 'hálózat nélkül a központ'));
        cloud.dbOffline = false;
        await open(page); await frameOf(page);
        return done(bad, `${B.email} elutasítva, ${A.email} újra megnyitotta`);
      }, { cloud });
    });

    await check('service workerrel is megnyílik, a gyorsítótárba nem kerül; a lap közvetlenül megnyitva, adatfájlok nélkül semmit nem mutat', async () => {
      const cloud = createCloud(), bad = [];
      cloud.devs.add('proba');
      cloud.docs.set('dev/registry', { rev: 1, data: { at: 'x', json: pack.buffer.toString() } });
      return world(async w => {
        const page = await w.tab();
        await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
        await toPanel(page); await open(page);
        const f = await frameOf(page);
        bad.push(same(await f.locator('#tartalom h1').innerText(), 'Áttekintés', 'első oldal'));
        const direct = await w.ctx.newPage(), base = new URL(page.url()).origin;
        await direct.route(u => u.pathname.startsWith('/admin/data/'), r => r.fulfill({ status: 404, body: '' })); // a kiadott appban nincs adatfájl
        await direct.goto(`${base}/admin/index.html`, { waitUntil: 'load' });
        await direct.locator('#tartalom h1').waitFor();
        const alone = await direct.locator('#tartalom').innerText();
        if (!alone.includes('Az adatok nem töltődtek be') || /LL-\d/.test(alone)) bad.push(`közvetlenül megnyitva: ${alone.slice(0, 120)}`);
        const cached = await page.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) if (new URL(r.url).pathname.includes('/admin/')) out.push(r.url); return out.join(); });
        bad.push(same(cached, '', 'a gyorsítótárban'));
        return done(bad, 'adat csak az engedélyezett fióknak');
      }, { cloud, sw: true });
    });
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

  /* ── 3e. Lecke-zárás részkörökben ──────────────────── */
  if (section('lessontest', '3e. Lecke-zárás részkörökben: kilépés, újratöltés, folytatás, javítás, lezárás (V13.175)')) {
    // A lecke szavai megtanultként (a zárás csak ekkor indul), a lemezre is kiírva; a szavak válaszszámai a méréshez
    const seedLearned = (t, lesson) => t.P(async n => {
      const m = await import('./js/practice/lesson-test.js');
      window.setMode('japanese');
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const words = m.lessonTestWords(n);
      words.forEach(w => { w.stats = { ...(w.stats || {}), practiceLearnedAt: today }; });
      await window.saveWords();
      return words.length;
    }, lesson);
    const answered = (t, lesson) => t.P(async n => (await import('./js/practice/lesson-test.js')).lessonTestWords(n)
      .reduce((s, w) => s + (w.stats?.totalCorrect || 0) + (w.stats?.totalWrong || 0), 0), lesson);
    const restores = t => t.P(async () => (await import('./js/features/streak.js')).restoresLeft());
    const durable = (t, lesson) => t.P(n => {
      const g = window.appData.japanese.globalStats;
      const r = (g.lessonTests || {})[n] || null;
      const run = (g.lessonTestRuns || {})[n] || null;
      return { best: r?.best ?? null, pct: r?.pct ?? null, first: r?.history?.slice(-1)[0]?.first ?? null, attempts: r?.attempts ?? 0,
        run: run ? { right: run.right.length, wrong: run.wrong.length, first: run.firstRight } : null };
    }, String(lesson));
    const ltNow = t => t.P(() => {
      const p = window.appData.japanese.practice || {};
      return { lesson: p.lessonTest, runId: p.runId, phase: p.phase, chunk: p.chunk, fixNo: p.fixNo, idx: p.currentIdx, total: p.roundWords?.length,
        type: p.type, id: p.roundWords?.[p.currentIdx], badge: document.getElementById('round-badge')?.textContent.trim() || '' };
    });
    // Egy kérdés megválaszolása valódi kattintással: helyesen (a jó gomb, vagy begépelve és Enter), vagy Nem tudom, majd Tovább
    const types = new Set();
    const answer = async (t, ok) => {
      const q = await t.P(() => {
        const p = window.appData.japanese.practice;
        const w = window.appData.japanese.words.find(x => x.id === p.roundWords[p.currentIdx]);
        const input = document.getElementById('hardcore-input');
        return { idx: p.currentIdx, type: p.type, typedHu: !!input && /magyarul/.test(input.placeholder), hu: w.hu, en: w.en };
      });
      types.add(q.type);
      if (!ok) await dontKnow(t);
      else if (q.type === 'hardcore') {
        const input = visible(t, '#hardcore-input');
        await input.waitFor({ timeout: 10000 });
        await t.until(() => document.activeElement?.id === 'hardcore-input', null, 3000);
        await input.fill(q.typedHu ? q.hu : q.en);
        await input.press('Enter');
      } else {
        const opts = await t.P(() => [...document.querySelectorAll('#question-area .opt-btn')].map(b => b.textContent));
        const i = opts.findIndex(x => x === q.hu || x === q.en);
        if (i < 0) throw new Error(`nincs jó válasz a gombok közt: ${q.hu} / ${q.en}`);
        await click(t, `#question-area .opt-btn >> nth=${i}`, 0);
      }
      const moved = await t.until(i => document.body.dataset.screen === 'roundend' || window.appData.japanese.practice?.currentIdx !== i, q.idx, 12000);
      if (!moved) throw new Error(`a ${q.idx + 1}. kérdés után nem lépett tovább (${q.type})`);
      await t.wait(150);
    };
    // n kérdés, a wrong-ban megadott sorszámúaknál (0-tól) Nem tudom
    const answerMany = async (t, n, wrong = []) => { for (let i = 0; i < n; i++) await answer(t, !wrong.includes(i)); };
    const roundEnd = t => t.P(() => ({
      screen: document.body.dataset.screen,
      title: document.getElementById('re-title')?.textContent.trim() || '',
      sub: document.getElementById('re-subtitle')?.textContent.replace(/\s+/g, ' ').trim() || '',
      count: document.getElementById('re-count')?.textContent.replace(/\s+/g, ' ').trim() || '',
      errs: document.getElementById('err-title')?.textContent.trim() || '',
      buttons: [...document.querySelectorAll('#re-actions button')].map(b => b.textContent.replace(/\s+/g, ' ').trim())
    }));
    const reButton = (t, label) => click(t, `#re-actions button:has-text("${label}")`, 600);
    // A lecke oldala valódi kattintással: alsó menü Modulok, Lecke-zárások kártya, a lecke sora
    const openLesson = async (t, n) => {
      await t.P(() => { window.setMode('japanese'); window.showScreen('home'); window.scrollTo(0, 0); });
      await t.wait(300);
      await click(t, '.bottom-nav .nav-item[data-screen="modules"]', 400);
      await click(t, '#modules-body .lesson-tests-card', 500);
      const row = await t.P(m => {
        const b = document.querySelector(`#screen-lessons .lt-row[onclick="openLessonTests(${m})"]`);
        return b ? { cls: [...b.classList].filter(c => c.startsWith('is-')).join(' '), sub: b.querySelector('.lt-main span')?.textContent.trim() || '', side: b.querySelector('.lt-side')?.textContent.replace(/\s+/g, ' ').trim() || '' } : null;
      }, n);
      await click(t, `#screen-lessons .lt-row[onclick="openLessonTests(${n})"]`, 500);
      return row;
    };
    const runCard = t => t.P(() => {
      const c = document.querySelector('#screen-lessons .lt-run');
      return c ? {
        title: c.querySelector('.lt-run-title')?.textContent.replace(/\s+/g, ' ').trim() || '',
        count: c.querySelector('.lt-run-count')?.textContent.replace(/\s+/g, ' ').trim() || '',
        legend: [...c.querySelectorAll('.lt-run-legend li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()).join(', '),
        note: c.querySelector('.lt-note')?.textContent.replace(/\s+/g, ' ').trim() || '',
        cta: c.querySelector('.cta-learn')?.textContent.replace(/\s+/g, ' ').trim() || '',
        restart: !!c.querySelector('.lt-restart')
      } : null;
    });
    // Semmi sem lóg ki oldalra: a lista, a lecke kártyája, a kérdés, a kör vége és a gombjai
    const fits = t => t.P(() => {
      const w = window.innerWidth;
      const out = [...document.querySelectorAll('.lt-row, .lt-run, .lt-run button, .lt-start button, .q-card, .opt-btn, #hardcore-input, #re-actions button, .re-err-list, .goal-count')]
        .filter(e => e.offsetHeight > 0 && e.getBoundingClientRect().right > w + 1);
      return document.documentElement.scrollWidth <= w && out.length === 0;
    });

    // ── Telefon (360 px), 41. lecke: 31 szó, részkörök 10, 10, 11; a zárás 28 helyes válasznál (90%)
    {
      const t = await open({ width: 360, height: 780, serviceWorkers: 'block' });
      await t.goto();
      let before = 0;
      let saved = null;
      await check('telefon (360 px): a 41. lecke szavai megtanultak, a listában „Zárható · 31 szó”, a lecke oldalán az indító (28 helyes kell)', async () => {
        const n = await seedLearned(t, 41);
        await t.reload();
        before = await restores(t);
        const row = await openLesson(t, 41);
        const st = await t.P(() => ({
          cta: document.querySelector('#screen-lessons .lt-start .cta-learn')?.textContent.replace(/\s+/g, ' ').trim() || '',
          note: document.getElementById('lt-listen-text')?.textContent || '',
          listen: document.getElementById('lt-listen-switch')?.getAttribute('aria-checked')
        }));
        await t.shot('03e-360-indito');
        return {
          ok: n === 31 && row?.cls === 'is-ready' && row.sub === 'Zárható · 31 szó' && st.cta === 'Lecke-zárás indítása · 31 szó'
            && st.note.includes('A lezáráshoz 28 helyes válasz kell (90%)') && st.listen === 'true' && await fits(t),
          detail: `${n} szó; sor: ${row?.cls} ${row?.sub}; gomb: ${st.cta}; hallás: ${st.listen}`
        };
      });
      await check('1. részkör valódi kattintással (2 hiba): „1. részkör kész”, 10 / 31 szó, Következő részkör · 2 / 3; a szavak válaszszáma nem változik', async () => {
        await click(t, '#screen-lessons .lt-start .cta-learn', 600);
        const first = await ltNow(t);
        await answerMany(t, 10, [2, 7]);
        const end = await roundEnd(t);
        await t.shot('03e-360-reszkor-vege');
        const fit = await fits(t);
        return {
          ok: first.lesson === 41 && first.phase === 'assess' && first.chunk === 1 && first.total === 10 && first.badge === '1 / 3 részkör'
            && end.screen === 'roundend' && end.title === '1. részkör kész' && end.sub === '8 / 10 helyes. A lecke 10 / 31 szava ellenőrizve, ez még nem a végeredmény.'
            && end.count === '10 / 31 szó' && end.errs === 'Javításra félretéve · 2' && end.buttons.join('|') === 'Következő részkör · 2 / 3|Később folytatom'
            && await answered(t, 41) === 0 && fit,
          detail: `${first.badge}; ${end.title}; ${end.sub}; ${end.count}; ${end.buttons.join(' / ')}; kifér: ${fit}`
        };
      });
      await check('2. részkör: 4 válasz (1 hiba) után Kilépés; értesítő, vissza a lecke oldalára; a Gyakorlás sávja: „41. lecke zárása · 2. részkör · 4 / 10 szó”', async () => {
        await reButton(t, 'Következő részkör');
        const second = await ltNow(t);
        await answerMany(t, 4, [1]);
        saved = await ltNow(t);
        await click(t, '#screen-practice .practice-top .btn-ghost', 500);
        const toast = await t.toast();
        const screen = await t.screen();
        const card = await runCard(t);
        await t.P(() => window.showScreen('dashboard'));
        await t.wait(300);
        const row = await resumeRow(t);
        return {
          ok: second.chunk === 2 && second.badge === '2 / 3 részkör' && saved.idx === 4 && toast === 'Mentve. A kört a Gyakorlásban folytathatod.'
            && screen === 'lessons' && card?.cta === 'Folytatás · 2. részkör' && row.includes('41. lecke zárása · 2. részkör · 4 / 10 szó'),
          detail: `${second.badge}; ${toast}; ${screen}; kártya: ${card?.cta}; sáv: ${row}`
        };
      });
      await check('újratöltés után: a listában „Folyamatban · 1 / 3 részkör” (14 / 31), a lecke kártyája 14 / 31 szó ellenőrizve, Folytatás · 2. részkör; kifér', async () => {
        await t.wait(800);
        await t.reload();
        const row = await openLesson(t, 41);
        const card = await runCard(t);
        await t.P(() => document.querySelector('#screen-lessons .lt-run')?.scrollIntoView({ block: 'center' }));
        await t.shot('03e-360-folyamatban');
        const fit = await fits(t);
        const d = await durable(t, 41);
        return {
          ok: row?.cls === 'is-progress' && row.sub === 'Folyamatban · 1 / 3 részkör' && row.side === '14 / 31'
            && card?.title === 'Folyamatban · 1 / 3 részkör kész' && card.count === '14 / 31 szó ellenőrizve'
            && card.legend === '11 helyes, 3 javítandó, 17 még hátra, 28 kell (90%)' && card.cta === 'Folytatás · 2. részkör' && card.restart
            && card.note.includes('Eddig 14 kérdésből 11 helyes.')
            && d.run?.right === 11 && d.run.wrong === 3 && d.best === null && fit,
          detail: `sor: ${row?.cls} ${row?.sub} ${row?.side}; kártya: ${card?.title} | ${card?.count} | ${card?.legend}; tartós: ${JSON.stringify(d.run)}; kifér: ${fit}`
        };
      });
      await check('Folytatás: ugyanannál a kérdésnél (5. kérdés, ugyanaz a szó, ugyanaz a kérdésfajta), a részkör vége: Következő részkör · 3 / 3', async () => {
        await click(t, '#screen-lessons .lt-run .cta-learn', 700);
        const now = await ltNow(t);
        await answerMany(t, 6, [3]);
        const end = await roundEnd(t);
        return {
          ok: now.runId === saved.runId && now.idx === 4 && now.id === saved.id && now.type === saved.type && now.chunk === 2
            && end.title === '2. részkör kész' && end.count === '20 / 31 szó' && end.buttons[0] === 'Következő részkör · 3 / 3',
          detail: `a ${now.idx + 1}. kérdés, ugyanaz a szó: ${now.id === saved.id}, fajta: ${now.type}; ${end.title}; ${end.count}`
        };
      });
      await check('3. részkör (11 szó, 1 hiba): „Első felmérés kész”, 26 / 31 helyes, elsőre 83%, még 2 helyes kell; Hibás szavak javítása · 5 szó', async () => {
        await reButton(t, 'Következő részkör');
        const third = await ltNow(t);
        await answerMany(t, 11, [5]);
        const end = await roundEnd(t);
        await t.shot('03e-360-elso-felmeres');
        const fit = await fits(t);
        const d = await durable(t, 41);
        return {
          ok: third.chunk === 3 && third.total === 11 && end.title === 'Első felmérés kész'
            && end.sub === '26 / 31 helyes, elsőre 83%. A 90%-os lezáráshoz még 2 helyes válasz kell.' && end.count === '26 / 28 helyes kell'
            && end.errs === 'Javítandó · 5' && end.buttons.join('|') === 'Hibás szavak javítása · 5 szó|Később folytatom'
            && d.pct === 83 && d.best === 83 && d.run?.first === 26 && fit,
          detail: `${third.total} kérdés; ${end.title}; ${end.sub}; ${end.count}; tartós: ${d.pct}% ${JSON.stringify(d.run)}; kifér: ${fit}`
        };
      });
      await check('javítókör: egy újra hibás, két helyes után azonnal lezárul (28 / 31, 90%), a jutalom egyszer jár; kifér', async () => {
        await reButton(t, 'Hibás szavak javítása');
        const fix = await ltNow(t);
        await answerMany(t, 3, [0]);
        const end = await roundEnd(t);
        await t.P(() => window.scrollTo(0, 0));
        await t.shot('03e-360-lezarva');
        const fit = await fits(t);
        const d = await durable(t, 41);
        const after = await restores(t);
        return {
          ok: fix.phase === 'fix' && fix.fixNo === 1 && fix.total === 5 && fix.badge === '1. javítókör' && end.title === '41. lecke lezárva'
            && end.sub === `28 / 31 helyes, 90%. Elsőre 83%, a javítással 2 szó jött rendbe. A lezárásért kaptál egy konzisztencia-visszaállítást (most ${before + 1} van).`
            && end.count === '90% · 28 / 31' && end.errs === 'Még nem ült · 3' && end.buttons.join('|') === 'Befejezés|Gyakorlás ezekkel · 3 szó'
            && d.best === 90 && d.pct === 90 && d.first === 83 && d.run === null && after === before + 1 && await answered(t, 41) === 0 && fit,
          detail: `${fix.badge}, ${fix.total} szó; ${end.title}; ${end.sub}; ${end.count}; jutalom: ${before} → ${after}; kifér: ${fit}`
        };
      });
      await check('Befejezés és újratöltés után: a listában Lezárva (90%), a lecke oldalán nincs folyamatban lévő zárás, a jutalom nem jár újra', async () => {
        await reButton(t, 'Befejezés');
        const toast = await t.toast();
        await t.wait(800);
        await t.reload();
        const row = await openLesson(t, 41);
        const st = await t.P(() => ({ run: !!document.querySelector('#screen-lessons .lt-run'), again: document.querySelector('#screen-lessons .lt-again')?.textContent.trim() || '' }));
        const d = await durable(t, 41);
        const after = await restores(t);
        const local = await run(t);
        await t.ctx.close();
        return {
          ok: toast === '41. lecke lezárva' && row?.cls === 'is-closed' && row.side === '90%' && /^Lezárva · /.test(row.sub) && !st.run && st.again === 'Zárás újra · 31 szó'
            && d.best === 90 && d.attempts === 1 && d.run === null && after === before + 1 && !local,
          detail: `${toast}; sor: ${row?.cls} ${row?.sub} ${row?.side}; ${st.again}; jutalom: ${after}; helyi mentés: ${!!local}`
        };
      });
      await check('telefon: a kérdések vegyesek voltak, a hallásos is köztük (bekapcsolt hallással)', async () => ({
        ok: types.has('classic') && types.has('hardcore') && types.has('listening'), detail: [...types].join(', ')
      }));
    }

    // ── Asztali (1280 px), 46. lecke: 29 szó, részkörök 10, 10, 9; a zárás 27 helyes válasznál; hallás nélkül
    {
      types.clear();
      const t = await open({ width: 1280, height: 800, serviceWorkers: 'block' });
      await t.goto();
      let before = 0;
      await check('asztali (1280 px): a hallásos kérdések kikapcsolva, a 46. lecke zárása indul (27 helyes kell), az 1. részkör (2 hiba)', async () => {
        await seedLearned(t, 46);
        await t.reload();
        before = await restores(t);
        await openLesson(t, 46);
        await click(t, '#lt-listen-switch', 300);
        const st = await t.P(() => ({ listen: document.getElementById('lt-listen-switch')?.getAttribute('aria-checked'), note: document.getElementById('lt-listen-text')?.textContent || '' }));
        await t.shot('03e-1280-indito');
        const fit0 = await fits(t);
        await click(t, '#screen-lessons .lt-start .cta-learn', 600);
        const first = await ltNow(t);
        await t.shot('03e-1280-kerdes');
        const fit1 = await fits(t);
        await answerMany(t, 10, [0, 9]);
        const end = await roundEnd(t);
        await t.shot('03e-1280-reszkor-vege');
        const fit2 = await fits(t);
        return {
          ok: st.listen === 'false' && st.note.includes('A lezáráshoz 27 helyes válasz kell (90%)') && first.badge === '1 / 3 részkör'
            && end.title === '1. részkör kész' && end.count === '10 / 29 szó' && end.buttons[0] === 'Következő részkör · 2 / 3' && fit0 && fit1 && fit2,
          detail: `hallás: ${st.listen}; ${first.badge}; ${end.title}; ${end.count}; kifér: ${fit0}/${fit1}/${fit2}`
        };
      });
      await check('Később folytatom a részkör végén: értesítő; újratöltés után a lecke oldalán Folytatás · 2. részkör, új részkör 10 szóval', async () => {
        await reButton(t, 'Később folytatom');
        const toast = await t.toast();
        await t.wait(800);
        await t.reload();
        const row = await openLesson(t, 46);
        const card = await runCard(t);
        await click(t, '#screen-lessons .lt-run .cta-learn', 700);
        const now = await ltNow(t);
        return {
          ok: toast === 'Mentve · 10 / 29 szó ellenőrizve' && row?.sub === 'Folyamatban · 1 / 3 részkör' && card?.cta === 'Folytatás · 2. részkör'
            && now.chunk === 2 && now.idx === 0 && now.total === 10 && now.badge === '2 / 3 részkör',
          detail: `${toast}; sor: ${row?.sub}; kártya: ${card?.cta}; most: ${now.badge}, ${now.idx + 1}. kérdés`
        };
      });
      await check('2. és 3. részkör (1 hiba): „Első felmérés kész”, 26 / 29, elsőre 89%, még 1 helyes kell; hallás nélküli kérdések', async () => {
        await answerMany(t, 10);
        await reButton(t, 'Következő részkör');
        const third = await ltNow(t);
        await answerMany(t, 9, [4]);
        const end = await roundEnd(t);
        return {
          ok: third.chunk === 3 && third.total === 9 && end.title === 'Első felmérés kész'
            && end.sub === '26 / 29 helyes, elsőre 89%. A 90%-os lezáráshoz még 1 helyes válasz kell.' && end.buttons[0] === 'Hibás szavak javítása · 3 szó'
            && !types.has('listening'),
          detail: `${third.total} kérdés; ${end.title}; ${end.sub}; fajták: ${[...types].join(', ')}`
        };
      });
      await check('javítókör: egy hiba után Kilépés, újratöltés; a listában „Javításra vár · 3 szó”, a kártyán elsőre 89%; Folytatás ugyanott', async () => {
        await reButton(t, 'Hibás szavak javítása');
        await answerMany(t, 1, [0]);
        const saved = await ltNow(t);
        await click(t, '#screen-practice .practice-top .btn-ghost', 500);
        await t.wait(800);
        await t.reload();
        const row = await openLesson(t, 46);
        const card = await runCard(t);
        await t.shot('03e-1280-javitasra-var');
        const fit = await fits(t);
        await click(t, '#screen-lessons .lt-run .cta-learn', 700);
        const now = await ltNow(t);
        return {
          ok: saved.phase === 'fix' && saved.idx === 1 && row?.cls === 'is-fix' && row.sub === 'Javításra vár · 3 szó' && row.side === '89%'
            && card?.title === 'Javításra vár · elsőre 89%' && card.count === '26 / 29 helyes · 89%' && card.cta === 'Hibás szavak javítása · 3 szó'
            && now.runId === saved.runId && now.phase === 'fix' && now.idx === 1 && now.id === saved.id && now.badge === '1. javítókör' && fit,
          detail: `sor: ${row?.cls} ${row?.sub} ${row?.side}; kártya: ${card?.title} | ${card?.count} | ${card?.cta}; most: ${now.badge}, ${now.idx + 1}. kérdés; kifér: ${fit}`
        };
      });
      await check('a következő helyes válasz lezárja (27 / 29, 93%), a jutalom egyszer jár; újratöltés után Lezárva; kifér', async () => {
        await answerMany(t, 1);
        const end = await roundEnd(t);
        await t.shot('03e-1280-lezarva');
        const fit = await fits(t);
        const after = await restores(t);
        await reButton(t, 'Befejezés');
        await t.wait(800);
        await t.reload();
        const row = await openLesson(t, 46);
        const d = await durable(t, 46);
        const again = await restores(t);
        await t.ctx.close();
        return {
          ok: end.title === '46. lecke lezárva' && end.sub.startsWith('27 / 29 helyes, 93%. Elsőre 89%, a javítással 1 szó jött rendbe.')
            && end.count === '93% · 27 / 29' && after === before + 1 && again === before + 1 && row?.cls === 'is-closed' && row.side === '93%'
            && d.best === 93 && d.first === 89 && d.run === null && fit,
          detail: `${end.title}; ${end.sub}; jutalom: ${before} → ${after} → ${again}; sor: ${row?.cls} ${row?.side}; kifér: ${fit}`
        };
      });
    }
  }

  /* ── 3f. Olvasmányok ───────────────────────────────── */
  if (section('reading', '3f. Olvasmányok: könyvtár, olvasó, nézetek, fordítás, fejezetek, mentés, Elolvastam (V13.176)')) {
    const t = await open({ width: 360, height: 780 });
    await t.goto();
    await t.swTakeover(); // service workerrel nyílik: az átvétel utáni újratöltést kivárjuk
    await t.wait(600);
    const rd = () => t.P(() => ({
      screen: document.body.dataset.screen,
      area: document.querySelector('#area-pick .nav-pick-label')?.textContent.trim(),
      nav: [...document.querySelectorAll('.bottom-nav .nav-item')].filter(b => !b.hidden && b.offsetWidth > 0).map(b => b.dataset.screen).join(','),
      rows: document.querySelectorAll('#reading-home .rd-row').length,
      cta: document.querySelector('#reading-home .rd-cta')?.textContent.replace(/\s+/g, ' ').trim() || '',
      title: document.querySelector('#reader-root .rd-title')?.textContent.trim() || '',
      chapter: document.querySelector('#reader-root .rd-kicker')?.textContent.trim() || '',
      over: document.documentElement.scrollWidth - innerWidth
    }));
    const store = id => t.P(i => window.appData.japanese.globalStats.reading?.texts?.[i] || null, id);
    await check('a fejléccel megnyílik (Japán, Olvasás): a könyvtár tizennyolc szövege, alul a Kezdőlap és a Statisztika', async () => {
      await click(t, '#lang-pick', 300); await click(t, '.nav-lang[data-lang="japanese"]', 500);
      await click(t, '#area-pick', 300); await click(t, '.area-card[data-area="reading"]', 600);
      const s = await rd();
      await t.shot('03f-olvasmanyok-konyvtar');
      return { ok: s.screen === 'home' && s.area === 'Olvasás' && s.nav === 'home,stats' && s.rows === 18 && /^Olvasás Esős nap/.test(s.cta) && s.over <= 1,
        detail: `${s.area}, menü: ${s.nav}, ${s.rows} sor, ${s.cta}, kilóg: ${s.over}` };
    });
    await check('a CTA az első szöveget nyitja Kandzsi nézetben; a fordítás rejtve, a Fordítás gomb megmutatja', async () => {
      await click(t, '#reading-home .rd-cta', 600);
      const s = await rd();
      const before = await t.P(() => document.querySelector('#rd-tr-c1-p1').hidden);
      await click(t, '#rd-c1-p1 .rd-tr-btn', 200);
      const after = await t.P(() => ({ hidden: document.querySelector('#rd-tr-c1-p1').hidden, label: document.querySelector('#rd-c1-p1 .rd-tr-btn').textContent.trim(), exp: document.querySelector('#rd-c1-p1 .rd-tr-btn').getAttribute('aria-expanded') }));
      const kanji = await t.P(() => document.querySelector('#rd-c1-p1 .rd-ja').textContent);
      await t.shot('03f-olvaso-kandzsi');
      return { ok: s.screen === 'reader' && s.title === '雨の日' && before && !after.hidden && after.label === 'Fordítás elrejtése' && after.exp === 'true' && /今日/.test(kanji) && !/\s/.test(kanji) && s.over <= 1,
        detail: `${s.title}; rejtve: ${before} → ${after.hidden}; ${after.label}` };
    });
    await check('Kana nézet: tagolt kana szöveg, a beállítás megmarad, semmi nem lóg ki', async () => {
      await click(t, '#reader-root .rd-tools .segmented button:nth-child(2)', 300);
      const kana = await t.P(() => document.querySelector('#rd-c1-p1 .rd-ja').textContent);
      const s = await rd();
      await t.shot('03f-olvaso-kana');
      return { ok: kana.startsWith('きょうは あさから あめです。') && s.title === 'あめのひ' && (await t.P(() => window.appData.japanese.practiceOptions.reading.script)) === 'kana' && s.over <= 1,
        detail: `${kana.slice(0, 40)}; ${s.title}; kilóg: ${s.over}` };
    });
    await check('vissza a könyvtárba: Folytatás az Esős napra, az állapota Folyamatban', async () => {
      await click(t, '#reader-root .goal-back', 400);
      const s = await rd();
      const status = await t.P(() => document.querySelector('[data-text="n5-ame-no-hi"] .rd-status')?.textContent.trim());
      return { ok: s.screen === 'home' && /^Folytatás Esős nap/.test(s.cta) && status === 'Folyamatban', detail: `${s.cta}; ${status}` };
    });
    let saved = null;
    await check('folytatásos szöveg: a Következő fejezet gomb lapoz, görgetés után a pozíció mentődik', async () => {
      await click(t, '[data-text="n4-yama-no-ue-no-mise"]', 600);
      await click(t, '#reader-root .rd-next', 400);
      await click(t, '#reader-root .rd-next', 400);
      const s = await rd();
      await t.P(() => { const el = document.querySelector('#reader-root .rd-para:nth-child(4)'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90); });
      await t.wait(1600);
      saved = await store('n4-yama-no-ue-no-mise');
      return { ok: s.chapter === '3. fejezet / 3' && saved?.c === 'c3' && saved.p !== 'p1' && saved.s === 'progress', detail: `${s.chapter}; mentve: ${JSON.stringify(saved)}` };
    });
    await check('újratöltés után a könyvtárban „3 / 3 fejezet”, a Folytatás ugyanoda (fejezet és bekezdés) nyit', async () => {
      await t.reload();
      const s0 = await rd();
      const status = await t.P(() => document.querySelector('[data-text="n4-yama-no-ue-no-mise"] .rd-status')?.textContent.trim());
      await click(t, '#reading-home .rd-cta', 800);
      const s = await rd();
      const top = await t.P(p => { const el = document.querySelector(`#rd-c3-${p}`); return el ? Math.round(el.getBoundingClientRect().top) : null; }, saved?.p);
      return { ok: s0.area === 'Olvasás' && status === '3 / 3 fejezet' && s.chapter === '3. fejezet / 3' && top !== null && top >= 0 && top < 260,
        detail: `${s0.area}; ${status}; ${s.chapter}; a ${saved?.p} teteje: ${top}` };
    });
    await check('Elolvastam: értesítő, a könyvtárban Elolvasva, a Statisztikán 1 / 18 és szintenként', async () => {
      await click(t, '#reader-root .rd-done', 500);
      const toast = await t.toast();
      const status = await t.P(() => document.querySelector('[data-text="n4-yama-no-ue-no-mise"] .rd-status')?.textContent.trim());
      const st = await store('n4-yama-no-ue-no-mise');
      await click(t, '.bottom-nav .nav-item[data-screen="stats"]', 400);
      const kpi = await t.P(() => [...document.querySelectorAll('#reading-stats .kpi')].map(k => k.querySelector('.kpi-value').textContent.replace(/\s+/g, ' ').trim()).join(' | '));
      const s = await rd();
      await t.shot('03f-olvasmanyok-statisztika');
      return { ok: toast === 'Elolvasva: Kis bolt a hegy tetején' && status === 'Elolvasva' && st?.s === 'done' && st.n === 1 && kpi === '1/ 18 | 1 | 334' && s.over <= 1,
        detail: `${toast}; ${status}; ${kpi}` };
    });
    await t.ctx.close();

    for (const width of [360, 393, 768, 1280]) {
      await check(`${width} px, sötét és világos: a könyvtár, mind a tizennyolc szöveg minden fejezete (Kandzsi és Kana) és a Statisztika nem lóg ki`, async () => {
        const w = await open({ width, height: width >= 768 ? 900 : 852, serviceWorkers: 'block' });
        try {
          await w.goto();
          const bad = [];
          for (const theme of ['dark', 'light']) {
            if ((await w.P(() => document.documentElement.getAttribute('data-theme'))) !== theme) {
              await w.P(() => window.showScreen('profile'));
              await click(w, '#theme-switch', 400);
            }
            await w.P(() => { window.setMode('reading'); window.showScreen('home'); window.scrollTo(0, 0); });
            await w.wait(300);
            const over = () => w.P(() => document.documentElement.scrollWidth - innerWidth);
            if ((await over()) > 1) bad.push(`${theme} könyvtár`);
            await w.shot(`layout-${theme}-${width}-reading`);
            const ids = await w.P(() => [...document.querySelectorAll('#reading-home .rd-row')].map(r => r.dataset.text));
            for (const script of ['kanji', 'kana']) {
              for (const id of ids) {
                await w.P(async ([i, s]) => { await window.openReading(i); window.setReadingScript(s); }, [id, script]);
                for (let c = 0; c < 6; c++) {
                  await w.wait(60);
                  const o = await over();
                  if (o > 1) bad.push(`${theme} ${script} ${id} ${c + 1}. fejezet: ${o} px`);
                  const hasNext = await w.P(() => !!document.querySelector('#reader-root .rd-next'));
                  if (!hasNext) break;
                  await w.P(() => window.readingChapter(1));
                }
              }
            }
            await w.shot(`layout-${theme}-${width}-reader`);
            await w.P(() => { window.setReadingScript('kanji'); window.readingBack(); window.showScreen('stats'); });
            await w.wait(300);
            if ((await over()) > 1) bad.push(`${theme} statisztika`);
          }
          return { ok: !bad.length, detail: bad.join('; ') };
        } finally {
          await w.ctx.close();
        }
      });
    }
  }

  /* ── 3g. Interaktív olvasás ──────────────────────────── */
  if (section('reading2', '3g. Interaktív olvasás: szólap, Megjelölöm, Szókincs és gyakorlás, Szavak, Nyelvtan, kérdések (V13.177)')) {
    const t = await open({ width: 393, height: 852, serviceWorkers: 'block' });
    await t.goto();
    const sheet = () => t.P(() => {
      const m = document.getElementById('rd-word-modal');
      const q = s => m.querySelector(s);
      const box = q('.rd-word-sheet').getBoundingClientRect();
      return {
        open: m.classList.contains('open'), hidden: m.getAttribute('aria-hidden'), inert: m.hasAttribute('inert'),
        title: q('#rd-word-title')?.textContent.trim() || '', meaning: q('.wi-meaning')?.textContent.trim() || '',
        chips: [...m.querySelectorAll('.wi-chip')].map(c => c.textContent.trim()).join(','),
        pressed: q('.rd-flag')?.getAttribute('aria-pressed') || null, note: q('.rd-flag-note')?.textContent.trim() || '',
        focus: String(document.activeElement?.className || ''),
        fits: box.width > 0 && box.left >= 0 && box.right <= innerWidth + 1 && box.top >= 0 && box.bottom <= innerHeight + 1,
        over: document.documentElement.scrollWidth - innerWidth
      };
    });
    const ameId = await t.P(() => window.appData.japanese.words.find(w => w.en === 'あめ').id);
    const ameOn = () => t.P(id => window.appData.japanese.words.find(w => w.id === id).lessonFocus === true, ameId);
    const qtag = () => t.P(() => document.querySelector('[data-text="n5-ame-no-hi"] .rd-qtag')?.textContent.trim() || '');
    await check('a fejléccel az Olvasás, a CTA az Esős napot nyitja; az egyszeri tipp a szöveg fölött', async () => {
      await click(t, '#lang-pick', 300); await click(t, '.nav-lang[data-lang="japanese"]', 500);
      await click(t, '#area-pick', 300); await click(t, '.area-card[data-area="reading"]', 600);
      await click(t, '#reading-home .rd-cta', 700);
      const tip = await t.P(() => document.querySelector('#reader-root .rd-tip p')?.textContent.trim() || '');
      const words = await t.P(() => document.querySelectorAll('#reader-root .rd-w').length);
      return { ok: (await t.screen()) === 'reader' && tip === 'Koppints egy szóra: jelentés, olvasat, lecke.' && words > 50, detail: `${tip}; ${words} koppintható szó` };
    });
    await check('koppintás a 雨 szóra: jelentés, lecke, kandzsi; a fókusz a bezáró gombon, a tipp eltűnik, a lap a képernyőn belül', async () => {
      await click(t, '#rd-c1-p1 .rd-w[data-i="4"]', 400);
      const s = await sheet();
      const kanji = await t.P(() => [...document.querySelectorAll('#rd-word-body .rd-kanji li b')].map(b => b.textContent).join(''));
      const tipGone = await t.P(() => !document.querySelector('#reader-root .rd-tip') && window.appData.japanese.practiceOptions.reading.tip === true);
      const active = await t.P(() => document.querySelector('#rd-c1-p1 .rd-w[data-i="4"]').classList.contains('is-active'));
      await t.shot('03g-szolap');
      return { ok: s.open && s.hidden === 'false' && !s.inert && s.title === '雨' && s.meaning === 'eső' && s.chips === 'Dekiru 8. lecke,Még nem tanult' && kanji === '雨'
        && s.pressed === 'false' && /inspector-close/.test(s.focus) && s.fits && tipGone && active && s.over <= 1, detail: `${s.title}: ${s.meaning}, ${s.chips}, ${kanji}; fókusz: ${s.focus}; belül: ${s.fits}` };
    });
    await check('Megjelölöm: a japán szókártya jelölése, értesítő, a lap jelzi; az Escape bezárja', async () => {
      await click(t, '#rd-word-modal .rd-flag', 400);
      const s = await sheet();
      const toast = await t.toast();
      const on = await ameOn();
      await t.shot('03g-szolap-megjelolve');
      await t.page.keyboard.press('Escape');
      await t.wait(200);
      const closed = await sheet();
      return { ok: on && s.pressed === 'true' && s.note === 'Megjelölve: a Dekiru 8. lecke fókusz listáján van (Szókincs, gyakorlás).' && toast === 'Hozzáadva: Dekiru 8. lecke fókusz listája'
        && !closed.open && closed.inert && closed.hidden === 'true', detail: `${toast}; ${s.note}; bezárva: ${!closed.open}` };
    });
    await check('billentyűzettel: a Szavak gomb (Enter) kinyitja a listát, a sor gombja (Tab, Enter) a lapot, az Escape után a fókusz a sorra tér vissza', async () => {
      await t.page.focus('#rd-c1-p1 .rd-words-btn');
      await t.page.keyboard.press('Enter');
      await t.wait(200);
      const label = await t.P(() => document.querySelector('#rd-c1-p1 .rd-words-btn').textContent.trim());
      const rows = await t.P(() => document.querySelectorAll('#rd-words-c1-p1 .rd-wrow').length);
      await t.page.keyboard.press('Tab');
      const first = await t.P(() => document.activeElement?.closest('.rd-wrow')?.querySelector('b')?.textContent || String(document.activeElement?.className));
      await t.page.keyboard.press('Enter');
      await t.wait(300);
      const s = await sheet();
      await t.page.keyboard.press('Escape');
      await t.wait(200);
      const back = await t.P(() => document.activeElement?.closest('.rd-wrow')?.querySelector('b')?.textContent || '');
      return { ok: label === 'Szavak elrejtése' && rows === 7 && first === '今日' && s.open && s.title === '今日' && s.meaning === 'ma' && back === '今日',
        detail: `${label}; ${rows} sor; Tab: ${first}; lap: ${s.title} (${s.meaning}); vissza: ${back}` };
    });
    await check('Nyelvtan: a bekezdés megjegyzése (cím, magyarázat, négy példa, a leckék hivatkozásai)', async () => {
      await click(t, '#rd-c1-p3 .rd-note-btn', 300);
      const n = await t.P(() => {
        const el = document.getElementById('rd-notes-c1-p3');
        return { hidden: el.hidden, title: el.querySelector('.rd-note-title').textContent.trim(), ex: el.querySelectorAll('.rd-ex-ja').length,
          refs: [...el.querySelectorAll('.rd-note-refs li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()).join(' | '),
          label: document.querySelector('#rd-c1-p3 .rd-note-btn').textContent.trim(), over: document.documentElement.scrollWidth - innerWidth };
      });
      await t.shot('03g-nyelvtan');
      return { ok: !n.hidden && n.label === 'Nyelvtan elrejtése' && n.title === 'Válasz tagadó kérdésre: はい／いいえ' && n.ex === 4
        && n.refs === 'A mondatban: Közvetlen stílus (12. lecke) | Kapcsolódó: ～では ありませんか (4. lecke)' && n.over <= 1, detail: `${n.title}; ${n.ex} példa; ${n.refs}` };
    });
    await check('kérdések: egy rossz és két jó válasz, visszajelzés, az eredmény mentve (2/3); a Megnézem a szövegben a bekezdéshez ugrik', async () => {
      const pick = (qi, right) => click(t, right ? `#rd-q-${qi} .rd-opt[onclick$=", 0)"]` : `#rd-q-${qi} .rd-opt:not([onclick$=", 0)"])`, 250);
      await pick(0, false); await pick(1, true); await pick(2, true);
      const r = await t.P(() => ({
        fb: document.querySelector('#rd-q-0 .rd-q-fb')?.textContent.trim(),
        result: document.getElementById('rd-quiz-result').textContent.replace(/\s+/g, ' ').trim(),
        sub: document.getElementById('rd-quiz-sub').textContent.trim(),
        q: window.appData.japanese.globalStats.reading.texts['n5-ame-no-hi'].q?.c1 || null,
        s: window.appData.japanese.globalStats.reading.texts['n5-ame-no-hi'].s
      }));
      await t.shot('03g-kerdesek');
      await click(t, '#rd-q-0 .rd-q-ref', 500);
      const jump = await t.P(() => { const el = document.getElementById('rd-c1-p1'); return { flash: el.classList.contains('is-flash'), top: Math.round(el.getBoundingClientRect().top), focus: document.activeElement?.id }; });
      return { ok: r.fb === 'Nem jó. A helyes válasz: Az állomáson.' && r.result.startsWith('2 / 3 helyes válasz') && r.sub === '3 kérdés · Legutóbb: 2/3'
        && r.q?.l?.k === 2 && r.q?.b?.k === 2 && r.q?.a?.k === 2 && r.q?.a?.n === 3 && r.s === 'progress' && jump.flash && jump.top >= 0 && jump.top < 220 && jump.focus === 'rd-c1-p1',
        detail: `${r.fb}; ${r.result}; ${r.sub}; ugrás: ${JSON.stringify(jump)}` };
    });
    await check('vissza a könyvtárba: a sorban Kérdések 2/3', async () => {
      await click(t, '#reader-root .goal-back', 400);
      const tag = await qtag();
      return { ok: tag === 'Kérdések 2/3', detail: tag };
    });
    await check('Szókincs: a Dekiru 8. lecke fókusz listája az olvasóban jelölt szót mutatja, a sor zászlója bekapcsolva', async () => {
      await click(t, '#area-pick', 300); await click(t, '.area-card[data-area="japanese"]', 600);
      await click(t, '.bottom-nav .nav-item[data-screen="dashboard"]', 500);
      await click(t, '#filter-pills [data-menu="list"]', 300);
      const menu = await t.P(() => document.getElementById('filter-menu')?.textContent.replace(/\s+/g, ' ') || '');
      await click(t, '#filter-menu .menu-opt[onclick*="__lesson:8"]', 500);
      const rows = await t.P(() => [...document.querySelectorAll('#word-list .word-row')].map(r => r.dataset.id));
      const flagOn = await t.P(() => document.querySelector('#word-list .word-row .word-flag')?.classList.contains('is-on') === true);
      await t.shot('03g-szokincs-fokusz');
      return { ok: /Leckék fókusz listái/.test(menu) && /Dekiru 8\. lecke/.test(menu) && rows.length === 1 && rows[0] === ameId && flagOn, detail: `${rows.join(',')}; zászló: ${flagOn}` };
    });
    await check('gyakorlás: a kártya zászlója bekapcsolva; a gyakorlásban levéve, értesítővel', async () => {
      await click(t, '#word-list .word-row .word-toggle', 200);
      await click(t, '.dock-start', 700);
      const sel = `#lesson-focus-btn-${ameId}`;
      const before = await t.P(s => { const b = document.querySelector(s); return b ? `${b.classList.contains('is-on')}/${b.getAttribute('aria-pressed')}` : 'nincs'; }, sel);
      await click(t, sel, 400);
      const toast = await t.toast();
      const after = await t.P(s => document.querySelector(s)?.getAttribute('aria-pressed'), sel);
      return { ok: (await t.screen()) === 'practice' && before === 'true/true' && after === 'false' && !(await ameOn()) && toast === 'Eltávolítva: Dekiru 8. lecke fókusz listája',
        detail: `előtte ${before}, utána ${after}; ${toast}` };
    });
    await check('újratöltés után az olvasóban is levéve; ott újra megjelölve, újratöltés után megjelölve, a kérdések eredménye megvan', async () => {
      await t.reload();
      await click(t, '#area-pick', 300); await click(t, '.area-card[data-area="reading"]', 600);
      await click(t, '[data-text="n5-ame-no-hi"]', 700);
      await click(t, '#rd-c1-p1 .rd-w[data-i="4"]', 400);
      const s1 = await sheet();
      await click(t, '#rd-word-modal .rd-flag', 400);
      await t.wait(300);
      await t.reload();
      const area = await t.P(() => document.querySelector('#area-pick .nav-pick-label')?.textContent.trim());
      const tag = await qtag();
      await click(t, '[data-text="n5-ame-no-hi"]', 700);
      const tip = await t.P(() => !!document.querySelector('#reader-root .rd-tip'));
      await click(t, '#rd-c1-p1 .rd-w[data-i="4"]', 400);
      const s2 = await sheet();
      return { ok: s1.pressed === 'false' && s2.pressed === 'true' && (await ameOn()) && area === 'Olvasás' && tag === 'Kérdések 2/3' && !tip,
        detail: `előtte ${s1.pressed}, újratöltés után ${s2.pressed}; ${area}; ${tag}; tipp: ${tip}` };
    });
    await t.ctx.close();

    for (const width of [360, 393, 768, 1280]) {
      await check(`${width} px, sötét és világos: a szólap, a Szavak, a Nyelvtan és a kérdések (Kandzsi és Kana) nem lógnak ki, a lap a képernyőn belül`, async () => {
        const w = await open({ width, height: width >= 768 ? 900 : 852, serviceWorkers: 'block' });
        try {
          await w.goto();
          const bad = [];
          for (const theme of ['dark', 'light']) {
            if ((await w.P(() => document.documentElement.getAttribute('data-theme'))) !== theme) {
              await w.P(() => window.showScreen('profile'));
              await click(w, '#theme-switch', 400);
            }
            for (const script of ['kanji', 'kana']) {
              for (const id of ['n5-ame-no-hi', 'n4-toshokan-yoru']) {
                await w.P(async ([i, s]) => { window.setMode('reading'); await window.openReading(i); window.setReadingScript(s); }, [id, script]);
                await w.wait(80);
                // minden panel nyitva, minden kérdés megválaszolva (az első gombbal)
                await w.P(() => document.querySelectorAll('#reader-root .rd-words-btn, #reader-root .rd-note-btn').forEach(b => b.click()));
                await w.P(() => { for (let i = 0; i < 10; i++) document.querySelector(`#rd-q-${i} .rd-opt`)?.click(); });
                await w.wait(120);
                const o = await w.P(() => document.documentElement.scrollWidth - innerWidth);
                if (o > 1) bad.push(`${theme} ${script} ${id}: ${o} px`);
                // a szólap a leghosszabb kandzsis szóval
                await w.P(() => {
                  const els = [...document.querySelectorAll('#reader-root .rd-ja .rd-w')];
                  const longest = els.reduce((a, b) => ((b.textContent.match(/[㐀-鿿]/g) || []).length > (a.textContent.match(/[㐀-鿿]/g) || []).length ? b : a), els[0]);
                  longest.click();
                });
                await w.wait(250);
                const fit = await w.P(() => {
                  const b = document.querySelector('#rd-word-modal .rd-word-sheet').getBoundingClientRect();
                  return { ok: b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1, over: document.documentElement.scrollWidth - innerWidth };
                });
                if (!fit.ok || fit.over > 1) bad.push(`${theme} ${script} ${id}: a szólap kilóg`);
                if (script === 'kanji') await w.shot(`layout-${theme}-${width}-reading-sheet-${id}`);
                await w.P(() => window.closeReadingWord());
                if (script === 'kanji' && id === 'n5-ame-no-hi') { await w.P(() => document.getElementById('rd-quiz').scrollIntoView()); await w.shot(`layout-${theme}-${width}-reading-quiz`); }
              }
            }
            await w.P(() => { window.setReadingScript('kanji'); window.readingBack(); });
          }
          return { ok: !bad.length, detail: bad.join('; ') };
        } finally {
          await w.ctx.close();
        }
      });
    }
  }

  /* ── 3h. Az olvasmányok bővítése (V13.178), próbaszövegekkel ── */
  if (section('reading3', '3h. Szövegbeli kérdések, félbehagyott próbálkozás, új műfajok (V13.178, próbaszövegekkel)')) {
    // A próbaszövegek a build függvényeivel épülnek; a böngésző az indexet a végükkel bővítve, a JSON-jukat a próba
    // válaszából kapja (service worker nélkül, hogy minden kérés ide jöjjön). A valódi fájlok nem változnak.
    const { readSources, ...build } = await import('./build-reading.mjs');
    const items = readSources(path.join(ROOT, 'tests/fixtures/reading-v178'));
    const FX_ERRORS = items.flatMap(x => x.check.errors.map(e => `${x.file}: ${e}`));
    const FX_IDS = items.map(x => x.t.id);
    const LONG = 'n5-proba-hosszu', KEY = 'lexi_reading_attempts_v1';
    const openFx = textOpener(items, build);
    const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
    const t = await openFx({ width: 393, height: 852 });
    await t.goto();
    const iq = () => t.P(() => [...document.querySelectorAll('#reader-root .rd-iq')].map(el => ({
      id: el.id, prev: el.previousElementSibling?.id || '', label: el.querySelector('.rd-iq-label').textContent.replace(/\s+/g, ' ').trim(),
      hidden: el.querySelector('.rd-iq-body').hidden, exp: el.querySelector('.rd-iq-btn').getAttribute('aria-expanded'), h: Math.round(el.getBoundingClientRect().height)
    })));
    const saved = () => t.P(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
    const result = () => t.P(() => window.appData.japanese.globalStats.reading?.texts?.['n5-proba-hosszu']?.q?.c1 || null);
    await check('a próbaszövegek hibátlanok; a könyvtárban huszonhárom sor (tizennyolc és az öt próbaszöveg), az új műfajok neve és a fejezetszám a meta sorban', async () => {
      await click(t, '#lang-pick', 300); await click(t, '.nav-lang[data-lang="japanese"]', 500);
      await click(t, '#area-pick', 300); await click(t, '.area-card[data-area="reading"]', 600);
      const s = await t.P(() => ({
        meta: Object.fromEntries([...document.querySelectorAll('#reading-home .rd-row')].map(r => [r.dataset.text, r.querySelector('small').textContent.replace(/\s+/g, ' ').trim()])),
        over: document.documentElement.scrollWidth - innerWidth
      }));
      await t.shot('03h-konyvtar');
      const m = s.meta;
      return { ok: !FX_ERRORS.length && Object.keys(m).length === 23 && /^Párbeszéd · kb\. \d perc$/.test(m['n5-proba-parbeszed']) && /^Napló, 2 fejezet · kb\. \d perc$/.test(m['n5-proba-nikki'])
        && /^Történet · kb\. \d perc$/.test(m[LONG]) && /^Levél, 2 fejezet · kb\. \d perc$/.test(m['n4-proba-level']) && /^Hirdetmény · kb\. \d perc$/.test(m['n4-proba-hirdetmeny'])
        && m['n4-yama-no-ue-no-mise'] === 'Folytatásos, 3 fejezet · kb. 7 perc' && s.over <= 1,
      detail: `${FX_ERRORS.join('; ')}${Object.keys(m).length} sor; ${m['n4-proba-level']}; ${m['n4-yama-no-ue-no-mise']}` };
    });
    await check('a hosszú fejezet: két összecsukott, egysoros „Ellenőrző kérdés” a bekezdése után; koppintásra kinyílik a kérdés és a három válasz', async () => {
      await click(t, `[data-text="${LONG}"]`, 700);
      const rows = await iq();
      await click(t, '#rd-iq-1 .rd-iq-btn', 300);
      const o = await t.P(() => {
        const el = document.getElementById('rd-iq-1'), b = el.getBoundingClientRect();
        return { exp: el.querySelector('.rd-iq-btn').getAttribute('aria-expanded'), hidden: el.querySelector('.rd-iq-body').hidden, opts: el.querySelectorAll('.rd-opt').length,
          q: el.querySelector('.rd-q-text').textContent.trim(), fits: b.left >= 0 && b.right <= innerWidth, over: document.documentElement.scrollWidth - innerWidth };
      });
      await t.shot('03h-szovegbeli-kerdes');
      return { ok: rows.length === 2 && rows[0].id === 'rd-iq-1' && rows[0].prev === 'rd-c1-p3' && rows[1].id === 'rd-iq-3' && rows[1].prev === 'rd-c1-p7'
        && rows.every(r => r.label === 'Ellenőrző kérdés' && r.hidden && r.exp === 'false' && r.h >= 48 && r.h <= 60)
        && o.exp === 'true' && !o.hidden && o.opts === 3 && o.q === 'Mit tanul az egyetemen?' && o.fits && o.over <= 1,
      detail: `${rows.map(r => `${r.id} a ${r.prev} után, ${r.h} px`).join(', ')}; kinyitva: ${o.q}, ${o.opts} válasz` };
    });
    await check('rossz válasz a szövegben: visszajelzés (rajta a fókusz), a sor felirata „· Nem jó”, összecsukható; a fejezet végén „A szövegben még 1 kérdés vár.”', async () => {
      await click(t, '#rd-iq-1 .rd-opt:not([onclick$=", 0)"])', 300);
      const r = await t.P(() => ({
        fb: document.querySelector('#rd-iq-1 .rd-q-fb')?.textContent.trim(),
        focus: !!document.activeElement?.classList.contains('rd-q-fb') && !!document.activeElement.closest('#rd-iq-1'),
        wait: document.getElementById('rd-iq-wait').textContent.replace(/\s+/g, ' ').trim()
      }));
      const st = await saved();
      await t.shot('03h-szovegbeli-valasz');
      await click(t, '#rd-iq-1 .rd-iq-btn', 300);
      const rows = await iq();
      return { ok: r.fb === 'Nem jó. A helyes válasz: Japánt.' && r.focus && r.wait === 'A szövegben még 1 kérdés vár. Ugrás a kérdéshez'
        && st?.[`${LONG}/c1`]?.p?.filter(p => p !== null).length === 1 && !(await result()) && rows[0].hidden && rows[0].exp === 'false' && rows[0].label === 'Ellenőrző kérdés · Nem jó',
      detail: `${r.fb}; ${r.wait}; ${rows[0].label}; mentve: ${JSON.stringify(st?.[`${LONG}/c1`]?.p)}` };
    });
    await check('Ugrás a kérdéshez a fejezet végéről: odagörget, kinyitja a még váró kérdést, a fókusz az első válaszán', async () => {
      await t.P(() => document.getElementById('rd-quiz').scrollIntoView({ block: 'start' }));
      await t.wait(200);
      await click(t, '#rd-iq-wait .rd-iq-jump', 500);
      const j = await t.P(() => {
        const el = document.getElementById('rd-iq-3'), b = el.getBoundingClientRect();
        return { hidden: el.querySelector('.rd-iq-body').hidden, top: Math.round(b.top), bottom: Math.round(b.bottom), focus: document.activeElement === el.querySelector('.rd-opt'), h: innerHeight };
      });
      await t.shot('03h-ugras');
      return { ok: !j.hidden && j.focus && j.top >= 0 && j.bottom <= j.h, detail: JSON.stringify(j) };
    });
    await check('újratöltés félúton: a Folytatás ugyanoda nyit, a válaszok és a válaszok sorrendje visszajön, a sorok összecsukva', async () => {
      await click(t, '#rd-iq-3 .rd-opt[onclick$=", 0)"]', 300);
      await click(t, '#rd-q-0 .rd-opt[onclick$=", 0)"]', 300);
      const order = () => t.P(() => [...document.querySelectorAll('#reader-root .rd-q')].map(q => `${q.id}:${[...q.querySelectorAll('.rd-opt')].map(b => b.textContent).join('|')}`).join(' / '));
      const before = await order();
      await t.wait(800);
      await t.reload();
      const cta = await t.P(() => document.querySelector('#reading-home .rd-cta')?.textContent.replace(/\s+/g, ' ').trim() || '');
      await click(t, '#reading-home .rd-cta', 800);
      const after = await order();
      const rows = await iq();
      const s = await t.P(() => ({
        fb0: document.querySelector('#rd-q-0 .rd-q-fb')?.textContent.trim(),
        open: ['#rd-q-2', '#rd-q-4'].every(q => [...document.querySelectorAll(`${q} .rd-opt`)].every(b => !b.disabled)),
        wait: document.getElementById('rd-iq-wait')?.textContent.trim()
      }));
      const st = await saved();
      return { ok: /^Folytatás Egy hosszú nap/.test(cta) && after === before && rows.map(r => r.label).join() === 'Ellenőrző kérdés · Nem jó,Ellenőrző kérdés · Helyes'
        && rows.every(r => r.hidden) && s.fb0 === 'Helyes.' && s.open && s.wait === '' && st?.[`${LONG}/c1`]?.p?.filter(p => p !== null).length === 3 && !(await result()),
      detail: `${cta}; sorrend azonos: ${after === before}; ${rows.map(r => r.label).join(', ')}; mentve: ${JSON.stringify(st?.[`${LONG}/c1`]?.p)}` };
    });
    await check('befejezés: az eredmény egy próbálkozás, egyszer mentve (4/5), a helyi állás törlődik; a könyvtár sorában Kérdések 4/5', async () => {
      await click(t, '#rd-q-2 .rd-opt[onclick$=", 0)"]', 300);
      await click(t, '#rd-q-4 .rd-opt[onclick$=", 0)"]', 400);
      const r = await t.P(() => ({ result: document.getElementById('rd-quiz-result').textContent.replace(/\s+/g, ' ').trim(), sub: document.getElementById('rd-quiz-sub').textContent.trim() }));
      const q = await result();
      const st = await saved();
      await t.shot('03h-eredmeny');
      await click(t, '#reader-root .goal-back', 400);
      const tag = await t.P(() => document.querySelector('[data-text="n5-proba-hosszu"] .rd-qtag')?.textContent.trim() || '');
      return { ok: r.result.startsWith('4 / 5 helyes válasz') && r.sub === '5 kérdés, ebből 2 a szövegben · Legutóbb: 4/5' && q?.l?.k === 4 && q?.b?.k === 4 && q?.a?.k === 4 && q?.a?.n === 5
        && st === null && tag === 'Kérdések 4/5', detail: `${r.result}; ${r.sub}; ${JSON.stringify(q)}; ${tag}` };
    });
    await check('a Kérdések olvasás közben kapcsoló: kikapcsolva minden kérdés a fejezet végén, a kapcsoló a képernyőn, rajta a fókusz; újratöltés után is kikapcsolva', async () => {
      await click(t, `[data-text="${LONG}"]`, 700);
      await click(t, '#rd-quiz .rd-iq-switch', 500);
      const s = await t.P(() => {
        const sw = document.querySelector('#rd-quiz .rd-iq-switch'), b = sw.getBoundingClientRect();
        return { rows: document.querySelectorAll('#reader-root .rd-iq').length, ends: document.querySelectorAll('#rd-quiz .rd-qlist > .rd-q').length, checked: sw.getAttribute('aria-checked'),
          focus: document.activeElement === sw, inView: b.top >= 0 && b.bottom <= innerHeight, sub: document.getElementById('rd-quiz-sub').textContent.trim(), opt: window.appData.japanese.practiceOptions.reading.iq };
      });
      await t.shot('03h-kapcsolo-ki');
      await t.wait(800);
      await t.reload();
      await click(t, `[data-text="${LONG}"]`, 700);
      const s2 = await t.P(() => ({ rows: document.querySelectorAll('#reader-root .rd-iq').length, checked: document.querySelector('#rd-quiz .rd-iq-switch')?.getAttribute('aria-checked') }));
      await click(t, '#rd-quiz .rd-iq-switch', 400);
      const s3 = await t.P(() => ({ rows: document.querySelectorAll('#reader-root .rd-iq').length, opt: window.appData.japanese.practiceOptions.reading.iq }));
      return { ok: s.rows === 0 && s.ends === 5 && s.checked === 'false' && s.focus && s.inView && s.sub === '5 kérdés · Legutóbb: 4/5' && s.opt === false
        && s2.rows === 0 && s2.checked === 'false' && s3.rows === 2 && s3.opt === true,
      detail: `ki: ${s.rows} sor, ${s.ends} kérdés a végén, ${s.sub}; újratöltve: ${s2.rows} sor, ${s2.checked}; vissza: ${s3.rows} sor` };
    });
    await check('párbeszéd: a beszélő neve a sor elején, egy sorban a szöveggel; koppintásra nem nyit szólapot; a fordításban a magyar neve', async () => {
      await click(t, '#reader-root .goal-back', 400);
      await click(t, '[data-text="n5-proba-parbeszed"]', 700);
      await click(t, '#rd-c1-p2 .rd-sp', 300);
      const sheet = await t.P(() => document.getElementById('rd-word-modal').classList.contains('open'));
      await click(t, '#rd-c1-p2 .rd-tr-btn', 200);
      const d = await t.P(() => {
        const sp = document.querySelector('#rd-c1-p2 .rd-sp').getBoundingClientRect(), w = document.querySelector('#rd-c1-p2 .rd-w').getBoundingClientRect();
        return { sp: [...document.querySelectorAll('#reader-root .rd-ja .rd-sp')].map(e => e.textContent).join(','), first: document.querySelector('#rd-c1-p2 .rd-ja').firstElementChild?.className,
          tr: document.getElementById('rd-tr-c1-p2').textContent.replace(/\s+/g, ' ').trim(), line: Math.abs(sp.bottom - w.bottom) < 6 && sp.right <= w.left + 1, over: document.documentElement.scrollWidth - innerWidth };
      });
      await t.shot('03h-parbeszed');
      return { ok: !sheet && d.sp === '先生：,学生：,先生：' && d.first === 'rd-sp' && d.tr === 'Tanár: Ma mit olvasol?' && d.line && d.over <= 1, detail: `${d.sp}; ${d.tr}; szólap: ${sheet}; egy sorban: ${d.line}` };
    });
    await check('levél és hirdetmény: a sortörés új sorba tesz (japánul és a fordításban); a „：” után nincs szóköz a Kana nézetben', async () => {
      await click(t, '#reader-root .goal-back', 400);
      await click(t, '[data-text="n4-proba-level"]', 700);
      await click(t, '#rd-c1-p2 .rd-tr-btn', 200);
      // a sortörés utáni rész a sor elején kezdődik, a sortörés előtti alatt
      const newLine = sel => t.P(s => {
        const p = document.querySelector(s), br = p.querySelector('br');
        if (!br || !br.nextSibling) return false;
        const r = document.createRange(); r.selectNodeContents(br.nextSibling);
        const after = r.getBoundingClientRect(), box = p.getBoundingClientRect(), padL = parseFloat(getComputedStyle(p).paddingLeft) || 0;
        const r0 = document.createRange(); r0.selectNodeContents(p.firstChild.nodeType === 3 ? p.firstChild : p.firstElementChild);
        return Math.abs(after.left - (box.left + padL)) < 2 && after.top > r0.getBoundingClientRect().top + 4;
      }, sel);
      const ja = await newLine('#rd-c1-p2 .rd-ja'), hu = await newLine('#rd-tr-c1-p2');
      await t.shot('03h-level');
      await click(t, '#reader-root .goal-back', 400);
      await click(t, '[data-text="n4-proba-hirdetmeny"]', 700);
      await t.P(() => window.setReadingScript('kana'));
      await t.wait(200);
      const n = await t.P(() => ({ text: document.querySelector('#rd-c1-p2 .rd-ja').textContent, br: document.querySelectorAll('#rd-c1-p2 .rd-ja br').length }));
      const nl = await newLine('#rd-c1-p2 .rd-ja');
      await t.shot('03h-hirdetmeny-kana');
      await t.P(() => window.setReadingScript('kanji'));
      return { ok: ja && hu && n.br === 1 && nl && n.text === 'ひ：どようびじかん：じゅうじから じゅうにじまで', detail: `levél: ${ja}/${hu}; hirdetmény: ${norm(n.text)}, új sor: ${nl}` };
    });
    await t.ctx.close();

    // Az élő szövegeken (próbaszövegek nélkül): a hat első szöveg kérdései a fejezet végén állnak, a félbehagyott
    // próbálkozásuk V13.178-tól szintén az eszközön marad. Valódi újratöltéssel visszajön; közben a V13.177 eredménye
    // (legutóbbi, legjobb, összesítés) nem változik, és a könyvtár sem mutat új eredményt.
    const L = await open({ width: 393, height: 852, serviceWorkers: 'block' });
    await L.goto();
    const PAN = 'n5-pan-no-mise', AME = 'n5-ame-no-hi';
    const liveQ = id => L.P(i => JSON.parse(JSON.stringify(window.appData.japanese.globalStats.reading?.texts?.[i]?.q || null)), id);
    const liveSaved = () => L.P(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
    // a fejezet végi kérdések: a válaszok sorrendje (eredeti index), az állapot és a visszajelzés
    const liveState = () => L.P(() => [...document.querySelectorAll('#rd-quiz .rd-q')].map(li => ({
      order: [...li.querySelectorAll('.rd-opt')].map(b => Number(/,\s*(\d+)\)$/.exec(b.getAttribute('onclick'))?.[1])),
      done: [...li.querySelectorAll('.rd-opt')].every(b => b.disabled),
      st: li.classList.contains('is-right') ? 'right' : li.classList.contains('is-wrong') ? 'wrong' : '-',
      fb: li.querySelector('.rd-q-fb')?.textContent.trim() || ''
    })));
    const sts = s => s.map(x => x.st).join(',');
    const liveSub = () => L.P(() => document.getElementById('rd-quiz-sub')?.textContent.trim() || '');
    const liveOpen = async id => { await L.P(async i => { window.setMode('reading'); await window.openReading(i); }, id); await L.wait(300); };
    // vissza a könyvtárba: a szöveg sora
    const liveRow = async id => {
      await L.P(() => window.readingBack());
      await L.wait(300);
      return L.P(i => document.querySelector(`#reading-home .rd-row[data-text="${i}"]`)?.textContent.replace(/\s+/g, ' ').trim() || '', id);
    };
    const qtag = row => row.match(/Kérdések \d+\/\d+/)?.[0] || 'nincs Kérdések';
    const kn = r => (r ? `${r.k}/${r.n}` : 'nincs');
    const pick = (qi, oi, after = 200) => click(L, `#rd-q-${qi} .rd-opt[onclick$=", ${oi})"]`, after);
    await check('élő szöveg (n5-pan-no-mise), félbehagyva: két válasz után a mentés az eszközön (v, kivonat, sorrend, választás, időpont), eredmény nincs, a könyvtár sorában sincs Kérdések; újratöltés után ugyanaz a válaszsorrend, az 1. helyes, a 2. rossz (zárolva, visszajelzéssel), a 3. és a 4. nyitott, és közben sincs eredmény', async () => {
      await liveOpen(PAN);
      const order = JSON.stringify((await liveState()).map(x => x.order));
      await pick(0, 0); await pick(1, 1);
      const e = (await liveSaved())?.[`${PAN}/c1`];
      const half = await liveQ(PAN);
      const row = await liveRow(PAN);
      await L.wait(800);
      await L.reload();
      await liveOpen(PAN);
      const after = await liveState();
      const mid = await liveQ(PAN);
      const same = JSON.stringify(after.map(x => x.order)) === order;
      return {
        ok: e?.v === 1 && /^[0-9a-f]{10}$/.test(e.h) && JSON.stringify(e.o) === order && JSON.stringify(e.p) === '[0,1,null,null]' && Number.isFinite(e.t)
          && half === null && row !== '' && !/Kérdések/.test(row) && same && after.length === 4 && sts(after) === 'right,wrong,-,-'
          && after[0].done && after[1].done && !after[2].done && !after[3].done
          && after[0].fb === 'Helyes.' && /^Nem jó\. A helyes válasz: /.test(after[1].fb) && mid === null,
        detail: `mentve: v${e?.v}, ${e?.h}, ${JSON.stringify(e?.p)}; a könyvtárban: ${qtag(row)}; újratöltés után a sorrend azonos: ${same}, ${sts(after)}; eredmény közben: ${JSON.stringify(mid)}`
      };
    });
    await check('élő szöveg (n5-pan-no-mise), befejezés: egyszer mentve (3/4: legutóbbi, legjobb, összesítés), a helyi mentés törlődik; újratöltés után új próbálkozás (minden kérdés nyitott), alatta Legutóbb: 3/4, a könyvtár sorában Kérdések 3/4', async () => {
      await pick(2, 0); await pick(3, 0, 300);
      const q = await liveQ(PAN);
      const left = await liveSaved();
      await L.wait(800);
      await L.reload();
      await liveOpen(PAN);
      const fresh = await liveState();
      const sub = await liveSub();
      const row = await liveRow(PAN);
      return {
        ok: q?.c1?.l?.k === 3 && q.c1.l.n === 4 && q.c1.b.k === 3 && q.c1.b.n === 4 && q.c1.a.k === 3 && q.c1.a.n === 4 && left === null
          && fresh.length === 4 && fresh.every(x => !x.done) && sub === '4 kérdés · Legutóbb: 3/4' && qtag(row) === 'Kérdések 3/4',
        detail: `befejezve: legutóbbi ${kn(q?.c1?.l)}, legjobb ${kn(q?.c1?.b)}, összesen ${kn(q?.c1?.a)}; helyi mentés: ${JSON.stringify(left)}; újranyitva: ${sts(fresh)}, ${sub}; a könyvtárban: ${qtag(row)}`
      };
    });
    await check('élő szöveg (n5-ame-no-hi): a kész 2/3 után új próbálkozás egy válasszal, újratöltés: a válasz megvan, a többi nyitott; közben az eredmény (legutóbbi, legjobb, összesítés) betűre a régi, alatta és a könyvtárban 2/3; a befejezéskor egyszer számít (3/3, összesen 5/6), a helyi mentés törlődik', async () => {
      await liveOpen(AME);
      await pick(0, 1); await pick(1, 0); await pick(2, 0, 300);
      const r1 = await liveQ(AME);
      await L.wait(800);
      await L.reload();
      await liveOpen(AME);
      await pick(0, 0);
      await L.wait(800);
      await L.reload();
      await liveOpen(AME);
      const mid = await liveState();
      const r2 = await liveQ(AME);
      const sub = await liveSub();
      const row = await liveRow(AME);
      await liveOpen(AME);
      await pick(1, 0); await pick(2, 0, 300);
      const r3 = await liveQ(AME);
      const left = await liveSaved();
      await L.P(() => window.readingBack());
      const same = JSON.stringify(r2) === JSON.stringify(r1);
      return {
        ok: r1?.c1?.l?.k === 2 && r1.c1.l.n === 3 && r1.c1.b.k === 2 && r1.c1.a.k === 2 && r1.c1.a.n === 3
          && mid.length === 3 && sts(mid) === 'right,-,-' && mid[0].done && !mid[1].done && !mid[2].done && same
          && sub === '3 kérdés · Legutóbb: 2/3' && qtag(row) === 'Kérdések 2/3'
          && r3?.c1?.l?.k === 3 && r3.c1.l.n === 3 && r3.c1.b.k === 3 && r3.c1.b.n === 3 && r3.c1.a.k === 5 && r3.c1.a.n === 6 && left === null,
        detail: `első: ${kn(r1?.c1?.l)}; újratöltés után: ${sts(mid)}, ${sub}, a könyvtárban: ${qtag(row)}, az eredmény betűre azonos: ${same}; befejezve: legutóbbi ${kn(r3?.c1?.l)}, legjobb ${kn(r3?.c1?.b)}, összesen ${kn(r3?.c1?.a)}; helyi mentés: ${JSON.stringify(left)}`
      };
    });
    await L.ctx.close();

    for (const width of [360, 393, 768, 1280]) {
      await check(`${width} px, sötét és világos, Kandzsi és Kana: a párbeszéd, a napló, a hosszú fejezet, a levél és a hirdetmény (nyitott kérdésekkel, fordítással) nem lóg ki`, async () => {
        const w = await openFx({ width, height: width >= 768 ? 900 : 852 });
        try {
          await w.goto();
          const bad = [];
          await w.P(() => { window.setMode('reading'); if (!window.appData.japanese.practiceOptions?.reading?.tr) window.toggleReadingTr(); });
          for (const theme of ['dark', 'light']) {
            if ((await w.P(() => document.documentElement.getAttribute('data-theme'))) !== theme) {
              await w.P(() => window.showScreen('profile'));
              await click(w, '#theme-switch', 400);
            }
            for (const script of ['kanji', 'kana']) {
              for (const id of FX_IDS) {
                await w.P(async ([i, s]) => { window.setMode('reading'); await window.openReading(i); window.setReadingScript(s); }, [id, script]);
                for (let c = 0; c < 3; c++) {
                  await w.wait(60);
                  // minden szövegbeli kérdés nyitva, minden kérdés megválaszolva (az első gombbal)
                  await w.P(() => {
                    document.querySelectorAll('#reader-root .rd-iq-btn[aria-expanded="false"]').forEach(b => b.click());
                    for (let i = 0; i < 10; i++) document.querySelector(`#rd-q-${i} .rd-opt:not(:disabled)`)?.click();
                  });
                  await w.wait(100);
                  const o = await w.P(() => ({
                    over: document.documentElement.scrollWidth - innerWidth,
                    out: [...document.querySelectorAll('#reader-root .rd-iq, #reader-root .rd-sp, #reader-root .rd-ja, #reader-root .rd-tr, #reader-root .rd-iq-switch, #reader-root .rd-iq-wait')]
                      .filter(el => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.left < -1 || b.right > innerWidth + 1); }).map(el => el.id || el.className)
                  }));
                  if (o.over > 1 || o.out.length) bad.push(`${theme} ${script} ${id} ${c + 1}. fejezet: ${o.over} px ${o.out.join(',')}`);
                  if (script === 'kanji' && c === 0) {
                    if (id === LONG) await w.P(() => document.getElementById('rd-iq-1')?.scrollIntoView({ block: 'center' }));
                    await w.shot(`layout-${theme}-${width}-reading-${id}`);
                  }
                  const hasNext = await w.P(() => !!document.querySelector('#reader-root .rd-next'));
                  if (!hasNext) break;
                  await w.P(() => window.readingChapter(1));
                }
              }
            }
            await w.P(() => { window.setReadingScript('kanji'); window.readingBack(); });
          }
          return { ok: !bad.length, detail: bad.join('; ') };
        } finally {
          await w.ctx.close();
        }
      });
    }
  }

  /* ── 3i. A könyvtár tizenkét új N5-ös, N4-es és N3-as szövege (Olvasmányok 2.0) ── */
  if (section('reading4', '3i. A tizenkét új N5-ös, N4-es és N3-as szöveg: mobil, asztali és offline (Olvasmányok 2.0)')) {
    const { readSources } = await import('./build-reading.mjs');
    const { kanaText, kanaView, kanjiText, kanjiView } = await import('../js/reading/text.js');
    const { wordKinds } = await import('./reading-cards.mjs');
    const items = readSources().filter(x => x.t.format === 2);
    const IDS = items.map(x => x.t.id);
    const ALL_ROWS = 6 + IDS.length; // a hat lektorált és az újak
    const QUIZ = Object.fromEntries(items.map(x => [x.t.id, x.t.chapters.map(c => x.t.questions[c.id].length)])); // fejezetenként
    // Koppintható szavak a forrás szerint: szókártya, szómagyarázat, név és az N3 nyelvtani elemei (@phrase)
    const TAPS = items.flatMap(x => wordKinds(x.t).filter(w => ['card', 'gloss', 'name'].includes(w.kind) || x.t.phrases?.includes(w.lemma))).length;
    const DONE = IDS.map(i => `done ${QUIZ[i].map(n => `${n}/${n}`).join(' ')}`);
    const openNew = opts => open({ ...opts, serviceWorkers: 'block' });
    const flat = v => String(v || '').replace(/\s/g, '');
    // Az állandó furigana olvasatai nélkül (N3): a kandzsi nézet szövege; oldalanként egyszer kerül a lapra
    const plainFn = t => t.P(() => { window.__plain = el => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent; }; });
    // Megnyitás az első fejezetnél (a félbehagyott szöveg ott nyílna, ahol abbamaradt)
    const openFirst = (t, id, script = 'kanji') => t.P(async ([i, s]) => {
      window.setMode('reading'); await window.openReading(i); window.setReadingScript(s);
      while (document.querySelector('#reader-root .rd-prev')) window.readingChapter(-1);
    }, [id, script]);
    // Az olvasóban látható szöveg fejezetenként és bekezdésenként, a forrásból számolttal összevetve; a párbeszédben a beszélő is
    const wrongText = async (t, script) => {
      const bad = [];
      await plainFn(t);
      for (const { t: x } of items) {
        await openFirst(t, x.id, script);
        await t.wait(150);
        const shown = Object.assign({}, ...await t.P(n => {
          const out = [];
          for (let k = 0; k < n; k++) {
            if (k) window.readingChapter(1);
            out.push(Object.fromEntries([...document.querySelectorAll('#reader-root .rd-para')].map(e => [e.id, { sp: window.__plain(e.querySelector('.rd-sp')), all: window.__plain(e.querySelector('.rd-ja')) }])));
          }
          return out;
        }, x.chapters.length));
        for (const c of x.chapters) for (const p of c.paras) {
          const got = shown[`rd-${c.id}-${p.id}`] || { sp: '', all: '' }, sp = p.sp ? `${script === 'kana' ? kanaView(p.sp) : kanjiView(p.sp)}：` : '';
          if (got.sp !== sp || flat(got.all) !== flat(sp + (script === 'kana' ? kanaText(p.w, new Set()) : kanjiText(p.w)))) bad.push(`${x.id} ${c.id}/${p.id} ${script}`);
        }
      }
      return bad;
    };
    // Minden fejezet minden kérdése kattintva; a következő fejezetre és a végén az Elolvastam gombra is
    const answerAll = async (t, id) => {
      const results = [];
      await openFirst(t, id);
      await t.wait(300);
      for (let c = 0; c < QUIZ[id].length; c++) {
        if (c) await click(t, '#reader-root .rd-next', 300);
        // a szövegbeli kérdés sora alapból csukott: előbb kinyitjuk
        for (let i = 0; i < QUIZ[id][c]; i++) {
          if (await t.P(n => document.querySelector(`#rd-iq-${n} .rd-iq-btn`)?.getAttribute('aria-expanded') === 'false', i)) await click(t, `#rd-iq-${i} .rd-iq-btn`, 80);
          await click(t, `#rd-q-${i} .rd-opt[onclick$=", 0)"]`, 80);
        }
        results.push(await t.P(() => document.getElementById('rd-quiz-result').textContent.replace(/\s+/g, ' ').trim()));
      }
      await click(t, '#reader-root .rd-done', 500);
      return results;
    };
    const states = t => t.P(ids => ids.map(([i, n]) => {
      const x = window.appData.japanese.globalStats.reading?.texts?.[i];
      return `${x?.s || '-'} ${Array.from({ length: n }, (_, k) => { const l = x?.q?.[`c${k + 1}`]?.l; return l ? `${l.k}/${l.n}` : '-'; }).join(' ')}`;
    }), IDS.map(i => [i, QUIZ[i].length]));

    const t = await openNew({ width: 393, height: 852 });
    await t.goto();
    await check('a hat lektorált mellett a tizenkét új a könyvtárban; mindegyiknél minden fejezet teljes szövege látszik (kandzsi és kana), a párbeszédben a beszélőkkel', async () => {
      await click(t, '#lang-pick', 300); await click(t, '.nav-lang[data-lang="japanese"]', 500);
      await click(t, '#area-pick', 300); await click(t, '.area-card[data-area="reading"]', 600);
      const rows = await t.P(ids => ({ n: document.querySelectorAll('#reading-home .rd-row').length, own: ids.map(i => document.querySelector(`[data-text="${i}"]`)?.textContent.replace(/\s+/g, ' ').trim() || 'nincs') }), IDS);
      await t.shot('03i-konyvtar');
      const bad = [...await wrongText(t, 'kana'), ...await wrongText(t, 'kanji')];
      return { ok: IDS.length === 12 && items.every(x => x.t.review === 'none' && !x.check.errors.length) && rows.n === ALL_ROWS && items.every((x, i) => rows.own[i].includes(x.t.titleHu)) && !bad.length, detail: `${rows.n} sor; ${bad.join(', ') || 'a szöveg egyezik'}` };
    });
    await check('telefonon minden szóra koppintva a szólap a képernyőn belül, van jelentés; 水: víz (lecke nélküli kártya), 今: most, nem nappali, 立てる: beleállít, nem épít', async () => {
      const bad = [], got = {};
      let n = 0;
      await plainFn(t);
      for (const id of IDS) for (let k = 0; k < QUIZ[id].length; k++) {
        if (k) await t.P(() => window.readingChapter(1)); else await openFirst(t, id);
        await t.wait(300);
        const r = await t.P(async () => {
          const out = [];
          for (const el of document.querySelectorAll('#reader-root .rd-ja .rd-w')) {
            el.click();
            await new Promise(ok => setTimeout(ok, 15));
            const m = document.getElementById('rd-word-modal'), b = m.querySelector('.rd-word-sheet').getBoundingClientRect();
            out.push([window.__plain(el).replace(/\s/g, ''), m.querySelector('.wi-meaning')?.textContent.trim() || '', m.classList.contains('open') && b.left >= 0 && b.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1]);
            window.closeReadingWord();
          }
          return out;
        });
        n += r.length;
        for (const [w, hu, fits] of r) { got[w] = hu; if (hu.length < 2 || !fits || /undefined|null/.test(hu)) bad.push(`${w}: ${hu || 'nincs jelentés'}`); }
      }
      await t.P(async () => { await window.openReading('n5-shuumatsu-umi-e'); });
      await t.wait(300);
      await click(t, '#rd-c1-p3 .rd-w:has-text("水")', 400);
      await t.shot('03i-szolap');
      await t.page.keyboard.press('Escape');
      return { ok: n === TAPS && !bad.length && /víz/.test(got['水']) && /most/.test(got['今']) && !/nappali/.test(got['今']) && /beleállít/.test(got['立ててはいけません']), detail: `${n} / ${TAPS} szó; 水: ${got['水']}; 今: ${got['今']}; 立てる: ${got['立ててはいけません']}; ${bad.slice(0, 5).join(', ')}` };
    });
    await check('végigolvasva, minden fejezet minden kérdése helyes, és Elolvasva mind a tizenkettőnél, újratöltés után is; a szókártyák tárolója betűre változatlan', async () => {
      const words = () => t.P(async () => JSON.stringify(await localforage.getItem('lexi_words')));
      const before = await words();
      const results = [];
      for (const id of IDS) results.push(await answerAll(t, id));
      await t.shot('03i-kerdesek');
      await t.wait(800);
      await t.reload();
      const st = await states(t);
      return { ok: results.every((x, i) => x.length === QUIZ[IDS[i]].length && x.every((y, k) => y.startsWith(`${QUIZ[IDS[i]][k]} / ${QUIZ[IDS[i]][k]} helyes válasz`))) && st.join() === DONE.join() && (await words()) === before, detail: `${st.join('; ')}; a szókártyák változatlanok: ${(await words()) === before}` };
    });
    await t.ctx.close();

    // A négy szélesség egymástól független oldal, ezért egyszerre futnak; az eredményük sorban íródik ki
    const layout = async width => {
      const w = await openNew({ width, height: width >= 768 ? 900 : 852 });
      try {
        await w.goto();
        const bad = [];
        await w.P(() => { window.setMode('reading'); if (!window.appData.japanese.practiceOptions?.reading?.tr) window.toggleReadingTr(); });
        for (const theme of ['dark', 'light']) {
          if ((await w.P(() => document.documentElement.getAttribute('data-theme'))) !== theme) {
            await w.P(() => window.showScreen('profile'));
            await click(w, '#theme-switch', 400);
          }
          for (const script of ['kanji', 'kana']) for (const { t: x } of items) for (const [k, ch] of x.chapters.entries()) {
            const id = x.id;
            if (k) await w.P(() => window.readingChapter(1)); else await openFirst(w, id, script);
            await w.wait(80);
            if (script === 'kanji') await w.shot(`03i-${theme}-${width}-${id}${k ? `-${ch.id}` : ''}`);
            await w.P(n => {
              document.querySelectorAll('#reader-root .rd-words-btn[aria-expanded="false"], #reader-root .rd-note-btn[aria-expanded="false"], #reader-root .rd-iq-btn[aria-expanded="false"]').forEach(b => b.click());
              for (let i = 0; i < n; i++) document.querySelector(`#rd-q-${i} .rd-opt:not(:disabled)`)?.click();
            }, QUIZ[id][k]);
            await w.wait(120);
            const o = await w.P(() => ({
              over: document.documentElement.scrollWidth - innerWidth,
              n: document.querySelectorAll('#reader-root .rd-ja').length, panels: document.querySelectorAll('#reader-root .rd-wrow, #reader-root .rd-note').length,
              out: [...document.querySelectorAll('#reader-root .rd-ja, #reader-root .rd-tr, #reader-root .rd-wrow, #reader-root .rd-note, #reader-root .rd-q, #reader-root .rd-opt, #reader-root .rd-iq, #reader-root .rd-sp')]
                .filter(el => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.left < -1 || b.right > innerWidth + 1); }).map(el => el.id || el.className)
            }));
            if (o.over > 1 || o.out.length || o.n !== ch.paras.length || o.panels < 20) bad.push(`${theme} ${script} ${id} ${ch.id}: ${o.over} px, ${o.n} bekezdés, ${o.panels} sor ${o.out.join(',')}`);
            if ((id === IDS[1] || id === IDS[4] || id === IDS[9]) && script === 'kanji') { await w.P(() => document.querySelector('#rd-c1-p3 .rd-note-btn')?.scrollIntoView({ block: 'start' })); await w.shot(`03i-${theme}-${width}-panelek-${id}`); }
          }
          await w.P(() => { window.setReadingScript('kanji'); window.readingBack(); });
        }
        return { ok: !bad.length, detail: bad.join('; ') };
      } finally {
        await w.ctx.close();
      }
    };
    const widths = [360, 393, 768, 1280].map(width => [width, layout(width).catch(e => ({ ok: false, detail: e.message }))]);
    for (const [width, run] of widths) await check(`${width} px, sötét és világos, Kandzsi és Kana: a tizenkét szöveg minden fejezete nyitott fordítással, szavakkal, nyelvtannal és megválaszolt kérdésekkel nem lóg ki`, () => run);

    // Offline: külön helyi szerver (hogy leállítható legyen), valódi service workerrel. A könyvtár online letölti mind a
    // tizennyolcat, aztán a szerver leáll és a böngésző offline lesz.
    await check('offline (service worker, leállított szerver): mind a tizenkét új szöveg olvasható és megválaszolható; offline újratöltés után az eredmény megvan', async () => {
      const own = await startServer();
      const o = await open({ width: 393, height: 852, base: `http://127.0.0.1:${own.port}/` });
      try {
        await o.goto();
        const sw = await o.swTakeover();
        await o.P(() => { window.setMode('reading'); window.showScreen('home'); });
        const cached = () => o.P(async () => {
          let n = 0;
          for (const name of await caches.keys()) n += (await (await caches.open(name)).keys()).filter(r => /\/reading\/[\w-]+\.json/.test(r.url)).length;
          return n;
        });
        for (let i = 0; i < 100 && (await cached()) < ALL_ROWS; i++) await o.wait(200);
        const have = await cached();
        await own.stop();
        await o.ctx.setOffline(true);
        await o.reload();
        const wrong = [...await wrongText(o, 'kanji'), ...await wrongText(o, 'kana')];
        await o.P(() => window.setReadingScript('kanji'));
        for (const id of IDS) await answerAll(o, id);
        await o.wait(800);
        await o.reload();
        const st = await states(o);
        await o.P(() => { window.setMode('reading'); window.showScreen('home'); });
        await o.wait(300);
        await o.shot('03i-offline');
        return { ok: sw.controlled && have === ALL_ROWS && !wrong.length && st.join() === DONE.join(), detail: `service worker: ${sw.controlled}; ${have} szöveg letöltve; ${wrong.join(', ') || 'a szöveg egyezik'}; ${st.join('; ')}` };
      } finally {
        await o.ctx.close();
        await own.stop().catch(() => {});
      }
    });
  }

  /* ── 3j. Szókincsfedettség a könyvtárban és az olvasóban (Olvasmányok 2.0) ── */
  if (section('reading5', '3j. Könyvtár szintcsoportokkal, ismert szavak aránya, Lektorálatlan, ismeretlen szavak jelölése (Olvasmányok 2.0)')) {
    const openAll = opts => open({ ...opts, serviceWorkers: 'block' });
    const REVIEWED = ['n5-ame-no-hi', 'n5-pan-no-mise', 'n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru', 'n4-yama-no-ue-no-mise'];
    const GROUPS = 'N5: 6, N4: 6, N3: 6', TEXTS = 18;
    // Olyan tanuló, aki a 24. leckéig minden szót megtanult (csak a memóriában, a próba saját profiljában)
    const learn24 = t => t.P(() => { for (const w of window.appData.japanese.words) if (w.lesson?.some(l => l <= 24)) w.stats.practiceLearnedAt = '2026-09-29'; });
    const library = t => t.P(() => { window.setMode('reading'); window.showScreen('home'); window.scrollTo(0, 0); });
    const over = t => t.P(() => document.documentElement.scrollWidth - innerWidth);
    const setTheme = async (t, theme) => {
      if ((await t.P(() => document.documentElement.getAttribute('data-theme'))) === theme) return;
      await t.P(() => window.showScreen('profile'));
      await click(t, '#theme-switch', 400);
    };

    const t = await openAll({ width: 393, height: 852 });
    await t.goto();
    await check('könyvtár telefonon: N5, N4 és N3 csoport; Lektorálatlan pontosan az új szövegeknél; megtanult szó nélkül nincs százalék, csak a magyarázata', async () => {
      await click(t, '#lang-pick', 300); await click(t, '.nav-lang[data-lang="japanese"]', 500);
      await click(t, '#area-pick', 300); await click(t, '.area-card[data-area="reading"]', 600);
      const s = await t.P(() => ({
        groups: [...document.querySelectorAll('#reading-home .rd-group')].map(e => [e.querySelector('h2').textContent.trim().slice(0, 2), e.querySelectorAll('.rd-row').length]),
        rows: [...document.querySelectorAll('#reading-home .rd-row')].map(r => [r.dataset.text, !!r.querySelector('.rd-unrev'), !!r.querySelector('.rd-cov')]),
        notes: [...document.querySelectorAll('#reading-home .lt-note')].map(e => e.textContent).join(' ')
      }));
      const wrong = s.rows.filter(([id, unrev]) => unrev === REVIEWED.includes(id)).map(r => r[0]);
      return { ok: s.groups.map(x => x.join(': ')).join(', ') === GROUPS && s.rows.length === TEXTS && s.rows.filter(r => r[1]).length === 12 && !wrong.length && !s.rows.some(r => r[2]) && /akkor jelenik meg, amikor már van megtanult szavad/.test(s.notes) && /Lektorálatlan jelölésű/.test(s.notes) && (await over(t)) <= 1,
        detail: `${s.groups.map(x => x.join(': ')).join(', ')}; Lektorálatlan: ${s.rows.filter(r => r[1]).length}; hibás: ${wrong.join(', ') || 'nincs'}` };
    });
    await check('24 leckét ismerő tanuló: minden sorban százalék; az N3 szűrő koppintással; a sorok, a lenyitható sor és a kapcsoló legalább 44 px magas', async () => {
      await learn24(t); await library(t); await t.wait(200);
      const pct = await t.P(() => [...document.querySelectorAll('#reading-home .rd-cov')].map(e => Number(/^(\d+)% ismert szó$/.exec(e.textContent.trim())?.[1])));
      await t.shot('03j-konyvtar');
      await click(t, '#reading-home .rd-levels button:has-text("N3")', 300);
      const n3 = await t.P(() => [...document.querySelectorAll('#reading-home .rd-row')].map(r => r.dataset.text));
      await t.shot('03j-konyvtar-n3');
      const low = await t.P(() => [...document.querySelectorAll('#reading-home .rd-row')].map(r => Math.round(r.getBoundingClientRect().height)).filter(h => h < 44).length);
      await click(t, '#reading-home .rd-row', 600);
      await click(t, '#reader-root .rd-cover summary', 300);
      const h = await t.P(() => ['.rd-cover summary', '.rd-mark'].map(q => Math.round(document.querySelector(`#reader-root ${q}`).getBoundingClientRect().height)));
      return { ok: pct.length === TEXTS && pct.every(x => x >= 0 && x <= 100) && Math.max(...pct) > Math.min(...pct) && n3.length === 6 && n3.every(i => i.startsWith('n3-')) && !low && h.every(x => x >= 44), detail: `${pct.join(' ')}; N3: ${n3.length}; magasság: ${h.join(', ')}` };
    });
    await check('koppintva a kapcsolóra: mind a 18 szövegben pontosan annyi szó jelölt, amennyi a százalékból hiányzik; a szókártyák tárolója betűre változatlan', async () => {
      const words = () => t.P(async () => JSON.stringify(await localforage.getItem('lexi_words')));
      const before = await words();
      await click(t, '#reader-root .rd-mark', 300);
      const on = await t.P(() => ({ mark: window.appData.japanese.practiceOptions.reading.mark, open: document.querySelector('#reader-root .rd-cover').open, checked: document.querySelector('#reader-root .rd-mark').getAttribute('aria-checked') }));
      await t.shot('03j-jeloles');
      const bad = await t.P(async () => {
        const out = [];
        for (const m of READING_INDEX) {
          await window.openReading(m.id);
          while (document.querySelector('#reader-root .rd-prev')) window.readingChapter(-1);
          let n = 0;
          for (let i = 0; i < m.ch.length; i++) { if (i) window.readingChapter(1); n += document.querySelectorAll('#reader-root .rd-unk').length; }
          const [, total, known] = /: ([\d\s]+) szóból ([\d\s]+),/.exec(document.querySelector('#reader-root .rd-cover p').textContent);
          if (n !== total.replace(/\s/g, '') - known.replace(/\s/g, '')) out.push(`${m.id}: ${n} jelölt, ${total} szóból ${known}`);
        }
        return out;
      });
      return { ok: on.mark === true && on.open && on.checked === 'true' && !bad.length && (await words()) === before, detail: bad.join('; ') || 'mind a 18 egyezik' };
    });
    await check('billentyűzettel: Tab a lenyitható sorra, Enter nyitja, Tab a kapcsolóra, Szóköz kapcsolja, a fókusz rajta marad; a fókusz látszik', async () => {
      await t.P(async () => { await window.openReading('n4-toshokan-yoru'); window.scrollTo(0, 0); document.querySelector('#reader-root .goal-back').focus(); });
      const at = () => t.P(() => { const e = document.activeElement, cs = getComputedStyle(e); return { el: e.matches('.rd-cover summary') ? 'sor' : e.matches('.rd-mark') ? 'kapcsoló' : e.className, ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2, open: document.querySelector('#reader-root .rd-cover').open, checked: document.querySelector('#reader-root .rd-mark').getAttribute('aria-checked'), n: document.querySelectorAll('#reader-root .rd-unk').length }; });
      await t.page.keyboard.press('Tab'); const a = await at();
      await t.page.keyboard.press('Enter'); await t.wait(100); const b = await at();
      await t.page.keyboard.press('Tab'); const c = await at();
      await t.page.keyboard.press('Space'); await t.wait(200); const d = await at();
      return { ok: a.el === 'sor' && a.ring && !a.open && b.open && c.el === 'kapcsoló' && c.ring && c.checked === 'true' && d.el === 'kapcsoló' && d.checked === 'false' && d.open && c.n > 0 && d.n === 0, detail: `${a.el} → ${b.open ? 'nyitva' : 'csukva'} → ${c.el} (${c.checked}, ${c.n} jelölt) → ${d.checked}, ${d.n} jelölt, fókusz: ${d.el}` };
    });
    await check('sebesség: a könyvtár 18 szövegének fedettsége a teljes szókinccsel 50 ms alatt', async () => {
      const ms = await t.P(async () => {
        const url = [...document.querySelectorAll('script[type="importmap"]')].map(e => JSON.parse(e.textContent).imports['./js/reading/coverage.js']).find(Boolean) || './js/reading/coverage.js';
        const m = await import(new URL(url, location.href).href);
        const runs = [];
        for (let i = 0; i < 7; i++) { const a = performance.now(), cards = m.cardMap(); for (const x of READING_INDEX) m.textCoverage(x.id, cards); runs.push(performance.now() - a); }
        return runs.sort((x, y) => x - y)[3];
      });
      return { ok: ms > 0 && ms < 50, detail: `középső érték hét mérésből: ${ms.toFixed(1)} ms` };
    });
    await t.ctx.close();

    // Mobil és asztal külön: könyvtár, zárt és nyitott fejléc, jelölés; egymástól független oldalak, egyszerre
    const layout = async width => {
      const w = await openAll({ width, height: width >= 768 ? 900 : 852 });
      try {
        await w.goto();
        await learn24(w);
        await w.P(() => window.setMode('reading'));
        const bad = [];
        let n = 0, min = 99;
        const measure = async (what, root) => { const c = await contrast(w, root); n += c.n; min = Math.min(min, Number(c.min)); c.bad.slice(0, 4).forEach(b => bad.push(`${what}: ${b}`)); const o = await over(w); if (o > 1) bad.push(`${what}: ${o} px kilóg`); };
        for (const theme of ['dark', 'light']) {
          await setTheme(w, theme);
          await library(w); await w.wait(250);
          await measure(`${theme} könyvtár`, '#reading-home');
          await w.shot(`03j-${theme}-${width}-konyvtar`);
          for (const { id } of await w.P(() => READING_INDEX.map(m => ({ id: m.id })))) {
            const first = await w.P(async i => {
              if (window.appData.japanese.practiceOptions.reading?.mark !== true) window.toggleReadingMark();
              window.showScreen('home');
              await window.openReading(i); window.setReadingScript('kanji');
              while (document.querySelector('#reader-root .rd-prev')) window.readingChapter(-1);
              window.scrollTo(0, 0);
              const line = document.querySelector('#reader-root .rd-ja').getClientRects()[0], nav = document.querySelector('.bottom-nav').getBoundingClientRect();
              return { top: Math.round(line.top), limit: Math.round(Math.min(innerHeight, nav.top)) };
            }, id);
            if (first.top + 30 > first.limit) bad.push(`${theme} ${id}: a szöveg első sora nem fér az első képernyőre (${first.top} / ${first.limit})`);
            await w.P(() => { document.querySelector('#reader-root .rd-cover').open = true; });
            await measure(`${theme} ${id}`, '#reader-root');
          }
          await w.shot(`03j-${theme}-${width}-olvaso`);
        }
        return { ok: !bad.length, detail: bad.slice(0, 6).join('; ') || `${n} szövegelem, a leggyengébb ${min}` };
      } finally {
        await w.ctx.close();
      }
    };
    const widths = [360, 393, 768, 1280].map(width => [width, layout(width).catch(e => ({ ok: false, detail: e.message }))]);
    for (const [width, run] of widths) await check(`${width} px (${width >= 768 ? 'asztali' : 'mobil'}), sötét és világos: a könyvtár és mind a 18 szöveg nyitott fejléccel, jelöléssel: nem lóg ki, a kontraszt megvan, a szöveg az első képernyőn elkezdődik`, () => run);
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
    const AREAS = [['english', 'english', 'Angol', 'Szókincs'], ['japanese', 'japanese', 'Japán', 'Szókincs'], ['japanese', 'kanji', 'Japán', 'Kandzsi'], ['japanese', 'radicals', 'Japán', 'Radikál'], ['japanese', 'kana', 'Japán', 'Kana'], ['japanese', 'reading', 'Japán', 'Olvasás']];
    for (const [lang, area, langLabel, areaLabel] of AREAS) {
      // V13.174: az alsó menü a fő képernyők (japán szókincsnél a Modulok is), a Profil a fejléc fiókgombjáról
      // V13.176: az Olvasmányok területen nincs Gyakorlás
      const screens = area === 'japanese' ? ['home', 'dashboard', 'modules', 'stats'] : area === 'reading' ? ['home', 'stats'] : ['home', 'dashboard', 'stats'];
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
    // V13.178: dolgozatonként külön mentés
    const discard = () => click(t, '#screen-exam .ex-resume-actions .btn-quiet:not(.ex-resume-go)', 400);
    await check('másik dolgozat indítása, kilépés és Eldobom után is megvan az első félbehagyott', async () => {
      const row = async n => {
        await t.P(() => window.openExamScreen());
        await t.wait(300);
        await click(t, `#screen-exam .ex-row >> nth=${n}`, 500);
        await visible(t, '#ex-start').waitFor({ timeout: 20000 });
      };
      const sub = () => t.P(() => document.querySelector('#screen-exam .ex-resume-sub')?.textContent.replace(/\s+/g, ' ').trim() || '');
      await click(t, '#screen-exam-quiz .kq-close', 500);
      await row(1);
      const fresh = await sub(); // a másik dolgozatnak még nincs félbehagyottja
      await click(t, '#ex-start', 600);
      await click(t, '#exq-dunno', 300);
      await click(t, '#exq-dunno', 300);
      await click(t, '#screen-exam-quiz .kq-close', 500);
      const other = await sub();
      await row(0);
      const both = await sub();
      await row(1);
      await discard();
      const gone = await sub();
      await row(0);
      const first = await sub();
      return {
        ok: fresh === '' && /^2 \/ \d+ kérdés megvan/.test(other) && /^1 \/ \d+ kérdés megvan/.test(both) && gone === '' && first === both,
        detail: `a másik: ${other}; az első: ${both}, az Eldobom után: ${first || 'eltűnt'}`
      };
    });
    await check('Eldobom: a félbehagyott dolgozat eltűnik', async () => {
      await discard();
      const left = await t.P(() => !!document.querySelector('#screen-exam .ex-resume') || Object.keys(localStorage).some(k => k.startsWith('lexi_exam_run')));
      return { ok: !left, detail: left ? 'megmaradt' : '' };
    });
    await check('lassú kapcsolat: a Folytatom az olvasott szövegekre vár, utána a kérdés a szövegével jelenik meg', async () => {
      const s = await open({ serviceWorkers: 'block' });
      try {
        await s.goto();
        const lobby = async () => { await s.P(() => { window.setMode('japanese'); window.openExam('t08'); }); await s.wait(400); };
        await lobby();
        await click(s, '#ex-start', 600);
        for (let i = 0; i < 40 && !(await s.P(() => !!document.querySelector('#exq-body .lq-passage'))); i++) await click(s, '#exq-dunno', 60);
        const at = await s.P(() => document.getElementById('exq-count').textContent.trim());
        await click(s, '#screen-exam-quiz .kq-close', 400);
        // újratöltés úgy, hogy a leckék adata csak a jelre érkezik meg
        let release;
        const gate = new Promise(done => { release = done; });
        await s.ctx.route(url => url.href.startsWith(BASE + 'course/'), async route => { await gate; await route.continue(); });
        await s.reload();
        await lobby();
        const go = () => s.P(() => { const b = document.querySelector('#screen-exam .ex-resume-go'); return b && `${b.textContent.trim()}${b.disabled ? ' (tiltva)' : ''}`; });
        const waiting = await go();
        await s.shot('06-dolgozat-folytatas-betoltes');
        release();
        await s.page.locator('#screen-exam .ex-resume-go:not([disabled])').waitFor({ timeout: 20000 });
        const ready = await go();
        await click(s, '#screen-exam .ex-resume-go', 600);
        const q = await s.P(() => ({ count: document.getElementById('exq-count')?.textContent.trim(), text: document.querySelector('#exq-body .lq-passage-text')?.textContent.trim().length || 0 }));
        return { ok: waiting === 'Betöltés (tiltva)' && ready === 'Folytatom' && q.count === at && q.text > 20, detail: `${waiting} → ${ready}; ${q.count}, a szöveg ${q.text} jel` };
      } finally { await s.ctx.close(); }
    });
  }

  /* ── 6b. Az N3 próbavizsga (LL-036, LL-037) ─────────────────── */
  if (section('examn3', '6b. N3 próbavizsga, hang nélkül: rejtett kapcsoló, lépkedés, áttekintés, folytatás, minden nézet (LL-036), eredmény és felkészültség (LL-037)')) {
    const count = s => s.P(() => document.getElementById('exq-count')?.textContent.trim() || '');
    const picked = s => s.P(() => [...document.querySelectorAll('#exq-body .gq-opt')].findIndex(b => b.classList.contains('is-picked')));
    const textOf = (s, sel) => s.P(x => document.querySelector(x)?.textContent.replace(/\s+/g, ' ').trim() || '', sel);
    const openN3 = async (s, on = true) => {
      await s.page.goto(`${BASE}index.html${on ? '?n3=be' : ''}`, { waitUntil: 'load' });
      await s.ready();
      await s.wait(400);
      await s.P(() => window.setMode('japanese'));
    };
    // Ami a képernyő szélén túllóg, és ami gombnak túl kicsi (a kvízek közös „Nem tudom” gombja 40 px, docs/FEJLESZTES.md)
    const layoutFaults = (s, root = '#screen-exam-quiz') => s.P(root => {
      const bad = [], seen = new Set();
      if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(`vízszintes görgetés (${document.documentElement.scrollWidth} px)`);
      document.querySelectorAll(`${root} *`).forEach(e => {
        const r = e.getBoundingClientRect();
        if (!r.width || e.closest('thead') || getComputedStyle(e).position === 'absolute') return;
        if (r.right > innerWidth + 1 || r.left < -1) seen.add(`kilóg: ${e.className || e.tagName}`);
        if (e.matches('button:not(.kq-dunno), summary') && Math.min(r.width, r.height) < 43.5) seen.add(`kicsi gomb: ${e.className || e.tagName} (${Math.round(r.width)}×${Math.round(r.height)})`);
      });
      return [...bad, ...[...seen].slice(0, 3)];
    }, root);

    await check('kapcsoló nélkül a 14 dolgozat között nincs ott, és a kérdései sem töltődnek le', async () => {
      const s = await open({ serviceWorkers: 'block' });
      try {
        const asked = [];
        s.page.on('request', r => { if (/\/n3\//.test(r.url())) asked.push(r.url()); });
        await openN3(s, false);
        await s.P(() => window.openExamScreen());
        await s.wait(500);
        const rows = await s.P(() => [...document.querySelectorAll('#screen-exam .ex-row-title')].map(e => e.textContent.trim()));
        await s.P(() => window.openExam('n3'));
        await s.wait(500);
        const lobby = await textOf(s, '#screen-exam');
        return { ok: rows.length === 14 && !rows.some(r => /^N3/.test(r)) && !/N3 próbavizsga/.test(lobby) && !asked.length, detail: `${rows.length} dolgozat; lekért kérdésbank: ${asked.length}` };
      } finally { await s.ctx.close(); }
    });

    const s = await open({ serviceWorkers: 'block' });
    try {
      await check('?n3=be: a lista végén megjelenik, a lobbiban 74 kérdés és két rész; a Kezdés elindítja', async () => {
        await openN3(s);
        const clean = !(await s.P(() => location.search));
        await s.P(() => window.openExamScreen());
        await s.wait(300);
        const rows = await s.P(() => document.querySelectorAll('#screen-exam .ex-row').length);
        await click(s, '#screen-exam .ex-row:has-text("N3 próbavizsga")', 400);
        await visible(s, '#ex-start').waitFor({ timeout: 20000 });
        const cta = await textOf(s, '#ex-start');
        await s.shot('06b-n3-lobbi');
        await click(s, '#ex-start', 500);
        return { ok: clean && rows === 15 && cta === 'Kezdés · 74 kérdés' && (await count(s)) === '1 / 35' && /^(30:00|29:5\d)$/.test(await textOf(s, '#exq-clock')), detail: `${rows} dolgozat; ${cta}; ${await count(s)}` };
      });
      await check('válasz, Következő, Előző: a korábbi válasz kijelölve, és módosítható', async () => {
        await click(s, '#exq-body .gq-opt >> nth=1', 150);
        await click(s, '#exq-step', 300);
        await click(s, '#exq-step', 300); // a 2. kérdés üresen marad
        const third = await count(s);
        await click(s, '#exq-body .gq-opt >> nth=0', 150);
        await click(s, '#exq-prev', 300);
        const second = await picked(s);
        await click(s, '#exq-prev', 300);
        const first = await picked(s);
        await click(s, '#exq-body .gq-opt >> nth=2', 150);
        const changed = await picked(s);
        return { ok: third === '3 / 35' && second === -1 && first === 1 && changed === 2 && await s.P(() => document.getElementById('exq-prev').disabled), detail: `${third}; az 1. kérdés válasza: ${first + 1}., módosítva: ${changed + 1}.` };
      });
      await check('Áttekintés: 2 / 35 megvan, a 20-as számra koppintva a 20. kérdés jön', async () => {
        await click(s, '#exq-overview', 400);
        const title = await textOf(s, '#exq-over-title'), faults = await layoutFaults(s);
        await s.shot('06b-n3-attekintes');
        await click(s, '#exq-body .ex-over-grid .ex-over-q >> nth=19', 300);
        await click(s, '#exq-body .gq-opt >> nth=3', 150);
        return { ok: title === '2 / 35 kérdés megvan' && !faults.length && (await count(s)) === '20 / 35', detail: `${title}; ${await count(s)} ${faults.join(', ')}` };
      });
      await check('billentyűzettel: a válasz és a Következő Enterrel is működik, és a fókusz látszik', async () => {
        const tabTo = async sel => { for (let i = 0; i < 20; i++) { await s.page.keyboard.press('Tab'); if (await s.P(x => !!document.activeElement?.matches(x), sel)) return true; } return false; };
        await s.P(() => document.querySelector('#exq-body .ex-card')?.scrollIntoView());
        const a = await tabTo('#exq-body .gq-opt');
        const ring = await s.P(() => { const c = getComputedStyle(document.activeElement); return c.outlineStyle !== 'none' || c.boxShadow !== 'none'; });
        await s.page.keyboard.press('Enter');
        await s.wait(150);
        const p = await picked(s), b = await tabTo('#exq-step');
        await s.page.keyboard.press('Enter');
        await s.wait(300);
        return { ok: a && b && ring && p >= 0 && (await count(s)) === '21 / 35', detail: `${await count(s)}, a kiválasztott válasz: ${p + 1}.` };
      });
      await check('újratöltés (a lap bezárása) után a Folytatom ugyanott, ugyanazokkal a válaszokkal és idővel folytatja', async () => {
        await s.reload();
        await s.P(() => { window.setMode('japanese'); window.openExam('n3'); });
        await visible(s, '#screen-exam .ex-resume-go').waitFor({ timeout: 20000 });
        const sub = await textOf(s, '#screen-exam .ex-resume-sub');
        await click(s, '#screen-exam .ex-resume-go', 500);
        const at = await count(s);
        await click(s, '#exq-overview', 300);
        const done = await s.P(() => [...document.querySelectorAll('#exq-body .ex-over-grid .is-done')].map(e => e.textContent.trim()).join());
        return { ok: /^3 \/ 74 kérdés megvan · 2\d:\d\d van hátra a részből/.test(sub) && at === '21 / 35' && done === '1,3,20', detail: `${sub}; ${at}; megválaszolva: ${done}` };
      });
      await check('a rész lezárása: üres kérdésekkel rákérdez, utána szünet; a 2. részből nincs út vissza az elsőbe', async () => {
        await click(s, '#exq-close-part', 300);
        const warn = await textOf(s, '#exq-over-warn');
        await click(s, '#exq-close-part', 400);
        const pause = await textOf(s, '#exq-body .ex-break-next');
        await s.reload(); // a szünetben bezárt lap is a szünettel folytatódik
        await s.P(() => { window.setMode('japanese'); window.openExam('n3'); });
        await visible(s, '#screen-exam .ex-resume-go').waitFor({ timeout: 20000 });
        await click(s, '#screen-exam .ex-resume-go', 400);
        await click(s, '#exq-part-start', 400);
        const at = await count(s), stuck = await s.P(() => document.getElementById('exq-prev').disabled);
        return { ok: /^32 kérdés üres, és hibának számít\./.test(warn) && /Nyelvtan és olvasás/.test(pause) && at === '1 / 39' && stuck, detail: `${warn} ${pause}; ${at}` };
      });
      await check('a 2. rész végigjárva, lezárva: eredmény területenként, a hallás nem mért; egy tömör kitöltés mentődik, a szavak ismétlése nem változik', async () => {
        const state = () => s.P(() => JSON.stringify(window.appData.japanese.words.map(w => w.stats?.srs || null)));
        const before = await state();
        for (let i = 0; i < 39; i++) { await s.P(k => document.querySelectorAll('#exq-body .gq-opt')[k % 4].click(), i); await click(s, '#exq-step', 30); }
        const title = await textOf(s, '#exq-over-title');
        await click(s, '#exq-close-part', 600);
        const end = await textOf(s, '#exq-body .re-title'), score = await textOf(s, '#exq-body .goal-count'), faults = await layoutFaults(s);
        const left = await s.P(() => Object.keys(localStorage).some(k => k.startsWith('lexi_exam_run')));
        await s.shot('06b-n3-eredmeny');
        const none = await textOf(s, '#exq-body .ex-area.is-none'), exams = await s.P(() => window.appData.japanese.globalStats.exams);
        const kept = exams?.length === 1 && exams[0].exam === 'n3' && exams[0].total === 74 && !exams[0].sections.listen && exams[0].wrong.every(w => /^n3-/.test(w));
        return { ok: title === '39 / 39 kérdés megvan' && end === 'Vége a próbavizsgának' && /^\d+ \/ 74 · \d+%$/.test(score) && /^Hallás ?nem mért/.test(none) && kept && (await state()) === before && !left && !faults.length, detail: `${end}: ${score}; ${none}; a kitöltés ${JSON.stringify(exams?.[0] || null).length} bájt ${faults.join(', ')}` };
      });
      await check('újratöltés után a lobbi az eredményt mutatja, siker és becslés nélkül; egy gyenge szóra és szerkezetre koppintva megnyílik a magyarázata', async () => {
        await s.reload();
        await s.P(() => { window.setMode('japanese'); window.openExam('n3'); });
        await visible(s, '#ex-start').waitFor({ timeout: 20000 });
        const head = await textOf(s, '#screen-exam .ex-history-head'), ready = await textOf(s, '#screen-exam section[aria-labelledby="ex-ready"]');
        const word = await textOf(s, '#screen-exam .ex-weak-hu');
        await click(s, '#screen-exam .ex-weak-item', 500);
        const sheet = await textOf(s, '#word-info-modal.open');
        await s.P(() => window.closeModal('word-info-modal'));
        await click(s, '#screen-exam .ex-weak-item[onclick^="openGrammar"]', 600);
        const grammar = await s.P(() => document.getElementById('grammar-modal').classList.contains('open'));
        await s.P(() => window.closeGrammar());
        return { ok: head === '1 kitöltés, teljes vizsga még nincs köztük' && /^Becsült felkészültség ?Még nincs becslés\./.test(ready) && !!word && sheet.includes(word) && grammar, detail: `${head}; szólap: ${word}; nyelvtan: ${grammar}` };
      });
    } finally { await s.ctx.close(); }

    // Gyakorló mód: mind a 102 kérdés, mind a 17 feladattípus, a válasz előtt és után, három szélességen
    const walkAll = (width, theme) => async () => {
      const w = await open({ width, serviceWorkers: 'block' });
      try {
        await openN3(w);
        await w.P(v => { document.documentElement.setAttribute('data-theme', v); window.toggleExamSetting('examMode'); window.openExam('n3'); }, theme);
        await visible(w, '#ex-start').waitFor({ timeout: 20000 });
        const kinds = new Set(), bad = new Set();
        await w.P(() => window.startExam());
        for (let i = 0; i < 102; i++) {
          const kind = await w.P(() => {
            document.getElementById('exq-part-start')?.click();
            return [...document.querySelector('#exq-body .ex-card').classList].find(c => c.startsWith('is-') && c !== 'is-bank');
          });
          const fresh = !kinds.has(kind);
          kinds.add(kind);
          (await layoutFaults(w)).forEach(f => bad.add(`${i + 1}. kérdés: ${f}`));
          await w.P(k => document.querySelectorAll('#exq-body .gq-opt')[k % 3].click(), i);
          (await layoutFaults(w)).forEach(f => bad.add(`${i + 1}. kérdés, válasz után: ${f}`));
          if (fresh) await w.shot(`06b-n3-${width}-${kind}`);
          await w.P(() => document.querySelector('#exq-next .next-btn').click());
        }
        await w.P(() => document.querySelectorAll('#exq-body details').forEach(d => { d.open = true; }));
        (await layoutFaults(w)).forEach(f => bad.add(`eredmény: ${f}`));
        const score = await textOf(w, '#exq-body .goal-count');
        return { ok: kinds.size === 17 && /^\d+ \/ 74 · \d+%$/.test(score) && !bad.size, detail: `${kinds.size} feladattípus, ${score}${bad.size ? `; ${[...bad].slice(0, 5).join('; ')}` : ''}` };
      } finally { await w.ctx.close(); }
    };
    // egyszerre, mert függetlenek (külön profil), és egyenként a csoport idejének nagy részét vinnék
    await Promise.all([[320, 'light'], [390, 'dark'], [1280, 'light']].map(([width, theme]) =>
      check(`gyakorló mód, ${width} px, ${theme === 'dark' ? 'sötét' : 'világos'}: mind a 102 kérdés és a magyarázatok, semmi nem lóg ki, minden gomb elég nagy`, walkAll(width, theme))));

    // LL-037: több kitöltés a lobbiban és a Statisztikában; a hang nélküli és a teljes kitöltések külön
    const attempt = (i, [lang, read, listen], more) => ({ id: `n${i}`, ts: Date.UTC(2026, 11, 20 + i, 9), exam: 'n3', kind: 'mock', examMode: true, timeUp: false, durationMs: 5e6, limitMs: 6e6, total: listen === null ? 74 : 102, correct: lang + read + (listen || 0),
      sections: { vocab: [lang - 15, 35], gram: [15, 23], read: [read, 16], ...(listen === null ? {} : { listen: [listen, 28] }) }, lessons: {}, opts: {}, ...(listen === null ? {} : { heard: true }), wrong: ['n3-kr-001', 'n3-gf-001', 'n3-gf-002'], ...more });
    const lists = { 'hang nélkül': [attempt(0, [29, 8, null]), attempt(1, [40, 12, null], { examMode: false, timeUp: true }), attempt(2, [35, 6, null], { timeUp: true })], teljes: [attempt(0, [33, 8, 10]), attempt(1, [38, 10, 14]), attempt(2, [44, 9, 11]), attempt(3, [47, 12, 19])] };
    await Promise.all([[320, 'light'], [390, 'dark'], [1280, 'light']].map(([width, theme]) =>
      check(`korábbi eredmények, ${width} px, ${theme === 'dark' ? 'sötét' : 'világos'}: a lobbi és a Statisztika ugyanazt mondja, semmi nem lóg ki; nem mért hallásnál nincs becslés`, async () => {
        const w = await open({ width, serviceWorkers: 'block' });
        try {
          await openN3(w);
          const out = [], bad = new Set();
          for (const [name, list] of Object.entries(lists)) {
            await w.P(([v, e]) => { document.documentElement.setAttribute('data-theme', v); window.appData.japanese.globalStats.exams = e; window.openExam('n3'); }, [theme, list]);
            await visible(w, '#ex-start').waitFor({ timeout: 20000 });
            const read = sel => w.P(x => [x, '.ex-ready .is-on', '.ex-cmp tbody'].map((y, i) => (i ? [...document.querySelectorAll(`${x} ${y}`)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join('|') : '')).join('#'), sel);
            const lobby = await read('#screen-exam');
            (await layoutFaults(w, '#screen-exam')).forEach(f => bad.add(`${name}, lobbi: ${f}`));
            await w.shot(`06b-n3-${width}-${name === 'teljes' ? 'teljes' : 'hangnelkul'}-lobbi`);
            await w.P(() => { window.showScreen('stats'); window.switchStatsTab('exams'); });
            await w.wait(300);
            const stats = await read('#exam-stats');
            (await layoutFaults(w, '#exam-stats [data-exam="n3"]')).forEach(f => bad.add(`${name}, Statisztika: ${f}`));
            await w.shot(`06b-n3-${width}-${name === 'teljes' ? 'teljes' : 'hangnelkul'}-statisztika`);
            out.push([lobby === stats, lobby.split('#')[1], /nem mért/.test(lobby)]);
          }
          return { ok: JSON.stringify(out) === JSON.stringify([[true, '', true], [true, 'Közel vagy', false]]) && !bad.size, detail: `becslés hang nélkül: ${out[0][1] || 'nincs'}, teljes kitöltésekből: ${out[1][1]} ${[...bad].slice(0, 5).join('; ')}` };
        } finally { await w.ctx.close(); }
      })));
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
