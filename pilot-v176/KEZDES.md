# KEZDES: LexiLearn, V13.176.0 Olvasmányok pilot

Átadás a felhős munkamenetből a helyi munkamenetnek (2026-12-16). Ezt olvasd el elsőként. Ha valami nem egyértelmű, kérdezd meg a felhasználót, ne találgass.

## 1. Hol tartunk

- A projekt a LexiLearn: japántanuló PWA, vanilla JS, magyar felülettel. Repó: Nokedli25TTV/LexiLearn. Fejlesztői ág: `claude/sleepy-sagan-j4wubn`.
- Kiadott verzió: V13.175.1. A main a `cac8cf14fc247b0869769b18299eeff1b35aa0eb` commiton áll. A main CI és a Pages zöld, az élő oldal a 13.175.1-et szolgálja ki. A fejlesztői ágon ezen felül egy commit van: ez a pilotmappa.
- Ütemterv: V13.176.0 Olvasmányok (alapok), V13.177.0 interaktív olvasás, V13.178.0 hosszabb szövegek és tartalombővítés.
- A V13.176.0 hat pilot szövege (3 N5, 3 N4) a LexiLearn repó `pilot-v176/` mappájában van, csak a fejlesztői ágon. A felhasználó 2026-12-16-án engedte, hogy a pilot ide kerüljön; a mainen nincs. A japán anyanyelvi lektor mind a hatot jóváhagyta, a két tanulói próba lezárult. A három nyitott kérdést a felhasználó 2026-12-16-án jóváhagyta, a javítás elkészült (pilot-allapot.md, napló); most a hat pilot végleges jóváhagyására várunk (5.8 pont).

## 2. Mit olvass el, ebben a sorrendben

1. `pilot-allapot.md`: a három ellenőrzési szint, az állapot szövegenként, a döntések és a napló.
2. `jelentes-ellenorzes.md`: a három, leckében nem tanított jelentés (いつか, なくなる, おく) és a javaslat. Ez a nyitott döntés tárgya.
3. `tanuloi-ertekeles-n5.md` és `tanuloi-ertekeles-n4.md`: a tanulói próbák kiértékelése, a végükön a V13.177 bemeneti listája.
4. `terv.md`: a V13.176.0 műszaki terve. A második sora elavult (V13.175.0, 5923366); a valós állapot az 1. pontban áll.
5. `pilot/notes/*.txt` (a hat szöveg, ezek a forrás), utána `pilot/lib.mjs`, `pilot/run.mjs`, `pilot/qa.mjs`.
6. A repóból: `docs/FEJLESZTES.md` (munkamenet, ellenőrzések) és `tests/version.test.js` (verziószabály).

## 3. A mappa és az első futtatás

Elvárt felépítés:

```
pilot-v176/                   a LexiLearn repóban, csak a fejlesztői ágon
  .gitattributes              LF sorvég, így Windowson is egyeznek az ellenőrzőösszegek
  KEZDES.md
  terv.md
  pilot-allapot.md
  jelentes-ellenorzes.md
  tanuloi-ertekeles-n5.md
  tanuloi-ertekeles-n4.md
  tanuloi-eredmeny-n5.txt     a kitöltött tanulói lap (név nélkül)
  tanuloi-eredmeny-n4.txt
  lecke-igeny.mjs
  jelentes-szures.mjs
  jelentes-szures.txt         a jelentes-szures.mjs kimenete (a három szómagyarázat óta 323 sor, ebből 311 szósor)
  pilot/
    FROZEN.sha256
    lib.mjs
    run.mjs
    qa.mjs
    segment.test.mjs
    mutate.mjs
    notes/1-n5-ame.txt ... notes/6-n4-yama.txt
    reading/                  a befagyasztott JSON-ok; a run.mjs betűre ugyanezt állítja elő
```

Ha egy fájl hiányzik, szólj a felhasználónak. Ne írd újra emlékezetből: a tesztesetek és a viszonyítási értékek csak az eredetiben vannak. A lapgenerátorok (`sheets.mjs`, `kisero.mjs`, `mobile-check.mjs`) szándékosan nincsenek itt.

Beállítás:

1. Nincs mit átírni. A szkriptek a saját helyükhöz képest találják meg a repó gyökerét, onnan olvassák a `kanji_data.js`, `japanese_words.js`, `dekiru.js`, `dekiru2.js`, `jlpt_n3_words.js` fájlt és a `course/` mappát. Az útvonalakat a `fileURLToPath` (a `node:url` modulból) adja, így Windowson is futnak, bármelyik mappából. Az adatfájlok a befagyasztás óta nem változtak.
2. A felhőben Node 22 alatt futott (v22.23.5).

