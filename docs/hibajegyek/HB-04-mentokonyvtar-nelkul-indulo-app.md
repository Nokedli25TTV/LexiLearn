# HB-04: Ha a mentést végző könyvtár nem töltődik le, az app üres haladással indul

- **Állapot:** nyitott. A felhasználó 2027-01-01-jén hagyta jóvá a felvételét, külön, későbbi feladatként. Javítás még nem készült.
- **Érintett:** minden nyelv, mert a haladást mindenhol a LocalForage írja és olvassa.
- **Hol:** `index.html` és `recover.html` (a könyvtár a cdnjs-ről jön), `sw.js` (`STATIC_ASSETS`), `loadState` (`js/core/storage.js`), `settleAccount` (`js/app/accounts.js`).
- **Súlyosság:** közepes. Ritka, és a korábbi haladás a próbában sértetlen maradt, de az akkori gyakorlás elvész, és az üzenet félrevezető.
- **Hogyan derült ki:** a `41d2c2d` CI-futásában (52337571526, első próbálkozás) a böngészős próba 222 lépéséből egy elbukott, mert egy lap betöltésekor
  megszakadt a könyvtár letöltése (`net::ERR_CONNECTION_CLOSED`). Az újrafuttatás zöld volt.

## Jelenség

Ha a `localforage.min.js` nem érkezik meg, a `localforage` név nem létezik. A betöltés kivételbe fut, a `loadState` ezt elkapja, és az app az alapszókinccsel,
haladás nélkül indul el. Bejelentkezett tanulónál ez látszik: „A fiókváltás nem sikerült. Töltsd újra az oldalt.” A mentés hibája csak a konzolra kerül.

A service worker telepítés után a saját gyorsítótárából adja a könyvtárat, ezért a hiba főleg az első megnyitásnál, vagy akkor jön elő, ha a telepítéskor a külső fájl
nem került a gyorsítótárba (ezt a telepítés hibája nem állítja meg).

## Mérés (2026-12-28, eldobható próba a teljes appal és teszt-felhővel)

| | könyvtár nélkül | kontroll, működő tárral |
|---|---|---|
| a felhő dokumentumai a belépés és egy kért szinkron után | bájtra azonosak, nincs új írás | változtak, két új írás |
| mentés | nem történik meg, a tanuló nem kap róla jelzést | rendben |

A feltöltést az állítja meg, hogy a szinkron előbb sikeres helyi mentést kér. Nem bejelentkezett tanulóval és valódi Firebase-szel ez nincs kipróbálva.

## Elfogadási feltételek

1. Saját, verziózott LocalForage-példány a tárolóban, CDN-függőség nélkül, a `recover.html`-ben is.
2. Ha a tároló betöltése nem sikerül, az alkalmazás nem indul el üres haladással.
3. Ilyenkor egyértelmű hibaüzenet és újrapróbálkozási lehetőség látszik.
4. A felhőszinkron érvénytelen vagy be nem töltött helyi állapotból soha nem ír.
5. A meglévő tanulói adatok megmaradnak: frissítés régi verzióról, a tár tartalma előtte és utána azonos.
6. Állandó offline és hálózati hibás tesztek, köztük a fenti próba; előbb bukó tesztként, utána a javítás.

**Határ:** külön feladat, az LL-035-be nem keveredik; kizárólag a fejlesztői ágon. A könyvtár változata a cseréhez nem frissül, hogy a tárolt adat formátuma biztosan ugyanaz maradjon.
