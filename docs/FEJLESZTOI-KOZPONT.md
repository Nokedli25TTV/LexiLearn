# LexiLearn: Fejlesztői központ, terv és adatmodell

**Állapot (2026-12-24): terv, jóváhagyásra vár. Kód még nem készült.** A `main` (`162edd9`), az éles app és a tanulói kód változatlan.
A számok a valódi repóból és a GitHubról valók, aznapi állapot szerint. Az adatmodellt és a kiadási őrt eldobható próbakóddal
ellenőriztem az éles verzió óta készült mind a 73 commiton.

## Röviden

- **Külön felület az `admin/` mappában,** hét oldallal. Saját szerverrel, a saját gépen fut, a tanulói app nem tud róla.
- **A feladatnyilvántartás az elsődleges forrás.** A commit, a CI és az éles állapot a GitHubról jön, a jelentésüket a nyilvántartás adja.
- **Ami kiszámolható, azt senki nem írja be kézzel:** a készültségi arány, az „éles” állapot, a napi commitlista.
- **A kiadási őr engedélyező listával dolgozik.** Csak az mehet ki, aminek engedélyezett sávú feladata van. A feladat nélküli commit is megállítja.
- **Öt döntés kell az induláshoz** (10. pont), mindegyikhez van javaslat.

## 1. Mit mértem, és mi következik belőle

| Tény | Következmény |
|---|---|
| A repó nyilvános, a GitHub Pages a `main` teljes tartalmát kiszolgálja (a `tools/demo.html` is él). | Az `admin/` nem kerülhet a `main`-re, mert bárki megnyithatná. A Pages nem tud bejelentkezést kérni. |
| A fejlesztői ág is nyilvánosan olvasható. | A nyilvántartásba sem kerülhet név, e-mail-cím, kulcs vagy magánjellegű megjegyzés. |
| Az app service workere a saját címéről minden sikeresen letöltött fájlt eltárol, és utána a tárolt példányt adja. | A központ saját portot kap (`5610`). Ott nincs service worker, és a tanulói adatok tárolójához sem fér hozzá. |
| A GitHubon 0 issue, 0 PR, 0 mérföldkő, 0 release és 0 címke van. | Feladat, hiba és terv csak a saját nyilvántartásból jöhet. |
| 271 commit van a `main`-en, 186 verzióval és 173 élesítéssel. | A kiadási előzmény automatikusan felépíthető: 186 verzióból 141 pontos élesítési időponttal. |
| A CI 2026-12-10 óta fut; azóta 84 futás: 72 sikeres, 12 megszakított, 0 bukott. | A korábbi napoknál „nincs adat” áll, nem nulla. A megszakított futás nem hiba. |
| A tesztek száma csak a CI szöveges naplójában van meg, amelyhez bejelentkezés kell, és a GitHub idővel törli. | A számokat a frissítéskor kiolvassuk és eltesszük. Bejelentkezés nélkül csak a sikeres vagy bukott állapot látszik. |
| A `main` ágon nincs védelem, és a Pages nem várja meg a CI-t. | Az őr önmagában csak jelez. Valódi tiltáshoz GitHub-beállítás kell (D4). |

### Két csapda, amelyet a terv kezel

- **A commit azonosítója nem mutatja meg, mi került élesbe.** A japán kiadás jelöltjébe három javítást új committal kellett átvezetni. Az
  azonosító szerint mindhárom hiányzik, és a tartalmi összevetés is csak egyet ismer fel. Ezért az átvezetést a nyilvántartás
  rögzíti (`ported`).
- **A sáv nem olvasható ki biztosan a fájlokból.** 73 commitból 3 nyúl spanyol fájlhoz is, pedig japán vagy közös munka: `4c05d44`, `66ce608`,
  `d93afe9`. A gép ezért csak javasol, a feladat sávja dönt.

## 2. Hatókör

| Benne van | Nincs benne |
|---|---|
| hét oldal, csak olvasható felület | szerkesztés a böngészőből (első változat) |
| nyilvántartás, ellenőrző, kiadási őr | tanulói adatok, Firestore, bejelentkezés |
| GitHub-adatok: ágak, commitok, CI, élesítés | írás a GitHubra, kiadás indítása gombbal |
| japán, közös, spanyol és eszköz sáv | a tanulói app bármilyen módosítása |

