# Olvasmányok 2.0, első adag (három N5-ös szöveg): átnézési jegyzőkönyv

2026-12-23. A szövegek forrása az `olvasmanyok-2/src/` mappában van. A lépések az [OLVASMANYOK-2.md](OLVASMANYOK-2.md) 6. pontjának
minőségi kapuja szerint. Az app könyvtárában a három szöveg még nincs benne.

**Amit ez a jegyzőkönyv nem igazol.** A szövegeket, a fordítást és a kérdéseket ugyanaz az AI írta és nézte át, anyanyelvi lektor
nem látta őket. Ezért mind a három állapota lektorálatlan (`@review none`), és az is marad, amíg lektor nem ellenőrzi.

## Az átnézett változat

Az ujjlenyomat a szöveg teljes csomagjából készül (szöveg, kana, fordítás, szókincs, nyelvtan, kérdések, magyarázatok). Ha
bármelyik változik, a `tests/reading-n5-new.test.js` jelez, és a szöveget újra át kell nézni.

| Szöveg | Ujjlenyomat |
|---|---|
| `n5-watashi-no-ichinichi` | `2a3297c7000b` |
| `n5-nihon-no-konbini` | `23dde1a9d286` |
| `n5-shuumatsu-umi-e` | `682a8f4d1803` |

| | Egy napom | Japán kisboltjai | Hétvégén a tengerhez |
|---|---|---|---|
| műfaj, témakör | történet, mindennapok | ismertető, étkezés | történet, utazás |
| szóegység (N5: 80–130) | 115 | 101 | 118 |
| tartalmi szó: előfordulás / különböző | 64 / 46 | 59 / 46 | 58 / 47 |
| szómagyarázat | おはよう | 今, あたためる, おねがいします | nincs |
| tulajdonnév | ゆき (kutya) | リサ | そうた, みお |
| lecke nélküli, kártyás szó | nincs | おべんとう (N4) | おちゃ, みず (N5), おべんとう (N4) |
| kérdés | 4 | 4 | 4 |

