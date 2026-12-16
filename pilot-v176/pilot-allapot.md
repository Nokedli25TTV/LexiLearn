# Olvasmányok pilot: minőségbiztosítás és állapot

Frissítve: 2026-12-16. A tartalom a LexiLearn repó fejlesztői ágán, a pilot-v176/ mappában van (a felhasználó engedélyével, 2026-12-16); a mainen nincs.

## A három szint

| Szint | Mit néz | Ki végzi | Eszköz |
|---|---|---|---|
| 1. Technikai | kandzsik szintje, olvasatok, szókincs, szómagyarázatok, fejezetek, azonosítók, adatszerkezet | gép | `pilot/run.mjs` (később `tools/build-reading.mjs` és `tests/reading-data.test.js`) |
| 2. Nyelvi | természetes megfogalmazás, beszélői stílus, párbeszédek, műfaj, nyelvtan; külön a magyar fordítás hűsége | japánul anyanyelvi szinten tudó lektor; a fordítást mindkét nyelvet értő | `v176-pilot-2-nyelvi-lektori-lap` (pdf, html) és a japán kísérőlap `v176-pilot-2-lektor-kiserolap-ja` (pdf, html) |
| 3. Tanulói | a szint tanulója megérti-e; a kana nézetben egyértelműek-e a mondatok | gépi előszűrés, utána egy tanuló (N5: Dekiru 1, N4: Dekiru 2 szinten) | `pilot/qa.mjs`, `v176-pilot-3-tanuloi-lap` (pdf, html) |

A szint forrása mindenütt az app saját beosztása (a próbavizsgák szerint): N5 = Dekiru 1 (1–24. lecke) és K1–K4, N4 = Dekiru 2 (25–48. lecke) és K5–K8. A szókincs szintjét is a leckék adják (2026-12-13 óta, lásd terv.md, „Szókincs szintje”); a kandzsiké a kandzsiadat JLPT-szintje.

## Állapot szövegenként

| Szöveg | 1. technikai | 2. nyelvi | 3. tanulói: gépi | 3. tanulói: tanuló |
|---|---|---|---|---|
| n5-ame-no-hi | rendben | jóváhagyva (anyanyelvi lektor) | 1 hosszú mondat | kiértékelve: félreértés nincs, a szöveg marad (döntés 2026-12-16) |
| n5-pan-no-mise | rendben | jóváhagyva (anyanyelvi lektor) | 1 hosszú mondat | kiértékelve: félreértés nincs, a szöveg marad (döntés 2026-12-16) |
| n5-atarashii-tomodachi | rendben (いつか szómagyarázattal, 2026-12-16) | jóváhagyva (anyanyelvi lektor) | 1 hosszú mondat | kiértékelve: félreértés nincs, a szöveg marad (döntés 2026-12-16) |
| n4-densha-no-tegami | rendben | jóváhagyva (anyanyelvi lektor) | 1 hosszú mondat, 1 azonos hangzású szó | kiértékelve: félreértés nincs, a szöveg marad (döntés 2026-12-16) |
| n4-toshokan-yoru | rendben | jóváhagyva (anyanyelvi lektor) | 2 hosszú mondat, 1 azonos hangzású szó | kiértékelve: félreértés nincs, a szöveg marad (döntés 2026-12-16) |
| n4-yama-no-ue-no-mise | rendben (なくなる, おく szómagyarázattal, 2026-12-16) | jóváhagyva (anyanyelvi lektor) | 1 azonos hangzású szó; 2 összeolvadás, a tagolás feloldja (はは は, ほん や) | kiértékelve: félreértés nincs, a szöveg marad (döntés 2026-12-16) |

## Döntés: a kana nézet tagolása (2026-12-13)

Kana nézet szóközökkel (mondatrészenként), kandzsi nézet szóközök nélkül. A szóköz csak megjelenítés; a partikula külön áll, ha hozzátapadva másik szónak hangzana vagy három azonos kana kerülne egymás mellé. Részletek: terv.md, „Kana nézet tagolása”. Mindkét lektori HTML-ben a szóköz ki-be kapcsolható; a nyelvi lektori lap hatodik szempontja a kana tagolás.

## Sorrend (a felhasználó döntése)

1. A nyelvi lektorálás lezárása.
2. A tanulói próba eredményeinek feldolgozása.
3. A szövegek javítása és a gépi ellenőrzés újrafuttatása.
4. A hat pilot végleges jóváhagyása.
5. Csak ezután a V13.176.0 fejlesztése. A repóhoz addig nem nyúlunk; a V13.175.1 (dec. 15.) külön feladat.

## Döntések a nyelvi lektorálásból (N5, 2026-12-13)

