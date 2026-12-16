# V13.176.0 Olvasmányok – műszaki terv (jóváhagyásra, frissítve 2026-12-16)

Állapot (2026-12-16): V13.175.1 élesítve, main = cac8cf1; a fejlesztői ágon (claude/sleepy-sagan-j4wubn) ezen felül csak a pilot-v176/ mappa (5b4e97f, de9d2e7). A main Ellenőrzés és a Pages zöld. A hat pilot szöveget a felhasználó 2026-12-16-án véglegesen jóváhagyta (pilot-allapot.md). Viszonyítás a fejlesztés előtt: npm run check 920/920, check:browser 87/87, check:offline 58/58.
Sorrend (a felhasználó döntése, 2026-12-13): 1. a nyelvi lektorálás lezárása, 2. a tanulói próba eredményeinek feldolgozása, 3. a szövegek javítása és a gépi ellenőrzés újrafuttatása, 4. a hat pilot végleges jóváhagyása, 5. csak ezután a V13.176.0 fejlesztése. Az 1–4. lépés kész (2026-12-16). Az alábbi terv a V13.175.1 kódjához igazítva (a hivatkozott függvények és állandók megvannak: state.js LANG_AREAS, MODES, MODE_LABELS; nav.js NAV_AREAS; screens.js applyMode, setMode, showScreen, renderNavBar, NAV_PARENT, MODULE_SCREENS; storage.js savedMode; sw.js COURSE_CACHE; course-text.js RUBY; build-course.mjs mint a build-reading mintája).