**Mikor mondjuk késznek:** minden szám mellett ott a forrása és a frissítés ideje; a hiányzó adat hiányzónak látszik; a felület nem állít
élesnek olyat, ami nincs élesben.

## 3. A hét oldal

| Oldal | Melyik kérdésre válaszol | Tartalom |
|---|---|---|
| Áttekintés | Hol tartunk, és van-e teendőm? | éles verzió, ágak, utolsó CI, sávonkénti állapot, döntésre váró pontok, figyelmeztetések |
| Roadmap | Mi van hátra, és mi függ mitől? | mérföldkövek fázisokkal, lezárt feladatok aránya, függőségek |
| Munkanapló | Mit csináltunk ezen a napon? | naponként a feladatok, rövid összefoglaló, tesztek, commitok |
| Feladatok | Mi ennek a munkának a története? | szűrés sávra, állapotra, típusra; részfeladatok, döntések, tesztek, commitok, kiadás |
| Kiadások | Mi mehet ki, mi nem, és miért? | öt oszlop (4. pont), az őr eredménye, jóváhagyások, kiadási előzmények |
| Statisztikák | Merre tart a munka? | a 7. pont ábrái |
| Technika | Rendben van-e a repó? | ágak és eltérésük, CI-futások feladatonként, tesztszámok, verziók, adatformátum-változások |

**Figyelmeztetés, ha:** a CI elbukott; commitnak nincs feladata; félretett munka van a kiadás jelöltjében; a kiadást jóváhagyták, de az
őr megállította; a GitHub-adat 24 óránál régebbi.

**Megjelenés:** a LexiLearn mostani színei és betűi, világos és sötét téma, emodzsi nélkül. Asztali gépre készül, de telefonon is
olvasható: a menü felülre kerül, a táblázatok kártyákká törnek.

## 4. Állapotok

A feladat és a kiadás állapota két külön dolog. Az elsőt a nyilvántartás mondja meg, a másodikat a gép számolja.

**Feladat:** tervezett, folyamatban, tesztelés alatt, kész, blokkolt, félretéve.

| Kiadási állapot | Szabály |
|---|---|
| nincs kiadandó | minden commitja csak leírást érint (`docs/`, `*.md`) |
| tesztelésre vár | app-kódot érint, de a feladat még nem kész |
| kiadásra vár | kész, a sávja kiadható, és még nincs jóváhagyott kiadásban |
| jóváhagyva | olyan kiadásban van, amelynek van rögzített jóváhagyása, és az őr átengedte |
| éles | minden app-commitja, közvetlenül vagy átvezetve, benne van a GitHub szerint sikeresen élesített commitban |
| kizárt | a sávja nem kiadható (most a spanyol és az eszköz) |

- **Az „éles” állapotot kézzel nem lehet beírni.** Ha egy commit hiányzik az éles verzióból, „részben éles” látszik, a hiányzóval együtt.
- **A jóváhagyásnak dátuma és hatóköre van.** Egy fázis fejlesztésének engedélye nem kiadási engedély, a kettő külön típus.

## 5. Adatmodell

```text
admin/
├── index.html
├── css/dashboard.css
├── js/        dashboard.js, roadmap.js, worklog.js, tasks.js, releases.js, statistics.js, tech.js, derive.js
└── data/
    ├── projects.json    sávok: név, kiadható-e
    ├── roadmap.json     mérföldkövek, sorrend, függőségek
    ├── tasks.json       feladatok és hibajegyek, a nyilvántartás magja
    ├── worklog.json     napi összefoglalók
    ├── releases.json    kiadások, jóváhagyások, átvezetések
    ├── tests.json       eltett teszteredmények
    └── github.json      a legutóbbi letöltés, nem kerül a repóba
tools/admin-sync.mjs, admin-serve.mjs, admin-check.mjs, release-guard.mjs
```

