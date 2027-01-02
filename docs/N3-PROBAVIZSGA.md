# N3 próbavizsga: specifikáció és adat-audit (V1)

Állapot: 2027-01-02. A felmérés a fejlesztői ág `c3571f3` állapotán készült (2026-12-23). A terv elfogadva, a 10. fejezet hibái
kijavítva. A V2 első teljes kérdéssora (102 kérdés) kész: 35 szókincs-, 23 nyelvtani, 16 olvasási és 28 hallásfeladat, gépi
ellenőrzővel és átnézési jegyzőkönyvekkel, lektorálatlanul, ideiglenes nehézséggel. A hallásfeladatoknak átirata van, hanganyaga még
nincs. A V3 (LL-036) hang nélküli része 2027-01-02-án elkészült a fejlesztői ágon, a tanulók elől rejtve: mi van meg és mi hiányzik, a 7.
fejezet elején. A konkrét hangok kiválasztása hangminták meghallgatása után következik. A V4 (LL-037), vagyis a három terület, a felkészültségi
becslés, a korábbi kitöltések és a tömör tárolás ugyanaznap elkészült: 8. fejezet. Teljes, hanggal írt vizsga hanganyag híján egyelőre nem
lehetséges, ezért siker és becslés a hang elkészültéig senkinél nem jelenik meg.

A darabszámok a repó adataiból mért értékek. A mintakérdéseket egy próbagenerátor állította össze (nem került a repóba), és
kézzel, egyenként értékeltük őket. Anyanyelvi lektor nem látta sem a mintát, sem az értékelést.

## Röviden

1. **Milyen N3-as tartalom van?** Szó (2181), hozzá példamondat (2173) és nyelvtani szerkezet (147) elég, mind magyar
   jelentéssel. N3-as olvasmány, párbeszéd, szinonimaadat és kép nincs.
2. **Mely kérdéstípusokhoz van használható adat?** A vizsga 17 feladattípusából öthöz van nyersanyag, egyhez jelöltlista,
   tizenegyhez semmi. Átnézés nélkül betehető kérdés egyikhez sincs.
3. **Mit kell újonnan elkészíteni?** Egy teljes vizsgához 102 átnézett kérdést, benne 9 szöveget és 28 hallásfeladatot.
   Változatos összeállításhoz ennek legalább a háromszorosa kell.
4. **Hogyan használható a mostani motor?** A vizsga kerete megmarad: külön mért részek, szünet, óra, mentés, folytatás,
   eredmény, statisztika. A kérdéseket viszont az N3-nál nem futás közben gyártja, hanem ellenőrzött kérdésbankból válogatja.
5. **Milyen tesztek kellenek?** Szakaszonként a 9. fejezetben. A legfontosabb mérce: az N5 és az N4 rögzített véletlennel
   pontosan ugyanazt a kérdéssort adja, mint ma, és amíg az N3 rejtett, egyetlen meglévő tesztet sem kell átírni.

## 1. A vizsga szerkezete

| Rész | Idő | Feladattípus | Kérdés |
|---|---|---|---|
| 1. Szókincs (文字・語彙) | 30 perc | 5 | 35 |
| 2. Nyelvtan és olvasás (文法・読解) | 70 perc | 7 | 39 |
| 3. Hallás (聴解) | 40 perc | 5 | 28 |
| **Összesen** | **140 perc** | **17** | **102** |

Az értékelés három területe **nem azonos** a három résszel: a nyelvtan a 2. részben van, de az első területhez számít.

| Terület | Mi tartozik bele | Kérdés | Hivatalos skála |
|---|---|---|---|
| Nyelvi ismeretek (言語知識) | az 1. rész és a 2. rész nyelvtana | 58 | 0–60, legalább 19 |
| Olvasás (読解) | a 2. rész olvasása | 16 | 0–60, legalább 19 |
| Hallás (聴解) | a 3. rész | 28 | 0–60, legalább 19 |

A sikeres vizsgához összesen legalább 95 pont kell a 180-ból. A hivatalos pontszám skálázott: nem a jó válaszok aránya.

**Mennyire biztosak ezek a számok?**

- **Hivatalos forrásból való** (12. fejezet): a három idő, a három terület, a ponthatárok, a skálázás, és mind a 17 típus
  darabszáma: szókincs 8, 6, 11, 5, 5; nyelvtan 13, 5, 5; olvasás 4, 6, 4, 2; hallás 6, 6, 3, 4, 9. A hivatalos útmutató
  szerint ezek hozzávetőleges számok, vizsgánként eltérhetnek. Hivatalos a szövegek hossza is (5. fejezet), és az, hogy a
  発話表現-hoz kép tartozik, a 概要理解-nál a füzetben semmi nincs nyomtatva, a 即時応答 válaszai pedig csak elhangzanak.
- **A hallás válaszszáma 2026-12-28 óta hivatalos forrásból való** (a 2018-as mintafüzet, 12. fejezet): 13–15. típus 4, 16–17. típus 3
  válasz. A füzet szerint a 13.-nál a kérdés a szöveg előtt hangzik el, a 14.-nél a kérdés után idő van a leírt válaszok elolvasására, a
  15.-nél nincs előzetes kérdés, a 16.-hoz kép tartozik, a 15. és a 17. a füzetben semmit nem nyomtat. A hanganyag szövegkönyve
  (2027-01-01 óta ellenőrizve) ugyanezt mutatja, és a 13–14. típusnál a kérdés a beszéd után is elhangzik.
- **Hivatalosan még nincs megerősítve,** hogy a hanganyag egyszer szól: sem a mintafüzet, sem a szövegkönyv nem mondja ki. Nem hivatalos források egybehangzóan így írják.
- **Nem ellenőrizhető:** hivatalos N3-as szó-, kandzsi- és nyelvtanlista 2010 óta nincs. Az „N3-as” ezért nálunk mindenhol
  közelítés: a repó szintjelölése, amely nem hivatalos listákon alapul.

A számok a vizsgatervben egy helyen állnak, így egy későbbi eltérés egy sor átírása.

A korábbi felsorolásból két hallástípus kimaradt, a teljes szerkezethez ezek is kellenek: 概要理解 és 発話表現.

## 2. Milyen N3-as tartalom van a repóban

| Adat | Fájl | Összes | N3-as | Mire jó | Ami hiányzik belőle |
|---|---|---|---|---|---|
| Szavak | `jlpt_n3_words.js`, `japanese_words.js` | 2539 | 2181 | célszó, jelentés, kandzsis írásmód (1886 szónál) | szinonima, tipikus szókapcsolat |
| Példamondatok | `japanese_sentences.js`, `…2.js`, `…3.js` | 5550 | 2173, 2149 szóhoz | kandzsi olvasása, írásmód, hiányos mondat | hosszabb mondat: ezek 9–25 jelesek, medián 15 |
| Kandzsik | `kanji_data.js` | 1715 | 371 (N5–N3 együtt 618) | szintellenőrzés, on- és kun-olvasatok | – |
| Szómagyarázatok | `word_notes.js` | 4018 | 2181 | az indoklások alapja | – |
| N3 nyelvtan | `grammar_n3.js` | 147 szerkezet | 147 | 294 példa magyar fordítással | rossz válaszok, hosszabb mondatok |
| Nyelvtani minták | `mondat/patterns.json` | 283 | 53 | kiegészítő példák | rossz válaszok |
| Mondat-Mester | `mondat/sentences.json` | 627 | 102 | darabolt mondatok | csak 30 áll legalább hat darabból, és ezek a ★ feladathoz túl egyszerűek |
| Hallás és kiejtés | `mondat/listening.json` | 1065 | 208 | egy mondat, magyar jelentéssel | párbeszéd, beszélők, helyzet |
| Olvasmányok | `reading/`, `course/` | 6 + 56 | 0 | a megjelenítés és az adatforma | N3-as szöveg |
| Képek | – | 0 | 0 | – | minden |

