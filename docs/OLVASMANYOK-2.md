# Olvasmányok 2.0: audit, tartalmi backlog és specifikáció

**Állapot (2026-12-24):** a tartalmi irány és a D1–D5 döntés jóváhagyva (8. pont). A 2. fázis mindhárom adagja elkészült a
fejlesztői ágon: az ellenőrző bővítése, három N5-ös, három N4-es és hat N3-as szöveg. A 3–5. fázis (tanulói integráció) a
felhasználó 2026-12-24-i jóváhagyásával elkészült: előbb a kilenc N4-es és N3-as, a második N5-ös javítás után a három N5-ös szöveg is
a könyvtárba került, így 18 szöveg van benne. A V13.178-ban jelenik meg. Mind a 12 új szöveg lektorálatlan, az app is így jelöli. Átnézési jegyzőkönyvek: [OLVASMANYOK-ATNEZES-N5.md](OLVASMANYOK-ATNEZES-N5.md),
[OLVASMANYOK-ATNEZES-N4.md](OLVASMANYOK-ATNEZES-N4.md), [OLVASMANYOK-ATNEZES-N3.md](OLVASMANYOK-ATNEZES-N3.md). Az N5-ös adag
könyvtárba helyezését a felhasználó 2026-12-24-én, két javítási kör után engedélyezte ([OLVASMANYOK-N5-JAVITAS.md](OLVASMANYOK-N5-JAVITAS.md)). Az N4-es adag fejlesztési szinten elfogadva, négy kért
pontosítással (a jegyzőkönyvben). A lektorálás mind a 12-nél hátravan, de a fejlesztés nem vár rá. A 12 szöveg összesített
ellenőrzése és a nyitott pontok: [OLVASMANYOK-AUDIT.md](OLVASMANYOK-AUDIT.md). A 3–5. fázis technikai terve és a
megvalósítása: [OLVASMANYOK-INTEGRACIO.md](OLVASMANYOK-INTEGRACIO.md).

Készült: 2026-12-23, a fejlesztői ág `5be0d47` állapotán. A `main` (`162edd9`) változatlan. Az 1–5. pont az akkori felmérés és terv:
az app kódja, a megjelent szövegek, a leckék és az adatfájlok nem változtak.

A felmérés eldobható szkripttel készült, amely csak olvasta a repó adatait. A 7. pont számai már a tesztekkel védett
eszközökből jönnek (`tools/reading-cards.mjs`, `tools/vocab-coverage.mjs`).

## Röviden

- **Hat megjelent szöveg van** (három N5, három N4), N3-as egy sincs. Mind a hatot anyanyelvi lektor hagyta jóvá, és
  mind beleszámít a célba. A 18-hoz **12 új szöveg kell: három N5, három N4, hat N3**, együtt kb. 2600 szó.
- A témalistából kettő már kész: az új barát (`n5-atarashii-tomodachi`) és a történet a vonaton
  (`n4-densha-no-tegami`). A maradék 16 témából az ajánlott 12 az 5. pontban, a többi négy és a tokiói történet a
  második körben.
- **Futásidejű japán elemző nem kell.** A szövegek forrása már szavakra tagolt, a ragozott alakok mellett ott a
  szótári alak (`まっていました{まつ}`). A 95 különböző, szótári alakkal jelölt szó kézi átnézéssel mind helyes, de ezt ma
  gép nem ellenőrzi.
- **A fedettség a meglévő adatokból számolható.** A megjelent szövegek 464 számolandó szóelőfordulásából 447-hez van
  szókártya, 17 szómagyarázatos, kártya nélkül vagy más jelentésű kártyával.
- **A fő buktató az azonos kana.** A 今 (most) a nappali (居間), a 日 (nap) a tűz (火) kártyájára esne. A puszta
  kana-egyezés ezért nem elég, és ezt az írásmód sem oldja meg: a leckék 2114 kártyájából 1768-nak nincs kandzsija.
- **Az N3 szinthez a motor még nincs kész:** az azonosító, a szint, a szókincs és a kandzsi szabálya is csak N5-öt és
  N4-et ismer.

## 1. Mi van most a modulban