A te felosztásodhoz képest négy fájl új. A `tasks.js` és a `tech.js` a két hiányzó oldalé, a `derive.js` a közös, tesztelhető
számítás, a `tests.json` pedig azért kell, mert a CI naplója nem marad meg örökre.

### Sáv (`projects.json`)

```json
[
  { "id": "japan", "name": "Japán", "releasable": true },
  { "id": "kozos", "name": "Közös alap", "releasable": true },
  { "id": "spanyol", "name": "Spanyol", "releasable": false },
  { "id": "eszkoz", "name": "Fejlesztői eszköz", "releasable": false }
]
```

A közös sáv a két nyelvet egyszerre érintő munkáé (szinkron, fiókok, biztonság), az angol is ide tartozik. Az eszköz sáv magáé a
központé, így az sem kerülhet ki véletlenül.

### Feladat (`tasks.json`)

```json
{
  "id": "HB-01",
  "type": "hiba",
  "track": "kozos",
  "languages": ["ja", "en", "es"],
  "title": "Fordított kártya két eszközön",
  "why": "Két eszköz külön osztotta ki a fordított kártyákat, és az értékelt kártya elölről indulhatott.",
  "status": "kesz",
  "priority": "magas",
  "milestone": null,
  "dependsOn": [],
  "opened": "2026-12-24",
  "closed": "2026-12-24",
  "subtasks": [
    { "title": "Az értékelt kártyát nem írja felül értékeletlen", "done": true },
    { "title": "A napi keret két eszközön együtt is a keret", "done": true }
  ],
  "commits": ["66ce608", "d93afe9"],
  "docs": ["docs/hibajegyek/HB-01-forditott-kartya-ket-eszkozon.md"],
  "limits": ["Csak teszt-felhővel ellenőrizve, valódi Google-fiókkal nem."]
}
```

- **Azonosító:** új munka `LL-001`-től, hibajegy a mostani `HB-` sorral. Egy azonosító soha nem használható újra.
- **Típus:** fejlesztés, hiba, tananyag, terv, teszt, eszköz, kiadás.
- **A `limits` kötelező, ha valami nem teljesen ellenőrzött.** Kész feladat mellett is látszik.
- **Új commitnál a kötés a commit üzenetében van** (`Feladat: HB-01`), mert a commit a saját azonosítóját nem ismerheti. A `commits` mező a
  régieké.

### Mérföldkő (`roadmap.json`)

```json
{ "id": "es-a1a2", "track": "spanyol", "title": "Spanyol A1–A2", "order": 3, "dependsOn": [], "approval": "fazisonkent", "spec": "docs/SPANYOL-SPECIFIKACIO.md" }
```

Készültséget nem tárol: a lezárt feladatok száma osztva az összessel. Feladat nélküli mérföldkőnél „nincs felbontva” áll, nem 0%.

### Napló (`worklog.json`)

```json
{ "date": "2026-12-24", "task": "HB-01", "summary": ["Az ütköző értékelt és értékeletlen kártyák kezelése.", "Két napig kapcsolat nélküli eszköz próbája."], "decisions": [] }
```

A commitokat, a teszteket és a nap lezártságát a gép teszi mellé. A nap a magyar idő szerint vált.

### Kiadás (`releases.json`)

```json
{
  "id": "V13.178",
  "allow": ["japan", "kozos"],
  "base": "162edd9",
  "candidate": "f9f0883",
  "ported": { "420767e": "4c05d44", "1a52a40": "2b2c6dc", "36c32b6": "d93afe9" },
  "own": ["f9f0883"],
  "approval": null,
  "rollback": "162edd9"
}
```

Az `own` a kiadás saját commitja (verzióemelés). Az `approval` értéke `{ "date": "…", "scope": "…" }` lesz, ha a kiadást jóváhagytad. Új
átvezetésnél a commit üzenete is megmondja az eredetit (`Átvezetve: d93afe9`).

### Teszteredmény (`tests.json`)

```json
{ "commit": "d93afe9", "source": "ci", "run": 51656212326, "vitest": [2110, 0, 0], "browser": [216, 0], "offline": [74, 0], "security": [43, 0], "rules": [27, 0] }
```

