# LexiLearn: fejlesztői leírás

Offline is működő, felhőben szinkronizált szótanuló PWA (japán a JLPT N3 felé, angol mellette).
Élő verzió: https://nokedli25ttv.github.io/LexiLearn/ (GitHub Pages, a `main` ágból, build lépés nélkül).

A bemutató a [README](../README.md)-ben van. Termék- és design-kontextus: [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md).
A munka szabályai Claude Code-hoz: [CLAUDE.md](../CLAUDE.md) (rövid belépési pont) és a `.claude/rules/` fájljai. Az MI-eszközök jogosultságai és a
jóváhagyás szabályai: [AGENTS.md](../AGENTS.md), ezt a `CLAUDE.md` is betölti. A `security.md` és a `release.md` mindig betöltődik, a
többi csak akkor, amikor a munka a fejlécében megadott útvonalakhoz nyúl. Ha egy ott megnevezett fájl, parancs, fejezet vagy függvény megszűnik, a
`tests/admin/instructions.test.js` elbukik. Ez a leírás a részletek helye; ami minden munkánál szabály, az ott áll.
Készül, a tanulók elől rejtve (`?n3=be` kapcsolja be, LL-036): az N3 próbavizsga. A specifikációja és az adat-audit: [N3-PROBAVIZSGA.md](N3-PROBAVIZSGA.md),
a kérdések átnézése: [N3-ATNEZES-A.md](N3-ATNEZES-A.md) (szókincs), [N3-ATNEZES-B.md](N3-ATNEZES-B.md) (nyelvtan),
[N3-ATNEZES-C.md](N3-ATNEZES-C.md) (olvasás), [N3-ATNEZES-D.md](N3-ATNEZES-D.md) (hallás, átirat; hanganyag még nincs).
A japán fejlesztés következő blokkjai, elfogadási feltételekkel (terv, fejlesztési engedély nélkül): [JAPAN-ROADMAP.md](JAPAN-ROADMAP.md).
Az Olvasmányok bővítése és a személyes szókincsfedettség (V13.178, éles): [OLVASMANYOK-2.md](OLVASMANYOK-2.md), a
megvalósítása: [OLVASMANYOK-INTEGRACIO.md](OLVASMANYOK-INTEGRACIO.md).
A fejlesztői ágon, a tanulók elől rejtve: a spanyol A1–A2 tanulási út nyelvi alapja (nyelv, saját adatcsoport, szinkron), a válaszellenőrzése
és az első két hét 144 szava, a napi adagban, a gyakorlásban és az ismétlésben is, valamint az első két hét nyelvtana öt gyakorlómodullal. Megnézni: `?spanyol=be` a cím végén. Audit: [SPANYOL-AUDIT.md](SPANYOL-AUDIT.md), a 96 lecke:
[SPANYOL-TANTERV.md](SPANYOL-TANTERV.md), specifikáció és döntések: [SPANYOL-SPECIFIKACIO.md](SPANYOL-SPECIFIKACIO.md).
Hibajegyek (mind a japánt és az angolt is érinti): fordított kártyák két eszközön, javítva, a V13.178 óta élesben
([HB-01](hibajegyek/HB-01-forditott-kartya-ket-eszkozon.md)); a magyar válaszok túl megengedő elfogadása, megvizsgálva, döntésre vár
([HB-02](hibajegyek/HB-02-magyar-valasz-elfogadasa.md)); a napi feladatok vég nélküli felülírása két eszközön, kijavítva, a
V13.178.1 óta élesben ([HB-03](hibajegyek/HB-03-napi-feladatok-ket-eszkozon.md)); a mentést végző könyvtár nélkül üres haladással induló app,
kijavítva, a V13.180.1 óta éles ([HB-04](hibajegyek/HB-04-mentokonyvtar-nelkul-indulo-app.md), a valódi Firebase-próba:
[HB-04-firebase-proba.md](hibajegyek/HB-04-firebase-proba.md)).

## Futtatás helyben

```bash
npm install        # csak a fejlesztői eszközök (tesztek, lint); az oldal nem használja
npm run serve      # http://localhost:5599
```

Az `index.html` **nem nyitható meg fájlként** (duplakattintással): az app ES modulokból áll,
amiket a böngésző csak szerverről tölt be.

## Ellenőrzés (minden változtatás előtt és után)

```bash
npm run check      # lint (hiányzó importok, eval tiltás) + összes teszt
npm test           # csak a tesztek
npm run test:watch # tesztek figyelő módban fejlesztés közben
npm run check:offline  # V13.167: offline ellenőrzés valódi böngészőben (tools/offline-check.mjs)
npm run check:browser  # a fő folyamatok valódi böngészőben, valódi kattintásokkal (tools/browser-check.mjs)
npm run check:security # kártékony mentések és bemenetek a valódi appban (tools/security-check.mjs)
npm run check:rules    # a Firestore-szabályok az emulátorban, Java 21 kell hozzá (tools/rules-check.mjs)
node tools/check-n3.mjs # az N3 kérdésbank szabályai (az npm test is futtatja); --feladatlap: a kérdések kulcs nélkül
npm run admin:check    # a feladatnyilvántartás, és hogy minden commitnak van feladata (tools/admin-check.mjs)
npm run admin:data     # a fejlesztői központ adatfájlja az app paneljének (tools/admin-export.mjs --adat)
npm run release:guard  # a kiadás jelöltje: spanyol, fejlesztői eszköz és zárolt fájl nem lehet benne (tools/release-guard.mjs)
npm run release:gate   # a main előtti kapu: őr, teljes CI, éles alap és jóváhagyás a jelölt commitjára (tools/release-gate.mjs)
```

**Minden commit üzenetében kell egy `Feladat: LL-042` alakú sor** (2026-12-25-től), és a feladatnak szerepelnie kell az
`admin/data/tasks.json`-ban. A fejlesztői központ leírása: [FEJLESZTOI-KOZPONT.md](FEJLESZTOI-KOZPONT.md).

A biztonsági próbák, a leletek és az új funkciókra vonatkozó szabályok: [BIZTONSAG.md](BIZTONSAG.md).

A két böngészős ellenőrzéshez a Playwright a `package.json` fejlesztői függősége (pontos változat, `npm ci` telepíti),
a Chromiumot egyszer kell letölteni: `npx playwright install chromium` (a GitHub Actionsben `--with-deps`-szel). A
közös rész (helyi szerver, a Playwright betöltése, a külső szolgáltatások listája) a `tools/browser-lib.mjs`.

**Fejlesztői csomagok** (`devDependencies`: Vitest 5, jsdom 31, ESLint 10, globals, Playwright). Egyik sem kerül a
felhasználókhoz, az app maga függőség nélküli. Node 22.22.2 vagy újabb 22-es kell (a jsdom 31 és a Vitest 5 igénye; a
GitHub Actions a legújabb 22-est telepíti). Frissítéskor:

- csak legalább két hete megjelent változat kerüljön be: `npx -y npm@11 install --before=<két héttel korábbi dátum> -D …`
  (egy frissen kiadott, esetleg hibás vagy feltört csomag így nem jön be azonnal); egy közvetett csomagot (amit csak
  egy fejlesztői csomag használ) a `npx -y npm@11 update <csomag> --before=<dátum>` frissít, a `package.json` nélkül
  (V13.175.1: cross-spawn 7.1.2 és minimatch 11.0.10, utána az `npm audit` 0 jelzés);
- a lockfile-t npm 11-gyel kell írni, mert az npm 10 kihagyja belőle a natív csomagok `libc` mezőit;
- utána `rm -rf node_modules && npm ci`, a három ellenőrzés, és a tesztlista összevetése a frissítés előttivel:
  `npx vitest list --staticParse=false --json`. A kapcsoló kell, mert a Vitest 5 alapból elemzéssel listáz, és a
  segédfüggvényből létrehozott teszteket (a tanulási út négy része) nem látja; a futtatást ez nem érinti.

**Offline ellenőrzés** (`tools/offline-check.mjs`, V13.167). Saját helyi szervert és fej nélküli Chromiumot indít
tiszta profillal. Négy kör:

1. **Online, telepítés:** a service worker települ és átveszi az oldalt (V13.178: újratöltés nélkül, egyetlen
   betöltéssel), a `STATIC_ASSETS` minden fájlja (a saját localforage és a Firebase SDK is) a gyorsítótárban
   van, a tároló IndexedDB-n fut, a felhő-szinkron modulja betölt.
2. **Offline, csak az app héja:** a helyi szerver leáll (a kérés valóban nem ér célba), a böngésző offline módba kerül,
   újratöltés. Az oldal a service workerből jön; V13.178: az `index.html` minden verziózott (`?v=`) fájlja és minden
   modul (az import map `?v=` címén) is a service workerből jön, a `firebase-sync.js` offline is betölt
   (`window.LexiFirebase`); HB-04: a tárolást végző könyvtár is a service workerből jön, és nincs hibaképernyő; az öt tanulási terület (a fejléc választóival) és mindegyikben a
   Kezdőlap, a Gyakorlás, a Statisztika (az alsó menüből) és a Profil (a fejléc fiókgombjáról; V13.174), japán
   szókincsnél a Modulok is, japánul a Tanulási út, a Dolgozatok, a Leckék, a Nyelvtan és A hét
   megjelenik; a tanulókártya hangja nem akasztja meg az appot; egy megtanult szó elmentődik, és újabb offline
   újratöltés után is megvan; a még le nem töltött lecke helyett az olvasó hibaüzenete jön, a spanyol tananyag helyett (a rejtett nyelvet a
   próba erre az időre bekapcsolja) üzenet és Újra gomb, és a kapcsolat visszatérésekor magától letöltődik, a nyelvtannal együtt; a rejtett N3
   próbavizsga (LL-036) helyett ugyanígy üzenet és Újra gomb, az első online megnyitás után pedig kapcsolat nélkül is indul és folytatható, és az
   offline befejezett kitöltés újabb újratöltés után is megvan (LL-037).
3. **Újra online, a szokásos használat:** az első megnyitott lecke letölti mind az 57 leckét, a modulok a mondataikat
   (`mondat/*.json`), az első kandzsi kártya a vonássorrend minden szintjét, a Kana mód a kanákét.
4. **Offline, a letöltött tartalommal:** a tanulási út lépései (lecke az olvasóban, Mondat-Mester, Nyelvtani minták,
   Hallás Pro, Szabad fordítás, olvasás köre, Alap igék, N5 próbavizsga lobbija, Hiragana) és a vonássorrend; V13.172:
   a félbehagyott kör offline újratöltés után is folytatható (a Mondat-Mester köre a gyorsítótárból betöltött
   mondatokkal, a lecke ellenőrző köre a gyorsítótárból betöltött leckével; a folytatás után a következő válasz
   ugyanazokat a kérdéseket menti); V13.175: a félbehagyott Lecke-zárás is (3 válasz, Kilépés, offline újratöltés, a
   lecke oldalán „Folyamatban · 0 / 3 részkör kész”, a Folytatás ugyanannál a kérdésnél, ugyanazzal a szóval).

Az app saját hibája: kezeletlen kivétel, konzolhiba, a saját címről elbukott kérés vagy HTTP-hiba, egy képernyő, ami
nem jelent meg, egy hiányzó fájl a gyorsítótárban. A külső szolgáltatások (kiejtés: Google TTS; felhő: Firebase;
betűk: Google Fonts) offline elérhetetlenségét a jelentés külön sorolja, nem hiba; ahogy az első offline körben a
háttérben kért, még le nem töltött tartalmat sem (például a Kana mód `kanjivg/kana.json` előtöltése). Kilépési kód 0,
ha minden saját ellenőrzés rendben van. A Firebase SDK három fájlja (www.gstatic.com) helyett a próba online egy helyi
csonkot ad (a `firebase-sync.js` által importált nevekkel, kijelentkezett állapottal), offline a kérésük elbukik: így a
próba nem függ a Google elérhetőségétől, és csak a service worker gyorsítótára adhatja őket. A cdnjs-t a próba letiltja: ha az app bármiért onnan kérne
fájlt, az hiba (HB-04). Képek a lépésekről: `SHOTS=<mappa>`.

**Böngészős ellenőrzés** (`tools/browser-check.mjs`). A jsdom-os tesztek a logikát nézik; ez azt, amit a felhasználó
lát és megnyom: a valódi `index.html` egy fej nélküli Chromiumban, service workerrel, IndexedDB-vel, újratöltéssel és
valódi kattintásokkal (kb. 2 perc). Hét csoport (az 1. mellett az 1b, a 3. mellett a 3b, a 3b2, a 3b3, a 3b4, a 3c, a 3d és a 3e, az 5.
mellett az 5b):

1. **Betöltés:** tiszta profil, a service worker átveszi az oldalt, a gyorsítótár neve a `sw.js` `CACHE_NAME`-je, a
   tároló IndexedDB-n fut; V13.178: az átvétel után sincs újratöltés (egyetlen betöltés, a navigáció „navigate”).

   **1b. Service worker** (V13.178): a próba saját szervere a kiadást memóriában játssza el (az `index.html` `?v=`
   paraméterei és a `sw.js` `CACHE_NAME`-je egy kitalált következő verzióra, a `js/ui/toast.js` egy új exportot kap,
   amit a `js/main.js` importál: ha a két fájl különböző változatból jön, a modul nem töltődik be). Friss profilon az
   első látogatás egyetlen betöltés, a megnyitás után azonnal tett koppintás az átvétel után is érvényes. Két lappal:
   az A lapon V13.177-es olvasási eredmény, félbehagyott szövegértési próbálkozás és félbehagyott gyakorlókör; a
   kiadás után a B lap az új verzióval hibátlanul fut, értesítő és újratöltés nélkül; az A lapon kör és olvasás
   közben nincs értesítő, a kör elhagyása után (Gyakorlás) és a könyvtárba visszalépve megjelenik, az alsó sáv
   fölött, 8 s után eltűnik. A Frissítés hálózat nélkül: a tároló írásai lassítva és naplózva, a kilépéskor indult
   írás függőben; előbb a `pagehide` mentők, a teljes mentés minden írása befejeződik, utána pontosan egy újratöltés,
   az új verzió a gyorsítótárból; utána megvan az olvasási pozíció, a próbálkozás (sorrend, válaszok), a
   gyakorlókör és az eredmény, és egy hideg offline indulás is az új verzióval megy. Import map nélküli böngészőt
   utánozva (a szerver kiveszi az import mapet) a kiadás utáni első betöltés a keveredés miatt elbukik, a
   védőszkript egyszer újratölt, utána az új verzió fut.
2. **Gyakorlókör:** szavak kijelölése a listában, Indítás, Nem tudom és Tovább, a kör vége, a Befejezés gomb (keretes,
   legalább 44 px), az értesítő és az előzmény, újratöltés után az eredmény.
3. **Kilépés és folytatás** (V13.170): a Kilépés megerősítés nélkül ment, az értesítő, a Félbehagyott kör sora,
   újratöltés, a Folytatom ugyanannál a szónál, a háttérbe kerülés (`visibilitychange`: a fej nélküli Chromium nem
   rejti el a lapot, ezért a rejtett állapotot a lapon állítja be, és az app valódi figyelője fut le), a lap bezárása
   (`pagehide`) a kör végén, az Elvetem és a „félbehagyva” előzmény, a dupla Nem tudom egy hiba, válasz nélkül nincs
   mentés.

   **3b. A modulok köre** (V13.171, V13.172): a Kana kör Kilépése (értesítő, a Gyakorlás Félbehagyott kör sávja),
   újratöltés után a három válasz a kana haladásában és a sáv, a Folytatom a 4. kérdéssel (a mentett kérdéssel); a
   Ragozás sávja és az Elvetem (értesítő, egy `partial` kör); az Alap igék köre a lap bezárása után, új lapon a sáv és
   a Folytatom a 2. kártyával, majd Elvetem (egy `partial` kör); a Mondat-Mester (betöltendő mondatok) újratöltés után
   ugyanazokkal a mondatokkal a 3. kérdésnél, és a befejezés egy teljes kör; a tanulási útról indított Ragozás kör a
   Tanulási út sávjáról, újratöltés után is, a lépés egyszer kap eredményt, a Vissza az útra visz; a lecke ellenőrző
   köre: a sáv az olvasóban, újratöltés után a Nyelvtan Leckék fülén, Folytatom a 3. kérdésnél, Elvetem az olvasóból
   (a `courseRounds` nem változik); asztali szélességen (1280 px) a Nyelvtani minták köre; 360 px-en a sáv nem lóg ki.
   Az ellenőrzés a kör azonosságát a mentésből nézi: a folytatás után a következő válasz ugyanazokat a kérdéseket menti.

   **3b2. Kana kör telefonon** (V13.178): 320, 360, 375 és 393 px szélesen, olvasásnál (sötét) és felismerésnél
   (világos) a négy egyforma gomb a képernyő aljáig ér, nincs görgetés; a sorozat („2 egymás után helyes”) csak a
   helyes válasz után látszik, a következő kérdésen már nem, és a kártya nem ugrik; hibánál a gombok a Tovább fölött
   maradnak, és egy dupla koppintás nem ugorja át a javítást. A gépelés, az írás, a párosítás és az asztali nézet nem
   lóg ki, és ott sincs sorozat a válasz előtt.

   **3b4. Fiókok és Tudom** (V13.178; `ONLY=accounts,accounts2`; a **3b5.**, `accounts3,accounts4,accounts5`: azonos napi
   számok és szavankénti találatok összevonása, ismételt, megszakadt és félig mentett összevonás, új eszköz, a visszaállító lap felirata és működése), a memóriabeli felhővel, amely más fiók mappáját elutasítja: két
   fiók egy eszközön felváltva, kijelentkezés és visszajelentkezés, a Tudom két eszköz között, offline fiókváltás,
   V13.177-ből maradt fel nem töltött haladás (bejelentkezve, és ha előbb a másik fiók lép be), a bejelentkezés nélküli
   haladás kérdése, két ablak.

   **3b6. Spanyol nyelv** (`ONLY=spanish`): a rejtett nyelv kapcsolója és a képernyői valódi kattintással, 360 és 1280 px-en, két témában; két
   fiók és a vendég spanyol haladása, átvétel három ponton félbeszakítva, második eszköz, offline, a visszaállító lap. Tanulás a letöltött szavakkal: napi adag, gépelés az
   ékezetgombokkal, hibajelzés, szólap; mind a 144 szó tanuló és 3D kártyáján méri, hogy a szöveg elfér, és nem kerül a sarokban lévő gomb alá.
   A gyakorlómodulok négy méretben (360×780, 360×640, 768×1024, 1280×800): menü, magyarázat, beállítások, minden feladatfajta valódi kattintással
   és billentyűvel, kontraszt, érintési célok, levágott szöveg; külön próba mind a 139 feladatra és minden ragozott alakra. Két eszközön, közös teszt-felhővel: külön végzett körök, félbehagyott és
   kapcsolat nélküli kör, a számok mindkettőn összeadva; a szavak, a japán és az angol tár és dokumentumok betűre változatlanok.
   Végigjátszás két eszközön, öt napon át, közös teszt-felhővel: napi adag a telefonon, gyakorlás a gépen, ismétlés mindkettőn, végül a fordított
   kártyák; a két eszköz egyezik, a japán és az angol tár és felhődokumentumok betűre a régiek.

   **3b7. Fordított kártyák két eszközön** (`ONLY=reverse`, HB-01): japánul, angolul és spanyolul külön, két böngészőprofil négy napon át, közös
   teszt-felhővel. A gép két napig nem éri el a felhőt (`cloud.away`), a telefon közben valódi koppintásokkal értékel. A visszatérés után az
   értékelt kártyák betűre a régiek, naponta egy adag új kártya marad, a gépen tanultak átérnek, a két eszköz, a tár és a felhő egyezik.

   **3b8. Napi feladatok két eszközön** (`ONLY=quests`, HB-03): két egyszerre nyitott böngészőprofil közös teszt-felhővel, angolul és japánul. A szinkron
   előtt azonos típusú, de eltérő témájú feladatokat kapnak. A szinkron nyugalomba jut (két egymás utáni csendes szakasz), a két eszköz, a felhő és a
   Kezdőlap ugyanazt mutatja, és egy új haladás magától átér.

   **3b9. Fejlesztői belépés** (`ONLY=dev`, LL-048): öt valódi koppintás a verziószámon, a diagnosztika kapcsolója. Más fióknál és bejelentkezés nélkül a
   központ zárva marad, és egyetlen fájlja sem töltődik le. A jogosult fiók feltölti az adatfájlt, a központ elszigetelt keretben nyílik meg (az app
   ablakához és táraihoz nem fér hozzá). Vissza gomb, Escape, kijelentkezés másik ablakban, fiókváltás, hálózat nélkül, service workerrel is. 360, 393 és
   1280 px-en, két témában egyik oldal sem lóg ki, és a tanulói adat közben változatlan.

   **3b10. A tárhely hibái** (`ONLY=store`, HB-04): a letöltött könyvtár, a megnyíló adatbázis és a szavak beolvasása külön-külön elbukik. Mindháromnál
   hibaképernyő jön, a tár, a localStorage és a teszt-felhő betűre változatlan, és az Újrapróbálom után az app a teljes haladással indul. A könyvtár nélkül,
   nyersen beírt korábbi haladás megvan (a tár helye és formátuma nem változott), és az app nem fordul a cdnjs-hez. Offline a könyvtárat a service worker
   adja; ha onnan is hiányzik, hibaképernyő jön. A képernyő 320, 393 és 1280 px-en, két témában elfér, a fókusz benne marad. A visszaállító lap ugyanezeknél
   a hibáknál sem mutat üres haladást, és nem enged írni.

   **3b3. A haladás megőrzése** (V13.178), valódi koppintással, saját szerverrel és profillal próbánként. Gyors
   bezárás: a „Jó” után azonnal bezárt lap, rendes és hatszor lassabb gépen; beragadt tárolóval is (ami nem ért be az
   IndexedDB-be, a következő megnyitás visszahozza). Két ablak: egyszerre és felváltva értékelve, és egy befagyott,
   elavult ablak későbbi mentése. Offline: leállított szerverrel értékelés, bezárás, offline újranyitás, majd vissza a
   hálózat; nyitva maradt lap is. Memóriabeli felhővel (`tools/browser-cloud.mjs`): bezárás a feltöltés előtt, két ablak
   egyszerre. Mindenhol: a napi napló pontosan annyit nő, ahány értékelés volt, az előző nap és az előzmény megmarad.
   A V13.177 kódján mind a nyolc elbukik.

   **3c. Zászló és romaji** (V13.172.1): az ismétlő kártya (gépelés) helyes válasza után a zászló látszik (előtte
   rejtve), valódi kattintással jelöl, a szó ütemezése nem változik, a fókusz a Jó gombon marad, és az Enter értékel;
   a lecke ellenőrző körében a Romaji gomb a romajis kártyán, alapból rejtve, bekapcsolva a romaji látszik, és
   újratöltés után is bekapcsolva marad; 360 és 1280 px-en a kártya nem lóg ki, a gomb a címke sorában.

   **3d. A lecke állapota** (V13.173): az 1. lecke végiglapozása valódi kattintással (mind a 34 lap, a 9 gyors
   kérdésre az első lehetőség), a „Tananyag teljesítve: 1. lecke” értesítő, az Ellenőrizd magad lapon a blokk (a
   Tananyag kész, nincs Tananyag folytatása gomb) és a körök két csoportja; újratöltés után a Leckék listájában
   „Tananyag megvan · jöhet az ellenőrző kör”, és a lapkövetés teljes. Az ellenőrző kör valódi kattintással (a jó
   válasz a kör állapotából, ugyanabból a modulpéldányból): „Ellenőrzés teljesítve”, egy fő gomb („Következő lecke:
   2. lecke”), csendes gombok (Új kör, Vissza a leckéhez), a blokk; a fő gomb a 2. leckét nyitja. 360 és 1280 px-en az
   olvasó lapja és a 80%-os kör eredményoldala (a blokk és a gombok) nem lóg ki.

   **3e. Lecke-zárás részkörökben** (V13.175): két teljes zárás valódi kattintásokkal, a lecke szavai előtte
   megtanultként (a lap a saját modulján át állítja és menti). Telefonon (360 px) a 41. lecke (31 szó, részkörök 10,
   10, 11, a zárás 28 helyes válasznál): az alsó menü Modulok, a Lecke-zárások kártya, a lecke sora („Zárható · 31
   szó”), az indító; az 1. részkör 2 hibával („1. részkör kész”, 10 / 31 szó, Következő részkör · 2 / 3); a 2.
   részkörben 4 válasz után Kilépés (értesítő, a lecke oldala, a Gyakorlás sávja „41. lecke zárása · 2. részkör · 4 /
   10 szó”); újratöltés után a lista („Folyamatban · 1 / 3 részkör”, 14 / 31) és a lecke kártyája (a sáv
   jelmagyarázata, „Eddig 14 kérdésből 11 helyes.”, Folytatás · 2. részkör, Újrakezdés), a Folytatás ugyanannál a
   kérdésnél, ugyanazzal a szóval és kérdésfajtával; a 3. részkör (11 szó) után „Első felmérés kész” (26 / 31, elsőre
   83%, még 2 helyes kell, Hibás szavak javítása · 5 szó); a javítókörben egy újra hibás, két helyes után azonnal
   „41. lecke lezárva” (28 / 31, 90%, elsőre 83%, a jutalom egyszer), Befejezés, újratöltés után Lezárva a listában
   és nincs folyamatban lévő zárás; a kérdések között a választós, a gépelős és a hallásos is. Asztali szélességen
   (1280 px) a 46. lecke (29 szó, 27 helyes kell) a hallásos kérdések kikapcsolásával: Később folytatom a részkör
   végén, újratöltés után új részkör a lecke oldaláról; az első felmérés 89%; a javítókörben egy hiba után Kilépés,
   újratöltés, a listában „Javításra vár · 3 szó”, a kártyán „elsőre 89%”, a Folytatás ugyanott, a következő helyes
   válasz lezárja (27 / 29, 93%); hallásos kérdés nincs. Közben a szavak válaszszáma nem változik, és semmi (lista,
   kártya, kérdés, kör vége, gombok) nem lóg ki.
4. **Tanulás:** a Kezdőlap gombja, a Tudom mentése újratöltés után, a Kilépés gomb.
5. **Navigáció és gombok:** a logó, az öt tanulási terület a fejléc választóival, a fő képernyők az alsó menüből
   (japán szókincsnél négy, máshol három; V13.174) és a Profil a fejléc fiókgombjáról, minden modul vissza gombja (a
   Modulok képernyőre visz), a Profil Új szó ablaka (a Mégse zárja), a Statisztika fülei, a párbeszéd
   Fordítás gombja és a Csak japánul újratöltés után, a tanulási út, a csökkentett mozgás.

   **5b. Modulok és Profil** (V13.174): a Modulok képernyő négy csoportja (4, 4, 1, 2 kártya) és az aktív menüpont;
   területváltás a Modulokról (kandzsira: a Kezdőlap, a menüpont eltűnik, három elem; vissza japánra: négy); a
   fiókgomb valódi mérete (a kör 38 px, az érintési felület 44 px), a kör szélén kívül 2 px-re kattintva is a Profil
   nyílik (`aria-current`, kiemelt keret, az alsó menüben semmi sem aktív), a Profilról elmenve a kiemelés eltűnik; a
   Profil csoportjai japánul (Fiók és szinkron, Tanulás, Megjelenés és hang, Emlékeztető, Adatok, Névjegy) és Kana
   módban (a Tanulás nélkül).
6. **Dolgozat:** indítás a listából, egy válasz, kilépés, újratöltés, a Folytatom a 2. kérdésnél, az Eldobom.
   V13.178: másik dolgozat indítása és eldobása után az első félbehagyott megmarad; lassú kapcsolatnál a Folytatom a
   dolgozat olvasott szövegeire vár (letiltva, „Betöltés”), és utána a kérdés a szövegével együtt jelenik meg.
   **6b. N3 próbavizsga, hang nélkül** (LL-036): kapcsoló nélkül 14 dolgozat van, és a kérdésbank sem töltődik le; `?n3=be` után
   vizsga-módban válasz, Előző és Következő, áttekintés, ugrás egy kérdéshez, billentyűzet, újratöltés és Folytatom ugyanazokkal a
   válaszokkal és idővel, a rész lezárása rákérdezéssel, szünet, eredmény; gyakorló módban mind a 102 kérdés a magyarázatával 320, 390 és
   1280 px-en: semmi nem lóg ki, a gombok elég nagyok. LL-037: a hallás „nem mért”, egyetlen tömör kitöltés mentődik, a szavak ismétlése nem
   változik; újratöltés után a lobbi siker és becslés nélkül mutatja, egy gyenge szó és egy szerkezet magyarázata megnyílik; több kitöltéssel a
   lobbi és a Statisztika ugyanazt mondja, 320, 390 és 1280 px-en, világosban és sötétben.
7. **Elrendezés:** 360, 393, 768 és 1280 px, világos (a Profil kapcsolójával) és sötét téma: a Kezdőlap, a
   Gyakorlás, a Modulok (V13.174), a Statisztika, a Profil, a Tanulási út és a Dolgozatok nem lóg ki oldalra.

A külső szolgáltatásokat (Google TTS, Firebase, Google Fonts) a próba letiltja, így helyben és a GitHub Actionsben
ugyanaz fut. Hiba: kezeletlen kivétel, konzolhiba, a saját címről elbukott kérés, váratlan megerősítő ablak (`confirm`),
vagy egy ellenőrzés, ami nem teljesül. Csak néhány csoport: `ONLY=resume,layout npm run check:browser` (a nevek:
`betoltes`, `sw`, `practice`, `resume`, `rounds`, `kana`, `sync`, `accounts` … `accounts6`, `spanish`, `focus`, `status`, `lessontest`, `learn`, `nav`, `nav2`, `exam`, `layout`, `reverse`, `quests`, `dev`, `store`); képek az elrendezésről és a fő lépésekről:
`SHOTS=<mappa>`. Új funkciónál, ami a felhasználó útját érinti,
ide is kerüljön egy lépés.

## Felépítés

