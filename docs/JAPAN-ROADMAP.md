# Japán fejlesztési roadmap (2026-12-28)

A felhasználó 2026-12-28-án küldött, véglegesített terve, a nyilvántartáshoz és a meglévő kódhoz igazítva. **Ez terv: egyik blokk fejlesztése
sem indult el, mindegyik külön engedélyt kér.** Az állapotuk a fejlesztői központ Roadmap oldalán látszik (`admin/data/roadmap.json`, `tasks.json`).

## Sorrend és azonosítók

A küldött terv LL-039–043 azonosítói a nyilvántartásban már más, részben lezárt feladatokat jelölnek, ezért az öt új blokk a következő szabad
számokat kapta. Az LL-035–038 ugyanaz a négy feladat, mint a tervben.

| Sor | Blokk | A tervben | Nyilvántartás | Mire épül |
|---|---|---|---|---|
| 1 | N3 próbavizsga: hallás, motor, eredmény, teljes próba | LL-035–038 | **LL-035–038** | az elkészült 74 kérdésre; az LL-035 (28 hallásfeladat, átirat) 2027-01-01-jén elkészült, ezzel a 102 kérdéses sor teljes |
| 2 | Lecke- és olvasmányalapú szókincs | LL-039 | **LL-054** | az Olvasmányok 2.0 szólistáira |
| 3 | Személyes szókincsfedettség | LL-040 | **LL-055** | LL-054 |
| 4 | Asztali felület | LL-041 | **LL-056** | önálló |
| 5 | Adaptív gyakorlás | LL-042 | **LL-057** | önálló, a nyelvtani része az LL-037 eredményeit is használhatja |
| 6 | Tanulási statisztikák | LL-043 | **LL-058** | LL-037 (hallás), LL-055 (olvasás) |
| 7 | Spanyol | utolsó | LL-030–034 | fázisonként külön engedély |

**A felhasználó két döntése:** a színes kiemelés a leckékben és mind a 18 olvasmányban legyen; a szókincsgyakorlás leckénként külön, a meglévő
FSRS-rendszerrel.

**Minden blokkra érvényes:** az FSRS képletei, a kártyák ütemezése, a tanulási előzmény, a hat lektorált olvasmány és a leckék szövege nem változik; az
angol tananyaga és haladása sem; a mobilos felület csak a blokkban leírt helyen; új tárolt mező csak indokolt esetben, régi verziójú eszközzel is kipróbálva.

## 1. N3 próbavizsga (LL-035–038)

A részletes specifikáció, a feladattípusok, a tárolás és az elfogadási tesztek: [N3-PROBAVIZSGA.md](N3-PROBAVIZSGA.md), 5–9. és 11. fejezet. A küldött terv pontjai
ott mind szerepelnek. Három pontosítás:

| A tervben | Ahogy a specifikációban áll |
|---|---|
| újrahallgatási szabályok | vizsga-módban a hanganyag egyszer szól, gyakorló módban szabadon; átirat és megoldás csak a válasz után, vizsga-módban a vizsga végén |
| időmérő, megszakítás, folytatás, automatikus beadás | a mostani dolgozatok motorja már tudja; az N3-hoz a visszalépés, a soronkénti hanglejátszó és az új nézetek készülnek |
| összesített pontszám, felkészültségi becslés | százalék és három fokozat, „becslés” felirattal. JLPT-pontszám (0–180) nincs, mert a hivatalos pont a jó válaszok számából nem számolható |

A V3 (LL-036) előtti hét tervezési döntés 2027-01-02-án lezárult (11. fejezet, 2–6., 8. és 9. sor; itt korábban tévesen hat állt). **Egy választás maradt
nyitva:** a konkrét női, férfi és narrátori hang, három hangminta meghallgatása után.

**Az LL-036 állása (2027-01-02):** a hang nélküli rész a felhasználó külön engedélyével elkészült a fejlesztői ágon, a tanulók elől rejtve: a kérdésbank
betöltése, a 102 kérdés összeállítása, az új nézetek, a visszalépés és az áttekintés, az idő részenként, a mentés és a folytatás. Hátravan a hang: a minták (engedélyezve,
a hangszolgáltatás kulcsára várnak), a végleges hangfájlok, a lejátszó és a meghallgatás; az utóbbi három külön engedélyt kér.

**Az LL-037 állása (2027-01-02):** a felhasználó külön engedélyével elkészült a fejlesztői ágon, rejtve: a három terület, a közös sikerességi szabály, a
felkészültségi becslés, a korábbi kitöltések összevetése, a gyenge szavak és szerkezetek, a tömör tárolás és a két eszköz összefésülése. Hang nélkül a vizsga 74
kérdés, ezt az app nem kezeli teljes vizsgaként: siker és becslés a hanganyag elkészültéig nem jelenik meg. A feladat ezért a valódi hanggal végzett
próbáig nem zárható le.

## 2. Lecke- és olvasmányalapú szókincs (LL-054)

