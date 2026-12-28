---
paths:
  - "es/**"
  - "es-src/**"
  - "js/spanish/**"
  - "tools/build-es.mjs"
  - "tools/es-*.mjs"
  - "tests/spanish-*.test.js"
  - "tests/unit/*spanish*.test.js"
  - "tests/harness/spanish.js"
  - "docs/SPANYOL-*.md"
---
# Spanyol

Döntések, válaszellenőrzés, adatmodell, fázisok: `docs/SPANYOL-SPECIFIKACIO.md`; a 96 lecke: `docs/SPANYOL-TANTERV.md`.

- **Rejtett és nem adható ki.** Csak a fejlesztői ágon él, alapból nem látszik (`?spanyol=be` kapcsolja be az eszközön). A `main`-be vagy kiadásba
  egyetlen része sem kerülhet külön engedély nélkül; ezt a kiadási őr is ellenőrzi. Rejtve nyoma sem lehet a felületen, a tárban, a felhőben és a
  mentésfájlban (`tests/spanish-hidden.test.js`, `tests/spanish-hidden-data.test.js`).
- **Minden fázis külön engedélyt kér.** A kész és a következő fázis: a specifikáció „Fázisok” pontja és a nyilvántartás.
- **A japán és az angol nem változhat miatta:** sem a működés, sem a tananyag, sem az ütemezés, sem egyetlen mentett bájt. Saját adatcsoportja,
  saját helyi kulcsai és saját felhőjegyzéke van.
- **A felhőbe és a mentésbe a szónak csak az azonosítója, a haladása és a jelölései mennek;** a szövegét a `fillSpanishWords` adja a tananyagból. Ami szavakat sorol fel
  vagy számol, a `hasText` szerint szűrjön.
- A `tools/release-guard.mjs` az app-fájlokban a „spanyol” szót is keresi: közös fájlba spanyol részlet csak indokolt esetben kerüljön.
- **Tartalom:** a forrás az `es-src/`, utána `node tools/build-es.mjs`, amely csak hibátlan forrásból ír. Új igénél a `verbs.json` és a kézzel írt `verb-forms.txt` is
  bővül; a listát nem a motorból másoljuk, mert az a motor ellenőrzése. Rendhagyó alakhoz, IPA-hoz és regionális változathoz két független forrás kell. A tartalom „Lektorálatlan”.
- Aktív alak a tú, usted, ustedes; a vosotros felismerésre van. A condicional ragozása nem tananyag. A kiejtés mindig `es-ES`.
