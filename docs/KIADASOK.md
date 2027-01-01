# LexiLearn: kiadási jegyzetek

## V13.180.1 (kiadásra előkészítve: 2027-01-01)

Javító kiadás, egyetlen hibajavítással: az app a mentett haladás nélkül többé nem indul el. Új funkció nincs benne.

### A tanulóknak

- **A haladásod biztonságban marad, ha a tárhely hibázik:** ha az app nem tudja beolvasni a mentett adataidat, nem indul el üresen, hanem megmondja, mi
  történt, és újra lehet próbálni. Korábban ilyenkor üres haladás látszott, és egy ritka hibánál ez a jó adat helyére is kerülhetett.
- **A haladásod változatlan:** a szavaid, az ismétléseid, a konzisztenciád és a statisztikáid ugyanazok maradnak. Az app magától frissül.
- **Javaslat frissítés előtt:** tölts le egy biztonsági mentést minden eszközödön (Profil, Adatok, Biztonsági mentés, Mentés letöltése).
- **Ha mégis a hibaképernyőt látod:** koppints az Újrapróbálom gombra. A böngésző adatait ne töröld, és az appot ne telepítsd újra.

### Technikai részletek (HB-04)

- **Hiba:** a `loadState` elnyelte az olvasás hibáját, és az app az alapszókinccsel, haladás nélkül indult. Ha a tár közben írható maradt, a következő mentés a
  jó adat helyére írt. Mérve a V13.180-on, teszt-felhővel: egyetlen elbukott olvasás (`lexi_settings`) után a 40 tanult szóból helyben és a felhőben is 0
  maradt.
- **Saját könyvtár:** a localForage 1.10.0 a `vendor/` mappából jön, nem a cdnjs-ről. Bájtra ugyanaz a fájl, mint eddig, a tár helye és formátuma nem változik.
- **Ellenőrzés az első olvasás előtt:** `js/core/store-check.js`. Hibánál hibaképernyő jön (`js/ui/store-error.js`), és semmi sem írható: sem helyi mentés, sem
  fiókváltás, sem szinkron.
- **Szinkron:** ha az egyeztetés helyi adata nem olvasható, a kör elbukik, és később újrapróbálkozik. Korábban üres alappal fésült össze.
- **Régi mentésformátumok:** az átalakítás a szavakat írja utoljára, a régi példányt csak a végén törli. Megszakadás után elölről kezdhető.
- **Visszaállító lap:** ugyanezzel az ellenőrzéssel dolgozik. Hibás tárnál nem ír üres állapotot, és letiltja a letöltést és a visszaállítást.
- **Adatok:** a tárolt és a felhőbe írt adatok formátuma nem változott, átalakítás nem fut. A V13.180-ra adatvesztés nélkül vissza lehet állni, a két verzió
  mentésfájljai egymásban is visszatölthetők.
- **Nem változott:** az ismétlés ütemezése (FSRS), a napi keretek, a tananyag, a fejlesztői központ és a Firestore szabálya.
- **Korlát:** ha a tár tartósan sérült, az app azon a böngészőn nem indul el. A kiút egy mentésfájl a visszaállító lapon, vagy egy másik eszköz a felhőből.
- **Nem ellenőrzött:** valódi Firebase-szel és valódi telefonon. A próbák helyben futó appal, valódi böngésző-tárhellyel és teszt-felhővel történtek.

## V13.180 (kiadásra előkészítve: 2026-12-27)

A fejlesztői központ három új oldala. A tanulói alkalmazásban csak a verziószám változik.

### A tanulóknak

- **Nincs teendőd,** az app magától frissül. A tanulás menete, a szavaid, az ismétléseid, a konzisztenciád és a statisztikáid ugyanazok maradnak.

### Technikai részletek (LL-044, LL-045)

- **Kiadások:** a következő kiadás feltételei lépésenként, a feladatok öt oszlopban, az őr eredménye, a jóváhagyások és az előzmények. Csak mutat.
- **Statisztikák és Technika:** aktivitás, átfutás, tesztszámok, ágak, CI-futások, verziók. Minden ábrának van táblázata.
- **Munkanapló:** az engedélyek, a jóváhagyások és az élesítések maguktól megjelennek.
- **A feltöltött másolat azonosítója** a Technika oldal alján áll. Ha egyezik az adatfájléval, a felhőben lévő nyilvántartás teljes és friss.
- **Fájlok:** az `admin/` mappában hat új és hét módosult fájl, összesen 17. A nyilvántartás és az eszközei továbbra sincsenek a kiadásban.
- **Kiadás után a jogosult fiókkal** egy friss adatfájlt kell feltölteni. A korábban feltöltött is megnyílik, de az új oldalak egy részén adat helyett üzenet áll.
- **A megnyitott központ** a böngésző gyorsítótára miatt legfeljebb tíz percig a régi fájlokat is használhatja. Ha hibásan nyílik meg, elég később újra megnyitni.
- **Adatok:** a tanulói adatok formátuma a gépen és a felhőben változatlan, átalakítás nem fut. A V13.179-re adatvesztés nélkül vissza lehet állni.
- **Firestore-szabály:** nem változott, a Console-ban nincs teendő.
- **Nem ellenőrzött:** az új oldalak valódi telefonon és az éles címen. A próba asztali böngészőben, a helyben futó appal és teszt-felhővel történt.

