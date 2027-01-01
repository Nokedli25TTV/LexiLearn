# HB-04: Ha a mentést végző könyvtár nem töltődik le, az app üres haladással indul

- **Állapot:** kijavítva a fejlesztői ágon a felhasználó engedélyével (2027-01-01, `4b9d120`). A javító kiadás jelöltje elkészült a
  `release/v13.180.1` ágon (`dff0aa4`, lásd „Átültetés az éles kódra”). **A `main` változatlan, az éles appban a hiba még megvan**, az élesítés külön
  jóváhagyást kér. Valódi Firebase-szel nincs kipróbálva; a próba forgatókönyve: [HB-04-firebase-proba.md](HB-04-firebase-proba.md).
- **Érintett:** minden nyelv, mert a haladást mindenhol a LocalForage írja és olvassa.
- **Hol:** `index.html` és `recover.html` (a könyvtár a cdnjs-ről jött), `sw.js` (`STATIC_ASSETS`), `loadState` (`js/core/storage.js`), `firebase-sync.js`.
- **Súlyosság:** a felvételkor közepes, a mérés után magas. Ritka, de a tár egyes hibáinál a korábbi haladás is sérülhetett, helyben és a felhőben is.
- **Hogyan derült ki:** a `41d2c2d` CI-futásában (52337571526, első próbálkozás) a böngészős próba 222 lépéséből egy elbukott, mert egy lap betöltésekor
  megszakadt a könyvtár letöltése (`net::ERR_CONNECTION_CLOSED`). Az újrafuttatás zöld volt.

## Jelenség

Ha a `localforage.min.js` nem érkezett meg, a `localforage` név nem létezett. A betöltés kivételbe futott, a `loadState` ezt elkapta, és az app az
alapszókinccsel, haladás nélkül indult el. Bejelentkezett tanulónál ez látszott: „A fiókváltás nem sikerült. Töltsd újra az oldalt.” A mentés hibája csak a
konzolra került.

A service worker telepítés után a saját gyorsítótárából adta a könyvtárat, ezért a hiba főleg az első megnyitásnál jött elő, vagy akkor, ha a telepítéskor a
külső fájl nem került a gyorsítótárba.

## Mérés a javítás előtt

Hiányzó könyvtárral (2026-12-28): a tár és a felhő sértetlen maradt, de az akkori gyakorlás nem mentődött, és a tanuló nem kapott róla jelzést.

A javítás közben (2027-01-01) kiderült, hogy **a tár más hibáinál a helyzet rosszabb volt.** Ugyanaz az elnyelt kivétel, de itt a mentés működött:

| A hiba | Mi történt a régi kódon |
|---|---|
| az IndexedDB nem nyílik meg, a könyvtár szó nélkül a localStorage-ra vált | az app üresen indult, a tartalék tárba írt, és a felhő is változott |
| a beállítások egyszer nem olvashatók | az app üresen indult, a mentés felülírta a jó adatot: egy meglévő csillag helyben és a felhőben is elveszett |
| a szavak vagy a statisztika sérült, illetve egyszer nem olvasható | az app üresen indult, írt a tárba, és a felhő is változott |

## Javítás

1. **Saját könyvtár:** `vendor/localforage-1.10.0.min.js`, a kiadott 1.10.0 bájtra pontos másolata, a licenccel. Ugyanaz a változat, mint eddig, ezért a tár
   helye és formátuma nem változik. Az app, a visszaállító lap és a service worker is ezt használja, a cdnjs-re nincs hivatkozás.
2. **Ellenőrzés az első olvasás előtt** (`js/core/store-check.js`): megvan-e a könyvtár, megnyílt-e az IndexedDB, és olvasható-e az adat.
3. **Hibás tárral az app nem indul el** (`guardStart`, `js/ui/store-error.js`). A képernyő megmondja az okot, azt, hogy semmi sem törlődött, és ad egy
   Újrapróbálom gombot. Olvasási hibánál a visszaállító lapra is mutat. Lassú betöltésnél 10 mp után várakozást kér, és magától eltűnik.
4. **A betöltésig semmi sem írható** (`loaded`, `js/core/storage.js`): sem helyi mentés, sem fiókváltás, sem szinkron. Hibás indulás után ez végig így marad.
5. **A szinkron közben elbukó olvasás** (közös alap, jegyzék) a kört sikertelenné teszi, és magától újrapróbálkozik. Korábban üres alappal fésült össze.
6. **A régi formátumok átalakítása** a szavakat írja utoljára, és a régi mentést csak a kész átalakítás után törli.
7. **A visszaállító lap** ugyanezzel az ellenőrzéssel dolgozik: hibás tárnál nem ír „üres” állapotot, és a letöltés meg a visszaállítás le van tiltva.

