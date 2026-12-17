# V13.178 pilot: nyelvi lektori lap (2. kapu)

A lapot a `node pilot-v178/lapok.mjs` állítja elő a forrásból (pilot-v178/src), 2026-12-17. Kézzel ne javítsd: a forrást javítsd, futtasd újra, és a változást írd be az allapot.md naplójába. A forrás ellenőrzőösszege szövegenként a fejlécben áll; ez azonosítja a lektorált változatot.

## Kinek szól

- A felhasználónak és a mindkét nyelvet értő lektornak: bekezdésenként a japán szöveg (kandzsi nézet), a kana nézet és a magyar fordítás, a nyelvtani megjegyzések, a kérdések és a szólap pontosításai.
- A japán anyanyelvi lektor a `lektor-kiserolap-ja.md` lapot kapja: japánul, a japán szövegekkel és a célzott kérdésekkel. A magyar tartalmat (fordítás, megjegyzés, kérdés) ő nem ellenőrzi.
- Az észrevételek az `allapot.md` észrevétel-naplójába kerülnek, azonosítóval (például L-T3-01).

## Szempontok

A legfontosabb szempont a természetes japán nyelvhasználat (a felhasználó döntése, 2026-12-17). Ha egy mondat átmegy a gépi ellenőrzőn, az csak annyit jelent, hogy a szavai és a nyelvtana megvan a leckékben; attól még nem biztos, hogy természetes, és az sem, hogy megfelelő az adott tanulói szinten. A nem természetes mondatot akkor is jelezd, ha a természetes változathoz szint feletti szó vagy szerkezet kellene; a megoldásról (átfogalmazás, szómagyarázat) az észrevétel-napló alapján döntünk.

1. Természetes-e a japán mondat, és megfelelő-e az adott tanulói szinten (N5 vagy N4).
2. Beszélői stílus: ki beszél kivel, illik-e a helyzethez az udvarias vagy a közvetlen forma, és következetes-e.
3. Műfaj: a levél, az e-mail, a hirdetmény, a napló és a párbeszéd formája.
4. Nyelvtan és írásmód: partikulák, igeidők, kana és kandzsi, írásjelek, sortörések.
5. A kana nézet tagolása (szóközök): segíti-e az olvasást.
6. A magyar fordítás hűsége és természetessége.
7. A nyelvtani megjegyzések: helyes-e a japán példa és a magyarázat, illik-e a hivatkozott lecke.
8. A kérdések: a jó válasz egyértelműen a szövegből következik, a rossz válaszok egyértelműen rosszak; jó helyen áll-e a szövegközi kérdés.
9. A szólap pontosításai („itt:” sorok) és a szómagyarázatok: pontosak-e.

## Közös tudnivalók

- Szint: N5 = 1–24. lecke, N4 = 25–48. lecke (az app saját beosztása). Egy szó szintjét az első kifejezett tanítási helye adja; ami nincs leckében, szómagyarázatot vagy indokolt kivételt kap. A kandzsik szintje külön ellenőrzés.
- A szint feletti kandzsit kana helyettesíti; ez szándékos (például はいけい, けいぐ, りょう).
- A kana nézet szóközei csak a megjelenítést szolgálják (mondatrészenként).
- Leckéhez rendelt kivételek, új: すみません (1. lecke), よろしく (1. lecke), さいご (10. lecke), なさる (38. lecke), おかげ (24. lecke). Régiek: ありがとう, こんにちは, ぜんぶ, もういちど, つもり, つぎ.
- Olvasati kivételek, új: 一日[ついたち], 三日[みっか], 七日[なのか], 来[こ]. Új funkciószó: にかけて.
- A 日 (ひ, nap) mindhárom szövegben szómagyarázatot kap, mert a szókincsben a ひ csak a 火 (tűz, 20. lecke): lásd jelentes-ellenorzes.md.
- Jelölés: „c1/p4” = 1. fejezet, 4. bekezdés. A beszélő neve a bekezdés előtt áll (a párbeszédben).

## T1 · アンナのひっこし · Anna költözik (N4, folytatásos történet)

- Azonosító: `n4-anna-no-hikkoshi`; forrás: `src/10-n4-hikkoshi.txt` (a445cb7ea3decb9f), kiegészítő réteg: `src/extra/10-n4-hikkoshi.txt` (0e02ce2255bf6b89)
- 4 fejezet, 41 bekezdés; bevezető: Anna fél éve tanul Japánban. A kollégium szabályai miatt saját lakást keres, Jui segít neki. Költözés, egy szomszéd néni és egy zongora.
- Szómagyarázat: アンナ = Anna (női név); ゆい = Jui (női név); いつか = egyszer, valamikor (a jövőben); 日 = nap (naptári nap)

### Célzott kérdések

1. c1/p3: 「わたしもいっしょにさがしてあげるよ。」 Barátnők között természetes-e a ～てあげる? (A 22. lecke csak az idősebbnek, felettesnek mondott formától óv.)
2. c1/p4: ～し、～し kétszer egymás után (近いし、新しいし / せまいし、高いし). Nem hat-e gépiesnek?
3. c1/p1 ことになっています (szabály) és c1/p9 ことになりました (így alakult): természetes-e a két forma ugyanabban a fejezetben?
4. c2/p4: 三がい (さんがい). A fordítás „a harmadik szinten”, egyezően a V13.176 tosho döntésével (にかい = a második szinten).
5. c2/p8: igeidők: あります / すきました / 見つかりません. Elbeszélésben természetes-e a jelen és a múlt váltakozása?
6. c3/p3, c3/p8: ごみを出す. A szólap pontosítása: „itt: kiviszi (a szemetet)”. Jó-e a magyar?
7. おばあさん: a 3. és a 4. fejezetben a szomszéd idős asszony (szólap: „itt: idős asszony, a szomszéd néni”), a c2/p5-ben Anna nagymamája (おばあさんのカップ, szólap: nagymama). Nem félreérthető?
8. c3/p7, c3/p10: a néni beszéde (～のよ, ～の). Idős nőhöz illő, természetes?
9. c4/p6: 「前にも同じことを言ったよ。」 visszautal az N5 „あたらしい友だち” c2/p6-ra (「いつかハンガリーに行きたいです。」). Érthető-e az előzmény ismerete nélkül is?

### Eldöntött pontok

- A történet Anna és Jui szálát folytatja (a vázlat jóváhagyása).
- Az 1. fejezet szövegközi kérdései a p4 és a p8 után állnak. A jóváhagyó üzenet p4-et és p7-et említ, de a p4 és a p7 csak három bekezdésnyire van egymástól, a szabály legalább négyet kér; a vázlat is a p7–p8 tartományra, a p8 utánra tette a második kérdést.
- A c4/p6 visszautalása valódi mondatra épül: n5-atarashii-tomodachi c2/p6, 「いつかハンガリーに行きたいです。」 (a szabadnapjukon, nem az első találkozáskor).
- いつか szómagyarázattal (a leckében csak „ötödike”), 日 szómagyarázattal (a szókincsben csak 火 = tűz).

### Eltérés a vázlattól (a felhasználó jóváhagyta, 2026-12-17)

- c3/p1: a vázlatban あいさつ és おかし. Egyik sincs a leckékben, ezért: ハンガリーのチョコレートを持って、となりの人に会いに行きました.

### 1. fejezet: へやをさがす · Lakáskeresés

**c1/p1**\
アンナさんは大学のりょうに住んでいます。りょうでは、夜十一時までに帰ることになっています。\
アンナさんは だいがくの りょうに すんでいます。りょうでは、よる じゅういちじまでに かえる ことに なっています。\
*Anna az egyetem kollégiumában lakik. A kollégiumban az a szabály, hogy este tizenegyig mindenkinek vissza kell érnie.*

> Nyelvtani megjegyzés: **～ことになっています: szabály.** A 十一時までに 帰ることになっています azt mondja, hogy ez a kollégium szabálya: nem Anna döntötte el. A 3. fejezetben ugyanez: ごみは 火曜日と 金曜日に 出すことになっています. (32. lecke, 3. pont (～ことになっています), szerkezet; 26. lecke, 6. pont (～までに), kapcsolódó)

**c1/p2**\
でも、アンナさんのアルバイトは夜十時半に終わります。いそいで帰っても、十一時にまにあわない日があります。\
でも、アンナさんの アルバイトは よる じゅうじはんに おわります。いそいで かえっても、じゅういちじに まにあわない ひが あります。\
*Csakhogy Anna diákmunkája este fél tizenegykor ér véget. Hiába siet haza, van, hogy nem ér vissza tizenegyre.*

> Kérdés (a fejezet végén; alapja: p1–p2): **Miért nehéz Annának a kollégiumi élet?** Jó: Tizenegyre vissza kell érnie, de a munkája fél tizenegykor ér véget. Rossz: A kollégium nagyon messze van az egyetemtől. / A kollégiumi szobája kicsi és sötét.

**c1/p3**\
アンナさんは、一人で住むへやをさがすことにしました。それを聞いたゆいさんは、「わたしもいっしょにさがしてあげるよ。」と言いました。\
アンナさんは、ひとりで すむ へやを さがす ことに しました。それを きいた ゆいさんは、「わたしも いっしょに さがしてあげるよ。」と いいました。\
*Anna elhatározta, hogy keres egy lakást, ahol egyedül lakhat. Amikor Jui ezt meghallotta, azt mondta: „Segítek neked keresni.”*

**c1/p4**\
二人はまず、駅の前のアパートを見に行きました。そのへやは駅から近いし、新しいし、とてもべんりでした。でも、せまいし、高いし、アンナさんにはあいませんでした。\
ふたりは まず、えきの まえの アパートを みに いきました。その へやは えきから ちかいし、あたらしいし、とても べんりでした。でも、せまいし、たかいし、アンナさんには あいませんでした。\
*Először egy állomás előtti lakást néztek meg. Közel volt az állomáshoz, új is volt, nagyon kényelmes lett volna. De szűk is volt, drága is, ezért nem felelt meg Annának.*

