# LexiLearn: Spanyol A1–A2, termékspecifikáció

**Állapot (2026-12-24): a D1–D7 eldőlt, az 1a és az 1b fázis elkészült a fejlesztői ágon, a tanulók elől rejtve.** A `main` (`162edd9`)
és a kiadott app változatlan. Ez a dokumentum azt írja le, mit kell megépíteni és hogyan ellenőrizzük. A 96 lecke tartalma:
[SPANYOL-TANTERV.md](SPANYOL-TANTERV.md), a mérések és a kód felmérése: [SPANYOL-AUDIT.md](SPANYOL-AUDIT.md).

## Röviden

- **A spanyol külön nyelv az appban,** saját tanulási úttal, szókinccsel, ismétléssel, napi penzummal és statisztikával.
- **A közös motorok maradnak, az adatok külön élnek.** Saját helyi kulcsok és saját felhőjegyzék kell, mert a mostani közös tárolóban a
  régi verziójú eszközök eltüntetnék a spanyol haladást (mérve).
- **A leckék feladatai adják a gyakorlómodulok anyagát.** Így kb. 1 400 feladatot kell megírni, nem modulonként újat. Csak az
  igeragozó készít magának kérdést.
- **Új válaszellenőrzés kell:** a ragozásnál az ékezet a válasz része, mert a „hablo” és a „habló” mást jelent.
- **A beszédet és az írást az app nem pontozza.** Felvételt, mintát és önértékelést ad, és ezt az eredményben is külön mutatja.
- **A hét nyitott kérdést a felhasználó 2026-12-24-én eldöntötte** (2. pont). Eddig az 1a, az 1b, a 2. és a 3. fázist engedélyezte;
  a határaik és az eredményük a 17. pontban. A 4. fázis külön engedélyt kér.

## 1. Cél és hatókör

**Kinek:** magyar anyanyelvű, nulláról induló tanulónak, aki napi két órát szán rá, többnyire telefonon.
**Cél:** 16 hét alatt az A2 szint tananyaga, mind a négy készségben gyakorolva és felmérve.

| Benne van | Nincs benne |
|---|---|
| 96 lecke, 16 heti ellenőrző, köztük négy mérföldkő | B1 és magasabb szint, üzleti nyelv |
| 1 044 szókártya, ismétléssel | subjuntivo, condicional ragozása, összetett feltételes mondat, passzív; a futuro simple (a funkcióknál A2-es) tudatosan kimarad |
| igeragozó és hét további gyakorló | gépi pontozás beszédre és írásra |
| spanyol statisztika, konzisztencia, napi penzum | 12 hetes gyorsított változat (később) |
| offline tanulás a letöltött leckékkel | hivatalos szint vagy tanúsítvány |

**Nem változik:** a japán és az angol adatok, a japán tanulási út és leckék, a lektorált olvasmányok, az FSRS képletei.

**Mikor mondjuk késznek:** a 16 hét végigjárható; egy régi verziójú eszköz mellett sem vész el spanyol haladás; a japán és angol
működést védő tesztek változatlanul sikeresek.

## 2. Döntések

A felhasználó a tervében három pontot rögzített: aktív tú, usted, ustedes és felismerési vosotros; 16 hetes alapváltozat; közös
funkciók, külön adatok. A többi kérdésről 2026-12-24-én döntött:

| Nr. | Kérdés | Döntés | Miért nem másképp |
|---|---|---|---|
| D1 | Hol éljen a spanyol haladás? | külön adatkör: saját helyi kulcsok, saját felhőjegyzék (9. pont) | a közös tárolóban egy régi verziójú eszköz mellett elvész a haladás |
| D2 | A condicional ragozása legyen tananyag? | nem. A me gustaría + főnévi igenév aktív A2-es fordulat; az ¿podrías…?, a querría és a sería legfeljebb kiegészítő, nem számonkért | a teljes condicional simple a B1–B2 leltárban van |
| D3 | Milyen hang szóljon? | alapból a spanyolországi, `es-ES` online hang; saját hanganyagról az 5. fázis előtt döntünk | a saját hanganyaghoz forrás és engedély kell, kb. 40–50 MB |
| D4 | Hogyan értékeljük a beszédet? | felvétel a készüléken, minta, önértékelés; gépi pontozás nincs | a hang külső szolgáltatóhoz menne, és az eredménye bizonytalan |
| D5 | Külön számoljon a konzisztencia és a visszaállítás? | igen, saját spanyol számláló | közös visszaállítással spanyol tanulás japán napot mentene, és fordítva |
| D6 | Mennyi fordított kártya készülhet naponta spanyolul? | legfeljebb 8; a japán és az angol marad 5 | 5-tel a 16 hét végére kb. 520 aktív szó várható a 700–900 helyett |
| D7 | Használhatók közvetlenül a Cervantes oldalai? | igen, a `cvc.cervantes.es` és az `examenes.cervantes.es` is | a nyelvtan szintjeit 2026-12-24-én ott ellenőriztük (tanterv, 4. és 9. pont); az `examenes` a DELE új oldalára irányít át |

## 3. Helye az alkalmazásban

- **Nyelvválasztó:** harmadik sor, „Spanyol”, alatta „Spanyol nyelv tanulása”, spanyol zászlóval. A panel ma is lista, új elemet elbír.
- **Terület:** egy van, a Szókincs. A fejléc jobb oldali választója ilyenkor ugyanúgy viselkedik, mint az angolnál.
- **Alsó menü:** Kezdőlap, Gyakorlás, Modulok, Statisztika. A Modulok ma csak japánul látszik, spanyolul a nyolc gyakorlót mutatja.
- **Kezdőlap:** konzisztencia, esedékes ismétlés, napi penzum, a tanulási út következő lépése. A mostani kártyák, spanyol adattal.
- **Láthatóság fejlesztés közben:** amíg a spanyol nincs kész, egy fejlesztői kapcsoló rejti. Így egy közben kiadott másik javítással
  sem kerül félkész spanyol a tanulók elé.
- **Első megnyitás:** a szólista és az első hét letöltődik. Kapcsolat nélkül: „A spanyol tananyag első letöltéséhez kapcsolat kell.”

A megjelenés a [DESIGN.md](../DESIGN.md) szabályait követi: meglévő kártyák, gombok és kérdésképernyők, új szín nélkül. A spanyol szöveg
`lang="es"` jelölést kap, hogy a képernyőolvasó is spanyolul mondja. A részletes képernyőterv az 1. és a 4. fázis elején készül, kód előtt.

**Ékezetek beírása:** a válaszmező fölött hét gomb: á é í ó ú ü ñ, egyenként legalább 44 képpont magas. A ¿ és a ¡ jelet nem kérjük
számon. A mezőben az automatikus nagybetű és javítás ki van kapcsolva, különben a telefon átírná a választ.

## 4. A tanulási út