Első futtatás a repó gyökeréből (csak ellenőrzés, a tartalom nem változik):

```
cd pilot-v176/pilot
node run.mjs                  # "mind a 6 szöveg rendben"; újraírja a reading/*.json fájlokat
sha256sum -c FROZEN.sha256    # 12/12 OK
node --test segment.test.mjs  # 16/16
node mutate.mjs               # 12/12 hibát jelez, 3/3 helyes esetet átenged
node qa.mjs                   # tanulói előszűrés; viszonyítás: N5 medián 17, p90 27; N4 medián 26, p90 36
cd ..
node jelentes-szures.mjs > jelentes-szures.txt   # a kézi jelentés-ellenőrzés listája
```

- Ha nincs `sha256sum` (Windows), PowerShellben a `Get-FileHash -Algorithm SHA256 <fájl>` adja az összeget; vesd össze a `FROZEN.sha256` soraival.
- A `.gitattributes` miatt a klónban LF sorvég van. Ha mégis csak a jegyzetfájlok összege tér el (például CRLF sorvég miatt), de a hat JSON-é egyezik, a tartalom rendben van, mert a `run.mjs` soronként levágja a szóközöket. Ilyenkor alakítsd LF-re a jegyzetfájlokat.
- Ha egy JSON összege eltér, állj meg, és szólj a felhasználónak.
- A „mind a 6 szöveg rendben” most várt eredmény: a jelenlegi ellenőrző nem veszi észre a három nem tanított jelentést (lásd 7. pont).

## 4. Nyitott döntés (a felhasználóé, ne dönts helyette)

Első lépésként tedd fel újra ezt a három kérdést röviden, és várd meg a választ:

1. A hat szöveg japán szövege és fordítása nem változik, mert bizonyított tanulói félreértés nincs. A tanulók megjegyzései a V13.177 bemeneti listájára kerülnek.
2. Három szómagyarázat kerül a jegyzetfájlokba, új `@gloss` sorként a meglévők után:
   - `notes/3-n5-tomo.txt`: `@gloss いつか = egyszer, valamikor (a jövőben)`
   - `notes/6-n4-yama.txt`: `@gloss なくなる = meghal, elhunyt`
   - `notes/6-n4-yama.txt`: `@gloss おく = valaminek a belső, hátsó része`

   A szómagyarázatok aránya ezután: tomo 5%, yama 8% (a határ 10%). Az おく a yamában csak a „belső rész” jelentésben áll (c2/p2, c3/p1). A 送[おく]る szótári alakja おくる, azt a magyarázat nem érinti.
3. Bővül az ellenőrző:
   - `UNTAUGHT_SENSES` a `lib.mjs`-ben (いつか, なくなる, おく). Ha egy szöveg ezek közül bármelyiket szómagyarázat nélkül használja, az hiba. Ha a szó a tanított jelentésében áll, szövegenkénti, indokolt kivétel kell.
   - Egy új `mutate.mjs`-eset: az おく szómagyarázat nélkül hibát kell, hogy jelezzen.
   - Új szövegeknél a `jelentes-szures.mjs` listájának kézi átnézése a technikai ellenőrzés kötelező lépése.

## 5. A feladat, ha a felhasználó jóváhagyja

1. Írd be a három `@gloss` sort. A japán szöveghez és a fordításhoz ne nyúlj.
2. Bővítsd az ellenőrzőt (`lib.mjs`, `mutate.mjs`) a 4.3 pont szerint.
3. Futtasd újra: `run.mjs` (6/6 rendben), `segment.test.mjs` (16/16), `mutate.mjs` (az új esettel 13/13 hibát jelez, 3/3 helyeset átenged), `qa.mjs`, `jelentes-szures.mjs`. A három szó már nem szerepelhet magyarázat nélkül a listában.
4. Ellenőrizd, hogy csak négy fájl ellenőrzőösszege változott: `notes/3-n5-tomo.txt`, `notes/6-n4-yama.txt`, `reading/n5-atarashii-tomodachi.json`, `reading/n4-yama-no-ue-no-mise.json`. A másik nyolc egyezzen. Utána frissítsd a `FROZEN.sha256`-ot.
5. Frissítsd a `pilot-allapot.md`-t (állapottábla és napló). Két apró javítás:
   - a `tanuloi-ertekeles-n4.md`-ben „a 1. szintű” helyett „az 1. szintű”;
   - a `jelentes-ellenorzes.md`-ben és a napló jelentés-ellenőrzési bejegyzésében a „326” a lista sorainak száma; ebből 314 a szósor.
