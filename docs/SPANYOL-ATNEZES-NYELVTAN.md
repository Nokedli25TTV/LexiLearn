# LexiLearn: a spanyol nyelvtan átnézési jegyzőkönyve

**Állapot:** a 3. fázis anyaga, gépi és kézi ellenőrzés után, **lektorálatlan**. A specifikáció 15. pontja szerinti kapu: gépi ellenőrzés,
kézi átnézés, második forrás, jegyzőkönyv.

## 1. Igeragozás

A motor (`js/spanish/conjugate.js`) szabályból számol; az `es-src/verbs.json` csak azt írja le egy igéről, ami szabályból nem jön ki. Az
átnézett alaklista (`es-src/verb-forms.txt`) kézzel, a motortól függetlenül készült: 61 ige, igénként 24 alak (jelen idő, lezárt múlt,
folyamatos múlt, felszólítás, participium, gerundium), összesen 1 464.

| Ellenőrzés | Eredmény |
|---|---|
| A motor a kézi listával összevetve | az első futásnál 1 488 alakból 1 eltérés: a motor „construis” alakot adott „construís” helyett. A lista volt a jó, a motort javítottuk. Most minden alak egyezik, állandó teszttel (`tests/unit/spanish-conjugate.test.js`) |
| A kézi lista a Verbiste spanyol adataival (verbecc 2.1.0) összevetve, a visszaható igék felszólító alakjai nélkül | 1 432 alakból 1 431 egyezik, 1 eltér: a forrás a despertar participiumának a „despierto” alakot adja. Az „ébren lévő” jelentésű melléknév; az összetett igeidőben „despertado” áll (me he despertado) |
| Minden alak az es_ES helyesírási szótárban (Hunspell) | mind ismert, két kivétellel: dúchese, dúchense. Ezek a szabály szerint helyesek: a hozzákapcsolt névmással a szó hangsúlya hátulról a harmadik szótagra kerül, ezért ékezetet kap, ugyanúgy, mint a levántese |
| Összetett igeidők (he hablado, voy a hablar, estoy hablando) | a haber, az ir és az estar jelen idejéből és a már ellenőrzött alakokból állnak; külön teszt a két névmáshelyre (voy a ducharme, me voy a duchar) |

**Kimaradt a soler:** a két forrás nem egyezett. A Verbiste megadja a lezárt múltját (solí), a szótár nem ismeri, és a mindennapi nyelvben
sem él. Ha a szókártyája sorra kerül, csak a jelen és a folyamatos múlt idejét kérdezzük.

A motor hét igeidőt ismer, a kérdésekben csak az jelenik meg, amelynek a leckéjét a tanuló elkezdte. A vosotros alakjait is ismeri, de
kérdezni csak külön kapcsolóval kérdezi. A condicionalt nem ragozza (D2).