A sorrend: sikeres, sikertelen, kihagyott. A helyben futtatott teszt forrása `local`, és a felületen is így látszik.

## 6. A kiadási őr

**Elv:** nem a tiltott dolgokat keresi, hanem minden commitról igazolást kér. Három réteg fut egymás után, bármelyik megállíthatja a kiadást.

| Réteg | Mit néz | Mit fog meg |
|---|---|---|
| 1. Nyilvántartás | az éles és a jelölt között minden commitnak van feladata, és annak sávja szerepel a kiadás `allow` listáján | spanyol commitot akkor is, ha nincs benne spanyol szó; jelöletlen átvezetést |
| 2. Útvonal | nincs `es/`, `es-src/`, `js/spanish/`, `admin/` és más zárt fájl | rossz feladathoz kötött fájlt |
| 3. Szöveg | az app-fájlokban nincs spanyol kód vagy tárolókulcs | közös fájlba átcsúszott részletet |

**Miért kell az első réteg:** a spanyol 1a fázis 30 fájlt módosított, de az app-kódjában egyetlen „spanyol” szó sincs. A 3. réteg
átengedte volna, és ha a leírásai nélkül vezetik át, a 2. is.

| Próba | Commit | Rendben | Tiltott sáv | Feladat nélkül |
|---|---|---|---|---|
| a japán kiadás jelöltje | 54 | 54 | 0 | 0 |
| a teljes fejlesztői ág | 73 | 54 | 19 | 0 |
| a jelölt és egy jelöletlen, kézzel átvett commit | 55 | 54 | 0 | 1 |

A tiltás nem örök: ha a spanyol kiadását külön engedélyezed, a sáv `releasable` értéke és a kiadás `allow` listája változik, látható
committal.

## 7. Statisztikák

A LexiLearn szabálya szerint egy ábra egy színt használ. A japán és a spanyol ezért egymás alatti külön ábrát kap, közös skálával, nem
két színt.

| Ábra | Forma | Forrás és korlát |
|---|---|---|
| Aktivitás | napi oszlopok; a commit és a lezárt feladat két külön ábra | GitHub 2026-03-24-től, feladat a visszatöltés kezdetétől |
| Feladatok állapota | vízszintes sávok állapotonként, sávra szűrve | nyilvántartás |
| Hibák | lista; vonal a nyitott hibák számáról csak 8 hibajegy fölött | most két hibajegy van, abból nem lesz értelmes görbe |
| Átfutás | kiadásonként az első committól az élesítésig eltelt idő | 141 verziónál pontos |
| Tesztek | vonal a sikeres tesztek számáról; a bukott és kihagyott külön szám, ikonnal | CI-napló 2026-12-10-től |
| Roadmap | mérföldkövenként egy sáv, mellette „5 / 10” | nyilvántartás |

- **Zöld és piros együtt nem kerül ábrára.** Az app két színe színtévesztőnek éjszakai témában nem válik el (mért eltérés 3,4, a cél
  legalább 8).
- **A commitszám nem teljesítménymutató.** A felületen „aktivitás” a neve, nem „sebesség”.
- **Minden ábrához táblázat is tartozik.**

## 8. Biztonság

- **Token nem jut a böngészőbe.** A GitHubot csak az `admin-sync.mjs` hívja a gépeden, a már bejelentkezett `gh` programmal vagy egy
  csak olvasásra jogosult, környezeti változóban adott tokennel. A felület a kész `github.json`-t olvassa.
- **Token nélkül is működik,** csak lassabban frissíthető és tesztszámok nélkül: a repó nyilvános, a GitHub ilyenkor óránként 60 kérést enged. Egy teljes
  előzményletöltés kb. 10 kérés.
- **A szerver csak a saját gépről érhető el** (`127.0.0.1`), csak olvasást fogad, csak az `admin/` mappát adja ki, és az idegen címre érkező
  kérést elutasítja.
- **A commit üzenete idegen szöveg.** Mindig szövegként jelenik meg, soha nem HTML-ként; a lap szigorú tartalomszabállyal (CSP) fut.
- **A letöltés kidobja a szerzők nevét és e-mail-címét.**
- **Az ellenőrző megállítja a commitot,** ha a nyilvántartásban e-mail-cím vagy kulcsnak látszó szöveg van.

