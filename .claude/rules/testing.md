---
paths:
  - "tests/**"
  - "tools/*-check.mjs"
  - "tools/browser-*.mjs"
  - "/vitest.config.js"
  - "/eslint.config.js"
  - "/package.json"
  - "/package-lock.json"
  - ".github/workflows/**"
---
# Tesztek, CI, csomagok

Mit őriznek az egyes tesztek: `docs/FEJLESZTES.md` → „Tesztek”; a böngészős és az offline próba lépései: ugyanott, „Ellenőrzés”.

## Egységtesztek (Vitest, jsdom)

- A teljes app a `tests/harness/boot.js` `bootApp()` hívásával indul: rögzített idő (2026-09-29 10:00, `tests/harness/env.js`) és rögzített véletlen. Tesztfájlonként egy app fut.
- A Firebase helyén a `tests/fakes/` memóriabeli utánzata van. Az inline `onclick` a jsdomban nem éri el a `window` függvényeit: hívd `win.<függvény>()` alakban.
- Változó útvonalú `await import(x)` elé `/* @vite-ignore */` kell, különben a Vite némán megáll.
- **Golden kimenet** (`tests/golden/`): csak szándékos változásnál `UPDATE_GOLDEN=1 npx vitest run tests/golden.test.js`, és a `git diff`-ben csak a szándékolt
  rész változhat. A `storage-format` goldenre szigorúbb szabály áll (`.claude/rules/data-sync.md`).
- Hibajavításnál előbb a hibát kimutató, bukó teszt. Több képernyőt érintő változásnál a böngészős próba is bővül.

## Futtatás

- Munka közben az érintett tesztek, a feltöltés előtt a teljes készlet: `npm run check`, `check:browser`, `check:offline`, `check:security`, `check:rules`.
  Az egymástól független részek mehetnek párhuzamosan, de két teljes böngészős futás egyszerre nem, mert a lassú gép időtúllépést okoz.
- Képek: `SHOTS=<mappa>`. A cdnjs-t a próbák letiltják: az app onnan semmit sem kérhet.
- A `check:browser` csoportjai (`ONLY=`) a `tools/browser-check.mjs` fejlécében vannak felsorolva.
- **CI** (`.github/workflows/check.yml`): három feladat minden pushra. Új push ugyanarra az ágra megszakítja a futót; a megszakított futás nem hiba,
  de nem is siker. Időtúllépésnél előbb meg kell nézni, hogy a gép volt-e lassú, és csak azután újrafuttatni.

## Csomagok

Csak legalább két hete megjelent változat kerülhet be, a lockfile-t npm 11 írja, utána `npm ci` és a teljes készlet; a pontos parancsok:
`docs/FEJLESZTES.md` → „Ellenőrzés”. Az app futásidejű függősége csak a saját localforage (`vendor/`, kézzel nem
módosítható) és a CDN-ről jövő Firebase SDK.