| Elem | Állapot |
|---|---|
| Könyvtár: folytatás, szintszűrő (Mind, N5, N4), sor japán és magyar címmel, állapottal | megvan |
| Kandzsi és kana nézet, a kana nézet szóközökkel tagolva | megvan |
| Fordítás bekezdésenként, alapból rejtve, vagy mindenhol | megvan |
| Koppintható szavak: jelentés, olvasat, szótári alak, lecke, kandzsik, Meghallgatom, Megjelölöm | megvan |
| Nyelvtani megjegyzések, szövegértési kérdések (27), a válasz helye a szövegben | megvan |
| Haladás szövegenként, folytatás a bekezdésnél, statisztika, szinkron, offline letöltés | megvan |
| A négy újabb műfaj (levél, párbeszéd, hirdetmény, napló) megjelenítése | megvan, megjelent szöveg még nem használja |
| N3 szint | hiányzik (4. pont) |
| Témakör és témakör szerinti szűrés | hiányzik |
| Becsült olvasási idő | hiányzik, ma terjedelem látszik („Rövid, 96 szó”) |
| Magyarázat a kérdésekhez (miért jó a válasz) | hiányzik, a forrásformátumban sincs helye |
| Lektoráltsági jelölés, forrás vagy eredet | hiányzik |
| Furigana nézet | hiányzik, de az olvasat minden kandzsinál ott van a szövegben |
| Személyes fedettség, ismeretlen szavak jelölése | hiányzik |

A leckék saját olvasórésze (56 rövid szöveg, 137 és 263 jel között, 224 kérdés) külön rendszer, külön haladással
(`course/*.json`, `js/features/course-quiz.js`). Az Olvasmányok csak a betöltött szövegeit, a kártyákat és a
`globalStats.reading` haladást használja, a leckékét nem írja. **A leckék olvasórészéhez ez a terv nem nyúl.**

## 2. A meglévő szövegek besorolása

| Szöveg | Szint | Tartalomtípus | Szó | Kérdés | A hosszcélhoz képest | Beleszámít |
|---|---|---|---|---|---|---|
| `n5-ame-no-hi`, Esős nap | N5 | hétköznapi történet | 96 | 3 | belefér (80–130) | igen |
| `n5-pan-no-mise`, Új pékség az állomás előtt | N5 | fiktív hír | 81 | 4 | belefér | igen |
| `n5-atarashii-tomodachi`, Az új barát | N5 | fejezetes, 2 fejezet | 184 (99 + 85) | 5 | fejezetenként belefér | igen, az új barát témája |
| `n4-densha-no-tegami`, Levél a vonaton | N4 | hétköznapi történet | 153 | 5 | belefér (130–220) | igen, a vonatos történet témája |
| `n4-toshokan-yoru`, A könyvtár este kilencig nyitva | N4 | fiktív hír | 100 | 4 | rövidebb | igen |
| `n4-yama-no-ue-no-mise`, Kis bolt a hegy tetején | N4 | fejezetes, 3 fejezet | 334 (102 + 128 + 104) | 6 | hosszabb, fejezetekre bontva olvasható | igen |

A két eltérő hosszú szöveg lektorált és kivonattal rögzített, ezért nem bővítjük és nem rövidítjük.

**A szüneteltetett öt szöveg** (`pilot-v178/`) nem számít bele, és nem nyúlunk hozzá. Az új szövegek nem ismétlik a
témáikat: költözés és szomszéd (`n4-anna-no-hikkoshi`), levél és e-mail (`n4-tegami-to-meeru`), elveszett táska a
rendőrőrsön (`n4-kouban-de`), nyári fesztivál (`n4-natsumatsuri`), Anna naplója (`n5-anna-no-nikki`). A 7–11
fájlsorszám az övék, az új szövegek a 12-től kapnak számot.

## 3. Mi hiányzik a célhoz

| Tartalomtípus | N5 | N4 | N3 | Kész | Új | Összesen |
|---|---|---|---|---|---|---|
| Hétköznapi történet, napló, párbeszéd | 1 + **2** | 1 + **2** | **2** | 2 | 6 | 8 |
| Kulturális és utazási szöveg | **1** | **1** | **2** | 0 | 4 | 4 |
| Fiktív hír | 1 | 1 | **1** | 2 | 1 | 3 |
| Fejezetes történet | 1 | 1 | **1** | 2 | 1 | 3 |
| **Összesen** | **6** | **6** | **6** | **6** | **12** | **18** |

A legnagyobb hiány az N3 és a kulturális szöveg: egyikből sincs egy sem. A kulturális szövegnek új műfaj kell
(„Ismertető”), mert a mostani hét egyike sem illik rá.

## 4. Mit kell az N3-hoz átalakítani

