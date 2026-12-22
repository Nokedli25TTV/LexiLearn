# V13.178 pilot: állapot

Frissítve: 2026-12-17. A pilot a fejlesztői ágon van (`claude/sleepy-sagan-j4wubn`), a mainen nincs.

## A négy kapu szövegenként

| Szöveg | 1. technikai | 2. nyelvi lektorálás | 3. tanulói próba | 4. végleges jóváhagyás |
|---|---|---|---|---|
| T1 n4-anna-no-hikkoshi | rendben, 2026-12-17 | folyamatban, indult 2026-12-17 | a 2. kapu után | nyitott |
| T2 n4-tegami-to-meeru | rendben, 2026-12-17 | folyamatban, indult 2026-12-17 | a 2. kapu után | nyitott |
| T3 n4-kouban-de | rendben, 2026-12-17 | folyamatban, indult 2026-12-17 | a 2. kapu után | nyitott |
| T4 n4-natsumatsuri | rendben, 2026-12-17 | folyamatban, indult 2026-12-17 | a 2. kapu után | nyitott |
| T5 n5-anna-no-nikki | rendben, 2026-12-17 | folyamatban, indult 2026-12-17 | a 2. kapu után | nyitott |

Az 1. kapu részletei (`qa-kimenet.txt`): mind az öt szöveg átmegy a repó ellenőrzőjén; a hat meglévő szöveg JSON-ja (6/6) és a `reading_index.js` betűre egyezik; a kézi jelentés-ellenőrzés kész (`jelentes-ellenorzes.md`). A két technikai javaslatot (az おかげ kivétel és a 日 szómagyarázata) a felhasználó 2026-12-17-én jóváhagyta.

## Számok

| Szöveg | Szó | Fejezet | Bekezdés | Megjegyzés | Kérdés (a szövegben) | Szómagyarázat |
|---|---|---|---|---|---|---|
| T1 | 746 | 4 | 41 | 10 | 20 (8) | 4 |
| T2 | 343 | 3 | 22 | 9 | 8 (0) | 4 |
| T3 | 226 | 1 | 16 | 6 | 6 (2) | 1 |
| T4 | 139 | 1 | 6 | 4 | 4 (0) | 2 |
| T5 | 201 | 3 | 15 | 3 | 6 (0) | 1 |
| Összesen | 1655 | 12 | 100 | 32 | 44 (10) | 12 |

A terv kb. 1860, a vázlat kb. 1880 szót jelölt; a tényleges szám 1655. A vázlat bekezdéstervét a szövegek követik, a szószám-becslése volt magas a saját bekezdéstervéhez képest, leginkább a T2-nél (becslés kb. 490, tényleges 343). A felhasználó 2026-12-17-én az 1655 szavas terjedelmet jóváhagyta, mesterséges bővítés nélkül, a T2-nél sem: „Fontosabb, hogy a levelek természetesek és nyelvileg megfelelőek legyenek, mint hogy elérjük a korábbi becslést.” Ha a lektorálás miatt változik a szöveg, a szószám a javított szövegből frissül.

## Ellenőrzőösszegek (sha256, az első 16 jegy)

Ez a változat megy a lektorhoz (a felhasználó jóváhagyta, 2026-12-17). A tanulói próbára és a kiadásba csak a jóváhagyott, itt rögzített változat kerülhet.

| Fájl | Forrás | Kiegészítő réteg |
|---|---|---|
| 10-n4-hikkoshi.txt (T1) | a445cb7ea3decb9f | 0e02ce2255bf6b89 |
| 11-n4-meeru.txt (T2) | 20988297ea23a82d | d5bfec6871bf2b7d |
| 9-n4-kouban.txt (T3) | d2d503ce866ddb12 | 657c927e778f455b |
| 8-n4-matsuri.txt (T4) | 26f5a39edc1fe38b | 99388d39a640b6fc |
| 7-n5-nikki.txt (T5) | 7681a9a94d4ea3d0 | 9922aca58b6347c2 |

Ellenőrzés: `node pilot-v178/qa.mjs`, a kimenet végén ugyanezek a számok állnak.