| Hely | Tartalom |
|---|---|
| `index.html`, `style.css` | az oldal szerkezete és stílusa |
| `data.js`, `japanese_words.js`, `jlpt_n3_words.js`, `dekiru.js`, `dekiru2.js`, `kanji_data.js`, `japanese_sentences.js`, `japanese_sentences2.js`, `japanese_sentences3.js`, `english_sentences2.js` | a szótár adatai, **kézzel szerkeszthető** klasszikus scriptek (a `jlpt_n3_words.js` szavai `kanji` írásmódot is kapnak, ami a kártya hátoldalán jelenik meg; a Dekiru-szavak csak homográfnál, lásd lent; a `japanese_sentences2.js` a Dekiru 2. könyv mondatai, `JAPANESE_SENTENCES_BOOK2`, szavanként egy, a 25–48. lecke minden szavához (V13.94–V13.107): a kana felolvasás és a kitöltős mondat a furiganás alakból készül, a `tests/sentences-book2.test.js` ellenőrzi az egyezést és azt, hogy a 2. könyv minden szavának van mondata; a `japanese_sentences3.js` az N3 szavak mondatai, `JAPANESE_SENTENCES_N3`, ugyanebben a formában, V13.111–V13.131 húsz adagban a `jlpt_n3_words.js` sorrendjében, szavanként egy és csak a még mondat nélküli szavakhoz; ezzel az N3 szólista minden szavának van mondata, amit a `tests/sentences-n3.test.js` ellenőriz) |
| `data-registry.js` | a fenti adatokat `eval` nélkül gyűjti a `window.LEXI_DATA`-ba (új Dekiru lecke 30-ig magától bekerül) |
| `js/main.js` | belépési pont: betölti a modulokat, az inline `onclick` kezelőknek a `window`-ra teszi a függvényeket, elindítja az appot |
| `js/core/` | állapot (`state`), statikus adatok (`data`), mentés / betöltés / migráció (`storage`), dátumok, segédek (V13.144: `optionAttrs` a válaszgombok osztálya és nyelve, a kvízek és az ismétlés közös), hibatűrő válaszellenőrző (`answer`), számlálószó-címkék (`counters`), V13.178: két ablak közös mentése és a gyorsmentés (`local-store`), két állapot összefésülése (`merge`), V13.171: a modulok félbehagyott köre (`round-runs`, lásd lent), a mentés ideje szövegesen (`dates.js` `savedWhen`) |
| `js/core/store-check.js`, `js/ui/store-error.js` | HB-04: a tároló ellenőrzése, mielőtt az app bármit olvasna vagy írna, és az indulás hibaképernyője; lásd „Ha a mentett haladás nem olvasható be” |
| `js/core/modes.js` | V13.178: a nyelvek, a tanulási módok és az adatcsoportok egyetlen leírása; lásd „Nyelvek, módok és adatcsoportok” |
| `js/library/` | Gyakorlás fül: szűrők, lenyíló menük, szólista, gyakorlás dokk, saját listák |
| `js/practice/` | gyakorló motor (kvíz, gépelős, mondat), 3D kártya, kandzsi írásgyakorlás (`writing.js`), felolvasás (TTS) |
| `js/habit/` | napi szokás: napi penzum, új szavak tanulása, esedékes ismétlés (`review.js`), Kezdőlap |
| `js/goal/` | JLPT haladás: célszámok, mérföldkövek, tempó (`jlpt.js`) és a felületek: Statisztika kártya, Kezdőlap sor, Haladás képernyő (`view.js`) |
| `js/srs/` | ismétlésütemezés: FSRS-5 algoritmus (`fsrs.js`) és szó-szintű ütemezés, beosztás, előrejelzés (`schedule.js`) |
| `js/stats/` | statisztika: számítások (`model`), ábrák (`view`) és a heti összefoglaló (`week`) |
| `js/features/`, `js/ui/`, `js/app/` | feladatok, sorozat, könyvjelzők, profil, import/export; képernyők, téma, toast, húzás, konfetti, a romaji szem gombja (`romaji-peek.js`, V13.142: az ismétlő és a tanuló kártya előoldalán); service worker, bejelentkezés |
| `firebase-sync.js` | Google bejelentkezés + felhő szinkron (Firestore), V13.178: háromutas összefésüléssel (lásd „A haladás megőrzése”) |
| `js/app/cloud-store.js` | egy adatcsoport felhő adatának felosztása több Firestore dokumentumra (lásd lent) |
| `js/app/dev-panel.js` | A Fejlesztői panel (`#dev-sheet`, öt koppintás a verziószámon): a képernyő-diagnosztika kapcsolója és a fejlesztői központ. A jogról a Firestore szabálya dönt (`LexiFirebase.readDev`, `writeDev`), a központ elszigetelt keretben fut (`#dev-center`). Leírása: [FEJLESZTOI-KOZPONT.md](FEJLESZTOI-KOZPONT.md), 12. pont |
| `vendor/` | HB-04: a localForage saját, verziózott példánya (`localforage-1.10.0.min.js`, a kiadott fájl bájtra pontos másolata) és a licence; kézzel nem módosítható |
| `sw.js` | service worker (offline gyorsítótár) |
| `kanjivg/n5.json` … `n1.json` | a kandzsik vonássorrendje (KanjiVG), JLPT-szintenként; a `tools/build-kanjivg.mjs` állítja elő |
| `kanjivg/kana.json` | V13.140: a kanák vonássorrendje (KanjiVG r20250816): a 142 egyjegyű hiragana és katakana, és az összevont hangok kis ゃゅょ / ャュョ jele (46 KB); a `tools/build-kana-strokes.mjs` állítja elő |
| `js/reading/` | V13.176: az Olvasmányok terület: a megjelenítés tiszta függvényei (`text.js`: kandzsi és kana nézet, a kana tagolása, terjedelem), a haladás és a beállítások ellenőrzött olvasása és mentése (`store.js`), a könyvtár, az olvasó és a statisztika (`views.js`); V13.177: a szólap és a Szavak lista (`words.js`), a szövegértési kérdések (`quiz.js`); Olvasmányok 2.0: az ismert szavak aránya és a jelölendő szavak (`coverage.js`, csak olvas), a japán szövegrészek HTML-je, furiganával (`ja-html.js`) |
| `es-src/words/wNN.json`, `es-src/small-words.json`, `es/words.json`, `js/spanish/index.js`, `tools/build-es.mjs`, `tools/es-ipa.mjs` | A spanyol szókártyák (rejtett, a fejlesztői ágon). Az `es-src/` a szerkesztendő forrás: egy hét egy fájl, leckénként 12 szó; a `topics.json` a témakörök neve; a `small-words.json` a példamondatok funkciószavai, nevei és a tanult szavakhoz hasonló gyakori szavak. A `node tools/build-es.mjs` ellenőriz, és csak hibátlan forrásból ír: a kiejtést a `tools/es-ipa.mjs` adja a helyesírásból (kivétel: a szó `ipa` mezője), és frissíti a `docs/SPANYOL-ATNEZES-SZAVAK.md` táblázatát is. Az `es/` nincs előtöltve, csak az index (fájl, kivonat, darabszám). Az `id` állandó, mert a haladás ehhez kötődik: szövegjavításnál sem változhat |
| `js/spanish/words.js`, `js/spanish/cards.js` | A spanyol szavak az appban (rejtett, a fejlesztői ágon). `words.js`: a letöltés, a szavak beépítése a tanuló adataiba, a válaszellenőrzés szójegyzéke. `cards.js`: ami a kártyákon, a szólapon és a válasz után csak spanyolul van (IPA, nőnemű alak, többes szám, hat jelen idejű alak, regionális változat, hibajelzés, ékezetgombok) |
| `es-src/verbs.json`, `es-src/verb-forms.txt`, `es/verbs.json`, `js/spanish/conjugate.js`, `js/spanish/check.js` | A spanyol igeragozás (rejtett, a fejlesztői ágon). `verbs.json`: igénként csak az, ami szabályból nem jön ki (tőhangváltás, rendhagyó alakok); a `node tools/build-es.mjs` ebből és a szókártyákból írja az `es/verbs.json`-t. `verb-forms.txt`: kézzel írt, átnézett alaklista, ehhez méri a teszt a motort; **új igénél mindkettőt kézzel kell bővíteni**, a listát nem a motorból másolva. `conjugate.js`: ige, igeidő és személy → alak, másik jó alak, magyarázat; és egy alakról megmondja, micsoda. `check.js`: pontos válaszellenőrzés (elírás rossz, a hiányzó ékezet csak akkor jó, ha nem lesz belőle másik szó) |
| `es-src/grammar.json`, `es-src/lessons/wNN.json`, `es/grammar.json`, `es/lessons/esNNN.json`, `tools/es-lessons.mjs` | A spanyol nyelvtani magyarázatok és leckefeladatok (rejtett, a fejlesztői ágon). Az `es-src/` a szerkesztendő forrás; a magyar szövegben a spanyol részt `{…}` jelöli. A `node tools/build-es.mjs` csak hibátlan forrásból ír, és frissíti a `docs/SPANYOL-ATNEZES-NYELVTAN.md` táblázatait is. Az ellenőrző szabályai (`tools/es-lessons.mjs`): csak tanult szó és nyelvtan (kivétel: az elem vagy a feladat `odd` listája), egyeztetés, magyarázat, egyedi azonosító, kirakható szórend, hosszról nem felismerhető válasz. **A feladat azonosítója állandó** (a haladás ehhez kötődik): új feladat a lecke végére kerül, meglévő azonosító alá nem kerülhet másik feladat |
| `js/spanish/lessons.js`, `modules.js`, `practice.js`, `tasks.js`, `progress.js`, `stats.js` | A spanyol gyakorlómodulok (rejtett, a fejlesztői ágon). `lessons.js`: a nyelvtan, az igék és a tizenkét lecke letöltése a szavak után, a háttérben; a `lexi:es-course` esemény szól a képernyőknek. `modules.js`: a kártyák a Modulok képernyőn, a modulok oldala (`esmodule`), a nyelvtani magyarázat (`esgrammar`), a közös beállítások (`practiceOptions.modules`). `practice.js`: a közös kör (`esquiz`), a hibajelzés, a kör vége, a folytatás. `tasks.js`: tiszta számítás: a kérdések kiválasztása és sorrendje, a rossz lehetőségek. `progress.js`: a haladás írása és olvasása (`globalStats.conj`, `grammar`, `tasks`). `stats.js`: a Statisztika „Nyelvtan és ragozás” kártyája spanyolul (a kártyát a `js/stats/grammar-stats.js` tartja) |
| `reading-src/*.txt`, `reading/<id>.json`, `reading_index.js` | V13.176: az olvasmányok jegyzet-forrása (szerkesztendő), a belőle generált szövegek (az olvasó tölti le) és az indexük (indításkor töltődik, `READING_INDEX`, Olvasmányok 2.0: mellette a szövegek szólistája, `READING_WORDS`); a `tools/build-reading.mjs` állítja elő, a szintek ellenőrzése a `tools/reading-lib.mjs`; V13.177: a `reading-src/extra/*.txt` kiegészítő réteg (jelentésválasztás, nyelvtani megjegyzések, kérdések) |
| `js/features/strokes.js` | vonássorrend a tanuló / ismétlő kártya hátoldalán (lusta betöltés, rajzolás, újrajátszás) |
| `word_notes.js` | a japán szavak kézzel írt tudnivalói (`WORD_NOTES`, kana szerint: `pos`, `use`, `watch`, `rel`), klasszikus script, mind a 48 Dekiru-leckéhez (1. könyv: 1–24., 2. könyv: 25–48., tíz adagban) és az alapszótár szavaihoz, az N3 szókincshez témakörönként (1–2. adag: az összes ige, 3. adag: a melléknevek, 4. adag: a határozószók és kötőszók, 5. adag: a jövevényszavak, 6. adag: munka és gondolkodás, 7. adag: tárgyak és iskola, 8. adag: társadalom, gazdaság, kommunikáció, 9. adag: természet, időjárás, állatok, idő, 10. adag: ételek, egészség, testrészek, 11. adag: érzelmek, kapcsolatok, emberek, kultúra, 12. adag: helyek, közlekedés, utazás, irányok, 13. adag: mindennapi élet, bolt, szórakozás, sport, udvariasság, színek és a maradék; ezzel az N3 szókincs teljes); a `tests/word-notes.test.js` ellenőrzi |
| `js/features/word-info.js` | szómagyarázat: „i” gomb a kártyák hátoldalán, a Figyelj sor, a hibás válasz utáni magyarázat és az alulról nyíló lap (`openWordInfo`) |
| `js/practice/lesson-test.js` | Lecke-zárás (japán): egy lecke szavai egyszer, vegyes kérdésfajtával (`mix`: szavanként `meaning` / `reverse` / `typed` / `listen`, a motor `applyLessonTestKind()`-dal állítja be a típust és az irányt). V13.124: csak akkor indul, ha a lecke minden szava megtanult (`lessonReadiness()`: `total`, `learned`, `missing`, `ready`); a hallás kihagyható (`startLessonTest(lecke, { listen })`, a beállítás `practiceOptions.lessonTestListen`). Az első kör eredménye `globalStats.lessonTests[lecke] = { date, pct, total, best, attempts, history: [{ date, pct, total, listen }] (legfeljebb 12), missed: [{ id, kind }] }`; a V13.124 előtti bejegyzésnek nincs `history`-ja, az egyetlen ismert próbálkozás lesz az első eleme. 90%-tól lezárt; az első lezárásért egy konzisztencia-visszaállítás jár (`grantRestore()`). V13.175: a zárás részkörökben halad, a folyamat a `globalStats.lessonTestRuns[lecke]`-ben (lásd: Lecke-zárás részkörökben); `lessonTestState(lecke)` (`waiting`, `ready`, `progress`, `fix`, `changed`, `closed`), `startLessonTest` (a meglévő folyamatot folytatja, `restart: true` újat kezd), `recordLessonTestAnswer` (a motor `recordAnswer`-e hívja), `finishLessonTestRound` (a kör vége), `checkLessonTestRun` (a helyi mentés ellenőrzése a tartós folyamattal szemben) |
| `js/practice/lesson-test-run.js` | V13.175: a zárás folyamatának tiszta magja, DOM és állapot nélkül: `chunkSizes` / `chunksOf` (10-esével, az 1–2 szavas maradék az előző részkörbe), `lessonTestNeed(összes)` (a 90% egész számokkal, felfelé kerekítve), `createRun`, `checkRun` (a tárolt folyamat ellenőrzése: `ok`, `changed`, vagy hibás), `runProgress`, `nextRoundIds`, `answerRun`, `recordAssessment` és `updateAttempt` (az eredmény), `KINDS` és `kindFor` (a kérdésfajták) |
| `js/practice/lesson-tests-screen.js` | V13.124: a Lecke-zárások képernyő (`#screen-lessons`, a Gyakorlás alatt): lista könyvenként, egy lecke részletei (hiányzó szavak, hallás kapcsoló, indítás, eredmények). Belépés: `openLessonTests(lecke?)`, a belépő sor (`lessonTestsEntryHtml()`) a Gyakorlás fülön mindig, a Statisztika Dekiru-fülén a leckelista fölött; a zárás innen `origin: 'lessons'`-szel indul, a végén ide tér vissza. V13.175: a folyamatban lévő zárás kártyája (`.lt-run`: a haladás, a sáv a 90%-os jellel, a jelmagyarázat, Folytatás vagy Hibás szavak javítása, Újrakezdés helyben megerősítve), a lista állapotai (`is-closed`, `is-progress`, `is-fix`, `is-ready`, `is-waiting`), a megváltozott szólista jelzése |
| `js/features/streak.js` | konzisztencia (`calcStreak`), heti pöttysor; V13.101: visszaállítás. `keptOn()`: a nap a `studyDays` vagy a `restoredDays` (módonként a `globalStats`-ban) alapján megvan; `restoreWindow()`: csak ha tegnap kimaradt és tegnapelőtt megvolt; `applyRestore()`: minden módban, ahol ugyanez a nap szakította meg, `restoredDays[nap] = true`, és egy alkalom fogy. A keret közös: `appData.japanese.globalStats.streakRestores` (hiányában 1, a kezdő ajándék). A visszaállított nap a statisztikába nem kerül (`studyDays` érintetlen). A Kezdőlap sora a `habit/home.js`-ben (`streakRestoreHtml`, `restoreStreak`), teszt: `tests/streak-restore.test.js` |
| `course/<id>.json`, `course_index.js` | V13.148: a leckék, a NihonCore tananyaga 1:1-ben (`l0` előkészítő, `l1`–`l48` a Dekiru leckéi, `k1`–`k8` kiegészítő). Egy fájl egy lecke, kézzel szerkeszthető: `{ id, no, book, badge?, kicker?, label?, title, lead, cando, intro, dialogue: { title, scene, lines: [{ who, jp, romaji, hu }], notes }, points: [{ title, sub, pattern, body, more?, tables?, notes?, examples: [{ jp, romaji, hu, note? }], mistakes?, tip? }], phrases, words, culture, reading, quiz: [{ point?, q, jp?, a, wrong, why }], ownOnly? }`. Furigana `漢字[かな]`, hullámvonal `～`, a szövegben csak `<b>` és `<i>`. A `course_index.js` (`COURSE_INDEX`, klasszikus script, indításkor töltődik) GENERÁLT: `node tools/build-course.mjs` írja a leckékből (leckénként a fejléc, a tartalom kivonata `h`, V13.173 óta a tartalmi lapok kulcsai `laps` (a lapkövetés mércéje, a `features/course-laps.js` számolja), és a pontok a gyakorláshoz: `pattern` = a pont címe, `name`, `ex`, `watch`); lecke módosítása után újra kell futtatni (a `tests/course-data.test.js` ellenőrzi). Az átvétel: `node tools/build-course.mjs --import <NihonCore js/data/course.js>`. A régi `grammar_notes.js` V13.148-ban kivezetve |
| `grammar_n3.js` | V13.134: N3 nyelvtan témakörönként (`GRAMMAR_N3`, `[{ id, title, points }]`, a pontok formája mint fent), klasszikus script; csak a Dekiruban nem szereplő szerkezetek (a teszt tiltja a leckék mintáinak ismétlését, kivéve a másik jelentést tanító ～ため(に) és ～によって alakot, és V13.148 óta azt az öt szerkezetet, amelyet a NihonCore leckéi is tanítanak: `ALSO_IN_LESSONS`). Furigana csak a mintában és a példában: `漢字[かんじ]`, minden kandzsin; a magyar szövegben a japán rész kanával áll. Öt adagban készült (V13.134–V13.138): 17 témakör, 147 szerkezet |
| `kanji_notes.js` | a kandzsik kézzel írt jegyzetei (`KANJI_NOTES`, kandzsi → `{ parts, mn, kun, on }`: részek, emlékeztető kép, teljes kun alakok, on olvasat példával), klasszikus script, a kandzsi-leckék sorrendjében adagonként (1. adag: 1–5. lecke, 60 N5 kandzsi; 2. adag: 6–10. lecke, N5 és N4; 3. adag: 11–15. lecke, N4; 4. adag: 16–20. lecke, N4; 5. adag: 21–25. lecke, N4 és N3; 6. adag: 26–30. lecke, N3; 7. adag: 31–35. lecke, N3; 8. adag: 36–40. lecke, N3; 9. adag: 41–45. lecke, N3; 10. adag: 46–52. lecke, N3 és a lecke 7 N2 kandzsija; a lecke nélküli 無 is; ezzel mind a 618 N5–N3 kandzsi kész; N2: 11. adag: 53–57. lecke; 12. adag: 58–62. lecke; 13. adag: 63–67. lecke; 14. adag: 68–72. lecke; 15. adag: 73–77. lecke; 16. adag: 78–83. lecke, a lecke 6 N1 kandzsijával; ezzel mind a 373 N2 kandzsi kész, 997 jegyzet; N1: 17. adag: 84–88. lecke; 18. adag: 89–93. lecke; 19. adag: 94–98. lecke; 20. adag: 99–103. lecke; 21. adag: 104–108. lecke; 22. adag: 109–113. lecke; 23. adag: 114–118. lecke; 24. adag: 119–123. lecke; 25. adag: 124–128. lecke; 26. adag: 129–133. lecke; 27. adag: 134–138. lecke; 28. adag: 139–142. lecke és a 16 lecke nélküli N1 kandzsi; ezzel mind az 1715 kandzsi kész); a `tests/kanji-notes.test.js` ellenőrzi |
| `js/features/grammar.js`, `js/features/course.js`, `js/features/course-reader.js` | a nyelvtan olvasója (V13.62 óta teljes képernyős, lapozható): egység N3 témakör (`'n3-' + id`) vagy lecke (V13.148: a Dekiru leckéi számmal, az előkészítő és a kiegészítő leckék `'l0'`, `'k1'` … kulccsal; `courseKey` alakít). Az olvasó lapokkal dolgozik (`{ kind, main, no, glyph, name, sub, kicker, romaji?, point?, quick?, html() }`): N3-nál szerkezetenként egy, leckénél a `course-reader.js` `buildCourseLaps`-e adja (áttekintés, párbeszéd, megjegyzések, szerkezetenként szabály + példák + gyors kérdés, kifejezések, szavak, kultúra, összefoglaló). `course.js`: a lecke betöltése (`loadCourseLesson`: `course/<id>.json?v=<h>`, tárolva), `prefetchCourse` (a Nyelvtan képernyő első megnyitása után mind, háromszor párhuzamosan), `courseLabel`. Az `openGrammar` Promise-t ad (betöltés, hiba, Újra); a lecke legutóbbi lapja a `localStorage` `lexi_course_pos_v1` kulcsán (eszközönként). A gyors kérdés (`courseQuickPick`) blokkolja a továbblépést, a válasz `logActivity`-vel a napi naplóba megy; a romaji (`practiceOptions.courseRomaji`) és a „Csak japánul” (`courseDlgJp`) a japán gyakorlás beállításai közt az eszközön marad (a beállítások nem szinkronizálnak a felhővel). Sor a Gyakorlás fülön (egy lecke kiválasztva, a Lecke-zárás fölött) és a Nyelvtan belépője (`grammarEntryHtml`; V13.173: „N3: 1 / 17 elolvasva · Leckék: 2 / 57 elsajátítva”). Az N3 témakörnél a Befejezés elolvasottnak jelöl: japán `globalStats.grammarRead` (kulcs → nap), és `lexi:grammar-read` eseményt küld. V13.173: a leckénél a Befejezés, a kör indítása és a gyakorlás már nem jelöl; a lapkövetés (`noteCourseLap` a `renderStep`-ben, a gyors kérdésnél csak a válasz után) a `lesson-status.js` `noteLapSeen`-jét hívja, és amikor az utolsó hiányzó lap is megvan, a `courseContentDone` írja a `courseContent` napját (a `grammarRead`-et csak akkor, ha még nincs), a napi küldetés („Olvasd végig”) és a „Tananyag teljesítve” értesítő ekkor jön. A lapok kulcsot kapnak (`id`: `overview`, `dialogue`, `rule:0`, `quick:0` …, `rounds`); a `buildCourseLaps` `{ laps, mains, required }`-ot ad (`required`: minden lap az Ellenőrizd magad nélkül). Az `openGrammar(kulcs, 'unseen')` az első meg nem nyitott lapon nyit. A service worker a leckéket külön, verziófüggetlen cache-ben (`lexilearn-course-1`) tartja; ha egy lecke új kivonattal jön, a régit eldobja |
| `js/features/course-quiz.js`, `js/features/course-text.js` | V13.149: a lecke körei (`#screen-course-quiz`, képernyő `coursequiz`, azonosítók `lq-` előtaggal; a `cq-` a ragozási köré). A kör fajtái (`ROUND_KINDS`): `check` (10 kérdés: 6 a lecke `quiz`-éből, 4 a példamondatokból és kifejezésekből generálva, felváltva japán → magyar és magyar → japán; `ownOnly` leckénél csak a sajátok), `listen` (10 példamondat, ha legalább 8 van: `canListen`), `read` (a `reading`, ha van szövege és legalább 3 kérdése: `readingOf`; a kérdések sorrendben). Belépés: `startCourseRound(kulcs, fajta)` a grammar.js-ben (csak betöltött leckénél; ha az olvasó nyitva, bezárja; V13.173 óta nem jelöl elolvasottnak), a `runCourseRound` rajzol; a Vissza a `setCourseQuizResume`-mal beállított függvénnyel az olvasót az „Ellenőrizd magad” lapon nyitja. Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; az eredmény a japán `globalStats.courseRounds[lecke id][fajta]` = `{ best, last, n, t, passed }` (százalék, nap; `PASS` = 60), a „Hibáim újra” kör nem eredmény, a félbehagyott sem. V13.173: az ellenőrző körnél `m` is: az első legalább 80%-os kör napja, amely későbbi, mint a `passed` (`masteryOf`; megmarad, a régi eredményből a `t` igazolhatja). Az összesítő (`finish`) a lecke állapotából rajzol: cím, megjegyzés (`stepNote`), egy fő gomb, a következő lépés (`stepAction`: `courseQuizContent`, `courseQuizGo('check')`, `courseQuizNextLesson`), a blokk (`lessonStatusHtml`); az útról indított körnél a lecke saját következő lépése, a kiegészítő körök és a Lecke-zárás sora elmarad. `course-text.js`: a lecke szövegének segédei (`ja`: furigana `漢字[かな]` → ruby, `＿` → üres hely; `rich`, `plain`, `hasJa`, `say`, `shuffle`), az olvasó és a kör közösen használja. V13.172.1: itt a Romaji kapcsoló is (`romajiOn`, `romajiToggleHtml`, `toggleCourseRomaji`; az olvasóból költözött, a `#grammar-modal` és a `#screen-course-quiz` `show-romaji` osztályát állítja). A kör kártyáján a gomb ott, ahol a lecke saját romajija megvan (`romajiMap`: példamondatok, kifejezések, párbeszéd, szavak a japán szöveg szerint; `cardRomaji`): a példamondatból készült kérdés japán mondata, a japán lehetőségek (csak ha mindnek van) és a hallott mondat leírva. Gépi átírás nincs (a „では” így „deha” lenne): a saját kérdéseknél és az olvasmánynál nincs gomb |
| `js/features/course-laps.js` | V13.173: a lecke tartalmi lapjainak kulcsai (`courseLapIds(lecke)`, `courseQuickExists(lecke, pont)`), importok nélküli tiszta modul. A `tools/build-course.mjs` ebből írja az index `laps` mezőjét; a sor megegyezik az olvasó `buildCourseLaps` `required`-jével (a `tests/course-laps.test.js` mind az 57 leckén ellenőrzi) |
| `js/features/lesson-status.js` | V13.173: a lecke állapota (levél modul: csak a core-t, a `course.js`-t és az util-t használja). `lessonStatus(kulcs)` → `{ id, key, content: { done, date, seen, total }, check: { done, date, best, last, n }, masteryRound, mastered, masteredOn, masterToday, extra: { listen, read } }`; `lessonStatuses(kulcsok)` egy beolvasással; `lessonNextStep(st)` (content, check, master, next, done); `noteLapSeen`, `firstUnseenLap`, `courseContentDay` (a lapkövetés csak az index `laps` listájában szereplő kulcsokat fogadja el); a közös blokk (`lessonStatusHtml`: `heading`, `go`, `extra`, `words`) és a lista sora (`lessonStatusLine`). A Lecke-zárás tájékoztató sorát a `lesson-test.js` regisztrálja (`registerLessonWordsLine`), így a modul nem függ tőle. Részletek: „A lecke állapota (V13.173)” |
| `js/kana/data.js`, `js/kana/store.js`, `js/kana/views.js`, `js/kana/quiz.js` | V13.139: a Kana mód. `data.js`: a 214 jel (csoport, sor, oszlop, romaji, elfogadott átírások, hangzás-kulcs, hasonló alakúak, `distractorPool`). `store.js`: a haladás a japán `globalStats.kana`-ban (`items`: jelenként egymás utáni helyes, helyes, hibás, nap, előzmény; `totals`: írás × kérdésfajta; `rounds`), a beállítások a japán `practiceOptions.kana`-ban; `questionPool` és `buildQuestions` (okos vagy véletlen). `views.js`: Kezdőlap (tábla), Gyakorlás (beállítások), Kanák kiválasztása (`#screen-kana-select`), Statisztika, V13.140-től a kana lapja (`#kana-info-modal`: vonássorrend, kiejtés, a sor írása). `quiz.js`: a kör (`#screen-kana-quiz`) és a vége; V13.140-től az írás-kérdés (`dir: 'write'`) a `practice/writing.js` rajzfelületével (`writingPadHtml`, `initWriting`), és a sor írása (`startKanaWriteRow`). A `kana` nincs a `MODES`-ban (nem szavas mód, nem mentődik és nem szinkronizál külön), csak `appData.kana` és `MODE_LABELS.kana`; a `renderHome` / `renderDashboard` / `renderStats` Kana módban a kana nézetet rajzolja, a `body.mode-kana` rejti a szavas tartalmat. A kana kör nem ír a napi naplóba és a `studyDays`-be. V13.162, a NihonCore kana trénerével (`pages/kana.html`, `initKanaPage`, `js/data/kana.js`) összevetve: a NihonCore 104 jele írásonként mind megvan (a LexiLearnben több: a ぢゃ sor), a négy módjából a Felismerés, a Fordítva és a Beírás már megvolt (olvasás, felismerés, gépelés), a **Párosító** új kérdésfajta: `DIRS.match`, a `store.js` `kanaMatchBoards` (legfeljebb `KANA_MATCH_SIZE` = 5 jel, kiegyenlítve, egy táblán egyedi `sound`; ami egyedül maradna, szabad helyre, cserével vagy egy nagyobb tábla jelével új táblára kerül, és csak ha így sem megy, `singles`) és `kanaWithBoards` (a `buildQuestions` kimenete: a párosítás-kérdésekből `{ ch, dir: 'match', board }`, a pár nélküli jel olvasás vagy felismerés), `kanaQuestionWeight` (a számlálóhoz); a `quiz.js` `renderMatchQuestion`, `kanaMatchPick(side, i)`, `finishMatch` (a tábla minden jele egy válasz, `recordKanaAnswer(ch, 'match', ok)`, a totals kulcsa `h-match`), a Nem tudom (`matchDontKnow`), a Hibásak újra táblán. A NihonCore visszajelzéséből a rossz válasz magyarázata (`whyHtml`, gépelve a `data.js` `kanaReaderOf(script, typed)`); az összetéveszthető csoportjaiból ami nálunk nem volt, a `LOOKALIKES_MORE` (a saját csoportok után, második szinten; egy jel minden csoportja számít); az átírásaiból a dji és dzu (`ALT.di`, `ALT.du`). Nem jött át: a pontszám, a sorozat, az emojik, a 80%-os „megy” szabály (a LexiLearné a 3 egymás utáni helyes), a „Mindkettő” tábla (nálunk írásonként külön fül) |
| `js/features/grammar-match.js`, `js/features/grammar-practice.js` | V13.141: nyelvtan gyakorlás. `grammar-match.js` (tiszta, DOM nélkül): `patternForms` a mintából keresőalakokat képez (a ／ és ・ mentén, ～, szóköz, magyar szavak és zárójel nélkül, részenként, ragozott tövekkel: ます → ました, 込む → 込ん, する → し, だ / です / か nélkül; a helyőrzős A は B です típusú minták csak háromjegyű szavakkal, ezért többnyire kimaradnak; néhány kivétel az `OVERRIDES`-ban), `findPattern` megkeresi a példában (szóköz nélkül, a kandzsis és a furigana kanás alakján is) és a jelek tartományát adja, `sentenceHtml` üres hellyel, kiemeléssel vagy a helyes rész kiemelésével rajzolja. `grammar-practice.js`: gyakorolható szerkezetek egységenként, a kör (`#screen-grammar-quiz`), a kérdések (jelentés: más szerkezetek nevei, előbb ugyanabból az egységből; kiegészítés: más egységek mintái, a rokon alakok nélkül), a haladás a japán `globalStats.grammarPractice`-ben (`items`: `egység|minta` → egymás utáni helyes, helyes, hibás, nap; `rounds`), a beállítások a japán `practiceOptions.grammar`-ban (`type`, `scope`). Minden válasz `logActivity`-vel a napi naplóba megy és a `studyDays`-be (a felhasználó döntése). V13.147: a több részes minta (`～を ～ます`) sorozatként is keresőalak (`findSequence`: az utolsó rész előfordulásaiból visszafelé, a részek között legfeljebb `MAX_GAP` jel, az egyjegyű partikulák (`PARTICLES`) csak szóhatáron), a ます / です típusú általános részek (`GENERIC`, ragozott alakjaik a `GENERIC_ALT`-ban) magukban nem keresőalakok; a `findPattern` szegmenseket ad (`segs`, `key`: jellemző-e), a `sentenceHtml` szegmensenként emel ki, és kiegészítésnél csak a jellemző részt teszi üres hellyé. Kiegészítésnél válasz előtt a címke `N3 · Kiegészítés` / `Leckék · Kiegészítés` (a rossz válaszok más egységekből jönnek, az egység neve elárulná). V13.148: a leckék pontjai a `COURSE_INDEX`-ből; az előkészítő lecke (`own`) nem gyakorolható; a `…` is részhatár a mintában. A korábbi Dekiru-jegyzetek szerinti gyakorlási haladás (`egység|minta` kulcsok) a régi mintákra mutat, az új leckéknél elölről indul |
| `js/conj/engine.js`, `js/conj/practice.js` | V13.145: ragozás gyakorló. `engine.js` (tiszta): `conjBase` (a bejegyzésből a tő: zárójeles környezet, (な), kettős alak; a ～ toldalék nem), `classify` (a szómagyarázat `pos`-ából: u, ru, suru, kuru, iku, honor (いらっしゃる), iadj, naadj; a kétféle csoportú szó, pl. きる, nem), `conjugate` (az alakok: ます-csoport, て, ない, た, なかった, たい, szándékos, lehetőség, ば, szenvedő, parancsoló, műveltető; melléknév: tagadó, múlt, múlt tagadó, て), `allowedForms` (az állapotigék és az udvarias igék csak a valódi alakjaikat kapják), `accepted` (ではない is), `withKanji` (a kandzsis alak, ha az okurigana egyezik), `explain` (a szabály egy mondatban), `distractors` (a másik csoport szabálya, rossz て-hangváltozás, más alak). `practice.js`: a képernyő (`#screen-conj`), a kör (`#screen-conj-quiz`), a haladás a japán `globalStats.conjugation`-ben (`items`: `kana|alak` → egymás utáni helyes, helyes, hibás, nap; `totals` csoportonként; `rounds`), a beállítások a japán `practiceOptions.conj`-ban (`groups`, `scope`, `input`). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; a szavak `stats`-ához nem nyúl |
| `js/conj/verbs.js`, `tools/import-conj-verbs.mjs` | V13.150: a ragozás alapigéi, a NihonCore Ragozó modul igelistája 1:1-ben (`CORE_VERBS`, 168 ige: `{ id, kanji, kana, cls, level, theme, hu, pseudo?, ex: { jp, romaji, hu }, note? }`; a `cls` a LexiLearn ragozási osztálya: u, iku (行く), honor (くださる), ru, suru, kuru; `pseudo`: ál-ru-ige). Átvétel: `node tools/import-conj-verbs.mjs <NihonCore js/data/verbs.js>`; utána kézzel szerkeszthető. A motor bővítése (`engine.js`): `causpass` alak (`accepted`: az u-ige rövid ～される alakja is, a す-végűeknél nem), `split` (tő + toldalék, u-igénél a sor), `buildable` / `buildOptions` (Építés: a sorváltós alakok, u-igénél öt tő, ru-igénél egy, a toldalék a helyes és négy másik), `diagnose` (a hibás válasz: másik alak, csoport, ál-ru-ige, いく, kis っ, zöngésítés, rossz sor / toldalék / tő, elírás Levenshtein-távolsággal), `charDiff` (jelenkénti eltérés). A gyakorló (`practice.js`): `coreWords` (a kulcs a kana, ha két alapige kanája egyezik, de másként ragozódik, `かえる（帰る）`), a Szavak `core` köre a `practiceOptions.conj.themes` témáival, `input: 'build'`, súgó (`recordConjAnswer(…, hinted)`: helyes, de a sorozat nem nő), a Statisztika és a „Gyakorlás ezekkel” az alapigék kulcsait is ismeri |
| `js/conj/adjectives.js`, `tools/import-conj-adjectives.mjs` | V13.151: a ragozás alapmelléknevei, a NihonCore Melléknév modul listája 1:1-ben (`CORE_ADJECTIVES`, 149: `{ id, kanji, kana, cls, level, hu, ex: { jp, romaji, hu }, note? }`; `cls`: iadj / naadj; az いい-kivétel a kanából jön: `isIi` az `engine.js`-ben; a かわいい nem tartozik ide, V13.178). Átvétel: `node tools/import-conj-adjectives.mjs <NihonCore js/data/adjectives.js>`. A motor (`engine.js`): `ADJ_FORMS` új alakjai: `pol`, `polneg`, `polpast`, `polpastneg` (csoport `adjpol`), `mod` (csak na-melléknév: ～な), `type` (csoport `adjtype`; a válasz a típus neve: `i-melléknév` / `na-melléknév`, nem kana); a toldalékok egy táblában (`ADJ_SUFFIX`); `accepted`: じゃありません / じゃないです / ではないです, くありません; a csapdák a kért alak csoportjából; `split` / `buildable` / `buildOptions` a melléknevekre (a tő `{ col, kana, label }`, az いい-nél két tő; a `note` a tő sorának magyarázata minden szófajnál); `diagnose`: いい-kivétel, hiányzó な, hiányzó です, melléknév-tévesztés. A gyakorló (`practice.js`): `coreWords` az igék és a melléknevek (a melléknév témája a típusa), a témák közt `iadj` és `naadj` (alapból be), a típuskérdés mindig két gomb, a változat kiírása, `toKanaInput`: romajinál でわ → では; azonos kulcsnál (きれい) a Statisztika és a „Gyakorlás ezekkel” az alapszót veszi, ha ugyanúgy ragozódik |
| `js/counter/data.js`, `js/counter/engine.js`, `js/counter/practice.js`, `tools/import-counters.mjs` | V13.152: Számlálók, a NihonCore Számláló Szavak modulja 1:1-ben. `data.js` (átvétel: `node tools/import-counters.mjs <NihonCore js/data/counters.js>`, utána kézzel szerkeszthető): `COUNTERS` (12: `{ id, jp, romaji, hu, desc, readings: { 1–10: { kana, change? } } }`; `change`: native, yo-form, sokuon-p / -s / -k, rendaku-b / -z / -g), `CATEGORIES` (5), `ITEMS` (102: `{ id, hu, jp, level, primary, alt? }`); az emoji és a romaji elmarad, a gondolatjel helyén kettőspont. `engine.js` (tiszta): `reading`, `accepted` (じっ- a じゅっ- mellett, ななにん), `acceptedFor` (a tárgy minden számlálójával: kana → számláló), `written` (3本, 三つ), `naive` (a hangváltozás nélküli alak), `explainChange`, `options` (a NihonCore csapdái: naiv vagy más rendhagyó olvasat, más szám, a つ vagy a 枚 / 本, a tárgy egyetlen elfogadott olvasata sem csapda), `diagnose` (3階 / 3回, a naiv alak a változás fajtájával, hiányzó kis っ, hiányzó p-hang, másik számláló, másik szám, elírás), `counterMistake` (két lépésnél). `practice.js`: a képernyő (`#screen-counter`), a kör (`#screen-counter-quiz`), a haladás a japán `globalStats.counters`-ben (`items`: `számláló|szám` → egymás utáni helyes, helyes, hibás, nap; `totals` számlálónként; `rounds`), a beállítások a japán `practiceOptions.counter`-ben (`counters`, `input`: choice / two / type). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; súgóval helyes, de a sorozat nem nő. Hibajavítás (BUG-001, BUG-002): a tárgy további számlálójával (ペン: つ) adott válasz eddig az elsődleges számláló haladásába került (`hon|3`), és a visszajelzés (a helyes alak, a felismerés, a szabály) is az elsődlegesé volt. Most egy értelmezés (`interpretAnswer` az `engine.js`-ben) adja a használt számlálót: két lépésnél a választott (ha illik a tárgyhoz, és az olvasat az övé; a tárgyhoz nem illő számlálónál a kérdés számlálója a hibás), gépelésnél és választósnál a beírt alakból (`attemptedCounter`: az elfogadott olvasat, a naiv alak, egy másik szám, vagy legfeljebb két jel eltéréssel egyértelműen közelebb; választósnál csak a lehetőségek közt szereplő számlálók). Ebből jön a haladás kulcsa (`tsu|3`), a helyes alak, a felolvasás, a `diagnose` mért számlálója (`target`; nélküle a korábbi működés), a szabály, a számláló leírása, és a kör végén a hibák, a begyakoroltak és a számlálónkénti sorok |
| `js/datetime/data.js`, `js/datetime/engine.js`, `js/datetime/practice.js`, `tools/import-datetime.mjs` | V13.153: Dátum és idő, a NihonCore Dátum & Idő modulja 1:1-ben. `data.js` (átvétel: `node tools/import-datetime.mjs <NihonCore js/data/datetime.js> <NihonCore js/data/core.js>`, utána kézzel szerkeszthető): `DT_CATEGORIES` (10: `{ id, name, hint, on }`; alapból a hónapok, a napok, a hét napjai és az időpontok), `DT_ITEMS` (289: `{ id, cat, kanji, kana, romaji, hu, num?, short?, unit?, irregular?, change?, naive?, alt?, composite?, imperial? }`); az emoji elmarad, a gondolatjel helyén kettőspont, „irregular” helyett „rendhagyó”, a számtartomány nagykötőjellel. `engine.js` (tiszta; a harness miatt `dt` előtagú nevek): `dtAccepted` (a második helyes olvasattal), `dtMatch` (gépelésnél az adat romajija is: a kinyoubi kanája きにょうび lenne), `dtNaive` (a rendhagyó elem „szabályos” alakja: よんがつ, いちにち, いちふん, れいわいちねん; az életkornál és az időtartamnál az adatból), `dtOptions` (a NihonCore csapdái: a naiv alak, az azonos számlálójúak, a kategória többi olvasata; a relatív kifejezéseknél az azonos tövűek és toldalékúak), `dtBuildParts` / `dtBuildOptions` (számrész és egység; öt számrész, köztük a naiv alaké, négy egység, a perceknél ふん és ぷん), `dtExplain` (a szabály egy mondatban), `dtDiagnose` (rendhagyó olvasat, ugyanannak a kategóriának másik eleme, másik kategória, hiányzó kis っ, hiányzó hosszú hang, elírás). `practice.js`: a képernyő (`#screen-datetime`), a kör (`#screen-datetime-quiz`), a haladás a japán `globalStats.datetime`-ban (`items`: azonosító → egymás utáni helyes, helyes, hibás, nap; `totals` kategóriánként; `rounds`), a beállítások a japán `practiceOptions.datetime`-ban (`cats`, `input`: choice / build / type). Építésnél a nem építhető kifejezés választós. Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; súgóval helyes, de a sorozat nem nő |
| `mondat/sentences.json`, `js/sentence/data.js`, `js/sentence/engine.js`, `js/sentence/practice.js`, `tools/import-sentences.mjs` | V13.157: Mondat-Mester, a NihonCore Mondat-Mester modulja 1:1-ben. Átvétel: `node tools/import-sentences.mjs <NihonCore js/data/sentences.js> <NihonCore js/data/core.js>`; ez írja a `mondat/sentences.json`-t (627 mondat, soronként egy: `{ id, level, lesson?, translation, tokens: [{ type: word / particle / verb, jp, romaji, hu?, role?, kana?, semantic? }], metadata: { function, form, tense, register } }`; kézzel szerkeszthető, de utána újra kell futtatni az átvételt vagy kézzel frissíteni a kivonatot) és a GENERÁLT `data.js`-t (`SENTENCES_URL`, `SENTENCES_HASH` = a JSON sha1-ének első 10 jele, `SENTENCE_COUNT`, `SENTENCE_LEVELS`, a 16 partikula `PARTICLES: { id, jp, romaji, hint, short, explain }` és a 8 hibaszabály `ERROR_RULES: { put, role?, expected?, verbs?, message }`). A szövegek a LexiLearn tipográfiájával (gondolatjel helyett kettőspont vagy pontosvessző, „…” idézőjel, a kiemelés `**X**`, HTML nélkül). `engine.js` (tiszta): `filterSentences` (szint, mód, `fn` / `tense` / `reg`; a partikula-módban csak a kitölthető mondatok, `particleSolvable`), `sentenceFunction` (az N4 részletes funkció-címkéi a három alapértékre), `slotIndices`, `checkParticles`, `analyseSlot` (a rossz és a helyes partikula, `explainRole`: az adat minden szerepére saját mondat, és a hibaszabály), `extractPhrases`, `validatePuzzle` (az eredeti sorrend mindig jó; összetett állítmánynál az első igétől kötött; különben az ige helye, a partikula helye, a „szó + partikula” párok). `practice.js`: a képernyő (`#screen-sentence`), a kör (`#screen-sentence-quiz`); a mondatok az első megnyitáskor `fetch`-csel (`mondat/sentences.json?v=<hash>`), hibánál Újra (magától nem ismétel). A haladás a japán `globalStats.sentences`-ben (`items`: `mód|azonosító` → egymás utáni helyes, helyes, hibás, nap; `totals` módonként; `rounds`, legfeljebb 40), a beállítások a japán `practiceOptions.sentence`-ben (`level`, `mode`, `fn`, `tense`, `reg`, `count`, `romaji`, `hu`). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be. A service worker a mondatokat a leckék tárában (`lexilearn-course-1`) tartja |
| `mondat/listening.json`, `js/listening/data.js`, `js/listening/engine.js`, `js/listening/practice.js`, `tools/import-listening.mjs` | V13.158: Hallás & Kiejtés, a NihonCore Hallás & Kiejtés modulja 1:1-ben. Átvétel: `node tools/import-listening.mjs <NihonCore js/data/audio.js> <NihonCore js/data/core.js> <NihonCore js/data/grammar.js>`; ez írja a GENERÁLT `data.js`-t (`AUDIO_LESSONS`: 134 hanganyag `{ id, text, romaji, hu, category, difficulty, traps, pairWith? }`, `AUDIO_CATEGORIES` (8; a NihonCore „pair” kategóriája itt Minimális pár), `AUDIO_TIERS` (Kezdő 0,75×, Haladó 0,9×, Profi 1,0×), `AUDIO_ERRORS` (long_vowel, sokuon, mora, wrong_choice: cím és üzenet `**…**` kiemeléssel és `{correct}`, `{chosen}`, `{romaji}`, `{meaning}` helyekkel), `PRO_URL`, `PRO_HASH` = a JSON sha1-ének első 10 jele, `PRO_COUNT`, `PRO_LEVELS`) és a `mondat/listening.json`-t (a Mondatok mód 1065 mondata a nyelvtani minták kanás példáiból: `{ id: <minta>_<sorszám>, text, romaji, hu, jlpt, label }`). A szövegek a LexiLearn tipográfiájával (gondolatjel helyett vessző, pontosvessző vagy kettőspont, „…” idézőjel, tizedesvessző, HTML nélkül); az átvétel ellenőrzi az egyedi azonosítót és szöveget, a kölcsönös párokat. `engine.js` (tiszta): `playSpeed` (a választott tempó; lassan 0,6×; Mondatoknál 1,0× és 0,75×; az adaptív lassítás `nextPenalty`-vel, legfeljebb 0,3, legalább 0,55×), `pointsFor`, `lessonWeight` és `pickQueue` (körön belül ismétlés nélkül, adaptívan súlyozva), `choiceOptions` (a pár másik tagja, aztán az azonos kategória), `diagnoseChoice`, `romajiToKana` (a NihonCore táblája, plusz tya/tyu/tyo/zya/zyu/zyo), `answerKana` (kana bevitel is), `repairSpoken` (wa, o, e, zu kiejtés szerint), `toMorae`, `moraDiff`, `classifyDictation` (a csapda: kis っ > hosszú magánhangzó > mora), `errorText`. `practice.js`: a képernyő (`#screen-listening`), a kör (`#screen-listening-quiz`); a Mondatok mód mondatai az első kiválasztáskor `fetch`-csel (`mondat/listening.json?v=<hash>`), hibánál Újra (magától nem ismétel). A haladás a japán `globalStats.listening`-ben (`items`: `mód|azonosító` → egymás utáni helyes, helyes, hibás, nap; `totals` módonként; `groups` kategóriánként, mondatnál szintenként; `traps` a három hangcsapda hibái; `best`, `replays`; `rounds`, legfeljebb 40), a beállítások a japán `practiceOptions.listening`-ben (`mode`, `tier`, `count`: 5 / 8 / 15 / 30, `adaptive`). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be. A service worker a mondatokat a leckék tárában (`lexilearn-course-1`) tartja |
| `mondat/patterns.json`, `js/patterns/data.js`, `js/patterns/engine.js`, `js/patterns/practice.js`, `tools/import-patterns.mjs` | V13.159: Nyelvtani minták, a NihonCore Nyelvtani minták modulja 1:1-ben. Átvétel: `node tools/import-patterns.mjs <NihonCore js/data/core.js> <NihonCore js/data/grammar.js>`; ez írja a `mondat/patterns.json`-t (283 minta, soronként egy: `{ id, label, jlpt, category, lesson?, summary, structure, explanation, contrasts, examples: [{ jp, kana, romaji, hu, cloze: [előtte, utána], answer, tokens }] }`, 1065 példamondat; a furigana `漢字[かな]` jelöléssel) és a GENERÁLT `data.js`-t (`PATTERNS_URL`, `PATTERNS_HASH` = a JSON sha1-ének első 10 jele, `PATTERN_COUNT`, `EXAMPLE_COUNT`, `PATTERN_LEVELS`, `PATTERN_CATEGORIES` (32, a NihonCore rövid jelzésével), `PATTERN_ERRORS` (cím és üzenet `**…**` kiemeléssel és `{correct}`, `{chosen}`, `{summary}` helyekkel), `PATTERN_INDEX`: a minták rövid jegyzéke, hogy a beállítások a betöltés előtt is számoljanak). Az átvétel ellenőrzi a kategóriákat és a rokon mintákat, a furiganát, hogy nincs más HTML, hogy a tokenek összeolvasva a kana mondatot adják, és hogy a kiemelés épen vág. `engine.js` (tiszta; a nevek `pattern…` előtaggal, mert a tesztkörnyezet minden modul exportját egy helyre gyűjti): `activePool` (szint és kategória), `patternItemId` és `exampleItemId` (kiegészítésnél a példamondat az elem), `srsRecord`, `srsQuality`, `srsDue`, `srsBoxes` (Leitner-dobozok: `INTERVALS_DAYS` 0, 1, 3, 7, 14, 30 nap; helyes válasz súgó nélkül +2, súgóval +1, hibánál vissza az elsőbe), `adaptiveWeight` és `pickRound` (körön belül ismétlés nélkül; ütemezésnél az esedékesek előre; adaptívan `PATTERN_ADAPTIVE_MIN` = 10 válasz után súlyozva), `patternOptions` (a rokon minták, aztán az azonos kategória, majd a készlet többi mintája; kis készletnél a teljes listából), `translateTray` (a mondat tokenjei és legfeljebb két csapda, előbb a rokon mintákból), `normKana`, `clozeKana` (romaji vagy kana bevitel), `kanaDiff`, `diagnoseCloze` (a NihonCore sorrendjében: üres, rokon minta, másik minta, elírás, rossz alak), `diagnoseTranslate` (rossz sorrend vagy más elemek; a részponthoz a helyén álló elemek száma), `patternPoints` (10 / 12 / 14, súgónként `HINT_COST` = 3 kevesebb; fordításnál részpont, legfeljebb 6), `patternErrorText`, `highlightParts`. `practice.js`: a képernyő (`#screen-patterns`), a kör (`#screen-patterns-quiz`); az adat az első megnyitáskor `fetch`-csel (`mondat/patterns.json?v=<hash>`), hibánál Újra (magától nem ismétel). A haladás a japán `globalStats.patterns`-ben (`items`: minta → egymás utáni helyes, helyes, hibás, nap; `totals` módonként; `errors` hibakódonként; `srs` az ütemezés tára; `best`; `rounds`, legfeljebb 40), a beállítások a japán `practiceOptions.patterns`-ben (`mode`, `count`: 5 / 8 / 15 / 30, `srs`, `adaptive`, `romaji`, `hu`, `jlpt`, `cats`). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be. A service worker a mintákat a leckék tárában (`lexilearn-course-1`) tartja |
| `js/production/engine.js`, `js/production/practice.js` | V13.160: Szabad fordítás, a NihonCore Szabad fordítás modulja. Saját adatfájl nincs: a készlet a Nyelvtani minták (`mondat/patterns.json`, 1065 példamondat) és a Mondat-Mester (`mondat/sentences.json`, 627 mondat) betöltőivel (`loadPatterns`, `loadSentences`) jön, együtt 1692 mondat; a betöltés előtti számláláshoz a `PATTERN_INDEX` és a `SENTENCE_LEVELS`. `engine.js` (tiszta; a nevek `prod…` előtaggal, mert a tesztkörnyezet minden modul exportját egy helyre gyűjti): `PROD_PTS` (16 / 12 / 8 / 4 / 0), `PROD_VERDICT_ORDER`, `PROD_VERDICTS` (cím és mondat, emoji és felkiáltójel nélkül), `prodIsCorrect` (Tökéletes és Majdnem), `prodKataToHira`, `prodNorm` (katakana → hiragana, szóköz és írásjel nélkül), `prodStripFurigana`, `prodIsKanaDominant`, `prodFromRomaji` (a NihonCore `NihonCoreKana.fromRomaji` átírója 1:1-ben; a hallás modul `romajiToKana`-ja a ti / di-nél eltér, ezért külön), `prodSentenceKana` (a Mondat-Mester kanája szavanként: kanás szó marad, különben az olvasata vagy a romajiból), `prodPool` (kártya: `{ id: grm_<minta>_<i> | sm_<mondat>, kana, romaji, hu, jp, source, jlpt, pattern }`), `prodPoolCounts`, `prodCountFor`, `prodPickRound` (keverve, ismétlés nélkül; kevés mondatnál a maradék véletlen ismétlés), `prodTokenize` (bontás a partikulák után, a többjelűek előbb, a mondat elején nem), `prodLevDist`, `prodCharDiff`, `prodAlignTokens` (mohó párosítás: a helyén, máshol, elírás, nem illik; a párosítatlanok hiányoznak), `prodMatchScript`, `prodUserKana` (romajinál a hallás modul `repairSpoken`-jével: a kiejtés szerinti wa, o, e a helyes jelre igazodik), `prodDiagnose` (a NihonCore `diagnoseProd` szabályai: tökéletes, ha a kanával vagy a kandzsis írással egyezik; különben a közelebbi írással: Majdnem, ha a szavak legalább 80%-a a helyén és a jelek legfeljebb 15%-a tér el, Közel jó 60% / 30%, Még gyakorold 40%), `prodDontKnowDiag`, `prodAcceptGain` (az elfogadás a Közel jó 8 pontjáig emel). Két eltérés a NihonCore-tól: szavanként is a katakana a hiraganának számít, és a szavakra bontás előtt a beírás a minta írását kapja ott, ahol a minta katakanás (`prodMatchScript`), különben a romajiból jövő てにす a に-nél kettétörne; a NihonCore-ral összevetve 13 536 esetből 267 tér el, mind katakanás mondat, és csak két ítélet változik. `practice.js`: a képernyő (`#screen-production`), a kör (`#screen-production-quiz`); a mondatok az első megnyitáskor töltődnek be, hibánál Újra (magától nem ismétel). A haladás a japán `globalStats.production`-ben (`totals`: helyes és hibás, az elfogadott helyesnek számít; `verdicts` ítéletenként; `accepted`; `best`; `rounds`, legfeljebb 40), a beállítások a japán `practiceOptions.production`-ben (`count`: 3 / 6 / 10 / 20, `romaji`, `jlpt`, `sources`). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; az elfogadás a napló helyes válaszait is növeli. A service worker a két modul fájljait már tárolja |
| `js/masu/data.js`, `js/masu/engine.js`, `js/masu/practice.js` | V13.161: Alap igék, a NihonCore „Alap igék (Masu forma)” modulja (`NIHONCORE_MODULES['arimasu-imasu']`). `data.js` (kézzel átvéve): `MASU_EXPLANATION` (magyarul `**…**` és `*…*` kiemeléssel, japánul), `MASU_CATEGORIES` (létezés, fogyasztás, mozgás), `MASU_VERBS` (8 ige: a tő romajival és japánul, a NihonCore neve, a jelentés, a kategória), `MASU_VERB_ORDER`, `MASU_TENSES`, `MASU_POLARITIES`, `MASU_SUFFIXES` (ます, ません, ました, ませんでした), `MASU_QUESTION` (か), `MASU_TENSE_LABELS`, `MASU_POLARITY_LABELS`, `MASU_SENTENCES` (a bemutató mondatai: az ige előtti rész, a 行きます-nél múltban `beforePast` 昨日-vel, mert a 明日…行きました értelmetlen; és a magyar fordítás mind a 8 alakra, `hu.s` kijelentés, `hu.q` kérdés; a NihonCore egyetlen alapjelentést adott, ami az alak váltásakor sem változott), `MASU_DRILL_CARDS` (a Gyorskör 10 kártyája a NihonCore feliratával), `MASU_DRILL_LIMIT_MS` (5000), `MASU_PROMPTS` (az Összerakó magyar mondatai igénként: négy igealak, kérdésben négy második személyű, és a tárgyak, helyek vagy alanyok; a NihonCore alany és igealak párjai magyarul ragozva, gondolatjel nélkül). `engine.js` (tiszta; a nevek `masu…` előtaggal, mert a tesztkörnyezet minden modul exportját egy helyre gyűjti): `masuForm` (tő + toldalék + か, a részek külön), `masuDictForm`, `masuDefaultFilters`, `masuPool` (a szűrők szerinti alakok a NihonCore sorrendjében), `MASU_COMBO_TOTAL` (64), `masuPrompt`, `masuContext` (élettelen / élő / fogyasztás / mozgás · idő · polaritás · forma), `masuExample` (a bemutató japán és magyar mondata az alakhoz), `masuStateKey`, `masuMatrixTasks` (keverve, ismétlés nélkül; ha több kell, újrakeverve; a NihonCore ismétléssel húzott), `masuCheck` (mezőnként: ige, idő, polaritás, forma), `masuDrillOptions` (a helyes, a másik idő, a másik polaritás és a kérdő ki vagy be, keverve), `masuDrillPoints` (10, 1,5 másodpercen belül 15), `masuShuffle`, `masuCategoryOn`. `practice.js`: a képernyő (`#screen-masu`: magyarázat, bemutató, mód, szűrők, haladás), a kör (`#screen-masu-quiz`, Összerakó vagy Gyorskör; a Gyorskör időzítője `setTimeout`, válaszkor, kilépéskor és új körnél törlődik; a `masuTimeUp` a teszteknek exportálva). A haladás a japán `globalStats.masu`-ban (`totals` módonként, `verbs` igénként, `fields` az Összerakó hibái mezőnként, `best` módonként, `bestScore` a Gyorskör legjobb pontszáma, `rounds`, legfeljebb 40), a beállítások a japán `practiceOptions.masu`-ban (`mode`, `count`: 1 / 5 / 10 / 16, `time`: 5 / 10 / 0, `verbs`, `tense`, `polarity`, `question`). A bemutató állapota csak memóriában. Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; kilépéskor a megkezdett kör mentődik. A service worker a három fájlt előtölti |
| `js/path/data.js`, `js/path/engine.js`, `js/path/session.js`, `js/path/view.js`, `tools/import-path.mjs` | V13.163: a tanulási út, a NihonCore útja (`NIHONCORE_PATH`, `NIHONCORE_PATH_UNITS` a `js/data/core.js`-ben). `data.js` generált (`node tools/import-path.mjs <NihonCore js/data/core.js>`): `PATH_STEPS` (296: lesson 131, patterns 58, sentence 58, conj 22, datetime 4, masu 3, kana 2, listening 2, counter 1, production 1, exam 14) és `PATH_UNITS` (53). Az import a szövegeket a LexiLearn tipográfiájára hozza (a „ — ” kettőspont, „…”, „...” helyett …, a felkiáltójeles címek átírva), és minden lépést a LexiLearn adatán ellenőriz (a lecke fájlja és köre, a minták, a mondatok, a számlálók, a dátum-kategóriák, az Alap igék kategóriái, a Ragozás témái és alakjai). A modulok megfeleltetése: grammar → patterns (`only`, `mode`), practice → sentence (`step`: `ids`, `lesson`, `idRanges`, `particlesOnly`, `particlesAny`, minden funkció, idő és stílus), conjugation és adjectives → conj (`scope: 'core'`, `themes`, `forms` igénél az alak neve, melléknévnél `iadj:pol` alakban), datetime, arimasu-imasu → masu (`matrix`, a kategória igéi), counter, listening, production, kana (az írás 46 alapjele, olvasás választósan, a Kana módban). `engine.js` (tiszta): `PATH_PASS` (0,6), `pathView` (a sorok, a következő lépés, a haladás, a fejezetek; a „zero” lépés a kanát olvasónál átugorva, amíg nincs kész; a nem kötelező nem számít), `pathOpenUnits`, `pathRecordInto` (a legjobb eredmény marad, a kész kész marad), `pathStepState` (a lecke-lépés a `courseRounds`-ból). `session.js`: a tár (`globalStats.path = { level, steps: { id: { best, done, t } } }`, a statisztikával szinkronizál) és a lépés munkamenete: `beginPathSession`, `pathRoundEnd(module, correct, total, …)` (a modul `finish()`-e hívja; egy indításból egy kör számít), `pathOnScreen` (a `showScreen` hívja: a modul körének képernyőjén kívül a munkamenet véget ér), `pathEndHtml`. `view.js`: a Kezdőlap kártyája (`renderPathHome`), az út képernyője (`renderPathScreen`), a lépés indítása (`startPathStep`: a modul `startXRound(over)`-je a lépés beállításaival, mentés nélkül), `pathStepAgain`. A modulok `startXRound(over = null)`-t kaptak, a QuizDone a munkamenetben az útra visz. V13.164: a dolgozat-lépések (exam, 12) nem kötelezőek, a `startPathStep` a dolgozat lobbiját nyitja (`openExam(id, 'path')`, munkamenet nélkül: a dolgozat maga rögzíti a lépést); a két próbavizsga (`PATH_HIDDEN_STEPS`: n5, n4) a V13.165-ig rejtve. V13.173: az ellenőrző lépés sorában a lecke állapota („Tananyag megvan”, „Elsajátítva”); ha a tananyag megvan, de az ellenőrzés nem, a lépés az olvasó Ellenőrizd magad lapján nyílik (`openGrammar(kulcs, 'rounds')`). A lépés kész-szabálya nem változott |
| `js/exam/data.js`, `js/exam/engine.js`, `js/exam/practice.js`, `tools/import-exams.mjs` | V13.164: Dolgozatok, a NihonCore Dolgozatok oldala (`NIHONCORE_EXAMS` a `js/data/core.js`-ben). `data.js` generált (`node tools/import-exams.mjs <NihonCore js/data/core.js>`): `EXAMS` (14: quick 8, big 4, mock 2; `id`, `kind`, `glyph`, `title`, `desc`, `lessons`, a próbavizsgánál `level`, `plan`, `parts`); az import ellenőrzi, hogy minden lecke fájlja megvan, hogy az útnak van ilyen exam-lépése, és a terv kulcsait; gondolatjelre, felkiáltójelre, egyenes idézőjelre hibát dob. `engine.js` (tiszta, a NihonCore `exam.js` logikája 1:1): `EXAM_PASS` (0,6), `EXAM_PLAN` (quick: quiz 6, pattern 4, read 1, particle 4, puzzle 3, conj 3, cloze 2, passage 4, listen 3; big: mindenből kétszer annyi), `EXAM_HIDDEN` (n5, n4), `EXAM_LESSON_ORDER` (a leckék az út sorrendjében), `examReviewLessons` (az út szerint a dolgozat első leckéje előtti leckék, az előkészítő nélkül), `buildExam(ex, ctx, { audio, rnd })`: a `ctx = { lesson: id => json, sentences, patterns }` adatából típusonként kér (`pickSpread`: a leckék között elosztva, ismétlés nélkül), 20% a korábbi leckékből (`REVIEW_SHARE`), a hiányt a kvíz, majd a példamondat tölti; hang nélkül a hallás helyén olvasós kérdés; a részek sorrendje `EXAM_SEC_ORDER`, az olvasmány kérdései együtt. A források: a lecke kvíze (`quiz`), a példamondatok (`read`, `listen`), a nyelvtani minták példái a `cloze` és `answer` mezővel (`pattern`, `cloze`), a Mondat-Mester mondatai a lecke és az út mondat-lépései szerint (`particle`, `puzzle`), a Ragozás alakjai az út ragozás-lépései szerint (`conj`: a `CORE_VERBS` és a `CORE_ADJECTIVES` szavai, a `conjugate` és az `accepted` alakjai, kanjival is), a lecke olvasmánya (`passage`). Minden elem egyszerű JSON (menthető). `examCheckTyped` (kana, romaji `romajiToHiragana`-val, kanjis alak, változat, `repairSpoken` a kiejtés szerinti partikulára), `examCheckPuzzle`, `examRomaji`, `examOptionRomaji`, `examTally`, `examWeakLessons`, `examPushAttempt` (legfeljebb 200; V13.178: a legrégebbi `ts` esik ki, nem a lista eleje), `examAttemptsInOrder` (V13.178: a kitöltések `ts` szerint; a szinkron összefésülése után a tárolt lista nem időrendi, ezért a lobbi, az eredmény és a statisztika innen olvas), `examTrendText`, `examPlanSummary`, `examMinutes`, `examCount`. `practice.js`: a képernyő (`#screen-exam`, képernyő `exam`: lista és lobbi, `openExamScreen`, `openExam(id, origin)`, `examScreenBack`) és a kör (`#screen-exam-quiz`, képernyő `examquiz`, azonosítók `exq-` előtaggal). Tárolás: a kitöltések a `globalStats.exams`-ben (`{ id, ts, exam, kind, examMode, timeUp, durationMs, limitMs, total, correct, sections, lessons, opts, wrong }`, a `wrong` legfeljebb 60), a beállítások a `practiceOptions.exam`-ben (`examMode`, `romaji`, `hu`, `audio`), a futó dolgozat a `localStorage`-ban, V13.178 óta dolgozatonként külön (`lexi_exam_run_<id>`, fiókonként `slotKey`-jel; 7 napig; az óra a hátralévő idővel mentődik, a kör képernyőjét elhagyva és `pagehide`-nál is). A korábbi egyetlen kulcs (`lexi_exam_run`) a saját dolgozatánál még folytatható, és az első mentéskor átkerül az újba; új kitöltés indításakor a dolgozat saját mentése és a már nem folytathatók törlődnek. A Folytatom csak akkor indul, ha a dolgozat olvasott szövegei (`passage`, a lecke fájljából) betöltődtek (`canResume`; a már megválaszolt kérdéseké is, mert az eredmény és a Hibáim újra kör használja): addig letiltva „Betöltés”, betöltési hibánál a mentés megmarad. Ha gyakorló módban az utolsó magyarázatnál maradt abba (minden kérdés megválaszolva), a lobbi gombja „Eredmény”: lezárja és rögzíti a kitöltést. Háttérben az óra áll: `visibilitychange` (rejtett) → `pauseExamClock` (rögzíti a megállás pillanatát, leállítja az intervallumot, ment; a mentés és a `tick` a megállás pillanatával számol), látható vagy `pageshow` → `resumeExamClock` (a lejárat és a kezdés a távollét idejével később, az óra újraindul); a távollét a kitöltés idejébe sem számít. A válasz a `logActivity`-vel a napi naplóba megy, és a nap tanult nap; a kitöltés után `pathRecordInto` a dolgozat lépésére (akárhonnan nyílt), az útról nyitva `pathEndHtml`. A Hibáim újra kör nem mentődik és nem számít kitöltésnek |
| `js/exam/stats.js` | V13.165: a Statisztika „Dolgozatok” füle (`#stats-exams-tab`, `#exam-stats`), a NihonCore statisztika Dolgozatok lapjából. `renderExamStats()` a `globalStats.exams`-ből rajzol: mutatók, átismétlendő leckék (dolgozatonként a legutóbbi kitöltés leckéi összesítve, legalább két kérdés, 60% alatt, legfeljebb nyolc), dolgozatonként az utolsó 12 kitöltés SVG-vonala (`showVizTip` súgóval), a legutóbbi kitöltés részenként, a kitöltések, a még meg nem írt dolgozatok. A `stats/view.js` `switchStatsTab("exams")` és a `renderStatsDetails` hívja (a fül gombja csak japán módban látszik). A próbavizsgák (V13.165) a `practice.js`-ben: a kör `parts` (`examRunParts`), `inBreak` és `breakTs` mezői; a rész órája `examPartMinutes` szerint indul, a `timeUp` csak az aktuális részt zárja le, a `showBreak` / `examStartPart` a szünet; a mentés az `inBreak`-et is tárolja (a szünetben `leftMs` 0, az `elapsedMs` a szünet kezdetén áll), a folytatás a NihonCore szabályával a szünetkártyára tér vissza. A kitöltés időkerete `examRunMinutes` (a benne lévő részek). |
| `js/exam/n3.js`, `js/exam/bank.js`, `js/exam/bank-view.js` | LL-036: az N3 próbavizsga, a `js/exam/practice.js` körében, hang nélkül, rejtve. `n3.js`: `EXAM_N3` (17 feladattípus, három rész, három terület; `hidden`, `voice: false`), `BANK_KINDS`, `N3_BANK_URL` és `N3_BANK_HASH` (a bank sha1 kivonatának első tíz jele; ha a bank változik, ez is). `bank.js` (tiszta): `bankGaps`, `buildBankExam(ex, bank, { audio, rnd })` → `{ items, sources }`, a lépkedés számításai (`examPartRange`, `examCleanDraft`, `examPartOverview`). `bank-view.js`: a kérdés, a magyarázat, a hibalista és a fordítások HTML-je. A `practice.js`-ben vizsga-módban a szabad részek (`free`) válaszai a lezárásig a kör `draft` mezőjében állnak, és egyszerre kerülnek az eredménybe és a napi naplóba; a mentett kör új mezői: `sources`, `at`, `draft` (csak a localStorage-ben, a szinkron nem viszi). Részletek: docs/N3-PROBAVIZSGA.md, 7. fejezet |
| `js/exam/score.js`, `js/exam/score-view.js`, `js/exam/bank-load.js` | LL-037: a kitöltések kiértékelése. `score.js` (tiszta): `examScore(ex, att)` → `{ areas, correct, total, need, pct, full, passed }`, ahol a `passed` `true`, `false`, vagy `null`, ha a kitöltés nem teljes vizsga; ezt kérdezi minden felület, minden dolgozatnál. `examBest`, `examReadiness` (a legutóbbi, legfeljebb három teljes, vizsga-módú kitöltés), `examChange` (az előző ugyanolyan módúhoz mérve), `examCompact` (a tárolt hibalista), `examMisses`, `examWeakSources`. `score-view.js`: ugyanezek HTML-je az eredménylapnak, a lobbinak és a Statisztikának, és az `examAttempts()`: a kitöltések ellenőrzött másolata, kiírni csak ebből szabad. `bank-load.js`: a kérdésbank betöltése (`loadBank`, `loadedBank`). Részletek: docs/N3-PROBAVIZSGA.md, 8. fejezet |
| `n3/bank.json`, `tools/check-n3.mjs` | V13.178: az N3 próbavizsga kérdésbankja és a gépi ellenőrzője; az app az N3 első megnyitásakor tölti be (docs/N3-PROBAVIZSGA.md, 7. fejezet). Kézzel szerkeszthető, egy kérdés egy sor. Most 35 szókincskérdés (kandzsi olvasása 8, írásmód 6, hiányzó szó 11, rokon jelentés 5, szóhasználat 5), 23 nyelvtani kérdés (hiányzó alak 13, mondat-összeállítás 5, egy szöveg 5 hiánnyal), 16 olvasási kérdés (négy rövid, két közepes, egy hosszú szöveg és egy tájékoztató táblázattal) és 28 hallásfeladat van benne (teendő 6, részlet 6, téma 3, mit mondasz 4, azonnali válasz 9; átirat beszélőkkel és fordítással, hang nélkül), mind `lektoralatlan`. Módosítás után: `node tools/check-n3.mjs`, a kérdés újbóli átnézése, és a sora (ujjlenyomat, válasz) az adagja jegyzőkönyvében (`docs/N3-ATNEZES-A.md`, `-B.md`, `-C.md`, `-D.md`); a régi ujjlenyomattal a teszt elbukik, és kiírja az újat. Új feladattípushoz előbb a szabályai kellenek az ellenőrző `TYPES` listájába |
| `js/ui/nav.js` | V13.166: a fejléc kétlépcsős navigációja az öt módgomb helyett. A terület maga a mód: `LANG_AREAS` (core/modes.js, a `MODE_INFO` sorrendjében; a nevek és a jelek is onnan jönnek), `langOf(mode)`, `lastArea` (nyelvenként az utolsó terület; a `setCurrentMode` írja, a `lexi_settings.lastArea` menti, a `_applyParsedData` tölti vissza, csak a nyelv saját területét fogadja el). `renderNavPickers()` a két választót (`#lang-pick`, `#area-pick`) rajzolja; a `ui/screens.js` `applyMode()`-ja hívja (a `setMode` első fele). Nyelv: `openLangSheet` / `closeLangSheet` / `chooseLang(lang)` (`#lang-sheet`, a `.modal-overlay` lapja); terület: `openAreaPicker` / `closeAreaPicker` / `chooseArea(mode)` (`#area-page`, teljes oldal). A választás `openArea(mode)` (ui/screens.js: más módnál `applyMode` + mentés + `renderDashboard`, majd `showScreen("home")`); ugyanaz a mód csak bezár. Nyitáskor `history.pushState({ lexiNav })`, a háttér `inert`, a fókusz az aktív elemen; a `popstate`, az Escape és a háttér bezár. A saját `history.back()` aszinkron: amíg függ (`_pendingBack`), az új bejegyzés csak utána kerül fel (`_deferPush`), így a gyors bezárás és újranyitás nem keveri össze az előzményeket. `history.scrollRestoration = "manual"`. `navOverlay()` a nyitott réteg (teszthez) |
| `js/ui/module-card.js` | V13.154: a modulok kártyája a NihonCore Modulok oldalának mintájára. `moduleCardHtml({ cls, onclick, icon, tone, phase, title, desc, meta })`: gomb, balra a kandzsi csempén (`tone`: green / coral), jobbra a kategória, a cím, a leírás és a haladás; `moduleListHtml(cards)`: a kártyák rácsa. V13.155: a szélén nyíl, a `tone` green / coral / blue / violet / amber (V13.157: teal, V13.158: rose, V13.159: olive, V13.160: slate, V13.161: brown is). A belépők (`grammarEntryHtml`, `patternsEntryHtml`, `sentenceEntryHtml`, `masuEntryHtml`, `conjEntryHtml`, `counterEntryHtml`, `datetimeEntryHtml`, `productionEntryHtml`, `listeningEntryHtml`, `lessonTestsCardHtml`) ezzel rajzolnak, a saját osztályukkal (`grammar-entry-btn` …). A Statisztika Dekiru-fülén a Lecke-zárások sor marad (`lessonTestsEntryHtml`) |
| `js/habit/home.js` | A Kezdőlap. V13.163: az Aktuális lecke alatt a tanulási út kártyája (`renderPathHome`, `#home-path`). V13.156: `renderHome()` a felhasználó terve szerinti sorrendben rajzol: fejléc és konzisztencia, a hét, Napi cél (a `todayPlan()` adataiból és a ma ismételt kártyákból: `reviewedToday()`, a `srs` / `srsRev` kártya `last === ma` és `reps > 1`), Ismétlés és Új szavak (`#home-actions`), Aktuális lecke (`renderCurrentLesson()`, tömör kártya), végül a Továbbiak (`renderHomeMore()`: `#home-more-rows` a lecke nehéz szavai, a lecke zárása, a makacs szavak, a JLPT-sor, a múlt hét és az ismétlési sor; a fejléc összefoglalója `#home-more-sum`). `toggleHomeMore()` nyit / zár, az állapot a `localStorage` `lexi_home_more` kulcsában. Párhuzamos statisztika nincs: minden szám a meglévő függvényekből jön |
| `js/features/practice-views.js` | V13.155: a Gyakorlás teteje. V13.174 óta csak `renderPracticePanel()` (a Szavak és Modulok választó, a `setPracticeView`, a `renderPracticeViews` és a `practiceView` megszűnt, a Modulok saját képernyő): a lecke gombja (`#pl-pick`, a lecke-szűrő menüjét a gomb alá nyitja: `toggleFilterMenu('lesson', '#pl-pick')`) és az Ismétlés / Új szavak indító (`todayPlan()` a habit/goal.js-ből, a Kezdőlappal közös); a `renderDashboard` és az `applyFilters` hívja |
| `js/features/modules-screen.js` | V13.174: a Modulok képernyő (`#screen-modules`, `#modules-body`, képernyő `modules`). `MODULE_GROUPS`: négy csoport (`grammar` Nyelvtan és mondatok: grammar, patterns, sentence, production; `forms` Szavak és alakok: masu, conj, counter, datetime; `listening` Hallás; `check` Számonkérés: exam, lessonTests), a kártyák a modulok belépőiből (`xxxEntryHtml`, `lessonTestsCardHtml`). `moduleGroups()` csak japán módban ad csoportot; `renderModulesScreen()` rajzol (a `showScreen("modules")` és a `setMode` hívja): egy mondat, csoportonként `section.mods-group` `h2`-vel (`aria-labelledby`), alatta `moduleListHtml`; más módban egy mondat a japán szókincsről. A modulok vissza gombja és a körből módváltással kilépés `openModules()` (ui/screens.js) |
| `js/ui/screens.js` (V13.174) | `SCREENS.modules`, a `NAV_PARENT`-ben a modulok képernyői (lessons, grammar, conj, counter, datetime, sentence, listening, patterns, production, masu, exam) a `modules` alá tartoznak, `MODULE_SCREENS` (a `modules` és ezek). `showScreen`: a `MODULE_SCREENS` képernyői csak japán módban nyílnak (különben a Kezdőlap). `renderNavBar(screen)`: a Modulok menüpont csak japán módban látszik (`hidden`), az aktív menüpont `active` és `aria-current="page"`, a `--nav-n` (látható elemek) és `--nav-i` (az aktív indexe), aktív elem nélkül `no-lens`; a fejléc `#account-btn` gombja a Profilon `is-active` és `aria-current="page"`. Az `applyMode` is hívja, a `setMode` más területen a Modulokról és a modulok képernyőiről a Kezdőlapra visz |
| `js/app/auth-ui.js` (V13.174) | A fiókgomb felirata: `accountLabel(signedIn, status)` („Profil és beállítások”, „…, nincs bejelentkezve”, „…, bejelentkezve”, utána a szinkron állapota: mentésre vár, szinkronizál, szinkronizálva, hiba a szinkronizálás során). A `lexi:authChanged` és a `lexi:syncStatus` esemény frissíti (`aria-label`); csak ismert állapot kerülhet bele, bejelentkezés-váltáskor törlődik, kijelentkezve nem számít |
| `js/stats/grammar-stats.js` | V13.146: a japán Statisztika „Nyelvtan és ragozás” kártyája (`#grammar-stats-card`; spanyolul a tartalmát a `js/spanish/stats.js` adja, más módban rejtve). A japán adatai a `grammarStatsSummary()` (features/grammar-practice.js: gyűjteményenként gyakorolható, begyakorolt, helyes, hibás; a legtöbbet rontott szerkezetek) és a `conjStatsSummary()` (conj/practice.js: begyakorolt alakok, `totals` csoportonként, a legtöbbet rontott ragozások). A „Gyakorlás ezekkel” a `practiceGrammarIds()` / `practiceConjIds()` körét indítja `origin: 'stats'`-szal |
| `js/features/grammar-screen.js` | V13.134: a Nyelvtan képernyő (`#screen-grammar`, a Gyakorlás alatt): N3 / Dekiru fül (`practiceOptions.grammarTab`), a sorok az olvasót nyitják; az eseményre frissül a lista és a Gyakorlás fül sora |
| `admin/`, `tools/admin-*.mjs`, `tools/release-guard.mjs`, `tools/release-gate.mjs`, `.github/main-vedelem.json`, `.github/workflows/kiadasi-or.yml` | A fejlesztői központ: feladatnyilvántartás (`admin/data/`), felület (`npm run admin`, `http://localhost:5610`), ellenőrző, kiadási őr, a `main` előtti kapu és GitHub-védelem, telefonos pillanatkép. Az appból csak a Fejlesztői panel nyitja meg. A `main` ágon csak a felülete van (V13.179); ezen kívül semmi nem kerülhet oda, mert a GitHub Pages kiszolgálná; a felület fájljait is csak név szerinti kivétellel engedi ki az őr. Leírás: `docs/FEJLESZTOI-KOZPONT.md` |
| `tools/` | fejlesztői eszközök, az app nem tölti be őket: KanjiVG feldolgozás, demó, a README képei, az azonos kanájú szavak listája (`homographs.mjs`, lásd lent), V13.167: az offline ellenőrzés (`offline-check.mjs`, lásd fent) |