- 112 lépés: hetente hat lecke és egy ellenőrző, 16 fejezetben.
- **Kész** egy lecke, ha a zárt feladatok legalább 60%-a elsőre jó. Ez a japán út mostani küszöbe.
- A következő lépés az első nem kész. Semmi nincs zárolva, bármelyik lecke megnyitható.
- Az önálló feladatot (beszéd, írás) a tanuló jelöli késznek. Ha kimarad, a lecke ettől még kész, de ott marad a jelzés: „Önálló
  feladat: még nincs meg”.
- Aki nem nulláról indul, az első indításkor kiválaszthatja a kezdő hetet. A korábbi leckék „átugorva” állapotot kapnak, nem „kész”-t.
- A legjobb eredmény megmarad, kész lecke nem válik újra félkésszé.

A számítás a `js/path/engine.js` mintájára készül, saját adattal és nézettel. A japán út fájljaihoz nem nyúlunk.

## 5. Egy lecke felépítése

| Rész | Tartalom |
|---|---|
| 1. Cél | egy mondat: mit tud majd a tanuló, és mit vesz elő újra |
| 2. Magyarázat | magyarul, legfeljebb három új elem; minta, táblázat, példák fordítással, tipikus hiba |
| 3. Szöveg | rövid szöveg vagy párbeszéd, mondatonként hallgatható, a fordítás rejtve |
| 4. Új szavak | 12 elem; innen indítható a napi adag |
| 5. Feladatok | 10 zárt feladat, mindegyik magyarázattal |
| 6. Önálló feladat | beszéd vagy írás, mintával |
| 7. Összefoglaló | három-négy mondat, és hivatkozás a kapcsolódó korábbi leckékre |

### A tíz feladat elosztása

| Feladattípus | 1. nap | 2. nap | 3. nap | 4. nap | 5. nap | 6. nap | Hetente |
|---|---|---|---|---|---|---|---|
| Jelentésfelismerés | 1 | 4 | – | 2 | – | – | 7 |
| Kiegészítés | 3 | 3 | 1 | 2 | – | – | 9 |
| Igeragozás | 3 | – | 2 | – | – | – | 5 |
| Nyelvtani választás | 3 | – | – | – | – | 1 | 4 |
| Mondatépítés | – | – | 3 | – | 2 | 2 | 7 |
| Hibajavítás | – | – | 2 | 1 | – | 2 | 5 |
| Hallás utáni feladat | – | 2 | – | – | 8 | – | 10 |
| Szövegértés | – | – | – | 5 | – | – | 5 |
| Fordítás spanyolra | – | 1 | 2 | – | – | 3 | 6 |
| Irányított mondatalkotás | – | – | – | – | – | 2 | 2 |
| Összesen | 10 | 10 | 10 | 10 | 10 | 10 | 60 |

A 15. héten a leckék vegyesek, a 16. héten ismétlők, tíz-tíz feladattal, de más arányban.

**Mennyi feladat kell összesen:** leckék 960, heti ellenőrzők 288, mérföldkövek 120, A2 felmérő 50, összesen 1 418 zárt feladat.

### Mintalecke (részlet)

Lektorálatlan minta a formátum bemutatására, nem végleges tananyag. A 20. lecke, „Al lado del salón”.

```json
{
  "id": "es020", "no": 20, "week": 4, "day": 2, "level": "A1", "review": "unreviewed",
  "title": "Al lado del salón", "titleHu": "A nappali mellett",
  "goal": "Leírod, mi hol van a lakásodban.",
  "grammar": ["hely", "sorszam"], "back": [15, 19],
  "text": [
    { "es": "Mi piso está en la segunda planta.", "hu": "A lakásom a második emeleten van." },
    { "es": "El salón está al lado de la cocina.", "hu": "A nappali a konyha mellett van." },
    { "es": "El baño está al final del pasillo.", "hu": "A fürdőszoba a folyosó végén van." },
    { "es": "En mi dormitorio hay una mesa y una silla.", "hu": "A hálószobámban van egy asztal és egy szék." },
    { "es": "La mesa está debajo de la ventana.", "hu": "Az asztal az ablak alatt van." }
  ],
  "words": ["es_piso", "es_planta", "es_salon", "es_cocina", "es_bano", "es_dormitorio",
            "es_habitacion", "es_pasillo", "es_puerta", "es_ventana", "es_encima-de", "es_debajo-de"],
  "tasks": [
    { "id": "es020-01", "t": "cloze", "g": ["al-del"], "q": "El baño está al lado ___ salón.",
      "hu": "A fürdőszoba a nappali mellett van.", "a": ["del"], "why": "A de és az el összeolvad: del." },
    { "id": "es020-02", "t": "order", "g": ["hely"], "hu": "Az asztal az ablak alatt van.",
      "a": ["La mesa está debajo de la ventana", "Debajo de la ventana está la mesa"],
      "why": "A debajo de után jön, ami alatt a dolog van. A hely a mondat elejére is kerülhet." },
    { "id": "es020-03", "t": "fix", "g": ["ser-estar-hay"], "q": "En mi dormitorio está una mesa.",
      "a": ["En mi dormitorio hay una mesa"], "why": "Ami most kerül szóba, annak a létét a hay mondja ki: hay una mesa." }
  ],
  "output": { "kind": "speak", "prompt": "Mondd el, mi hol van a lakásodban. Legalább öt helyet nevezz meg.", "sample": "es020-minta" }
}
```

## 6. A nyolc gyakorlómodul

A 2–8. modul a már elkezdett leckék feladataiból állít össze kört. A tanuló választhat hetet, nyelvtani elemet és kérdésszámot (10, 15, 20).
Előre kerül, amit legutóbb elrontott, utána, amit régen látott. Egy elem **begyakorolt**, ha egymás után háromszor jó: ez a mostani
nyelvtani gyakorlás és ragozó szabálya.

| Modul | Mit gyakoroltat | Válasz | Ellenőrzés |
|---|---|---|---|
| 1. Szókincs | jelentés, felidézés, helyesírás, hallás utáni felismerés | gépelés, választás, kártya | elnéző, ékezetjelzéssel |
| 2. Igeragozás | igeidő és személy | gépelés vagy választás | pontos |
| 3. Nyelvtani szerkezetek | 79 elem magyarázata; jelentés és választás | választás | pontos |
| 4. Mondatépítés | szórend, névmás helye, fordítás | szócsempék | minden helyes sorrend jó |
| 5. Hiányos mondatok | igealak, névelő, névmás, elöljáró | gépelés vagy választás | pontos |
| 6. Olvasás | rövid szövegek, információkeresés | választás | pontos |
| 7. Hallásértés | párbeszéd, diktálás, szám és név lejegyzése | választás, gépelés | diktálásnál elnéző |
| 8. Beszéd és írás | önálló mondatok | felvétel, szöveg | önértékelés |

- **Szókincs:** a meglévő gyakorló, ismétlő és napi adag. A szó akkor megtanult, ha ötször egymás után jó, és akkor kap kártyát. Ez a
  mostani szabály, spanyolul sem változik.
