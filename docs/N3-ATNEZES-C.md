# N3 kérdésbank, C adag (olvasás): átnézési jegyzőkönyv

2026-12-23. A 16 kérdés és a 8 szöveg helye: `n3/bank.json`. Négy rövid szöveg (`n3-rs`), két közepes (`n3-rm`), egy hosszú
(`n3-rl`) és egy tájékoztató táblázattal (`n3-ri`). A lépések az [N3-PROBAVIZSGA.md](N3-PROBAVIZSGA.md) 5. fejezetének minőségi
kapuja szerint.

**Amit ez a jegyzőkönyv nem igazol.** A szövegeket és a kérdéseket ugyanaz az AI írta, oldotta meg újra és nézte át, anyanyelvi
lektor nem látta őket. A nehézségük ideiglenes: a hivatalos mintafüzettel nem lehetett összevetni, mert a `www.jlpt.jp`
2026-12-23-án is karbantartás alatt állt. Ezért mind a 16 kérdés állapota `lektoralatlan`.

## A minőségi kapu lépései

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/check-n3.mjs`) | 0 hiba |
| 2 | újramegoldás kulcs nélkül, kevert válaszokkal (`--feladatlap`), csak a szövegből | 16 / 16 egyezik a kulccsal (lent, kérdésenként) |
| 3 | minden rossz válasz cáfolata a szövegből | mind a 48 kizárva; hogy mi cáfolja, a bankban kérdésenként a `whyNot` írja le |
| 4 | magyar indoklás és a bizonyíték helye | minden kérdésnél kész (`why`, `whyNot`, `from`) |
| 5 | az egész sor átolvasása egyben | egy szöveg az A adag egyik megoldását mutatta, több szó N3 fölötti volt, egy válasz kétértelmű (lent) |

**A szövegek hossza** írásjelekkel, cím nélkül, a tájékoztatónál a táblázattal együtt. A hivatalos értékek a kereső kivonatából
valók ([N3 összefoglaló](https://www.jlpt.jp/guideline/pdf/n3.pdf), [angolul](https://www.jlpt.jp/e/guideline/pdf/n3_e.pdf)).

| Szöveg | Műfaj | Hossz | Hivatalos |
|---|---|---|---|
| `n3-rs-001` 棚の色 | munkahelyi üzenet | 178 | 150–200 |
| `n3-rs-002` 何もしない日 | rövid esszé | 174 | 150–200 |
| `n3-rs-003` 夕方の赤い空 | ismeretterjesztő | 177 | 150–200 |
| `n3-rs-004` ポイントカードについてのお知らせ | üzleti tájékoztatás | 182 | 150–200 |
| `n3-rm-001` 棚の牛乳 | ismeretterjesztő, állásfoglalással | 333 | kb. 350 |
| `n3-rm-002` 水をやる前に | esszé | 389 | kb. 350 |
| `n3-rl-001` 五年目の質問 | esszé, elbeszéléssel | 540 | kb. 550 |
| `n3-ri-001` 六月の一日教室 | hirdetmény táblázattal | 584 | kb. 600 |

**Mire kérdeznek:** részletre 3, okra 4, utalásra 3, a mondanivalóra 4, több feltételre 2. A tájékoztató két kérdése több
feltételt köt össze: az elsőnél a nap, a korosztály és a kettejükre számolt díj dönt, és minden rossz válasz pontosan egy
feltételen bukik el; a másodiknál a határidő és a telefonos ügyelet ideje.

## Szint

A szövegek és a kérdések szavait a repóval és egy tőle független listával („egg rolls JLPT 10k”) vetettük össze. A végleges
szövegben egyik sem jelöl N3 fölötti szót (két téves jelzés maradt, a szétdarabolás hibája: az udvarias お és a は + やる); amit
jelölt, azt kicseréltük (lent). Néhány szó csak az egyik listán szerepel (az アプリ csak a repóban, a 数字 csak a másikon), a nevek és
a számok egyiken sem. N3 fölötti kandzsi csak furiganával áll. Szómagyarázat egyik szöveghez sem kellett.

## Kérdésenként

Az ujjlenyomat a kérdés látható tartalmából készül: a szöveg címe és egésze (a táblázat is), a kérdés, a kulcs és a rossz válaszok.
Ha bármelyik változik, a `tests/n3-bank.test.js` jelez, és a kérdést újra át kell nézni. A bizonyíték a szöveg hányadik eleméből
derül ki (mondat, sor vagy táblázat).

| Azonosító | Ujjlenyomat | Az újramegoldás válasza | Mire kérdez | Bizonyíték |
|---|---|---|---|---|
| n3-rs-001-1 | `17e8ee18` | 工場に、棚[たな]の色を茶色に変えるように頼む | részlet | 4, 6, 7 |
| n3-rs-002-1 | `e64f1b8a` | 休みは、疲れる前に予定に入れておくとよい | mondanivaló | 4, 5, 6 |
| n3-rs-003-1 | `8a626015` | 雲[くも]の少ない西の空が、次の日にここまで来るから | ok | 3, 4, 5 |
| n3-rs-004-1 | `06187259` | アプリを使わない人も、三月中なら買い物に使える | részlet | 3, 4, 5, 6 |
| n3-rm-001-1 | `125771aa` | 値段が同じなら新しい物を買いたいという気持ち | utalás | 3, 4 |
| n3-rm-001-2 | `fc2dbf26` | 売れなかった物を捨[す]てるのに、お金がかかるから | ok | 5, 6 |
| n3-rm-001-3 | `f3dd504c` | 買う人は、いつ食べるかによって取る物を選ぶべきだ | mondanivaló | 8, 9, 10 |
| n3-rm-002-1 | `017a795a` | 水をやりすぎたこと | utalás | 5, 6 |
| n3-rm-002-2 | `842d0077` | 土がかわいたときだけ、水をやるようにしたから | ok | 7, 8, 9, 10 |
| n3-rm-002-3 | `0946e27d` | 相手に何かをする前に、それが必要かどうか考えたほうがいい | mondanivaló | 11, 12 |
| n3-rl-001-1 | `95c7386b` | 理由を知らないで、教えられたとおりにしていたから | ok | 8, 9 |
| n3-rl-001-2 | `f5cd3baa` | パソコンが壊[こわ]れても、数字がわかるようにするため | részlet | 12 |
| n3-rl-001-3 | `3f1dbe5c` | 慣れると、仕事のやり方の理由を考えなくなること | utalás | 17, 18 |
| n3-rl-001-4 | `86f25280` | 人に教えることは、自分の仕事について考えるいい機会だ | mondanivaló | 18, 20, 21 |
| n3-ri-001-1 | `764edaca` | 紙で作る花 | több feltétel | 4, 5, 6 |
| n3-ri-001-2 | `9abb1f9d` | 今日のうちに、インターネットで申し込む | több feltétel | 8, 9, 10, 11, 13 |

## Ami az átnézés közben megváltozott

| Szöveg | Mi volt a baj | Mi lett |
|---|---|---|
| `n3-rs-003` | a 太陽 szó elárulta az `n3-or-001` írásmód-kérdés megoldását | 日は西に沈む |
| `n3-rs-003` | 夕焼け: a másik listán N1-es, és a kérdés is erre épült; 近づく, ただし: ott N2-es | 夕方の空が赤くてきれいだと; ここまで来る; しかし |
| `n3-rs-004` | 当店: a másik listán N1-es | az üzlet neve |
| `n3-rm-001` | 手前: a másik listán N2-es, és három kérdésben is szerepelt | 前のほう |
| `n3-rm-002` | az első terv (a szomszéd zongorája) a szüneteltetett olvasmányok egyik témájára hasonlított | a túlöntözött virág, új szöveg |
| `n3-rm-002` | 弱る és さわる: a másik listán N2-es, illetve N1-es | 弱くなる; megnézi a földet, nem megérinti |
| `n3-rl-001` | 新人, 一言, 考え直す: a másik listán N2-es | 新しく入った人, 質問, もう一度考える |
| `n3-rl-001` | a 4. kérdés jó válaszában a 考えられる kétértelmű volt (lehet gondolkodni, illetve úgy vélik) | いい機会だ; a kérdés újra megoldva az új lapon |
| `n3-rs-003` | 空が赤くてきれいに見える: a て-alak itt nem természetes | 空が赤くきれいに見える |
| `n3-ri-001` | 体験: a másik listán N2-es | 一日教室 |