Két korlát, ami a táblázatból nem látszik:

- **A kandzsival írt N3-as szavak közel felénél az írásmódban N3 fölötti kandzsi is van.** Az 1886 szóból 926 áll csak N5–N3
  kandzsikból (39-nek több írásmódja van, ezek nincsenek benne). A kandzsis feladatokhoz ez a 926 az alap, és közülük 889
  szerepel a saját mondatában is kandzsival.
- **A példamondatok egy szó megtanulásához készültek, nem vizsgához.** Rövidek, és az N3-as szó körül többnyire egyszerűbbek az
  N3-nál. Kandzsiolvasáshoz ez elég, a hiányzó szóhoz és a nyelvtanhoz sokszor nem.

## 3. Lefedettség feladattípusonként

A minta három száma: **használható** / **javítható** (egy-két rossz válasz cserélendő) / **nem használható** (több jó válasz van,
mindhárom rossz válasz elsőre kizárható, vagy a kérdés össze sem áll). A várható darabszám a minta aránya a teljes
jelöltkészletre vetítve, tehát csak nagyságrend.

| # | Feladattípus | Kell | Nyersanyag a repóban | Kézi minta | Ami ebből várható |
|---|---|---|---|---|---|
| 1 | 漢字読み: kandzsi olvasása | 8 | 889 szó a mondatával | on 37/3/0, kun 9/8/8 | kb. 250 on- és 40 kun-olvasatú kérdés |
| 2 | 表記: kana írása kandzsival | 6 | ugyanaz | on 13/19/8, kun 4/8/13 | kb. 120 on- és 15 kun-olvasatú kérdés |
| 3 | 文脈規定: a hiányzó szó | 11 | 1810 szó a mondatával | 10/24/16 | a mondat jó, a rossz válaszok többsége kézzel |
| 4 | 言い換え類義: rokon értelmű kifejezés | 5 | csak jelöltlista: 517 szópár | 6/11/23 | kb. 75 szópár, a mondatok kézzel |
| 5 | 用法: szóhasználat | 5 | nincs | – | minden kérdés új |
| 6 | 文法形式の判断: nyelvtani alak | 13 | 280 példa, 147 szerkezet | 0/12/28 | a mondat 40-ből 39-szer jó, a rossz válaszok kézzel |
| 7 | 文の組み立て: a ★ helye | 5 | 83 példa | 17/4/9 | kb. 45 kérdés |
| 8 | 文章の文法: szöveg hiányokkal | 5 (1 szöveg) | nincs | – | minden szöveg új |
| 9 | 短文: rövid szövegek | 4 (4 szöveg) | nincs | – | minden szöveg új |
| 10 | 中文: közepes szövegek | 6 (2 szöveg) | nincs | – | minden szöveg új |
| 11 | 長文: hosszú szöveg | 4 (1 szöveg) | nincs | – | minden szöveg új |
| 12 | 情報検索: tájékoztató, táblázat | 2 (1 szöveg) | nincs | – | minden szöveg új |
| 13 | 課題理解: mi a teendő? | 6 | nincs | – | minden párbeszéd új |
| 14 | ポイント理解: a lényeges részlet | 6 | nincs | – | minden párbeszéd új |
| 15 | 概要理解: miről szól? | 3 | nincs | – | minden hanganyag új |
| 16 | 発話表現: mit mondasz? | 4 | nincs | – | minden helyzet új |
| 17 | 即時応答: gyors válasz | 9 | nincs | – | minden mondat új |

## 4. Miért nem elég a gépi összeállítás

Az N5 és az N4 próbavizsga futás közben gyártja a kérdéseit a leckékből. Az N3 öt feladattípusánál, ahol van nyersanyag, ugyanez
technikailag menne, de a minta szerint sok kérdés hibás vagy túl könnyű lenne:

- **Több jó válasz.** 毎朝（　　）を食べています: a ヨーグルト mellett a ゆで卵 is helyes. 落とし物を（　　）に届けました: a 警察署
  mellett a 市役所 is. Az 50 ilyen mintából 16 emiatt nem használható.
- **Elsőre kizárható rossz olvasat.** A 国会 olvasatai között a „こっがい” ilyen: kínai eredetű szóban nem fordul elő.
- **A rossz válasz be sem köthető a mondatba.** 最近少し太り（　　）です: ide csak a 気味 illik, a másik három (きり, たって,
  を通して) alakilag sem, így a kérdés nem méri a szerkezet ismeretét. A 40 nyelvtani mintából 24 ilyen.
- **Több jó sorrend.** 子供のころは、よくこの川で泳いだものだ: a この川でよく is helyes.
- **Két mondat egy feladatban.** 明日は来られない。つまり、会議には出ないということだ: a ★ feladat egyetlen mondatot kér.

Ezért a generátor csak jelöltlistát ad. A bankba kizárólag egyenként átnézett kérdés kerül.

## 5. Mit kell újonnan elkészíteni

| Adag | Tartalom | Egy vizsga | Három vizsga |
|---|---|---|---|
| A. Szókincs | 1–5. típus | 35 kérdés | 105 |
| B. Nyelvtan | 6–8. típus, 1 szöveg öt hiánnyal | 23 kérdés | 69 (3 szöveg) |
| C. Olvasás | 9–12. típus, 8 szöveg | 16 kérdés | 48 (24 szöveg) |
| D. Hallás | 13–17. típus, 28 hanganyag | 28 kérdés | 84 |
| **Összesen** | | **102** | **306 (27 szöveg, 84 hanganyag)** |

**Kész** (`n3/bank.json`): az A adag első sora, 35 kérdés (átnézve: [N3-ATNEZES-A.md](N3-ATNEZES-A.md)), a B adag első sora, 23
kérdés (átnézve: [N3-ATNEZES-B.md](N3-ATNEZES-B.md)), a C adag első sora, 16 kérdés nyolc szöveggel (átnézve:
[N3-ATNEZES-C.md](N3-ATNEZES-C.md)), és a D adag első sora, 28 hallásfeladat átirattal (átnézve:
[N3-ATNEZES-D.md](N3-ATNEZES-D.md)). Ezzel egy teljes vizsga kérdéssora megvan.

Egy kérdéssorral a vizsga már kipróbálható, de minden kitöltés ugyanazokból a kérdésekből áll, csak más sorrendű válaszokkal.
Véletlen összeállítás a második és a harmadik sorral lesz: három sornál két kitöltés átlagosan a kérdések harmadában egyezik.

### Előírás feladattípusonként

