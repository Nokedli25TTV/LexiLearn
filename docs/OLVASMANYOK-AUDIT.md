# Olvasmányok 2.0: összesített audit a 12 új szövegről

2026-12-23. Három N5-ös, három N4-es és hat N3-as szöveg. A forrásuk az audit idején az `olvasmanyok-2/src/` volt (12–23.); 2026-12-24
óta mind a `reading-src/` mappában, az app könyvtárában van (a három N5-ös két javítás után, a másik kilenc betűre változatlanul). Az adagonkénti részletek a
jegyzőkönyvekben vannak: [N5](OLVASMANYOK-ATNEZES-N5.md), [N4](OLVASMANYOK-ATNEZES-N4.md), [N3](OLVASMANYOK-ATNEZES-N3.md). Ez a
dokumentum azt nézi, amit szövegenként nem lehet látni: egységes-e a 12 szöveg, és mi maradt nyitva. Az audit egyetlen szöveget
sem módosított. A számok a 2026-12-24-i két N5-ös javítás utániak ([OLVASMANYOK-N5-JAVITAS.md](OLVASMANYOK-N5-JAVITAS.md)).

**Összefoglalva:** a gépi ellenőrzés mind a 12 szövegnél hibátlan, a szövegek, a kana változat, a szókincs, a kérdések és a
magyarázatok egyeznek, a fedettség két külön számítással is ugyanaz. Mind a 12 lektorálatlan. Az audit két N5-ös hibát talált, mindkettő
javítva. A felhasználó engedélyével 2026-12-24 óta mind a 12 a könyvtárban van.

**Amit az audit nem igazol.** A szövegeket ugyanaz az AI írta és ellenőrizte. A természetes japán megfogalmazást és a kérdések
nehézségét csak anyanyelvi lektor, illetve valódi tanuló tudja megítélni.

## A 12 szöveg egy táblában

A táblázat sorait a `tests/reading-audit.test.js` minden futáskor újraszámolja a forrásból.

| Szöveg | Szint | Műfaj | Ujjlenyomat | Szóegység | Tartalmi szó: előfordulás / különböző | Fejezet | Kérdés | Megjegyzés |
|---|---|---|---|---|---|---|---|---|
| Egy napom | N5 | történet | `faedcb27d29c` | 118 | 66 / 46 | 1 | 4 | 2 |
| Japán konbinijei | N5 | ismertető | `3be608de5acd` | 98 | 58 / 44 | 1 | 4 | 2 |
| Hétvégén a tengerhez | N5 | történet | `c9f2bd960456` | 118 | 58 / 47 | 1 | 4 | 2 |
| Az első diákmunkám | N4 | történet | `9990a3f9ecca` | 182 | 104 / 71 | 1 | 4 | 3 |
| Étkezés Japánban | N4 | ismertető | `ad0b6e743f01` | 177 | 100 / 61 | 1 | 5 | 3 |
| Egy elrontott utazás | N4 | történet | `6905dc369ccc` | 199 | 112 / 82 | 1 | 5 | 3 |
| Munkakultúra Japánban | N3 | ismertető | `3a8e0255ebce` | 288 | 164 / 97 | 1 | 6 | 4 |
| Közösségi média és fiatalok | N3 | napló | `fe81f3447fa0` | 267 | 137 / 97 | 4 | 8 | 4 |
| A vidéki városok jövője | N3 | fiktív hír | `29cca0eb74dd` | 291 | 148 / 111 | 1 | 5 | 4 |
| Amikor sok a turista | N3 | ismertető | `b57711eb699c` | 287 | 162 / 116 | 1 | 6 | 4 |
| MI a mindennapokban | N3 | párbeszéd | `6cb1c75c0d6e` | 252 | 122 / 84 | 1 | 6 | 5 |
| Egy apró döntés | N3 | folytatásos | `2df4dbfdb10f` | 303 | 162 / 112 | 3 | 7 | 5 |

- **Hossz:** mind a 12 a szintje határai közt van (N5 80–130, N4 130–220, N3 200–350 szóegység). Összesen 2580 szóegység.
- **Kérdések:** összesen 64, szövegenként 4–8. A több fejezetes szövegeknél fejezetenként legalább kettő.
- **Nyelvtani megjegyzések:** 41, mindegyik saját példamondattal. Nincs két azonos című megjegyzés. Két szerkezet tér vissza, más
  jelentéssel: a ～によって (N4: valamitől függően más; N3: ettől függ, hogyan alakul) és a ～たまま (úgy maradt; közben nem változik).
- **Hivatkozás:** 34 leckéből és 17 az N3 nyelvtanból; mindegyik mögött létező nyelvtani pont áll.

