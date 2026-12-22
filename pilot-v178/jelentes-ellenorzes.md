# Kézi jelentés-ellenőrzés: V13.178 pilot, öt új szöveg

Frissítve: 2026-12-17. Az 1. kapu (technikai ellenőrzés) kötelező lépése (döntés: 2026-12-16).

## Módszer

- A lista a `jelentes-lista.txt`, a `node pilot-v178/qa.mjs` állítja elő. Benne van minden szómagyarázat nélküli tartalmi szó szövegenként: hol áll, mit mutat a szólap az adott helyen (alapjelentés, `@sense` választás, „itt:” pontosítás), és a szókincs összes jelentése a lecke számával.
- Mind a 565 szósort a bekezdés szövegével együtt néztem át: illik-e a szólapon látható jelentés a mondatba.
- Jelölések a listában: 59 sor [T] (több tanított jelentés, a szöveg választ), 16 sor [K] (leckéhez rendelt kivétel), 0 sor [U] (nem tanított jelentés listáján).

## Hibás jelentés, javítva

| Szó | Hol | A szólapon volt | Javítás |
|---|---|---|---|
| 日 (ひ, nap) | T4 c1/p5, c1/p6; T1 c1/p2, c1/p10, c2/p1, c2/p2, c3/p1, c3/p4, c3/p6, c3/p9; T2 c1/p7 | tűz (火, 20. lecke) | szómagyarázat mindhárom szövegben: 日 = nap (naptári nap) |

Oka: a szókincsben a ひ kanán csak a 火 (tűz) áll. A 日 (nap) önálló szóként egyik leckében sincs, csak példamondatokban (15., 18., 21. és 27. lecke). A szólap a kana alapján keres, így szómagyarázat nélkül a „tűz” jelent volna meg. A szabály szerint („Ha nincs megfelelő leckéhez rendelve, akkor szómagyarázat vagy külön indokolt kivétel szükséges”) szómagyarázat jár; kivétel itt nem segítene, mert a szólap a szókincs jelentését mutatná.

A `qa.mjs` ezt mostantól hibának veszi az öt új szövegben („ismert jelentéshiány”: ひ és いま). Próba: a T4 szómagyarázatát ideiglenesen kivéve a qa.mjs két hibát jelzett (c1/p5, c1/p6) és 1-es kóddal lépett ki; visszatéve újra rendben.

## Pontosítva, új „itt:” sorral

| Szó | Hol | A szólapon | Pontosítás |
|---|---|---|---|
| おこなう | T4 c1/p1 (おこなわれます) | végrehajt, intéz, cselekszik (32. lecke) | itt: megrendez (ünnepséget) |
| いくら | T3 c1/p7 (お金がいくらぐらい) | mennyibe kerül? (4. lecke) | itt: mennyi (pénz) |
| どうぞ | T2 c1/p7 (どうぞお体を大切に) | tessék (2. lecke) | itt: kérem (udvarias kérésben) |

Az おこなう szókincsében a „végez, tart (rendezvényt)” jelentés is megvan, de leckéhez nincs rendelve; a 32. leckei jelentés marad, a pontosítás mondja meg, mit jelent itt.

## A kiegészítő réteg korábbi pontosításai: átnézve, rendben

- あげる, T3 c1/p4: felhúz, felemel (30. lecke); itt: feltesz (a csomagtartóra). A のせる nem tanult.
- とどける, T3 c1/p9, c1/p11: kézbesít, kiszállít (25. lecke); itt: lead (a talált holmit).
- だす, T1 c3/p3, c3/p8: felad (levelet) (9. lecke); itt: kiviszi (a szemetet).
- おばあさん, T1 egész szöveg: nagymama (másé) (13. lecke); itt: idős asszony, a szomszéd néni. A c2/p5-ben (おばあさんのカップ) külön sor visszaállítja: nagymama (másé), mert ott Anna nagymamájáról van szó.
- すく, T1 c2/p8: üres(edik), kiürül (30. lecke); itt: おなかが すく = megéhezik.
- あと, T1 c4/p10: után, azután (14. lecke); itt: még (a hátralévő időről).
- たのしみ, T2 c3/p8: kellemes időtöltés, szórakozás (42. lecke); itt: たのしみに する = örömmel vár valamit.

