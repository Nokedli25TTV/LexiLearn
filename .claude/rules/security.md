# Biztonság (minden munkánál érvényes)

Az átvizsgálás eredménye és a javított hibák: `docs/BIZTONSAG.md`.

- **A tároló és mindkét ág nyilvános.** Név, e-mail-cím, UID, kulcs és magánjellegű megjegyzés sem kódba, sem leírásba, sem a
  nyilvántartásba, sem commitüzenetbe nem kerülhet.
- **GitHub-token vagy más titkos kulcs nem kerülhet a böngészőben futó JavaScriptbe.** A `firebase-sync.js` kliensbeállítása nem titok.
- **A hozzáférést a Firestore szabálya védi** (`firestore.rules`), nem a kliens. Jogosultságot és érzékeny adatot nem védünk pusztán
  PIN-nel vagy rejtett gombbal. Új Firestore-út: előbb szabály és próba (`tools/rules-check.mjs`), utána kód.
- **Az éles Firebase-hez innen nincs hozzáférés.** Valódi próbát a felhasználó végez, kizárólag erre létrehozott tesztfiókokkal és csak a teszt-UID
  adatain. Az éles szabály módosítása előtt a teljes jelenlegi szabálykészletet meg kell őrizni. Eredményt nem találunk ki.
- **Idegen szöveg** (felhasználótól, mentésből, felhőből): `textContent` vagy `escHtml`; inline kezelőben `jsStr` vagy `jsArg`
  (`js/core/util.js`), soha nem `'${escHtml(x)}'`. A szám helyén is állhat szöveg. Új szövegmező hossza korlátos, mielőtt reguláris
  kifejezés fut rajta.
- **Új tárolt mező:** a `js/core/backup.js` ellenőrizve engedje át, és kerüljön be a `tools/security-check.mjs` kártékony mentésébe; új
  képernyő ugyanott a `walk` bejárásába.