### Nyelvek, módok és adatcsoportok (V13.178)

Hogy milyen nyelv és mód létezik, melyik mód melyik nyelvé, és melyik adat hova mentődik, azt csak a `js/core/modes.js` írja le.
A `tests/unit/modes.test.js` elbukik, ha a `js/` mappában vagy a `firebase-sync.js`-ben máshol is megjelenik a módok listája, egy
mentési kulcs vagy egy felhődokumentum neve.

| Rész | Mit ad meg |
|---|---|
| `LANG_INFO` | nyelvenként: név, zászló, a kiejtés nyelve, szintek és az alapszint, vannak-e leckéi |
| `MODE_INFO` | módonként: a nyelve, szavas mód-e, feliratok, a beépített szavak azonosítójának eleje, van-e fordított kártyája, a területválasztó kártyája |
| `DATA_GROUPS` | egy együtt mentett és szinkronizált csoport: módok, helyi kulcsok, zár, felhőjegyzék. Kettő van: `core` (angol, japán, kandzsi, radikál) és `spanish` |

- **Az ismeretlen mód nem japán.** A `langOf` és a `langInfoOf` ilyenkor `null`-t ad; a `setCurrentMode` és a `setMode` nem vált, a
  mostani mód marad; a betöltéskor talált ismeretlen utolsó mód helyett az angol nyílik.
