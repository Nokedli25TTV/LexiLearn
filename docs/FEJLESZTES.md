# LexiLearn: fejlesztői leírás

Offline is működő, felhőben szinkronizált szótanuló PWA (japán a JLPT N3 felé, angol mellette).
Élő verzió: https://nokedli25ttv.github.io/LexiLearn/ (GitHub Pages, a `main` ágból, build lépés nélkül).

A bemutató a [README](../README.md)-ben van. Termék- és design-kontextus: [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md).

## Futtatás helyben

```bash
npm install        # csak a fejlesztői eszközök (tesztek, lint); az oldal nem használja
npm run serve      # http://localhost:5599
```

Az `index.html` **nem nyitható meg fájlként** (duplakattintással): az app ES modulokból áll,
amiket a böngésző csak szerverről tölt be.

## Ellenőrzés (minden változtatás előtt és után)

```bash
npm run check      # lint (hiányzó importok, eval tiltás) + összes teszt
npm test           # csak a tesztek
npm run test:watch # tesztek figyelő módban fejlesztés közben
```

## Felépítés

| Hely | Tartalom |
|---|---|
| `index.html`, `style.css` | az oldal szerkezete és stílusa |
| `data.js`, `japanese_words.js`, `jlpt_n3_words.js`, `dekiru.js`, `dekiru2.js`, `kanji_data.js`, `japanese_sentences.js`, `japanese_sentences2.js`, `japanese_sentences3.js`, `english_sentences2.js` | a szótár adatai, **kézzel szerkeszthető** klasszikus scriptek (a `jlpt_n3_words.js` szavai `kanji` írásmódot is kapnak, ami a kártya hátoldalán jelenik meg; a Dekiru-szavak csak homográfnál, lásd lent; a `japanese_sentences2.js` a Dekiru 2. könyv mondatai, `JAPANESE_SENTENCES_BOOK2`, szavanként egy, a 25–48. lecke minden szavához (V13.94–V13.107): a kana felolvasás és a kitöltős mondat a furiganás alakból készül, a `tests/sentences-book2.test.js` ellenőrzi az egyezést és azt, hogy a 2. könyv minden szavának van mondata; a `japanese_sentences3.js` az N3 szavak mondatai, `JAPANESE_SENTENCES_N3`, ugyanebben a formában, V13.111–V13.131 húsz adagban a `jlpt_n3_words.js` sorrendjében, szavanként egy és csak a még mondat nélküli szavakhoz; ezzel az N3 szólista minden szavának van mondata, amit a `tests/sentences-n3.test.js` ellenőriz) |
| `data-registry.js` | a fenti adatokat `eval` nélkül gyűjti a `window.LEXI_DATA`-ba (új Dekiru lecke 30-ig magától bekerül) |
| `js/main.js` | belépési pont: betölti a modulokat, az inline `onclick` kezelőknek a `window`-ra teszi a függvényeket, elindítja az appot |
| `js/core/` | állapot (`state`), statikus adatok (`data`), mentés / betöltés / migráció (`storage`), dátumok, segédek (V13.144: `optionAttrs` a válaszgombok osztálya és nyelve, a kvízek és az ismétlés közös), hibatűrő válaszellenőrző (`answer`), számlálószó-címkék (`counters`) |
| `js/library/` | Gyakorlás fül: szűrők, lenyíló menük, szólista, gyakorlás dokk, saját listák |
| `js/practice/` | gyakorló motor (kvíz, gépelős, mondat), 3D kártya, kandzsi írásgyakorlás (`writing.js`), felolvasás (TTS) |
| `js/habit/` | napi szokás: napi penzum, új szavak tanulása, esedékes ismétlés (`review.js`), Kezdőlap |
| `js/goal/` | JLPT haladás: célszámok, mérföldkövek, tempó (`jlpt.js`) és a felületek: Statisztika kártya, Kezdőlap sor, Haladás képernyő (`view.js`) |
| `js/srs/` | ismétlésütemezés: FSRS-5 algoritmus (`fsrs.js`) és szó-szintű ütemezés, beosztás, előrejelzés (`schedule.js`) |
| `js/stats/` | statisztika: számítások (`model`), ábrák (`view`) és a heti összefoglaló (`week`) |
| `js/features/`, `js/ui/`, `js/app/` | feladatok, sorozat, könyvjelzők, profil, import/export; képernyők, téma, toast, húzás, konfetti, a romaji szem gombja (`romaji-peek.js`, V13.142: az ismétlő és a tanuló kártya előoldalán); service worker, bejelentkezés |
| `firebase-sync.js` | Google bejelentkezés + felhő szinkron (Firestore) |
| `js/app/cloud-store.js` | a felhő adat felosztása több Firestore dokumentumra (lásd lent) |
| `sw.js` | service worker (offline gyorsítótár) |
| `kanjivg/n5.json` … `n1.json` | a kandzsik vonássorrendje (KanjiVG), JLPT-szintenként; a `tools/build-kanjivg.mjs` állítja elő |
| `kanjivg/kana.json` | V13.140: a kanák vonássorrendje (KanjiVG r20250816): a 142 egyjegyű hiragana és katakana, és az összevont hangok kis ゃゅょ / ャュョ jele (46 KB); a `tools/build-kana-strokes.mjs` állítja elő |
| `js/features/strokes.js` | vonássorrend a tanuló / ismétlő kártya hátoldalán (lusta betöltés, rajzolás, újrajátszás) |
| `word_notes.js` | a japán szavak kézzel írt tudnivalói (`WORD_NOTES`, kana szerint: `pos`, `use`, `watch`, `rel`), klasszikus script, mind a 48 Dekiru-leckéhez (1. könyv: 1–24., 2. könyv: 25–48., tíz adagban) és az alapszótár szavaihoz, az N3 szókincshez témakörönként (1–2. adag: az összes ige, 3. adag: a melléknevek, 4. adag: a határozószók és kötőszók, 5. adag: a jövevényszavak, 6. adag: munka és gondolkodás, 7. adag: tárgyak és iskola, 8. adag: társadalom, gazdaság, kommunikáció, 9. adag: természet, időjárás, állatok, idő, 10. adag: ételek, egészség, testrészek, 11. adag: érzelmek, kapcsolatok, emberek, kultúra, 12. adag: helyek, közlekedés, utazás, irányok, 13. adag: mindennapi élet, bolt, szórakozás, sport, udvariasság, színek és a maradék; ezzel az N3 szókincs teljes); a `tests/word-notes.test.js` ellenőrzi |
| `js/features/word-info.js` | szómagyarázat: „i” gomb a kártyák hátoldalán, a Figyelj sor, a hibás válasz utáni magyarázat és az alulról nyíló lap (`openWordInfo`) |
| `js/practice/lesson-test.js` | Lecke-zárás (japán): egy lecke szavai egyszer, vegyes kérdésfajtával (`mix`: szavanként `meaning` / `reverse` / `typed` / `listen`, a motor `applyLessonTestKind()`-dal állítja be a típust és az irányt). V13.124: csak akkor indul, ha a lecke minden szava megtanult (`lessonReadiness()`: `total`, `learned`, `missing`, `ready`); a hallás kihagyható (`startLessonTest(lecke, { listen })`, a beállítás `practiceOptions.lessonTestListen`). Az első kör eredménye `globalStats.lessonTests[lecke] = { date, pct, total, best, attempts, history: [{ date, pct, total, listen }] (legfeljebb 12), missed: [{ id, kind }] }`; a V13.124 előtti bejegyzésnek nincs `history`-ja, az egyetlen ismert próbálkozás lesz az első eleme. 90%-tól lezárt; az első lezárásért egy konzisztencia-visszaállítás jár (`grantRestore()`) |
| `js/practice/lesson-tests-screen.js` | V13.124: a Lecke-zárások képernyő (`#screen-lessons`, a Gyakorlás alatt): lista könyvenként, egy lecke részletei (hiányzó szavak, hallás kapcsoló, indítás, eredmények). Belépés: `openLessonTests(lecke?)`, a belépő sor (`lessonTestsEntryHtml()`) a Gyakorlás fülön mindig, a Statisztika Dekiru-fülén a leckelista fölött; a zárás innen `origin: 'lessons'`-szel indul, a végén ide tér vissza |
| `js/features/streak.js` | konzisztencia (`calcStreak`), heti pöttysor; V13.101: visszaállítás. `keptOn()`: a nap a `studyDays` vagy a `restoredDays` (módonként a `globalStats`-ban) alapján megvan; `restoreWindow()`: csak ha tegnap kimaradt és tegnapelőtt megvolt; `applyRestore()`: minden módban, ahol ugyanez a nap szakította meg, `restoredDays[nap] = true`, és egy alkalom fogy. A keret közös: `appData.japanese.globalStats.streakRestores` (hiányában 1, a kezdő ajándék). A visszaállított nap a statisztikába nem kerül (`studyDays` érintetlen). A Kezdőlap sora a `habit/home.js`-ben (`streakRestoreHtml`, `restoreStreak`), teszt: `tests/streak-restore.test.js` |
| `course/<id>.json`, `course_index.js` | V13.148: a leckék, a NihonCore tananyaga 1:1-ben (`l0` előkészítő, `l1`–`l48` a Dekiru leckéi, `k1`–`k8` kiegészítő). Egy fájl egy lecke, kézzel szerkeszthető: `{ id, no, book, badge?, kicker?, label?, title, lead, cando, intro, dialogue: { title, scene, lines: [{ who, jp, romaji, hu }], notes }, points: [{ title, sub, pattern, body, more?, tables?, notes?, examples: [{ jp, romaji, hu, note? }], mistakes?, tip? }], phrases, words, culture, reading, quiz: [{ point?, q, jp?, a, wrong, why }], ownOnly? }`. Furigana `漢字[かな]`, hullámvonal `～`, a szövegben csak `<b>` és `<i>`. A `course_index.js` (`COURSE_INDEX`, klasszikus script, indításkor töltődik) GENERÁLT: `node tools/build-course.mjs` írja a leckékből (leckénként a fejléc, a tartalom kivonata `h`, és a pontok a gyakorláshoz: `pattern` = a pont címe, `name`, `ex`, `watch`); lecke módosítása után újra kell futtatni (a `tests/course-data.test.js` ellenőrzi). Az átvétel: `node tools/build-course.mjs --import <NihonCore js/data/course.js>`. A régi `grammar_notes.js` V13.148-ban kivezetve |
| `grammar_n3.js` | V13.134: N3 nyelvtan témakörönként (`GRAMMAR_N3`, `[{ id, title, points }]`, a pontok formája mint fent), klasszikus script; csak a Dekiruban nem szereplő szerkezetek (a teszt tiltja a leckék mintáinak ismétlését, kivéve a másik jelentést tanító ～ため(に) és ～によって alakot, és V13.148 óta azt az öt szerkezetet, amelyet a NihonCore leckéi is tanítanak: `ALSO_IN_LESSONS`). Furigana csak a mintában és a példában: `漢字[かんじ]`, minden kandzsin; a magyar szövegben a japán rész kanával áll. Öt adagban készült (V13.134–V13.138): 17 témakör, 147 szerkezet |
| `kanji_notes.js` | a kandzsik kézzel írt jegyzetei (`KANJI_NOTES`, kandzsi → `{ parts, mn, kun, on }`: részek, emlékeztető kép, teljes kun alakok, on olvasat példával), klasszikus script, a kandzsi-leckék sorrendjében adagonként (1. adag: 1–5. lecke, 60 N5 kandzsi; 2. adag: 6–10. lecke, N5 és N4; 3. adag: 11–15. lecke, N4; 4. adag: 16–20. lecke, N4; 5. adag: 21–25. lecke, N4 és N3; 6. adag: 26–30. lecke, N3; 7. adag: 31–35. lecke, N3; 8. adag: 36–40. lecke, N3; 9. adag: 41–45. lecke, N3; 10. adag: 46–52. lecke, N3 és a lecke 7 N2 kandzsija; a lecke nélküli 無 is; ezzel mind a 618 N5–N3 kandzsi kész; N2: 11. adag: 53–57. lecke; 12. adag: 58–62. lecke; 13. adag: 63–67. lecke; 14. adag: 68–72. lecke; 15. adag: 73–77. lecke; 16. adag: 78–83. lecke, a lecke 6 N1 kandzsijával; ezzel mind a 373 N2 kandzsi kész, 997 jegyzet; N1: 17. adag: 84–88. lecke; 18. adag: 89–93. lecke; 19. adag: 94–98. lecke; 20. adag: 99–103. lecke; 21. adag: 104–108. lecke; 22. adag: 109–113. lecke; 23. adag: 114–118. lecke; 24. adag: 119–123. lecke; 25. adag: 124–128. lecke; 26. adag: 129–133. lecke; 27. adag: 134–138. lecke; 28. adag: 139–142. lecke és a 16 lecke nélküli N1 kandzsi; ezzel mind az 1715 kandzsi kész); a `tests/kanji-notes.test.js` ellenőrzi |
| `js/features/grammar.js`, `js/features/course.js`, `js/features/course-reader.js` | a nyelvtan olvasója (V13.62 óta teljes képernyős, lapozható): egység N3 témakör (`'n3-' + id`) vagy lecke (V13.148: a Dekiru leckéi számmal, az előkészítő és a kiegészítő leckék `'l0'`, `'k1'` … kulccsal; `courseKey` alakít). Az olvasó lapokkal dolgozik (`{ kind, main, no, glyph, name, sub, kicker, romaji?, point?, quick?, html() }`): N3-nál szerkezetenként egy, leckénél a `course-reader.js` `buildCourseLaps`-e adja (áttekintés, párbeszéd, megjegyzések, szerkezetenként szabály + példák + gyors kérdés, kifejezések, szavak, kultúra, összefoglaló). `course.js`: a lecke betöltése (`loadCourseLesson`: `course/<id>.json?v=<h>`, tárolva), `prefetchCourse` (a Nyelvtan képernyő első megnyitása után mind, háromszor párhuzamosan), `courseLabel`. Az `openGrammar` Promise-t ad (betöltés, hiba, Újra); a lecke legutóbbi lapja a `localStorage` `lexi_course_pos_v1` kulcsán (eszközönként). A gyors kérdés (`courseQuickPick`) blokkolja a továbblépést, a válasz `logActivity`-vel a napi naplóba megy; a romaji (`practiceOptions.courseRomaji`) és a „Csak japánul” (`courseDlgJp`) a japán gyakorlás beállításai közt szinkronizál. Sor a Gyakorlás fülön (egy lecke kiválasztva, a Lecke-zárás fölött) és a Nyelvtan belépője (`grammarEntryHtml`). A Befejezés elolvasottnak jelöl: japán `globalStats.grammarRead` (kulcs → nap), és `lexi:grammar-read` eseményt küld. A service worker a leckéket külön, verziófüggetlen cache-ben (`lexilearn-course-1`) tartja; ha egy lecke új kivonattal jön, a régit eldobja |
| `js/features/course-quiz.js`, `js/features/course-text.js` | V13.149: a lecke körei (`#screen-course-quiz`, képernyő `coursequiz`, azonosítók `lq-` előtaggal; a `cq-` a ragozási köré). A kör fajtái (`ROUND_KINDS`): `check` (10 kérdés: 6 a lecke `quiz`-éből, 4 a példamondatokból és kifejezésekből generálva, felváltva japán → magyar és magyar → japán; `ownOnly` leckénél csak a sajátok), `listen` (10 példamondat, ha legalább 8 van: `canListen`), `read` (a `reading`, ha van szövege és legalább 3 kérdése: `readingOf`; a kérdések sorrendben). Belépés: `startCourseRound(kulcs, fajta)` a grammar.js-ben (csak betöltött leckénél; ha az olvasó nyitva, bezárja és elolvasottnak jelöli), a `runCourseRound` rajzol; a Vissza a `setCourseQuizResume`-mal beállított függvénnyel az olvasót az „Ellenőrizd magad” lapon nyitja. Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; az eredmény a japán `globalStats.courseRounds[lecke id][fajta]` = `{ best, last, n, t, passed }` (százalék, nap; `PASS` = 60), a „Hibáim újra” kör nem eredmény, a félbehagyott sem. `course-text.js`: a lecke szövegének segédei (`ja`: furigana `漢字[かな]` → ruby, `＿` → üres hely; `rich`, `plain`, `hasJa`, `say`, `shuffle`), az olvasó és a kör közösen használja |
| `js/kana/data.js`, `js/kana/store.js`, `js/kana/views.js`, `js/kana/quiz.js` | V13.139: a Kana mód. `data.js`: a 214 jel (csoport, sor, oszlop, romaji, elfogadott átírások, hangzás-kulcs, hasonló alakúak, `distractorPool`). `store.js`: a haladás a japán `globalStats.kana`-ban (`items`: jelenként egymás utáni helyes, helyes, hibás, nap, előzmény; `totals`: írás × kérdésfajta; `rounds`), a beállítások a japán `practiceOptions.kana`-ban; `questionPool` és `buildQuestions` (okos vagy véletlen). `views.js`: Kezdőlap (tábla), Gyakorlás (beállítások), Kanák kiválasztása (`#screen-kana-select`), Statisztika, V13.140-től a kana lapja (`#kana-info-modal`: vonássorrend, kiejtés, a sor írása). `quiz.js`: a kör (`#screen-kana-quiz`) és a vége; V13.140-től az írás-kérdés (`dir: 'write'`) a `practice/writing.js` rajzfelületével (`writingPadHtml`, `initWriting`), és a sor írása (`startKanaWriteRow`). A `kana` nincs a `MODES`-ban (nem szavas mód, nem mentődik és nem szinkronizál külön), csak `appData.kana` és `MODE_LABELS.kana`; a `renderHome` / `renderDashboard` / `renderStats` Kana módban a kana nézetet rajzolja, a `body.mode-kana` rejti a szavas tartalmat. A kana kör nem ír a napi naplóba és a `studyDays`-be |
| `js/features/grammar-match.js`, `js/features/grammar-practice.js` | V13.141: nyelvtan gyakorlás. `grammar-match.js` (tiszta, DOM nélkül): `patternForms` a mintából keresőalakokat képez (a ／ és ・ mentén, ～, szóköz, magyar szavak és zárójel nélkül, részenként, ragozott tövekkel: ます → ました, 込む → 込ん, する → し, だ / です / か nélkül; a helyőrzős A は B です típusú minták csak háromjegyű szavakkal, ezért többnyire kimaradnak; néhány kivétel az `OVERRIDES`-ban), `findPattern` megkeresi a példában (szóköz nélkül, a kandzsis és a furigana kanás alakján is) és a jelek tartományát adja, `sentenceHtml` üres hellyel, kiemeléssel vagy a helyes rész kiemelésével rajzolja. `grammar-practice.js`: gyakorolható szerkezetek egységenként, a kör (`#screen-grammar-quiz`), a kérdések (jelentés: más szerkezetek nevei, előbb ugyanabból az egységből; kiegészítés: más egységek mintái, a rokon alakok nélkül), a haladás a japán `globalStats.grammarPractice`-ben (`items`: `egység|minta` → egymás utáni helyes, helyes, hibás, nap; `rounds`), a beállítások a japán `practiceOptions.grammar`-ban (`type`, `scope`). Minden válasz `logActivity`-vel a napi naplóba megy és a `studyDays`-be (a felhasználó döntése). V13.147: a több részes minta (`～を ～ます`) sorozatként is keresőalak (`findSequence`: az utolsó rész előfordulásaiból visszafelé, a részek között legfeljebb `MAX_GAP` jel, az egyjegyű partikulák (`PARTICLES`) csak szóhatáron), a ます / です típusú általános részek (`GENERIC`, ragozott alakjaik a `GENERIC_ALT`-ban) magukban nem keresőalakok; a `findPattern` szegmenseket ad (`segs`, `key`: jellemző-e), a `sentenceHtml` szegmensenként emel ki, és kiegészítésnél csak a jellemző részt teszi üres hellyé. Kiegészítésnél válasz előtt a címke `N3 · Kiegészítés` / `Leckék · Kiegészítés` (a rossz válaszok más egységekből jönnek, az egység neve elárulná). V13.148: a leckék pontjai a `COURSE_INDEX`-ből; az előkészítő lecke (`own`) nem gyakorolható; a `…` is részhatár a mintában. A korábbi Dekiru-jegyzetek szerinti gyakorlási haladás (`egység|minta` kulcsok) a régi mintákra mutat, az új leckéknél elölről indul |
| `js/conj/engine.js`, `js/conj/practice.js` | V13.145: ragozás gyakorló. `engine.js` (tiszta): `conjBase` (a bejegyzésből a tő: zárójeles környezet, (な), kettős alak; a ～ toldalék nem), `classify` (a szómagyarázat `pos`-ából: u, ru, suru, kuru, iku, honor (いらっしゃる), iadj, naadj; a kétféle csoportú szó, pl. きる, nem), `conjugate` (az alakok: ます-csoport, て, ない, た, なかった, たい, szándékos, lehetőség, ば, szenvedő, parancsoló, műveltető; melléknév: tagadó, múlt, múlt tagadó, て), `allowedForms` (az állapotigék és az udvarias igék csak a valódi alakjaikat kapják), `accepted` (ではない is), `withKanji` (a kandzsis alak, ha az okurigana egyezik), `explain` (a szabály egy mondatban), `distractors` (a másik csoport szabálya, rossz て-hangváltozás, más alak). `practice.js`: a képernyő (`#screen-conj`), a kör (`#screen-conj-quiz`), a haladás a japán `globalStats.conjugation`-ben (`items`: `kana|alak` → egymás utáni helyes, helyes, hibás, nap; `totals` csoportonként; `rounds`), a beállítások a japán `practiceOptions.conj`-ban (`groups`, `scope`, `input`). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; a szavak `stats`-ához nem nyúl |
| `js/conj/verbs.js`, `tools/import-conj-verbs.mjs` | V13.150: a ragozás alapigéi, a NihonCore Ragozó modul igelistája 1:1-ben (`CORE_VERBS`, 168 ige: `{ id, kanji, kana, cls, level, theme, hu, pseudo?, ex: { jp, romaji, hu }, note? }`; a `cls` a LexiLearn ragozási osztálya: u, iku (行く), honor (くださる), ru, suru, kuru; `pseudo`: ál-ru-ige). Átvétel: `node tools/import-conj-verbs.mjs <NihonCore js/data/verbs.js>`; utána kézzel szerkeszthető. A motor bővítése (`engine.js`): `causpass` alak (`accepted`: az u-ige rövid ～される alakja is, a す-végűeknél nem), `split` (tő + toldalék, u-igénél a sor), `buildable` / `buildOptions` (Építés: a sorváltós alakok, u-igénél öt tő, ru-igénél egy, a toldalék a helyes és négy másik), `diagnose` (a hibás válasz: másik alak, csoport, ál-ru-ige, いく, kis っ, zöngésítés, rossz sor / toldalék / tő, elírás Levenshtein-távolsággal), `charDiff` (jelenkénti eltérés). A gyakorló (`practice.js`): `coreWords` (a kulcs a kana, ha két alapige kanája egyezik, de másként ragozódik, `かえる（帰る）`), a Szavak `core` köre a `practiceOptions.conj.themes` témáival, `input: 'build'`, súgó (`recordConjAnswer(…, hinted)`: helyes, de a sorozat nem nő), a Statisztika és a „Gyakorlás ezekkel” az alapigék kulcsait is ismeri |
| `js/conj/adjectives.js`, `tools/import-conj-adjectives.mjs` | V13.151: a ragozás alapmelléknevei, a NihonCore Melléknév modul listája 1:1-ben (`CORE_ADJECTIVES`, 149: `{ id, kanji, kana, cls, level, hu, ex: { jp, romaji, hu }, note? }`; `cls`: iadj / naadj; az いい-kivétel a kanából jön). Átvétel: `node tools/import-conj-adjectives.mjs <NihonCore js/data/adjectives.js>`. A motor (`engine.js`): `ADJ_FORMS` új alakjai: `pol`, `polneg`, `polpast`, `polpastneg` (csoport `adjpol`), `mod` (csak na-melléknév: ～な), `type` (csoport `adjtype`; a válasz a típus neve: `i-melléknév` / `na-melléknév`, nem kana); a toldalékok egy táblában (`ADJ_SUFFIX`); `accepted`: じゃありません / じゃないです / ではないです, くありません; a csapdák a kért alak csoportjából; `split` / `buildable` / `buildOptions` a melléknevekre (a tő `{ col, kana, label }`, az いい-nél két tő; a `note` a tő sorának magyarázata minden szófajnál); `diagnose`: いい-kivétel, hiányzó な, hiányzó です, melléknév-tévesztés. A gyakorló (`practice.js`): `coreWords` az igék és a melléknevek (a melléknév témája a típusa), a témák közt `iadj` és `naadj` (alapból be), a típuskérdés mindig két gomb, a változat kiírása, `toKanaInput`: romajinál でわ → では; azonos kulcsnál (きれい) a Statisztika és a „Gyakorlás ezekkel” az alapszót veszi, ha ugyanúgy ragozódik |
| `js/counter/data.js`, `js/counter/engine.js`, `js/counter/practice.js`, `tools/import-counters.mjs` | V13.152: Számlálók, a NihonCore Számláló Szavak modulja 1:1-ben. `data.js` (átvétel: `node tools/import-counters.mjs <NihonCore js/data/counters.js>`, utána kézzel szerkeszthető): `COUNTERS` (12: `{ id, jp, romaji, hu, desc, readings: { 1–10: { kana, change? } } }`; `change`: native, yo-form, sokuon-p / -s / -k, rendaku-b / -z / -g), `CATEGORIES` (5), `ITEMS` (102: `{ id, hu, jp, level, primary, alt? }`); az emoji és a romaji elmarad, a gondolatjel helyén kettőspont. `engine.js` (tiszta): `reading`, `accepted` (じっ- a じゅっ- mellett, ななにん), `acceptedFor` (a tárgy minden számlálójával: kana → számláló), `written` (3本, 三つ), `naive` (a hangváltozás nélküli alak), `explainChange`, `options` (a NihonCore csapdái: naiv vagy más rendhagyó olvasat, más szám, a つ vagy a 枚 / 本, a tárgy egyetlen elfogadott olvasata sem csapda), `diagnose` (3階 / 3回, a naiv alak a változás fajtájával, hiányzó kis っ, hiányzó p-hang, másik számláló, másik szám, elírás), `counterMistake` (két lépésnél). `practice.js`: a képernyő (`#screen-counter`), a kör (`#screen-counter-quiz`), a haladás a japán `globalStats.counters`-ben (`items`: `számláló|szám` → egymás utáni helyes, helyes, hibás, nap; `totals` számlálónként; `rounds`), a beállítások a japán `practiceOptions.counter`-ben (`counters`, `input`: choice / two / type). Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; súgóval helyes, de a sorozat nem nő. Hibajavítás (BUG-001, BUG-002): a tárgy további számlálójával (ペン: つ) adott válasz eddig az elsődleges számláló haladásába került (`hon|3`), és a visszajelzés (a helyes alak, a felismerés, a szabály) is az elsődlegesé volt. Most egy értelmezés (`interpretAnswer` az `engine.js`-ben) adja a használt számlálót: két lépésnél a választott (ha illik a tárgyhoz, és az olvasat az övé; a tárgyhoz nem illő számlálónál a kérdés számlálója a hibás), gépelésnél és választósnál a beírt alakból (`attemptedCounter`: az elfogadott olvasat, a naiv alak, egy másik szám, vagy legfeljebb két jel eltéréssel egyértelműen közelebb; választósnál csak a lehetőségek közt szereplő számlálók). Ebből jön a haladás kulcsa (`tsu|3`), a helyes alak, a felolvasás, a `diagnose` mért számlálója (`target`; nélküle a korábbi működés), a szabály, a számláló leírása, és a kör végén a hibák, a begyakoroltak és a számlálónkénti sorok |
| `js/datetime/data.js`, `js/datetime/engine.js`, `js/datetime/practice.js`, `tools/import-datetime.mjs` | V13.153: Dátum és idő, a NihonCore Dátum & Idő modulja 1:1-ben. `data.js` (átvétel: `node tools/import-datetime.mjs <NihonCore js/data/datetime.js> <NihonCore js/data/core.js>`, utána kézzel szerkeszthető): `DT_CATEGORIES` (10: `{ id, name, hint, on }`; alapból a hónapok, a napok, a hét napjai és az időpontok), `DT_ITEMS` (289: `{ id, cat, kanji, kana, romaji, hu, num?, short?, unit?, irregular?, change?, naive?, alt?, composite?, imperial? }`); az emoji elmarad, a gondolatjel helyén kettőspont, „irregular” helyett „rendhagyó”, a számtartomány nagykötőjellel. `engine.js` (tiszta; a harness miatt `dt` előtagú nevek): `dtAccepted` (a második helyes olvasattal), `dtMatch` (gépelésnél az adat romajija is: a kinyoubi kanája きにょうび lenne), `dtNaive` (a rendhagyó elem „szabályos” alakja: よんがつ, いちにち, いちふん, れいわいちねん; az életkornál és az időtartamnál az adatból), `dtOptions` (a NihonCore csapdái: a naiv alak, az azonos számlálójúak, a kategória többi olvasata; a relatív kifejezéseknél az azonos tövűek és toldalékúak), `dtBuildParts` / `dtBuildOptions` (számrész és egység; öt számrész, köztük a naiv alaké, négy egység, a perceknél ふん és ぷん), `dtExplain` (a szabály egy mondatban), `dtDiagnose` (rendhagyó olvasat, ugyanannak a kategóriának másik eleme, másik kategória, hiányzó kis っ, hiányzó hosszú hang, elírás). `practice.js`: a képernyő (`#screen-datetime`), a kör (`#screen-datetime-quiz`), a haladás a japán `globalStats.datetime`-ban (`items`: azonosító → egymás utáni helyes, helyes, hibás, nap; `totals` kategóriánként; `rounds`), a beállítások a japán `practiceOptions.datetime`-ban (`cats`, `input`: choice / build / type). Építésnél a nem építhető kifejezés választós. Minden válasz `logActivity`-vel a napi naplóba és a `studyDays`-be; súgóval helyes, de a sorozat nem nő |
| `js/ui/module-card.js` | V13.154: a modulok kártyája a NihonCore Modulok oldalának mintájára. `moduleCardHtml({ cls, onclick, icon, tone, phase, title, desc, meta })`: gomb, balra a kandzsi csempén (`tone`: green / coral), jobbra a kategória, a cím, a leírás és a haladás; `moduleListHtml(cards)`: a kártyák rácsa. V13.155: a szélén nyíl, a `tone` green / coral / blue / violet / amber. A belépők (`grammarEntryHtml`, `conjEntryHtml`, `counterEntryHtml`, `datetimeEntryHtml`, `lessonTestsCardHtml`) ezzel rajzolnak, a saját osztályukkal (`grammar-entry-btn` …). A Statisztika Dekiru-fülén a Lecke-zárások sor marad (`lessonTestsEntryHtml`) |
| `js/habit/home.js` | A Kezdőlap. V13.156: `renderHome()` a felhasználó terve szerinti sorrendben rajzol: fejléc és konzisztencia, a hét, Napi cél (a `todayPlan()` adataiból és a ma ismételt kártyákból: `reviewedToday()`, a `srs` / `srsRev` kártya `last === ma` és `reps > 1`), Ismétlés és Új szavak (`#home-actions`), Aktuális lecke (`renderCurrentLesson()`, tömör kártya), végül a Továbbiak (`renderHomeMore()`: `#home-more-rows` a lecke nehéz szavai, a lecke zárása, a makacs szavak, a JLPT-sor, a múlt hét és az ismétlési sor; a fejléc összefoglalója `#home-more-sum`). `toggleHomeMore()` nyit / zár, az állapot a `localStorage` `lexi_home_more` kulcsában. Párhuzamos statisztika nincs: minden szám a meglévő függvényekből jön |
| `js/features/practice-views.js` | V13.155: a Gyakorlás fül két nézete (`#practice-views` választó, `#practice-words`, `#practice-modules`; japán módban). `setPracticeView('words' | 'modules')` vált (csak a nézetet; a szűrők, a keresés és a kijelölés megmarad), `renderPracticeViews()` rajzol (a `renderDashboard` hívja), `practiceView()` a látható nézet. A Szavak nézet teteje `renderPracticePanel()`: a lecke gombja (`#pl-pick`, a lecke-szűrő menüjét a gomb alá nyitja: `toggleFilterMenu('lesson', '#pl-pick')`) és az Ismétlés / Új szavak indító (`todayPlan()` a habit/goal.js-ből, a Kezdőlappal közös); az `applyFilters` is hívja. A modulok vissza gombja és a körből módváltással kilépés `openPracticeModules()` (ui/screens.js); a `NAV_PARENT`-ben a modulok képernyői a `dashboard` alá tartoznak |
| `js/stats/grammar-stats.js` | V13.146: a japán Statisztika „Nyelvtan és ragozás” kártyája (`#grammar-stats-card`, más módban rejtve). Adatai a `grammarStatsSummary()` (features/grammar-practice.js: gyűjteményenként gyakorolható, begyakorolt, helyes, hibás; a legtöbbet rontott szerkezetek) és a `conjStatsSummary()` (conj/practice.js: begyakorolt alakok, `totals` csoportonként, a legtöbbet rontott ragozások). A „Gyakorlás ezekkel” a `practiceGrammarIds()` / `practiceConjIds()` körét indítja `origin: 'stats'`-szal |
| `js/features/grammar-screen.js` | V13.134: a Nyelvtan képernyő (`#screen-grammar`, a Gyakorlás alatt): N3 / Dekiru fül (`practiceOptions.grammarTab`), a sorok az olvasót nyitják; az eseményre frissül a lista és a Gyakorlás fül sora |
| `tools/` | fejlesztői eszközök, az app nem tölti be őket: KanjiVG feldolgozás, demó, a README képei, az azonos kanájú szavak listája (`homographs.mjs`, lásd lent) |

