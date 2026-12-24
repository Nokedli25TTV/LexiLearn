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

## 2. Nyelvtani magyarázatok és feladatok

Az 1–12. lecke 12 nyelvtani eleme és 139 feladata (18 jelentés, 27 választás, 38 kiegészítés, 30 mondatépítés, 26 hibajavítás). A forrás az
`es-src/grammar.json` és az `es-src/lessons/wNN.json`; az alábbi táblázatokat az építő írja belőlük.

| Ellenőrzés | Eredmény |
|---|---|
| Szókincs: a feladatokban, a rossz lehetőségekben és a példákban csak az addigi leckék szavai, ragozott alakjai és a felsorolt funkciószavak szerepelnek | 0 hiba; a gépi ellenőrző az első futásnál öt magyarázatban talált később tanult szót (el, tu, ser, tener), ezek szándékosak, elemenként felsorolva (`odd`) |
| Nyelvtan: minden feladat csak már tanult elemet kér, minden elemhez legalább 6 feladat van | 0 hiba |
| Egyeztetés a jó mondatokban: névelő, birtokos névmás és számnév a főnévvel, személyes névmás az igével | 0 hiba |
| Szerkezet: egyedi azonosító, magyarázat minden feladatnál, a jó válasz nem szerepel a rosszak közt, a szócsempékből minden jó sorrend kirakható, a jó válasz nem ismerhető fel a hosszáról | 0 hiba |
| Helyesírás: 317 spanyol és 739 magyar szóalak a Hunspell es_ES és hu_HU szótárával | csak nevek, a szándékosan hibás alakok (tieno, profesors) és ragtöredékek ismeretlenek |
| Válaszellenőrzés: minden jó válasz átmegy az app ellenőrzőjén, a rosszak egyike sem, ékezet nélkül sem | állandó teszt (`tests/spanish-lessons.test.js`) |
| Kézi átnézés, feladatonként, a tanuló szemével | négy feladat kétértelmű volt vagy hiányzott egy jó válasza: es010-06 (a szakáll és a szemüveg sorrendje), a 8. lecke egyik névkérdése (a zavaró válasz is érthető mondatot adott), es001-13 (Yo me llamo Tom), es010-10 (¿Lleva tu hermano gafas?); javítva |

**Kérdések a lektornak:**

- A magyarázatok magyarul is természetesek-e, főleg a `tener` („van neki”) és a birtokos névmás leírása.
- A „¿De dónde eres?” magyarul „Honnan jöttél?”: elég világos-e, hogy származást kérdez, nem útvonalat.
- Az `es009-10` és a melléknév helye: a magyarázat „többnyire a főnév után” megfogalmazása ezen a szinten elég-e.

A specifikációban szereplő további típusok (igeragozás, hallás, szövegértés, irányított mondatalkotás, beszéd, írás) nem a leckefájlok
feladatai ebben a fázisban: az igeragozást a motor kérdezi, a többi a 4a. és az 5. fázissal jön.

<!-- feladatok: node tools/build-es.mjs -->

### Nyelvtani elemek

