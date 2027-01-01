# LexiLearn: biztonsági ellenőrzés

Az első teljes átvizsgálás: 2026-12-22, a fejlesztői ág `981697a` állapotán. A sorrend mindenhol ugyanaz volt: előbb egy
megismételhető támadó próba, utána csak annak a javítása, amit a próba tényleg igazolt.

## Állapot (2026-12-22, fejlesztői ág, `4adbfbf`)

| Terület | Állapot |
|---|---|
| Az alkalmazáskód biztonsági javításai | javítva, a teljes GitHub-ellenőrzés sikeres |
| A repóban lévő Firestore-szabályok | tesztelve az emulátorban (23/23) |
| Az éles Firestore-szabályok | **nem ellenőrzött** (a szövegük csak a Firebase Console-ban van meg) |
| Valódi Google-fiókos próba | **hátravan** a `0e9cdcf` utáni változásokra, lásd lent |

Az audit ezért nem teljesen lezárt; a többi fejlesztést ez nem akadályozza. Kiadás előtt valódi tesztfiókkal kipróbálandó (a
korábbi, 36 lépéses próba az `a90e908` kódon futott, a fiókválasztóé a `0e9cdcf`-en):

- a szavankénti találatszámok összeadása összevonáskor;
- a vendég csillagainak és zászlóinak átvétele, új eszközön is;
- a mentés betöltésének új ellenőrzése, utána szinkronnal.

## A próbák futtatása

| Parancs | Mit próbál | Idő kb. |
|---|---|---|
| `npm test` | benne: `tests/security.test.js`, `tests/unit/backup.test.js` | a teljes teszttel együtt |
| `npm run check:security` | kártékony mentés, szöveg és óriás bemenet a valódi appban (Chromium), gyorsítótár, fiókok | 2–4 perc |
| `npm run check:rules` | a `firestore.rules` a hivatalos Firestore-emulátorban (Java 21) | 15 mp |

Részenként: `ONLY=xss,stored,import,recover,limits,cache,account npm run check:security`. A GitHubon a `Biztonsági próba` feladat
minden pushnál lefuttatja mindkettőt. Valódi fiókhoz és az éles Firestore-hoz egyik próba sem fordul.

## Eredmény területenként

| Terület | Eredmény a `981697a`-n | Most |
|---|---|---|
| Firestore-szabályok | az éles szöveg nincs a repóban; a leírása szerinti szabály megfelel | állandó próba őrzi a repóban lévőt; az éles nem ellenőrzött |
| Kártékony mentés, prototípus-szennyezés | **igazolt hiba** (B1, B2) | javítva |
| DOM XSS | **igazolt hiba** (B3) | javítva |
| Lefagyasztó bemenet | **igazolt hiba** (B4) | javítva |
| Gyorsítótár | nem találtunk hibát | állandó próba őrzi |
| Fiókazonosítás (nOAuth) | nem találtunk hibát | állandó próba őrzi |
| App Check | nincs bekapcsolva | felmérés lent, külön döntés |

### B1. Egy idegen JSON-fájl törölte a haladást (súlyos, adatvesztés)

A Mentés betöltése bármilyen JSON-t elfogadott. Egy üres `{}` vagy egy más programból való fájl üres adatokkal írta felül az
összes saját szót és a haladást, „Adatok betöltve” üzenettel. A visszaállító lapon (`recover.html`) ugyanez történt.

Javítás: `js/core/backup.js`, mindkét lap ezt használja. Írás előtt az egész fájlt ellenőrzi. Ami nem LexiLearn-mentés, vagy
amelyikben egy mód adata nem a várt alakú, azt elutasítja, és semmi sem változik. Az egyes hibás szavak kimaradnak, a számukat az
üzenet kiírja. Egy ép mentés változatlanul jön vissza (a teljes beépített anyaggal ellenőrizve).

### B2. Prototípus-szennyezés egy mentésen át (közepes)

A mentésben lévő `__proto__` mező a betöltő ablakban még ártalmatlan volt, de egy másik nyitott ablak az összefésüléskor az
`Object.prototype`-ra írta. Onnantól minden objektumnak volt ilyen mezője. Ugyanezt a függvényt használja a felhőből jövő adat is.

Javítás: a `js/core/merge.js` a `__proto__` mezőt kihagyja, és csak saját mezőbe ír; a betöltés a `constructor` és a `prototype`
mezőt is eldobja.

### B3. Egy kártékony mentés idegen kódot futtathatott (súlyos)