### Mi van már meg

| Kérés | Most |
|---|---|
| szavak felismerése, ragozott alakok, azonos kanájú szavak | **a 18 olvasmányban kész:** minden szóhoz szótári alak és kézzel ellenőrzött kártya tartozik; ami nem egyértelmű, az kártya nélküli, soha nem kap téves állapotot |
| kattintható szó olvasattal, jelentéssel, állapottal | **az olvasmányokban kész;** hiányzik a szófaj, a kártya megnyitása és a hozzáadás |
| kiemelés | **az olvasmányokban csak az ismeretlen szavaké,** kapcsolóval, alapból kikapcsolva |
| felismerés és kiemelés a leckékben | **nincs:** a leckék szövege nincs szavakra bontva |
| leckénkénti gyakorlás | **a Gyakorlás lecke- és állapotszűrőjével megoldható** (Még nem tanult, Tanulás alatt, Megtanult; mindkét irány), és látszik a megtanult / összes szám; a leckéből nem indítható, és „ismétlésre váró” szűrő nincs |

A legnagyobb munka a leckék szövege: 57 leckében 4083 japán mondat és fordulat (699 párbeszédsor, 2390 példamondat, 547 fordulat, 447 olvasmánymondat).

### Állapotok

A terv „van hozzá kártya / nincs hozzá kártya” megkülönböztetése nálunk nem működik: a szótár minden szavának van kártyája, és ismétlőkártyát csak a megtanult szó
kap. Ezért a három név ugyanaz marad, a szabály pedig a már használt:

| Állapot | Szabály | Jelölés a szövegben |
|---|---|---|
| Megtanult | `isLearnedWord`: öt egymás utáni jó válasz a gyakorlásban, vagy a korábbi szabállyal megtanult | nincs vagy a leghalványabb, hogy a szöveg olvasható maradjon |
| Tanulás alatt | elkezdett, de még nem megtanult | háttérszín és szaggatott aláhúzás |
| Még nem tanult | a szótárban szerepel, de nincs elkezdve | háttérszín és folyamatos aláhúzás |
| Nem azonosított | nincs hozzá megbízható kártya | saját, semleges jelölés; tanulási állapotot nem kap |

A szín mellett mindig más jel is van, és a megkülönböztethetőséget mindkét témában mérni kell (4,5 : 1 a szövegre, 3 : 1 a jelre).

### Megoldási elv

- **A felismerés építéskor történik, nem a telefonon.** Az olvasmányok bevált útja: gépi javaslat, kézi ellenőrzés, szólista a kész adatban. A lecke szövege nem változik, a
  bontás külön, generált fájlba kerül; ha a lecke szövege és a bontás eltér, az építés megáll.
- **Egy közös állapotszámítás** az olvasmányoknak és a leckéknek (`js/reading/coverage.js` kiemelése), hogy ugyanaz a szó mindkét helyen ugyanazt mutassa.
- **Csak olvas:** a megnyitás és a kiemelés kártyát, haladást és ütemezést nem ír.
- **Leckénkénti gyakorlás:** ugyanaz a gyakorlómotor és ugyanazok a kártyák, a leckéből indítva. Az „ismétlésre váró” a meglévő ismétlési sor a leckére szűrve, ezért
  ott az értékelés a kártyát rendesen ütemezi; a szabad gyakorlásban a mostani szabály marad (a hiba holnapra hozza a szót).

### Elfogadási feltételek

1. A leckék és az olvasmányok minden tartalmi szava vagy kártyához kötött, vagy kimondottan „nem azonosított”; találgatás nincs. Két külön mérés: a gépi javaslat találati
   aránya kézzel ellenőrzött mintán, és a végleges adat hibátlansága.
2. Ragozott alak a szótári alakjára, azonos kanájú, de más jelentésű szó a saját kártyájára mutat; a hibás összekötést beültetett hibák próbája jelzi.
3. Ugyanaz a szó a leckében, az olvasmányban, a Szókincsben és a Gyakorlásban ugyanazt az állapotot mutatja, legalább tíz tanulói állapottal kipróbálva.
4. A szólap: szó, olvasat, magyar jelentés, szófaj, állapot, a kártya megnyitása; kártya nélküli szónál hozzáadás, kettőződés nélkül.
5. A leckéből indított gyakorlás mind az öt módja működik (teljes, még nem tanult, ismétlésre váró, japán → magyar, magyar → japán), félbehagyható és folytatható.
6. A kiemelés és a megnyitás előtt és után a kártyák, az ütemezés és a tár bájtra azonos.
7. Offline, 320 és 1280 px szélesen, mindkét témában, billentyűzettel és képernyőolvasóval is használható; a lapozás nem lassul érezhetően.

### Döntések a kezdés előtt

