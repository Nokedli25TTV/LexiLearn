# HB-02: A japán és az angol válaszellenőrzés másik szó jelentését is elfogadja

- **Állapot:** rögzítve, nincs javítva. A felhasználó kérésére (2026-12-24) a meglévő elfogadási szabály a spanyol fejlesztés részeként nem változik.
- **Érintett:** japán és angol mód, a beírt válaszoknál: a gépelős ismétlés és a Gépelős gyakorlás (idegen nyelv → magyar), valamint az angolnál
  a magyar → angol irány is. A magyar → japán irány nem: ott nincs elírástűrés.
- **Hol:** `checkMeaning` (`js/core/answer.js`), hívói: `submitReviewAnswer` (`js/habit/review.js`) és a Gépelős gyakorlás (`js/practice/engine.js`). A
  viselkedés V13.31 óta ilyen, az éles változatban is.
- **Súlyosság:** közepes. A tanulás minőségét rontja (hibás választ jónak vesz), adatot nem veszít el.

## Jelenség

Az elírástűrés a hossztól függően egy vagy két betű eltérést enged. Azt nem nézi meg, hogy a beírt szöveg egy másik szó pontos jelentése-e.

| Kérdés | Helyes válasz | Ezt is elfogadja („Majdnem pontos, elfogadva.”) |
|---|---|---|
| おとうさん | édesapa | édesanya |
| おかあさん | édesanya | édesapa |
| はいる | bemegy | lemegy |
| おりる | lemegy | bemegy |
| ひとつき | (egy) hónap | holnap |
| おおきい | nagy | négy |
| われる | eltörik | eltűnik |
| despite (magyar → angol) | despite | dispute |

## Ismétlés lépései

1. Profil, Ismétlés módja: Gépelés.
2. Egy esedékes おとうさん kártyánál írd be: édesanya.
3. Az app a „Majdnem pontos, elfogadva.” üzenettel jónak veszi, és a Nehéz / Jó / Könnyű értékelést kínálja.

## Mérés

Az app teljes szókincsén, ugyanazzal a `checkMeaning` függvénnyel (2026-12-24):

| Mód, irány | Szavak | Olyan szó, amelynél az app egy másik szavának jelentése is jónak számít | Elfogadott idegen jelentés |
|---|---|---|---|
| Japán → magyar | 4254 | 2116 (49,7%) | 4171 pár |
| Angol → magyar | 920 | 161 (17,5%) | 178 pár |
| Magyar → angol | 920 | nem számoltuk szavanként | 140 pár |

A párok egy része ártalmatlan (használ / használt, tetszik / tetszeni), más része valódi tévesztés (édesapa / édesanya, bemegy / lemegy). A két
csoportot nem választottuk szét: ehhez kézi átnézés kellene.

Külön, kisebb kérdés: az ékezet nem számít, ezért 28 japán jelentéspár csak ékezetben tér el (például bor / bőr, torok / török, kar / kár), és ezeket az app
betűre egyezőnek, „Helyes.”-nek veszi.

## Ok

A `checkMeaning` negyedik paramétere (`known`, a többi tanult szó jelentése) kikapcsolja az elírástűrést ott, ahol a beírt szöveg egy másik szó
jelentése. Ezt csak a spanyol adja át (`checkSpanishMeaning`), a japán és az angol hívások nem, így náluk a V13.31 óta élő szabály érvényes.

## Javítási lehetőség (döntésre vár)

A két hívó átadja a saját szókincsének jelentéseit (`knownMeanings`). A mérés szerint ezzel a fenti 4171 és 178 párból egy sem marad elfogadva, a valódi
elírások elfogadása pedig megmarad.

Amit előtte el kell dönteni:

- **Szigorodik az ismétlés:** ami eddig „majdnem pontos” volt, az Újra értékelést kap. A meglévő „Elírás volt, tudtam” gomb ilyenkor is felülbírálhatja.
- **Ragozott és képzett párok** (befejez / befejezés): a szigorúbb szabály ezeket is hibának veszi. Érdemes lehet csak az azonos szófajú szavakra
  kikötni.
- **Üzenet:** jó volna megmondani, melyik szó jelentését írta be a tanuló, ahogy a spanyolnál.
- **Teljesítmény:** 4254 szó jelentéskészletét egyszer kell felépíteni és megőrizni, nem válaszonként.
- Az ékezetes párok külön kérdés: az ékezet elhagyásának elfogadása a felhasználó korábbi, tudatos döntése.