A gyakorlás több helyen nyersen tette a lapra a szó azonosítóját, szintjét, romaji, on és kun olvasatát, a Statisztika és a
kezdőlap pedig a számok helyén álló szöveget. A választós kérdések gombjaiból a jelentésben vagy a szóban lévő aposztróf is ki tudott
törni, ezt egy beillesztett szólista is elérte. Emiatt egy aposztrófos szó (`don't`) gombja hibásan működött, támadás nélkül is.

Kihasználásához a felhasználónak magának kellett betöltenie egy mástól kapott mentést vagy szólistát. Más fiók adatához így sem
fér hozzá senki közvetlenül, de a lefutó kód a bejelentkezett felhasználó nevében járhatott volna el.

Javítás: minden igazolt helyen `escHtml`, az inline kezelőkben az új `jsStr` (`js/core/util.js`). A `stored` próbák a betöltés
szűrését megkerülve, egyenesen a tárba írják a kártékony adatot, tehát a kiírás önmagában is védett.

### B4. Lefagyasztó bemenet (alacsony)

Csak a saját lapot fagyasztotta le, mást nem érintett.

- Gépelős válasz: 100 000 szóköz 18 másodperc Chromiumban, 100 000 zárójel 11 másodperc Node alatt.
- Szövegimport: 20 000 sor 12 másodperc, és egy 1 MB-os „szó” is bekerült a szótárba.

Javítás: a válaszellenőrzés 1000 jelig olvas (a leghosszabb beépített jelentés 74), az import 20 000 sorig és soronként 3000 jelig
fogad szöveget, és a meglévő szavakat halmazban keresi. A túl hosszú sorok kimaradnak, a számukat az üzenet kiírja.

A `recheck` 193 kifejezésből 15-öt jelzett legfeljebb négyzetes futásidejűnek, exponenciális nincs. A felhasználói szöveget
olvasó kettő a fenti javítással korlátos; a többi a saját, beépített adatokon vagy rövid szövegen fut, ezért nem változott.

### Ami rendben volt

- **Gyorsítótár.** A tárban csak az app saját fájljai és a négy engedélyezett külső hoszt fájljai vannak. Betöltött haladás és
  Firestore-, bejelentkezési vagy kiejtési válasz nem kerül bele, hibás válasz és más verziójú modul sem.
- **Fiókazonosítás.** Két fiók azonos e-mail-címmel, de más UID-dal külön helyi tárat és külön felhőmappát kap. Az e-mail csak
  felirat. Az app nem kapcsol össze belépési módokat (csak Google-belépés van), ezért külön összekapcsolási próba nem kellett. Ez
  a próba memóriabeli teszt-felhővel fut, nem valódi Google-fiókkal.

## Firestore-szabályok

A `firestore.rules` a 2026-12-22-i konzolos ellenőrzés leírása alapján készült: csak a bejelentkezett felhasználó, csak a saját
`users/{uid}/data` gyűjteménye. **A fájl nem élesít semmit, és nem bizonyított, hogy betűre azonos az élessel.** Teendő: a Firebase
Console → Firestore Database → Rules szövegét egy fájlba másolni, és azzal is futtatni:

```
RULES=eles.rules npm run check:rules
```

A próba nyolc szándékosan hibás szabályon is lefut, és ellenőrzi, hogy azokat észreveszi. Csak az számít észrevételnek, ha a hibás
szabály olyat enged, amit el kellene utasítania.

### Fejlesztői központ (V13.179)

A Profil verziószámára öt gyors koppintás a Fejlesztői panelt nyitja. A koppintás csak elrejt, nem véd: a központ adatát (`dev/registry`) a szabály csak
az `admins` gyűjteményben szereplő UID-nak adja ki. Az `admins` az appból nem olvasható és nem írható, így senki sem adhat jogot magának. PIN nincs, mert
a böngészőben ellenőrzött PIN nem védene.

- **Emulátoros próba:** 24 eset. Más bejelentkezett fiók (azonos e-mail-címmel is), a bejelentkezés nélküli kérés és a magának jogot adó felhasználó
  elutasítást kap, és a fejlesztő sem fér más tanuló adatához.
