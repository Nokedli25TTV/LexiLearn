# HB-03: Két eszköz eltérő témájú napi feladatai vég nélkül felülírják egymást a felhőben

- **Állapot:** rögzítve, nincs javítva, döntésre vár. A javítás a tanulói alkalmazást érinti, ezért külön engedélyt kér.
- **Érintett:** az angol, japán, kandzsi és spanyol napi feladatok, ha a tanuló két eszközt használ ugyanazzal a fiókkal. Az éles V13.178-ban is így van.
- **Hol:** `mergeQuests` (`js/core/merge.js`).
- **Súlyosság:** közepes. Szóhaladás, ismétlés és statisztika nem vész el; a két eszköz más napi feladatot mutat, és feleslegesen sokat ír a felhőbe.
- **Hogyan derült ki:** az `a3b3905` CI-futásában (51743330725) a kéteszközös spanyol végigjátszás elbukott, mert az angol adatok megváltoztak.
  A commit a tanulói alkalmazást nem érinti, a hiba előtte is megvolt.

## Jelenség

A napi feladatokat minden eszköz maga sorsolja, a szinkron előtt. Ha a két eszköz ugyanazokat a típusokat és célszámokat húzza, de más témával
(például „Tematikus nap: művészet” és „Tematikus nap: érzelmek”), mindkettő a sajátját tartja meg, és minden szinkronnál visszaírja a felhőbe.

## Mérés

- Két friss eszköz eltérő sorsolásának esélye (3000 lista, 60 000 pár, a teljes szókinccsel): angol 3,1%, kandzsi 1,8%, japán 0,9%.
- Mindkét eszköz egyszerre nyitva, eltérő témával, teszt-felhővel: 3 másodpercenként 7–8 feltöltés, magától nem áll le. Azonos témával: 0.
- Valódi Firebase-szel nincs mérve; ott a hálózat miatt lassabb lehet, de minden feltöltés fogyasztja a napi írási keretet.
- Kényszerített eltérő témával a kéteszközös végigjátszás pontosan a CI hibaüzenetét adja; azonos témával hibátlan.

## Ok

Az összefésülés a listákat azonosító, típus és célszám szerint hasonlítja össze, a témát nem nézi. Egyezéskor, azonos haladásnál feladatonként a helyi
marad, ezért a két eszköz sosem jut közös állapotra.

## Javítási lehetőség (döntésre vár)

Feladatonként a haladottabb marad, azonos haladásnál a felhőé, kivéve, ha a felhőé a közös alap óta nem változott. Egy külön másolaton kipróbálva:
egyszerre nyitott eszközökkel 0 felesleges feltöltés, mindkettő ugyanazt a feladatot mutatja, a kéteszközös végigjátszás hibátlan. A javításhoz állandó
teszt kell: eltérő téma, eltérő haladás, mindkét irány, és az, hogy a szinkron nyugalomba jut.
