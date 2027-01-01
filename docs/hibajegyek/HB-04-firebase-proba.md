# HB-04: valódi Firebase-próba, V13.180.1

- **Mit:** a `release/v13.180.1` ág jelöltjét (`dff0aa4`) a valódi Firebase-szel, két tesztfiókkal, két Chrome-profillal.
- **Mit nem:** kiadás nem történik, a `main` nem változik, Firestore-szabályhoz nem kell nyúlni. A telefon nem része a próbának.
- **Állapot:** **lefutott a valódi Firebase-szel 2027-01-01-jén, 21:41 és 21:59 között. Az 1–7. rész mind a 30 sora a várt értéket adta.** A 8. rész nem
  futott (választható, adatvesztéssel jár).
- **Ki végezte:** a belépések és az internet ki- és bekapcsolása a felhasználóé, a többi kattintás és a leolvasás szkripté, két valódi Chrome-ban
  (159.0.8154.113, Windows 11). Az Eredmény oszlop a visszaküldött jegyzőkönyv: a hét szám a táblázat sorrendjében, utána az ujjlenyomat és a szinkron ideje.
- **Ha újra kell futtatni:** kb. 45 perc, a 8. rész nélkül. Egy napon belül, éjfél előtt fejezd be, mert a számok a mai napra vonatkoznak.

## Szabályok

1. **Kizárólag erre a célra létrehozott tesztfiókokkal.** A próba ugyanabba a Firebase-projektbe ír, mint az éles app. Belépés előtt mindig nézd meg
   a Google ablakában, melyik fiók van kiválasztva. Ha mégis a saját fiókoddal léptél be, ne tölts be próbamentést: lépj ki, és állj meg.
2. A Firestore-ban csak a két teszt-UID adatai érinthetők.
3. Az eredménybe cím, név és UID nem kerül: csak „A fiók” és „B fiók”.
4. **Megállás:** ha bárhol eltűnik egy szám, másik fiók adata látszik, vagy az 5. részben megváltozik az ujjlenyomat, ne folytasd és ne takaríts.
   Írd fel a lépés számát, és készíts képernyőképet (a cím kitakarásával).

## 0. Előkészítés

Kell: Git, Node.js, Chrome és két Google-tesztfiók, amelynek a LexiLearnben nincs haladása. Új mappába dolgozz, a meglévő példányodhoz nem kell nyúlni:

```bash
git clone --branch claude/exciting-hawking-7acai1 https://github.com/Nokedli25TTV/LexiLearn.git lexi-proba
cd lexi-proba
git worktree add --detach ../lexi-regi 0d7182c
git worktree add --detach ../lexi-uj dff0aa4
```

- `lexi-regi`: a mai éles kód. `lexi-uj`: a javított jelölt. Csomagot telepíteni nem kell.
- **Kiszolgáló:** `node tools/store-fault-serve.mjs ../lexi-regi` a `lexi-proba` mappából. Kiírja a verziót és a címeket. Leállítás: Ctrl + C.
- **A cím `localhost` legyen.** A `127.0.0.1` címen a Google-belépés nem működik. Ha az 5599-es port foglalt, zárd be, ami használja; az egész próba
  ugyanazon a porton menjen, mert a böngésző portonként külön tárol.
- **Két Chrome-profil (P1 és P2), ez a két „eszköz”.** Windowson, PowerShellben; a másodiknál `lexi-p2`:

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir="$env:TEMP\lexi-p1" http://localhost:5599/index.html
```

- Mindkét profilban előbb a `google.com` oldalon lépj be **mindkét** tesztfiókba, hogy a fiókválasztó felkínálja őket.
- **A számok lapja:** `http://localhost:5599/proba/szamok`, ugyanabban a profilban, külön lapon. Csak olvas. Tárankként egy sort ad: kártya, jó, hibás,
  csillag, nap, ismétlés, próbalista, és egy nyolcjegyű ujjlenyomat. Egyforma ujjlenyomat: a haladás betűre ugyanaz.
- Próbamentések: `/proba/A.json`, `/proba/B.json`, `/proba/vendeg.json`. Mindegyiket egyszer töltsd le, és ugyanazt a fájlt használd végig.