- **Nyelvhez kötött működés:** `byLang(mode, { english, japanese })`. Ha egy nyelvnek nincs ága, hibát dob, így egy új nyelv nem kap
  csendben más nyelvhez írt működést. Ne írj `currentMode === 'english' ? … : …` elágazást, amelynek a másik ága a japán.
- **Tároló:** a `createLocalStore(group)` egy csoport helyi tárát adja, saját kulcsokkal, jelekkel és zárral; a `coreStore` a mostani. A
  `createCloudStore({ group })` ugyanígy a csoport felhődokumentumait kezeli. A szinkron (`firebase-sync.js`) csoportonként
  külön oldalt (`sides`) futtat, saját időzítőkkel és hibakezeléssel.
- **A `DATA_GROUPS.core` nevei és a módok sorrendje a mentett adat része:** nem változhatnak, mert a meglévő eszközök és
  felhődokumentumok ezt ismerik. A `tests/storage-format*.test.js` a teljes mentett és felhőbe írt tartalmat őrzi.
- **A külön csoport szabályai** (`core/storage.js`): a `saveWords()`, `saveStats()`, `savePlaylists()` a nyitott mód csoportját menti, név
  megadásával egy másikat. A `core` mindig töltődik és mentődik; a többi csoport csak akkor nyílik meg, ha a nyelve látható, vagy van itt
  haladása (`isGroupOpen`), és haladás nélkül nem készül tára (`worthSaving`). Módváltáskor az elhagyott csoport is mentődik.
- **Rejtett nyelv** (`core/preview.js`): amelyik nyelvnek a `LANG_INFO`-ban `preview` neve van, az csak a `?<név>=be` cím után látszik ezen az
  eszközön (`?<név>=ki` elrejti). Ami nyelveket vagy módokat sorol fel a felületen, az a `SHOWN_LANGS`, `isShownLang`, `isShownMode` alapján
  tegye. A spanyol neve `spanyol`.
- **Igény szerint letöltött tananyag** (`core/storage.js`: `CONTENT`, `openContent`, `contentState`). A spanyol szavak nincsenek az előtöltött
  fájlok közt: a terület első megnyitása tölti le őket (`es/words.json`, tartalom szerinti `?v=` kivonattal), a service worker a verzióváltást
  túlélő gyorsítótárba teszi. Az indulás nem vár rá. Amíg nincs meg, a Kezdőlap és a szólista ezt mondja, Újra gombbal; a kapcsolat
  visszatérésekor magától újrapróbálja. Új változatnál, ha az nem érhető el, a már letöltött régebbi is jó. Az új nyelv tananyaga ide kerül be.
  A `CONTENT` `more` része a szavak után, a háttérben jön (a nyelvtan és a feladatok); a hibája a szótanulást nem érinti, és a már megjött
  fájlokat az újrapróbálás nem kéri le még egyszer.
- **Modulok nyelvenként** (`ui/screens.js`: `opensIn`). A Modulok képernyő ott nyílik, ahol a módnak a `modes.js`-ben `modules` jelölése van. A
  spanyol modulok képernyői (`SPANISH_SCREENS`) csak spanyolul, a többi modulé csak japán szókincsnél nyílnak meg; máshonnan a Kezdőlap jön.
- **A spanyol modulok haladása** `{ items: { azonosító: { c, w, s, t } }, totals: { fajta: { c, w } } }` alakú, mert ezt a közös összefésülés
  ismeri: két eszköz jó és rossz válaszai összeadódnak, a sorozat a későbbié. A szavak állapotához egyik kör sem nyúl; a válasz a napi
  naplóba és a konzisztenciába beleszámít. A kérdés azonosítója (`es001-05`, `ser|pres|1s`) állandó.
- **A szó szövege a tananyagé, a haladása a tanulóé.** A felhőbe a szónak csak az azonosítója, a haladása és a jelölései mennek; a szövegét a
  `fillSpanishWords` adja minden betöltés, szinkron és átvétel után. Ha egy szónak nincs szövege (egy frissebb verzió szava, vagy a tananyag még nem
  töltődött le), a haladása megmarad, de sehol sem jelenik meg: ami szavakat sorol fel vagy számol, az a `hasText` szerint szűrjön
  (`core/merge.js`). Haladás nélküli spanyolnak továbbra sincs tára és felhődokumentuma.
- **Gyakorlástípusok:** a mód `practice` listája a `modes.js`-ben; ha nincs, a `library/dock.js` típusai mondják meg, melyik módban van
  hozzájuk tananyag.
- **Szándékos kivétel:** a `recover.html` az apptól független, saját listái vannak.

### Új függvény, amit HTML-ből hívsz

Ha egy `onclick="valami()"` új függvényt hív, tedd ki a `window`-ra a `js/main.js`
`Object.assign(window, { … })` listájában. A `tests/handlers.test.js` elbukik, ha kimarad.

### Gombok (V13.168)

Ami műveletet indít, az `<button type="button">` (lenyílónál `summary`), nem `onclick`-es `div` / `span` / `p`,
és nem `href="#"` link; a valódi navigáció (külső hivatkozás) marad `<a>`. Két tudatos kivétel: a Profil alján a
verziószám (`#pf-version`, 5 koppintásra a Fejlesztői panel, rejtett fejlesztői mozdulat) és a szólista sötét
háttere (`#lib-scrim`). A `tests/clickable-buttons.test.js` elbukik, ha új kattintható nem gomb elem kerül a kódba.

A gomb ne nézzen ki sima szövegnek. A másodlagos műveletek közös formája a `style.css` `:root`-jának tokenjeiből:
`--soft-bg` (a szövegszín 4%-a, sötétben is halvány), `--soft-line` (a `--border`), `--soft-hover` és
`--soft-hover-line` (zöld árnyalat és zöldebb keret), `--soft-press` (lenyomva). Két alak: soron belüli művelet
kerek (`border-radius: 999px`, pl. `.goal-back`, `.link-btn`, `.dont-know`, `.tool-btn`), teljes szélességű sor
14 px-es lekerekítéssel (`.btn-quiet`, `.card-link`, `.pf-item`); legalább 44 px magas (a kvízek `.kq-dunno` és a
párbeszéd `.cr-peek` gombja 40 px). Az alapforma az osztály saját szabályában van (így a későbbi, specifikusabb
szabályok, pl. a dolgozatok kiemelt `.exs-go` gombja, továbbra is érvényesek); a hover, a lenyomás (zöld árnyalat,
`scale(0.97)`, a soroknál `0.985`), a csökkentett mozgás és a `[hidden]` védelme a fájl végi „V13.168: EGYSÉGES
GOMBÁLLAPOTOK” szakaszban, osztálylistával (`:where(…)`), nem globális `button` szabállyal. A fókuszkeret a meglévő
`:where(button, [role="button"], a):focus-visible` (3 px zöld); a lenyíló `summary` ugyanezt külön kapja.
Új szövegszerű művelet ehhez a listához csatlakozzon, ne kapjon saját aláhúzást vagy keret nélküli stílust.

### Biztonsági sáv (V13.169)

A `viewport-fit=cover` és a `black-translucent` állapotsor miatt a kezdőképernyős appban a tartalom az állapotsor
alá is benyúlik; a felső biztonsági sáv a `--safe-t` (`env(safe-area-inset-top)`, böngészőben 0). Mobilon a fejléc
teteje `max(12px, var(--safe-t))`: az appban pontosan a sáv aljánál kezdődik, böngészőben 12 px. A sávba ne kerüljön
tartalom (óra, Dynamic Island). Az iOS 26 a sáv alatt saját, elmosódó szegélyt rajzol a tartalomra (enyhe árnyalat,
a közeli színek, pl. a fiók avatarja, felfelé mosódnak); ez nem az app CSS-e.

### Félbehagyott gyakorlókör (V13.170)

A `js/practice/resume.js` kezeli. A szavak statisztikáját a `recordAnswer` a memóriában frissíti; korábban csak a
`finishSession` mentette, így kilépés után elveszett (a napi napló és a küldetések megmaradtak). Most a
`confirmQuit` és a háttérbe kerülés (`visibilitychange` rejtett állapotra, `pagehide`) a `savePracticeProgress()`-t
hívja: `saveWords()`, `saveStats()`, és a kör állapota a `localStorage`-ba (`lexi_practice_run_<mód>`, `v: 1`,
`savedAt`, az eltelt munkamenet- és köridő, a `state.practice` mezői a `RUN_FIELDS` listából). A megválaszolt kérdést
a `p.answeredAt === p.currentIdx` jelzi (a `recordAnswer`, a mondatépítő, az írás és a 3D kártya értékelése állítja),
ilyenkor a mentett `currentIdx` a következő kérdés. A kör végi könyvelés (küldetés, `roundEnd`) a
`p._roundEndLogged` jelzővel egyszer fut, így az összegzésnél mentett és folytatott kör nem számít újra; a
`startNextRound` mindkét jelzőt visszaállítja. Ugyanez a jelző védi a `checkAnswer`, a `checkSentenceAnswer` és a
`checkHardcoreAnswer` elejét: a már megválaszolt kérdésre (a válasz után is kattintható Nem tudom) nem könyvelnek újra;
a `showQuestion()` minden feltett kérdésnél nullázza (`answeredAt = -1`).

A betöltés (`loadPracticeRun`) ellenőriz (verzió, mód, szólista, index), a törölt szavakat kiveszi, és ami 7 napnál
régebbi, azt lezárja. Lezáráskor (`commitRun`: új kör indítása, Elvetem, lejárat) a tanulási nap mindig, a
pontozott válaszok (a 3D kártya és a mondatépítő nem) `partial: true` előzmény-bejegyzésként és az összesítésben is
megjelennek; a `finishSession` csak törli a mentést, mert a teljes kört maga könyveli. Új kör-indító a
`state.practice` felülírása előtt hívja a `closePausedRun()`-t. A Tanulás és az Ismétlés (`learn`, `review`) nem
folytatható; a sor a `#practice-resume` helyen, a `renderDashboard()` rajzolja, a dolgozatok `.ex-resume` stílusával.


### A modulok félbehagyott köre (V13.171)

A `js/core/round-runs.js` kezeli, a V13.170 mintájára (a Gyakorlás köréé marad a `practice/resume.js`, a dolgozaté az
`exam/practice.js`). A modulok válaszai (`recordXAnswer` → `logActivity` → `saveStats`) eddig is válaszonként
mentődtek, kivéve a Kana kört: a `recordKanaAnswer` nem mentett, így a kör közben bezárt app után a jelek haladása
elveszett. Most a `kana/quiz.js` `answer()` és `finishMatch()` a `saveStats()`-t hívja. Ami eddig elveszett: a kör
sora (`globalStats.<modul>.rounds`) a bezárt app után, és a folytatás.

A modul a `registerRoundModule(key, def)`-fel jelentkezik: `screen` (a kör képernyője), `snapshot()` (`{ entry, where:
{ done, total }, title?, resume? }`, vagy `null`, ha nincs megválaszolt kérdés vagy a kör véget ért), `commit(entry)`
(a sor a körök közé, `saveStats`), `resume(data)` (hamis, ha már nem lehet), `render()` és `place` (az értesítőhöz). A
mentés a `localStorage`-ban: `lexi_round_<kulcs>` (`v: 1`, `key`, `savedAt`, `entry`, `where`, `title`, `resume`); a
`readRound` a hibás, sérült vagy más változatú mentést törli. A Kilépés a `leaveRound`-ot hívja (ment, és ha nem
folytatható, rögtön `closeRound`: `partial: true` sor a körök közé), a `visibilitychange` (rejtett) és a `pagehide` az
`autoSaveRounds`-ot (csak a `body.dataset.screen` szerinti modul köre). A `run()` az új kör előtt `closeRound`-ot, a
`finish()` `clearRound`-ot hív. A `pausedRound` csak olvas (a képernyők rajzolásakor is biztonságos); ami nem
folytatható vagy lejárt (7 nap), azt a `settleRounds()` zárja le, a `main.js`-ben a `loadState()` után (előtte a
statisztika még nincs betöltve).

Folytatható: Kana (`KANA_ROUND`, a regisztráció a `kana/views.js`-ben, hogy ne legyen import-kör), Ragozás, Számlálók,
Dátum és idő: a kérdések statikus adatból azonosítóval újraépíthetők (Ragozás: `conjItemsOf(ids)`, Számlálók: `{ cid, n,
item }`, Dátum és idő: `dtItem(id)`, Kana: `{ ch, dir, board? }`, a párosítás `ch`-ja a tábla jelei egyben, ezért ott a
`board` számít). A `resume.idx` a következő megválaszolatlan kérdés (`cur.done` esetén `idx + 1`); a válaszok, a
`mastered` és a modul saját mezői (pl. a Számlálók `pills`-e) visszaállnak, a kör ideje a válaszok idejének összege.
Ha `idx` a kör végén áll, a folytatás az összegzést mutatja (a `finish()` egyszer könyvel). A sáv a
`roundResumeHtml(key)` (a modul képernyőjének tetején, `.ex-resume rr-resume`).
A `partial` sort csak a Kana Statisztika jelöli („félbehagyva”); a többi modul a köreit nem listázza.

### Teljes körű folytatás (V13.172)

V13.172 óta **minden** gyakorlókör folytatható: a modulok, a leckék körei és a tanulási útról indított kör. Egy közös
rendszer (`core/round-runs.js`); a modul csak a saját állását menti és állítja vissza.

| Modul (kulcs) | Hol látszik a sáv | A mentés (`resume`) | A folytatás ellenőrzése |
|---|---|---|---|
| Kana (`kana`) | Gyakorlás (Kana mód), a sor írásánál a Kezdőlap | `items: [{ ch, dir, board? }]`, `answers`, `input`, `back`, `row` | a jel és az irány létezik; a kör Kana módban fut (`prepare`) |
| Ragozás (`conj`) | Ragozás | `ids`, `answers`, `input` | `conjItemsOf(ids)` mind megvan |
| Számlálók (`counter`) | Számlálók | `{ cid, n, item }`, `answers`, `pills` | a számláló és a szám érvényes |
| Dátum és idő (`datetime`) | Dátum és idő | `ids`, `answers` | `dtItem(id)` mind megvan |
| Mondat-Mester (`sentence`) | Mondat-Mester | `mode`, `romaji`, `hu`, `ids`, `answers: [{ ok, ms }]`, `mastered` | a mondatok betöltődnek (`load`), mind megvan; a partikula-mód kérdése kitölthető |
| Hallás & Kiejtés (`listening`) | Hallás & Kiejtés | `mode`, `tier`, `adaptive`, `cards: [{ id, opts?, again? }]`, `answers: [{ ok, code, chosen, replays, ms }]`, `mastered` | a Pro mondatok betöltődnek (`load`); a felismerés négy különböző lehetősége a kártyával együtt; a pont a lejátszásszámból, a tempó-büntetés a válaszokból |
| Nyelvtani minták (`patterns`) | Nyelvtani minták | `cards: [{ p, ex, opts?, traps? }]`, `answers: [{ ok, code, hint, points, ms }]` | a minták betöltődnek (`load`); a tálca a példamondat elemeiből és a mentett csapdákból; a pont legfeljebb 100, rossz válaszért csak fordításban (legfeljebb 6) |
| Szabad fordítás (`production`) | Szabad fordítás | `romaji`, `ids`, `answers: [{ verdict, accepted, dontKnow, ms }]` | a mondatok betöltődnek (`load`); a pont és a sorozat az ítéletekből (az elfogadással) |
| Alap igék (`masu`) | Alap igék | összerakó: `[ige, idő, polaritás, kérdő, alany]` feladatok és `attempt`; gyorskör: a `MASU_DRILL_CARDS` sorszámai, `timedOut`; `verbs`, `limit` | a válasz helyessége a `masuCheck`-kel újraszámolva egyezik; a korlát csak 5000, 10000 vagy 0 ms; a pont és a sorozat a válaszokból |
| Nyelvtan gyakorlás (`grammar`) | Nyelvtan (mindkét fül) | `items: [{ key, i, ex, type, opts }]`, `answers: [{ ok, ms, pick }]`, `mastered`, `meta: { title, origin, unit }` | japán mód; pontosan egy helyes lehetőség (2–4); a választás és a mentett `ok` egyezik |
| Leckék (`lesson`) | a lecke olvasójának Ellenőrizd magad lapja (csak a lecke saját köre), a Nyelvtan Leckék füle | `lesson`, `h`, `kind`, `retry`, `base`, `origin`, `idx`, `cards`, `answers: [{ ok, ms, pick }]` | lásd lent |

Közös szabályok:

- **Mentés minden válasz után** (a modul az `answers.push` után `storeRound(key)`-t hív), Kilépéskor (`leaveRound`),
  háttérbe tételkor és bezáráskor (`autoSaveRounds`, csak a kör képernyőjén). A háttérmentés nem töröl: ha éppen nem
  fut kör, a mentett állás marad (`storeRound(key, true)`). A befejezett kör mentését a modul `finish()`-e törli.
- **Egy mentett kör modulonként**, a leckéknek összesen egy (`lesson`): új kör indítása ugyanabban a modulban (a lecke
  bármelyik körfajtájában és bármelyik leckében) lezárja a félbehagyottat.
- **A válaszok egyszer számítanak.** A napló, a haladás és a sorozat a válaszkor kerül a statisztikába; a folytatás
  ezeket nem írja újra. A kör sora (`rounds`) egyszer kerül a körök közé: befejezéskor teljesként, különben `partial`.
  A pontszám és a sorozat a mentett válaszokból számolódik újra (`streakOf`), a mentett számokat nem vesszük át.
- **Nem bízunk a mentésben.** A `readRound` a kulcsot, a változatot (`v: 1`), a dátumot, az `entry` számait (`total`
  pozitív egész, `correct` 0 és `total` közötti egész) és a `resume` alakját nézi; a hibás mentés törlődik. A modul
  `resume`-ja a saját adatát ellenőrzi: az index egész, és a válaszok száma pontosan ennyi; minden azonosító a mostani
  adatban van; a mentett `ok` a mentett választásból újraszámolva ugyanaz; az idő nem negatív. Ha valami nem egyezik,
  a kör nem folytatható („Ez a kör már nem folytatható.”), a részeredmény `partial` sorként a körök közé kerül.
- **Betöltendő adat** (`load(data)`: Promise): a Mondat-Mester, a Hallás Pro, a Nyelvtani minták, a Szabad fordítás és a
  lecke. Hiba esetén a mentés marad („A kör adatai most nem töltődtek be. Próbáld újra később.”); a betöltés alatt a
  második Folytatom nem indít újat (`_busy`); ha közben máshová lépett a felhasználó, a kör nem indul el.
- **A tár hibája** (megtelt, tiltott): az állás a memóriában marad (`_mem`), a gyakorlás nem törik el; az újraindítást
  nem éli túl.
- **Háttérben töltött idő:** a `visibilitychange` a modulok órájával (`performance.now`) méri, és a futó kérdés
  kezdetét (`current().t0`) ennyivel későbbre teszi, legfeljebb a mostig (a válaszidő nem lehet negatív).
- **7 napos lejárat:** a lejárt kör nem látszik; induláskor (`settleRounds`) `partial` sorként a körök közé kerül.

**Tanulási út.** A `path/session.js` a `registerRoundPath({ snapshot, restore, end, label })`-dal kapcsolódik. A mentés
`path: { stepId, used }` mezője a lépés és az, hogy a munkamenet köre beszámított-e már. Folytatáskor a
`resumePathSession` visszaállítja a munkamenetet (új munkamenet és új kör nem indul), ha a lépés még megvan és ugyanannak
a modulnak a lépése; különben a kör sima modulkörként folytatódik, és a lépéshez nem nyúl. A kör végén a
`pathRoundEnd` egyszer írja a lépés eredményét (`used`); a Hibásak újra köre (beszámított munkamenet) nem számít; a kész
lépés a `pathRecordInto` szerint kész marad, a legjobb eredménye nem csökken. A lecke-lépés eredménye a lecke köréből
jön (`courseRounds`), így ott sincs kettős könyvelés. A sáv a Tanulási út képernyőjén is látszik
(`pausedRounds()`, „Tanulási út · <a lépés címe>”), és az értesítő ilyenkor: „Mentve. A kört a Tanulási úton
folytathatod.” A Kana lépés a Kana módban fut: a `prepare` a munkamenet visszaállítása előtt vált módot.

**Leckék köre** (`features/course-quiz.js`). A mentés nem a kérdések szövegét tárolja, hanem sorszámokat a lecke
anyagába, és a folytatás ugyanazokkal az építőkkel (`genQ`, `listenQ`, `readQ`) állítja vissza a kártyákat, mint a kör
indítása. Kártyánként:

- saját kérdés: `{ t: 'own', i }` (a `lesson.quiz` sorszáma);
- a példamondatokból: `{ t: 'gen', d: 'hu' | 'jp', e, w }` (a példa és a rossz válaszok példáinak sorszáma az
  `examplesOf(lesson)`-ban; a példa az, amelyből pontosan ugyanez a kérdés épül);
- hallás után: `{ t: 'listen', e, w }` (a lejátszás adata a lecke saját példamondata);
- olvasás: `{ t: 'read', no }` (a szöveg kérdésének sorszáma; a szöveg a leckéből);
- mindegyiknél `opts`: a lehetőségek sorrendje az `[a, ...wrong]` permutációjaként.

A lecke azonosítója (`lesson`), a lecke adatának kivonata (`h`, a `course_index.js`-ből) és a kör fajtája (`kind`)
együtt azonosítja a mentést: más lecke, más fajta, vagy közben frissült lecke mentése nem tölthető be (a `kind` a
`roundKinds(lesson)` egyike; minden sorszám a lecke anyagán belül; a válaszlista hossza az index). A `retry` (Hibáim
újra) a saját mentése: a folytatott javító kör sem számít eredménynek, és nem keveredik az eredeti körrel. A
`courseRounds` a kör végén egyszer frissül; a félbehagyott lecke-kör (Elvetem, új kör, lejárat) nem számít
eredménynek (`commit` üres), a válaszai a napi naplóban maradnak. A tanulási út 131 lecke-lépése (57 ellenőrző, 56
olvasás, 18 hallás) mind külön lecke és fajta pár; a `tests/lesson-resume.test.js` mindegyiket elmenti és folytatja.

**Ismert korlátok.** A mentés eszközönként van (`localStorage`), a felhővel nem szinkronizál. A leckéknek egyszerre
egy félbehagyott köre lehet. Ha a lecke adata frissül, a mentett köre nem folytatható. A Hallás Pro köre offline csak
akkor folytatható, ha a Pro mondatok már letöltődtek. A dolgozat a saját mentését használja (V13.164), ez nem változott.

### A lecke állapota (V13.173)

