# HB-01: Fordított kártyák újrakiosztása két eszközön

- **Állapot:** javítva a fejlesztői ágon, 2026-12-24-én, a felhasználó jóváhagyása alapján: az A és a B lehetőség, és a napi keret két eszközön
  (a C lehetőség pontosított változata). A V13.178 (`df302ce`) óta élesben is benne van; valódi Google-fiókkal még nincs kipróbálva (LL-046). A javítás leírása a jegy végén.
- **Érintett:** japán, angol és spanyol mód (minden mód, amelyiknek fordított, magyar → idegen nyelvű kártyája van). A kandzsi és a radikál nem.
- **Hol:** a fejlesztői ág összefésülő szinkronja (`js/core/merge.js`, V13.178, a `cb20c5a` commit óta). Az éles változat (`162edd9`) szinkronja
  másképp működik (`merge.js` nélkül), azt ez a vizsgálat nem mérte.
- **Súlyosság:** a kérdezett rész enyhe, a vizsgálat közben talált harmadik következmény viszont **adatvesztés** volt.

A következő öt szakasz a javítás előtti állapotot írja le.

## Rövid válasz

1. **Dupla kártya nem keletkezik.** Egy szónak egyetlen fordított kártyája lehet (`stats.srsRev`), így ugyanaz a szó két eszköz kiosztásából
   is egyszer kerül az ismétlésbe.
2. **A napi keret túlléphető, de csak japánul és angolul.** Ha a két eszköz a szinkron előtt különböző szavakat választ, 5 helyett legfeljebb 10
   új fordított kártya készül aznap. A spanyolnál a 8-as keret két eszközön együtt is megmarad (`trimReverseCards`).
3. **Új eredmény: a már értékelt fordított kártya elölről indulhat.** Ha egy eszköz két vagy több napig állt, és közben a másikon értékelted a
   fordított kártyákat, akkor az álló eszköz következő megnyitása naponta legfeljebb 5 (spanyolul 8) ilyen kártyát új kártyává ír vissza, a
   felhőben is.

## Mi történik

Az app a betöltéskor, még a szinkron előtt kiosztja a mai fordított kártyákat (`loadState` → `seedSrsAll` → `seedReverseCards`). Az új kártya
`last` mezője a mai nap, `reps` értéke 0. Az az eszköz, amelyik még nem látta a felhő állapotát, ugyanazokat a legstabilabb szavakat választja,
amelyeket a másik már korábban kiosztott.

Az összefésülés (`cardOrder`) azt a kártyát tartja frissebbnek, amelyiknek a `last` napja későbbi, és csak azonos napon nézi az ismétlések számát.
A ma kiosztott, még soha nem értékelt kártya így megelőzi azt, amelyiket a másik eszközön tegnap vagy korábban értékeltél.

## Mérés

Két eszköz naponkénti használata a valódi `schedule.js` és `merge.js` modulokkal, 60 stabil szóval:

| Eset | Japán, angol (napi 5) | Spanyol (napi 8) |
|---|---|---|
| Ugyanazon a napon mindkettő megnyílik, azonos kiindulással | 5 kártya, a két kiosztás megegyezik | 8 kártya |
| Ugyanazon a napon, de az egyiken kapcsolat nélkül ismételtél, ezért más szavak a legstabilabbak | **10 kártya**, a számláló közben 5-öt mutat | 8 kártya, a ráadás lekerül |
| A másik eszköz csak másnap nyílik meg | a tegnapi 5 kártya egy nappal később jön; harmadnap **10** esedékes egyszerre | a tegnapi 8 egy nappal később jön, 8 esedékes |
| Mindkettőt minden nap használod | napi 5 új, eltérés nélkül | napi 8 új |
| Egyik nap az egyiket, másik nap a másikat | kétnaponta 5 új, a várt ütem fele | kétnaponta 8 új |
| A másik eszköz 2–30 napig állt, közben itt értékeltél | **5 értékelt kártya elölről indul** | **8 értékelt kártya elölről indul** |

Az utolsó sor kártyáinak elveszett előélete: 5 nap után kétszer értékelt, 11 napos közű; 30 nap után háromszor értékelt, 35 napos közű kártyák.

Ugyanezt a valódi alkalmazás is megerősítette (teszt-felhővel, nem valódi Google-fiókkal): a másik eszközön kétszer értékelt, október 8-án
esedékes kártyák a megnyitás után mindhárom nyelvnél `reps: 0`, másnapi esedékességgel álltak, a helyi tárban és a felhőben is.

## Mit vesz észre a tanuló

- A fordított kártya olyan szónál jön vissza másnap, amelyet ebben az irányban már többször jól tudott.
- Az eredeti (idegen nyelv → magyar) kártyák, a megtanult állapot, a napi napló, a konzisztencia és a szavankénti találatszám **nem** sérül: ezek
  nem a kiosztásból jönnek, és az összefésülésük nem ezen a szabályon múlik.
- A keret túllépése legfeljebb 5 plusz kártya egy napon, amelyen a két eszköz a szinkron előtt eltért.

## Javítási lehetőségek (a vizsgálatkor)

