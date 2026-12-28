---
paths:
  - "/data.js"
  - "/japanese_words.js"
  - "/jlpt_n3_words.js"
  - "/dekiru.js"
  - "/dekiru2.js"
  - "/word_notes.js"
  - "/kanji_data.js"
  - "/kanji_notes.js"
  - "/radicals_data.js"
  - "/japanese_sentences*.js"
  - "/english_sentences2.js"
  - "js/srs/**"
  - "js/goal/**"
  - "js/habit/**"
  - "js/practice/**"
  - "js/core/storage.js"
  - "js/core/answer.js"
  - "tools/homographs.mjs"
---
# Szókincs és ismétlés

Leírás: `docs/FEJLESZTES.md` → „Azonos kanájú szavak”, „Jelentés javítása”, „Ismétlésütemezés”; a hiányzó szavak listája: `docs/SZOTARBOVITES.md`.

## Mikor megtanult egy szó, és mikor jön vissza

- A „Tudom” csak elkezdi a szót (`introducedAt`), ismétlőkártyát nem ad.
- Megtanult az a szó, amelyre a szabad gyakorlásban öt egymás utáni jó válasz jött; ekkor kap kártyát (`rescheduleNewCard`). A korábban ismétléssel
  megtanult szavak (`learnedAt`) megtanultak maradnak. A megtanultságot mindenhol az `isLearnedWord` dönti el.
- Az ütemezés FSRS-5, alapértelmezett paraméterekkel és 90%-os célzott megtartással. A `js/srs/fsrs.js` nem változik; a kártyaosztás szabályai a
  `js/srs/schedule.js`-ben vannak.
- Gyakorlásban a hibás válasz a kártyát csak holnapra hozza (`practiceLapse`), a stabilitásához nem nyúl.
- Új fordított kártya legkorábban másnap esedékes, módonként napi kerettel (`reversePerDay`, alapból 5).

## Szóadat

- **A japán szót a kanája azonosítja** (`ja_<kana>`), a haladás ehhez kötődik. Azonos kana = egy kártya. Más szó azonos kanával: a Dekiru-rekord saját `kanji`
  mezőt kap; az N3-as fájlban nem ütközhet az alapszótárral és az első könyvvel, ott egy közös bejegyzés kell. Új adag után: `node tools/homographs.mjs`.
- **Javított jelentés:** Dekiru-szónál az adat mellett a `MEANING_FIXES` is kell, mert a mentett szöveggel összefűződik; az N3-as, alapszótári, angol és kandzsijelentésnél elég az adat.
- **Javított kana vagy angol szó:** új azonosító, ezért `RENAMED_WORDS`, különben a szó haladása elvész. Ha az elírt kana egy létező másik szó: `SPLIT_RENAMES`
  (mindhárom: `js/core/storage.js`). A példamondatot is igazítsd.
- Két kandzsinak nem lehet azonos magyar jelentése, mert a választós kérdésben mindkettő jó volna.
- A romaji a kanából következik, minden mező kitöltött. Valódi, listán szereplő szó kell, nem alkalmi összetétel.
- **Szómagyarázat** (`word_notes.js`, kana szerint): rövid, magyar, van benne `use` vagy `watch`, a `rel` csak létező kanára mutat, nincs kétszer szereplő kulcs.
- **Példamondat:** N3-as szónként pontosan egy, a szó szótári alakban, 3–7 csempe.

Adatváltozás után: `npx vitest run tests/data.test.js tests/homographs.test.js tests/meaning-audit.test.js tests/renamed-words.test.js tests/word-notes.test.js tests/kanji.test.js tests/kanji-notes.test.js tests/sentences-n3.test.js`,
majd a golden kimenet frissítése, mert a darabszámok változnak.