### Új függvény, amit HTML-ből hívsz

Ha egy `onclick="valami()"` új függvényt hív, tedd ki a `window`-ra a `js/main.js`
`Object.assign(window, { … })` listájában. A `tests/handlers.test.js` elbukik, ha kimarad.

### Kiadás

Minden kiadásnál együtt emeld a verziót: `index.html` (`?v=` a script / style linkeken),
`sw.js` (`CACHE_NAME`), `package.json` és a `js/main.js` fejléce. Új modul fájlnál vedd fel a `sw.js`
`STATIC_ASSETS` listájába is; a `tests/sw.test.js` elbukik, ha kimarad, vagy ha a lista nem létező fájlt tartalmaz
(egyetlen hiányzó fájl miatt a service worker nem települ, és az app nem működik offline).

## Azonos kanájú szavak (homográfok)

Az app a japán szavakat kana szerint azonosítja (`ja_<kana>`), ezért egy Dekiru-szó és egy azonos kanájú
`japanese_words.js` / `jlpt_n3_words.js` szó egy kártyát kap (`syncNewWords`, `js/core/storage.js`).

- **Ugyanaz a szó** (もくてき = 目的): a jelentés és az írásmód az N3 adatából jön. A szó Dekiru-szó marad
  (`source: 'dekiru'`), így a Statisztika lecke-nézete is számolja.
