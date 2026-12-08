---
name: LexiLearn
description: Nyugodt, fókuszált napi szótanuló (japán N3 felé, angol mellette), telefonra, egy kézre.
colors:
  forest-primary: "#2d6a4f"
  forest-deep: "#1e5038"
  forest-leaf: "#52b788"
  forest-mist: "#d8f3dc"
  ember-cta: "#f57e4d"
  ember-cta-hover: "#fe8f5b"
  ember-ink: "#22110b"
  terracotta-accent: "#e76f51"
  terracotta-deep: "#b1492a"
  paper-bg: "#f7f5f0"
  paper-surface: "#ffffff"
  paper-surface-2: "#f0ede6"
  paper-border: "#e4ddd0"
  ink-text: "#1a1a2e"
  ink-text-2: "#5a5470"
  ink-text-3: "#6c667f"
  night-bg: "#0e1311"
  night-surface: "#171c1a"
  night-surface-2: "#202724"
  night-border: "#2d3531"
  night-text: "#e5ebe8"
  night-text-2: "#acb3af"
  night-text-3: "#8f9893"
  error-red: "#b5272a"
  info-blue: "#1a73e8"
  star-gold: "#de9300"
  chart-line-day: "#0b764d"
  chart-line-night: "#42a878"
  chart-empty-day: "#e6e4e0"
  chart-empty-night: "#292f2c"
  heat-1-day: "#76bd97"
  heat-2-day: "#429d72"
  heat-3-day: "#177c52"
  heat-4-day: "#065939"
  heat-1-night: "#2b684b"
  heat-2-night: "#388963"
  heat-3-night: "#45ac7b"
  heat-4-night: "#61d19a"
  maturity-1-day: "#76bd97"
  maturity-2-day: "#389469"
  maturity-3-day: "#0c6944"
  maturity-1-night: "#357153"
  maturity-2-night: "#45a075"
  maturity-3-night: "#65d49e"
typography:
  display:
    fontFamily: "Nunito, sans-serif"
    fontSize: "28px"
    fontWeight: 900
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Nunito, sans-serif"
    fontSize: "26px"
    fontWeight: 900
    lineHeight: 1.2
  title:
    fontFamily: "Nunito, sans-serif"
    fontSize: "19px"
    fontWeight: 900
    lineHeight: 1.2
  body:
    fontFamily: "Nunito, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.5
  label:
    fontFamily: "Nunito, sans-serif"
    fontSize: "12px"
    fontWeight: 800
    letterSpacing: "0.08em"
  stat:
    fontFamily: "Nunito, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  brand:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "20px"
    fontWeight: 700
rounded:
  sm: "12px"
  md: "16px"
  lg: "22px"
  xl: "28px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-cta:
    backgroundColor: "{colors.ember-cta}"
    textColor: "{colors.ember-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    padding: "16px 18px 16px 22px"
    height: "84px"
  button-cta-hover:
    backgroundColor: "{colors.ember-cta-hover}"
    textColor: "{colors.ember-ink}"
  button-secondary:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-text}"
    rounded: "{rounded.lg}"
    height: "72px"
  button-done:
    backgroundColor: "{colors.night-text}"
    textColor: "{colors.night-surface}"
    rounded: "{rounded.sm}"
    padding: "0 18px"
    height: "42px"
  pill-filter:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-text-2}"
    rounded: "{rounded.pill}"
    padding: "0 12px 0 16px"
    height: "40px"
  pill-filter-active:
    backgroundColor: "{colors.forest-mist}"
    textColor: "{colors.forest-deep}"
    rounded: "{rounded.pill}"
  chip:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-text-2}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "40px"
  search-field:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-text}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "50px"
  word-row:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-text}"
    padding: "10px 4px 10px 14px"
    height: "62px"
  kpi-tile:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-text}"
    typography: "{typography.stat}"
    padding: "16px 16px 14px"
  next-bar-button:
    backgroundColor: "{colors.ember-cta}"
    textColor: "{colors.ember-ink}"
    rounded: "{rounded.md}"
    height: "56px"
---

# Design System: LexiLearn

## 1. Overview

**Creative North Star: "A Nyugodt Dojo"**

Egy japán edzőterem csendje, ahol minden nap ugyanabban az időben, ugyanazzal a figyelemmel gyakorolsz. A felület nem kiabál: tört, zöld árnyalatú sötét háttér, meleg papírszínű világos téma, és egyetlen élénk korall szín, ami mindig azt mutatja, mi a következő lépés. Az Apple iOS natív érzete (lebegő üvegvezérlők, finom, csillapított mozgás), a Duolingo szokás-mechanikája (napi penzum, vastag gombok, egy ünneplés a cél elérésekor, gamifikált szleng nélkül) és az Anki hatékonysága (sűrű, sallangmentes lista) egy rendszerben.

A sűrűség kétarcú: a Kezdőlap levegős, egy fő cselekvéssel; a Gyakorlás fül tömör, de minden beállítás lenyíló menüben vagy a lebegő dokkban van, így soha nem kell értük görgetni. A rendszer kifejezetten elutasítja a PRODUCT.md három anti-referenciáját: a túlzsúfolt, gyerekes gamifikációt, a rideg, táblázatos szótárat és a neon / cyberpunk sötét témát.

**Key Characteristics:**
- Felnőtt, emoji-mentes nyelvezet: Konzisztencia, Napi penzum, A napi limit teljesítve.
- Sötét az alapértelmezés (esti, reggeli tanulás), meleg világos téma egy kapcsolóra.
- Színkód: korall = cselekvés, zöld = haladás és kijelölés, piros = hiba, arany = csillag.
- Egy kéz, egy hüvelykujj: navigáció és gyakorlás-indítás a képernyő alján, lebegve.
- Üveg csak lebegő vezérlőkön (navigáció, dokk); a tartalom mindig tömör felületen ül.
- Mozgás csak állapotváltásra, 150-500 ms, exponenciális lassulással; `prefers-reduced-motion` alatt kikapcsol. Egyetlen kivétel a kandzsi vonássorrend rajzolása, ahol a mozgás maga a tartalom.

## 2. Colors

Visszafogott stratégia (tört semlegesek + egy élénk cselekvésszín), amit a zöld haladás-szín kísér.