## Elfogadási feltételek

| # | Feltétel | Mi igazolja |
|---|---|---|
| 1 | Saját, verziózott példány CDN nélkül, a `recover.html`-ben is | `tests/vendor.test.js`, `tests/sw.test.js`; az offline és a böngészős próba a cdnjs-t letiltja |
| 2 | Sikertelen betöltéskor nem indul el üres haladással | `tests/store-failure.test.js`; böngészőben `ONLY=store` |
| 3 | Egyértelmű hibaüzenet és újrapróbálkozás | ugyanott; három szélességen, két témában |
| 4 | A szinkron érvénytelen vagy be nem töltött állapotból nem ír | ugyanott és `tests/store-start.test.js`: a teszt-felhő betűre változatlan |
| 5 | A meglévő adatok megmaradnak, frissítéskor is | a `storage-format` tesztek változatlan mintával; az alábbi frissítési próba |
| 6 | Állandó offline és hálózati hibás tesztek, előbb bukóként | a javítás nélküli kódon a 33 új tesztből 29 bukik (`store-failure`, `store-start`), a javítással mind zöld |

**Frissítési próba** (2027-01-01, eldobható, valódi böngésző service workerrel): az éles V13.180-on gyűjtött haladás (40 szó 1020 jó válasszal, 7 csillag, 5 angol
szó, egy saját lista, napi napló) a fejlesztői változatra frissítve, újratöltve, offline, majd vissza az éles változatra is hiánytalanul megvan. A cdnjs a
frissítéstől le volt tiltva, az új változat egyszer sem kérte.

**Menet közben talált teszthiba:** a teljes ellenőrzésben egyszer elbukott a „két fiók egy eszközön” böngészős lépés (1 tiltott kérés). Az ok a teszt-felhő
volt, nem az app: a fiók váltása és az app értesítése közé beférhetett a régi fiók figyelőjének egy lekérdezése. Ez a javítás nélküli kódon ugyanígy
előidézhető. A csonk (`tools/browser-cloud.mjs`) most egy lépésben vált és értesít; ha az app valóban futva hagyja a régi figyelőt, a lépés továbbra is bukik.

## Átültetés az éles kódra (V13.180.1, LL-060)

A jelölt két commit az éles `0d7182c` fölött: `f4ff980` (a javítás, a tesztek, az eszközök és a leírások) és `dff0aa4` (verzió, kiadási jegyzet). A
`4b9d120` nem alkalmazható rá közvetlenül, mert a fejlesztői ág tárolója és szinkronja a spanyol miatt adatcsoportokra van bontva. Ami nem azonos, az kézzel
készült, és az alábbi lista minden eltérést felsorol. Az összevetés fájlonként, a két változtatás soraival történt.

| Fájl | A fejlesztői javításhoz képest | Miért |
|---|---|---|
| `js/core/store-check.js`, `js/ui/store-error.js`, `js/main.js`, `style.css`, `sw.js`, `recover.html`, `eslint.config.js`, `vendor/` | ugyanaz a változtatás | nem függ az adatcsoportoktól |
| `index.html` | ugyanaz, más `?v=` számmal | a két ág verziója eltér |
| `js/core/storage.js` | kézzel: egyetlen tár, rögzített kulcsok; `openSaved`, `readSaved` és `migrateOldSave` a `openGroup`, `readCore` és `settleLoaded` helyett | az éles kódban nincs adatcsoport, a viselkedés ugyanaz |
| `js/core/local-store.js` | kézzel: a szavak utoljára íródnak, a `words` és a `rev` rögzített kulcsával | ugyanaz az ok |
| `firebase-sync.js` | kézzel: egy szinkronkör (`connect(user)`), nem nyelvi csoportonként egy | ugyanaz az ok; a sikertelen kör itt is magától ismétlődik |
| `js/app/accounts.js` | nem változott | a fejlesztői változtatás csak a második (spanyol) csoport váltását védte; az éles `refreshLocal` maga kezeli a hibát |
| `tests/harness/page.js`, `tests/harness/env.js`, `tests/vendor.test.js`, `tests/sw.test.js` | ugyanaz a változtatás | |
| `tests/harness/boot.js` | ugyanaz; egy itt soha nem létező sor törlése maradt ki | |
| `tests/store-failure.test.js`, `tests/store-start.test.js` | nyolc sorban a csoport neve nélkül hív | a `saveWords('core')` az élesben `saveWords()` |
| `tools/browser-check.mjs` | az új `store` csoport ugyanaz; a kontrasztmérő változatlan szöveggel feljebb került | a fejlesztői ágon már ott volt; enélkül a csoport egyik lépése elbukott |
| a többi eszköz, `README.md`, `DESIGN.md`, `PRODUCT.md`, `docs/BIZTONSAG.md` | ugyanaz a változtatás | |
| `docs/FEJLESZTES.md` | a spanyol és a fejlesztői ág hivatkozásai nélkül | |
| `tools/admin-git.mjs`, `.claude/rules/`, `docs/hibajegyek/`, `admin/data/` | kimaradt | nincs az éles ágon |