- **Más szó (homográf):** a Dekiru-rekordnak saját `kanji` mezője van, ami eltér a másikétól (いか: `kanji: '以下'`
  a 27. leckében, 烏賊 az N3-ban). A kártyán a lecke jelentése áll elöl, utána a másik szóé (mint az いる / かける
  több leckés jelentéseinél), az írásmód mindkettő (`以下・烏賊`); ami a leckében már szerepel, nem ismétlődik.
  Gépelésnél bármelyik írásmód jó. Jelenleg 12 ilyen szó van, kettő az 1. könyvben (かえる, くも).
- **Új adag után** (N3 vagy Dekiru): a `node tools/homographs.mjs` listázza a jelölt homográfokat és a gyanús,
  jelöletlen párokat (nincs közös szótő a két jelentésben). Ezeket kézzel kell átnézni, a legtöbb csak szinonima.
  A `--all` minden azonos kanájú párt kiír.
- **Témakörök:** a Dekiru-szavak címkéi betöltéskor az adatfájlból jönnek (V13.45 óta nem adódnak a mentett
  címkékhez), így egy címkejavítás a meglévő mentésekben is érvényes, külön migráció nélkül.

## Jelentés javítása (fordítás-ellenőrzés, V13.108 óta adagonként)

- **Dekiru-szó:** a betöltés a mentett jelentéshez fűzi az adatfájlét (`mergeText`), ezért egy javított rész mellett
  a régi is megmaradna. A régi rész a `js/core/storage.js` `MEANING_FIXES` táblájába kerül (kana → { régi rész: új rész },
  üres új rész = törlés), a `tests/meaning-audit.test.js` pedig egy régi mentéssel ellenőrzi.