> Nyelvtani megjegyzés: **～し、～し: több ok egymás mellett.** A 近いし、新しいし a lakás jó oldalait sorolja, a せまいし、高いし a rossz oldalait. A ～し azt sugallja, hogy ezek az okok együtt vezetnek a döntéshez, és lehet még más ok is. (28. lecke, 5. pont (～し、～し), szerkezet)

> Kérdés (a szövegben, a bekezdés után; alapja: p4): **Mi volt a baj az első lakással?** Jó: Szűk és drága volt. Rossz: Messze volt az állomástól. / Régi és sötét volt.

**c1/p5**\
つぎに見たへやは、駅から歩いて十五分で、たてものも古かったです。でも、ひろくて明るくて、まどから大きなこうえんが見えました。\
つぎ に みた へやは、えきから あるいて じゅうごふんで、たてものも ふるかったです。でも、ひろくて あかるくて、まどから おおきな こうえんが みえました。\
*A következő lakás gyalog tizenöt percre volt az állomástól, és az épület is régi volt. De tágas és világos volt, és az ablakból egy nagy park látszott.*

**c1/p6**\
へやを見せてくれた人によると、となりのへやにはピアノの先生が住んでいるそうです。\
へやを みせてくれた ひとによると、となりの へやには ピアノの せんせいが すんでいるそうです。\
*Aki megmutatta nekik a lakást, azt mondta, hogy a szomszéd lakásban egy zongoratanárnő lakik.*

> Nyelvtani megjegyzés: **～によると～そうです: hallomás.** へやを 見せてくれた人によると = annak a szavai szerint, aki megmutatta a lakást. A によると megnevezi, kitől származik a hír, a mondat végén a そうです pedig jelzi, hogy ez hallomás: 住んでいるそうです = azt mondják, ott lakik. (34. lecke, 3. pont (～によると), szerkezet; 34. lecke, 1. pont (～そうです (hallomás)), kapcsolódó)

> Kérdés (a fejezet végén; alapja: p6): **Ki lakik a második lakás mellett?** Jó: Egy zongoratanárnő. Rossz: Jui édesanyja. / Egy diák az egyetemről.

**c1/p7**\
ゆいさんは「ここ、いいね。自転車があれば、駅までとおくないよ。」と言いました。\
ゆいさんは「ここ、いいね。じてんしゃが あれば、えきまで とおくないよ。」と いいました。\
*„Ez jó. Ha van biciklid, nincs messze az állomás” mondta Jui.*

**c1/p8**\
アンナさんは少し考えて、「ここにします。」と言いました。\
アンナさんは すこし かんがえて、「ここに します。」と いいました。\
*Anna gondolkodott egy kicsit, aztán azt mondta: „Ezt választom.”*

> Kérdés (a szövegben, a bekezdés után; alapja: p7–p8): **Mit mondott Jui, és mit döntött Anna?** Jó: Biciklivel nincs messze az állomás; Anna a második lakást választotta. Rossz: Túl drága a lakás; Anna tovább keresett. / Közel van az egyetem; Anna az első lakást választotta.

**c1/p9**\
来月の土曜日にひっこすことになりました。にもつは、ゆいさんのおかあさんに車ではこんでもらいます。\
らいげつの どようびに ひっこす ことに なりました。にもつは、ゆいさんの おかあさんに くるまで はこんでもらいます。\
*Úgy alakult, hogy a jövő hónap egyik szombatján költözik. A holmiját Jui édesanyja szállítja át autóval.*

> Kérdés (a fejezet végén; alapja: p9): **Ki segít a költözésben?** Jó: Jui édesanyja, aki autóval átviszi a holmit. Rossz: Egy költöztető cég. / A zongoratanárnő és a fia.

**c1/p10**\
アンナさんはその日から、本や服をはこに入れはじめました。\
アンナさんは その ひから、ほん や ふくを はこに いれはじめました。\
*Anna még aznap elkezdte dobozokba pakolni a könyveit és a ruháit.*

### 2. fejezet: ひっこしの日 · A költözés napja

**c2/p1**\
ひっこす前の日に、アンナさんはにもつをぜんぶはこに入れておきました。\
ひっこす まえの ひに、アンナさんは にもつを ぜんぶ はこに いれておきました。\
*A költözés előtti napon Anna minden holmiját előre bepakolta dobozokba.*

> Kérdés (a fejezet végén; alapja: p1): **Mit csinált Anna a költözés előtti napon?** Jó: Minden holmiját bepakolta dobozokba. Rossz: Elbúcsúzott a kollégiumi barátaitól. / Kitakarította az új lakást.

**c2/p2**\
つぎの日は、朝から雨でした。ゆいさんがおかあさんと車で来てくれました。\
つぎの ひは、あさから あめでした。ゆいさんが おかあさんと くるまで きてくれました。\
*Másnap reggeltől esett az eső. Jui az édesanyjával jött érte autóval.*

**c2/p3**\
三人は雨にふられて、はこを車にはこびました。\
さんにんは あめに ふられて、はこを くるまに はこびました。\
*Hárman hordták az autóba a dobozokat, közben megáztak.*

> Nyelvtani megjegyzés: **雨にふられて: kellemetlenség szenvedő alakkal.** Az 雨に ふられて azt mondja, hogy esett rájuk az eső, és ez kellemetlen volt. A ふる tárgyatlan ige, mégis lehet szenvedő alakja: azt fejezi ki, hogy a dolog rosszul érintette őket. (37. lecke, 3. pont (Kellemetlenség szenvedő alakkal), szerkezet)

**c2/p4**\
新しいアパートは三がいですが、エレベーターがありません。三人はかいだんではこをはこびました。\
あたらしい アパートは さんがいですが、エレベーターが ありません。さんにんは かいだんで はこを はこびました。\
*Az új lakás a harmadik szinten van, de nincs lift. Hárman a lépcsőn hordták fel a dobozokat.*

**c2/p5**\
かいだんで、はこが一つおちてしまいました。中には、おばあさんのカップが入っていました。アンナさんがハンガリーから持ってきた、大切なカップです。そのカップが二つ、われてしまいました。\
かいだんで、はこが ひとつ おちてしまいました。なかには、おばあさんの カップが はいっていました。アンナさんが ハンガリーから もってきた、たいせつな カップです。その カップが ふたつ、われてしまいました。\
*A lépcsőn leesett egy doboz. A nagymamája csészéi voltak benne: értékes csészék, amelyeket Anna Magyarországról hozott. Kettő eltört közülük.*

> Kérdés (a szövegben, a bekezdés után; alapja: p5): **Mi történt a lépcsőn?** Jó: Leesett egy doboz, és eltört két csésze. Rossz: Anna elesett, és megfájdult a lába. / Kiszakadt egy doboz, és kiestek belőle a könyvek.

**c2/p6**\
アンナさんはとてもかなしくなりました。ゆいさんのおかあさんは「だいじょうぶ。まだよっつあるよ。」とやさしく言いました。\
アンナさんは とても かなしく なりました。ゆいさんの おかあさんは「だいじょうぶ。まだ よっつ あるよ。」と やさしく いいました。\
*Anna nagyon elszomorodott. Jui édesanyja kedvesen azt mondta: „Semmi baj. Még van négy.”*

**c2/p7**\
ひるごろ、雨がやみました。ゆいさんのおかあさんはしごとに行かなければならないので、車ででかけました。\
ひるごろ、あめが やみました。ゆいさんの おかあさんは しごとに いかなければならないので、くるまで でかけました。\
*Délfelé elállt az eső. Jui édesanyjának munkába kellett mennie, ezért elhajtott az autóval.*

> Kérdés (a fejezet végén; alapja: p7): **Miért ment el Jui édesanyja délben?** Jó: Munkába kellett mennie. Rossz: Elállt az eső, és már nem kellett segíteni. / Ennivalót ment venni.

**c2/p8**\
へやにははこがたくさんあります。二人はおなかがすきました。でも、なべを入れたはこが見つかりません。\
へやには はこが たくさん あります。ふたりは おなかが すきました。でも、なべを いれた はこが みつかりません。\
*A szobában rengeteg doboz állt. Megéheztek, de nem találták a dobozt, amelybe a lábast tették.*

> Szólap: すく: üres(edik), kiürül (30. lecke), itt: おなかが すく = megéhezik

**c2/p9**\
「コンビニでべんとうを買ってこよう。」二人はゆかにすわって、べんとうを食べました。\
「コンビニで べんとうを かってこよう。」ふたりは ゆかに すわって、べんとうを たべました。\
*„Vegyünk ennivalót a sarki boltban.” Leültek a padlóra, és megették a dobozos ebédet.*

> Kérdés (a szövegben, a bekezdés után; alapja: p8–p9): **Miért ettek bolti ételt?** Jó: Nem találták a dobozt, amelyben a lábas volt. Rossz: Még nem volt áram a lakásban. / Jui nem szeret főzni.

**c2/p10**\
「ゆいさんのおかげで、一日でぜんぶ終わったよ。ありがとう。」アンナさんが言うと、ゆいさんもうれしそうにわらいました。\
「ゆいさんの おかげで、いちにちで ぜんぶ おわったよ。ありがとう。」アンナさんが いうと、ゆいさんも うれしそうに わらいました。\
*„Neked köszönhetően egy nap alatt mindennel végeztünk. Köszönöm” mondta Anna, és Jui is boldogan elmosolyodott.*

> Nyelvtani megjegyzés: **～のおかげで: valakinek köszönhetően.** ゆいさんの おかげで = Juinak köszönhetően. Jó eredményről szól: egy nap alatt mindennel végeztek. Ha valami rosszul sikerül, nem ezt mondjuk. (37. lecke, 6. pont (～おかげで), szerkezet; 24. lecke, 7. pont (～のおかげで), kapcsolódó)