| # | A feladat | Válasz | Anyag | Szabály a rossz válaszokra |
|---|---|---|---|---|
| 1 | mondat, az aláhúzott kandzsis szó olvasata | 4 | 15–35 jel | lehetséges hangalak: hossz, zönge, っ vagy másik olvasat; igénél és melléknévnél más, azonos végződésű szó olvasata; a szó elfogadott másik olvasata tilos |
| 2 | mondat, az aláhúzott kanás szó írásmódja | 4 | 15–35 jel | hasonló alakú vagy azonos olvasatú kandzsi (N3 fölötti is lehet); a mondatba illő valódi szó tilos |
| 3 | mondat egy hiánnyal | 4 | 20–40 jel | azonos szófaj és szint; behelyettesítve egyik sem lehet jó |
| 4 | mondat, az aláhúzott kifejezés legközelebbi jelentése | 4 | 15–35 jel | behelyettesítve más értelmű mondatot adnak |
| 5 | egy szó, négy teljes mondat | 4 | 20–40 jel mondatonként | mindhárom rossz mondat a szó egy tipikus félreértése, nem értelmetlenség |
| 6 | mondat vagy rövid párbeszéd egy hiánnyal | 4 | 20–50 jel | azonos kapcsolódású alakok: a jelentés dönt, nem az, hogy be sem köthető |
| 7 | mondat négy üres hellyel, a ★ helyére (nálunk mindig a harmadik) melyik kerül | 4 | 25–50 jel, egy mondat | egyetlen helyes sorrend: mind a 24-et végig kell nézni |
| 8 | egy szöveg öt számozott hiánnyal | 4 hiányonként | 300–400 jel, kitöltve | a szövegösszefüggés döntse el: kötőszó, utalás, mondatvég |
| 9 | egy szöveg, egy kérdés | 4 | 150–200 jel | a szövegből cáfolható |
| 10 | egy szöveg, három kérdés | 4 | kb. 350 jel (nálunk 300–400) | ok, utalás és mondanivaló is legyen köztük |
| 11 | egy szöveg, négy kérdés | 4 | kb. 550 jel (nálunk 500–600) | mint a 10. |
| 12 | hirdetés, menetrend vagy táblázat, két kérdés | 4 | kb. 600 jel (nálunk 550–650) | két feltételt kell egyszerre teljesíteni |
| 13 | helyzet, kérdés, párbeszéd, újra a kérdés | 4, leírva | 6–10 megszólalás, 200–360 jel | mind elhangzik, de csak egy a teendő |
| 14 | kérdés, idő a válaszok elolvasására, párbeszéd, újra a kérdés | 4, leírva | 6–10 megszólalás, 220–360 jel | mind elhangzik vagy következtethető |
| 15 | hanganyag, utána a kérdés és a válaszok is csak hangban | 4, csak hang | 5–8 mondat, 180–260 jel | a témára kérdez, nem részletre |
| 16 | helyzet egy-két mondatban (a vizsgán képpel is): mit mondasz? | 3, csak hang | 15–60 jel | a szerep vagy az udvariasság hibás |
| 17 | egy megszólalás, rá a válasz | 3, csak hang | 8–40 jel | hasonló hangzású vagy félreértett válasz |

A 9–12. sor hosszai hivatalosak (1. fejezet). A 13–15. soré a 2018-as szövegkönyvben mért hosszakhoz igazodik (N3-ATNEZES-D.md), a többi saját célérték.

### Mitől N3-as egy kérdés

- **Célszó, célszerkezet:** a repó N3-as szava vagy a `grammar_n3.js` egyik szerkezete. Típusonként legfeljebb minden ötödik
  kérdés célja lehet N4-es.
- **A mondat többi szava:** N5–N3. Ami fölötte van, azt cserélni kell; ha a szöveghez kell, furigana és jegyzet jár hozzá.
- **Kandzsi:** furigana nélkül csak N5–N3-as (618 kandzsi). Fölötte mindig van furigana.
- **Nehézség:** a mondatok és a szövegek hosszabbak és összetettebbek a mostani példamondatoknál. Mércének a nyilvános hivatalos
  mintafeladatok jók, összehasonlításra.
- **Saját szöveg:** hivatalos vagy könyvből vett kérdést és szöveget nem másolunk, átírva sem.

### Minőségi kapu (lektorálás nélkül)

A lektorálás nem feltétele a fejlesztésnek, ezért minden kérdésnek öt lépésen kell átmennie, és a bankban `lektoralatlan`
jelzéssel áll:

1. gépi ellenőrzés: adatforma, szint, ismétlődés (6. fejezet);
2. újramegoldás kulcs nélkül, külön menetben: ha az eredmény eltér a kulcstól, a kérdés visszamegy. A feladatlapot, kevert
   válaszokkal, a `node tools/check-n3.mjs --feladatlap` írja ki;
3. behelyettesítés: minden rossz választ be kell írni a mondatba, és meg kell nevezni, mitől rossz (`whyNot`);
4. a magyar indoklás megírása: ha egy mondatban nem indokolható, a kérdés nem elég jó;
5. az egész sor átolvasása egyben: ne árulja el egyik kérdés a másikat.

A célszavakat és a célszerkezeteket a repón kívül egy második, független jegyzék is N3-asnak jelölje, az olvasatokat és az
írásmódokat pedig szótár (JMdict) igazolja. A mondat ne legyen az app saját példája vagy annak mása, különben emlékezetből is
megoldható. Adagonként jegyzőkönyv készül; az ujjlenyomat a kérdés látható szövegéhez köti a sorait, így egy
később módosított kérdés új átnézés nélkül nem marad a bankban (teszt őrzi).

Ez csökkenti a hibákat, de nem helyettesít anyanyelvi lektort. Javaslat: a lobbiban egy mondat ezt ki is mondja (11. fejezet).

## 6. A kérdésbank formátuma

Egy fájl, `n3/bank.json`, a `mondat/patterns.json` mintájára: egy kérdés egy sor. Az app a V3-ban tölti majd be, az első
megnyitáskor, a címében kivonattal (`?v=`), amelyet akkor teszt ellenőriz; utána offline is megvan.

```json
{
  "items": [
    { "id": "n3-kr-005", "type": "kanji_read", "jp": "駅で{偶然}、高校のときの友だちに会った。", "a": "ぐうぜん",
      "wrong": ["ぐうせん", "ごうぜん", "ごうせん"], "hu": "Az állomáson véletlenül összefutottam egy gimnáziumi barátommal.",
      "why": "偶然 (ぐうぜん): véletlenül. …", "whyNot": ["…", "…", "…"], "src": "ぐうぜん", "level": "N3",
      "status": "lektoralatlan" },
    { "id": "n3-us-001", "type": "usage", "jp": "冷める", "a": "料理が冷めないうちに、みんなで食べましょう。",
      "wrong": ["…", "…", "…"], "hu": "Együnk, amíg ki nem hűl az étel.", "why": "…", "whyNot": ["…", "…", "…"],
      "src": "さめる", "level": "N3", "status": "lektoralatlan" },
    { "id": "n3-go-004", "type": "grammar_order", "jp": "図書館へ ＿＿ ＿＿ ★ ＿＿ を買ってきてくれない？", "a": "ついでに",
      "wrong": ["本を", "返しに行く", "切手"], "order": ["本を", "返しに行く", "ついでに", "切手"], "hu": "…", "why": "…",
      "whyNot": ["…", "…", "…"], "src": "ido:～ついでに", "level": "N3", "status": "lektoralatlan" },
    { "id": "n3-gt-001-1", "type": "grammar_text", "text": "n3-gt-001", "a": "ところが", "wrong": ["…", "…", "…"],
      "why": "…", "whyNot": ["…", "…", "…"], "src": "kotoszo:ところが", "level": "N3", "status": "lektoralatlan" },
    { "id": "n3-rl-001-1", "type": "read_long", "text": "n3-rl-001", "q": "「答えられなかった」とあるが、なぜか。", "hu": "…",
      "a": "理由を知らないで、教えられたとおりにしていたから", "wrong": ["…", "…", "…"], "why": "…", "whyNot": ["…", "…", "…"],
      "focus": "reason", "from": [8, 9], "level": "N3", "status": "lektoralatlan" },
    { "id": "n3-lt-001-1", "type": "listen_task", "audio": "n3-lt-001", "q": "男の人は、このあとまず何をしますか。", "hu": "…",
      "a": "車へカーテンを取りに行く", "wrong": ["…", "…", "…"], "why": "…", "whyNot": ["…", "…", "…"], "from": [7, 8],
      "level": "N3", "status": "lektoralatlan" },
    { "id": "n3-lr-001-1", "type": "listen_reply", "audio": "n3-lr-001", "q": "どの返事が一番いいですか。", "hu": "…", "voice": "f",
      "a": "いいよ。何をすればいい？", "wrong": ["…", "…"], "why": "…", "whyNot": ["…", "…"], "level": "N3", "status": "lektoralatlan" }
  ],
  "texts": [
    { "id": "n3-ri-001", "title": "…", "titleHu": "…", "text": [{ "jp": "…", "hu": "…", "par": true },
      { "rows": [["教室", "日時"], ["…", "…"], ["…", "…"]], "huRows": [["Foglalkozás", "Időpont"], ["…", "…"], ["…", "…"]] }], "words": [] }
  ],
  "audio": [
    { "id": "n3-lt-001", "scene": "新しい部屋で、…", "sceneHu": "…", "lines": [{ "who": "f", "jp": "…", "hu": "…" }, { "who": "m", "jp": "…", "hu": "…" }] },
    { "id": "n3-lr-001", "lines": [{ "who": "m", "jp": "悪いけど、ちょっと手を貸してくれない？", "hu": "…" }] }
  ]
}
```