- **A többi modul a szavak állapotához nem nyúl.** A saját tárukba írnak, és beleszámítanak a napi munkába és a konzisztenciába, mint a
  japán nyelvtani gyakorlás.
- **Hibajavítás:** a hét rontott feladatai egy listába kerülnek, a napi 10 perces blokk ezt veszi elő. Kétszeri jó válasz után kikerülnek.
- **Félbehagyott kör:** a meglévő folytatási rendszerrel, az eszközön.

## 7. Válaszellenőrzés és igeragozó

### Válaszellenőrzés

| Eset | Szó, fordítás | Ragozás, nyelvtan |
|---|---|---|
| pontos | jó | jó |
| hiányzó ékezet, az így kapott alak nem létezik (hablabamos) | jó, a helyes alak kiemelve | jó, a helyes alak kiemelve |
| hiányzó ékezet, de másik létező alak (hablo, habló) | rossz | rossz, megmondja, mit jelent a beírt alak |
| n az ñ helyett | jó, jelzéssel; ha másik szó lesz belőle (ano), rossz | mint balra |
| hiányzó névelő | jó, jelzéssel | rossz, ha a névelő a kérdés |
| rossz névelő (el habitación) | rossz: „A szó jó, a névelője la.” | rossz |
| egybetűs elírás, a beírt szó nem létezik | jó, jelzéssel | rossz |
| egybetűs eltérés, de másik ismert szó (pero, perro) | rossz | rossz |
| regionális változat (computadora) | jó: „Latin-Amerikában így mondják.” | jó, ha a kérdés nem zárja ki |
| kis- és nagybetű, írásjel, ¿ és ¡ | nem számít | nem számít |

A spanyolról magyarra kérdező irány a mostani `js/core/answer.js` szerint működik. Az új szabályok ugyanebben a fájlban, külön függvényként
kapnak helyet, a japán és az angol ág érintése nélkül. „Létező alaknak” az számít, ami a szólistában vagy a ragozó által előállított
alakok közt szerepel. Az „Elírás volt, tudtam” gomb megmarad az ismétlésnél.

**Kiegészítés a 2. fázisban** (`checkSpanish`, `spanishVerdict`). Ezekre a táblázat nem tért ki:

| Eset | Eredmény |
|---|---|
| nőnemű pár vagy a melléknév nőnemű alakja (la médica, alta) | jó: „Helyes, ez a nőnemű alak.” |
| határozatlan névelő jó nemmel (una habitación) | jó, jelzéssel |
| fölösleges névelő (la Hungría) | jó, jelzéssel |
| többes szám (las habitaciones) | rossz: „Ez a többes szám. Egyes számban: la habitación.” |
| ragozott alak a főnévi igenév helyett (trabaja) | rossz: „Ez ragozott alak. A szótári alak: trabajar.” |
| több beírt alak vesszővel | akkor jó, ha mindegyik jó; két névelőt nem lehet végigpróbálni |
| két- és hárombetűs szó | nincs elírástűrés (sol, sal) |

A spanyolról magyarra kérdező irányban ami egy másik tanult szó jelentése, az nem elírás (édesanya az édesapa helyett, tizenegy a
tizennégy helyett). A japán és az angol ellenőrzés e nélkül a szabály nélkül, a régi módon megy.

Másik létező szó az is, ami egy kézi jegyzékben áll: a tanult szavaktól egy betűben vagy ékezetben eltérő gyakori szavak, a jelentésükkel
(ano, pero, papa, cosa). Így a hibajelzés azt is megmondja, mit írt be a tanuló.

### Igeragozó

| Igeidő, forma | Személyek | Terjedelem | Hét |
|---|---|---|---|
| Presente | mind | szabályos, tőhangváltó, rendhagyó yo, teljesen rendhagyó | 2–6. |
| Pretérito perfecto | mind | szabályos és hét rendhagyó participium | 7. |
| Pretérito indefinido | mind | szabályos, helyesírási váltás, gyakori rendhagyó | 8–9. |
| Pretérito imperfecto | mind | szabályos, ser, ir, ver | 10. |
| ir a + főnévi igenév | mind | szabályos szerkezet | 6. |
| estar + gerundio | mind | szabályos, leyendo, durmiendo, pidiendo | 10. |
| Imperativo, állító | tú, usted, ustedes | szabályos, hét rendhagyó tú alak, hét rendhagyó usted és ustedes alak | 14. |
| Condicional | – | nem ragozzuk; csak a me gustaría fordulat, a nyelvtani modulban (D2) | 13. |

- A motor tiszta számítás: ige, igeidő és személy alapján adja az alakot és a magyarázatát. A személyek kódja 1s, 2s, 3s, 1p, 2p, 3p.
- **A vosotros (2p) minden alakját ismeri,** a táblázatban halványan látszik, kérdésként csak külön kapcsolóval jön.
- Alapból a már tanult igékkel és igeidőkkel kérdez, ha kevés van, a lecke igéivel egészíti ki.
- Az ige adata: minta, tőhangváltás, rendhagyó alakok, participium, gerundium. Ami szabályból jön, azt nem írjuk le külön.
- Rossz válasznál megmondja a szabályt, és ha a beírt alak létezik, azt is, hogy mi az: „A habló múlt idő: ő beszélt.”

## 8. Adatmodell

### Tartalom

Az `es-src/` forrásaiból egy építő szkript készíti az `es/` mappa fájljait, mint most az olvasmányoknál. Az app csak az utóbbit tölti.

| Fájl | Tartalom |
|---|---|
| `es/words.json` | 1 044 szókártya |
| `es/verbs.json` | az igék ragozási adatai |
| `es/grammar.json` | 79 nyelvtani elem magyarázata |
| `es/lessons/es001.json` … `es096.json` | egy lecke szövegei és feladatai |
| `es/checks/e01.json` … `e16.json` | heti ellenőrzők, mérföldkövek, A2 felmérő |
| `js/spanish/index.js` | a szavak, igék, nyelvtani elemek és leckék száma, címe és kivonata; ez kerül az előtöltött fájlok közé |

**Egy szókártya:**

| Mező | Példa | Megjegyzés |
|---|---|---|
| `id` | `es_habitacion` | kézzel adott, állandó; szövegjavításnál sem változik, így a haladás megmarad |
| `en` | `la habitación` | a kérdezett szó; a közös modulok ezt a mezőnevet várják |
| `base` | `habitación` | névelő nélkül: kereséshez, rendezéshez, ellenőrzéshez |
| `hu` | `szoba` | vesszővel több jelentés |
| `pos`, `g`, `pl` | `n`, `f`, `las habitaciones` | szófaj, nem, többes szám |
| `ipa` | `/a.bi.taˈθjon/` | spanyolországi minta |
| `ex` | `{ es, hu }` | példamondat |
| `lesson`, `topic`, `diff` | `20`, `3`, `A1` | lecke, témakör (1–10), szint |
| `fem`, `femHu` | `la médica`; `la señora`, `hölgy, asszony` | nőnemű alak; `femHu`, ha magyarul más szó, ekkor nem jó válasz a kártyára |
| `alt` | `[{ w: "la computadora", where: "Latin-Amerika" }]` | elfogadott változatok |
| `verb`, `irregular`, `forms`, `rection` | `ar`, `true`, `["hablo", …]`, `trabajar en + hely` | igénél: ragozási minta, rendhagyó-e, a hat jelen idejű alak, vonzat |
| `note` | `Egészen ebédig, nem csak kora reggel.` | használati megjegyzés; kifejezésnél és határozószónál kötelező |
| `review` | `unreviewed` | lektori állapot |