Három külön állapot, mindegyik a saját adatából (`features/lesson-status.js`):

| Állapot | Mikor | Honnan |
| --- | --- | --- |
| Tananyag teljesítve | a lecke minden tartalmi lapja legalább egyszer megnyitva (bármilyen sorrendben), minden gyors kérdés megválaszolva; az Ellenőrizd magad lap nem számít | japán `globalStats.courseContent[leckeId]` (nap, szinkronizál), vagy az eszközön a teljes lapkövetés |
| Ellenőrzés teljesítve | egy teljes ellenőrző kör legalább 60%-kal | `courseRounds[leckeId].check.passed` |
| Lecke elsajátítva | tananyag és ellenőrzés, és egy legalább 80%-os ellenőrző kör az első sikeresnél későbbi napon | `courseRounds[leckeId].check.m` (régi eredménynél a `t`, ha a `last` legalább 80) |

**Lapkövetés.** Az eszközön a `localStorage` `lexi_course_seen_v1` kulcsán: `{ [leckeId]: { h, n, s, d? } }` (`h`: a
lecke kivonata, `n`: a tartalmi lapok száma, `s`: a megnyitott lapok kulcsai, `d`: a teljesítés napja). A mérce a lecke
valódi lapjainak listája: a `course_index.js` `laps` mezője, amelyet a `tools/build-course.mjs` a
`features/course-laps.js` `courseLapIds`-ével számol a leckéből (ugyanaz a sor, mint az olvasó `buildCourseLaps`
`required`-je; a gyors kérdés léte determinisztikus, csak a kérdés kiválasztása véletlen). Visszaolvasáskor minden
ellenőrizve van: a lecke az indexben, a kivonat egyezik (frissült lecke lapkövetése elvész), `n` pontosan a lapok száma,
`s` minden eleme a lecke egy létező lapja (a formailag helyes, de nem létező kulcs, például `madeup` vagy `rule:99`,
az egész bejegyzést érvényteleníti), legfeljebb annyi, ahány lap van, ismétlés nélkül számolva, a `d` csak akkor
érvényes, ha minden lap szerepel. Ami hibás, hiányzónak számít, és a következő írás eldobja. A `noteLapSeen` csak a
lecke létező lapját jegyzi fel, és ha az olvasó lapsora nem egyezik az indexével, nem ír; a `firstUnseenLap` csak az
ellenőrzött bejegyzésből, az index sorrendjében keres. Ha az index lapjai hiányoznak vagy hibásak, semmi nem
teljesül és semmi nem íródik. A teljesítés napja a szinkronizált `courseContent`-be is
bekerül: enélkül az elsajátítás eszközfüggő lenne. A `courseContent`-et csak a lapkövetés írja. Ha a felhőből jött
statisztikából mégis hiányzik (V13.178 óta az összefésülés nem törli; más fiókba lépéskor), de az eszközön a lapkövetés teljes,
a következő lapnál az eredeti nappal visszaíródik (küldetés és értesítő nélkül).

**A régi elolvasva dátum.** A `globalStats.grammarRead` megmarad, de a leckéknél nem számít tananyag-teljesítésnek
(a régi kódban a kör indítása is elolvasottnak jelölhette a leckét). A tananyag teljesítésekor a `grammarRead` csak
akkor íródik, ha még nincs (így a régi dátum nem változik, a gyakorlás „Elolvasott” köre pedig az új leckét is látja).
Az N3 témaköröknél minden maradt a régiben.

**Monoton.** Egyik állapot sem vész el egy gyengébb kör után. A hallás utáni kör, az olvasás és a szerkezetek
gyakorlása kiegészítő gyakorlás: az eredményük látszik, de egyik állapothoz sem kell (a tanulási úton a lépésük
kötelező marad).

**A következő lépés** (`lessonNextStep`, mindenhol ugyanaz): a tananyag folytatása („Tananyag folytatása · 12 / 31
lap”), az ellenőrző kör, az elsajátító kör (ha ma már írható), különben a következő lecke a könyv sorrendjében. Az
összesítőn a fő gomb a Hibáim újra (ha volt hiba), az Új kör (60% alatt), különben a következő lépés.

**Hol látszik.** A kör összesítőjén (h2 blokk, a kiegészítő körök gombjaival), az olvasó Ellenőrizd magad lapján (h4
blokk, „Tananyag folytatása” gomb az első meg nem nyitott lapra, a körök két csoportban), a Nyelvtan › Leckék
soraiban (`lessonStatusLine`; pipa csak az elsajátítotton) és fejlécében, a Modulok Nyelvtan kártyáján, és a tanulási
út ellenőrző lépésének sorában. A Lecke-zárás külön funkció marad (a szavak zárása, 90%): a blokkban a Dekiru
1–48. leckéknél egy tájékoztató sor („A lecke szavai: 12 / 62 megtanult · Lecke-zárás: még nem zárható”), ami a
Lecke-zárások képernyőjét nyitja; az állapothoz nem kell.

### Navigáció és Profil (V13.174)

Az alsó menü japán szókincsnél Kezdőlap, Gyakorlás, Modulok, Statisztika; a többi területen három menüpont (a Modulok
`hidden`). A Profil nincs a menüben, a fejléc `#account-btn` gombja nyitja. A menü állapotát egy függvény állítja
(`renderNavBar` a ui/screens.js-ben, a `showScreen` és az `applyMode` hívja): az aktív menüpont a `NAV_PARENT`
szerint, a lencse a látható elemek számához igazodik (`--nav-n`, a stíluslapban a lencse szélessége és asztalon a sáv
szélessége ebből számol), aktív elem nélkül (Profil) a lencse eltűnik. A modulok képernyői (`MODULE_SCREENS`) csak
japán módban nyílnak; más módban a `showScreen` a Kezdőlapot nyitja, a `setMode` a Modulokról is oda visz, és a
modulok képernyőinek saját üzenete („… a japán módhoz tartozik …”) is megmaradt. Új modulnál: a belépőjét a
`MODULE_GROUPS` megfelelő csoportjába kell tenni (js/features/modules-screen.js), a képernyőjét a `NAV_PARENT`-be
`'modules'` szülővel, a vissza gombja `openModules()`. Új tárolt adat nincs.

A Profil csoportjai (index.html, `#screen-profile`): `section.pf-group` kártyák, felül a Fiók és szinkron (`h2`),
alatta `section.pf-settings` a Beállítások címmel (`h2`), benne öt csoport (`h3`: Tanulás, Megjelenés és hang,
Emlékeztető, Adatok, Névjegy), a csoportokon belül a régi szakaszok (`section.pf-section`, a címük `h4`). Az
azonosítók és a vezérlők nem változtak. A szavas módok beállításai egy csoportban vannak: a `data-word-setting` a
Tanulás csoporton, Kana módban az egész csoport rejtve (features/profile.js).

### Lecke-zárás részkörökben (V13.175)

A zárás egy folyamat, ami több alkalomra is eloszolhat. Csak akkor indul, ha a lecke minden szava megtanult (ezt csak
induláskor nézi). Az első felmérés minden szót pontosan egyszer kérdez, rögzített sorrendben, 10 szavas részkörökben
(`chunkSizes`: 31 szó 10, 10, 11; 29 szó 10, 10, 9; az 1–2 szavas maradék az előzőbe kerül, így egy részkör legfeljebb
12 szó). A kérdésfajtát szavanként induláskor sorsolja (`kinds`), a hallás kapcsolója a folyamatra rögzül (`listen`).
A küszöb a teljes leckére: `lessonTestNeed(n) = ceil(n × 0,9)`, egész számokkal (60 → 54, 70 → 63, 75 → 68, 80 → 72).
A felmérés után csak a hibás szavak jönnek vissza, legfeljebb 10-es javítókörökben; a helyesen megválaszolt szót a
zárás nem kérdezi újra, a javított szó egyszer számít, az újra hibás a sor végére kerül. Amint a helyes válaszok
elérik a küszöböt, a lecke azonnal lezárul, akár javítókör közben is (a kör itt véget ér). A zárás csak mér: a szavak
adatai és az ismétlések nem változnak.

**Tárolás.** A folyamat a szinkronizált `globalStats.lessonTestRuns[lecke]`-ben: `{ v: 1, id, lesson, ids, kinds,
listen, right, wrong, firstRight, firstAt, fixRounds, started, updated }`. Minden válasz után mentődik (a
`logActivity`, majd a `saveStats` útján), így a felhőben is. Betöltéskor a `checkRun` ellenőriz: verzió, lecke, az
azonosító hossza, a szólista (nem üres, egyedi szöveg), a helyes és a hibás szavak (a lista részhalmazai, nem fedik
egymást), a kérdésfajták (minden szóhoz egy létező fajta, hallás nélkül hallásos nincs), az első eredmény (felmérés
közben `null`, utána egész szám), a dátumok és a számlálók; a hibás folyamatot figyelmen kívül hagyja. Ha a lecke
szólistája azóta megváltozott (`changed`), a zárás nem folytatható, csak újraindítható; a régi eredmények
megmaradnak. A részkörön belüli helyet a gyakorlókör helyi mentése (`lexi_practice_run_japanese`, V13.170) tartja
(`runId`, `phase`, `chunk`, `chunks`, `fixNo`, `closedRun`). Folytatáskor a `checkLessonTestRun` a helyi mentést a
tartós folyamathoz igazítja: más `runId` vagy hiányzó folyamat esetén a helyi kör lezárul („Ez a zárás itt már nem
folytatható…”), a már megválaszolt szavak maradnak, a többi közül csak a még nyitottak, a hiányzó nyitottak a végére
kerülnek; más részkörnél új kör indul a tartós folyamatból. Egy másik gyakorlás indításakor a félbehagyott zárás köre
a szokásos módon az előzményekbe kerül (`closePausedRun`), a folyamat megmarad.

**Eredmény.** Az első felmérés végén a `recordAssessment` új próbálkozást ír a `lessonTests[lecke]`-be (a
`history` új eleme `first`-tel, a `best` nem csökken, a régi, előzmény nélküli bejegyzés az első elem marad); a
javítás ugyanezt a próbálkozást frissíti (`updateAttempt`, csak ha a `run` azonosító egyezik). Részeredmény (félbehagyott
felmérés) nem írja felül a korábbi eredményt. Lezáráskor a folyamat törlődik; a konzisztencia-visszaállítás csak akkor
jár, ha a lecke korábbi legjobbja 90% alatt volt (`grantRestore()`), és a kör végének újrarajzolása vagy egy újrazárás
sem ad újat. Az újrakezdés a lecke oldalán, helyben megerősítve (nincs `confirm()`): a folyamat új azonosítóval indul,
a korábbi eredmények maradnak.

**Felület.** Állapotok a listában és a lecke oldalán: Még nem zárható, Zárható, Folyamatban („d / c részkör”), Javításra
vár („W szó”), Lezárva. A kör vége a részkör, az első felmérés, a javítókör és a lezárás szerint más (cím, alcím, a
mérő `#re-count`, a hibák címe, a gombok). A Kezdőlap, a Modulok kártyája, a Statisztika, a lecke menüje és a lecke
állapota blokk a folyamatban lévő zárást is jelzi. Teszt: `tests/lesson-test-run.test.js`, `tests/lesson-test.test.js`,
`tests/streak-restore.test.js`; böngészőben a 3e csoport, offline a 4. kör.

### Olvasmányok (V13.176)

A bővítés (N3 szint, személyes szókincsfedettség, új szövegek) terve és állása: `docs/OLVASMANYOK-2.md`, a tanulói
integráció: `docs/OLVASMANYOK-INTEGRACIO.md`; lásd lent az Olvasmányok 2.0 részt. A könyvtárban 18 szöveg van: a hat
lektorált és tizenkét új (három N5, három N4, hat N3), ez utóbbiak lektorálatlanok.

A japán nyelv hatodik területe (`MODES` nem tartalmazza, a `LANG_AREAS.japanese` igen; a fejlécben „Olvasás”, a
terület oldalán „Olvasmányok”). Olvasmányok módban (`body.mode-reading`) a Kezdőlap a könyvtár (`#reading-home`), a
Statisztika az olvasás haladása (`#reading-stats`), az olvasó a `#screen-reader` alképernyő (szülője a Kezdőlap). A
Gyakorlás és a Modulok itt nincs: az alsó menüben csak a Kezdőlap és a Statisztika, a `showScreen` a Gyakorlás és a
körök képernyőiről (`READING_HIDDEN`) a Kezdőlapra visz, és az olvasó más módban nem nyílik meg. A Profil szavas
beállításai és a félbehagyott kör sávja rejtve.

**Szövegek.** A forrás a `reading-src/<n>-<szint>-<név>.txt` jegyzet (fejléc `@id`, `@type` story / news / serial,
`@jlpt`, `@title`, `@titleHu`, `@lead`, `@gloss szó = magyarázat`; fejezet `# c1 | cím | magyar cím`; bekezdés
`p1: egység egység …` szóközzel tagolva, a ragozott alak mögött `{szótári alak}`, szám és számláló mögött `{#}`; alatta
`= magyar fordítás`). A `node tools/build-reading.mjs` ellenőriz és ír: a `reading/<id>.json` (rögzített mezősorrend,
LF) és a `reading_index.js` (`{ id, type, jlpt, title, titleHu, lead, words, kanji, h, ch: [{ id, title?, titleHu?,
words, paras }], ks? }`; `h` a JSON kivonata, `ks` a kana nézet egyértelműsítő szóközei). Hibás szövegnél nem ír.

**Szintszabály** (`checkText`, a felhasználó szabályai szerint): a kandzsi a szöveg szintjén vagy alatta (a
kandzsi-adat JLPT-szintje szerint), az olvasat a kandzsi olvasataiból levezethető (vagy indokolt kivétel); a szó
szintje az első kifejezett tanítási helyéé (Dekiru 1. könyv: N5, 2. könyv: N4; a JLPT-címke nem számít, és nem is
törlődik); leckéhez nem rendelt szó csak szómagyarázattal vagy leckére hivatkozó kivétellel (`LESSON_EXCEPTIONS`)
szerepelhet. A tanítottól eltérő jelentésű szónál (`UNTAUGHT_SENSES`: いつか, なくなる, おく, いま, ひ) szómagyarázat vagy
indokolt kivétel (`SENSE_EXCEPTIONS`) kell. A szómagyarázatok aránya a különböző tartalmi szavak legfeljebb 10%-a. Az いま és az ひ
2026-12-22 óta van a listán: a szókincsben ezen a kanán csak a 居間 (nappali) és a 火 (tűz) áll, ezért a 今 (most) és a 日
(nap) lapja a tomo, a tegami és a tosho szövegben, összesen öt helyen, a másik szó jelentését mutatta; azóta
szómagyarázatot kapnak.
Új szövegnél a `node tools/reading-senses.mjs` listáját (minden magyarázat nélküli szó a tanított jelentéseivel) kézzel
át kell nézni. A pilot (szövegek, tanulói próbák, jelentések) a `4226c40` commitban, a `pilot-v176/` mappában maradt meg.

**Megjelenítés.** A szóegység `"今日[きょう]"`, `"は"`, `["まっていました","まつ"]` vagy írásjel. A kandzsi nézet a
zárójelek nélküli szöveg, szóköz nélkül; a kana nézet a zárójelek olvasata, mondatrészenként szóközzel (`kanaText`: a
partikula és a segédszó a szóhoz tapad, írásjel és idézőjel mellett nincs szóköz), ahol a tapadás más szót adna (はは は,
ほん や), ott az index `ks` listája szerint külön. A kana nézet csak szóköznél és írásjel után törik (`keep-all`,
`<wbr>`), a túl hosszú rész a sor szélén. A magyarázott szó pontozott aláhúzással, a magyarázat a fejezet végén.

**Tárolás.** A haladás a japán `globalStats.reading`-ben (a felhővel szinkronizál, a konzisztenciát, a napi penzumot és
a naplót nem érinti): `{ v: 1, texts: { id: { s: 'progress' | 'done', c, p, t, d?, n } }, last }`. A beállítások a
`practiceOptions.reading`-ben (`script` kanji / kana, alapból kanji; `tr` a fordítás mindenhol; `level` all / N5 / N4 / N3;
V13.177-től `tip`: a szóra koppintás tippjét már bezárta; Olvasmányok 2.0: `mark`, az ismeretlen szavak jelölése, alapból
ki), nem szinkronizált. A kérdések eredménye (V13.177) a szöveg
`q` mezőjében, lásd lent. Olvasáskor minden ellenőrzött: ismeretlen szöveg nem jelenik meg, de nem törlődik; ismeretlen
fejezetnél a szöveg, ismeretlen bekezdésnél a fejezet eleje jön; hibás nap, szám vagy állapot helyett az alapérték; a
sérült `reading` objektum helyett üres. A mentett mód (`lastMode`) is ellenőrzött: csak ismert mód, különben angol. A
pozíció fejezetváltáskor, görgetés után (1 mp), a lap elhagyásakor és képernyőváltáskor mentődik; a befejezett szöveg
befejezett marad, újranyitva az elejéről indul.

**Offline.** A `reading_index.js` és a `js/reading/` az előtöltésben; a szövegek a leckék cache-first tárába
(`COURSE_CACHE`) kerülnek a pontos URL-lel (`?v=h`). Online a könyvtár első megnyitása után minden szöveg a
háttérben letöltődik; a még le nem töltött szöveg offline üzenetet és vissza gombot ad. Teszt:
`tests/reading-text.test.js` (a kana tagolás 16 esete), `tests/reading-data.test.js` (ellenőrzés, frissesség, a
jóváhagyott szövegek kivonata, a 13 + 3 mutációs eset), `tests/reading-area.test.js`; böngészőben a 3f csoport, offline
a 2. és a 4. kör.

### Interaktív olvasás (V13.177)

Az olvasó szavai koppinthatók (szólap: jelentés, olvasat, lecke, kandzsi, Meghallgatom, Megjelölöm), a bekezdések alatt
a Szavak lista és a Nyelvtan panel, a fejezetek végén szövegértési kérdések. A jóváhagyott szövegek forrása változatlan.

**Kiegészítő réteg.** A szöveghez tartozó `reading-src/extra/<ugyanaz a név>.txt` (formátuma a
`tools/reading-lib.mjs` `parseExtra`-jánál): `@text <id>`; `@sense c1/p2 いる 3` jelentésválasztás (bekezdés vagy `*`,
szótári alak, a lecke, ahol a szöveg jelentését tanítja; `| pontosítás` esetén a lapon „Itt:” sor); `== c1/p3 | cím`
nyelvtani megjegyzés `text:` (magyarázat, japán rész furiganával), `ref:` (szerepe `szerkezet`, `kapcsolodo`,
`ellenpelda` a lecke egy pontjára, címmel; vagy `szo` a lecke szólistájának egy szavára) és `ex:` (a lecke példája
lecke, pont, sorszám szerint, vagy saját példa szóegységekkel) sorokkal; `? c1/p4 | kérdés` (a bekezdés, amelyben a
válasz áll, több bekezdésnél `c1/p4-p5`), alatta egy `+` helyes és legalább két `-` rossz válasz. A build a szöveg
JSON-jának végére írja a `vocab` (`words`: az egy jelentésű szavak `{ l, hu }`-ja a leckék szólistáiból; `senses`:
bekezdésenként a választott jelentés), `notes` (bekezdésenként `[{ title, text, refs, ex }]`) és `questions`
(fejezetenként `[{ p, to?, q, a }]`, az első válasz a helyes) kulcsot; nélkülük a JSON betűre a V13.176-os. Az indexben
a fejezet `q`-ja a kérdések száma, `qh`-ja a kérdéssor kivonata (sha1, 10 jel).

**Ellenőrzés** (`extraJson`, hibánál a build nem ír). Minden koppintható szónak van jelentése; a leckékben több
jelentéssel tanított szónál minden előfordulásnak jelentésválasztás kell, a választott leckének tanítania kell a szót, és
a szint leckéi közé kell esnie; az ismétlődő és a fölösleges (a bekezdésben nem szereplő szóra mutató) választás hiba. A
megjegyzés ismert bekezdéshez tartozik, van címe, szövege és legalább egy hivatkozása; a hivatkozott lecke, pont és
szó létezik, a pont címe egyezik; a lecke példája betűre a leckéé; a saját példa átmegy a szintellenőrzésen (kandzsi,
olvasat, szókincs, nem tanított jelentés). A kérdés ismert bekezdés(ek)re mutat, pontosan egy helyes és legalább két
rossz válasza van, a válaszok különbözők, kérdőjellel végződik; fejezetenként legalább kettő (`QUESTION_MIN`), a
bekezdések sorrendjében. A magyar szövegekben nincs gondolatjel, felkiáltójel és emodzsi. A jóváhagyott réteg forrását
a `tests/reading-data.test.js` sha256 kivonattal rögzíti: tartalmi változtatás csak jóváhagyással, a kivonattal együtt.

**Szólap** (`js/reading/words.js`). A koppintható egység (`isTappable`): szó, nem írásjel, nem partikula vagy toldalék
(`FUNC`), nem szám és számláló. A kirajzolás `span.rd-w[data-i]`-be teszi (a szöveg betűre ugyanaz), a koppintást a
`#reader-root` egyetlen kezelője fogja (`openReadingWord('c1/p1', i)`); a szavak nem fókuszálhatók, a billentyűzetes és
képernyőolvasós út a bekezdés Szavak listája (ugyanaz a lap, gombokról). A lap (`#rd-word-modal`) a szóinformáció
mintáját követi (`.modal-overlay.open`, `aria-hidden`, `inert`; Escape és a háttér bezárja; a fókusz a bezáró gombra,
bezáráskor vissza oda, ahonnan nyílt): a szó a szövegbeli alakjában, az olvasata és a szótári alakja, a jelentés, az
„Itt:” pontosítás, a lecke, a kandzsik (jelentés, kun, on), Meghallgatom (a meglévő kiejtés) és Megjelölöm. A
szómagyarázatos szó a szómagyarázatot mutatja, Megjelölöm nélkül. Az első koppintás után az egyszeri tipp eltűnik
(`tip`). A lap az olvasó elhagyásakor (vissza, Elolvastam, másik képernyő) bezárul.

**Megjelölöm és a fókuszlista.** A Megjelölöm pontosan a meglévő japán lecke-fókusz jelölés: a `cardOf` a japán
szókincsben keresi a kártyát (a kana szerint; a több alakú kártyánál, pl. `いい/よい`, az egyik alak is elég), a
`toggleLessonFocus` Olvasmányok módban is a japán kártyát jelöli (`w.lessonFocus`, mentés a `lexi_words`-be, a felhő a
módosított beépített szavakkal viszi). A Szókincs fókusz listái (`getLessonFocusGroups`, a `__lesson:<n>` szűrő) és a
gyakorlókártya zászlója (`#lesson-focus-btn-<id>`) ugyanazt az állapotot látják; az értesítő is ugyanaz
(„Hozzáadva: Dekiru 8. lecke fókusz listája”). A lista a kártya leckéje szerint dől el: a több leckében tanított,
egy kártyára összevont szó (pl. できる: 16. és 21. lecke) mindegyik leckéjének listájában van, a leckéhez nem rendelt
kártya (a hat kivételszó: ありがとう, ぜんぶ, こんにちは, つぎ, つもり, もういちど) a „Lecke nélkül” listába kerül, ahogy
a gyakorlásban is. A `lessonLabel` Olvasmányok módban is jelzi a 2. könyvet (25. leckétől).

**Szavak és Nyelvtan.** A bekezdés alatti eszközsorban (`.rd-para-tools`) a Fordítás (ha nincs mindenhol bekapcsolva), a
Szavak és, ha van megjegyzés, a Nyelvtan gomb (`aria-expanded`, `aria-controls`); a panelek `#rd-words-c1-p1` és
`#rd-notes-c1-p3` (`role="region"`), a nyitott panelek az olvasóban maradnak nyitva (nézetváltáskor is), új szövegnél
csukva. A Szavak lista a bekezdés koppintható szavai, ismétlés nélkül; az „Itt:” pontosítás ott is
látszik. A megjegyzés: cím, magyarázat, példák, a leckék
hivatkozásai („A mondatban”, „Kapcsolódó”, „Ellenpélda”, „A szó”, a lecke nevével); a japán részek `lang="ja"`-t
kapnak, Kandzsi nézetben furiganával, Kana nézetben csak kanával. A nyelvtan képernyője nem nyílik meg az olvasóból.

**Kérdések** (`js/reading/quiz.js`). A fejezet végén (`#rd-quiz`, a szómagyarázat és a lapozó között) a kérdések
sorban, a válaszok próbálkozásonként keverve; kérdésenként egy válasz, utána „Helyes.” vagy „Nem jó. A helyes válasz: …”
és Megnézem a szövegben (`readingJump`: a bekezdéshez görget, kiemeli és fókuszálja). Az utolsó válasz után mentődik
(`recordQuiz`), az eredmény alatt az Újra; a félbehagyott próbálkozás nem mentődik. Az Elolvastam független a
kérdésektől. A bekezdésenkénti ellenőrzés adatmodellje megvan (a kérdés `p` és `to` mezője), a megjelenítése a
V13.178-ra maradt.

**Tárolás.** A szöveg rekordjában `q: { c1: { l, b, a } }`: `l` a legutóbbi és `b` a legjobb befejezett próbálkozás
(`{ k, n, d, h }`: helyes, kérdésszám, nap, a kérdéssor kivonata; a legjobb az egyenlő eredménynél a régebbi marad), `a`
az összes befejezett próbálkozás összesen (`{ k, n }`: minden próbálkozás hozzáadódik, az újrapróbált fejezeteké is).
Olvasáskor minden ellenőrzött: az `l` és a `b` csak akkor érvényes, ha az `n` a fejezet mostani kérdésszáma és a `h` a
mostani kivonat (megváltozott kérdéssornál a régi eredmény nem jelenik meg, az összesítés marad); a `k` legfeljebb `n`,
a nap érvényes; ismeretlen fejezet, sérült érték kimarad. A `savePosition` és a `markDone` a `q`-t és az ismeretlen
kulcsokat megtartja. A `q` a `globalStats`-szal szinkronizál. A könyvtár sorában „Kérdések k/n” (a fejezetek legutóbbi
eredményének összege, ha minden fejezetnek van), a Statisztikában a Szövegértés sor (az összesítés: helyes válasz,
kérdés, arány).

**Offline.** A `words.js` és a `quiz.js` az előtöltésben; a jelentések, a megjegyzések és a kérdések a szöveg
JSON-jában, így offline is megvannak. Teszt: `tests/reading-data.test.js` (a réteg: 514 koppintható szó jelentéssel, a
17 jelentésválasztás, 7 megjegyzés, 27 kérdés, a jóváhagyott forrás kivonata, mutációs esetek),
`tests/reading-interactive.test.js` (szólap, Szavak, Nyelvtan, tipp, bezárás), `tests/reading-quiz.test.js` (kérdések,
mentés, ellenőrzés, könyvtár, Statisztika), `tests/reading-focus.test.js` (a fókuszlista teljes útja: olvasó, mentés,
Szókincs, gyakorlókártya, újratöltés), `tests/reading-cloud.test.js` (a jelölés és az eredmény a felhőn át két eszköz
között); böngészőben a 3g csoport, offline a 4. kör.

### Olvasmányok 2.0 (V13.178)

**Szövegek.** Az új szövegek forrása `@format 2` sorral jelzi az új formátumot (témakör, eredet, lektoráltság, nevek,
nyelvtani elemek, szókártya-döntések, állandó furigana, válaszmagyarázat): `docs/OLVASMANYOK-2.md` 6. pont. A hat lektorált
szöveg forrása, JSON-ja és indexsora betűre változatlan. Új szöveg előbb az `olvasmanyok-2/src/`-be kerül (a mappa most üres, ezért nincs a repóban), onnan a
`node tools/build-reading.mjs --check olvasmanyok-2/src` ellenőrzi; jóváhagyás után `git mv` a `reading-src/`-be, és
`node tools/build-reading.mjs`.

**Szólista az indexben.** A `READING_WORDS` szövegenként a számolandó szavakat adja, előfordulás szerint: `w` a szókártya
kanája, `g` a kártya nélküli vagy más szóéval ütköző szó (今, 日), amely sosem lehet ismert. A tulajdonnév, a szám, a partikula és a
nyelvtani elem egyikben sincs, a ragozott alak a szótári alakjával szerepel. A szó és a kártya összekötését egyedül a build végzi
(`tools/reading-cards.mjs`), az app nem találgat.

**Fedettség** (`js/reading/coverage.js`). `textCoverage(id, cards)` a könyvtárnak és a fejlécnek, `unknownWords(id, cards)` a
jelölésnek, ugyanabból a listából; a megtanultságot az `isLearnedWord` dönti el. Megnyitáskor számol, semmit nem ír, nem tárol és
nem szinkronizál. Egyezése a `tools/vocab-coverage.mjs`-sel teszttel védett.

**Lektorálatlan.** Egyetlen forrása a szöveg `@review` sora (az indexben `review: 'none'`). Lektorálás után ezt az egy sort kell
átírni és újraépíteni; a hat régi szövegben nincs ilyen mező.

**Tesztek.** `tests/reading-n5-new.test.js`, `tests/reading-n4-new.test.js`, `tests/reading-n3-new.test.js` (a könyvtár
tizenkét új szövege: ujjlenyomat, szókártyák, fedettség, megjelenítés),
`tests/reading-audit.test.js` (a `docs/OLVASMANYOK-AUDIT.md` táblái a forrásból), `tests/reading-format2.test.js` (az ellenőrző
szabályai), `tests/reading-library.test.js` (a könyvtár képernyője), `tests/reading-library-coverage.test.js` (az app fedettsége az
eszközével és egy külön számlálással összevetve), `tests/reading-reader-head.test.js` (fejléc, jelölés),
`tests/reading-ruby.test.js` (furigana, válaszmagyarázat); böngészőben a 3i (minden új szöveg teljes végigolvasása és valódi
offline próba) és a 3j csoport (könyvtár, fejléc, jelölés, kontraszt; mobil és asztali külön), offline a 4. kör.

### Kiadás

**Verziószabály** (V13.172.1). A verzió három szám: fő.mellék.javítás (a `package.json`-ben mindig mind a három).

| Változás | Szabály | Példa |
| --- | --- | --- |
| Javítás: hibajavítás, apró felületi javítás, meglévő funkció finomítása | az utolsó szám +1 | 13.172.0 → 13.172.1 |
| Új funkció: új modul, új lehetőség, visszafelé kompatibilis fejlesztés | a középső szám +1, az utolsó 0 | 13.172.1 → 13.173.0 |
| Nagy változás: architektúra, adatszerkezet-váltás, migrációt vagy kompatibilitási módosítást igénylő változás | az első szám +1, a többi 0 | 13.173.0 → 14.0.0 |

A kiadás neve a `.0`-s kiadásnál két szám (V13.173), a javító kiadásnál három (V13.172.1). Ez a név kerül minden
helyre, együtt: `package.json` és `package-lock.json` (a teljes verzió), `index.html` (`?v=<név>` a script / style
linkeken; a Profil a `main.js` paraméteréből mutatja a verziót), `sw.js` (`CACHE_NAME` = `lexilearn-v<név>`, pontok
helyett kötőjellel; az új név miatt frissül a telepített app), a `js/main.js` fejléce és indító sora, és a README
jelvénye. Az `index.html` `?v=` paraméterei közé az import map értékei is beletartoznak (V13.178): a csere ott is
fusson. A `tests/version.test.js` elbukik, ha bármelyik eltér. Új modul fájlnál vedd fel a `sw.js`
`STATIC_ASSETS` listájába és az `index.html` import mapjébe is (`"./js/<útvonal>": "./js/<útvonal>?v=<név>"`,
betűrendben); a `tests/sw.test.js` és a `tests/import-map.test.js` elbukik, ha kimarad, vagy ha a lista nem létező
fájlt tartalmaz (egyetlen hiányzó fájl miatt a service worker nem települ, és az app nem működik offline). A kiadás
előtt a `npm run check` mellett a `npm run check:browser` és a `npm run check:offline` is fusson.

**Service worker és frissítés** (V13.178). Az első telepítés nem tölt újra: a lap a hálózatról betöltött fájlokkal fut
tovább, a service worker a háttérben előtölt, a régi tárak törlése után átveszi a lapot (`clients.claim()`), és ettől
kezdve offline is minden a gyorsítótárából jön. Kiadáskor (új `CACHE_NAME`) az új service worker azonnal aktív
(`skipWaiting`); a lap (`js/app/sw.js`) `GET_VERSION` üzenettel megkérdezi a verzióját, és csak ha az eltér a saját
`main.js?v=` paraméterétől, jön a „Új verzió érhető el.” értesítő a Frissítés gombbal: nyugodt képernyőn (Kezdőlap,
Gyakorlás, Modulok, Statisztika, Profil; kör, olvasás vagy dolgozat közben nem, utána igen, a háttérből visszatérve
újra), az alsó sáv fölött, 8 másodpercig, a gomb a beúszás alatt nem kattintható. Magától az app soha nem tölt újra.
A Frissítés előbb lefuttatja a `pagehide` mentőket (olvasási pozíció, körök, gyakorlókör, dolgozat) és a teljes
mentést (`saveState`, legfeljebb 1,5 másodpercig vár rá), utána pontosan egyszer újratölt. A verziókeveredés ellen az
import map minden `js/` modult a `?v=<név>` címére irányít, így a kiadás utáni első megnyitáskor a régi service worker
alatt is egyetlen változat fut. A service worker a saját verziójú `?v=` kérést az előtöltött fájllal szolgálja ki
(`ignoreSearch`), az idegen verziót a hálózatról adja, tárolás nélkül, a verzió nélküli kérést csak a saját tárából;
a navigáció válaszát nem tárolja (offline az előtöltött `index.html`). Az import mapet nem ismerő régi böngészőkben
(Chrome 89, Firefox 108, Safari 16.4 előtt) az `index.html` `#sw-heal` védőszkriptje csak sikertelen indulás és
vezérlőcsere után, munkamenetenként legfeljebb egyszer tölt újra. A Firebase SDK három fájlja (www.gstatic.com) is
előtöltött, hogy a `firebase-sync.js` offline is betöltsön. A `COURSE_CACHE` és a `KANJIVG_CACHE` változatlan.