- **`id`**: végleges és soha nem kap új jelentést, mert a kitöltések ezt tárolják. A kivett kérdés azonosítója sem használható újra.
  A szókincs betűjelei: `kr` olvasat, `or` írásmód, `ct` hiányzó szó, `pa` rokon jelentés, `us` szóhasználat. A nyelvtané: `gf`
  hiányzó alak, `go` mondat-összeállítás, `gt` szöveg hiányokkal; ennél az utolsó szám a hiány sorszáma (`n3-gt-001-3`).
  Az olvasásé: `rs` rövid, `rm` közepes, `rl` hosszú szöveg, `ri` tájékoztató; az utolsó szám a kérdésé.
  A hallásé: `lt` teendő (課題理解), `lp` lényeges részlet (ポイント理解), `lg` téma (概要理解), `ls` mit mondasz (発話表現), `lr` azonnali
  válasz (即時応答). Egy hanganyaghoz egy kérdés jár, ezért az utolsó szám mindig 1.
- **`jp`**: a mondat. `{…}` az aláhúzott rész, `（　　）` a hiány, a furigana jelölése a meglévő `漢字[かな]`. A szóhasználatnál (`usage`)
  a kérdezett szó szótári alakja; ott az `a` és a `wrong` a négy teljes mondat, a `hu` pedig a jó mondat fordítása. Két
  megszólalás alakja: `A「…。」 B「…。」`.
- **`order`** (csak `grammar_order`): a négy darab a helyes sorrendben. A `jp`-ben a négy hely `＿＿ ＿＿ ★ ＿＿`, az `a` a harmadik darab.
- **`text`** (szöveges kérdésnél, a `jp` helyett): a szöveg azonosítója. Az öthiányos szövegben a hiányok `（１）`–`（５）`.
- **`q`, `focus`, `from`** (csak olvasásnál): a kérdés (a `hu` ennek a fordítása); mire kérdez (`detail` részlet, `reason` ok,
  `reference` utalás, `gist` mondanivaló, `conditions` több feltétel); és hol a bizonyíték: a szöveg elemeinek sorszáma. A V3-ban a
  válasz után ezek a mondatok kiemelhetők. Ha a kérdés a szöveg egy részére kérdez (「…」とあるが, 「…」とは), az ott `{…}` jelben áll.
- **`why`, `whyNot`**: miért jó a jó válasz, és a `wrong` sorrendjében, válaszonként röviden, mitől rossz a többi.
- **`texts`**: ugyanaz a forma, mint a leckék olvasmánya (`title`, `titleHu`, `text[{jp, hu, par}]`, `words`), így a mostani
  szövegmegjelenítés és a végén a fordítás változtatás nélkül elfogadja. A tájékoztatóban a `text` egyik eleme táblázat (`rows`,
  fordítása `huRows`, az első sor a fejléc). A számozott hiány, az aláhúzás és a táblázat megjelenítése új lesz.
- **`src`**: a célszó kanája (`ぐうぜん`), nyelvtannál a témakör és a szerkezet (`ido:～たびに`; a `grammar_n3.js` szerkezeteinek nincs
  saját azonosítójuk; a mintában a furigana nélkül). Ebből készül a hibák utáni „mit ismételj” lista, és ez zárja ki, hogy egy
  vizsgában kétszer szerepeljen ugyanaz a szó vagy szerkezet. Olvasásnál nincs `src`: ott a `focus` mutatja, mit kell gyakorolni.
- **`audio`** (a kérdésben, a `jp` helyett): a hanganyag azonosítója. A hanganyagban `scene` a helyzet, `sceneHu` a fordítása, `lines` a
  megszólalások sorban: `who` a beszélő (`f` nő, `m` férfi), `jp` a szöveg, `hu` a fordítás. A `ls` csak helyzetből, a `lr` csak egy
  megszólalásból áll. A helyzetet és a kérdést a narrátor mondja, ezért ott nincs `who`.
- **A hallás kérdése:** `q` és `hu` a kérdés; a `lt` és a `lp` kérdése a beszéd előtt és után is elhangzik, a `lg` kérdése csak utána, a `lr`
  kérdése kötött szöveg. `from`: hányadik megszólalásból derül ki a válasz. `voice` csak ott van, ahol a válaszokat is hallani kell: kinek a
  hangján (`n` narrátor a témánál, `f` vagy `m` a két rövid típusnál). Ahol nincs `voice`, ott a válaszok a képernyőn állnak.
- **A hang** előre elkészített fájlokból szól (7. fejezet, „A hallás hangja”). Az átirat a gépi hanghoz és a felvételhez is jó; a fájl neve
  a hang elkészültekor kerül a bankba (`file` mező), a kétes olvasatú szavak listája a D adag jegyzőkönyvében van.

**Gépi ellenőrző** (`tools/check-n3.mjs`, tesztből is fut). Mind a 17 feladattípust
ismeri: az A adag öt, a B adag három, a C adag négy és a D adag öt típusát. Ami ezeken kívül van, az hiba. Hibát ad, ha:

- a mezők sora eltér a fentitől, vagy ismétlődik egy azonosító, válasz, indoklás vagy mondat;
- nem három rossz válasz van (a két rövid hallástípusnál nem kettő), vagy nem pontosan egy aláhúzott rész, illetve hiány áll a mondatban;
- a célszó nincs a szókincsben, más ott a szintje, egy típuson belül kétszer szerepel, vagy minden ötödiknél több az N4-es;
- a kulcs nem a célszó olvasata vagy írásmódja, a rossz olvasat a szó elfogadott olvasata, vagy a válaszok végződése eltér;
- a mondatban N3 fölötti kandzsi áll furigana nélkül, a furigana fölösleges (N5–N3 kandzsin áll), vagy nem vezethető le a
  kandzsi olvasataiból (ragozott szónál a szótári alak tövéből is, a kandzsiadat hiányaira indokolt kivétellista van);
- a mondat hossza a típus határain kívül esik, vagy nincs mondatvége;
- egy kérdésben látszik egy szókincskérdés megoldása: az olvasat-kérdés szavának olvasata vagy az írásmód-kérdés szavának
  kandzsis alakja;
- a célszerkezet nincs a `grammar_n3.js`-ben (így N4-es nem is lehet), a három nyelvtani típusban kétszer szerepel, vagy a jó
  válasszal kitöltött mondatban nincs benne;
- a mondat-összeállításban nem négy hely és négy darab van, a kulcs nem a ★ darabja, vagy a feladat nem egyetlen mondat;
- az öthiányos szövegben nem sorban, egyszer-egyszer áll az öt hiány, nincs mindegyikhez kérdés, vagy a kitöltött szöveg nem
  300–400 jel;
- egy olvasmány hossza a típusán kívül esik, nem annyi kérdése van, amennyi kell, vagy a közepes és a hosszú szövegnél hiányzik az
  okra, az utalásra vagy a mondanivalóra kérdező feladat;
- az aláhúzott részre nem pontosan egy kérdés kérdez, a kérdezett rész nincs aláhúzva, vagy a bizonyíték nem a szöveg eleme;
- az olvasásnál a jó válasz szó szerint áll a szövegben, feltűnően hosszabb vagy rövidebb a többinél, vagy a kérdések több mint
  felében a leghosszabb;
