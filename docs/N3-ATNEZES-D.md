# N3 kérdésbank, D adag (hallás): átnézési jegyzőkönyv

2027-01-01. A 28 feladat helye: `n3/bank.json`, az `audio` és az `items` listában. Öt típus: teendő (`n3-lt`, 6), lényeges részlet
(`n3-lp`, 6), téma (`n3-lg`, 3), mit mondasz (`n3-ls`, 4), azonnali válasz (`n3-lr`, 9). A lépések az
[N3-PROBAVIZSGA.md](N3-PROBAVIZSGA.md) 5. fejezetének minőségi kapuja szerint.

**Amit ez a jegyzőkönyv nem igazol.** A feladatokat ugyanaz az AI írta, oldotta meg újra és nézte át, anyanyelvi lektor nem látta
őket, ezért mind a 28 állapota `lektoralatlan`. Hanganyag még nincs: az újramegoldás a leírt szövegből történt, nem hallás után. Hogy
egy feladat **hallva** mennyire nehéz, és hogy a hang minden sort jól olvas-e, azt csak a kész hanggal lehet ellenőrizni (V3).

## A minőségi kapu lépései

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/check-n3.mjs`) | 0 hiba |
| 2 | újramegoldás kulcs nélkül, kevert válaszokkal (`--feladatlap`), csak az átiratból | 28 / 28 egyezik a kulccsal (lent, kérdésenként) |
| 3 | minden rossz válasz cáfolata | mind a 71 kizárva (15 × 3 és 13 × 2); egy válasz az átnézéskor még kétértelmű volt, ki kellett cserélni (lent) |
| 4 | magyar indoklás és a bizonyíték helye | minden feladatnál kész; az idézetek szó szerint elhangzanak, ezt a gépi ellenőrző nézi |
| 5 | az egész sor átolvasása egyben | egyik feladat sem mutatja egy másik megoldását, az A adag olvasat- és írásmód-kérdéseiét sem; a témák különböznek |
| 6 | eredetiség a hivatalos anyaghoz képest | egy feladat túl közel állt egy hivataloshoz, átírva (lent) |

**A jó válasz nem ismerhető fel a formájából.** A 28 feladatból 9 helyen a jó válasz a leghosszabb, 6 helyen a legrövidebb; a kettő közti
eltérés sehol nem feltűnő (a gépi ellenőrző határa 25%). A 15 négyválaszos feladat kulcsa a feladatlapon 4, 3, 4, 4 alkalommal áll az első,
második, harmadik és negyedik helyen, a 13 háromválaszosé 5, 4, 4 alkalommal az első, második és harmadikon.

## Forma: a hivatalos szövegkönyv alapján

2027-01-01-jén a 2018-as mintafeladatok hallásának teljes szövege is elérhető volt
([szövegkönyv](https://www.jlpt.jp/samples/sample2018/pdf/N3script.pdf)). A darabszám (6, 6, 3, 4, 9), a válaszok száma (4, 4, 4, 3, 3) és a
menet ebből is ugyanaz: a teendőnél és a részletnél a kérdés a beszéd előtt és után is elhangzik, a témánál csak utána; a „mit
mondasz” válaszai és az azonnali válaszok egy szereplő hangján szólnak.

| Rész | A hivatalos hanganyagok hossza | A mieink |
|---|---|---|
| teendő | kb. 230–350 jel | 213–298 |
| lényeges részlet | kb. 195–420 jel | 231–251 |
| téma | kb. 210–270 jel | 180–201 |

A hivatalos értékek saját mérések a szövegkönyvből, furigana nélkül, a záró kérdéssel együtt (ez 15–30 jel). A mi témafeladataink így is valamivel
rövidebbek. Eltérés még: a hivatalos sorban a teendők és a részletek között is van egy-egy monológ, a mieink ott mind párbeszédek.

| Hanganyag | Helyzet | Megszólalás | Hossz | Mondat |
|---|---|---|---|---|
| `n3-lt-001` | Egy új lakásban egy nő és egy férfi beszélget | 9 | 248 | 23 |
| `n3-lt-002` | Az egyetemi könyvtárban egy diák és az ügyeletes beszélget | 7 | 236 | 16 |
| `n3-lt-003` | Egy kerékpárkölcsönzőben egy nő és az eladó beszélget | 9 | 273 | 18 |
| `n3-lt-004` | Egy cégnél az osztályvezető és egy férfi beszélget | 8 | 298 | 16 |
| `n3-lt-005` | Egy nő és egy férfi telefonál | 9 | 225 | 18 |
| `n3-lt-006` | Az egyetemen egy fiú és egy lány a holnaputáni túráról beszélget | 8 | 213 | 15 |
| `n3-lp-001` | Egy cégnél egy nő és egy férfi beszélget | 10 | 231 | 15 |
| `n3-lp-002` | Egy nő az új lakásáról beszélget egy férfival | 8 | 236 | 17 |
| `n3-lp-003` | Az egyetemen egy lány és egy fiú a gitározásról beszélget | 8 | 251 | 17 |
| `n3-lp-004` | A rádióban egy nő egy pékséget vezető férfit kérdez | 8 | 249 | 15 |
| `n3-lp-005` | Otthon egy férj és egy feleség beszélget | 10 | 238 | 18 |
| `n3-lp-006` | Az egyetemen egy fiú és egy lány a nyári szünetről beszélget | 8 | 239 | 16 |
| `n3-lg-001` | A televízióban egy nő beszél | 6 | 201 | 6 |
| `n3-lg-002` | Egy férfi üzenetet hagy az alatta lakó üzenetrögzítőjén | 6 | 180 | 7 |
| `n3-lg-003` | Egy férfi és egy nő a város ünnepéről beszélget | 5 | 184 | 8 |

A 13 rövid feladat egy-két mondatos helyzetből vagy egyetlen megszólalásból áll.

## Eredetiség

Mind a 28 feladat saját. Összevetve a 2018-as mintafüzettel és szövegkönyvvel géppel és olvasva, a korábbi, rövidebb hivatalos
példasor [szövegkönyvével](https://www.jlpt.jp/samples/pdf/N3-script.pdf) olvasva. A leghosszabb közös szövegrész a hivatalos anyaggal 10 jel, és csak
köszönési fordulat (よろしくお願いします, ありがとうございます). Az app saját mondataival és leckéivel a leghosszabb egyezés 16 jel, az is fordulat
(わかりました、ありがとうございます). A legközelebbi helyzet a `n3-lt-005`: a hivatalos 1. rész 1. feladatában is vacsora előtt telefonál egy pár, de ott
a férfi otthoni teendője a kérdés, itt az, mit kell venni.

## Szint

A szavakat három listával vetettük össze: a repó szójegyzékével, az „egg rolls JLPT 10k” és az „Open Anki JLPT decks” listával.
A szavak N5–N3-asak legalább kettő szerint, ezekkel a kivételekkel:

| Szó | Hol | Amit a listák mondanak | Miért maradt |
|---|---|---|---|
| さすが | `n3-lr-006` | a repóban N3, a másik kettőben N2 | a beszélt nyelvben alapszó; a feladat kulcsa nem ez, hanem az あっという間に |
| レインコート | `n3-lt-006` | csak az „Open Anki” listán van, N2 | jövevényszó (esőkabát), a párbeszéd és a jó válasz is megmagyarázza |
| ごめん, ただいま | több helyen | a ごめん csak az „Open Anki” listán, N2; a ただいま ott N2, az „egg rolls” listán N5–N4 | köznapi köszönési és bocsánatkérő fordulat |
| 顔色, 山登り, 走り回る | `n3-lr-005`, `n3-lt-006`, `n3-lg-002` | legfeljebb egy listán szerepel | N5–N3-as elemekből álló összetétel; a 顔色 jelentését az indoklás kimondja |

Néhány szónál csak az „egg rolls” lista jelöl magasabb szintet, a kandzsis írásmód miatt (粉, 集まり, 農家, 助かる). Egyik lista sem
hivatalos, olyan nincs. N3 fölötti kandzsi csak furiganával áll, a furigana olvasatait a JMdict szótár is igazolja.

A nehézség besorolása ideiglenes, mert a feladatokat még nem oldotta meg tanuló.

## Olvasatok a későbbi hanghoz

A hang előre elkészített fájlokból, három külön hangon szól majd; a konkrét hangok kiválasztása még hátravan
([N3-PROBAVIZSGA.md](N3-PROBAVIZSGA.md), 7. fejezet, „A hallás hangja”). Minden elhangzó szöveget ember hallgat végig, nemcsak a lenti
listát. Hogy a hang később ne okozzon tartalmi javítást, minden sort lefuttattunk egy szótári elemzőn
(UniDic), és az olvasatokat kézzel átnéztük. A félreolvasható mondatkezdéseket átírtuk (lent). Ami megmaradt, és a hang elkészültekor külön
meghallgatandó:

| Szó | Hol | A helyes olvasat |
|---|---|---|
| 本の箱 | `n3-lt-001` | ほんのはこ (az elemző ばこ-t adott) |
| 私 | több helyen | わたし (nem わたくし) |
| 二本 | `n3-lt-005` | にほん |
| 一日 | `n3-lt-003`, `n3-lp-004`, `n3-lg-001` | いちにち (nem ついたち) |
| 何も, 何をすれば | `n3-lp-006`, `n3-lr-001` | なにも, なにをすれば |
| 家で | `n3-lp-003`, `n3-lp-005` | いえで vagy うちで, mindkettő jó |
| お母さん | `n3-lr-009` | おかあさん |
| 800円, 300円, 200円 | `n3-lt-003` | はっぴゃくえん, さんびゃくえん, にひゃくえん |

## Kérdésenként

Az ujjlenyomat a feladat látható és hallható tartalmából készül: a helyzet, a megszólalások a beszélőjükkel, a kérdés, a kulcs, a rossz válaszok
és a válaszok hangja. Ha bármelyik változik, a `tests/n3-bank.test.js` jelez, és a feladatot újra át kell nézni. A bizonyíték: hányadik
megszólalásból derül ki a válasz.

| Azonosító | Ujjlenyomat | Az újramegoldás válasza | Mit mér | Bizonyíték |
|---|---|---|---|---|
| n3-lt-001-1 | `5b43fe47` | 車へカーテンを取りに行く | az első lépés több feladat közül | 7, 8 |
| n3-lt-002-1 | `603e9d45` | 学生課[がくせいか]で忘れ物のことを聞く | a tanácsok sorrendje | 4, 5 |
| n3-lt-003-1 | `d1170327` | 2,000円 | számolás két feltétellel | 3, 5, 6, 8, 9 |
| n3-lt-004-1 | `ba3efde9` | 代わりのパソコンを借りに行く | kinek melyik feladat jut | 7, 8 |
| n3-lt-005-1 | `37872ea4` | たまご | ami végül kell | 8 |
| n3-lt-006-1 | `ee2e6665` | 雨のときに着る服 | ami még hiányzik | 5, 6, 7, 8 |
| n3-lp-001-1 | `bc3f8ca8` | 近くに自転車を止める場所がなくなったから | ok | 6, 8 |
| n3-lp-002-1 | `f3e6cc12` | 部屋から川が見えること | a legfontosabb szempont | 6 |
| n3-lp-003-1 | `e0a4bb41` | 近所に住んでいた人 | személy | 4, 6 |
| n3-lp-004-1 | `f30b7fab` | 一日に焼[や]く数を決めること | a legnehezebb dolog | 6, 8 |
| n3-lp-005-1 | `abdadc47` | 夫が、子どもとの約束を忘れたから | ok | 6, 8 |
| n3-lp-006-1 | `997082e3` | 野菜[やさい]が育つところを見たいから | ok | 6 |
| n3-lg-001-1 | `28769194` | 足に合うくつの選び方 | téma | 4, 5, 6 |
| n3-lg-002-1 | `7bf1e537` | 土曜日に、うるさくなるかもしれないこと | az üzenet lényege | 3, 4, 6 |
| n3-lg-003-1 | `2887d5ae` | 町の人が楽しめれば、大きくなくてもいい | vélemény | 2, 4 |
| n3-ls-001-1 | `0a9c04d1` | すみません、これ、頼んだものと違うんですが。 | tévedés jelzése | az egész helyzet |
| n3-ls-002-1 | `7345ddf3` | 課長[かちょう]、今日は早く帰らせていただけませんか。 | engedélykérés a főnöktől | az egész helyzet |
| n3-ls-003-1 | `606e0865` | その荷物[にもつ]、重いでしょう。一つ持とうか。 | segítség felajánlása | az egész helyzet |
| n3-ls-004-1 | `eebd0c54` | この本、来週まで借りててもいい？ | 借りる és 貸す | az egész helyzet |
| n3-lr-001-1 | `4a992314` | いいよ。何をすればいい？ | 手を貸す | az egész helyzet |
| n3-lr-002-1 | `2f5410e3` | ええ、そのほうが助かります。 | ～てもよろしいでしょうか | az egész helyzet |
| n3-lr-003-1 | `6e6b78a7` | そうだね。別の店に行ってみようか。 | ～たほうがよかったかな | az egész helyzet |
| n3-lr-004-1 | `69af7bc3` | あ、すみません。すぐ動かします。 | ～ないでいただけますか | az egész helyzet |
| n3-lr-005-1 | `ea2ac23e` | うん、ゆうべ、あまり寝てないんだ。 | 顔色 | az egész helyzet |
| n3-lr-006-1 | `ed389a6d` | へえ、さすが小川さんだね。 | あっという間に | az egész helyzet |
| n3-lr-007-1 | `671d8ed0` | ごめん、もう予定が入ってるんだ。 | あいてる (ráér) | az egész helyzet |
| n3-lr-008-1 | `fa186ba8` | じゃあ、一緒にやってみましょうか。 | ～んですが, burkolt kérés | az egész helyzet |
| n3-lr-009-1 | `33b74bdf` | ありがとう。だいぶよくなったよ。 | 具合 | az egész helyzet |

## Ami az átnézés közben megváltozott

| Feladat | Mi volt a baj | Mi lett |
|---|---|---|
| `n3-lr-007` | a 日曜日も込んでるよ rossz válasz úgy is érthető, hogy tele a programja, tehát jó válasz lenne | まだだれにも会ってないよ: a hasonló hangzású 会ってる félreértése; újra megoldva |
| `n3-lt-004` | az anyagok kinyomtatása, amit végül más végez el, a hivatalos 1. rész 5. feladatára hasonlított | tea előkészítése; a helyzet és a kért teendő eleve más volt |
| `n3-lt-005` | a férfi kevés húsról beszélt, aztán azt mondta, nem kell hús | előbb a nő ajánlja fel, hogy vesz, és a férfi utasítja vissza |
| `n3-lt-006` | 雨のときの服: a párbeszédben erőltetett volt, és majdnem szó szerint a jó válasz | レインコート; a válasz ezt írja körül |
| `n3-lt-006` | az esernyőtől nem két kéz válik használhatatlanná | 手が使えなくなる |
| `n3-lt-003` | a kulcs letétje homályos volt | kimondja, hogy visszajár, és hogy most ezt is fizetni kell |
| `n3-lp-002`, `n3-lp-005`, `n3-lp-006`, mind a három `n3-lg` | rövidebbek voltak a hivatalos hanganyagoknál | bővítve; a hossz alsó határa a gépi ellenőrzőben is nőtt |
| `n3-ls-003` | 重そう mondat elején: az elemző じゅうそう-nak olvasta | その荷物、重いでしょう |
| `n3-lg-002` | a 高山 név kétféleképp olvasható | 青木 |
| `n3-lp-005`, `n3-lg-003`, `n3-lr-007` | 今日、 / 人が / 開いてる: félreolvasható | 今日は、 / お客さんが / あいてる |
| `n3-lt-006`, `n3-lp-001`, `n3-lp-003`, `n3-lt-004`, `n3-lr-006` | magyar szöveg: a „szobát” (そば) félreérthető volt, egy indoklás többet állított az elhangzottnál, két fordítás döcögött, egy név átírása eltért a többitől | hajdinatészta; az indoklás csak azt mondja, ami elhangzik; gördülékenyebb mondatok; Ogawa |
