---
paths:
  - "js/core/**"
  - "js/app/**"
  - "/firebase-sync.js"
  - "/firestore.rules"
  - "/recover.html"
  - "tools/store-fault-serve.mjs"
  - "tests/fakes/**"
  - "tests/storage-format*.test.js"
  - "tests/cloud-sync.test.js"
  - "tests/sync-safety.test.js"
---
# Mentés, szinkron, fiókok

Teljes leírás: `docs/FEJLESZTES.md` → „Felhő adat”, „A haladás megőrzése”, „Nyelvek, módok és adatcsoportok”. Az összefésülés soronkénti
szabálytáblája is ott van; módosítás előtt olvasd el.

## Amit a kód nem sérthet

- **Az összefésülés háromutas,** és a `js/core/merge.js` tiszta függvényeiben él. Az ismétlőkártya (`srs`, `srsRev`) mindig egészben a frissebb,
  a számlálók növekménye összeadódik, a napok és az előzmények uniója sosem fogy.
- **Értékelt fordított kártyát értékeletlen soha nem ír felül;** két értékeletlenből a korábban kiosztott marad. A napi keretet két eszköz együtt sem
  lépheti túl (`docs/hibajegyek/HB-01-forditott-kartya-ket-eszkozon.md`).
- **A `DATA_GROUPS.core` kulcsai, dokumentumnevei és a módok sorrendje a mentett adat része:** nem változhatnak. Új nyelv saját adatcsoportot kap, mert
  a régi appverzió a közös jegyzéket csak a saját módjaival írja újra (`tests/mixed-version.test.js`).
- **Amíg a mentett haladás nincs beolvasva, semmi sem írható,** sem a tárba, sem a felhőbe. Olvasási hibát ne nyelj el üres értékkel: az „ismeretlen” nem
  „még nincs”. Hibás tárral az app nem indul el (HB-04, `js/core/store-check.js`; `npx vitest run tests/store-failure.test.js tests/store-start.test.js`).
- **Régi verziójú eszköz mindig lehet a másik oldalon.** Új mezőt az nem ismer, és felül is írhat; az új kódnak ezt ki kell bírnia.
- **Új személyes `localStorage`- vagy localForage-kulcs** csak a `slotKey()`-en át, és a `js/core/profile.js` `PERSONAL` mintája is ismerje, különben két
  fiók adata keveredik.
- **Vendég és fiók összevonása egyszeri** (`_adopted`): megszakítva és megismételve sem számolhat kétszer.
- A téma, az emlékeztető és a hangbeállítás az eszközé, minden más a fióké.

## Ha a tárolt adat vagy a szinkron változik

1. Bukó teszt két eszközzel, megszakítással és régi mentéssel.
2. `npx vitest run tests/storage-format.test.js tests/storage-format-old.test.js tests/mixed-version.test.js tests/cloud-sync.test.js tests/sync-safety.test.js tests/unit/merge.test.js`
3. `ONLY=sync,accounts,accounts2,accounts3,accounts4,accounts5,accounts6,reverse,quests npm run check:browser`

Ha egy `storage-format` teszt elbukik, a már meglévő eszközök adata a kérdés, nem a golden fájl: azt csak szándékos és átgondolt formátumváltás
frissítheti. A teszt-felhő (`tests/fakes/`) eredménye nem helyettesíti a valódi Firebase-próbát; ezt a feladatnál is jelezni kell.