- **N3, alapszótár és angol szó:** a jelentés betöltéskor az adatfájlból jön, elég az adatot javítani. Az angol szó
  (`en`) vagy a kana elírása viszont az azonosítót változtatja: az a `RENAMED_WORDS`-be kerül (V13.110 óta az
  `english` ága is működik, `en_` előtaggal), és a szó példamondatában is át kell írni. Egy angol szó csak egyszer
  szerepelhet az adatban (a teszt ellenőrzi); a korábban kétszer mentett példányokat a betöltés egyesíti.
- **Azonos Dekiru- és N3-szó** (nem homográf): a kártyán az N3 jelentése látszik, a leckéé nem. Ha a lecke egy
  jelentést hozzátesz (えらい: magas rangú, わかれる: elbúcsúzik), azt az N3 adatba kell felvenni (V13.109).
- Ha a szónak példamondata van, a fordítását is a javított jelentéshez kell igazítani.
- **Kandzsi** (V13.133, mind az 1715 átnézve): a jelentés betöltéskor mindig a `kanji_data.js`-ből jön, elég az adatot javítani.
  Két kandzsinak nem lehet azonos jelentése, mert a magyarból választós kérdésnél mindkettő helyes válasz lenne
  (a `tests/kanji.test.js` ellenőrzi); a közeli párokat a második jelentés különbözteti meg (夕 alkony / este, 晩 este / éjszaka).

