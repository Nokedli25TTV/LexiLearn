# LexiLearn: Fejlesztői központ

**Állapot (2026-12-27): mind a négy fázis kész, és a V13.180-nal (`0d7182c`) mind a hét oldal éles.** A Statisztikák, a Technika (13. pont) és a
Kiadások (14. pont) telefonon a friss adatfájl feltöltése után mutat teljes adatot. A `main` GitHub-védelme 2027-01-02 óta be van kapcsolva (14. pont). A tanulói appból nyíló rejtett belépés (12. pont) a V13.179-cel
(`67e81f8`) 2026-12-27-én élesbe került; a `main` ágon a központból csak a felület 17 fájlja van, adat nélkül. A japán
V13.178 (`df302ce`) és a HB-03 javító kiadása, a V13.178.1 (`a814cd7`) 2026-12-25 óta éles. Az 1. pont számai a tervezés napjáé (2026-12-24).

## Használat

| Parancs | Mit csinál |
|---|---|
| `npm run admin` | letölti a friss GitHub-adatot, és elindítja a központot: `http://localhost:5610` |
| `npm run admin:check` | ellenőrzi a nyilvántartást, és hogy minden commitnak van feladata |
| `npm run release:guard` | megnézi a kiadás jelöltjét; `-- --ref <commit>` bármely commitra, `-- --write` elteszi az eredményt, `-- --strict` hibakóddal áll meg |
| `npm run release:gate` | megmondja, élesíthető-e a jelölt, és ha nem, mi hiányzik; `-- --files` a módosított fájlokkal. Hibakóddal áll meg |
| `npm run admin:sync` | GitHub-adat, és az új CI-futások tesztszámai a `tests.json`-ba |
| `npm run admin:export` | egyetlen, csak olvasható HTML-fájl telefonra: `admin/export/lexilearn-kozpont.html` |
| `npm run admin:data` | ugyanez az adat az app fejlesztői paneljének, feltöltésre (12. pont): `admin/export/lexilearn-kozpont-adat.json` |

**Minden munka végén:** a feladat a `tasks.json`-ban (állapot, részfeladatok, teszt), aznapi bejegyzés a `worklog.json`-ban, a commit üzenetében
`Feladat: LL-042`, átvezetésnél `Átvezetve: d93afe9` is; utána `npm run admin:check`.

## Röviden

- **Külön felület az `admin/` mappában,** hét oldallal. Saját szerverrel, a saját gépen fut. A tanulói appból csak a jogosult fiók nyithatja meg (12. pont).
- **A feladatnyilvántartás az elsődleges forrás.** A commit, a CI és az éles állapot a GitHubról jön, a jelentésüket a nyilvántartás adja.
- **Ami kiszámolható, azt senki nem írja be kézzel:** a készültségi arány, az „éles” állapot, a napi commitlista.
- **A kiadási őr engedélyező listával dolgozik.** Csak az mehet ki, aminek engedélyezett projekthez tartozó feladata van. A feladat nélküli commit is megállítja.
- **A `pilot-v178/` külön döntésig minden kiadási jelöltből ki van zárva.** A fájljai az Áttekintésen felsorolva látszanak.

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
- **A projekt nem olvasható ki biztosan a fájlokból.** 73 commitból 3 nyúl spanyol fájlhoz is, pedig japán vagy közös munka: `4c05d44`, `66ce608`,
  `d93afe9`. A gép ezért nem találgat, a feladat `project` mezője dönt.

## 2. Hatókör

| Benne van | Nincs benne |
|---|---|
| hét oldal, csak olvasható felület | szerkesztés a böngészőből (első változat) |
| nyilvántartás, ellenőrző, kiadási őr | tanulói adatok |
| GitHub-adatok: ágak, commitok, CI, élesítés | írás a GitHubra, kiadás indítása gombbal |
| japán, közös, spanyol és eszköz projekt | a tanulói app módosítása, a rejtett belépést kivéve (12. pont) |

**Mikor mondjuk késznek:** minden szám mellett ott a forrása és a frissítés ideje; a hiányzó adat hiányzónak látszik; a felület nem állít
élesnek olyat, ami nincs élesben.

## 3. A hét oldal

| Oldal | Melyik kérdésre válaszol | Tartalom |
|---|---|---|
| Áttekintés | Hol tartunk, és van-e teendőm? | éles verzió, ágak, utolsó CI, projektenkénti állapot, döntésre váró pontok, figyelmeztetések |
| Roadmap | Mi van hátra, és mi függ mitől? | mérföldkövek fázisokkal, lezárt feladatok aránya, függőségek |
| Munkanapló | Mit csináltunk ezen a napon? | naponként a feladatok, rövid összefoglaló, engedélyek és kiadások, tesztek, commitok |
| Feladatok | Mi ennek a munkának a története? | szűrés projektre, állapotra, típusra; részfeladatok, döntések, tesztek, commitok, kiadás |
| Kiadások | Mi mehet ki, mi nem, és miért? | a következő kiadás lépései, öt oszlop, az őr eredménye, a `main` védelme, jóváhagyások, kiadási előzmények (14. pont) |
| Statisztikák | Merre tart a munka? | a 7. pont ábrái |
| Technika | Rendben van-e a repó? | ágak és eltérésük, CI-futások feladatonként, tesztszámok, verziók, adatformátum-változások |

**Figyelmeztetés, ha:** a CI elbukott; commitnak nincs feladata; a jelöltet az őr megállította vagy még nem nézte; a jelölt jóváhagyásra vár;
a `main` védelméből valami hiányzik; feladat döntésre vár; a GitHub-adat hiányzik vagy 24 óránál régebbi.