| Lecke | Elem | Magyarázat | Példák | Tipikus hiba |
|---|---|---|---|---|
| 1 | **Személyes névmások**<br>`nevmas`, A1, aktív | A spanyolban az ige alakja is megmutatja, kiről van szó, ezért a névmás gyakran elmarad. Kimondjuk, ha hangsúlyos, vagy ha nélküle nem volna világos, kiről beszélünk.<br>Férfira az **él**, nőre az **ella** való; a magyar „ő” mindkettő lehet. Vegyes társaságra a hímnemű **ellos** és **nosotros** áll, csak nőkre az **ellas** és a **nosotras**.<br>Az **usted** és az **ustedes** udvarias megszólítás. Az ige úgy áll mellettük, mint az **él** és az **ellos** mellett.<br>Barátoknak többes számban Spanyolországban **vosotros** jár, Latin-Amerikában **ustedes**. A **vosotros** alakjait elég felismerned. | **Yo soy Ana, ¿y tú?** Én Ana vagyok, és te?<br>**Ella es Marta y él es Luis.** Ő Marta, ő pedig Luis.<br>**¿Usted es Carmen?** Ön Carmen? | ~~El es Pablo.~~<br>**Él es Pablo.**<br>Ékezettel az **él** azt jelenti: ő. Ékezet nélkül az **el** névelő. Ugyanilyen pár a **tú** (te) és a **tu** (a te …d). |
| 1 | **Ser, jelen idő**<br>`ser`, A1, aktív | A **ser** azt mondja meg, ki vagy milyen valaki, és mi valami: név, származás, foglalkozás, tulajdonság.<br>Magyarul harmadik személyben kimarad a „van” (ő Luis). Spanyolul az ige mindig kell: **él es Luis**.<br>Teljesen rendhagyó, az alakjait egyenként érdemes megtanulni. | **Soy Elena.** Elena vagyok.<br>**¿Eres Pablo?** Te vagy Pablo?<br>**Nosotros somos Carmen y José.** Mi Carmen és José vagyunk. | ~~Ella Marta.~~<br>**Ella es Marta.**<br>A magyar mondatban nincs ige, a spanyolban az **es** nem maradhat ki. |
| 1 | **Bemutatkozás: me llamo**<br>`me-llamo`, A1, fordulat | Egyelőre egyben tanuld meg: **me llamo** azt jelenti, hogy hívnak, szó szerint „hívom magamat”.<br>Az ige előtti kis szó a személlyel együtt változik: **me**, **te**, **se**. Az **usted** mellett is **se llama** áll. | **Me llamo Carlos.** Carlosnak hívnak.<br>**¿Cómo te llamas?** Hogy hívnak?<br>**¿Cómo se llama usted?** Hogy hívják önt? | ~~Me llamo es Carlos.~~<br>**Me llamo Carlos.**<br>A név közvetlenül a **me llamo** után jön, **es** nélkül. |
| 2 | **Honnan jöttél? Származás és nemzetiség**<br>`ser-de`, A1, aktív | Származás: **ser** + **de** + hely. A **soy de Budapest** jelentése: Budapestről jöttem, budapesti vagyok.<br>Nemzetiség: a **ser** után **de** nélkül áll, és a személy neméhez igazodik: **Tom es inglés**, **Sophie es francesa**.<br>Ha a hímnemű alak mássalhangzóra végződik, a nőnemű -a-t kap, és az ékezet elmarad: **alemán, alemana**; **francés, francesa**; **inglés, inglesa**.<br>Az ország neve nagybetűs, a nemzetiségé kisbetűs, ahogy magyarul. | **¿De dónde eres?** Honnan jöttél?<br>**Soy de Hungría.** Magyarországról jöttem.<br>**Laura es española, de Sevilla.** Laura spanyol, Sevillából. | ~~Soy de húngaro.~~<br>**Soy húngaro.**<br>A **de** után hely áll: **soy de Hungría**. A nemzetiség előtt nincs **de**. |
| 3 | **Főnevek neme és száma, névelők**<br>`nem-szam`, A1, aktív | Minden főnév hímnemű vagy nőnemű, a tárgyaké is, és a névelő ehhez igazodik. Az új szót mindig a névelőjével együtt tanuld.<br>Az -o végű főnevek többnyire hímneműek (**el libro**), az -a végűek többnyire nőneműek (**la mesa**). Más végződésnél a nemet meg kell jegyezni: **la clase**, **el ordenador**.<br>Többes szám: magánhangzó után -s (**mesas**), mássalhangzó után -es (**ordenadores**). | **Es una silla.** Ez egy szék.<br>**Son los cuadernos.** Ezek a füzetek.<br>**¿Es un libro o un cuaderno?** Ez egy könyv vagy egy füzet? | ~~Son los profesors.~~<br>**Son los profesores.**<br>Mássalhangzó után a többes szám végződése -es, nem -s. |
| 3 | **Foglalkozás névelő nélkül**<br>`foglalkozas`, A1, aktív | A **ser** után a foglalkozás névelő nélkül áll, ahogy a magyarban is: **soy médica**, orvos vagyok.<br>A foglalkozásnak is van neme: **el profesor, la profesora**. Az **estudiante** férfira és nőre ugyanaz. | **Elena es médica.** Elena orvos.<br>**¿Eres estudiante o profesor?** Diák vagy vagy tanár?<br>**Somos estudiantes.** Diákok vagyunk. | ~~Soy un médico.~~<br>**Soy médico.**<br>Az angolban kell névelő (I am a doctor), a spanyolban nem. |
| 5 | **Életkor: Tengo … años**<br>`tengo-anos`, A1, fordulat | A spanyol az életkort a „van neki” igével mondja: **tengo veinte años**, szó szerint húsz évem van.<br>A számnév után a főnév többes számban áll: **veinte años**, **dos mesas**. Magyarul itt egyes szám van.<br>Egyelőre fordulatként tanuld meg. A **tener** többi alakja a 7. leckében jön. | **Tengo quince años.** Tizenöt éves vagyok.<br>**Me llamo Eva y tengo doce años.** Evának hívnak, és tizenkét éves vagyok.<br>**Soy estudiante y tengo veinte años.** Diák vagyok, és húszéves. | ~~Soy veinte años.~~<br>**Tengo veinte años.**<br>Az életkorhoz nem a **ser** kell. A **soy veinte años** szó szerint azt jelentené: húsz év vagyok. |
| 7 | **Tener, jelen idő**<br>`tener`, A1, aktív | A **tener** azt mondja meg, mije vagy kije van valakinek: **tengo un hermano**, van egy fiútestvérem. Magyarul a dolog az alany, spanyolul az, akié: hozzá igazodik az ige.<br>Az első alak rendhagyó: **tengo**. A **tienes**, **tiene**, **tienen** alakban a tő e hangja ie lesz, a **tenemos** alakban megmarad.<br>Az életkor is ezzel az igével áll: **Ana tiene doce años**. | **¿Tienes hermanos?** Vannak testvéreid?<br>**Carmen tiene dos hijas.** Carmennek két lánya van.<br>**Tenemos un hijo de diez años.** Van egy tízéves fiunk. | ~~Tieno una hermana.~~<br>**Tengo una hermana.**<br>A **yo** alakja nem a szabályt követi: **tengo**. |
| 8 | **Birtokos névmás**<br>`birtokos`, A1, aktív | A magyar a szó végén jelöli, kié valami (testvérem), a spanyol a szó előtt: **mi hermano**. Névelő nem kell mellé.<br>A névmás ahhoz igazodik, amije van valakinek, nem ahhoz, akié: **mi primo**, **mis primos**. A **nuestro** nemben is változik: **nuestra abuela**.<br>A **su** többfélét jelenthet: az övé, az öné, az övék. Ha nem világos, kié, a név segít: **el hermano de Ana**. | **Mi abuela es española.** A nagymamám spanyol.<br>**¿De dónde son tus padres?** Honnan jöttek a szüleid?<br>**Nuestra jefa es de Sevilla.** A főnökünk Sevillából jött. | ~~El mi padre es médico.~~<br>**Mi padre es médico.**<br>A birtokos névmás előtt nem áll névelő. |
| 8 | **Kérdőszavak**<br>`kerdoszavak`, A1, aktív | A kérdőszó a mondat elejére kerül, és mindig ékezetes.<br>**Cuántos**, **cuántas**: hány. A főnévhez igazodik, és utána többes szám áll: **cuántos hijos**, **cuántas hijas**.<br>**Cuál**: melyik. Ha egy adatot kérsz, magyarul „mi” felel meg neki: **¿Cuál es tu teléfono?** Többes száma **cuáles**.<br>**Dónde**: hol. A **de** a kérdőszó elé kerül: **de dónde**, honnan. | **¿Cuántos hermanos tienes?** Hány testvéred van?<br>**¿Cuál es tu apellido?** Mi a vezetékneved?<br>**¿De dónde es tu pareja?** Honnan jött a párod? | ~~¿Qué es tu nombre?~~<br>**¿Cuál es tu nombre?**<br>A **qué es** azt kérdezi, mi az, milyen dolog. Névnél és telefonszámnál a **cuál es** a jó. |
| 9 | **A melléknév egyeztetése**<br>`melleknev`, A1, aktív | A melléknév nemben és számban ahhoz igazodik, akiről vagy amiről szól, a **ser** után is: **mis primos son altos**.<br>Az -o végűnek négy alakja van. Az -e vagy mássalhangzó végű többnyire csak számban változik: **inteligente, inteligentes**; **joven, jóvenes**.<br>A főnév mellett a melléknév többnyire a főnév után áll: **una mujer alta**, egy magas nő. | **Mi hermano es alto y mi hermana es baja.** A fiútestvérem magas, a lánytestvérem alacsony.<br>**Mis padres son muy tranquilos.** A szüleim nagyon nyugodtak.<br>**Laura y Eva son jóvenes.** Laura és Eva fiatalok. | ~~Mi madre es simpático.~~<br>**Mi madre es simpática.**<br>A melléknév a **madre** szóhoz igazodik, ezért nőnemű. |
| 9 | **Az -ar végű igék egyes száma**<br>`ar-ige`, A1, aktív | A szabályos ige tőből és ragból áll. Az -ar végű igéknél az -ar helyére egyes számban -o, -as, -a kerül.<br>Az **usted** ugyanazt az alakot kapja, mint az **él** és az **ella**: **¿Usted trabaja en Budapest?**<br>A nyelv neve előtt a **hablar** és az **estudiar** után nincs névelő: **hablo español**. A többes szám és a többi igecsoport a 13. leckében jön. | **Trabajo en Budapest y estudio español.** Budapesten dolgozom, és spanyolul tanulok.<br>**¿Hablas inglés?** Beszélsz angolul?<br>**Mi hermana estudia en Sevilla.** A lánytestvérem Sevillában tanul. | ~~Mi padre trabajo en Alemania.~~<br>**Mi padre trabaja en Alemania.**<br>Az -o az én alakom végződése. Másról szólva -a áll: **trabaja**. |