- a tájékoztatóban nincs táblázat, a táblázat hiányos, vagy a fordítása más alakú;
- egy hanganyagnak nem pontosan egy kérdése van, hiányzik a helyzete, egy sor beszélője, japán szövege vagy fordítása, a két beszélő nem
  felváltva szól, vagy a megszólalások száma, illetve hossza a típusán kívül esik;
- a hallásnál a jó válasz szó szerint elhangzik, feltűnően hosszabb vagy rövidebb a többinél, vagy a feladatok több mint felében a
  leghosszabb; a kimondott válasz nem a másik beszélő hangján szól; az elhangzó szövegben zárójel, idézőjel vagy latin betű áll;
- a hallás indoklása túl rövid, nem idéz a hanganyagból, vagy olyat idéz, ami nem hangzik el;
- a magyar szövegben gondolatjel, felkiáltójel vagy emodzsi van, vagy a fordításban japán szó áll.

Azt, hogy a ★ feladatnak egyetlen helyes sorrendje van-e, a gép nem tudja eldönteni: azt a kézi átnézés nézi, mind a 24
sorrenddel.

Azt sem, hogy a szöveg tényleg csak egy választ enged-e meg: ezt a jegyzőkönyv kérdésenként, a bizonyíték helyével rögzíti. A
hallásnál sem: ott a kimondott válasz kétértelműségét is csak a kézi átnézés veszi észre.

A `tools/reading-lib.mjs`-ből használja a `KANJI`, az `ALL_WORDS`, a `derivable`, a `READING_EXCEPTIONS` és a `HU_BAD` elemet. A
`vocabLevel` és a `checkText` nem alkalmas, mert a Dekiru-leckékhez és az N5, N4 szinthez kötöttek.

## 7. A motor: mi marad, mi változik

**Állapot (2027-01-02, LL-036 hang nélkül, LL-037).** Bekapcsolás az eszközön, fejlesztéshez: az app címe után `?n3=be`, kikapcsolás `?n3=ki`
(`js/core/preview.js`). Kapcsoló nélkül az N3 sehol nem látszik, és a kérdésbankot az app le sem tölti.

| Megvan | Hol |
|---|---|
| a 17 feladattípus, a három rész, az idő | `js/exam/n3.js` |
| a bank betöltése; hibás vagy hiányos bankkal a vizsga nem indul, Újra gombbal pótolható | `js/exam/bank-load.js` (`loadBank`), `js/exam/bank.js` (`bankGaps`) |
| a 102 kérdés összeállítása a vizsga sorrendjében; kérdés, szöveg és célszó nem ismétlődik | `js/exam/bank.js` (`buildBankExam`) |
| aláhúzás, csillagos hely, számozott hiány, táblázat, leírt párbeszéd, a bizonyíték kiemelése | `js/exam/bank-view.js` |
| az 1. és a 2. részen belül kihagyás, visszalépés, áttekintés, módosítás a lezárásig; idő és lejárat részenként | `js/exam/practice.js` (`examStep`, `examOverview`, `examClosePart`) |
| mentés és folytatás bármelyik kérdésnél és szünetben, a bank és a hálózat nélkül is | `js/exam/practice.js` (`saveRun`, `resumeExam`) |
| a három terület, a sikeresség közös szabálya, a felkészültségi becslés, a korábbi kitöltések összevetése, a gyenge szavak és szerkezetek (LL-037) | `js/exam/score.js` (számítás), `js/exam/score-view.js` (kiírás) |
| a kitöltések tömör tárolása, két eszköz összefésülése, a mentésfájl ellenőrzése (LL-037) | `js/exam/practice.js` (`examCompact`), `js/core/merge.js` (`mergeAttempts`), `js/core/backup.js` (`cleanExams`) |

| Hiányzik | Addig |
|---|---|
| a hang: hangfájlok, lejátszó, hangpróba, egyszeri lejátszás (LL-036, külön engedéllyel) | `voice: false`: vizsga-módban a hallás rész kimarad (74 kérdés, 100 perc), gyakorló módban a párbeszéd olvasható (102 kérdés) |
| láthatóság a tanulóknak (LL-038) | `hidden: true` |

A napi naplóba és a konzisztenciába a megválaszolt kérdések most is beleszámítanak, mint minden dolgozatnál; az üresen hagyottak nem. A szavak
ismétlését a vizsga nem érinti.

Az N3 leírása külön fájlban van (`js/exam/n3.js`), mert a `js/exam/data.js` generált: újrafuttatáskor elveszne belőle. A váza:

```js
export const EXAM_N3 = {
  id: 'n3', kind: 'mock', level: 'N3', glyph: '模', title: 'N3 próbavizsga', lessons: [], hidden: true,
  desc: 'JLPT N3 teljes vizsgaszerkezet: szókincs, nyelvtan, olvasás és hallás.',
  tasks: [{ type: 'kanji_read', sec: 'vocab', n: 8 }, { type: 'orthography', sec: 'vocab', n: 6 } /* … 17 sor */],
  parts: [
    { title: 'Szókincs', minutes: 30, secs: ['vocab'] },
    { title: 'Nyelvtan és olvasás', minutes: 70, secs: ['gram', 'read'] },
    { title: 'Hallás', minutes: 40, secs: ['listen'] }
  ],
  areas: [
    { title: 'Nyelvi ismeretek', short: 'Nyelvi', secs: ['vocab', 'gram'] },
    { title: 'Olvasás', short: 'Olvasás', secs: ['read'] },
    { title: 'Hallás', short: 'Hallás', secs: ['listen'] }
  ]
};
```

| Terület | Most | Az N3-hoz |
|---|---|---|
| Részek, idő, szünet | `examParts`, `examRunParts`, `showBreak`, `examStartPart` | **marad**: a `parts` formája ugyanaz |
| Óra, háttér, lejárat | `tick`, `timeUp`, `pauseExamClock` | **marad** |
| Kitöltések, szinkron | `examPushAttempt`, `globalStats.exams` | **marad**, a hibalista tömörebb (lásd lent) |
| Hibáim újra | `startRetry` | **marad** |
| A dolgozatok listája | `EXAMS`, `examById`, `examsShown` | **bővül**: a végén az N3, „Próbavizsga · 140 perc”; amíg `hidden: true`, nem látszik |
| Tanulási út | mind a 14 dolgozat lépés is rajta, az N4 próbavizsga az utolsó | **marad**: az N3 nem kerül rá, a Dolgozatok képernyőről érhető el |
| Részek neve, sorrendje | `EXAM_SECTIONS`, `EXAM_SEC_ORDER` | **bővül** a `vocab` résszel az elején; az N5 és az N4 nem használja |
| Betöltés | `loadExamData`: leckék, mondatok, minták | **elágazik**: az N3 csak a bankot tölti |
| Összeállítás | `buildExam`: leckékből gyárt, részen belül kever | **új függvény**: `tasks` szerint válogat, a feladatok a vizsga sorrendjében |
| Megjelenítés | választós, mondatrakós, beírós kártya | **új nézetek**: aláhúzott szó, ★, számozott hiányok, táblázat, párbeszéd; kiírás a `BIZTONSAG.md` szerint |
| Hang | `speakWord`: egy szöveg, legfeljebb 180 jel, lejátszáskor kért gépi hang | **új**: a kész hangfájlok lejátszója, sorban; a `speakWord` és a hálózati hang a vizsgában nem szólal meg |
| Eredmény | részenként és leckénként | **bővül** a három területtel; lecke helyett ismétlendő szavak és szerkezetek |
| Offline | `sw.js`: `/course/`, `/mondat/`, `/reading/` | **bővül** az `/n3/` mappával és a hangfájlokkal; új modulnál az `index.html` import mapja és a `sw.js` listája is |

Az összeállított kérdés alakja ugyanaz marad, mint most (`type`, `sec`, `kind`, `key`, `prompt`, `jp`, `answer`, `options`, `why`,
`part`), ezért a válasz ellenőrzése, a mentés, az összesítés és a hibalista közös kód. A rejtés saját mezővel (`hidden`) történik,
mert a meglévő `EXAM_HIDDEN` halmazt egy teszt üresnek várja.