## Több tanított jelentés [T]: a választás mindenütt illik

- T5: つく (érkezik), かかる (tart, időről), いる (van, élőlény), はやい (korai), かう (vesz), はな (virág), とる (fényképet készít), はる (tavasz).
- T4: できる (tud), きる (ruhát felvesz), かえる (hazamegy).
- T3: どう (milyen, hogyan), とる (ellop, elvesz), かける (telefonál).
- T1: りょう (kollégium), すむ (lakik), かえる (hazamegy), あう (c1/p4 megfelel; c3 találkozik), ふく (ruha), かう (vesz), かた (személy, udvarias), はる (ragaszt), たつ (telik, időről), はな (virág), とる (fényképet készít), ひく (zongorán játszik), いる (van, élőlény).
- T2: はる (tavasz), かえる (hazamegy), いる (van, élőlény), とる (fényképet készít), りょう (kollégium), すむ (lakik), あう (találkozik), とまる (megszáll), はし (híd), たのしみ (lásd fent).

## Leckéhez rendelt kivételek [K]: rendben

ありがとう, すみません, もういちど, ぜんぶ, つぎ, さいご, おかげ, なさる, よろしく. Az új kivételek indoklása a `tools/reading-lib.mjs` LESSON_EXCEPTIONS listájában; az おかげ új javaslat (24. lecke, 7. pont, のおかげで).

## Szó szerinti jelentés, elfogadva (nincs változtatás)

- 一人で (egy ember): a kifejezés értelme „egyedül”, a fordítás ezt mutatja. T5 c2/p1, T1 c1/p3, c3/p10.
- 持って帰る, 持ってくる (kézben tart, fog; hazamegy, jön): összetett jelentés, a fordítás mutatja. T4 c1/p4, T1 c2/p5, c3/p1, c4/p3.
- さくら a さくらこうえん névben (cseresznyefa / virág): a park neve szó szerint ezt jelenti. T4 c1/p2.
- おかあさん a naplóban (édesanya): a はは nem tanult; a lektori lap T5 2. célzott kérdése.

## A hat meglévő szövegben ugyanez a hiba van

| Szöveg | Hely | Szó | A szólapon | Helyesen |
|---|---|---|---|---|
| n5-atarashii-tomodachi | c1/p1 | 今 (いま) | nappali (居間, 2. lecke) | most |
| n4-toshokan-yoru | p2, p6 | 今 (いま) | nappali (居間, 2. lecke) | most |
| n5-atarashii-tomodachi | c2/p1 | 日 (ひ) | tűz (火, 20. lecke) | nap |
| n4-densha-no-tegami | p9 | 日 (ひ) | tűz (火, 20. lecke) | nap |

Az n5-ame-no-hi címében is 日 áll, de a cím szavai nem kerülnek a szólistába.

A V13.178 feltétele szerint a hat szöveg forrása, JSON-ja és rögzített kivonata nem változhat, ezért itt csak jelzem. Javaslat, külön döntésre: a három érintett szövegben (öt helyen) szómagyarázat a két szóhoz (a forrás, a JSON és a rögzített kivonat tudatosan változik), utána az ひ és az いま felvétele az UNTAUGHT_SENSES listára, hogy a build a jövőben magától jelezze.

Javítva 2026-12-22-én, a V13.178 tartalmi kapuitól független feladatként, a fejlesztői ágon: mind az öt helyen szómagyarázat (今 = most, 日 = nap (naptári nap)), és az いま és az ひ felkerült az UNTAUGHT_SENSES listára. A szövegek, a fordítás és a kérdések nem változtak; a három szöveg forrásának, JSON-jának és indexének új kivonatát a tests/reading-data.test.js rögzíti.
