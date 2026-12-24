# LexiLearn: Spanyol A1–A2, technikai audit

**Állapot (2026-12-24): audit, kódmódosítás nélkül.** A fejlesztői ág `b9f65eb` állapotán készült, a fájl- és sorszámok arra vonatkoznak.
Az 1a fázis azóta a 2. pont helyeit egy közös leírásba vonta össze (lásd ott), az 1b pedig megépítette a külön adatkört (5. pont). A `main` (`162edd9`) és a kiadott app
változatlan. A tanterv: [SPANYOL-TANTERV.md](SPANYOL-TANTERV.md), a termékspecifikáció és a döntések:
[SPANYOL-SPECIFIKACIO.md](SPANYOL-SPECIFIKACIO.md).

A kényes pontokat a repón kívüli, eldobható másolatokban ki is próbáltuk. Ahol „mérve” áll, ott szám van mögötte, nem becslés.

## Röviden

- **A felhasználó előzetes auditja helytálló**, minden száma egyezik a kóddal (1. pont).
- **A spanyol nem vehető fel egyszerű ötödik módként.** Ha a mostani közös tárolóba kerül, egy régebbi verziójú eszköz vagy ablak a
  spanyol haladást eltünteti: a felhőben a harmadik eszköz 20 körből 20-szor nem látta, a készüléken a régi ablak mentése törölte (mérve).
- **Külön tárolással a gond megszűnik:** saját helyi kulcsokkal és saját felhőjegyzékkel 20 körből 0 veszteség, 0 fölösleges írás, és a
  japán, angol dokumentumok változatlanok (mérve).
- **Az FSRS és a legtöbb közös motor változtatás nélkül használható.** A japán gyakorlómodulok viszont nem: ezekből a minta vihető át,
  a kód nem.
- **Három helyen a mai működés spanyolul hibás lenne:** a válaszellenőrzés (a „hablo” és a „habló” ma ugyanaz), a felolvasás (japán hangon
  szólna, és a sima `es` kód nem a spanyolországi kiejtést adja) és a fordított kártyák korlátja (kevés a 700–900-as célhoz).
- **A Firestore-szabályokhoz nem kell nyúlni.**

## 1. Az előzetes audit ellenőrzése

| Állítás | A kódban | Eredmény |
|---|---|---|
| Nyelvválasztó: angol és japán | `js/ui/nav.js:11` `NAV_LANGS`, `js/core/state.js:54` `LANG_AREAS` | igaz |
| Felhőszinkron: angol, japán, kandzsi, radikál | `js/app/cloud-store.js:21`, `firebase-sync.js:74` és `:217` | igaz, de a lista két fájlban három helyen áll |
| Mentés, visszaállítás: ugyanez a négy mód | `js/core/backup.js:9` | igaz |
| Tanulási út: 296 lépés, 53 fejezet, japánhoz kötve | `js/path/data.js` | igaz: 131 lecke, 58 nyelvtani minta, 58 mondat, 22 ragozás, 14 dolgozat, 13 egyéb |
| Az FSRS különálló, újrahasznosítható | `js/srs/fsrs.js`, `js/srs/schedule.js` | igaz, egy kivétellel (4. pont) |
| Spanyol tananyag nincs | teljes repó | igaz |

## 2. Hol van a nyelv beleírva a kódba

> **Az 1a fázis után (2026-12-24):** a módok listája már csak a `js/core/modes.js`-ben áll, kivéve a szándékosan önálló `recover.html`-t;
> az ismeretlen nyelv nem számít japánnak. Ami spanyolhoz írt ágat kér, az a specifikáció 17. pontjában, „Az 1a eredménye” alatt
> szerepel. Az alábbi táblázatok a kiinduló állapotot mutatják.

**A módok listája hat fájlban, egymástól függetlenül szerepel.** Ha az egyik kimarad, az adat csendben elvész vagy nem látszik.

| Fájl | Hely | Mire használja |
|---|---|---|
| `js/core/state.js` | `:21` `MODES` | az app állapota, mentés, statisztika |
| `js/app/cloud-store.js` | `:21` `LANGS` | a felhő dokumentumai |
| `firebase-sync.js` | `:74`, `:217` | összefésülés, állapotjelzés |
| `js/core/backup.js` | `:9` `MODES` | mentésfájl ellenőrzése; az ismeretlen módot szó nélkül kihagyja |
| `js/stats/week.js` | `:23` | heti összefoglaló |
| `recover.html` | `:103`, `:153`, `:160`, `:192`, `:282` | helyreállító lap; itt a radikál már ma is hiányzik, ez csak a kijelzést és a legrégebbi formátum átalakítását érinti |

