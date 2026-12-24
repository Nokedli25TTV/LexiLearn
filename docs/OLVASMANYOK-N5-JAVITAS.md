# Olvasmányok 2.0: a három N5-ös szöveg javítása, ellenőrzési jegyzőkönyv

**Két javítási kör volt, mindkettő 2026-12-24-én.** Az 1–5. pont az elsőé, a második a 6. pontban áll. A konbinis szöveg magyar címe az első
körben még „Japán kisboltjai” volt.

**Első kör.** A felhasználó két pont javítását kérte: a kérdések válaszhosszának kiegyensúlyozatlanságát és a „Japán kisboltjai” két
vitatott állítását („olcsó”, „állomás előtt”). Az első átnézés jegyzőkönyve: [OLVASMANYOK-ATNEZES-N5.md](OLVASMANYOK-ATNEZES-N5.md).

**Állapot:** a két kért pont javítva. A három szöveg továbbra is lektorálatlan (`@review none`), **nincs az app könyvtárában**, a
végleges tartalmi jóváhagyásuk a felhasználó későbbi döntése.

**Amit ez a jegyzőkönyv nem igazol.** A javítást ugyanaz az AI írta és nézte át, anyanyelvi lektor nem látta. A javított japán mondatok
természetessége lektori kérdés marad.

## Az első kör változata

| Szöveg | Korábbi ujjlenyomat | Javított ujjlenyomat | Változott a japán szöveg? |
|---|---|---|---|
| `n5-watashi-no-ichinichi` | `2a3297c7000b` | `63e66440ea9c` | nem, csak egy kérdés két hibás válasza |
| `n5-nihon-no-konbini` | `23dde1a9d286` | `aa88fd630d58` | igen, két helyen |
| `n5-shuumatsu-umi-e` | `682a8f4d1803` | `c9f2bd960456` | nem, csak két kérdés három hibás válasza |

A mostani ujjlenyomatok a 6. pontban állnak.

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

Az első kör után nyitva maradt a végleges tartalmi jóváhagyás és egy új lektori kérdés (あたたかくて、おいしいコーヒー vesszővel vagy
nélküle). Mindkettőt a felhasználó átnézése zárta le, lásd lent.

## 6. Második kör: a felhasználó átnézése után

A felhasználó elolvasta a három szöveget és ezt a jegyzőkönyvet. A „Hétvégén a tengerhez” mostani változatát elfogadta, a másik kettőhöz
egy-egy pontosítást kért, és a könyvtárba helyezést ezek sikeres ellenőrzéséhez kötötte.

| Szöveg | Az első kör után | Most | Változott a japán szöveg? |
|---|---|---|---|
| `n5-watashi-no-ichinichi` | `63e66440ea9c` | `faedcb27d29c` | igen, egy mondat |
| `n5-nihon-no-konbini` | `aa88fd630d58` | `3be608de5acd` | igen, egy vessző |
| `n5-shuumatsu-umi-e` | `c9f2bd960456` | `c9f2bd960456` | nem változott |

A mostani ujjlenyomatot a `tests/reading-n5-new.test.js` őrzi: bármelyik szöveg változása új átnézést kér.

### Egy napom: ki sétál?

| | Előtte | Most |
|---|---|---|
| 2. bekezdés | おじいさんといっしょにさんぽしています。 | おじいさんと**白いいぬが**いっしょにさんぽしています。 |
| fordítás | Egy idős bácsival sétál. | **Egy idős bácsi és a fehér kutya együtt sétál.** |

- **いぬ kanával.** A javaslatban 白い犬 állt. A 犬 a LexiLearn kandzsiadatában N4-es, N5-ös szövegben tehát nem szerepelhet, és a szöveg többi
  négy helyén is いぬ áll. Az olvasat és a jelentés ugyanaz.
- **Az おじいさん jelentése.** A szókártyán „nagypapa (másé)” áll, mert a 13. lecke így tanítja. Ebben a szövegben a pontosítás mostantól
  egyszerűen „idős bácsi”, és nemcsak a szó lapján olvasható, hanem a bekezdés Szavak listájában is („Itt: idős bácsi”). Eddig a listában csak
  a „nagypapa (másé)” látszott. A sor minden szövegben megjelenik, ahol a szó mást jelent, mint a kártyán.