## Döntések

A terv jóváhagyásából (A–K): öt új szöveg (A); négy új műfaj: levél, párbeszéd, hirdetmény, napló (B); beszélők `@cast` sorral (C); hosszú a fejezet 200 szótól vagy 10 bekezdéstől, benne 1–3 szövegközi kérdés legalább 4 bekezdésnyire egymástól és összesen legalább 4 kérdés, a többi fejezetben legalább 2 (D); a szövegközi kérdés jele `?>`, a build ellenőrzi (E); kikapcsoló a Szövegértés blokkban (F); a félbehagyott próbálkozás mentése az eszközön, ellenőrzötten, 7 napig (G); a kód csak külön próbaszövegekkel halad (H); ideiglenes `pilot-v178/` mappa, a kiadás előtt törölve (I); egyetlen kiadás, V13.178.0 (J); a felirat mindenütt „fejezet” (K).

A felhasználó három feltétele:

1. „A félbehagyott kérdések mentése ne veszélyeztesse a V13.177-ben már működő legutóbbi, legjobb és összesített eredményeket.”
2. „A hat meglévő szöveg forrása, JSON-ja és rögzített kivonatai maradjanak változatlanok.”
3. „A lektori és tanulói ellenőrzés ne váljon puszta formalitássá: a végleges szövegek csak a javítások és az ellenőrzések lezárása után kerüljenek a kiadásba.”

A tartalmi vázlat jóváhagyásából: az Anna és Jui szál folytatódik; すみません, よろしく, さいご és なさる leckéhez rendelt kivétel; a T3-ban lehet beszélő nélküli elbeszélő bekezdés; a könyvtár sorrendje szint szerint, a régi szövegek előbb.

A pilotcsomag jóváhagyása és a 2. kapu indítása (2026-12-17): az öt vázlateltérés, a két technikai javaslat és az 1655 szavas terjedelem jóváhagyva. A 2. kapu szabályai a felhasználó szavaival:

- „A jelenlegi japán szövegek és kiegészítő anyagok mehetnek a nyelvi lektorhoz.”
- „A lektori észrevételeket azonosítóval rögzítsétek az állapotlapon.”
- „A tanulói lapok végleges változatát csak a lektorálás után generáljátok újra.”
- „A lektorálás alatt a felület fejlesztése folytatódhat, de kizárólag külön próbaszövegekkel.”
- „A reading-src/ tartalma és a main ág egyelőre maradjon változatlan.”
- „Különösen fontos: a lektorálás során a természetes japán nyelvhasználat legyen az elsődleges. Ha egy mondat technikailag átmegy az ellenőrzőn, attól még nem feltétlenül természetes vagy megfelelő az adott tanulói szinten.”
- „A végleges tartalmi jóváhagyás továbbra is a 4. kapu része.”

A javítási pontok és a megoldásuk:

| Pont | Megoldás |
|---|---|
| T1 c1: kérdések „p4 és p7 után” | A p4 és a p8 után. A p4 és a p7 csak három bekezdésnyire van egymástól, a szabály legalább négyet kér; a vázlat is a p8 utánra tette a második kérdést (p7–p8 tartomány). |
| T1 c4: Jui korábbi mondata legyen valódi | n5-atarashii-tomodachi c2/p6: 「いつかハンガリーに行きたいです。」 (a szabadnapjukon). A T1 c4/p6: 「前にも同じことを言ったよ。」 |
| T2 c1: はいけい, けいぐ, a dátum és az aláírás külön sorban; természetes levélforma | Így készült; külön célzott lektori kérdés (lektori lap T2/1, japán kísérőlap T2/1). |
| T3 p8–p10: természetes párbeszéd, とられた és とどけられた | Célzott lektori kérdések (T3/2, T3/3, japánul T3/3, T3/4). |
| T4 p6: egyértelmű, melyik esemény kerül másnapra | 「まつりも花火も、つぎの日の八月十六日（日曜日）になります。」 Célzott kérdés: T4/4. |
| T5: szigorúan az 1–24. lecke, egyszerű naplóstílus | A gépi előszűrés szerint nincs szint feletti nyelvtan és szókincs; célzott kérdés: T5/1. |
| Szószám | Tényleges: 1655 (lásd Számok). |

