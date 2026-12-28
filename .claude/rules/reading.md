---
paths:
  - "reading/**"
  - "reading-src/**"
  - "pilot-v178/**"
  - "/reading_index.js"
  - "js/reading/**"
  - "tools/build-reading.mjs"
  - "tools/reading-*.mjs"
  - "tools/vocab-coverage.mjs"
  - "tests/reading-*.test.js"
---
# Olvasmányok

Leírás: `docs/OLVASMANYOK-2.md` (mit tartalmaz egy szöveg, fedettség), `docs/OLVASMANYOK-INTEGRACIO.md` (képernyők), `docs/OLVASMANYOK-AUDIT.md` (a szövegek állapota).

## Ami nem változhat

- **A hat lektorált szöveg betűre rögzített** (a `reading-src/` 1–6. fájlja, a `reading-src/extra/` ugyanilyen nevű párja és a kész JSON). A `tests/reading-data.test.js`
  kivonata őrzi; a kivonatot nem igazítjuk a módosított szöveghez.
- **A `pilot-v178/` zárolt.** Az öt szövege nem módosul, a kapui nem tekinthetők lezártnak, kiadásba nem kerül.
- A „Lektorálatlan” felirat kizárólag a szöveg `review: 'none'` mezőjéből jön. Ezt csak valódi anyanyelvi lektorálás után lehet levenni.

## Új vagy javított szöveg

1. A forrás `@format 2` jelölésű jegyzet, először a könyvtáron kívüli `olvasmanyok-2/src` mappában: `node tools/build-reading.mjs --check <mappa>`, a kártyák: `node tools/reading-cards.mjs <mappa>`.
2. Csak a szintnek megfelelő szó és kandzsi; minden szó kártyája kézzel hozzárendelve; kérdésenként magyarázat, amely szó szerint a szövegből idéz.
3. Átnézési jegyzőkönyv a `docs/` alá, a könyvtárba csak jóváhagyás után kerül. Utána `node tools/build-reading.mjs`.

## A kódban

- **A szókincsfedettség semmit nem ír:** megnyitáskor számol, nem tárol és nem szinkronizál. Az olvasás szókártyát nem módosít.
- A százalék és a szövegben jelölt szavak ugyanabból a listából jönnek (`js/reading/coverage.js`), ezért mindig egyeznek.
- A szövegértés eredménye csak ugyanahhoz a kérdéssorhoz (`qh`) számít.
