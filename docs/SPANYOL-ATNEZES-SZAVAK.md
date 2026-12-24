# LexiLearn: a spanyol szókártyák átnézési jegyzőkönyve

**Adag:** az 1. és a 2. hét szókincse, 144 szó (1–12. lecke). **Állapot:** elkészült, gépi és kézi ellenőrzés után, **lektorálatlan**.
A specifikáció 15. pontja szerinti kapu: gépi ellenőrzés, kézi átnézés, második forrás, jegyzőkönyv.

## Mit ellenőriztünk

| Szempont | Hogyan | Eredmény |
|---|---|---|
| Szerkezet | `tools/build-es.mjs`: leckénként 12 szó, témakörök a tanterv táblázata szerint, egyedi azonosító és szó, minden kötelező adat megvan | 0 hiba |
| Névelő, nem, többes szám, nőnemű alak | szabály szerint kiszámolva és a forrással összevetve | 0 hiba |
| Példamondat | csak a leckéig tanult szót, alakot és funkciószót használ; benne van a kérdezett szó | 0 hiba |
| Írás | a szavak és a példamondatok minden alakja (405 különböző) az es_ES helyesírási szótárban (Hunspell) | mind ismert; kivétel az ñ betű neve, három idegen tulajdonnév és az idézett magyar „ablak” |
| Kiejtés | a saját, szabály szerinti átírás összevetve az eSpeak NG spanyolországi hangjával, hangsor és hangsúly szerint | 144-ből 144 egyezik; az eltérések csak a jelölésből adódnak (hangsúlyjel helye, n és m hasonulása, egytagú szavak) |
| Igealakok | a hét ige jelen ideje összevetve a Verbiste adataival | mind egyezik |
| Számok | a 28 számnév összevetve a num2words spanyol kimenetével | mind egyezik |
| Jelentés | kézi átnézés, mellette a FreeDict spanyol–angol szótár | nincs ellentmondás; amit a szótár nem tartalmaz, az kézi átnézéssel ment át |
| Szint | az Instituto Cervantes A1–A2 fogalomjegyzékei ([általános](https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/niveles/08_nociones_generales_inventario_a1-a2.htm), [témák szerint](https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/niveles/09_nociones_especificas_inventario_a1-a2.htm)) | 100 szó szerint szerepel; a többi 44 köszönés, fordulat, ország és nemzetiség, számnév vagy nőnemű rokonnév, ezeket a jegyzék csoportként adja meg |
| Válaszellenőrzés | minden kártyára beírva: a szó, az ékezet nélküli és a nőnemű alakja, a másik 143 szó, 155 hasonló szó és 47 funkciószó | állandó teszt: `tests/spanish-words.test.js` |

## Amit az ellenőrzés talált, és kijavítottunk

- A „la estudiante” és a „la policía” rossz névelőnek számított, pedig a szó nőnemű alakja. Most jó válasz.
- Ahol a nőnemű alak magyarul más szó (úr és hölgy, unokaöcs és unokahúg, kisfiú és kislány, a barát, akivel jár, és a barátnő), ott a
  nőnemű alak nem jó válasz a hímnemű jelentésre: az app megmondja, mit jelent.
- Magyar válasznál az elírástűrés egy másik tanult szót is elfogadott volna (édesanya az édesapa helyett, tizenegy a tizennégy helyett). A
  spanyolnál ami egy másik tanult szó jelentése, az nem elírás. A japán és az angol ellenőrzés nem változott.