## Eltérés a jóváhagyott vázlattól (jóváhagyva 2026-12-17)

1. **T3 helyszíne: vonat a busz helyett.** Az elveszett holmit az állomáson adják le (駅にとどけられる), és a 37. lecke saját párbeszéde is vonaton elvesztett pénztárcáról szól (財布が駅に届けられたそうだよ).
2. **T3: 16 bekezdés a 15 helyett.** A p16 elbeszélő bekezdés zárja a jelenetet (köszönet, Maria az állomásra siet).
3. **T2 c3/p7: ピアノの先生 a となりのおばあさん helyett.** A T1 4. fejezetében Anna zongorázni tanul a nénitől; így a két történet összeér, és az e-mailben nem áll egymás mellett az おばあさん és a そぼ (c3/p5).
4. **T2 dátumai: április 10. és április 25.** Az idővonal miatt: Anna április 1-jén érkezett (T5), egy évet töltött Japánban, a levél idején egy hónapja van otthon, és Magyarországon még vannak hideg napok.
5. **T1 c3/p1: nincs あいさつ és おかし.** Egyik sincs a leckékben; helyette: ハンガリーのチョコレートを持って、となりの人に会いに行きました.

## Technikai javaslatok (döntés: 2026-12-17)

1. **おかげ leckéhez rendelt kivétel** (24. lecke, 7. pont: のおかげで; újra a 37. lecke 6. pontjában). A T1, T2 és T3 használja. Jóváhagyva.
2. **A 日 (nap) szómagyarázattal** a T1, T2 és T4 szövegben: a szókincsben a ひ csak a 火 (tűz). Részletek: `jelentes-ellenorzes.md`. Jóváhagyva, „nap, naptári nap” jelentéssel.
3. **A hat meglévő szöveg ugyanilyen hibája** (今 = „nappali”, 日 = „tűz” a szólapon, három szövegben, öt helyen): a felhasználó döntése szerint külön javítási feladat, nem a V13.178 része. A régi hat szöveghez most nem nyúlunk, így a V13.177 változatlan állapotának ellenőrzése érvényes marad (`jelentes-ellenorzes.md`, utolsó rész).

Tájékoztatásul, a build bővítése (a terv része, a próbaszövegekkel tesztelve): a にかけて funkciószó; olvasati kivétel: 一日[ついたち], 三日[みっか], 七日[なのか], 来[こ]; a leckéhez rendelt kivétel magyar jelentése akkor jelenik meg a szólapon, ha a szó a szókincsben nincs meg (よろしく, なさる).

## Észrevétel-napló

Minden lektori és tanulói észrevétel ide kerül, azonosítóval: L-T3-01 (lektor), D-T1-01 (tanuló), F-T2-01 (fejlesztői javaslat a felhasználó döntésével). A javítás után az érintett bekezdés újra a lektorhoz kerül; az „Újraellenőrzés” oszlopba a dátum és az új ellenőrzőösszeg kerül.