| Mentés | Kártya | Jó | Hibás | Csillag | Nap | Ismétlés | Próbalista |
|---|---|---|---|---|---|---|---|
| A | 12 | 138 | 12 | 2 | 1 | 24 | 1 |
| B | 6 | 51 | 6 | 2 | 1 | 12 | 1 |
| vendég | 3 | 21 | 3 | 2 | 1 | 6 | 1 |

Ha a két tesztfiók valamelyikének mégis van haladása, a számok eltérnek: ilyenkor állj meg, és előbb tisztázzuk, mi az.

## 1. Kiindulás az éles kódon (V13.180): mentés betöltése és szinkron

A kiszolgáló a `../lexi-regi` mappával fut.

| # | Lépés | Várt | Eredmény |
|---|---|---|---|
| 1.1 | P1: az app megnyitása, Profil alja | `LexiLearn v13.180` | `v13.180` |
| 1.2 | P1: belépés az A fiókkal. Profil → Adatok → Biztonsági mentés → Visszaállítás fájlból: `A.json` | a számok lapján az A sora (12, 138, 12, 2, 1, 24, 1); írd fel az ujjlenyomatot | 12, 138, 12, 2, 1, 24, 1, `3339b780` |
| 1.3 | P1: Profil → Szinkronizálás most | „Utoljára szinkronizálva”, mai idő | 21:46:06 |
| 1.4 | P2: belépés az A fiókkal, várj 10 mp-et | ugyanaz a hét szám és ugyanaz az ujjlenyomat, mint P1-ben | 12, 138, 12, 2, 1, 24, 1, `3339b780` |

## 2. Frissítés a javított változatra

Ctrl + C, majd `node tools/store-fault-serve.mjs ../lexi-uj`. Kiírja: `LexiLearn 13.180.1`.

| # | Lépés | Várt | Eredmény |
|---|---|---|---|
| 2.1 | P1: az oldal újratöltése. Ha „Új verzió érhető el” jelenik meg: Frissítés | a Profil alján `LexiLearn v13.180.1` | `v13.180.1`, egy újratöltés után |
| 2.2 | P1: a számok lapja | minden szám és az ujjlenyomat azonos az 1.2-vel | 12, 138, 12, 2, 1, 24, 1, `3339b780` |
| 2.3 | P2: ugyanez | ugyanaz | `v13.180.1`; 12, 138, 12, 2, 1, 24, 1, `3339b780` |

## 3. Szinkron két eszközön, kapcsolat nélkül is

| # | Lépés | Várt | Eredmény |
|---|---|---|---|
| 3.1 | P1: japán ismétlés indítása, egy kártya értékelése: Jó | nap: 2, ismétlés: 25, a többi változatlan | 12, 138, 12, 2, 2, 25, 1, `bbabb99e` |
| 3.2 | P2: újratöltés, Profil → Szinkronizálás most | a számok és az ujjlenyomat azonos a P1-ével | 12, 138, 12, 2, 2, 25, 1, `bbabb99e`; 21:48:41 |
| 3.3 | A gép internetkapcsolatának kikapcsolása. P2: még egy kártya értékelése: Jó | P2-n az ismétlés: 26; az app közben használható | 12, 138, 12, 2, 2, 26, 1, `2eecfe7b`; az app internet nélkül használható volt |
| 3.4 | A kapcsolat vissza. P2: újratöltés, Szinkronizálás most; utána P1: ugyanez | mindkét profilban 12 kártya, 2 nap, 26 ismétlés, azonos ujjlenyomat | P1 és P2: 12, 138, 12, 2, 2, 26, 1, `2eecfe7b`; 21:52:19 és 21:52:25 |

Írd fel a 3.4 ujjlenyomatát: a 4–7. részben az A fióké végig ez marad.

## 4. Kijelentkezés, fiókváltás, vendég

Innentől a P1 számok lapján több sor is lehet: fiókonként egy, és egy a vendégé. A sorrendjük kötetlen, a számokról ismerhetők fel.

