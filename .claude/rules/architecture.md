---
paths:
  - "js/**"
  - "/index.html"
  - "/sw.js"
  - "/data-registry.js"
  - "/firebase-sync.js"
  - "tools/build-*.mjs"
---
# Kódszerkezet

Mi hol van, fájlonként: `docs/FEJLESZTES.md` → „Felépítés” (hosszú táblázat, a sorát kereséssel vedd ki). A félbehagyott körök, a lecke
állapota, a navigáció és a kiejtés külön fejezet ugyanott.

## Új fájl, új függvény

- **Új `js/` modul:** a `sw.js` `STATIC_ASSETS` listájába és az `index.html` import mapjébe is, betűrendben. Egyetlen hiányzó fájl miatt
  a service worker nem települ, és az app offline nem működik (`tests/sw.test.js`, `tests/import-map.test.js`).
- **Új klasszikus adatfájl a gyökérben:** `data-registry.js`, `index.html`, `sw.js` és a `tests/harness/boot.js` `DATA_FILES` listája. A
  modulok csak a `js/core/data.js`-en át olvassák.
- **HTML-ből hívott függvény** (`onclick="…"`): a `js/main.js` `Object.assign(window, { … })` listájába (`tests/handlers.test.js`).
- Nincs fordítás: csak az kerülhet a kódba, amit a böngésző közvetlenül ért. `eval` tilos, új külső könyvtár csak külön döntéssel.

## Állapot és nyelvek

- A nyitott módot csak a `setCurrentMode()` váltja (`js/core/state.js`); a `state` és a `currentMode` élő import, máshol nem kap új értéket.
- A nyelvek, módok, mentési kulcsok és felhődokumentumok egyetlen leírása a `js/core/modes.js`. Módlista vagy kulcsnév máshol nem
  szerepelhet (`tests/unit/modes.test.js`).
- Nyelvhez kötött működés: `byLang(mode, { … })`, amely hiányzó ágnál hibát dob. Ne írj olyan elágazást, amelyben ami nem angol, az japán.
- Ami nyelvet vagy módot sorol fel a felületen, a `SHOWN_LANGS`, `isShownLang`, `isShownMode` alapján tegye (`js/core/preview.js`).

## Generált fájlok: a forrást szerkeszd, ne a kimenetet

| Kimenet | Forrás | Parancs |
|---|---|---|
| `course_index.js` | `course/*.json` | `node tools/build-course.mjs` |
| `reading/*.json`, `reading_index.js` | `reading-src/**` | `node tools/build-reading.mjs` |
| `es/**`, `js/spanish/index.js`, a két spanyol átnézési jegyzőkönyv táblázatai | `es-src/**` | `node tools/build-es.mjs` |
| `radicals_data.js`, `kanjivg/*.json` | külső vonásadat | `tools/build-radicals.mjs`, `tools/build-kanjivg.mjs`, `tools/build-kana-strokes.mjs` |
| `js/path/data.js`, `js/exam/data.js`, `js/listening/data.js`, `js/patterns/data.js`, `js/sentence/data.js`, `mondat/*.json` | külső tananyag | `tools/import-*.mjs` |

Az igény szerint töltött JSON címében a tartalom kivonata áll, így új tartalomhoz nem kell új gyorsítótárnév. Kivétel a `kanjivg/`: a
változásakor a `sw.js` `KANJIVG_CACHE` nevét is léptetni kell.