### Feladatok

#### 1. lecke: Hola, ¿cómo te llamas?

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es001-01 | Jelentés<br>me-llamo, nevmas | Me llamo Carlos, ¿y tú? | Carlosnak hívnak, és téged? | Carlosnak hívják, és téged?<br>Carlosnak hívnak, és önt?<br>Te vagy Carlos? | A **me llamo** a saját neved: így hívnak engem. Az **¿y tú?** azt kérdezi vissza, akit tegezünk. |
| es001-02 | Jelentés<br>nevmas, ser | ¿Usted es Elena? | Ön Elena? | Ő Elena?<br>Te vagy Elena?<br>Én vagyok Elena? | Az **usted** udvarias megszólítás: ön. Az ige ugyanaz az **es**, mint az **ella** mellett. |
| es001-03 | Kiegészítés<br>me-llamo | Hola, \_\_\_ llamo Ana.<br>Szia, Anának hívnak. | me | te<br>se | Rólam szól a mondat, ezért **me** áll az ige előtt: **me llamo**. |
| es001-04 | Kiegészítés<br>me-llamo | ¿Cómo \_\_\_ llamas?<br>Hogy hívnak? | te | me<br>se | Akit tegezel, ahhoz **te** és **llamas** tartozik. |
| es001-05 | Kiegészítés<br>ser, nevmas | Nosotros \_\_\_ Marta y José.<br>Mi Marta és José vagyunk. | somos | son<br>soy | A **nosotros** (mi) alakja **somos**. A **son** az **ellos** és az **ustedes** mellett áll. |
| es001-06 | Választás<br>ser | Yo \_\_\_ Luis.<br>Én Luis vagyok. | soy | eres<br>es | A **yo** (én) alakja **soy**. |
| es001-07 | Választás<br>nevmas | \_\_\_ es Laura.<br>Ő Laura. | Ella | Él<br>Yo | Nőre az **ella**, férfira az **él** való. A magyar „ő” mindkettő lehet. |
| es001-08 | Választás<br>nevmas, me-llamo | ¿Cómo se llama \_\_\_?<br>Hogy hívják önt? | usted | tú<br>yo | A **se llama** mellett **usted** állhat. A **tú** párja **te llamas**. |
| es001-09 | Mondatépítés<br>me-llamo, nevmas | Hogy hívják önt? | ¿Cómo se llama usted?<br>¿Usted cómo se llama? | te | A **se** az ige elé kerül. Az **usted** a mondat végén és az elején is állhat. |
| es001-10 | Mondatépítés<br>ser, nevmas | Ők Pablo és Eva. | Ellos son Pablo y Eva.<br>Ellos son Eva y Pablo. | es | Vegyes társaságra az **ellos** való, és hozzá a **son** alak tartozik. |
| es001-11 | Mondatépítés<br>ser, nevmas | Luis vagyok, és te? | Soy Luis, ¿y tú? | es | Magamról **soy**. A visszakérdezés: **¿y tú?** |
| es001-12 | Hibajavítás<br>ser | Yo es Carmen.<br>Én Carmen vagyok. | Yo soy Carmen. | Yo eres Carmen.<br>Yo son Carmen. | A **yo** mellé **soy** kell. Az **es** másról szól: **ella es Carmen**. |
| es001-13 | Hibajavítás<br>me-llamo | Me llama Tom.<br>Tomnak hívnak. | Me llamo Tom.<br>Yo me llamo Tom. | Se llama Tom.<br>Te llamas Tom. | Az én alakom végződése -o: **me llamo**. A **me llama Tom** mást jelent: Tom hív engem. |

#### 2. lecke: ¿De dónde eres?

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es002-01 | Jelentés<br>ser-de, nevmas | ¿De dónde es usted? | Honnan jött ön? | Honnan jöttél?<br>Honnan jöttek önök?<br>Hogy hívják önt? | A **de dónde** jelentése honnan, az **usted** pedig ön. A **¿De dónde eres?** volna tegező. |
| es002-02 | Jelentés<br>ser-de | Sophie es francesa y Tom es inglés. | Sophie francia, Tom angol. | Sophie angol, Tom francia.<br>Sophie francia, Tom német.<br>Sophie Franciaországba megy, Tom Angliába. | A **francesa** nőnemű alak, francia nőt jelent; az **inglés** hímnemű, angol férfit. |
| es002-03 | Kiegészítés<br>ser-de | ¿De \_\_\_ eres?<br>Honnan jöttél? | dónde | cómo<br>qué | Helyre a **dónde** kérdez. A **de** elé kerül: **de dónde**, honnan. |
| es002-04 | Kiegészítés<br>ser-de | Ana es \_\_\_.<br>Ana magyar. | húngara | húngaro<br>Hungría | Ana nő, ezért a nemzetiség végződése -a. A **Hungría** az ország neve. |
| es002-05 | Kiegészítés<br>ser-de | Luis y Carmen son de \_\_\_.<br>Luis és Carmen Spanyolországból jöttek. | España | español<br>española | A **de** után az ország neve áll, nem a nemzetiség. |
| es002-06 | Választás<br>ser-de | Tom es \_\_\_.<br>Tom angol. | inglés | inglesa<br>Inglaterra | Tom férfi, ezért **inglés**. Az **inglesa** nőre vonatkozik, az **Inglaterra** az ország. |
| es002-07 | Választás<br>ser-de, ser | Nosotros \_\_\_ de Alemania.<br>Mi Németországból jöttünk. | somos | son<br>soy | A **nosotros** mellé **somos** kell. |
| es002-08 | Mondatépítés<br>ser-de | Carlos Spanyolországból jött. | Carlos es de España. | español | A származás: **ser** + **de** + hely. Az **español** a nemzetiség, az **de** nélkül állna: **Carlos es español**. |
| es002-09 | Mondatépítés<br>ser-de, nevmas | Honnan jött ön? | ¿De dónde es usted?<br>¿Usted de dónde es? | eres | Az **usted** mellé **es** kell, az **eres** a **tú** alakja. |
| es002-10 | Hibajavítás<br>ser-de | Eva es de alemana.<br>Eva német. | Eva es alemana.<br>Eva es de Alemania. | Eva es Alemania.<br>Eva es de alemán. | A nemzetiség elé nem kell **de**. Ha **de** áll, utána az ország neve jön: **es de Alemania**. |
| es002-11 | Hibajavítás<br>ser-de | ¿Dónde eres?<br>Honnan jöttél? | ¿De dónde eres?<br>¿De dónde eres tú?<br>¿Tú de dónde eres? | ¿De dónde es?<br>¿De cómo eres? | A honnan kérdéshez kell a **de**: **de dónde**. |