**Megjelenés:** a LexiLearn mostani színei és betűi, világos és sötét téma, emodzsi nélkül. Asztali gépre készül, de telefonon is
olvasható: a menü felülre kerül, a táblázatok kártyákká törnek.

## 4. Állapotok

A feladat és a kiadás állapota két külön dolog. Az elsőt a nyilvántartás mondja meg, a másodikat a gép számolja.

**Feladat:** tervezett, folyamatban, tesztelés alatt, kész, blokkolt, félretéve.

| Kiadási állapot | Szabály |
|---|---|
| nincs kiadandó | minden commitja csak leírást érint (`docs/`, `*.md`) |
| tesztelésre vár | app-kódot érint, de a feladat még nem kész |
| kiadásra vár | kész, a besorolása kiadható, és még nincs jóváhagyott kiadásban |
| jóváhagyva | olyan kiadásban van, amelynek a jóváhagyása és az őr engedélye is pontosan a mostani jelölt commitjára szól |
| éles | minden app-commitja, közvetlenül vagy átvezetve, benne van a GitHub szerint sikeresen élesített commitban |
| kizárt | a projektje nem kiadható (most a spanyol és az eszköz) |
| külön döntésre vár | a fájljai zárolva vannak (most a pilot) |

- **Az „éles” állapotot kézzel nem lehet beírni.** Ha egy commit hiányzik az éles verzióból, „részben éles” látszik, a hiányzóval együtt.
- **A jóváhagyás egyetlen commitra szól,** nappal és hatókörrel. Ha a jelölt változik, a jóváhagyás érvényét veszti.
- **A fejlesztési engedély külön típus** (`permits`). Feladatra szól, commitot és kiadást nem nevezhet meg, és kiadást soha nem enged.

## 5. Adatmodell

```text
admin/
├── index.html
├── css/dashboard.css
├── js/        dashboard.js (váz), oldalak: overview.js, roadmap.js, worklog.js, tasks.js, releases.js, statistics.js, tech.js
│              közös elemek: dom.js, parts.js, charts.js, theme.js; számítás: derive.js, stats.js, gate.js
└── data/
    ├── settings.json    a repó, a két ág, a visszatöltés kezdete, a `main` kötelező ellenőrzései
    ├── projects.json    projektek: név, kiadható-e, fájlminták és szavak az őrnek
    ├── roadmap.json     mérföldkövek, sorrend, függőségek
    ├── tasks.json       feladatok és hibajegyek, a nyilvántartás magja
    ├── worklog.json     napi összefoglalók
    ├── releases.json    kiadások, jóváhagyások, fejlesztési engedélyek, átvezetések, zárolt fájlok
    ├── tests.json       eltett teszteredmények
    ├── history.json     a korábbi 186 verzió, feladatbontás nélkül, az első commit és az élesítés idejével
    ├── activity.json    a commitok napi száma az első naptól a feladatnyilvántartás kezdetéig
    └── github.json      a legutóbbi letöltés, nem kerül a repóba
tools/  admin-sync.mjs, admin-serve.mjs, admin-check.mjs, admin-export.mjs, release-guard.mjs, release-gate.mjs, admin-git.mjs
tests/admin/
.github/  workflows/kiadasi-or.yml, main-vedelem.json (14. pont)
```

### Projekt (`projects.json`)

Négy projekt van: **japán** és **közös alap** (kiadható), **spanyol** és **fejlesztői eszköz** (nem kiadható). A közös a két nyelvet egyszerre érintő
munkáé (szinkron, fiókok, biztonság), az angol is ide tartozik. Az eszköz maga a központ, így az sem kerülhet ki véletlenül.

### Feladat (`tasks.json`)

```json
{
  "id": "HB-01",
  "type": "hiba",
  "project": "kozos",
  "affects": ["japan", "angol", "spanyol"],
  "title": "Fordított kártya két eszközön",
  "why": "Két eszköz külön osztotta ki a fordított kártyákat, és az értékelt kártya elölről indulhatott.",
  "status": "kesz",
  "priority": "magas",
  "release": "kiadhato",
  "milestone": "alap",
  "dependsOn": [],
  "opened": "2026-12-24",
  "closed": "2026-12-24",
  "subtasks": [
    { "title": "Az értékelt kártyát nem írja felül értékeletlen", "done": true },
    { "title": "A napi keret két eszközön együtt is a keret", "done": true }
  ],
  "commits": ["66ce608", "d93afe9"],
  "tests": [{ "source": "ci", "commit": "d93afe9" }],
  "docs": ["docs/hibajegyek/HB-01-forditott-kartya-ket-eszkozon.md"],
  "limits": ["Csak teszt-felhővel ellenőrizve, valódi Google-fiókkal nem."]
}
```