**c2/p11**\
その夜、となりのへやからピアノの音が聞こえました。しずかできれいな音でした。アンナさんはその音を聞きながら、ねむりました。\
その よる、となりの へやから ピアノの おとが きこえました。しずかで きれいな おとでした。アンナさんは その おとを ききながら、ねむりました。\
*Aznap este zongoraszó hallatszott a szomszéd lakásból. Csendes, szép hang volt. Anna ezt hallgatva aludt el.*

> Nyelvtani megjegyzés: **聞こえる: hallatszik.** ピアノの 音が 聞こえました: hallatszott a zongora. A 聞こえる azt jelenti, hogy a hang magától eljut hozzánk. A 聞く szándékos hallgatás: その 音を 聞きながら. (31. lecke, 4. pont (みえます・きこえます), szerkezet)

> Kérdés (a fejezet végén; alapja: p11): **Mit hallott Anna este?** Jó: Zongoraszót a szomszéd lakásból. Rossz: Esőt az ablakon. / Jui hangját a telefonban.

### 3. fejezet: となりの人 · A szomszéd

**c3/p1**\
つぎの日、アンナさんはハンガリーのチョコレートを持って、となりの人に会いに行きました。\
つぎの ひ、アンナさんは ハンガリーの チョコレートを もって、となりの ひとに あいに いきました。\
*Másnap Anna magyar csokoládéval átment bemutatkozni a szomszédhoz.*

**c3/p2**\
ドアを開けたのは、白いかみの小さなおばあさんでした。「ハンガリーの方ですか。チョコレート、ありがとう。」おばあさんはうれしそうにわらいました。\
ドアを あけたのは、しろい かみの ちいさな おばあさんでした。「ハンガリーの かたですか。チョコレート、ありがとう。」おばあさんは うれしそうに わらいました。\
*Egy kis termetű, ősz hajú idős asszony nyitott ajtót. „Ön magyar? Köszönöm a csokoládét.” A néni boldogan mosolygott.*

> Kérdés (a fejezet végén; alapja: p1–p2): **Ki lakik Anna mellett?** Jó: Egy kis termetű, ősz hajú idős asszony. Rossz: Egy fiatal zongoratanár. / Egy magyar diák.

**c3/p3**\
土曜日の朝、アンナさんはごみを出しました。\
どようびの あさ、アンナさんは ごみを だしました。\
*Szombat reggel Anna kivitte a szemetet.*

> Szólap: だす: felad (levelet) (9. lecke), itt: kiviszi (a szemetet)

**c3/p4**\
でも、夕方、ごみのふくろはまだそこにありました。ふくろには「きょうはごみの日ではありません。」と書いてありました。\
でも、ゆうがた、ごみの ふくろは まだ そこに ありました。ふくろには「きょうは ごみの ひではありません。」と かいてありました。\
*Késő délután azonban a szemeteszsák még mindig ott volt. Ez állt rajta: „Ma nincs szemétszállítás.”*

> Nyelvtani megjegyzés: **～てあります: az eredmény látszik.** と 書いてありました: rá volt írva. Valaki ráírta, és az írás ott maradt. A ～てあります a cselekvés eredményét mutatja, a cselekvőt nem: Anna nem tudja, ki írta. (21. lecke, 3. pont (～てあります), szerkezet)

> Kérdés (a szövegben, a bekezdés után; alapja: p3–p4): **Mi volt a baj a szemeteszsákkal?** Jó: Rossz napon tette ki, ezért nem vitték el. Rossz: Túl nehéz volt, és kiszakadt. / A szomszéd néni visszahozta Annának.

**c3/p5**\
「となりのおばあさんが書いたかもしれない。」アンナさんはこわくなりました。\
「となりの おばあさんが かいたかもしれない。」アンナさんは こわく なりました。\
*„Lehet, hogy a szomszéd néni írta rá.” Anna megijedt.*

> Nyelvtani megjegyzés: **～かもしれない: lehet, hogy.** 書いたかもしれない = lehet, hogy ő írta rá. Anna nem tudja biztosan, csak tart tőle. Udvarias alakban: ～かもしれません. (18. lecke, 1. pont (～かもしれません), szerkezet)

**c3/p6**\
アンナさんはふくろを持って、おばあさんにあやまりに行きました。「すみません。ごみの日を知らなかったんです。」\
アンナさんは ふくろを もって、おばあさんに あやまりに いきました。「すみません。ごみの ひを しらなかったんです。」\
*Anna fogta a zsákot, és elment bocsánatot kérni a nénitől. „Elnézést. Nem tudtam, melyik nap viszik el a szemetet.”*

**c3/p7**\
おばあさんはわらって、「だいじょうぶよ。あれは、ごみをあつめる人が書いたのよ。」と言いました。\
おばあさんは わらって、「だいじょうぶよ。あれは、ごみを あつめる ひとが かいたのよ。」と いいました。\
*A néni nevetett. „Semmi baj. Azt a szemetesek írták rá.”*

> Kérdés (a fejezet végén; alapja: p7): **Ki írta rá a szöveget a zsákra?** Jó: A szemetesek. Rossz: A szomszéd néni. / Jui.

**c3/p8**\
「この町では、ごみは火曜日と金曜日に出すことになっています。」\
「この まちでは、ごみは かようびと きんようびに だす ことに なっています。」\
*„Ebben a városrészben kedden és pénteken kell kitenni a szemetet.”*

> Szólap: だす: felad (levelet) (9. lecke), itt: kiviszi (a szemetet)

> Kérdés (a szövegben, a bekezdés után; alapja: p8): **Mikor kell kitenni a szemetet ebben a városrészben?** Jó: Kedden és pénteken. Rossz: Szombat reggel. / Minden nap reggel.

**c3/p9**\
おばあさんはごみの日のカレンダーをくれました。アンナさんはそれをへやのかべにはりました。\
おばあさんは ごみの ひの カレンダーを くれました。アンナさんは それを へやの かべに はりました。\
*A néni adott neki egy szemétszállítási naptárt. Anna kiragasztotta a szobája falára.*

**c3/p10**\
おばあさんは一人で住んでいます。「むすこはとおい町に住んでいて、まごにもあまり会えないの。だから、となりにわかい人が来てくれて、うれしいのよ。」\
おばあさんは ひとりで すんでいます。「むすこは とおい まちに すんでいて、まごにも あまり あえないの。だから、となりに わかい ひとが きてくれて、うれしいのよ。」\
*A néni egyedül él. „A fiam egy távoli városban lakik, és az unokámat is ritkán látom. Ezért örülök, hogy fiatal szomszédom lett.”*

> Kérdés (a fejezet végén; alapja: p10): **Miért örül a néni Annának?** Jó: Egyedül él, és örül, hogy fiatal szomszédja lett. Rossz: Mert Anna minden nap bevásárol neki. / Mert Anna magyar ételt főz neki.

### 4. fejezet: にぎやかな夜 · Vidám este

**c4/p1**\
ひっこしてから一か月たちました。アンナさんはゆいさんととなりのおばあさんをへやにしょうたいしました。\
ひっこしてから いっかげつ たちました。アンナさんは ゆいさんと となりの おばあさんを へやに しょうたいしました。\
*Egy hónap telt el a költözés óta. Anna meghívta Juit és a szomszéd nénit a lakására.*

> Kérdés (a fejezet végén; alapja: p1): **Kiket hívott meg Anna?** Jó: Juit és a szomszéd nénit. Rossz: Juit és az édesanyját. / A kollégiumi barátait.

**c4/p2**\
アンナさんはハンガリーのりょうりを作りました。パプリカをたくさん使ったりょうりです。でも、作りすぎて、なべがいっぱいになりました。\
アンナさんは ハンガリーの りょうりを つくりました。パプリカを たくさん つかった りょうりです。でも、つくりすぎて、なべが いっぱいに なりました。\
*Anna magyar ételt főzött, sok paprikával. De túl sokat főzött, és tele lett a lábas.*

> Nyelvtani megjegyzés: **～すぎる: túl sok.** 作りすぎて = túl sokat főzött. Az ige ます-töve után a すぎる azt mondja, hogy a cselekvés a kelleténél nagyobb mértékben történt: annyit főzött, hogy tele lett a lábas. (39. lecke, 6. pont (～すぎます), szerkezet)

**c4/p3**\
ゆいさんはケーキを、おばあさんは花を持ってきてくれました。\
ゆいさんは ケーキを、おばあさんは はなを もってきてくれました。\
*Jui tortát, a néni virágot hozott.*

**c4/p4**\
「おいしそう。」二人はアンナさんのりょうりをたくさん食べました。アンナさんは二人にりょうりをほめられて、とてもうれしかったです。\
「おいしそう。」ふたりは アンナさんの りょうりを たくさん たべました。アンナさんは ふたりに りょうりを ほめられて、とても うれしかったです。\
*„Finomnak látszik.” A két vendég sokat evett Anna főztjéből. Anna nagyon örült, hogy megdicsérték az ételét.*

> Kérdés (a szövegben, a bekezdés után; alapja: p4): **Mit dicsértek meg a vendégek?** Jó: Anna főztjét. Rossz: Anna lakását. / Anna japántudását.

**c4/p5**\
食べたあとで、みんなでしゃしんをとりました。\
たべた あとで、みんなで しゃしんを とりました。\
*Evés után közös fényképet készítettek.*

**c4/p6**\
ゆいさんはアンナさんのハンガリーのしゃしんを見て、「いつかハンガリーに行きたいな。」と言いました。アンナさんは「前にも同じことを言ったよ。」とわらいました。\
ゆいさんは アンナさんの ハンガリーの しゃしんを みて、「いつか ハンガリーに いきたいな。」と いいました。アンナさんは「まえにも おなじ ことを いったよ。」と わらいました。\
*Jui Anna magyarországi fényképeit nézte. „Egyszer szeretnék elmenni Magyarországra” mondta. „Ezt már korábban is mondtad” nevetett Anna.*

