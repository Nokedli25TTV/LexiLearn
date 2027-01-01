# AGENTS.md

A LexiLearn tárolójában dolgozó MI-eszközök jogosultságai és a jóváhagyás szabályai. A projekt közös szabályai a [CLAUDE.md](CLAUDE.md) és a
`.claude/rules/` fájljaiban állnak, és minden eszközre érvényesek: ez a fájl csak hivatkozik rájuk. Ezt a fájlt csak a felhasználó kifejezett kérésére lehet
módosítani, és egyik eszköz sem bővítheti a saját jogosultságát.

## ChatGPT: csak olvasás

A ChatGPT minden eszközére érvényes, a Codexre is, a felhasználó gépén és a felhőben egyaránt.

- **Olvashatja** a GitHub-tárolót, és ellenőrizheti a commitokat, az ágakat, a fájlokat, a CI-futásokat és a különbségeket.
- **Nem hozhat létre, nem módosíthat és nem törölhet** fájlt a GitHubon.
- **Nem készíthet** commitot és ágat, és egyik ágat sem léptetheti.
- **Nem rögzíthet jóváhagyást** a felhasználó nevében, a nyilvántartásban (`admin/data/`) sem.

A felsorolás nem teljes: ami nem olvasás, az tilos. Ha javítást talál szükségesnek, leírja a felhasználónak, és nem végzi el.

## Claude Code: fejlesztés engedéllyel

- **A fejlesztői ágon** a kifejezetten engedélyezett feladatokat végezheti el. Új feladatnál az elfogadott roadmaphez tartja magát (`admin/data/roadmap.json`).
- **Release ágat** csak kifejezett előkészítési engedéllyel hozhat létre.
- **A `main` ágat** kizárólag külön, konkrét kiadási jóváhagyással módosíthatja. Kiadást nem indíthat automatikusan.
- **Jóváhagyást nem feltételezhet és nem találhat ki.** Ha nem egyértelmű, hogy a felhasználó mire mondott igent, rákérdez.

## Jóváhagyás

Három külön dolog, egyik sem foglalja magában a másikat:

| Fajta | Mire jogosít | Mit kell megneveznie |
|---|---|---|
| Fejlesztési engedély | munka a fejlesztői ágon | a feladatot |
| Release-előkészítési engedély | a release ág létrehozása és feltöltése | a verziót és a kiinduló commitot |
| Élesítési jóváhagyás | a `main` előretekerése | a jelölt pontos commitját |

- **A jóváhagyásnak mindig pontos commitra és konkrét műveletre kell szólnia.** Fejlesztésnél a commit még nem létezik, ott a megnevezett feladat a határ.
- **Csak az számít jóváhagyásnak, amit a felhasználó maga írt le** a munkát végző eszköznek. A nyilvántartásba írt bejegyzés ennek a feljegyzése, nem a
  helyettesítője, és a kiadási őr zöld jelzése sem jóváhagyás.
- Ha a jelölt a jóváhagyás után megváltozik, új jóváhagyás kell.

## Adatvédelem és biztonság

- **A spanyol és a pilot tartalom** minden kiadásból kizárva marad, amíg a felhasználó külön engedélyt nem ad rá.
- **Tanulói adatot, Firebase-adatot és titkos kulcsot** jogosulatlanul senki sem módosíthat. Részletek: `.claude/rules/security.md`, `.claude/rules/data-sync.md`.
- **A kiadási őr szabályait** nem szabad megkerülni és egy jelölt kedvéért lazítani. A kiadás lépései: `.claude/rules/release.md`.