| Mező | Szabály, amelyet az ellenőrző megkövetel |
|---|---|
| `id` | új munka `LL-001`-től, hibajegy a `HB-` sorral; egy azonosító soha nem használható újra |
| `type` | fejlesztés, hiba, tananyag, terv, teszt, eszköz, kiadás |
| `project`, `affects` | melyik projekt munkája, és melyik nyelvet érinti |
| `subtasks` | kész feladatban nem maradhat nyitott részfeladat |
| `status` | készhez lezárási nap, napló és teszteredmény kell, és a függőségeinek is késznek kell lenniük; blokkolthoz ok |
| `release` | `kiadhato`, `csak-leiras`, `kizart`, `kulon-dontes`; spanyol és eszköz feladat csak `kizart` lehet, zárolt fájlú csak `kulon-dontes` |
| `tests` | `ci`: sikeres futás, amely a feladat minden commitját tartalmazza; `kezi`: név, nap, eredmény; `helyi`: nap és tesztszámok |
| `limits` | ami nem teljesen ellenőrzött; kész feladatnál is megmarad |
| `commits` | csak a régieké. Új commitnál a kötés az üzenetben van (`Feladat: HB-01`), mert a commit a saját azonosítóját nem ismerheti. Kivétel: ami csak a kiadási ágon létezik (például `LL-051`), azt itt is fel kell sorolni, és a kiadás `ported` vagy `own` mezőjében is szerepelnie kell; enélkül a Kiadások oldal nem tudja élesként mutatni. Ugyanitt áll annak a három commitnak a feladata, amely név szerint mentesül a `Feladat:` sor alól (`NO_TRAILER`, LL-062) |

### Mérföldkő (`roadmap.json`)

```json
{ "id": "spanyol-a1a2", "project": "spanyol", "title": "Spanyol A1–A2", "order": 4, "dependsOn": [], "spec": "docs/SPANYOL-SPECIFIKACIO.md" }
```

Készültséget nem tárol: a lezárt feladatok száma osztva az összessel. Feladat nélküli mérföldkőnél „nincs felbontva” áll, nem 0%.

### Napló (`worklog.json`)

```json
{ "date": "2026-12-24", "task": "HB-01", "summary": ["Az értékelt fordított kártya nem indul elölről."] }
```

A commitokat, a teszteket és a nap lezártságát a gép teszi mellé. A nap a magyar idő szerint vált.

### Kiadás (`releases.json`)

```json
{
  "holds": [{ "id": "pilot-v178", "task": "LL-001", "paths": ["^pilot-v178/"], "since": "2026-12-25", "reason": "Külön döntésig minden kiadási jelöltből ki van zárva." }],
  "permits": [{ "date": "2026-12-27", "tasks": ["LL-045"], "scope": "Fejlesztői központ: a 4. fázis, a fejlesztői ágon." }],
  "releases": [{
    "id": "V13.178",
    "branch": "release/v13.178",
    "allow": ["japan", "kozos"],
    "base": "162edd9",
    "candidate": "df302ce",
    "ported": { "420767e": "4c05d44", "1a52a40": "2b2c6dc", "36c32b6": "d93afe9" },
    "own": ["f9f0883", "df302ce"],
    "approval": { "date": "2026-12-25", "commit": "df302ce", "scope": "Minden elkészült, ellenőrzött japán fejlesztés, a spanyol teljes kizárásával, a pilot nélkül." },
    "started": "2026-12-25",
    "rollback": "162edd9"
  }]
}
```

- **`holds`:** zárolt fájlok. A zárolás minden kiadásra érvényes, és csak külön döntéssel, látható committal oldható fel.
- **`own`:** a kiadás saját commitjai (verzióemelés, a pilot kivétele).
- **`exceptions`** (nem kötelező): az őr szűk kivétele, csak erre az egy kiadásra. Részei: `files` (pontos fájlnevek), `words` (melyik tiltott szó
  maradhat ezekben a fájlokban), `holds` (melyik zárolást oldja fel) és `reason`. Részletek a 6. pontban.
- **`approval` és `started` két külön dolog.** A jóváhagyás a `candidate` commitjára szól, de nem indítja el a kiadást.
- **`permits`:** fejlesztési engedélyek, feladatonként. A Kiadások oldalon a kiadási jóváhagyásoktól külön táblában állnak.
- **`guard`:** az őr legutóbbi eredménye. Csak akkor érvényes, ha pontosan a mostani jelöltről szól.

**Figyelem a kiadás után:** a jelölt törli a `pilot-v178/` mappát. Ha a `main` később visszakerül a fejlesztői ágba, a törlést is hozná; a
mappát a fejlesztői ágon ilyenkor vissza kell állítani.

### Teszteredmény (`tests.json`)

```json
{ "commit": "d93afe9", "source": "ci", "run": 51656212326, "result": "sikeres", "vitest": [2110, 0, 0], "browser": [216, 0, 0], "offline": [74, 0, 0], "security": [43, 0, 0], "rules": [27, 0, 0] }
```

A sorrend: sikeres, sikertelen, kihagyott.

## 6. A kiadási őr

**Elv:** nem a tiltott dolgokat keresi, hanem minden commitról igazolást kér. Három réteg fut egymás után, bármelyik megállíthatja a kiadást.

| Réteg | Mit néz | Mit fog meg |
|---|---|---|
| 1. Nyilvántartás | az éles és a jelölt között minden commitnak van lezárt feladata, és annak projektje szerepel a kiadás `allow` listáján | spanyol commitot akkor is, ha nincs benne spanyol szó; jelöletlen átvezetést; félkész munkát |
| 2. Útvonal | a jelölt fájljai között nincs `es/`, `es-src/`, `js/spanish/`, `admin/` és zárolt fájl (`pilot-v178/`) | rossz feladathoz kötött fájlt, külön döntésre váró anyagot |
| 3. Szöveg | az app-fájlokban nincs spanyol kód vagy tárolókulcs | közös fájlba átcsúszott részletet |