6. Bekezdés nem változik, így a szabály szerint nincs újabb lektori vagy tanulói kör. A lapokat csak a felhasználó kérésére kell újragenerálni.
7. A változást a fejlesztői ágon, külön commitban rögzítsd; csak a `pilot-v176/` mappa változzon. Push után várd meg a zöld CI-t.
8. Írj magyar jelentést. Az utolsó bekezdés legyen a végleges jóváhagyás kérdése: lezárható-e a hat pilot.
9. A végleges jóváhagyás után jön a V13.176.0. Előbb vizsgáld meg a jelenlegi kódot, frissítsd a `terv.md`-t, és kérj rá jóváhagyást, mielőtt a repóban bármit módosítasz.

## 6. Állandó szabályok (a felhasználótól)

- „A fejlesztés kizárólag a `claude/sleepy-sagan-j4wubn` fejlesztői ágon történjen. A `main` ágat ne módosítsuk.”
  - A main csak a felhasználó kifejezett jóváhagyása után változhat, előretekeréssel: `git push origin <sha>:main`, utána `git ls-remote`-tal ellenőrizve.
  - Nincs merge, squash, rebase, force push és amend.
- „Fontos: először vizsgáld meg a jelenlegi kódot és készíts részletes fejlesztési tervet. Ne módosíts fájlokat, ne commitolj, és ne változtass a main ágon, amíg a tervet nem ellenőriztem és nem hagytam jóvá.”
- A pilot 2026-12-16 óta a fejlesztői ág `pilot-v176/` mappájában van, a felhasználó engedélyével. A pilot miatt a repóban ezen a mappán kívül semmi nem változik, amíg a pilot tartalmi ellenőrzése le nem zárult. A repó nyilvános: ide csak olyan anyag kerül, amely nyilvános lehet.
- Kiadási menet:
  1. Terv, jóváhagyás.
  2. Fejlesztés a fejlesztői ágon.
  3. `npm run check`, `npm run check:browser`, `npm run check:offline`.
  4. Commit, push, zöld CI.
  5. Magyar jelentés; az utolsó bekezdés a jóváhagyási kérdés.
  6. Csak jóváhagyás után a main előretekerése.
- Verziószabály (`tests/version.test.js`): a kiadás neve a VERSION, a végéről levágva a `.0`. Egyeznie kell:
  - a `package.json` verziójával és a `package-lock.json` két helyével;
  - minden `?v=` értékkel az `index.html`-ben;
  - a `sw.js` `CACHE_NAME` értékével;
  - a `js/main.js` első sorával és indító üzenetével;
  - a README verziójelvényével.
- „A localStorage-ból visszaolvasott adatot ellenőrizd. Ne bízz vakon a mentett kérdésindexben, válaszlistában, leckeazonosítóban vagy modulazonosítóban.” Ez az olvasási pozícióra és a szöveg-, fejezet- és bekezdésazonosítóra is vonatkozik.
- A szókincs szintje (szó szerint):
  1. „Az adott szó első, kifejezett tanítási helye határozza meg a LexiLearn-szintjét.”
  2. „Ha a szó az N5-ös leckékben már tananyag, N5-ösnek számít akkor is, ha az adatbázis JLPT-címkéje N4.”
  3. „Ha nincs megfelelő leckéhez rendelve, akkor továbbra is szómagyarázat vagy külön indokolt kivétel szükséges.”
  4. „A kandzsik szintellenőrzése külön maradjon a jelenlegi szabály szerint.”

  Továbbá: „A JLPT-címkét nem törölném az adatbázisból.”
- Csomagot csak legalább két hetes verzióra frissítünk (`--before`).
- Tesztet nem törlünk és nem gyengítünk. Csak azt írjuk le lefutottnak, ami tényleg lefutott.
- A felület szövegeiben nincs emoji, gondolatjel (—) és felkiáltójel. A jelentések magyarul készülnek.
- Pull request csak kérésre készül. Commitba és kódba nem kerül modellnév.

## 7. Ismert korlátok és későbbi teendők

- A `vocabLevel` a kana alapján keres. Egy nem tanított szó, amelynek ugyanaz a kanája, mint egy tanítottnak, átmegy az ellenőrzésen. Ezért kell a 4.3 pont.
- Az azonos hangzású szavak előszűrése csak a szólistákat ismeri, a kandzsiadatot nem. Emiatt a かみ (紙, papír) kimaradt.
- A V13.177 bemeneti listája a két kiértékelés végén van.
- A main következő előretekerése előtt dönteni kell a `pilot-v176/` mappáról: a GitHub Pages a mainről szolgál ki, így a mappa ott a webhelyen is elérhető lenne. Ez a felhasználó döntése; a V13.176.0 tervében szerepeljen.
- Később esedékes karbantartás: minimatch 11.0.11–11.0.13, ha már legalább két hetesek. A megjelenési dátumot a registryben ellenőrizd.