## V13.179 (kiadásra előkészítve: 2026-12-25)

Egyetlen új funkció: rejtett fejlesztői belépés. A tanulás menetében semmi nem változik.

### A tanulóknak

- **Nincs teendőd,** az app magától frissül. A szavaid, az ismétléseid, a konzisztenciád és a statisztikáid ugyanazok maradnak.
- **Képernyő-diagnosztika:** a Profil verziószámára öt gyors koppintás most a Fejlesztői panelt nyitja, a kapcsoló ezen belül van. Korábban a koppintás
  rögtön kapcsolta.

### Technikai részletek (LL-048)

- **Fejlesztői panel:** `js/app/dev-panel.js`. A központ csak akkor nyílik meg, ha a Firestore szabálya kiadja a `dev/registry` dokumentumot. Más fióknál a
  központ kódja sem töltődik le.
- **A központ kódja:** `admin/index.html`, `admin/css`, `admin/js`, 11 fájl. Elszigetelt keretben fut, csak olvas. A nyilvántartás adatfájljai nincsenek
  a kiadásban.
- **Firestore-szabály:** az új rész 2026-12-25 óta él a Firebase-ben, a kiadáshoz a Console-ban nincs teendő. A `users` rész nem változott.
- **Adatok:** a tanulói adatok formátuma a gépen és a felhőben változatlan, átalakítás nem fut. A V13.178.1-re adatvesztés nélkül vissza lehet állni.
- **Kiadáskor még senkinek nincs jogosultsága:** az `admins` gyűjtemény üres. Fiókot felvenni külön lépés: [BIZTONSAG.md](BIZTONSAG.md), Fejlesztői központ.
- **Nem ellenőrzött:** a belépés telefonon és az éles címen. A próba asztali böngészőben, a helyben futó appal történt.

## V13.178.1 (kiadásra előkészítve: 2026-12-25)

Javító kiadás, egyetlen hibajavítással. Új funkció nincs benne.

### A tanulóknak

- **Napi feladatok két eszközön:** ha ugyanazzal a fiókkal két eszközt használsz, mostantól mindkettőn ugyanazok a napi feladatok látszanak. Korábban
  előfordult, hogy a telefon és a gép más témájú feladatot mutatott, és folyamatosan felülírták egymást.
- **A haladásod változatlan:** a szavaid, az ismétléseid, a konzisztenciád és a statisztikáid ugyanazok maradnak. Teendőd nincs, az app magától frissül.
- **Ha a két eszköz ugyanaznap eltérő témájú feladatot kapott:** feladatonként az marad meg, amelyikben előrébb jársz. Azonos haladásnál a két eszköz
  egyikének témája marad.

### Technikai részletek (HB-03)

- **Hiba:** az összefésülés a napi feladatokat csak típus és célszám szerint hasonlította össze. Eltérő témánál, vagy ha az „5 helyes válasz 30 mp alatt”
  feladat a két eszközön máskor indult, egyenlő haladásnál mindkét eszköz a sajátját tartotta meg, és vég nélkül írta vissza a felhőbe.
- **Javítás:** `mergeQuest` a `js/core/merge.js`-ben. Egy feladat mindig egészben, a saját témájával marad: a kész a félkésszel szemben, egyébként a
  haladottabb. Egyenlőnél a felhőé, hacsak az a közös alap óta nem változott.
- **Vegyes verziók:** elég, ha a két eszköz közül az egyik frissült, a felülírás akkor is megáll.
- **Adatok:** a tárolt és a felhőbe írt adatok formátuma nem változott, átalakítás nem fut. A V13.178 a V13.178.1 adatait is olvassa, így a visszaállás
  is adatvesztés nélküli.
- **Nem változott:** az ismétlés ütemezése (FSRS), a napi keretek, a feladatok sorsolása és a tananyag.
- **Ellenőrzés:** az írási ciklus teszt-felhővel mérve, valódi Firebase-en nem.