Az ékezetes betűk egy jelként (NFC) szerepelnek, az építő ezt ellenőrzi. Más alakban ugyanaz a szó két különböző azonosítót és hibás
összehasonlítást adna.

### Haladás

Minden az `appData.spanish` alatt él. A szavak állapota (`stats`, benne az FSRS-kártya) ugyanaz a szerkezet, mint a többi módban.

| Hely a `globalStats`-ban | Tartalom | Összefésülés két eszköz között |
|---|---|---|
| `path.steps[id]` | `{ best, done, t }` leckénként | a jobb eredmény, a kész marad, a korábbi nap |
| `conj`, `grammar`, `tasks` | `{ items: { kulcs: { c, w, s, t } }, totals }` | a mostani, ezt az alakot ismerő szabály |
| `reading`, `listening` | utolsó hely, legjobb eredmény | mint az Olvasmányoknál |
| `checks[id]` | részeredmények, kísérletek száma, legjobb | a jobb összeredmény |
| `output[id]` | hányszor készült el, utolsó önértékelés | az utolsó |
| `studyDays`, `daily`, `dailyGoal`, `restoredDays` | mint a többi módban | a mostani szabály |

Az írásbeli válasz szövege és a hangfelvétel nem kerül a felhőbe. A szöveg az eszközön marad, a felvétel a képernyő elhagyásakor törlődik.

## 9. Tárolás és szinkron: döntési jegyzék

**Státusz:** elfogadva (C lehetőség), 2026-12-24, a felhasználó döntése (D1).

**Helyzet.** A négy mostani mód egy helyi kulcscsoportban és egy felhőjegyzékben él. A telepített app magától frissül, de nem minden
eszközön egyszerre, ezért hetekig lehet régi és új verzió ugyanannál a tanulónál. A régi verzió csak azt írja vissza, amit ismer.

| Lehetőség | Előny | Hátrány |
|---|---|---|
| A. Ötödik mód a közös kulcsokban és jegyzékben | a legkevesebb módosítás | **régi eszköz mellett elvész a spanyol haladás** (20-ból 20, mérve) |
| B. Külön alkalmazásrész, saját motorokkal | teljes elkülönítés | a gyakorló, ismétlő, statisztika megkettőződik, minden javítást kétszer kell megírni |
| **C. Közös modell a memóriában, külön adatkör a mentésben** | 0 veszteség, 0 fölösleges írás (mérve); a motorok közösek | a tároló kódját egyszer paraméterezni kell; a kijelentkezés, átvétel, mentés két csoporttal számol |

**Döntés: C.**

```text
              memória                    készülék (fiókonként)             felhő: users/{uid}/data/
  english ┐
  japanese├─ közös motorok ── lexi_words, lexi_stats, …       ── v2_manifest + v2_{mód}_…     (változatlan)
  kanji   │
  radicals┘
  spanish ─── közös motorok ── lexi_es_words, lexi_es_stats, … ── v2_es_manifest + v2_spanish_…  (új)
```

| Csoport | Helyi kulcsok | Felhő |
|---|---|---|
| Közös (ma) | `lexi_words`, `lexi_stats`, `lexi_playlists`, `lexi_rev`, `lexi_shared`, `lexi_unsaved:…`, `lexi_cloudsync_base`, `lexi_cloudsync_meta` | `v2_manifest`, módonként egy `meta` és nyolc szórész |
| Spanyol (új) | ugyanezek `lexi_es_` kezdettel, és `lexi_es_settings` | `v2_es_manifest`, `v2_spanish_meta`, `v2_spanish_w0`–`w7` |

- **Szabályok:** a két csoport külön ment, külön fésül, külön jelez hibát. Spanyol mentés nem írja a japán dokumentumokat, és fordítva.
- **Fiókok:** a spanyol kulcsok ugyanúgy fiókonként különülnek el. Bekerülnek a fiókváltásba, a vendéghaladás átvételébe és a fiók
  törlésébe. Két felhasználó haladása itt sem keveredhet.
- **Fölösleges forgalom nincs:** a spanyol jegyzéket csak az az eszköz figyeli, ahol van spanyol haladás vagy a felhőben már létezik.
  Amíg a nyelv rejtett, és az eszközön nincs spanyol haladás, az app a spanyol jegyzéket meg sem nézi.
- **Ismeretlen szó megmarad:** ha egy lemaradt verzió olyan beépített spanyol szó haladását kapja, amelyet még nem ismer, megőrzi és
  vissza is tölti. Enélkül a tananyag bővülésekor minden régebbi verziójú eszköz törölné a felhőből az új szavak haladását.
- **Mentésfájl:** a formátum neve marad, a spanyol a többi mód mellé kerül. Régi app a spanyolt kihagyja, a többit visszatölti. A
  visszatöltés előtt az új app kiírja, melyik nyelv van a fájlban. Amelyik nyelv nincs benne, azé változatlan marad. A `recover.html`
  ugyanígy működik.
- **Firestore-szabály:** nem változik.
- **Visszaállás:** ha az új verziót vissza kell vonni, a régi app a spanyol adatokat nem látja és nem törli. Újabb frissítés után megvannak.

**Következmény.** Könnyebb lesz: további nyelv ugyanígy, saját adatkörrel. Nehezebb: minden tárolást érintő módosítást két csoporttal
kell tesztelni. Később érdemes megnézni: ha már nincs használatban a spanyolt nem ismerő verzió, a két csoport egyesíthető, de nem muszáj.

## 10. Ismétlés, napi penzum, konzisztencia

- **FSRS:** a képletek és a kártyák ütemezése változatlan. Egyetlen beállítás lesz módonkénti: a naponta készülő fordított kártyák
  száma, spanyolul 8 (D6), a többi módban marad 5.
- **Napi penzum:** alapból 12 új szó, a leckék sorrendjében; állítható, mint a többi módban.
- **Az új szavak nem előzik meg az utat:** csak addig a leckéig jönnek, ahol a tanuló tart. Ezért az ellenőrző napján magától nincs új
  szó, az elmaradt adag viszont pótolható. Ha elfogytak: „A mostani leckéig minden szót elkezdtél.”, mellette a következő lecke gombja.
- **A 16. héten** nincs új szó: „Ezen a héten ismétlés van, új szó nem jön.”
- **Konzisztencia:** a spanyol nap a spanyol tanulásból számít. A visszaállítás szabálya a mostani: csak a kihagyott napot követő napon,
  egy induló darabbal. Új darabot egy-egy heti ellenőrző első sikeres teljesítése ad.