## Felhő adat (Firestore)

Minden a `users/{uid}/data/` alatt van (a Firestore szabály ezt a gyűjteményt engedi a saját felhasználónak):

| Dokumentum | Tartalom |
|---|---|
| `v2_manifest` | kis index: `updatedAt` + minden rész hash-e; a többi eszköz ezt figyeli |
| `v2_{mód}_meta` | statisztika, napi feladatok, saját listák |
| `v2_{mód}_w0` … `w7` | a gyakorolt / saját szavak, azonosító szerint 8 részre osztva |
| `snapshot` | a V13.3-ig használt egyetlen dokumentum; csak migrációhoz és biztonsági mentésnek marad meg |

Mentéskor csak a megváltozott részek íródnak, egy atomi batch-ben a manifesttel együtt. Egy rész
jóval 1 MiB alatt marad (N3 szintű adatnál kb. 200 KB). Az első V13.4-es szinkron eszközönként
egyszer a régi `snapshot`-ot is megnézi, és ha az frissebb (egy még régi verziójú eszköz írta),
abból migrál.

## Ismétlésütemezés (SRS)

Anki-szerű: minden tanult szó `stats.srs` mezőjében él a következő esedékesség (`due`), a stabilitás
(`s`, nap), a nehézség (`d`, 1-10), az utolsó ismétlés napja, az ismétlések és visszaesések száma.
A stats-szal együtt mentődik és szinkronizálódik.

- **Algoritmus:** FSRS-5 az alapértelmezett paraméterekkel, 90%-os célzott megtartással, napi felbontással.
- **Új szó:** a tanuló kártyán a "Tudom" csak elkezdi a szót (`stats.introducedAt`, Tanulás alatt); ez a dátum számít a napi penzumba. V13.97 óta ismétlőkártyát nem ad: kártyája csak megtanult szónak van. A régebbi "Tudom"-kártyákat a még meg nem tanult szavakról a `dropLearningCards()` veszi le betöltéskor és felhő szinkron után (`seedSrsAll`); a kézi szüneteltetés jelzője marad.
- **Ismétlés:** Újra / Nehéz / Jó / Könnyű; az Újra még ma visszajön. Egy alkalom legfeljebb 20 kártya.
- **Ismétlés módja (V13.31):** `globalStats.reviewStyle` módonként: `type` (alap) / `choice` / `self` / `mixed` (kártyánként véletlen). Gépelésnél és választásnál az app dönti el, tudtad-e: helyesnél Nehéz / Jó / Könnyű, hibásnál Újra ("Elírás volt" után mégis értékelhető). Az ellenőrző a `js/core/answer.js` (`checkMeaning`, `checkJapanese`), a Gépelős gyakorlás is ezt használja.
- **Fordított kártyák (V13.31):** `stats.srsRev`, saját FSRS-ütemezéssel; a sorban `r:<id>` kulccsal. Japán és angol módban, ha az eredeti kártya köze legalább 7 nap; módonként naponta legfeljebb 5 új (`seedReverseCards`, a napi számláló a `globalStats.reverseSeeded`-ben, így szinkronizálódik). Betöltéskor és az ismétlés indításakor jönnek. Fordított kártyát csak megtanult szó kap.
- **Megtartási arány (V13.31):** egy kártya első mai értékelése a napi naplóba kerül (`globalStats.daily[nap].r / rp / rm / rmp`: összes, elsőre tudott, ugyanez a 21+ napos közű kártyákra). A Statisztika 30 napot mutat (`computeRetention`).
- **Megtanult:** V13.97 óta csak a szabad gyakorlásból (lásd lent). A V13.27 és V13.97 között két egymás utáni sikeres ismétléssel megtanult szavak `stats.learnedAt` dátuma megmarad, ezek továbbra is megtanultak.
- **Szabad gyakorlás:** az ötödik egymás utáni helyes kvíz- / gépelős / mondat- / hallás válasznál a szó megtanult (`stats.practiceLearnedAt`), bekerül a JLPT-haladásba, és Jó értékeléssel új ismétlőkártyát kap (a szüneteltetetthez nem nyúl). A kör végén Nehéz / Jó / Könnyű gombbal átállítható (`setLearnedRating()`, 1, 3 vagy 16 nap); ha nem választasz, marad a 3 nap. A szüneteltetett kártya nem jön vissza magától. Kártyás szónál a hibás válasz holnapra hozza az ismétlést; a helyes válasz nem tolja ki. Az 5 találat alatti próbálkozás nem hoz létre kártyát, így egy véletlenül kiválasztott, későbbi lecke szava nem kerül az ismétlésbe.
- **Gyakorlásból megtanult, kártya nélküli szavak:** a V13.27 előtt ezeknek nem volt kártyájuk. Betöltéskor módonként legfeljebb napi 5-tel, a leginkább felejtettel kezdve beosztja őket (`seedPracticeBacklog()`).
- **Már tanult szavak:** betöltéskor (és felhő szinkron után) a még ütemezés nélküli tanult szavakat a meglévő
  eredményekből becsülve beosztja; a lemaradtakat napi adagokra (min. 15/nap, legfeljebb 3 hét).

## Kiejtés

`js/practice/tts.js`. Minden nyelv a Google-hangon szól (`translate_tts`), egy rejtett, azonos eredetű keretben létrehozott `<audio>` elemen, mert a szolgáltatás 404-et ad, ha a kérés más oldal címét viszi Referer fejlécben.

- **Nem gyorsítótárazható:** a válasz `no-store`, és nincs CORS-fejléc, így előre letölteni, blobként tárolni vagy offline menteni nem lehet: minden kimondás hálózati kérés.
- **Tartalék:** hiba (0,3 mp szünettel) vagy 2,5 mp csend után egyszer újrapróbálja, utána a készülék beszédmotorja jön, de csak akkor, ha van a nyelvhez hangja (különben csend és egy egyszeri értesítés). Elutasított lejátszásnál és kapcsolat nélkül nincs újrapróbálás.
- **Hangkimenet (nem iOS):** szünet után a kimenet ébredése elnyelné a szó elejét, ezért egy AudioContext -100 dB-es jele nyitva tartja, és ha aludt, az indítás 250 ms-ot vár. 30 mp tétlenség vagy háttérbe kerülés után elalszik. iOS-en nem fut: ott a némító kapcsoló és a Zene mellett beállítás miatt más a helyzet, és a kiejtés jól működik.
- **Hibakeresés a készüléken:** a Profil alján ötször a verziószámra koppintva a diagnosztika a kiejtést is mutatja: online-e, a hangkimenet állapota, nyelvenként hány hang van, és az utolsó kimondások (melyik hang szólt, hány ms alatt, miért váltott).

## JLPT haladás