> Kérdés (a fejezet végén; alapja: p6): **Mit mondott Jui, amikor meglátta Anna fényképeit?** Jó: Hogy egyszer szeretne Magyarországra menni. Rossz: Hogy szeretne magyarul tanulni. / Hogy szeretne paprikás ételt főzni.

**c4/p7**\
そのあと、三人はおばあさんのへやへ行きました。おばあさんはピアノをひいてくれました。\
その あと、さんにんは おばあさんの へやへ いきました。おばあさんは ピアノを ひいてくれました。\
*Utána mindhárman átmentek a nénihez, és a néni zongorázott nekik.*

**c4/p8**\
アンナさんは子どものとき、ピアノをならっていました。「わたしもまたひいてみたいです。」アンナさんはそう言って、おばあさんにピアノをならうことにしました。\
アンナさんは こどもの とき、ピアノを ならっていました。「わたしも また ひいてみたいです。」アンナさんは そう いって、おばあさんに ピアノを ならう ことに しました。\
*Anna gyerekkorában zongorázni tanult. „Szeretném újra kipróbálni” mondta, és elhatározta, hogy zongoraórákat vesz a nénitől.*

> Nyelvtani megjegyzés: **～ことにしました: saját döntés.** ならうことにしました = elhatározta, hogy tanulni fog. A ～ことにする saját döntés, a ～ことになる a körülmények alakulását vagy mások döntését jelzi. Az 1. fejezetben mindkettő szerepel: へやを さがすことにしました (Anna döntése) és ひっこすことになりました (így alakult). (18. lecke, 4. pont (～ことにします), szerkezet; 32. lecke, 2. pont (～ことになります), ellenpélda)

> Kérdés (a szövegben, a bekezdés után; alapja: p8): **Mit határozott el Anna?** Jó: Hogy zongorázni tanul a szomszéd nénitől. Rossz: Hogy jövőre is Japánban marad. / Hogy vesz egy zongorát.

**c4/p9**\
「アンナさんが来てから、このアパートがにぎやかになりましたね。」おばあさんはうれしそうに言いました。\
「アンナさんが きてから、この アパートが にぎやかに なりましたね。」おばあさんは うれしそうに いいました。\
*„Mióta Anna ideköltözött, olyan élénk lett ez a ház” mondta boldogan a néni.*

**c4/p10**\
日本にいるのは、あと半年です。でも、アンナさんは「ひっこして、よかった。」と思いました。\
にほんに いるのは、あと はんとしです。でも、アンナさんは「ひっこして、よかった。」と おもいました。\
*Anna már csak fél évig marad Japánban. Mégis úgy érezte: „Jó, hogy elköltöztem.”*

> Szólap: あと: után, azután (14. lecke), itt: még (a hátralévő időről)

> Kérdés (a fejezet végén; alapja: p10): **Mennyi ideig marad még Anna Japánban?** Jó: Fél évig. Rossz: Egy évig. / Egy hónapig.

Szólap, az egész szövegre: おばあさん: nagymama (másé) (13. lecke), itt: idős asszony, a szomszéd néni

## T2 · 手紙とメール · Levél és e-mail (N4, levél és e-mail)

- Azonosító: `n4-tegami-to-meeru`; forrás: `src/11-n4-meeru.txt` (20988297ea23a82d), kiegészítő réteg: `src/extra/11-n4-meeru.txt` (d5bfec6871bf2b7d)
- 3 fejezet, 22 bekezdés; bevezető: Anna hazatért Magyarországra. Levelet ír japán tanárnőjének, a tanárnő válaszol, Anna pedig e-mailt küld Juinak.
- Szómagyarázat: アンナ = Anna (női név); ゆい = Jui (női név); 山田 = Jamada (családnév); 日 = nap (naptári nap)

### Célzott kérdések

1. A levél formája (c1/p1, c1/p8): はいけい és けいぐ kanával, mert a 拝啓, 敬具 kandzsija szint feletti. A záró sorok rendje: けいぐ / dátum / aláírás / címzett (山田先生, 様 nélkül, mert a 先生 maga a megszólítás). Helyes-e a sorrend és a sortörés?
2. c1/p1: évszakos köszöntés és お元気でいらっしゃいますか. Volt diák levelében a tanárának természetes?
3. c1/p3 教えてくださいました, c1/p7 お体を大切になさってください: tiszteleti formák (なさる: 38. lecke, leckéhez rendelt kivétel).
4. c1/p6: しゃしんを一まい入れます (a 同封します helyett, amely nem tanult). Elfogadható?
5. c2: a tanárnő válasza vegyíti a formákat (ありがとう。うれしかったです。). Tanár volt diáknak: természetes?
6. c2/p4: メールで教えてあげてください, harmadik személy (az új diák) javára. A megjegyzés így magyarázza; rendben?
7. c3: e-mail barátnőnek, közvetlen stílus (元気？, ～って, ～ね, ～よ). c3/p5: そぼ helyett おばあちゃん lenne természetesebb? (A そぼ a 13. leckében tanult; az おばあちゃん nem, szómagyarázat kellene.)
8. c3/p4: はしの上から見る町. A kana nézetben egyértelmű, hogy híd (19. lecke), nem pálcika (23. lecke)?
9. Idővonal: Anna április 1-jén érkezett (T5), egy évig maradt; a levél április 10-i, egy hónapja van otthon; まださむい日 április elején Magyarországon.

### Eldöntött pontok

- はいけい és けいぐ kanával, a dátum és az aláírás külön sorban (a vázlat jóváhagyása: célzott lektori kérdés).
- なさる: leckéhez rendelt kivétel (38. lecke, tiszteleti igék).
- A 日 szómagyarázattal (a szókincsben csak 火 = tűz).

### Eltérés a vázlattól (a felhasználó jóváhagyta, 2026-12-17)

- c3/p7: ピアノの先生 (a vázlatban となりのおばあさん). A T1 4. fejezetében Anna zongorázni tanul a nénitől; így a két történet összeér, és az e-mailben nem áll egymás mellett az おばあさん és a そぼ (c3/p5).
- A dátumok: április 10. és április 25. Az idővonal miatt: egy év Japánban április 1-jétől, egy hónapja otthon, まださむい日.

### 1. fejezet: 山田先生へ · Jamada tanárnőnek

**c1/p1**\
はいけい\
ハンガリーも春になりましたが、山田先生はお元気でいらっしゃいますか。\
はいけい\
ハンガリーも はるに なりましたが、やまだ せんせいは おげんき で いらっしゃいますか。\
*Kedves Tanárnő, Magyarországra is megérkezett a tavasz. Remélem, jól van.*

> Nyelvtani megjegyzés: **はいけい … けいぐ: a levél kerete.** Az udvarias japán levél a はいけい szóval kezdődik, és a けいぐ szóval zárul: a kettő párban jár. A はいけい után az évszakról és a címzett hogylétéről szól egy mondat, a けいぐ alatt a dátum, a levélíró neve, legvégül a címzett neve áll. A két szó kandzsija szint feletti, ezért itt kanával írjuk. (48. lecke, 7. pont (手紙の書き方), szerkezet)

**c1/p2**\
ハンガリーに帰って、もう一か月になります。日本にいた一年間、ほんとうにお世話になりました。\
ハンガリーに かえって、もう いっかげつに なります。にほんに いた いちねんかん、ほんとうに おせわに なりました。\
*Már egy hónapja, hogy hazatértem Magyarországra. Köszönöm, hogy a Japánban töltött egy évben ennyit segített nekem.*

> Nyelvtani megjegyzés: **お世話になりました: köszönet.** ほんとうに お世話に なりました = nagyon sokat köszönhetek önnek. Búcsúzáskor és köszönőlevélben mondjuk annak, aki sokat segített nekünk. (48. lecke, 5. pont (Köszönet és búcsú), szerkezet)

> Kérdés (a fejezet végén; alapja: p2): **Mióta van otthon Anna?** Jó: Egy hónapja. Rossz: Egy éve. / Egy hete.

**c1/p3**\
先生のじゅぎょうは、いつもたのしかったです。わからないことを聞くと、先生はいつもやさしく教えてくださいました。先生のおかげで、日本語が少しじょうずになりました。\
せんせいの じゅぎょうは、いつも たのしかったです。わからない ことを きくと、せんせいは いつも やさしく おしえてくださいました。せんせいの おかげで、にほんごが すこし じょうずに なりました。\
*Az órái mindig jó hangulatúak voltak. Ha valamit nem értettem és megkérdeztem, mindig türelmesen elmagyarázta. Önnek köszönhetően valamennyit fejlődött a japánom.*

**c1/p4**\
来月から、ブダペストで日本から来る人のガイドをすることになりました。日本語を使うしごとなので、とてもうれしいです。\
らいげつから、ブダペストで にほんから くる ひとの ガイドを する ことに なりました。にほんごを つかう しごとなので、とても うれしいです。\
*Úgy alakult, hogy jövő hónaptól Budapesten a Japánból érkezők idegenvezetője leszek. Nagyon örülök, mert ebben a munkában japánul beszélhetek.*

> Nyelvtani megjegyzés: **～ことになりました: így alakult.** ガイドを することに なりました = úgy alakult, hogy idegenvezető leszek. A ～ことになる azt jelzi, hogy nem egyedül Anna döntött: megkapta az állást. Saját döntésnél ～ことにしました állna. (32. lecke, 2. pont (～ことになります), szerkezet; 18. lecke, 4. pont (～ことにします), ellenpélda)

> Kérdés (a fejezet végén; alapja: p4): **Milyen munkát kapott Anna?** Jó: Idegenvezető lesz Budapesten a Japánból érkezőknek. Rossz: Japánt fog tanítani egy budapesti iskolában. / Egy japán cégnél fog dolgozni Tokióban.

