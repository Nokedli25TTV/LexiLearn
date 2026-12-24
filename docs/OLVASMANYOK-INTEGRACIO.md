# Olvasmányok 2.0: a tanulói integráció terve és megvalósítása

**Állapot (2026-12-24): a jóváhagyott rész elkészült a fejlesztői ágon, kiadás nem történt.** A könyvtárban 18 szöveg van: a hat
lektorált és a tizenkét új. A három új N5-ös szöveg utolsóként, a felhasználó külön jóváhagyásával került be. Az 1–8. pont a 2026-12-23-i terv, ahogy jóváhagyásra
került; ami a megvalósításban másképp lett, az a 9. pontban áll. A `main` (`162edd9`) és a kiadott app változatlan. A szövegek állapota: [OLVASMANYOK-AUDIT.md](OLVASMANYOK-AUDIT.md), a fedettség szabályai:
[OLVASMANYOK-2.md](OLVASMANYOK-2.md) 7. pont.

A kényes részeket egy eldobható másolatban, a repón kívül kipróbáltuk (18 szöveg, állandó furigana, fedettség, jelölés,
válaszmagyarázat). Ahol a terv „kipróbálva” szót ír, ott ebből van mérés vagy kép. A próba kódja nem része a repónak.

## Röviden

- A 12 szöveg **a mostani olvasóval már ma is hibátlanul megnyílik**; az integráció nem átépítés, hanem bekötés és hat látható
  kiegészítés.
- **A haladáshoz, az FSRS-hez és a szinkron összefésüléséhez nem kell nyúlni.** Új tárolt adat egyetlen kapcsoló állása.
- A hat lektorált szöveg JSON-ja és indexsora a 18 szöveges építésben is betűre ugyanaz (kipróbálva).
- Hat commitban végezhető, mindegyik magában is működő, tesztelt állapot.
- Indulás előtt **öt döntés** kell (a dokumentum végén).

## 1. Mit lát majd a tanuló

### Könyvtár

| Elem | Ma | Terv |
|---|---|---|
| Alcím | „6 szöveg · N5 és N4” | „18 szöveg · N5, N4 és N3” |
| Szűrő | Mind, N5, N4 | Mind, N5, N4, N3 |
| Lista | egyetlen lista | szintenként csoportosítva, a szint nevével és a szövegek számával |
| Sor, harmadik sora | „N5 · Történet · Rövid, 96 szó” | „Történet · kb. 3 perc” (a szint a csoport címében van) |
| Sor, negyedik sora | nincs | „**62%** ismert szó” és, ha igaz, „Lektorálatlan” |
| Lábjegyzet | „a szint leckéiben tanult szavakra” (az N3-ra nem igaz) | lásd a szövegeket lent |

Témakör szerinti szűrő **nem kell** 18 szövegnél: a szintcsoportokban hat-hat szöveg egy pillantással átnézhető. A `topic` mező az
indexben már ott van, később felhasználható.

### Olvasó

- **Fejléc:** a meta sor végén „Lektorálatlan”. Alatta egy lenyitható sor: „62% ismert szó”. Lenyitva: „A szöveg 148 szavából 93, a
  111 különböző szóból 76 a megtanult szavaid közt van. A nyelvtan és a mondatszerkezet ebben nincs benne.”, és alatta az
  „Ismeretlen szavak jelölése” kapcsoló. Zárva a fejléc telefonon nem lesz hosszabb, a szöveg az első képernyőn elkezdődik (kipróbálva).
- **Állandó furigana:** kandzsi nézetben csak a szöveg `ruby` listájában szereplő részek fölött, N3-as szövegben. A kana nézet nem
  változik.
- **Ismeretlen szavak jelölése** (alapból ki): halvány zöld háttér és folyamatos aláhúzás. A mai pontozott aláhúzás (szómagyarázat,
  név, nyelvtani elem) megmarad, a kettő nem téveszthető össze. A háttér magában kevés lenne: a laphoz mért kontrasztja 1,25 (sötét) és
  1,08 (világos), a vonalé 7,6 és 8,5 (kipróbálva; az elvárt legkevesebb 3).
- **Szólap:** új címke: Megtanult, Tanulás alatt vagy Még nem tanult. Leckéhez nem tartozó szónál a lecke helyén „JLPT N3”.
- **Kérdések:** válasz után a „Helyes.” vagy „Nem jó. A helyes válasz: …” sor alatt a magyarázat, benne a japán idézet furiganával. A hat régi szöveg
  kérdéseihez nincs magyarázat, ott semmi nem jelenik meg.