| Azonosító | Hely | Észrevétel | Forrás | Döntés | Javítás | Újraellenőrzés |
|---|---|---|---|---|---|---|
| F-T2-01 | T2 c1/p1 | A japánban a megszólítás (はいけい) után sortörés van, a fordításban nincs. | fejlesztői javaslat | jóváhagyva (a felhasználó, 2026-12-17), a 2. kapu javítási körében | javasolt: „Kedves Tanárnő, / Magyarországra is megérkezett a tavasz. Remélem, jól van.” | kell: levélforma |
| F-T2-02 | T2 c1/p8 | A japánban a záró szó (けいぐ), a keltezés, a feladó és a címzett külön sorban áll, a fordításban egy sorban. | fejlesztői javaslat | jóváhagyva (a felhasználó, 2026-12-17), a 2. kapu javítási körében | javasolt: „Tisztelettel. / Április 10. / Anna / Jamada tanárnőnek.” (a keltezés utáni vessző és az „Anna” utáni pont elmarad) | kell: levélforma, írásjel |
| F-T2-03 | T2 c2/p6 | A japánban a záró mondat, a keltezés és az aláírás külön sorban áll, a fordításban egy sorban. | fejlesztői javaslat | jóváhagyva (a felhasználó, 2026-12-17), a 2. kapu javítási körében | javasolt: „Minden jót. / Április 25. / Jamada” (a keltezés utáni vessző elmarad) | kell: levélforma, írásjel |
| F-T2-04 | T2 c3/p8 | A japánban az aláírás (アンナ) külön sorban áll, a fordításban nem. | fejlesztői javaslat | jóváhagyva (a felhasználó, 2026-12-17), a 2. kapu javítási körében | javasolt: „Nagyon várom, hogy nyáron találkozzunk. / Anna” | kell: levélforma |
| F-T4-01 | T4 c1/p1 | A japánban a megszólítás (さくら町のみなさんへ) külön sorban áll, a fordításban nem. | fejlesztői javaslat | jóváhagyva (a felhasználó, 2026-12-17), a 2. kapu javítási körében | javasolt: „A Szakura negyed lakóinak: / idén is megrendezzük a nyári fesztivált. …” (a többi mondat változatlan) | kell: a megszólítás formája (kettőspont, kisbetűs folytatás) |
| F-T4-02 | T4 c1/p2 | A japánban a két adatsor (日時, ばしょ) külön sorban áll, a fordításban egy sorban. | fejlesztői javaslat | jóváhagyva (a felhasználó, 2026-12-17), a 2. kapu javítási körében | javasolt: „Időpont: augusztus 15. (szombat), délután négytől kilencig. / Helyszín: Szakura park (gyalog öt percre az állomástól).” | tájékoztatásul: csak a sortörés jele kerül be |
| F-T4-03 | T4 c1/p6 | A japánban az aláírás (さくら町やくしょ) külön sorban áll, a fordításban nem. | fejlesztői javaslat | jóváhagyva (a felhasználó, 2026-12-17), a 2. kapu javítási körében | javasolt: „… forduljon a hivatalhoz. / Szakura negyed hivatala” (a többi mondat változatlan) | tájékoztatásul: csak a sortörés jele kerül be |

Az F-tételek javasolt sorai a lektorhoz került fordításból készültek; ha a lektori javítás az érintett japán bekezdést módosítja, a sortörés a javított japánhoz igazodik.

## Szabály a 2. kapu utáni változtatásra

- A 2. kapu javítási köre a lektori észrevételek után, a 2. kapu lezárása előtt van: ekkor készülnek a lektori javítások és a jóváhagyott F-tételek, és utána a javított bekezdések visszamennek ellenőrzésre.
- F-T2-01–04 és F-T4-01–03 (a fordítás sortörése, a felhasználó döntése, 2026-12-17):
  - Csak a fordítási („= ”) sorok változnak, külön commitban, a lektori javítások után. A magyar sortörés ugyanott van, ahol a japán.
  - A lektor elé került japán rész emiatt nem változhat. A forrás a „= ” sorok nélkül a lektorhoz került változatban: T2 d41f7c68b9942ebc, T4 484bcbf727843ccf (sha256, az első 16 jegy). A sortörés-commit előtt és után ennek egyeznie kell.
  - Utána a qa.mjs és a lapok.mjs újra fut, és frissül a forrás ellenőrzőösszege, a lapok fejléce (`tanuloi-n4-1.txt`, `lektor-kiserolap-ja.md`, `lektori-lap.md`) és ez a fájl. A változásnapló rögzíti.
  - Visszamegy ellenőrzésre a magyar lektori lapon minden sor, amelynél az „Újraellenőrzés” oszlopban „kell” áll (a jelentést vagy a levélformát érintő tördelés).
