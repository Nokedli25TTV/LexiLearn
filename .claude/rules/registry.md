---
paths:
  - "admin/**"
  - "tools/admin-*.mjs"
  - "tools/release-*.mjs"
  - "tests/admin/**"
  - ".github/**"
  - "docs/FEJLESZTOI-KOZPONT.md"
---
# Fejlesztői központ és nyilvántartás

Adatmodell, az őr három rétege, a kapu hét lépése és a rejtett belépés: `docs/FEJLESZTOI-KOZPONT.md`.

## Nyilvántartás (`admin/data/`)

- **Új munka a következő szabad `LL-` azonosítót kapja** (hibajegy: `HB-`). Azonosító soha nem használható újra, és más forrásból hozott számozás sem írhatja felül.
- Spanyol és `eszkoz` projektű feladat `release` mezője csak `kizart`, zárolt fájlt érintőé csak `kulon-dontes` lehet.
- Kész feladat: lezárt részfeladatok és függőségek, lezárási nap, napló, teszteredmény. Ami nem teljesen ellenőrzött, a `limits` mezőben áll.
- Ami kiszámolható (készültség, éles állapot, napi commitlista), azt nem írjuk be kézzel. A `commits` mező csak a régi, a csak kiadási ágon
  létező és a `NO_TRAILER` listán álló három commité; ez a lista nem bővül (`tools/admin-check.mjs`).
- Átvezetésnél az azonosító nem mutatja meg, mi van élesben: a kiadás `ported` és `own` mezője rögzíti.
- Az `admin/data/github.json` és az `admin/export/` helyi, letöltött adat, nem kerül a tárolóba.

## A felület és az őr

- A központ felülete az éles appal együtt kikerülhet, az adata nem. Az éles címen csak a Firestore szabálya szerint jogosult fiók kap adatot.
- Külső függőség és inline szkript nélkül, szigorú CSP-vel fut. Idegen szöveg csak szövegcsomópontként kerül a lapra (`admin/js/dom.js`).
- **Az őr engedélyező listával dolgozik,** és a kapu csak olvas: jóváhagyást nem ír, a `main` ágat nem lépteti. Az őr szabályát nem lazítjuk egy jelölt kedvéért.
- Az ellenőrzése: `npx vitest run tests/admin`, `npm run admin:check`.