Nem változott: az FSRS, az összefésülés (`js/core/merge.js`), a tananyag, a lektorált olvasmányok, a `firestore.rules`, a tárolt adat kulcsai és alakja.

### Ugyanaz a hiba a régi és a javított kódon

Az új 33 indulási tesztből az érintetlen `0d7182c` kódon **29 bukik**, a jelöltön mind zöld. A tesztek szándékosan elrontott változatokon is jeleznek: a
belépés újrapróbálása nélkül 1, a mentési zár nélkül 10, a szavak utolsóként írása nélkül (és elnyelt jegyzékhibával) 5 bukik.

Valódi böngészőben, valódi IndexedDB-vel és teszt-felhővel, belépve. Kiinduló állapot helyben és a felhőben is: 40 tanult szó, 10 csillag, 20 nap, 3 kör;
a hibás indulás után egy csillagozás következik. Kapcsolat nélkül ugyanez az eredmény.

| Az indulás hibája | V13.180 (éles) | V13.180.1 (jelölt) |
|---|---|---|
| a könyvtár nem töltődik le | 0 szóval indul, az új csillag elvész | hibaképernyő, minden változatlan |
| az adatbázis nem nyílik meg | 0 szóval indul | hibaképernyő, minden változatlan |
| a beállítások egyszer nem olvashatók | 0 szóval indul, **utána helyben és a felhőben is 0 szó, 1 csillag, 0 nap, 0 kör marad** | hibaképernyő, minden változatlan |
| a szavak, a statisztika vagy a fiókok listája egyszer nem olvasható | 0 szóval indul, az adat ebben a mérésben végül megmaradt | hibaképernyő, minden változatlan |
| a szinkron alapja nem olvasható | 40 szóval indul, nincs veszteség | ugyanaz |

**Az éles V13.180-on a veszteséghez a tanulónak semmit sem kell tennie** (külön mérés, 2027-01-01, belépve, teszt-felhővel, 12 tanult szóval): a beállítások
egyetlen olvasási hibája után az app 0 szóval indult, és 12 másodpercen belül, érintés nélkül, a helyi tár és a felhő is 0 szóra váltott; újranyitva sem jött
vissza. Ugyanez a szavak és a statisztika egyszeri hibájánál nem veszített adatot. A javított kiadásig ezért csak a letöltött mentésfájl véd.

### Frissítés, visszaállás, mentésfájl (a jelölt kódján)

Mezőről mezőre összevetve, valódi böngészőben:

- **Vendég, service workerrel:** V13.180 → V13.180.1, közben a cdnjs elérhetetlen; újratöltve, offline, offline tanulással; vissza V13.180-ra, majd újra
  előre. 40 kártya, 1020 jó válasz, 7 csillag, 5 angol szó, 20 nap, 3 kör: betűre azonos, csak a módosítások belső számlálója lép.
- **Két fiók egy böngészőben:** frissítéskor 0 felhőírás; fiókváltás és visszaállás után mindkét fiók azonos.
- **A frissítés közben megszakadó letöltés:** hibaképernyő, az adat betűre azonos; a hiba elmúltával magától helyreáll.
- **Mentésfájl:** a régi és az új app, illetve visszaállító lap mentése mind a nyolc párosításban hiánytalanul visszatölthető.
- **Régi formátum** (V9 localStorage, V10 egy objektum): a két változat azonos eredménnyel alakítja át.
- **A GitHub Pages felállásában** (almappa): az app és a visszaállító lap offline is elindul, hiányzó fájl és cdnjs-kérés nincs.

## Korlátok

- Valódi Firebase-szel és valódi fiókkal nincs kipróbálva, csak teszt-felhővel. A forgatókönyv kész: [HB-04-firebase-proba.md](HB-04-firebase-proba.md).
- Telefonon nincs kipróbálva, csak asztali Chromiumban, telefonméretben.
- Ha a tár tartósan sérült, az app azon a böngészőn nem indul el. A kiút a visszaállító lap mentésfájlból, vagy egy másik böngésző vagy eszköz a felhőből.
- Az éles V13.180-on a hiba a V13.180.1 kiadásáig megmarad; az addig már elveszett haladást a javítás nem hozza vissza.
- A használat közben betelő tárhely (kvóta) jelzése nem része ennek a hibajegynek.
