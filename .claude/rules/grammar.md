---
paths:
  - "/grammar_n3.js"
  - "/course_index.js"
  - "course/**"
  - "mondat/**"
  - "n3/**"
  - "js/conj/**"
  - "js/counter/**"
  - "js/datetime/**"
  - "js/exam/**"
  - "js/listening/**"
  - "js/masu/**"
  - "js/path/**"
  - "js/patterns/**"
  - "js/production/**"
  - "js/sentence/**"
  - "js/features/grammar*.js"
  - "js/features/course*.js"
  - "js/features/lesson-status.js"
  - "tools/build-course.mjs"
  - "tools/check-n3.mjs"
  - "tools/import-*.mjs"
---
# Leckék, nyelvtan, gyakorlómodulok, vizsga

Leírás modulonként: `docs/FEJLESZTES.md` → „Felépítés”; a lecke állapota és a félbehagyott körök: ugyanott, „A lecke állapota”, „Teljes körű folytatás”.

## Jelölések és szöveg

- Furigana: `漢字[かんじ]`, a mintában és a példában minden kandzsin. A magyar magyarázatban a japán rész kanával áll, kandzsi nélkül. Hullámvonal: `～` (U+FF5E).
- Kana és latin betű nem tapadhat egybe: ez elírást jelez, teszt fogja.

## Leckék (`course/`)

- A tananyag átvett és jóváhagyott, a szövege külön kérés nélkül nem változik. Ha egy lecke mégis változik: `node tools/build-course.mjs`, különben az app a régit mutatja.
- A lecke állapota három külön dolog: tananyag, ellenőrző kör, minden szó megtanulva. Egyik sem következik a másikból (`js/features/lesson-status.js`).

## N3 nyelvtan (`grammar_n3.js`)

- Csak olyan szerkezet, amely a leckékben nem szerepel; a kivételek a teszt `ALSO_IN_LESSONS` listájában. Minden ponthoz minta, név, rövid magyarázat és legalább két példa.
- A gyakorlókérdések a példákból készülnek (`js/features/grammar-match.js`), ezért a minta és a példa alakjának egyeznie kell.

## Gyakorlómodulok

- A számítás (`engine.js`) DOM nélküli, saját egységteszttel (`tests/unit/`). A ragozómotort (`js/conj/engine.js`) a dolgozatok is használják: a változását
  mindkettő tesztjével ellenőrizd (`tests/conj*.test.js`, `tests/unit/exam-engine.test.js`).
- A kör kilépésnél, bezárásnál és újratöltésnél folytatható (`js/core/round-runs.js`); új modul ugyanezt használja.
- A kérdés azonosítója állandó, mert a haladás ehhez kötődik.

## N3 próbavizsga (`n3/bank.json`)

- Rejtett rész: csak az `?n3=be` kapcsolóval látszik (`js/core/preview.js`), a hang még hiányzik. Specifikáció, formátum és
  minőségi kapu: `docs/N3-PROBAVIZSGA.md` (5–8. fejezet).
- Hogy egy kitöltés sikeres-e, azt minden dolgozatnál a `js/exam/score.js` mondja meg, máshol nem számoljuk újra. Hang nélkül a hallás „nem mért”, nem
  nulla, és a 74 kérdéses kitöltésből se siker, se felkészültségi becslés nem készülhet. JLPT-pontszám sehol.
- A kitöltéseket kiírni csak az `examAttempts()` ellenőrzött másolatából szabad (`js/exam/score-view.js`).
- A leírása a `js/exam/n3.js`, az összeállítás a `js/exam/bank.js`, a nézetek a `js/exam/bank-view.js`. Ha a bank változik, az `N3_BANK_HASH` is.
- Saját szöveg: hivatalos vagy könyvből vett kérdés átírva sem kerülhet be. Minden kérdés `lektoralatlan`, magyar indoklással és `whyNot` listával.
- Változás után: `node tools/check-n3.mjs`. A módosított kérdést újra kell oldani kulcs nélkül, és a jegyzőkönyvi sorát frissíteni (`docs/N3-ATNEZES-*.md`).
- Az N5-ös és N4-es dolgozatok kérdéssora rögzített véletlennel nem változhat az N3 miatt.