| # | Lépés | Várt | Eredmény |
|---|---|---|---|
| 4.1 | P1: Profil → Kijelentkezés | a Kezdőlap haladás nélküli; az A sora a számok lapján változatlan, mellette megjelenhet a vendég csupa nulla sora | 0 nap, napi cél 0 / 10; A: `2eecfe7b`; új, nulla vendégsor |
| 4.2 | P1: belépés a B fiókkal | az A haladásából semmi sem látszik | 0 kártya, 0 nap, az A-ból semmi |
| 4.3 | P1: `B.json` betöltése | új sor: 6, 51, 6, 2, 1, 12, 1; az A sora változatlan | B: 6, 51, 6, 2, 1, 12, 1, `15c8c36c`; A: `2eecfe7b` |
| 4.4 | P1: kijelentkezés, belépés az A fiókkal | az A haladása látszik, mindkét sor változatlan | 12 kártya; A: `2eecfe7b`, B: `15c8c36c` |
| 4.5 | P1: kijelentkezés, vendégként a `vendeg.json` betöltése | a vendég sora: 3, 21, 3, 2, 1, 6, 1; a másik kettő változatlan | vendég: 3, 21, 3, 2, 1, 6, 1, `a52b32f7`; A és B változatlan |
| 4.6 | P1: belépés az A fiókkal. A „Kié ez a haladás?” kérdésre: **Maradjon külön** | mindhárom sor változatlan, az A fiókban 12 kártya látszik | 12 kártya; A: `2eecfe7b`, vendég: `a52b32f7`, B: `15c8c36c` |

## 5. Tárolóhiba (a javítás lényege)

P1, az A fiókkal belépve. A hibát a kiszolgáló idézi elő, a böngésző tárához nem kell nyúlni. Minden sornál: a cím megnyitása, 10 mp várakozás, a
számok lapjának megnézése **a hiba alatt**, utána az Újrapróbálom gomb, és a számok még egyszer.

**Várt az 5.1–5.5 mindegyikénél:** „A haladásod most nem tölthető be” cím, a megadott ok, Kezdőlap nincs; a számok lapján minden sor és ujjlenyomat azonos a
4.6-tal a hiba alatt is; az Újrapróbálom után az app rendesen elindul, 12 kártyával.

| # | Cím (`http://localhost:5599/` után) | Az ok a képernyőn | Eredmény |
|---|---|---|---|
| 5.1 | `index.html?hiba=konyvtar` | „Az app egyik fájlja nem töltődött le…” | a várt ok; a három sor a hiba alatt és utána is azonos; utána 12 kártya |
| 5.2 | `index.html?hiba=adatbazis` | „A böngésző nem tudta megnyitni az app tárhelyét…” | a várt ok; a három sor a hiba alatt és utána is azonos; utána 12 kártya |
| 5.3 | `index.html?hiba=szavak` | „Az ezen az eszközön tárolt adataidat nem sikerült beolvasni…” | a várt ok; a három sor a hiba alatt és utána is azonos; utána 12 kártya |
| 5.4 | `index.html?hiba=statisztika` | ugyanaz | a várt ok; a három sor a hiba alatt és utána is azonos; utána 12 kártya |
| 5.5 | `index.html?hiba=beallitas` | ugyanaz | a várt ok; a három sor a hiba alatt és utána is azonos; utána 12 kártya |

| # | Lépés | Várt | Eredmény |
|---|---|---|---|
| 5.6 | P1: `index.html?hiba=egyeztetes` (a szinkron alapja nem olvasható) | az app elindul 12 kártyával; a Profilban egy percen belül friss „Utoljára szinkronizálva”; az ujjlenyomatok azonosak | 12 kártya; friss szinkron 12 mp-en belül (21:58:09); a három sor azonos |
| 5.7 | P1: `recover.html?hiba=adatbazis` | hibaüzenet, a letöltés és a visszaállítás gombja nem nyomható; a számok azonosak | hibaüzenet, mindkét gomb tiltva; a három sor azonos |
| 5.8 | P2: újratöltés, Szinkronizálás most | a felhő is változatlan: 12 kártya, 26 ismétlés, a 3.4 ujjlenyomata | 12, 138, 12, 2, 2, 26, 1, `2eecfe7b`; 21:58:18 |

## 6. Mentés letöltése és visszatöltése

