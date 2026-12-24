# Olvasmányok 2.0: a három N5-ös szöveg javítása, ellenőrzési jegyzőkönyv

2026-12-24. A felhasználó két pont javítását kérte: a kérdések válaszhosszának kiegyensúlyozatlanságát és a „Japán kisboltjai” két
vitatott állítását („olcsó”, „állomás előtt”). Az első átnézés jegyzőkönyve: [OLVASMANYOK-ATNEZES-N5.md](OLVASMANYOK-ATNEZES-N5.md).

**Állapot:** a két kért pont javítva. A három szöveg továbbra is lektorálatlan (`@review none`), **nincs az app könyvtárában**, a
végleges tartalmi jóváhagyásuk a felhasználó későbbi döntése.

**Amit ez a jegyzőkönyv nem igazol.** A javítást ugyanaz az AI írta és nézte át, anyanyelvi lektor nem látta. A javított japán mondatok
természetessége lektori kérdés marad.

## Az átnézett változat

| Szöveg | Korábbi ujjlenyomat | Javított ujjlenyomat | Változott a japán szöveg? |
|---|---|---|---|
| `n5-watashi-no-ichinichi` | `2a3297c7000b` | `63e66440ea9c` | nem, csak egy kérdés két hibás válasza |
| `n5-nihon-no-konbini` | `23dde1a9d286` | `aa88fd630d58` | igen, két helyen |
| `n5-shuumatsu-umi-e` | `682a8f4d1803` | `c9f2bd960456` | nem, csak két kérdés három hibás válasza |

A javított ujjlenyomatot a `tests/reading-n5-new.test.js` őrzi: bármelyik szöveg változása új átnézést kér.

## 1. A két állítás

| | Előtte | Utána |
|---|---|---|
| 1. bekezdés | えきのまえにも、小さいまちにもあります。 | **大きいまちにも、**小さいまちにもあります。 |
| fordítás | Az állomások előtt is, a kisvárosokban is van. | **Nagyvárosokban is, kisvárosokban is** van. |
| 2. bekezdés | あたたかいコーヒーもあります。やすくて、おいしいです。 | **あたたかくて、おいしいコーヒー**もあります。 |
| fordítás | Forró kávé is van. Olcsó és finom. | **Forró, finom kávé** is van. |

| Új állítás | Eredmény | Hol olvastuk (2026-12-24-én újra letöltve) |
|---|---|---|
| nagy és kis településeken is van kisbolt | alátámasztva | [nippon.com 1]: a városi és a lakóövezetekben mindenütt jelen van; [nippon.com 3]: sűrű városi területek és sok vidéki közösség, ahol alapellátást ad |
| forró kávé kapható | alátámasztva | [nippon.com 1] (meleg és jeges kávé elvitelre), [nippon.com 2] (frissen őrölt kávé) |
| olcsó | **kikerült a szövegből** | a források nem egyeztek |
| az állomások előtt is van | **kikerült a szövegből** | szó szerint egyik cikkben sem szerepelt |

A „finom” megmaradt: ízlésről szól, nem ellenőrizhető tény. A jegyzőkönyv korábbi javaslata (あたたかいコーヒーもあります。おいしいです。)
két nagyon rövid mondatot adott volna egymás után, ezért lett belőle egy.

A szókártyák ehhez igazodtak: 駅 (állomás), 前 (előtt) és 安い (olcsó) kikerült, 大きい (nagy) bekerült.

## 2. A válaszok hossza

| | Előtte | Utána |
|---|---|---|
| a helyes válasz a leghosszabb | 12-ből **7** | 12-ből **3** |
| a helyes válasz a legrövidebb | 12-ből 3 | 12-ből 3 |

Három válasznál véletlenül is a kérdések harmada (négy) jutna mindkét végére. A nulla sem lett volna jó: akkor a leghosszabb válasz
biztosan kizárható. Mostantól teszt védi, hogy egyik se lépje túl a harmadot, ahogy az N4-nél és az N3-nál.