- **Nyelvtan:** az N3 nyelvtanra mutató hivatkozás a témakör nevét írja ki; ma üres zárójel állna ott.

### Szövegek

| Hely | Felirat |
|---|---|
| Lábjegyzet | A szövegek a szint szavaira és kandzsijaira épülnek, a többi szó a fejezet végén szómagyarázatot kap. Az ismert szavak aránya csak a szókincset méri, a nyelvtant nem. |
| Lábjegyzet, ha a listában van ilyen szöveg | A Lektorálatlan jelölésű szöveget anyanyelvi lektor még nem ellenőrizte. |
| Lábjegyzet, ha még nincs megtanult szó (a sorokban ekkor nincs százalék) | Az ismert szavak aránya akkor jelenik meg, amikor már van megtanult szavad. |
| Kapcsoló | Ismeretlen szavak jelölése |

## 2. Adat és építés

| Fájl | Változás |
|---|---|
| `reading-src/`, `reading-src/extra/` | a 12 forrás átkerül az `olvasmanyok-2/src/`-ből, betűre változatlanul (`git mv`). A 7–11. sorszám a szüneteltetett szövegeké, kimarad. |
| `reading/*.json` | 12 új fájl, 237 KB (tömörítve 69 KB). A hat régi betűre ugyanaz. |
| `tools/build-reading.mjs` | új `wordsEntry(t)` a `contentWords`-ből: szövegenként az összes számolandó szó, előfordulás szerint csoportosítva. `w`: a szókártyák kanája (a よい az いい kártyájára), `g`: a kártya nélküli szavak: `{ w: { 1: ['ひるやすみ', …], 2: […] }, g: { 1: ['さっき', …] } }` |
| `reading_index.js` | a `READING_INDEX` mellett `READING_WORDS`. 3,7 KB-ról 26,4 KB (tömörítve 1,8-ról 8,3). |
| `data-registry.js`, `js/core/data.js` | a `readingWords` átvezetése |

**Miért kana és nem azonosító?** A kártya azonosítóját az app a kanából képzi, a kézzel felvett szó viszont a régi azonosítóját
tarthatja meg. A kana mindkét esetben megtalálja a kártyát. A `@card` és `@other` döntéseket az építés már beleszámolta, ezért az app nem
találgat: az いま nem eshet a nappali kártyájára.

**Miért az indexben?** Így a könyvtár a szövegek letöltése nélkül, offline is tud százalékot mutatni.

## 3. Modulok

| Fájl | Változás |
|---|---|
| **új** `js/reading/coverage.js` | csak olvas: `cardMap()`, `hasLearned()`, `textCoverage(id, cards)`, `unknownWords(id, cards)` a jelöléshez, `wordState(card)` a szólaphoz. A megtanultságot az `isLearnedWord` dönti el, ahogy a Statisztikában. |
| **új** `js/reading/ja-html.js` | a `rubyText`, `jaPart` ide kerül a `views.js`-ből, mellé a `fixedRuby(s, script, set)`. Azért külön, mert a `quiz.js`-nek is kell, és a `views.js`-ből importálva kör lenne. |
| `js/reading/store.js` | `LEVELS` + N3; `readingSummary().levels` a `LEVELS`-ből épül; `readingOpts().mark` (alapból `false`) |
| `js/reading/views.js` | `TYPE_NAME.article` = „Ismertető”, `LEVEL_NAME.N3`; `minutes(m)`; `renderReadingHome` szintcsoportokkal és negyedik sorral; `paraHtml` és `speaker` állandó furiganával és jelöléssel; `refText` az N3 nyelvtannal (`GRAMMAR_N3`); `readerHtml` fejléce |
| `js/reading/quiz.js` | `questionHtml`: a `q.why` a visszajelzés alatt |
| `js/reading/words.js` | `sheetHtml`: állapotcímke és szintcímke |
| `style.css` | `.rd-group`, `.rd-extra`, `.rd-cover`, `.rd-unk`, `.rd-ja rt`, `.rd-q-why`; a furiganás bekezdés sorköze 2,15 |
| `index.html`, `sw.js` | a két új modul az importmapba és az előtöltésbe; verziószám csak kiadáskor |
| `js/main.js` | az új kezelő (`toggleReadingMark`) kivezetése; a `tests/handlers.test.js` őrzi, hogy minden gomb kezelője létezik |