## Nő-e a nehézség szintenként?

| | N5 (3 szöveg) | N4 (3 szöveg) | N3 (6 szöveg) |
|---|---|---|---|
| szóegység mondatonként | 6,2–7,0 | 6,7–9,8 | 7,8–13,2 |
| kandzsik aránya a japán jelek közt | 3–13% | 12–17% | 22–33% |
| különböző tartalmi szó | 44–47 | 61–82 | 84–116 |
| ismert szó a 24. lecke végén (N5) | 89–98% | 79–86% | 62–75% |
| ismert szó a 48. lecke végén (N4) | 91–98% | 84–90% | 76–84% |

A sorrend minden mutatóban emelkedik, a tartományok a szinthatárokon átfednek. Az N3-ason belül a párbeszéd (8,4 szóegység
mondatonként) és az „Egy apró döntés” (7,8) rövid mondatokból áll: ezeknél a nyelvtan és a kimondatlan jelentés adja a nehézséget,
nem a mondathossz.

## Szókincs

- A 12 szövegben 1393 tartalmi szóelőfordulás van, 509 különböző szókártyával: 275 N5-ös, 145 N4-es, 89 N3-as. A meglévő hat szövegben
  ezek közül 367 nem szerepel.
- 35 különböző szónak nincs (megfelelő) kártyája, ez 65 előfordulás (4,7%). Mindegyik szómagyarázatot kap, és a fedettségben mindig
  ismeretlen. A lista: [SZOTARBOVITES.md](SZOTARBOVITES.md).
- 90 szó kártyája egyik leckéhez sem tartozik. Az N5-ös és az N4-es szövegben ez csak a D2 döntés szerinti kivétel, az N3-asban a
  szabály része.
- **Írásmód:** ugyanazt a szót egy szinten belül minden szöveg ugyanúgy írja. Az egyetlen kivétel az あと: a párbeszédben kanával
  (そのあとで), az elbeszélésben kandzsival (亡くなった後); mindkettő szokásos.
- **Jelentés:** ugyanaz a szó a 12 szövegben ugyanazzal a magyar jelentéssel áll. Négy nyelvtani elem szómagyarázata szövegenként eltér
  (によって, ようだ, ため, ばかり), mert ott valóban mást jelentenek.

## A fedettség számítása

| Próba | Eredmény |
|---|---|
| a `tools/vocab-coverage.mjs` és egy tőle független, szóegységenkénti összeadás; 12 szöveg, 5 tanulói állapot, 2 mutató | 120 / 120 egyezik |
| 16 valódi app-állapot (új tanuló, „Tudom”, négy és öt találat, elrontott, felfüggesztett, törölt kártya…) és húsz véletlen szókincs (`tests/reading-coverage-app.test.js`) | egyezik |
| szavanként tanulva egyik mutató sem csökken | igaz |
| a számítás semmit nem ír: a kártyák, az ismétlési beosztás és a haladás betűre változatlan | igaz |

A mintatanulók táblázata (minden szó az adott leckéig megtanulva; példák, nem garanciák). Az első szám a szóelőfordulásoké, a második a
különböző szavaké:

| Szöveg | 6. lecke | 12. lecke | 24. lecke | 48. lecke | minden kártya |
|---|---|---|---|---|---|
| Egy napom | 71 / 71 | 86 / 89 | 98 / 97 | 98 / 97 | 98 / 97 |
| Japán konbinijei | 39 / 36 | 68 / 70 | 89 / 90 | 93 / 93 | 96 / 95 |
| Hétvégén a tengerhez | 50 / 46 | 79 / 80 | 91 / 91 | 91 / 91 | 100 / 100 |
| Az első diákmunkám | 35 / 36 | 50 / 56 | 80 / 84 | 90 / 91 | 98 / 97 |
| Étkezés Japánban | 31 / 27 | 53 / 50 | 79 / 75 | 84 / 83 | 91 / 91 |
| Egy elrontott utazás | 41 / 42 | 74 / 70 | 86 / 84 | 90 / 87 | 97 / 97 |
| Munkakultúra Japánban | 34 / 22 | 51 / 40 | 72 / 64 | 84 / 79 | 96 / 96 |
| Közösségi média és fiatalok | 35 / 34 | 55 / 53 | 72 / 73 | 80 / 82 | 96 / 96 |
| A vidéki városok jövője | 24 / 25 | 39 / 43 | 62 / 68 | 76 / 79 | 89 / 90 |
| Amikor sok a turista | 35 / 31 | 53 / 49 | 75 / 71 | 84 / 81 | 97 / 96 |
| MI a mindennapokban | 33 / 29 | 48 / 47 | 68 / 64 | 76 / 75 | 93 / 95 |
| Egy apró döntés | 32 / 24 | 48 / 41 | 70 / 66 | 80 / 77 | 93 / 93 |