| Hely | Ma | Kell |
|---|---|---|
| `tools/reading-lib.mjs`, azonosító és szint | `n4-` vagy `n5-`, N5 vagy N4 | `n3-`, N3 |
| Szókincsszabály | a szó szintje a leckéé (1–24. N5, 25–48. N4), lecke nélküli szó csak szómagyarázattal vagy kivétellel | N3-nál a kártya JLPT-címkéje is elég; az új N5 és N4 szövegekhez lásd a D2 döntést |
| Kandzsiszabály | csak a szintig, más hiba | N3-nál a szint fölötti kandzsi állandó furiganával (D3) |
| Kiegészítő réteg | jelentés és hivatkozás csak leckéből | jelentés a kártyából, hivatkozás az N3 nyelvtanra (`grammar_n3.js`, 147 pont) is |
| `js/reading/text.js`, funkciószavak | 48 elem, az N5–N4 kifejezésekkel | az N3 kifejezések (によって, に対して, 一方で és társaik) felvétele |
| `js/reading/store.js`, `views.js`, `tools/build-reading.mjs` | a szűrő, az összesítés és a sorrend N5, N4 | N3 mindháromban |
| Tesztek | több helyen „hat szöveg” (egységteszt, böngészős, offline) | a darabszám nő, a hat régi szöveg kivonata változatlanul rögzítve marad |

## 5. Tartalmi backlog: a 12 új szöveg

Minden szöveg saját írás, nem átvétel. A mintarészleteid stílusát követik, de azok szövegét nem emelem át
változtatás nélkül: az N5-ös mintában a 私, 朝, 起, 勉強 és 公園, az N4-esben az 初 és a 緊張 a szint fölötti kandzsi, a
mostani szabály szerint kanával vagy más szóval kell írni őket.

„Szókincs”: hány kulcsszót próbáltam ki, és hányhoz van a szinten kártya. A hiányzókat a szöveg elkerüli, vagy
szómagyarázatot kapnak (a különböző tartalmi szavak legfeljebb 10%-a).

### N5 (80–130 szó, 3–4 kérdés)

Elkészült, lektorálatlan ([jegyzőkönyv](OLVASMANYOK-ATNEZES-N5.md)). Az alábbi a terv; ami menet közben változott, a jegyzőkönyvben van.

**12. `n5-watashi-no-ichinichi` · わたしの一日 · Egy napom** (történet, egyes szám első személyben)
- Egy japán gimnazista hétköznapja: korai busz, japán- és angolóra, délután a barátokkal a parkban, este lecke és egy
  apró öröm a nap végén.
- Nyelvtan: ～から～まで, ～で, ～と, ～てから (4–10. lecke). Szókincs: 30 / 32.
- Ne ismételje: Anna iskolai napja (5. lecke), Ken vasárnapja (6. lecke), az új barát egyetemi napja. Ezért más
  szereplő, és nem az osztály a középpont.

**13. `n5-nihon-no-konbini` · 日本のコンビニ · Japán konbinijei** (ismertető)
- Mindig nyitva van, sok kis dolgot el lehet intézni: étel, kávé, jegy, csomag. Egy rövid jelenet a pénztárnál.
- Nyelvtan: ～ています, ～ことができます, ～てもらいます (12–22. lecke). Szókincs: 27 / 33, magyarázatot kér az
  „あたためますか”.
- A tényállításokat (nyitvatartás, szolgáltatások) két független forrásból ellenőrizzük, a szöveg általánosan fogalmaz.

**14. `n5-shuumatsu-umi-e` · しゅうまつ、うみへ · Hétvégén a tengerhez** (történet, a hétvégi kirándulás témája)
- Két barát vonattal a tengerhez megy. Hideg a víz, fúj a szél, és mégis jó nap lesz belőle.
- Nyelvtan: ～ましょう, ～たあとで, ～るまえに, ～たり～たり (6–15. lecke). Szókincs: 30 / 33.
- Ne ismételje: hegymászás (1. kiegészítő lecke), kiotói nap (9. lecke), egri kirándulás (22. lecke), az Esős nap esernyője.

### N4 (130–220 szó, 4–5 kérdés)

Elkészült, lektorálatlan ([jegyzőkönyv](OLVASMANYOK-ATNEZES-N4.md)). Az alábbi a terv; ami menet közben változott, a jegyzőkönyvben van.

**15. `n4-hajimete-no-arubaito` · はじめてのアルバイト · Az első diákmunkám** (történet)
- Első nap egy étteremben: ideges, rossz asztalhoz viszi a rendelést, a vezető nyugodtan megmutatja, hogyan kell. A
  hét végén már egy új kollégának ő segít.
