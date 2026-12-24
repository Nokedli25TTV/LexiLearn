# Olvasmányok 2.0, harmadik adag (hat N3-as szöveg): átnézési jegyzőkönyv

2026-12-23. A szövegek forrása az átnézéskor az `olvasmanyok-2/src/` mappában volt (18–23.), 2026-12-24 óta a `reading-src/`-ben, az app
könyvtárában van, betűre változatlanul (az ujjlenyomatok azonosak). A lépések az [OLVASMANYOK-2.md](OLVASMANYOK-2.md) 6. pontjának
minőségi kapuja szerint.

**Amit ez a jegyzőkönyv nem igazol.** A szövegeket, a fordítást és a kérdéseket ugyanaz az AI írta és nézte át, anyanyelvi lektor
nem látta őket. Ezért mind a hat állapota lektorálatlan (`@review none`), és az is marad, amíg lektor nem ellenőrzi.

## Az átnézett változat

Az ujjlenyomat a szöveg teljes csomagjából készül (szöveg, kana, fordítás, szókincs, nyelvtan, kérdések, magyarázatok). Ha
bármelyik változik, a `tests/reading-n3-new.test.js` jelez, és a szöveget újra át kell nézni.

| Szöveg | Ujjlenyomat |
|---|---|
| `n3-nihon-no-hatarakikata` | `3a8e0255ebce` |
| `n3-sns-to-wakamono` | `fe81f3447fa0` |
| `n3-machi-no-mirai` | `29cca0eb74dd` |
| `n3-kankouchi-no-henka` | `b57711eb699c` |
| `n3-ai-to-watashitachi` | `6cb1c75c0d6e` |
| `n3-chiisana-ketsudan` | `2df4dbfdb10f` |

| Szöveg | Műfaj, témakör | Fejezet | Szóegység (200–350) | Tartalmi szó: előfordulás / különböző | N3-as szó | Szómagyarázat | Megjegyzés | Kérdés |
|---|---|---|---|---|---|---|---|---|
| Munkakultúra Japánban | ismertető, munka és tanulás | 1 | 288 | 164 / 97 | 22 (23%) | 3 | 4 | 6 |
| Közösségi média és fiatalok | napló, társadalom és technika | 4 | 267 | 137 / 97 | 15 (15%) | 3 | 4 | 8 |
| A vidéki városok jövője | fiktív hír, társadalom és technika | 1 | 291 | 148 / 111 | 19 (17%) | 10 | 4 | 5 |
| Amikor sok a turista | ismertető, utazás | 1 | 287 | 162 / 116 | 18 (16%) | 4 | 4 | 6 |
| MI a mindennapokban | párbeszéd, társadalom és technika | 1 | 252 | 122 / 84 | 12 (14%) | 5 | 5 | 6 |
| Egy apró döntés | folytatásos történet, hétköznapok | 3 | 303 | 162 / 112 | 13 (12%) | 8 | 5 | 7 |

| Szöveg | Szómagyarázat (kártya nélkül) | Név | Nyelvtani megjegyzések |
|---|---|---|---|
| Munkakultúra Japánban | 働き方, 今, 日 | nincs | ～にくい, ～うちに, ～わけではない, ～につれて |
| Közösségi média és fiatalok | SNS, いいね, 何度 | まい | ～ずにはいられない, ～ような気がする, ～かわりに, ～からといって～わけではない |
| A vidéki városok jövője | 閉校する, 工房, カフェ, 生まれ変わる, 地元, 作り方, 明かり, そのとおり, 今, 日 | 月野町, 森, 田中 | ～とともに, ～たまま, ～をきっかけに, ～に対して |
| Amikor sok a turista | ため息をつく, お金, 案内, 今 | nincs | ～にとって, ～ばかりでなく, ～ないように, ～によって |
| MI a mindennapokban | AI, さっき, お久しぶり, 使い方, 書き直す | 佐藤, 木村 | ～らしくない, もう少しで～ところだった, ～とは限らない, ～というより, ～おそれがある |
| Egy apró döntés | 鳴る, 亡くなる, お前, タイヤ, もしもし, 兄さん, 今, 日 | 健一 | ～たまま, ～ばかり, ～たびに, ～ようとしない, それでも |