**Amit a szám nem tud:** az ismertség a szókártyáé, nem a jelentésé. A 12 szövegben 22 kártya több tanított jelentést visz (például
かける, とる, はし), három két külön szót egyesít (かえる, なくなる, よう). Négy szónál (今, 日, 立てる, 鳴る) más szó kártyája áll a kanán, ezeket
nem kötjük össze, és mindig ismeretlennek számítanak.

## Kérdések

| | N5 | N4 | N3 | Összesen |
|---|---|---|---|---|
| kérdés | 12 | 14 | 38 | 64 |
| a helyes válasz a leghosszabb | 3 | 3 | 5 | 11 |
| a helyes válasz a legrövidebb | 3 | 4 | 10 | 17 |

Három válasznál véletlenül is nagyjából a kérdések harmadánál esne a helyes a leghosszabbra. Mindhárom szint ez alatt van, és teszt védi.
Az N5-ben eredetileg 12-ből 7 volt; 2026-12-24-én javítva.

A forrásban mindig az első válasz a helyes, az app minden próbálkozásnál újrakeveri őket. Minden kérdésnek van magyarázata, és
mindegyik szó szerint idézi a szöveg megfelelő részét (gépi ellenőrzés). A saját magunk által adott válaszok mind
a 64 kérdésnél egyeztek a kulccsal, de ez nem független próba.

## Magyar szöveg

A 12 szöveg teljes magyar rétegét (1555 szövegrész: fordítás, jelentés, nyelvtan, kérdés, válasz, magyarázat) most először egy
helyesírás-ellenőrzőn is átfuttattuk (Hunspell, magyar szótár). Elírás nincs: csak neveket, japán ételek nevét, a szókártyák
rövidítéseit (vmi, vhol) és a „leg...bb” jelölést nem ismerte. Gondolatjel, felkiáltójel és emodzsi a rétegben nincs (gépi ellenőrzés).

## Források

| Szöveg | Eredmény |
|---|---|
| Japán konbinijei (N5) | hat teljes cikk; két állítás nem volt biztos („állomás előtt is van”, „olcsó”), mindkettő kikerült a szövegből |
| Étkezés Japánban (N4) | minden állítás alátámasztva, teljes szövegükben olvasott forrásokból |
| Munkakultúra Japánban (N3) | alátámasztva; a „főnök előtt nehéz hazamenni” mondatra közvetett a forrás (munkahelyi légkör, elvárt bent maradás) |
| Amikor sok a turista (N3) | alátámasztva; valódi városnév és számadat nincs a szövegben |

A többi nyolc szöveg kitalált történet, napló, hír vagy párbeszéd, ellenőrizendő tényállítás nélkül.

## Megjelenítés

A böngészős próba 3i csoportja mind a 12 szöveget az appban nyitja meg: telefonon és asztalon (360, 393, 768 és 1280
képpont), sötét és világos témában, kandzsi és kana nézetben, minden fejezettel, beszélővel és kérdéssel. A szöveg betűre egyezik
a forrással, semmi nem lóg ki, mind az 1494 koppintható szónak van jelentése, és leállított szerverrel, offline is minden olvasható
és megválaszolható. A szókártyák tárolója közben nem változik.

Az audit idején az adatban már megvolt, de a képernyőn még nem látszott az állandó furigana (56 jelölt rész az N3-ban), a válasz
magyarázata, a „Lektorálatlan” állapot, az „Ismertető” műfajnév, az N3 a szűrőben és az összesítésben, és az N3 nyelvtani hivatkozás
helye. A tanulói integráció óta mind látszik; a témakör továbbra is csak az adatban van:
[OLVASMANYOK-INTEGRACIO.md](OLVASMANYOK-INTEGRACIO.md).

## Nyitott pontok

| # | Pont | Ki dönt | Akadálya-e a könyvtárba kerülésnek |
|---|---|---|---|
| 1 | N5: a három szöveg végleges tartalmi jóváhagyása | lezárva: a felhasználó 2026-12-24-én, két pontosítás után engedélyezte a könyvtárba helyezést | nem |
| 2 | szint két listából: az N4-es szövegekben 10, az N3-asokban 18 szó áll a második listán magasabban | lektor, később | nem |
| 3 | a jegyzőkönyvek lektori kérdései (N5, N4, N3) | lektor, ha a felhasználó elindítja | nem; a szövegek „Lektorálatlan” jelöléssel jelennek meg |
| 4 | 35 szó kártya nélkül | külön feladat (szótárbővítés) | nem |
