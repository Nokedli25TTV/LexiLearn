# Product

## Register

product

## Users

Egyetlen fő felhasználó (a fejlesztő maga): magyar anyanyelvű tanuló, aki japánt tanul a **JLPT N3** felé (kana, kandzsi, Dekiru leckék), és mellette angol szókincset bővít. Leginkább **telefonon, egy kézzel** használja (PWA, kezdőképernyőről indítva), gyakran reggel vagy késő este, rövid, 5-15 perces alkalmakban. Asztali gépen ritkábban, szólisták és egyéni gyakorlások összeállítására.

A feladat minden nap ugyanaz: megtartani a konzisztenciát, először átismételni az esedékes szavakat (Anki-szerű ismétlésütemezés, FSRS), aztán teljesíteni a napi penzumot (új szavak).

## Product Purpose

LexiLearn egy offline is működő, felhőben szinkronizált szótanuló, ami a **napi, fegyelmezett szokásra** épít, nem a hajrára. A siker: minden nap visszajön a felhasználó, a napi penzum teljesül (5-10 új szó módonként), és a tudás ténylegesen rögzül (nem csak a számláló nő). A rendszer szándékosan korlátozza a napi új szavakat, hogy ne legyen kiégés.

Fő felületek: Kezdőlap (konzisztencia, esedékes ismétlés, napi penzum, új szavak, előrejelzés), Gyakorlás (szűrhető szótár, egyéni gyakorlás összeállítása), Statisztika (JLPT N3 haladás mérföldkövekkel és célidőponttal, konzisztencia-hőtérkép, tudás-érettség, pontosság, fókuszált idő), Profil. A fejléc módjai: Angol, Japán, Kandzsi, Radikál és Kana; a Kana mód (V13.139) egy beépített kana gyakorló (tábla, válogatás, választós és gépelős kör, V13.140-től vonássorrend és írás, saját statisztika), ami szándékosan nem számít a konzisztenciába. V13.176-tól a japán nyelv hatodik területe az Olvasmányok: rövid N5 és N4 szövegek (történet, hír, folytatásos), csak a szint leckéiben tanult szavakkal és kandzsikkal (ami nem szerepelt, szómagyarázatot kap), Kandzsi és Kana nézettel, rejtett fordítással; a haladása szinkronizál, de szintén nem számít a konzisztenciába és a napi penzumba. V13.177-től az olvasás interaktív: a szavakra koppintva jelentés (abból a leckéből, ahol tanulta), olvasat, lecke és kandzsi, a szó megjelölhető a leckéje fókusz listájába (ugyanaz a jelölés, mint a gyakorlásban), a bekezdések alatt Szavak lista és rövid nyelvtani magyarázat a leckék hivatkozásaival, a fejezetek végén szövegértési kérdések (a legutóbbi és a legjobb eredmény megmarad, az összesítés a Statisztikában). Az Olvasmányok 2.0 (a fejlesztői ágon, még nincs kiadva) tizenkét új N5-ös, N4-es és N3-as szöveggel, szintcsoportokkal és a tanuló saját szókincséhez mért fedettséggel bővít: a könyvtár megmutatja, a szöveg hány százaléka megtanult szó, az olvasó kérésre jelöli az ismeretlen szavakat. A szám csak azt mondja, amit mér (szókincs, nem nyelvtan és nem szövegértés), megtanult szó nélkül pedig nem jelenik meg. Amit anyanyelvi lektor még nem ellenőrzött, azon látható helyen ott áll, hogy Lektorálatlan. Készül, a tanulók elől rejtve: az N3 próbavizsga a valódi vizsga szerkezetével, saját, kérdésenként magyarázott kérdésekkel; egy részen belül, mint a papíron, vissza lehet lépni. Az eredménye három területen külön látszik (nyelvi ismeretek, olvasás, hallás), a korábbi kitöltések mellett, a gyenge szavakkal és szerkezetekkel; a felkészültségre háromfokozatú becslést ad, és mindenhol kimondja, hogy ez becslés. Csak azt állítja, amit megmért: amíg a hallásnak nincs hanganyaga, az a terület „nem mért” (nem nulla), és a teljes vizsga sikeréről nem mond semmit. JLPT-pontszámot nem ír ki, mert a jó válaszok számából az nem számolható.