## A minőségi kapu lépései

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/build-reading.mjs --check`) | 0 hiba |
| 2 | nyelvtan és természetesség, mondatonként | javítások lent |
| 3 | kana, a teljes szövegen | egy független elemző (UniDic, fugashi) a 49 bekezdésből 32-ben ugyanazt az olvasatot adja. A 17 eltérő bekezdés mindegyikében a mi alakunk a helyes vagy a megszokott: 日本 (náluk にっぽん), 水曜日, 日曜日 és 誕生日 (náluk ～ひ), 一日で (náluk ついたち), 一か月 (náluk いちかげつ), 百回, 八十歳, 何を és 何も (náluk なん～), 私 (náluk わたくし), この間 (náluk このかん), 大きな箱 (náluk ばこ), 兄さん (náluk あにさん) |
| 4 | szótári alakok | 266 egységből 202 az elemzővel is egyezik. A másik 64-et az elemző bontja másképp: a ható alakot külön szónak veszi (帰れる, 選べる, 動ける), a する-igét és a két szóból álló alakokat szétszedi (卒業する, 気がつく, もう一度), a nyelvtani elemeket részekre bontja (につれて helyett 連れる), az お előtagot leválasztja (お客) |
| 5 | fordítás, mondatonként | két mondat pontosítva (lent) |
| 6 | szókártyák, egyenként (`@card`) | 391 különböző szó, mindegyiknél a szövegbeli jelentés szerint; a több jelentésűeknél kézi választás, a kártyától eltérő árnyalatot a szólap írja ki |
| 7 | állandó furigana | 56 jelölt rész a hat szövegben: minden N2-es, N1-es vagy a kandzsiadatban nem szereplő kandzsi, és minden név. A listát a teszt a kandzsiadatból külön is kiszámolja |
| 8 | kérdések a szövegből újra megválaszolva | 38 / 38 egyezik a kulccsal. A válaszoló ugyanaz az AI, amelyik írta őket, ezért ez nem független próba |
| 9 | kérdések a szöveg nélkül | a munkakultúra három kérdése kitalálható volt, átírva (lent) |
| 10 | a válaszok hossza | a helyes válasz 38-ból 2-szer volt a leghosszabb, de 21-szer a legrövidebb, ez is támpont lett volna. Kiegyenlítve: 5-ször a leghosszabb, 10-szer a legrövidebb; mindkettőt teszt védi (legfeljebb a harmada). A válaszok sorrendjét az app minden próbálkozásnál keveri |
| 11 | magyarázatok | mindegyik idézi azt a mondatot, amelyikből a válasz kiderül; az idézetet a gép szó szerint ellenőrzi |
| 12 | tényállítások (munkakultúra, turizmus) | letöltött és elolvasott források, lent |
| 13 | szint, második listával | lásd lent |

**A szint két forrásból.** A 391 szó mindegyikének N5-ös, N4-es vagy N3-as kártyája van a LexiLearnben. A második szintlistán 18
szó áll magasabban: N2-es a ミス, 同僚, 制度, 印, 切っ掛け, 然も, 画面, 校舎, 職人, 提案, かつて, 商店街, 訪れる, 任せる, やがて és 姿, N1-es a 集まり
és a 物置. Hétköznapi vagy a helyzetből érthető szavak, de a szintjük két forrás szerint nem egyforma, ezért a lektori lista is említi
őket. 20 szó ebben az alakban nincs a második listán (például 相談する, スマホ, 観光客), a többi ott is legfeljebb N3-as.

## Szókincsfedettség mintatanulókkal

A tartalmi szóelőfordulások ismertségi aránya / az egyedi ismert szavak aránya, százalékban, lefelé kerekítve. A mintatanuló minden
szót megtanult az adott leckéig. **Ezek példák, nem garanciák:** aki más sorrendben tanul, ugyanannyi szóval egészen más számot
kap (`tests/reading-coverage-app.test.js`).

| Szöveg | 6. lecke | 12. lecke | 24. lecke | 48. lecke | minden kártya |
|---|---|---|---|---|---|
| Munkakultúra Japánban | 34 / 22 | 51 / 40 | 72 / 64 | 84 / 79 | 96 / 96 |
| Közösségi média és fiatalok | 35 / 34 | 55 / 53 | 72 / 73 | 80 / 82 | 96 / 96 |
| A vidéki városok jövője | 24 / 25 | 39 / 43 | 62 / 68 | 76 / 79 | 89 / 90 |
| Amikor sok a turista | 35 / 31 | 53 / 49 | 75 / 71 | 84 / 81 | 97 / 96 |
| MI a mindennapokban | 33 / 29 | 48 / 47 | 68 / 64 | 76 / 75 | 93 / 95 |
| Egy apró döntés | 32 / 24 | 48 / 41 | 70 / 66 | 80 / 77 | 93 / 93 |

A 48. lecke végén járó mintatanuló minden negyedik, ötödik tartalmi szóelőfordulást még nem ismeri: ez várható, mert az N3-as szavak
nagy része lecke nélküli kártya. A nyelvtani elemek (につれて, わけではない) nem számítanak bele, a szómagyarázatos szavak mindig
ismeretlenek. A számítást a teszt szóegységenként, külön összeadással is ellenőrzi.

**Kézzel eldöntött ütközések.** 今 (most): a kanáján a 居間 (nappali) kártyája áll; 日 (nap): a 火 (tűz) kártyája; 鳴る (megszólal): a なる (válik)
kártyája. Egyik sem köthető össze, ezért mindig ismeretlennek számítanak. A 亡くなる a kártyáján is szerepel, ezért számít.

**Egy jelzett pontatlanság.** Az いい és a よい egy kártya (いい/よい). Az ellenőrző eddig két szónak számolta, a fedettség egynek;
a munkakultúra szövegében ez egy szó eltérést adott (98 és 97). Az ellenőrző most szintén kártyánként számol. A korábbi szövegek
számai ettől nem változtak.

## Ami az átnézés közben megváltozott

| Szöveg | Mi volt a baj | Mi lett |
|---|---|---|
| Munkakultúra Japánban | 働き方を変えよう: a 変える (megváltoztat) és a 帰る (hazamegy) ugyanarra a kártyára esett volna | 新しい働き方を考えようという声が、少しずつ広がってきました |
| Közösségi média és fiatalok | 要る (kell) és いる (van) ugyanarra a kártyára esett volna | もう使わないというわけではない |
| A vidéki városok jövője | できる két jelentéssel (készül el, illetve tud) egy szövegben | 店が一つ増えただけで |
| MI a mindennapokban | もう少しで…送ってしまいそうだった: a két „majdnem” szerkezet együtt nehézkes | もう少しで、そのまま送るところだったよ |
| Egy apró döntés | 手も顔も真っ青にして笑っていた: a 顔を真っ青にする elsápadást jelent, nem festékfoltot | 顔にまで青いペンキをつけて笑っていた兄の姿を… |
| Egy apró döntés | スマホは静まり: a telefonra nem természetes | やがて電話は切れ、部屋には時計の音だけが残った |
| Közösségi média és fiatalok | „elmúlt két óra”: úgy is érthető, hogy két óra telt el | „már hajnali kettő is elmúlt” |
| Egy apró döntés | „a hívás megszakadt”: technikai hibának hangzik, pedig csak nem vette fel | „a telefon elhallgatott” |
| Munkakultúra Japánban | „Miért maradt bent…?”: a bevezetőből és általános ismeretből kitalálható | mit jelent itt, hogy „nehéz” volt elsőként hazamenni |
| Munkakultúra Japánban | „Mit akar megmutatni a bekezdés az otthoni munkáról?”: a kiegyensúlyozott válasz magától adódott | kinek jelent gondot az otthoni munka |
| Munkakultúra Japánban | a hosszú munkaidő következményénél egy képtelen válasz | hihető, de a szövegben nem szereplő válasz |
| mind a hat | a helyes válasz túl gyakran a legrövidebb | 11 válasz átírva |

Eltérés a tervtől (OLVASMANYOK-2.md 5. pont): egyik téma sem változott. A munkakultúra szövegébe a ～にくい és a ～うちに is bekerült,
a vidéki város szövegébe a ～たまま, mert a szövegek ezekre épülnek.

## Források

A két ismertető általánosan fogalmaz, számadat és valódi városnév nélkül. A vidéki város, az élelmiszercég és minden szereplő
kitalált; a másik négy szövegben nincs tényállítás, amelyet ellenőrizni kellett volna. Csak olyan oldal áll itt, amelyet letöltöttünk
és elolvastunk.

### Munkakultúra Japánban

| Állítás a szövegben | Hol olvastuk |
|---|---|
| régebben sokan nehezen indultak haza a többiek előtt | [tsunagu Japan 1] (a munkahelyi légkör miatt nehéz kilógni a sorból, késő estig dolgoznak); [nippon.com 1] (a késő estig bent maradás a lojalitás kifejezése volt); [nippon.com 2] (nehéz a légkör miatt időben, 定時-kor hazamenni) |
| aki sokáig bent maradt, arról jót gondoltak | [nippon.com 1], [nippon.com 3] (a cégek a hosszú munkaidőt értékelték; aki nem tudott maradni, azt kevésbé hatékonynak tartották) |
| a fáradtság és a túlmunka gondot okoz | [tsunagu Japan 1] (fáradtan is dolgoznak, egészségügyi következmények) |
| új munkamódra és értékelésre van szükség, és a munkaidő rövidül | [nippon.com 3], [nippon.com 4] (a munkaórák száma a mérés kezdete óta a legalacsonyabb) |
| az otthoni munka előnye, hogy nincs bejárás | [nippon.com 5] (41% ezt nevezte előnynek) |
| hátránya, hogy nehezebb a kollégákkal beszélni, és összefolyik a munka és a pihenés | [nippon.com 5] (15%, illetve 14%), [nippon.com 6] (sokan a könnyebb kommunikáció miatt mennek vissza az irodába) |

**Közvetett alátámasztás:** a „főnök előtt nehéz hazamenni” (上司より先に帰りにくい) megfogalmazást szó szerint egyik elolvasott forrásban
sem találtuk. A források a munkahelyi légkörről és a bent maradás elvárásáról írnak.

### Amikor sok a turista

| Állítás a szövegben | Hol olvastuk |
|---|---|
| zsúfolt buszok, a helyiek nem férnek fel | [nippon.com 7] (a busz mindig tele, többet el kell engedni), [nippon.com 8] |
| szemét, éjszakai zaj a lakóövezetben | [nippon.com 7], [nippon.com 9] (bőröndöt húznak éjjel a lakóutcákon, eldobált szemét) |
| fénykép miatt belépnek mások területére | [tsunagu Japan 2], [JNTO 1] (kérik, hogy ne lépjenek magánterületre) |
| a turizmus munkát és bevételt hoz, épületek újulnak meg | [nippon.com 10] (történelmi épületek felújítása vendégek fogadására), [nippon.com 8] (a turizmus a város termelésének nagyjából a tizede) |
| csomagátvétel az állomáson, szállítás a szállodáig | [tsunagu Japan 3] (átvétel a kiotói állomáson, kiszállítás a városi szállodákba), [JNTO 2] (átvevőpultok, szállítás szállodáig) |
| a templomok a kora reggeli látogatást ajánlják, hogy eloszoljon a tömeg | [nippon.com 7], [nippon.com 8], [JNTO 1] |
| táblák a turistáknak | [nippon.com 7] és [nippon.com 9] (figyelmeztető táblák Gionban); a szövegben idézett táblafelirat saját szöveg |

[tsunagu Japan 1]: https://www.tsunagujapan.com/the-reason-japanese-people-dont-take-off-from-work/
[tsunagu Japan 2]: https://www.tsunagujapan.com/4-important-tips-for-taking-travel-photos-in-japan/
[tsunagu Japan 3]: https://www.tsunagujapan.com/you-wont-get-lost-with-this-a-complete-guide-to-kyoto-station-the-entrance-to-the-old-capital/
[nippon.com 1]: https://www.nippon.com/en/currents/d00346/
[nippon.com 2]: https://www.nippon.com/ja/features/h00263/
[nippon.com 3]: https://www.nippon.com/ja/currents/d00346/
[nippon.com 4]: https://www.nippon.com/ja/articles/-/10376
[nippon.com 5]: https://www.nippon.com/ja/articles/-/9723
[nippon.com 6]: https://www.nippon.com/ja/articles/-/9636
[nippon.com 7]: https://www.nippon.com/ja/articles/-/6891
[nippon.com 8]: https://www.nippon.com/en/articles/-/16356
[nippon.com 9]: https://www.nippon.com/ja/articles/-/2950
[nippon.com 10]: https://www.nippon.com/en/articles/-/19772
[JNTO 1]: https://www.japan.travel/en/destinations/kansai/kyoto/
[JNTO 2]: https://www.japan.travel/en/plan/getting-around/luggage-storage/

## Amit egy lektornak érdemes megnéznie

Nem blokkoló lista: a fejlesztés nem vár rá.

| Szöveg | Kérdés |
|---|---|
| Munkakultúra Japánban | 「まだ上司が残っているので、帰れません。」: hihető-e így, idézetként a szöveg elején? |
| Munkakultúra Japánban | 長い時間働く人は、「まじめな人」だと思われることもありました: jó-e a まじめ, vagy természetesebb volna a 熱心? |
| Munkakultúra Japánban | その変化の小さな印なのかもしれません: jó szó-e itt a 印? |
| Közösségi média és fiatalok | 約束の一か月: érthető-e, hogy saját magának tett ígéretről van szó? |
| Közösségi média és fiatalok | 自分だけ仲間に入れてもらえなかったような気がした: nem túl erős-e a helyzethez? |
| A vidéki városok jövője | 家具の工房とカフェに生まれ変わりました: természetes-e két dolog felsorolása a に előtt? |
| A vidéki városok jövője | 「そのとおりだと思います。だから、まず続けることが大切なんです」: jól fűződik-e a だから? |
| Amikor sok a turista | 観光客が多いのは、町にとって、もちろんいいことでもあります: jó helyen áll-e a もちろん? |
| Amikor sok a turista | 「ここは、毎日暮らしている人がいる場所です。…」: kiírnának-e ilyet egy valódi táblára? |
| MI a mindennapokban | 弱くなるおそれがあると思う: nem túl hivatalos-e két kolléga beszélgetésében? |
| MI a mindennapokban | 使うなとは言っていないよ: illik-e Kimura beszédmódjához a többi mondata (～なの, ～でしょう) mellett? |
| Egy apró döntés | 何を言えばいいのか、まだわからない: jól hat-e a jelen idő a múlt idejű elbeszélésben? |
| Egy apró döntés | 「お前には関係ない」, 「今日、お前の誕生日だろう」: jó-e a két fivér közt mindkét helyen az お前? |
| Egy apró döntés | 新しいのを買ってもらえなかった健一のために、兄が自分の自転車を直してくれたものだ: nem túl összetett-e N3-as szinten? |
| mind a hat | a második szintlistán magasabb 18 szó: kell-e hozzájuk szómagyarázat? |
| mind a hat | az állandó furiganát kapó kandzsik listája: van-e olyan, amelyhez N3-on nem kell, vagy hiányzik valamelyik? |

## Megjelenítés

A hat szöveget az app mai, változatlan kódja jeleníti meg (`tests/reading-n3-new.test.js`, böngészőben a 3i csoport: telefon és
asztali méret, sötét és világos téma, kandzsi és kana nézet, fejezetek, beszélők, szövegbeli kérdések, valódi offline próba
leállított szerverrel). Ami az adatban megvan, de az appban még nem látszik, mert a felület módosítása külön döntés:

- **az állandó furigana:** a kandzsi nézet ma furigana nélkül mutatja a szöveget; az olvasat a szóra koppintva és a kana nézetben látszik;
- az N3 szintszűrő és az összesítés, az „Ismertető” műfajnév, a témakör, a „Lektorálatlan” felirat és a válasz magyarázata;
- az N3 nyelvtanra mutató hivatkozás témája: a szólapon a pont neve megjelenik, a hely neve üres zárójel.
