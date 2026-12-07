// LexiLearn – sentence/data.js (V13.157)
// A Mondat-Mester adata: a NihonCore Mondat-Mester modulja 1:1-ben (tools/import-sentences.mjs; GENERÁLT FÁJL).
// A 627 mondat a mondat/sentences.json-ban (a modul első megnyitásakor töltődik be; az URL-ben a
// kivonat: SENTENCES_HASH). PARTICLES: a tálca 16 partikulája (id = a token romajija; hint: rövid
// súgó, short: egy szóval, explain: a teljes magyarázat). ERROR_RULES: a partikula-hibák szabályai (put: a rossz
// partikula; role: a hely szerepe; expected: a helyes partikula; verbs: csak ha az ige romajija ezek egyikét
// tartalmazza; message: a magyarázat, **…** = kiemelés).
export const SENTENCES_URL = 'mondat/sentences.json';
export const SENTENCES_HASH = '4e4efd9ab8';
export const SENTENCE_COUNT = 627;
export const SENTENCE_LEVELS = {"N5":224,"N4":301,"N3":102};

export const PARTICLES = [
  {"id":"wa","jp":"は","romaji":"wa","hint":"Témajelölő: „ami a beszélgetés tárgya”","short":"téma","explain":"a témát jelöli (amit a mondat központjába helyezünk, ismert dolog)"},
  {"id":"ga","jp":"が","romaji":"ga","hint":"Alanyjelölő: új információ, fókusz","short":"új info / hangsúlyos alany","explain":"új információt vagy hangsúlyos alanyt jelöl (fókuszra hívja fel a figyelmet)"},
  {"id":"wo","jp":"を","romaji":"wo","hint":"Tárgyrag: közvetlen tárgy","short":"tárgyrag","explain":"közvetlen tárgyat jelöl (mit/kit érint a cselekvés)"},
  {"id":"ni","jp":"に","romaji":"ni","hint":"Helye / célpontja / időpontja","short":"célpont / hely / idő","explain":"célpontot, statikus helyet vagy időpontot jelöl (létezés helye, mozgás célja, időbeli pont)"},
  {"id":"de","jp":"で","romaji":"de","hint":"Cselekvés helyszíne / eszköze","short":"helyszín / eszköz","explain":"a cselekvés helyszínét vagy eszközét jelöli (hol/mivel végezzük)"},
  {"id":"e","jp":"へ","romaji":"e","hint":"Mozgás iránya","short":"irány","explain":"mozgás irányát jelöli (merre tartunk)"},
  {"id":"to","jp":"と","romaji":"to","hint":"Társ („X-szel”)","short":"társ","explain":"társat jelöl („X-szel / -vel együtt”)"},
  {"id":"mo","jp":"も","romaji":"mo","hint":"„is”, „szintén”","short":"„is”, „szintén”","explain":"„is”/„szintén” jelentést hordoz (hozzáadás)"},
  {"id":"no","jp":"の","romaji":"no","hint":"Birtokos / leíró","short":"birtoklás / leírás","explain":"birtoklást vagy leíró kapcsolatot jelöl (X-é, X tulajdonsága)"},
  {"id":"kara","jp":"から","romaji":"kara","hint":"Kiindulópont („-tól, -ból”) vagy ok („mert”)","short":"kiindulópont / ok","explain":"kiindulópontot jelöl (honnan, kitől, mettől), mondat végén pedig okot ad meg („mert”)"},
  {"id":"made","jp":"まで","romaji":"made","hint":"Végpont („-ig”)","short":"végpont","explain":"végpontot jelöl (meddig: hely vagy idő)"},
  {"id":"ka","jp":"か","romaji":"ka","hint":"Kérdőszócska: a mondat végén kérdést jelöl","short":"kérdés","explain":"a mondat végén kérdéssé teszi az állítást"},
  {"id":"ne","jp":"ね","romaji":"ne","hint":"Megerősítést vár: „ugye?”","short":"megerősítés („ugye?”)","explain":"a mondat végén egyetértést vagy megerősítést vár („ugye?”, „igaz?”)"},
  {"id":"yo","jp":"よ","romaji":"yo","hint":"Nyomatékosít: új információt közöl","short":"nyomaték","explain":"a mondat végén nyomatékosít: olyat közöl, amit a másik még nem tud"},
  {"id":"nara","jp":"なら","romaji":"nara","hint":"Feltétel: „ha (arról van szó)”","short":"feltétel („ha”)","explain":"feltételt jelöl („ha …, akkor …”); főnév és な-melléknév után közvetlenül áll"},
  {"id":"demo","jp":"でも","romaji":"demo","hint":"„még … is”, „akár … is”","short":"„még … is”","explain":"„még … is” / „akár … is” jelentést ad (szélső eset, engedmény)"}
];

export const ERROR_RULES = [
  {"put":"de","role":"goal","message":"A **で** a cselekvés helyszínét vagy eszközét jelöli; itt mozgás célpontjáról van szó, ezért a **に** vagy a **へ** kell."},
  {"put":"de","role":"direction","message":"A **で** nem irányt jelöl, hanem helyszínt vagy eszközt. Mozgás irányához használd a **へ** vagy **に** partikulát."},
  {"put":"ni","role":"location","expected":"de","verbs":["hashirimasu","tabemasu","kakimasu","shimasu"],"message":"Itt cselekvés zajlik egy helyszínen; a **に** a statikus létezéshez (arimasu/imasu) tartozik. Cselekvés helyszínéhez a **で** kell."},
  {"put":"wa","role":"subject","message":"A **は** a témát jelöli (ismert dolog), de itt új információ kerül fókuszba; ezért a **が** partikula illik (alanyjelölő, fókuszra)."},
  {"put":"ga","role":"topic","message":"A **が** új információt vagy fókuszt jelöl; itt a téma már ismert (a beszélő önmagáról beszél), ezért a **は** kell."},
  {"put":"ni","role":"tool","message":"A **に** nem eszközt jelöl. Eszközhöz, módhoz a **で** partikula kell."},
  {"put":"wo","role":"topic","message":"A **を** tárgyrag; közvetlen tárgyat jelöl (mit eszünk, mit látunk). Itt témajelölő kell: **は**."},
  {"put":"wo","role":"subject","message":"A **を** nem alany-jelölő; itt új információ-fókusz van: **が** kell."}
];