- **Viszonyítás:** a JLPT általános, halmozott célszámai: N5 800 / 100, N4 1500 / 300, N3 3750 / 650 (szó / kandzsi).
  Az N5-N3 szintű szavak együtt számítanak.
- **Elkezdett:** a "Tudom" után, gyakorlásra vár (`isStartedWord`), ismétlőkártyája nincs; kikerül az új szavak közül, a Gyakorlásban "Tanulás alatt". **Megtanult:** lásd az SRS szakaszt (`isLearnedWord`). **Rögzült:** az ismétlési köz (a stabilitásból, `intervalFor(s)`) legalább 21 nap;
  ugyanez a definíció a Statisztika érettség-sávjában és KPI-jában.
- **Mérföldkövek:** a megtanult szavak töltik, az elkezdettek nem; az elérés dátuma a k-adik megtanult szó dátuma. A jelzés a tanulás és az ismétlés végén is megjelenik.
- **Radikálok:** a kandzsik sorrendjéhez és megnyílásához elég az elkezdett radikál (`knownRadicals`), a lecke és a haladás viszont megtanult radikált számol.
- **Célidőpont:** `appData.japanese.globalStats.jlptGoal` (szinkronizált), alapból 2027-07-04.

## Kandzsi vonássorrend (KanjiVG)