A nem érintett részek: `js/srs/`, `js/core/merge.js`, `js/reading/attempts.js`, a leckék, a `pilot-v178/`.

### Négy szabály, amit a kód nem sérthet

1. **A fedettség semmit nem ír.** Megnyitáskor számol, nem tárol, nem szinkronizál.
2. **A jelölés és a százalék ugyanazt mondja,** mert ugyanabból a listából dolgozik. Bekapcsolt jelölésnél a szövegben pontosan
   annyi szó jelölt, amennyi a százalékból hiányzik (kipróbálva mind a 18 szövegre, három tanulói állapotban: 54 / 54). Két korábbi
   próbaváltozat ezt elrontotta: a 日 és a 今 a más szó kártyája miatt ismertnek látszott, a hat régi szövegben pedig a tulajdonnevek
   ismeretlen szónak, mert az ő JSON-jukban nincs névlista, és ahhoz nem nyúlhatunk. Ezért kell a kártya nélküli szó is az indexbe.
3. **Az ismertség a megtanultságot jelenti** (öt egymás utáni helyes válasz a gyakorlásban), nem a „Tudom” gombot és nem az
   olvasást. Az olvasás nem módosít szókártyát.
4. **A címke az adatból jön.** A „Lektorálatlan” kizárólag a `review: 'none'` mezőtől függ; ha egy szöveget egyszer lektorálnak, a
   forrás egy sorát kell átírni.

### Becsült olvasási idő

N5 40, N4 50, N3 60 szó percenként, felfelé kerekítve; a 18 szövegre 2–7 perc. **Ez feltételezés, nem mérés,** ezért áll előtte „kb.”.
A „Rövid, Közepes, Hosszú” felirat helyére lép; a pontos szószám az olvasó fejlécében marad.

## 4. Ami változik annak, aki már használja

- Aki mind a hatot elolvasta, a frissítés után „18 szöveg · 6 elolvasva” sort és egy új „Olvasás” ajánlatot lát. Elolvasott
  állapota, helye és kérdéseredményei megmaradnak: a szövegek kivonata nem változik.
- **Régi és új appváltozat egyszerre** (két eszköz): a régi az új szöveg rekordját nem ismeri, de nem törli, az N3 szűrőt „Mind”-nek
  olvassa. Ez a mai kód viselkedése, próbával kell rögzíteni.
- **Letöltés:** a könyvtár első online megnyitása a 12 új szöveget is letölti offline olvasáshoz (kb. 70 KB tömörítve).

## 5. Tesztelési terv

### Mely mai teszteket érinti a bekötés

A próbamásolaton lefuttatva: az olvasmányok 345 tesztjéből 295 változtatás nélkül zöld, 50 jelez, tizenegy fájlban. Egyik sem app-hiba,
de mindegyikről tudatosan kell dönteni:

| Ok | Teszt | Teendő |
|---|---|---|
| a hat régi szöveg összesített számait rögzíti (948 szó, 27 kérdés, 514 koppintható szó, kivonatok), és most mind a 18-at látja | `reading-data` (10), `reading-cards` (3), `reading-format2` (2), `reading-text` (1), `reading-area` (1) | **a számok maradnak,** a teszt a hat lektorált szöveg listájára szűkül; a 18 szövegre külön sor kerül |
| a 12 új szöveget a régi helyéről olvassa, és azt várja, hogy a könyvtárban *ne* legyen benne | `reading-n5-new` (4), `reading-n4-new` (6), `reading-n3-new` (18) | új útvonal; a „nincs a könyvtárban” próba megfordul; az ujjlenyomatok nem változhatnak |
| szándékosan változó felület: olvasási idő, állapotcímke | `reading-v178-ui` (2), `reading-interactive` (1) | az új felirat |
| a teszt saját, független számlálója a ragozott szómagyarázatot több szónak veszi (立てて, 立てない) | `reading-coverage-app` (2) | a számláló szótári alak szerint számoljon, ahogy az eszköz `11b1380` óta |

A `reading-audit` is az új helyről olvas majd. Változatlanul zöld a félbehagyott próbálkozás, a szinkron, a fókuszlista, a kérdések és
a szüneteltetett szövegek formátumának tesztje.

### Új próbák