**Miért kell az első réteg:** a spanyol 1a fázis 30 fájlt módosított, de az app-kódjában egyetlen „spanyol” szó sincs. A 3. réteg
átengedte volna, és ha a leírásai nélkül vezetik át, a 2. is.

Az őr eredménye a valódi előzményen (2026-12-25):

| Mit nézett | Commit | Eredmény |
|---|---|---|
| a japán kiadás jelöltje, `df302ce` | 55 | rendben, 22 kész feladat |
| ugyanez a pilot kivétele előtt, `f9f0883` | 54 | megállt: 24 zárolt fájl |
| a fejlesztői ág, `d93afe9` | 73 | megállt: 19 spanyol commit, 60 spanyol és 24 zárolt fájl, 40 app-fájlban spanyol szöveg |

Jelöletlen vagy kézzel átvett commit is megállítja; ezt és az összes réteget állandó teszt őrzi (`tests/admin/guard.test.js`,
`gate-git.test.js`). Az őr magában csak figyelmeztet. A tiltást a kapu és a `main` védelme adja (14. pont).

**Szűk kivétel egy kiadásra** (`exceptions`, először a V13.179-ben, a rejtett belépéshez):

- **Csak pontos fájlnévre adható.** Mappára és mintára nem. Ami nincs a listán, megáll, akkor is, ha ugyanabban a mappában van.
- **Csak abban a kiadásban él, amelyikbe beírták.** A következő jelöltnél a központ kódja újra megáll, amíg a kivételt oda is be nem írjuk.
- **Csak a fejlesztői eszközre és a megnevezett zárolásra hat.** A spanyolra és a pilotra nem, a fájljukra, a szövegükre és a commitjukra sem.
- **A nyilvántartásra soha nem adható:** az `admin/data`, az `admin/export`, a `tools/`, a `tests/admin/` és a `.github/` fájljai, és az `admin/data`-ra mutató
  hivatkozás név szerint megadva is megáll.
- **A fölösleges kivétel is hiba,** és a feloldott zárolás feladata csak lezárva mehet ki.

A tiltás nem örök: ha a spanyol kiadását külön engedélyezed, a projekt `releasable` értéke és a kiadás `allow` listája változik, látható
committal.

## 7. Statisztikák

A LexiLearn szabálya szerint egy ábra egy színt használ. A japán és a spanyol ezért egymás alatti külön ábrát kap, közös skálával, nem
két színt.

| Ábra | Forma | Forrás és korlát |
|---|---|---|
| Aktivitás | napi oszlopok, 45 nap fölött hetiek; a commit és a lezárt feladat két külön ábra | GitHub 2026-03-24-től, feladat a visszatöltés kezdetétől |
| Feladatok állapota | vízszintes sávok állapotonként, projektre szűrve | nyilvántartás |
| Hibák | lista; vonal a nyitott hibák számáról csak 8 hibajegy fölött | most három HB-jegy van, abból nem lesz értelmes görbe |
| Átfutás | időtartam-sávok (15 perc alatt … 1 napnál több) és a középső érték | az első committól az élesítésig; a korábbi 186 verzióból 141-nél van adat |
| Tesztek | lépcsős vonal a sikeres egységtesztek számáról, a fejlesztői és az éles ágon külön ábrán, közös skálán; a bukott és kihagyott külön szám, ikonnal | CI-napló 2026-12-10-től |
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
- **A tanulói appban a hozzáférésről a Firestore szabálya dönt,** nem a rejtett koppintás és nem a böngészőben futó kód (12. pont).
- **Az ellenőrző megállítja a commitot,** ha a nyilvántartásban e-mail-cím vagy kulcsnak látszó szöveg van.

## 9. Fázisok

Az adatmodell, a visszatöltés és az őr is az 1. fázisban van: az Áttekintés adat nélkül üres volna, az őr pedig a japán kiadás előtt a
leghasznosabb.

| Fázis | Tartalom | Kész, ha |
|---|---|---|
| 1. Alap (kész) | adatfájlok, visszatöltés, ellenőrző, kiadási őr, váz, navigáció, Áttekintés | mind a 73 commitnak van feladata; az őr a 6. pont eredményeit adja; elrontott adatot az ellenőrző megfog |
| 2. Nyilvántartás (kész) | Roadmap, Feladatok, Munkanapló | bármely nap és feladat kattintással kibontható; a készültségi arányok kézzel utánaszámolva egyeznek |
| 3. GitHub (kész) | letöltő, CI-adatok, Statisztikák, Technika | hálózat nélkül a legutóbbi adat látszik az idejével; a tesztszámok egyeznek a CI naplójával |
| 4. Kiadás (kész, a védelem bekapcsolása hátravan) | Kiadások oldal, jóváhagyások, automatikus napló, biztonsági próba, GitHub-védelem (D4) | egy szándékosan rossz jelölt minden rétegen fennakad |

**Minden fázisban kötelező:** a tanulói app fájljai változatlanok, kivéve a `package.json` új parancsait és a lint hatókörét; a teljes
regresszió és a CI sikeres; állandó teszt őrzi, hogy az appban csak a fejlesztői panel nyithatja meg a központot, és az `admin/data` fájljaira semmi
nem hivatkozik.

**Automatikus napló:** a commitlista, a CI, az engedélyek, a jóváhagyások és az élesítések maguktól megjelennek a saját napjukon. A feladat leírását
és a napi összefoglalót a munka lezárásakor én írom meg. Az `npm run admin:check` hibát ad, ha egy commitnak nincs feladata, vagy ha egy nem csak
leírást érintő commit napján nincs a feladatáról bejegyzés, így a napló nem maradhat el észrevétlenül.