**Kétféle elágazás feltételezi, hogy ami nem angol, az japán.** Összesen 29 ilyen hely van (`=== 'english'` vagy `!== 'english'`), 48 fájl
említi a két mód nevét. A spanyol szempontjából a fontosabbak:

| Hely | Mi történne spanyolul ma |
|---|---|
| `js/core/state.js:55` `langOf` | a spanyol japánnak számítana |
| `js/core/storage.js:124` `idPrefix` | a spanyol szavak `ja_` kezdetű azonosítót kapnának |
| `js/core/storage.js:473`, `js/habit/review.js:43` | nem készülne fordított kártya |
| `js/core/storage.js:502` `syncNewWords` | nyelvenként kézzel írt blokk, a spanyol kimaradna |
| `js/practice/tts.js:231` | japán hang olvasná a spanyolt |
| `js/practice/engine.js:173`, `:290`, `:306`, `:767`, `:860`, `:1075` | japán mondattár és japán válaszellenőrzés |
| `js/practice/sentence-build.js:12`, `:19`, `:75` | japán mondattár |
| `js/stats/view.js:497`, `js/library/menus.js:246` | N5–N1 szintek az A1 és A2 helyett |
| `js/core/state.js` `diffOrder` | az A1 és az A2 nem szerepel benne, a sorrend rossz lenne |
| `js/features/learning-inspector.js:210` | a tanulási állapot nézete csak a japánt ismeri |
| `js/ui/screens.js:139`, `:178` | a gyakorlómodulok csak japán módban nyílnak meg |

**Ismeretlen módra a régi app nem áll le:** ha a mentett utolsó mód `spanish`, a kiadott verzió az angolra vált (`js/core/storage.js:365` és
környéke). Ez a visszaállás szempontjából jó hír.

## 3. Újrahasznosítási lista

| Rész | Spanyolul | Teendő |
|---|---|---|
| FSRS képletek, ütemezés (`js/srs/`) | igen | semmi; a fordított kártyák napi korlátja legyen módonként megadható |
| Félbehagyott kör folytatása (`js/core/round-runs.js`) | igen | semmi |
| Összefésülés (`js/core/merge.js`) | igen | a lecke haladásához saját szabály kell (lásd lent) |
| Felhőtár (`js/app/cloud-store.js`) | igen | a módok és a jegyzék neve legyen paraméter, a mai érték az alapértelmezés |
| Helyi tár (`js/core/local-store.js`) | igen | a kulcsok neve legyen paraméter |
| Fiókok elkülönítése (`js/core/profile.js`, `js/app/accounts.js`) | igen | a spanyol kulcsok bekerülnek a fiókváltásba, a vendégátvételbe és a törlésbe |
| Szavas gyakorló, ismétlés, szótárlista, szólisták | igen | a 2. pont elágazásait kell nyelvfüggetlenné tenni |
| Napi penzum, új szavak sorrendje (`js/habit/goal.js`) | igen | a `lesson` szám szerinti sorrend jó; spanyolul felső határ is kell, az úton elért lecke |
| Statisztika, konzisztencia, heti nézet | igen | szintek, feliratok, saját visszaállítás-számláló |
| Tanulási út számítása (`js/path/engine.js`) | a minta igen | a fájl a japán adatot importálja; külön spanyol út kell saját adattal, a japán út érintetlen |
| Lecke formátuma és olvasója (`course/*.json`, `js/features/course-*.js`) | a minta igen | a szerkezet átvehető, a `jp` és `romaji` mezők helyett spanyol szöveg |
| Olvasmányok (`js/reading/`) | a minta igen | a pozíció, a kérdések és az eredmény tárolása jó minta; a furigana és a tagolás japán |
| Ragozó, minták, mondat, hallás, kiejtés, dolgozat | a minta igen | egyenként 9–15 közvetlen japán hivatkozás; a spanyol modul új kód |
| Kana, kandzsi, radikál, vonássorrend, számlálószók | nem | a spanyolban nincs szerepük |