## Felépítés (Kana minta)
- state.js: appData.reading = createEmptyState() (nincs a MODES-ban: nem mentődik, nem szinkronizál), LANG_AREAS.japanese += 'reading', MODE_LABELS.reading.
- nav.js: NAV_AREAS.reading { name: 'Olvasmányok', short: 'Olvasás', desc: 'Történetek és hírek', glyph: '本', ja: true }; a fejléc a short-ot mutatja. A japán területválasztóban öt kártya lesz (Szókincs, Kandzsi, Radikál, Kana, Olvasmányok).
- Terület, nem modul: a V13.174 óta van Modulok képernyő, de az olvasmányoknak saját Kezdőlapja (könyvtár) és Statisztikája van, mint a Kanának, ezért a terv terület marad (döntési pont 4).
- screens.js: mode-reading body osztály; SCREENS.reader = 'screen-reader'; NAV_PARENT.reader = 'home'; renderNavBar: olvasás módban a Gyakorlás is rejtve (a Modulok a V13.174 óta úgyis csak japán szókincsnél látszik), így két menüpont marad (Kezdőlap, Statisztika), a --nav-n ebből számol; showScreen: dashboard és modul-képernyők → home; setMode: reader képernyőről más területre → home.
- habit/home.js → renderReadingHome; stats/view.js → renderReadingStats; library/list.js renderDashboard korai return; profile.js data-word-setting rejtve; practice/resume.js kártya rejtve.
- storage.js: savedMode ellenőrzése (MODES vagy LANG_AREAS.japanese, különben 'english').
- Új: js/reading/text.js (tiszta), js/reading/store.js, js/reading/views.js; reading_index.js (generált), reading/*.json (generált), reading-src/*.txt (a szerzői jegyzetek, a forrás; az app nem tölti be), tools/build-reading.mjs, tools/reading-senses.mjs (a jelentés-ellenőrzés listája, a pilot jelentes-szures.mjs-éből).
- index.html: .reading-view a Kezdőlapon és a Statisztikán, új screen-reader, reading_index.js script; data-registry readingIndex; core/data.js READING_INDEX.
- sw.js: precache (reading_index.js, js/reading/*), /reading/ a COURSE_CACHE cache-first ágába.
- style.css: V13.176 OLVASMÁNYOK szakasz. main.js: window exportok.

## Formátum
egység: "今日[きょう]" | "は" | ["まっていました","まつ"] | "。"; bekezdés { id, w: [...], hu }; fejezet { id, title?, titleHu?, paras }; szöveg { id, type: story|news|serial, jlpt, title, titleHu, lead, chapters, gloss? }.
Kandzsi nézet = RUBY→$1, kana nézet = RUBY→$2 (a course-text.js meglévő jelölése).
Index: { id, type, jlpt, title, titleHu, lead, words, kanji, h, ch: [{ id, title?, words, paras: [ids] }], ks? }.
ks: a kana nézet egyértelműsítő szóközei, { 'c3/p3': [2] } (bekezdés → szóegység-indexek); a build számolja, a reading/*.json nem változik.

## Haladás
globalStats.reading = { v: 1, texts: { id: { s: 'progress'|'done', c, p, t, d, n } }, last }.
Ellenőrzés: ismeretlen szöveg → figyelmen kívül (nem törlődik), ismeretlen fejezet → szöveg eleje, ismeretlen bekezdés → fejezet eleje; done marad.
Mentés: fejezetváltás, Elolvastam, görgetés (1 mp késleltetés), pagehide/visibilitychange. Eszközön: practiceOptions.reading { script, tr, filters }.
Napi cél, sorozat, napló: nem számít bele (Kana mintára) – döntési pont.

## Offline
reading_index.js precache; szövegek cache-first ?v=h; a könyvtár első megnyitásakor online háttérletöltés (6 fájl); hiányzó szöveg offline: üzenet + vissza.

## Tartalom (6 pilot)
N5: 雨の日 (történet), えきの前に、あたらしいパンのみせ (hír), あたらしい友だち (fejezetes, 2)
N4: 電車の中の手紙 (történet), 図書館、夜九時まで (hír), 山の上の小さな店 (fejezetes, 3)
Terjedelem: Rövid ≤ 120, Közepes 121–300, Hosszú > 300 szó.

## Ellenőrzések
tests/reading-data.test.js (szerkezet, jelölés, olvasat-levezetés on/kun + rendaku/っ + kivétellista, kandzsiszint, szókincs-szint a leckék szerint vagy gloss ≤ 10%, nem tanított jelentések (UNTAUGHT_SENSES, SENSE_EXCEPTIONS), a reading/*.json friss (a reading-src-ből ugyanez készülne), index friss; a pilot mutate.mjs mind a 13 hibás és 3 helyes esete tesztesetként),
tests/reading-text.test.js (a pilot segment.test.mjs 16 esete), tests/reading-store.test.js, tests/reading-area.test.js (bootApp), cloud-sync.test.js bővítés, nav-areas.test.js (a japán választó öt kártyája), sw.test.js, version.test.js (13.176).
Kézi lépés új szövegnél (V13.178-tól): a tools/reading-senses.mjs listájának átnézése, a technikai ellenőrzés kötelező része (döntés 2026-12-16).
Böngészős 3f reading szakasz; offline lépés; 360/393/768/1280 világos-sötét.

## Döntési pontok
1. Fejléc: „Olvasás” (360 px-en az „Olvasmányok” 17 px-szel nem fér el).
2. Fordítás bekezdésenként, alapból rejtve, „Fordítás” gombbal.
3. Napi cél / sorozat: nem számít bele.
4. Terület (a fejléc választójában), nem kártya a Modulok képernyőn (lásd Felépítés).
5. A szerzői jegyzetek a repóba kerülnek (reading-src/), a reading/*.json ezekből készül; így a V13.178 új szövegei ugyanígy szerkeszthetők és ellenőrizhetők.
6. A pilot-v176/ mappa sorsa (a GitHub Pages a mainről szolgál ki): javaslat, hogy a V13.176 commitjai előtt egy külön commit törölje a fejlesztői ágról, miután a tartalma átkerült (szövegek: reading-src/, ellenőrzők: tools/ és tests/). Így a mainre és a webhelyre nem kerül; a fejlesztői ág előzményeiben (nyilvános repó) megmarad. A lektori és tanulói anyag (kiértékelések, tanulói lapok) nem kerül át a repóba.

## Sorrend és ellenőrzés
1. Terv, jóváhagyás. 2. A pilot-v176/ törlése külön commitban (6. döntési pont szerint). 3. Fejlesztés a fejlesztői ágon, adatréteg (build, tesztek) majd felület. 4. npm run check, check:browser, check:offline (új 3f olvasmány-csoport és offline lépés). 5. Commit, push, zöld CI. 6. Magyar jelentés, jóváhagyási kérdés. 7. Csak jóváhagyás után a main előretekerése (git push origin <sha>:main, git ls-remote).
Verzió: 13.176.0 (új funkció), a kiadás neve V13.176; package.json, package-lock.json (2 hely), index.html ?v=, sw.js CACHE_NAME, js/main.js (2 hely), README jelvény.

## Minőségbiztosítás (a felhasználó kérése, 2026-12-13)
Három külön szint: 1. technikai (gépi), 2. nyelvi lektorálás (anyanyelvi), 3. tanulói ellenőrzés (a szint tanulója, gépi előszűréssel).
Részletek és állapot: pilot-allapot.md.

## Szókincs szintje (döntés, 2026-12-13)
A szöveg szókincsét a LexiLearn saját leckéi szerint ellenőrizzük, nem a JLPT-címke szerint (a projekt a saját leckéinek tudására épít).
1. A szó szintjét az első kifejezett tanítási helye adja: a Dekiru 1 szólistái (1–24. lecke) = N5, a Dekiru 2 szólistái (25–48. lecke) = N4. A K-leckéknek nincs szólistája.
2. Ha a szó az N5-ös leckékben tananyag, N5-ös akkor is, ha a JLPT-címkéje N4 (például いっしょに, 5. lecke; こたえる, 22. lecke). A JLPT-címke metaadatként marad az adatban.
3. Ha a szó nincs leckéhez rendelve, szómagyarázat kell, vagy leckére hivatkozó, indokolt kivétel (LESSON_EXCEPTIONS a buildben; most hat szó: ありがとう és こんにちは 1. lecke, ぜんぶ 4., もういちど 10., つもり 14., つぎ 21.).
4. A kandzsik szintje külön marad: a kandzsiadat JLPT-szintje szerint.
A tanulói előszűrés (azonos hangzású szavak) ugyanezt a lecke-szintet használja; lecke nélküli jelentésnél óvatosságból a JLPT-címkét.

## Kana nézet tagolása (döntés, 2026-12-13)
| Nézet | Tagolás | Indok |
|---|---|---|
| かな Kana | szóközökkel | könnyebben felismerhetők a szóhatárok, kezdőknek olvashatóbb (az app 1–4. leckéjének kanás olvasmányai is így írnak) |
| 漢字 Kandzsi | szóközök nélkül | a természetes japán írásmódot követi |

Szabályok (a felhasználó kérése):
1. Az olvasmányadat nem változik; a szóköz csak a kana nézet megjelenítésében van.
2. A tagolás a szóegységekből és a mondatrészekből (文節) indul, nem karakterekből és nem szótári darabolásból.
3. A lektori HTML-ekben a szóköz ki-be kapcsolható, hogy a két változat összehasonlítható legyen. Az appban nincs ilyen kapcsoló, az alapértelmezés a fenti táblázat.

Algoritmus (js/reading/text.js, tiszta függvény: kanaText(units, splitAt)):
- Minden tartalmi szóegység új tagot kezd; a partikula, a kopula és a toldalék (FUNC lista, egy helyen, a build és a tesztek is innen veszik) az előtte álló taghoz tapad: わたしは, がっこうに.
- Írásjel és idézőjel után nincs szóköz, előtte sincs (az írásjel maga is határ).
- Egyértelműsítés: a partikula külön áll, ha hozzátapadva (a) másik szónak hangzana (ほん+や → ほんや, mint 本屋: ふるい ほん や てがみ), vagy (b) három azonos kana kerülne egymás mellé (はは+は → ははは: はは は、). Az első rész így látszik szónak (はは = anya), a külön álló は témajelölő partikulának.
- Az egyértelműsítést a tools/build-reading.mjs számolja ki az app szókincséből (ugyanazokból a forrásokból, mint a szókincs-ellenőrzés), és a reading_index.js ks mezőjébe írja; az olvasó csak alkalmazza. Így a megjelenítés nem függ futás közben a szókincstől, és minden egyértelműsítés látható, ellenőrizhető lista. Téves találat esetére egy indokolt kivétellista (KANA_JOIN_OK) a buildben; most üres.
- Sortörés: a kana nézet csak szóköznél, írásjel és záró idézőjel után, valamint nyitó idézőjel előtt törik (word-break: keep-all, <wbr> a 。、？！」 után). Ha egy tag szélesebb a sornál, a sor szélén belül törik (overflow-wrap: anywhere), vízszintes kilógás nincs. A kandzsi nézet a szokásos japán sortörést használja.

Tesztek (a pilotban már futnak: pilot/segment.test.mjs, 16 eset, mind zöld):
- reading-text.test.js, pontos eredmény: わたし は がくせい です 。 → わたしは がくせいです。 · あした がっこう に いきます → あした がっこうに いきます。 · はは は → はは は、 · ほん や → ほん や · いま まで は → いままでは (nincs fölösleges bontás) · 「…？」 után → 「かさが ないの？」マリアさんが · két idézet egymás után → 「はい、アンナです。」「わたしは ゆいです。…」 · 「はい。」と いいました · szám + számláló → しちじから.
- Általános szabályok az egész anyagon: írásjel és idézőjel mellett sosem áll szóköz; nincs kezdő, záró vagy dupla szóköz; a tagolás nem módosítja a szóegységeket; a kana nézet szóközök nélkül betűre egyezik a forrással; a kandzsi nézetben nincs szóköz.
- reading-data.test.js: a ks friss (egyezik az újraszámolttal), a pilotban pontosan { n4-yama-no-ue-no-mise: { c2/p1: [10], c3/p3: [2] } }; ks nélkül a 「ははは」 jelenne meg (a lista szükséges).
- Böngészős 3f: 360 és 393 px-en nincs vízszintes kilógás, a pilot szövegeiben nincs szó közbeni törés; a kana nézetben van szóköz és 「はは は」, a kandzsi nézetben nincs szóköz. (A pilotban mérve, pilot/mobile-check.mjs: 360 px-en 320 px a sor, a legszélesebb tag 278 px (IPAゴシックkal); 555 tagból 0 tört szó közben; a szándékosan túl hosszú próbatagok a sor szélén belül törtek.)