- Nyelvtan: ～てしまいます, ～てくれます, ～かた, ～ようになります (15–35. lecke). Szókincs: 21 / 32; a 店長, 注文 és
  失敗 kártya, de nem lecke szava (D2).
- Ne ismételje: munkára jelentkező bemutatkozás (16. lecke), egyeztetés a boltvezetővel (46. lecke).

**16. `n4-nihon-no-shokuji` · 日本の食事 · Étkezés Japánban** (ismertető, az étkezési kultúra témája)
- Mit mondanak evés előtt és után, mit fognak kézbe, mi illik a pálcikával és mi nem, és miért nem baj, ha hangos a
  tészta. A végén: más országban más az illem.
- Nyelvtan: ～てはいけません, ～のがマナーです, ～によって (17–33. lecke). Szókincs: 23 / 34.
- Cím: a 化 N3-as kandzsi, ezért nem 食文化. Ne ismételje a szukijaki-estet (33. lecke). Tényellenőrzés két forrásból.

**17. `n4-ryokou-no-shippai` · 旅行のしっぱい · Egy elrontott utazás** (történet)
- Rossz irányú vonat, lemerült telefon, egy ismeretlen kisváros. A kitérőből lesz az út legjobb emléke.
- Nyelvtan: ～はずです, ～のに, ～ば～, ～てしまいます (15–30. lecke). Szókincs: 19 / 32; a 旅行, 予約 és 失敗 kártya, de
  nem lecke szava (D2).
- Ne ismételje: vasárnapi baklövések (15. lecke), pocsék nap (37. lecke), a rendőrőrs (szüneteltetett szöveg).

### N3 (200–350 szó, 5–6 kérdés)

Elkészült, lektorálatlan ([jegyzőkönyv](OLVASMANYOK-ATNEZES-N3.md)). Az alábbi a terv; ami menet közben változott, a jegyzőkönyvben van.

**18. `n3-nihon-no-hatarakikata` · 日本の働き方 · Munkakultúra Japánban** (ismertető)
- A sokáig bent maradás szokása, mi változik (otthoni munka, szabadság), kinek jó és kinek nehéz. Egy kitalált cég a
  példa.
- Nyelvtan: ～につれて, ～一方で, ～わけではない. Szókincs: 25 / 31.

**19. `n3-sns-to-wakamono` · SNSと若者 · Közösségi média és fiatalok** (napló, négy rövid bejegyzés)
- Egy egyetemista egy hónapra törli az alkalmazásokat: mi hiányzik, mi nem, és mit tart meg belőle utána.
- Nyelvtan: ～からといって, ～ずにはいられない, ～かわりに. Szókincs: 20 / 30, a leggyengébb: SNS, 投稿, コメント kártya
  nélkül.
- Ne ismételje a próbavizsga „Nap, amikor nem csinálok semmit” szövegét (`n3-rs-002`).

**20. `n3-machi-no-mirai` · 地方の町の未来 · A vidéki városok jövője** (fiktív hír)
- Egy kitalált kisváros bezárt iskolájából műhely és kávézó lesz. Mit várnak tőle a helyiek és a beköltözők.
- Nyelvtan: ～をきっかけに, ～に対して, ～とともに. Szókincs: 26 / 31.
- Ne ismételje a pékség és a könyvtár hírét: itt nem a nyitvatartás a hír.

**21. `n3-kankouchi-no-henka` · 観光地の変化 · Amikor sok a turista** (ismertető)
- Több vendég, több bevétel, de zsúfolt buszok és szemét. Mit próbálnak a helyiek. Számadat és valódi város nélkül.
- Nyelvtan: ～ばかりでなく, ～にとって, ～によって. Szókincs: 28 / 30.

**22. `n3-ai-to-watashitachi` · AIと私たちの生活 · MI a mindennapokban** (párbeszéd)
- Két munkatárs vitája: az egyik mindent a géppel íratna meg, a másik attól tart, hogy elfelejt gondolkodni. Nincs
  győztes. Terméknév és évszám nélkül, hogy ne avuljon el.
- Nyelvtan: ～とは限らない, ～というより, ～おそれがある, ～べきだ. Szókincs: 24 / 30.

**23. `n3-chiisana-ketsudan` · 小さな決断 · Egy apró döntés** (fejezetes, 3 fejezet, fejezetenként kb. 115 szó)
- Egy férfi évek óta nem beszél a bátyjával. Egy nem fogadott hívás, egy régi bicikli a pincében, végül egy
  visszahívás. A döntés kicsi, a súlya nem.
- Nyelvtan: ～ようとしない, ～たまま, ～ような気がする. Szókincs: 27 / 31.