**GitHub Actions** (`.github/workflows/check.yml`): minden pushra (bármelyik ágra), pull requestre és kézzel az
Actions fülről három feladat fut párhuzamosan (Node 22, Ubuntu, UTC-s gép): a **Lint és tesztek** (`npm ci`,
`npm run check`; az időzónát a `vitest.config.js` rögzíti), a **Biztonsági próba** (`npm run check:rules`,
`npm run check:security`), és a **Böngészős és offline próba** (`npm ci`,
`npx playwright install --with-deps chromium`, `npm run check:browser`, majd akkor is, ha az elbukott,
`npm run check:offline`). Ha a böngészős próba elbukik, a képei (`SHOTS=shots/browser`) a futás oldalán 7 napig
letölthetők (`bongeszos-kepek`). A commit mellett zöld pipa vagy piros kereszt jelzi az eredményt, a README jelvénye a
main állapotát mutatja. A munkafolyamat csak olvas (`permissions: contents: read`). Ha az Actions piros, a mainre nem
kerül a változás. A fejlesztői ágon egy második munkafolyamat is fut (`kiadasi-or.yml`): ellenőrzi a nyilvántartást, és ha van élesítésre
váró jelölt, a „Kiadási őr” eredményét a jelölt commitjára írja ([FEJLESZTOI-KOZPONT.md](FEJLESZTOI-KOZPONT.md), 14. pont).

## Azonos kanájú szavak (homográfok)

Az app a japán szavakat kana szerint azonosítja (`ja_<kana>`), ezért egy Dekiru-szó és egy azonos kanájú
`japanese_words.js` / `jlpt_n3_words.js` szó egy kártyát kap (`syncNewWords`, `js/core/storage.js`).

- **Ugyanaz a szó** (もくてき = 目的): a jelentés és az írásmód az N3 adatából jön. A szó Dekiru-szó marad
  (`source: 'dekiru'`), így a Statisztika lecke-nézete is számolja.
- **Más szó (homográf):** a Dekiru-rekordnak saját `kanji` mezője van, ami eltér a másikétól (いか: `kanji: '以下'`
  a 27. leckében, 烏賊 az N3-ban). A kártyán a lecke jelentése áll elöl, utána a másik szóé (mint az いる / かける
  több leckés jelentéseinél), az írásmód mindkettő (`以下・烏賊`); ami a leckében már szerepel, nem ismétlődik.
  Gépelésnél bármelyik írásmód jó. Jelenleg 12 ilyen szó van, kettő az 1. könyvben (かえる, くも).
- **Új adag után** (N3 vagy Dekiru): a `node tools/homographs.mjs` listázza a jelölt homográfokat és a gyanús,
  jelöletlen párokat (nincs közös szótő a két jelentésben). Ezeket kézzel kell átnézni, a legtöbb csak szinonima.
  A `--all` minden azonos kanájú párt kiír.
- **Témakörök:** a Dekiru-szavak címkéi betöltéskor az adatfájlból jönnek (V13.45 óta nem adódnak a mentett
  címkékhez), így egy címkejavítás a meglévő mentésekben is érvényes, külön migráció nélkül.

## Jelentés javítása (fordítás-ellenőrzés, V13.108 óta adagonként)

- **Dekiru-szó:** a betöltés a mentett jelentéshez fűzi az adatfájlét (`mergeText`), ezért egy javított rész mellett
  a régi is megmaradna. A régi rész a `js/core/storage.js` `MEANING_FIXES` táblájába kerül (kana → { régi rész: új rész },
  üres új rész = törlés), a `tests/meaning-audit.test.js` pedig egy régi mentéssel ellenőrzi.
- **N3, alapszótár és angol szó:** a jelentés betöltéskor az adatfájlból jön, elég az adatot javítani. Az angol szó
  (`en`) vagy a kana elírása viszont az azonosítót változtatja: az a `RENAMED_WORDS`-be kerül (V13.110 óta az
  `english` ága is működik, `en_` előtaggal), és a szó példamondatában is át kell írni. Egy angol szó csak egyszer
  szerepelhet az adatban (a teszt ellenőrzi); a korábban kétszer mentett példányokat a betöltés egyesíti.
- **Azonos Dekiru- és N3-szó** (nem homográf): a kártyán az N3 jelentése látszik, a leckéé nem. Ha a lecke egy
  jelentést hozzátesz (えらい: magas rangú, わかれる: elbúcsúzik), azt az N3 adatba kell felvenni (V13.109).
- Ha a szónak példamondata van, a fordítását is a javított jelentéshez kell igazítani.
- **Kandzsi** (V13.133, mind az 1715 átnézve): a jelentés betöltéskor mindig a `kanji_data.js`-ből jön, elég az adatot javítani.
  Két kandzsinak nem lehet azonos jelentése, mert a magyarból választós kérdésnél mindkettő helyes válasz lenne
  (a `tests/kanji.test.js` ellenőrzi); a közeli párokat a második jelentés különbözteti meg (夕 alkony / este, 晩 este / éjszaka).

## Felhő adat (Firestore)

Minden a `users/{uid}/data/` alatt van (a Firestore szabály ezt a gyűjteményt engedi a saját felhasználónak):

| Dokumentum | Tartalom |
|---|---|
| `v2_manifest` | kis index: `updatedAt` + minden rész hash-e; a többi eszköz ezt figyeli |
| `v2_{mód}_meta` | statisztika, napi feladatok, saját listák |
| `v2_{mód}_w0` … `w7` | a gyakorolt / saját szavak, azonosító szerint 8 részre osztva |
| `snapshot` | a V13.3-ig használt egyetlen dokumentum; csak migrációhoz és biztonsági mentésnek marad meg |

Mentéskor csak a megváltozott részek íródnak, egy atomi batch-ben a manifesttel együtt. Egy rész
jóval 1 MiB alatt marad (N3 szintű adatnál kb. 200 KB). Az első V13.4-es szinkron eszközönként
egyszer a régi `snapshot`-ot is megnézi, és ha az frissebb (egy még régi verziójú eszköz írta),
abból migrál.

A manifest V13.178 óta két mezővel több: `merge: 1` (az utolsó író már összefésülve ír) és `writers` (eszközönként az
utolsó beért mentés azonosítója). A régebbi verziók ezeket nem olvassák, a szerkezet nekik változatlan.

A spanyol adatcsoport saját jegyzéket kap: `v2_es_manifest`, `v2_spanish_meta`, `v2_spanish_w0` … `w7`, ugyanazzal a kóddal. A kiadott verzió a
`v2_manifest`-et mindig csak az általa ismert módokkal írja újra, ezért egy új nyelv közös jegyzékben elveszne (`tests/mixed-version.test.js`).
Amíg a tanulónak nincs spanyol haladása, a külön oldal (`lazy`) semmit sem ír és nem figyel. A `keepUnknown` csoportnál egy még ismeretlen
beépített szó haladása is megmarad, hogy egy lemaradt verzió ne törölje a frissebb verzió szavait.

## A haladás megőrzése: felhő, offline, két ablak (V13.178)

V13.177-ig minden megnyitás és minden más eszközről jött változás a felhő állapotával írta felül a helyit, két ablak közül
pedig az utoljára mentő a másikét. Egy ismétlés így elveszett, ha az app a 3 mp-es feltöltés előtt bezárult, ha offline
történt, ha közben egy másik eszköz mentett, vagy ha egy régebben megnyitott ablak mentett utána.

**Összefésülés** (`js/core/merge.js`, tiszta függvények). Háromutas: a közös alaphoz képest dől el, melyik oldal változott.
Csak az egyik: az marad. Mindkettő:

| Adat | Szabály |
|---|---|
| ismétlőkártya (`srs`, `srsRev`, külön) | egészben a frissebb: a későbbi `last`, azon belül a több `reps` |
| fordított kártya (`srsRev`), ha valamelyik példányt még nem értékelték | az értékelt marad, bármilyen napú; két értékeletlenből a korábban kiosztott (HB-01) |
| `totalCorrect`, `totalWrong`, napi napló, `totals`, `items` c / w | mindkét oldal növekménye hozzáadva az alaphoz |
| egymás utáni találatok, utolsó próbálkozás | a későbbi válasz oldaláról |
| megtanulás, kezdés napja | a korábbi |
| tanult napok, napi napló napjai, tananyag, elolvasott leckék | unió, sosem fogy |
| előzmények, körök | unió; a helyi, 100-nál hosszabb előzményt a felhő nem rövidíti |
| dolgozatok kitöltései (`exams`) | unió, időrendben, a legutóbbi 200; ami az egyik oldalról hiányzik, az nem törlés (LL-037) |
| napi feladat (azonos nap, típus, célszám) | egészben a haladottabb, a saját témájával; egyenlőnél a felhőé, ha az az alap óta változott (HB-03) |
| egyéb beállítás | aki változtatta; ha mindkettő, a helyi |

Közös alap nélkül (az első szinkron V13.177 után) a frissebb kártya és a nagyobb számláló
marad, a beállítás a felhőé. Az ütemezéshez az összefésülés nem
nyúl, a kártyákat egészben hagyja. A fordított kártya külön szabálya azért kell, mert azt az app magától osztja ki, a megnyitáskor, még a
szinkron előtt: a kiosztás napja nem ismétlés. Az értékelt kártya akkor is megmarad, ha az összefésülés szerint csak a másik oldal változott
(`keepRated`). Régi verziójú eszköz a felhőt még vakon írja felül: az új verzió ilyenkor (nincs
`merge` jel) a frissebb kártyát és a nagyobb napi értéket tartja meg, és visszatölti; a régi eszközön magán a régi hiba él.

**A felhő** (`firebase-sync.js`). Egy kör: a másik ablak mentésének beolvasása, a felhő betöltése, összefésülés, helyi
mentés, feltöltés tranzakcióban. Ha a manifest közben változott, a feltöltés semmit sem ír, és a kör újraindul. A közös
alap a `lexi_cloudsync_base` kulcsban van (`bases`: a sorszámozott összefésülések felhő-állapota; `pending`: az elindított,
vissza nem igazolt mentés). A mentett haladás `_cloud` mezője mondja meg, melyik alaphoz tartozik, a `writers` pedig, hogy egy
félbeszakadt mentés beért-e: így bárhol szakad meg, semmi sem vész el és nem számolódik kétszer. Kör indul:
bejelentkezéskor, 3 mp-cel az utolsó helyi mentés után, háttérbe kerüléskor azonnal, előtérbe kerüléskor, ha van
feltöltetlen változás, a hálózat visszatérésekor és más eszköz mentésekor; hiba után 10 mp, 30 mp, 1 perc, majd 5 percenként.

**Két ablak** (`js/core/local-store.js`, adatcsoportonként). Minden mentés egy jelet is ír (`lexi_rev`). Ha a jel nem az, amit az ablak utoljára
látott, előbb beolvassa és összefésüli a tárat, és csak utána ír (Web Locks zárban). A többi ablak BroadcastChannelen
értesül; ha ez elmarad (befagyasztott lap), a következő mentése vagy előtérbe kerülése pótolja.
A zár egy írásra legfeljebb 0,5 mp-ig vár (egy beragadt írás nem tartja fel a többit); az ablak a saját, még vissza nem
igazolt írását a jeléről ismeri fel.

**Gyors bezárás.** Az ismétlés értékelése és a Tanulás döntése a koppintáskor mentődik (V13.177-ig a kártya kirepülése, 0,24 s
után). Ha a lap elrejtésekor még tart egy mentés, a haladás szinkron a localStorage-ba kerül (`lexi_unsaved:<ablak>`), és a
következő betöltés visszafésüli. A beállítások (`lexi_settings`: téma, szűrők, kijelölés) nem részei ennek, ott az
utolsó mentés marad.

**Ha a mentett haladás nem olvasható be** (HB-04; `js/core/store-check.js`, `js/ui/store-error.js`). Az üres haladással elinduló app a legrosszabb hiba:
a tanuló azt hiszi, mindene elveszett, és amit közben csinál, az elvész vagy a jó adat helyére kerül. Ezért az indulás szabálya: amíg a
mentett haladás nincs beolvasva, az app nem indul el, és semmi sem írható.

- **A könyvtár saját példány** (`vendor/localforage-1.10.0.min.js`), a service worker kötelező fájlja: nélküle az új verzió nem települ, és a régi marad érvényben.
  A változata szándékosan ugyanaz, mint a korábbi, cdnjs-ről jövőé. Frissíteni csak külön feladatként, régi tárral kipróbálva szabad.
- **Ellenőrzés az első olvasás előtt** (`openStore`): megvan-e a könyvtár, és az IndexedDB nyílt-e meg. Ha az IndexedDB hibázik, a localForage szó nélkül a
  localStorage-ra vált, ahol a haladás nincs meg: ez hiba. Kivétel az a böngésző, amelyikben egyáltalán nincs IndexedDB, mert ott mindig a tartalék tár volt a
  haladásé.
- **Az olvasás hibája az indulást állítja meg** (`loadState`, `reading`, `checkShape`), bármelyik adatcsoporté: a hiányzó adat új tanulót jelent, az olvashatatlan
  vagy sérült nem. A betöltésig a `storage.js` `loaded` jelzője hamis, és ilyenkor egyik mentés sem ír; hibás indulás után végig az marad.
- **A szinkron sem indul:** a `firebase-sync.js` az `appLoaded` teljesülésére vár, ami hibás indulásnál nem jön el. Ha a tár később, a szinkron közben bukik el (a
  közös alap vagy a jegyzék olvasása), a kör sikertelen, és újrapróbálkozik: üres alappal nem fésül össze.
- **A régi formátumok átalakítása** (`migrateOldSave`) a szavakat írja utoljára, és a régi mentést csak a kész átalakítás után törli. Ha közben elbukik egy írás, a
  következő indulás elölről kezdi. Az olvashatatlan régi szöveg a helyén marad.
- **A hibaképernyő** (`guardStart`) megmondja az okot, azt, hogy semmi sem törlődött, és az Újrapróbálom újratölti az oldalt. Olvasási hibánál a `recover.html`-re is
  mutat, amely ugyanezzel az ellenőrzéssel dolgozik. 10 mp-nél hosszabb betöltésnél várakozást kérő szöveg jön, ami magától eltűnik.
- **Korlát:** ha a tár tartósan sérült, az app ezen a böngészőn nem indul el. A kiút a visszaállító lap mentésfájlból, vagy egy másik böngésző vagy eszköz a
  felhőből. A használat közben betelő tárhely jelzése nem része ennek.

**Fiókok ugyanazon az eszközön** (`js/core/profile.js`, `js/app/accounts.js`). Minden fióknak saját helyi tára van, ezért két
felhasználó haladása nem keveredhet. A tár neve a kulcsok utótagja: nincs (a régi kulcsok), `@guest` (bejelentkezés nélkül)
vagy `@u.<uid>`; így külön van a haladás, a beállítások, a közös alap, a gyorsmentés és a félbehagyott körök,
olvasmányok, leckeállások is. A téma, az emlékeztető és a hangbeállítás az eszközé. Új személyes `localStorage`- vagy
localForage-kulcsot mindig a `slotKey()`-en át kell használni, és a `PERSONAL` listába felvenni.

- **Váltás:** be- és kijelentkezéskor a `settleAccount()` elmenti a mostani tárat, feljegyzi az újat (`lexi_profiles`), és
  újratölti az oldalt. Egy ablak tára a betöltéstől az újratöltésig állandó, így a memóriából sem juthat át semmi. A többi
  ablak is vált. Szinkron csak akkor indul, ha a bejelentkezett fiók tára van nyitva; ha a feljegyzés nem sikerül, vagy a
  tár közös alapja másik fióké, nincs feltöltés.
- **Régi adat gazdája:** az utótag nélküli kulcsok azé a fióké, amelyikkel az eszköz utoljára szinkronizált
  (`lexi_cloudsync_base.uid`, a V13.177-nél `lexi_cloudsync_meta.cloudV2Uid`); ha ilyen nincs, de a frissítéskor be volt
  jelentkezve valaki, az övé. Amit a régi verzió már összekevert, azt utólag nem lehet szétválasztani.
- **Bejelentkezés nélküli haladás:** belépéskor az app megkérdezi, a fiókhoz kerüljön-e; magától sosem adja hozzá. Igen: ha a
  fióknak még nincs itt tára, a régi kulcsok helyben az övéi lesznek, különben összefésülődik, és csak a sikeres
  mentés után törlődik a vendég tárból. Nem: külön marad, és ugyanarra a haladásra
  ugyanannál a fióknál nem kérdez újra.
- **Összevonás, számlálók** (`absorbSlot`, `mergeIntoAppData` `disjoint`): a két haladás külön szerzett, ezért a napi napló, az
  összesített számlálók és a szavankénti jó és hibás találatok összeadódnak (a fiókban 3, vendégként 2 ismétlés ugyanaznap: 5);
  csak az egyik oldalon meglévő nap változatlan. Az ütemezés nem adódik össze: szavanként egészben a frissebb kártya marad.
  Kétszer semmi sem számít: az átvétel azonosítója (`_adopted`) a szavakkal és a statisztikával is egy objektumban mentődik,
  részenként, így egy megszakadt átvétel akkor is megismételhető, ha a kettőből csak az egyik ért be; ugyanezért a mentés
  visszaigazolása is részenkénti (`confirm`). A vendégként visszatöltött mentés (`lexi_shared`: szavak, statisztika) közös
  résznek számít; átvétel után a vendég tár új nevet kap (`guest.<id>`), egy
  lemaradt ablak a régit már nem hozhatja vissza. Ugyanez az összeadás érvényes, amikor egy fiók egy új eszközön először
  találkozik a felhőjével (`_fresh`); a V13.177-ről frissülő eszközön nem, mert ott a helyi adat a felhőben is meglehet.
  A többi adatcsoportra (ma a spanyol) ez a kivétel nem áll: azt a V13.177 nem ismerte, ezért ott a frissülő eszközön is külön szerzett
  haladásnak számít (`markExtraGroups`).
- **Összevonás, csillagok és zászlók** (`bookmarked`, `lessonFocus`; `mergeWords` `adopt`): a vendégként adott jelölés átkerül a
  fiókba, a fiók meglévő jelölése marad. Az átvétel itt is egyszeri (`_adopted`): megismételve nem hozza vissza, amit közben
  levettek. Ha a fiók ezen az eszközön még nem találkozott a felhőjével, az átvett jelölések listája (`_guest`) a szavakkal
  együtt mentődik, és az első szinkronkor ezeknél a helyi állapot dönt (`keepGuestFlags`); utána a lista megszűnik.
  Egy visszatöltött mentés jelölése (`lexi_shared.backup`) nem vendégként adott: csak üres fiókba kerül át, mert máshol
  azóta szándékosan levehették. A felhő nem jegyzi fel a levett jelölést, ezért ilyenkor nem dönthető el, hogy a fiók
  levette, vagy sosem ismerte; az app a levettet feltételezi. A normál szinkron konfliktuskezelése nem változott.
- **Visszaállító lap** (`recover.html`): az éppen nyitott tárral dolgozik, a gomb és a szöveg a fiók e-mail-címét írja ki
  (`lexi_profiles.labels`). Más fiók mentésének visszatöltése előtt rákérdez.
- **Belépéskor** a Google mindig megkérdezi a fiókot (`prompt: 'select_account'`, `signInGoogle`). Enélkül egyetlen
  bejelentkezett Google-fióknál választó nélkül azzal léptetne be, és közös eszközön nem lehetne fiókot váltani.
- **Kijelentkezéskor** legfeljebb 3 mp-ig vár a feltöltésre; ami nem ért fel, a fiók tárában marad, és a következő belépés viszi fel.

**A „Tudom” állapot** (V13.178). A felhőbe minden olyan szó felkerül, amelynek van bármilyen állapota (`isBlankWord`), a csak
elkezdett (`introducedAt`) is. Ismétlőkártyája és ismétlési előzménye ettől nem lesz.

A biztonsági mentés fájljába a `_cloud` jel nem kerül be; a betöltése a többi ablakot és a felhőt is összefésülve éri el.

**Külön adatcsoport a mentésfájlban** (`js/core/backup.js`). A spanyol a `words`, `stats`, `playlists` és `settings` részben a többi mód mellett áll, csak ha
van haladása; a fájl formátuma nem változott, egy régi verzió a spanyolt kihagyja. A `readBackup` külön adja vissza (`extra`), az app és a
`recover.html` a saját kulcsaiba írja. Ha a fájlban vagy az eszközön van spanyol haladás, az app a visszatöltés előtt kiírja, mely nyelveket cseréli
le (`#restore-modal`). Amelyik nyelv nincs a fájlban, azé változatlan marad. A kérdőablakok közös kezelője a `js/ui/ask.js`.

## Ismétlésütemezés (SRS)

Anki-szerű: minden tanult szó `stats.srs` mezőjében él a következő esedékesség (`due`), a stabilitás
(`s`, nap), a nehézség (`d`, 1-10), az utolsó ismétlés napja, az ismétlések és visszaesések száma.
A stats-szal együtt mentődik és szinkronizálódik.

- **Algoritmus:** FSRS-5 az alapértelmezett paraméterekkel, 90%-os célzott megtartással, napi felbontással.
- **Új szó:** a tanuló kártyán a "Tudom" csak elkezdi a szót (`stats.introducedAt`, Tanulás alatt); ez a dátum számít a napi penzumba. V13.97 óta ismétlőkártyát nem ad: kártyája csak megtanult szónak van. A régebbi "Tudom"-kártyákat a még meg nem tanult szavakról a `dropLearningCards()` veszi le betöltéskor és felhő szinkron után (`seedSrsAll`); a kézi szüneteltetés jelzője marad.
- **Ismétlés:** Újra / Nehéz / Jó / Könnyű; az Újra még ma visszajön. Egy alkalom legfeljebb 20 kártya.
- **Ismétlés módja (V13.31):** `globalStats.reviewStyle` módonként: `type` (alap) / `choice` / `self` / `mixed` (kártyánként véletlen). Gépelésnél és választásnál az app dönti el, tudtad-e: helyesnél Nehéz / Jó / Könnyű, hibásnál Újra ("Elírás volt" után mégis értékelhető). Az ellenőrző a `js/core/answer.js` (`checkMeaning`, `checkJapanese`), a Gépelős gyakorlás is ezt használja.
- **Spanyol válasz (2. fázis, 1. rész):** `checkSpanish(beírt, szó, szójegyzék)` ugyanebben a fájlban. Az ékezet, az elírás és a hiányzó névelő
  jó válasz, de szól róla (`spelling`, `typo`, `article`); a rossz nemű névelő, a többes szám, a ragozott alak és a másik létező szó hibás, és
  megmondja, mi volt a baj. A szójegyzék (`spanishLexicon`) a tanult szavak alakjaiból és egy kézi listából áll. A kiírandó mondatokat a
  `spanishVerdict` adja; a spanyol alak külön mezőben jön, hogy `lang="es"` jelölést kaphasson. A teljes szabálytábla:
  [SPANYOL-SPECIFIKACIO.md](SPANYOL-SPECIFIKACIO.md), 7. pont. A japán és az angol ellenőrzés nem változott. Az appban a `checkSpanishWord` és a
  `checkSpanishMeaning` (`js/spanish/words.js`) hívja, a letöltött szavak szójegyzékével. Válaszlehetőségnek nem kerül egymás mellé két szó,
  amely ugyanazt jelenti (`sameAnswer`: el amigo és el novio, adiós és hasta luego).
- **Fordított kártyák (V13.31):** `stats.srsRev`, saját FSRS-ütemezéssel; a sorban `r:<id>` kulccsal. Japán és angol módban, ha az eredeti kártya köze legalább 7 nap; módonként naponta legfeljebb 5 új (`seedReverseCards`, a napi számláló a `globalStats.reverseSeeded`-ben, így szinkronizálódik). Betöltéskor és az ismétlés indításakor jönnek. Fordított kártyát csak megtanult szó kap. **V13.178: legkorábban másnap.** Az új fordított kártya holnaptól esedékes, és egy meglévő sem jön azon a napon, amikor az eredetit értékelted vagy ma még esedékes: a `cardDue` ilyenkor holnapot ad (a tárolt `due` nem változik). Ezt használja a sor, a Kezdőlap száma és az előrejelzés; egy már futó sorból is kimarad, ha az eredetit közben másik ablakban vagy eszközön értékelted.
- **Fordított kártyák, napi keret két eszközön (HB-01):** a keret módonként japánul és angolul 5, spanyolul 8 (`modes.js`: `reversePerDay`; ahol nincs
  megadva, a szokásos 5). Ha két eszköz a szinkron előtt más-más szavakhoz osztotta ki a maga adagját, az összefésülés után a `trimReverseCards`
  kiosztási naponként a keret erejéig hagy meg új kártyát, a legstabilabb szavakét, akkor is, ha az eszközök csak napok múlva találkoznak. Csak
  olyan kártyát vesz le, amelyet a tanuló még egyszer sem értékelt; a szó egy későbbi napon újra sorra kerülhet. Az értékelt kártya a saját
  kiosztási napja keretét fogyasztja: ezt az első értékeléskor a `srsRev.from` jegyzi meg (a kártya többi mezője és az ütemezés változatlan). Ahol ez
  a mező hiányzik (korábban értékelt kártya, régi verziójú eszköz), a kártya nem számít bele. Ha kapcsolat nélkül mindkét eszköz értékelte is a
  maga adagját, mindkettő megmarad.
- **Megtartási arány (V13.31):** egy kártya első mai értékelése a napi naplóba kerül (`globalStats.daily[nap].r / rp / rm / rmp`: összes, elsőre tudott, ugyanez a 21+ napos közű kártyákra). A Statisztika 30 napot mutat (`computeRetention`).
- **Megtanult:** V13.97 óta csak a szabad gyakorlásból (lásd lent). A V13.27 és V13.97 között két egymás utáni sikeres ismétléssel megtanult szavak `stats.learnedAt` dátuma megmarad, ezek továbbra is megtanultak.
- **Szabad gyakorlás:** az ötödik egymás utáni helyes kvíz- / gépelős / mondat- / hallás válasznál a szó megtanult (`stats.practiceLearnedAt`), bekerül a JLPT-haladásba, és Jó értékeléssel új ismétlőkártyát kap (a szüneteltetetthez nem nyúl). A kör végén Nehéz / Jó / Könnyű gombbal átállítható (`setLearnedRating()`, 1, 3 vagy 16 nap); ha nem választasz, marad a 3 nap. A szüneteltetett kártya nem jön vissza magától. Kártyás szónál a hibás válasz holnapra hozza az ismétlést; a helyes válasz nem tolja ki. Az 5 találat alatti próbálkozás nem hoz létre kártyát, így egy véletlenül kiválasztott, későbbi lecke szava nem kerül az ismétlésbe.
- **Gyakorlásból megtanult, kártya nélküli szavak:** a V13.27 előtt ezeknek nem volt kártyájuk. Betöltéskor módonként legfeljebb napi 5-tel, a leginkább felejtettel kezdve beosztja őket (`seedPracticeBacklog()`).
- **Már tanult szavak:** betöltéskor (és felhő szinkron után) a még ütemezés nélküli tanult szavakat a meglévő
  eredményekből becsülve beosztja; a lemaradtakat napi adagokra (min. 15/nap, legfeljebb 3 hét).

## Kiejtés

`js/practice/tts.js`. Minden nyelv a Google-hangon szól (`translate_tts`), egy rejtett, azonos eredetű keretben létrehozott `<audio>` elemen, mert a szolgáltatás 404-et ad, ha a kérés más oldal címét viszi Referer fejlécben.

- **Nem gyorsítótárazható:** a válasz `no-store`, és nincs CORS-fejléc, így előre letölteni, blobként tárolni vagy offline menteni nem lehet: minden kimondás hálózati kérés.
- **Tartalék:** hiba (0,3 mp szünettel) vagy 2,5 mp csend után egyszer újrapróbálja, utána a készülék beszédmotorja jön, de csak akkor, ha van a nyelvhez hangja (különben csend és egy egyszeri értesítés). Elutasított lejátszásnál és kapcsolat nélkül nincs újrapróbálás.
- **Hangkimenet (nem iOS):** szünet után a kimenet ébredése elnyelné a szó elejét, ezért egy AudioContext -100 dB-es jele nyitva tartja, és ha aludt, az indítás 250 ms-ot vár. 30 mp tétlenség vagy háttérbe kerülés után elalszik. iOS-en nem fut: ott a némító kapcsoló és a Zene mellett beállítás miatt más a helyzet, és a kiejtés jól működik.
- **Tempó (V13.158):** `speakWord(szöveg, false, { speed, onError })`. Megadott `speed`-nél a japán Google-hang a természetes tempójú változat (a szavaké `ttsspeed=0.85`), és az `<audio>` `playbackRate`-je adja a sebességet (a beszédmotor tartalékánál a `rate`, 0,5–1,2 között); az `onError` akkor hívódik, ha végül semmi nem szól (a Hallás & Kiejtés ilyenkor kiírja a szöveget). Sebesség nélkül minden a régi.
- **Spanyol:** mindig `es-ES`, a Google-hangnál is (`GOOGLE_VOICES`): a rövid `es` amerikai kiejtést ad. A készülék hangja is csak `es-ES` lehet
  (`STRICT_LOCALES`); ha csak más spanyol hang van, az app nem szól, hanem jelzi, hogy a kiejtés nem érhető el.
- **Hibakeresés a készüléken:** a Profil alján ötször a verziószámra koppintva, a Fejlesztői panelen bekapcsolva a Képernyő-diagnosztika a kiejtést is mutatja: online-e, a hangkimenet állapota, nyelvenként hány hang van, és az utolsó kimondások (melyik hang szólt, hány ms alatt, miért váltott).

## JLPT haladás

- **Viszonyítás:** a JLPT általános, halmozott célszámai: N5 800 / 100, N4 1500 / 300, N3 3750 / 650 (szó / kandzsi).
  Az N5-N3 szintű szavak együtt számítanak.
- **Elkezdett:** a "Tudom" után, gyakorlásra vár (`isStartedWord`), ismétlőkártyája nincs; kikerül az új szavak közül, a Gyakorlásban "Tanulás alatt". **Megtanult:** lásd az SRS szakaszt (`isLearnedWord`). **Rögzült:** az ismétlési köz (a stabilitásból, `intervalFor(s)`) legalább 21 nap;
  ugyanez a definíció a Statisztika érettség-sávjában és KPI-jában.
- **Mérföldkövek:** a megtanult szavak töltik, az elkezdettek nem; az elérés dátuma a k-adik megtanult szó dátuma. A jelzés a tanulás és az ismétlés végén is megjelenik.
- **Radikálok:** a kandzsik sorrendjéhez és megnyílásához elég az elkezdett radikál (`knownRadicals`), a lecke és a haladás viszont megtanult radikált számol.
- **Célidőpont:** `appData.japanese.globalStats.jlptGoal` (szinkronizált), alapból 2027-07-04.

## Kandzsi vonássorrend (KanjiVG)