- Az „el computador” nem egész Latin-Amerikában szokásos, hanem főleg Chilében és Kolumbiában
  ([DPD](https://www.rae.es/dpd/computador)); a „computadora” az általános amerikai alak.

## Eltérés a tantervtől

- A „cero” a 4. lecke helyett az 5.-ben van, a telefonszámoknál. A 4. leckében a tíz szám és a két kötelező szó (el nombre, la ciudad) éppen 12.
- Számoknál a 17, 18, 19 és a 22–29 nem külön kártya: a dieciséis és a veintiuno megjegyzése mondja meg, hogyan épülnek.
- A tanterv „los ojos” példája a kártyán „el ojo”, a megjegyzésben a többes számmal.

## Nyitott kérdések egy későbbi lektornak

A lektorálást nem kezdeményezzük; ezek a kérdések addig is nyitva maradnak.

1. Az ll és az y jele `/ʝ/` (a mai spanyolországi többség kiejtése). Néhány szótár az ll-t `/ʎ/` jellel írja. Megfelel így?
2. „La médica”: elfogadott alak, de a „la médico” is él. Szerepeljen a változatok közt?
3. „El novio”: barát (akivel jár), vőlegény. Megtévesztő-e a két jelentés együtt az A1 elején?
4. „Mayor”: idősebb, idős. Elég-e ennyi, vagy a „nagyobb” is kell már itt?
5. „Los lentes” és „los anteojos”: mindkettő „Latin-Amerika” jelzéssel áll, pedig országonként más a szokásosabb. Kell-e pontosabb jelölés?
6. Az egyszerű példamondatok közt van, amelyik inkább gyakorlómondat, mint élő beszéd (Uno y uno son dos). Elfogadható az első héten?

## A 144 szó

<!-- szótáblázat: node tools/build-es.mjs -->

### 1. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **hola** |  | szia, helló<br>_Napszaktól függetlenül, ismerősnek és ismeretlennek is._ | /ˈo.la/ | Hola, soy Ana.<br>Szia, Ana vagyok. |
| **adiós** | hasta luego | viszontlátásra<br>_Hosszabb búcsúnál. Ha hamarosan találkoztok, a hasta luego a szokásos._ | /aˈdjos/ | Adiós, Luis.<br>Viszontlátásra, Luis. |
| **buenos días** |  | jó reggelt, jó napot (ebéd előtt)<br>_Egészen ebédig, nem csak kora reggel._ | /ˈbwe.nos ˈdi.as/ | Buenos días, soy Marta.<br>Jó reggelt, Marta vagyok. |
| **buenas tardes** |  | jó napot (ebéd után)<br>_Ebédtől sötétedésig._ | /ˈbwe.nas ˈtaɾ.des/ | Buenas tardes, me llamo Pablo.<br>Jó napot, Pablónak hívnak. |
| **buenas noches** |  | jó estét, jó éjszakát<br>_Sötétedés után, köszönésre és búcsúzásra is._ | /ˈbwe.nas ˈno.tʃes/ | Buenas noches, Elena.<br>Jó éjszakát, Elena. |
| **gracias** |  | köszönöm, kösz<br>_Nyomatékosabban: muchas gracias, nagyon köszönöm._ | /ˈɡɾa.θjas/ | Sí, gracias.<br>Igen, köszönöm. |
| **de nada** |  | szívesen, nincs mit<br>_Válasz arra, hogy gracias._ | /de ˈna.da/ | Gracias, Luis. De nada, Ana.<br>Köszönöm, Luis. Szívesen, Ana. |
| **por favor** |  | kérem, legyen szíves<br>_Kérés mellé, a mondat végére vagy elejére._ | /poɾ faˈboɾ/ | ¿Cómo se llama usted, por favor?<br>Hogy hívják önt, kérem? |
| **perdón** |  | bocsánat, elnézést<br>_Megszólításra és bocsánatkérésre is._ | /peɾˈdon/ | Perdón, ¿cómo te llamas?<br>Bocsánat, hogy hívnak? |
| **sí** |  | igen<br>_Ékezettel: ékezet nélkül a si azt jelenti, hogy ha._ | /si/ | Sí, soy yo.<br>Igen, én vagyok. |
| **no** |  | nem<br>_Válaszként és az ige előtt is: no entiendo, nem értem._ | /no/ | No, soy Elena.<br>Nem, Elena vagyok. |
| **llamarse** | me llamo, te llamas, se llama, nos llamamos, os llamáis, se llaman | hívják (valahogy)<br>_Visszaható ige: a me, te, se névmás vele ragozódik._ | /ʝaˈmaɾ.se/ | Se llama Carlos.<br>Carlosnak hívják. |

### 2. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **ser** | soy, eres, es, somos, sois, son | van (valamilyen), lenni<br>_Név, származás, foglalkozás, tulajdonság. A helyet és az állapotot később az estar fejezi ki._ | /seɾ/ | Soy de Budapest.<br>Budapesti vagyok. |
| **el país** | los países | ország | /paˈis/ | ¿De qué país eres?<br>Melyik országból jöttél? |
| **Hungría** |  | Magyarország | /unˈɡɾi.a/ | Soy de Hungría.<br>Magyarországról jöttem. |
| **húngaro** | húngaros, húngara | magyar<br>_A nemzetiség és a nyelv neve kisbetűs. A nyelv neve a hímnemű alak._ | /ˈun.ɡa.ɾo/ | Elena es húngara.<br>Elena magyar. |
| **España** |  | Spanyolország | /esˈpa.ɲa/ | Luis es de España.<br>Luis Spanyolországból jött. |
| **español** | españoles, española | spanyol | /es.paˈɲol/ | ¿Eres español?<br>Spanyol vagy? |
| **Alemania** |  | Németország | /a.leˈma.nja/ | Somos de Alemania.<br>Németországból jöttünk. |
| **alemán** | alemanes, alemana | német | /a.leˈman/ | Eva es alemana.<br>Eva német. |
| **Francia** |  | Franciaország | /ˈfɾan.θja/ | ¿Eres de Francia?<br>Franciaországból jöttél? |
| **francés** | franceses, francesa | francia | /fɾanˈθes/ | Sophie es francesa.<br>Sophie francia. |
| **Inglaterra** |  | Anglia | /in.ɡlaˈte.ra/ | Ella es de Inglaterra.<br>Ő Angliából jött. |
| **inglés** | ingleses, inglesa | angol | /inˈɡles/ | Tom es inglés.<br>Tom angol. |

### 3. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **el médico** | los médicos, la médica | orvos<br>_Foglalkozás előtt, a ser után nincs névelő._ | /ˈme.di.ko/ | Carlos es médico.<br>Carlos orvos. |
| **el profesor** | los profesores, la profesora | tanár<br>_Egy s-szel írjuk._ | /pɾo.feˈsoɾ/ | Marta es profesora.<br>Marta tanár. |
| **el estudiante** | los estudiantes, la estudiante | diák, egyetemista<br>_Férfira és nőre ugyanaz a szó, csak a névelő változik._ | /es.tuˈdjan.te/ | Soy estudiante.<br>Diák vagyok. |
| **el libro** | los libros | könyv | /ˈli.bɾo/ | Es un libro de español.<br>Ez egy spanyolkönyv. |
| **la mesa** | las mesas | asztal | /ˈme.sa/ | ¿Qué es? Es una mesa.<br>Mi ez? Egy asztal. |
| **la silla** | las sillas | szék | /ˈsi.ʝa/ | Una mesa y una silla, por favor.<br>Egy asztalt és egy széket kérek. |
| **el bolígrafo** | los bolígrafos | toll, golyóstoll | /boˈli.ɡɾa.fo/ | Un libro y un bolígrafo, por favor.<br>Egy könyvet és egy tollat kérek. |
| **el cuaderno** | los cuadernos | füzet | /kwaˈdeɾ.no/ | ¿Es un libro o un cuaderno?<br>Ez könyv vagy füzet? |
| **la puerta** | las puertas | ajtó | /ˈpweɾ.ta/ | ¿Es una puerta o una ventana?<br>Ez ajtó vagy ablak? |
| **la ventana** | las ventanas | ablak | /benˈta.na/ | ¿Qué son? Son ventanas.<br>Mik ezek? Ablakok. |
| **el ordenador** | los ordenadores, la computadora (Latin-Amerika), el computador (Chile, Kolumbia) | számítógép | /oɾ.de.naˈdoɾ/ | Los ordenadores son de Alemania.<br>A számítógépek Németországból valók. |
| **la clase** | las clases | tanóra, óra (iskolai), osztály | /ˈkla.se/ | Es la clase de español.<br>Ez a spanyolóra. |

### 4. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **uno** |  | egy (számoláskor)<br>_Főnév előtt un vagy una: un libro, una mesa._ | /ˈu.no/ | Uno y uno son dos.<br>Egy meg egy az kettő. |
| **dos** |  | kettő, két | /dos/ | Dos libros, por favor.<br>Két könyvet kérek. |
| **tres** |  | három | /tɾes/ | Somos tres.<br>Hárman vagyunk. |
| **cuatro** |  | négy | /ˈkwa.tɾo/ | Somos cuatro estudiantes.<br>Négy diák vagyunk. |
| **cinco** |  | öt | /ˈθin.ko/ | Dos y tres son cinco.<br>Kettő meg három az öt. |
| **seis** |  | hat | /seis/ | Seis bolígrafos, por favor.<br>Hat tollat kérek. |
| **siete** |  | hét (szám) | /ˈsje.te/ | Somos siete.<br>Heten vagyunk. |
| **ocho** |  | nyolc | /ˈo.tʃo/ | Cinco y tres son ocho.<br>Öt meg három az nyolc. |
| **nueve** |  | kilenc | /ˈnwe.be/ | Son nueve cuadernos.<br>Ez kilenc füzet. |
| **diez** |  | tíz | /djeθ/ | Diez estudiantes son de Hungría.<br>Tíz diák Magyarországról jött. |
| **el nombre** | los nombres | név, keresztnév | /ˈnom.bɾe/ | Carmen es un nombre español.<br>A Carmen spanyol név. |
| **la ciudad** | las ciudades | város | /θjuˈdad/ | Sevilla es una ciudad de España.<br>Sevilla spanyol város. |

### 5. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **cero** |  | nulla | /ˈθe.ɾo/ | Diez y cero son diez.<br>Tíz meg nulla az tíz. |
| **once** |  | tizenegy | /ˈon.θe/ | Somos once estudiantes.<br>Tizenegy diák vagyunk. |
| **doce** |  | tizenkettő, tizenkét | /ˈdo.θe/ | Doce cuadernos, por favor.<br>Tizenkét füzetet kérek. |
| **trece** |  | tizenhárom | /ˈtɾe.θe/ | Tengo trece años.<br>Tizenhárom éves vagyok. |
| **catorce** |  | tizennégy | /kaˈtoɾ.θe/ | Diez y cuatro son catorce.<br>Tíz meg négy az tizennégy. |
| **quince** |  | tizenöt | /ˈkin.θe/ | Tengo quince años.<br>Tizenöt éves vagyok. |
| **dieciséis** |  | tizenhat<br>_A 17, a 18 és a 19 ugyanígy épül: diecisiete, dieciocho, diecinueve._ | /dje.θiˈseis/ | Ocho y ocho son dieciséis.<br>Nyolc meg nyolc az tizenhat. |
| **veinte** |  | húsz | /ˈbein.te/ | Tengo veinte años.<br>Húszéves vagyok. |
| **el año** | los años | év<br>_Az életkort a tener igével mondjuk: tengo … años. Az ñ külön betű, nem hagyható el._ | /ˈa.ɲo/ | Tengo diez años.<br>Tízéves vagyok. |
| **el teléfono** | los teléfonos | telefon | /teˈle.fo.no/ | Un teléfono y un ordenador, por favor.<br>Egy telefont és egy számítógépet kérek. |
| **la letra** | las letras | betű | /ˈle.tɾa/ | La ñ es una letra española.<br>Az ñ spanyol betű. |
| **el acento** | los acentos | ékezet, hangsúly | /aˈθen.to/ | Es una letra con acento.<br>Ez ékezetes betű. |

### 6. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **mucho gusto** | encantado, encantada | örvendek<br>_Bemutatkozáskor, férfi és nő is így mondja._ | /ˈmu.tʃo ˈɡus.to/ | Mucho gusto, soy Carlos.<br>Örvendek, Carlos vagyok. |
| **encantado** | encantada, mucho gusto | nagyon örülök (bemutatkozáskor)<br>_Férfi azt mondja, encantado, nő azt, encantada._ | /en.kanˈta.do/ | Encantada, me llamo Laura.<br>Nagyon örülök, Laurának hívnak. |
| **no entiendo** |  | nem értem<br>_Az entender ige alakja; egyelőre egyben tanuld meg._ | /ˈno enˈtjen.do/ | Perdón, no entiendo.<br>Bocsánat, nem értem. |
| **¿qué tal?** |  | hogy vagy?<br>_Kötetlen köszönés része; a szokásos válasz: bien, gracias._ | /ˈke ˈtal/ | Hola, Luis, ¿qué tal?<br>Szia, Luis, hogy vagy? |
| **bien** |  | jól<br>_A szokásos válasz arra, hogy ¿qué tal?_ | /bjen/ | Bien, gracias.<br>Jól, köszönöm. |
| **hasta luego** | adiós | viszlát, később találkozunk<br>_A leggyakoribb hétköznapi búcsú, akkor is, ha nem biztos a találkozás._ | /ˈas.ta ˈlwe.ɡo/ | Hasta luego, Marta.<br>Viszlát, Marta. |
| **el señor** | los señores, la señora (hölgy, asszony) | úr<br>_Megszólításkor névelő nélkül: señor García._ | /seˈɲoɾ/ | ¿Es usted el señor García?<br>Ön García úr? |
| **el amigo** | los amigos, la amiga | barát<br>_Baráti kapcsolat; a la amiga barátnő, női barát. Akivel jársz: el novio, la novia._ | /aˈmi.ɡo/ | Somos amigos.<br>Barátok vagyunk. |
| **el apellido** | los apellidos | vezetéknév<br>_Spanyolországban két vezetéknév szokásos: egy az egyik szülőtől, egy a másiktól._ | /a.peˈʝi.do/ | García es un apellido español.<br>A García spanyol vezetéknév. |
| **¿cómo se dice…?** |  | hogy mondják?<br>_A végén áll, melyik nyelven: en español, en húngaro._ | /ˈko.mo se ˈdi.θe/ | ¿Cómo se dice «ablak» en español?<br>Hogy mondják spanyolul azt, hogy ablak? |
| **más despacio** |  | lassabban<br>_Önmagában is kérés; a por favor teszi udvariassá._ | /ˈmas desˈpa.θjo/ | Más despacio, por favor.<br>Lassabban, kérem. |
| **otra vez** |  | még egyszer, újra<br>_Kérésként önmagában is megáll._ | /ˈo.tɾa ˈbeθ/ | Otra vez, por favor.<br>Még egyszer, kérem. |

### 7. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **la familia** | las familias | család | /faˈmi.lja/ | Somos una familia húngara.<br>Magyar család vagyunk. |
| **la madre** | las madres | anya, édesanya | /ˈma.dɾe/ | La madre se llama Carmen.<br>Az anyát Carmennek hívják. |
| **el padre** | los padres | apa, édesapa | /ˈpa.dɾe/ | El padre es de Sevilla.<br>Az apa Sevillából jött. |
| **los padres** |  | szülők<br>_Az apa és az anya együtt. Az el padre többes száma is ez: apák._ | /ˈpa.dɾes/ | Los padres tienen dos hijos.<br>A szülőknek két gyerekük van. |
| **la hermana** | las hermanas | lánytestvér, nővér, húg | /eɾˈma.na/ | Tengo una hermana.<br>Van egy lánytestvérem. |
| **el hermano** | los hermanos | fiútestvér, báty, öcs<br>_A los hermanos testvéreket is jelent, fiúkat és lányokat együtt._ | /eɾˈma.no/ | ¿Tienes hermanos?<br>Vannak testvéreid? |
| **el hijo** | los hijos | fia (valakinek), fiúgyermek<br>_A los hijos valakinek a gyerekei, fiúk és lányok együtt._ | /ˈi.xo/ | Tienen un hijo.<br>Van egy fiuk. |
| **la hija** | las hijas | lánya (valakinek), leánygyermek | /ˈi.xa/ | Marta tiene una hija.<br>Martának van egy lánya. |
| **el marido** | los maridos, el esposo | férj<br>_Hivatalos szövegben el esposo._ | /maˈɾi.do/ | El marido se llama Luis.<br>A férjet Luisnak hívják. |
| **la mujer** | las mujeres, la esposa | nő, feleség<br>_Mi mujer: a feleségem. Hivatalos szövegben la esposa._ | /muˈxeɾ/ | La mujer es médica.<br>A nő orvos. |
| **tener** | tengo, tienes, tiene, tenemos, tenéis, tienen | van (neki), van valamije, birtokol<br>_Az életkor is ezzel az igével: tengo veinte años._ | /teˈneɾ/ | Elena tiene tres hijos.<br>Elenának három gyereke van. |
| **mayor** | mayores | idősebb, idős<br>_Hímnemben és nőnemben ugyanaz. Hermano mayor: báty, hermana mayor: nővér._ | /maˈʝoɾ/ | Tengo un hermano mayor.<br>Van egy bátyám. |

### 8. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **el abuelo** | los abuelos | nagyapa, nagypapa<br>_A los abuelos a nagyszülők együtt._ | /aˈbwe.lo/ | Mi abuelo se llama José.<br>A nagyapámat Josénak hívják. |
| **la abuela** | las abuelas | nagymama, nagyanya | /aˈbwe.la/ | Nuestra abuela es de Hungría.<br>A nagymamánk Magyarországról jött. |
| **el tío** | los tíos | nagybácsi | /ˈti.o/ | Mi tío es profesor.<br>A nagybátyám tanár. |
| **la tía** | las tías | nagynéni | /ˈti.a/ | ¿Cómo se llama tu tía?<br>Hogy hívják a nagynénédet? |
| **el primo** | los primos, la prima | unokatestvér | /ˈpɾi.mo/ | Tengo cinco primos.<br>Öt unokatestvérem van. |
| **el nieto** | los nietos, la nieta | unoka | /ˈnje.to/ | Mis padres tienen un nieto.<br>A szüleimnek van egy unokájuk. |
| **el sobrino** | los sobrinos, la sobrina (unokahúg) | unokaöcs<br>_A testvér gyereke. Az unokatestvér primo._ | /soˈbɾi.no/ | Mi sobrino tiene diez años.<br>Az unokaöcsém tízéves. |
| **la pareja** | las parejas | élettárs, pár<br>_Férfira is nőnemű: la pareja. Két embert is jelenthet együtt._ | /paˈɾe.xa/ | Su pareja es española.<br>Az élettársa spanyol. |
| **el novio** | los novios, la novia (barátnő (akivel jár), menyasszony) | barát (akivel jár), vőlegény | /ˈno.bjo/ | Su novio se llama Pablo.<br>A barátját Pablónak hívják. |
| **el niño** | los niños, la niña (kislány) | kisfiú, gyerek<br>_A los niños gyerekek, fiúk és lányok együtt._ | /ˈni.ɲo/ | ¿Cuántos años tiene el niño?<br>Hány éves a kisfiú? |
| **el compañero** | los compañeros, la compañera | csoporttárs, munkatárs | /kom.paˈɲe.ɾo/ | Nuestro compañero es alemán.<br>A csoporttársunk német. |
| **el jefe** | los jefes, la jefa | főnök | /ˈxe.fe/ | ¿Cuál es el nombre de tu jefe?<br>Mi a főnököd neve? |

### 9. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **alto** | altos, alta | magas | /ˈal.to/ | Mi padre es alto.<br>Az apám magas. |
| **bajo** | bajos, baja | alacsony | /ˈba.xo/ | Mi abuela es baja.<br>A nagymamám alacsony. |
| **simpático** | simpáticos, simpática | kedves, szimpatikus | /simˈpa.ti.ko/ | Tus amigos son simpáticos.<br>A barátaid kedvesek. |
| **joven** | jóvenes | fiatal<br>_Hímnemben és nőnemben ugyanaz. Többes számban ékezetet kap: jóvenes._ | /ˈxo.ben/ | Nuestra profesora es joven.<br>A tanárnőnk fiatal. |
| **tranquilo** | tranquilos, tranquila | nyugodt, csendes<br>_A ser igével valakinek a természete; az estar igével azt jelenti, hogy most nyugodt._ | /tɾanˈki.lo/ | El niño es tranquilo.<br>A kisfiú nyugodt. |
| **guapo** | guapos, guapa | jóképű, csinos<br>_Emberre mondjuk; tárgyra, helyre a bonito való._ | /ˈɡwa.po/ | Su hijo es guapo.<br>A fia jóképű. |
| **inteligente** | inteligentes | okos, intelligens<br>_Hímnemben és nőnemben ugyanaz. Egy l-lel írjuk._ | /in.te.liˈxen.te/ | Tu hija es muy inteligente.<br>A lányod nagyon okos. |
| **muy** |  | nagyon<br>_Melléknév és határozószó előtt._ | /mwi/ | Luis es muy alto.<br>Luis nagyon magas. |
| **un poco** |  | egy kicsit<br>_Főnév előtt de kell utána: un poco de español._ | /un ˈpo.ko/ | Hablo un poco de español.<br>Beszélek egy kicsit spanyolul. |
| **trabajar** | trabajo, trabajas, trabaja, trabajamos, trabajáis, trabajan | dolgozik | /tɾa.baˈxaɾ/ | Trabajo en Budapest.<br>Budapesten dolgozom. |
| **estudiar** | estudio, estudias, estudia, estudiamos, estudiáis, estudian | tanul | /es.tuˈdjaɾ/ | ¿Estudias español?<br>Tanulsz spanyolul? |
| **hablar** | hablo, hablas, habla, hablamos, habláis, hablan | beszél, beszélget<br>_Nyelv neve előtt nincs névelő: hablo español._ | /aˈblaɾ/ | Mi madre habla inglés.<br>Az anyám beszél angolul. |

### 10. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **el pelo** | los pelos | haj<br>_Az egész haj egyes számban áll._ | /ˈpe.lo/ | Ana tiene el pelo largo.<br>Anának hosszú haja van. |
| **el ojo** | los ojos | szem<br>_Mindkét szem együtt: los ojos._ | /ˈo.xo/ | Tengo los ojos de mi madre.<br>Anyám szemét örököltem. |
| **la cara** | las caras | arc | /ˈka.ɾa/ | Tiene una cara simpática.<br>Kedves arca van. |
| **la nariz** | las narices | orr<br>_A z többes számban c lesz: narices._ | /naˈɾiθ/ | Mi tío tiene la nariz larga.<br>A nagybátyámnak hosszú az orra. |
| **la barba** | las barbas | szakáll | /ˈbaɾ.ba/ | El profesor lleva barba.<br>A tanárnak szakálla van. |
| **las gafas** | los lentes (Latin-Amerika), los anteojos (Latin-Amerika) | szemüveg<br>_Egyetlen szemüveg is többes szám._ | /ˈɡa.fas/ | Mi abuela lleva gafas.<br>A nagymamám szemüveges. |
| **rubio** | rubios, rubia | szőke | /ˈru.bjo/ | Nuestra hija es rubia.<br>A lányunk szőke. |
| **moreno** | morenos, morena | barna hajú, sötét bőrű<br>_Emberre mondjuk; tárgy színe marrón._ | /moˈɾe.no/ | Carlos es moreno.<br>Carlos barna hajú. |
| **largo** | largos, larga | hosszú<br>_Nem azt jelenti, hogy nagy: az grande._ | /ˈlaɾ.ɡo/ | El nombre es muy largo.<br>A név nagyon hosszú. |
| **corto** | cortos, corta | rövid | /ˈkoɾ.to/ | Marta lleva el pelo corto.<br>Martának rövid haja van. |
| **llevar** | llevo, llevas, lleva, llevamos, lleváis, llevan | visel, hord, visz<br>_Ruha, szemüveg, szakáll és haj mellett visel, hord; tárggyal és céllal visz._ | /ʝeˈbaɾ/ | ¿Llevas gafas?<br>Hordasz szemüveget? |
| **la foto** | las fotos | fénykép, fotó<br>_Nőnemű, mert a la fotografía rövid alakja._ | /ˈfo.to/ | Es una foto de mi familia.<br>Ez egy fénykép a családomról. |

### 11. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **veintiuno** |  | huszonegy<br>_29-ig egy szó: veintidós, veintitrés, veinticuatro. Hímnemű főnév előtt veintiún, nőnemű előtt veintiuna._ | /beinˈtju.no/ | Diez y once son veintiuno.<br>Tíz meg tizenegy az huszonegy. |
| **treinta** |  | harminc | /ˈtɾein.ta/ | Mi hermana tiene treinta años.<br>A nővérem harmincéves. |
| **cuarenta** |  | negyven | /kwaˈɾen.ta/ | Su marido tiene cuarenta años.<br>A férje negyvenéves. |
| **cuarenta y dos** |  | negyvenkettő, negyvenkét<br>_31-től a tízes és az egyes külön szó, köztük y áll._ | /kwaˈɾen.ta i ˈdos/ | El jefe tiene cuarenta y dos años.<br>A főnök negyvenkét éves. |
| **cincuenta** |  | ötven | /θinˈkwen.ta/ | Nuestra profesora tiene cincuenta años.<br>A tanárnőnk ötvenéves. |
| **sesenta** |  | hatvan | /seˈsen.ta/ | Treinta y treinta son sesenta.<br>Harminc meg harminc az hatvan. |
| **setenta** |  | hetven | /seˈten.ta/ | Mi abuelo tiene setenta años.<br>A nagyapám hetvenéves. |
| **ochenta** |  | nyolcvan | /oˈtʃen.ta/ | ¿Tu abuela tiene ochenta años?<br>A nagymamád nyolcvanéves? |
| **noventa** |  | kilencven | /noˈben.ta/ | Ochenta y diez son noventa.<br>Nyolcvan meg tíz az kilencven. |
| **cien** |  | száz<br>_101-től ciento: ciento uno._ | /θjen/ | Tenemos cien libros.<br>Száz könyvünk van. |
| **el hombre** | los hombres | férfi, ember | /ˈom.bɾe/ | ¿Quién es el hombre de la foto?<br>Ki a férfi a képen? |
| **la pregunta** | las preguntas | kérdés | /pɾeˈɡun.ta/ | Tengo una pregunta.<br>Van egy kérdésem. |

### 12. lecke

| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |
|---|---|---|---|---|
| **la oficina** | las oficinas | iroda | /o.fiˈθi.na/ | Trabajo en una oficina.<br>Irodában dolgozom. |
| **la escuela** | las escuelas | iskola | /esˈkwe.la/ | Mi escuela tiene diez profesores.<br>Az iskolámban tíz tanár van. |
| **el hospital** | los hospitales | kórház | /os.piˈtal/ | Elena es médica y trabaja en un hospital.<br>Elena orvos, és kórházban dolgozik. |
| **la fábrica** | las fábricas | gyár | /ˈfa.bɾi.ka/ | Mi padre trabaja en una fábrica.<br>Az apám gyárban dolgozik. |
| **la tienda** | las tiendas | bolt, üzlet | /ˈtjen.da/ | ¿Trabajas en una tienda?<br>Boltban dolgozol? |
| **el restaurante** | los restaurantes | étterem | /res.tauˈɾan.te/ | Mi tío tiene un restaurante.<br>A nagybátyámnak van egy étterme. |
| **el ingeniero** | los ingenieros, la ingeniera | mérnök | /in.xeˈnje.ɾo/ | Su mujer es ingeniera.<br>A felesége mérnök. |
| **el enfermero** | los enfermeros, la enfermera | ápoló | /en.feɾˈme.ɾo/ | Soy enfermero en un hospital.<br>Ápoló vagyok egy kórházban. |
| **el abogado** | los abogados, la abogada | ügyvéd | /a.boˈɡa.do/ | Nuestra abogada habla inglés.<br>Az ügyvédünk beszél angolul. |
| **el cocinero** | los cocineros, la cocinera | szakács | /ko.θiˈne.ɾo/ | Luis es cocinero en un restaurante.<br>Luis szakács egy étteremben. |
| **el vendedor** | los vendedores, la vendedora | eladó | /ben.deˈdoɾ/ | La vendedora es muy simpática.<br>Az eladó nagyon kedves. |
| **el policía** | los policías, la policía | rendőr<br>_A la policía a rendőrséget is jelenti._ | /po.liˈθi.a/ | Mi primo es policía.<br>Az unokatestvérem rendőr. |