- A 2. kapu lezárása után a szöveg befagy: a tanulói próba és a kiadás ugyanazt a változatot kapja.
- Változtatás csak bizonyított hiba miatt lehet. Ilyenkor a módosított bekezdés újra a lektorhoz kerül, a qa.mjs és a lapok.mjs újra fut, az ellenőrzőösszeg frissül ebben a fájlban, és a napló rögzíti.
- A kiadáskor a `reading-src/` alá másolt fájlok ellenőrzőösszegének egyeznie kell az itt jóváhagyottal.

## Változásnapló

- 2026-12-17: az öt szöveg és a kiegészítő rétegük elkészült a jóváhagyott vázlat alapján (`src/`). A vázlattól való eltérések fent.
- 2026-12-17: 1. kapu. A repó ellenőrzője: mind az öt rendben. A gépi előszűrés két mondatot bontott (T3 c1/p1, T1 c2/p5), a többi hosszú mondat a tanulói lapon kérdésként szerepel.
- 2026-12-17: kézi jelentés-ellenőrzés: a 日 szómagyarázatot kapott (T1, T2, T4); új „itt:” sor: おこなう (T4), いくら (T3), どうぞ (T2). A qa.mjs új ellenőrzése: ismert jelentéshiány (ひ, いま).
- 2026-12-17: fordításjavítás: T1 c2/p3 („megáztak”), T2 c1/p8 (a záró sorok), T4 c1/p6 („Szakura negyed hivatala”).
- 2026-12-17: elkészült a lektori lap, a japán kísérőlap, a három tanulói lap és a megoldókulcs (`lapok.mjs`).
- 2026-12-17: a felhasználó jóváhagyta a pilotcsomagot (az öt vázlateltérés, a két technikai javaslat, 1655 szó); a 2. kapu elindult. A régi hat szöveg öt hibás jelentése külön javítási feladat.
- 2026-12-17: a lektori lapok szempontjai közé került, hogy a természetes japán nyelvhasználat az elsődleges, és hogy a gépi ellenőrzőn való átjutás ezt nem bizonyítja (`lapok.mjs`, mindkét lektori lap). A szövegek, az ellenőrzőösszegek és a tanulói lapok nem változtak.
- 2026-12-17: a felület a lektorálással párhuzamosan, kizárólag próbaszövegekkel készült (`tests/fixtures/reading-v178/`): szövegközi kérdések és a Kérdések olvasás közben kapcsoló, a félbehagyott próbálkozás mentése az eszközön, az új műfajok, a beszélők és a bekezdésen belüli sortörés, a fordításban is (a forrásban „ / ”). A pilot szövegei, ellenőrzőösszegei és lapjai nem változtak. Javaslat, a felhasználó döntésére: a japán sortörés a fordításban is jelenjen meg ott, ahol a japánban van (T2 c1/p1, c1/p8, c2/p6, c3/p8; T4 c1/p1, c1/p2, c1/p6). Ez a magyar sorokat és az ellenőrzőösszeget érinti, ezért a 2. kapu utáni javítási körbe kerülne.
- 2026-12-17: a felhasználó jóváhagyta a fordítás sortörését a T2 négy és a T4 három bekezdésében (F-T2-01–04, F-T4-01–03), a 2. kapu javítási körében. Feltételek: a magyar sortörés ugyanott, ahol a japán; a lektor elé került japán szöveg emiatt nem változik; az ellenőrzőösszegek és a tanulói lapok frissülnek; ha a tördelés a jelentést vagy a levélformát érinti, a fordítás visszamegy ellenőrzésre. Most csak a döntés, a javasolt sorok és a japán rész ellenőrzőösszege került ide; a szövegek, az ellenőrzőösszegek és a lapok nem változtak.
- 2026-12-22: a felhasználó döntése: a lektorálás felfüggesztve, csak külön kérésére folytatódik. A kapuk nem tekinthetők lezártnak; az öt szöveg, az ellenőrzőösszegek és a lapok nem változtak, a main és a kiadás érintetlen.
- 2026-12-22: külön feladatként elkészült a régi szövegek öt hibás jelentésének (今, 日) javítása a fejlesztői ágon (`jelentes-ellenorzes.md`, utolsó rész).