| Pont | Hely | Döntés |
|---|---|---|
| A1 | ame p3, 「はい。」 | marad (az anyanyelvi lektor jóváhagyta) |
| A2 | ame p6, tomo c2/p7, 「…うれしかったです。」 | marad (az anyanyelvi lektor jóváhagyta) |
| A3 | ame, 「マリアさん」 hatszor | marad (az anyanyelvi lektor jóváhagyta) |
| B1 | pan p4 | javítva: つくっています → つくります (a bolt csak holnap nyit) |
| B2 | pan p5, あげます | marad: alapfokú szó, a プレゼントします új szókincs, a さしあげます túl magas |
| B3 | pan p2, 水よう日 | marad: a 曜 még nem tanult kandzsi |
| C1 | tomo c1/p5 | javítva: 「はい、そうです。アンナです。」とこたえました。となりの学生は「わたしはゆいです。いっしょに食べてもいいですか。」と聞きました。 |
| C2 | tomo 2. fejezet, です/ます | marad, tudatos: most ismerkednek; a lektori lapon megjegyzéssel |

## Döntések a nyelvi lektorálásból (N4, 2026-12-13)

| Pont | Hely | Döntés |
|---|---|---|
| D1 | tegami p3, csak a 山本 családnév | marad |
| D2 | tegami p4 | javítva: 「出すのをわすれたのかな。」 → 「だれかがわすれたのかな。」 |
| E1 | tosho p4 | javítva: 「…も使えます。」 → 「…も開いています。」 (あいています); a második mondat marad |
| E2 | tosho p7, 使ってほしいです | marad: kívánság, nem utasítás |
| F1 | yama c2/p3 | javítva: 「五十年前から」 → 「ずっと前から」 (pontos szám nélkül, nincs új adat) |
| F2 | yama c3/p2 | javítva: 「手紙の上には」 → 「手紙には」 |
| F3 | yama c2/p8, 「…手紙だ。」 és そうです | marad; a lapon jelölve, hogy a váltás szándékos |
| F4 | a nevek írása | marad |

A lektori lapon a döntött pontok szövegenként az „Eldöntött pontok” dobozban állnak, hogy az anyanyelvi lektor lássa őket, és jelezhessen, ha nem ért egyet.

## A tagolás ellenőrzése (a fejlesztés előtt)

- Regressziós tesztek: pilot/segment.test.mjs, 16 eset, mind zöld (はは は, ほん や, わたしは, がっこうに pontos eredménnyel; idézőjelek és írásjelek külön).
- Mobilos tördelés: pilot/mobile-check.mjs, 360 és 393 px, az olvasó látványtervének stílusával (21 px). Kilógás 0 px; a legszélesebb tag 278 px (IPAゴシックkal) a 320 px-es sorban; 555 tagból 0 tört szó közben; a két lektori HTML-ben sincs kilógás.

## Tartalom befagyasztva (2026-12-13)

A hat szöveg a nyelvi lektorálás után nem változik; a tanulói próba ugyanezt a változatot kapja. Ellenőrzés: `cd pilot && sha256sum -c FROZEN.sha256` (a hat jegyzetfájl és a hat generált JSON). Módosítás csak a tanulói próba bizonyított hibája miatt, és akkor a módosított bekezdés újra a 2. szintre kerül.

## Lezárás feltétele

1. Mind a hat szöveg mindhárom szinten „rendben”.
2. Minden javítás után az 1. szint és a gépi előszűrés újra lefut, a lapok újragenerálódnak, a 2. és 3. szint a módosított bekezdéseket újra megnézi.
3. Ezután készül a végleges pilot adatállomány, és (ha a V13.175.1 már a mainen van) indulhat a V13.176.0.

## Javítási napló