| Mit | Hogyan | Hol |
|---|---|---|
| Az app fedettsége egyezik az eszközével | 18 szöveg, legalább hat szókincs, mindkét mutató (kipróbálva: 216 szám, eltérés 0) | új `tests/reading-library-coverage.test.js` |
| A fedettség nem ír | a szavak, a haladás és a tároló a megnyitás előtt és után betűre azonos | ugyanott |
| Jelölt szavak = hiányzó szavak | mind a 18 szöveg, három tanulói állapot | ugyanott |
| Nincs megtanult szó; törölt kártya; üres szótár | százalék helyett magyarázat, nincs `NaN` és nincs „0%” | ugyanott |
| „Lektorálatlan” pontosan a 12 új szövegnél, a hat réginél sehol | könyvtár és olvasó | `reading-area` |
| Állandó furigana | csak a `ruby` lista részei; a furigana nélkül olvasott szöveg betűre a kandzsi nézet; kana nézetben nincs | új `tests/reading-ruby.test.js` |
| Válaszmagyarázat | válasz előtt nincs a lapon; jó és rossz válasz után megjelenik; a régi hatnál üres hely sincs | `reading-interactive` |
| Régi beállítás, ismeretlen szint, régi app rekordja | a `mark` hiánya kikapcsolt; ismeretlen szöveg rekordja megmarad | `reading-area`, `reading-cloud` |
| Beültetett HTML | a magyarázat és a japán idézet `escHtml`-en megy át | `reading-interactive`; a `tools/security-check.mjs` változatlanul fut |
| Valódi böngésző | 360, 393, 768, 1280 képpont, két téma, két nézet: semmi nem lóg ki; a jelölés és a furigana kontrasztja; 44 képpontos célok; billentyűzet | `tools/browser-check.mjs` 3f és 3i összevonva |
| Offline | leállított szerverrel mind a 18 szöveg, a százalék és a magyarázat is | `tools/offline-check.mjs` |
| Sebesség | a 18 szöveg fedettsége 4254 kártyával (kipróbálva: 1–15 ms) | böngészős próba, 50 ms-os felső határral |

## 6. Commitok sorrendje

| # | Commit | Látszik a tanulónak? |
|---|---|---|
| 1 | `ja-html.js` kiemelése a `views.js`-ből, viselkedés nélküli átrendezés | nem |
| 2 | Az olvasó kiegészítései: állandó furigana, válaszmagyarázat, „Ismertető”, N3 nyelvtani hivatkozás, állapotcímke a szólapon | csak a szólap címkéje |
| 3 | Szólista az indexben és a `coverage.js`, tesztekkel | nem |
| 4 | A könyvtár: szintcsoport, N3 szűrő, olvasási idő, százalék, „Lektorálatlan” | igen |
| 5 | Az olvasó fejléce és az ismeretlen szavak jelölése | igen |
| 6 | A 12 szöveg bekötése, a darabszámot rögzítő tesztek és leírások (README, PRODUCT, DESIGN, FEJLESZTES) frissítése | igen |

A szövegek a végén kerülnek be, így a felület a régi hat szövegen is kipróbálható, és a bekötés egyetlen commit
visszavonásával kivehető. Minden commit után teljes helyi regresszió és CI. Kiadás (verziószám, `main`) ebben a tervben nincs.

## 7. Kockázatok

| Kockázat | Kezelés |
|---|---|
| A százalékot szövegértésnek olvassák | a lenyitott mondat és a lábjegyzet kimondja, mit mér |
| A lektorálatlan szövegben japán hiba marad | címke a sorban és a fejlécben; a hiba egy forrásfájlban javítható |
| Az index nő | indításkor plusz 6,5 KB tömörítve; ha zavar, a szólista külön, a könyvtárral töltődő fájlba tehető |
| A furigana sorköze miatt hosszabb a bekezdés | csak N3-as szövegben változik; a hely mentése (`currentPara`) a bekezdést nézi, nem a képpontot |
| Kettős igazság a szókártya-hozzárendelésben | a build az egyetlen forrás, az app és az eszköz egyezését teszt őrzi |

## 8. Döntések, amelyekre szükség volt

A felhasználó 2026-12-24-én mind az öt javaslatot elfogadta; az I1-ben a kilenc szöveget, az I5-ben a külön kiadási döntést.