#### 3. lecke: El libro y la mesa

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es003-01 | Jelentés<br>foglalkozas, ser | ¿Eres estudiante o profesora? | Diák vagy vagy tanár? | Diák vagyok vagy tanár?<br>Ön diák vagy tanár?<br>Diák vagy és tanár? | Az **eres** tegező alak, az **o** jelentése vagy. A **profesora** nőt szólít meg. |
| es003-02 | Választás<br>nem-szam | \_\_\_ mesa<br>az asztal | la | el<br>los | A **mesa** nőnemű, ahogy az -a végű főnevek többnyire. |
| es003-03 | Választás<br>nem-szam | \_\_\_ ordenador<br>a számítógép | el | la<br>los | Az **ordenador** hímnemű, ahogy a **profesor** is: az -or végű főnevek többnyire azok. |
| es003-04 | Választás<br>foglalkozas | Melyik mondat helyes?<br>Tanár vagyok. | Soy profesor. | Soy un profesor.<br>Es profesor yo. | Foglalkozás előtt a **ser** után nincs névelő, és magamról **soy** áll. |
| es003-05 | Kiegészítés<br>nem-szam | Es \_\_\_ clase.<br>Ez a tanóra. | la | el<br>las | A **clase** nőnemű. Az -e végű szavak nemét a szóval együtt kell megjegyezni. |
| es003-06 | Kiegészítés<br>nem-szam | Es \_\_\_ silla.<br>Ez egy szék. | una | un<br>unos | A **silla** nőnemű, ezért **una**. Az **un** hímnemű főnév előtt áll. |
| es003-07 | Kiegészítés<br>nem-szam | Son los \_\_\_.<br>Ők a tanárok. | profesores | profesor<br>profesoras | Mássalhangzó után a többes szám végződése -es: **profesor, profesores**. A **los** hímnemű alakot kér. |
| es003-08 | Kiegészítés<br>nem-szam | Son \_\_\_ ventanas.<br>Ezek az ablakok. | las | los<br>la | Nőnemű és többes szám: **las**. |
| es003-09 | Mondatépítés<br>foglalkozas | Elena orvos, és Luis diák. | Elena es médica y Luis es estudiante.<br>Luis es estudiante y Elena es médica. | una | A foglalkozás a **ser** után névelő nélkül áll, ezért az **una** kimarad. |
| es003-10 | Mondatépítés<br>nem-szam | Ez egy könyv vagy egy füzet? | ¿Es un libro o un cuaderno?<br>¿Es un cuaderno o un libro? | una | A **libro** és a **cuaderno** is hímnemű, mindkettő elé **un** kell. |
| es003-11 | Mondatépítés<br>nem-szam | Ezek székek és asztalok. | Son sillas y mesas.<br>Son mesas y sillas. | es | Több dologról **son** áll, és a főnevek is többes számban vannak. |
| es003-12 | Hibajavítás<br>foglalkozas | Soy una médica.<br>Orvos vagyok. (nő mondja) | Soy médica.<br>Yo soy médica. | Soy la médica.<br>Soy un médica. | A foglalkozás a **ser** után névelő nélkül áll. |
| es003-13 | Hibajavítás<br>nem-szam | Es la bolígrafo.<br>Ez a toll. | Es el bolígrafo. | Es los bolígrafo.<br>Es una bolígrafo. | A **bolígrafo** hímnemű, ahogy az -o végű főnevek többnyire. |
| es003-14 | Hibajavítás<br>nem-szam | Son los mesas.<br>Ezek az asztalok. | Son las mesas. | Son la mesas.<br>Son los mesa. | A **mesa** többes számban is nőnemű: **las mesas**. |

#### 4. lecke: Cuatro personas

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es004-01 | Jelentés<br>ser, nem-szam | El nombre es Marta y la ciudad es Sevilla. | A név Marta, a város Sevilla. | A név Marta, az ország Sevilla.<br>Marta neve Sevilla.<br>A név Sevilla, a város Marta. | **El nombre**: a név, **la ciudad**: a város. Az ország **el país** volna. |
| es004-02 | Választás<br>nem-szam | \_\_\_ ciudades<br>a városok | las | los<br>la | A -dad végű főnevek nőneműek: **la ciudad, las ciudades**. |
| es004-03 | Választás<br>ser, foglalkozas | Ana y Luis \_\_\_ estudiantes.<br>Ana és Luis diákok. | son | somos<br>es | Két emberről beszélünk, ezért a harmadik személy többes száma kell: **son**. |
| es004-04 | Kiegészítés<br>nem-szam | Son dos \_\_\_.<br>Ez két szék. | sillas | silla<br>mesas | Kettőtől a számnév után többes szám áll. Magyarul itt egyes szám van: két szék. |
| es004-05 | Kiegészítés<br>nem-szam | Son tres \_\_\_.<br>Ez három ország. | países | país<br>ciudades | Mássalhangzó után -es a többes szám, és az í ékezete megmarad: **país, países**. |
| es004-06 | Mondatépítés<br>nem-szam | hat ajtó és két ablak | seis puertas y dos ventanas<br>dos ventanas y seis puertas | puerta | A számnév után a főnév többes számban áll: **seis puertas, dos ventanas**. |
| es004-07 | Mondatépítés<br>foglalkozas, ser | Ana és Pablo tanárok. | Ana y Pablo son profesores.<br>Pablo y Ana son profesores. | profesor | Két emberről a **son** és a foglalkozás többes száma áll. Vegyes társaságra a hímnemű alak való. |
| es004-08 | Hibajavítás<br>nem-szam | Son cuatro libro.<br>Ez négy könyv. | Son cuatro libros. | Es cuatro libros.<br>Son los cuatro libro. | A számnév után többes szám kell: **cuatro libros**. |