- **Forrás:** [KanjiVG](https://kanjivg.tagaini.net) (© Ulrich Apel), **CC BY-SA 3.0**. A `kanjivg/*.json` fájlok
  ebből származnak, ezért ugyanezen licenc alatt állnak; a forrásmegjelölés a Profil képernyő Források részén van.
- **Formátum:** szintenként egy JSON: `{ "日": [[útvonal, x, y], …] }`, vonásonként az SVG útvonal (109×109-es rács)
  és a sorszám helye. Csak a `kanji_data.js` kandzsijai kerülnek bele (összesen kb. 1,7 MB).
- **Újragenerálás** (új kandzsi a `kanji_data.js`-ben, vagy új KanjiVG kiadás): töltsd le a KanjiVG kiadását
  (`kanjivg-*-main.zip` a GitHubról), csomagold ki, majd

  ```bash
  node tools/build-kanjivg.mjs <kicsomagolt mappa, amiben a kanji/ van>
  ```

  Utána léptesd a `sw.js` `KANJIVG_CACHE` nevét, különben a telepített appok a régi fájlokat tartják meg.
  A `tests/kanji.test.js` elbukik, ha egy kandzsinak nincs vonássorrendje.
- **Kanák** (V13.140): a `kanjivg/kana.json` külön eszközzel készül, ehhez elég a KanjiVG `kanji/` mappájából a 148 kana
  SVG-je (a kódjuk a `js/kana/data.js` jeleiből jön; a mostani fájl a `r20250816` kiadás
  `raw.githubusercontent.com/KanjiVG/kanjivg/r20250816/kanji/<kód>.svg` fájljaiból):

  ```bash
  node tools/build-kana-strokes.mjs <mappa, amiben a kanji/ van>
  ```

  A `tests/unit/kana-writing.test.js` ellenőrzi, hogy minden kana benne van, a tankönyvi vonásszámmal.
- **Betöltés:** a szint fájlja az első ilyen kandzsi kártyánál töltődik le, a többi a háttérben (adatforgalom-kímélő
  módban nem). A kana nem indítja a kandzsi-fájlok letöltését; a `kana.json` a Kana mód Kezdőlapjának megnyitásakor
  töltődik le előre (`warmKanaStrokes`), hogy az írás offline is menjen.
  A service worker külön, verziófüggetlen cache-ben tartja, így az app frissítése nem törli.

## Kandzsi írásgyakorlás

A Gyakorlás dokk „Írás” típusa, csak kandzsi módban (`js/practice/writing.js`; a motor `finishWriting()` függvénye pontoz).

- **Illesztés:** a megrajzolt vonás és a KanjiVG útvonala egyaránt 24 pontra mintavételezett vonal. Egy vonás akkor jó,
  ha a kezdőpont, a végpont és az átlagos távolság a tűrésen belül van (`TOL`, a vonás hosszával nő), és az iránya egyezik.
  Ha egy későbbi vonásra jobban illik, az sorrendhiba; ha megfordítva illik, irányhiba.
- **Tűrések:** mind az 1715 kandzsi 17 641 vonásán bemérve; a `tests/unit/writing.test.js` összesítő tesztje őrzi
  (pontos vonás: nincs elutasítás; fordított irány: 0,5% alatt; a következő vonás elfogadása: 1% alatt). Ha a `TOL`
  értékeit állítod, ezt a tesztet nézd.
- **Eredmény** (`writingResult()`): hibátlanul vagy legfeljebb két javítással kész = helyes válasz. Segítséggel (a gombbal,
  vagy mert ugyanaz a vonás kétszer nem sikerült), kettőnél több hibával vagy a Nem tudommal = hibás, a szó a következő
  körbe kerül. A Körvonal mellett rajzolt kandzsi átrajzolás: nem pontozott.
- A rajzfelület az ujj vonalát mutatja; elfogadáskor a szabályos vonás kerül a helyére, így a kész kandzsi mindig szép.
- **Kanák** (V13.140, Kana mód, „Írás” kérdésfajta): ugyanez az illesztő, változtatás nélkül. A 148 kana mind a 433 vonásán
  bemérve (`tests/unit/kana-writing.test.js`): a pontos és a kissé elcsúszott vonás mindig jó, a következő vonás sosem
  fogadható el a mostani helyett, fordítva rajzolva csak a félzöngés-jel (゜) kis köre jó (kör, nincs iránya). Az összevont
  hangok (きゃ) két jelből állnak, ezeket az írás kihagyja (`isWritable`); a lapjukon a két jel vonássorrendje látszik.

## Heti összefoglaló

A Statisztika alképernyője (`js/stats/week.js`), hétfőtől vasárnapig számol, hetenként lapozható.

- **Számok:** a napi naplóból (`globalStats.daily`) és a szavak `learnedAt` / `practiceLearnedAt` dátumából; az előző
  héttel a `summarizeWeek()` ugyanazt a számítást futtatja le.
- **Még bizonytalan:** a héten elrontott és azóta nem javított szavak (kvízhiba után 0 a sorozat, vagy visszaesés az
  ismétlésben, és a köz legfeljebb 1 nap). A „Gyakorlás ezekkel” kijelöli őket a Gyakorlás fülön.
- **Belépés:** egy sor a Statisztika tetején (ez a hét), és egy sor a Kezdőlapon a lezárt múlt hétről, amíg meg nem
  nézted (`globalStats.weekSeen`).

## Demó és a README képei

- **`tools/demo.html`:** az igazi `index.html`-t tölti be, de a tárolók memóriabeli másolatok (`tools/demo-storage.js`),
  a felhő szinkron kimarad, service worker nem települ, és a `tools/demo-seed.js` kb. 110 napnyi, rögzített
  véletlenszám-magból generált előzményt tesz az állapotba. A böngésző tárhelyébe semmit nem ír; újratöltéskor minden
  elölről indul. Kapcsolók: `?theme=light`, `?seed=7` (más előzmény), `?quiet` (nincs értesítés).
- **`tools/demo-shots.js`:** a `?shot=…` egy-egy jelenetet állít be (pl. megfordított kártya, félig megrajzolt kandzsi),
  megállítja az animációkat, és jelzi, hogy a kép elkészíthető.
- **`tools/showcase.html`:** négy telefonkeret egy képen, mindegyikben a demó egy jelenete (`?row=1`, `?row=2`).
- **A README képeinek újragyártása** (felületváltozás után):

  ```bash
  npm run serve                  # egy másik terminálban
  node tools/readme-shots.mjs    # docs/readme/igy-nez-ki-1.webp és -2.webp
  ```

  A szkript egy fej nélküli Edge-et vagy Chrome-ot indít ideiglenes profillal, és a DevTools protokollon át fényképez;
  külön csomag nem kell hozzá. A képeken a „ma” az előállítás napja, ezért a dátumok és a hét napjai változnak.

## Tesztek

- **`tests/golden.test.js` – golden master.** A `tests/golden/expected.json` az app kimenete rögzített
  idő és véletlenszám mellett (szűrők, új szavak, Kezdőlap, gyakorlás, tanulás, statisztika, mentési
  formátum); eredetileg a V13.2-es, még egyben lévő `app.js` kimenete, amivel a modulokra bontás pontosan
  egyezett. Szándékos viselkedésváltozásnál: `UPDATE_GOLDEN=1 npx vitest run tests/golden.test.js`, majd a
  `git diff`-ben ellenőrizd, hogy **csak** a szándékolt rész változott.
- **`tests/handlers.test.js`** – minden kirajzolt inline eseménykezelő létező függvényt hív.
- **`tests/unit/`** – egységtesztek a mag logikára (dátumok, napi napló, statisztika, új szavak) és a felhő
  tárolóra (felosztás, migráció, csak a változott rész írása, két eszköz, méret).
- **`tests/data.test.js`** – az N3 szókincs ellenőrzése: minden mező kitöltve, a romaji egyezik a kanával
  (`tests/harness/kana.js` átalakító), és egyetlen kana sem ütközik a meglévő szavakkal (az app kana alapján egyesít).
- **`tests/unit/jlpt.test.js`** – mérföldkövek, halmozott számolás, rögzült, tempó és előrejelzés.
- **`tests/kanji.test.js`** – a kandzsi adatbázis: nincs duplikátum, az olvasatok tiszta kanák (on: katakana,
  kun: hiragana), a romaji minden része egy olvasatból jön, és minden kandzsinak megvan a vonássorrendje.
- **`tests/unit/strokes.test.js`** – a vonássorrend modul jsdomban: rajzolás, időzítés, újrajátszás, csökkentett mozgás.
- **`tests/unit/writing.test.js`, `tests/writing-practice.test.js`** – a vonásillesztő (pontos, hanyag, fordított,
  rossz sorrendű vonások; összesítés minden kandzsin) és egy teljes írásgyakorló kör az appal.
- **`tests/unit/week.test.js`** – a heti számítások: hétkezdet, aktív napok, megtanult szavak, bizonytalan szavak, JLPT változás.
- **`tests/sw.test.js`** – a service worker előtöltési listája: minden fájl létezik, minden modul benne van.
- **`tests/unit/srs.test.js`, `tests/review.test.js`, `tests/learn-srs.test.js`** – FSRS számítások,
  ütemezés, beosztás; az ismétlés a Kezdőlaptól az összegzésig, és a "Tudom" (kártya nélkül) a teljes appal.
- **`tests/unit/answer.test.js`, `tests/review-typed.test.js`** – a hibatűrő ellenőrző; gépelős, választós, vegyes és fordított ismétlés a teljes appal, a megtartási arány számolása.
- **`tests/unit/option-attrs.test.js`** (V13.144) – a válaszgomb attribútumai: a magyar / angol lehetőség sima gomb, a japán `lang="ja"`, az egyetlen írásjegy `opt-char` is; a szöveg nem kerül az attribútumba.
- **`tests/review-romaji.test.js`** (V13.142, V13.143) – az ismétlő és a tanuló kártya elején a romaji rejtve, a szem gomb (`toggleRomajiPeek`) felfedi és elrejti, a gombon kezdődő koppintás nem fordít, a következő kártya rejtve indul; gépelésnél nem válaszol és a mezőhöz nem nyúl; a hátoldalon és a fordított kártya válaszában a romaji ott van; a választós ismétlés rácsának osztályai. Az egy képernyőre férést (V13.143) a jsdom nem méri: böngészőben ellenőrizve négy telefonméreten (393×852 és 375×667 kezdőképernyőről, 393×659 Safariban, 412×780 Androidon) minden ismétlési módban, helyes és hibás válasz után is.
- **`tests/word-notes.test.js`, `tests/word-info.test.js`** – a jegyzetek létező szóhoz és létező kapcsolódó szóhoz tartoznak, rövidek; az „i” gomb, a Figyelj sor, a lap (lapozás, vissza, Escape) és a hibás válasz utáni magyarázat a gyakorlásban és az ismétlésben.
- **`tests/lesson-test.test.js`** – a Lecke-zárás: csak teljesen megtanult lecke zárható, melyik leckét ajánlja a Kezdőlap, a Lecke-zárások lista és részletek (hiányzó szavak, gyakorlás velük, hallás kapcsoló), minden szó egyszer, hallás nélkül három kérdésfajta, a toldalékos szó nem gépelős, a válaszok nem változtatják a szavak adatait, a kör vége (Még nem ül a kérdésfajtával, mentett eredmény előzménnyel, a második kör nem írja felül), a régi, előzmény nélküli eredmény folytatása, a Gyakorlás fül sorai, a lezárt lecke a menüben és a Statisztikában, sima gyakorlásban a válasz továbbra is tanít.
- **`tests/course-data.test.js`, `tests/grammar.test.js`** (V13.148) – a leckék adatai (57 lecke sorban, kötelező részek, kérdések négy különböző lehetőséggel, olvasmány, jelölés: furigana, hullámvonal, csak `<b>` / `<i>`) és az index frissessége; a Gyakorlás fül sora, a betöltés és a hiba, a lapok (áttekintés, párbeszéd romajival és csak japánul, szabály táblázattal, példák, gyors kérdés tiltással és billentyűvel, Tartalom, összefoglaló, Befejezés), a folytatás a legutóbbi lapon, az előkészítő és a kiegészítő leckék, több lecke és angol mód esetén nincs nyelvtan. A `tests/harness/boot.js` a `course/` kéréseket a lemezről szolgálja ki; a `tests/harness/course.js` megvárja a betöltést (`courseReady`) és végiglapoz (`finishReader`).
- **`tests/course-quiz.test.js`** (V13.149) – a lecke körei: az olvasó „Ellenőrizd magad” lapja, az ellenőrző kör (6 saját + 4 generált kérdés, négy különböző lehetőség), rossz válasz és Nem tudom, billentyűk (1–4, Enter, Escape), az összesítő (8 / 10, a hibák listája, a gombok), az eredmény a `courseRounds`-ban, Hibáim újra (nem eredmény), hallás utáni kör (lejátszás, leírva kérésre), vissza az olvasóba (a sorok állapota), olvasás (a szöveg minden kérdés fölött, a fordítás az összesítőben), az előkészítő lecke (csak a saját kérdései), N3 és betöltetlen lecke. **`tests/unit/html-ids.test.js`** (V13.149) – az `index.html` azonosítói egyediek (a jsdom a duplikált id-t nem jelzi).
- **`tests/conj-core.test.js`, `tests/unit/conj-engine.test.js`** (V13.150) – a Ragozó átvétele: az Alapigék témái (alapból kettő, az utolsó nem kapcsolható ki), a műveltető-szenvedő csoport, az Építés (csak építhető alakok, a gombok, a letiltott Ellenőrzés, rossz tő, Enter), a súgó (tő, toldalék, a súgós helyes válasz nem növeli a sorozatot), a hiba felismerése a felületen (ál-ru-ige, hiányzó zöngésítés, a jelek kiemelése, a példamondat), alakonként a kör végén, a Statisztika az alapigék kulcsával; a motorban a műveltető-szenvedő alak és a rövid alakja, a tő + toldalék, az Építés lehetőségei, minden hibafajta, a jelenkénti eltérés, és mind a 168 alapige minden alakja.
- **`tests/conj-adj.test.js`, `tests/unit/conj-engine.test.js`** (V13.151) – a Melléknév modul átvétele: az Alapszavak két címkéje és a melléknév-témák száma, a figyelmeztetés melléknév-csoport nélkül, a csak melléknév-csoportos kör; a típuskérdés (két gomb, típus nélküli címke, a szabály, a megjegyzés, a példamondat, a haladás `きれい|type` kulccsal, gépelésnél is gombok, 1-es billentyű), a „dewa”, a じゃありません változat kiírása, a súgó és a melléknév-tévesztés gépelésnél, az いい két töve és a いい-kivétel Építésnél, a hiányzó な, Építéskor nincs típuskérdés, a Statisztika a melléknév kulcsával; a motorban minden udvarias alak és változat, a főnév előtti alak csak na-melléknévnél, a csapdák, a típuskérdés, az Építés lehetőségei, minden melléknév-hiba, és mind a 149 alapmelléknév minden alakja.
- **`tests/counter.test.js`, `tests/unit/counter-engine.test.js`** (V13.152) – a Számlálók: a belépő sor a Ragozás után, a kategóriák és az alapból bekapcsolt kilenc számláló, az utolsó nem kapcsolható ki, az Olvasatok (a rendhagyók kiemelve, a tárgyak); választós kör (a kártya, a hibás válasz visszajelzése, a napló, a haladás `hon|3` kulccsal, számlálónként, hibásak újra), két lépés (legalább négy számláló, számláló nélkül nincs ellenőrzés, a rossz számláló felismerése), gépelés (előnézet, a naiv alak felismerése a jelek kiemelésével, súgó, a további számláló elfogadva és kiírva), begyakorolt, angol mód; a motorban az adat (12 / 5 / 102), az olvasatok, a változatok, az írott és a naiv alak, a magyarázatok, a csapdák, minden hibafajta, és minden tárgy minden számára négy különböző lehetőség egy elfogadottal.
- **`tests/counter-alt.test.js`** (V13.152 hibajavítás) – a további számláló (ペン: 本 vagy つ): a haladás a használt számlálóé (`hon|3` és `tsu|3` egymástól függetlenül, súgóval nem nő a sorozat, a hibás válasz a használt számláló sorozatát nullázza, a tárgyhoz nem illő számlálónál a kérdésé), a választós mód; a visszajelzés a használt számlálóé (つ-val みっつ helyes; いちつ → Helyesen: みっつ a つ szabályával és leírásával, a 本 nélkül; さんつ, みつ, ひとつ felismerése a つ szerint; さんまい a 枚 alakja; 本-val みっつ eltérés), gépelésnél a beírt alakból felismert つ, az elsődleges számláló változatlan, a kör vége és a felolvasás. A `tests/unit/counter-engine.test.js`-ben az `interpretAnswer`, az `attemptedCounter` és a `diagnose` mért számlálóval, minden további számlálóra.
- **`tests/datetime.test.js`, `tests/unit/datetime-engine.test.js`** (V13.153) – a Dátum és idő: a belépő sor a Számlálók után, a tíz kategória és az alapból bekapcsolt négy, az utolsó nem kapcsolható ki, az Olvasatok (a rendhagyók kiemelve); választós kör (a kártya, a hibás válasz visszajelzése, a napló, a haladás kifejezésenként és kategóriánként, hibásak újra, 1–4 és Escape), Építés (két rész nélkül nincs ellenőrzés, a naiv alak felismerése, a részek jelölése, a nem építhető választós, ふん / ぷん), gépelés (előnézet, a naiv alak felismerése, az adat romajija, kétlépcsős súgó, a második helyes olvasat elfogadva és kiírva), begyakorolt, angol mód; a motorban az adat (10 / 289, egyedi olvasatok), a naiv alakok, az elfogadott olvasatok, a névelő, a csapdák, az Építés részei és lehetőségei minden építhető elemre, a szabályok, minden hibafajta, és minden elemre négy különböző lehetőség egy elfogadottal.
- **`tests/module-cards.test.js`** (V13.154, V13.155) – a Modulok nézet: a mondat, az öt kártya sorrendje, ikonja és csempeszíne, kategóriája és belépője, minden kártyán leírás, haladás és nyíl emoji, gondolatjel és felkiáltójel nélkül; a modulok képernyőin a Gyakorlás pont világít, a vissza gomb „Vissza: Modulok” és a Modulok nézetbe visz; a Statisztikában a Lecke-zárások sor marad.
- **`tests/home.test.js`** (V13.156) – az új Kezdőlap: a szekciók sorrendje, a fejléc (h1, SVG láng), a Napi cél számai a `todayPlan()`-ból és a ma ismételt kártyákból, az Ismétlés és az Új szavak gombja (osztály, indítás, ikon, nyíl, felirat), a tömör leckekártya, a Továbbiak (alapból zárva, összefoglaló, nyitás, megmaradó állapot fülváltás után, a napi feladatok és az ismétlési sor benne), írásjel-szabály (felkiáltójel, gondolatjel nincs), esedékes nélkül az Új szavak a fő gomb, angol módban leckekártya nélkül a forrással.
- **`tests/practice-views.test.js`** (V13.155) – a Gyakorlás fül választója: négy alsó menüpont, alapból Szavak, a Szavak nézet sorrendje (lecke, a lecke sorai, indítók, keresés, lista), a lecke gombja (minden lecke, egy lecke a címével, 2. könyv, a megtanult szavak és az akadálymentes felirat; a menü a gomb alá nyílik), az indítók a `todayPlan()` adataival (esedékes kártyával az Ismétlés elöl), a nézetváltás megtartja a leckét, a keresést, a szószámot és a kijelölést, a nézet a munkamenetben megmarad, angol módban nincs választó és lecke gomb.
- **`tests/unit/kana-writing.test.js`, `tests/kana-writing.test.js`** (V13.140) – a kana vonásadatok (mind a 148 jel, tankönyvi vonásszám, zöngés +2, félzöngés +1), a vonásillesztő minden kana-vonáson, az írás kérdései (az összevont hangok nélkül); a teljes appal: az Írás kapcsoló, egy kör valódi vonásokkal (hibátlan, Nem tudom, körvonalon átrajzolva), az összesítés, a statisztika sora, a kana lapja (egy és két jel) és a sor írása, ami a Kezdőlapra tér vissza.
- **`tests/unit/kana-data.test.js`, `tests/kana.test.js`** (V13.139) – a kana adatok (107 jel írásonként, csoportok, katakana pár, gépelés tűrése, a rossz válaszok jelöltjei); a Kana mód: tábla, gyorsválasztó, kérdésfajták, válogatás, egy teljes kör választós és gépelős kérdésekkel, hibásak újra, megtanult 3 egymás után, statisztika, a Profil rejtett beállításai, és hogy a konzisztencia és a napi napló érintetlen.
- **`tests/unit/grammar-match.test.js`, `tests/grammar-practice.test.js`** (V13.141) – a kereső (az N3 minden szerkezete gyakorolható, a leckékkel összesen legalább 330; ragozott alak, furigana, kivételek, üres hely és kiemelés HTML-je); a teljes gyakorlás: az olvasó végi gomb, kör egy egységből (napló, konzisztencia, mentett kör, hibásak újra), a Megnézem és az Escape, begyakorolt 3 egymás után, a panel (elolvasott, kiegészítés, Dekiru, jelentés), angol módban nem indul. V13.147: több részes minta sorozatként (szegmensek, egy vagy két üres hely, ～か ～か csak szóhatáron), az általános végződés magában nem találat; kiegészítésnél a címke válasz előtt nem árulja el az egységet.
- **`tests/unit/conj-engine.test.js`, `tests/conj.test.js`** (V13.145) – a motor (u-ige hangváltozásai, kivételek, ru-ige, する, くる, melléknevek, a tő a bejegyzésből, kandzsis alak, magyarázat, csapdák, és a szótár mind az 1000-nél több ragozható szaván: minden alak kana, van magyarázat és legalább három csapda); a teljes folyamat: belépő sor, alakcsoportok, gépelős kör romajival és kanával, élő előnézet, napló és konzisztencia, a szavak adatai változatlanok, hibásak újra, választós kör, begyakorolt, angol módban nem indul. A `tests/handlers.test.js` V13.145-től 120 mp-es korlátot kap (az összes képernyőt bejárja, párhuzamos futásban lassú).
- **`tests/grammar-stats.test.js`** (V13.146) – a Statisztika kártyája: angol módban rejtve, japánban adat nélkül egy mondat; egy rontott és egy begyakorolt szerkezet, illetve ragozás után a pontosság, a begyakorolt számok, a legtöbbet rontottak; a két „Gyakorlás ezekkel” kör a rontottakból, és mindkettő a Statisztikába tér vissza.
- **`tests/grammar-n3.test.js`, `tests/grammar-screen.test.js`** (V13.134) – az N3 adat (egyedi témakörök, pontonként legalább két példa, hossz, írásjelek, minden kandzsin furigana, a magyar szövegben nincs kandzsi, nincs ismétlés a leckékkel); a Nyelvtan képernyő (belépő sor, N3 és Leckék fül, csoportok, sorok), az N3 olvasó (cím, címke, ruby, témakörök közti lépés) és az elolvasva jelölés.
- **`tests/homographs.test.js`** – a homográfok (いか, だい, かい, かえる, くも …) a lecke jelentésével és mindkét írásmóddal, a régi mentés helyreállása (felülírt jelentés, téves címkék), és a `tools/homographs.mjs` besorolása.
- **`tests/data.test.js`** (V13.33 óta) a kana mezőben latin betűt sem enged (elgépelés); az így javított szavak a `RENAMED_WORDS`-be kerülnek, hogy a haladás átköltözzön. V13.108 óta a Dekiru 1. könyv minden rekordja teljes és a saját leckéjében van.
- **`tests/meaning-audit.test.js`** – a fordítás-ellenőrzés javításai: a régi mentett jelentés a betöltéskor a javítottra cserélődik, nem ismétlődik, és a lecke nélkül maradt szó a leckéjébe kerül.
- **`tests/unit/counters.test.js`, `tests/stats-shortcuts.test.js`** – mit számol a számlálószó; a Statisztika szólistájából gyakorlás, a JLPT-kártya két sora, a heti sor hét napja, és a számlálószó-címke a tanuló, a gyakorló és a 3D kártyán.
- **`tests/tts.test.js`, `tests/tts-android.test.js`** – a hangútvonal: Google-hang, újrapróbálás, nyelvhez illő tartalék, a hangkimenet ébren tartása, napló.
- **`tests/flashcard-fit.test.js`** – a 3D kártya főszövegének méretosztálya (`is-long` / `is-very-long`, latin és kana küszöbök, kandzsi mód), a `.fc-body` szerkezet (a sarokelemek kívül), és hogy a `style.css` ugyanezeket az osztályneveket használja.
- **`tests/learned-rule.test.js`, `tests/practice-card.test.js`** – a "Tudom" csak elkezd, kártyát nem ad, a régi "Tudom"-kártya lekerül; az ötödik gyakorlási találat tesz megtanulttá és ad kártyát, a kör végén értékelhető; a régi szavak napi adagban jönnek.
- Egy tesztfájl a `bootApp()`-ot csak egyszer hívhatja (az adatfájlok globális konstansai miatt).
- **`tests/setup/settle-timers.js`** (V13.50) – minden tesztfájl végén 700 ms-ot vár, hogy az app rövid időzítői (kiejtés 300 ms, Tovább gomb 500 ms) még élő környezetben fussanak le. Nélküle időnként „window / document is not defined” kezeletlen hiba jött a lebontott jsdom-ból, miközben minden teszt átment.
- **`tests/cloud-sync.test.js`** – a valódi `firebase-sync.js` a teljes appal, memóriabeli Firestore-ral
  (`tests/fakes/`; a `vitest.config.js` a Firebase CDN importokat ezekre cseréli).
