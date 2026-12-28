---
paths:
  - "/index.html"
  - "/style.css"
  - "/DESIGN.md"
  - "/PRODUCT.md"
  - "js/ui/**"
  - "js/features/**"
  - "js/habit/**"
  - "js/library/**"
  - "js/practice/**"
  - "js/stats/**"
  - "js/**/view.js"
  - "js/**/views.js"
  - "js/**/practice.js"
  - "js/**/quiz.js"
  - "js/**/words.js"
  - "js/**/cards.js"
  - "js/**/modules.js"
  - "js/**/stats.js"
  - "js/app/dev-panel.js"
  - "js/app/auth-ui.js"
  - "admin/index.html"
  - "admin/css/**"
  - "admin/js/**"
  - "tools/demo*"
  - "tools/showcase.html"
  - "tools/readme-shots.mjs"
---
# Felület

A látvány forrása a `DESIGN.md` (színek, betűk, komponensek, „Do's and Don'ts”), a terméké a `PRODUCT.md`. A `DESIGN.md`-ből a módosított képernyő
fejezetét és a „Do's and Don'ts” részt olvasd el (`grep -n '^##' DESIGN.md`). Felületi munkához az elérhető design skillt is használd.

## Szöveg

- Magyar, tegeződő, rövid, felnőtt hang. Nincs gondolatjel, felkiáltójel, emodzsi és gamifikált szleng.
- Állandó szavak: Konzisztencia, Napi penzum, Napi feladatok, „A napi limit teljesítve.” Ünneplés csak valódi eredménynél.
- A japán szöveg `lang="ja"`, a spanyol `lang="es"` jelölést kap.

## Elemek

- Ami műveletet indít, az `<button type="button">` (lenyílónál `summary`), nem kattintható `div` és nem `href="#"`
  (`tests/clickable-buttons.test.js`). A másodlagos gomb a `--soft-*` tokeneket használja, nem saját aláhúzást.
- Érintési felület legalább 44 px, szövegmező legalább 16 px betűvel. Képernyőnként egyetlen korall elem: a fő gomb, az alsó harmadban.
- Szín csak tokenből. A szöveg kontrasztja minden felületen, amelyen megjelenik, legalább 4,5 : 1, mindkét témában; a feliratot átlátszóság nem halványíthatja.
- Csökkenés jele piros, növekedésé zöld, alakkal is jelölve. A nagy számok vastagok.
- Mozgás csak `transform` és `opacity`, `prefers-reduced-motion` alatt kikapcsolva. Új tartalom nem kerülhet a felső biztonsági sávba (`--safe-t`).
- Új ábra: egy tengely, ellenőrzött színek, és mindig van táblázatos párja.

## Ellenőrzés

Valódi böngészőben, világos és sötét témában, 320 és 1280 px szélesen: semmi nem lóghat ki oldalra, és a fő gomb görgetés nélkül elérhető.
Az elrendezés gépi próbája: `ONLY=layout SHOTS=<mappa> npm run check:browser`. Új képernyő vagy felhasználói út a `tools/browser-check.mjs`-be is kap lépést.
A demó (`tools/demo.html`) a böngésző tárhelyébe nem írhat; a README képei belőle készülnek (`node tools/readme-shots.mjs`).