| # | Kérdés | Javaslat |
|---|---|---|
| I1 | Melyik szövegek kerüljenek be? | Az N4-es és az N3-as kilenc. A három N5-ös a végleges tartalmi jóváhagyásuk után. |
| I2 | Az N5-ös kérdések válaszhossza (12-ből 7-nél a helyes a leghosszabb) és a kisboltos szöveg két állítása („olcsó”, „állomás előtt”) | Javítás a jóváhagyással együtt: csak válaszok és egy mondat, a szövegek többi része marad. |
| I3 | A „Lektorálatlan” felirat helye | A könyvtár sorában és az olvasó fejlécében is, a magyarázó mondat a lábjegyzetben. |
| I4 | Mit ajánljon az „Olvasás” gomb? | Maradjon a sorrend szerinti első olvasatlan. Fedettség szerinti ajánlás csak később, ha a százalék bevált. |
| I5 | Kiadás | Az integráció előbb csak a fejlesztői ágon készül el; a kiadás ettől külön döntés. |

Ha az I1-re „csak kilenc” a válasz, a terv ugyanaz, 18 helyett 15 szöveggel.

## 9. A megvalósítás

| # | Commit | Tartalom |
|---|---|---|
| 0 | `4887f9e` | N5-javítás (válaszhossz, „olcsó”, „állomás előtt”), külön jegyzőkönyv: [OLVASMANYOK-N5-JAVITAS.md](OLVASMANYOK-N5-JAVITAS.md) |
| 1 | `3806122` | `ja-html.js` kiemelése, változatlan viselkedéssel |
| 2 | `ad9103b` | állandó furigana, válaszmagyarázat, Ismertető, N3 nyelvtani hivatkozás |
| 3 | `cc5c9cc` | szólista az indexben, `coverage.js`, állapotcímke a szólapon |
| 4 | `831e143` | könyvtár: szintcsoportok, N3 szűrő, becsült idő, ismert szavak aránya, Lektorálatlan |
| 5 | `a9649af` | az olvasó fejléce, Ismeretlen szavak jelölése |
| 6 | `fe75565` | a kilenc N4-es és N3-as szöveg bekötése, tesztek, leírások |
| 7 | `c6d69a8` | a három N5-ös szöveg második javítása, a Szavak listában is „Itt:” pontosítás |
| 8 | ez a commit | a három N5-ös szöveg bekötése: 18 szöveg, hat szintenként |

### Ami a tervtől eltér

- **Két lépésben lett 18 szöveg.** Előbb a kilenc N4-es és N3-as került be, a három N5-ös a második javítása után, külön commitban.
- **Sorrend:** szintenként elöl a lektorált szövegek állnak, utánuk az újak. Az „Olvasás” gomb így a három lektorált N5-ös után az új
  N5-ösöket ajánlja, és csak utánuk az N4-et.
- **A szólap állapotcímkéje** a 3. commitba került, mert a fedettség moduljára épül.
- **A lenyitott mondat** más lett: „Megtanult szavaid a szövegben: 148 szóból 93, a különböző szavakat egyszer számolva 111 szóból 76. A
  nevek, a számok és a nyelvtani elemek nem számítanak bele, és a százalék a nyelvtan ismeretét nem méri.” Így megmondja azt is,
  miért kisebb a szám az olvasó fejlécében álló szószámnál.
- **Megtanult szó nélkül** az olvasóban sincs sem százalék, sem jelölés: minden szó jelölve lenne, ami nem segít.
- **A szűrt szint üzenete.** Ha egy szint minden szövege elolvasott, a mondat arról a szintről szól. Korábban ilyenkor is az összes
  szövegről szólt, ami nem volt igaz.
- **Méret:** a kilenc N4-es és N3-as JSON 205 KB (tömörítve 60), a három N5-ös 31 KB (tömörítve 8); a `reading_index.js` 3,7-ről
  26,6 KB (tömörítve 1,8-ról 8,4).

### Ami nem változott

A hat lektorált szöveg forrása, JSON-ja, indexsora és szólistája betűre ugyanaz az integráció előtt és után; a kilenc N4-es és N3-as
szövegé is a három N5-ös bekötésekor. (A `main`-hez képest
háromban van egy korábbi, 2026-12-22-i javítás, `f5dc71d`: a 今 és a 日 szómagyarázata; a szövegük ott sem változott.) A `js/srs/`, a
`js/core/merge.js`, a `js/reading/attempts.js`, a leckék és a `pilot-v178/` fájljaihoz nem nyúltunk. Új tárolt adat egyetlen, az
eszközön maradó kapcsoló állása (`mark`).

### Mit nem igazol a próba

- A becsült idő tempója feltételezés, nem mérés.
- A százalék és a jelölés a megtanultnak számító kártyákból dolgozik; azt, hogy a tanuló tényleg érti-e a szöveget, nem méri.
- A tizenkét új szöveg lektorálatlan: a természetes megfogalmazást anyanyelvi lektor nem ellenőrizte.