## 10. Döntések

Mind az öt elfogadva 2026-12-25-én.

| # | Kérdés | Döntés | Miért |
|---|---|---|---|
| D1 | Hol fusson? | a saját gépen, `npm run admin`; telefonra egyetlen fájlba mentett, csak olvasható pillanatkép | nem kell hozzá bejelentkezés és szolgáltató |
| D2 | Hol legyen a nyilvántartás? | ebben a repóban, a fejlesztői ágon, magánadat nélkül | együtt változik a kóddal, és visszakereshető; cserébe nyilvánosan olvasható |
| D3 | Meddig menjünk vissza? | részletes feladatok az éles verzió óta (73 commit); a korábbi 186 verzió automatikusan, feladatbontás nélkül | a régi commitokból utólag csak kitalálni lehetne, melyik feladathoz tartoztak |
| D4 | Tiltson is az őr, vagy csak jelezzen? | először jelez, a 4. fázisban a `main` védelme és a CI utáni élesítés is | a védelem a repó beállítása, azt neked kell bekapcsolnod (14. pont). Így a `main` csak olyan commitra léphet, amelyen a CI már zöld, ezért a Pages forrását nem kell átállítani |
| D5 | Kapjon minden új commit `Feladat:` sort? | igen, az 1. fázistól | enélkül a napló nem tud magától frissülni |

## 11. A 2. fázis oldalai

Mindhárom oldal csak olvas. A számítás a `derive.js`-ben van, a közös elemek a `parts.js`-ben.

| Oldal | Mit mutat | Szabály |
|---|---|---|
| Roadmap | mérföldkövek sorrendben; feladatok és részfeladatok kinyitva; mire épül és mi épül rá; mérföldkő nélküli feladatok külön | a százalék lefelé kerekít, így 100% csak akkor látszik, ha minden feladat kész |
| Munkanapló | naponként a munkák fajtánként (fejlesztés, javítás, tananyag, ellenőrzés, terv, kiadás), az aznapi tesztek és commitok | a nap budapesti idő szerinti; az a nap is szerepel, amelyről nincs összefoglaló |
| Feladatok | keresés ékezet nélkül is, azonosítóra és commitra is; szűrés projektre, típusra, státuszra, prioritásra, kiadási állapotra | elöl az áll, ami elakadt vagy folyamatban van, azon belül a fontosabb |

- **Közvetlen cím:** `#/feladatok/LL-006`, `#/naplo/2026-12-25`, `#/roadmap/alap`. A megnevezett elem kinyitva jelenik meg.
- **Projektre szűrt napló:** az a CI-futás marad benne, amelynek a commitja a projekt valamelyik feladatához tartozik.
- **GitHub-adat nélkül** a commitok és az éles állapot hiányoznak; a Munkanapló és a Feladatok oldal ezt kimondja.
- **Telefonos pillanatkép:** új modult az `admin-export.mjs` `MODULES` listájába is fel kell venni. Állandó teszt elindítja a pillanatképet, és
  minden oldalát megnyitja.

## 12. Rejtett belépés a tanulói appból (LL-048)

**Állapot (2026-12-27): minden lépés kész, a belépés a V13.179-cel éles.** Az új szabály 2026-12-25 óta él a Firebase-ben. A központot csak az a fiók
nyithatja meg, amelynek az UID-ja szerepel az `admins` gyűjteményben.

| Lépés | Ki végzi | Állapot |
|---|---|---|
| 1. Panel, szabály, tesztek a fejlesztői ágon | fejlesztés | kész |
| 2. Az új szabály élesítése és a jogosult fiók felvétele | a felhasználó, a Firebase Console-ban | kész, a tesztfiók a próba után törölve |
| 3. Próba két tesztfiókkal: egy jogosult, egy nem | a felhasználó | kész, mind a hét próba a várt eredményt adta |
| 4. Kiadás (V13.179, LL-049) | fejlesztés, a `main` ágra tétel külön engedéllyel | kész, 2026-12-27 óta éles |
| 5. A saját fiók felvétele az `admins` alá | a felhasználó, külön döntéssel | kész, 2026-12-27 |

### Hogyan működik

1. **Öt gyors koppintás** a Profil alján a verziószámra: megnyílik a Fejlesztői panel. Benne a Képernyő-diagnosztika kapcsolója, mint eddig.
2. **Központ megnyitása:** az app a Firestore `dev/registry` dokumentumát kéri. A kérésről a szabály dönt a kiszolgálón.
3. **Jogosult fióknál** megnyílik a központ, egy teljes képernyős keretben. Más fióknál a panel csak annyit ír ki, hogy nincs jogosultság.

| Ki próbálja | Mit kap |
|---|---|
| bejelentkezés nélkül | a bejelentkezéshez vezető gombot |
| más bejelentkezett fiók | elutasítást; a központ adatát és kódját sem tölti le az app |
| jogosult fiók, hálózat nélkül | nem nyílik meg, mert a jogot nem lehet ellenőrizni |
| jogosult fiók | a központot és az adatfájl feltöltését |

### Mi védi

- **A `firestore.rules` szabálya.** A `dev/registry` csak annak a fióknak olvasható és írható, amelynek az UID-ja szerepel az `admins` gyűjteményben. Az
  `admins` az appból nem olvasható és nem írható, ezért senki sem adhat jogot magának. PIN nincs, mert a böngészőben ellenőrzött PIN nem védene.