**Ami az N3-nál másképp működik:**

- Vizsga-módban a romaji és a magyar segítség ki van kapcsolva, és a hanganyag egyszer szól. Gyakorló módban mindkettő szabad.
- Az 1. és a 2. részben lehet kihagyni és visszalépni, mint a papíron. A mostani kör csak előre halad (a válaszok sorrendben
  gyűlnek), ezért ez csak az N3-nál bekapcsolt új működés. A napi naplóba a válasz a rész lezárásakor kerül, hogy egy
  módosítás ne számítson kétszer.
- A hallás előtti szünetkártyán hangpróba van. Ha a hang nem szól, a vizsga a szünetben elmenthető és később folytatható; a
  leírt szöveg vizsga-módban nem jelenik meg helyette.
- A mentett kör a szövegeket is tartalmazza, így a folytatás nem függ a bank betöltésétől és egy közben kijött új verziótól.
- A mostani lobbi és eredménylap néhány mondata az N3-nál nem igaz, ezek helyett saját szöveg kell: „A vizsga szókincs- és
  írásjegy-része itt nincs benne”, „a gyengébb leckéket”, és amíg egyetlen kérdéssor van, a „minden kitöltés más kérdésekből
  áll” és a „más kérdéseket kapsz”.

### A hallás hangja

A felhasználó 2027-01-02-án ezeket a követelményeket fogadta el. **Tervezési döntés: hang készítését és fejlesztést nem engedélyez.**

| # | Követelmény | Mit jelent |
|---|---|---|
| 1 | Előre elkészített hangfájlok | a hang nem lejátszáskor készül, ezért mindenkinél ugyanaz, és előre ellenőrizhető |
| 2 | Három külön hang | egy női és egy férfi szereplő, minden párbeszédben ugyanaz a kettő, és egy tőlük jól elkülönülő narrátor. A narrátor mondja a helyzetet és a kérdést; a kimondott válaszok hangját a bank `voice` mezője adja meg |
| 3 | Cserélhető hangforrás | a motor fájlokat játszik le, és egyetlen hangszolgáltatóhoz sem kötődik: a gépi hang később a motor átírása nélkül cserélhető felvételre |
| 4 | Offline működés | a hanganyag letöltés után internet nélkül is lejátszható |
| 5 | Teljes ellenőrzés | minden elhangzó szöveg: a 128 megszólalás, és a 89 rövid szöveg (19 helyzet, 19 különböző kérdés, 51 kimondott válasz). Külön figyelem jár a D adag jegyzőkönyvében felsorolt kétes olvasatoknak |
| 6 | Emberi meghallgatás | minden hangváltozatot ember hallgat végig; ha egy fájl vagy egy hang cserélődik, az új változatot is. **Anyanyelvi ellenőrzésnek csak az nevezhető, amit valóban japán anyanyelvű végzett el** |

**Még nincs eldöntve:** melyik konkrét női, férfi és narrátori hang legyen, és hogy a végleges fájlok a Google felolvasójával készüljenek-e. A
felhasználó ehhez előbb három rövid hangmintát hallgat meg, a végső választás csak utána történik. A minták elkészítése is külön engedélyt
kér. A javasolt három, mindegyik legalább két hangkészlettel, hogy legyen mit összevetni:

| Minta | Mit mutat meg |
|---|---|
| `n3-lt-003`, párbeszéd a kerékpárkölcsönzőben | elválik-e egymástól a női, a férfi és a narrátori hang; jók-e az árak és a 一日 |
| `n3-lg-001`, egy nő beszél a televízióban | természetes-e egy hosszabb, folyamatos szöveg |
| `n3-lr-009`, egy férfi mondata és három válasz | érthető-e a rövid, hétköznapi beszéd |

### Tárolás

Egy kitöltésnél a hibák listája a legnagyobb rész. A mostani forma 60 hibánál vágja; N3-nál ez 200 kitöltésnél kb.
790 KB lenne, vágás nélkül kb. 1300 KB, miközben a felhő egy dokumentuma legfeljebb 1024 KB, és ebben más adat is van. Csak
azonosítókkal mind a 102 hiba elfér. Az N3 kitöltése ezért csak azonosítókat tárol, a többi a bankból visszakereshető.

**Ahogy elkészült (LL-037).** A kitöltés a többi dolgozat formájában kerül a `globalStats.exams`-be, két eltéréssel:

| Mező | Tartalom |
|---|---|
| `wrong` | a hibás kérdések azonosítói (`n3-kr-001`), vágás nélkül |
| `late` | amire nem jutott idő; hibának számít, de gyenge pontnak nem, mert nem derül ki belőle, hogy a tanuló tudta volna-e |
| `heard: true` | csak akkor, ha a hallás rész hangja tényleg szólt; enélkül a hallás soha nem mért terület |

Mért méret: egy végig hibás, 102 kérdéses kitöltés 1,8 KB alatt, 200 ilyen 400 KB alatt marad (`tests/exam-n3-devices.test.js`).

- **Korlát:** a mentés, a két eszköz összefésülése és a mentésfájl is a legutóbbi 200 kitöltést tartja meg, minden dolgozatét együtt. Korábban az
  összefésülés nem vágott, ezért két tele lista együtt 200-nál hosszabb lehetett.
- **Összefésülés:** a két lista uniója, időrendben, így a két eszköz ugyanarra a listára jut. Kitöltést törölni nem lehet: ami az egyik oldalról
  hiányzik, az nem törlés. Kivétel a visszatöltött mentés, amely most is egészben érvényes, ha közben a másik eszköz nem változott.
- **Régi verziójú eszköz** (V13.180.1): a dolgozatlistában nem mutatja az N3-at, a Statisztika összesített számaiba viszont beleszámítja. Egy N3-as
  kitöltést sem töröl, és a két verzió összefésülése nem áll át oda-vissza írásra (a kiadott összefésülő kód változatlan másolatával kipróbálva).
- **A többi dolgozat tárolása nem változott.** Náluk a hibák szöveges sorai maradnak (legfeljebb 60), ezért 200 végig hibás nagy dolgozat elméletben
  811 KB is lehet. Ez a felhő 1024 KB-os határa alatt van, de az app figyelmeztetési szintje (800 KB) fölött. Valós használatnál ez nem várható.

## 8. Eredmény és felkészültség

- **Részterületek:** a három terület külön, helyes válasz és százalék (például „Olvasás 11 / 16, 69%”). A kitöltésben már most is
  tárolt, részenkénti számokból adódnak, új mentett mező nem kell.
- **Nincs JLPT-pontszám.** 0–60 vagy 0–180 közötti szám sehol nem jelenik meg. Egy mondat megmondja, miért: a hivatalos pont
  skálázott, a jó válaszok arányából nem számolható.
- **Belső mutató, nem hivatalos ponthatár.** Az alábbi százalékok a LexiLearn saját felkészültségi mércéje (elfogadva 2027-01-02-án), nem a
  JLPT ponthatárai, és az app sem állíthatja ezt róluk.
- **Megvan a próbavizsga:** összesen legalább 60%, és minden területen legalább 40%. Az első
  szám a mostani dolgozatok határa, a második a hivatalos területi minimum elvét követi.
- **Egy közös szabály.** A lista, a modulkártya, a lobbi, az eredménylap és a Statisztika ugyanazt a függvényt kérdezi (`examScore`), minden
  dolgozatnál. Külön-külön, csak az összesített százalékból döntve a lista megvanként jelölne egy olyan N3-at is, amelynek egy területe 40%
  alatt van. A többi 14 dolgozat szabálya változatlan: összesen 60%.
