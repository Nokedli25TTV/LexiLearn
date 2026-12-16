# Jelentés-ellenőrzés (1. szint, utólag, 2026-12-13)

Kiváltó ok: az N4-es tanuló a yama c2/p2 「しろい かみ」 kifejezésnél jelezte, hogy a かみ több jelentésű. Ennek nyomán mind a hat szöveg minden tartalmi szavát (jelentes-szures.mjs → jelentes-szures.txt; a lista 326 sor, ebből 314 szósor) összevetettem azzal a jelentéssel, amelyet a lecke tanít.

## Az ellenőrző hiánya

A lecke szerinti szókincs-ellenőrzés (lib.mjs, vocabLevel) a szótári alak kanája alapján keres. Ha egy nem tanított szónak ugyanaz a kanája, mint egy tanítottnak, a tanított szó leckéje alapján átmegy. A gép ezt nem tudja kiszűrni, mert a nem tanított jelentés nincs az adatban.

## A három eset

| Szöveg | Hely | Szó a szövegben | Jelentés itt | Amit a lecke tanít | A tananyagban |
|---|---|---|---|---|---|
| n5-atarashii-tomodachi | c2/p6 | いつか | egyszer, valamikor | いつか = ötödike, öt nap (5. lecke, dátum) | a „valamikor” jelentés sehol; a 40. leckében csak rossz válaszlehetőségként, magyarázat nélkül |
| n4-yama-no-ue-no-mise | c1/p3 | なくなった | meghalt (亡くなる) | なくなる = eltűnik, megsemmisül (25. lecke) | a 亡 kandzsi egyik leckében sincs; a „meghal” jelentésű szólista-bejegyzés lecke nélküli |
| n4-yama-no-ue-no-mise | c2/p2, c3/p1 | おく | valaminek a belső, hátsó része (奥) | おく = letesz (21. lecke) | a 奥 N2-es kandzsi; a 38. leckében csak az 奥様 (okusama) szerepel |

A felhasználó 3. szabálya szerint („Ha nincs megfelelő leckéhez rendelve, akkor továbbra is szómagyarázat vagy külön indokolt kivétel szükséges”) mindháromhoz szómagyarázat kell; leckére hivatkozó kivétel nem adható, mert egyik leckében sincs.

Mindhárom helyet megértették a tanulók (tomo 4. kérdés, yama 1. kérdés, a yama c3/p1 „igen”); ez nem tanulói hiba, hanem szintszabály-sértés, amelyet az ellenőrző nem vett észre.

## Javaslat (jóváhagyva 2026-12-16, beépítve)

Szómagyarázat (a japán szöveg és a fordítás nem változik):
- n5-atarashii-tomodachi: いつか: egyszer, valamikor (a jövőben)
- n4-yama-no-ue-no-mise: なくなる: meghal, elhunyt
- n4-yama-no-ue-no-mise: おく: valaminek a belső, hátsó része

A szómagyarázatok aránya utána: tomo 5% (most 4%), yama 8% (most 6%); a határ 10%. Próbaszámítás a JSON-ok módosítása nélkül.

Az ellenőrző bővítése (lib.mjs, majd a tools/build-reading.mjs és a tests/reading-data.test.js):
- UNTAUGHT_SENSES: kanaszavak, amelyeknek van leckében nem tanított jelentése (most: いつか, なくなる, おく). Ha a szöveg ilyen szót használ szómagyarázat nélkül, hiba; ha a tanított jelentésben áll, szövegenkénti indokolt kivétel kell.
- mutate.mjs: új eset (おく szómagyarázat nélkül → hibát kell jeleznie).
- Új szövegeknél (V13.178) a jelentes-szures.mjs listája a technikai ellenőrzés kötelező, kézi lépése.

## Mellékes adatmegfigyelés (nem érinti a pilot szintjeit)

Az app szólistájában a いま csak „nappali”, a ひ csak „tűz” jelentéssel szerepel. A „most” (今) és a „nap” (日) jelentést a leckék tanítják (今: 12. lecke; 雨の日: 5. lecke szólistája), mindkettő N5-ös, így a pilot szintjén nem változtat.
