# HB-01: Fordított kártyák újrakiosztása két eszközön

- **Állapot:** megvizsgálva és dokumentálva, nincs javítva. A felhasználó kérésére (2026-12-24) a kiosztás és az FSRS most nem változik.
- **Érintett:** japán, angol és spanyol mód (minden mód, amelyiknek fordított, magyar → idegen nyelvű kártyája van). A kandzsi és a radikál nem.
- **Hol:** a fejlesztői ág összefésülő szinkronja (`js/core/merge.js`, V13.178, a `cb20c5a` commit óta). Az éles változat (`162edd9`) szinkronja
  másképp működik (`merge.js` nélkül), azt ez a vizsgálat nem mérte.
- **Súlyosság:** a kérdezett rész enyhe, a vizsgálat közben talált harmadik következmény viszont **adatvesztés**: érdemes még a V13.178 kiadása előtt
  dönteni róla.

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

## Javítási lehetőségek (döntésre vár, a japánt és az angolt is érintik)

| Lehetőség | Mit old meg | Kockázat |
|---|---|---|
| A) Az összefésülésben egy soha nem értékelt kártya (`reps: 0`) nem előzhet meg egy értékeltet, bármilyen napú | az adatvesztést | kicsi: az FSRS-hez és a kiosztáshoz nem nyúl, a `mergeCard` egyetlen szabálya |
| B) Két értékeletlen kártya közül a korábban kiosztott marad | az egynapos csúszást és a 10-es torlódást | kicsi, ugyanott |
| C) A spanyol keretvágás japánul és angolul is | a napi 5 túllépését | közepes: egy régi verziójú eszközről érkezett kártyákat is levehet |
| D) Bejelentkezve a kiosztás csak az első szinkron után fut | mindhármat | nagyobb: kapcsolat nélkül is ki kell osztani, ezért kell egy időkorlátos kivétel |

Javaslat: A és B együtt, állandó tesztekkel; C és D csak akkor, ha a túllépés a gyakorlatban zavar.
