# N3 kérdésbank, A adag (szókincs): átnézési jegyzőkönyv

2026-12-22. A 35 kérdés helye: `n3/bank.json`. A lépések az [N3-PROBAVIZSGA.md](N3-PROBAVIZSGA.md) 5. fejezetének minőségi
kapuja szerint.

**Amit ez a jegyzőkönyv nem igazol.** A kérdéseket ugyanaz az AI írta, oldotta meg újra és nézte át, anyanyelvi lektor nem
látta őket. A hivatalos mintafeladatokkal (12. fejezet) sem lehetett összevetni a nehézségüket, mert a `www.jlpt.jp` aznap
karbantartás alatt állt. A kereső kivonatából a mintafüzet szóhasználat-feladatának csak a formája és a négy szava látszott (急,
沸騰, 出張, 慰める): egy szó, négy teljes mondat, mint itt. Ezért mind a 35 kérdés állapota `lektoralatlan`.

## A minőségi kapu lépései

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/check-n3.mjs`) | 0 hiba. Az írás közben három N3 fölötti írásjegyet jelzett (枚, 寺, 移), mindhárom helyére más szó került |
| 2 | újramegoldás kulcs nélkül, kevert válaszokkal (`--feladatlap`) | 35 / 35 egyezik a kulccsal (lent, kérdésenként) |
| 3 | behelyettesítés | mind a 105 rossz válasz kizárva; hogy mitől rossz, a bankban kérdésenként a `whyNot` írja le |
| 4 | magyar indoklás | minden kérdésnél kész (`why`, `whyNot`) |
| 5 | az egész sor átolvasása egyben | egy javítás (`n3-pa-003`, lent); a gépi ellenőrző azt is nézi, hogy egyik kérdésben se látsszon a másik megoldása |

**Szint, két forrásból.** Mind a 35 célszó N3-as a repó szójegyzékében és egy tőle független listán is („egg rolls JLPT
10k”, az npm `@polyglot-bundles/ja-jlpt-syllabi` 0.1.5 csomagjából). A mondatokban egyik lista szerint sincs N3 fölötti szó. A
rossz válaszok közül kilenc a repóban N3-as, a másik listán N2-es: 引き返す, 近づく, 追いつく, 認める, 求める, 冷静, 有利,
ぎっしり, いつまでも. Egyik lista sem hivatalos, olyan nincs.

**Olvasat és írásmód, szótárból (JMdict).** A 14 olvasat- és írásmód-kérdés jó válasza a szótár szerint is a szó olvasata,
illetve írásmódja. A 42 rossz válaszból egyik sem a kérdezett szó olvasata vagy írásmódja; egyetlen azonos hangzású valódi
szó van köztük (感心, `n3-or-002`), az a mondatba nem illik.

## Kérdésenként

Az ujjlenyomat a kérdés látható tartalmából készül (mondat, kulcs, rossz válaszok). Ha bármelyik változik, a
`tests/n3-bank.test.js` jelez, és a kérdést újra át kell nézni.

| Azonosító | Ujjlenyomat | Az újramegoldás válasza | Megjegyzés |
|---|---|---|---|
| n3-kr-001 | `107ab80b` | びょうどう | – |
| n3-kr-002 | `35af7d66` | くふう | – |
| n3-kr-003 | `8fb255ef` | しゅうにゅう | – |
| n3-kr-004 | `b5da2ca4` | ざんぎょう | – |
| n3-kr-005 | `6a21a712` | ぐうぜん | – |
| n3-kr-006 | `0e013968` | うたがって | hasonló hangzású igék; a うかがって a mondatba is illene, az írásjegy dönt |
| n3-kr-007 | `abc6e11d` | くばって | nyelvtanilag a másik három ige is állhatna itt, az írásjegy dönt |
| n3-kr-008 | `cc1c8ef0` | まずしい | jelentésre a másik három melléknév is illene ide, az írásjegy dönt |
| n3-or-001 | `4e9279e7` | 太陽 | – |
| n3-or-002 | `061a6aeb` | 関心 | a 感心 valódi, azonos hangzású szó; a を持つ zárja ki |
| n3-or-003 | `c10c4135` | 感動 | – |
| n3-or-004 | `6fc8e5d6` | 訪問 | – |
| n3-or-005 | `3b674958` | 捕まえて | – |
| n3-or-006 | `dea1f0c8` | 転んで | – |
| n3-ct-001 | `2c4372c2` | 締[し]め切り | – |
| n3-ct-002 | `3e51cbeb` | 目的 | – |
| n3-ct-003 | `e6b58437` | 交流 | – |
| n3-ct-004 | `0f1ef978` | 引き受けた | – |
| n3-ct-005 | `eae54282` | 落ち着く | a 近づく és a 追いつく állhat a 気持ち mellett, ebben a mondatban a どきどきする zárja ki |
| n3-ct-006 | `8b3f4407` | 確かめた | – |
| n3-ct-007 | `c10d6717` | きつい | a ゆるい-t a もっと大きいの zárja ki |
| n3-ct-008 | `3399a472` | 夢中 | – |
| n3-ct-009 | `562404ac` | ぐっすり | – |
| n3-ct-010 | `91e2db69` | いつの間にか | a 今にも és a 必ずしも saját mondatvéget kér |
| n3-ct-011 | `23f9bd73` | キャンセル | – |
| n3-pa-001 | `71e97ae4` | 急に | – |
| n3-pa-002 | `85aba76c` | 悪いところ | – |
| n3-pa-003 | `9ef2e2fe` | 残って | – |
| n3-pa-004 | `f82e3003` | つまらなかった | – |
| n3-pa-005 | `7840c10d` | 大切なところ | – |
| n3-us-001 | `fde3840e` | 料理が冷めないうちに、みんなで食べましょう。 | – |
| n3-us-002 | `48ec9171` | 出発の時間が、九時から十時に変更になりました。 | – |
| n3-us-003 | `4b6e1b5a` | わたしは北海道の出身なので、寒さには強いほうだと思う。 | „北海道出身” is mondható; a の-s alak is helyes |
| n3-us-004 | `106f41fb` | 中学校のときから親しい友だちに、仕事のことを相談した。 | – |
| n3-us-005 | `43742e7b` | 朝の電車はいつも満員で、本を読むこともできない。 | – |

## Ami az átnézés közben megváltozott

| Kérdés | Mi volt a baj | Mi lett |
|---|---|---|
| `n3-kr-007` | チラシ a független listán N1-es | a mondat 地図-val készült el |
| `n3-or-001` | N3 fölötti írásjegyek a mondatban (雲, 暖, majd 比, 短) | új mondat |
| `n3-or-005` | a harmadik rossz írásmód írásjegye (輔) nincs a kandzsiadatban | 投まえて |
| `n3-ct-002` | „京都の古い町を見て歩くこと”: a séta miatt a 手段 nem volt teljesen kizárható; a következő változatban N2-es írásjegy állt (寺) | 京都の古い建物を見ること |
| `n3-ct-003` | 交代 a független listán N1-es, a helyére tett 移動 írásjegye (移) N2-es, a 交換 pedig elfogadható lehetett volna | 増加 |
| `n3-ct-004` | 引き起こす a független listán N1-es | 引き出した |
| `n3-pa-003` | 料理が冷えて: ételre a 冷める a természetes, és ezt a sor másik kérdése (`n3-us-001`) éppen kérdezi | 落ちて |
| `n3-pa-005` | N2-es írásjegy (枚) | ノートにまとめてみた |
| `n3-us-001` | スープを食べる vitatható; a 手足, 熱, 色 + 冷める mondatok elfogadhatók lehettek volna | 料理, illetve három egyértelmű hiba (sör, időjárás, szoba) |
| `n3-us-002` | „新しいのに変更”, „電車を変更”: csere, illetve foglalás értelemben elfogadhatók lehettek volna | átöltözés (着がえる), bútor áthelyezése (動かす) |
| `n3-us-004` | 子どもにも親しい本: az „ismerős” jelentéssel elfogadható lehetett volna | 生活に親しくなった (helyesen: 慣れた) |

**Kiesett** tizennégy célszó, amely a független listán nem N3-as: 世間, 正直, 危険, 守る, 資料, 相手, 似合う, 支える, 外れる, 利口,
トラブル, 積もる, 当分, 散らかる. A 利口 rokon értelmű kérdésében ráadásul az おとなしい is jó válasz lett volna.