- **Napi feladatok:** a meglévő általános feladatok spanyolul is működnek; a kandzsihoz és kanához kötöttek helyett „Folytasd a
  tanulási utat” és „Javítsd ki a hét hibáit”.

## 11. Hang, beszéd, írás

### Hang

| Szempont | Online hang (most is ez van) | Saját hanganyag |
|---|---|---|
| Költség, előkészítés | nincs | hangforrás és felhasználási engedély kell |
| Offline | csak ha a készüléken van spanyol hang | igen, a letöltött leckéknél |
| Párbeszéd | egy hang mondja mindkét szereplőt, a név látszik | két hang lehet |
| Méret | 0 | kb. 40–50 MB: kb. két és fél óra hang (becslés) |
| Kockázat | nem hivatalos szolgáltatás, bármikor megszűnhet | nagyobb tárhely, külön gyorsítótár |

- Indulás: online hang, **`es-ES`** kóddal. A rövid `es` amerikai kiejtést ad, ez ellentmondana az IPA-nak.
  Méréssel is igazolva (2026-12-24): `es` kóddal a casa és a caza sziszegője 0,2 dB-re azonos, `es-ES` kóddal a cocer és a coser közt
  19 dB a különbség, vagyis a c/z külön hang.
- Tartaléknak a készülék hangja is csak `es-ES` lehet. Ha csak mexikói vagy amerikai van, az app inkább nem szól, és kiírja, hogy a
  kiejtés most nem érhető el: a hang ne mondjon mást, mint amit az IPA jelöl.
- A hallásfeladatok szövege mondatokra bontva készül, mondatonként legfeljebb 180 jellel. Így később saját hanganyagra cserélhető.
- Ha nem szól semmi, a feladat nem számít hibának: „A hang most nem érhető el. A feladat később is megcsinálható.”
- A szöveg csak válasz után jelenik meg. Lassú lejátszás van, az első hallgatás rendes tempójú.

### Beszéd

1. A feladat és három támpont látszik, a mintaszöveg nem.
2. A tanuló felveszi magát, legfeljebb két percben, visszahallgatja, és újra is próbálhatja.
3. Utána nyílik meg a minta: szöveg és hang.
4. Önértékelés négy kérdésre: érthető volt; minden pontra válaszoltam; a hét nyelvtanát használtam; nem akadtam el sokszor.

Ha nincs mikrofon vagy a tanuló nem engedélyezi, a feladat felvétel nélkül is elvégezhető. A felvételt kezdőképernyős iPhone-appban is ki
kell próbálni: ez a 6. fázis első lépése.

### Írás

Szövegmező szószámlálóval. Az app gépiesen csak azt nézi, ami biztos: a szavak száma, a kért pontok kipipálása, és hogy szerepel-e a kért
igeidő (a ragozó felismeri az alakokat). A helyességet nem minősíti. Beküldés után megnyílik a minta, és ugyanaz a négykérdéses önértékelés.

## 12. Heti ellenőrzők és az A2 felmérő

Az összetétel és az időbeosztás a tanterv 6. pontjában van. Működés:

- Az ellenőrző bármikor elindítható; ha a hét leckéi nincsenek kész, figyelmeztet, de enged.
- Segítség és azonnali visszajelzés nincs, a javítás a végén jön, feladatonként magyarázattal.
- Az eredmény részenként látszik, és megmondja, melyik leckét érdemes újranézni.
- Az ellenőrző csak mér: a szavak állapotát nem módosítja. Ugyanez a lecke-zárás mostani szabálya.
- A mérföldkő és a felmérő félbehagyható és folytatható, részenként saját idővel.

**A2 felmérő:** a tanterv 4. pontjában felsorolt B1-es elemekre pontot érő kérdés nem épülhet. Olvasás és írás egy csoport, hallás és
beszéd a másik, csoportonként 50 pont, a határ 30. Az írás és a beszéd pontja önértékelés, ezért a végeredmény így szól: „Olvasás
21/25, hallás 18/25. Írás és beszéd: a saját értékelésed szerint 17/25 és 16/25. Ez az app felmérése, nem hivatalos szint.”

## 13. Offline és méret

- Állapot: a szavakra ez a 2., a nyelvtanra és a feladatokra a 3. fázisban elkészült; a leckék többi részére a 4. fázisban jön.
- Az `es/` fájlok a leckék mostani módján töltődnek: első használatkor, tartalom szerinti kivonattal, a verzióváltást túlélő
  gyorsítótárba. Az előtöltött fájlok közé csak az új kód és az index kerül, a tananyag nem, így a japán tanuló nem tölti le.
- Beállítás: „Spanyol leckék letöltése offline használatra”, a méret kiírásával. A 96 lecke tömörítve kb. 1,3 MB.
- A megnyitott hét leckéi maguktól letöltődnek.

## 14. Statisztika

| Rész | Tartalom |
|---|---|
| Haladás | kész leckék a 96-ból, hét, mérföldkövek; nem ígér dátumot, csak az eddigi tempó szerinti várható véget |
| Szókincs | megtanult szavak az 1 044-ből; külön, hányat idézett fel magyarról spanyolra |
| Nyelvtan és ragozás | begyakorolt elemek, a leggyengébb három, „Gyakorlás ezekkel” |
| Készségek | olvasás, hallás, írás, beszéd; a két utóbbi mellett ott áll, hogy önértékelés |
| Napi munka | a meglévő hőtérkép, pontosság, fókuszált idő, spanyol adattal |

A JLPT-kártya spanyolul nem látszik. A szintek A1 és A2.

## 15. Tartalmi minőségi kapu

A tartalom hetenkénti adagokban készül (6 lecke, 72 szó, 60 feladat, egy ellenőrző). Egy adag akkor kerül be, ha:

1. **Gépi ellenőrzés:** minden mondat csak tanult nyelvtani elemet és ismert vagy magyarázott szót használ; „kiegészítő” elemre nem
   kérdez feladat vagy ellenőrző; az A2 felmérő kérdései nem igényelnek a leltárban B1-es elemet; minden feladatnak van magyarázata; a
   ragozott alakok egyeznek a motoréval; nincs ismétlődő azonosító; a névelő, a nem és a többes szám összeillik.
2. **Kézi átnézés:** minden feladatot kulcs nélkül is megoldunk; van-e több jó válasz; nem árulja-e el a hossza vagy a helye.
3. **Források:** rendhagyó alak, IPA és regionális változat két független forrásból.
4. **Jegyzőkönyv:** adagonként egy átnézési dokumentum a nyitott kérdésekkel, mint az N3 és az Olvasmányok munkájánál.
5. **Jelölés:** a tartalom az appban „Lektorálatlan”, amíg anyanyelvi lektor nem látta.

## 16. Tesztelés

