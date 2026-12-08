<p align="center">
  <a href="https://nokedli25ttv.github.io/LexiLearn/">
    <img src="docs/readme/banner.svg" width="100%" alt="LexiLearn: nyugodt, napi szótanulás a JLPT N3 felé. Egy írásgyakorló négyzetben a 学 (tanulás) kandzsi vonásonként megrajzolódik.">
  </a>
</p>

<p align="center">
  <a href="https://nokedli25ttv.github.io/LexiLearn/"><img alt="Élő verzió" src="https://img.shields.io/badge/%C3%89l%C5%91%20verzi%C3%B3-megnyit%C3%A1s-f57e4d?style=for-the-badge&labelColor=22110b"></a>
  <img alt="Verzió 13.161" src="https://img.shields.io/badge/verzi%C3%B3-13.161-2d6a4f?style=for-the-badge&labelColor=171c1a">
  <img alt="JLPT N5-től N3-ig" src="https://img.shields.io/badge/JLPT-N5%20%E2%86%92%20N3-e76f51?style=for-the-badge&labelColor=171c1a">
  <img alt="PWA, offline is" src="https://img.shields.io/badge/PWA-offline%20is-52b788?style=for-the-badge&logo=pwa&logoColor=white&labelColor=171c1a">
  <br>
  <img alt="Vanilla JS, ES modulok" src="https://img.shields.io/badge/vanilla%20JS-ES%20modulok-de9300?style=for-the-badge&logo=javascript&logoColor=white&labelColor=171c1a">
  <img alt="Firebase felhő szinkron" src="https://img.shields.io/badge/Firebase-felh%C5%91%20szinkron-1a73e8?style=for-the-badge&logo=firebase&logoColor=white&labelColor=171c1a">
  <img alt="Vitest, 387 teszt" src="https://img.shields.io/badge/Vitest-387%20teszt-52b788?style=for-the-badge&logo=vitest&logoColor=white&labelColor=171c1a">
  <img alt="KanjiVG, CC BY-SA 3.0" src="https://img.shields.io/badge/KanjiVG-CC%20BY--SA%203.0-7a837e?style=for-the-badge&labelColor=171c1a">
</p>

<p align="center">
  <b>Szótanuló, ami a napi szokásra épít, nem a hajrára.</b><br>
  Japán a JLPT N3 felé (kana, szókincs, kandzsi vonássorrenddel), mellette angol.<br>
  Telefonra, egy kézre, offline is, több eszköz között szinkronban.
</p>

---

## Így néz ki

<p align="center">
  <img src="docs/readme/igy-nez-ki-1.webp" width="100%" alt="Négy telefon egymás mellett. Kezdőlap: 23 nap konzisztencia, a hét pöttysora, napi penzum 6 / 10 új szó, az aktuális Dekiru lecke haladása és a korall Ismétlés gomb. Új szavak: megfordított kártya, vitamin, példamondattal, alatta Még nem és Tudom. Ismétlés: megfordított kártya, jövő, alatta Újra, Nehéz, Jó és Könnyű a következő időponttal. Gyakorlás világos témában: 15. és 16. lecke, Még nem tanult szűrő, 58 kijelölt szó és az Indítás gomb a lebegő dokkban.">
</p>
<p align="center">
  <img src="docs/readme/igy-nez-ki-2.webp" width="100%" alt="Négy telefon egymás mellett. Vonássorrend: a 度 kandzsi rajzolás közben, az épp készülő vonás zöld, a kész vonások számozva. Írásgyakorlás: a 語 kandzsi bal fele megrajzolva, a következő vonás épp készül, 7 / 14 vonás, alatta Körvonal, Segítség és Elölről. Heti összefoglaló: 7 aktív nap, 69 megtanult szó, 404 válasz, 92% pontosság és 50 perc, mind az előző héthez mérve. Statisztika világos témában: konzisztencia, aktív napok, rögzült szavak, alatta a konzisztencia hőtérkép és a tudás-érettség sávja.">
</p>

<p align="center"><sub>A képek az app <a href="https://nokedli25ttv.github.io/LexiLearn/tools/demo.html">demójából</a> készültek: generált tanulási előzménnyel indul, és semmit nem ment el.</sub></p>