### Második kör, a 18 után

| Téma | Miért nem most |
|---|---|
| 私の家族 (N5) | a 母 (はは), 男, 女 kártyája hiányzik a szótárból (D5); a családot a 3. lecke szövege már bemutatja |
| 私の町 (N5) | a 3. és a 8. lecke szövege is erről szól; akkor jó, ha útbaigazítós jelenet lesz belőle |
| 日本での生活 (N4) | a szüneteltetett költözős szöveg és a kollégiumi élet (32. lecke) nagyon közel áll hozzá |
| スマートフォンと生活 (N4) | a 35. lecke szövege és az N3-as közösségi média témája is érinti |
| 東京での新しい生活 (N5–N3, 6 fejezet) | egy szövegnek ma egy szintje van. Javaslat: három összekapcsolt szöveg (N5: 1–2., N4: 3–4., N3: 5–6. fejezet) egy új sorozat mezővel, így a szint és a fedettség pontos marad |

## 6. Mit tartalmaz egy új szöveg

Az új szövegek forrása az `olvasmanyok-2/src/` mappában készül (a könyvtártól külön, jóváhagyás után onnan kerül a
`reading-src/`-be), és `@format 2` sorral jelzi az
új formátumot. A régi hat fájl betűre változatlan, rájuk a régi szabály érvényes. Ellenőrzés írás nélkül:
`node tools/build-reading.mjs --check olvasmanyok-2/src`, a szavak és a kártyák:
`node tools/reading-cards.mjs olvasmanyok-2/src`.

| Mező | Megjegyzés |
|---|---|
| Témakör | hétköznapok, munka és tanulás, utazás, étel és szokások, társadalom és technika; a régi hatnál külön táblából |
| Eredet | „Saját szöveg”; átvételnél a forrás és a licenc |
| Lektoráltság | az új szövegnél „Lektorálatlan” felirat a listában és az olvasóban; a régi hat anyanyelvi lektorral jóváhagyott |
| Válaszmagyarázat | kérdésenként egy-két mondat: miért jó a helyes válasz, a szöveg melyik része mondja ki |
| Olvasási idő | szószámból becsült, felfelé kerekített perc. A sebesség (kezdésnek N5 40, N4 50, N3 60 szó percenként) feltételezés, nem mérés |

**Amit a gép az új formátumnál külön ellenőriz** (`tools/reading-lib.mjs`, 2.0-s rész):

- a témakör, az eredet és a lektoráltság megvan; a hossz a szint sávjában (N5 80–130, N4 130–220 szó); 3–6 kérdés fejezetenként;
- **a ragozott alak a megadott szótári alaké:** a ragozómotor minden alakján és a meglévő szövegek 422 alakpárján próbálva;
  ami szabályból nem dönthető el (いって: 行く vagy 言う), azt a kézi átnézés és a `@card` sor dönti el;
- **minden szó kártyája kézzel hozzárendelve** (`@card みず = 水 | víz`): a leírt jelentésnek szó szerint a kártyán kell állnia;
- lecke nélküli szó csak akkor, ha N5-ös vagy N4-es kártyája van, és a kártya egyetlen szót takar (a そば nem elfogadott:
  tészta és „mellett”); N5-ös szövegben az N4-es címkéjű, lecke nélküli szó legfeljebb 10%;
- minden kérdésnek van magyarázata, és amit idéz, az szó szerint a megadott bekezdésben áll;
- a szóhoz írt pontosítás (`@sense … | …`) nem kezdődhet az „itt:” szóval, mert a szólap kiírja elé;
- a tulajdonnév külön sor (`@name`), nem számít bele a szómagyarázatok 10%-os keretébe.

**Az N3-as szövegek további szabályai** (az N5-ös és N4-es szövegekre nem vonatkoznak, azok JSON-ja betűre változatlan):

- a hossz 200–350 szó; legalább 12 különböző N3-as szókártya, és legalább két megjegyzés az N3 nyelvtanról (`grammar_n3.js`,
  `ref: szerkezet n3-valtozas 0 | ～につれて`), hogy a szöveg tényleg N3-as legyen;
- a szó kártyája N3-as címkéjű is lehet, lecke nélkül is, ha egyetlen szót takar (az げんしょう nem elfogadott: 減少 és 現象);
- **állandó furigana (D3):** a szint fölötti kandzsi és minden tulajdonnév olvasatát a build a szövegből gyűjti ki a JSON
  `ruby` listájába. Címben szint fölötti kandzsi nem állhat, mert ott nincs furigana. A lista megjelenítése a tanulói felület
  dolga, az külön döntés;