| # | Kérdés | Javaslat |
|---|---|---|
| S1 | Alapból be legyen kapcsolva a kiemelés? | kapcsolóval, alapból kikapcsolva, a választást az eszköz megjegyzi: a teljesen színezett szöveget nehezebb olvasni |
| S2 | A leckék mely részei kapjanak kiemelést? | párbeszéd, példamondat, fordulat, olvasmány; a szabályok magyarázata nem |
| S3 | Egyben vagy adagokban készüljön a leckék bontása? | adagokban, könyvenként; a bontás nélküli lecke egyszerűen nem kínál kiemelést |

## 3. Személyes szókincsfedettség (LL-055)

**Nagyobb része a V13.178 óta élesben van:** százalék mind a 18 szövegnél, külön az előfordulások és külön a különböző szavak szerint, a ragozott alakokkal együtt, a leckékhez nem kötött
szavak is ([OLVASMANYOK-2.md](OLVASMANYOK-2.md), 7. fejezet). Új szöveg nem készül. Ami hiányzik:

- az ismeretlen szavak listája szövegenként, külön a „Tanulás alatt” és a „Még nem tanult”;
- gyakorlás közvetlenül ezekkel a szavakkal, a meglévő motorral;
- a szövegek összehasonlítása: rendezés fedettség szerint, és melyik szöveghez hiányzik a legkevesebb szó.

**Elfogadási feltételek:** a lista hossza, a jelölt szavak száma és a százalék mindig egyezik; a rendezés egyező százaléknál is egyértelmű; akinek nincs megtanult szava, az továbbra is
magyarázatot lát, nem 0%-ot; a számítás semmit nem ír és nem tárol.

## 4. Asztali felület (LL-056)

Bal oldali navigáció, többpaneles oldalak, tágabb munkaterület a leckéknek és az olvasásnak, átmeneti elrendezés táblagépre, a zöld arculattal. Most 961 px fölött csak a
Szókincs kéthasábos, a navigáció ott is alul van. Az asztali nézet a két nyelvet közösen érinti, ezért a feladat a közös projekthez tartozik.

**Elfogadási feltételek:** 680 px alatt a képernyők képpontra azonosak a mostanival (előtte rögzített képekhez hasonlítva); minden képernyő használható 768, 1024, 1280 és 1920 px szélesen;
teljes út egér nélkül is; a mérethatár átlépése (ablak átméretezése, elforgatás) nem szakítja meg a gyakorlást; a `DESIGN.md` asztali fejezete elkészül.
**Kezdés előtt:** képernyőterv három oldalról (Kezdőlap, Szókincs, lecke), jóváhagyásra.

## 5. Adaptív gyakorlás (LL-057)

Már megvan: makacs szavak, legnehezebb szavak a Statisztikában, a legtöbbet rontott szerkezetek és ragozások „Gyakorlás ezekkel” gombbal, az elrontott szó holnapra kerül. Új: egy közös, ajánlott kör
a gyenge szavakból és szerkezetekből, a korábbi hibák visszahozása és a válaszmód nehézségének igazítása (választós, gépelős, hallás).

**Elfogadási feltételek:** a kiválasztás tiszta, tesztelhető számítás, és a felület megmondja, miért került be egy elem; a nehézség a kérdés módját változtatja, az FSRS képletét, súlyait és a kártya
stabilitását nem; a javuló elem magától kikerül; üres vagy új fióknál is értelmes kör vagy magyarázat jelenik meg.

## 6. Tanulási statisztikák (LL-058)

Már megvan: heti összefoglaló, napi válaszok és pontosság, a szókincs növekedése 60 napra, 14 napos előrejelzés, nyelvtan és ragozás, dolgozatok. Új: havi jelentés, az olvasási fedettség és a hallás
fejlődése, hosszabb távú görbék.

**Elfogadási feltételek:** minden szám a meglévő naplóból számolható és kézzel ellenőrizhető adaton tesztelt; minden ábrának van táblázatos párja; a hiányzó időszak hiányként látszik, nem nullaként.
**Tudni kell:** a fedettségből nincs tárolt előzmény, mert szándékosan nem ír semmit. Visszamenőleg csak a szavak megtanulási napjából becsülhető; hogy ez elég-e, vagy új mező kell, azt a kezdés előtt kell eldönteni.

## Ötlettár

Nem jóváhagyott, nem is feladat: egyik sem kap azonosítót, amíg a felhasználó nem kéri.

| Ötlet | Amire építhetne |
|---|---|
| Személyes hibajegyzék | makacs szavak, a leggyakoribb hibák listái |
| Kontextusalapú szótanulás | N3 példamondatok, olvasmányok, az LL-054 szókötései |
| Lecke végi tudásellenőrzés | a leckék ellenőrző köre és a Lecke-zárás már ezt teszi; előbb azt kell megnézni, mi hiányzik belőlük |
| Tanulási útvonal ajánló | a tanulási út a leckék sorrendjét adja, személyes ajánlás nélkül |
| Hallásértési könyvtár | a 134 hanganyagos hallásmodul és az LL-035 anyaga |

A központban külön Ötlettár oldal nincs; az kódolás volna, ezért külön kérésre készülhet.