#### 5. lecke: ¿Cómo se escribe?

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es005-01 | Jelentés<br>tengo-anos | Tengo trece años. | Tizenhárom éves vagyok. | Három éves vagyok.<br>Tizenhárom évig voltam ott.<br>Tizenkét éves vagyok. | A **trece** tizenhárom, a **tres** három, a **doce** tizenkettő. A **tengo … años** az életkort mondja meg. |
| es005-02 | Választás<br>nem-szam | La ñ es \_\_\_ letra.<br>Az ñ egy betű. | una | un<br>unas | A **letra** nőnemű: **una letra**. |
| es005-03 | Választás<br>tengo-anos | Melyik mondat helyes?<br>Tizenhat éves vagyok. | Tengo dieciséis años. | Soy dieciséis años.<br>Tengo dieciséis año. | Az életkorhoz **tengo** kell, és a számnév után többes szám: **años**. |
| es005-04 | Kiegészítés<br>tengo-anos | \_\_\_ quince años.<br>Tizenöt éves vagyok. | Tengo<br>Yo tengo | Soy<br>Es | A spanyol az életkort a „van neki” igével mondja: szó szerint tizenöt évem van. |
| es005-05 | Kiegészítés<br>tengo-anos | Tengo once \_\_\_.<br>Tizenegy éves vagyok. | años | año<br>acentos | A számnév után többes szám áll. Az ñ fontos: hullám nélkül másik szó lenne. |
| es005-06 | Mondatépítés<br>tengo-anos | Tizenkét éves vagyok. | Tengo doce años. | soy<br>año | **Tengo** + szám + **años**. A **soy** itt nem használható. |
| es005-07 | Mondatépítés<br>tengo-anos, me-llamo | Anának hívnak, és húszéves vagyok. | Me llamo Ana y tengo veinte años.<br>Tengo veinte años y me llamo Ana. | soy | A név a **me llamo** után áll, az életkort a **tengo** mondja meg. |
| es005-08 | Hibajavítás<br>tengo-anos | Soy veinte años.<br>Húszéves vagyok. | Tengo veinte años.<br>Yo tengo veinte años. | Es veinte años.<br>Me llamo veinte años. | Az életkorhoz nem a **ser** kell, hanem a **tengo**. |
| es005-09 | Hibajavítás<br>nem-szam | Son doce letra.<br>Ez tizenkét betű. | Son doce letras. | Es doce letras.<br>Son las doce letra. | A számnév után a főnév többes számban áll: **doce letras**. |

#### 6. lecke: Me presento

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es006-01 | Jelentés<br>me-llamo | Encantada, me llamo Sophie. | Nagyon örülök, Sophie-nak hívnak. | Nagyon örülök, őt Sophie-nak hívják.<br>Köszönöm, Sophie-nak hívnak.<br>Viszlát, Sophie-nak hívnak. | Az **encantada** bemutatkozáskor hangzik el, nő mondja. A **me llamo** a saját neve. |
| es006-02 | Választás<br>me-llamo | ¿\_\_\_ te llamas?<br>Hogy hívnak? | Cómo | Qué<br>Dónde | Szó szerint: hogyan hívod magad? Ezért a kérdőszó **cómo**. |
| es006-03 | Választás<br>nem-szam | Él es \_\_\_ señor García.<br>Ő García úr. | el | la<br>un | Ha valakiről beszélünk, a **señor** elé névelő kerül. Megszólításkor nem: **Buenos días, señor García**. |
| es006-04 | Kiegészítés<br>nem-szam | Luis es \_\_\_ amigo.<br>Luis egy barát. | un | una<br>unos | Az **amigo** hímnemű és egyes szám: **un amigo**. Nőre: **una amiga**. |
| es006-05 | Kiegészítés<br>ser, me-llamo | Mucho gusto. \_\_\_ Tom.<br>Örvendek. Tom vagyok. | Soy<br>Yo soy<br>Me llamo<br>Yo me llamo | Es<br>Eres | Magamról **soy**. Így is jó: **Me llamo Tom**. |
| es006-06 | Mondatépítés<br>me-llamo, nevmas | Elnézést, hogy hívják önt? | Perdón, ¿cómo se llama usted?<br>Perdón, ¿usted cómo se llama? | te | Az **usted** mellé **se llama** kell, a **te** a tegező kérdésben áll. |
| es006-07 | Mondatépítés<br>ser-de, foglalkozas | Budapestről jöttem, és diák vagyok. | Soy de Budapest y soy estudiante.<br>Soy estudiante y soy de Budapest. | un | A hely elé **de** kell, a foglalkozás elé nem kell semmi. |
| es006-08 | Hibajavítás<br>nem-szam | Buenas días, señor García.<br>Jó reggelt, García úr. | Buenos días, señor García. | Buenos tardes, señor García.<br>Buenos noches, señor García. | A **días** hímnemű, ezért **buenos días**. A **tardes** és a **noches** nőnemű: **buenas tardes, buenas noches**. |
| es006-09 | Hibajavítás<br>nevmas, ser | ¿Usted eres la señora García?<br>Ön García asszony? | ¿Usted es la señora García?<br>¿Es usted la señora García? | ¿Usted soy la señora García?<br>¿Usted son la señora García? | Az **usted** mellett harmadik személyű alak áll: **usted es**. |

#### 7. lecke: Tengo una hermana

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es007-01 | Jelentés<br>tener | Tenemos un hijo y una hija. | Van egy fiunk és egy lányunk. | Van egy fiuk és egy lányuk.<br>Van egy fiam és egy lányom.<br>Van egy fiú- és egy lánytestvérünk. | A **tenemos** jelentése nekünk van. Az **hijo** és az **hija** valakinek a gyereke, a testvér **hermano** és **hermana**. |
| es007-02 | Jelentés<br>tener, tengo-anos | La hermana mayor tiene veinte años. | A nővér húszéves. | A húg húszéves.<br>Az anya húszéves.<br>A nővér tizenkét éves. | A **hermana mayor** az idősebb lánytestvér, a nővér. A **veinte** húsz, a **doce** tizenkettő. |
| es007-03 | Választás<br>tener | Yo \_\_\_ dos hermanas.<br>Nekem két lánytestvérem van. | tengo | tiene<br>soy | A **yo** alakja rendhagyó: **tengo**. |
| es007-04 | Választás<br>tener, nevmas | ¿Usted \_\_\_ hermanos?<br>Önnek vannak testvérei? | tiene | tienes<br>tienen | Az **usted** ugyanazt az alakot kapja, mint az **él** és az **ella**: **tiene**. |
| es007-05 | Kiegészítés<br>tener | ¿\_\_\_ hijos?<br>Vannak gyerekeid? | Tienes<br>Tú tienes | Tiene<br>Tengo | Tegező kérdés: **tienes**. A **los hijos** fiúkat és lányokat együtt is jelent. |
| es007-06 | Kiegészítés<br>tener | Elena \_\_\_ un hermano mayor.<br>Elenának van egy bátyja. | tiene | tienes<br>es | Akinek van valamije, az a mondat alanya: **Elena tiene**. |
| es007-07 | Kiegészítés<br>tener | Nosotros \_\_\_ una hija.<br>Nekünk egy lányunk van. | tenemos | tienen<br>tengo | A **nosotros** alakjában megmarad az e: **tenemos**. |
| es007-08 | Kiegészítés<br>tener | Pablo y Carmen \_\_\_ tres hijos.<br>Pablónak és Carmennek három gyereke van. | tienen | tiene<br>son | Két emberről többes szám harmadik személy áll: **tienen**. |
| es007-09 | Mondatépítés<br>tener | Van egy bátyám és két lánytestvérem. | Tengo un hermano mayor y dos hermanas.<br>Tengo dos hermanas y un hermano mayor. | soy | A **tengo** egyszer elég. A **mayor** a főnév után áll: **hermano mayor**, báty. |
| es007-10 | Mondatépítés<br>tener, tengo-anos | Luis húszéves. | Luis tiene veinte años. | es<br>año | Az életkorhoz a **tener** kell, másról **tiene**. |
| es007-11 | Mondatépítés<br>tener | A szülőknek három gyerekük van. | Los padres tienen tres hijos. | tiene | A **los padres** többes szám, ezért **tienen**. |
| es007-12 | Hibajavítás<br>tener | Yo tieno un hermano.<br>Van egy fiútestvérem. | Yo tengo un hermano.<br>Tengo un hermano. | Yo tiene un hermano.<br>Yo tengo una hermano. | Szabályosan **tieno** volna, de a **yo** alakja rendhagyó: **tengo**. |
| es007-13 | Hibajavítás<br>tener, tengo-anos | Ana es quince años.<br>Ana tizenöt éves. | Ana tiene quince años. | Ana tengo quince años.<br>Ana es de quince años. | Az életkort a **tener** mondja meg: Anának tizenöt éve van. |