- **nyelvtani elem (`@phrase につれて = …`):** amit a LexiLearn nyelvtana szerkezetként tanít, és nincs szókártyája. Koppintva
  magyarázatot ad, de nem szókincs: a szómagyarázatok 10%-os keretébe és a fedettségbe nem számít (D4). Zárt lista (`PHRASES`),
  mindegyik mögött valódi nyelvtani pont áll, így szó nem kerülhet ki ezen az úton az ellenőrzés alól;
- az N2-es és N1-es kandzsik kun olvasata az adatban teljes szótári alak (減: へる), ezért ezeknél a szövegbeli folytatásnak is
  illenie kell: a 減[へ]らす jó, a 減[へ]く és a 短[みじ]かい hiba;
- több fejezetnél fejezetenként 2–6, összesen legalább 5 kérdés.

**Minőségi kapu, szövegenként jegyzőkönyvvel** (ahogy az N3 próbavizsgánál): nyelvtan és természetesség; minden szó
szintje és jelentése; a kana teljes átolvasása; a fordítás mondatonként; a kérdések megoldása a kulcs nélkül, és a
szöveg nélkül is (ha a szöveg nélkül kitalálható, a kérdés rossz); a helyes válasz ne a leghosszabb legyen (adagonként
legfeljebb a kérdések harmadánál); a magyarázatok; a szótári alakok.

## 7. Személyes szókincsfedettség

### Mi számít ismertnek

Az `isLearnedWord` (`js/goal/jlpt.js`) dönt, ahogy a Statisztikában: a szó akkor megtanult, ha a gyakorlásban ötször
egymás után helyes volt (vagy a régebbi szabállyal már megtanultként szerepel). A „Tudom”, a megnyitás, a Megjelölöm
és a Tanulás alatt állapot nem elég. Az esedékes ismétlés nem vesz el a megtanultságból. A számítás csak olvas: az
FSRS-t, a kártyát és a haladást nem írja.

### Mi kerül a nevezőbe

| Egység | A hat szövegben | Számolás |
|---|---|---|
| Tartalmi szó kártyával | 447 | igen, a kártya állapota szerint |
| Szómagyarázatos szó, megfelelő kártya nélkül | 17 | igen, mindig ismeretlen |
| Partikula, kopula, toldalék (は, です, から) | 413 | nem (D4) |
| Szám és számláló (九時, 二人) | 21 | nem, nincs kártyája |
| Tulajdonnév | 50 | nem, a jelentését a szöveg megadja |

A partikulák a szövegek 42–47%-át adják, és nincs kártyájuk. Ha ismertnek vennénk őket, egy szót sem tudó kezdő is 40%
fölött indulna; ha ismeretlennek, a legjobb tanuló sem érné el a 60%-ot. Egyik sem mondana igazat, ezért maradnak ki.
A szám mellett ezt ki is írjuk: „tartalmi szavak alapján”.

### Próbaszámítás

Mintatanulók, akik az adott leckéig minden szót megtanultak. Előbb a szövegfedettség, utána az egyedi szókincs:

| Szöveg | 6. leckéig | 12. | 24. | 48. | Elérhető legtöbb |
|---|---|---|---|---|---|
| Esős nap | 50 / 54 | 70 / 75 | 97 / 96 | 97 / 96 | 100% |
| Új pékség | 80 / 70 | 88 / 83 | 97 / 95 | 97 / 95 | 100% |
| Az új barát | 73 / 65 | 89 / 83 | 95 / 92 | 95 / 92 | 96% |
| Levél a vonaton | 54 / 49 | 77 / 70 | 90 / 86 | 92 / 90 | 96% |
| A könyvtár | 47 / 43 | 71 / 71 | 95 / 96 | 95 / 96 | 95% |
| Kis bolt a hegy tetején | 52 / 40 | 73 / 68 | 92 / 91 | 94 / 94 | 95% |

**Ezek példák, nem garanciák** (a jóváhagyás kikötése): csak arra igazak, aki pontosan a leckék sorrendjében halad, és
mindent megtanult. Aki témák szerint vagy vegyesen tanul, ugyanannyi szóval egészen más számot kaphat, ezért az app sem
ígérhet egy lecke alapján százalékot. A tesztek a mintatanulók mellett más állapotokat is végigpróbálnak (lásd lent). A
százalékot lefelé kerekítjük, hogy a 100% tényleg mindent jelentsen.

### Szó és kártya összekötése