| Terület | Teszt |
|---|---|
| Átalakítás (1a) | a teljes meglévő tesztkészlet módosítás nélkül sikeres; a mentett és a felhőbe írt adat bájtra ugyanaz |
| Vegyes verziók | a négy tárolási kísérlet állandó tesztként, a kiadott verzió kliensével is; **kész** (`tests/mixed-version.test.js`) |
| Fiókok | két fiók és vendég, spanyol haladással: váltás, átvétel, törlés; semmi nem keveredik; **kész** (`ONLY=spanish npm run check:browser`) |
| Összefésülés | két eszköz offline halad ugyanabban a leckében, ellenőrzőben, szóban |
| Ragozó | minden ige minden alakja egy kézzel átnézett listával szemben |
| Válaszellenőrzés | a 7. pont táblázatának minden sora, legalább öt példával |
| Tanterv | a tanterv 10. pontjának ellenőrzései a valódi leckefájlokon |
| Böngésző | egy hét végigjátszása telefon- és asztali méretben, világos és sötét témában |
| Offline | letöltött lecke, félbehagyott kör, későbbi szinkron |
| Biztonság | a tartalom és a mentésfájl kártékony mezőkkel; új tiltólista nélkül, a mostani szabályokkal |
| Valódi készülék | iPhone és Android: spanyol hang, felvétel, billentyűzet; ezt a felhasználó végzi |

## 17. Fázisok

A felhasználó nyolc fázisa marad. Két kiegészítés: az első fázis két részre bomlik, és a tömeges tartalomírás előtt egy teljes **próbahét**
készül. Ezen derül ki a lecke formájának és a tempónak a hibája, amikor még hat leckét kell javítani, nem kilencvenhatot.

| Fázis | Tartalom | Kész, ha |
|---|---|---|
| 0. Audit és specifikáció | ez a három dokumentum | **kész:** a felhasználó jóváhagyta, a D1–D7 eldőlt (2026-12-24) |
| 1a. Átalakítás | egyetlen módlista; a tároló paraméterezése; az „ami nem angol, az japán” elágazások rendezése | nincs látható változás, minden meglévő teszt sikeres; **elkészült**, az eredménye lent |
| 1b. Nyelvi alap | spanyol adatkör, rejtett nyelvválasztó, mentés, szinkron, fiókok | a vegyes verziójú és a fióktesztek sikeresek; **elkészült**, az eredménye lent |
| 2. Szókincs és ismétlés | az első két hét 144 szava, válaszellenőrzés, fordított kártya, hang | a napi adag, a gyakorlás és az ismétlés végigmegy két eszközön; **elkészült**, az eredménye lent |
| 3. Nyelvtan és ragozó | ragozómotor, nyelvtani modul, mondatépítés, hiányos mondatok | minden alak egyezik az átnézett listával; **folyamatban**, a részei lent |
| 4a. Próbahét | az 1. hét hat leckéje és ellenőrzője teljes formában, az úttal | a felhasználó végigtanulta, és a formát elfogadta |
| 4b. Tananyag | a többi hét, adagonként | minden adag átment a 15. pont kapuján |
| 5. Olvasás és hallás | a két modul, előtte döntés a hangról (D3) | a 4. és 5. napi leckék feladatai a modulban is működnek |
| 6. Beszéd és írás | készülékpróba, felvétel, minta, önértékelés | iPhone-on és Androidon is működik |
| 7. Zárás | mérföldkövek, A2 felmérő, teljes regresszió, valódi kétfiókos próba | a CI sikeres, a jegyzőkönyv kész; a kiadás külön döntés |

### Az 1a fázis határai

A felhasználó 2026-12-24-én ezt hagyta jóvá. Minden más fázis külön engedélyt kér.

| Benne van | Nincs benne |
|---|---|
| egyetlen központi nyelvi és módregiszter | látható spanyol nyelv |
| a tároló és a felhőszinkron paraméterezése | spanyol haladás vagy tényleges spanyol adatcsoport |
| az angol és japán feltételezések helyett kimondott elágazások | új Firebase-dokumentum, adatmigráció, Firestore-szabály |
| ismeretlen nyelv ne számítson magától japánnak | az FSRS, a válaszellenőrzés vagy a kiejtés változása |
| a mentett és a felhőadatok formája változatlan | japán vagy angol tananyag, felhasználói haladás |

### Az 1a eredménye

- **Egyetlen leírás:** `js/core/modes.js` (nyelvek, módok, adatcsoportok). A korábbi hat külön módlista megszűnt.
- **A tároló és a felhő adatcsoportot kap:** `createLocalStore(group)`, `createCloudStore({ group })`. Ma egy csoport van, a régi nevekkel.
- **Az „ami nem angol, az japán” elágazások helyett** az adott nyelv leírása vagy ága dönt; a hiányzó ág hiba, az ismeretlen mód nem vált át
  sehova.
- **Ellenőrzés:** a mentett és a felhőbe írt teljes tartalom bájtra ugyanaz, mint előtte; a felület hat módban, összesen több mint
  1 400 lépésben, HTML-re, feliratokra és hangkérésekre is azonos. Ezt teszt-felhővel mértük, valódi Google-fiókkal nem.

Spanyol sehol nem szerepelt benne. Ezek kértek vagy kérnek spanyol ágat, döntést:

| Hely | Mi kell | Állapot |
|---|---|---|
| `js/core/modes.js` | a spanyol nyelv, a módja és a saját adatcsoportja | kész (1b) |
| `firebase-sync.js` | a második csoport saját köre | kész (1b) |
| `js/core/storage.js` | mentés és betöltés csoportonként | kész (1b); a tananyag igény szerinti letöltése kész (2.) |
| `js/core/backup.js`, `recover.html` | a mentésfájl és a visszaállító lap a spanyol csoporttal | kész (1b) |
| `js/core/state.js` `diffOrder` | az A1 és az A2 helye a sorrendben | kész (1b) |
| `js/library/dock.js`, `js/habit/goal.js` | irányfeliratok, alap napi cél (12 szó), gyakorlástípusok | kész (1b, 2.) |
| `js/practice/engine.js`, `js/habit/review.js` | spanyol válaszellenőrzés (7. pont), ékezetgombok | kész (2.) |
| `js/ui/screens.js` | a Modulok lap a japáné; spanyolnál nincs ilyen menüpont | a leckékkel, a 3. fázistól |

Az átalakítás közben talált régi hiba azóta javítva, külön commitban: Kana és Olvasmányok területen a Profil „Új szó hozzáadása” és
importáló gombja sikert írt ki, de a szó nem mentődött, mert ezeknek a területeknek nincs saját szótáruk. Most az app megmondja, hova kell
váltani. A kiadott verzióban a hiba még benne van.

### Az 1b fázis határai

A felhasználó 2026-12-24-én az 1a elkészülte után hagyta jóvá: a kód megkapja a spanyol nyelvet és a saját, elkülönített adatcsoportját.