**c1/p5**\
でも、まだわからないことばもたくさんあります。これからも、日本語をもっとべんきょうしようと思います。\
でも、まだ わからない ことばも たくさん あります。これからも、にほんごを もっと べんきょうしようと おもいます。\
*De még sok szót nem ismerek. Ezért továbbra is szeretnék még többet tanulni japánul.*

**c1/p6**\
日本の友だちとはなみに行ったときのしゃしんを、一まい入れます。みんなでとった、大切なしゃしんです。\
にほんの ともだちと はなみに いった ときの しゃしんを、いちまい いれます。みんなで とった、たいせつな しゃしんです。\
*Mellékelek egy fényképet arról, amikor a japán barátaimmal cseresznyevirágot néztünk. Közösen készítettük, nagyon kedves nekem.*

> Kérdés (a fejezet végén; alapja: p6): **Mit tett Anna a levél mellé?** Jó: Egy fényképet, amely a japán barátaival, cseresznyevirág-nézéskor készült. Rossz: Egy magyar szakácskönyvet. / Egy képeslapot Budapestről.

**c1/p7**\
まださむい日もありますが、どうぞお体を大切になさってください。\
まだ さむい ひ も ありますが、どうぞ おからだを たいせつに なさってください。\
*Még vannak hideg napok, kérem, vigyázzon az egészségére.*

> Nyelvtani megjegyzés: **なさってください: tiszteleti kérés.** お体を 大切に なさってください = vigyázzon az egészségére. A なさる a する tiszteleti párja. A levél udvariasabb a beszédnél, ezért a levél elején is tiszteleti ige áll: お元気で いらっしゃいますか (いる → いらっしゃる). (38. lecke, 3. pont (Különleges tiszteleti igék), szerkezet)

> Szólap: どうぞ: tessék (2. lecke), itt: kérem (udvarias kérésben)

**c1/p8**\
けいぐ\
四月十日\
アンナ\
山田先生\
けいぐ\
しがつとおか\
アンナ\
やまだ せんせい\
*Tisztelettel. Április 10., Anna. Jamada tanárnőnek.*

### 2. fejezet: アンナさんへ · Annának

**c2/p1**\
アンナさん、お手紙としゃしん、ありがとう。うれしかったです。しゃしんのアンナさんは、とてもたのしそうですね。\
アンナさん、おてがみと しゃしん、ありがとう。うれしかったです。しゃしんの アンナさんは、とても たのしそうですね。\
*Kedves Anna, köszönöm a leveledet és a fényképet. Nagyon örültem nekik. A képen nagyon vidámnak látszol.*

**c2/p2**\
ガイドのしごと、がんばってくださいね。アンナさんは日本語がじょうずですから、きっといいガイドになりますよ。これからも、日本語を使いつづけてくださいね。\
ガイドの しごと、がんばってくださいね。アンナさんは にほんごが じょうずですから、きっと いい ガイドに なりますよ。これからも、にほんごを つかいつづけてくださいね。\
*Sok sikert az idegenvezetéshez. Jól beszélsz japánul, biztosan jó idegenvezető leszel. Továbbra is használd a japánt.*

> Nyelvtani megjegyzés: **～つづける: folytatja.** 使いつづけてください = továbbra is használd. Az ige ます-töve után a つづける azt mondja, hogy a cselekvés tovább tart. (40. lecke, 5. pont (～つづけます), szerkezet)

**c2/p3**\
四月から、わたしのクラスに、ハンガリーから新しいりゅうがくせいが来ました。アンナさんがいたりょうに住んでいますが、まだなれていないようです。\
しがつから、わたしの クラスに、ハンガリーから あたらしい りゅうがくせいが きました。アンナさんが いた りょうに すんでいますが、まだ なれていないようです。\
*Áprilistól új magyar cserediák jár az osztályomba. Abban a kollégiumban lakik, ahol te is laktál, de úgy látom, még nem szokta meg.*

**c2/p4**\
アンナさんも、りょうでいろいろこまったでしょう。そのときのことを、メールで教えてあげてください。\
アンナさんも、りょうで いろいろ こまったでしょう。その ときの ことを、メールで おしえてあげてください。\
*Te is sokszor bajba kerültél a kollégiumban, ugye? Írd meg neki e-mailben, mi történt veled akkor.*

> Nyelvtani megjegyzés: **～てあげてください: tedd meg az ő kedvéért.** 教えてあげてください = mondd el neki. A ～てあげる azt fejezi ki, hogy a cselekvés másnak tesz jót, itt az új diáknak; a ください kéréssé teszi. (22. lecke, 1. pont (～てあげます), szerkezet)

> Kérdés (a fejezet végén; alapja: p3–p4): **Mire kéri a tanárnő Annát?** Jó: Írja meg az új magyar diáknak, mi történt vele a kollégiumban. Rossz: Küldjön még fényképeket. / Jöjjön vissza Japánba tanítani.

**c2/p5**\
きのう、ゆいさんに会いました。夏にハンガリーへ行くそうですね。わたしも、ハンガリーに行ってみたいです。\
きのう、ゆいさんに あいました。なつに ハンガリーへ いくそうですね。わたしも、ハンガリーに いってみたいです。\
*Tegnap találkoztam Juival. Úgy hallom, nyáron Magyarországra utazik. Én is szívesen elmennék egyszer Magyarországra.*

> Kérdés (a fejezet végén; alapja: p5): **Mit hallott a tanárnő Juitól?** Jó: Hogy nyáron Magyarországra utazik. Rossz: Hogy elköltözött egy másik városba. / Hogy ő is idegenvezető lett.

**c2/p6**\
では、お元気で。\
四月二十五日\
山田\
では、おげんき で。\
しがつにじゅうごにち\
やまだ\
*Minden jót. Április 25., Jamada*

### 3. fejezet: ゆいへ · Juinak

**c3/p1**\
ゆい、元気？わたしは元気だよ。\
ゆい、げんき？わたしは げんきだよ。\
*Szia Jui, hogy vagy? Én jól vagyok.*

**c3/p2**\
山田先生の手紙に書いてあったけど、夏にハンガリーに来るって、ほんとう？\
やまだ せんせいの てがみに かいてあったけど、なつに ハンガリーに くるって、ほんとう？\
*Jamada tanárnő levelében olvastam: igaz, hogy nyáron Magyarországra jössz?*

> Nyelvtani megjegyzés: **～って: azt hallottam, hogy.** 夏に ハンガリーに 来るって、ほんとう = igaz, hogy nyáron Magyarországra jössz? A beszélt nyelvben a って jelöli, amit valakitől hallottunk vagy olvastunk. Az 5. bekezdésben is: 会いたいって = azt mondja, szeretne megismerni. (21. lecke, 7. pont (～って), szerkezet)

> Kérdés (a fejezet végén; alapja: p2): **Honnan tudta meg Anna, hogy Jui Magyarországra jön?** Jó: Jamada tanárnő leveléből. Rossz: Jui édesanyjától. / A zongoratanárnőtől.

**c3/p3**\
来たら、うちにとまってね。くうこうまで、むかえに行くよ。\
きたら、うちに とまってね。くうこうまで、むかえに いくよ。\
*Ha eljössz, nálunk aludj. Kimegyek eléd a repülőtérre.*

**c3/p4**\
いっしょに夜のブダペストを見に行こう。はしの上から見る町は、とてもきれいだよ。\
いっしょに よるの ブダペストを みに いこう。はしの うえから みる まちは、とても きれいだよ。\
*Menjünk el együtt megnézni az esti Budapestet. A hídról nézve nagyon szép a város.*

> Nyelvtani megjegyzés: **行こう: közvetlen javaslat.** いっしょに 見に 行こう = menjünk el együtt megnézni. A 行こう a 行きましょう közvetlen alakja: barátnak így javaslunk valamit. (26. lecke, 3. pont (Szándékos alak), szerkezet)

> Kérdés (a fejezet végén; alapja: p3–p4): **Mit tervez Anna Jui látogatására?** Jó: Kimegy elé a repülőtérre, nála alhat, és együtt megnézik az esti Budapestet. Rossz: Jui egy szállodában alszik, és együtt dolgoznak. / Együtt utaznak vissza Japánba.

**c3/p5**\
そぼも、ゆいに会いたいって。ハンガリーのりょうりを作ってあげたいって。\
そぼも、ゆいに あいたいって。ハンガリーの りょうりを つくってあげたいって。\
*A nagymamám is szeretne megismerni. Azt mondja, magyar ételt akar főzni neked.*

**c3/p6**\
ガイドのしごとは、とてもたのしいよ。日本の人と話すと、日本での毎日を思い出す。\
ガイドの しごとは、とても たのしいよ。にほんの ひとと はなすと、にほんでの まいにちを おもいだす。\
*Az idegenvezetés nagyon jó munka. Ha japánokkal beszélek, eszembe jutnak a japáni napjaim.*

> Nyelvtani megjegyzés: **～と: valahányszor.** 日本の 人と 話すと、… 思い出す = valahányszor japánokkal beszélek, eszembe jut. A ～と után az áll, ami ilyenkor mindig, magától bekövetkezik; kérést vagy szándékot nem fejez ki, arra a ～たら való: 来たら、うちに とまってね. (31. lecke, 1. pont (～と), szerkezet; 26. lecke, 1. pont (～たら (feltétel)), ellenpélda)

**c3/p7**\
ピアノの先生に、よろしくつたえてね。わたしはハンガリーでもピアノをれんしゅうしているって。\
ピアノの せんせいに、よろしく つたえてね。わたしは ハンガリー でも ピアノを れんしゅうしているって。\
*Add át üdvözletemet a zongoratanárnőmnek. Mondd meg neki, hogy itthon is gyakorlok.*