## 9. Fázisok

A te négy fázisod marad. Két javaslat: az adatmodell és a visszatöltés az 1. fázisba kerüljön, mert az Áttekintés nélküle üres; és ide
kerüljön az őr is, mert a japán kiadás előtt ez a leghasznosabb rész.

| Fázis | Tartalom | Kész, ha |
|---|---|---|
| 1. Alap | adatfájlok, visszatöltés, ellenőrző, kiadási őr, váz, navigáció, Áttekintés | mind a 73 commitnak van feladata; az őr a 6. pont három próbáját adja; elrontott adatot az ellenőrző megfog |
| 2. Nyilvántartás | Roadmap, Feladatok, Munkanapló | bármely nap és feladat kattintással kibontható; a készültségi arányok kézzel utánaszámolva egyeznek |
| 3. GitHub | letöltő, CI-adatok, Statisztikák, Technika | hálózat nélkül a legutóbbi adat látszik az idejével; a tesztszámok egyeznek a CI naplójával |
| 4. Kiadás | Kiadások oldal, jóváhagyások, automatikus napló, biztonsági próba, GitHub-védelem (D4) | egy szándékosan rossz jelölt minden rétegen fennakad |

**Minden fázisban kötelező:** a tanulói app fájljai változatlanok, kivéve a `package.json` új parancsait és a lint hatókörét; a teljes
regresszió és a CI sikeres; állandó teszt őrzi, hogy az app és a service worker nem hivatkozik az `admin/` mappára.

**Automatikus napló:** a commitlista, a CI és az éles állapot magától frissül. A feladat leírását és a napi összefoglalót a munka lezárásakor
én írom meg. Az `npm run admin:check` hibát ad, ha egy commitnak nincs feladata, így a napló nem maradhat el észrevétlenül.

### Mit mutatna ma a központ

A próbabontás 37 feladatot adott; a végleges bontás az 1. fázisban készül, ezért ezek a számok még változhatnak.

| Mutató | Érték |
|---|---|
| Éles verzió | V13.177, `162edd9`, 2026-12-17 óta |
| Elkészült feladat | 26: japán 14, közös 7, spanyol 5 |
| Kiadásra vár | 19 japán és közös feladat, mind benne van a jelöltben; további 2 japán csak leírás |
| Jóváhagyott kiadás | nincs |
| Kizárt | 4 kész spanyol fázis; a spanyol terv csak leírás |
| Nyitott hiba | 1: HB-02 |
| Roadmap | Olvasmányok 2.0 6 / 6, N3 próbavizsga 2 / 6, Spanyol A1–A2 5 / 10 |
| Figyelmeztetés | félretett munka a jelöltben: a `pilot-v178/` 24 fájlja. A könyvtárban nem látszik, de a repóval kikerülne. |

## 10. Döntések

| # | Kérdés | Javaslat | Miért |
|---|---|---|---|
| D1 | Hol fusson? | a saját gépen, `npm run admin`; telefonra egyetlen fájlba mentett, csak olvasható pillanatkép | nem kell hozzá bejelentkezés és szolgáltató |
| D2 | Hol legyen a nyilvántartás? | ebben a repóban, a fejlesztői ágon, magánadat nélkül | együtt változik a kóddal, és visszakereshető; cserébe nyilvánosan olvasható |
| D3 | Meddig menjünk vissza? | részletes feladatok az éles verzió óta (73 commit); a korábbi 186 verzió automatikusan, feladatbontás nélkül | a régi commitokból utólag csak kitalálni lehetne, melyik feladathoz tartoztak |
| D4 | Tiltson is az őr, vagy csak jelezzen? | először jelez, a 4. fázisban a `main` védelme és a CI utáni élesítés is | a védelem a repó beállítása, azt neked kell bekapcsolnod |
| D5 | Kapjon minden új commit `Feladat:` sort? | igen, az 1. fázistól | enélkül a napló nem tud magától frissülni |