- **Valódi Firebase, két tesztfiókkal (2026-12-25):** a szabály él, a nem jogosult fiókot elutasítja, a jogosultat beengedi.
- **Elszigetelés:** a központ `sandbox` keretben fut, `allow-same-origin` nélkül. A tanulói adatokat, a bejelentkezést és az app ablakát nem éri el.
- **A Kiadások oldal csak mutat** (V13.180): nincs rajta gomb, amely kiadna vagy jóváhagyna, és a központ a GitHubot sem hívja.
- **Az adat csak a memóriában van.** Bezáráskor, kijelentkezéskor és fiókváltáskor eltűnik, a készülék tárába és a gyorsítótárba nem kerül.
- **Amit nem véd:** a központ kódja (`admin/`) nyilvánosan letölthető. Ezért kulcs, személyes adat és adatfájl nem lehet benne; ezt teszt őrzi.
- **Jog adása:** Firebase Console, Firestore Database, `admins` gyűjtemény, a dokumentum azonosítója a fiók UID-ja, egy tetszőleges mezővel. Név és
  e-mail-cím ne kerüljön bele. **Visszavonás:** a dokumentum törlése; a már nyitott központ a bezárásáig látszik.

A szabály a saját mappán belül nem korlátozza a mezőket és a méretet. Így egy felhasználó a saját adatát el tudja rontani, a másét
nem. Szigorítani lehet (dokumentumnevek, mezők), de a régebbi appverziók írásait előbb ki kellene próbálni.

## App Check: felmérés

Az App Check azt nézi, hogy a kérés a valódi appból jön-e. Az idegen kliensek tömeges kéréseit szűri; a bejelentkezést és a
szabályokat nem helyettesíti. A most talált hibák egyikét sem állította volna meg.

- **Kell hozzá:** reCAPTCHA Enterprise webkulcs a `nokedli25ttv.github.io` hosztra, az app regisztrálása a Firebase Console App Check
  lapján, és a `firebase-app-check.js` betöltése a `firebase-sync.js`-ben a Firestore első használata előtt.
- **Az app oldalán:** az új SDK-fájl kerüljön a service worker előtöltött listájába. A reCAPTCHA szkriptje
  (`www.google.com`, `www.gstatic.com`) hálózatot kér, ezért offline és letiltott szkriptnél is indulnia kell az appnak, legfeljebb a
  szinkron vár. A `www.gstatic.com` ma a gyorsítótárazott hosztok közt van, a reCAPTCHA fájljait onnan ki kell venni.
- **Fejlesztés:** a `localhost` ne kerüljön a kulcs engedélyezett hosztjai közé; helyben és CI-ban debug token való, amely titok,
  tehát nem kerülhet a repóba.
- **Bevezetés:** kikényszerítés nélkül az app már küldi a tokent, a Firebase pedig csak méri. Kikényszeríteni akkor lehet, ha a
  mérés szerint a valódi kérések nagy többsége érvényes. **A már kiadott, régi verziót használó eszközök szinkronja ezzel leáll**,
  amíg nem frissülnek.
- **Ár:** minden tokenfrissítés egy reCAPTCHA-értékelés, az élettartam állítható. Az ingyenes keretet bevezetés előtt az aktuális
  árlapon meg kell nézni.

Javaslat: most nem sürgős. Külön feladatként, kiadás után, mérési módban érdemes kezdeni.

Források: [reCAPTCHA Enterprise szolgáltató](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider),
[debug szolgáltató](https://firebase.google.com/docs/app-check/web/debug-provider).

## Nem javított észrevételek

Ezekre nem készült sikeres támadás, ezért nem változtak. Külön döntés kérdése, hogy kellenek-e.

- Nincs Content Security Policy. A sok inline `onclick` miatt ma csak gyenge szabály férne be.

Azóta megoldva: a localforage nem a cdnjs-ről jön, hanem saját példány a tárolóban (HB-04). Az ellenőrző összegét a `tests/vendor.test.js` rögzíti.

## Új funkciónál

1. Felhasználótól, mentésből vagy felhőből jövő szöveg: `textContent` vagy `escHtml`. Inline kezelőben `jsStr` vagy `jsArg`, sosem
   `'${escHtml(x)}'`. A szám helyén is lehet szöveg.
2. Új tárolt mező: a `js/core/backup.js` engedje át, és kerüljön be a `tools/security-check.mjs` kártékony mentésébe.
3. Új képernyő: kerüljön be ugyanott a `walk` bejárásába.
4. Új Firestore-út: előbb szabály és próba (`firestore.rules`, `tools/rules-check.mjs`).
5. Új szövegmező: korlátos hossz, mielőtt reguláris kifejezés fut rajta.