- **A százalék lefelé kerekít** (csak az N3-nál): 61 / 102 az 59,8%, ezért 59%-nak látszik, és nem sikeres. Így a kiírt szám és a döntés soha nem mond
  ellent egymásnak. 60%-hoz 62 jó válasz kell, 75%-hoz 77.
- **Nem mért terület.** Egy terület akkor mért, ha minden kérdése sorra került, a hallásnál pedig az is kell, hogy a hanganyag szólt. Ami nem mért,
  az mindenhol a „nem mért” feliratot kapja, szám és üres sáv nélkül, soha nem nullát. Amíg egy terület is hiányzik, a kitöltés nem teljes
  vizsga: a 74 kérdéses kitöltés se nem sikeres, se nem sikertelen, a listában nincs legjobb eredménye, és becslés sem készül belőle. A gyakorló módban olvasott
  párbeszéd sem hallás.
- **Becsült felkészültség** három fokozatban, mindig „becslés” felirattal:

| Fokozat | Feltétel |
|---|---|
| Felkészült | összesen legalább 75%, minden terület legalább 60% |
| Közel vagy | összesen legalább 60%, minden terület legalább 40% |
| Még gyakorolni kell | a többi |

**Mennyit ér egy kitöltés?** Az olvasás 16 kérdés, tehát egy válasz 6 százalékpont. 60%-os tudásnál egyetlen kitöltés eredménye
véletlenül is kb. ±24 százalékpontot mozoghat az olvasásnál, ±18-at a hallásnál, ±13-at a nyelvi ismereteknél (95%-os sáv).
Ezért:

- a becslés a legutóbbi, legfeljebb három teljes, vizsga-módban írt kitöltés összegéből készül; egy kitöltésnél ott áll, hogy bizonytalan;
- a gyakorló mód és a nem teljes kitöltés nem számít bele, és a három közül sem foglal helyet;
- amíg csak egy kérdéssor van, az ismételt kitöltés az emlékezetet is méri. A korábbi terv ezért ilyenkor csak az első kitöltésből számolt volna; a
  felhasználó 2027-01-02-i kérése szerint a legutóbbi három számít, a figyelmeztetés pedig minden becslés mellett ott áll.

**Korábbi kitöltések és gyenge pontok.** A lobbi és a Statisztika ugyanazt a táblázatot mutatja: az utolsó hat kitöltés egymás alatt, területenként, alul a
változás az előző, ugyanolyan módban írt kitöltéshez képest (nem mért területnél nincs változás). A gyenge szavak és nyelvtani szerkezetek az utolsó három
kitöltés hibás válaszaiból jönnek, a gyakorló módéból is, a többször hibás elöl; koppintásra a szólap vagy a nyelvtani magyarázat nyílik. Az olvasás és a hallás
kérdéseihez nem tartozik szó vagy szerkezet, azok a hibalistában látszanak.

## 9. Elfogadási tesztek

| Szakasz | Teszt | Mit igazol |
|---|---|---|
| V2 | `tests/n3-bank.test.js` és a gépi ellenőrző | minden kérdés átmegy a 6. fejezet szabályain; típusonként megvan a kellő darab; szándékosan elrontott kérdésekkel az is, hogy az ellenőrző jelez |
| V2 | kulcs nélküli újramegoldás jegyzőkönyve | kérdésenként egyezik a kulccsal, és a kérdés mostani szövegéről szól; a javítások látszanak |
| V2/D | a hanganyag szabályai a gépi ellenőrzőben | 28 feladat, típusonként 6, 6, 3, 4, 9; a válaszok száma 4 vagy 3 a típus szerint; a megszólalások száma és hossza az 5. fejezet határain belül; minden sornak van beszélője, japán szövege és fordítása; beültetett hibákat jelez |
| V2/D | újramegoldás az átiratból | a jegyzőkönyvben kérdésenként egyezik a kulccsal; a jó válasz nem ismerhető fel a hosszából |
| V2/D | olvasatok | minden sor olvasata szótári elemzővel átnézve; a félreolvasható mondatok átírva, a maradék a jegyzőkönyvben felsorolva |
| V3 | hangminták, külön engedéllyel | a felhasználó három mintát meghallgatott, és kiválasztotta a női, a férfi és a narrátori hangot |
| V3 | hangfájlok | mind a 217 elhangzó szöveghez van fájl, a megfelelő hangon; a vizsga hang miatt nem fordul hangszolgáltatóhoz; letöltés után hálózat nélkül is szól; egy fájl cseréje nem kér kódváltozást |
| V3 | emberi meghallgatás jegyzőkönyve és hallás utáni újramegoldás | soronként: a hang helyesen olvas, a téves helyett kanás felolvasó szövegből új készül; a kulcs a leírt szöveg elolvasása nélkül is egyértelmű; a jegyzőkönyv kimondja, hogy a hallgató japán anyanyelvű-e, nevet nem ír |
| V3 | **N5/N4 rögzített kép**, az első változtatás **előtt** | mind a 14 dolgozat ugyanazzal a véletlennel ugyanazokat a kérdéseket adja, hanggal és hang nélkül (`tests/exam-fixed-sets.test.js`) |
| V3 | a bank betöltése | a `?v=` kivonat a fájlé; lassú és hibás betöltésnél a vizsga nem indul el hiányosan |
| V3 | meglévő tesztek | amíg az N3 rejtett, egyetlen meglévő tesztet sem kell átírni |
| V3 | összeállítás | 102 kérdés, típusonként a terv szerint, a feladatok sorrendben; 200 véletlen összeállítás egyikében sincs ismétlődő kérdés, célszó vagy szöveg |
| V3 | teljes folyamat | három rész, két szünet, visszalépés részen belül, lejárat részenként, egyszeri lejátszás |
| V3 | mentés és folytatás | mindhárom részből és mindkét szünetből, újratöltés után, a bank betöltése előtt is |
| V3 | offline | az első megnyitás után hálózat nélkül is összeáll; hang nélkül a hallás elhalasztható |
| V4 | eredmény (`tests/unit/exam-score.test.js`, `tests/exam-n3-result.test.js`) | a területek számítása, a határok mindkét oldala, egy és három kitöltés; JLPT-pontszám (0–60, 0–180) sehol nem jelenik meg |
| V4 | nem teljes vizsga (ugyanott) | a 74 kérdéses, a csonka és a leírva olvasott kitöltés egyik felületen sem sikeres vagy sikertelen, nincs becslése, és a hallás „nem mért” |
| V4 | felhő (`tests/exam-n3-devices.test.js`, `tests/unit/exam-attempts-merge.test.js`) | két eszköz kitöltései összefésülve, időrendben, offline írva is, és a kiadott verzióval vegyesen; 200 kitöltés a méretkorlát alatt |
| V4 | mentésfájl (`tests/unit/exam-attempts-backup.test.js`) | az ép kitöltés betűre ugyanaz marad, a hibás mező kimarad |
| V5 | böngésző, mobilon és asztalon | kattintással és billentyűzettel is végigírt vizsga; hosszú szöveg és táblázat vízszintes görgetés nélkül; sötét és világos téma |
| V5 | teljes ellenőrzés | lint, minden teszt, böngészős, offline és biztonsági próba helyben és a GitHubon |

Amikor az N3 láthatóvá válik, öt teszt szándékosan változik, mert a dolgozatok számát, sorrendjét vagy leghosszabb idejét
rögzíti: `tests/exam.test.js`, `tests/exam-mock.test.js`, `tests/exam-stats.test.js`, `tests/module-cards.test.js`,
`tests/unit/exam-engine.test.js`. Velük változik a lista, a modulkártya és a Statisztika szövege, a README, a `DESIGN.md` és a
`FEJLESZTES.md`. Ha más tesztet is át kellene írni, az hibát jelez.

Mindkét állítás ki van próbálva egy eldobható másolatban, ahová csak az N3 leírása és a `vocab` rész került be: rejtett N3-mal
mind az 1241 teszt módosítás nélkül átment, látható N3-mal pontosan ez az öt fájl jelzett.