- **Forrás:** [KanjiVG](https://kanjivg.tagaini.net) (© Ulrich Apel), **CC BY-SA 3.0**. A `kanjivg/*.json` fájlok
  ebből származnak, ezért ugyanezen licenc alatt állnak; a forrásmegjelölés a Profil képernyő Források részén van.
- **Formátum:** szintenként egy JSON: `{ "日": [[útvonal, x, y], …] }`, vonásonként az SVG útvonal (109×109-es rács)
  és a sorszám helye. Csak a `kanji_data.js` kandzsijai kerülnek bele (összesen kb. 1,7 MB).
- **Újragenerálás** (új kandzsi a `kanji_data.js`-ben, vagy új KanjiVG kiadás): töltsd le a KanjiVG kiadását
  (`kanjivg-*-main.zip` a GitHubról), csomagold ki, majd

  ```bash
  node tools/build-kanjivg.mjs <kicsomagolt mappa, amiben a kanji/ van>
  ```

  Utána léptesd a `sw.js` `KANJIVG_CACHE` nevét, különben a telepített appok a régi fájlokat tartják meg.
  A `tests/kanji.test.js` elbukik, ha egy kandzsinak nincs vonássorrendje.
- **Kanák** (V13.140): a `kanjivg/kana.json` külön eszközzel készül, ehhez elég a KanjiVG `kanji/` mappájából a 148 kana
  SVG-je (a kódjuk a `js/kana/data.js` jeleiből jön; a mostani fájl a `r20250816` kiadás
  `raw.githubusercontent.com/KanjiVG/kanjivg/r20250816/kanji/<kód>.svg` fájljaiból):

  ```bash
  node tools/build-kana-strokes.mjs <mappa, amiben a kanji/ van>
  ```

  A `tests/unit/kana-writing.test.js` ellenőrzi, hogy minden kana benne van, a tankönyvi vonásszámmal.
- **Betöltés:** a szint fájlja az első ilyen kandzsi kártyánál töltődik le, a többi a háttérben (adatforgalom-kímélő
  módban nem). A kana nem indítja a kandzsi-fájlok letöltését; a `kana.json` a Kana mód Kezdőlapjának megnyitásakor
  töltődik le előre (`warmKanaStrokes`), hogy az írás offline is menjen.
  A service worker külön, verziófüggetlen cache-ben tartja, így az app frissítése nem törli.

## Kandzsi írásgyakorlás

A Gyakorlás dokk „Írás” típusa, csak kandzsi módban (`js/practice/writing.js`; a motor `finishWriting()` függvénye pontoz).

- **Illesztés:** a megrajzolt vonás és a KanjiVG útvonala egyaránt 24 pontra mintavételezett vonal. Egy vonás akkor jó,
  ha a kezdőpont, a végpont és az átlagos távolság a tűrésen belül van (`TOL`, a vonás hosszával nő), és az iránya egyezik.
  Ha egy későbbi vonásra jobban illik, az sorrendhiba; ha megfordítva illik, irányhiba.
- **Tűrések:** mind az 1715 kandzsi 17 641 vonásán bemérve; a `tests/unit/writing.test.js` összesítő tesztje őrzi
  (pontos vonás: nincs elutasítás; fordított irány: 0,5% alatt; a következő vonás elfogadása: 1% alatt). Ha a `TOL`
  értékeit állítod, ezt a tesztet nézd.
- **Eredmény** (`writingResult()`): hibátlanul vagy legfeljebb két javítással kész = helyes válasz. Segítséggel (a gombbal,
  vagy mert ugyanaz a vonás kétszer nem sikerült), kettőnél több hibával vagy a Nem tudommal = hibás, a szó a következő
  körbe kerül. A Körvonal mellett rajzolt kandzsi átrajzolás: nem pontozott.
- A rajzfelület az ujj vonalát mutatja; elfogadáskor a szabályos vonás kerül a helyére, így a kész kandzsi mindig szép.
- **Kanák** (V13.140, Kana mód, „Írás” kérdésfajta): ugyanez az illesztő, változtatás nélkül. A 148 kana mind a 433 vonásán
  bemérve (`tests/unit/kana-writing.test.js`): a pontos és a kissé elcsúszott vonás mindig jó, a következő vonás sosem
  fogadható el a mostani helyett, fordítva rajzolva csak a félzöngés-jel (゜) kis köre jó (kör, nincs iránya). Az összevont
  hangok (きゃ) két jelből állnak, ezeket az írás kihagyja (`isWritable`); a lapjukon a két jel vonássorrendje látszik.

## Heti összefoglaló

A Statisztika alképernyője (`js/stats/week.js`), hétfőtől vasárnapig számol, hetenként lapozható.

- **Számok:** a napi naplóból (`globalStats.daily`) és a szavak `learnedAt` / `practiceLearnedAt` dátumából; az előző
  héttel a `summarizeWeek()` ugyanazt a számítást futtatja le.
- **Még bizonytalan:** a héten elrontott és azóta nem javított szavak (kvízhiba után 0 a sorozat, vagy visszaesés az
  ismétlésben, és a köz legfeljebb 1 nap). A „Gyakorlás ezekkel” kijelöli őket a Gyakorlás fülön.
- **Belépés:** egy sor a Statisztika tetején (ez a hét), és egy sor a Kezdőlapon a lezárt múlt hétről, amíg meg nem
  nézted (`globalStats.weekSeen`).

## Demó és a README képei

- **`tools/demo.html`:** az igazi `index.html`-t tölti be, de a tárolók memóriabeli másolatok (`tools/demo-storage.js`),
  a felhő szinkron kimarad, service worker nem települ, és a `tools/demo-seed.js` kb. 110 napnyi, rögzített
  véletlenszám-magból generált előzményt tesz az állapotba. A böngésző tárhelyébe semmit nem ír; újratöltéskor minden
  elölről indul. Kapcsolók: `?theme=light`, `?seed=7` (más előzmény), `?quiet` (nincs értesítés).
- **`tools/demo-shots.js`:** a `?shot=…` egy-egy jelenetet állít be (pl. megfordított kártya, félig megrajzolt kandzsi),
  megállítja az animációkat, és jelzi, hogy a kép elkészíthető.
- **`tools/showcase.html`:** négy telefonkeret egy képen, mindegyikben a demó egy jelenete (`?row=1`, `?row=2`).
- **A README képeinek újragyártása** (felületváltozás után):

  ```bash
  npm run serve                  # egy másik terminálban
  node tools/readme-shots.mjs    # docs/readme/igy-nez-ki-1.webp és -2.webp
  ```

  A szkript egy fej nélküli Edge-et vagy Chrome-ot indít ideiglenes profillal, és a DevTools protokollon át fényképez;
  külön csomag nem kell hozzá. A képeken a „ma” az előállítás napja, ezért a dátumok és a hét napjai változnak.

## Tesztek

- **`tests/golden.test.js` – golden master.** A `tests/golden/expected.json` az app kimenete rögzített
  idő és véletlenszám mellett (szűrők, új szavak, Kezdőlap, gyakorlás, tanulás, statisztika, mentési
  formátum); eredetileg a V13.2-es, még egyben lévő `app.js` kimenete, amivel a modulokra bontás pontosan
  egyezett. Szándékos viselkedésváltozásnál: `UPDATE_GOLDEN=1 npx vitest run tests/golden.test.js`, majd a
  `git diff`-ben ellenőrizd, hogy **csak** a szándékolt rész változott.
- **`tests/handlers.test.js`** – minden kirajzolt inline eseménykezelő létező függvényt hív.
- **`tests/storage-format.test.js`, `tests/storage-format-old.test.js`** – a mentett és a felhőbe írt adat teljes tartalma egy
  végigjátszott folyamat után (egy mostani és egy V13.2 előtti mentésből indulva), a `tests/golden/storage-format*.txt`-vel szemben. Ha
  elbukik, a már meglévő eszközök adata a kérdés, nem a golden fájl.
- **`tests/unit/modes.test.js`, `tests/modes-app.test.js`, `tests/unit/data-groups.test.js`** – a módok leírása, az ismeretlen mód a futó
  appban, és két, csak a tesztben létező adatcsoport, amelyek egymás és az app mentését, törlését, szinkronját nem érintik.
- **`tests/spanish-hidden.test.js`, `tests/spanish-hidden-data.test.js`** – a rejtett spanyolnak nincs nyoma a felületen, a tárban, a
  felhőben és a mentésfájlban; a már meglévő haladás rejtve is megmarad és szinkronizál.
- **`tests/spanish-app.test.js`, `tests/spanish-sync.test.js`** – a bekapcsolt spanyol: képernyők, saját tár, konzisztencia, napi feladatok,
  mentésfájl; saját szinkronkör, két eszköz, egyik csoport hibája nem állítja meg a másikat; a felhőbe a szó szövege nem kerül.
- **`tests/spanish-first-sync.test.js`** – két, már bejelentkezett eszközön egymástól függetlenül elkezdett spanyol: az első szinkron a szavak, a napok
  és a gyakorlómodulok számait összeadja, a következők nem számolják újra.
- **`tests/spanish-stats.test.js`** – a Statisztika „Nyelvtan és ragozás” kártyája spanyolul: letöltés közben, válasz nélkül, válaszokkal; a leggyengébbekből
  indított körök; a japán kártya tartalma változatlan.
- **`tests/spanish-content.test.js`** – a tananyag letöltése: csak a terület megnyitásakor, sikertelen letöltés és újrapróbálás, a szavak
  beépítése a haladás mellé, a szöveg nélküli szó rejtve marad és megmarad, a félbehagyott kör megvárja a tananyagot.
- **`tests/spanish-learn.test.js`** – tanulás spanyolul a teljes appal: napi adag, a négy gyakorlástípus két irányban, ékezetgombok, hibajelzések,
  megtanulás, ismétlés, szólista, szólap, Anki-export; mind a 144 szó minden felületén nincs hiányzó vagy hibás szöveg.
- **`tests/store-failure.test.js`, `tests/store-start.test.js`, `tests/vendor.test.js`** (HB-04) – ha a könyvtár, a tár vagy egy adat nem érhető el, a teljes app
  nem indul el, a tár és a felhő betűre változatlan, és a hiba elmúltával minden megvan; sérült adat, régi formátumok megszakadt átalakítása, lassú betöltés, a
  szinkron közben elbukó olvasás; a saját könyvtár bájtra a kiadott példány. A javítás nélküli kódon az első kettő 33 tesztjéből 29 bukik.
- **`tests/store-fault-serve.test.js`** (HB-04) – a valódi Firebase-próba helyi kiszolgálója (`tools/store-fault-serve.mjs`): a próbamentések számai a
  forgatókönyv táblázatának felelnek meg, a hibát kiváltó szkript `?hiba=` nélkül semmit sem módosít, és csak a megadott mappa érhető el.
- **`tests/mixed-version.test.js`** – a kiadott verzió felhőkódja (`tests/fixtures/release-162edd9/`) ugyanazzal a fiókkal és eszközön: a külön
  jegyzék és a külön kulcsok nem veszítenek haladást.
- **`tests/add-word-areas.test.js`** – új szó és importálás: a szótár nélküli területeken (Kana, Olvasmányok) és a rögzített
  radikállistánál nincs hamis siker, az app megmondja, hova kell váltani; szavas módban a felvétel változatlan.
- **`tests/unit/`** – egységtesztek a mag logikára (dátumok, napi napló, statisztika, új szavak) és a felhő
  tárolóra (felosztás, migráció, csak a változott rész írása, két eszköz, méret).
- **`tests/data.test.js`** – az N3 szókincs ellenőrzése: minden mező kitöltve, a romaji egyezik a kanával
  (`tests/harness/kana.js` átalakító), és egyetlen kana sem ütközik a meglévő szavakkal (az app kana alapján egyesít).
- **`tests/unit/jlpt.test.js`** – mérföldkövek, halmozott számolás, rögzült, tempó és előrejelzés.
- **`tests/kanji.test.js`** – a kandzsi adatbázis: nincs duplikátum, az olvasatok tiszta kanák (on: katakana,
  kun: hiragana), a romaji minden része egy olvasatból jön, és minden kandzsinak megvan a vonássorrendje.
- **`tests/unit/strokes.test.js`** – a vonássorrend modul jsdomban: rajzolás, időzítés, újrajátszás, csökkentett mozgás.
- **`tests/unit/writing.test.js`, `tests/writing-practice.test.js`** – a vonásillesztő (pontos, hanyag, fordított,
  rossz sorrendű vonások; összesítés minden kandzsin) és egy teljes írásgyakorló kör az appal.
- **`tests/unit/week.test.js`** – a heti számítások: hétkezdet, aktív napok, megtanult szavak, bizonytalan szavak, JLPT változás.
- **`tests/sw.test.js`** – a service worker előtöltési listája: minden fájl létezik, minden modul benne van. V13.167: a
  telepítés a külső fájlt (HB-04 óta csak a Firebase SDK) CORS-kéréssel teszi a cache-be (a no-cors kérés átlátszatlan válaszát a
  `cache.add()` mindig elutasította), a helyieket `cache: 'reload'`-dal; a zászlók helyiek (`#flag-jp`, `#flag-gb`), a
  `flagcdn.com` nincs a külső hosztok listáján. V13.178: a verzió a `CACHE_NAME`-ből jön és egyezik az `index.html`
  `?v=`-jével; a saját verziójú `?v=` kérés az előtöltött fájlból, hálózat nélkül; az idegen verzió a hálózatról,
  tárolás nélkül; a verzió nélküli kérés csak a saját tárból (a régi verzió tára nem számít); a navigáció nem
  tárolódik, offline az `index.html`; `GET_VERSION`, `SKIP_WAITING`; az aktiválás csak a régi tárakat törli, utána
  vesz át; minden `?v=` fájl, a `recover.html` és a `firebase-sync.js` külső importjai (a Firebase SDK) előtöltöttek.
- **`tests/import-map.test.js`** (V13.178) az `index.html` import mapjét nézi: megvan, érvényes JSON, egyetlen, és az első
  modul előtt áll; minden `js/` modul pontosan egyszer szerepel, elavult bejegyzés nincs, az érték a kulcs és a
  `?v=<név>`; minden statikus import (a többsoros is, a `firebase-sync.js`-é is) leképezett fájlra mutat, külső import
  csak a `firebase-sync.js`-ben van; nincs dinamikus import, `import.meta`, Worker; `?v=` csak a két belépő modulon.
- **`tests/sw-heal.test.js`** (V13.178) a régi böngészők védőszkriptjét nézi: elindult appnál nem tölt újra (és törli a
  kulcsot); sikertelen indulás és vezérlőcsere után egyszer (a csere a betöltés előtt vagy után), többszöri cserére is
  egyszer; a munkamenet-kulcs miatt nincs újratöltési hurok; első telepítésnél, csere nélkül, tároló vagy service
  worker nélkül semmit nem tesz.
- **`tests/sw-app.test.js`** (V13.178) a frissítés kezelését nézi a teljes appal: az első átvétel és az azonos verzió
  csendes; eltérő verziónál (és ha az új service worker nem válaszol) értesítő, de csak nyugodt képernyőn (kör és
  olvasás közben nem, utána igen; a háttérből visszatérve újra, rejtett lapon nem); a gomb a beúszás alatt nem
  kattintható, 8 s után eltűnik, magától soha nem tölt újra; a Frissítés sorrendje: `pagehide` mentők, teljes mentés,
  egyetlen újratöltés, dupla kattintásra is egy; ha a mentés nem ér véget vagy hibát ad, legfeljebb 1,5 s után akkor is
  újratölt.
- **`tests/unit/srs.test.js`, `tests/review.test.js`, `tests/learn-srs.test.js`** – FSRS számítások,
  ütemezés, beosztás; az ismétlés a Kezdőlaptól az összegzésig, és a "Tudom" (kártya nélkül) a teljes appal.
- **`tests/unit/reverse-devices.test.js`, `tests/reverse-two-devices.test.js`** (HB-01) – fordított kártyák két eszközön, japánul, angolul és
  spanyolul külön. Az első a tiszta modulokkal: minden ütközés minden úton (alappal, alap nélkül, vendég és fiók, vakon író régi eszköz), 2–30 napig
  álló eszköz, hat hét véletlen használat. A második a teljes appal és a valódi `firebase-sync.js`-szel: értékelt és értékeletlen példány, két
  értékeletlen, oda-vissza szinkron, két napig kapcsolat nélküli eszköz, a napi keret; közben a haladás többi része és a másik két nyelv betűre ugyanaz.
- **`tests/unit/quest-devices.test.js`, `tests/quests-two-devices.test.js`** (HB-03) – napi feladatok két eszközön, eltérő témával, elrontott szavakkal
  vagy máskor indult 30 másodperccel. Az első a tiszta modullal: mindkét sorrend, V13.178-as eszközzel vegyesen, és három eszköz 300 véletlen napja. A
  második a teljes appal és a valódi `firebase-sync.js`-szel, angolul, japánul, kandzsival és spanyolul: a feltöltések elhallgatnak, a két eszköz, a tár és
  a felhő egyezik. A javítás nélküli kódon húsz teszt bukik.
- **`tests/spanish-reverse.test.js`** – a spanyol fordított kártyák: napi 8, két eszközön együtt is; a japán és az angol napi 5-je, tára és
  felhődokumentumai változatlanok; a kártya másnap jön, és csak a saját ütemezését változtatja.
- **`tests/spanish-words.test.js`** – a spanyol szókártyák tartalmi kapuja: a forrás hibátlan, az `es/words.json`, az index és az átnézési táblázat
  friss, az ellenőrző megfogja a szándékosan elrontott adatot, minden szó végigmegy a válaszellenőrzésen; a kiejtés szabályai.
- **`tests/unit/answer-spanish.test.js`** – a spanyol válaszellenőrzés teljes szabálytáblája és a kiírt mondatok.
- **`tests/unit/spanish-conjugate.test.js`** – a spanyol ragozómotor minden alakja a kézzel átnézett listához mérve, a magyarázatok szövege, és a
  pontos válaszellenőrzés (hiányzó ékezet, másik létező alak, elírás, személyes névmás).
- **`tests/spanish-lessons.test.js`** – a spanyol nyelvtan és a leckefeladatok tartalmi kapuja: a forrás hibátlan, a leckék a tantervet követik,
  minden jó válasz átmegy az app ellenőrzőjén és a rosszak nem, az ellenőrző megfog 22 szándékosan elrontott esetet.
- **`tests/spanish-modules.test.js`** – a spanyol gyakorlómodulok a teljes appban: a nyelvtan letöltése és hibái, a Modulok képernyő nyelvenként, a
  beállítások, mind a 12 magyarázat, a körök minden feladattípussal, a Hibáim, a folytatás, a mentés és két eszköz összefésülése; a szavak és
  a többi nyelv adatai egyik körtől sem változnak.
- **`tests/unit/spanish-tasks.test.js`** – a körök összeállítása: szűkítés, sorrend, rossz lehetőségek, a kimaradt és fölösleges szavak, a szó
  pontosságú hibajelzés.
- **`tests/spanish-voice.test.js`** – a spanyol hang `es-ES`, más spanyol hang nem szól helyette; a japán és angol hangkérés változatlan.
- **`tests/unit/answer.test.js`, `tests/review-typed.test.js`** – a hibatűrő ellenőrző; gépelős, választós, vegyes és fordított ismétlés a teljes appal, a megtartási arány számolása.
- **`tests/unit/option-attrs.test.js`** (V13.144) – a válaszgomb attribútumai: a magyar / angol lehetőség sima gomb, a japán `lang="ja"`, az egyetlen írásjegy `opt-char` is; a szöveg nem kerül az attribútumba.
- **`tests/review-romaji.test.js`** (V13.142, V13.143) – az ismétlő és a tanuló kártya elején a romaji rejtve, a szem gomb (`toggleRomajiPeek`) felfedi és elrejti, a gombon kezdődő koppintás nem fordít, a következő kártya rejtve indul; gépelésnél nem válaszol és a mezőhöz nem nyúl; a hátoldalon és a fordított kártya válaszában a romaji ott van; a választós ismétlés rácsának osztályai. Az egy képernyőre férést (V13.143) a jsdom nem méri: böngészőben ellenőrizve négy telefonméreten (393×852 és 375×667 kezdőképernyőről, 393×659 Safariban, 412×780 Androidon) minden ismétlési módban, helyes és hibás válasz után is.
- **`tests/word-notes.test.js`, `tests/word-info.test.js`** – a jegyzetek létező szóhoz és létező kapcsolódó szóhoz tartoznak, rövidek; az „i” gomb, a Figyelj sor, a lap (lapozás, vissza, Escape) és a hibás válasz utáni magyarázat a gyakorlásban és az ismétlésben.
- **`tests/lesson-test.test.js`** – a Lecke-zárás: csak teljesen megtanult lecke zárható, melyik leckét ajánlja a Kezdőlap, a Lecke-zárások lista és részletek (hiányzó szavak, gyakorlás velük, hallás kapcsoló), minden szó egyszer, hallás nélkül három kérdésfajta, a toldalékos szó nem gépelős, a válaszok nem változtatják a szavak adatait, a kör vége (Még nem ül a kérdésfajtával, mentett eredmény előzménnyel, a második kör nem írja felül), a régi, előzmény nélküli eredmény folytatása, a Gyakorlás fül sorai, a lezárt lecke a menüben és a Statisztikában, sima gyakorlásban a válasz továbbra is tanít. V13.175 óta részkörökben: a 2. lecke 7 részköre, a részkör vége, az első felmérés 87%-kal, a javítókör (egy újra hibás a sor végére, a lezárás 90%-nál), a lezárt lecke oldala (újrazárás, „elsőre 87%”, Gyakorlás ezekkel); az 1. lecke régi 95%-os eredménye mellett a 79%-os próbálkozás (a legjobb marad), az újrakezdés megerősítése és a Mégse.
- **`tests/lesson-test-run.test.js`** (V13.175) – a zárás folyamata. DOM nélkül: a részkörök (az 1–2 szavas maradék), a küszöb egész számokkal, minden szó pontosan egyszer, a pontosan 90%-os lezárás és a javítókörök, a tárolt folyamat ellenőrzése (hibás adatok, megváltozott szólista), az eredmények (a régi bejegyzés és a legjobb megmarad). A teljes appal: kilépés, újratöltés, szünet a részkörök között (a fajták és a hallás megmaradnak, a szavak adatai nem változnak, a tartós tárolás), egy másik gyakorlás indítása, a nem megbízható helyi mentés (módosított, idegen `runId`, másik eszközön továbbhaladt folyamat), a lista, a Kezdőlap, a Modulok, a Statisztika, a lecke menüje és állapotsora, a 6. lecke javítása és lezárása (a jutalom egyszer, a kör végén mentett folyamat), a régi eredmények és a megváltozott szólista.
- **`tests/course-data.test.js`, `tests/grammar.test.js`** (V13.148) – a leckék adatai (57 lecke sorban, kötelező részek, kérdések négy különböző lehetőséggel, olvasmány, jelölés: furigana, hullámvonal, csak `<b>` / `<i>`) és az index frissessége; a Gyakorlás fül sora, a betöltés és a hiba, a lapok (áttekintés, párbeszéd romajival és csak japánul, szabály táblázattal, példák, gyors kérdés tiltással és billentyűvel, Tartalom, összefoglaló, Befejezés), a folytatás a legutóbbi lapon, az előkészítő és a kiegészítő leckék, több lecke és angol mód esetén nincs nyelvtan. A `tests/harness/boot.js` a `course/` (V13.157 óta a `mondat/`) kéréseket a lemezről szolgálja ki; a `tests/harness/course.js` megvárja a betöltést (`courseReady`) és végiglapoz (`finishReader`).
- **`tests/course-quiz.test.js`** (V13.149) – a lecke körei: az olvasó „Ellenőrizd magad” lapja, az ellenőrző kör (6 saját + 4 generált kérdés, négy különböző lehetőség), rossz válasz és Nem tudom, billentyűk (1–4, Enter, Escape), az összesítő (8 / 10, a hibák listája, a gombok), az eredmény a `courseRounds`-ban, Hibáim újra (nem eredmény), hallás utáni kör (lejátszás, leírva kérésre), vissza az olvasóba (a sorok állapota), olvasás (a szöveg minden kérdés fölött, a fordítás az összesítőben), az előkészítő lecke (csak a saját kérdései), N3 és betöltetlen lecke. **`tests/unit/html-ids.test.js`** (V13.149) – az `index.html` azonosítói egyediek (a jsdom a duplikált id-t nem jelzi).
- **`tests/conj-core.test.js`, `tests/unit/conj-engine.test.js`** (V13.150) – a Ragozó átvétele: az Alapigék témái (alapból kettő, az utolsó nem kapcsolható ki), a műveltető-szenvedő csoport, az Építés (csak építhető alakok, a gombok, a letiltott Ellenőrzés, rossz tő, Enter), a súgó (tő, toldalék, a súgós helyes válasz nem növeli a sorozatot), a hiba felismerése a felületen (ál-ru-ige, hiányzó zöngésítés, a jelek kiemelése, a példamondat), alakonként a kör végén, a Statisztika az alapigék kulcsával; a motorban a műveltető-szenvedő alak és a rövid alakja, a tő + toldalék, az Építés lehetőségei, minden hibafajta, a jelenkénti eltérés, és mind a 168 alapige minden alakja.
- **`tests/conj-adj.test.js`, `tests/unit/conj-engine.test.js`** (V13.151) – a Melléknév modul átvétele: az Alapszavak két címkéje és a melléknév-témák száma, a figyelmeztetés melléknév-csoport nélkül, a csak melléknév-csoportos kör; a típuskérdés (két gomb, típus nélküli címke, a szabály, a megjegyzés, a példamondat, a haladás `きれい|type` kulccsal, gépelésnél is gombok, 1-es billentyű), a „dewa”, a じゃありません változat kiírása, a súgó és a melléknév-tévesztés gépelésnél, az いい két töve és a いい-kivétel Építésnél, a hiányzó な, Építéskor nincs típuskérdés, a Statisztika a melléknév kulcsával; a motorban minden udvarias alak és változat, a főnév előtti alak csak na-melléknévnél, a csapdák, a típuskérdés, az Építés lehetőségei, minden melléknév-hiba, és mind a 149 alapmelléknév minden alakja. V13.178 (**`tests/conj-kawaii.test.js`** is): a かわいい szabályos (かわいくない), nem az いい kivétele szerint ragozódik, mindhárom válaszmódban; a szótár és az alapmelléknevek minden いい végű szaváról kézi döntés van, új szónál a teszt jelez.
- **`tests/counter.test.js`, `tests/unit/counter-engine.test.js`** (V13.152) – a Számlálók: a belépő sor a Ragozás után, a kategóriák és az alapból bekapcsolt kilenc számláló, az utolsó nem kapcsolható ki, az Olvasatok (a rendhagyók kiemelve, a tárgyak); választós kör (a kártya, a hibás válasz visszajelzése, a napló, a haladás `hon|3` kulccsal, számlálónként, hibásak újra), két lépés (legalább négy számláló, számláló nélkül nincs ellenőrzés, a rossz számláló felismerése), gépelés (előnézet, a naiv alak felismerése a jelek kiemelésével, súgó, a további számláló elfogadva és kiírva), begyakorolt, angol mód; a motorban az adat (12 / 5 / 102), az olvasatok, a változatok, az írott és a naiv alak, a magyarázatok, a csapdák, minden hibafajta, és minden tárgy minden számára négy különböző lehetőség egy elfogadottal.
- **`tests/counter-alt.test.js`** (V13.152 hibajavítás) – a további számláló (ペン: 本 vagy つ): a haladás a használt számlálóé (`hon|3` és `tsu|3` egymástól függetlenül, súgóval nem nő a sorozat, a hibás válasz a használt számláló sorozatát nullázza, a tárgyhoz nem illő számlálónál a kérdésé), a választós mód; a visszajelzés a használt számlálóé (つ-val みっつ helyes; いちつ → Helyesen: みっつ a つ szabályával és leírásával, a 本 nélkül; さんつ, みつ, ひとつ felismerése a つ szerint; さんまい a 枚 alakja; 本-val みっつ eltérés), gépelésnél a beírt alakból felismert つ, az elsődleges számláló változatlan, a kör vége és a felolvasás. A `tests/unit/counter-engine.test.js`-ben az `interpretAnswer`, az `attemptedCounter` és a `diagnose` mért számlálóval, minden további számlálóra.
- **`tests/datetime.test.js`, `tests/unit/datetime-engine.test.js`** (V13.153) – a Dátum és idő: a belépő sor a Számlálók után, a tíz kategória és az alapból bekapcsolt négy, az utolsó nem kapcsolható ki, az Olvasatok (a rendhagyók kiemelve); választós kör (a kártya, a hibás válasz visszajelzése, a napló, a haladás kifejezésenként és kategóriánként, hibásak újra, 1–4 és Escape), Építés (két rész nélkül nincs ellenőrzés, a naiv alak felismerése, a részek jelölése, a nem építhető választós, ふん / ぷん), gépelés (előnézet, a naiv alak felismerése, az adat romajija, kétlépcsős súgó, a második helyes olvasat elfogadva és kiírva), begyakorolt, angol mód; a motorban az adat (10 / 289, egyedi olvasatok), a naiv alakok, az elfogadott olvasatok, a névelő, a csapdák, az Építés részei és lehetőségei minden építhető elemre, a szabályok, minden hibafajta, és minden elemre négy különböző lehetőség egy elfogadottal.
- **`tests/sentence.test.js`, `tests/unit/sentence-engine.test.js`** (V13.157) – a Mondat-Mester: a kártya a Nyelvtan után (türkiz 句), a betöltési hiba és az Újra (magától nem ismétel), a beállítások (alapértékek, a fókusz chipjei a mondatok számával, az utolsó nem kapcsolható ki, a segítség, a kör hossza, mentve), a kör a beállítások szerint; partikula-kitöltő (a kijelölés, a következő üres hely, a kitöltött hely kiürítése, az Ellenőrzés tiltása, a hibás hely elemzése a négy sorral, a napló, a haladás, hibásak újra, Enter, begyakorolt, Nem tudom), mondat-puzzle (koppintás oda-vissza, húzás a válaszon belül, a felcserélt párok jók, a hibás sorrend címe és tippje, Escape), módváltás és angol mód; a motorban az adat (627 mondat, a szintek, a kivonat, a partikulák és a szabályok tipográfiája, minden szerepre saját magyarázat), a szűrés, a funkció-címkék, a hely elemzése a hibaszabállyal, és minden mondatra: az eredeti sorrend jó, a fordított nem.
- **`tests/listening-module.test.js`, `tests/unit/listening-engine.test.js`** (V13.158) – a Hallás & Kiejtés: a kártya a Dátum és idő után (rózsaszín 聴), a beállítások (alapértékek, mód, tempó, kör hossza, adaptív kapcsoló, mentve), a kör (a hang nem indul magától; a Google-hang természetes tempóban a választott sebességgel, lassan 0,6×, a szavak kiejtése változatlan), felismerés (helyes, a pár másik tagjának csapdája, Nem tudom), a hang nélküli tartalék, diktálás (élő kana, mora-bontás, kana bevitel, üres beküldés), adaptív mód (a hibás kártya visszatér, a tempó lassul), a kör vége, begyakorolt, Mondatok (betöltési hiba és Újra, mindig természetes tempó), billentyűk, angol mód; a motorban az adat (134 hanganyag, kölcsönös párok, a szövegek tipográfiája, 1065 mondat a kivonattal), a tempók, a kör ismétlés nélkül és adaptívan, a lehetőségek, a romaji → kana átírás, a kiejtés szerinti írás, a mora-bontás és a csapdák sorrendje, és minden hanganyagra és mondatra: a saját romajija helyes.
- **`tests/patterns-module.test.js`, `tests/unit/patterns-engine.test.js`** (V13.159) – a Nyelvtani minták: a kártya a Nyelvtan után (olíva 型), a betöltési hiba és az Újra, a beállítások (a számlálás szint és kategória szerint, legalább egy szint, Mind / Egyik sem, mentve), felismerés (súgó két lépésben és a pontlevonás, a rokon és a másik minta hibaszövege, 1–4 és Escape), a kör vége (mutatók, mintánkénti bontás, Hibásak újra más példával, kilépéskor mentve), kiegészítés (élő kana, súgó, begyakorolt, elírás oszloponkénti eltéréssel, Nem tudom), fordítás (koppintás, húzás, helyes, rossz sorrend részponttal), az ütemezés (megjegyzés, dobozok, törlés megerősítéssel), angol mód; a motorban az adat (283 minta, 1065 példa, a kivonat, a jegyzék, a furigana, a kiemelés és a tokenek minden példára), a hibaszövegek, a készlet és az elemek, a dobozok lépései, a kör (ismétlés nélkül, elfogyás után újra, ütemezés szerint, adaptívan), a lehetőségek, a tálca, a kana-összevetés, a kiegészítés és a fordítás hibái, a pontok.
- **`tests/production-module.test.js`, `tests/unit/production-engine.test.js`** (V13.160) – a Szabad fordítás: a kártya a Dátum és idő után (palaszürke 作), a betöltési hiba és az Újra, a beállítások (a számlálás szint és forrás szerint, legalább egy szint és forrás, mentve), véletlen kör, élő kana, legalább 3 jel, Enter és Shift+Enter, az ítéletek (Majdnem elírással és jelenkénti eltéréssel, Közel jó, kanás beírás hiányzó szavakkal, Tökéletes kandzsival) a pontokkal, a jelmagyarázattal, a mintamondattal és a mintával, az elfogadás (a pont, a napló, egyszer), Nem tudom (felolvasás), a kör vége (mutatók, ítéletenként, gyakorolandók; kétszer jött mondatnál a hibás válasz ítélete), Hibásak újra, kilépés válasz nélkül és Escape-pel mentve, romaji nélkül, a haladás a képernyőn és a kártyán, angol mód; a motorban a készlet (1692 mondat, a kártyák alakja, a számlálás, a Mondat-Mester kanája, a kör), a romaji-átíró, a kana vagy romaji döntés, a szavakra bontás, a távolság és a jelenkénti eltérés, a párosítás (katakana és hiragana szavanként is egyenlő), az ítéletek, a pontok és az elfogadás.
- **`tests/masu-module.test.js`, `tests/unit/masu-engine.test.js`** (V13.161) – az Alap igék: a kártya a Mondat-Mester után (barna 動), a magyarázat a kiemelésekkel, a bemutató (alapból あります; ige, idő, polaritás, kérdő; az alak, a toldalék, a romaji, a példamondat és a magyar fordítása kapcsolónként követve; a fókusz a gombon marad, az élő régió megmarad; ismeretlen érték nem változtat; felolvasás; nem beállítás), a szűrők (a kategória az igéit kapcsolja, mindegyik csoportból legalább egy marad a toasttal, a lehetséges alakok, mentve), egy alakból 16 feladat és csak a bekapcsolt ige, az Összerakó (a kártya és a jelzés, a lépések, az Ellenőrzés letiltva választásig, élő előnézet, Enter csak ellenőrzés után lép, Tökéletes és mezőnkénti hiba a jelölésekkel, lezárás, a napló, a felolvasás, a kör vége, Hibásak újra, kilépés válasz nélkül), a Gyorskör (a kártya, 1–4 billentyű, gyors válasz 15 pont, lejárt idő, az átlagidő, Még egyszer mind a 10 kártyával, időkorlát nélkül nincs sáv, rossz válasz, Escape mentve), a haladás a képernyőn és a kártyán, angol mód; a motorban a bemutató példamondata (mind a 64 alakra a japán és a magyar, a magyar a tagadásban tagad, a kérdés kérdőjellel, igénként nyolc különböző; kijelölt jelen, múlt, állító, tagadó, kijelentő és kérdő párok; a 行きます múltban 昨日-vel), az adat (8 ige, kategóriák, a 10 kártya felirata, a magyar szövegek emoji, gondolatjel és felkiáltójel nélkül), az alak (mind a 64 különböző), a szűrők, a magyar mondatok és a jelzések, a kör (ismétlés nélkül, elfogyva újrakeverve), az ellenőrzés mezőnként, a Gyorskör lehetőségei és pontjai.
- **`tests/exam.test.js`, `tests/exam-background.test.js`, `tests/unit/exam-engine.test.js`** (V13.164) – a dolgozatok: az adat (14 dolgozat, az út lépéseivel egyezően, a leckék megvannak, a tipográfia, a próbavizsgák rejtve), az ismétlés leckéi, a terv (30 és 60 kérdés, hang és olvasmány nélkül), minden látható dolgozat a teljes kérdésszámot adja hanggal és hang nélkül (érvényes lehetőségek, egyedi kérdések, a részek sorrendje, a beírt és az összerakott válasz elfogadva, menthető elemek, az olvasmány kérdései együtt), kb. 80% a saját leckékből, minden kérdéstípus előjön, a beírt válasz (kana, romaji, kanji, változat, wa / e), a romaji, az összesítés, a gyenge leckék, a változás szövege, a kitöltések tára; a teljes appal: a kártya, a lista, a lobbi (betöltés, részek, beállítások és mentésük), gyakorló mód 30 kérdésen (jó, rossz és Nem tudom válasz, minden kérdéstípus), az eredmény (a kitöltés a statisztikában és a tárban, a napi napló, az út lépése), Hibáim újra (nem számít), a korábbi eredmények, vizsga-mód (óra, a választás módosítható, nincs visszajelzés), kilépés és folytatás, a képernyő elhagyása is ment, az idő lejárta (a maradék hibának számít), eldobás, vissza a listára és a Modulokba, a tanulási útról (az út kártyája, vissza az útra), angol módban nincs dolgozat; háttérben (`visibilitychange`) az óra leáll és a hátralévő idő mentődik, a hátralévőnél hosszabb távollét alatt sem jár le, a `pagehide` a megállás állását menti, visszatéréskor onnan folytatódik (a második jelzés nem tolja tovább), háttér és kilépés után a lobbiból a megállás állásával folytatható, a lejárat pontosan a 30. percben, a lezárt dolgozatnál nincs hatása, gyakorló módban a távollét nem számít a kitöltés idejébe
- **`tests/exam-paused.test.js`** (V13.178) – a félbehagyott dolgozatok: a Folytatom a dolgozat olvasott szövegeire vár (betöltés közben, hiba után, a már megválaszolt kérdésekére is, és ha nem kell szöveg), gyakorló módban az utolsó magyarázatnál kilépve vagy a lapot bezárva az eredmény a lobbiból egyszer rögzíthető, dolgozatonként külön mentés (indítás, befejezés, eldobás csak a sajátját érinti; 7 nap után törlődik; a régi egyetlen mentés átvétele; a vendég mentéseinek átkerülése a fiókhoz), és a kitöltések időrendje a lobbiban és az eredményen, két eszköz összefésült listájával.
- **`tests/n3-bank.test.js`** (V13.178) – az N3 kérdésbank: minden kérdés átmegy a `tools/check-n3.mjs` szabályain, a fájl kötött alakú, típusonként megvan a vizsga darabszáma, mind a 35 célszó és a 23 célszerkezet más, a sor összesen 102 kérdés; minden kérdésnek van sora az adagja jegyzőkönyvében (`docs/N3-ATNEZES-A.md`, `-B.md`, `-C.md`, `-D.md`) a mostani szövegéről, és az újramegoldás válasza a kulcs; 132 szándékosan elrontott kérdés, 33 elrontott szöveg és 26 elrontott hanganyag mindegyikét a várt hiba jelzi (alak, célszó, célszerkezet, szint, furigana, hossz, magyar szöveg, bizonyíték, táblázat, beszélők, idézet az indoklásban, típusonkénti szabályok, egymást eláruló kérdések); a feladatlapon nincs kulcs, a szöveg egyszer áll rajta, és a parancs hibánál 1-es kóddal lép ki.
- **`tests/exam-fixed-sets.test.js`, `tests/unit/exam-bank.test.js`, `tests/exam-n3.test.js`, `tests/exam-n3-hidden.test.js`** (LL-036) – az N3 próbavizsga: a 14 korábbi dolgozat kérdéssora rögzített véletlennel, hanggal és hang nélkül (`tests/golden/exam-sets.json`, a motor bővítése előtti kódból); a bank kivonata, 200 véletlen összeállítás ismétlődés nélkül, hiányos bank; a két mód végigírva, lépkedés, áttekintés, lezárás, lejárat, mentés és folytatás a bank nélkül is, sérült és kártékony mentés; kapcsoló nélkül az N3 sehol nem látszik, és a bankja sem töltődik le
- **`tests/unit/exam-score.test.js`, `tests/exam-n3-result.test.js`** (LL-037) – az N3 eredménye: a területek, a 60 és a 40, illetve a 75 és a 60%-os határ mindkét oldala, a kerekítés, a becslés egy és több kitöltésből, a gyakorló mód és a hang nélküli vizsga kimarad, a hallás „nem mért”; az eredménylap, a lista, a lobbi, a modulkártya és a Statisztika ugyanazt mondja; a táblázat, a gyenge szavak és szerkezetek; a többi dolgozat szabálya változatlan
- **`tests/exam-n3-devices.test.js`, `tests/unit/exam-attempts-merge.test.js`, `tests/unit/exam-attempts-backup.test.js`** (LL-037) – a kitöltések tárolása: tömör forma, két eszköz teszt-felhővel (egyszerre, offline, tele listával), 200 végig hibás kitöltés mérete, vegyes verzió a kiadott V13.180.1 összefésülő kódjával (`tests/fixtures/release-dff0aa4/merge.js`), a mentésfájl és a kiírás szűrése
- **`tests/exam-mock.test.js`, `tests/unit/exam-mock.test.js`, `tests/exam-stats.test.js`** (V13.165) – a próbavizsgák: a terv és a részek (N5 40 + 30, N4 55 + 35 perc), az összeállítás (a részek sorban, hang nélkül hallás és pótlás nélkül), a lista és a lobbi (részenként, a szabályok), a rész-óra, a szünetkártya (az óra áll, nem jár le, Enter nem lép tovább, háttérben is áll), kilépés és folytatás a szünetbe (a szünet mentése előtt bezárt lapnál is) és a 2. részbe (a rész hátralévő idejével), az 1. rész lejárta (csak a rész zárul le), az utolsó rész lejárta, az eredmény, a Hibáim újra szünet nélkül, a gyakorló mód szünete, a statisztika és az út; a Statisztika Dolgozatok füle (üres állapot, mutatók, gyenge leckék, a vonal és a súgó, részenként, kitöltések, a hátralévők, más módban rejtve).
- **`tests/nav-modules.test.js`** (V13.174) – az alsó menü és a Modulok képernyő: a menüpontok (Profil nincs, a Modulok `openModules()`), japán szókincsnél négy, máshol három menüpont a lencse értékeivel (`--nav-n`, `--nav-i`), az alképernyők szülője (`NAV_PARENT`, `MODULE_SCREENS`), a Profilon nincs aktív menüpont (`no-lens`), más területen a Modulok és a modulok képernyői helyett a Kezdőlap (a `#modules-body` mondata, `moduleGroups()` üres), a területváltás a Modulokról, a Ragozás körből kilépve a Ragozás képernyője és onnan a Modulok.
- **`tests/profile-account.test.js`** (V13.174) – a fiókgomb: az `accountLabel` minden állapotra (az ismeretlen és a `__proto__` nem kerül bele), a felirat követi a `lexi:authChanged` és a `lexi:syncStatus` eseményt (kijelentkezve a szinkron nem számít, bejelentkezés-váltáskor törlődik, a hiányzó részlet nem dob hibát), a Profilon `is-active` és `aria-current`, máshol nem; a stíluslapban a 38 px-es kör és az `inset: -5px` (44 px); a Profil csoportjai (a fiók kártya, a Beállítások öt csoportja, mi melyikbe került, a címszintek ugrás nélkül, egyedi azonosítók), Kana módban az egész Tanulás csoport rejtve.
- **`tests/nav-areas.test.js`** (V13.166) – a kétlépcsős fejléc: a módgombok eltűntek, a két választó az állapotot mutatja (név, zászló, ikon, aria-label); a nyelvi panel (aktív nyelv, fókusz, a háttér inert, előzmény-bejegyzés, ugyanaz a nyelv csak bezár, másik nyelv a kezdőoldalára visz, az alsó menüben a Kezdőlap); a Tanulási területek oldala (a négy japán terület sorrendje, neve, leírása, írásjegye, az aktív jelzése, a nyílak); a vissza (ugyanaz az oldal, ugyanaz a fül, újrarajzolás nélkül), ugyanaz a terület, az Escape, a vissza gomb és a háttér; mind a négy terület megnyitása; nyelvenként az utolsó terület; az angol oldal egy kártyája; a mentés és az újratöltés (`loadState`); az érvénytelen mentett terület; a szavak és a meglévő statisztika érintetlen.
- **`tests/path.test.js`, `tests/path-launch.test.js`, `tests/unit/path-engine.test.js`** (V13.163) – a tanulási út: az adat (296 lépés 53 fejezetben, minden lépés egyszer és sorrendben, a modulok, a kezdő és a nem kötelező lépések, a tipográfia, a leckék és az olvasmányok, a minták, és hogy minden mondat-lépésből van kör), a motor (kezdőpont nélkül és nulláról 282 lépés, a kanát olvasva 279 és az írás átugorva, a kész kana-lépés mégis számít, a lecke-lépés a lecke köreiből, a következő lépés és a sorszáma, a nem kötelező lépés, a kész út, az alapból nyitott fejezetek, a kör rögzítése 60%-tól, a legjobb eredmény); a teljes appal: a „Honnan indulsz?” kártya, a kezdőpont mentése, a Kezdőlap kártyája és a haladás sora, más módban nincs kártya, az út képernyője japán módba vált, a fejezetek (nyitva a mostani és a következő kettő, nyitás, mind, vissza), a lépések állapota és sorai, a minta-lépés köre (a lépés mintái, a saját beállítások érintetlenek), a kör végi kártya (kész, Következő lépés, Új kör a lépéssel), a rossz kör (a kész lépés kész marad), a Hibásak újra nem számít, a Vissza az útra, a munkamenet vége más képernyőn, a lecke olvasás köre az útról („Vissza az útra”), a magyarázat lépése az olvasót nyitja és az ellenőrző kör a lépésé, az olvasóból indított lecke-kör is számít, a kana-lépés a Kana módban és vissza japánba; és hogy mind a 282 lépés elindítja a körét
- **`tests/path-launch-1.test.js` … `-4.test.js`, `tests/harness/path-launch.js`** (V13.167) – a tanulási út minden
  lépése elindítja a körét (a modul köre a saját képernyőjén, a lecke magyarázata az olvasót, a dolgozat-lépés a
  lobbiját az adott dolgozattal). Korábban egy 296 lépéses teszt volt (a `tests/path-launch.test.js`-ben, 90 mp-es
  korláttal); most négy rész a könyvek szerint (Előkészítő és Dekiru 1, 1–12.; Dekiru 1, 13–24. és összefoglaló;
  kiegészítő N5 és Dekiru 2, 25–36.; Dekiru 2, 37–48., kiegészítő N4 és záró), lépésenként külön teszt a lépés
  azonosítójával a nevében, a részek párhuzamosan futnak. Egy elbukott lépés után az `afterEach` bezárja az olvasót és
  visszavált a japán módra, így a hiba nem húzódik át. A `tests/path-launch.test.js` most azt nézi, hogy a részek együtt
  minden lépést pontosan egyszer, sorrendben lefednek, és a fejezethatárok hézag és átfedés nélkül követik egymást.
- **`tests/header-safe-area.test.js`** (V13.169) – a fejléc teteje: mobilon `max(12px, var(--safe-t))` (a kezdőképernyős appban a biztonsági sáv aljánál, böngészőben 12 px), sehol nincs a sáv fölé tett 12 px, az asztali fejléc változatlan.
- **`tests/round-resume.test.js`** (V13.171) – a modulok félbehagyott köre: a Kana válaszai válaszonként a lemezen (a párosítás táblájáé is), a Kilépés értesítője és a Gyakorlás sávja (hol tart, mikor mentve, a sor írásánál a címe), a Folytatom a következő megválaszolatlan kérdésnél ugyanazokkal a kérdésekkel (táblákkal), és a befejezés egy teljes kör; a kör végén mentett kör az összegzéshez tér vissza, és egyszer kerül a körök közé; Elvetem: `partial` kör, a Kana Statisztikában „félbehagyva”; új kör egyszer zárja le a régit; a háttérbe kerülés és a bezárás ment (más képernyőn nem); a 7 napos lejárat és a `settleRounds`; a lejárt, ismeretlen jelű vagy alakú kör nem folytatható (értesítő, `partial` kör); a sérült és más változatú mentés törlődik; V13.172: a tanulási útról indított Kana kör is folytatható (a Tanulási út sávja, Elvetem után `partial`, bezárás után is megmarad); a Ragozás, a Számlálók és a Dátum és idő folytatása; az Alap igék köre (V13.172 óta folytatható) Kilépéskor a sávval, Elvetem után egyszer `partial`; a befejezett kör nem marad az eszközön.
- **`tests/round-resume-v172.test.js`** (V13.172) – a hat új modul (Mondat-Mester, Hallás & Kiejtés, Nyelvtani minták, Szabad fordítás, Alap igék összerakó, Nyelvtan gyakorlás) ugyanazzal a forgatókönyvvel (`describe.each`): mentés minden válasz után, Kilépés értesítője és a sáv; Folytatom ugyanazokkal a kérdésekkel a következő megválaszolatlannál, a napló nem nő, a befejezés egy teljes kör; Hibásak újra (a javító kör is folytatható, az eredeti kör sora változatlan); Elvetem és új kör (egy `partial`), válasz nélkül nincs mentés; háttér, bezárás, induláskor megmarad, a kezdőlapon a háttérmentés nem töröl; lejárt, sérült, más változatú és hamisított (index, válaszlista, azonosítók) mentés. Az Alap igék gyorsköre: a lejárt kártya, a korlát a mentésből, a hamis korlát és pont. A közös kezelő egy próbamodullal: betöltés (hiba, dupla kattintás, közben máshová lépés, siker), a tár írási hibája (memóriabeli mentés), a modul hibája mentés közben, nem folytatható modul, a háttérben töltött idő (`shiftRounds`), a mentés mezőinek ellenőrzése.
- **`tests/path-resume.test.js`** (V13.172) – a tanulási útról indított kör: a Ragozás lépés (mentés a lépéssel, a sáv a Tanulási úton és a Ragozás oldalán, Folytatom a munkamenettel, a lépés és a modul egyszer kap eredményt; a Hibásak újra nem számít a lépéshez; a kész lépés nem romlik; új kör lezárja a félbehagyottat; hiányzó, más modulé vagy hibás lépés: sima modulkör), a Mondat-Mester lépés (betöltendő adat), a lecke olvasás lépése (Vissza az útra).
- **`tests/lesson-resume.test.js`** (V13.172) – a leckék köre: az ellenőrző kör (a mentés sorszámokat tárol, a sáv az olvasóban csak a lecke saját köre, a Nyelvtan Leckék fülén is, Folytatom ugyanazokkal a kérdésekkel és lehetőségekkel, a `courseRounds` egyszer), a Hibáim újra, a hallás utáni kör (a lejátszás adata a lecke példamondata), az olvasás (a szöveg és a kérdés); 17 hamisított mentés (más lecke, más fajta, frissült lecke, ismeretlen lecke, index, válasz, sorszámok, lehetőségek); Elvetem, új kör, háttér, bezárás; a tanulási út 131 lecke-lépése: mindegyik lecke és fajta létezik, a párok különbözők, és mindegyik köre mentés után ugyanígy folytatható, más lecke alatt nem.
- **`tests/review-flag.test.js`** (V13.172.1) – az ismétlő kártya zászlója a válasz után mindig: gépelésnél a helyes és a hibás válasz után, választásnál, önértékelésnél a megfordítás után (előtte rejtve); a már megjelölt szónál aktív, levehető; a jelölés nem változtat a válasz eredményén, a szó adatain (ütemezés, statisztika) és a napi naplón; az értékelés utána ugyanúgy megy; az egér lenyomása nem veszi el a fókuszt; angol módban nincs zászló.
- **`tests/course-quiz-romaji.test.js`** (V13.172.1) – a lecke köreinek Romaji gombja: az ellenőrző kör minden kártyáján a lecke fájljából (a kódtól függetlenül) összerakott romaji (a gomb csak ott, ahol van mit mutatni; alapból rejtve); a kapcsoló a kártyák közt, új körben és az olvasóban is megmarad (a beállítás az eszközön), az eredményt nem befolyásolja; a hallás utáni körben a leírt mondat alatt; az olvasásnál nincs gomb; a Hibáim újra kártyáin és az előkészítő leckén is.
- **`tests/lesson-status.test.js`** (V13.173) – a lecke állapota a mentett adatokból: tananyag (a `courseContent` napja vagy a teljes lapkövetés; a régi `grammarRead` nem), ellenőrzés, elsajátítás; sérült, idegen vagy más kivonatú adat hiányzónak számít; a lapkövetés hibás kulcsot nem fogad el, és ír tisztán; az ellenőrző kör mentésében az `m` napokon át (a Hibáim újra nem számít, a régi eredményből igazolható, a hallásnál nincs); a következő lépés.
- **`tests/course-laps.test.js`** (V13.173) – mind az 57 leckénél az index `laps` mezője, a `courseLapIds` és az olvasó `required` sora azonos (az olvasót háromszor felépítve, a véletlen kérdésválasztás mellett is); áttekintéssel kezdődik, összefoglalóval végződik, az Ellenőrizd magad nincs benne; a gyors kérdés léte (az előkészítő lecke 3. pontjánál nincs).
- **`tests/lesson-seen-validation.test.js`** (V13.173) – formailag helyes, de nem létező lapkulcsok a lapkövetésben (`madeup`, `rule:99`, `quick:99`, hamis `n`, kicserélt vagy plusz kulcs, az előkészítő lecke nem létező `quick:2`-je): a bejegyzés érvénytelen, a tananyag nincs kész, a `firstUnseenLap` az áttekintést adja; a jó részleges és teljes bejegyzés elfogadva; az írás a hamis bejegyzést eldobja, nem létező lapot vagy eltérő lapsort nem jegyez fel; az olvasóban nincs `courseContent`, `grammarRead`, értesítő és küldetés, a Tananyag folytatása a valódi számot és a következő lapot mutatja; hiányzó vagy hibás index-lapok mellett semmi nem teljesül és semmi nem íródik.
- **`tests/lesson-content-done.test.js`** (V13.173) – az 1. lecke végiglapozása az utolsó tartalmi lapnál teljesít (küldetés, értesítő, `courseContent`, `grammarRead`), a régi `grammarRead` dátum megmarad; a Tartalom ugrásai a gyors kérdések nélkül nem teljesítenek, az `'unseen'` megnyitás az első gyors kérdésen; a kör indítása és a Befejezés nem teljesít; a felhő felülírása után az eredeti nap visszaíródik küldetés és értesítő nélkül; sérült tár, frissült lecke, az N3 változatlan.
- **`tests/lesson-result.test.js`** (V13.173) – az összesítő és az olvasó lapja: a blokk sorai, a Tananyag folytatása gomb, a körök két csoportja, a Lecke-zárás sora (még nem zárható, lezárva, az előkészítő leckénél nincs); a címek (60% alatt, ellenőrzés, elsajátítás másnap 80%-kal, javítás, már elsajátított lecke), egy fő gomb és a csendes gombok, a következő lépés (tananyag, következő lecke), a kiegészítő kör megjegyzése, a gyengébb kör után sem vész el.
- **`tests/path-lesson-status.test.js`** (V13.173) – a tanulási út ellenőrző lépése: a sor („Tananyag megvan”, „Elsajátítva”; a régi `grammarRead` nem számít), a megnyitás helye (az Ellenőrizd magad lap csak tananyag után, ellenőrzés előtt), az útról indított kör vége (az út Következő lépése az egyetlen továbbvivő, a blokkban nincs kiegészítő kör és Lecke-zárás sor), a haladás számai nem változnak.
- **`tests/version.test.js`** (V13.172.1) – a verzió minden helyen ugyanaz: `package.json` (három szám) és `package-lock.json`, az `index.html` minden `?v=` paramétere, a `sw.js` `CACHE_NAME`-je, a `js/main.js` fejléce és indító sora, a README jelvénye (a kiadás neve: `.0`-nál két szám, javításnál három).
- **`tests/practice-resume.test.js`** (V13.170) – a félbehagyott gyakorlókör: a Kilépés megerősítés nélkül menti a szavakat és a kört (értesítővel), a Gyakorlás sora (a kör neve, hol tart, mikor mentve: ma, tegnap), a Folytatom ugyanonnan folytat, és a befejezett kör egy teljes előzmény; válasz nélkül nincs mentés; az Elvetem „félbehagyva” előzményt ad és az összesítésbe számít; új kör indítása egyszer zárja le a régit; a háttérbe kerülés (`visibilitychange`, `pagehide`) is ment; a kör végén mentett kör az összegzéshez tér vissza, és a kör vége (időalapú küldetés) nem könyvelődik újra; a Tanulás nem hagy mentést; a Mai szavak és a lecke zárás neve, a törölt szavak, az érvénytelen és a másik módú mentés, a 7 napos lejárat (dátum szerinti helyre kerül), a 3D kártya elvetése nem ad előzményt; egy kérdésre egy válasz: a dupla Nem tudom egy hiba (klasszikus, hardcore, mondat-kiegészítés), a helyes válasz utáni Nem tudom nem számít.
- **`tests/clickable-buttons.test.js`** (V13.168) – a kattintható elemek: a forrásban nincs `onclick`-es nem gomb
  elem (a verzió-koppintás és a szólista háttere a két kivétel) és nincs `href="#"` link, a külső hivatkozások linkek
  maradnak; a logó gomb (`type`, `aria-label`, a Kezdőlapra visz); a frissítési értesítő gombja (nem link, a
  `SKIP_WAITING` üzenetet küldi); a párbeszéd Fordítás gombjai (soronként, `aria-expanded`, a sorra koppintás is
  vált, a gombon belüli kattintás nem vált duplán, a mód kikapcsolása visszaállít); a stíluslapban a tokenek,
  osztályonként a keret és a halvány háttér aláhúzás nélkül, a 44 px-es magasság, a közös állapotok csak osztályhoz
  kötött szelektorokkal, a `summary` fókuszkerete és a Frissítés gomb csak a látható toaston kattintható.
  A hover, a lenyomás, a billentyűzetes fókusz, a Tab és Enter, az érintés és a 360 / 393 / 768 / 1280 px-es
  szélességek (kilógás, levágott szöveg) böngészőben ellenőrizve, világos és sötét témában.
- **`tests/module-cards.test.js`** (V13.154, V13.155, V13.174) – a Modulok képernyő (V13.174 előtt a Gyakorlás Modulok nézete): a mondat, a négy csoport (címük `h2`, `aria-labelledby`), a tíz kártya sorrendje (V13.157: a Mondat-Mester a Nyelvtan után; V13.158: a Hallás & Kiejtés a Dátum és idő után; V13.159: a Nyelvtani minták a Nyelvtan után; V13.160: a Szabad fordítás a Dátum és idő után; V13.161: az Alap igék a Mondat-Mester után; V13.164: a Dolgozatok a Hallás & Kiejtés után, tizenegy kártya), ikonja és csempeszíne, kategóriája és belépője, minden kártyán leírás, haladás és nyíl emoji, gondolatjel és felkiáltójel nélkül; a modulok képernyőin a Modulok pont világít, a vissza gomb „Vissza: Modulok” és a Modulok képernyőre visz; a Statisztikában a Lecke-zárások sor marad.
- **`tests/home.test.js`** (V13.156, V13.163) – az új Kezdőlap: a szekciók sorrendje (V13.163: az Aktuális lecke után a tanulási út), a fejléc (h1, SVG láng), a Napi cél számai a `todayPlan()`-ból és a ma ismételt kártyákból, az Ismétlés és az Új szavak gombja (osztály, indítás, ikon, nyíl, felirat), a tömör leckekártya, a Továbbiak (alapból zárva, összefoglaló, nyitás, megmaradó állapot fülváltás után, a napi feladatok és az ismétlési sor benne), írásjel-szabály (felkiáltójel, gondolatjel nincs), esedékes nélkül az Új szavak a fő gomb, angol módban leckekártya nélkül a forrással.
- **`tests/practice-views.test.js`** (V13.155, V13.174) – a Gyakorlás teteje: az alsó menü (Kezdőlap, Gyakorlás, Modulok, Statisztika; V13.174 óta választó nélkül), a Gyakorlás sorrendje (folytatás, lecke, a lecke sorai, indítók, keresés, lista), a lecke gombja (minden lecke, egy lecke a címével, 2. könyv, a megtanult szavak és az akadálymentes felirat; a menü a gomb alá nyílik), az indítók a `todayPlan()` adataival (esedékes kártyával az Ismétlés elöl), a nézetváltás megtartja a leckét, a keresést, a szószámot és a kijelölést, a nézet a munkamenetben megmarad, angol módban nincs választó és lecke gomb.
- **`tests/unit/kana-writing.test.js`, `tests/kana-writing.test.js`** (V13.140) – a kana vonásadatok (mind a 148 jel, tankönyvi vonásszám, zöngés +2, félzöngés +1), a vonásillesztő minden kana-vonáson, az írás kérdései (az összevont hangok nélkül); a teljes appal: az Írás kapcsoló, egy kör valódi vonásokkal (hibátlan, Nem tudom, körvonalon átrajzolva), az összesítés, a statisztika sora, a kana lapja (egy és két jel) és a sor írása, ami a Kezdőlapra tér vissza.
- **`tests/unit/kana-compare.test.js`, `tests/kana-match.test.js`** (V13.162) – a NihonCore kana trénerével összevetve: a NihonCore mind a 104 jele (írásonként) ugyanazzal az olvasattal és minden átírása elfogadott (a zöngés párok nem cserélhetők fel), az összetéveszthető csoportjai a rossz válaszok első öt jelöltje között (a saját csoportok elöl), a beírt romaji jele (`kanaReaderOf`), a párosítás táblái (kiegyenlített méret, egyedi hangzás, minden jel egyszer, a csere és az új tábla お-val és を-val, a pár nélküliek, 300 véletlen részhalmaz rögzített maggal), a kör kérdései táblákkal (a súlyok összege a kérdésszám); a teljes appal: a Párosítás kapcsoló és a leírása, két tábla „1–5 / 10” és „6–10 / 10”, a kijelölés váltása, a hibás pár (a jelnél számít, piros villanás), a helyes párok mindkét irányból, „Elhibázott pár”, a Nem tudom (a maradék megmutatva, hibás), a kör vége („te:” a hibás pár olvasata), a Hibásak újra egy táblán, a statisztika sora, a rossz válasz magyarázata olvasásnál, felismerésnél és gépelve, és hogy a napi napló érintetlen
- **`tests/unit/kana-data.test.js`, `tests/kana.test.js`** (V13.139) – a kana adatok (107 jel írásonként, csoportok, katakana pár, gépelés tűrése, a rossz válaszok jelöltjei); a Kana mód: tábla, gyorsválasztó, kérdésfajták, válogatás, egy teljes kör választós és gépelős kérdésekkel, hibásak újra, megtanult 3 egymás után, statisztika, a Profil rejtett beállításai, és hogy a konzisztencia és a napi napló érintetlen.
- **`tests/unit/grammar-match.test.js`, `tests/grammar-practice.test.js`** (V13.141) – a kereső (az N3 minden szerkezete gyakorolható, a leckékkel összesen legalább 330; ragozott alak, furigana, kivételek, üres hely és kiemelés HTML-je); a teljes gyakorlás: az olvasó végi gomb, kör egy egységből (napló, konzisztencia, mentett kör, hibásak újra), a Megnézem és az Escape, begyakorolt 3 egymás után, a panel (elolvasott, kiegészítés, Dekiru, jelentés), angol módban nem indul. V13.147: több részes minta sorozatként (szegmensek, egy vagy két üres hely, ～か ～か csak szóhatáron), az általános végződés magában nem találat; kiegészítésnél a címke válasz előtt nem árulja el az egységet.
- **`tests/unit/conj-engine.test.js`, `tests/conj.test.js`** (V13.145) – a motor (u-ige hangváltozásai, kivételek, ru-ige, する, くる, melléknevek, a tő a bejegyzésből, kandzsis alak, magyarázat, csapdák, és a szótár mind az 1000-nél több ragozható szaván: minden alak kana, van magyarázat és legalább három csapda); a teljes folyamat: belépő sor, alakcsoportok, gépelős kör romajival és kanával, élő előnézet, napló és konzisztencia, a szavak adatai változatlanok, hibásak újra, választós kör, begyakorolt, angol módban nem indul. A `tests/handlers.test.js` V13.145-től 120 mp-es korlátot kap (az összes képernyőt bejárja, párhuzamos futásban lassú).
- **`tests/grammar-stats.test.js`** (V13.146) – a Statisztika kártyája: angol módban rejtve, japánban adat nélkül egy mondat; egy rontott és egy begyakorolt szerkezet, illetve ragozás után a pontosság, a begyakorolt számok, a legtöbbet rontottak; a két „Gyakorlás ezekkel” kör a rontottakból, és mindkettő a Statisztikába tér vissza.
- **`tests/grammar-n3.test.js`, `tests/grammar-screen.test.js`** (V13.134) – az N3 adat (egyedi témakörök, pontonként legalább két példa, hossz, írásjelek, minden kandzsin furigana, a magyar szövegben nincs kandzsi, nincs ismétlés a leckékkel); a Nyelvtan képernyő (belépő sor, N3 és Leckék fül, csoportok, sorok), az N3 olvasó (cím, címke, ruby, témakörök közti lépés) és az elolvasva jelölés.
- **`tests/homographs.test.js`** – a homográfok (いか, だい, かい, かえる, くも …) a lecke jelentésével és mindkét írásmóddal, a régi mentés helyreállása (felülírt jelentés, téves címkék), és a `tools/homographs.mjs` besorolása.
- **`tests/data.test.js`** (V13.33 óta) a kana mezőben latin betűt sem enged (elgépelés); az így javított szavak a `RENAMED_WORDS`-be kerülnek, hogy a haladás átköltözzön. V13.108 óta a Dekiru 1. könyv minden rekordja teljes és a saját leckéjében van.
- **`tests/meaning-audit.test.js`** – a fordítás-ellenőrzés javításai: a régi mentett jelentés a betöltéskor a javítottra cserélődik, nem ismétlődik, és a lecke nélkül maradt szó a leckéjébe kerül.
- **`tests/unit/counters.test.js`, `tests/stats-shortcuts.test.js`** – mit számol a számlálószó; a Statisztika szólistájából gyakorlás, a JLPT-kártya két sora, a heti sor hét napja, és a számlálószó-címke a tanuló, a gyakorló és a 3D kártyán.
- **`tests/tts.test.js`, `tests/tts-android.test.js`** – a hangútvonal: Google-hang, újrapróbálás, nyelvhez illő tartalék, a hangkimenet ébren tartása, napló.
- **`tests/flashcard-fit.test.js`** – a 3D kártya főszövegének méretosztálya (`is-long` / `is-very-long`, latin és kana küszöbök, kandzsi mód), a `.fc-body` szerkezet (a sarokelemek kívül), és hogy a `style.css` ugyanezeket az osztályneveket használja.
- **`tests/learned-rule.test.js`, `tests/practice-card.test.js`** – a "Tudom" csak elkezd, kártyát nem ad, a régi "Tudom"-kártya lekerül; az ötödik gyakorlási találat tesz megtanulttá és ad kártyát, a kör végén értékelhető; a régi szavak napi adagban jönnek.
- Egy tesztfájl a `bootApp()`-ot csak egyszer hívhatja (az adatfájlok globális konstansai miatt).
- **`tests/setup/settle-timers.js`** (V13.50) – minden tesztfájl végén 700 ms-ot vár, hogy az app rövid időzítői (kiejtés 300 ms, Tovább gomb 500 ms) még élő környezetben fussanak le. Nélküle időnként „window / document is not defined” kezeletlen hiba jött a lebontott jsdom-ból, miközben minden teszt átment.
- **`tests/sync-safety.test.js`** (V13.178) – a haladás megőrzése a teljes appal: gyors bezárás, offline, két eszköz, lassú feltöltés, elavult régi verziójú eszköz, félbeszakadt mentés, első szinkron, fiókváltás, két ablak; a napi napló, a tanult napok és az előzmény is. `tests/unit/merge.test.js`: az összefésülés szabályai és egy véletlen próba három eszközzel (egyetlen válasz sem veszhet el).
- **`tests/review-reverse-day.test.js`** (V13.178) – a fordított kártya legkorábban másnap; az eredeti ütemezése változatlan.
- **`tests/cloud-sync.test.js`** – a valódi `firebase-sync.js` a teljes appal, memóriabeli Firestore-ral
  (`tests/fakes/`; a `vitest.config.js` a Firebase CDN importokat ezekre cseréli).
- **`tests/dev-panel.test.js`** (LL-048) – a Fejlesztői panel a teljes appal és a valódi `firebase-sync.js`-sel: a diagnosztika megmaradt; kijelentkezve, más fiókkal
  és hálózat nélkül semmi nem nyílik meg; fiókváltáskor azonnal bezárul; csak a saját adatfájlt fogadja el; az adat nem kerül a készülék tárába.
- **`tests/admin/*.test.js`** – a fejlesztői központ. `derive`: kiadási állapot, készültség, figyelmeztetések; `guard`: a kiadási
  őr három rétege; `data`: a valódi nyilvántartás hibátlan, és 40 szándékosan elrontott adat mindegyikét a várt hiba jelzi;
  `releases`: a kapu öt feltétele, a Kiadások oldal, az automatikus napló, a másolat azonosítója, a `main` védelmének fájljai;
  `gate-git`: szándékosan rossz kiadási jelöltek egy ideiglenes, valódi git-tárolón, a kapu igazi programjával;
  `stats`: a Statisztikák és a Technika oldal számai kézzel ellenőrizhető adaton és a valódi nyilvántartáson, az ábrák, a szűrők, a letöltő hálózat nélkül;
  `surface`: az Áttekintés, a helyi szerver határai, a telefonos pillanatkép, és hogy a tanulói appban csak a Fejlesztői panel nyitja meg a központot, az adatfájljaira semmi nem hivatkozik;
  `instructions` (LL-053, LL-063): a `CLAUDE.md`, az `AGENTS.md` és a `.claude/rules/` rövid, minden hivatkozása él, minden kódfájlhoz tartozik szabály, a várt területé, és egy szabály csak egy helyen áll.