> [!TIP]
> Telefonon nyisd meg az [élő verziót](https://nokedli25ttv.github.io/LexiLearn/), és a böngésző menüjéből add hozzá a kezdőképernyőhöz. Így teljes képernyős appként indul, és internet nélkül is működik.

## Egy nap a LexiLearnnel

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#171c1a', 'primaryTextColor': '#e5ebe8', 'primaryBorderColor': '#2d3531', 'lineColor': '#52b788', 'edgeLabelBackground': '#202724', 'tertiaryColor': '#202724'}}}%%
flowchart LR
  home([Kezdőlap]) --> due{Van esedékes<br>ismétlés?}
  due -- igen --> rev[Ismétlés<br>Újra · Nehéz · Jó · Könnyű]
  due -- nem --> learn[Új szavak<br>a napi penzumig]
  rev --> learn
  learn --> prac[Gyakorlás<br>kvíz, gépelős, mondat, 3D]
  prac --> stats[Statisztika<br>és JLPT haladás]
  classDef ember fill:#f57e4d,stroke:#f57e4d,color:#22110b
  classDef leaf fill:#1d3329,stroke:#52b788,color:#e5ebe8
  class rev ember
  class learn,prac leaf
```

A Kezdőlapon mindig egyetlen korall gomb mutatja a következő lépést: ha van esedékes ismétlés, az jön először, utána az új szavak. A napi limit szándékos: módonként 10 új szó (kandzsiból 5, a Profilban állítható), hogy a tudás rögzüljön, és ne legyen kiégés.

## Minden, ami benne van

### Napi szokás, nem hajrá

- **Konzisztencia:** hány egymást követő napon tanultál, alatta a hét napjai pöttysorban. A kihagyott nap nem büntetés, csak tény.
- **Konzisztencia-visszaállítás** (V13.101): ha egy nap kimarad, a következő napon (24 óráig) a pöttysor alatti sorral visszaállítható; a nap pöttyén visszaforduló nyíl jelzi. Kezdésnek egy visszaállítás jár, újat egy Dekiru-lecke első lezárása ad (90%). A visszaállított nap a konzisztenciába számít, a statisztikába (aktív napok, hőtérkép) nem; egy visszaállítás minden módban pótolja ugyanazt a napot.
- **Napi penzum:** japán módban automatikusan a Dekiru 1. leckétől halad előre, leckénként; ha egy lecke végén kevesebb szó marad a napi célnál, a következő leckéből tölti fel az adagot. A Gyakorlás fül szűrői ezt nem módosítják.
- **Aktuális lecke:** a Kezdőlapon tömör kártyán a lecke, a megtanult szavak és a haladás sávja, valamint a következő napi adag lecke szerinti összetétele.
- **A lecke nehéz szavai egy koppintással:** a Kezdőlap Továbbiak szekciójában (V13.156 előtt a leckekártya alatt), ha a leckében van zászlós, makacs vagy elrontott (még nem sorozatban menő) szó. A Gyakorlás fül beállításaival indul, a kijelölésedhez nem nyúl, és a végén a Kezdőlapra tér vissza.
- **Lecke-zárás (japán):** egy Dekiru-lecke akkor zárható, ha minden szava megtanult; a leckekártya alatt a legelső ilyen leckét felajánlja. A **Lecke-zárások** képernyő (a Gyakorlás fülön és a Statisztika Dekiru-fülén is külön gomb nyitja) könyvenként mutatja a leckéket: lezárva, zárható, vagy hány szó hiányzik még (a hiányzókat innen lehet gyakorolni). A zárás a lecke szavait egyszer kérdezi, vegyesen (jelentés, magyarból választva, gépelve, hallás után; a hallásos kérdések indítás előtt kikapcsolhatók), és csak mér: közben egy szó sem lesz megtanult, és az ismétlések sem változnak. A végén a **Még nem ül** lista azt is megmutatja, melyik kérdésnél bukott el a szó. 90%-tól a lecke lezárt; leckénként látszik a legjobb és a legutóbbi eredmény, a próbálkozások, az előzmények és a legutóbb elrontott szavak.
- **Leckék (japán, V13.148):** a NihonCore tananyaga, 57 lecke: egy előkészítő lecke (az írás és a kiejtés), a Dekiru 1. és 2. könyvének 48 leckéje és 8 kiegészítő lecke (JLPT N5/N4: kötőszavak, mondatvégi partikulák, beszélt nyelvi rövidítések, hogyan és milyen gyakran, közben és éppen, kívánság és tanács, biztos és kizárt, ha úgy adódik), összesen 402 nyelvtani szerkezet. Egy lecke a teljes képernyős, lapozható olvasóban: áttekintés (mire leszel képes, miről szól), párbeszéd (soronként vagy végig meghallgatható, „Csak japánul”: a fordítás koppintásra), a párbeszéd megjegyzései, szerkezetenként a szabály (minta, magyarázat, táblázatok, „Jó tudni”), a példák (felolvasással, „Gyakori hiba”, „Figyelj”) és egy gyors kérdés (válasz nélkül nem lehet továbblépni, a válasz a napi naplóba kerül), végül hasznos kifejezések, szavak a leckéhez (koppintásra felolvasva), kultúra és egy összefoglaló. A romaji egy kapcsolóval jelenik meg (alapból rejtve). Fent töltődő csík és Tartalom (ugrás, előző és következő lecke); a lecke ott folytatódik, ahol abbahagytad. A Gyakorlás fülön egy Dekiru-leckét kiválasztva egy sor nyitja a leckét. A leckék igény szerint töltődnek be, és a Nyelvtan képernyő első megnyitása után a háttérben mind letöltődik, így internet nélkül is olvashatók.
- **A lecke körei (japán, V13.149):** a lecke utolsó lapja, az „Ellenőrizd magad” innen indít köröket. **Ellenőrző kör:** 10 kérdés, 6 a lecke saját kérdéseiből (szabályok, számlálók, mondatok), 4 a példamondatokból (felváltva „Mit jelent ez a mondat?” és „Melyik a japán mondat?”). **Hallás utáni kör:** 10 példamondat felolvasva, mit jelent (a mondat leírva csak kérésre, „Nem szól? Mutasd leírva”). **Olvasás:** a lecke olvasmánya minden kérdés fölött, a fordítás mondatonként az összesítőben. Minden kör más kérdéseket hoz; 60%-tól megvan, az eredmény (legjobb, utolsó) a sor mellett látszik, és szinkronizál. Az összesítő felsorolja, ami nem ment, a fő gomb a „Hibáim újra” (csak a rontott kérdések; nem számít eredménynek), utána a következő kör jön. Minden válasz a napi naplóba kerül. Ugyanitt a lecke „Szerkezetek gyakorlása” (a nyelvtan gyakorlás a lecke szerkezeteivel). Az előkészítő leckénél csak az ellenőrző kör van, a lecke saját kérdéseivel.
- **N3 nyelvtan és a Nyelvtan képernyő** (V13.134): a JLPT N3 szerkezetei, amelyek a Dekiruban nem szerepelnek, témakörönként (idő, változás, ok, feltétel, ellentét, hozzátétel, a わけ család és a részleges tagadás, viszony és cél, érzések, valószínűség, tanács és szándék, mérték, beszélt nyelv és összevont alakok, összetett igék, kötőszók és további gyakori szerkezetek; 17 témakör, 147 szerkezet), magyarázattal, furiganás példákkal és a buktatókkal, ugyanabban az olvasóban. A Gyakorlás fülön japán módban mindig ott a „Nyelvtan” sor; a képernyőn N3 és Leckék fül (V13.148: előkészítő, Dekiru 1, Dekiru 2, kiegészítő leckék), az elolvasott egység mellett zöld pipa és a dátum.
- **Nyelvtan gyakorlás** (V13.141): a szerkezetek a saját példamondataikban. **Jelentés:** a mondatban kiemelt szerkezet mit jelent (négy magyar név közül, ugyanabból a leckéből vagy témakörből). **Kiegészítés:** a mondatban üres hely, alatta a fordítás, melyik szerkezet illik oda. Válasz után a mondat a helyes szerkezettel és a fordítással, hibánál a buktató és egy gomb, ami az olvasót a szerkezetnél nyitja meg. Egy kör a Nyelvtan képernyőről (az elolvasott vagy az összes egységből, a gyengébbek elöl) vagy egy lecke / témakör végéről („Gyakorold”). 3 egymás utáni helyes válasz után a szerkezet begyakorolt; a kör beleszámít a konzisztenciába és a napi naplóba. 443 szerkezet gyakorolható (V13.148: az N3 mind a 147, a leckék 392 szerkezetéből 296; az előkészítő lecke és a mondatba nem illeszthető alapszerkezetek, mint az A は B です vagy az igecsoportok, nem). V13.147: a több részes szerkezetek (pl. ～を ～ます, ～で ～ます, ～から ～まで, ～も ～も) együtt kerülnek elő: jelentésnél minden részük ki van emelve, kiegészítésnél a jellemző rész (a partikula) helyén üres hely, a ます-hez hasonló általános végződés pedig magában nem számít találatnak. Kiegészítésnél válasz előtt a címke csak „N3 · Kiegészítés” / „Leckék · Kiegészítés”, hogy az egység neve ne árulja el a választ.
- **Ragozás gyakorló** (V13.145): igék és melléknevek ragozása japán módban, a Gyakorlás fül „Ragozás” sorából. Alakcsoportok a Dekiru sorrendjében, a lecke számával: udvarias (ます, ません, ました, ませんでした), akarás (たい), melléknevek (tagadó, múlt, összekötő), て-alak, egyszerű (ない, た, なかった), szándékos, lehetőség, feltételes, szenvedő, parancsoló, műveltető. Alapból a tanult igék és melléknevek, ha kevés van, a Dekiru első leckéinek szavaival; vagy a Dekiru összes, vagy a szótár összes ragozható szava (a csoport a szómagyarázat szófajából, több mint 1000 szó). Gépelve (romaji, élő kana-előnézettel, vagy kana) vagy választósan, ahol a rossz lehetőségek a másik csoport szabályával és rossz hangváltozással készülnek (たべって, かきて). Válasz után a helyes alak kandzsival is (褒めない), hibánál a szabály egy mondatban (u-ige: く → いて). A kivételek: いく, ある, いらっしゃる, する, くる, いい. 3 egymás utáni helyes válasz után az alak begyakorolt; a kör beleszámít a konzisztenciába és a napi naplóba, a szavak tanulási adatait nem érinti.
- **Ragozás: a NihonCore Ragozója** (V13.150): a Szavak közt új kör, az **Alapigék**: 168 gyakori ige (82 N5, 86 N4) jelentéssel, példamondattal és megjegyzéssel, hét témában (mindennapok, mozgás, tárgyas és tárgyatlan párok, öltözködés, adás-kapás, állapot és érzékelés, időjárás; alapból az első kettő). Új alakcsoport: **műveltető-szenvedő** (47. lecke; またせられる, a rövid またされる is jó). Új válaszadás: **Építés**: előbb a tövet választod (az u-igéknél az a, i, u, e, o sor közül, a ru-igéknél a る nélküli tő), aztán a toldalékot, alatta összerakva látszik az alak. Gépelésnél és választósnál **Súgó**: először a tövet, aztán a toldalékot mutatja; a súgós helyes válasz helyes, de nem visz közelebb a begyakoroláshoz. Hibánál a gyakorló **megmondja, mi csúszott el**: másik alak, csoport-tévesztés (ál-ru-ige: 帰る, 走る, 入る …), rossz sor, rossz toldalék, rossz tő, hiányzó kis っ, hiányzó zöngésítés (およいて → およいで), az いく kivétele, elírás; gépelésnél a beírt alakban a hibás jel áthúzva, a helyesben a javított jel kiemelve. Az alapigéknél hiba után a példamondat (家に帰ります。) és a megjegyzés. A kör végén **alakonként** a pontosság.
- **Ragozás: a NihonCore Melléknév modulja** (V13.151): az Alapigék kör neve **Alapszavak**, és bekerült a 149 melléknév (109 i- és 40 na-melléknév, N5–N1) jelentéssel, példamondattal és megjegyzéssel, két témaként (i-melléknevek, na-melléknevek; alapból bekapcsolva, a témák „Igék” és „Melléknevek” címke alatt). Két új alakcsoport (8. lecke): **Melléknév, udvarias** (たかいです, たかくないです, たかかったです, たかくなかったです; しずかです, しずかではありません, しずかでした, しずかではありませんでした, és a na-melléknév főnév előtt: しずかな) és **i vagy na?** (a típuskérdés: két gomb, a kártyán a típus nem látszik; hiba után a szabály, a megjegyzés: „い-végű, de na-melléknév”, és a példamondat). A régi melléknév-csoport neve **Melléknév, egyszerű**. Jók a változatok is: しずかじゃありません, しずかじゃないです, たかくありません (a visszajelzés kiírja: „A te alakod is jó”); gépelésnél a „dewa” では. **Építés** a melléknevekkel: az i-melléknév töve az い nélkül, a na-melléknév maga a szó, az いい-nél a tő is kérdés (い vagy よ); a toldalékok közt a másik típus toldaléka a csapda. Új hibák: **いい-kivétel** (いくない → よくない), **hiányzó な**, **hiányzó です**, és a melléknév-tévesztés minden alakra (たかいでした, しずかくないです). Ha az Alapszavaknál csak igei csoport van kiválasztva, egy mondat jelzi, hogy a melléknevekhez melléknév-csoport kell.
- **Számlálók: a NihonCore Számláló modulja** (V13.152): japán módban a Gyakorlás fül „Számlálók” sorából (a Ragozás alatt). 12 számlálószó (つ, 人, 枚, 本, 冊, 足, 台, 匹, 杯, 階, 回, 個) öt kategóriában (élőlények, tárgyak, általános, italok és adagok, helyek és események) és 102 tárgy (N5–N3; alapból kilenc számláló). Egy kérdés egy tárgy és egy szám 1-től 10-ig: **3 ceruza → さんぼん**. Válaszadás: **Választós** (négy olvasat; a rossz lehetőségek a hangváltozás nélküli alak, mint az いちほん, a számláló más számai és egy másik számláló), **Két lépés** (előbb a tárgy számlálója, aztán az olvasat) vagy **Gépelés** (romaji vagy kana, élő előnézettel, a súgó a számlálót mutatja). Válasz után a helyes olvasat írva is (3本, 三つ); hibánál a gyakorló **megmondja, mi csúszott el**: hangváltozás (いっぽん, nem いちほん), zöngésülés (さんぼん), japán számnév (ひとり, ひとつ), よ-alak (よにん), hiányzó kis っ vagy p-hang, a 3階 / 3回 különbsége, másik számláló („Ez a 枚 számlálóval mondott alak. A ceruza számlálója 本”), másik szám, elírás; alatta a hangváltozás szabálya és a számláló leírása. Jók a bevett változatok (じっぽん, ななにん) és a tárgy további számlálója is (a ceruza つ-val is: みっつ; a visszajelzés kiírja). A képernyőn az **Olvasatok**: számlálónként nyitható, 1–10 két oszlopban, a rendhagyók kiemelve, és a tárgyai. 3 egymás utáni helyes válasz után az olvasat begyakorolt; a kör beleszámít a konzisztenciába és a napi naplóba, a végén **számlálónként** a pontosság.
- **Dátum és idő: a NihonCore Dátum & Idő modulja** (V13.153): japán módban a Gyakorlás fül „Dátum és idő” sorából (a Számlálók alatt). 289 kifejezés tíz kategóriában: hónapok, napok, a hét napjai, időpontok, 24 órás idő (午前 / 午後), percek, évek (令和, 平成, 昭和), relatív idő (今日, 来週, 三日後, 七時頃), életkor és időtartam (alapból az első négy). Egy kérdés egy kifejezés, a válasz az olvasata: **4月 → しがつ**. Válaszadás: **Választós** (négy olvasat; a rossz lehetőségek a rendhagyó kifejezés „szabályos” alakja, mint a よんがつ, és a kategória más olvasatai), **Építés** (a számrész és az egység: し + がつ, いっ + ぷん; az egy szóból álló alakok, mint a ついたち és a はたち, az évek és a relatív kifejezések választósak) vagy **Gépelés** (romaji vagy kana, élő előnézettel; az adat romajija is jó, a kinyoubi is; a súgó előbb azt mutatja, rendhagyó-e, aztán az első két kanát). Hibánál a gyakorló **megmondja, mi csúszott el**: rendhagyó olvasat (しがつ, nem よんがつ), másik hónap, nap, időpont vagy év („Ez az 5月 (május) olvasata”), másik kategória, hiányzó kis っ, hiányzó hosszú hang, elírás; alatta a szabály (a 4月, a 7月 és a 9月 rendhagyó; az 1–10., a 14., a 20. és a 24. nap japán eredetű számnévvel; 元年). A második helyes olvasat is jó (ななじかん a しちじかん mellett; a visszajelzés kiírja). A képernyőn az **Olvasatok**: kategóriánként nyitható, kandzsi, kana és jelentés, a rendhagyók kiemelve. 3 egymás utáni helyes válasz után a kifejezés begyakorolt; a kör beleszámít a konzisztenciába és a napi naplóba, a végén **kategóriánként** a pontosság.
- **Mondat-Mester: a NihonCore Mondat-Mester modulja** (V13.157): japán módban a Gyakorlás Modulok nézetének „Mondat-Mester” kártyájáról (句, a Nyelvtan után). 627 mondat (N5: 224, N4: 301, N3: 102), az első megnyitáskor töltődik be, utána offline is megvan. Beállítások: **szint**, **mód**, **fókusz** (funkció: állító, tagadó, kérdő; idő: jelen / jövő, múlt, folyamatos; stílus: udvarias, bizalmas; soronként legalább egy), **segítség** (romaji és magyar szójelentés a szavak alatt) és a **kör hossza** (3, 5, 10 vagy 20 mondat). **Partikula-kitöltő:** a magyar mondat alatt a japán, a partikulák helyén üres helyek; a kijelölt helyre a tálca 16 partikulájának egyike kerül (koppintással vagy egérrel húzva), a következő üres hely magától kijelölődik, a kitöltött hely koppintásra kiürül. Hibánál helyenként: **miért nem jó** a te partikulád, **mi a helyes**, **miért itt** (a mondatbeli szerepéből: téma, tárgy, a cselekvés helyszíne, címzett, feltétel, a 〜てもいいです része …), és ha illik, a NihonCore hibaszabálya (Plusz). **Mondat-puzzle:** az összekevert szavakat kell sorba rakni (koppintással, egérrel húzva át is rendezhető); a „szó + partikula” párok sorrendje szabad, a hibás sorrendnél a gyakorló megmondja, mi a baj (az ige nincs a végén, partikula a mondat elején, két partikula egymás után, szétválasztott pár, a kötött sorrendű mondatvég az első igétől), és tippet ad. Minden válasz után a teljes mondat a kiemelt partikulákkal, romajival és felolvasással. Egy mondat 3 egymás utáni helyes válasz után begyakorolt (módonként); a gyengébb és az új mondatok jönnek előbb; a kör beleszámít a konzisztenciába és a napi naplóba.
- **Hallás & Kiejtés: a NihonCore Hallás & Kiejtés modulja** (V13.158): japán módban a Gyakorlás Modulok nézetének „Hallás & Kiejtés” kártyájáról (聴, a Dátum és idő után). 134 hanganyag nyolc kategóriában (dátum, időpont, ige, melléknév, minimális pár, szám, a hét napja, kifejezés), a Mondatok módban pedig a nyelvtani minták 1065 példamondata (N5: 327, N4: 530, N3: 208), ami az első kiválasztáskor töltődik be, utána offline is megvan. Három mód: **Felismerés** (meghallgatod, és négy lehetőség közül választasz; a minimális pár másik tagja, például ビル és ビール, mindig a lehetőségek közt van), **Diktálás** (romajival írod le, alatta élőben látszik a kana; kanával is beírhatod) és **Mondatok** (egész mondat természetes tempóban, romajival; a magyar fordítás segít, a partikulák kiejtés szerint is írhatók). **Lejátszási tempó:** Kezdő (0,75×), Haladó (0,9×), Profi (1,0×); a Lassan gomb 0,6×, mondatoknál 0,75×. Hibánál a gyakorló megnevezi a hangcsapdát (hosszú magánhangzó, kis っ, mora), diktálásnál a mora-bontás oszloponként mutatja, hol tér el a beírt a helyestől. Az **adaptív gyakorlás** (legalább 10 válasz után) a gyenge hangcsapdákat gyakrabban hozza, a hibázott kártyát a kör vége felé visszahozza, és nehéz kártyáknál lassít. Ha a hang nem érhető el, a kártya kiírja a szöveget. Egy kártya 3 egymás utáni helyes válasz után begyakorolt (módonként); egy körben nincs ismétlés; a kör beleszámít a konzisztenciába és a napi naplóba.
- **Új Kezdőlap** (V13.156): a felhasználó terve szerint egy kérdésre felel: mit érdemes most tanulni. Felül az üdvözlés egy rövid mondattal és jobbra a konzisztencia jelvénye (SVG láng, korall), alatta a hét napjai egy kártyán. Utána a **Napi cél**: a mai ismétlés és az új szavak együtt („15 / 40”), alatta külön is („9 / 30 ismétlés · 6 / 10 új szó”). Majd a korall **Ismétlés** és a halvány zöld **Új szavak tanulása** (ikonnal, a kártyák számával és a becsült idővel; ha nincs esedékes, az új szavak a korall gomb), az előrejelzés, és a tömör **Aktuális lecke** kártya. A többi (napi feladatok, a lecke nehéz szavai és zárása, makacs szavak, N3 felé, a múlt hét, az ismétlési sor) a **Továbbiak** szekcióban: alapból összecsukva, a fejlécében egy sorban a tartalma, és a nyitott vagy zárt állapota megmarad. Új statisztika nincs: minden szám a meglévő forrásokból jön (`todayPlan()`, a napi feladatok, a JLPT-sor, a heti sor).
- **Nyelvtani minták: a NihonCore Nyelvtani minták modulja** (V13.159): japán módban a Gyakorlás Modulok nézetének „Nyelvtani minták” kártyájáról (型, a Nyelvtan után). 283 mondatszintű minta (N5: 92, N4: 138, N3: 53) 32 kategóriában (vágy, feltétel, kötelesség, engedély, tiltás …), 1065 példamondattal; az adat az első megnyitáskor töltődik be, utána offline is megvan. Beállítások: **szint** és **kategóriák** (mintaszámmal; Mind / Egyik sem gombbal; a kiválasztott szinten üres kategória nem látszik), **mód**, **segítség** (romaji, magyar fordítás), a **kör hossza** (5, 8, 15 vagy 30 kártya) és az **ütemezés**. Három mód: **Felismerés** (a mondatban kiemelt rész melyik minta, négy lehetőség közül, rövid összefoglalóval), **Kiegészítés** (a mondat hiányzó részét romajival vagy kanával írod be, alatta élőben a kana) és **Fordítás** (a magyar mondatot a tálca elemeiből rakod össze japánul, koppintással vagy egérrel húzva; a tálcán csapdák is vannak). A **Súgó** két lépésben segít (kategória és összefoglaló, aztán a szerkezet vagy a kiegészítés első jele), lépésenként 3 ponttal kevesebbet érsz el. Hibánál a gyakorló megnevezi a hibát: másik minta, rokon mintával kevered (például なら és ければ), elírás (kana-eltérés oszloponként), rossz alak, rossz sorrend; és megmutatja a minta szerkezetét és magyarázatát. Az **ütemezés** (Leitner-dobozok, 1–30 napos ismétléssel) az esedékes mintákat hozza előre, az **adaptív** gyakorlás a gyengébbeket gyakrabban. A kör végén mintánkénti bontás, a begyakorolt és a nem ült minták, és a hibásak újra gyakorolhatók más példamondattal. Egy minta 3 egymás utáni helyes válasz után begyakorolt; egy körben nincs ismétlés; a kör beleszámít a konzisztenciába és a napi naplóba.
- **Szabad fordítás: a NihonCore Szabad fordítás modulja** (V13.160): japán módban a Gyakorlás Modulok nézetének „Szabad fordítás” kártyájáról (作, a Dátum és idő után). A legnehezebb mód: a magyar mondatot teljes japán mondatra fordítod, szabadon, kanával vagy romajival (romajinál alatta élőben a kana; Enter ellenőriz, Shift+Enter új sort kezd). 1692 mondat: a Nyelvtani minták 1065 példamondata és a Mondat-Mester 627 mondata (N5: 551, N4: 831, N3: 310), ugyanazokból a fájlokból, amelyeket a két modul is használ; az első megnyitáskor töltődnek be, utána offline is megvannak. Beállítások: **szint** és **forrás** (mondatszámmal; legalább egy marad), **segítség** (a romaji a mintamondat alatt) és a **kör hossza** (3, 6, 10 vagy 20 mondat). Az ítélet ötfokú, a NihonCore szabályai szerint (a szavak aránya és a jelek eltérése): **Tökéletes** (16 pont), **Majdnem** (12), **Közel jó** (8), **Még gyakorold** (4), **Nézzük meg együtt** (0). A kanával, a kandzsis írással és a romajival is lehet tökéletes; a katakana a hiraganának számít, a vessző és a pont nem, a partikula kiejtés szerint is írható (wa, o, e). A visszajelzés szavanként mutatja a választ (a helyén, máshol a mondatban, elírás jelenkénti eltéréssel és a helyes szóval, nem illik; alatta a hiányzó szavak és a jelmagyarázat), aztán a mintamondatot (kana, romaji, magyar), a minta nevét és összefoglalóját, és felolvassa a mondatot. Ha a te mondatod is jó, **Az én válaszom is helyes** gombbal helyesnek jelölheted (a pont a Közel jó 8 pontjáig nő). A kör végén pontosság, pont, legjobb sorozat, elfogadott válaszok, ítéletenkénti bontás, a gyakorolandó mondatok, és a hibásak újra gyakorolhatók. Minden válasz beleszámít a konzisztenciába és a napi naplóba.
- **Alap igék: a NihonCore Alap igék (Masu forma) modulja** (V13.161): japán módban a Gyakorlás Modulok nézetének „Alap igék” kártyájáról (動, a Mondat-Mester után). 8 mindennapi ige három kategóriában (létezés: あります, います; fogyasztás: 食べます, 飲みます, 買います; mozgás: 行きます, 来ます, 帰ります) udvarias masu-alakban: most vagy régen, állítás vagy tagadás, kijelentés vagy kérdés (か), összesen 64 alak. Felül a NihonCore magyarázata, alatta a **Próbáld ki**: időt, polaritást, kérdő alakot és igét választasz, és élőben látod az alakot (a toldalék és a か kiemelve), a romajit és a példamondatot (机の上に本があります。) a magyar fordításával, ugyanabban az alakban („Az asztalon nem volt könyv.”, „Volt egy könyv az asztalon?”), felolvasással. Két gyakorlómód: **Összerakó** (a magyar mondathoz, például „Nem ettél sushit?”, kiválasztod az igét, az idő és a polaritás celláját a 2 × 2-es rácsban és a kérdő alakot; a visszajelzés mezőnként mutatja, mi volt jó és mi nem, aztán a helyes alakot; 10 pont feladatonként) és **Gyorskör** (a NihonCore 10 kártyája megkeverve: az igéhez és a jelzéshez, mint a „Múlt + Tagadó”, négy alak közül a helyes, a 1–4 billentyűkkel is; kártyánként 5 másodperc, 10 másodperc vagy időkorlát nélkül; helyes válasz 10 pont, 1,5 másodpercen belül 15). Az Összerakó beállításai a NihonCore lobbija: kategóriák, igék, idő, polaritás és forma (mindegyikből legalább egy, a lehetséges alakok számával) és a kör hossza (1, 5, 10 vagy 16 feladat; egy alak csak egyszer jön, amíg a kiválasztottak engedik). A kör végén pontosság, pont, legjobb sorozat (a Gyorskörnél az átlagidő is), a gyakorolandó alakok, és az Összerakó hibái újra gyakorolhatók. A haladás igénként és mezőnként; minden válasz beleszámít a konzisztenciába és a napi naplóba.
- **Tanulási út: a NihonCore útja** (V13.163): japán módban a Kezdőlapon, az Aktuális lecke alatt. Első alkalommal egy kérdés: Honnan indulsz? (Nulláról kezdem, vagy A kanát már olvasom; később az út alján átállítható). Utána a kártya a következő lépést mutatja (japán jel, cím, leírás, a modul és a lépés sorszáma), egy koppintással indul; alatta a haladás („5 / 282 lépés kész”) és Az út. Az út képernyője (a Kezdőlap alatt) a NihonCore útjának 282 lépését mutatja 53 fejezetben, a Dekiru leckéi sorrendjében (az írás, Dekiru 1 és 2 leckénként, a kiegészítők, a záró gyakorlás): alapból az a fejezet nyitva, ahol tartasz, és az utána következő kettő, a többi egy sor; lépésenként az állapot (kész pipával és a legjobb köröddel, következő, átugorva, 60% kell). A lépés a LexiLearn megfelelő körét indítja a lépés beállításaival, a saját beállításaid átírása nélkül: a lecke magyarázata (az olvasó, a végén az ellenőrző kör), olvasás, hallás utáni kör, kana, Nyelvtani minták, Mondat-Mester, Ragozás, Dátum és idő, Alap igék, Számlálók, Hallás & Kiejtés, Szabad fordítás. A lépés kész, ha egy innen indított teljes kör legalább 60%-os; a kör végén a lépés eredménye („Lépés kész, 100%-os kör. Mehet a következő lépés.” vagy „Most 45%. A lépéshez 60% kell, egy újabb körrel meglesz.”) és a Következő lépés, az Új kör ugyanazt a lépést indítja, a Vissza az útra visz. Egy indításból egy kör számít (a Hibásak újra nem). A lecke-lépés a lecke köreiből jön, így az olvasóból indított kör is számít. Aki a kanát már olvassa, annál az írás három lépése átugorva. A haladás a japán statisztikával mentődik és szinkronizál. A NihonCore 14 dolgozata a V13.164-től jelenik meg az úton, nem kötelező lépésként.
- **Gyakorlás: Szavak és Modulok** (V13.154, V13.155): japán módban a Gyakorlás fül tetején kétállású választó, alapból Szavak; új alsó menüpont nincs. A **Szavak** nézet teteje: a lecke egyetlen alacsony gombon („Dekiru 1 · 15. lecke”, a címe, a megtanult szavak és egy vékony sáv; a lecke-szűrő menüjét nyitja), a kiválasztott lecke nyelvtana és zárása, egymás mellett az Ismétlés és az Új szavak indítója (a Kezdőlap adataiból), alattuk a keresés, a szűrők és a szólista. A **Modulok** nézetben a NihonCore Modulok oldalának kártyái: modulonként saját színű kandzsi csempe (文 zöld, 型 olíva, 句 türkiz, 動 barna, 活 korall, 数 kék, 時 lila, 作 palaszürke, 聴 rózsaszín, 試 borostyán; emoji nélkül), a kategória, a cím, két sorban a leírás, a haladás és egy nyíl; széles kijelzőn két oszlopban. A váltás nem veszíti el a leckét, a szűrőket, a keresést és a kijelölést; a modulok képernyői a Modulok nézetbe térnek vissza.
- **Nyelvtan és ragozás a Statisztikában** (V13.146): japán módban egy széles kártya a Legnehezebb szavak alatt. Nyelvtan: a pontosság, N3-ban és a leckékben hány gyakorolható szerkezet begyakorolt, és a legtöbbet rontott szerkezetek. Ragozás: a begyakorolt alakok, a pontosság alakcsoportonként, és a legtöbbet rontott ragozások (a szó és a helyes alak). Mindkét listából „Gyakorlás ezekkel” kör indul, ami a Statisztikába tér vissza.
- **Kana mód** (V13.139): a fejléc ötödik módja, beépített kana gyakorló. A Kezdőlapon a hiragana és a katakana táblája (alapjelek, zöngés, félzöngés, összevont hangok, írásonként 107 jel) a jelek állapotával. A Gyakorlás fülön összeállítod a kört: írás × csoport gyorsválasztó vagy jelenként, soronként a táblából, olvasás (kana → romaji), felismerés (romaji → kana) és írás, választós vagy gépelős válasz, okos vagy véletlen sorrend, kérdésszám. A körben négy lehetőség (a hasonló alakú jelek is köztük) vagy gépelés (a kunrei átírás is jó), a végén összesítés és a hibásak újra. 3 egymás utáni helyes válasz után megtanult; a Statisztikában a haladás írásonként és kérdésfajtánként, a legtöbbet hibázott jelek. A konzisztenciába és a napi naplóba nem számít bele.
- **Kana írás** (V13.140): a tábla egy jelére koppintva alulról nyíló lap: a jel vonásonként, számozva megrajzolódik és felolvasódik (az összevont hangoknál a két jel egymás után), mellette az állapota, alul **Írás gyakorlása**: a jel sora (か き く け こ) egy írás-körben. A körben az **Írás** kérdésnél a romaji alapján ujjal rajzolod meg a jelet, vonásról vonásra, ugyanazzal az illesztővel, mint a kandzsit: a jó vonás a helyére ugrik, a rossz sorrendű vagy irányú halványan eltűnik, és van Körvonal, Segítség, Elölről és Nem tudom. Hibátlanul vagy javítással helyes, segítséggel hibás, körvonalon átrajzolva csak gyakorlás. Mind a 142 egyjegyű kana írható (az összevont hangok két jelből állnak, azokat kihagyja); az adat a KanjiVG-ből jön (46 KB), és a Kana mód első megnyitása után offline is megvan.
- **Kana: a NihonCore kana trénerével összevetve** (V13.162): a LexiLearn Kana módja maradt az alap (írás vonásonként, okos sorrend, öt állapot, a kana lapja, statisztika, a ぢゃ sor), a NihonCore-ból ami hiányzott, átjött. **Párosítás** kérdésfajta: öt jel és öt olvasat egy táblán, koppints egy jelre, aztán az olvasatára; a hibás pár a jelnél számít, a Nem tudom megmutatja a maradékot, egy táblán nincs két azonos hangzású jel (あ és ア, じ és ぢ), a számláló a táblát öt kérdésnek veszi (6–10 / 20). Rossz válasznál a magyarázat is: „A tsu a つ olvasata.”, gépelve „A xyz egyik hiragana jel olvasata sem.”. A rossz válaszok között a NihonCore további hasonló alakú csoportjai (は ほ ま, く へ, し つ, コ ユ ヨ, ノ メ ソ, ヲ ヨ), és a ぢ, づ gépelve dji, dzu is lehet. A NihonCore pontszáma, sorozata és emojijai nem jöttek át, a megtanult jel szabálya a LexiLearné maradt (3 egymás után helyes).
- **Előrejelzés:** egy csendes sor arról, mennyi ismétlés jön holnap és a következő héten, hogy ne érjen meglepetés.
- **Napi feladatok** (V13.63): a Kezdőlap Továbbiak szekciójában (V13.156 előtt a Napi penzum alatt), naponta három feladat három fajtából (gyakorlás, szokás, tartalom): például az aktuális lecke szavai, tematikus nap, a legtöbbször elrontott vagy régen látott szavak, az esedékes ismétlés, a lecke nyelvtana, egy hibátlan kör, a nap szava, és ha már elkezdted, kandzsi vagy radikál gyakorlás (az a saját módjában halad), kandzsi módban írás. Minden feladat koppintásra indul: az ismétlés és a nyelvtan közvetlenül, a gyakorlós feladatok egy lebegő indító lappal, ahol a szavak szűrhetők (Állapot: új, tanulás alatt, megtanult; Lecke vagy bármelyik), alatta a szokásos beállítások (típus, irány, kérdésszám, sorrend), előre kitöltve a feladathoz.
- **Nyugodt mikroanimációk** (V13.65): a helyes válasz túllövés nélkül ül a helyére, a hiba halk rezdülés (piros villogás nélkül), a Kezdőlapon a konzisztencia és a napi penzum száma felpörög az előző értékről, a mai nap pöttye egyszer kiemelkedik, a teljesült napi feladat sora finoman felvillan. Ha a telefon a mozgás csökkentését kéri, mind kikapcsol.
- **Egyetlen ünneplés:** konfetti csak akkor, ha a napi cél teljesült, és akkor is naponta egyszer.

### Új szavak: húzható kártyák

- Jobbra húzva „Tudom”, balra „Még nem”; a pecsét a húzás mértékével jelenik meg, küszöb felett a kártya kirepül.
- Elöl a szó; japánul a romaji csak a szem gombra látszik (V13.143), hogy a kanát olvasd.
- Koppintásra megfordul: jelentés, kandzsi írásmód, romaji és egy példamondat furiganával, magyar fordítással. Ha egy Dekiru-szó ugyanúgy hangzik, mint egy másik szó (いか: 以下 „kevesebb, mint” / 烏賊 „tintahal”), a lecke jelentése áll elöl, utána a másiké, és mindkét írásmód látszik.
- **Kandzsi ↔ szó:** a japán szó hátoldalán a benne lévő kandzsik a jelentésükkel (名 név · 前 előtt), a kandzsi hátoldalán legfeljebb három szó, amelyben szerepel (a már megtanultak elöl). Az írásmód a szó saját adatából vagy a saját példamondataiból jön, csak ha egyértelmű.
- A „Még nem” kártya a sor végére kerül, és addig visszajön, amíg egyszer nem megy.
- **Szómagyarázat (japán):** a kártya hátoldalán egy „i” gomb alulról nyíló lapot nyit: szófaj (igéknél az igecsoport), témakör, szint és lecke, **Használat** (mikor, kinek, milyen szerkezetben), **Figyelj** (a buktató: partikula, párja, azonos hangzású szó, rendhagyó alak), kapcsolódó szavak és példa. A zöld „i” jelzi, hogy van kézzel írt leírás; mind a 48 Dekiru-lecke (1. és 2. könyv) és az utazós, mindennapi alapszótár szavai készek, ahogy az N3 szókincs minden szava is (szófajonként, majd témakörönként, 13 adagban); 4018 szó. A tanuló kártyán a „Figyelj” sor rögtön látszik.
- **Kandzsi jegyzetek** (V13.66): kandzsi módban a kártya hátoldalán az „i” gomb lapja: a kandzsi felépítése a részekből egy rövid emlékeztető képpel (ahol képírás, az eredet), és az olvasatok használata: a kun olvasat teljes alakja okuriganával és jelentéssel, az on olvasat egy-egy példával. Leckénként készült, az N5–N3 kandzsikkal kezdve: mind a 618 N5–N3 kandzsi V13.75-ben (1–52. lecke), mind a 373 N2 kandzsi V13.81-ben (53–83. lecke), az N1 V13.93-ban (84–142. lecke és a 17 lecke nélküli kandzsi, köztük az étlapok ételnevei). Így mind az 1715 kandzsinak van jegyzete.
- **Hibás válasz után** (gyakorlás és ismétlés) egy rövid magyarázat: mit választottál helyette („Összekeverted: びよういん = fodrászat”, ha a párját), mire figyelj, és egy koppintással a teljes leírás.
- **Számlálószavak:** a számlálók (ひとつ, ひとり, ～さい, 枚, 匹 …) kártyáján egy kis címke mondja meg, mit számolnak („Számláló · emberek”, „Számláló · lapos tárgyak”). A tanuló, az ismétlő, a gyakorló és a 3D kártyán is ott van.
- Kiejtés japánul, angolul és magyarul (iOS kezdőképernyős appban is, a némító kapcsoló mellett is szól, ha a Zene mellett ki van kapcsolva), billentyűzettel a nyilak és a Szóköz is működik.

### Ismétlés: Anki-szerű ütemezés (FSRS-5)

- Négy gomb: **Újra, Nehéz, Jó, Könnyű**, mindegyik alatt a következő ismétlésig hátralévő idő („ma”, „3 n”, „2 hó”).
- **Gépelős ismétlés** (alapból): be kell írni a jelentést, az app dönti el, tudtad-e. Megbocsátó: az ékezet, az írásjel, a névelő és egy kis elírás nem számít, több jelentésből egy is elég; japánul kana, kandzsi vagy romaji is jó. Helyes válasz után te jelzed, mennyire ment (Nehéz / Jó / Könnyű). A Profilban választós, önértékelős vagy vegyes is lehet.
- **Romaji a szem mögött** (V13.142, a Tanulás kártyáján V13.143-tól): japánul a kártya elején csak a szó látszik kanával, a romaji nem; a szó alatti kis szem gombra jelenik meg (újra koppintva eltűnik), mint a Gyakorlásban. Így a kanát olvasod, nem a romajit. Minden kártya rejtve indul, a gomb nem fordítja meg a kártyát, gépelés közben a billentyűzet nyitva marad; a válasz után a hátoldalon a romaji is ott van.
- **Olvasható lehetőségek** (V13.144): a választós kérdések gombjain mindenhol nagyobb a betű (Gyakorlás, Lecke-zárás, hallás, mondat-kiegészítés, ismétlés): magyarul 17px, japánul 21px, az egyetlen kandzsi 32px.
- **Egy képernyőn** (V13.143): az ismétlés és a tanulás kártyája a gombokkal együtt görgetés nélkül ráfér a telefonra (a kártya annyival kisebb, amennyi hely kell a gomboknak). Választós ismétlésnél a négy lehetőség 2×2-es rácsban, nagyobb betűvel (magyarul 17px, japánul 21px); válasz után semmi nem ugrik el, az értékelés vagy a Tovább a már előre kihagyott helyen jelenik meg.
- **Fordított irány:** a már stabil szavak magyar → japán (angol) kártyát is kapnak, saját ütemezéssel, naponta legfeljebb 5 újat; japánul romajival is gépelhető, élő kana-előnézettel.
- **Megtartási arány:** a Statisztikában, hogy az esedékes szavak hány százalékát tudtad elsőre (friss és rögzült bontásban, a 90%-os célhoz mérve).
- 90%-os célzott megtartás, napi felbontás; a „Rögzült” szó ismétlési köze legalább 21 nap.
- Egy alkalom alapból legfeljebb 20 kártya (a Profilban módonként 10, 20, 30 vagy 50); az „Újra” még aznap visszajön. Húzással (balra Újra, jobbra Jó) és az 1-4 billentyűkkel is értékelhetsz.
- A napi tanulás „Tudom” gombja csak elkezdi a szót (Tanulás alatt), ismétlőkártyát még nem ad. Megtanult akkor lesz, ha gyakorlásban ötször egymás után eltalálod, és csak ezután kerül az ismétlésbe (V13.97; a korábban két ismétléssel megtanult szavak megmaradnak).
- A szabad gyakorlásban ötször egymás után helyesen megválaszolt szó (egy hiba újraindítja a számolást) megtanult, és ő is ismétlőkártyát kap. A kör végén Nehéz / Jó / Könnyű gombbal dönthetsz az első ismétlésről (1, 3 vagy 16 nap), különben 3 nap múlva jön. A korábban így megtanult szavak módonként napi legfeljebb 5-tel kerülnek be. Egy gyakorlási hiba a kártyát holnapra hozza.
- **Kezelhető ismétlési sor:** minden kártyán látszik a lecke, a bekerülés oka és az esedékesség; a kártya holnapra vagy egy héttel halasztható, szüneteltethető és később visszaállítható.

### Radikálok: a 214 Kangxi-radikál (a KanjiRadical projektből)

- Negyedik mód az Angol, Japán és Kandzsi mellett, saját napi penzummal (alapból 5), ismétléssel, statisztikával és haladással; a JLPT-sávba nem számít bele.
- Minden radikálnál a busu-név (pl. *hito*), a magyar jelentés, az on és kun olvasat és a JLPT-szint, ha önálló kandzsiként is az.
- **Radikál-útvonal:** 22 lecke, leckénként 10 radikál, olyan sorrendben, hogy minden új radikál a lehető legtöbb gyakori kandzsit tegye teljessé (日 木 月 人 大 一 口 土 寸 丨 az első lecke). A napi új radikálok ebben a sorrendben jönnek, a Gyakorlás fülön leckénként szűrhetők.
- **Cél és lefedettség:** a Haladás képernyőn választható cél (50%, 80%, 90% vagy mind a 214) és célidőpont (alapból fél év). Egy kandzsi akkor lefedett, ha minden radikálját tudod; a szöveg-lefedettség azt mutatja, hogy a japán Wikinews és Wikipédia kandzsi-előfordulásainak mekkora része ilyen. A 80%-hoz 11 lecke (110 radikál) kell; mellette a hátralévő radikálok, a szükséges heti tempó, az utóbbi 14 nap átlaga és a várható célba érés, mint a JLPT-haladásnál.
- Vonássorrend és **Írás** gyakorlat a csak elemként élő radikálokhoz is (a 辵, 靑, 戶 vonásai a mai 辶, 青, 戸 alakból).
- **Kandzsi ↔ radikál:** a kandzsi kártyáján a radikáljai (休 → 亻 人 · ember + 木 fa, a szótári radikál kiemelve, a már megtanultak pipával), a radikál kártyáján a kandzsik, amelyekben szerepel (a már megtanultak elöl). A felbontás a KanjiVG elemfájából készül (`tools/build-radicals.mjs`).
- **A Kandzsi mód a radikál-haladáshoz igazodik:** ha már tanulsz radikálokat, a napi új kandzsik közül szintenként előre jönnek azok, amelyeknek minden radikálját tudod (a többi utánuk, a szokásos sorrendben). A Kezdőlap sora mutatja, hány kandzsi kész, és mennyit nyit meg a következő radikál-lecke; a radikál tanulás végén egy sor jelzi az így megnyílt kandzsikat.

### Kandzsi: 1715 írásjegy, vonássorrenddel és írásgyakorlással

<table>
<tr>
<td width="50%" valign="top">

- N5-től N1-ig, magyar jelentéssel, on és kun olvasattal, romajival, témakörökkel.
- A kártya hátoldalán egy írásgyakorló négyzetben **a kandzsi vonásonként megrajzolódik**: az épp rajzolódó vonás zöld, a kész tintaszínű, a sorszám a vonás kezdetén jelenik meg.
- Alatta a vonások száma és egy újrajátszás gomb. Csökkentett mozgás beállítás mellett a kész, számozott ábra látszik.
- **Írásgyakorlás:** a jelentésből kell megrajzolni a kandzsit ujjal, vonásról vonásra. Minden vonást a szabályos alakhoz mér az app (kezdőpont, végpont, alak, irány, sorrend): a jó vonás a helyére ugrik, a hibás halványan eltűnik, két hiba után megmutatja, hogyan megy. Van Körvonal (átrajzoláshoz, pontozás nélkül), Segítség, Elölről és Nem tudom.
- Az adat a [KanjiVG](https://kanjivg.tagaini.net) projektből jön, szintenként töltődik le, és utána offline is megvan. V13.140-től a kanák vonássorrendje is innen van (Kana mód, lásd fent).
- A V13.9-es kiadás minden kandzsit átnézett: 337 javítás a jelentésekben, az olvasatokban és a romajiban.

</td>
<td width="50%" align="center">
<img src="docs/readme/kandzsi-vilagos.jpg" width="230" alt="Világos témájú kandzsi kártya: a 学 mind a nyolc vonása kész és számozott, alatta 8 vonás, tanulás / tudomány, On: ガク, Kun: まな.">
<br><sub>világos témában, a kész ábrával</sub>
</td>
</tr>
</table>

### Gyakorlás: a teljes szótár kézben

- **Keresés** szóra, jelentésre és olvasatra; **lenyíló szűrőpillák:** Lecke (Dekiru), Állapot, Úti terv (nap), Témakör, Szint, Lista, Rendezés. Egyszerre **több lecke** is kijelölhető, az **Állapot** szűrővel pedig csak a még nem tanult (vagy csak a megtanult) szavak maradnak a listán. A témakörök darabszámai a többi aktív szűrő (például a kiválasztott lecke) találataiból számolódnak, a leckelistában pedig külön jelölés mutatja a Dekiru 2. könyv kezdetét a 25. leckénél.
- Szavak és Mondatok nézet, kijelölés, csillag (könyvjelző), saját listák. A kijelölt szavak a Lista menü aljáról **Anki-importfájlként** is letölthetők (japánnál elöl írásmód és kana, hátul jelentés és romaji, címkékkel).
- **Makacs szavak:** az app magától felismeri, ami többször is kifogott rajtad (az ismétlésben legalább 4 visszaesés, vagy a gyakorlásban legalább 4 hiba, legalább annyi, mint a helyes). A Kezdőlapon egy csendes sor jelzi, egy koppintással kijelölve a Gyakorlás fülre visz; ha a szó már megy, magától kikerül.
- **Leckék fókusz listái:** gyakorlás közben a kártya zászlójával egy nehéz szó a saját leckéjének fókusz listájába kerül (a csillagos Fókusz Listától külön). Ismétlésnél a zászló hibás válasz után jelenik meg a kártya hátoldalának bal felső sarkában (önértékelésnél a jelentés megnézése után). A Lista menüben leckénként külön szakaszban jelennek meg, így egy lecke nehéz szavai külön gyakorolhatók.
- **Lebegő dokk** a képernyő alján: a kijelöltek száma, a beállítások összefoglalója és a korall Indítás gomb.
- **Hét gyakorlástípus:**

| Típus | Mit csinálsz |
|---|---|
| Klasszikus | négy válaszból választasz; a zavaró válaszok hasonló szavakból jönnek |
| Gépelős | beírod a választ; japánnál kanával vagy romajival is jó, és a romaji élőben kanával is látszik |
| Mondat-kiegészítő | a szó a példamondatban hiányzik; olvasás irányban a lehetőségek mind kana alakúak, a mondatba a válasz után az írott alak kerül |
| 3D kártya | megfordítod, és elhúzod, ha tudtad |
| Hallás | japán és angol módban: csak hallod a szót, és a jelentését választod; az azonos hangzású szavak nem zavaró válaszok |
| Mondatépítő | japán és angol módban: a példamondat darabjait (furiganával) a magyar fordítás alapján sorba rakod; a szórendet gyakorolja, ezért a szó megtanulásába nem számít bele |
| Írás | kandzsi módban: megrajzolod a kandzsit vonásonként |

- Irány (kana → magyar vagy fordítva), kérdésszám (10, 20, 30, 50 vagy mind), sorrend (véletlen, betűrend, könnyebb vagy nehezebb elöl).
- Körökben halad: a hibás szavak a következő körbe kerülnek. A kör végén pontosság, helyes és hibás válaszok, idő, és a hibás szavak listája.
- **Úton a megtanuláshoz:** a Statisztikában a még nem megtanult szavak az 5 egymás utáni helyes felé csoportosítva (4/5, 3/5, 2/5, 1/5), pöttysorral és a szavakkal; egy sorra koppintva a teljes lista nyílik, az alján „Gyakorlás ezekkel” gombbal: a szavak kijelölve várnak a Gyakorlás fülön, csak a típust kell választani. A Szavak táblázat és a Gyakorlás fül szólistája is „3/5” formában mutatja az állást.
- **Megtanult szó visszajelzése:** amikor egy szó gyakorlás közben eléri az 5 egymás utáni helyes választ, a kártyán „Megtanult szó” jelvény bukkan fel; a kör végén külön lista mutatja, mely szavak kerültek a megtanultak közé ebben a gyakorlásban (itt választható ki az első ismétlésük), és az Előzményekben is látszanak.

### Statisztika és JLPT N3 haladás

- **KPI sáv:** Konzisztencia, Aktív napok (30), Rögzült szavak, Fókusz a héten.
- **Konzisztencia hőtérkép** GitHub-stílusú naptárban, **tudás-érettség** (Ismerkedés, Gyakorlás alatt, Rögzült), **pontosság** és **fókuszált idő** az elmúlt 14 napról. Minden ábrának van táblázatos nézete is.
- **Előtted · 14 nap** (V13.64): hány ismétlőkártya esedékes naponta a következő két hétben (ma a lemaradással együtt), hogy lásd a jövő heti terhelést. **Szókincs növekedése:** a megtanult szavak összesített száma az elmúlt 60 napban. **Legnehezebb szavak:** a legtöbbször elrontott tíz szó hibaszámmal és pontossággal; a „Gyakorlás ezekkel” gomb az indító lapot nyitja ezekkel a szavakkal.
- A tudás-érettség, a JLPT-haladás és a tanulási forrás számai megnyithatók: külön listázhatók a napi tanulásból, az 5× egymás után helyes gyakorlásból (dátummal, a legfrissebb elöl), az aktív ismétlésből és a rögzült állapotból származó szavak. A „Hogyan számoljuk?” nézet képlettel vezeti le a JLPT-összesítést.
- A Konzisztencia, Aktív napok és Fókusz KPI-k napi bontást nyitnak válaszszámmal, új szavakkal és aktív idővel.
- **Heti összefoglaló:** hetenként lapozható képernyő az aktív napokkal és négy számmal (megtanult szó, válasz és kártya, pontosság, fókuszált idő), mindegyik az előző héthez mérve. Alatta az N3 haladás heti változása, a héten elrontott és azóta nem javított szavak egy „Gyakorlás ezekkel” gombbal, és a módonkénti bontás. A Statisztika tetején az „Ez a hét” sor a hét hét napját is mutatja kis négyzetekben; a lezárt hétről ugyanilyen sor szól a Kezdőlapon, amíg meg nem nézted.
- **JLPT haladás:** mérföldkő-sáv N5-től N3-ig (szókincs és kandzsi külön), célidőpont (alapból 2027. július 4., átállítható), szükséges tempó, 14 napos átlag, várható dátum és szótár-lefedettség. A Kezdőlapon egy sor mutatja: „N3 FELÉ szókincs 24% · kandzsi 20%”.
- Fülek szintekre és témakörökre, szavakra, előzményekre és a Dekiru leckékre.

### Szótár

| Mód | Tartalom |
|---|---|
| Japán | 4257 szó, kanával, romajival, kandzsi írásmóddal és témakörökkel; a Dekiru 1–2 teljes, 48 leckés szószedete; 5550 példamondat, a Dekiru 1–2. könyv és a JLPT N3 szólista minden szavához (a 2. könyvé és az N3 szavaké szavanként egy, V13.94–V13.107, illetve V13.111–V13.131) |
| Kandzsi | 1715 kandzsi N5-től N1-ig, jelentéssel, olvasatokkal és vonássorrenddel |
| Angol | 920 szó szintekkel és témakörökkel, 920 példamondat |
| Úti terv | 15 napos szó- és 25 napos kandzsi-terv egy japán útra, napra bontva |

Saját szó felvehető kézzel vagy listából importálva.

### Offline és felhő

- **PWA:** telepíthető, a service worker minden fájlt eltárol, így internet nélkül is teljes értékű.
- **Google bejelentkezés** és Firestore szinkron több eszköz között; mentéskor csak a megváltozott részek íródnak.
- **Biztonsági mentés** egy fájlba (statisztika, listák, saját szavak), telefoncserénél egy kattintással visszaállítható.

### Kényelem és hozzáférhetőség

- Sötét téma alapból, meleg világos téma egy kapcsolóra.
- **Napi emlékeztető:** a Profilban egy naponta ismétlődő naptáresemény (.ics, riasztással) tölthető le a választott időpontra; a telefon naptára akkor is jelez, ha az app zárva van.
- **Kiejtés a zene mellett:** a Profilban bekapcsolva a kiejtés nem állítja meg a háttérben szóló zenét (például Spotify), hanem ráhangzik (iOS 16.4-től, Audio Session API). Ilyenkor a némító kapcsoló a kiejtést is elnémítja.
- Egy kéz, egy hüvelykujj: a navigáció és a gyakorlás indítása alul, lebegő sávon. iOS 26 kezdőképernyős appban a sávok a billentyűzet bezárása után sem csúsznak el (a WebKit visualViewport-hibáját ellensúlyozza).
- WCAG AA kontraszt mindkét témában, `prefers-reduced-motion` tisztelete, billentyűzetes alternatíva minden húzáshoz, legalább 44 px-es érintési felületek.
- Felnőtt, nyugodt nyelvezet: Konzisztencia, Napi penzum, Napi feladatok.

## Színek és formák

A design iránya: **„A Nyugodt Dojo”**. Egy japán edzőterem csendje, ahol minden nap ugyanazzal a figyelemmel gyakorolsz.

| | Név | Szerep |
|---|---|---|
| ![#f57e4d](https://img.shields.io/badge/%23f57e4d-f57e4d?style=flat-square) | Parázs korall | az egyetlen „nyomd meg” szín, képernyőnként egy |
| ![#52b788](https://img.shields.io/badge/%2352b788-52b788?style=flat-square) | Levélzöld | haladás, kijelölés, az épp rajzolódó vonás |
| ![#2d6a4f](https://img.shields.io/badge/%232d6a4f-2d6a4f?style=flat-square) | Erdőzöld | világos témában a haladás színe |
| ![#e76f51](https://img.shields.io/badge/%23e76f51-e76f51?style=flat-square) | Terrakotta | a logó „Learn” szava |
| ![#0e1311](https://img.shields.io/badge/%230e1311-0e1311?style=flat-square) | Éjszakai erdő | a sötét téma háttere, zöld felé tört |
| ![#f7f5f0](https://img.shields.io/badge/%23f7f5f0-f7f5f0?style=flat-square) | Papír | a világos téma háttere |

Betűk: **Nunito** az egész felületen, **Lora** csak a logóban. A részletes rendszer a [DESIGN.md](DESIGN.md)-ben, a termék célja és hangja a [PRODUCT.md](PRODUCT.md)-ben van.

## Technika

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#171c1a', 'primaryTextColor': '#e5ebe8', 'primaryBorderColor': '#2d3531', 'lineColor': '#7a837e', 'edgeLabelBackground': '#202724'}}}%%
flowchart LR
  data[Szótár-adatok<br>kézzel szerkeszthető scriptek] --> reg[data-registry.js<br>window.LEXI_DATA]
  reg --> main[js/main.js]
  html[index.html + style.css] --> main
  main --> mods[ES modulok<br>core · habit · srs · goal<br>practice · stats · library]
  mods --> idb[(IndexedDB)]
  mods <--> fs[(Firestore)]
  kvg[kanjivg/*.json] -. lusta betöltés .-> mods
  sw[sw.js<br>service worker] -. offline .-> html
  classDef ember fill:#f57e4d,stroke:#f57e4d,color:#22110b
  classDef leaf fill:#1d3329,stroke:#52b788,color:#e5ebe8
  class main ember
  class mods,kvg leaf
```

- **Build lépés nélkül:** vanilla JavaScript ES modulokkal, a GitHub Pages közvetlenül a `main` ágból szolgálja ki.
- **FSRS-5** saját megvalósítással (`js/srs/`), **localforage** (IndexedDB), **Firebase** Auth és Firestore.
- **387 automata teszt** Vitesttel és jsdommal: golden master a teljes app kimenetére, adatellenőrzés (N3 szókincs, kandzsi olvasatok, vonássorrend), a vonásillesztő mind az 1715 kandzsin és a 148 kanán, a felhő szinkron memóriabeli Firestore-ral, a service worker előtöltési listája, és minden gombhoz tartozó kezelő.
- **Demó** (`tools/demo.html`): az appot memóriabeli tárolóval és kb. 110 napnyi generált előzménnyel tölti be. A fenti képeket ebből készíti a `node tools/readme-shots.mjs`.

```bash
npm install        # csak a fejlesztői eszközök (tesztek, lint)
npm run serve      # http://localhost:5599
npm run check      # lint + az összes teszt
```

> [!NOTE]
> Az `index.html` fájlként megnyitva nem indul el, mert a böngésző az ES modulokat csak szerverről tölti be. A felépítés, a felhő adatformátum, az ütemezés és a tesztek részletes leírása a [docs/FEJLESZTES.md](docs/FEJLESZTES.md)-ben van.

## Források

- **Vonássorrend:** [KanjiVG](https://kanjivg.tagaini.net), © Ulrich Apel, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.hu). A `kanjivg/` mappa adatai ebből származnak, és ugyanezen licenc alatt használhatók tovább.
- **Kandzsi-gyakoriság (Radikál-útvonal):** [scriptin/kanji-frequency](https://github.com/scriptin/kanji-frequency) (Wikinews + Wikipédia), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.hu).
- **Ismétlésütemezés:** az [FSRS](https://github.com/open-spaced-repetition) algoritmus 5. változata, az alapértelmezett paraméterekkel.
- **Betűk:** Nunito és Lora (Google Fonts, SIL Open Font License).
- **Tárolás és felhő:** [localforage](https://github.com/localForage/localForage), [Firebase](https://firebase.google.com).