| # | Lépés | Várt | Eredmény |
|---|---|---|---|
| 6.1 | P1, A fiók: Profil → Adatok → Mentés letöltése | a fájl letöltődik | letöltődött, 1 920 380 bájt |
| 6.2 | P1: ugyanennek a fájlnak a visszaállítása, Szinkronizálás most | az A sora és ujjlenyomata változatlan | 12, 138, 12, 2, 2, 26, 1, `2eecfe7b`; 21:58:38 |
| 6.3 | P2: újratöltés, Szinkronizálás most | ugyanaz az ujjlenyomat | 12, 138, 12, 2, 2, 26, 1, `2eecfe7b`; 21:58:43 |

## 7. Visszaállás az éles kódra

Ctrl + C, majd újra `node tools/store-fault-serve.mjs ../lexi-regi`. Ezt akkor kellene tenni, ha a kiadás után gond volna.

| # | Lépés | Várt | Eredmény |
|---|---|---|---|
| 7.1 | P1: újratöltés (szükség esetén kétszer, vagy Frissítés) | `LexiLearn v13.180`, mindhárom sor és ujjlenyomat változatlan | `v13.180`, egy újratöltés után; A: `2eecfe7b`, vendég: `a52b32f7`, B: `15c8c36c` |
| 7.2 | P1: Szinkronizálás most; P2: újratöltés, Szinkronizálás most | az A fiók mindkét helyen változatlan | 12, 138, 12, 2, 2, 26, 1, `2eecfe7b`; 21:59:05 és 21:59:11 |

## 8. Választható: a régi hiba a valódi felhőben

**A B tesztfiók haladása ettől elvész, helyben és a felhőben is.** Csak a takarítás előtt, utolsóként, és csak a B fiókkal. Azt mutatja meg, mit előz meg a
javítás. Kihagyható: a hiba teszt-felhővel és 29 bukó teszttel már igazolva van.

| # | Lépés (a kiszolgáló a `../lexi-regi` mappával fut) | Várt | Eredmény |
|---|---|---|---|
| 8.1 | P1: kijelentkezés, belépés a **B fiókkal**, a vendég kérdésére Maradjon külön | 6 kártya | |
| 8.2 | P1: `index.html?hiba=beallitas` | hibaüzenet nincs, az app 0 kártyával indul; a B sora már ekkor, érintés nélkül is nullára válthat | |
| 8.3 | P1: egy tetszőleges japán szó csillagozása, 10 mp várakozás | a B sorában 0 kártya és 0 jó válasz, 1 csillag: a haladás felülíródott | |

## 9. Jelentés és takarítás

1. Küldd vissza a kitöltött táblázatokat, a dátumot, a Chrome verzióját, és minden eltérésnél a képernyőképet, cím nélkül.
2. **Törölni csak az eredmény átnézése után szabad.** A Firebase Console-ban kizárólag a két teszt-UID alatti adatok és a két teszt-felhasználó törölhető.
3. A kiszolgáló leállítása, a két Chrome-profil bezárása, a három mappa (`lexi-proba`, `lexi-regi`, `lexi-uj`) és a két profilmappa törlése.

## Megjegyzések a 2027-01-01-i futáshoz

- A P2 profilban előbb a B fiók lépett be, ezért ott végig látszott egy üres B- és egy üres vendégsor. Az A sorát ez nem érintette.
- Az 5.1-nél a leolvasó szkript először tévesen jelzett, mert a hibaképernyő helyett az egész oldal szövegét olvasta. A képernyőkép és a számok a várt
  állapotot mutatták; a sor ugyanabból az állapotból, javított leolvasással fejeződött be.
- Az „Új verzió érhető el” értesítő nem jelent meg. Ez a várt viselkedés: ha a lap az újratöltéssel már az új verziót kapta, az app nem szól
  (`js/app/sw.js`). Az értesítőt a `tests/sw-app.test.js` és a böngészős próba ellenőrzi.
- Nem volt része: telefon, a 8. rész, az LL-046.

## Mikor sikeres

Az 1–7. rész minden sora a várt értéket adta. Egyetlen eltérés is megállítja a kiadást, amíg az oka ki nem derül. A fordított kártyák két eszközös
szinkronja és a vendég haladásának hozzáadása a fiókhoz külön próba (LL-046), ez a lap nem helyettesíti.