> Kérdés (a fejezet végén; alapja: p7): **Mit kér Anna Juitól?** Jó: Adja át üdvözletét a zongoratanárnőnek. Rossz: Hozzon neki japán könyveket. / Írjon neki gyakrabban.

**c3/p8**\
夏に会えるのを、たのしみにしているね。\
アンナ\
なつに あえるのを、たのしみに しているね。\
アンナ\
*Nagyon várom, hogy nyáron találkozzunk. Anna*

> Szólap: たのしみ: kellemes időtöltés, szórakozás (42. lecke), itt: たのしみに する = örömmel vár valamit

## T3 · こうばんで · A rendőrőrsön (N4, párbeszéd)

- Azonosító: `n4-kouban-de`; forrás: `src/9-n4-kouban.txt` (d2d503ce866ddb12), kiegészítő réteg: `src/extra/9-n4-kouban.txt` (657c927e778f455b)
- 1 fejezet, 16 bekezdés; bevezető: Maria a vonaton felejtette a táskáját. Bemegy az állomás előtti rendőrőrsre, és elmondja, mi történt.
- Szómagyarázat: マリア = Maria (női név)
- Szereplők: マリア (Maria), おまわりさん (rendőr)

### Célzott kérdések

1. c1/p4: かばんを上のたなにあげました. A のせる nem tanult; az あげる (30. lecke: felemel) természetes-e itt?
2. c1/p8: 知らない人にとられたかもしれません。どうしよう。 Természetes-e (szenvedő alak tárggyal, 37. lecke)?
3. c1/p9, c1/p11: 駅にとどけられることが多いです / よっつめの駅にとどけられたそうです. Természetes-e? Szólap: „itt: lead (a talált holmit)”.
4. c1/p9 お待ちください, c1/p13 お名前と電話ばんごうをお書きください: rendőr udvarias kérése (16. lecke, 5. pont). Rendben?
5. c1/p15: 上のたなをもういちど見るといいですよ (37. lecke, 7. pont): tanács. Természetes?
6. c1/p16: おまわりさんのおかげで、たすかりました. Rendőrnek mondva természetes?
7. Beszélők: a rendőr és Maria udvariasan beszél; a どうしよう Maria saját magának mondott szava. A p1, p10, p16 elbeszélés, beszélő nélkül.

### Eldöntött pontok

- Az elbeszélő bekezdéseknek nincs beszélője (p1, p10, p16; a vázlat jóváhagyása).
- Leckéhez rendelt kivételek: すみません (1. lecke), さいご (10. lecke, 8. pont; újra a 37. leckében), おかげ (24. lecke, 7. pont; jóváhagyva 2026-12-17).

### Eltérés a vázlattól (a felhasználó jóváhagyta, 2026-12-17)

- Vonat (電車) a vázlat busza helyett: az elveszett holmit az állomáson adják le (駅にとどけられる), és a 37. lecke saját párbeszéde is vonaton elvesztett pénztárcáról szól (財布が駅に届けられたそうだよ).
- 16 bekezdés (a vázlatban 15): a p16 zárja a jelenetet (köszönet, Maria az állomásra siet).

### A szöveg

**c1/p1**\
土曜日の夕方、マリアさんは駅の前のこうばんに入りました。おまわりさんが「どうしましたか。」と聞きました。\
どようびの ゆうがた、マリアさんは えきの まえの こうばんに はいりました。おまわりさんが「どう しましたか。」と ききました。\
*Szombat késő délután Maria bement az állomás előtti rendőrőrsre. „Mi történt?” kérdezte a rendőr.*

**c1/p2** · マリア (Maria)\
すみません。電車にかばんをわすれてしまったんです。\
すみません。でんしゃに かばんを わすれてしまったんです。\
*Elnézést. A vonaton felejtettem a táskámat.*

> Nyelvtani megjegyzés: **～てしまったんです: mi történt?** A どうしましたか kérdésre így felel Maria: わすれてしまったんです (ottfelejtettem). A ～てしまった azt mondja, hogy a baj megtörtént, a んです pedig magyarázatot ad: ezért jöttem. (37. lecke, 4. pont (交番で), szerkezet; 15. lecke, 2. pont (～てしまいます), kapcsolódó)

> Kérdés (a fejezet végén; alapja: p2): **Miért ment be Maria a rendőrőrsre?** Jó: A vonaton felejtette a táskáját. Rossz: Elvesztette a vonatjegyét. / Nem találta az egyetemet.

**c1/p3** · おまわりさん (rendőr)\
それはこまりましたね。何があったか、じゅんばんに話してください。\
それは こまりましたね。なにが あったか、じゅんばんに はなしてください。\
*Az baj. Mondja el sorban, mi történt.*

**c1/p4** · マリア (Maria)\
まず、三時ごろ、大学の前の駅で電車にのりました。それから、かばんを上のたなにあげました。さいごに、よっつめの駅でおりました。そのとき、かばんをわすれてしまったんです。\
まず、さんじごろ、だいがくの まえの えきで でんしゃに のりました。それから、かばんを うえの たなに あげました。さいごに、よっつめの えきで おりました。その とき、かばんを わすれてしまったんです。\
*Először is háromkor felszálltam a vonatra az egyetem előtti állomáson. Aztán feltettem a táskámat a csomagtartóra. Végül a negyedik állomáson leszálltam. Akkor felejtettem ott a táskát.*

> Nyelvtani megjegyzés: **まず、それから、さいごに: sorrendben.** Maria három lépésben meséli el, mi történt: まず (először), それから (aztán), さいごに (végül). A sorrendből a rendőr megérti, hol maradt a táska. (37. lecke, 5. pont (まず・それから・さいごに), szerkezet)

> Szólap: あげる: felhúz, felemel (30. lecke), itt: feltesz (a csomagtartóra)

**c1/p5** · おまわりさん (rendőr)\
どんなかばんですか。中には何が入っていましたか。\
どんな かばんですか。なかには なにが はいっていましたか。\
*Milyen táska? Mi volt benne?*

**c1/p6** · マリア (Maria)\
青い小さなかばんです。中には、さいふと大学の本が入っています。\
あおい ちいさな かばんです。なかには、さいふと だいがくの ほんが はいっています。\
*Egy kicsi, kék táska. A pénztárcám és az egyetemi könyveim vannak benne.*

> Kérdés (a szövegben, a bekezdés után; alapja: p6): **Mi volt Maria táskájában?** Jó: A pénztárcája és az egyetemi könyvei. Rossz: A telefonja és a kulcsai. / Ruhák és egy esernyő.

**c1/p7** · おまわりさん (rendőr)\
さいふには、お金がいくらぐらい入っていましたか。\
さいふには、おかねが いくらぐらい はいっていましたか。\
*Mennyi pénz volt a pénztárcájában?*

> Szólap: いくら: mennyibe kerül? (4. lecke), itt: mennyi (pénz)

**c1/p8** · マリア (Maria)\
三千円ぐらいです。知らない人にとられたかもしれません。どうしよう。\
さんぜんえんぐらいです。しらない ひとに とられたかもしれません。どう しよう。\
*Körülbelül háromezer jen. Lehet, hogy egy idegen elvitte. Most mit csináljak?*

> Nyelvtani megjegyzés: **とられた: szenvedő alak tárggyal.** 知らない人に とられた: egy idegen elvitte. A kellemetlen dolog Mariával történt, ezért ő az alany, és a tettes に-vel áll. Teljes alakban: (わたしは) 知らない人に かばんを とられた. (37. lecke, 2. pont (Szenvedő mondat tárggyal), szerkezet)

> Kérdés (a fejezet végén; alapja: p8): **Mitől fél Maria?** Jó: Hogy egy idegen elvitte a táskáját. Rossz: Hogy lekési az utolsó vonatot. / Hogy a rendőr megbünteti.

**c1/p9** · おまわりさん (rendőr)\
だいじょうぶですよ。電車にわすれたかばんやさいふは、駅にとどけられることが多いです。駅に電話をかけてみますから、ここで少しお待ちください。\
だいじょうぶですよ。でんしゃに わすれた かばんや さいふは、えきに とどけられる ことが おおいです。えきに でんわを かけてみますから、ここで すこし おまちください。\
*Ne aggódjon. A vonaton felejtett táskákat és pénztárcákat gyakran leadják az állomáson. Felhívom az állomást, várjon itt egy kicsit.*

> Nyelvtani megjegyzés: **お待ちください: udvarias kérés.** ここで 少し お待ちください = kérem, várjon itt egy kicsit. Az お + az ige ます-töve + ください udvariasabb, mint a 待ってください. A rendőr később is így kér: お名前と 電話ばんごうを お書きください. (16. lecke, 5. pont (お～ください), szerkezet; 38. lecke, 4. pont (お～ください・ご～ください), kapcsolódó)

> Szólap: とどける: kézbesít, kiszállít (25. lecke), itt: lead (a talált holmit)

**c1/p10**\
おまわりさんは駅に電話をかけて、しばらく話しました。\
おまわりさんは えきに でんわを かけて、しばらく はなしました。\
*A rendőr felhívta az állomást, és egy ideig beszélt.*

**c1/p11** · おまわりさん (rendőr)\
マリアさん、よかったですね。青いかばんが、よっつめの駅にとどけられたそうです。\
マリアさん、よかったですね。あおい かばんが、よっつめの えきに とどけられたそうです。\
*Maria, szerencséje van. Egy kék táskát leadtak a negyedik állomáson.*

> Nyelvtani megjegyzés: **とどけられたそうです: szenvedő alak és hallomás.** かばんが とどけられた: leadták a táskát. Nem tudjuk, ki adta le, ezért a táska az alany. A そうです hallomást jelöl: a rendőr telefonon hallotta. (36. lecke, 2. pont (Szenvedő mondat: dolog az alany), szerkezet; 34. lecke, 1. pont (～そうです (hallomás)), kapcsolódó)