#### 8. lecke: Mi familia

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es008-01 | Jelentés<br>birtokos | Su novia es inglesa. | A barátnője angol. | A barátnőm angol.<br>A barátnőd angol.<br>A barátnőnk angol. | A **su** jelentése az övé (vagy az öné, az övék). A **mi** az enyém, a **tu** a tiéd, a **nuestra** a miénk. |
| es008-02 | Jelentés<br>kerdoszavak, birtokos | ¿Cuál es su teléfono, señora? | Mi az ön telefonszáma, asszonyom? | Mi a telefonszámod?<br>Hol van az ön telefonja, asszonyom?<br>Hány telefonja van önnek, asszonyom? | A **cuál es** itt azt kérdezi, mi a szám. Megszólítás mellett a **su** az öné. |
| es008-03 | Kiegészítés<br>birtokos | \_\_\_ abuela es española.<br>A nagymamám spanyol. | Mi | Mis<br>Tu | Egy nagymamáról van szó, ezért **mi**. A **mis** több emberhez vagy dologhoz kell. |
| es008-04 | Kiegészítés<br>birtokos | \_\_\_ sobrinos son de Alemania.<br>Az unokaöccseid Németországból jöttek. | Tus | Tu<br>Sus | Többen vannak, ezért **tus**. Tegezünk, ezért nem **sus**. |
| es008-05 | Kiegészítés<br>kerdoszavak | ¿\_\_\_ hermanos tienes?<br>Hány testvéred van? | Cuántos | Cuántas<br>Cuál | A **cuántos** a főnévhez igazodik: a **hermanos** hímnemű többes szám. |
| es008-06 | Kiegészítés<br>kerdoszavak | ¿\_\_\_ sillas son?<br>Hány szék ez? | Cuántas | Cuántos<br>Cuáles | A **sillas** nőnemű, ezért **cuántas**. A **cuáles** azt kérdezné, melyek. |
| es008-07 | Kiegészítés<br>kerdoszavak | ¿\_\_\_ es tu nombre?<br>Mi a neved? | Cuál | Qué<br>Cuáles | Adatot kérsz (név, telefonszám), ezért **cuál**. A **qué es** azt kérdezné, mi az a dolog. |
| es008-08 | Választás<br>birtokos | \_\_\_ familia es de Hungría.<br>A mi családunk magyarországi. | Nuestra | Nuestro<br>Nuestras | A **familia** nőnemű és egyes szám, a névmás ehhez igazodik, nem ahhoz, hányan vagyunk. |
| es008-09 | Választás<br>birtokos | Marta y \_\_\_ hermanos son de Sevilla.<br>Marta és a testvérei sevillaiak. | sus | su<br>tus | Több testvérről van szó, ezért **sus**, akkor is, ha a testvérek egyetlen emberéi. |
| es008-10 | Választás<br>kerdoszavak, ser-de | ¿De \_\_\_ es tu jefe?<br>Honnan jött a főnököd? | dónde | cuál<br>cuántos | Helyre a **dónde** kérdez: **de dónde**, honnan. |
| es008-11 | Mondatépítés<br>kerdoszavak, tener | Hány éves a nagyapád? | ¿Cuántos años tiene tu abuelo?<br>¿Tu abuelo cuántos años tiene? | es | Szó szerint: hány éve van a nagyapádnak? Ezért a **tener** kell, nem a **ser**. |
| es008-12 | Mondatépítés<br>birtokos, me-llamo | Az unokatestvéremet Pablónak hívják. | Mi primo se llama Pablo. | me<br>el | Másról **se llama**. A birtokos névmás mellé nem kell névelő. |
| es008-13 | Mondatépítés<br>kerdoszavak, birtokos | Melyik a te könyved? | ¿Cuál es tu libro?<br>¿Tu libro cuál es? | qué | Ha több közül választunk, a **cuál** kérdez. |
| es008-14 | Hibajavítás<br>birtokos | Nuestro abuelos son de Francia.<br>A nagyszüleink Franciaországból jöttek. | Nuestros abuelos son de Francia. | Nuestras abuelos son de Francia.<br>Nuestra abuelos son de Francia. | Az **abuelos** hímnemű többes szám, ezért **nuestros**. |
| es008-15 | Hibajavítás<br>kerdoszavak | ¿Qué es tu apellido?<br>Mi a vezetékneved? | ¿Cuál es tu apellido? | ¿Cuáles es tu apellido?<br>¿Dónde es tu apellido? | Névnél a **cuál es** kérdez. A **qué es** azt kérdezné, mi az a dolog, hogy vezetéknév. |
| es008-16 | Hibajavítás<br>birtokos | La mi pareja es médica.<br>A párom orvos. | Mi pareja es médica. | La pareja mi es médica.<br>Mis pareja es médica. | A birtokos névmás előtt nem áll névelő, bár magyarul ott van: a párom. |

