# N3 kérdésbank, B adag (nyelvtan): átnézési jegyzőkönyv

2026-12-23. A 23 kérdés helye: `n3/bank.json`. 13 hiányzó alak (`n3-gf`), 5 mondat-összeállítás (`n3-go`) és egy szöveg öt
hiánnyal (`n3-gt-001`). A lépések az [N3-PROBAVIZSGA.md](N3-PROBAVIZSGA.md) 5. fejezetének minőségi kapuja szerint.

**Amit ez a jegyzőkönyv nem igazol.** A kérdéseket ugyanaz az AI írta, oldotta meg újra és nézte át, anyanyelvi lektor nem
látta őket. A nehézségük ideiglenes: a hivatalos mintafüzettel nem lehetett összevetni, mert a `www.jlpt.jp` 2026-12-23-án is
karbantartás alatt állt. A kereső kivonataiból csak a feladatok formája és célja látszott (lent). Ezért mind a 23 kérdés
állapota `lektoralatlan`.

## A minőségi kapu lépései

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/check-n3.mjs`) | 0 hiba. Azt is nézi, hogy a célszerkezet a kitöltött mondatban tényleg ott áll |
| 2 | újramegoldás kulcs nélkül, kevert válaszokkal (`--feladatlap`) | 23 / 23 egyezik a kulccsal (lent, kérdésenként) |
| 3 | behelyettesítés | mind a 69 rossz válasz kizárva; hogy mitől rossz, a bankban kérdésenként a `whyNot` írja le |
| 4 | magyar indoklás | minden kérdésnél kész (`why`, `whyNot`) |
| 5 | az egész sor átolvasása egyben | kilenc mondat kicserélve, mert az app saját példáira hasonlított, egy pedig a több jó sorrend miatt (lent) |

**A mondat-összeállítás sorrendjei.** Mind az öt feladat 24 lehetséges sorrendjét kiírtuk, és először azokat zártuk ki,
amelyekben két szomszédos darab nyelvtanilag nem köthető össze. Két feladatnál csak a helyes sorrend maradt, kettőnél még egy,
egynél még három. Ezeket a jelentés zárja ki, kézi átolvasással.

**A feladatok hivatalos célja és formája**, a kereső kivonatából ([N3 összefoglaló](https://www.jlpt.jp/guideline/pdf/n3.pdf),
[mintafüzet](https://www.jlpt.jp/samples/sample2018/pdf/N3G.pdf), [útmutató](https://www.jlpt.jp/reference/pdf/guidebook1.pdf)):
a hiányzó alaknál a mondat tartalmához illő nyelvtani alak a kérdés; a mondat-összeállításnál nyelvtanilag helyes és értelmes
mondat, és az üres helyek között nem lehet mondatvég; a szövegnél a szöveg menetéhez illő kifejezés. Hivatalos kérdést nem
vettünk át.

## A szerkezetek szintje, két forrásból

Mind a 23 célszerkezet a `grammar_n3.js`-ből való, tehát a repóban N3-as, és legalább egy tőle független nyelvtanlista is
N3-asnak jelöli. Ezek az oldalak nem hivatalosak, hivatalos N3-as nyelvtanlista nincs. A szintjelölést a keresőtalálatok címéből
és kivonatából olvastuk le, magukat az oldalakat nem nyitottuk meg.

| Szerkezet | N3-asnak jelöli | Eltérő jelölés |
|---|---|---|
| ～たびに | [日本語NET](https://nihongokyoshi-net.com/2018/04/04/jlptn3-grammar-tabini/) | – |
| ～わけにはいかない | [日本語NET](https://nihongokyoshi-net.com/2019/05/21/jlptn3-grammar-wakeniwaikanai/), [N1et](https://jn1et.com/wake-zoku/) | – |
| ～とは限らない | [日本語NET](https://nihongokyoshi-net.com/2019/02/20/jlptn3-grammar-towakagiranai/), [N1et](https://jn1et.com/tohakagiranai/) | – |
| ～さえ～ば | [絵でわかる日本語](https://www.edewakaru.com/archives/10790364.html) | – |
| ～に対する | [N1et](https://jn1et.com/nitaisite/) | – |
| ～っぱなし | [JLPT Sensei](https://jlptsensei.com/learn-japanese-grammar/%E3%81%A3%E3%81%B1%E3%81%AA%E3%81%97-ppanashi-meaning/) | N2: [N1et](https://jn1et.com/ppanasi/) |
| ～ふりをする | [日本語NET](https://nihongokyoshi-net.com/2019/11/25/jlptn3-grammar-furiwosuru/) | – |
| ～たとたん | [日本語NET](https://nihongokyoshi-net.com/2018/03/28/jlptn3-grammar-totan/), [N1et](https://jn1et.com/tatotannni/) | – |
| ～ことにしている | [絵でわかる日本語](https://www.edewakaru.com/archives/5432094.html) | – |
| ～わりに | [日本語NET](https://nihongokyoshi-net.com/2018/11/20/jlptn3-grammar-warini/), [N1et](https://jn1et.com/warini/) | – |
| ～ようとしない | [絵でわかる日本語](https://www.edewakaru.com/archives/25770371.html) | – |
| ～ぶり | [日本語NET](https://nihongokyoshi-net.com/2019/07/22/jlptn3-grammar-buri/) | – |
| ～ばよかった | [JLPT Sensei](https://jlptsensei.com/learn-japanese-grammar/%E3%81%B0%E3%82%88%E3%81%8B%E3%81%A3%E3%81%9F-ba-yokatta-meaning/) | – |
| ～ほど～はない | [日本語NET](https://nihongokyoshi-net.com/2019/04/17/jlptn3-grammar-hodo-wanai/), [N1et](https://jn1et.com/kurai-hodo-nai/) | – |
| ～につれて | [日本語NET](https://nihongokyoshi-net.com/2018/09/08/jlptn3-grammar-nitsurete/), [N1et](https://jn1et.com/niturete/) | – |
| ～からこそ | [絵でわかる日本語](https://www.edewakaru.com/archives/20960386.html), [N1et](https://jn1et.com/koso-karakoso/) | N2: JLPT Sensei |
| ～ついでに | [日本語NET](https://nihongokyoshi-net.com/2018/07/05/jlptn3-grammar-tsuideni/) | – |
| ～といっても | [日本語NET](https://nihongokyoshi-net.com/2018/11/28/jlptn3-grammar-toittemo/) | – |
| ところが | [JLPT Sensei](https://jlptsensei.com/learn-japanese-grammar/%E3%81%A8%E3%81%93%E3%82%8D%E3%81%8C-tokoro-ga-meaning/) | – |
| ～ばかりでなく | [日本語NET](https://nihongokyoshi-net.com/2019/02/22/jlptn3-grammar-bakaridenaku/) | – |
| ～としたら | [日本語NET](https://nihongokyoshi-net.com/2018/04/02/jlptn3-grammar-toshitara/) | – |
| ～わけではない | [日本語NET](https://nihongokyoshi-net.com/2018/07/18/jlptn3-grammar-wakedewanai/) | – |
| それでも | [Bunpro](https://bunpro.jp/vocabs/%E3%81%9D%E3%82%8C%E3%81%A7%E3%82%82) | – |

**A mondatok többi szava** a repóban legfeljebb N3-as. Kettő a másik listán („egg rolls JLPT 10k”) N2-es: 態度 (`n3-gf-005`) és
理解 (`n3-go-002`); az A adagban ilyen szó nem maradt. Az アプリ (`n3-gt-001`) ott nem szerepel, a スマートフォン pedig a repóban a
rövid スマホ alakkal áll, N4-esként. N3 fölötti kandzsi csak furiganával áll: 態度, 泣き出す, 応援, 簡単, 電池, 歴史.

## Kérdésenként

Az ujjlenyomat a kérdés látható tartalmából készül: mondat, kulcs, rossz válaszok, a mondat-összeállításnál a sorrend, a
szövegnél az egész szöveg is. Ha bármelyik változik, a `tests/n3-bank.test.js` jelez, és a kérdést újra át kell nézni.

| Azonosító | Ujjlenyomat | Az újramegoldás válasza | Célszerkezet | Megjegyzés |
|---|---|---|---|---|
| n3-gf-001 | `d8e00c58` | たびに | ido:～たびに | – |
| n3-gf-002 | `74ca55cf` | わけにはいかない | wake:～わけにはいかない | a わけではない önmagában köthető a mondathoz, a でも és az előző megszólalás zárja ki |
| n3-gf-003 | `227aef83` | とは限らない | wake:～とは限らない | a かもしれない a leggyengébb rossz válasz: a んだね (levont tanulság) és a lassú gép zárja ki |
| n3-gf-004 | `b43bd6d5` | よければ | feltetel:～さえ～ば | – |
| n3-gf-005 | `15e30416` | に対する | viszony:～に対して／～に対する | – |
| n3-gf-006 | `9c9524a3` | っぱなし | valtozas:～っぱなし | a かけ, a たて és a 直し főnévként köthető ide, a jelentésük nem illik a folyó vízhez |
| n3-gf-007 | `71bd2d00` | ふりをした | erzes:～ふりをする | – |
| n3-gf-008 | `6671afc1` | とたん | ido:～たとたん(に) | – |
| n3-gf-009 | `709df5c6` | ことにしている | szandek:～ことにしている | a ことになっている-t a 自分で決めて, a はずだった-t a második mondat zárja ki |
| n3-gf-010 | `15037311` | のわりに | ellentet:～わりに(は) | – |
| n3-gf-011 | `779a5be6` | しようとしない | szandek:～ようとしない | – |
| n3-gf-012 | `ce5bee3a` | ぶり | tovabb:～ぶり | mind a négy állhat a 五年 után; a きのう dönt |
| n3-gf-013 | `acb12cc5` | 勉強すればよかった | feltetel:～ばよかった | – |
| n3-go-001 | `3a297f94` | ことほど | mertek:～ほど～はない | kapcsolódásra négy sorrend maradna, három értelmetlen |
| n3-go-002 | `5a6f2210` | 日本人の | valtozas:～につれて | kapcsolódásra két sorrend maradna; a másik szerint a gondolkodásmód lenne hosszabb |
| n3-go-003 | `6a00fa16` | からこそ | ok:～からこそ | – |
| n3-go-004 | `956be44c` | ついでに | ido:～ついでに | – |
| n3-go-005 | `74300d13` | 簡単[かんたん]な | ellentet:～といっても | kapcsolódásra két sorrend maradna, a másik értelmetlen |
| n3-gt-001-1 | `abfb5211` | ところが | kotoszo:ところが | – |
| n3-gt-001-2 | `75f0509d` | ばかりでなく | kiemeles:～ばかりでなく | – |
| n3-gt-001-3 | `f8c1b7b0` | 地図が使えていたとしたら | feltetel:～としたら／～とすれば | mind a négy válasz としたら: a szöveg menete dönt, nem a szerkezet alakja |
| n3-gt-001-4 | `ca888d7a` | わけではありません | wake:～わけではない | a három rossz válasznak ellentmond a következő mondat |
| n3-gt-001-5 | `4984d361` | それでも | kotoszo:それでも | – |

## Ami az átnézés közben megváltozott

| Kérdés | Mi volt a baj | Mi lett |
|---|---|---|
| `n3-gf-001` | この歌を聞くたびに: az app nyelvtani példája | この駅を通るたびに |
| `n3-gf-003` | „drága, tehát finom”: az app példája (有名な店がおいしいとは限らない) csak a jelzőben más | új számítógép, párbeszédben |
| `n3-gf-004` | 時間さえあれば: az app nyelvtani példája | 天気さえよければ |
| `n3-gf-006` | 電気をつけっぱなし: az app nyelvtani példája | 水を出しっぱなし |
| `n3-gf-008` | doboz, kiugró macska: az app példájának mása (ドアを開けたとたん、猫が…) | ニュースを聞いたとたん |
| `n3-gf-009` | 毎朝三十分歩くことにしている: az app nyelvtani példája | 日曜日には仕事をしないことにしている |
| `n3-gf-013` | もっと早く…ばよかった: az app nyelvtani példája | もっとまじめに勉強すればよかった |
| `n3-go-001` | 家族と一緒に食べるご飯ほどおいしいものはない: a ご飯ほど a mondat elejére is kerülhetne, vagyis két jó sorrend volna | 名前を間違えられることほど |
| `n3-go-004` | 駅へ…ついでに, パン: az app két példájának keveréke | könyvtár, bélyeg |
| `n3-go-005` | 料理ができるといっても、簡単なものだけ: az app nyelvtani példája | 英語が話せるといっても |
| `n3-gt-001` | kitöltve 448 jel, hosszabb a célértéknél | kitöltve 400 jel |

**Kimaradt szerkezetek.** ～からといって, ～に過ぎない, ～をもとに, ～ずに済む: a megnézett listák N2-esnek jelölik;
～おそれがある, ～ような気がする: a listák eltérnek; たとえ～ても mondat-összeállításban: a を-vel álló rész a たとえ elé és mögé is
kerülhet.
