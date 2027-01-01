# HB-04: Ha a mentést végző könyvtár nem töltődik le, az app üres haladással indul

- **Állapot:** kijavítva a fejlesztői ágon a felhasználó engedélyével (2027-01-01). **Kiadásra nincs engedélye, az éles appban a hiba még megvan.**
  A teljes helyi ellenőrzés és a CI zöld (`4b9d120`). A javítás teszt-felhővel van ellenőrizve, valódi Firebase-szel nincs.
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

## Korlátok

- Valódi Firebase-szel és valódi fiókkal nincs kipróbálva, csak teszt-felhővel. Kiadás előtt érdemes.
- Ha a tár tartósan sérült, az app azon a böngészőn nem indul el. A kiút a visszaállító lap mentésfájlból, vagy egy másik böngésző vagy eszköz a felhőből.
- A már az éles V13.180-on előforduló hibát ez csak a kiadása után szünteti meg.
- A használat közben betelő tárhely (kvóta) jelzése nem része ennek a hibajegynek.