- **A UID nem kerül a repóba.** Csak a Firebase Console-ban szerepel, mert a repó nyilvános.
- **A központ elszigetelt keretben fut** (`sandbox`, `allow-same-origin` nélkül): a tanulói adatokat, a bejelentkezést és az app ablakát a böngésző sem engedi elérni.
- **Az adat csak a memóriában van.** Bezáráskor, kijelentkezéskor és fiókváltáskor eltűnik, a készülék tárába és az app gyorsítótárába nem kerül.
- **Amit nem véd:** a központ kódja nem titok, és a nyilvántartás a GitHubon ma is nyilvános. Ezért továbbra sem kerülhet bele személyes adat vagy kulcs.

### 2. lépés: teendők a Firebase Console-ban

A gombok felirata kissé eltérhet. Az új szabály csak hozzáad egy útvonalat, a tanulók mostani hozzáférését nem szűkíti.

1. **Másolat a mostani szabályról.** Firestore Database, Rules lap: a teljes szöveget mentsd el egy fájlba. Így bármikor vissza lehet állítani.
2. **Az új rész beillesztése.** A meglévő szabályt ne cseréld le. A `match /databases/{database}/documents {` sor után tedd be ezt:

```
    function isDev() {
      return request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    match /dev/registry {
      allow get: if isDev();
      allow create, update: if isDev()
        && request.resource.data.keys().hasAll(['at', 'json']) && request.resource.data.keys().hasOnly(['at', 'json'])
        && request.resource.data.at is string && request.resource.data.json is string && request.resource.data.json.size() < 1000000;
    }
```

3. **Publish.** Előtte nézd meg, hogy a `users` rész változatlan.
4. **A jogosult fiók UID-ja.** Authentication, Users lap: az első tesztfiók sorából másold ki a User UID értéket. Ha a fiók nincs a listában, előbb
   lépj be vele egyszer a helyben futó appba (3. lépés, 1. pont). Egy korábban törölt fiók új UID-ot kap, a régi nem használható. A saját fiókodat
   csak a sikeres próba után vedd fel.
5. **Felvétel.** Firestore Database, Data lap, Start collection: a gyűjtemény neve `admins`, a Document ID a kimásolt UID. Egy mező kell bele, például
   `megjegyzes` (string), `fejleszto`. A mező tartalma nem számít, neve vagy e-mail-cím ne kerüljön bele.
6. **Ellenőrzés az app nélkül.** A Rules lap Rules Playground részében egy `get` kérés a `/dev/registry` útra: a felvett UID-dal engedélyezett, más UID-dal és
   bejelentkezés nélkül elutasított.

**Visszavonás:** az `admins` alatti dokumentum törlése azonnal megszünteti a jogot. A már nyitott központ a bezárásáig látszik.

### 3. lépés: próba

1. A fejlesztői ágon `npm run admin:data`, majd `npm run serve`, és az app a `http://localhost:5599` címen.
2. A nem jogosult tesztfiókkal: öt koppintás, Központ megnyitása. A várt válasz: „Ennek a fióknak nincs fejlesztői jogosultsága.”
3. A jogosult tesztfiókkal: a panel adatfájlt kér. Az `admin/export/lexilearn-kozpont-adat.json` feltöltése után megnyílik a központ.
4. Kijelentkezéskor a központ bezárul, és a másik fiókkal belépve újra elutasítás jön.
5. Takarítás: az `admins` alól a tesztfiók dokumentumának törlése, majd a két tesztfiók `users` alatti adatainak törlése. Más UID-hoz ne nyúlj.

Az adat nem frissül magától: friss adathoz új fájl kell, a központ Frissítés gombjával.

### Ha a `dev` gyűjtemény törlődik

A `dev` gyűjteményben egyetlen dokumentum van, a `registry`, két szöveges mezővel. Mindkettő a nyilvántartás másolata, ezért biztonsági mentés nélkül is
újraépíthető. A központ felülete nem ír semmit, így csak a Firestore-ban lévő adat nem veszhet el vele.

| Mező | Tartalma | Miből készül |
|---|---|---|
| `at` | a másolat készítésének ideje | az `npm run admin:data` írja bele |
| `json`, `data` rész | a kilenc adatfájl: `settings`, `projects`, `roadmap`, `tasks`, `worklog`, `releases`, `tests`, `history`, `activity` | `admin/data/` a fejlesztői ágon |
| `json`, `snapshot` rész | az ágak, a commitok, a CI és az éles verzió állapota | git és a GitHub nyilvános adatai |

1. A fejlesztői ágon `npm run admin:data`. Elkészül az `admin/export/lexilearn-kozpont-adat.json`.
2. A jogosult fiókkal: öt koppintás, Központ megnyitása. A panel azt írja, hogy a jogosultság rendben van, de még nincs feltöltött adat.
3. Az adatfájl kiválasztása. Az app létrehozza a `dev/registry` dokumentumot, és megnyitja a központot. A Console-ban kézzel semmit nem kell létrehozni.

**Honnan tudni, hogy tényleg helyreállt?** A fejlesztői ág frissítése a Firestore-t nem érinti, ezért a felhőben lévő másolatot külön kell megnézni.

1. Az `npm run admin:data` a végén kiír egy azonosítót (`XXXX-XXXX-XXXX-XXXX`) és a darabszámokat.
2. A telefonon zárd be az appot, nyisd meg újra, és nyisd meg a központot **feltöltés nélkül**. Amit így mutat, az csak a Firestore-ból jöhet.
3. A Technika oldal alján, „A nyilvántartás ezen a képernyőn” részben ugyanannak az azonosítónak kell állnia. Egyetlen betű eltérésénél is más.