Az összefésülés egy részlete: az útlépések `best` és `done` mezőjénél ütközéskor ma a helyi érték marad, nem a jobbik. A spanyol
haladáshoz kimondott szabály kell: a legjobb eredmény a nagyobb, a kész állapot megmarad, a dátum a korábbi. A japán útnál ezen most nem
változtatunk, mert nem tartozik ehhez a munkához.

## 4. Ahol a mai működés spanyolul hibás lenne

### Válaszellenőrzés

`js/core/answer.js` a fordítások elnéző ellenőrzésére készült: az ékezetet nem nézi, és 4–6 betűnél egy hibát elenged. Magyar jelentésre
ez jó. Spanyol szóra és ragozott alakra nem (mérve, az app saját függvényével):

| Várt | Beírva | Ma | Spanyolul |
|---|---|---|---|
| habló (beszélt) | hablo (beszélek) | elfogadja, pontosnak | más személy és más idő |
| año (év) | ano | elfogadja, pontosnak | más szó |
| comí (ettem) | comi | elfogadja, pontosnak | hiányzó ékezet |
| tuve (nekem volt) | tuvo (neki volt) | elfogadja, elírásként | más személy |
| hablas (beszélsz) | habla (beszél) | elfogadja, elírásként | más személy |
| pero (de) | perro (kutya) | elfogadja, elírásként | más szó |
| la habitación | el habitación | elfogadja, elírásként | rossz nem |
| el ordenador | computadora | elutasítja | elfogadott amerikai változat |

A szavakhoz spanyol névelőt és ékezetet ismerő ellenőrzés kell, a ragozáshoz és a nyelvtanhoz pontos. Szabályai: specifikáció, 7. pont.

### Kiejtés

- A nyelvet ma a mód dönti el, a listában csak `ja`, `hu` és `en` van (`js/practice/tts.js:60`).
- **A nyelvi kód számít** (mérve a hangfájlok színképéből): az `es`, az `es-US` és az `es-MX` kóddal kért „casa” és „caza” egyformán
  hangzik (/s/, amerikai kiejtés). Az `es-ES` hang megkülönbözteti a kettőt: a „caza” közepén a sziszegő hang ereje kb. 25 decibellel
  kisebb, ez a /θ/. A terv `/a.bi.taˈθjon/` mintájához tehát **`es-ES`** kell, a rövid `es` ellentmondana neki.
- A hang nem hivatalos szolgáltatásból jön, nem gyorsítótárazható, minden kimondás hálózati kérés, és egy szöveg legfeljebb 180 jel lehet.
  Offline csak akkor szól, ha a készüléken van spanyol hang.
- Mikrofont, felvételt vagy beszédfelismerést az app sehol nem használ. A beszédmodul teljesen új rész.

### Napi terhelés és aktív felidézés

Szimuláció az app saját FSRS-ével, a tanterv heti adagjaival (napi 12 új szó heti hat napon, a 15. héten 6, a 16. héten 0). Feltevések:
9 másodperc egy ismétlés, 7 másodperc egy gyakorlótalálat, 85%-os pontosság a gyakorlásban, a szó öt egymás utáni találat után kap
kártyát. A számok nyolc futás átlagai, a valóságban eltérhetnek.

| Hét | 1 | 2 | 4 | 6 | 8 | 10 | 12 | 14 | 15 | 16 |
|---|---|---|---|---|---|---|---|---|---|---|
| Ismétlés naponta | 2 | 26 | 54 | 61 | 71 | 85 | 90 | 89 | 88 | 84 |
| Gyakorlótalálat naponta | 67 | 85 | 85 | 84 | 86 | 88 | 85 | 87 | 54 | 10 |
| Perc naponta | 8 | 14 | 18 | 19 | 21 | 23 | 24 | 24 | 19 | 14 |

- **A tervezett napi 15 perc a 3. héttől kevés**, 20–25 perc kell. 75%-os pontosságnál 25–28 perc.
- **A 700–900 aktívan felidézett szóhoz a mai korlát kevés.** Magyarról spanyolra kérdező, fordított kártyából módonként naponta öt új
  készülhet (`js/srs/schedule.js:14`): ezzel a 16 hét végéig kb. 520 szó jut el idáig. Napi nyolccal kb. 830. A táblázat már nyolccal
  számol. A képletek ettől nem változnak, csak egy módonkénti korlát.

## 5. Tárolás: négy kísérlet

