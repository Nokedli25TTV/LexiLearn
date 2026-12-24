# Olvasmányok 2.0, második adag (három N4-es szöveg): átnézési jegyzőkönyv

2026-12-23. A szövegek forrása az átnézéskor az `olvasmanyok-2/src/` mappában volt, 2026-12-24 óta a `reading-src/`-ben, az app
könyvtárában van, betűre változatlanul (az ujjlenyomatok azonosak). A lépések az [OLVASMANYOK-2.md](OLVASMANYOK-2.md) 6. pontjának
minőségi kapuja szerint.

**Amit ez a jegyzőkönyv nem igazol.** A szövegeket, a fordítást és a kérdéseket ugyanaz az AI írta és nézte át, anyanyelvi lektor
nem látta őket. Ezért mind a három állapota lektorálatlan (`@review none`), és az is marad, amíg lektor nem ellenőrzi.

## Az átnézett változat

Az ujjlenyomat a szöveg teljes csomagjából készül (szöveg, kana, fordítás, szókincs, nyelvtan, kérdések, magyarázatok). Ha
bármelyik változik, a `tests/reading-n4-new.test.js` jelez, és a szöveget újra át kell nézni.

| Szöveg | Ujjlenyomat |
|---|---|
| `n4-hajimete-no-arubaito` | `9990a3f9ecca` |
| `n4-nihon-no-shokuji` | `ad0b6e743f01` |
| `n4-ryokou-no-shippai` | `6905dc369ccc` |

| | Az első diákmunkám | Étkezés Japánban | Egy elrontott utazás |
|---|---|---|---|
| műfaj, témakör | történet, munka és tanulás | ismertető, étkezés | történet, utazás |
| szóegység (N4: 130–220) | 182 | 177 | 199 |
| tartalmi szó: előfordulás / különböző | 104 / 71 | 100 / 61 | 112 / 82 |
| szómagyarázat | どきどきする, 書き方 | いただきます, おそうしき, 立てる, によって, 今 | はず, 方向, 今 |
| tulajdonnév | たくや | マルコ | みさき |
| lecke nélküli, kártyás szó | 店長, 失敗 | ごちそうさまでした, 気持ち, 構う, 勿論 | おかしい, スマホ, 電池, 食堂, スープ |
| nyelvtani megjegyzés | ～と, ～てくれます, ～ようになります | ～てはいけません, ～てもかまいません, ～によって | ～はずなのに, ～ようとしました, ～ば |
| kérdés | 4 | 5 | 5 |