**A V3 hang nélküli sorai 2027-01-02-án teljesülnek:** `tests/exam-fixed-sets.test.js`, `tests/unit/exam-bank.test.js`, `tests/exam-n3.test.js`,
`tests/exam-n3-hidden.test.js`, a böngészős próba 6b. csoportja, az offline és a biztonsági próba N3-as sorai. A meglévő teszteket nem kellett átírni.
Nincs teljesítve, mert hangfájl kell hozzá: a hangminták, a hangfájlok, a meghallgatás, az egyszeri lejátszás, és a folytatás a hallás részből
vizsga-módban.

## 10. Meglévő hibák, amelyek az N3-nál súlyosabbak lettek volna

Az audit közben kerültek elő, mind kipróbálva. Az N5-öt, az N4-et és a többi dolgozatot is érintették. **2026-12-22-én, a V2
előtt kijavítva**, a javítás előtti kódon bukó állandó tesztekkel (`tests/exam-paused.test.js`,
`tests/unit/exam-engine.test.js`, a böngészős próba 6. pontja).

1. **Másik dolgozat indítása szó nélkül eldobta a félbehagyottat.** Egyetlen mentett kör volt. Most dolgozatonként külön
   mentés van, 7 napig; a frissítés előtti mentés is folytatható marad.
2. **A Folytatom a leckék betöltése előtt is élt.** Lassú kapcsolaton az olvasás kérdése a szöveg nélkül jelent meg. Most a
   gomb megvárja a dolgozat olvasott szövegeit, betöltési hibánál pedig a mentés megmarad.
3. **Két eszköz összefésülése után a kitöltések nem voltak időrendben.** Téves volt az „utoljára” dátuma, az utolsó öt sor, a
   fejlődés és az előző kitöltéshez mért különbség. Most a lobbi, az eredmény és a Statisztika ugyanazt az időrendes listát
   használja, és 200 kitöltés fölött a legrégebbi esik ki. A szinkronizált adat formája nem változott.
4. **Gyakorló módban az utolsó magyarázatnál kilépve elveszett a megválaszolt dolgozat.** A javítás közben derült ki, külön
   commitban javítva: most a lobbiban vár az eredmény, és egyszer rögzíthető.

Erre épül az N3: a mentett kör a saját kulcsán van, és a kérdésein kívül a szövegeket is tartalmazza.

## 11. Döntések

| # | Kérdés | Döntés | Állapot |
|---|---|---|---|
| 1 | Mi legyen az első mérföldkő? | egy teljes, átnézett kérdéssor (102 kérdés), négy adagban: A, B, C, D; utána a motor, majd a második és a harmadik sor | **elfogadva**; mind a négy adag első sora kész (a D adag 2027-01-01-jén külön jóváhagyással) |
| 2 | Mikor lesz látható az N3? | ha egy teljes sor és a V3, V4 kész; addig rejtett | **elfogadva** 2027-01-02-án |
| 3 | Milyen hang legyen? | előre elkészített, cserélhető hangfájlok három külön hangon (nő, férfi, narrátor), teljes ellenőrzéssel és emberi meghallgatással: 7. fejezet, „A hallás hangja”. A korábbi javaslat, a mostani hálózati hang elvetve: egyetlen hangszíne van, előre nem ellenőrizhető, és offline nem szól biztosan | **elfogadva** 2027-01-02-án; a konkrét hangok három hangminta után |
| 4 | Kép a 発話表現-hoz? | először kép nélkül, a helyzet egy mondatban (hangban és a kártyán); kép később | **elfogadva** 2027-01-02-án |
| 5 | Visszalépés részen belül? | igen, csak az N3-nál, az 1. és a 2. részben | **elfogadva** 2027-01-02-án |
| 6 | A határok (60% és 40%, illetve 75% és 60%)? | sikeres: összesen 60%, területenként legalább 40%; felkészült: 75%, illetve 60%. Belső LexiLearn-mutató, nem hivatalos JLPT-ponthatár; valódi kitöltések után újranézhető | **elfogadva** 2027-01-02-án |
| 7 | A meglévő hibák javítása? | külön commit a V3 előtt | **elfogadva, kész** (10. fejezet) |
| 8 | Jelezze a lobbi, hogy a kérdéseket anyanyelvi lektor nem nézte át? | igen, egy mondatban | **elfogadva** 2027-01-02-án |
| 9 | Rákerüljön az N3 a Tanulási útra? | nem: az út a Dekiru két könyvét követi, és az N4 próbavizsgával zárul | **elfogadva** 2027-01-02-án |

Ezzel a V3 előtti hét tervezési döntés lezárult, egyedül a konkrét hangok kiválasztása maradt hátra. **A döntések nem jelentenek fejlesztési
engedélyt.** 2027-01-02-án három külön engedély született: a három hangminta elkészítésére (csak meghallgatásra), az LL-036 hang nélküli részére és az
LL-037-re. A hanglejátszó, a végleges hangfájlok és az LL-038 továbbra is külön engedélyre vár.

## 12. Források

A `www.jlpt.jp` 2026-12-22-én és 23-án karbantartás alatt állt, ezért az itt felsorolt hivatalos oldalak tartalmát a kereső kivonataiból
ellenőriztük, az összesített számokat (idők, kérdésszámok, ponthatárok) külön, második olvasatban is. 2026-12-28-án a hallás
mintafüzete már letölthető volt, az utasításait elolvastuk (1. fejezet). 2027-01-01-jén a hallás szövegkönyve is: a D adag formáját, hosszát
és eredetiségét ezzel vetettük össze. Az A, a B és a C adag nehézségét még össze kell vetni a mintafüzetekkel.

- **A vizsga szerkezete és darabszámai:** [N3 összefoglaló](https://www.jlpt.jp/guideline/pdf/n3.pdf)
  ([angolul](https://www.jlpt.jp/e/guideline/pdf/n3_e.pdf)),
  [a vizsga részei](https://www.jlpt.jp/guideline/testsections.html)
  ([angolul](https://www.jlpt.jp/e/guideline/testsections.html)),
  [útmutató, rövid változat, angolul](https://www.jlpt.jp/e/reference/pdf/guidebook_s_e.pdf),
  [útmutató, 2009, angolul](https://www.jlpt.jp/reference/pdf/guidebook1e.pdf).
- **Ponthatárok, skálázás:** [eredmények](https://www.jlpt.jp/e/guideline/results.html),
  [a skálázott pontszám](https://www.jlpt.jp/e/about/pdf/scaledscore_e.pdf), [kérdések és válaszok](https://www.jlpt.jp/e/faq/).
- **Mintafeladatok, 2018** (a nehézség és a forma mércéje, kérdést nem veszünk át belőlük):
  [szókincs](https://www.jlpt.jp/samples/sample2018/pdf/N3V.pdf),
  [nyelvtan és olvasás](https://www.jlpt.jp/samples/sample2018/pdf/N3G.pdf),
  [hallás](https://www.jlpt.jp/samples/sample2018/pdf/N3L.pdf),
  [a hallás szövegkönyve](https://www.jlpt.jp/samples/sample2018/pdf/N3script.pdf); korábbi, rövidebb példasor:
  [szövegkönyv](https://www.jlpt.jp/samples/pdf/N3-script.pdf).
- **A 2026-os vizsga kiírása** (idők):
  [JEES](https://info.jees-jlpt.jp/wp-content/uploads/2026/02/ddb072fcbc37f22844858b481e730d91.pdf),
  [Japan Foundation, Sydney](https://sydney.jpf.go.jp/jpf/jpfmedia/JLPT_July_2026_Australia_Test_Guide.pdf).
- **Nem hivatalos** (a hallásfeladatok menetéhez): [passjapanese.com](https://passjapanese.com/en/jlpt/n3/listening-prep),
  [jlptopencatalogue.com](https://jlptopencatalogue.com/guide/n3).
