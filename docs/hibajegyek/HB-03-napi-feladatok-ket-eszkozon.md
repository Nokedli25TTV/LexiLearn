# HB-03: Két eszköz eltérő témájú napi feladatai vég nélkül felülírják egymást a felhőben

- **Állapot:** kijavítva a fejlesztői ágon a felhasználó engedélyével (2026-12-25), és a V13.178.1-gyel élesben is (`a814cd7`).
  Valódi Google-fiókkal két eszközön még nincs kipróbálva (LL-046).
- **Érintett:** az angol, japán, kandzsi, radikál és spanyol napi feladatok, ha a tanuló két eszközt használ ugyanazzal a fiókkal.
- **Hol:** `mergeQuests` és `mergeQuest` (`js/core/merge.js`).
- **Súlyosság:** közepes. Szóhaladás, ismétlés és statisztika nem veszett el; a két eszköz más napi feladatot mutatott, és feleslegesen sokat írt a felhőbe.
- **Hogyan derült ki:** az `a3b3905` CI-futásában (51743330725) a kéteszközös spanyol végigjátszás elbukott, mert az angol adatok megváltoztak.
  A commit a tanulói alkalmazást nem érinti, a hiba előtte is megvolt.

## Jelenség

A napi feladatokat minden eszköz maga sorsolja, a szinkron előtt. Ha a két eszköz ugyanazokat a típusokat és célszámokat húzta, de más témával
(például „Tematikus nap: művészet” és „Tematikus nap: érzelmek”), mindkettő a sajátját tartotta meg, és minden szinkronnál visszaírta a felhőbe.

A javítás közben kiderült, hogy azonos sorsolásnál is előfordult: az „5 helyes válasz 30 mp alatt” feladat a futó 30 másodperc kezdetét is tárolja, és ez
két eszközön egyenlő haladásnál is eltér.

## Mérés

- Két friss eszköz eltérő sorsolásának esélye (3000 lista, 60 000 pár, a teljes szókinccsel): angol 3,1%, kandzsi 1,8%, japán 0,9%.
- Mindkét eszköz egyszerre nyitva, eltérő témával, teszt-felhővel: másfél másodpercenként 7–8 feltöltés angolul és japánul együtt, magától nem áll le.
- Valódi Firebase-szel nincs mérve; ott a hálózat miatt lassabb lehet, de minden feltöltés fogyasztja a napi írási keretet.

## Ok

Az összefésülés a listákat azonosító, típus és célszám szerint hasonlította össze, a feladat többi részét (téma, szavak, a 30 másodperc kezdete) nem nézte.
Egyezéskor, egyenlő haladásnál feladatonként a helyi maradt, ezért a két eszköz sosem jutott közös állapotra.

## Javítás

Feladatonként egészben marad az egyik példány, a saját témájával együtt: a kész a félkésszel szemben, egyébként a nagyobb haladású. Egyenlő haladásnál, ha
bármi más eltér, a felhőé marad, kivéve, ha az a közös alap óta nem változott (ekkor csak itt történt valami, például új 30 másodperc indult).

- A haladás egyik feladatnál sem csökken, és egyik téma száma sem kerül a másik téma felirata mellé.
- Elég, ha a két eszköz közül az egyik már a javított verziót futtatja: az átveszi a másikét, és a felülírás megáll.
- A feladatok sorsolása, a szavak, az ismétlés, az FSRS és a tárolt adatok formátuma nem változott.

## Állandó tesztek

- `tests/unit/quest-devices.test.js`: minden eltérés mindkét sorrendben, V13.178-as eszközzel vegyesen, három eszköz 300 véletlen napja.
- `tests/quests-two-devices.test.js`: a teljes app a valódi szinkronkóddal, négy területen; a feltöltések elhallgatnak.
- `tools/browser-check.mjs`, 3b8 (`ONLY=quests`): két egyszerre nyitott böngésző, angolul és japánul.

A javítás nélküli kódon a húsz érintett egységteszt és a böngészős próba is elbukik.