- **A szókártya maga nem változott.** A jelentését a lektorált „A hegy tetején álló bolt” is átveszi, az pedig betűre rögzített.
- **Az 1. kérdés magyarázata** az új mondatot idézi.

### Japán konbinijei: mi a コンビニ?

| Hol | Előtte | Most |
|---|---|---|
| magyar cím | Japán kisboltjai | **Japán konbinijei** |
| szókártya (3. lecke) | éjjel-nappali | **japán kényelmi üzlet** |
| 1. bekezdés fordítása | Japánban sok a kisbolt. | Japánban sok a **konbini (japán kényelmi üzlet)**. |
| 2. és 3. bekezdés, a nyelvtani megjegyzés, az 1. és a 2. kérdés | kisbolt, bolt | **konbini** |
| 2. bekezdés | あたたかくて、おいしいコーヒー | **あたたかくておいしい**コーヒー |

- **Miért nincs a „konbini” a kártyán?** A két megadott változat közül a „japán kényelmi üzlet” került rá, mert a magyarról japánra kérdező
  gyakorlásban a „konbini” szó elárulná a választ.
- **A mentett szavak:** a régi jelentést a betöltés cseréli le (`MEANING_FIXES`), a szó haladása és ismétlése nem változik.
- **A szókártya többi része:** a szómagyarázat és a szó két saját példamondata is a „kényelmi üzlet” jelentést használja („éjjel-nappali
  kisbolt”, „éjjel-nappaliban” és „közért” helyett).
- **A vessző.** Vessző nélkül jobb: a két melléknév ugyanazt a főnevet jellemzi, a vessző pedig mondathatárnak olvasható. Ugyanígy, vessző nélkül
  áll a 大きくて白いいぬ az „Egy napom”-ban és a 赤くて小さい財布 a 37. leckében. Ezt a szabályt külső forrásban nem sikerült megtalálni.

### Ellenőrzés

| # | Lépés | Eredmény |
|---|---|---|
| 1 | gépi ellenőrzés (`node tools/build-reading.mjs --check`) | 0 hiba |
| 2 | kana, a teljes szövegen, független elemzővel (UniDic, fugashi) | 15 bekezdésből 14 azonos; az egy eltérés a már ismert 日本 |
| 3 | szótári alakok ugyanazzal az elemzővel | 52-ből 50 egyezik; a két eltérés a már ismert おきます és さんぽする |
| 4 | fordítás | az érintett mondatok újra egyeztetve |
| 5 | magyarázatok | mindegyik idézete szó szerint a szövegben áll (gépi ellenőrzés) |
| 6 | a válaszok hossza | változatlan: 12-ből 3 a leghosszabb, 3 a legrövidebb |
| 7 | magyar helyesírás (Hunspell) | elírás nincs; a „konbini” és ragozott alakjai új szavak a szótárának |
| 8 | hossz | Egy napom: 118 szóegység (volt 115), Japán konbinijei: 98; az N5 határa 80–130 |
| 9 | fedettség | az „Egy napom” a 12. leckénél 86% (volt 85), minden más szám változatlan |
| 10 | állapot | mind a három lektorálatlan (`@review none`) |

### Könyvtárba helyezés

A tíz lépés sikeres volt, ezért a felhasználó feltétele szerint a három szöveg bekerült a könyvtárba: a forrásuk a `reading-src/`-be
költözött, betűre változatlanul (az ujjlenyomatok azonosak). A könyvtárban 18 szöveg van, szintenként hat. Mind a három lektorálatlan,
ez a könyvtár sorában és az olvasó fejlécében is olvasható.

### Ami máshol maradt

A 3., 6., 24. és 34. lecke, a 4. kiegészítő lecke, két szómagyarázat (おでん, たくはいびん) és hét, más szavakhoz tartozó példamondat
továbbra is „kisbolt” vagy „éjjel-nappali” szóval fordítja a コンビニ-t, és a 16. meg a 19. lecke magyar olvasnivalója is „kisbolt”-ot
ír. Ezekhez a kérés nem szólt, nem változtak.

[nippon.com 1]: https://www.nippon.com/en/articles/-/19496
[nippon.com 2]: https://www.nippon.com/en/articles/-/18706
[nippon.com 3]: https://www.nippon.com/en/in-depth/d00510/closing-for-the-night-japanese-convenience-stores-weigh-dropping-24-hour-service.html