> Szólap: とどける: kézbesít, kiszállít (25. lecke), itt: lead (a talált holmit)

> Kérdés (a szövegben, a bekezdés után; alapja: p9–p11): **Mit tudott meg a rendőr telefonon?** Jó: A táskát leadták a negyedik állomáson. Rossz: A táskát ellopták a vonaton. / A vonat már visszament az egyetemhez.

**c1/p12** · マリア (Maria)\
ほんとうですか。よかった。ありがとうございます。\
ほんとうですか。よかった。ありがとうございます。\
*Tényleg? De jó. Köszönöm.*

**c1/p13** · おまわりさん (rendőr)\
では、このメモにお名前と電話ばんごうをお書きください。\
では、この メモに おなまえと でんわ ばんごうを おかきください。\
*Akkor kérem, írja fel erre a lapra a nevét és a telefonszámát.*

**c1/p14** · マリア (Maria)\
はい。これでいいですか。\
はい。これで いいですか。\
*Tessék. Így jó lesz?*

**c1/p15** · おまわりさん (rendőr)\
はい。駅のまどぐちで、このメモを見せてください。それから、電車をおりる前には、上のたなをもういちど見るといいですよ。\
はい。えきの まどぐちで、この メモを みせてください。それから、でんしゃを おりる まえには、うえの たなを もういちど みると いいですよ。\
*Igen. Az állomás ügyfélablakánál mutassa meg ezt a lapot. És leszállás előtt érdemes még egyszer felnézni a csomagtartóra.*

> Nyelvtani megjegyzés: **～といいですよ: tanács.** もういちど 見るといいですよ = érdemes még egyszer megnézni. A ～といいですよ barátságos tanács annak, aki bajba került. Hasonló a ～たらどうですか is: 見たらどうですか = mi lenne, ha megnézné? (37. lecke, 7. pont (～といいですよ・～たらどうですか), szerkezet)

> Kérdés (a fejezet végén; alapja: p15): **Mit tanácsol a rendőr Mariának?** Jó: Leszállás előtt nézzen fel még egyszer a csomagtartóra. Rossz: Ezentúl ne vigyen táskát a vonatra. / Mindig a negyedik állomáson szálljon le.

> Kérdés (a fejezet végén; alapja: p15): **Mit kell Mariának tennie az állomáson?** Jó: Megmutatni a lapot az ügyfélablaknál. Rossz: Kifizetni háromezer jent. / Megvárni, amíg a rendőr odaér.

**c1/p16**\
マリアさんは「はい、気をつけます。おまわりさんのおかげで、たすかりました。」と言って、駅へいそぎました。\
マリアさんは「はい、きをつけます。おまわりさんの おかげで、たすかりました。」と いって、えきへ いそぎました。\
*„Igen, vigyázni fogok. Köszönöm, sokat segített” mondta Maria, és az állomásra sietett.*

## T4 · 夏まつりのお知らせ · Értesítés a nyári fesztiválról (N4, hirdetmény)

- Azonosító: `n4-natsumatsuri`; forrás: `src/8-n4-matsuri.txt` (26f5a39edc1fe38b), kiegészítő réteg: `src/extra/8-n4-matsuri.txt` (99388d39a640b6fc)
- 1 fejezet, 6 bekezdés; bevezető: A Szakura negyed lakói értesítést kapnak a nyári fesztiválról: mikor és hol lesz, mi lesz a programban, és mi történik, ha esik az eső.
- Szómagyarázat: さくら町 = Szakura negyed (városrész neve); 日 = nap (naptári nap)

### Célzott kérdések

1. A hirdetmény formája: megszólítás (さくら町のみなさんへ), adatsorok (日時：… / ばしょ：…), aláírás (さくら町やくしょ). Természetes-e?
2. c1/p1: 夏まつりがおこなわれます (szenvedő alak, a dolog az alany, 36. lecke). Szólap: „itt: megrendez (ünnepséget)”.
3. c1/p3: みんなでおどりましょう, 七時半から八時にかけて (36. lecke, 4. pont), ジュースをさしあげます (18. lecke, 5. pont). Természetes-e egy hivatal hirdetményében?
4. c1/p6: egyértelmű-e, hogy esőben a fesztivál és a tűzijáték is másnapra kerül (まつりも花火も)?
5. c1/p5: 八月一日までに (ついたち, olvasati kivétel), もうしこんでください.

### Eldöntött pontok

- c1/p6: a halasztás mindkét eseményre vonatkozik, ezt a szöveg kimondja (a vázlat jóváhagyása).
- A にかけて funkciószó lett (a ～から～にかけて miatt).
- A 日 szómagyarázattal (a szókincsben csak 火 = tűz).

### A szöveg

**c1/p1**\
さくら町のみなさんへ\
ことしも夏まつりがおこなわれます。子どももおとなも、だれでもむりょうで来ることができます。ぜひ来てください。\
さくらちょうの みなさんへ\
ことしも なつ まつりが おこなわれます。こどもも おとなも、だれでも むりょうで くる ことが できます。ぜひ きてください。\
*A Szakura negyed lakóinak: idén is megrendezzük a nyári fesztivált. Gyerekek és felnőttek, mindenki ingyen eljöhet. Szeretettel várunk mindenkit.*

> Nyelvtani megjegyzés: **おこなわれます: szenvedő alak a hirdetményben.** A hirdetmény nem mondja meg, ki rendezi a fesztivált: a fesztivál az alany. 夏まつりが おこなわれます = megrendezik a nyári fesztivált. A cselekvő nélküli szenvedő alak hivatalos szövegekben gyakori. (36. lecke, 2. pont (Szenvedő mondat: dolog az alany), szerkezet; 36. lecke, 6. pont (お知らせ), kapcsolódó)

> Szólap: おこなう: végrehajt, intéz, cselekszik (32. lecke), itt: megrendez (ünnepséget)

**c1/p2**\
日時：八月十五日（土曜日）午後四時から九時まで\
ばしょ：さくらこうえん（駅から歩いて五分）\
にちじ：はちがつじゅうごにち（どようび）ごご よじから くじまで\
ばしょ：さくら こうえん（えきから あるいて ごふん）\
*Időpont: augusztus 15. (szombat), délután négytől kilencig. Helyszín: Szakura park (gyalog öt percre az állomástól).*

> Kérdés (a fejezet végén; alapja: p2): **Mikor kezdődik a fesztivál?** Jó: Augusztus 15-én, szombaton délután négykor. Rossz: Augusztus 16-án, vasárnap délután négykor. / Augusztus 15-én, szombaton este fél nyolckor.

**c1/p3**\
六時からは、みんなでおどりましょう。七時半から八時にかけて、花火があがります。食べものや飲みものの店もあります。ゆかたを着て来た人には、ジュースをさしあげます。\
ろくじからは、みんなで おどりましょう。しちじはんから はちじにかけて、はなびが あがります。たべものや のみものの みせも あります。ゆかたを きて きた ひとには、ジュースを さしあげます。\
*Hattól együtt táncolunk. Fél nyolc és nyolc között tűzijáték lesz. Étel- és italárusok is lesznek. Aki jukatában jön, üdítőt kap tőlünk.*

> Nyelvtani megjegyzés: **～から～にかけて: hozzávetőleges időszak.** A 七時半から八時にかけて nagyjából ezt az időszakot jelöli: fél nyolc és nyolc között. A ～から～まで pontos határokat ad, mint a hirdetmény elején: 四時から九時まで. (36. lecke, 4. pont (～から～にかけて), szerkezet)

> Nyelvtani megjegyzés: **さしあげます: adunk (udvariasan).** ゆかたを 着て 来た人には、ジュースを さしあげます = aki jukatában jön, annak üdítőt adunk. A さしあげる az あげる udvarias párja: a rendező szerényen beszél arról, amit ő ad, és ezzel a vendéget tiszteli meg. (18. lecke, 5. pont (さしあげます), szerkezet)

> Kérdés (a fejezet végén; alapja: p3): **Mit kapnak azok, akik jukatában jönnek?** Jó: Üdítőt. Rossz: Ingyen jukatát. / Jó helyet a tűzijátékhoz.

**c1/p4**\
こうえんの中では、たばこをすわないでください。ごみはかならず持って帰ってください。ちゅうしゃじょうがありませんので、車で来ないでください。\
こうえんの なかでは、たばこを すわないでください。ごみは かならず もって かえってください。ちゅうしゃじょうが ありませんので、くるまで こないでください。\
*A parkban kérjük, ne dohányozzanak. A szemetet mindenki feltétlenül vigye haza. Parkoló nincs, ezért kérjük, ne jöjjenek autóval.*

> Kérdés (a fejezet végén; alapja: p4): **Mit kér a hirdetmény a vendégektől?** Jó: Ne jöjjenek autóval, és vigyék haza a szemetüket. Rossz: Hozzanak magukkal ételt és italt. / Hét órára mindenki legyen a parkban.

**c1/p5**\
まつりの日に、テントやいすをはこんでくれる人をさがしています。てつだってくれる人は、八月一日までに、さくら町のやくしょにもうしこんでください。\
まつりの ひに、テントや いすを はこんでくれる ひとを さがしています。てつだってくれる ひとは、はちがつついたちまでに、さくらちょうの やくしょに もうしこんでください。\
*A fesztivál napjára olyanokat keresünk, akik segítenek sátrakat és székeket hordani. Aki szívesen segítene, augusztus 1-ig jelentkezzen a Szakura negyed hivatalában.*

> Nyelvtani megjegyzés: **～までに: határidő.** A 八月一日までに határidő: legkésőbb augusztus 1-ig kell jelentkezni. A まで azt mondja meg, meddig tart valami (四時から九時まで), a までに azt, hogy mikorra kell megtörténnie. (26. lecke, 6. pont (～までに), szerkezet)