| Benne van | Nincs benne |
|---|---|
| spanyol nyelv és mód a regiszterben, a tanulók elől rejtve | spanyol szó, lecke, nyelvtan, hang |
| saját helyi kulcsok, saját felhőjegyzék, saját szinkronkör | válaszellenőrzés, fordított kártya, gyakorlómodulok |
| fiókváltás, vendéghaladás átvétele, mentésfájl, `recover.html` | saját szó felvétele és importálása spanyolul |
| külön konzisztencia, visszaállítás és napi feladatok (D5) | az FSRS képletei, a japán és angol tananyag és haladás |
| üres spanyol Kezdőlap, Gyakorlás, Statisztika, Profil | Firestore-szabály, adatmigráció, merge, kiadás |

### Az 1b eredménye

- **Rejtve:** a tanuló a spanyolból semmit sem lát, nem készül spanyol kulcs, dokumentum vagy mező a mentésfájlban. Az app címe
  után írt `?spanyol=be` az adott eszközön megmutatja, a `?spanyol=ki` elrejti; a kapcsoló a készüléken megmarad, a címből eltűnik.
- **Külön adatkör:** spanyol mentésnél a japán és angol kulcsok és felhődokumentumok betűre változatlanok, és fordítva. Az üres spanyolnak nincs
  haladás-kulcsa és felhődokumentuma, akkor sem, ha a nyelv meg van nyitva.
- **Két szinkronkör:** egyik csoport hibája nem állítja meg a másikat. A fejléc jelzője a rosszabb állapotot mutatja.
- **Rejtve sem vész el:** ha egy eszközön már van spanyol haladás, és a kapcsolót kikapcsolják, a haladás a háttérben tovább mentődik,
  szinkronizál és bekerül a mentésfájlba.
- **Vegyes verziók:** a négy tárolási kísérlet állandó teszt, a kiadott verzió változatlan felhőkódjával. Közös jegyzékkel 20-ból 20 veszteség,
  külön jegyzékkel 20-ból 0; a külön helyi kulcsokhoz 20 régi mentés sem nyúl. Egyszeri próbán a teljes kiadott app is futott ugyanazzal a
  teszt-felhővel és ugyanazon az eszközön: 10 felváltott mentésből 0 veszteség, a visszaállás és az új mentésfájl is rendben.
- **Fiókok:** valódi böngészőben, teszt-felhővel: két fiók és vendég, igen és nem válasz, félbeszakadt átvétel három ponton, második eszköz,
  offline tanulás, visszaállító lap. Valódi Google-fiókkal nem próbáltuk; ez kiadás előtti feladat.
- **Visszatöltés:** ha a mentésben vagy az eszközön van spanyol haladás, az app előbb kiírja, mely nyelveket cseréli le, és rákérdez.
  A többi esetben a visszatöltés a régi, kérdés nélküli.

### A 2. fázis határai

A felhasználó 2026-12-24-én az 1b elkészülte után hagyta jóvá. A spanyol az egész fázis alatt rejtve marad, és egyetlen része sem kerül a
`main` ágba vagy éles kiadásba; a spanyol kiadásához külön engedély kell.

| Benne van | Nincs benne |
|---|---|
| az első két hét 144 szava (1–12. lecke szókincse) | a leckék szövege, párbeszéde, nyelvtana, heti ellenőrzője |
| spanyol válaszellenőrzés, hibajelzésekkel | igeragozó, nyelvtani gyakorló, mondatépítés |
| magyar → spanyol fordított kártya, naponta legfeljebb 8 új | saját szó felvétele és importálása spanyolul |
| spanyolországi (`es-ES`) online hang | saját hanganyag, beszédmodul |
| a meglévő gyakorlótípusok és az ismétlés spanyol szavakkal | az FSRS képletei, a japán és angol adatok és haladás |

A fázis öt részben készül, mindegyik után teljes tesztelés és leírásfrissítés:

| Rész | Tartalom | Állapot |
|---|---|---|
| 1 | válaszellenőrzés és `es-ES` hang, szavak és felület nélkül | **kész** |
| 2 | a 144 szó, az építője és a gépi ellenőrzője, [átnézési jegyzőkönyv](SPANYOL-ATNEZES-SZAVAK.md) | **kész** |
| 3 | a szavak az appban: letöltés, offline, lista, napi adag, gyakorlás, ismétlés | **kész** |
| 4 | fordított kártyák | **kész** |
| 5 | végigjátszás két eszközön, mobil és asztali próba, teljes regresszió | **kész** |

Az 1. rész tiszta logika volt (`checkSpanish`, `spanishVerdict`), a 3. rész kötötte a képernyőkhöz. A japán és az angol válaszellenőrzés
kódja nem változott, a japán és az angol kiejtés kérése betűre a régi.

**A 3. rész eredménye** (a spanyol továbbra is rejtett):

- **Letöltés:** a tananyagot csak a spanyol terület első megnyitása tölti le, utána kapcsolat nélkül is megvan. Aki nem nyitja meg, annál nem
  indul letöltés. Sikertelen letöltésnél üzenet és Újra gomb látszik, a kapcsolat visszatérésekor magától újrapróbálja.
- **Tanulás:** napi adag a leckék sorrendjében (alapból 12 új szó), szólista kereséssel (ékezet nélkül is talál), szűrőkkel; Klasszikus, Gépelős,
  3D kártya és Hallás gyakorlás két irányban; ismétlés mind a négy módban. A megtanulás és az ismétlés szabályai a japánéval azonosak.
- **Beírt válasz:** a mező fölött hét gomb (á é í ó ú ü ñ), legalább 44 px, a billentyűzet közben nyitva marad. A válasz után az app kiírja az
  eltérést: ékezet, névelő, regionális alak, ragozott alak, másik szó. Az automatikus nagybetű és javítás ki van kapcsolva.
- **Kártya és szólap:** IPA, nőnemű alak, többes szám, példamondat; a szólapon a használat, a hat jelen idejű alak és a regionális változat is.
- **Mondatos gyakorlótípusok** (Mondatok, Mondatrakó) nincsenek: a 3. fázis nyelvtani részével jönnek.
- **Szinkron:** a felhőbe csak a szó azonosítója, haladása és jelölései mennek, a szövege nem.

**A 4. rész eredménye:** a megtanult, legalább 7 napos közű szó magyar → spanyol kártyát is kap, saját ütemezéssel, legkorábban másnapra.
Naponta legfeljebb 8 új készül (D6), a legstabilabb szavakkal kezdve. A keret két eszközön együtt is 8: ha a szinkron előtt mindkettő
kiosztotta a maga adagját, a ráadás lekerül, és másnap újra sorra kerülhet. Japánul és angolul a napi 5 és a működés a régi. A 144 szó közt
két magyar kérdés közel áll egymáshoz (barát: el amigo, el novio); ezt a jelentés zárójeles megjegyzése és a hibajelzés választja szét.