Ez a rész a V13.180 óta van meg az éles központban.

A visszaépítést három próba őrzi: az emulátorban a törölt dokumentum helyére feltöltött adat betűre azonos, és más dokumentum nem változik; a böngészőben a
törlés, a feltöltés és az újranyitás után az azonosító egyezik; a hiányos másolat azonosítója eltér. Ezek teszt-felhővel futnak, az éles Firestore-t nem érik el.

A `users` (tanulói haladás), az `admins` és a szabály a `dev` gyűjteménytől független. Ha az `admins` is törlődött, előbb a 2. lépés 4. és 5. pontja kell.

### A próba eredménye (2026-12-25, valódi Firebase, `ccd8f64`)

| Próba | Eredmény |
|---|---|
| Rules Playground, `get /dev/registry` | a jogosult fiók engedélyezett; a másik fiók és a bejelentkezés nélküli kérés elutasított |
| Nem jogosult fiók | elutasítás, a központ nem nyílt meg |
| Jogosult fiók | feltöltés után mind a hét oldal megnyílt, újranyitáskor is, új feltöltés nélkül |
| Kijelentkezés, majd a másik fiók | a nyitott központ bezárult, utána elutasítás |
| Kikapcsolt böngészőhálózat | nem nyílt meg, a panel internetkapcsolatot kért |
| Tanulói szinkron | egy szó haladása újratöltés után és a felhőben is megvan |
| Képernyő-diagnosztika | be- és kikapcsolható |

Az éles címen, valódi telefonon (2026-12-27): a jogosult fiókkal az adatfájl feltöltése után megnyílt a központ, és újranyitáskor feltöltés nélkül is.

### Mi kerül a kiadásba (V13.179 óta)

- **A központból csak a felület fájljai:** `admin/index.html`, `admin/css/dashboard.css` és az `admin/js` mappa (V13.179: kilenc, V13.180: tizenöt fájl). Nélkülük a keret üres volna.
- **Kimarad:** a nyilvántartás (`admin/data`), a szerver, az ellenőrző, az őr, a hozzájuk tartozó tesztek és ez a leírás. A kiadott tesztek kitalált
  mintaadattal futnak (`tests/fakes/dev-pack.js`), és őrzik, hogy az `admin/` mappában más fájl ne lehessen.
- **Az őr név szerinti kivétellel engedi át** (6. pont). A `belepes` zárolás a kiadással megszűnt. A felület fájljait
  a következő kiadásokban is név szerint kell engedélyezni.

## 13. A 3. fázis oldalai (LL-044)

A számítás a `stats.js`-ben van, külön a rajzolástól (`charts.js`), ezért kézzel ellenőrizhető adattal tesztelhető.

| Oldal | Mit mutat | Szabály |
|---|---|---|
| Statisztikák | Aktivitás, Lezárt feladatok, Tesztek, Átfutás, Feladatok állapota, Mérföldkövek, Hibák | szűrés időszakra és projektre; amelyik ábrára a szűrő nem hat, ott ez ki van írva |
| Technika | ágak és eltérésük a `main` ágtól, tesztszámok az éles és a fejlesztői ágon, CI-futások feladatonként, verziók, adattárolást érintő változások | a hosszú listákból az első öt sor látszik, a többi kinyitható |

- **Minden ábra ugyanabból áll:** kiemelt szám, egy mondat arról, mit jelent, az ábra, „Adatok táblázatban”, a forrás és az ideje.
- **Az értékek billentyűzettel is elérhetők:** az ábrára lépve a nyilak, a Home és az End léptet, az Escape bezárja a buborékot.
- **Átvezetett commit:** a kiadáshoz új commitként átvitt javítást a Technika oldal kimondja, így nem látszik hiányzó munkának.
- **Adattárolást érintő változás:** a mentést, a szinkront, a mentésfájlt és a Firestore-szabályt kezelő fájlok módosítása. Az érintettség a fájlnévből
  látszik, nem jelenti, hogy a mentett adat formája is változott.

### A letöltő

- **Csak sikeres letöltés írja felül a `github.json`-t.** Hálózat nélkül a legutóbbi adat marad, a saját idejével.
- **Az ágak eltérését a GitHub számolja.** Ami nem változott az előző letöltés óta, azt nem kéri le újra: az első futás kb. 4, a további 2 másodperc.
- **A központ saját kódja nem kiadandó.** Az a kész feladat, amelynek minden commitja csak ezt vagy leírást érint, „nincs kiadandó”. Korábban az LL-047
  emiatt tévesen „kiadásra vár” állapotban állt.

### Ha az éles központ is megkapja

Az adatfájl és a kód külön frissül. Az éles központ megnyitja az új adatfájlt, és a két oldalon továbbra is a vázat mutatja; az új kód a régi adatfájlt is
megnyitja, a hiányzó mezők helyén „nincs adat” áll. A kiadáshoz a név szerinti kivételbe (6. pont) hat új fájl kell: `stats.js`, `charts.js`,
`statistics.js`, `tech.js`, és a 4. fázisból `gate.js` és `releases.js`.

## 14. A 4. fázis: Kiadások és a `main` előtti kapu (LL-045)

### A kiadás útja