**c1/p6**\
雨のばあいは、まつりも花火も、つぎの日の八月十六日（日曜日）になります。時間は同じです。わからないことは、やくしょに聞いてください。\
さくら町やくしょ\
あめの ばあいは、まつりも はなびも、つぎの ひの はちがつじゅうろくにち（にちようび）に なります。じかんは おなじです。わからない ことは、やくしょに きいてください。\
さくらちょう やくしょ\
*Eső esetén a fesztivált és a tűzijátékot is másnap, augusztus 16-án (vasárnap) tartjuk, ugyanabban az időben. Ha kérdése van, forduljon a hivatalhoz. Szakura negyed hivatala*

> Kérdés (a fejezet végén; alapja: p6): **Mi történik, ha esik az eső?** Jó: A fesztivál és a tűzijáték is másnap lesz, ugyanabban az időben. Rossz: Csak a tűzijáték marad el, a fesztivál megmarad. / A fesztivál egy héttel később lesz.

## T5 · アンナのにっき · Anna naplója (N5, napló)

- Azonosító: `n5-anna-no-nikki`; forrás: `src/7-n5-nikki.txt` (7681a9a94d4ea3d0), kiegészítő réteg: `src/extra/7-n5-nikki.txt` (9922aca58b6347c2)
- 3 fejezet, 15 bekezdés; bevezető: Anna most érkezett Japánba. Az első napjairól rövid naplót ír japánul: a kollégiumról, egy bevásárlásról és a cseresznyevirágokról.
- Szómagyarázat: りょう = kollégium, diákszálló

### Célzott kérdések

1. Naplóstílus: rövid alak (～た, ～だ), egyszerű mondatok, szigorúan az 1–24. lecke. Természetes-e?
2. c3/p4: おかあさんから「きれいね。」とメールがきた. Naplóban a saját anyára a 母 lenne pontos, de a はは nem tanult. Elfogadható az おかあさん?
3. Kanával írt szavak: りょう (szómagyarázattal, 25. lecke), にちようび, はなみ, ひこうき. Nem nehezíti túl az olvasást?
4. A dátumok: 四月一日 (ついたち), 四月三日 (みっか), 四月七日 (なのか): olvasati kivételek.
5. c3/p5: 日本のはるはとてもいいとおもう. A fordítás szabad: „Szerintem a japán tavasz nagyon szép.”

### Eldöntött pontok

- Szigorúan az 1–24. lecke; az egyszerű naplóstílus fontosabb a változatos nyelvtannál (a vázlat jóváhagyása).
- ぜんぶ: régi leckéhez rendelt kivétel (4. lecke, ぜんぶで).

### 1. fejezet: 四月一日 · Április 1.

**c1/p1**\
きょう、日本についた。ハンガリーからひこうきで十四時間かかった。\
きょう、にほんに ついた。ハンガリーから ひこうきで じゅうよじかん かかった。\
*Ma megérkeztem Japánba. Magyarországról tizennégy óra volt az út repülővel.*

> Nyelvtani megjegyzés: **Napló rövid alakban.** Anna a naplót magának írja, ezért rövid alakban fogalmaz: ついた (megérkeztem), かかった (tartott), 行った (mentem). Levélben vagy beszélgetésben udvariasan így mondaná: つきました, かかりました, 行きました. A melléknév és a főnév után a です helyett だ áll: きれいだ (tiszta), にちようびだった (vasárnap volt). (12. lecke, 1. pont (Közvetlen stílus), szerkezet)

**c1/p2**\
くうこうからりょうまではバスで行った。バスのまどから、日本のまちを見た。とてもきれいだった。\
くうこうから りょうまでは バスで いった。バスの まどから、にほんの まちを みた。とても きれいだった。\
*A repülőtérről busszal mentem a kollégiumig. A busz ablakából néztem a japán várost. Nagyon szép volt.*

**c1/p3**\
りょうのへやは小さいけど、きれいだ。ベッドとつくえがある。となりのへやには、中国の学生がいる。\
りょうの へやは ちいさいけど、きれいだ。ベッドと つくえが ある。となりの へやには、ちゅうごくの がくせいが いる。\
*A kollégiumi szobám kicsi, de tiszta. Van benne egy ágy és egy íróasztal. A szomszéd szobában egy kínai diák lakik.*

> Kérdés (a fejezet végén; alapja: p3): **Milyen Anna szobája a kollégiumban?** Jó: Kicsi, de tiszta. Rossz: Nagy és világos. / Kicsi, és nincs benne ágy.

**c1/p4**\
まどのそとには、大きい山がある。\
まどの そとには、おおきい やまが ある。\
*Az ablakon túl egy nagy hegy van.*

**c1/p5**\
よる、ハンガリーのかぞくにメールを書いた。とてもつかれたので、はやくねた。\
よる、ハンガリーの かぞくに メールを かいた。とても つかれたので、はやく ねた。\
*Este írtam egy e-mailt a családomnak Magyarországra. Nagyon elfáradtam, ezért korán lefeküdtem.*

> Kérdés (a fejezet végén; alapja: p5): **Miért feküdt le Anna korán?** Jó: Mert nagyon elfáradt. Rossz: Mert másnap korán kel. / Mert nem tudott e-mailt írni.

### 2. fejezet: 四月三日 · Április 3.

**c2/p1**\
きょうははじめて一人でスーパーに行った。スーパーは、りょうからあるいて五分だ。\
きょうは はじめて ひとりで スーパーに いった。スーパーは、りょうから あるいて ごふんだ。\
*Ma először mentem egyedül a szupermarketbe. A szupermarket gyalog öt percre van a kollégiumtól.*

**c2/p2**\
たまごとパンとしおをかった。ぜんぶで四百円だった。\
たまごと パンと しおを かった。ぜんぶで よんひゃくえんだった。\
*Vettem tojást, kenyeret és sót. Összesen négyszáz jen volt.*

**c2/p3**\
りょうのだいどころでたまごをやいた。しおもすこし入れた。\
りょうの だいどころで たまごを やいた。しおも すこし いれた。\
*A kollégium konyhájában tojást sütöttem. Egy kis sót is tettem bele.*

**c2/p4**\
でも、たまごはとてもあまかった。しおとさとうをまちがえてしまった。\
でも、たまごは とても あまかった。しおと さとうを まちがえてしまった。\
*Csakhogy a tojás nagyon édes lett. Összekevertem a sót és a cukrot.*

> Nyelvtani megjegyzés: **～てしまった: sajnos megtörtént.** A まちがえてしまった azt mondja, hogy a dolog megtörtént, és ez kellemetlen: Anna véletlenül összecserélte a sót és a cukrot. Udvarias alakban: まちがえてしまいました. (15. lecke, 2. pont (～てしまいます), szerkezet)

> Kérdés (a fejezet végén; alapja: p2–p4): **Mit kevert össze Anna?** Jó: A sót és a cukrot. Rossz: A tojást és a kenyeret. / A kenyeret és a cukrot.

**c2/p5**\
ちょっとはずかしかったけど、おもしろかった。あまいたまごもおいしかった。\
ちょっと はずかしかったけど、おもしろかった。あまい たまごも おいしかった。\
*Kicsit kínos volt, de mulatságos is. Az édes tojás is finom volt.*

> Kérdés (a fejezet végén; alapja: p5): **Milyen volt az édes tojás?** Jó: Finom. Rossz: Túl sós. / Olyan rossz, hogy nem tudta megenni.

### 3. fejezet: 四月七日 · Április 7.

**c3/p1**\
きょうはにちようびだった。天気がよくて、あたたかかった。りょうの友だちとこうえんへはなみに行った。\
きょうは にちようびだった。てんきが よくて、あたたかかった。りょうの ともだちと こうえんへ はなみに いった。\
*Ma vasárnap volt. Szép idő volt, és meleg. A kollégiumi barátaimmal elmentem a parkba cseresznyevirágot nézni.*

**c3/p2**\
こうえんには、さくらがたくさんさいていた。白とピンクのはなが、とてもきれいだった。\
こうえんには、さくらが たくさん さいていた。しろと ピンクの はなが、とても きれいだった。\
*A parkban rengeteg cseresznyefa virágzott. A fehér és rózsaszín virágok nagyon szépek voltak.*

**c3/p3**\
みんなでおにぎりを食べたり、しゃしんをとったりした。\
みんなで おにぎりを たべたり、しゃしんを とったり した。\
*Együtt onigirit ettünk és fényképeztünk.*

> Nyelvtani megjegyzés: **～たり～たりした: többek között.** A 食べたり、とったり した néhány dolgot sorol fel a sok közül: ettünk, fényképeztünk, és talán mást is csináltunk. A felsorolás végén a する áll, itt rövid múlt alakban: した. (15. lecke, 3. pont (～たり～たりします), szerkezet)

> Kérdés (a fejezet végén; alapja: p3): **Mit csináltak a barátok a parkban?** Jó: Onigirit ettek és fényképeztek. Rossz: Énekeltek és táncoltak. / Teát ittak és sétáltak.

**c3/p4**\
よる、そのしゃしんをハンガリーのかぞくにおくった。おかあさんから「きれいね。」とメールがきた。\
よる、その しゃしんを ハンガリーの かぞくに おくった。おかあさんから「きれいね。」と メールが きた。\
*Este elküldtem a képeket a családomnak Magyarországra. Anyától jött egy e-mail: „De szép.”*

**c3/p5**\
日本のはるはとてもいいとおもう。らいねんもまた見たい。\
にほんの はるは とても いいと おもう。らいねんも また みたい。\
*Szerintem a japán tavasz nagyon szép. Jövőre is szeretném újra látni.*

> Kérdés (a fejezet végén; alapja: p5): **Mit szeretne Anna jövőre?** Jó: Újra cseresznyevirágot nézni Japánban. Rossz: Tavasszal hazautazni Magyarországra. / A családjával együtt Japánba jönni.