Hosszú távú cél: **JLPT N3** (alapértelmezett célidőpont 2027. július 4., átállítható). A haladás a JLPT általános célszámaihoz mér (N3-ig összesen kb. 3750 szó és 650 kandzsi), nem a szótár tartalmához, hogy a kép őszinte legyen.

## Brand Personality

**Nyugodt, fókuszált, meleg.**

Az Apple iOS natív érzetének (lebegő, üvegszerű vezérlők, finom mozgás), a Duolingo szokás-mechanikájának (napi penzum, vastag, egyértelmű gombok, egyetlen ünneplés a cél elérésekor) és az Anki sallangmentes hatékonyságának fúziója. A felület nem kiabál: a jutalom kis, megérdemelt pillanatokban jön, nem mindenhol. A hang barátságos, tegeződő, rövid, magyar.

**Felnőtt, fegyelem-alapú nyelvezet (2026-09-29 óta):** a Duolingo mechanikáját vesszük át, a gamifikált szlengjét és díszítését nem. Szótár: *Konzisztencia (nap)* a "sorozat 🔥" helyett, *Napi penzum* a "mai cél" helyett, *A napi limit teljesítve.* a "Szuper, mindent tudsz! 🎉" helyett, *Napi feladatok* a "küldetések" helyett. A felületen nincs emoji; ikon helyett egyszínű vonalikon.

## Anti-references

- **Túlzsúfolt, gyerekes gamifikáció**: mindenhol badge, villogás, harsány színek, rajzfigurák.
- **Rideg, táblázatos szótár**: Excel-szerű listák, apró betűk, végtelen görgetés a beállításokig.
- **Neon / cyberpunk sötét téma**: lila-kék neonok, erős glow, gradiens szövegek.
- **Emoji-díszítés és gamifikált szleng**: 🔥-sorozat, 🎉, "Szuper!", szivárványszínű küldetések, hiúsági számok nagy ikonokkal.

## Design Principles

1. **Egy kéz, egy hüvelykujj.** Minden gyakori művelet a képernyő alsó harmadából elérhető; a beállítások lenyílnak, nem kell értük görgetni.
2. **A mai adag a lényeg.** Minden képernyő azt szolgálja, hogy ma megtörténjen a tanulás; a mértékletesség (napi limit) funkció, nem hiba.
3. **Jutalom pillanatokban, nem díszítésként.** Ünneplés csak valódi eredménynél (napi cél, hibátlan kör); a többi felület csendes.
4. **Gyorsaság a flow-ban.** Kártyák, húzás, azonnali visszajelzés; semmi nem várakoztat.
5. **Hatékonyság sallang nélkül.** Ahol lehet, a meglévő szűrők, listák és adatok újrahasznosulnak; nincs kétféle módja ugyanannak.
6. **Valódi tudást mérj.** A statisztika a befektetett munkát és a rögzült tudást mutatja (konzisztencia-hőtérkép, tudás-érettség, pontosság, fókuszált idő), nem hiúsági számokat. A kihagyott nap nem büntetés, csak tény.
7. **A haladás szent.** Ami egyszer mentve van, az nem tűnhet el, és nem is látszhat úgy, mintha eltűnt volna. Ha az app nem éri el a mentett adatokat, inkább nem indul el, és megmondja, mi történt.

## Accessibility & Inclusion

- **WCAG 2.2 AA** kontraszt minden szövegre, mindkét témában (a sötét az alapértelmezett).
- A `prefers-reduced-motion` beállítást tiszteletben tartjuk: kártya-repülés, konfetti és csúszó animációk kikapcsolnak vagy egyszerű áttűnésre váltanak.
- Minden húzásos műveletnek van gombos és billentyűzetes alternatívája; érintési célpontok legalább 44px.
