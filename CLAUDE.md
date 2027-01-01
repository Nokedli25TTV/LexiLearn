# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

LexiLearn: offline is működő, felhőben szinkronizált szótanuló PWA magyar tanulóknak: japán a JLPT N3 felé, mellette angol; a spanyol
a fejlesztői ágon készül, rejtve. Telefonra, egy kézre. Vanilla JS, ES modulok, **nincs build lépés és nincs keretrendszer**: a GitHub
Pages a `main` ág teljes tartalmát úgy szolgálja ki, ahogy van. A felület, a leírások, a kód megjegyzései, a commitüzenetek és a
felhasználónak írt válaszok magyarok.

## Parancsok

```bash
npm ci                                          # csak fejlesztői eszközök, az app egyiket sem használja
npm run serve                                   # http://localhost:5599 (fájlként megnyitva az app nem indul)
npm run check                                   # lint és minden egységteszt
npx vitest run tests/unit/srs.test.js           # egyetlen tesztfájl
npx vitest run tests/review.test.js -t "szöveg" # egyetlen teszt, a neve alapján
ONLY=practice,sync npm run check:browser        # valódi böngésző, csak a megnevezett csoportok
npm run check:offline                           # service worker, hálózat nélkül
npm run check:security && npm run check:rules   # támadó próbák; a Firestore-szabályok az emulátorban (Java 21)
npm run admin                                   # a fejlesztői központ: http://localhost:5610
npm run admin:check                             # a feladatnyilvántartás és a commitok ellenőrzése
```

## Felépítés

- **Indulás:** a gyökérben álló klasszikus adatszkriptek (szavak, kandzsik, mondatok) → `data-registry.js` → `window.LEXI_DATA` →
  `js/core/data.js` → modulok. A belépési pont a `js/main.js`; a HTML inline kezelői az ott a `window`-ra tett függvényeket hívják.
- **Állapot és mentés:** egyetlen `appData` módonként (`js/core/state.js`), mentés IndexedDB-be (`js/core/storage.js`, `local-store.js`),
  háromutas összefésülés (`js/core/merge.js`), felhő a saját Google-fiókhoz (`firebase-sync.js`, `js/app/cloud-store.js`). Fiókonként és
  nyelvi adatcsoportonként külön tár.
- **Tanulás:** napi új szavak → szabad gyakorlás → megtanult szó → FSRS ismétlés (`js/habit/`, `js/practice/`, `js/srs/`).
- **Modulok:** egy gyakorlómodul egy mappa a `js/` alatt, általában tiszta számítás (`engine.js`) és képernyő (`practice.js`) külön fájlban.
- **Tananyag:** a nagy szövegek (`course/`, `mondat/`, `reading/`, `es/`, `kanjivg/`) JSON-ban, igény szerint töltődnek, és utána offline is megvannak.
- **Fejlesztői központ:** `admin/`, a feladatok, a napló és a kiadások nyilvántartása (`admin/data/`) az elsődleges forrás arról, mi kész, mi vár
  és mi kapott engedélyt.

## Mindig érvényes

A biztonsági (`.claude/rules/security.md`) és a kiadási szabályok (`.claude/rules/release.md`) minden munkánál betöltődnek.
Hogy melyik eszköz mit tehet a tárolóban, és mikor érvényes egy jóváhagyás, azt egyetlen, szintén mindig betöltött fájl mondja ki:

@AGENTS.md

Mellettük:

1. **A meglévő tanulási adat semmilyen körülmények között nem veszhet el**, és két felhasználó haladása nem keveredhet. Ami a mentést, a
   szinkront vagy a tárolt adat alakját érinti, ahhoz előbb bukó teszt készül, utána javítás.
2. **Csak a kért és jóváhagyott munka.** Más átalakítás, új fázis vagy félretett feladat nem indulhat magától: a jóváhagyások az
   `admin/data/releases.json` `permits` listájában, a feladatok állapota az `admin/data/tasks.json`-ban van.
3. **Külön kérés nélkül nem változik:** az FSRS képletei és paraméterei (`js/srs/fsrs.js`), a hat lektorált olvasmány, a `pilot-v178/`, a
   `course/` leckéinek szövege. Anyanyelvi lektorálást nem kezdeményezünk; ami nem lektorált, az az appban is így áll.
4. **Tesztet nem tiltunk le és nem lazítunk** azért, hogy zöld legyen. Amit nem sikerült ellenőrizni, azt a válasz és a feladat `limits` mezője kimondja.
5. **A munka végén** a változáshoz tartozó leírás is frissül (felületnél a `DESIGN.md`, `PRODUCT.md` is), és a feladat a nyilvántartásban.

## Hol vannak a részletes szabályok

A `.claude/rules/` többi fájlja csak akkor töltődik be, amikor a Read, az Edit vagy a Write eszköz a hozzá tartozó fájlhoz nyúl. **Shellből
(`sed`, `grep`, szkript) végzett munkánál nem:** ilyenkor a terület szabályfájlját előbb külön olvasd el.

| Terület | Szabályfájl | Részletes leírás |
|---|---|---|
| kódszerkezet, új modul, generált fájlok | `.claude/rules/architecture.md` | `docs/FEJLESZTES.md` → „Felépítés” |
| mentés, szinkron, fiókok, Firestore | `.claude/rules/data-sync.md` | `docs/FEJLESZTES.md` → „A haladás megőrzése” |
| felület, szövegek, gombok | `.claude/rules/frontend.md` | `DESIGN.md`, `PRODUCT.md` |
| tesztek, CI, csomagok | `.claude/rules/testing.md` | `docs/FEJLESZTES.md` → „Ellenőrzés”, „Tesztek” |
| szavak, kandzsik, mondatok, FSRS | `.claude/rules/vocabulary.md` | `docs/FEJLESZTES.md` → „Ismétlésütemezés” |
| leckék, nyelvtan, ragozás, N3 vizsga | `.claude/rules/grammar.md` | `docs/N3-PROBAVIZSGA.md` |
| olvasmányok | `.claude/rules/reading.md` | `docs/OLVASMANYOK-2.md`, `docs/OLVASMANYOK-INTEGRACIO.md` |
| spanyol | `.claude/rules/spanish.md` | `docs/SPANYOL-SPECIFIKACIO.md`, `docs/SPANYOL-TANTERV.md` |
| központ, nyilvántartás, őr | `.claude/rules/registry.md` | `docs/FEJLESZTOI-KOZPONT.md` |

**A nagy leírásokat ne olvasd végig.** A `docs/FEJLESZTES.md` és a `DESIGN.md` egyenként több mint 150 KB: előbb
`grep -n '^##' docs/FEJLESZTES.md`, aztán csak a szükséges fejezet sorai. Egy szabálynak egy helye van: új szabály a területe fájljába
kerül, a hosszú magyarázat a `docs/` alá, ide csak az, ami minden munkánál kell.