- A kártya azonosítója a kanából jön (`ja_たべる`), és az app egy kanához egyetlen kártyát tart. A build a szóhoz a
  **kártya azonosítóját** írja be, és hibát ad, ha nincs ilyen kártya; az olvasóban nincs találgatás.
- **Szómagyarázatos szó:** alapból nem kap kártyát. Kivétel csak kézzel megadva, ahol a kártya ugyanazt jelenti
  (なくなる: a kártyán a 亡くなる, meghal is szerepel). Négy szónál a kana létező, de más szóra mutatna: いま (nappali), ひ
  (tűz), いつか (ötödike), おく (letesz). **Az új szövegeknél ezt a build kikényszeríti:** ha egy szómagyarázatos szó
  kanáján kártya áll, a forrásban dönteni kell: ugyanaz a szó (`@card`, számít) vagy másik (`@other`, nem számít).
- **Az azonosító a kanából számolódik,** nem a tárolt kártya `id` mezőjéből: a kézzel felvett szó (`jp_man_みず`) később
  szótári szó lehet, és megtartja a régi azonosítóját.
- **Egy kártyán több szó:** 43 lecke-kanának több tanított jelentése van (はし: híd és pálcika), 12 kártya két külön szót
  egyesít (いか: 以下 és 烏賊). Ezeknél az ismertség a kártyáé, nem a jelentésé: aki a はし kártyát megtanulta, annál mindkettő
  ismertnek számít. Ezt a kártyák szétválasztása nélkül nem lehet pontosítani.
- **Főnév és する-ige egy kártyán:** 勉強, 食事, 準備, 説明 a する-ige kártyájához tartozik, ahogy a meglévő szövegekben is.
- **Kandzsi és kana:** ugyanaz a kártya. A Kandzsi terület haladása nem számít bele, az más tudás.
- **Hiányzó vagy törölt kártya:** ismeretlen.

### Mit bizonyítanak a tesztek

| Próba | Hol |
|---|---|
| Kézzel kiszámolt fedettség egy próbaszövegen, hatféle szókinccsel; a hat megjelent szöveg fenti táblázata | `tests/reading-cards.test.js` |
| Mind a 4254 kártya azonosítója egyezik az appéval, és nincs két szó azonos azonosítóval | `tests/reading-coverage-app.test.js` |
| 16 tanulói állapot: új tanuló, „Tudom”, megjelölt, négy találat, öt találat, régi szabály, elrontott, esedékes, felfüggesztett, törölt kártya, csak a kandzsi megtanulva, csak a más szó kártyája megtanulva és társaik | ugyanott |
| Leckék, témakör és szint szerint tanuló, valamint húsz véletlen szókincs, független számlálással összevetve | ugyanott |
| Szavanként tanulva egyik mutató sem csökken, és minden új szó pontosan az előfordulásaival növel | ugyanott |
| A számítás semmit nem ír: a kártyák, az ismétlési beosztás, a haladás és a tároló betűre változatlan | ugyanott |
| Az új formátum minden szabálya jelez, ha egy hibát ültetünk a szövegbe (36 beültetett hiba); külön az N3-as szabályok (szint, szókincs, állandó furigana, nyelvtani elemek) | `tests/reading-format2.test.js` |
| A 12 új szöveg: rögzített tartalom, szókártyák, fedettség külön összeadással, kérdések és magyarázatok, megjelenítés az appban | `tests/reading-n5-new.test.js`, `tests/reading-n4-new.test.js`, `tests/reading-n3-new.test.js` |
| Az összesített audit táblái (tartalom, fedettség, válaszhossz) a forrásból újraszámolva | `tests/reading-audit.test.js` |

### Megjelenítés és számítás

- **Négy külön rész,** ahogy kérted: szövegfeldolgozás (a build, japán), szókincstérkép (a kártyákból), számítás (nyelvtől
  független: szóazonosítók darabszámmal és a megtanultak halmaza), megjelenítés. A spanyolhoz a harmadik változtatás
  nélkül használható.
- **A könyvtár** a százalékhoz nem tölti be a szövegeket: az indexbe szövegenként a szavak és a darabszámuk kerül. Ez a
  mostani hatnál összesen 3,9 KB.
- **Frissülés:** a könyvtár és az olvasó megnyitásakor újraszámoljuk, tartósan nem tároljuk. Így nem avulhat el, és nem
  szinkronizál. Ha a mérés lassúnak mutatja, a memóriában tároljuk az első szóváltozásig.
