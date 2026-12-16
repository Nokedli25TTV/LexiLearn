# Tanulói próba, N5: kiértékelés (2026-12-13)

Forrás: tanuloi-eredmeny-n5.txt (egy tanuló, Dekiru 1, 24. lecke). A leckeszámok a tananyagból (course/*.json, dekiru.js) és a pilot ellenőrzőiből (lecke-igeny.mjs) származnak.

## Összesítés

| Szöveg | Bekezdés: igen / részben / nem | Kérdések | Nehézség | Idő | Legkésőbbi lecke |
|---|---|---|---|---|---|
| 雨の日 (96 szó) | 4 / 2 / 0 (p3, p4) | 3/3 helyes | éppen jó | 2 perc | 23. (もう一本) |
| パンのみせ (81 szó) | 4 / 2 / 0 (p4, p6) | 4/4 helyes | éppen jó | 2 perc | 21. (idézet + と言う) |
| あたらしい友だち (184 szó) | 8 / 5 / 0 (c1/p3, c1/p5, c2/p2, c2/p5, c2/p7) | 3 helyes, 1 részben | nehéz | 4 perc | 22. (こたえる) |
| Összesen | 16 / 9 / 0 (25 bekezdés) | 10 helyes, 1 részben, 0 hibás | | 8 perc | |

## Elakadások és a tananyag

| Hely | A tanuló jelzése | Hol tanítja az app | Megértette? |
|---|---|---|---|
| ame p3 | 「かさがないの？」「はい。」 elsőre megtévesztő | 4. lecke: válasz tagadó kérdésre („a válasz logikája fordított”) | igen (3. kérdés helyes, a történet menete jó) |
| ame p4 | もう一本, a mondat második felét újraolvasta | もう + szám: 23. lecke; 本 számláló: 4. lecke | igen (2. kérdés helyes) |
| pan p1 | みせができます, szövegkörnyezetből | できる „elkészül, felépül”: 21. lecke | igen (1. kérdés helyes) |
| pan p3 | a számokat lassabban olvasta | számok, えん, ぐらい: legfeljebb 5. lecke | igen (3. kérdés helyes) |
| pan p4 | hosszú mondat és idézet, lassabban | idézet + と言う: 21. lecke | igen |
| pan p6 | részben, ok nélkül | idézet + と話しています: 21. lecke | nincs rá kérdés |
| tomo c1/p3 | 食べていました | ～ている: 12. lecke | igen |
| tomo c1/p5 | elhagyott alany, visszaolvasta | | igen: a Jui név csak itt szerepel, és a válaszban helyesen áll |
| tomo c2/p2 | részben, ok nélkül; a kandzsi megjegyzésben 本や | ほんや: 3. lecke; a 屋 N4-es kandzsi, ezért 本や | igen (3. kérdés helyes) |
| tomo c2/p5 | 川や山や食べもの, a や | A や B felsorolás: 3. lecke | igen |
| tomo c2/p7 | 友だちができました | できる „elkészül”: 21. lecke; 友だちもできた: K1 | nincs rá kérdés |

A tomo 2. kérdésére adott válaszból hiányzik a második kérdés (いっしょに食べてもいいですか). Ez nem bizonyított félreértés: a Jui név ugyanabban az idézetben áll, és a tanuló helyesen nevezi meg. A kérdés („mit kérdezett”) két mozzanatot kér egy mondatban.

## Következtetés

- Bizonyított félreértés nincs; a jelzett szerkezetek mind a Dekiru 1-ben (vagy a K1-ben) tanult anyagok. A japán szövegen változtatás nem indokolt.
- Utólag (az N4-es kiértékelés nyomán, lásd jelentes-ellenorzes.md): a tomo c2/p6 いつか („valamikor”) jelentését egyik lecke sem tanítja, a 3. szabály szerint szómagyarázat kell (döntésre vár).
- Szómagyarázat a tanult szavakhoz a szabály szerint (3. pont: csak leckéhez nem rendelt szóhoz) nem kell; a tanuló javaslata az interaktív olvasásnál (V13.177) kezelhető: érintésre jelentés és a tanító lecke.
- A kana nézet a tanuló szerint jól olvasható, a szóközök segítettek. A kandzsi nézetben (terv szerint furigana nélkül) több helyen kellett az olvasat; minden kandzsi N5-ös a kandzsiadat szerint.
- A három szöveg a 21–23. leckéig épít, a próbázó a 24. leckénél tart: az eredmény a Dekiru 1 végére érvényes, korábbi leckénél tartó tanulóra nem.

## A V13.177 (interaktív olvasás) bemeneti listájára

1. Érintésre szójelentés a tanító lecke számával (az adat megvan: dekiru.js lesson).
2. Nyelvtani megjegyzés: válasz tagadó kérdésre (ame p3, 4. lecke), もう + szám (ame p4, 23. lecke), できる „létrejön” (pan p1, tomo c2/p7, 21. lecke), や felsorolás (tomo c2/p5, 3. lecke).
3. Kandzsi nézetben érintésre olvasat.
4. Ha a megértési kérdések az appba kerülnek: a tomo 2. kérdése kettébontva („Ki szólította meg Annát?”, „Mit kérdezett tőle Jui az 5. bekezdésben?”).