#### 9. lecke: Es alto y simpático

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es009-01 | Jelentés<br>ar-ige | Estudio y trabajo en Sevilla. | Sevillában tanulok és dolgozom. | Sevillában tanul és dolgozik.<br>Sevillában tanulsz és dolgozol.<br>Sevillában tanultam, most dolgozom. | Az -o végződés az én alakom: **estudio, trabajo**. |
| es009-02 | Jelentés<br>melleknev, birtokos | Mi jefa es un poco baja. | A főnököm egy kicsit alacsony. | A főnököm nagyon alacsony.<br>A főnököm egy kicsit magas.<br>A főnököd egy kicsit alacsony. | **Un poco**: egy kicsit, **baja**: alacsony. A **jefa** és a **baja** mutatja, hogy nőről van szó. |
| es009-03 | Kiegészítés<br>melleknev | Mi hermana es muy \_\_\_.<br>A lánytestvérem nagyon magas. | alta | alto<br>altas | Egy nőről van szó, ezért **alta**. A **muy** nem változik. |
| es009-04 | Kiegészítés<br>melleknev | Mis primos son \_\_\_.<br>Az unokatestvéreim kedvesek. | simpáticos | simpático<br>simpáticas | A **primos** hímnemű többes szám, a melléknév is az lesz: **simpáticos**. |
| es009-05 | Kiegészítés<br>melleknev | Laura y Eva son \_\_\_.<br>Laura és Eva fiatalok. | jóvenes | joven<br>bajas | A **joven** nőnemben ugyanaz, többes számban -es-t és ékezetet kap: **jóvenes**. |
| es009-06 | Kiegészítés<br>ar-ige | Yo \_\_\_ en Budapest.<br>Én Budapesten dolgozom. | trabajo | trabaja<br>trabajas | A **yo** végződése -o: **trabajo**. |
| es009-07 | Kiegészítés<br>ar-ige | ¿Tú \_\_\_ español?<br>Te beszélsz spanyolul? | hablas | habla<br>hablo | A **tú** végződése -as: **hablas**. |
| es009-08 | Kiegészítés<br>ar-ige | Mi padre \_\_\_ inglés.<br>Apám angolul tanul. | estudia | estudio<br>estudias | Másról -a végződés áll: **estudia**. |
| es009-09 | Választás<br>ar-ige, nevmas | ¿Usted \_\_\_ alemán?<br>Ön beszél németül? | habla | hablas<br>hablo | Az **usted** mellett az -a végű alak áll, mint az **él** mellett. |
| es009-10 | Választás<br>melleknev | Melyik mondat helyes?<br>Két magas lányom van. | Tengo dos hijas altas. | Tengo dos altas hijas.<br>Tengo dos hijas altos. | A melléknév itt a főnév után áll, és hozzá igazodik: nőnem, többes szám. |
| es009-11 | Választás<br>melleknev | Mi abuelo es \_\_\_.<br>A nagyapám nyugodt. | tranquilo | tranquila<br>tranquilos | Egy férfiról van szó: **tranquilo**. |
| es009-12 | Mondatépítés<br>melleknev, birtokos | A nagymamám nagyon nyugodt. | Mi abuela es muy tranquila. | tranquilo | A **muy** a melléknév elé kerül, a melléknév az **abuela** szóhoz igazodik. |
| es009-13 | Mondatépítés<br>ar-ige | Beszélek magyarul és egy kicsit spanyolul. | Hablo húngaro y un poco de español.<br>Hablo un poco de español y húngaro. | muy | Főnév előtt **un poco de** áll. A nyelv neve elé nem kell névelő. |
| es009-14 | Mondatépítés<br>melleknev | Marta fiatal és kedves. | Marta es joven y simpática.<br>Marta es simpática y joven. | simpático | A **joven** nőnemben is ugyanaz, a **simpático** viszont -a-ra vált. |
| es009-15 | Hibajavítás<br>melleknev | Mi madre es muy simpático.<br>Az anyám nagyon kedves. | Mi madre es muy simpática. | Mi madre es muy simpáticas.<br>Mis madre es muy simpática. | A melléknév a **madre** szóhoz igazodik: nőnem, egyes szám. |
| es009-16 | Hibajavítás<br>melleknev | Las profesoras son guapa.<br>A tanárnők csinosak. | Las profesoras son guapas. | Las profesoras son guapos.<br>Las profesoras es guapa. | Többekről van szó, a melléknév is többes számba kerül: **guapas**. Magyarul is: csinosak. |
| es009-17 | Hibajavítás<br>ar-ige | Mi hermano trabajo en Alemania.<br>A fiútestvérem Németországban dolgozik. | Mi hermano trabaja en Alemania. | Mi hermano trabajas en Alemania.<br>Mi hermano es trabaja en Alemania. | Az -o az én alakom végződése. Másról: **trabaja**. |

#### 10. lecke: Una foto de familia

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es010-01 | Jelentés<br>melleknev, tener | Mi prima es morena y tiene el pelo corto. | Az unokatestvérem barna, és rövid haja van. | Az unokatestvérem barna, és hosszú haja van.<br>Az unokatestvérem szőke, és rövid haja van.<br>Az unokatestvéred barna, és rövid haja van. | **Morena**: barna hajú vagy bőrű, **corto**: rövid. A **mi** az enyém. |
| es010-02 | Jelentés<br>kerdoszavak, birtokos | ¿Cuál es tu foto? | Melyik a te fényképed? | Hol van a fényképed?<br>Kié ez a fénykép?<br>Hány fényképed van? | A **cuál** több közül kérdez: melyik. |
| es010-03 | Kiegészítés<br>ar-ige | Mi padre \_\_\_ gafas.<br>Apám szemüveget visel. | lleva | llevo<br>llevas | Másról -a végződés: **lleva**. A **llevar** a ruhára, szemüvegre is való: visel. |
| es010-04 | Kiegészítés<br>melleknev | Elena tiene el pelo \_\_\_.<br>Elenának hosszú haja van. | largo | larga<br>largos | A melléknév a **pelo** szóhoz igazodik, nem Elenához: **el pelo largo**. |
| es010-05 | Választás<br>nem-szam | Mi abuela tiene \_\_\_ pelo corto.<br>A nagymamámnak rövid haja van. | el | la<br>los | Hajnál és testrésznél a **tener** után határozott névelő áll: **tiene el pelo corto**. |
| es010-06 | Mondatépítés<br>ar-ige, birtokos | A nagybátyám szakállat és szemüveget visel. | Mi tío lleva barba y gafas.<br>Mi tío lleva gafas y barba. | llevo | Másról **lleva**. A szakáll és a szemüveg itt névelő nélkül áll: **lleva barba y gafas**. |
| es010-07 | Mondatépítés<br>melleknev, tener | Evának hosszú haja van. | Eva tiene el pelo largo. | larga | A **pelo** hímnemű, ezért **largo**, akkor is, ha nőről van szó. |
| es010-08 | Mondatépítés<br>birtokos, nem-szam | Ez egy fénykép a családomról. | Es una foto de mi familia. | un | A **foto** nőnemű, pedig -o a vége: **la foto, una foto**. |
| es010-09 | Hibajavítás<br>melleknev | Mi tía es rubio.<br>A nagynéném szőke. | Mi tía es rubia. | Mi tía es rubias.<br>Mi tía es un rubio. | A **tía** nőnemű, ezért **rubia**. |
| es010-10 | Hibajavítás<br>ar-ige | ¿Llevas gafas tu hermano?<br>A fiútestvéred visel szemüveget? | ¿Lleva gafas tu hermano?<br>¿Tu hermano lleva gafas?<br>¿Lleva tu hermano gafas? | ¿Llevo gafas tu hermano?<br>¿Llevas gafas tus hermano? | A kérdés a testvérről szól, nem arról, akit tegezünk, ezért **lleva**. |