## A minőségi kapu lépései

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/build-reading.mjs --check olvasmanyok-2/src`) | 0 hiba |
| 2 | nyelvtan és írásmód, mondatonként | öt javítás a japán szövegben, egy a nyelvtani megjegyzésekben (lent) |
| 3 | kana, a teljes szövegen | egy független elemző (UniDic, fugashi) mind a 15 bekezdésben ugyanazt az olvasatot adja; egyetlen eltérés: 日本 náluk にっぽん, nálunk にほん, mindkettő helyes |
| 4 | szótári alakok | az 52 ragozott alakból 50 az elemzővel is egyezik; a másik kettőt az elemző bontja másképp: a kanával írt おきます-t おく-ként (nálunk 起きる, felkel), a さんぽする-t csak さんぽ-ként |
| 5 | fordítás, mondatonként | a javított mondatoké újra egyeztetve; a bevezető egyszer pontosítva (lent) |
| 6 | szókártyák, egyenként (`@card`) | 119 különböző szó, mindegyik a szövegbeli jelentésével egyezik; a több jelentésűeknél kézi választás |
| 7 | kérdések kulcs nélkül, kevert válaszokkal | 12 / 12 egyezik a kulccsal |
| 8 | kérdések a szöveg nélkül | egy kérdés kitalálható volt, kicseréltük (lent) |
| 9 | magyarázatok | mindegyik idézi azt a mondatot, amelyikből a válasz kiderül; az idézetet a gép szó szerint ellenőrzi |
| 10 | tényállítások (kisboltok) | források lent |
| 11 | szint, második listával | a 119 szóból 112 N5–N4 a második listán is; こと, 私, 明日: N5–N4 és egy ritkább olvasatuk magasabb; 温める: ott N3, itt szómagyarázatot kap; 一緒に, 散歩する, お弁当 nincs rajta ebben az alakban |

## Szókincsfedettség mintatanulókkal

A tartalmi szóelőfordulások ismertségi aránya / az egyedi ismert szavak aránya, százalékban, lefelé kerekítve. A mintatanuló minden
szót megtanult az adott leckéig. **Ezek példák, nem garanciák:** aki más sorrendben tanul, ugyanannyi szóval egészen más számot
kap (`tests/reading-coverage-app.test.js`).

| Szöveg | 6. lecke | 12. lecke | 24. lecke | 48. lecke | minden kártya |
|---|---|---|---|---|---|
| Egy napom | 71 / 71 | 85 / 89 | 98 / 97 | 98 / 97 | 98 / 97 |
| Japán kisboltjai | 42 / 39 | 69 / 71 | 89 / 91 | 93 / 93 | 96 / 95 |
| Hétvégén a tengerhez | 50 / 46 | 79 / 80 | 91 / 91 | 91 / 91 | 100 / 100 |

A korábbi becslés (12. lecke végén 70–89%, 24. végén 95–97%) ezekre a szövegekre nem áll: a kisboltos a 12. leckénél 69%, a 24.
végén a három szöveg 89–98%.

**Kézzel eldöntött ütközések.** 今 (most): a kanáján a 居間 (nappali) kártyája áll, ezért nem köthető össze, mindig ismeretlennek
számít. あたためる: szómagyarázatot is kap, de a kártyája ugyanaz a szó, ezért számít. A több jelentésű kártyák (いる, あく, かう,
できる, あう, のむ, つく, かぜ, あげる, とる) közül a szólap a szövegbeli jelentést mutatja; a fedettség a kártyát nézi, tehát aki a
かぜ-t „nátha” jelentéssel tanulta meg, annak a „szél” is ismertnek számít. Ez az egy kana, egy kártya elv következménye.

## Ami az átnézés közben megváltozott

| Szöveg | Mi volt a baj | Mi lett |
|---|---|---|
| Egy napom | nem derült ki, honnan látja reggelente a kutyát, pedig egy magyarázat erre épült | まどからこうえんを見ます |
| Egy napom | délután csak a kutya volt ott, mégis a bácsitól kérdezett | あの白いいぬとおじいさんがいました |
| Egy napom | 毎あさ: szokatlan, félig kandzsis írásmód | まいあさ |
| Egy napom | a bevezető angolórát ígért, a szövegben nincs ilyen jelenet | „Korai kelés, busz és egy nagy, fehér kutya a parkban.” |
| Hétvégén a tengerhez | nem derült ki, honnan van a hal | おべんとうのさかなを |
| Hétvégén a tengerhez | a hazafelé tartó vonaton 来ましょう (jöjjünk) | 行きましょう (menjünk), a fordításban, a kérdésben és a magyarázatban is |
| Hétvégén a tengerhez | a nyelvtani megjegyzés szerint a まえに előtt „mindig” szótári alak áll; főnévvel (えきのまえに) nem | „az ige mindig szótári alakban áll” |
| Japán kisboltjai | az éjszakai nyitvatartás kérdése a szöveg nélkül is kitalálható | hol említ kisboltot a szöveg |

Eltérés a tervtől: az „Egy napom” japánóra és esti lecke helyett a kutya köré épül; a szókincs így rövidebb, a történet kerekebb.

## Források (Japán kisboltjai)

A kereső kivonata alapján, a lapok teljes szövegét nem olvastuk végig. A szöveg ezért általánosan fogalmaz („sok”, „lehet”), számot
nem mond.

| Állítás | Források |
|---|---|
| sok bolt éjjel is nyitva van | [Japan Fair Trade Commission, 2020](https://www.jftc.go.jp/houdou/pressrelease/2020/sep/200902_1.html): 2020 júliusában 48 888 bolt volt nyitva 24 órán át; [nippon.com](https://www.nippon.com/articles/-/19496) |
| az állomásoknál és a kisebb helyeken is van | [JNTO](https://www.japan.travel/en/japan-magazine/2002_konbini/), [nippon.com](https://nippon.com/en/guide-to-japan/gu013004) |
| csomagot lehet feladni | [JNTO](https://www.japan.travel/en/japan-magazine/2002_konbini/), [Tokyo Cheapo](https://tokyocheapo.com/living/what-you-can-do-convenience-store/) |
| koncertjegyet lehet venni | [Lawson Ticket](https://cdn.l-tike.com/guide/loppi_english.html), [Tokyo Cheapo](https://tokyocheapo.com/living/what-you-can-do-convenience-store/) |
| az eladó megkérdezi: あたためますか | [tsunagu Japan](https://www.tsunagujapan.com/ja/12-phrases-at-convenience-stores-with-responses/), [Coto Academy](https://cotoacademy.com/convenience-store-japanese/?noredirect=en-US) |

## Amit egy lektornak érdemes megnéznie

- **Egy napom:** az あの白いいぬ (a „már ismert” kutya) és a さんぽしています alanya, a kutya; a napló végén az いいます jövő értelemben.
- **Japán kisboltjai:** てんいんが vagy てんいんさんが; a コンビニ kártyája „éjjel-nappali”, a fordítás „kisbolt”.
- **Hétvégén a tengerhez:** つめたいですね és わらいました együtt; az, hogy a macska az おべんとう halából kap.
- **おじいさん:** a kártyán „nagypapa (másé)”, itt „idős bácsi”; a szólap a szövegbeli jelentést mutatja.

## Megjelenítés

A három szöveget az app mai, változatlan kódja jeleníti meg (`tests/reading-n5-new.test.js`, böngészőben a 3i csoport: telefon és
asztali méret, sötét és világos téma, kandzsi és kana nézet, valódi offline próba leállított szerverrel). Ami még nem látszik az
appban, mert a megjelenítés az 5. fázis feladata: az „Ismertető” műfajnév (a kisboltos szöveg sorában a műfaj helye üres), a témakör,
a „Lektorálatlan” felirat és a válasz magyarázata.