A felhős kísérletekben a kiadott verzió (`162edd9`) és a fejlesztői ág mai kliense dolgozott egy olyan új klienssel, amely a spanyolt is
ismeri. A két helyi kísérletben a régi ablak a fejlesztői ág kódja; a kiadott verzió kulcsait a kódjából ellenőriztük.

| Kísérlet | Eredmény |
|---|---|
| Közös felhőjegyzék, ötödik móddal; egy új, egy régi és egy harmadik, új eszköz | a régi eszköz a jegyzéket spanyol nélkül írja újra; a harmadik eszköz **20 körből 20-szor nem látta a spanyolt**; 40 fölösleges felhőírás |
| Külön spanyol jegyzék (`v2_es_manifest`), ugyanazzal a felhőtár-kóddal | **0 veszteség**, 0 fölösleges írás; spanyol mentés után a japán és angol dokumentumok változatlanok |
| Közös helyi kulcs (`lexi_words`, `lexi_stats`), egy új és egy régi ablak | a régi ablak mentése után a spanyol szavak **és** a spanyol statisztika eltűnt |
| Külön helyi kulcsok (`lexi_es_words`, `lexi_es_stats`), egy régi ablak mellett | 20 mentésből **0 veszteség**; a régi verziók csak a saját, név szerint felsorolt kulcsaikat írják |

A négy kísérlet az 1b fázis óta állandó teszt (`tests/mixed-version.test.js`), a kiadott verzió változatlan felhőkódjával
(`tests/fixtures/release-162edd9/`).

Ezért a javaslat: a memóriában közös modell, a mentésben külön adatkör. A döntés részletei: specifikáció, 9. pont.

A mentésfájlnál a régi app a spanyol részt egyszerűen kihagyja, a többit rendben visszatölti. A Firestore-szabály a saját
`users/{userId}/data/` alatti bármely dokumentumot engedi (`firestore.rules`), új szabály nem kell.

## 6. Offline és méret

| Tétel | Ma |
|---|---|
| Előtöltött fájlok (`sw.js` `STATIC_ASSETS`) | 149 fájl, 7,9 MB, tömörítve 2,3 MB |
| Leckék és ismétlő lapok, külön gyorsítótárban, igény szerint | 57 fájl, 2,8 MB, tömörítve 0,7 MB |

- A 96 spanyol lecke a japán leckék méretével számolva tömörítve kb. 1,3 MB. Ez a leckék mai módján, igény szerint töltve jó, az
  előtöltött listába nem való.
- A leckék gyorsítótára (`lexilearn-course-1`) verzióváltáskor megmarad. A spanyol tartalom ugyanide kerülhet, ehhez egyetlen
  feltételt kell bővíteni (`sw.js:270`). Új gyorsítótárnevet a régi service worker törölne.
- Hangfájlhoz ma a service worker nem nyúl (a Safari részletenként kéri). Saját hanganyagnál ezt külön meg kell oldani.

## 7. Kockázatok

| Kockázat | Súly | Kezelés |
|---|---|---|
| Spanyol haladás elvesztése régi verziójú eszköz mellett | nagy | külön adatkör, állandó teszt a négy kísérletből |
| A japán működés sérül az átalakításnál | nagy | első lépésként csak viselkedésváltozás nélküli átalakítás, a teljes meglévő tesztkészlettel |
| Rossz megoldókulcs, hibás ragozás | nagy | gépi ellenőrző, kézi átnézés, „Lektorálatlan” jelölés |
| A tartalom mennyisége: 96 lecke, 1 044 kártya, kb. 1 400 feladat | nagy | heti adagok külön minőségi kapuval; az 1. hét méri a valódi tempót |
| Hallásértés hang nélkül vagy gyenge hanggal | közepes | döntés kell a hang forrásáról (specifikáció, 2. pont) |
| A beszéd és az írás nem mérhető megbízhatóan géppel | közepes | felvétel, minta és önértékelés, a pontszámtól elválasztva |

## 8. Amit nem ellenőriztünk

- Valódi készüléken a spanyol felolvasást, a mikrofont és a felvételt (iOS kezdőképernyős app, Android).
- A tárolási kísérletek teszt-felhővel futottak, valódi Google-fiókkal nem.
- A napi percek feltevésekből számoltak; a pontos értéket az első hét használata adja meg.
- A kísérletek kódja nem része a repónak. Az 5. pont négy kísérletéből a fejlesztés első fázisában állandó teszt lesz.