#### 11. lecke: ¿Quién es?

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es011-01 | Jelentés<br>kerdoszavak, tener, birtokos | ¿Cuántos años tiene su mujer? | Hány éves a felesége? | Hány éves a feleséged?<br>Ki a felesége?<br>Hány éves a férje? | A **cuántos años tiene** az életkort kérdezi, a **su mujer** az ő vagy az ön felesége. |
| es011-02 | Választás<br>tener, tengo-anos | Mi madre \_\_\_ cincuenta años.<br>Anyám ötvenéves. | tiene | es<br>tengo | Az életkorhoz a **tener** kell, másról **tiene**. |
| es011-03 | Választás<br>melleknev, nem-szam | Melyik mondat helyes?<br>Ő egy magas férfi. | Es un hombre alto. | Es un hombre alta.<br>Es una hombre alto. | Az **hombre** hímnemű: **un** és **alto** illik hozzá. |
| es011-04 | Kiegészítés<br>melleknev | Es una mujer muy \_\_\_.<br>Nagyon alacsony nő. | baja | bajo<br>bajas | A melléknév a **mujer** szóhoz igazodik: **baja**. |
| es011-05 | Kiegészítés<br>birtokos | ¿Quién es \_\_\_ jefa?<br>Ki a mi főnökünk? | nuestra | nuestro<br>nuestras | A **jefa** nőnemű egyes szám, ezért **nuestra**. |
| es011-06 | Mondatépítés<br>birtokos, ser | A szakállas férfi a főnököm. | El hombre de la barba es mi jefe.<br>Mi jefe es el hombre de la barba. | un | A „szakállas” spanyolul **de la barba**: az a férfi, akinek szakálla van. |
| es011-07 | Mondatépítés<br>tener, nem-szam | Elnézést, van egy kérdésem. | Perdón, tengo una pregunta. | un | A **pregunta** nőnemű: **una pregunta**. |
| es011-08 | Hibajavítás<br>ser | ¿Quiénes es tus padres?<br>Kik a szüleid? | ¿Quiénes son tus padres? | ¿Quién es tus padres?<br>¿Quiénes somos tus padres? | A **tus padres** többes szám, az ige is az: **son**. |
| es011-09 | Hibajavítás<br>kerdoszavak, nem-szam | ¿Cuántos preguntas tienes?<br>Hány kérdésed van? | ¿Cuántas preguntas tienes?<br>¿Cuántas preguntas tienes tú? | ¿Cuántas pregunta tienes?<br>¿Cuáles preguntas tienes? | A **preguntas** nőnemű, ezért **cuántas**. |

#### 12. lecke: Mi gente

| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |
|---|---|---|---|---|---|
| es012-01 | Jelentés<br>ar-ige, tener | Mi abuela trabaja en una escuela y tiene sesenta años. | A nagymamám egy iskolában dolgozik, és hatvanéves. | A nagymamám egy iskolában dolgozik, és hetvenéves.<br>A nagymamám egy kórházban dolgozik, és hatvanéves.<br>A nagymamád egy iskolában dolgozik, és hatvanéves. | **Escuela**: iskola, **sesenta**: hatvan. A **setenta** volna hetven. |
| es012-02 | Választás<br>nem-szam, melleknev | \_\_\_ policías son muy simpáticos.<br>A rendőrök nagyon kedvesek. | Los | Las<br>El | A **simpáticos** hímnemű többes szám, ezért **los**. A **policía** férfi és nő is lehet. |
| es012-03 | Választás<br>foglalkozas | Melyik mondat helyes?<br>A nagynéném ápolónő. | Mi tía es enfermera. | Mi tía es una enfermero.<br>Mis tía es enfermera. | A foglalkozás névelő nélkül áll, és a nőnemű alak kell: **enfermera**. |
| es012-04 | Kiegészítés<br>foglalkozas | Mi hermana es \_\_\_.<br>A lánytestvérem szakács. | cocinera | cocinero<br>cocineras | Nőről a foglalkozás nőnemű alakja áll: **cocinera**. |
| es012-05 | Kiegészítés<br>ar-ige | Mi marido \_\_\_ en una fábrica.<br>A férjem egy gyárban dolgozik. | trabaja | trabajo<br>trabajas | Másról -a végződés: **trabaja**. |
| es012-06 | Kiegészítés<br>melleknev | Mis compañeras son muy \_\_\_.<br>A munkatársnőim nagyon okosak. | inteligentes | inteligente<br>simpáticos | Az -e végű melléknév nőnemben is ugyanaz, többes számban -s-t kap. |
| es012-07 | Mondatépítés<br>foglalkozas, ser | Carlos és Elena eladók egy üzletben. | Carlos y Elena son vendedores en una tienda.<br>Elena y Carlos son vendedores en una tienda. | es | Két emberről **son**. A foglalkozás többes száma: **vendedores**. |
| es012-08 | Mondatépítés<br>foglalkozas, ar-ige, birtokos | A barátnőm ügyvéd, és franciául tanul. | Mi novia es abogada y estudia francés.<br>Mi novia estudia francés y es abogada. | una | A foglalkozás elé nem kell **una**, a nyelv neve elé sem névelő. |
| es012-09 | Hibajavítás<br>foglalkozas | Mi padre es un ingeniero.<br>Az apám mérnök. | Mi padre es ingeniero. | Mi padre es ingeniera.<br>Mi padre tiene ingeniero. | A **ser** után a foglalkozás névelő nélkül áll. |
| es012-10 | Hibajavítás<br>birtokos | Nuestra jefe trabaja en la oficina.<br>A főnökünk az irodában dolgozik. | Nuestro jefe trabaja en la oficina.<br>Nuestra jefa trabaja en la oficina. | Nuestros jefe trabaja en la oficina.<br>Nuestras jefa trabaja en la oficina. | A névmás és a főnév neme egyezik: **nuestro jefe**, vagy ha nő, **nuestra jefa**. |