| Lehetőség | Mit old meg | Kockázat |
|---|---|---|
| A) Az összefésülésben egy soha nem értékelt kártya (`reps: 0`) nem előzhet meg egy értékeltet, bármilyen napú | az adatvesztést | kicsi: az FSRS-hez és a kiosztáshoz nem nyúl, a `mergeCard` egyetlen szabálya |
| B) Két értékeletlen kártya közül a korábban kiosztott marad | az egynapos csúszást és a 10-es torlódást | kicsi, ugyanott |
| C) A spanyol keretvágás japánul és angolul is | a napi 5 túllépését | közepes: egy régi verziójú eszközről érkezett kártyákat is levehet |
| D) Bejelentkezve a kiosztás csak az első szinkron után fut | mindhármat | nagyobb: kapcsolat nélkül is ki kell osztani, ezért kell egy időkorlátos kivétel |

## A javítás

| Mi változott | Hol |
|---|---|
| **A)** Egy értékelt fordított kártyát értékeletlen példány soha nem előz meg, bármilyen napú. Akkor sem, ha az összefésülés szerint csak az egyik oldal változott, és akkor sem, ha a másik eszköz még a régi, vakon író verziót futtatja | `js/core/merge.js`: `reverseOrder`, `keepRated` |
| **B)** Két értékeletlen példányból a korábban kiosztott marad, mindkét eszközön ugyanaz | `js/core/merge.js`: `reverseOrder` |
| **Napi keret:** kiosztási naponként a keret erejéig marad új kártya, japánul és angolul 5, spanyolul 8, akkor is, ha a két eszköz csak napok múlva találkozik | `js/srs/schedule.js`: `trimReverseCards`; `js/core/storage.js`: `seedGroup` |
| Az első értékelés megjegyzi, melyik napon lett kiosztva a kártya (`srsRev.from`), hogy az értékelt kártya is beleszámítson a napja keretébe | `js/srs/schedule.js`: `rateWord` |

Nem változott: az FSRS képletei, a kártyák ütemezése (`due`, `s`, `d`, `last`, `reps`, `lapses`), a kiosztás szabálya (`seedReverseCards`), a keretek
értéke, az eredeti (idegen nyelv → magyar) kártyák összefésülése.

**Mi kerülhet le.** Csak olyan fordított kártya, amelyet a tanuló még egyszer sem értékelt. Tanulási adat nincs benne, és a szó egy későbbi napon
újra kap fordított kártyát. Értékelt kártyát a vágás soha nem vesz le, akkor sem, ha a napja kerete betelt.

**A `from` mező.** Enélkül a két napig kapcsolat nélküli eszköz esete nem lenne pontos: a másikon már értékelt öt kártyáról nem látszana, hogy
aznapra osztották ki, és mellettük az álló eszköz öt kártyája is megmaradna. A mező hozzáadás; a kiadott verzió figyelmen kívül hagyja, a
korábban értékelt kártyákon hiányzik, és ezek nem számítanak bele egyik nap keretébe sem.

## Tesztek

| Kért eset | Hol |
|---|---|
| értékelt és értékeletlen példány ütközése | `tests/unit/reverse-devices.test.js` (minden összefésülési úton), `tests/reverse-two-devices.test.js` |
| két értékeletlen példány ütközése | ugyanott |
| oda-vissza szinkron két eszköz között | `tests/reverse-two-devices.test.js`; hat hét véletlen használat az egységtesztben |
| legalább két napig kapcsolat nélküli eszköz visszatérése | mindkettő (2–30 nap), és két valódi böngészőprofil: `tools/browser-check.mjs`, 3b7 |
| japán, angol és spanyol külön | mindhárom helyen mindhárom nyelv, a saját keretével |
| a meglévő haladás változatlan | minden esetben: az eredeti kártyák, számlálók, napi napló, tanult napok és a másik két nyelv adatai |
| a napi 5-ös keret két eszközön | ugyanazon a napon és napokkal később találkozva is |

A teszteket a javítás előtti kódon is lefuttattuk: a teljes appos 15 esetből 11 bukott (a négy átmenő az oda-vissza szinkron, amely önmagában
nem volt hibás, és a spanyol azonos napi keret, amelyet már addig is vágott), a böngészős próba mindhárom nyelven bukott, nyelvenként 5, 5 és 8
elölről induló értékelt kártyával. A javítás után mind átmegy. A felhő minden próbában teszt-felhő, nem valódi Google-fiók.

## Ami marad

- Ha kapcsolat nélkül **mindkét** eszközön értékelted is a maga adagját, mindkettő megmarad: ez értékelt kártya, haladás, nem vehető el. Ezen a
  napon így 5-nél több új kártyával találkoztál.
- Ha a második eszköz a szinkron előtt ugyanazokat a szavakat osztja ki, amelyeket az első már korábban, akkor a korábbi kiosztás marad, és a mai
  keret elhasználtnak számít: aznap nem jön további új fordított kártya. Kevesebb jöhet tehát, több nem. Ez a javítás előtt is így volt.
- Az első szinkronra váró kiosztás (D lehetőség) nem készült el, a fentiek mellett nincs rá szükség.