| Szöveg, kérdés | Mi változott |
|---|---|
| Egy napom, 2. | hibás válaszok: „Ebben a legjobb **az egész** osztályban.”, „**Könnyű neki, de** nem szereti.” |
| Japán kisboltjai, 1. | **új kérdés**, mert a régi az állomásokra épült (lent) |
| Hétvégén a tengerhez, 1. | hibás válaszok: „**Megebédeltek,** és zenét hallgattak.”, „Fényképeztek, és **a tengerről** beszélgettek.” |
| Hétvégén a tengerhez, 2. | hibás válasz: „Esett az eső, **ezért végül nem úsztak**.” (nem úsztak, de nem az eső miatt) |

Helyes válasz a kisboltos 1. kérdésen kívül nem változott, a többi nyolc kérdés betűre a régi.

**Az új kérdés:** Mit ír a szöveg a kisboltok nyitvatartásáról? Helyes: „Sok bolt éjjel is nyitva tart.” Hibás: „Minden bolt
éjjel-nappal nyitva tart.”, „A legtöbb bolt este bezár.” Az első átnézés egy éjszakai nyitvatartásról szóló kérdést azért cserélt le,
mert a szöveg nélkül is kitalálható volt. Ez a változat épp a közhiedelmet teszi hibás válasszá: aki nem olvasta el az おおい szót,
könnyen a „minden”-t választja.

## 3. Ellenőrzés

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/build-reading.mjs --check olvasmanyok-2/src`) | 0 hiba |
| 2 | kana, a teljes szövegen, független elemzővel (UniDic, fugashi) | 15 bekezdésből 14 azonos; az egy eltérés a már ismert 日本 (náluk にっぽん, nálunk にほん) |
| 3 | szótári alakok ugyanazzal az elemzővel | 52-ből 50 egyezik; a két eltérés a már ismert おきます és さんぽする |
| 4 | fordítás | a két javított mondat újra egyeztetve |
| 5 | kérdések a szövegből, kevert válaszokkal | 12 / 12 egyezik a kulccsal (a válaszoló ugyanaz az AI, ez nem független próba) |
| 6 | magyarázatok | mindegyik idézete szó szerint a szövegben áll (gépi ellenőrzés) |
| 7 | magyar helyesírás (Hunspell) | elírás nincs; csak neveket, a bento és az onigiri szót és a kártyák rövidítéseit nem ismerte |
| 8 | hossz | 98 szóegység (volt 101), az N5 határa 80–130 |
| 9 | megjelenítés (böngészős próba, 3i csoport) | 8 / 8; telefon és asztali méret, két téma, kandzsi és kana, offline is |

## 4. Fedettség

Csak a kisboltos szöveg számai változtak: a könnyű, korán tanult 駅, 前 és 安い helyére egyetlen szó került.

| Japán kisboltjai | 6. lecke | 12. lecke | 24. lecke | 48. lecke | minden kártya |
|---|---|---|---|---|---|
| előtte | 42 / 39 | 69 / 71 | 89 / 91 | 93 / 93 | 96 / 95 |
| utána | 39 / 36 | 68 / 70 | 89 / 90 | 93 / 93 | 96 / 95 |

Az ott megadott mintatanulók példák, nem garanciák.

## 5. Mi maradt nyitva

- **A végleges tartalmi jóváhagyás** és a könyvtárba helyezés: a felhasználó döntése.
- **Lektori kérdések:** az [első jegyzőkönyv](OLVASMANYOK-ATNEZES-N5.md) listájából tíz maradt. Új melléjük: あたたかくて、おいしいコーヒー
  természetes-e így, vagy inkább あたたかくておいしいコーヒー vessző nélkül?

[nippon.com 1]: https://www.nippon.com/en/articles/-/19496
[nippon.com 2]: https://www.nippon.com/en/articles/-/18706
[nippon.com 3]: https://www.nippon.com/en/in-depth/d00510/closing-for-the-night-japanese-convenience-stores-weigh-dropping-24-hour-service.html