- 2026-12-13: regressziós tesztek és mobilos tördelési próba a tagoláshoz (mind rendben).
- 2026-12-13: a kana nézet tagolása eldöntve; a két lap ennek megfelelően frissült (a nyelvi lektori lapon is van kana nézet, kapcsolóval).
- 2026-12-13: n4-toshokan-yoru p4 fordítása az app saját szokásához igazítva (にかい = „a második szinten”, ahogy a 2. lecke olvasmánya fordítja). A lektori kérdés ezzel megszűnt.
- 2026-12-13: N5 nyelvi döntések (B1–C2, lásd fent). n5-pan-no-mise p4: つくっています → つくります. n5-atarashii-tomodachi c1/p5 új szöveg; a 答 kandzsi N4-es, ezért こたえました kanával áll; két új szómagyarázat (いっしょに = együtt, こたえる = válaszol, felel), mert az app szókincsében mindkettő N4 címkés, bár a Dekiru 1-ben szerepel (5. és 22. lecke). A gloss aránya 7% (legfeljebb 10%).
- 2026-12-13: az ellenőrzők javítása. lib.mjs: a perjeles szókincs-alakok (いい/よい, なに/なん, ころ/ごろ) mindkét fele külön szó, eddig a いい nem volt felismerve. qa.mjs: a mondatbontó a 。 után álló と kezdetű szót (となり) nem köti az előző mondathoz, csak a záró idézőjel utáni と-t; a ～てもいい és a ～ても minta a külön egységként álló も-t is felismeri. A tananyag viszonyítási értékei nem változtak (N5 medián 17, p90 27).
- 2026-12-13: segment.test.mjs: a „két egymást követő idézet” eset a tomo c1/p5 korábbi szövegével, rögzített bemenettel maradt meg; új pontos eset a tomo c1/p5 új szövegére. 16/16 zöld.
- 2026-12-13: N4 nyelvi döntések (D1–F4, lásd fent). n4-densha-no-tegami p4, n4-toshokan-yoru p4, n4-yama-no-ue-no-mise c2/p3 és c3/p2 javítva, a fordítással együtt. A lektori lapon az N4-es kérdések a döntött pontok közé kerültek; a yama beszélői leírásában jelölve, hogy a stílusváltás szándékos.
- 2026-12-13: a szókincs szintje a leckék szerint (lásd terv.md). lib.mjs: vocabLevel (a Dekiru szólisták első leckéje) és LESSON_EXCEPTIONS (hat szó, leckehivatkozással); a JLPT-címke a szint szempontjából nem számít. A tomo két szómagyarázata (いっしょに, こたえる) törölve. qa.mjs: az azonos hangzású szavak jelentésszintje is a leckéből jön; ettől az N5-ös tomóban a かう („tenyészt”) és a かわ („bőr”) jelzés megszűnt, mert ezek a jelentések a Dekiru 1-ben nem szerepelnek.
- 2026-12-13: mutate.mjs: a „szint feletti szó” eset a はじめて helyett a ひっこす (26. lecke), mert a はじめて a 7. leckében van; új esetek: N5 címkés, de csak a Dekiru 2-ben (さる), N5 címkés, de lecke nélkül (みず), és három átengedendő eset (いっしょに, こたえる, ありがとう). 12/12 hibát jelez, 3/3 helyes esetet átenged.
- 2026-12-13: japán nyelvű kísérőlap az anyanyelvi lektornak (pilot/kisero.mjs, 5 oldal), a felhasználó vázlatából. Javítva: az F1 indoklása (konkrét évszám nélkül, hogy ne legyen ellentmondás); kiegészítve: a változtatott bekezdések új szövege, a kana tagolás szabálya, a lap olvasása, a csak kanával írt szavak oka, A2 és A3 pontos helye és száma, válaszhely a három kérdéshez. A nyelvi lektori lap fejlécei, szempontjai és dobozcímei japán felirattal is szerepelnek.
- 2026-12-13: a kísérőlapon az F1 indoklása a felhasználó pontosított szövegére cserélve. Betűtípus: a gépen nincs Noto CJK, ezért a japán szöveg eddig a kínai WenQuanYi Zen Hei betűtípussal jelent meg; most mindhárom PDF-ben és a mobilos próbában az IPAゴシック (IPAGothic) adja a japán karaktereket. A mobilos próba újramérve: a legszélesebb tag 278 px a 320 px-es sorban, kilógás 0 px, szó közbeni törés 0/555. A lektori csomag jóváhagyva (kísérőlap 5 oldal, nyelvi lektori lap 28 oldal).
- 2026-12-13: a japán nyelvi lektorálás lezárva, a felhasználó közlése szerint az anyanyelvi lektor mind a hat szöveget jóváhagyta; az A1–A3 kérdések lezárva, a szöveg marad. A tartalom befagyasztva (pilot/FROZEN.sha256). Következő lépés: tanulói próba (3. szint).
- 2026-12-13: a tanulói lap szöveges változata a továbbításhoz (tanuloi-text.mjs → tanuloi-n5.txt, tanuloi-n4.txt, tanuloi-kulcs.txt), ugyanabból a HTML-ből, mint a PDF; a 65 kana sor betűre egyezik a tagoló kimenetével. Eltérés a PDF-től csak a bevezetőben: nincs szóköz-kapcsoló, és a megoldókulcsot a szervező adja oda a próba végén. Javítva a lapon: „N5-os/N4-os” helyett „N5-ös/N4-es”. A szövegek ellenőrzőösszege változatlan.
- 2026-12-13: N5 tanulói próba (egy tanuló, Dekiru 1, 24. lecke): 25 bekezdésből 16 igen, 9 részben, 0 nem; 11 kérdésből 10 helyes, 1 részben (tomo 2.: a második kérdés kimaradt, a Jui név ugyanabból az idézetből helyes). Minden jelzett elakadás a Dekiru 1-ben vagy a K1-ben tanult anyag (válasz tagadó kérdésre 4., や 3., ～ている 12., できる „elkészül” 21., もう + szám 23. lecke). Bizonyított félreértés nincs, szövegváltozást nem javaslok; a FROZEN.sha256 12/12 rendben. Nyers lap: tanuloi-eredmeny-n5.txt, kiértékelés: tanuloi-ertekeles-n5.md, leckeigény: lecke-igeny.mjs. Megjegyzés az N4-es kiértékeléshez: a 3. lecke példája ほんや ペン (könyv és toll) írásmóddal áll, ez is mutatja, miért kell a yama c2/p1-ben a ほん や tagolás.
- 2026-12-13: N4 tanulói próba (egy tanuló, Dekiru 2, 48. lecke): 40 bekezdésből 33 igen, 7 részben, 0 nem; 14 kérdésből 13 helyes, 1 részben (tegami 1.: a feladónév kimaradt, a 3. válasz szerint ismert). Az öt „Erre figyelj” pont mind egyértelmű volt; a ほん や tagolást hasznosnak, a はは は-t elsőre furcsának, de segítőnek találta. Bizonyított félreértés nincs. Nyers lap: tanuloi-eredmeny-n4.txt, kiértékelés: tanuloi-ertekeles-n4.md.
- 2026-12-13: utólagos jelentés-ellenőrzés (1. szint), a tanuló かみ-megjegyzése nyomán: a 326 soros lista mind a 314 szósora összevetve a lecke által tanított jelentéssel (jelentes-szures.mjs). Három nem tanított jelentés, amelyet a kana alapú szókincs-ellenőrzés átengedett: tomo c2/p6 いつか („valamikor”; a lecke: ötödike), yama c1/p3 なくなる („meghal”; a lecke: eltűnik), yama c2/p2 és c3/p1 おく („belső rész”, 奥; a lecke: letesz). A 3. szabály szerint szómagyarázat kell; javaslat és ellenőrző-bővítés: jelentes-ellenorzes.md. A fájlok nem változtak, a FROZEN.sha256 12/12 rendben.
- 2026-12-16: a pilot a felhasználó kérésére a LexiLearn repó fejlesztői ágára került (pilot-v176/), mert a felhős mappa nem érhető el a felhasználó gépéről. A szkriptek útvonala relatív lett (fileURLToPath; nincs beégetett ROOT, Windowson is fut); a kimenetük betűre azonos (run, qa, mutate, segment, jelentes-szures, lecke-igeny). A reading/*.json és a jelentes-szures.txt is a mappában van; a FROZEN.sha256 12/12 rendben. Új: KEZDES.md (átadás a helyi munkamenetnek) és .gitattributes (LF sorvég).
- 2026-12-16: a felhasználó döntése a három nyitott kérdésben (mind jóváhagyva). 1) A hat szöveg japán szövege és fordítása nem változik; a tanulói megjegyzések a V13.177 bemeneti listájára kerülnek. 2) Három szómagyarázat: n5-atarashii-tomodachi いつか = egyszer, valamikor (a jövőben); n4-yama-no-ue-no-mise なくなる = meghal, elhunyt és おく = valaminek a belső, hátsó része. Arány: tomo 5%, yama 8% (legfeljebb 10%). 3) Az ellenőrző bővült: lib.mjs UNTAUGHT_SENSES (いつか, なくなる, おく; szómagyarázat nélkül hiba) és SENSE_EXCEPTIONS (szövegenkénti, indokolt kivétel, ha a tanított jelentésben áll; most üres); mutate.mjs új eset (おく szómagyarázat nélkül a yamában). Új szövegeknél a jelentes-szures.mjs listájának kézi átnézése a technikai ellenőrzés kötelező lépése. Újrafuttatva (helyi gép, Node 26.2): run.mjs mind a 6 rendben; segment.test.mjs 16/16; mutate.mjs 13/13 hibát jelez, 3/3 helyeset átenged; qa.mjs változatlan (N5 medián 17, p90 27; N4 medián 26, p90 36); jelentes-szures.txt 323 sor, 311 szósor, a három szó már nem szerepel benne. Négy ellenőrzőösszeg változott (notes/3-n5-tomo.txt, notes/6-n4-yama.txt, reading/n5-atarashii-tomodachi.json, reading/n4-yama-no-ue-no-mise.json), a másik nyolc egyezik; a két JSON-ban a szómagyarázaton kívül semmi nem változott. A FROZEN.sha256 frissítve, 12/12. Bekezdés nem változott, így nincs újabb lektori vagy tanulói kör. Javítva: tanuloi-ertekeles-n4.md „az 1. szintű”; a „326” a lista sorainak száma, ebből 314 volt a szósor.
- 2026-12-16: a hat pilot szöveget a felhasználó véglegesen jóváhagyta, a pilot lezárva. Következő lépés: a V13.176.0 terve (terv.md, frissítve), jóváhagyás előtt a repóban semmi nem változik.