**Az 5. rész eredménye:** öt nap valódi böngészőben, valódi kattintásokkal, egy 360 px-es sötét és egy 1280 px-es világos eszközön, közös
teszt-felhővel: napi adag (12 szó), gyakorlás, három megtanult szó, ismétlés, fordított kártya. A végén a két eszköz szavai, napjai és számlálói
megegyeznek, a japán és az angol helyi tár és felhődokumentumok betűre a régiek. A próba állandó (`tools/browser-check.mjs`, `spanish` szekció).
Valódi Google-fiókkal a spanyol szinkront nem próbáltuk: ez a kiadása előtti feladat.

### A 3. fázis határai

A felhasználó 2026-12-24-én a 2. fázis elkészülte után hagyta jóvá. A spanyol továbbra is rejtett; egyetlen része sem kerül a `main` ágba
vagy éles kiadásba, a kiadásához külön engedély kell.

| Benne van | Nincs benne |
|---|---|
| ragozómotor a tanterv összes igeidejével, kézzel átnézett alaklistával | a condicional ragozása (D2) |
| az 1–12. lecke 12 nyelvtani elemének magyarázata | a 3–16. hét nyelvtana: a 4b. fázis hetenkénti adagjaival jön |
| négy gyakorlómodul: Igeragozás, Nyelvtani szerkezetek, Mondatépítés, Hiányos mondatok | az út, a lecke képernyője, a leckénkénti tíz feladat összeállítása, a szövegek és a heti ellenőrző (4a.) |
| a feladatok hibajelzéssel, haladással, folytatható körrel, a spanyol saját adatcsoportjában | olvasás, hallásértés, beszéd és írás (5. és 6. fázis) |
| Modulok menü és nyelvtani statisztika spanyolul | a japán és angol működés, tananyag, FSRS, haladás |

| Rész | Tartalom | Állapot |
|---|---|---|
| 1 | ragozómotor, átnézett alaklista, pontos válaszellenőrzés, [átnézési jegyzőkönyv](SPANYOL-ATNEZES-NYELVTAN.md) | **kész** |
| 2 | nyelvtani magyarázatok és feladatok az 1–12. leckéhez, építővel és gépi ellenőrzővel | **kész** |
| 3 | a négy modul az appban: képernyők, haladás, folytatás, mentés, szinkron | **kész** |
| 4 | statisztika, végigjátszás két eszközön, mobil és asztali próba, teljes regresszió | **kész** |

**Az 1. rész** tiszta számítás, képernyő nélkül (`js/spanish/conjugate.js`, `js/spanish/check.js`): 61 ige, hét igeidő, minden alakhoz
magyarázat. A szókártyák hat jelen idejű alakját is a motorhoz mérjük. Az `es/verbs.json` csak a már szókártyával bíró igéket tartalmazza,
most hetet.

**A 2. rész** a tanterv 1–12. leckéjének 12 nyelvtani eleme (szabály magyarul, táblázat, példák, tipikus hiba) és 139 feladat öt típusban:
jelentés, választás, kiegészítés, mondatépítés, hibajavítás. Minden feladatnak állandó azonosítója és magyarázata van. A
`node tools/build-es.mjs` a hibás forrásból nem épít: ellenőrzi, hogy csak tanult szó és nyelvtan szerepel, a jó mondatok egyeztetése
hibátlan, és a jó válasz nem ismerhető fel a formájáról. A hibajavító lista nem külön tár: a `tasks.items` rontott, két egymás utáni jó
válaszig benne maradó feladataiból áll össze.

**A 3. rész** a Modulok menü spanyolul (`js/spanish/modules.js`, `practice.js`, `tasks.js`, `progress.js`, `lessons.js`):

- **Négy modul:** Nyelvtani szerkezetek (a 12 magyarázat, jelentés és választás), Mondatépítés, Hiányos mondatok (kiegészítés és hibajavítás),
  Igeragozás. Ötödiknek a **Hibáim**, amíg van benne feladat.
- **Beállítás:** miből (elkezdett leckék, egy hét, mind), nyelvtani elem, 10, 15 vagy 20 kérdés, gépelés vagy választás. Elkezdett az a lecke,
  amelyikből már van tanult szó; az első mindig az. Az Igeragozás a **vosotros** alakokat csak külön kapcsolóval kérdezi.
- **Sorrend:** előbb a legutóbb rontott, aztán az új, végül a régebben látott kérdések.
- **Hibajelzés:** ha a beírt szó egy másik létező alak vagy szó, a visszajelzés megnevezi („Ez egy másik alak: eres (ser, jelen idő, tú).”);
  a mondatépítésnél kiírja, mi maradt ki, mi a fölösleges, vagy hogy csak a sorrend rossz. A hiányzó ékezet itt is jelzéssel jó, kivéve,
  ha így másik szó lesz belőle; a mondatépítésnél a rossz csempe mindig hiba.
- **Eltérés a 6. ponttól:** a „hét hibái” helyett egy folyamatos lista van, mert az út és a napi blokkok csak a 4a. fázisban jönnek.
- A nyelvtan a szavak után, a háttérben töltődik le (15 fájl a szavakkal együtt); utána kapcsolat nélkül is működik.

**A 4. rész** a Statisztika „Nyelvtan és ragozás” kártyája spanyolul (`js/spanish/stats.js`): a begyakorolt szerkezetek és alakok, a pontosság
feladattípusonként és igeidőnként, a leggyengébb három szerkezet és alak, belőlük „Gyakorlás ezekkel” kör, amely a Statisztikába tér vissza.
A leggyengébbek közt nincs olyan, amely azóta begyakorolt lett.

A két eszközös próba talált egy hibát, amely az 1b fázis óta megvolt: ha a fiók mindkét eszközön már a frissítés előtt be volt jelentkezve,
és mindkettőn elkezdték a spanyolt, mielőtt az egyik a másikét látta volna, az első szinkron az azonos szavak és napok számaiból a nagyobbat
tartotta meg, nem az összegüket. Javítva, csak a spanyol adatcsoportra; a japán és az angol szabálya változatlan.

Minden fázis a `claude/exciting-hawking-7acai1` ágon, kisebb, önmagukban működő commitokban halad. Merge és kiadás csak külön jóváhagyással.

## 18. Mit néznénk meg újra később

- A napi 12 szó és a 25 perc: az első két hét valódi adatai alapján.
- A 60%-os küszöb: ha a mérföldkövek rendre gyengébbek, mint a leckék, a leckéknél magasabb kell.
- A 12 hetes változat: csak a 16 hetes lezárása után.
- A fordított kártya kiosztása két eszközön: a 2. fázisban talált hiba (egy több napja álló eszköz megnyitása egy már értékelt kártyát elölről
  indíthatott) 2026-12-24-én mindhárom nyelvre javítva: [HB-01](hibajegyek/HB-01-forditott-kartya-ket-eszkozon.md). Ami maradt: ha a szinkron előtt
  ugyanazokat a szavakat osztja ki a második eszköz is, aznap nem jön további új fordított kártya, csak a korábban kiosztottak vannak sorban.
- Más hangforrás: ha az online hang megbízhatatlan vagy megszűnik, a D3 előrébb kerül.