## A minőségi kapu lépései

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/build-reading.mjs --check`) | 0 hiba |
| 2 | nyelvtan és írásmód, mondatonként | javítások lent |
| 3 | kana, a teljes szövegen | egy független elemző (UniDic, fugashi) a 19 bekezdésből 16-ban ugyanazt az olvasatot adja; a három eltérés: 日本 kétszer (náluk にっぽん, nálunk にほん, mindkettő helyes) és 一週間後 (náluk いちしゅうかんご, a helyes a mi いっしゅうかんご alakunk) |
| 4 | szótári alakok | 102 egységből 90 az elemzővel is egyezik. A másik 12-t az elemző bontja másképp: する nélkül (どきどきする, 注文する, びっくりする, 食事する, 旅行する), az お előtaggal (おきゃく), két szóra (もう一度, 書き方), vagy a ható alakot külön szónak veszi (運べる, とれる; nálunk 運ぶ, 撮る) |
| 5 | fordítás, mondatonként | egy mondat pontosítva (lent) |
| 6 | szókártyák, egyenként (`@card`) | 167 különböző szó, mindegyiknél a szövegbeli jelentés szerint; a több jelentésűeknél (飲む, 箸, 戻る, 撮る) kézi választás; a 切れる kártyája „elszakad”, a szólap hozzáteszi, hogy itt lemerülést jelent |
| 7 | kérdések a szövegből újra megválaszolva | 14 / 14 egyezik a kulccsal. A válaszoló ugyanaz az AI, amelyik írta őket, ezért ez nem független próba |
| 8 | kérdések a szöveg nélkül | három kérdés kitalálható volt, kicseréltük (lent) |
| 9 | a helyes válasz hossza | 14 kérdésből 9-nél a helyes válasz volt a leghosszabb; kiegyenlítve 3 maradt, teszt védi |
| 10 | magyarázatok | mindegyik idézi azt a mondatot, amelyikből a válasz kiderül; az idézetet a gép szó szerint ellenőrzi |
| 11 | tényállítások (étkezés) | teljes szövegükben elolvasott források, lent |
| 12 | szint, második listával | a 167 szóból 146 N5–N4 a második listán is (közülük a こと, 空 és 私 egy másik olvasata magasabb); 10 ott magasabb szintű: すると, 店長, 叱る, 割る, 決まり, 電池, スープ (N3), うどん (N2), サンドイッチ, 茶碗 (N1); 11 nincs rajta ebben az alakban |

A 方向 fordítva tér el: a második listán N5–N4, a LexiLearn kártyáján N3, ezért szómagyarázatot kap, és kanával áll. A 12. lépés tíz
eltérő szava a LexiLearn szótárában N5-ös vagy N4-es kártya. Hétköznapi szavak, a szöveg helyzete is segíti a
megértésüket, de a szintjük két forrás szerint nem egyforma, ezért a lektori lista is említi őket.

## Szókincsfedettség mintatanulókkal

A tartalmi szóelőfordulások ismertségi aránya / az egyedi ismert szavak aránya, százalékban, lefelé kerekítve. A mintatanuló minden
szót megtanult az adott leckéig. **Ezek példák, nem garanciák:** aki más sorrendben tanul, ugyanannyi szóval egészen más számot
kap (`tests/reading-coverage-app.test.js`).

| Szöveg | 6. lecke | 12. lecke | 24. lecke | 48. lecke | minden kártya |
|---|---|---|---|---|---|
| Az első diákmunkám | 35 / 36 | 50 / 56 | 80 / 84 | 90 / 91 | 98 / 97 |
| Étkezés Japánban | 31 / 27 | 53 / 50 | 79 / 75 | 84 / 83 | 91 / 91 |
| Egy elrontott utazás | 41 / 42 | 74 / 70 | 86 / 84 | 90 / 87 | 97 / 97 |

Az étkezési szöveg a legnehezebb: a 48. lecke után is nagyjából minden hatodik tartalmi szóelőfordulás ismeretlen, mert a téma saját szavai
(いただきます, おそうしき, 立てる) nincsenek a leckékben. Ezek szómagyarázatot kapnak.

**Kézzel eldöntött ütközések.** 今 (most): a kanáján a 居間 (nappali) kártyája áll. 立てる (állít, beleállít): a kanáján a 建てる
(épít) kártyája áll, amely a két igét egyesíti, de a kiemelt jelentése „(fel)épít”. Egyik sem köthető össze, ezért mindig
ismeretlennek számítanak. A fedettség így inkább alábecsül, mint túloz.

## Ami az átnézés közben megváltozott

| Szöveg | Mi volt a baj | Mi lett |
|---|---|---|
| Étkezés Japánban | 食べ物や、料理を作った人に: úgy is érthető, hogy valaki az ennivalót és az ételt készítette | 食べ物と、それを作った人に |
| Egy elrontott utazás | 209 szó, a hosszú fejezet határa (200) fölött | rövidebbre fogva, 199 szó |
| Egy elrontott utazás | はずでした fordítása „Elvileg minden rendben volt”, ez elvette a feszültséget | „Elvileg mindennek rendben kellett volna lennie.” |
| Az első diákmunkám | かみ (papír): a kártyáján csak a „haj” jelentés áll | メモ |
| mind a három | a bevezető előre elmondta a fordulatot | rövidebb, sejtető bevezetők |
| Az első diákmunkám | „Mire számított, amikor az üzletvezető hívta?”: a szöveg nélkül is kitalálható | hogyan ment a munka az első nap után |
| Étkezés Japánban | „Min lepődött meg Marco?”: kitalálható | mit ír a szöveg a hangos evésről |
| Egy elrontott utazás | „Hogyan gondol az útjára?”: kitalálható | mit mond ma a tévedéséről |
| mind a három | a helyes válasz túl gyakran a leghosszabb | öt kérdés válaszai átírva |
| mind a három | a pontosítás „itt:” szóval kezdődött, a szólap ezt már kiírja, így duplán jelent volna meg | nélküle; az ellenőrző ezt mostantól hibának veszi |

**Második átnézés (2026-12-23, a felhasználó értékelése a `01d516f` commitról): négy kért pontosítás.** A két szöveg számai ezért
változtak; az első diákmunkáé változatlan.

| Szöveg | Mi volt a baj | Mi lett |
|---|---|---|
| Egy elrontott utazás | はんたいの電車: nem elég pontos, hogy az irány az ellenkező | はんたいほうこうの電車 (反対方向). A 反, 対 és 向 N3-as kandzsi, ezért kanával |
| Egy elrontott utazás | スマホで…、でんちがもうありませんでした: merev | しらべようとしましたが、スマホのでんちが切れていました; a fordítás, a szólap és a kérdés magyarázata is |
| Étkezés Japánban | a két köszönés jelentése egybemosva | az いただきます az ételnek, a ごちそうさまでした az étel készítőjének és másoknak (など) szól; a fordítás is, és a kérdés most a különbségre kérdez |
| Étkezés Japánban | マルコさんの国では…音を立ててはいけません: általánosítás egy meg nem nevezett országról | Marco saját szokása: マルコさんは、食べる時に音を立てないようにしていました (～ようにします: 43. lecke) |
| Étkezés Japánban | a 音を立てて食べていた fordítása „szürcsölt”, szűkebb a japánnál | „hangosan evett” |

Ezzel együtt változott: a ～てもかまいません megjegyzése a harmadik bekezdés tiltására utal, mert a negyedikben már nincs tiltás.

Eltérés a tervtől: az étkezési szövegben ～のがマナーです helyett ～てもかまいません szerepel, mert a szöveg második fele az
engedélyről szól. Az első munkanap szövegében a ～かた csak szómagyarázat (書き方).

## Források (Étkezés Japánban)

Mind a tíz oldalt teljes szövegében olvastuk. A szöveg általánosan fogalmaz („sokaknak”, „általában”, „szabad”).

| Állítás a szövegben | Hol olvastuk |
|---|---|
| evés előtt いただきます, utána ごちそうさまでした | [MAFF 1], [MAFF 2], [nippon.com 1] |
| az いただきます az ételnek szól, a ごちそうさまでした azoknak, akik dolgoztak érte, például a szakácsnak | [MAFF 1] (az étel alapanyagát adó természetnek; illetve nemcsak a szakácsnak, hanem a termelőknek és a halászoknak is), [nippon.com 1] |
| a rizses tálkát és a miszolevest kézbe veszik | [nippon.com 2], [nippon.com 3], [JNTO 1] (a rizses tálkáról) |
| a nagy tányért nem veszik kézbe | [nippon.com 3] (a főétel tányérjáról), [MAFF 3] (a főételt az edény felemelése nélkül eszik; a kis, kb. 15 cm-ig terjedő tálka kézbe vehető) |
| a pálcikát nem állítják a rizsbe, és pálcikáról pálcikára nem adnak ételt | [nippon.com 1], [nippon.com 4], [JNTO 1] |
| mindkettő a temetésre emlékeztet | [nippon.com 1], [nippon.com 4], [JNTO 1] |
| általában csendben esznek, a tésztánál szabad hangosan is | [JNTO 1] (a rámen és az udon név szerint), [nippon.com 5], [tsunagu Japan] |
| a tésztát csendben is lehet enni | [tsunagu Japan] (van, aki nem szürcsöl, mindenki maga dönt); árnyalja [nippon.com 5]: japán szemmel kissé kár érte |
| az étkezési szokások országonként mások | [nippon.com 5] (a hangos evés Japánon kívül szinte sehol nem elfogadott), [tsunagu Japan] |

Egyszerűsítés, amelyet a lektornak is jelzünk: a forrás szerint az いただきます a természet adományainak szól, a szöveg N4-es szóval
csak ételt (食べ物) mond. A második átnézés a JNTO kérdés-válasz oldalára (faq.japan-travel.jnto.go.jp) is hivatkozik; ezt a
munkakörnyezet hálózata nem engedi, ezért nem olvastuk, és a táblázat nem épít rá. Ugyanazt az állítást a fenti [JNTO 1] és
[tsunagu Japan] támasztja alá.

[MAFF 1]: https://www.maff.go.jp/j/keikaku/syokubunka/oishiiwashoku/article/14/
[MAFF 2]: https://www.maff.go.jp/j/pr/aff/2006/spe1_02.html
[MAFF 3]: https://www.maff.go.jp/chushi/syokuiku/katudou/attach/pdf/26_jireishuu-23.pdf
[nippon.com 1]: https://www.nippon.com/ja/guide-to-japan/gu020010/
[nippon.com 2]: https://www.nippon.com/ja/guide-to-japan/gu020011/
[nippon.com 3]: https://www.nippon.com/en/articles/-/18366
[nippon.com 4]: https://www.nippon.com/en/japan-data/h01362/
[nippon.com 5]: https://www.nippon.com/en/views/b07501/
[JNTO 1]: https://www.japan.travel/en/us/blog/table-manners-in-japan/
[tsunagu Japan]: https://www.tsunagujapan.com/wow_02293-fe1d9de4-21c2-418e-8933-a6e98ae5804b/

## Amit egy lektornak érdemes megnéznie

| Szöveg | Kérdés |
|---|---|
| Az első diákmunkám | はじめは、みんなしっぱいするよ。…見るといいよ。: hihető-e így egy üzletvezető hangja az új diákhoz? |
| Az első diákmunkám | まちがえないで運べるようになりました: jobb volna-e a まちがえずに? |
| Az első diákmunkám | すぐにかたづけるのをてつだいました: egyértelmű-e, hogy a すぐに a segítésre vonatkozik? |
| Az első diákmunkám | そう言ってから、少しわらってしまいました: nem hat-e úgy, mintha Takuját nevetné ki? |
| Étkezés Japánban | 「いただきます」は食べ物に、「ごちそうさまでした」は料理を作った人などに: elfogadható-e ez az egyszerűsítés (lásd fent)? |
| Étkezés Japánban | 食べる時に音を立てないようにしていました: egyértelmű-e, hogy Marco szokásáról van szó? Természetesen folytatja-e a 日本でも、ふつうはしずかに食べます? |
| Étkezés Japánban | はしからはしへ食べ物をわたすのも、だめです: illik-e a だめです egy ismertető szövegbe? |
| Étkezés Japánban | それを見て、おそうしきを思い出す人が多いからです: természetes-e az ok megfogalmazása? |
| Étkezés Japánban | 音を立てて食べる: a すする (szürcsöl) igének nincs kártyája a szótárban, ezért nem szerepel. A szöveg így is érthető-e a tésztaevés szokásáról? |
| Egy elrontott utazás | これでだいじょうぶなはずでした: természetes-e a bekezdés végén? |
| Egy elrontott utazás | はんたいほうこうの電車: jól olvasható-e kanával, vagy kivételesen kandzsival, furiganával kellene? |
| Egy elrontott utazás | そこは名前も知らない小さい町でした: természetes-e a mondatfűzés a つぎの駅でおりると után? |
| mind a három | a kanával írt szavak (például しらべる, ねる, のる, てつだう) aránya: olvasható-e így egy N4-es tanulónak? |
| mind a három | a második szintlistán magasabb szavak (店長, 叱る, 割る, 電池, 決まり): kell-e hozzájuk szómagyarázat? |

## Megjelenítés

A három szöveget az app mai, változatlan kódja jeleníti meg (`tests/reading-n4-new.test.js`, böngészőben a 3i csoport: telefon és
asztali méret, sötét és világos téma, kandzsi és kana nézet, valódi offline próba leállított szerverrel). Ami még nem látszik az
appban, mert a megjelenítés az 5. fázis feladata: az „Ismertető” műfajnév (az étkezési szöveg sorában a műfaj helye üres), a témakör,
a „Lektorálatlan” felirat és a válasz magyarázata.