### Primary
- **Parázs korall** (#f57e4d / oklch(0.72 0.16 42)): az egyetlen "nyomd meg" szín. Új szavak tanulása, Indítás, a napi cél elérése után a mai ismétlés. Mindig sötét felirattal (**Parázs tinta**, #22110b), 6,9:1 kontraszt.
- **Erdőzöld** (#2d6a4f, világos kiemelésben #52b788): haladás és kijelölés. Napi cél sáv, kijelölt sor pipája, aktív szűrő pilla, navigáció lencse, aktív szegmens. Zöld *szöveg* mindig a `--primary-h` (világosban a mélyebb #1e5038, sötétben #52b788): a `--primary` kitöltés (gomb, értesítés, sáv), szövegként a sötét témában nem éri el az AA-t.

### Secondary
- **Terrakotta** (#e76f51, mélyebb: #b1492a): örökölt akcentus a logóban és a 3D kártya hátoldalán. A mélyebb árnyalat a terrakotta *szöveg* világos témában (példamondatban a kiemelt szó, az "új szavak száma"): minden világos felületen legalább 4,6:1, a Pergamenen is. A korall (#e76f51) és a V13.15-ig használt #c45a3b szövegként nem éri el az AA-t.

### Neutral
- **Éjszakai erdő háttér** (#0e1311 / oklch(0.18 0.008 165)): sötét téma háttere, a márka zöldje felé tört.
- **Éjszakai felület** (#171c1a) és **Éjszakai felület 2** (#202724): listák, kártyák, menük; sávok és beágyazott mezők.
- **Éjszakai szegély** (#2d3531): 1px elválasztók, pillák kerete.
- **Holdfény szöveg** (#e5ebe8), **Köd** (#acb3af), **Pala** (#8f9893 / oklch(0.67 0.012 165)): elsődleges, másodlagos, harmadlagos szöveg. A Pala minden sötét felületen eléri az AA-t: háttér 6,3:1, felület 5,8:1, felület 2 5,1:1, kijelölt sor 4,5:1. V13.15-ig #7a837e volt, ami csak a háttéren érte el (felületen 4,4:1, felület 2-n 3,9:1).
- **Papír** (#f7f5f0), **Tiszta lap** (#ffffff), **Pergamen** (#f0ede6), **Pergamen szegély** (#e4ddd0): világos téma rétegei.
- **Tinta** (#1a1a2e), **Szilva szürke** (#5a5470), **Lila köd** (#6c667f / oklch(0.525 0.039 296)): világos téma szövegei. A Lila köd a harmadlagos szöveg (feliratok, tengelycímkék, darabszámok, placeholder), egy fokkal világosabb a Szilva szürkénél, és minden világos felületen eléri az AA-t: Tiszta lap 5,5:1, Papír 5,0:1, Pergamen 4,7:1, kijelölt sor (Erdő-köd) 4,6:1. V13.15-ig #9e99b0 volt (2,4-2,8:1), ami szövegre kevés.

### Named Rules
**The One Ember Rule.** Képernyőnként egy korall elem. Ha kettő lenne, az egyik nem fő cselekvés: szürke vagy zöld lesz belőle.

**The Tinted Night Rule.** Sötét módban tiszta szürke tilos; minden semleges az erdőzöld árnyalat felé tört (chroma 0,008-0,012, hue 165).

**The Ink On Fill Rule.** Teli színes felületen (zöld gomb, értesítés, a mai nap pöttye, értékelő gomb hoverben) a felirat `--on-strong`: világos témában szinte fehér, sötétben szinte fekete (oklch 0.17), mert a sötét téma telített zöldjén és pirosán a fehér 4,5:1 alatt marad. Ugyanez a logika, mint a korallon a Parázs tinta.

**The Every Surface Rule.** Egy szövegszín akkor felel meg, ha minden felületen, amin megjelenik (háttér, felület, felület 2, kijelölt sor), eléri a 4,5:1-et, nem csak a háttéren. Áttetszőség (opacity) szövegen csak úgy maradhat, hogy az eredmény is eléri; ha valamit halványítani kell, a jel halványul (pötty, ikon), a felirat nem.

### Adatábrák
- **Egy vezérszín:** minden ábra az erdőzöld egyetlen árnyalatsorából dolgozik; szivárvány, kategóriaszínek, státuszszínek (piros / sárga) az ábrákon tilosak.
- **Hőtérkép-skála** (5 fokozat: üres + 4 zöld) és **érettség-skála** (3 zöld): ordinális, a `validate_palette.js --ordinal` mindkét témában PASS (monoton világosság, ΔL ≥ 0,06, a legvilágosabb / legsötétebb fok ≥ 2:1 a kártya felületén). Sötét módban a "több" a világosabb.
- **Vonal / oszlop:** nappal #0b764d, éjjel #42a878 (a sötét sávban, ≥ 3:1 kontraszt).
- Az "üres nap" cella szándékosan halk (1,26:1): a nincs-adat háttér, nem jel.

**The One Hue Data Rule.** Egy ábra, egy szín. Ha valamit ki kell emelni, világosság vagy vastagság, nem új szín.

## 3. Typography

**Display / Body Font:** Nunito (sans-serif tartalékkal)
**Brand Font:** Lora (csak a logó "LexiLearn" felirata és néhány örökölt statisztikai szám)

**Character:** Egyetlen kerekített, barátságos humanista sans hordozza a teljes felületet; a hierarchia súlyból (600 / 800 / 900) és méretből jön, nem betűcsaládváltásból. Japán szövegnél a rendszer CJK betűtípusa lép be.

### Hierarchy
- **Display** (900, 28px, 1.15): képernyőcímek ("Gyakorlás", "Statisztika", "Profil").
- **Headline** (900, 26px, 1.2): eredmény-képernyők címe ("5 új szó a zsebedben!").
- **Title** (900, 19px, 1.2): fő gombok felirata, kártyán a jelentés 32px-es változata.
- **Body** (600, 15px, 1.5): leírások, menü-opciók (700, 15px); hosszabb szöveg legfeljebb 60-70ch.
- **Label** (800, 12px, 0.08em, NAGYBETŰ): szekciócímek ("NAPI PENZUM", "LECKE"), számlálók.
- **Stat** (800, 30-32px, 1.15, -0.02em): a nagy számok (KPI sáv, Kezdőlap konzisztencia, JLPT sorok 21px-en). Vastag, határozott számjegyek, ugyanazzal a súllyal, mint a Napi penzum száma; arányos (nem tabuláris) számokkal, mellette 15px-es 600-as mértékegység ("nap", "/ 30").

**The Solid Numbers Rule.** A nagy számok vastagok (800), mint a felület többi hangsúlyos eleme; a mértékegység és a felirat marad könnyebb, így a szám és a kísérőszöveg súlya válik el élesen. A korábbi vékony (300) számjegyeket a felhasználó 2026-10-13-án elvetette: vékony számot ne használj. Tabuláris számjegy csak oszlopba rendezett értékeknél (táblázat, tengely).

### Named Rules
**The 16px Input Rule.** Minden szövegbeviteli mező legalább 16px, különben iOS ráközelít fókuszkor.

**The No-Serif-Labels Rule.** Lora soha nem kerül gombra, címkére vagy adatra.

## 4. Elevation

Hibrid rendszer: a tartalom tonális rétegekkel él (háttér → felület → felület 2), árnyék nélkül; árnyékot és üveget csak a lebegő réteg kap. A mélység azt jelzi, mi van a tartalom fölött, nem díszít.

### Shadow Vocabulary
- **Üveg lebegés** (`box-shadow: inset 0 1px 0 var(--glass-highlight), 0 18px 40px -14px oklch(0.06 0.01 165 / 0.8), 0 4px 12px oklch(0.06 0.01 165 / 0.35)`): navigáció és gyakorlás dokk, `backdrop-filter: blur(22px) saturate(180%)`-szal.
- **Menü** (`box-shadow: var(--shadow-lg)`): lenyíló menük, tanuló kártyák.
- **Korall parázs** (`box-shadow: 0 14px 30px -14px oklch(0.72 0.16 42 / 0.35)`): csak a fő korall gomb alatt.

### Named Rules
**The Glass Is For Floating Rule.** Üveg kizárólag a tartalom fölött lebegő vezérlőn lehet (alsó navigáció, dokk). Kártyán, listán, menün tilos; ott tömör felület kell az olvashatósághoz.

## 5. Components

### Buttons
- **Shape:** nagyon lekerekített (fő gomb 22px, dokk gombok 16px, menü gombok 12px).
- **Primary (korall):** teljes szélesség a Kezdőlapon, min. 80px magas, sötét felirat; V13.156 óta balra 44px-es ikoncsempe, jobbra kis nyíl (a többi képernyőn 84px, kerek nyíllal). Nyomásra 0,98-ra zsugorodik (160ms).
- **Secondary:** felület háttér, 1px szegély, 72px; letiltva halványított címmel és magyarázó alcímmel ("Tanulj ma új szót…").
- **Kész / Mentés:** fordított semleges (szöveg színű háttér, felület színű felirat), minden témában erős kontraszt.
- **Hover / Focus:** hover csak `(hover: hover)` eszközön; fókuszgyűrű 3px erdőzöld, 2px eltolással.

### Chips
- **Szűrő pilla:** 40px magas kapszula, jobb oldalt lefelé mutató nyíl, ami nyitáskor megfordul. Aktívan erdő-köd háttér és zöld felirat, a kiválasztott érték a címkében ("Dekiru 3. lecke").
- **Választó chip** (témakör, szint, sorrend): 40px kapszula, mellette halvány darabszám; kijelölve zöld.
- **Többválasztós menü** (Lecke, Témakör, Szint): a fejlécben "Több is választható", a menü a "Kész" gombig nyitva marad, alul "Összes törlése". A Lecke sorai kapcsolók (pipa + zöld háttér), a pilla összefoglal: egy lecke névvel ("Dekiru 3. lecke"), kettő felsorolva ("3., 4. lecke"), összefüggő sor tartományként ("3–6. lecke"), különben darabszám ("5 lecke").
- **Állapot pilla** (V13.12, a Tanulás alatt V13.27 óta): egyválasztós menü darabszámokkal (Minden szó, Még nem tanult, Tanulás alatt, Megtanult); a számok a többi aktív szűrőre vonatkoznak. Alatta egy mondat arról, mi számít megtanultnak, hogy a határ ott derüljön ki, ahol használod.
- **Szintjel** (N5 … N1, B1 … C2): kis pilla, szintenként saját árnyalattal. A felirat az árnyalat sötét (világos témában) vagy világos (sötétben) változata, ami a pilla halvány hátterén és kijelölt soron is legalább 4,6:1; a sárga N3 felirata ezért barnás narancs.
- **Szűrők törlése:** szaggatott keretű pilla a sor végén, csak aktív szűrő mellett; ugyanez a gomb áll az üres találati lista alatt.

### Cards / Containers
- **Corner Style:** 20-28px (lista 20px, menü 22px, tanuló kártya 28px).
- **Background:** felület (#171c1a sötétben), szegély 1px.
- **Shadow Strategy:** nyugalomban nincs; lásd Elevation.
- **Internal Padding:** 14-18px.

### Inputs / Fields
- **Style:** 50px magas kereső, 16px lekerekítés, bal oldali nagyító ikon, 16px betű.
- **Focus:** zöld szegély + 3px halvány zöld gyűrű.
- **Disabled:** 60% átlátszóság és magyarázó placeholder.

### Navigation
- **Lebegő üveg kapszula:** 12px-re a képernyő széleitől, 10px + safe area a képernyő aljától, 64px magas, teljesen lekerekített. Négy elem (Kezdőlap, Gyakorlás, Statisztika, Profil), ikon + 11px címke; új modul nem kap saját pontot (V13.155: a modulok a Gyakorlás Modulok nézetében). Az aktív elem mögött üveg lencse csúszik (460ms, transform). Asztalon középre húzott, 420px széles. Gyakorlás közben rejtve.

### Gyakorlás dokk (Signature Component)
Lebegő üveg sáv a navigáció fölött: kijelölt szavak száma (törlés ×-szel), beállítás-összefoglaló ("Klasszikus · 20") és korall Indítás gomb. A beállítások (típus, irány, kérdésszám, sorrend) felfelé nyílnak ki a dokkból, háttér-elsötétítéssel. Asztalon ragadós oldalpanel, a beállítások mindig nyitva.

### Szólista sor (Signature Component)
Csoportosított lista, 62px-es sorok: kerek pipa, szó (17px, kanji 24px) + jelentés és olvasat, egymás utáni helyes válaszok ("3×") / pontosság / szint, és külön csillag gomb. Kijelölve a sor zöldes hátteret kap. Lapozva renderel (120 sor adagonként), belső görgetősáv nincs.

### Statisztika dashboard (Signature Component)
- **KPI sáv:** egyetlen felület 1px-es elválasztókkal (nem kártyarács), mobilon 2×2, asztalon 4 oszlop: Konzisztencia, Aktív napok (30), Rögzült szavak, Fókusz a héten. Címke 13px 700, érték a Stat stílusban, alatta 12px-es magyarázat vagy a változás-jelvény.
- **Változás-jelvény** (`.delta`, V13.15): 24px magas pilla, benne vastag (3-as vonalú) átlós nyíl és az előjeles érték 13px 800-zal („+5”, „−41 p”, „+3 pont”). Felfelé erdő-köd háttér zöld felirattal, lefelé halvány piros háttér piros felirattal (a felhasználó döntése, 2026-10-13; sötét témában a hiba piros maga is világosabb, #ff7b72, így a halvány piros háttéren is megvan a 4,5:1), változatlannál semleges Felület 2 pilla vízszintes vonallal és „ugyanannyi”. Az irányt a nyíl alakja és az előjel is hordozza, nem csak a szín. Alatta, külön sorban a viszonyítási alap 12px-en, másodlagos szövegszínnel („előző héten 64”): így minden csempe egyforma, és a felirat új adatot mond, nem ismétli a címkét. A nyíl megjelenéskor egyszer a saját irányába csúszik (6px, 420 ms, 90 ms késleltetéssel); csökkentett mozgásnál nem. Ugyanez a jelvény áll a Heti összefoglaló „N3 felé a héten” soraiban is.
- **Konzisztencia hőtérkép:** GitHub-stílusú naptárháló, 13px-es cellák 3px réssel, a hetek száma a szélességhez igazodik (mobilon ~19, asztalon ~42). Hónapcímkék felül, balra mind a hét nap címkéje (H, K, Sz, Cs, P, Szo, V; V13.14 óta, a csak minden második sort címkéző változat hiányosnak hatott), a mai nap 1,5px-es kerettel. Skálajelmagyarázat: "Kevesebb … Több".
- **Tudás-érettség:** 20px magas, 100%-os sáv három szakasszal (Ismerkedés, Gyakorlás alatt, Rögzült), 2px felületrés köztük, csak a jobb vége lekerekített; alatta jelmagyarázat darabszámmal és aránnyal. Az érettség az elkezdett szavakat méri, a Tanulás alatt lévők az Ismerkedésben vannak. Alatta négy kis csempe mobilon 2×2-ben, asztalon egy sorban: Napi tanulás, 5× egymás után helyes, Tanulás alatt, Aktív ismétlés.
- **Megtartás · 30 nap** (V13.31): az esedékes ismétlések közül mennyit tudtál elsőre (nem Újra). Három sor (Összesen, Friss: 21 napnál rövidebb köz, Rögzült): név és százalék (az Összesen nagyobb, 26px 800), alatta 10px-es sáv `--viz-line` kitöltéssel `--hm-0` sávon, a 90%-os célnál 2px-es függőleges jel, alatta "230 / 280 elsőre". A Tudás-érettség után áll, táblázatos párral. Mostantól gyűlik: a V13.31 előtti ismétlésekről nincs ilyen adat.
- **Pontosság (14 nap):** 2px-es vonal, 8px-es pontok 2px felület-gyűrűvel, kihagyott napnál megszakad (nincs terület-kitöltés), 80%-os referencia hajszálvonal, végérték-címke. Crosshair tooltip.
- **Fókuszált idő (14 nap):** legfeljebb 24px széles oszlopok, 4px-es lekerekített tetővel, szögletes alappal; csak a csúcsérték kap címkét.
- **Tooltip:** fordított semleges buborék, az érték elöl (15px 800), a címke utána; `textContent`-tel épül.
- **Táblázatos nézet:** minden ábra alatt "Adatok táblázatban" nyitható `<details>`.
- **Szólista lap** (V13.32): az „Úton a megtanuláshoz” és a forrás-csempék listájának alján ragadós „Gyakorlás ezekkel · 19 szó” gomb: fordított semleges (szöveg színű háttér, felület színű felirat, 52px, 16px lekerekítés), nem korall, mert a lapon nem ez az egyetlen cél. A Gyakorlás fülre visz a szavakkal kijelölve (toast: „19 szó kijelölve. Válassz típust, és indíthatod.”); a típus és az Indítás a dokkban marad. Üres listán nincs gomb.
- **Előtted · 14 nap** (V13.64): oszlopok a Fókuszált idő mintájára (legfeljebb 24px széles, 4px-es lekerekített tető, csak a csúcs kap címkét), a mai oszlopban a lemaradás is; felirat „Ma 39 · holnap 37 · két hét alatt 349 kártya”. **Szókincs növekedése · 60 nap:** egy 2px-es vonal (folytonos, mert összesített), csak a végpont kap pontot és címkét, crosshair tooltip, a táblázat hetente. **Legnehezebb szavak** (széles kártya): számozott, 52px-es sorok hajszálvonallal (szám Felület 2 körben, szó 17px 800, jelentés 13px, jobbra „3 hiba · 25%”), alatta fordított semleges „Gyakorlás ezekkel · 10 szó” (52px), ami a napi feladatok indító lapját nyitja a szavakkal (típus, kérdésszám ott választható). Új szín nincs.

### Rögzített alsó műveletsáv
- Gyakorlás közben a "Tovább" (hibás válasz után) a képernyő aljára rögzül: teljes szélesség, 56px, korall.
- A kör vége képernyő gombjai és a modálok műveletei mobilon a lap aljára ragadnak (sticky), így kis kijelzőn sem kerülnek a képernyő alá. A modálok mobilon is lebegnek (V13.62): 10px rés körben, minden sarok 28px-es, a hüvelykujj közelében a biztonsági sáv fölött; megjelenéskor 18px-et emelkednek és beúsznak (280 ms), csökkentett mozgásnál csak áttűnnek. A képernyő aljából kinövő lap a felhasználónak nem tetszett.

### Kör vége (V13.8)
A tanulás / ismétlés vége képernyők családja, közös komponensekből, egyedi stílus nélkül:
- **Cím és alcím:** Nunito 900, 26px ("1. kör vége", "Hibátlan kör"), alatta egy mondat 15px-en ("Stabil tudás.").
- **Pontosság:** a Kezdőlap "Napi penzum" kártyája (`.goal`): balra "PONTOSSÁG" címke, jobbra a százalék, alatta egyszínű zöld sáv. Piros szakasz, körgrafikon és "hős-szám" nincs.
- **Számsor:** a Statisztika KPI sávja 3 oszlopban (Helyes, Hibás, Idő), a Stat stílus vastag számaival; a mértékegység kisebb ("14 mp", "2:05 p"). Színes (zöld / piros / kék) doboz nincs.
- **Új megtanult szavak** (V13.19, értékelés V13.27): "N új megtanult szó" zöld részletcím, alatta a lista pipával. A most kártyát kapott szavak alatt három gomb: Nehéz / Jó / Könnyű, alattuk az első ismétlésig hátralévő idő (1 n, 3 n, 16 n). Az ismétlő sor gombjainak kisebb, 52px-es változata; a kiválasztott erdő-köd hátteret és zöld feliratot kap, alapból a Jó. Az Újra hiányzik: öt találat után értelmetlen. Felugró ablak nincs: kör közben semmi nem szakítja meg a kérdéseket, és a választás nélkül hagyott szó 3 nap múlva jön. V13.30 óta a napi tanulásból még Tanulás alatt álló szó is kap gombokat (a "Tudom" kártyáját felváltja); gomb nélkül csak a kézzel szüneteltetett kártyájú szó áll a listában.
- **Hibás szavak:** "Következő körbe kerül" (gyors ismétlésnél "Elsőre nem ment") részletcím, alatta semleges lista (kana balra, jelentés jobbra), piros háttér nélkül.
- **Műveletek alul, a hüvelykujj alatt:** ha van következő kör, az a korall fő gomb a szavak számával ("Következő kör · 3 szó"), mellette csendes "Befejezés"; ha nincs, a "Befejezés" a korall gomb.
- A kérdés fölötti irány-felirat csak szöveg ("KANA → MAGYAR"): külső szerverről betöltött kép (zászló) offline nem működik, ezért tilos.

### Ismétlő kártya és értékelő sor (Signature Component, V13.5)
- **Kártya:** a tanuló kártya alakja (28px), elöl a szó (japánul a romaji a szem gomb mögött, lásd lent), címke nélkül (csak az "Újra" kártya kap szürke "ÚJRA" pillát). Koppintásra megfordul: jelentés, olvasatok, példamondat.
- **Romaji a szem mögött** (V13.142; a tanuló kártyán is, V13.143): japánul a szó alatt 12px-re egy 40px-es kör (Felület 2 háttér, másodlagos színű szem ikon, 44px érintési felület), a romaji nem látszik, hogy a kanát olvasd. Koppintásra pirulává nyílik: erdő-köd háttér, zöld szem és a romaji 19px 700 zöld betűvel; újra koppintva visszazárul. A sor magassága nem változik (a szó nem ugrik), a gomb nem fordítja meg a kártyát és gépelésnél nem veszi el a fókuszt a mezőtől. Minden kártya rejtve indul; a hátoldalon a romaji a válasszal együtt látszik, a fordított kártyán nincs ilyen gomb.
- **Mutasd a jelentést:** fordított semleges gomb (szöveg színű háttér), 58px, mellette a kiejtés gomb. A képernyőn nincs korall: a korall a Kezdőlap fő cselekvéséé.
- **Értékelő sor:** csak a jelentés megnézése után jelenik meg, ugyanazon a helyen, ahol a "Mutasd" gomb volt (nincs elrendezés-ugrás). Négy egyforma, 60px magas gomb: Újra / Nehéz / Jó / Könnyű, alattuk a következő ismétlésig hátralévő idő ("ma", "3 n", "2 hó"), tabuláris számokkal. Csak a "Jó" színes (erdő-köd háttér, zöld felirat); a többi semleges, a piros hibaszín itt tilos (az "Újra" nem hiba, hanem a tanulás része).
- **Húzás:** balra Újra, jobbra Jó, de csak a jelentés megnézése után; addig a pecsétek sem látszanak. Billentyűzet: Szóköz fordít, 1-4 értékel.
- **Ismétlés módja** (V13.31, a Profilban módonként): **Gépelés** (alap), **Választós**, **Önértékelés** (a fenti, eredeti menet) vagy **Vegyes** (kártyánként a három egyike). A Profilban 2×2-es szegmentált választó, alatta egy mondat a választott módról.
- **Gépelés:** a kártya alacsonyabb (`min(40vh, 330px)`), hogy a mező és a billentyűzet is elférjen; alatta 54px-es mező (18px, iOS nem nagyít), fordított semleges "Ellenőrzés", csendes "Nem tudom". A kártya a válasz előtt nem fordítható meg. Válasz után a kártya megfordul, a beírt szó letiltva a helyén marad, alatta egy mondat: "Helyes." (zöld) / "Majdnem pontos, elfogadva." / "Nem ez volt. A helyes válasz a kártyán." (semleges, piros nincs). Helyesnél három értékelő gomb (Nehéz / Jó / Könnyű, a Jó fókuszban, Enter = Jó); hibásnál "Tovább" (alatta "Újra · ma") és csendes "Elírás volt, tudtam", ami értékelhetővé teszi.
- **Hibatűrés** (`core/answer.js`): kis- és nagybetű, ékezet, írásjel, névelő, zárójeles megjegyzés nem számít; több jelentésből (vessző, perjel, pontosvessző) egy is elég; a hossztól függően 0 / 1 / 2 betű elírás (3 betűig semmi). Japán válasz: kana, kandzsi vagy romaji, a hosszú magánhangzó írása mindegy. Ugyanez a Gépelős gyakorlásban.
- **Választós:** négy lehetőség a kvízgomb mintájára (hasonló témakörből vagy szintről); a rossz választás semleges szürke kerettel, a helyes erdő-köd háttérrel. Hibásnál csak a Tovább. V13.143 óta 2×2-es rácsban (8px rés), 64px magas, 16px lekerekítésű gombok, magyarul 17px 800, japánul 21px 700 betűvel (a hosszú jelentés több sorba tördel). A „Nem tudom” egy rácscellában ül azzal a hellyel, ahová válasz után az ítélet és az értékelő sor kerül (ez a hely már válasz előtt fenn van tartva), így a válasz pillanatában semmi nem mozdul. Hibás választásnál az ítéletmondat csak a képernyőolvasónak szól (a zöld kiemelés mutatja a helyeset), a „Még N kártya” sor helyén a hiba magyarázata.
- **Egy képernyő** (V13.143): a tanuló és az ismétlő kártya képernyője pontosan a kijelző magassága (`100dvh`), görgetés nélkül. A kártya a szokásos magasságáról indul (önértékelés és tanulás `min(58vh, 420px)`, gépelés és választás `min(40vh, 330px)`), és ha a gombok alatta nem férnének el, annyival kisebb (legfeljebb 220px-ig); a gombok sosem nyomódnak össze. Telefonon a kártya közvetlenül a fejléc alatt kezdődik (a maradék hely alul marad), hogy válasz után a fenti rész ne csússzon el; asztalon középen. Válasz után a hátoldal belső margója 54 / 18 / 22px.
- **Fordított kártya** (magyar → japán / angol, V13.31): semleges címke ("Magyar → japán", Újra kártyánál "Újra · Magyar → japán"), elöl a magyar jelentés, hátul a szó írásmóddal és olvasattal. Japánul romajival is gépelhető, élő kana-előnézettel; a kiejtés csak a válasz után szól (különben elárulná). Csak a már stabil szó kap ilyet (az eredeti köze 7+ nap), módonként naponta legfeljebb 5 új, saját ütemezéssel; kandzsinál az Írás gyakorlás a fordított irány.
- **Összegzés:** "N szó átismételve", alatta a következő lépés (még esedékes / új szavak) korallal, és egy csendes sor az értékelések eloszlásáról ("Újra 1 · Jó 12"). Ha egy szó itt lett megtanult: zöld "N új megtanult szó" sor és a szavak chipjei (V13.27). Konfetti nincs: az ismétlés napi rutin, nem ünnepi pillanat.
- **Lecke fókusz zászló** (V13.61): hibás válasz után (önértékelésnél a jelentés megnézése után) a hátoldal bal felső sarkában, az „i” gombbal szemben, ugyanabban a 44px-es érintési felületben, 34px-es Felület 2 körrel. Bekapcsolva terrakotta (`--accent-dim` háttér, kitöltött zászló), mint a gyakorlókártyán; a szó a saját leckéjének fókusz listájába kerül (toast). A hibátlan kártyán nem látszik, hogy ne vonja el a figyelmet.

### JLPT haladás (Signature Component, V13.6)
- **Mérföldkő-sáv:** vízszintes sáv, amelynek szegmensei a mérföldkövek (szókincs: N5-N4 100-anként, N3 250-enként; kandzsi 25 / 50 / 50); a szegmens szélessége arányos a darabszámmal, így a sáv lineáris. 2px rés a szegmensek között, 3px a szintek határán; alatta szintjelek (N5, N4, N3) a határpontoknál, elért szintnél erősebb szürkével.
- **Két réteg, egy skála:** üres = `--hm-0`, megtanult = `--mat-1`, rögzült (21+ napos ismétlési köz) = `--mat-3`. Új szín nincs: a már validált érettség-skálát használja. A jelmagyarázat "halványabb / erősebb zöld" (sötétben a rögzült a világosabb, ezért a "sötétebb" szó tilos).
- **Statisztika kártya:** a lap tetején (a KPI sáv fölött), csak japán és kandzsi módban; két sáv (Szókincs, Kandzsi) számmal és százalékkal. Alatta két teljes szélességű, 48px-es sor hajszálvonal-elválasztóval (V13.32; korábban egymás mellett szorultak): „Hogyan számoljuk a haladást?” és „Célidőpont, tempó és mérföldkövek”, levélzöld felirattal (`--primary-h`), jobbra halvány nyíllal (`.card-link`).
- **Haladás képernyő:** a Statisztika alképernyője (a navigációban a Statisztika marad kiemelve), vissza gombbal. Célidőpont pilla alakú dátummezővel, "N nap van hátra"; soronként nagy szám (Stat stílus), sáv, "X rögzült · Y még ismétlés alatt"; tempó-panel (Hátravan, Szükséges tempó, 14 napos átlag, A mostani tempóval) és egy őszinte állapotmondat; mérföldkő lista (utolsó kettő teljesített dátummal, az aktuális "még N", a következő kettő), a teljes lista táblázatban; szótár-lefedettség.
- **Kezdőlap sor:** a Továbbiak szekcióban (V13.156 előtt a cselekvések alatt) egy csendes, 48px-es sor: "N3 FELÉ szókincs 24% · kandzsi 20%", nyíllal, a Haladás képernyőre visz.
- **Mérföldkő elérése:** a tanulás és az ismétlés végén egy zöld-köd pilla ("Mérföldkő: 150 kandzsi"); konfetti nincs. V13.27 óta a napi szavak az ismétlésben lesznek megtanultak, így a mérföldkő jellemzően ott következik be.

### Napi feladatok (V13.63)
V13.156 óta a Kezdőlap Továbbiak szekciójában, elöl (a felhasználó terve: a Kezdőlap a mai tanulásra figyel; a szekció fejléce mutatja az állást: „Napi feladatok 1 / 3 kész”). Korábban a Napi penzum alatt.
- **Kártya:** fent a „NAPI FELADATOK” címke (Label stílus) és jobbra a „1 / 3 kész” számláló (13px 800, harmadlagos, tabuláris). Alatta egy felület (20px lekerekítés, 1px szegély), három 64px-es sor hajszálvonallal, nem kártyarács. Soronként: 36px-es ikon Felület 2 négyzetben (12px lekerekítés, levélzöld vonalikon vagy írásjegy), cím (15px 800), alatta szükség szerint egy csendes sor (13px, másodlagos: „Kandzsi módban”, „Az ismétlés indul”, a nap szava), egy 4px-es sáv `--primary` kitöltéssel, jobbra a haladás („3/10”, levélzöld) és halvány nyíl. A kész sor nem gomb: pipa erdő-köd négyzetben, a cím másodlagos színű, jobbra „Kész”.
- **Fajták:** naponta három, fajtánként egy: gyakorlás (szavak, az aktuális lecke, tematikus nap, legtöbbször elrontott, régen látott), szokás (esedékes ismétlés, idő, sorozat, hibátlan kör, gyors válaszok) és tartalom (a lecke nyelvtana, a nap szava, kandzsi / radikál, ha már elkezdted, kandzsi módban írás). A más módba mutató feladat (japán módban „Gyakorolj 10 kandzsit”) a saját módjában halad, koppintásra oda vált.
- **Koppintásra:** az esedékes ismétlés és a nyelvtan közvetlenül indul (a nyelvtan a Befejezésnél teljesül); a nap szava japánul a tudnivaló-lapot nyitja; a többi az indító lapot.
- **Indító lap:** lebegő lap, fent „NAPI FELADAT” címke és a feladat címe (22px 900). „Mit gyakorolsz” (16px 900): a feladat forrása (témakör pilla vagy „A legtöbbször elrontottak · 5 szó”), Állapot választó chipek darabszámmal (Minden, Új, Tanulás alatt, Megtanult), Lecke vízszintesen görgethető chipsorban („Bármelyik”, 1., 2., …; többet is lehet), alatta egy mondat: „30 szó felel meg, 20 kerül a körbe.” „Hogyan”: a Gyakorlás dokk beállításai ugyanazzal a jelöléssel (típus, irány, kérdésszám, sorrend; a változás a dokkban is megmarad). Alul ragadós, teljes szélességű korall „Indítás · 20 szó” (56px); találat nélkül letiltva. Az Indítás a meglévő gyakorlást indítja a feladat szavaival; a Gyakorlás fül kijelölése és szűrői nem változnak.

### Mikroanimációk (V13.65)
Csak állapotváltásra, transform és opacity, 240–900 ms, `--ease-out` lassulással; túllövés (bounce, elastic) nincs. `prefers-reduced-motion` alatt mind kikapcsol, a számok azonnal a végértéken állnak (`js/ui/motion.js`).
- **Válasz:** a helyes gomb 0,97-ről ül a helyére (260 ms), a kérdéskártya 0,985-ről; a hiba 4px-es halk rezdülés (320 ms) a kártyán, ismétlésnél a válaszmezőn; az ítélet mondata 6px-ről úszik be. A korábbi 10px-es rázás és a 1,04-es túllövés megszűnt.
- **Kezdőlap:** a konzisztencia és a napi penzum száma a legutóbb mutatott értékről pörög fel (420–900 ms, ease-out-quart), utána egyszer 1,08-ra emelkedik és visszaül; az első megnyitáskor nem animál. A mai nap pöttye 0,82-ről ugrik a helyére, amikor a mai alkalom megvan.
- **Napi feladat teljesült:** a sor erdő-köd háttérből halványul ki (900 ms), a pipa 0,6-ról úszik be. Ünneplés (konfetti) továbbra is csak a napi cél elérésekor.

### Konzisztencia-visszaállítás (V13.101)
A heti pöttysor alatt, csak a kimaradt nap utáni napon (tegnap kimaradt, tegnapelőtt megvolt).
- **Sor:** a leckekártya alatti sorok formája (`.lesson-hard-btn`): fent „Konzisztencia visszaállítása” (15px 800, a haladás zöldje, `--primary-h`), alatta egy csendes mondat: „Tegnap kimaradt; a 21 napos konzisztencia ma még menthető. 1 visszaállításod van.” Jobbra 16px-es visszaforduló nyíl, zölden. Korall nem lehet: a Kezdőlapon a fő gomb az egyetlen korall elem.
- **Nincs visszaállítás:** ugyanaz a sor, de nem gomb (`role="note"`, a cím szövegszínű): „Tegnap kimaradt”, alatta mivel lehet szerezni („Egy Dekiru-lecke lezárásáért kapsz egyet.”).
- **Koppintásra:** azonnal visszaállít (nincs megerősítő ablak: a sor csak ebben a helyzetben látszik), a sor eltűnik, a szám a megszokott módon pörög fel, értesítés: „Konzisztencia visszaállítva: 22 nap. Még 1 visszaállításod van.”
- **Pöttysor:** a visszaállított nap a tanult napok halvány zöldjén pipa helyett 12px-es visszaforduló nyilat kap (`.week-day-dot.restored`, `title`: Visszaállított nap). A statisztika hőtérképén és az aktív napok között nem jelenik meg: ott csak a valódi tanulás.
- **Szerzés:** a Lecke-zárás eredményképernyőjén, ha a lecke először lett lezárva, az alcím végén: „A lezárásért kaptál egy konzisztencia-visszaállítást (most 2 van).”

### Kezdőlap (V13.5, V13.156)
V13.156 óta a felhasználó terve szerint: mobilközpontú tanulási áttekintés, egy kérdésre felel (mit érdemes most tanulni). Egy oszlop, legfeljebb 560px, 14px-es rések; asztalon görgetés nélkül elfér. A kártyák egységesek: felület, 1px keret, 18–20px lekerekítés, finom árnyék (`--card-shadow`, sötétben alig látható).
- **1. Fejléc:** balra az üdvözlés (h1, 26px 900: „Szia”, „Jó reggelt”, „Jó estét”) és alatta egy rövid mondat (14px, másodlagos: „A mai japán adag megvan.”); jobbra a konzisztencia jelvénye: korall-köd kapszula (16px lekerekítés), SVG láng korallban, „23 nap” (18px 900) és alatta „konzisztencia” (11px 800, terrakotta). Emoji és felkiáltójel nincs.
- **2. A hét:** a heti pöttysor egy kártyán (pöttyök legfeljebb 38px-esek), alatta szükség szerint a konzisztencia-visszaállítás sora.
- **3. Napi cél:** „NAPI CÉL” címke, jobbra „**15** / 40” (24px 900), 10px-es sáv. A szám a mai ismétlés (a ma már ismételt kártyák, mindkét irányban, és a még esedékesek) és az új szavak (a napi cél) együtt; alatta egy sorban külön is: „**9 / 30** ismétlés · **6 / 10** új szó” (ha ma nincs ismétlés, csak az új szavak). Kész állapotban a szám és a sáv a siker zöldje.
- **4. Ismétlés:** ha van esedékes, a korall fő gomb (80px): balra 44px-es csempe kör-nyíl ikonnal (áttetsző fehér), „Ismétlés” darabszám chippel, alatta „20 kártya most · kb. 4 perc”, jobbra kis nyíl.
- **5. Új szavak tanulása:** ugyanaz a forma (68px), a haladás halvány zöldjén zöld felirattal, könyv ikon felület színű csempén, „4 szó · kb. 2 perc” (angol és kandzsi módban a forrással). Ha nincs esedékes, ez a korall fő gomb; ha a napi limit megvan vagy elfogyott a forrás, a csendes állapotüzenet. Alattuk a csendes előrejelző sor: „Holnap 15 · a következő 7 napban 45” (13px, a számok 800-as súllyal).
- **6. Aktuális lecke:** tömör kártya: balra 44px-es zöld csempe könyv ikonnal, középen „AKTUÁLIS LECKE · DEKIRU 1. KÖNYV” (11px 900, zöld), „15. lecke” (18px 900) és jobbra „0 / 42 megtanult”, a 8px-es sáv, alatta „Következő adag: 4 szó a 15. leckéből” (13px, harmadlagos); jobbra nyíl. A Gyakorlás fület nyitja a leckével.
- **7. Továbbiak:** összecsukható kártya, alapból zárva. Fejléc (56px): „Továbbiak” (15px 900), alatta egy sorban, levágva, mi van benne („Napi feladatok 0 / 3 kész · nehéz szavak · lecke-zárás · N3 felé · múlt hét”), jobbra lefelé mutató nyíl (nyitva felfelé, a fejléc sora ilyenkor rejtve). Kinyitva: a napi feladatok, a lecke nehéz szavai, a lecke zárása, a makacs szavak, az N3 felé (kandzsi módban a radikál-sor is), a múlt hét és az „Ismétlési sor megtekintése és kezelése”. A nyitott vagy zárt állapot megmarad (`localStorage: lexi_home_more`).

### Tanuló kártya (Signature Component)
28px-es kártya, ami követi az ujjat: jobbra "Tudom", balra "Még nem" pecsét jelenik meg a húzás mértékével, küszöb felett kirepül. Elöl a szó, japánul a romaji a szem gomb mögött (V13.143, mint az ismétlő kártyán). Koppintásra megfordul (jelentés + példamondat; kandzsi módban fölötte a vonássorrend). A "Tudom" csak elkezdi a szót (Tanulás alatt, V13.27): megtanult akkor lesz, ha a gyakorlásban ötször egymás után eltalálod, és csak ezután kerül az ismétlésbe (V13.97; előtte két sikeres ismétlés is elég volt). A vége képernyő ezért "N új szó elkezdve", alatta egy csendes sor a szabályról.

### Válaszgomb (kvíz, V13.144)
A választós kérdések négy lehetősége mindenhol ugyanaz a gomb (Gyakorlás: klasszikus, gyors ismétlés, mondat-kiegészítés, hallás; Lecke-zárás; ismétlés): 2px-es keret, 13px lekerekítés (az ismétlésben 16px), legalább 52px magas (az ismétlésben 64px). Betű: magyarul / angolul 17px 800, japánul (kana, kandzsi) 21px 700 `lang="ja"`-val, egyetlen írásjegy (kandzsi, radikál) 32px 500. A nyelvet a lehetőség szövege dönti el (`optionAttrs`, `js/core/util.js`); a hosszú jelentés több sorba tördel. A korábbi 14px telefonon nehezen olvasható volt.

### 3D kártya (Gyakorlás, V13.34)
A gyakorlás önértékelős kártyája: elöl a forrás, hátul a cél és a példamondat, sarokban a „MAGYAR” / „FORRÁS” jelölő, a hátoldalon az „i” gomb, elöl alul a „Koppints vagy húzd el” tipp.
- **Főszöveg a hosszával:** három méret, nem folyékony skála (`fcMainSizeClass` az `engine.js`-ben): alap 42px (mobilon 32px), `is-long` 34 / 26px, `is-very-long` 28 / 22px. Latin írásnál 16 és 30 karakter fölött vált, kanánál 8 és 10 fölött (a kana szóhatár nélkül törne). Kandzsi módban a kandzsi oldal marad 64 / 50px. Több sornál kiegyensúlyozott tördelés (`text-wrap: balance`), szó közepén csak végső esetben tör.
- **Középre zárás, görgetés:** a lap tartalma egy `.fc-body`-ban, auto margóval középen; ha nem fér el, a teteje nem vágódik le, hanem a lap görgethető (mint a tanuló kártya hátoldala). A kártya mobilon `clamp(300px, 40svh, 360px)` magas, asztalon 320px.
- **Sarokelemek:** a tartalom legalább 20px-re marad a sarokjelölőtől, az „i” gomb 44px-es érintési felületétől és az alsó tipptől (felső belső margó elöl 56px, hátul 72px; alsó elöl 50px). Új szín nincs.

### Lecke-zárás (V13.35, V13.124)
Japán módban egy Dekiru-lecke szavai egyszer, vegyes kérdésekkel: jelentés (kana → magyar), magyarból választva, gépelve (magyar → japán), hallás után. Szavanként sorsolva, egyenlő arányban; a toldalék (~さい) és a több alakú szó (なに/なん) nem gépelős és nem hallás.
- **Szabály (V13.124):** csak az a lecke zárható, aminek minden szava megtanult (tanulás alatti vagy új szó nem lehet benne). A zárás mér, nem tanít: a válaszok nem változtatják a szavak egymás utáni találatait, a megtanult állapotot és az ismétlések beosztását; a napi naplóba (pontosság) bekerülnek.
- **Helye:** a Kezdőlap Továbbiak szekciójában (V13.156 előtt a leckekártya alatt), a nehéz szavak sorával azonos sor, a lecke zöldjével („14. lecke zárása”, alatta „Zárható · N szó …” vagy a legutóbbi eredmény). A legelső zárható, még le nem zárt leckét ajánlja; lezárás után eltűnik. A Gyakorlás fülön, ha pontosan egy lecke van kiválasztva, ugyanez a sor a lista fölött, bármelyik leckére („12 / 41 szó megtanult · a záráshoz mind kell”, lezártnál csendes „Lezárva · legjobb 94%”); alattuk mindig ott a „Lecke-zárások” belépő („3 lezárva · 2 zárható most”; V13.154 óta kártya, V13.155 óta a Gyakorlás Modulok nézetében; V13.132 és V13.155 között egy kiválasztott lecke mellett is ott állt). Ugyanez a sor a Statisztika Dekiru-fülén a leckelista fölött. Mindegyik a Lecke-zárások képernyőt nyitja.
- **Lecke-zárások képernyő (V13.124):** a Gyakorlás alképernyője (a navigációban a Gyakorlás marad kiemelve), a Haladás fejlécével: vissza gomb, cím, alatta „1 / 48 lezárva · 2 zárható most”. Egy rövid szabálymondat, majd könyvenként („Dekiru 1”, „Dekiru 2”) egy felületen a leckék, hajszálvékony elválasztókkal, 60px-es sorokban: bal oldalt 28px-es kör a leckeszámmal (lezártnál erdő-köd háttéren zöld pipa, zárhatónál 2px-es zöld keret, különben Felület 2), középen „5. lecke” és az állapot („Lezárva · dec. 1.”, zöld „Zárható · 42 szó”, „Még nem zárható”), jobbra a lezárt lecke legjobb eredménye zölden, a még nem zárható mellett 48px-es vékony mérő és „39 / 41”, végül chevron. Egy lecke részletei: a Napi penzum sávja „Megtanult szavak 39 / 41” (teljesnél zöld szám); ha még nem zárható, „Még nem megtanult · N” számozott lista (szó, jelentés, jobbra „3 / 5 egymás után” vagy „új”, legfeljebb 12, alatta „és még N szó”), egy mondat az 5 egymás utáni találatról és a fordított semleges „Gyakorlás ezekkel · N szó” (a közös indító lap). Ha zárható: egy felületen a „Hallásos kérdések” kapcsoló (módonként mentődik), alatta a kérdésfajták egy mondatban, és a korall „Zárás indítása · N szó” (a képernyő egyetlen korall eleme). Ha már volt zárás: „Eddigi zárások” KPI-sáv (Legjobb, Legutóbb a dátummal, Próbálkozás), „Előzmények” teljesítménysorokban (dátum, szószám, „hallás nélkül”; a 90% fölötti százalék zöld), „Legutóbb nem ült · N” a kérdésfajta pillával. Lezárt leckénél előbb az eredmények, és az újrazárás semleges gomb a végén (Felület 2, 1px szegély), korall nélkül.
- **Közben:** a felső jelvény „14. lecke zárása”, a hibás szavak köre „2. kör · hibásak”. A kérdések a meglévő gyakorló kártyák, a hibás válasz utáni magyarázattal együtt.
- **A végén:** a kör vége képernyő, a „Még nem ül” lista a megtanultak elé kerül, a szó mellett Felület 2 pillában a kérdésfajta (gépelés, hallás, magyarból, jelentés). Fő lépés: „Hibásak még egyszer · N szó” (ugyanazzal a kérdésfajtával). 90%-tól „lezárva”: a leckelistában és a Statisztika Dekiru-fülén is.
- **Hang:** nem vizsga, nincs bukás; „Majdnem kész, a záráshoz 90% kell”, „Ezt a leckét érdemes még gyakorolni, mielőtt újra nekifutsz”. Ha még nem zárható: „A zárás akkor indul, ha a lecke minden szava megtanult. Még 2 szó hiányzik.”

### Leckék és nyelvtan (V13.35, leckék: V13.148)
V13.148: a leckék a NihonCore tananyaga, 1:1-ben átvéve (`course/<id>.json`, 57 lecke: előkészítő, a Dekiru 48 leckéje, 8 kiegészítő), a LexiLearn zöldjével és felületeivel; a korábbi rövid Dekiru-jegyzetek (`grammar_notes.js`) kivezetve. A magyar szövegbe ágyazott japán szó sem törik ketté.
- **Helye:** a Gyakorlás fülön, ha pontosan egy lecke van kiválasztva, a lista fölött két sor: „4. lecke: Vásárlás és idő” (semleges szövegszín, alatta „Nyelvtan és párbeszéd · 8 szerkezet”), alatta a Lecke-zárás (zöld). A leckekártya a Kezdőlapon ide nyit.
- **A lecke lapjai (V13.148):** ugyanaz az olvasó; a csík a lapokat, a számláló a fő lapokat számolja („3 / 14”), a címke a lap fajtája („1. SZERKEZET · SZABÁLY”). Áttekintés: zöld kapszula a lecke számával (előkészítő あ, kiegészítő K1), alatta könyv és lecke, cím 28px 900, bevezető 16px másodlagos, „A LECKE VÉGÉRE” zöld pöttyös lista, „MIRŐL SZÓL EZ A LECKE?”. Párbeszéd: cím 22px 900, jelenet, két 44px-es kapszula („Lejátszás végig” teli zöld, lejátszás közben erdő-köd és „Leállítás”; „Csak japánul” pöttyel, bekapcsolva erdő-köd), soronként harmadlagos nagybetűs beszélő, japán, magyar; a lejátszott sor erdő-köd hátteret kap. Csak japánul a magyar rejtve, a sorra koppintva előjön. Szabály: teli zöld 32px-es szám, minta 24px, név, a képlet erdő-köd sávon zöld betűvel, magyarázat (a `<b>` 800-as), táblázatok vízszintesen görgethető keretben (fejléc Felület 2-n, a japán szó nem törik), „JÓ TUDNI” Felület 2 blokkban. Példák: mint az N3-nál, „GYAKORI HIBA” keretes kártyák (piros ✕ és zöld ✓ kis körben, a hibás mondat másodlagos színnel, alatta a magyarázat), „Figyelj”. Gyors kérdés: harmadlagos minta, kérdés 18px 800, a japán mondat Felület 2 sávon (a hiány aláhúzott üres hely), négy lehetőség a nyelvtan gyakorlás gombjaival, „Nem tudom”; válasz után a visszajelzés (helyesnél zöld háttér, „Így van”; különben „Nézzük meg együtt” / „Ez a helyes válasz”). Amíg nincs válasz, a Következő letiltva (Felület 2, harmadlagos felirat), a nyíl és a húzás sem lapoz; 1–4 billentyűvel is lehet választani. Kifejezések, Szavak (két oszlopos kártyarács, koppintásra felolvasás), Kultúra, Összefoglaló (a szerkezetek kártyái, koppintásra a szabályra ugrik). A romaji a címke sorában jobbra egy 36px-es „Romaji” kapcsolóval (alapból rejtve, bekapcsolva erdő-köd), csak a párbeszéd, a példák, a kifejezések és a szavak lapján. A Tartalom a fő lapokat sorolja (áttekintés 概, párbeszéd 話, szerkezetek számmal, kifejezések 句, szavak 語, kultúra 文, összefoglaló 要). Betöltés alatt és hibánál a lap helyén egy mondat (hibánál „Újra” gomb), a lapozás tiltva. A lecke a legutóbbi lapján nyílik (eszközönként), a befejezett elölről.
- **A lecke körei (V13.149):** az utolsó fő lap az „Ellenőrizd magad” (Tartalom: 試, címke „ELLENŐRZÉS”): cím, egy mondat (60%-tól megvan, napi napló), alatta egy keretes lista. Soronként 40px-es erdő-köd ikon (pipa, fejhallgató, könyv, rétegek), név 16px 800, alatta 13px másodlagos leírás (az olvasásnál a szöveg japán címe, nem törik), a végén chevron vagy az eredmény kapszulája (megvan: zöld háttér pipával, „✓ 80%”; még nincs: Felület 2, „0%”). A sorok: Ellenőrző kör, Hallás utáni kör, Olvasás (ha van olvasmány), Szerkezetek gyakorlása (ha van gyakorolható szerkezet). A leckéknél a Befejezés alatti külön gyakorlás gomb megszűnt, csak az N3-nál maradt. **A kör** a nyelvtani kör keretén (fejléc és menü nélkül, kilépés, csík, „3 / 10”): kártyán a címke („4. LECKE · ELLENŐRZÉS” / „· HALLÁS” / „· OLVASÁS”, „· HIBÁIM ÚJRA”), a kérdés 18px 800, a japán mondat 22px furiganával. Hallásnál a kártya közepén 76px-es zöld lejátszás gomb (a kártya megjelenésekor magától szól), alatta „Nem szól? Mutasd leírva”; válasz után „EZT HALLOTTAD” és a mondat. Olvasásnál a szöveg Felület 2 blokkban („OLVASD EL A SZÖVEGET”, cím, bekezdések 17px, sorköz 2.1) minden kérdés fölött; a második kérdéstől a kérdéshez görget. A lehetőségek a nyelvtan gyakorlás gombjai, alattuk „Nem tudom”; válasz után visszajelzés a kártyán („Így van” zöld; „Nézzük meg együtt” / „Ez a helyes válasz”), felolvasás gomb, a magyarázat vagy „Így olvasod: …”, lent a narancs Tovább (az utolsónál „Eredmény”). 1–4, Enter, Escape. **Az összesítő** a kör-végi kártyákkal: cím („Megvan a lecke”, „Megvan a hallás utáni kör”, „Megvan az olvasás”, „Még egy kör, és megvan”, „Kijavítottad a hibáidat”), „7 / 10 · 70%” sáv, egy mondat, Helyes / Hibás / Idő, „Nem ment · 3” lista (a kérdés másodlagos, alatta a helyes válasz), olvasásnál „A szöveg és a fordítása” (mondatonként japán, alatta magyar). Fő gomb: hibánál „Hibáim újra · N kérdés”, különben a következő kör vagy „Vissza a leckéhez”; alatta csendes gombok (Új kör, a következő kör, Vissza a leckéhez). A Vissza az olvasót az „Ellenőrizd magad” lapon nyitja.
- **Az olvasó** (V13.62, a NihonCore olvasójának mintájára): teljes képernyő a háttér színén. Fent egy 44px-es × (Felület, 1px szegély, 14px lekerekítés), középen 6px-es töltődő csík (`--primary` kitöltés `--surface-2` sávon, scaleX, 380 ms), alatta a cím (13px 800, másodlagos) és a lépésszám („2 / 7”, harmadlagos, tabuláris), jobbra „Tartalom” gomb listaikonnal (nyitva erdő-köd háttér). Középen a címke („NYELVTAN · N3 · 1. TÉMAKÖR”) és egy szerkezet egy felületen (24px lekerekítés): minta 26px 900, név 15px 700 másodlagos, magyarázat 16px 600, 1.65-ös sorközzel, „PÉLDÁK” címke alatt 44px-es kerek felolvasó gombok, japán 18px, magyar 14px, végül a Figyelj blokk. Lépésváltáskor a tartalom 20px-ről úszik be a lapozás irányából (280 ms). Alul a hüvelykujj alatt Vissza (másodlagos, 1/3 szélesség) és Következő (fordított semleges, 2/3; az utolsó lépésen Befejezés, alatta csendes „5. lecke nyelvtana” link); korall nincs. A Tartalom lebegő lista a felső sáv alatt, elsötétítéssel: számozott, 56px-es sorok (a mostani erdő-köd háttérrel és teli zöld számmal), alul az előző és a következő lecke. Billentyű: nyilak, Escape (előbb a Tartalmat zárja); vízszintes húzás a tartalmon. Az utolsó lépésen a húzás és a nyíl nem zár be, arra a Befejezés való.
- **Hang:** tárgyszerű, tegező; a magyar toldalék nem válik el a kötőjelétől (nem törő kötőjel).
- **Nyelvtan képernyő és N3 (V13.134):** japán módban mindig ott a „Nyelvtan” belépő („Elolvasva · N3: 1 / 17 · Leckék: 4 / 57”; V13.154 óta kártya, V13.155 óta a Gyakorlás Modulok nézetének első kártyája). A képernyő a Lecke-zárások fejlécét és sorait használja: fent teljes szélességű kétállású választó (N3, Leckék; módonként mentődik), alatta egy felületen a témakörök vagy csoportonként a leckék (Előkészítő, Dekiru 1, Dekiru 2, Kiegészítő leckék; sorszám vagy あ / K1, cím, „10 szerkezet · minták” vagy „Elolvasva · dec. 1.”, elolvasottnál zöld pipa). Az N3 témakörök (`grammar_n3.js`) a Dekiruban nem szereplő szerkezetek; a minták és a példák furiganát kapnak (ruby másodlagos szövegszínnel), a példamondat csak a szóközöknél törik. Az olvasó címe N3-nál a témakör neve, a címke „NYELVTAN · N3 · 1. TÉMAKÖR”. A Befejezés elolvasottnak jelöl (japán globalStats.grammarRead).
- **Nyelvtan gyakorlás (V13.141):** a szerkezetek saját példamondataiból. A Nyelvtan képernyőn a lista fölött egy felületen a gyakorlópanel: „GYAKORLÁS” címke és „0 / 147 begyakorolva”, két szegmens (Elolvasott · N / Mind; Jelentés / Kiegészítés / Vegyes), egy mondat a módról, és a képernyő egyetlen korall eleme, „Kör indítása · 10 kérdés” (elolvasott egység nélkül letiltva). Az olvasó utolsó lépésén a „Befejezés” fölött fordított semleges „Gyakorold · N kérdés” (elolvasottnak jelöl és az egység minden szerkezetét kérdezi). A lista sorában az elolvasott egységnél „3 / 10 begyakorolva”. A kör a kana kör keretén: kártyán az egység címkéje, a kérdés („Mit jelent a kiemelt rész?” / „Melyik szerkezet illik a helyére?”), a példamondat 22px-en furiganával; jelentésnél a szerkezet a kijelölt sor halvány zöldjén zöld betűvel, kiegészítésnél 3px-es zöld aláhúzású üres hely és alatta a magyar fordítás. A négy lehetőség egymás alatt (58px, balra zárva; a minta 20px furiganával, a név 16px). Válasz után a mondat a helyes szerkezettel kiemelve, a fordítás látszik; helyesnél „Helyes” és 1,4 mp múlva tovább, hibásnál „Helyesen:” a mintával és a névvel, a buktató, a „Megnézem a nyelvtanban” kapszula (az olvasót a kör fölött nyitja, az Escape csak azt zárja) és a rögzített korall Tovább. A vége a kör vége minta: „Begyakorolt ebben a körben”, „Nem ült” (minta, alatta a név). 3 egymás utáni helyes válasz után begyakorolt; a válaszok a japán napi naplóba kerülnek, és a nap tanult nap. V13.147: a több részes szerkezet minden része külön kiemelés (köztük a mondat többi része sima szöveg); kiegészítésnél csak a jellemző rész (partikula) üres hely, az általános végződés (ます, でした) látszik. Kiegészítésnél válasz előtt a kártya címkéje „N3 · Kiegészítés” / „Leckék · Kiegészítés”, válasz után az egység neve.

### Ragozás gyakorló (V13.145)

Japán módban a Gyakorlás alképernyője (`#screen-conj`), a Modulok nézet „Ragozás” kártyájáról (V13.154; korábban a Nyelvtan sora alatti semleges sor). A Haladás fejléce (vissza, cím, alatta „12 ige · 4 melléknév”), Profil-szakaszok. **Alakok:** 58px-es kijelölhető sorok egy oszlopban (asztalon kettőben): bal oldalt 26px-es kör (kijelölve teli zöld, sötét pipával; a sor a kijelölt sor halvány zöldjén), középen a név és a példák kanával, jobbra harmadlagos „9. lecke”; az utolsó nem kapcsolható ki. **Szavak:** Tanult / Dekiru / Mind szegmens, alatta egy mondat. **Válaszadás:** Gépelés / Választós. **Haladás alakonként:** teljesítménysorok csoportonként, felette a begyakorolt alakok száma. Alul ragadós korall „Kör indítása · 10 kérdés”. **A kör** a kana kör keretén: kártyán a szófaj címkéje, a szótári alak 44px-en (kandzsi, alatta 17px-en a kana), a jelentés, „→ て-alak” zölden; gépelésnél 58px-es mező és fordított semleges Ellenőrzés, alatta az élő kana-előnézet zölden; választósnál négy kanás lehetőség egymás alatt (58px, 22px). Helyesnél „Helyes” a helyes alakkal (és kandzsival), 1 mp múlva tovább; hibásnál „Helyesen:”, felolvasás, a szabály egy mondatban és a rögzített korall Tovább. A vége a kör vége minta, a „Nem ült” sorban a szó → a helyes alak, a kért alak pillája és a szabály.

**V13.150 (a NihonCore Ragozójából):** a Szavak szegmense négyes (Tanult / Alapigék / Dekiru / Mind); Alapigéknél a mondat alatt a témák az alakcsoportok soraival (kör és pipa, név, alatta három példaige kanával / kandzsival, jobbra „58 ige”), az utolsó nem kapcsolható ki. A Válaszadás hármas (Gépelés / Választós / Építés). Új alakcsoport a sor végén: Műveltető-szenvedő, „47. lecke”. **A kör:** az alapigéknél a címke „IGE · N5”. A kártya alatt a „Súgó” (izzó ikon) és a „Nem tudom” egy sorban, ugyanolyan kapszulák; a súgó a kártyán halvány zöld kapszulában („TŐ かえり”, második koppintásra mellette „TOLDALÉK ます”), utána a gomb letiltva. **Építés:** a kártya alatt „1. Tő · melyik sor?” (ru-igénél „· ru-ige: a る elmarad”), öt egyforma gomb egy sorban (fent 11px-es harmadlagos „a-sor”, alatta a tő 19px-en; ha a tő három jelnél hosszabb, 3 + 2 rácsban; ru-igénél egy széles gomb), „2. Toldalék”, a toldalékok 56px-es gombjai tördelve; kijelölve zöld keret a kijelölt sor halvány zöldjén. Alul szaggatott keretben az összerakott alak („かえり + ます”, a hiányzó rész „…”) és a fordított semleges Ellenőrzés (amíg nincs tő és toldalék, letiltva). Válasz után a helyes tő és toldalék zöld, a hibás választás piros, a többi halvány. **Hibánál** a „Helyesen:” sorban a javított jel zöld háttérrel; gépelésnél alatta „TE” és a beírt alak, a hibás jel pirosan áthúzva; a felismert hiba egy mondatban vastag címmel („Ál-ru-ige.”, „Rossz sor.”, „Hiányzó kis っ.”), a szabály, az alapigéknél a példamondat Felület 2 blokkban (japán 17px, alatta a magyar) és a megjegyzés másodlagos színnel. **A vége:** a KPI-k alatt „Alakonként” teljesítménysorokkal (az alak rövid neve, alatta „1 / 2 helyes”), ha a körben több alak volt.

**V13.151 (a NihonCore Melléknév moduljából):** a Szavak szegmense: Tanult / Alapszavak / Dekiru / Mind. Alapszavaknál a mondat alatt két kis címke (13px, 800, másodlagos): „Igék” a hét igei témával, „Melléknevek” a két melléknév-témával (jobbra „109 melléknév”). Ha a Melléknevek témái be vannak kapcsolva, de nincs melléknév-csoport, alatta egy mondat a csoportokról. Két új alakcsoport a 8. leckénél: „Melléknév, udvarias” és „i vagy na?”; a régi „Melléknév, egyszerű”. **A típuskérdés:** a címke „MELLÉKNÉV · N5” (a típus nélkül), a célsor „→ i- vagy na-melléknév?”, alul két egymás melletti gomb (84px magas): felül a típus 19px-en, alatta halványan a szabálya („～い, maga ragozódik” / „főnév előtt ～な, utána です”); válasz után a helyes zöld, a rossz piros. A típuskérdés minden válaszadásnál ez a két gomb (1 és 2 billentyű). **Építés:** a tő sorában a magyarázat („i-melléknév: az い elmarad”, „na-melléknév: a szó nem változik”), egy széles tő; az いい-nél „melyik tő?” és két gomb („い-tő”, „よ-tő”). **Visszajelzés:** elfogadott változatnál a Helyes sor alatt halvány „A te alakod is jó: しずかじゃありません” (ilyenkor a következő kérdés két másodperc múlva jön); a helyes alak és a kandzsis alakja egyben tördelődik (nem törik szó közben).

### Számlálók (V13.152)
Japán módban a Gyakorlás alképernyője (`#screen-counter`), a Modulok nézet „Számlálók” kártyájáról (V13.154: 数, „SZÁMOLÁS”; gyakorlás után „5 olvasat begyakorolva · 12 számlálószó”). A fejléc a Ragozásé: vissza a Modulok nézetbe, cím, alatta „9 számláló · 86 tárgy”. **Számlálók:** egy mondat (a lapos tárgyaké 枚, a hosszúké 本, az embereké 人), alatta a kategóriák kis címkéi (13px, 800, másodlagos: Élőlények, Tárgyak, Általános, Italok és adagok, Helyek és események) és a Ragozás csoport-sorai: kör és pipa, „本 hon”, alatta mit számol, jobbra „10 tárgy”; az utolsó nem kapcsolható ki. **Válaszadás:** hármas szegmens (Választós / Két lépés / Gépelés), alatta egy mondat. **Olvasatok:** a kiválasztott számlálók nyitható sorai (56px, a kandzsi 24px-en, „hon · hosszú, vékony tárgyak”, jobbra nyíl, nyitva lefelé fordul); belül a leírás, az 1–10 két oszlopban (1–5 és 6–10, a szám 12px harmadlagos, az olvasat 16px; a rendhagyó sor a kijelölt sor halvány zöldje zöld olvasattal), alatta a tárgyak tördelve („鉛筆 ceruza”). **Haladás számlálónként:** teljesítménysorok („本 hon”, alatta „10 válasz”). Alul a korall „Kör indítása · 10 kérdés”. **A kör** (`#screen-counter-quiz`, fejléc és alsó menü nélkül) a Ragozás körének kerete: a kártyán „SZÁMLÁLÓ · N5”, a szám 44px-en 900-as zölddel a tárgy japán neve előtt („3 鉛筆”), alatta „3 ceruza” és a célsor („→ hogyan mondod?”). Választós: négy 58px-es kana-gomb (1–4 billentyű). Két lépés: „1. Számláló” és a számlálók gombjai öt oszlopban (kandzsi 20px, alatta a romaji), legalább négy; „2. Olvasat” és a gépelő (az Ellenőrzés a számláló kiválasztásáig letiltva). Gépelés: a gépelő élő kana-előnézettel, a „Súgó” a kártyán halvány zöld kapszulában mutatja a számlálót („SZÁMLÁLÓ 本 hosszú, vékony tárgyak”). **Visszajelzés:** a „Helyesen:” sorban az olvasat és mellette halványan írva (3本); hibánál gépelésnél „TE” és a beírt alak a hibás jelek áthúzásával, a felismert hiba egy mondatban vastag címmel („Hangváltozás.”, „Másik számláló.”, „Rossz számláló.”), alatta a szabály (ha más, mint a felismert hiba), és a számláló leírása másodlagos színnel; a japán részek nem törnek szó közben. A további számlálóval adott helyes válasznál halvány sor: „A つ is jó. A toll számlálója főleg 本: さんぼん” (a következő kérdés két másodperc múlva). **A vége:** a Ragozás összesítője, a KPI-k alatt „Számlálónként” teljesítménysorokkal, a „Nem ült” sorai: „鉛筆 1 → いっぽん” címkével (ceruza · 1本) és alatta a szabály.

### Dátum és idő (V13.153)
Japán módban a Gyakorlás alképernyője (`#screen-datetime`), a Modulok nézet „Dátum és idő” kártyájáról (V13.154: 時, „NAPTÁR ÉS ÓRA”; gyakorlás után „5 kifejezés begyakorolva · 289 kifejezés”). A fejléc a Számlálóké: vissza a Modulok nézetbe, cím, alatta „4 kategória · 74 kifejezés”. **Kategóriák:** egy mondat a rendhagyó olvasatokról (4月 しがつ, 1日 ついたち, 4時 よじ, 1分 いっぷん), alatta a tíz kategória a Ragozás csoport-soraival: kör és pipa, a név, alatta a NihonCore rövid jelzése („1日–31日 (1–10 + 14/20/24 rendhagyó)”), jobbra „31 elem”; az utolsó nem kapcsolható ki. **Válaszadás:** hármas szegmens (Választós / Építés / Gépelés), alatta egy mondat. **Olvasatok:** a kiválasztott kategóriák nyitható sorai a Számlálók mintájára („Hónapok · 1月–12月”); belül a kifejezések sorai a felület második szintjén: balra a kandzsi (16px, legalább 4,6em széles), jobbra az olvasat (15px, 700; a második helyes olvasat „ · ” után) és alatta a jelentés (12px, harmadlagos); a rendhagyó sor a kijelölt sor halvány zöldje zöld olvasattal. **Haladás kategóriánként:** teljesítménysorok („Hónapok”, alatta „10 válasz”). Alul a korall „Kör indítása · 10 kérdés”. **A kör** (`#screen-datetime-quiz`, fejléc és alsó menü nélkül) a Számlálók körének kerete: a kártyán „DÁTUM ÉS IDŐ · HÓNAPOK”, a kifejezés 44px-en (öt jeltől 34px-en: 一時間半後), alatta a jelentés és a célsor („→ hogyan mondod?”, „→ rakd össze az olvasatot”, „→ írd be az olvasatot”). Választós: négy 58px-es kana-gomb (1–4 billentyű). Építés: a Ragozás építője, „1. Szám” öt gombbal (három jelnél hosszabb számrésznél három oszlopban, öt jeltől 16px-es kanával: にじゅういっ), „2. Egység” négy gombbal egy sorban (がつ, にち, じ, ふん, ぷん, ようび; a perceknél mindig ott a ふん és a ぷん), alatta a szaggatott előnézet („し + がつ”) és az Ellenőrzés; válasz után a helyes részek zöldek, a rossz választás piros. Gépelés: a gépelő élő kana-előnézettel, a „Súgó” két lépésben halvány zöld kapszulákban („OLVASAT rendhagyó”, „ELEJE じゅ…”). **Visszajelzés:** a „Helyesen:” sorban az olvasat és mellette halványan a kifejezés (しがつ 4月); hibánál gépelésnél „TE” és a beírt alak a hibás jelek áthúzásával, a felismert hiba egy mondatban vastag címmel („Rendhagyó olvasat.”, „Másik hónap.”, „Másik kategória.”, „Hiányzó kis っ.”), alatta a szabály, ha más; a japán részek nem törnek szó közben. A második helyes olvasatnál halvány sor: „A しちじかん is jó.” (a következő kérdés két másodperc múlva). **A vége:** a Számlálók összesítője, a KPI-k alatt „Kategóriánként” teljesítménysorokkal, a „Nem ült” sorai: „4月 → しがつ” címkével (április) és alatta a szabály.

### Mondat-Mester (V13.157)
Japán módban a Gyakorlás alképernyője (`#screen-sentence`), a Modulok nézet „Mondat-Mester” kártyájáról (句 türkiz csempén, „MONDATÉPÍTÉS”, a Nyelvtan után; gyakorlás előtt „JLPT N5–N3 · 627 mondat”, utána „3 mondat begyakorolva · 627 mondat”). A türkiz a modulok hatodik csempeszíne (világosban #0d6570 a #d9f0f2-n, sötétben #6fd3e0 halvány türkizen), hogy a Nyelvtan zöldjétől és a Számlálók kékjétől is elváljon. A fejléc a Számlálóké: vissza a Modulok nézetbe, cím, alatta „219 megfelelő mondat · 627 összesen”. Az első megnyitáskor „Mondatok betöltése”, hibánál egy mondat és a csendes „Újra” gomb (magától nem próbálkozik újra). **Szint:** hármas szegmens (N5 / N4 / N3), alatta „Alapok: 224 mondat.” (Középhaladó, Komplex). **Mód:** kettős szegmens (Partikula-kitöltő / Mondat-puzzle), alatta a mód egy-két mondatban. **Fókusz:** a három sor kis címkéje (Funkció, Idő, Stílus) alatt chipek a mondatok számával („Tagadó 21”); soronként az utolsó nem kapcsolható ki (toast). **Segítség:** két chip (Romaji, Magyar szójelentés). **Kör hossza:** négyes szegmens (3 / 5 / 10 / 20), alatta egy mondat. **Haladás:** „1 mondat begyakorolt …” és módonként teljesítménysor. Alul a ragadós korall „Kör indítása · 5 mondat” (megfelelő mondat nélkül letiltva). **A kör** (`#screen-sentence-quiz`, fejléc és alsó menü nélkül) a Számlálók körének kerete: a kártyán „N5 · ÁLLÍTÓ · JELEN / JÖVŐ” (a puzzle-ben a stílus is), a magyar mondat (18px, 800), alatta a japán mondat szavai egymás mellett tördelve: a szó 22px-en, alatta a romaji (11px, harmadlagos) és a jelentés (11px, másodlagos, legfeljebb 8em széles). **Partikula-kitöltő:** a partikula helye 52px-es szaggatott keretes gomb a felület második szintjén („？”); a kijelölt hely zöld keretes, a haladás halvány zöldjén, 3px-es halvány zöld gyűrűvel; a kitöltött hely teli keretes, a partikula a haladás zöldjével, alatta a romaji. A tálca a Ragozás építőjének gombjai (kana 20px, alatta a romaji): telefonon 4, 480px-től 8 oszlopban; egérrel húzhatók. **Mondat-puzzle:** „A mondat” címke alatt a válasz szaggatott keretben (üresen „Koppints a szavakra a helyes sorrendben.”), alatta „Szavak” és a még fel nem használt szavak tördelve (szó, romaji, jelentés). Alul a fix korall „Ellenőrzés” (amíg nincs kész, letiltva), utána a „Tovább”; a „Nem tudom” a kártya alatt. **Visszajelzés:** a „Helyes” vagy „Helyesen:” sor a felolvasás gombjával, alatta a teljes mondat Felület 2 blokkban (a partikulák halvány zöld kiemeléssel, alatta a romaji, a partikulák romajija vastagon). Hibás partikulánál helyenként egy blokk vékony elválasztóval: „1. partikula: te が, helyesen は” (a te partikulád pirosan áthúzva, a helyes a siker halvány hátterén zölden), alatta kis nagybetűs címkékkel (12px, 800, harmadlagos) a Miért nem jó?, Mi a helyes?, Miért itt? és Plusz sor (14px, másodlagos; a japán részek vastagon). A helyek a válasz után zöldek vagy pirosak. Puzzle-hibánál a hiba vastag címe és magyarázata („Az ige nincs a mondat végén. …”), alatta halványan a tipp; jó, de felcserélt sorrendnél halvány sor: „Az eredeti sorrend: … A „szó + partikula” párok sorrendje itt szabad.” **A vége:** a Számlálók összesítője („Mondat-Mester · Partikula-kitöltő · 5 mondat”), a „Begyakorolt ebben a körben” és a „Nem ült” sorai: a japán mondat és alatta a magyar.

### Hallás & Kiejtés (V13.158)
Japán módban a Gyakorlás alképernyője (`#screen-listening`), a Modulok nézet „Hallás & Kiejtés” kártyájáról (聴 rózsaszín csempén, „HALLÁS”, a Dátum és idő után; gyakorlás előtt „134 hanganyag · 1065 mondat”, utána „5 kártya begyakorolva · 134 hanganyag”). A rózsaszín a modulok hetedik csempeszíne (világosban #a3245e a #fbe3ee-n, sötétben #f49cc4 halvány rózsaszínen), hogy a Ragozás korallától és a Dátum és idő lilájától is elváljon. A fejléc a Számlálóké: vissza a Modulok nézetbe, cím, alatta „134 hanganyag · 1065 mondat”. **Mód:** hármas szegmens (Felismerés / Diktálás / Mondatok), alatta a mód egy-két mondatban. **Lejátszási tempó:** hármas szegmens (Kezdő / Haladó / Profi), alatta „Kezdő: lassú audio (0,75×). …” és egy mondat a Google felolvasóról; Mondatok módban szegmens helyett egy mondat (mindig 1,0×, a Lassan 0,75×, a mondatok szintenként). A Mondatok mód első kiválasztásakor a gomb „Mondatok betöltése” (letiltva), hibánál egy mondat és a csendes „Újra” (magától nem próbálkozik újra). **Kör hossza:** négyes szegmens (5 / 8 / 15 / 30). **Adaptív gyakorlás:** a Profil kapcsolós sora, alatta egy mondat. **Haladás:** „5 válasz, 0% helyes. Leghosszabb sorozat: 0. …”, módonként teljesítménysor, alatta „Hibák hangcsapdánként” és a három hangcsapda kerek chipje a felület második szintjén, a szám vastagon. Alul a ragadós korall „Kör indítása · 8 kártya” (Mondatok módban „8 mondat”). **A kör** (`#screen-listening-quiz`, fejléc és alsó menü nélkül) a Számlálók körének kerete: a kártyán „FELISMERÉS · MINIMÁLIS PÁR” (mondatnál „MONDATOK · N4 · 〜たら”, alatta „MAGYARUL” és a magyar mondat 18px-en, 800). Középen a 104px-es kerek Lejátszás gomb a fő zölddel (lejátszó jel és „Lejátszás”, 13px, 800), az első lejátszásig halványan pulzáló gyűrűvel (csökkentett mozgásnál nélküle), mellette a 44px-es „Lassan 0,6×” kapszula; alatta „2× lejátszva” (13px, harmadlagos) és a feladat („Mit hallottál?”, „Írd le romajival, amit hallottál”, 16px, 800, másodlagos). Ha a hang nem érhető el, a gombok letiltva, és egy Felület 2 blokk kiírja a szöveget („A hang most nem érhető el. A szöveg: ビール”). **Felismerés:** négy válaszgomb két oszlopban (96px magas, a kana 26px-en, alatta a jelentés), 1–4 billentyű; a minimális pár mindkét tagja köztük. **Diktálás és Mondatok:** a Ragozás beviteli sora (20px) és Ellenőrzés gombja, alatta élőben a kana. **Visszajelzés:** a „Helyes” vagy „Helyesen:” sor a felolvasás gombjával (hosszú mondatnál a japán is törhet), alatta a romaji vastagon és a jelentés; hibánál a hangcsapda vastag címe és magyarázata („Hosszú magánhangzó. Nem hallottad meg a hosszú magánhangzót. …”, a helyes zölden, a beírt pirosan). Diktálásnál a mora-bontás: „Mora-bontás: fent a beírt, lent a helyes”, oszloponként két 34px-es cella (egyező a felület második szintjén, eltérő a hiba halvány hátterén pirosan, hiányzó a siker halvány hátterén zölden, üres helyén halvány pont). **A vége:** a Számlálók összesítője („Hallás & Kiejtés · Diktálás · 8 kártya · 2 p”), négy mutató (Helyes, Pont, Legjobb sorozat, Lejátszás; telefonon 2×2, 480px-től egy sorban), Kategóriánként (mondatoknál Szintenként), a „Begyakorolt ebben a körben” és a „Nem ült” sorai: a kana, mellette „tooka · nem とか”, alatta a jelentés és a hangcsapda.


### Nyelvtani minták (V13.159)
Japán módban a Gyakorlás alképernyője (`#screen-patterns`), a Modulok nézet „Nyelvtani minták” kártyájáról (型 olíva csempén, „MINTÁZATOK”, a Nyelvtan után; gyakorlás előtt „JLPT N5–N3 · 283 minta”, utána „4 minta begyakorolva · 283 minta”). Az olíva a modulok nyolcadik csempeszíne (világosban #566300 a #eef1d6-on, sötétben #cdd97a halvány olívazöldön), hogy a Nyelvtan zöldjétől és a Mondat-Mester türkizétől is elváljon. A fejléc a többi modulé: vissza a Modulok nézetbe, cím, alatta „**283** / 283 minta · **1065** / 1065 példamondat” (a kiválasztott szintekkel és kategóriákkal számolva). **Szint:** N5, N4, N3 chipek a mintaszámmal (legalább egy marad). **Kategóriák:** a cím mellett a csendes „Egyik sem” / „Mind” gomb, alatta a 32 kategória chipje a mintaszámmal (a címben a rövid jelzés, például „ha …, akkor”); a kiválasztott szinteken üres kategória nem látszik. **Mód:** hármas szegmens (Felismerés / Kiegészítés / Fordítás), alatta egy mondat. **Segítség:** Romaji és Magyar fordítás chip. **Kör hossza:** négyes szegmens (5 / 8 / 15 / 30). **Ütemezés:** két Profil-kapcsoló (Ismétlés-ütemezés, Adaptív gyakorlás), alattuk egy-egy mondat. **Haladás:** módonként teljesítménysor, „Gyenge minták” kerek chipekkel, és lenyitható „Ismétlés-ütemezés · N elem” tábla a dobozokkal és a csendes „Ütemezés törlése” gombbal (megerősítéssel). Az első megnyitáskor a gomb „Minták betöltése” (letiltva), hibánál egy mondat és a csendes „Újra”. Alul a ragadós korall „Kör indítása · 8 kártya”, üres kiválasztásnál „Nincs kiválasztott minta” (letiltva). **A kör** (`#screen-patterns-quiz`, fejléc és alsó menü nélkül) a Számlálók körének kerete; a kártyán „FELISMERÉS · JLPT N4”, a többi módban „KIEGÉSZÍTÉS · FELTÉTEL · JLPT N4 · 〜たら” (a minta neve nem törik). **Felismerés:** a japán mondat 24px-en, 1,9-es sortávval, furiganával (az olvasat középre zárva, hogy ne húzza szét a kandzsit), a minta helye a haladás halvány zöldjén, zöld 800-as betűvel; alatta a romaji (14px, harmadlagos), a feladat („Mit fejez ki a kiemelt rész?”), és négy lehetőség egy oszlopban (720px-től kettőben): a minta 20px-en, alatta az összefoglaló 14px-en (a Magyar fordítás kikapcsolásával rejtve); 1–4 billentyű. **Kiegészítés:** a hiány 3em széles, 3px-es zöld aláhúzás, alatta a magyar mondat (16px, 700, másodlagos), a feladat („Mi áll a hiány helyén?”), a Ragozás beviteli sora (20px) és Ellenőrzés gombja, alatta élőben a kana. **Fordítás:** „FORDÍTSD LE JAPÁNRA” és a magyar mondat, alatta „A mondat” szaggatott keretű válaszmező és a „Tálca 2 csapda is van benne” tálca a Mondat-Mester elemeivel (19px-es japán); alul a ragadós korall Ellenőrzés. **Súgó:** a csendes „Súgó” (villanykörte) és „Nem tudom” gomb a kártya alatt; a súgó sorai a kártyán, balra zárva, a haladás halvány zöldjén („KATEGÓRIA Feltétel: …”, aztán „SZERKEZET” vagy „Első jel っ…”); két lépés után letiltva. **Visszajelzés:** a „Helyes” vagy „Helyesen:” sor a felolvasás gombjával és a pontokkal („+12 pont”, 13px, harmadlagos); a hiba vastag címe és szövege, a helyes zölden, a választott pirosan („Rokon mintázattal kevered. A **なら** hasonló, de itt a **ければ** kell. …”); elírásnál a kana-eltérés a Hallás mora-bontásának celláival („Eltérés: fent a beírt, lent a helyes”); fordításnál „A te mondatod” és „Helyesen” sorok (17px). Alattuk a minta (18px, 800) és az összefoglalója; hibánál a Mondat-Mester „miért” listája (Szerkezet, Magyarázat). Végül a teljes mondat Felület 2 blokkban (19px japán, romaji, magyar). **A vége:** a Számlálók összesítője, négy mutató (Helyes, Pont, Legjobb sorozat, Súgó), a lenyitható „Mintánként · N” tábla nyíllal (legfeljebb öt sornál nyitva), a „Begyakorolt ebben a körben” és a „Nem ült” sorai (a minta, alatta „Feltétel · 2× · Rokon mintázattal kevered”), alul a korall „Hibásak újra · 2 minta” (ugyanabban a módban, más példamondattal).
### Szabad fordítás (V13.160)
Japán módban a Gyakorlás alképernyője (`#screen-production`), a Modulok nézet „Szabad fordítás” kártyájáról (作 palaszürke csempén, „MAGYARRÓL JAPÁNRA”, a Dátum és idő után, a Hallás & Kiejtés előtt; gyakorlás előtt „JLPT N5–N3 · 1692 mondat”, utána „6 fordítás · 83% helyes”). A palaszürke a modulok kilencedik csempeszíne (világosban #34495f a #e4e9f0-n, sötétben #b9c9de halvány kékesszürkén): tintakék, hogy a Számlálók kékjétől és a Nyelvtan zöldjétől is elváljon. A fejléc a többi modulé: vissza a Modulok nézetbe, cím, alatta „**551** / 1692 mondat” (a kiválasztott szintekkel és forrásokkal számolva). Alatta egy bekezdés (másodlagos): mi a mód, és hogy a visszajelzés szavanként mutatja az eltérést. **Szint:** N5, N4, N3 chipek a mondatszámmal (több is választható, legalább egy marad; alapból N5), alattuk egy mondat a szintekről. **Forrás:** „Nyelvtani minták” és „Mondat-Mester” chip a mondatszámmal (legalább egy marad), alattuk egy mondat. **Segítség:** Romaji chip, alatta a szabályok egy mondatban (vessző és pont nem számít, a katakana a hiraganának számít, a partikula kiejtés szerint is írható). **Kör hossza:** négyes szegmens (3 / 6 / 10 / 20). **Haladás:** egy bekezdés („6 fordítás, 83% helyes (Tökéletes, Majdnem és elfogadva). Leghosszabb sorozat: 1. 2 válaszodat jelölted helyesnek.”), alatta ítéletenként teljesítménysor (a cím, alatta a pontja, jobbra a darabszám). Az első megnyitáskor a gomb „Mondatok betöltése” (letiltva), hibánál egy mondat és a csendes „Újra”. Alul a ragadós korall „Kör indítása · 6 mondat”. **A kör** (`#screen-production-quiz`, fejléc és alsó menü nélkül) a Számlálók körének kerete; a kártyán „SZABAD FORDÍTÁS · JLPT N4 · 〜と思う” (a Mondat-Mester mondatainál minta nélkül), alatta „Fordítsd le japánra” (13px, 800, másodlagos) és a magyar mondat (22px, 800, legfeljebb 32 jel széles sorokban). A kártya alatt a csendes „Nem tudom”, aztán „**A fordításod** kanával vagy romajival” címke és a háromsoros szövegmező (20px, 700, balra zárva, legalább 104px magas, függőlegesen nyújtható; mintaszöveg „pl. あめがふったら、うちにいます。”); romajinál alatta élőben a kana (19px, a haladás zöldjével). Alul a ragadós korall „Ellenőrzés”, 3 jel alatt letiltva. **Visszajelzés** a kártyán, balra zárva: az ítélet címe 18px-en, 900-as vastagsággal (Tökéletes és Majdnem a siker zöldjével, Közel jó és Még gyakorold borostyánnal, Nézzük meg együtt a hiba pirosával, „Nem baj, nézd meg a megoldást” és „Elfogadva” semlegesen, illetve zölden), mellette „+12 pont” (13px, harmadlagos), jobbra a felolvasás kerek gombja; alatta a mondat (14,5px, másodlagos). Utána „A TIÉD SZAVANKÉNT” (12px, 800, nagybetűs) és a válasz szó-chipjei (18px, 700, 10px lekerekítés): a helyén a siker halvány zöldjén, máshol a mondatban borostyánon, nem illik a hiba halvány pirosán; az elírás Felület 2 chipen 1px kerettel, benne a jelenkénti eltérés (a fölösleges jel pirosan áthúzva, a hiányzó a siker halvány zöldjén) és „→ **います**” (15px, a helyes szó 900-as). „HIÁNYZIK” alatt a hiányzó szavak szaggatott keretű chipjei. Alattuk a jelmagyarázat csak a látható állapotokkal (10px-es négyzet és a név: A helyén, Máshol a mondatban, Elírás, Nem illik; 12,5px, harmadlagos). Aztán a mintamondat Felület 2 blokkban, 12px lekerekítéssel: „HELYES MONDAT”, a kana (19px, 700, 1,6-os sortáv), a romaji (13px, a Romaji chip kikapcsolásával rejtve), a magyar (14px, 700). A Nyelvtani minták mondatainál alatta a minta neve és összefoglalója (a Nyelvtani minták sora). Ha a válasz nem Tökéletes és nem Majdnem, a csendes „Az én válaszom is helyes” gomb pipával; megnyomva a cím „Elfogadva”, a mondat „Helyesnek jelölted. Vesd össze a mintamondattal, hátha tanulsz belőle egy másik megoldást.”, a szövegmező kerete zöldre vált. Ellenőrzés után a szövegmező a Felület 2-n zárolva marad (helyesnél zöld, hibásnál piros kerettel és betűvel), az élő kana eltűnik, a „Nem tudom” letiltva, alul a korall „Tovább” (az utolsónál „Eredmények”). **A vége:** a Számlálók összesítője, négy mutató (Helyes, Pont, Legjobb sorozat, Elfogadva), „Eredmények” ítéletenként (Tökéletes, Majdnem, Elfogadva, Közel jó, Még gyakorold, Nézzük meg együtt; „1 / 6” és százalék), a „Gyakorold még · N” sorai (a kana mondat, mellette „JLPT N4 · Nem tudom” vagy az ítélet, alatta a magyar), alul a korall „Hibásak újra · 3 mondat”, a csendes „Új kör” és „Vissza” (hibátlan körnél a cím „Hibátlan kör”, a fő gomb „Új kör”).

### Alap igék (V13.161)
Japán módban a Gyakorlás alképernyője (`#screen-masu`), a Modulok nézet „Alap igék” kártyájáról (動 barna csempén, „MASU-ALAK”, a Mondat-Mester után, a Ragozás előtt; gyakorlás előtt „JLPT N5 · 8 ige”, utána „6 válasz · 50% helyes”). A barna a modulok tizedik csempeszíne (világosban #7b4a24 a #f3e7dc-n, sötétben #e2b48c halvány homokszínen): meleg földszín, hogy a Ragozás korálljától és a Lecke-zárások borostyánjától is elváljon; a modulban ez jelöli a toldalékot. A fejléc a többi modulé: vissza a Modulok nézetbe, cím, alatta „**8** / 8 ige **64** / 64 alak”. **Magyarázat:** a NihonCore szövege (a kiemelések vastagon és dőlten), alatta a japán mondat harmadlagosan. **Próbáld ki:** egy mondat, alatta Felület 2 blokkban, 18px lekerekítéssel az eredmény: „AZ IGE MOST” (12px, 800, nagybetűs, harmadlagos) és jobbra a felolvasás kerek gombja (felület háttérrel), az alak nagyban (40px, keskeny kijelzőn a szélességgel arányosan legalább 28px, 700, kiegyensúlyozott tördeléssel; a tő az alapszínnel, a toldalék barnával, a か korallal), alatta a romaji (16px, 800, másodlagos, a toldalék és a か ugyanígy), aztán „PÉLDAMONDAT”, a mondat (20px, keskenyen legalább 16px, az alak barnán, 800) és a magyar fordítása ugyanabban az időben, polaritásban és formában (14px, másodlagos; „Nem ettél finom sushit?”). A 行きます mondata múltban 昨日-vel kezdődik a 明日 helyett, magyarul „Tegnap”. Az eredmény élő régió, és a kapcsolók fölött áll, hogy telefonon is látsszon, miközben a kapcsolókat nyomod. Alatta „Idő” (Most, Régen) és „Polaritás” (Állítás, Tagadás) kétállású szegmens (széles kijelzőn egymás mellett), a „Kérdő alak” kapcsoló, és „Ige”: kategóriánként (12px, 800, nagybetűs címke) chipek a szótári masu-alakkal és halványan a jelentéssel; egy választható. Egy választás csak a bemutatót rajzolja újra, a fókusz a gombon marad. **Gyakorlás:** kétállású szegmens (Összerakó, Gyorskör), alatta egy mondat a módról. Összerakónál **Kategóriák** (chip a bekapcsolt igék számával, „2 / 2”; megnyomva az igéi mind ki- vagy bekapcsolnak), **Igék** (chip, a szótári alak és a jelentés), **Alakok** (Idő, Polaritás, Forma kis címkével, mindegyik alatt két chip; „Lehetséges alakok: **64** / 64.”; az utolsó bekapcsolt nem kapcsolható ki, ilyenkor egy toast szól), **Kör hossza** (négyes szegmens: 1 / 5 / 10 / 16). Gyorskörnél **Időkorlát** (5 mp, 10 mp, Nincs) és egy mondat a 10 kártyáról és a gyorsasági pontról. **Haladás:** egy bekezdés („Összerakó: 3 feladat, 67% helyes. Gyorskör: 3 kártya, 33% helyes, legjobb pontszám 10. Az Összerakó hibái: ige 1, idő 1, forma 1.”), alatta igénként teljesítménysor (a szótári alak, alatta a jelentés és a válaszok száma, jobbra a százalék). Alul a ragadós korall „Kör indítása · 5 feladat”, illetve „Gyorskör indítása · 10 kártya”. **Az Összerakó köre** (`#screen-masu-quiz`, fejléc és alsó menü nélkül) a Számlálók körének kerete; a kártyán „ÖSSZERAKÓ · FOGYASZTÁS”, a magyar mondat (22px, 800, legfeljebb 32 jel széles sorokban) és a jelzése (13px, 700, harmadlagos: „fogyasztás · múlt · tagadó · kérdő”). Alatta „1. Melyik ige?” (a bekapcsolt igék kategóriánként, három oszlopban: a szótári alak 18px-en, alatta a jelentés 12px-en; 60px magas, 14px lekerekítésű gombok), „2. Idő és polaritás” (2 × 2-es rács: oszlop Most, Régen; sor Állítás, Tagadás; a cellában a toldalék és a romajija), a „3. Kérdő alak (か)” kapcsoló, és szaggatott keretben „Az alak” és az összerakott alak (22px, 800) a romajival. A kijelölt gomb a haladás zöld keretével és halvány zöld hátterével. Alul a ragadós korall „Ellenőrzés”, amíg nincs ige és cella, letiltva. **Visszajelzés** a kártyán, balra zárva: „Tökéletes” a siker zöldjével, illetve „Volt hiba, itt vannak a részletek”, mellette „+10 pont”, jobbra a felolvasás; alatta mezőnként egy sor (Ige, Idő, Polaritás, Forma): 22px-es kör pipával a siker halvány zöldjén vagy x-szel a hiba halvány pirosán, a mező neve 800-as vastagsággal, és a jó érték, illetve „te: ~~Imasu~~, helyes: **Arimasu**” (a tiéd pirosan áthúzva, a helyes zölden); végül Felület 2 blokkban „Helyes alak” és az alak (20px, 800) a romajival. A gombok lezárva: a helyes ige és cella a siker zöldjén, a hibás választás a hiba pirosán, a többi halványan; a kapcsoló címkéje zöld vagy piros. Alul a korall „Tovább” (az utolsónál „Eredmények”). **A Gyorskör**: felül „Pont 0” és „Sorozat 0” (18px, 900, táblázatos számok), a kártyán „GYORSKÖR · LÉTEZÉS”, az ige szótári alakja (44px, 700), alatta „arimasu · élettelen”, a jelzés barna kapszulában („Múlt + Tagadó”, 15px, 900), és időkorlátnál egy 6px-es sáv, ami a korlát alatt egyenletesen kiürül (barnán, a hőtérkép-alapon); válaszkor megáll. Alatta a négy alak (telefonon egymás alatt, 440px fölött két oszlopban; 22px, 700, alatta a romaji): a helyes a siker zöldjén, a választott rossz a hiba pirosán, a többi halványan. Az üzenet „Helyes válasz +15 pont”, „Helytelen, nézd meg a helyes alakot” vagy „Lejárt az idő”, hibánál alatta a helyes alak. **A vége:** a Számlálók összesítője, négy mutató két oszlopban (Összerakó: Helyes, Hibás, Pont, Legjobb sorozat; Gyorskör: Pontszám, Helyes „1 / 3”, Átlag idő „2,2 mp”, Legjobb sorozat), az Összerakónál egy mondat a NihonCore összesítőjéből, „Gyakorold még · N” (a helyes alak, mellette „Hibás: ige, idő, forma”, illetve „Múlt + Tagadó · Lejárt az idő”, alatta a magyar mondat vagy az ige), alul a korall „Hibásak újra · 1 feladat”, a csendes „Új kör” és „Vissza” (a Gyorskörnél „Még egyszer” és „Vissza”).
### Gyakorlás: Szavak és Modulok (V13.154, V13.155)
A Gyakorlás fül két nézete egy helyen, a felhasználó terve szerint (új alsó menüpont nélkül, így sok modul mellett is átlátható marad). Japán módban a cím alatt teljes szélességű kétállású választó (a `segmented` sáv, 44px, 15px 900): „Szavak” könyv ikonnal és „Modulok” négy négyzettel; a kijelölt fél a világosabb szegmens zöld felirattal. Alapból Szavak; a nézet a munkamenetben megmarad, indításkor mindig Szavak. Más módban nincs választó. A váltás csak a nézetet cseréli: a lecke, a szűrők, a keresés és a kijelölés megmarad, semmi nem indul el.
- **Szavak nézet:** felül a lecke egyetlen alacsony gombon (felület, 1px keret, 16px lekerekítés): balra „Dekiru 1 · 15. lecke” (16px, 900) és alatta a lecke címe (13px, másodlagos, egy sorban levágva; lecke nélkül „Minden lecke” és „Válassz leckét a szűréshez”, több leckénél „3–5. lecke”), jobbra a megtanult szavak („**0** / 42”, a szám a haladás zöldjével) és lefelé mutató nyíl, alul 6px-es sáv. A gomb a lecke-szűrő menüjét nyitja, alá pozicionálva. Alatta a kiválasztott lecke sorai (nyelvtan, zárás), majd egymás mellett két 58px-es indító: „Ismétlés” korallban (sötét felirat, kör-nyíl ikon, „20 kártya · kb. 4 perc”) és „Új szavak” a haladás halvány zöldjén (könyv ikon, „4 szó · kb. 2 perc”); ha csak az egyik van, teljes szélességű, ha egyik sincs, a hely eltűnik. Az adatok a Kezdőlap fő gombjaiéi (`todayPlan()`). Utánuk a keresés, a szűrők, a szószám és a szólista: telefonon a keresőmező az első képernyőn marad.
- **Modulok nézet:** egy mondat („10 modul. Mindegyik külön is megnyitható …”), alatta a modulok kártyái 10px-es réssel; széles oszlopban kettő egymás mellett (legalább 300px-es oszlopok), asztalon a dokk nélkül, 820px-es oszlopban. **Kártya:** felület, 1px keret, 20px lekerekítés, 16px belső tér; balra 52px-es csempe 14px lekerekítéssel, rajta a modul kandzsija 26px-en, modulonként saját színnel (文 Nyelvtan zöld, 型 Nyelvtani minták olíva (V13.159), 句 Mondat-Mester türkiz (V13.157), 動 Alap igék barna (V13.161), 活 Ragozás korall, 数 Számlálók kék, 時 Dátum és idő lila, 作 Szabad fordítás palaszürke (V13.160), 聴 Hallás & Kiejtés rózsaszín (V13.158), 試 Lecke-zárások borostyán; mindegyik a saját halvány hátterén, sötétben világosabb jellel), emoji nélkül. Középen a kategória (11px, 800, nagybetűs, 0,12em ritkítás, harmadlagos), a cím (17px, 900), a leírás (14px, másodlagos, legfeljebb két sor) és a haladás (12,5px, 800, a haladás zöldjével: „Elolvasva · N3: 0 / 17 · Leckék: 0 / 57”, „0 lezárva · 10 zárható most”; gyakorlás előtt a szint). Jobbra harmadlagos nyíl. Lenyomva 0,985-re húzódik, egérrel fölötte zöld keret. A modulok képernyői alatt a Gyakorlás pont világít, a vissza gombjuk „Modulok”, és a Modulok nézetbe visz (a körből módváltással kilépve is). A Modulok nézetben a dokk rejtve. A Statisztika Dekiru-fülén a Lecke-zárások belépője sor marad.

### Kana mód (V13.139)
A fejléc ötödik módja („あ Kana”) a hiragana és a katakana gyakorlására, írásonként 107 jel (alapjelek 46, zöngés 20, félzöngés 5, összevont hangok 36). Kana módban a Kezdőlap, a Gyakorlás és a Statisztika a saját nézetét mutatja (`body.mode-kana`), a szavas tartalom és a dokk rejtve; a Profilban a napi cél és az ismétlés beállításai is. A haladás a japán mód statisztikájában szinkronizál, de a konzisztenciát és a napi naplót nem érinti (a felhasználó döntése). Egy kana 3 egymás utáni helyes válasz után megtanult.
- **Kezdőlap:** „Kana” cím, a Napi penzum mintájú kártya (Megtanult 0 / 214, alatta írásonként egy teljesítménysor), a korall Gyakorlás gomb (a képernyő egyetlen korall eleme: „46 kana kiválasztva · 20 kérdés”), Hiragana / Katakana szegmens és a tábla csoportonként: 58px-es cellák (jel 22px, romaji 11px harmadlagos), fölöttük a magánhangzó, balra a sor. A cella állapota: megtanult = a kijelölt sor halvány zöldje zöld jellel, gyakorlás alatt = zöldes keret, legutóbb hibás = 6px-es piros pötty, új = sima felület; alatta jelmagyarázat. Koppintásra a kana lapja nyílik (V13.140, lent).
- **Gyakorlás:** a Profil szakaszai (nagybetűs címke, hajszálvonal). Mit gyakorolsz: írás × csoport gyorsválasztó (teli zöld = mind, halvány zöld „12 / 46” = részben, üres = semmi), alatta a darabszám és az „Egyenként a táblából” sor. Kérdések: Olvasás (かな → romaji), Felismerés (romaji → かな) és Írás (romaji → rajzolva, V13.140) kapcsoló, legalább egy marad; az Írás alatt egy sor magyarázat (és ha összevont hang is ki van jelölve, hogy azokat kihagyja). Válaszadás: Választós / Gépelés (gépelésnél csak az olvasás). Sorrend: Okos (a hibázott, a bizonytalan és az új elöl) / Véletlen. Kérdések száma: 48px-es kerek − és + 5-ösével, alatta az elérhető szám. Alul ragadós korall „Kör indítása · 20 kérdés”, háttér-áttűnéssel a navigáció fölött.
- **Kanák kiválasztása** (alképernyő, a Gyakorlás alatt): a Haladás fejléce, Hiragana / Katakana szegmens, a tábla kijelölő változata (kijelölve teli zöld, sötét felirattal), soronként 44px-es kör (szaggatott = semmi, zöld keret = részben, teli zöld pipa = mind), csoportonként „Mind” / „Egyik sem”, alul ragadós fordított semleges „Kész · 46 kana”.
- **A kör:** fejléc és navigáció nélkül; fent a × (Felület, 44px), a töltődő csík és a „3 / 20”. Kártya (24px lekerekítés): címke („HIRAGANA · OLVASÁS”), a jel 92px-en vagy a romaji 56px 900-on, alatta „2 egymás után helyes” / „Legutóbb hibás” / „Új”, majd a visszajelzés helye. Alatta „Nem tudom” kapszula és 2×2 gomb (92px magas, romaji 28px 900, kana 40px). Helyesnél a gomb teli zöld (a Sötét tinta felirattal), és 650 ms múlva továbblép; hibásnál a választott teli piros, a helyes zöld, a többi elhalványul (harmadlagos szöveg, nem átlátszóság), a kártyán „Helyesen: と · to” felolvasó gombbal, és alul a rögzített korall Tovább. Gépelésnél egy 58px-es, 22px-es mező és fordított semleges Ellenőrzés. Billentyű: 1–4, Enter, Escape.
- **Írás-kérdés** (V13.140): a kártya összébb húzódik (14px belső margó, romaji 44px), a „Új” / „2 egymás után helyes” sor helyére (fix 44px) kerül az eredmény, így a kész rajz alatt semmi nem ugrik. Alatta a kandzsi írásgyakorlás rajzfelülete (legfeljebb 320px vagy 42vh), állapotsor, Körvonal / Segítség / Elölről kapszulák és a „Nem tudom” kapszula középre. Helyesnél 1100 ms múlva lép tovább (a kész jel egy kicsit tovább látszik), hibásnál a korall Tovább; körvonalon átrajzolva „Átrajzolva: gyakorlás, nem számít bele” és Tovább. 375×667-es telefonon görgetés nélkül elfér.
- **A kör vége:** a kör vége képernyő mintája (cím, Pontosság sáv, Helyes / Hibás / Idő), „Megtanult ebben a körben”, „Nem ült · N” a kérdésfajta pillával és a te válaszoddal; korall „Hibásak újra · N kérdés”, alatta csendes „Új kör” és „Vissza”. Átrajzolt jeleknél az alcím végén „· N átrajzolva”; ha csak átrajzolás volt, „Átrajzolás” cím, pontosság nélkül.
- **A kana lapja** (V13.140): a szómagyarázat lapja (`.word-info-modal`): fejléc a jellel (34px), alatta „ka · Hiragana · Alapjelek”, bezárás. Középen a vonássorrend-ábra (a kandzsi kártyáé, 148–188px), megnyitáskor megrajzolódik, és a jel felolvasódik; összevont hangnál a két jel egymás mellett (a kis jel kisebb dobozban, utána rajzolódik), alatta egy mondat a kis jelről. Sor: „Kiejtés” kapszula hangszóróval, jobbra harmadlagos szöveggel az állapot. Alul fordított semleges „Írás gyakorlása · か き く け こ”: a jel sorának írása véletlen sorrendben, a kör beállításait nem érinti, a Vissza a Kezdőlapra visz.
- **Statisztika:** KPI-sáv (Megtanult / 214, Pontosság, Válaszok, Idő), „Állapot” írásonként az érettség sávjával (öt fok az egy zöld skálán: megtanult, jól megy, megerősítendő, gyakorolandó, új) és jelmagyarázattal, „Pontosság kérdésfajtánként” teljesítménysorokban (írásonként olvasás, felismerés, írás), „Legtöbbet hibázott” lista fordított semleges „Gyakorlás ezekkel” gombbal, „Legutóbbi körök”.

### Statisztika: nyelvtan és ragozás (V13.146)
Japán módban a Legnehezebb szavak után egy széles kártya („Nyelvtan és ragozás”, alatta egy mondat a begyakorolt jelentéséről), két oszloppal (telefonon egymás alatt, 900px fölött egymás mellett). **Nyelvtan:** egy sor „Pontosság: 80% · 5 válasz”, alatta N3 és Leckék (V13.148, korábban Dekiru) teljesítménysorokban (alatta „1 / 147 begyakorolt”, a sáv és a jobb oldali szám a begyakorolt arány), majd „Legtöbbet rontott szerkezetek” a Legnehezebb szavak listájával (számozott sor, a minta furiganával, alatta a név, jobbra „1 hiba · 50%”, itt a sor tördel, nem vág), és fordított semleges „Gyakorlás ezekkel · N szerkezet”. **Ragozás:** „0 alak begyakorolt”, alakcsoportonként a pontosság teljesítménysorokban, „Legtöbbet rontott ragozások” (a szó → a helyes alak, alatta a kért alak), „Gyakorlás ezekkel · N alak”. A két kör a Statisztikába tér vissza. Adat nélkül egy mondat, ami a Gyakorlás fülre irányít; ha csak az egyikben van adat, a másik oszlop egy rövid útmutató.

### Szómagyarázat (V13.33)
Japán módban minden szónak van tudnivaló-lapja; a kézzel írt jegyzetek a `word_notes.js`-ben, kana szerint (szófaj, Használat, Figyelj, kapcsolódó szavak), adagonként: Dekiru 1. könyv (1–24. lecke) és 2. könyv (25–48. lecke), tíz adagban, majd az alapszótár (utazás, étterem, bolt, szállás) egy adagban; az N3 szókincs témakörönként (1–2. adag: az összes ige, 3. adag: a melléknevek, 4. adag: a határozószók és kötőszók, 5. adag: a jövevényszavak, 6. adag: munka és gondolkodás, 7. adag: tárgyak és iskola, 8. adag: társadalom, gazdaság, kommunikáció, 9. adag: természet, időjárás, állatok, idő, 10. adag: ételek, egészség, testrészek, 11. adag: érzelmek, kapcsolatok, emberek, kultúra, 12. adag: helyek, közlekedés, utazás, irányok, 13. adag: mindennapi élet, bolt, szórakozás, sport, udvariasság, színek és a maradék; ezzel az N3 szókincs teljes).
- **„i” gomb:** a tanuló, az ismétlő és a 3D kártya **hátoldalának** jobb felső sarkában (az előoldalon nincs: ott a felidézés a feladat, és a lap a jelentést is mutatja). 44px érintési felület, 34px látható kör: Felület 2 háttér, másodlagos szöveg; ha van kézzel írt jegyzet, erdő-köd háttér zöld ikonnal. A még nem látszó hátoldalon rejtett (nem fókuszálható), a húzást nem indítja.
- **Figyelj sor a tanuló kártyán:** a jelentés és a számlálócímke alatt, 14px, másodlagos szöveg, előtte „FIGYELJ” (Label stílus, Köd). Csak ha a jegyzetben van buktató.
- **Hibás válasz után** (gyakorlás: klasszikus, hallás, gépelős; ismétlés: gépelős és választós): hajszálvonal alatt csendes sorok, a címke a sor elején (Label stílus): „ÖSSZEKEVERTED” (ha a választott szó a kapcsolódó szavak között van) vagy „AMIT VÁLASZTOTTÁL”, a szó kanával és jelentéssel; „FIGYELJ” a buktatóval; alatta „Tudnivalók a szóról” levélzöld szöveggomb nyíllal. A gyakorlásban a sor a rögzített Tovább gomb fölé gördül (scroll-margin), az ismétlésben a Tovább gomb **alatt** áll, hogy a fő gomb a hüvelykujj alatt maradjon. Helyes válasznál nincs.
- **A lap:** alulról nyíló lap (mint a Statisztika szólistái). Fent a szó (34px 900), alatta írásmód és romaji, a jelentés (19px 800), majd semleges pillák: szófaj („Ige · u-ige (1. csoport)”), „Témakör: …”, „N5 · Dekiru 4. lecke”, számláló. Szakaszok Label címmel: Használat, Figyelj (Felület 2 hátterű blokk, ez a lap egyetlen kiemelése), Kapcsolódó szavak (52px-es sorok hajszálvonallal, koppintásra a lap arra a szóra vált, fent „‹ előző szó” vissza gomb), Példa (furiganás mondat, kiemelt szó, magyar fordítás). Jegyzet nélkül egy csendes sor: „Ehhez a szóhoz még nincs használati leírás.” Bezárás: ×, Escape vagy a háttérre koppintás; a fókusz visszakerül az „i” gombra. Nyitott lap alatt a kártya billentyűi nem élnek.
- **Hang:** tárgyszerű, rövid, tegező; példák kanával, szóközzel tagolva (mint a Dekiru); gondolatjel és emoji nincs. Csak japán módban (angolhoz nem készül).

### Kandzsi jegyzet (V13.66)
Kandzsi módban a szómagyarázat lapja (ugyanaz a lebegő lap és „i” gomb, zöld, ha van kézzel írt jegyzet; `kanji_notes.js`, kandzsi szerint). Fent a kandzsi 56px-en, alatta a romaji és a jelentés (19px 800), semleges pillák: szint, „Kandzsi 5. lecke”, témakörök. **Felépítés:** a részek a jelentésükkel (15px 800, pl. „ember (亻) + fa (木)”), alatta az emlékeztető kép (Body). **Olvasatok:** két sor, balra „KUN” / „ON” címke (Label stílus, 34px oszlop), jobbra a teljes alakok és példák; a japán szakaszok nem törnek ketté. Jegyzet nélkül az adat olvasatai és a csendes „Ehhez a kandzsihoz még nincs leírás.” sor. V13.75 óta mind a 618 N5–N3 kandzsinak van jegyzete (a kandzsi-leckék 1–52. leckéje), V13.81 óta mind a 373 N2 kandzsinak is (53–83. lecke), V13.93 óta az N1-nek is (84–142. lecke és a lecke nélküliek): mind az 1715 kandzsinak van jegyzete. A jegyzet nélküli ág (az adat olvasatai és a „még nincs leírás” sor) megmaradt új kandzsikhoz. A felhasználó döntése (2026-11-17): csak a lap, Figyelj sor a kártyán és hibás válasz utáni magyarázat kandzsinál nincs; kulcsszó-lista és hasonló kandzsik szakasz sincs.

### Számlálószó-címke (V13.32)
- **Mit mond:** „Számláló · emberek”, „Számláló · lapos tárgyak (papír, ing, tányér)”; ismeretlen számlálónál csak „Számláló”. Az adat a `core/counters.js`-ben (a `számlálószavak` címkéjű szavak és a ～さい, ～ばい-féle toldalékok).
- **Alak:** Felület 2 pilla, 12px 800, másodlagos szövegszín, teljesen lekerekített; csendes, nem jelvény (nem zöld, nem korall).
- **Helye:** a tanuló és az ismétlő kártyán mindkét oldalon (elöl az olvasat alatt, hátul a jelentés alatt), a fordított kártyán is; a gyakorló kérdés fölött; a 3D kártya mindkét oldalán (a fejlécben ott nem ismétlődik). A „mit számol” nem árulja el a számot, ezért az előoldalon is maradhat.

### Kandzsi vonássorrend (Signature Component, V13.9)
- **Helye:** kandzsi módban a tanuló és az ismétlő kártya hátoldalán, a jelentés fölött (a kis kandzsi-sor helyén). Az előoldalon nincs: ott a felidézés a feladat.
- **Írásgyakorló négyzet:** `clamp(104px, 18vh, 136px)`, 16px lekerekítés, Felület 2 háttér, szaggatott középvonalak (十) Szegély színnel. Benne a kandzsi halvány teljes alakja (a szövegszín 16%-a a felületen), fölötte a tintaszínű vonások (3,4 egység a KanjiVG 109-es rácsán, kerek végek és illesztések).
- **Rajzolás:** megfordításkor (380 ms múlva, a fordulás közepén) a vonások sorban megrajzolódnak, állandó tempóval: a hosszabb vonás tovább tart (240-620 ms, köztük 80 ms szünet), a sok vonásos kandzsi is legfeljebb 5,2 s. Az épp rajzolódó vonás erdőzöld, utána tintaszínre vált; a sorszám a vonás kezdetén jelenik meg. Ez az app egyetlen hosszabb mozgása: a mozgás itt maga az információ (sorrend és irány), és semmit nem blokkol, közben is lehet húzni és értékelni.
- **Sorszámok:** Nunito 800, 8,5 egység, Köd színnel, felület színű körvonallal (`paint-order: stroke`), így a vonásokon átfedve is olvasható. A helyük a KanjiVG-ből jön.
- **Alatta:** "N VONÁS" címke (Label stílus, Köd) és egy csendes, 32px-es újrajátszás ikon (44px érintési felület, a kártya húzását nem indítja). Korall nincs.
- **Csökkentett mozgás:** a kész, számozott ábra látszik animáció és újrajátszás gomb nélkül.
- **Betöltés:** amíg az adat nincs meg (vagy egy saját kandzsihoz nincs), a négyzetben a kandzsi betűként áll: a hátoldal sosem üres. Az adat szintenként lustán töltődik, a service worker külön cache-ben tartja (offline is megvan).
- **Hosszú tartalom:** a hátoldal auto margóval zár középre, így ha nem fér ki, felülről görgethető (a teteje nem vágódik le).

### Kandzsi írásgyakorlás (Signature Component, V13.13)
- **Helye:** a Gyakorlás dokk „Írás” típusa, csak kandzsi módban; a típuslistában az ötödik, páratlan elem teljes szélességű. Írásnál nincs irányválasztó: mindig a jelentésből kell megrajzolni a kandzsit.
- **Kérdés:** fölül a jelentés (26px, 900) és az olvasatok (14px, erdőzöld). A kandzsi maga sehol nem látszik: a felidézés a feladat.
- **Rajzfelület:** a vonássorrend négyzetének nagy változata (`min(100%, 300px, 44vh)`), ugyanazokkal a szaggatott középvonalakkal és 3,4 egységes, kerek végű vonásokkal. `touch-action: none`, így rajzolás közben az oldal nem görög.
- **Visszajelzés, szín szerint:** az épp húzott vonal erdőzöld; elfogadáskor a szabályos vonás tintaszínnel a helyére kerül (180 ms), így a kész kandzsi mindig szép. A hibás vonal Köd színre vált és 340 ms alatt eltűnik: piros és rázkódás nincs, a hiba itt a tanulás része. A segítség a következő vonás halvány zöld, szaggatott vonala, kezdőpontján egy ponttal.
- **Állapotsor:** a négyzet alatt egy rövid mondat (14px, 700): „Rajzold meg vonásonként · 14 vonás”, „7 / 14 vonás”, „Nem ez a vonás következik.”, „Jó helyen van, de a másik irányba húzd.”. A kész kandzsinál zöldre vált („Hibátlan.”).
- **Eszközök:** három csendes pilla (Körvonal, Segítség, Elölről), alattuk a szokásos „Nem tudom”. A bekapcsolt Körvonal erdő-köd hátteret kap (`aria-pressed`). Korall nincs a képernyőn.
- **Csökkentett mozgás:** a vonások animáció nélkül jelennek meg, a hibás vonal azonnal eltűnik.

### Heti összefoglaló (V13.13)
A Statisztika alképernyője (a navigációban a Statisztika marad kiemelve), vissza gombbal; meglévő komponensekből áll, egyedi kártya nélkül.
- **Hétváltó:** két kerek nyílgomb között a címke („EZ A HÉT · JAPÁN MÓD”, Label stílus) és a dátumtartomány (22px, 900: „okt. 5–11.”). A jövő felé és az első tanulási hét elé nem lehet lapozni (a gomb 35%-ra halványul).
- **Napok:** a Kezdőlap heti pöttysora (H … V); a még el nem jött napok pöttye 45%-on, a betűjelük teljes erővel (olvasható marad).
- **Egy mondat:** „7 aktív nap a 7-ből. A pontosság 92%.” (15px, 600), a számok előtt.
- **Négy szám:** a Statisztika KPI sávja 2×2-ben: Megtanult szó, Válasz és kártya, Pontosság, Fókuszált idő; mindegyik alatt a változás-jelvény és az előző heti érték. Három válasz alatt a pontosság helyén gondolatjel áll.
- **Szakaszok:** „N3 felé a héten” (soronként szint, a heti növekmény változás-jelvényben, jobbra az állás), „Még bizonytalan” (a héten elrontott, azóta nem javított szavak semleges listája és egy másodlagos „Gyakorlás ezekkel” gomb), „Előtted” (a következő hét ismétlései egy mondatban), „Módonként” és a napi táblázat `<details>`-ben.
- **Belépés** (`.wk-link`, V13.32): a Statisztika tetején („EZ A HÉT”) és (a lezárt múlt hétről, amíg meg nem nézted) a Kezdőlapon („MÚLT HÉT”) egy felület-kártya, 18px lekerekítéssel. Fent a címke (Label stílus) és jobbra a „Részletek” levélzöld nyíllal; alatta a hét hét napja 16px-es négyzetekben a hőtérkép színeivel (`--hm-0..4`; a ma gyűrűvel, a még el nem jött nap szaggatott kerettel), mellette „7 aktív nap · 55 megtanult szó” a számok 800-as súllyal. A mini hőtérkép miatt hétről hétre más, így nem olvad bele a csendes sorokba; korall, értesítés, jelvény és konfetti nincs.

### README képek (V13.13)
A GitHub-oldal „Így néz ki” képei (`tools/showcase.html`): erdőzöld átmenet egy korall és egy levélzöld fényfolttal, mögötte nagy, halvány írásjegyek (7,5%); soronként négy telefonkeret az élő demó egy-egy jelenetével, soronként egy világos témában. A feliratok Nunito 800 / 600, fehérrel és halvány zölddel. A keret és az átmenet csak itt él: az appban nincs díszítő átmenet.

## 6. Do's and Don'ts

### Do:
- **Do** tartsd a fő cselekvést a képernyő alsó harmadában, legalább 44x44px érintési felülettel.
- **Do** használd a korallt (#f57e4d) képernyőnként egyetlen fő gombra, mindig sötét (#22110b) felirattal.
- **Do** tedd a beállításokat lenyíló menübe vagy a dokkba; a pilla mutassa a kiválasztott értéket.
- **Do** ünnepelj csak valódi eredménynél (napi cél, hibátlan kör), egyszer naponta.
- **Do** tarts minden szöveget WCAG AA felett mindkét témában, és kapcsold ki a mozgást `prefers-reduced-motion` alatt.
- **Do** használd a felnőtt szótárt: Konzisztencia (nap), Napi penzum, A napi limit teljesítve., Napi feladatok.
- **Do** futtasd a `validate_palette.js`-t minden új ábraszínre (mindkét témában), és adj minden ábrának táblázatos párt.
- **Do** ellenőrizd az új képernyőket 320×640-en és 375×667-en: semmi nem lóghat ki vízszintesen, és a fő gomb görgetés nélkül elérhető.
- **Do** tüntesd fel a külső adatok forrását és licencét a Profil Források részén (KanjiVG, CC BY-SA 3.0).

### Don't:
- **Don't** legyen túlzsúfolt, gyerekes gamifikáció: nincs badge-eső, villogás, harsány szín mindenhol.
- **Don't** legyen rideg, táblázatos szótár: nincs Excel-szerű lista apró betűkkel, és nincs végtelen görgetés a beállításokig.
- **Don't** használj neon / cyberpunk sötét témát: lila-kék neon, erős glow, gradiens szöveg tilos.
- **Don't** használj 1px-nél vastagabb színes oldalcsíkot (`border-left`) kártyán vagy listaelemen.
- **Don't** tegyél üveget (backdrop-filter) tartalom-kártyára; csak lebegő vezérlő kaphatja.
- **Don't** nyiss modált, ha elfér inline vagy lenyíló menüben (a lista mentése is a Lista menüben történik).
- **Don't** animálj layout tulajdonságot (width, height, top); transform, opacity, clip-path.
- **Don't** tegyél emojit a felületre (🔥, 🎉, 🎯, 📊): nincs emoji-díszítés és gamifikált szleng; ikon helyett egyszínű vonalikon.
- **Don't** használj kettős tengelyt, szivárvány skálát vagy státuszszínt adatsor színeként; ne tegyél számot minden pontra.
- **Don't** rajzolj terület-kitöltést megszakadó (hiányos napokat tartalmazó) vonal alá.
