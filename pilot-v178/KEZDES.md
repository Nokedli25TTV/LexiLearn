# KEZDES: V13.178 pilot, öt új olvasmány

Ezt olvasd el elsőként. Frissítve: 2026-12-17.

## Mi ez a mappa

- A V13.178.0 olvasmány-bővítés pilotcsomagja: öt új szöveg (T1–T5) és az ellenőrzésük. Csak a fejlesztői ágon van (`claude/sleepy-sagan-j4wubn`), a mainen nincs, és a kiadás előtt töröljük (a terv I pontja).
- A szövegek forrása: `src/*.txt` (szöveg és fordítás) és `src/extra/*.txt` (kiegészítő réteg: jelentésválasztás, nyelvtani megjegyzés, kérdés). A formátum ugyanaz, mint a repó `reading-src/` mappájában.
- A kiadásba csak a négy kapu lezárása után, az ellenőrzőösszeggel azonosított, jóváhagyott változat kerül (`reading-src/` alá másolva). Addig a repó olvasmányai (a hat meglévő szöveg) nem változnak.

| Jel | Szöveg | Szint, műfaj | Szó |
|---|---|---|---|
| T1 | アンナのひっこし · Anna költözik (`n4-anna-no-hikkoshi`) | N4, folytatásos történet, 4 fejezet | 746 |
| T2 | 手紙とメール · Levél és e-mail (`n4-tegami-to-meeru`) | N4, levél, 3 fejezet | 343 |
| T3 | こうばんで · A rendőrőrsön (`n4-kouban-de`) | N4, párbeszéd | 226 |
| T4 | 夏まつりのお知らせ · Értesítés a nyári fesztiválról (`n4-natsumatsuri`) | N4, hirdetmény | 139 |
| T5 | アンナのにっき · Anna naplója (`n5-anna-no-nikki`) | N5, napló, 3 fejezet | 201 |

## A négy kapu (kötelező, ebben a sorrendben)

1. **Technikai ellenőrzés.** `qa.mjs`: a repó saját ellenőrzője (ugyanazok a szabályok, mint a kiadásban), a hat meglévő szöveg változatlansága, a kézi jelentés-ellenőrzés listája és a tanulói gépi előszűrés. A kézi átnézés eredménye: `jelentes-ellenorzes.md`.
2. **Nyelvi lektorálás és az észrevételek lezárása.** `lektori-lap.md` (magyarul, kétnyelvű lektornak és neked), `lektor-kiserolap-ja.md` (japánul, az anyanyelvi lektornak). Az észrevételek és a döntések az `allapot.md` naplójába kerülnek. A legfontosabb szempont a természetes japán nyelvhasználat: ha egy mondat átmegy a gépi ellenőrzőn, attól még nem biztos, hogy természetes, vagy hogy megfelelő az adott tanulói szinten. Állapot: folyamatban, indult 2026-12-17.
3. **N4/N5 tanulói próba.** `tanuloi-n5.txt`, `tanuloi-n4-1.txt`, `tanuloi-n4-2.txt`; a megoldás a szervezőnek: `tanuloi-kulcs.txt`. A tanulói lapokat a 2. kapu lezárása után újra kell generálni, és azt a változatot kell kiküldeni (a mostani lapok előnézetek).
4. **Végleges tartalmi jóváhagyás.** A felhasználó dönt, az ellenőrzőösszegekkel azonosított változatról.

## Kinek mit küldj

| Kinek | Fájl |
|---|---|
| Japán anyanyelvi lektor | `lektor-kiserolap-ja.md` |
| Kétnyelvű lektor, felhasználó | `lektori-lap.md`, `jelentes-ellenorzes.md` |
| N5 tanuló | `tanuloi-n5.txt` |
| N4 tanuló | `tanuloi-n4-1.txt`, utána `tanuloi-n4-2.txt` |
| Csak a szervező | `tanuloi-kulcs.txt` |

A lapok GitHubon is olvashatók; a tanulói lapot a „Raw” nézetből lehet a legkönnyebben kimásolni.

## Futtatás a repó gyökeréből

```
node pilot-v178/qa.mjs
node pilot-v178/lapok.mjs
```

- `qa.mjs`: kiírja az összesítőt, és megírja a `qa-kimenet.txt` és a `jelentes-lista.txt` fájlt. Hiba esetén 1-es kóddal lép ki. Csak olvas: a `reading/` és a `reading_index.js` nem változik.
- `lapok.mjs`: a forrásból újra elkészíti a lektori és a tanulói lapokat és a megoldókulcsot. A lapokat kézzel ne javítsd: a forrást javítsd, és futtasd újra mindkét szkriptet.
- Node 22 alatt fut, a repó függőségei nélkül is (csak a `tools/` és a `js/reading/` modulokat használja).

## A mappa

```
pilot-v178/
  .gitattributes            LF sorvég, így minden gépen egyeznek az ellenőrzőösszegek
  KEZDES.md                 ez a fájl
  allapot.md                a kapuk állapota, döntések, eltérések, észrevétel-napló, változásnapló
  jelentes-ellenorzes.md    a kézi jelentés-ellenőrzés eredménye
  qa.mjs, qa-kimenet.txt    1. kapu és a tanulói gépi előszűrés
  jelentes-lista.txt        a kézi jelentés-ellenőrzés listája (565 szósor)
  lapok.mjs                 a lapok előállítója
  lektori-lap.md            2. kapu, magyarul
  lektor-kiserolap-ja.md    2. kapu, japánul
  tanuloi-n5.txt            3. kapu, N5
  tanuloi-n4-1.txt          3. kapu, N4 (T4, T3, T2)
  tanuloi-n4-2.txt          3. kapu, N4 (T1)
  tanuloi-kulcs.txt         a kérdések megoldása
  src/                      az öt szöveg (7-n5-nikki, 8-n4-matsuri, 9-n4-kouban, 10-n4-hikkoshi, 11-n4-meeru)
  src/extra/                a kiegészítő rétegük
```

## Szabályok

- Ha a 2. kapu lezárása után bármi változik a forrásban vagy a kiegészítő rétegben, a módosított bekezdés újra a lektorhoz kerül, az ellenőrzőösszeg frissül, és az `allapot.md` naplója rögzíti.
- A kiadásba csak a jóváhagyott ellenőrzőösszegű változat kerül.
- A main ágat a pilot nem érinti; a V13.178.0 a négy kapu lezárása előtt nem kerülhet ki.
