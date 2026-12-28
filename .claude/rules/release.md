# Ágak, commitok, kiadás (minden munkánál érvényes)

A folyamat részletei: `docs/FEJLESZTOI-KOZPONT.md` → „A kiadási őr”, „A 4. fázis”; a verziószabály: `docs/FEJLESZTES.md` → „Kiadás”.

## Ágak

- A munka a fejlesztői ágon folyik (`admin/data/settings.json`, `devBranch`). Új ág találomra nem jön létre.
- A `main` maga az éles app. A `main` és a `release/…` ágak csak a felhasználó külön engedélyével változhatnak. Pull request csak kérésre.
- Nincs force push, rebase és átírt előzmény. Feltöltés előtt a tesztek eredménye legyen meg.

## Commitok

- Magyar cím, üres sor, törzs. A végén `Feladat: LL-0xx` sor, átvezetésnél `Átvezetve: <commit>` is. Modellnév és `Co-Authored-By` sor nem kerül bele.
- Minden commithoz tartozik feladat az `admin/data/tasks.json`-ban. Ha nem csak leírást érint, akkor aznapi (magyar idő szerinti) bejegyzés is
  kell az `admin/data/worklog.json`-ban. Az `npm run admin:check` ezt a commit után ellenőrzi.

## Kiadás

1. Külön kérésre új `release/v…` ág készül az éles `main`-ből, csak a szükséges app-kóddal.
2. `npm run release:guard`, a teljes helyi ellenőrzés és a teljes CI a jelölt commitján.
3. **A `main` módosítása előtt megállás:** a pontos commit, a fájllista és a CI eredménye a felhasználó elé kerül. A jóváhagyás egyetlen
   commitra szól; egy fejlesztési engedély nem kiadási engedély.
4. A `main` csak előretekeréssel lép a jóváhagyott commitra, utána az éles app és a `main` CI-je is ellenőrzendő.

**Élesbe soha nem kerül:** a spanyol, a `pilot-v178/`, az `admin/data/` nyilvántartás és a fejlesztői eszközök. Az őr kivételt csak pontos
fájlnévre, egyetlen kiadásra kaphat. A verziószám csak a kiadási ágon változik, minden helyen
egyszerre (`tests/version.test.js`); a fejlesztői ág `package.json` verziója ezért elmaradhat az élestől.
