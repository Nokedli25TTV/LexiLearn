# LexiLearn: kiadási jegyzetek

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