| # | Lépés | Ki végzi | Mikor teljesül |
|---|---|---|---|
| 1 | Jelölt | én, külön `release/v…` ágon, a te kérésedre | a kijelölt commit a GitHubon az ág vége |
| 2 | Az éles verzióra épül | gép | a jelölt alapja a mostani `main` |
| 3 | Kiadási őr | gép | a jelöltön most lefuttatva nincs tiltott vagy zárolt tartalom |
| 4 | Teljes CI | GitHub | pontosan ezen a commiton mind az öt tesztcsoport sikeres |
| 5 | Jóváhagyás | te | a jóváhagyásod pontosan ezt a commitot nevezi meg |
| 6 | Élesben | én, a jóváhagyásod után | a `main` tartalmazza a jelöltet |
| 7 | Ellenőrzés élesítés után | GitHub és én | a `main` saját CI-je is sikeres |

- **Az első öt lépés a kapu.** A `npm run release:gate` csak akkor ad engedélyt, ha mind teljesül. A Kiadások oldal ugyanezzel a számítással dolgozik.
- **A kapu nem hisz a feljegyzett eredménynek.** Az őrt újra lefuttatja, a `main` és a kiadási ág végét pedig a GitHubtól kérdezi meg. Ha a GitHub nem
  érhető el, zárva marad.
- **A kapu csak olvas.** A `main` ágat nem lépteti, jóváhagyást nem ír, és az oldalon sincs ilyen gomb.

### Kiadások oldal

- **Következő kiadás:** a hét lépés állapota és a módosított fájlok. Ha nincs jelölt, azt mondja meg, mennyi kész feladat vár.
- **Mi mehet ki, és mi nem:** Tesztelésre vár, Kiadásra vár, Jóváhagyva, Éles, Kizárt. Minden feladat egy oszlopban áll, indokkal.
- **A kiadási őr** rétegenként, a tételekkel, a név szerinti kivételekkel és a zárolt fájlokkal.
- **Jóváhagyások:** külön a kiadásra, külön a fejlesztésre szólók. **Kiadási előzmények:** lépések, visszaállási pont, feladatok.

### A `main` védelme: 2027-01-02 óta bekapcsolva

A szabályt a tulajdonos töltötte be. A GitHubról visszaolvasva aktív, a `main` ágra érvényes, megegyezik az előkészített fájllal, és senkinek nincs
kivétele. A repó beállítását csak a tulajdonos módosítja. Ha egyszer újra be kell tölteni:

1. Töltsd le a [`.github/main-vedelem.json`](../.github/main-vedelem.json) fájlt a fejlesztői ágról.
2. A GitHubon: Settings, Rules, Rulesets, New ruleset, Import a ruleset, majd válaszd ki a fájlt.
3. Nézd meg, hogy az Enforcement status Active, a célág az alapértelmezett ág, és négy kötelező ellenőrzés látszik. Utána Create.
4. A következő `npm run admin` után a Kiadások oldalon „Bekapcsolva” áll.

| Szabály | Mit jelent |
|---|---|
| Az előzmény nem írható át | nincs force push a `main` ágra |
| Az ág nem törölhető | |
| Négy kötelező ellenőrzés | a `main` csak olyan commitra léphet, amelyen a három CI-feladat és a „Kiadási őr” is zöld |

- **A „Kiadási őr” ellenőrzést a `kiadasi-or.yml` írja a jelölt commitjára,** a fejlesztői ágra érkező minden push után. Csak akkor zöld, ha a kapu nyitott.
  Ha nincs élesítésre váró jelölt, semmit nem ír. Kódot és ágat nem módosít, titkot nem kap.
- **Kivétel nincs beállítva,** így rád és rám is érvényes. Vészhelyzetben a szabályt a Rulesets oldalon lehet kikapcsolni.
- **Visszaállás a védelem mellett:** a `main` nem léptethető vissza, ezért a korábbi állapotot új commit hozza vissza, ugyanezen az úton.
- **Csak a `main` ágat védi.** A fejlesztői ágra, és így a nyilvántartásba írt jóváhagyásra nem vonatkozik: azt az írási jog szabályozza (`AGENTS.md`).
- **Amit nem próbáltunk ki:** hogy a GitHub valóban visszautasít-e egy hiányos commitot, mert ahhoz a `main` ágra kellene feltölteni. Az első éles
  próbája a következő kiadás. A fájl és a munkafolyamatok egyezését teszt őrzi.

### A szándékosan rossz jelöltek próbája

Az `tests/admin/gate-git.test.js` egy ideiglenes, valódi git-tárolóban, a kapu igazi programjával építi fel a rossz jelölteket. Az elmentett őr-eredmény
mindegyiknél „rendben”, a kapu mégis megállítja őket.

| Réteg | Mivel próbálja kijátszani |
|---|---|
| Nyilvántartás | feladat nélküli commit, nem létező feladat, spanyol feladat commitja, le nem zárt feladat, később törölt spanyol fájl |
| Útvonal | spanyol fájl japán feladat alatt, pilotfájl, a nyilvántartás adata, kivétel spanyol fájlra |
| Szöveg | spanyol szöveg egy közös fájlban |
| Előzmény | nem az éles verzióra épül, nem az alapja folytatása |
| CI | nem futott, elbukott, hiányos, egy korábbi commité |
| Jóváhagyás | hiányzik, másik commitra szól, nem nevez meg commitot, csak fejlesztési engedély van, utána új commit került az ágra |
| Környezet | az ág nincs a GitHubon, a GitHub nem érhető el, hibás nyilvántartás |

A tesztek élességét 15 szándékos programhiba igazolja: mindegyikre legalább egy teszt elbukott.