- **Az olvasóban** kapcsolható jelölés, alapból kikapcsolva, csak az ismeretlen szavakon (az ismertek jelölése teleszínezné a
  szöveget). A koppintás továbbra is a szólapot nyitja, az ismeretlen szó felvétele a meglévő Megjelölöm gomb.
- **A százalék mellett** egy mondat: a szókincsfedettség nem szövegértés, a nyelvtan és a mondatszerkezet is számít. Akinek még
  nincs megtanult szava, az százalék helyett egy rövid magyarázatot lát.

## 8. Döntések

Mind az öt ajánlás jóváhagyva 2026-12-23-án, ezekkel a pontosításokkal:

- **D2:** ezeket a szavakat a fedettség ugyanúgy kezeli, mint a többit.
- **D3:** az N3-on nem korlátozzuk mesterségesen a természetes írásmódot, a nehezebb kandzsi állandó furiganát kap; az N5 és
  az N4 szabálya marad.
- **D4:** a fő mutató a tartalmi szóelőfordulások ismertségi aránya, a kiegészítő az egyedi ismert szavaké.
- **D5:** külön szótárbővítési lista készül ([SZOTARBOVITES.md](SZOTARBOVITES.md)); szöveghez nem kerül be új, ellenőrizetlen
  kártya.
- A hat lektorált szöveg, a korábbi haladás, a szüneteltetett anyagok és az FSRS működése változatlan marad.

| # | Kérdés | Ajánlás |
|---|---|---|
| D1 | Melyik 12 szöveg készüljön? | az 5. pont listája; a maradék négy téma és a tokiói történet a 18 után |
| D2 | Használhat-e az új N5 és N4 szöveg olyan N5-ös vagy N4-es címkéjű szót, amelynek van kártyája, de egyik lecke sem tanítja? 201 ilyen van (水, お茶, 散歩, 旅行, 予約, 注文). | igen, szómagyarázat nélkül; a meglévő hat szövegre a régi szabály marad |
| D3 | Lehet-e az N3-as szövegben szint fölötti kandzsi? Az 影響, 減る, 比べる, 禁止 kanával írva nehezebben olvasható. | igen, ha a szó legfeljebb N3-as, és a kandzsi fölött mindig ott a furigana, ahogy a próbavizsga szövegeiben; N5 és N4 változatlan |
| D4 | Beleszámítsanak-e a partikulák a fő százalékba? | ne, csak a tartalmi szavak |
| D5 | Bekerüljön-e a szótárba néhány hiányzó alapszó? 323 alapszót próbáltam ki. Nincs kártyája: 母, お金, お客さん, 男, 女, 毎週, 毎月, 毎年. Más szó foglalja a kanáját: 今, 日. | külön, kis commitban, később; a szókincs számait és a teszteket is érinti, a 12 szövegnek nem feltétele |

## 9. Fázisok és kapuk

| Fázis | Tartalom | Kész, ha |
|---|---|---|
| 0. | audit | ez a dokumentum (1–4. pont) |
| 1. | tartalmi terv | az 5. pont és a döntések jóváhagyva |
| 2. | 12 új szöveg, három adagban: az ellenőrző és a három N5 (kész); három N4 (kész); hat N3 az ellenőrző N3-as szabályaival (kész) | minden szöveg átmegy a gépi és a kézi kapun, jegyzőkönyvvel, adagonként külön commit |
| 3. | szó és kártya összekötése a buildben (kész: az eszköz és a tesztjei a 2. fázissal, a szólista az indexben az integrációval) | minden számolandó szó kártyához kötött vagy kimondottan ismeretlen; mutációs tesztek |
| 4. | fedettségszámítás (kész: `js/reading/coverage.js`) | kézzel kiszámolt mintatanulók eredménye egyezik; az FSRS és a haladás a számítás előtt és után betűre azonos |
| 5. | könyvtár és olvasó: idő, százalék, jelölés, N3 (kész; témakör szerinti szűrő nem készült, a szintcsoportok mellett nem kell) | mobilon és asztalon, sötét és világos témában ellenőrizve |
| 6. | teljes regresszió | egységteszt, böngészős, offline és biztonsági próba zöld, a CI is |

A 2. fázis szövegei előbb a megjelent hattól külön készültek, az 5. fázissal kerültek a könyvtárba (az N4-es és N3-as kilenc előbb, a három N5-ös a jóváhagyásuk után). Állandó tesztek a régi részekre: a hat szöveg és a kérdéseik kivonata változatlan; a mentett olvasási
haladás megmarad; a leckék olvasórésze és a `js/srs/` fájljai nem változnak.

A spanyol az Olvasmányok 2.0 lezárása után következik.
