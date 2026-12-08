// LexiLearn – masu/data.js (V13.161)
// Az Alap igék adata, a NihonCore „Alap igék (Masu forma)” moduljából (js/data/core.js, NIHONCORE_MODULES
// ['arimasu-imasu']) kézzel átvéve, 1:1-ben: a magyarázat, a három kategória, a 8 ige töve (romaji és japán), a
// toldalékok, a kérdő か, az idő és a polaritás neve, a bemutató példamondatai (a magyar fordítás alakonként, lásd ott) és a Gyorskör 10 kártyája. Az emojik
// (a NihonCore ikonjai) nélkül: a LexiLearn a japán alakot mutatja.
// A nevek MASU_ előtaggal, mert a tesztkörnyezet minden modul exportját egy helyre gyűjti.

export const MASU_EXPLANATION = {
  // a NihonCore szövege; a kiemelés **…**
  hu: 'A **ます (masu)** forma a japán igék udvarias alakja. A szótő (pl. *tabe-*, *iki-*, *ari-*) fix marad, csak a toldalék változik az **idő** (most vagy régen) és a **polaritás** (állítás vagy tagadás) szerint. Kérdéshez a végére kerül a **か**.',
  jp: '動詞の「ます形」は丁寧な表現です。時制（現在・過去）と肯定／否定で4つの形があります。'
};

export const MASU_CATEGORIES = [
  { id: 'existence', name: 'Létezés', hint: 'arimasu / imasu: élettelen / élő', verbs: ['arimasu', 'imasu'] },
  { id: 'consumption', name: 'Fogyasztás', hint: 'tabemasu / nomimasu / kaimasu', verbs: ['tabemasu', 'nomimasu', 'kaimasu'] },
  { id: 'movement', name: 'Mozgás', hint: 'ikimasu / kimasu / kaerimasu', verbs: ['ikimasu', 'kimasu', 'kaerimasu'] }
];

// stem: a tő romajival és japánul; label: a NihonCore neve; meaning: a NihonCore ikonfelirata; examples: a NihonCore
// példái (a bemutatóban nem jelennek meg, az adat teljességéért)
export const MASU_VERBS = {
  arimasu: { stemRoman: 'ari', stemJp: 'あり', label: 'Arimasu', meaning: 'élettelen', cat: 'existence', examples: ['本', '机', 'コンピューター'] },
  imasu: { stemRoman: 'i', stemJp: 'い', label: 'Imasu', meaning: 'élő', cat: 'existence', examples: ['犬', '人', '先生'] },
  tabemasu: { stemRoman: 'tabe', stemJp: '食べ', label: 'Tabemasu', meaning: 'eszik', cat: 'consumption', examples: ['寿司', '朝ごはん', 'お弁当'] },
  nomimasu: { stemRoman: 'nomi', stemJp: '飲み', label: 'Nomimasu', meaning: 'iszik', cat: 'consumption', examples: ['水', 'お茶', 'コーヒー'] },
  kaimasu: { stemRoman: 'kai', stemJp: '買い', label: 'Kaimasu', meaning: 'vesz', cat: 'consumption', examples: ['お土産', '切符', '本'] },
  ikimasu: { stemRoman: 'iki', stemJp: '行き', label: 'Ikimasu', meaning: 'megy', cat: 'movement', examples: ['日本', '東京', '駅'] },
  kimasu: { stemRoman: 'ki', stemJp: '来', label: 'Kimasu', meaning: 'jön', cat: 'movement', examples: ['友達', '電車', 'バス'] },
  kaerimasu: { stemRoman: 'kaeri', stemJp: '帰り', label: 'Kaerimasu', meaning: 'hazatér', cat: 'movement', examples: ['家', 'ホテル', '国'] }
};
export const MASU_VERB_ORDER = MASU_CATEGORIES.flatMap(c => c.verbs);

export const MASU_TENSES = ['Non-past', 'Past'];
export const MASU_POLARITIES = ['Affirmative', 'Negative'];
export const MASU_SUFFIXES = {
  'Non-past_Affirmative': { roman: 'masu', jp: 'ます' },
  'Non-past_Negative': { roman: 'masen', jp: 'ません' },
  'Past_Affirmative': { roman: 'mashita', jp: 'ました' },
  'Past_Negative': { roman: 'masen deshita', jp: 'ませんでした' }
};
export const MASU_QUESTION = { roman: ' ka', jp: 'か' };
export const MASU_TENSE_LABELS = { 'Non-past': 'Most', Past: 'Régen' };
export const MASU_POLARITY_LABELS = { Affirmative: 'Állítás', Negative: 'Tagadás' };

// A bemutató példamondatai: a mondat az ige előtt, és a magyar fordítás mind a 8 alakra. A NihonCore egy
// alapjelentést adott („Az asztalon (van) egy könyv”), és az az alak váltásakor sem változott; itt a magyar is követi
// az időt, a polaritást és a kérdő alakot. hu.s: kijelentés, hu.q: kérdés (második személyben, mint az Összerakóban);
// mindkettő [most állító, most tagadó, régen állító, régen tagadó], mint a MASU_PROMPTS. beforePast: a múlt idejű
// mondat eleje, ha a NihonCore időhatározója múltban értelmetlen (明日…行きました: holnap mentem), itt 昨日 (tegnap).
export const MASU_SENTENCES = {
  arimasu: {
    before: '机の上に本が',
    hu: {
      s: ['Az asztalon van egy könyv.', 'Az asztalon nincs könyv.', 'Az asztalon volt egy könyv.', 'Az asztalon nem volt könyv.'],
      q: ['Van egy könyv az asztalon?', 'Nincs könyv az asztalon?', 'Volt egy könyv az asztalon?', 'Nem volt könyv az asztalon?']
    }
  },
  imasu: {
    before: '公園に犬が',
    hu: {
      s: ['A parkban van egy kutya.', 'A parkban nincs kutya.', 'A parkban volt egy kutya.', 'A parkban nem volt kutya.'],
      q: ['Van egy kutya a parkban?', 'Nincs kutya a parkban?', 'Volt egy kutya a parkban?', 'Nem volt kutya a parkban?']
    }
  },
  tabemasu: {
    before: 'おいしい寿司を',
    hu: {
      s: ['Finom sushit eszem.', 'Nem eszem finom sushit.', 'Finom sushit ettem.', 'Nem ettem finom sushit.'],
      q: ['Finom sushit eszel?', 'Nem eszel finom sushit?', 'Finom sushit ettél?', 'Nem ettél finom sushit?']
    }
  },
  nomimasu: {
    before: '毎朝、抹茶を',
    hu: {
      s: ['Reggelente matchát iszom.', 'Reggelente nem iszom matchát.', 'Reggelente matchát ittam.', 'Reggelente nem ittam matchát.'],
      q: ['Reggelente matchát iszol?', 'Reggelente nem iszol matchát?', 'Reggelente matchát ittál?', 'Reggelente nem ittál matchát?']
    }
  },
  kaimasu: {
    before: '東京でお土産を',
    hu: {
      s: ['Tokióban szuvenírt veszek.', 'Tokióban nem veszek szuvenírt.', 'Tokióban szuvenírt vettem.', 'Tokióban nem vettem szuvenírt.'],
      q: ['Tokióban szuvenírt veszel?', 'Tokióban nem veszel szuvenírt?', 'Tokióban szuvenírt vettél?', 'Tokióban nem vettél szuvenírt?']
    }
  },
  ikimasu: {
    before: '明日、日本へ',
    beforePast: '昨日、日本へ',
    hu: {
      s: ['Holnap Japánba megyek.', 'Holnap nem megyek Japánba.', 'Tegnap Japánba mentem.', 'Tegnap nem mentem Japánba.'],
      q: ['Holnap Japánba mész?', 'Holnap nem mész Japánba?', 'Tegnap Japánba mentél?', 'Tegnap nem mentél Japánba?']
    }
  },
  kimasu: {
    before: '友達のボティさんが',
    hu: {
      s: ['A barátom, Boti eljön.', 'A barátom, Boti nem jön el.', 'A barátom, Boti eljött.', 'A barátom, Boti nem jött el.'],
      q: ['Eljön a barátom, Boti?', 'Nem jön el a barátom, Boti?', 'Eljött a barátom, Boti?', 'Nem jött el a barátom, Boti?']
    }
  },
  kaerimasu: {
    before: '夜、ホテルへ',
    hu: {
      s: ['Este visszamegyek a hotelbe.', 'Este nem megyek vissza a hotelbe.', 'Este visszamentem a hotelbe.', 'Este nem mentem vissza a hotelbe.'],
      q: ['Este visszamész a hotelbe?', 'Este nem mész vissza a hotelbe?', 'Este visszamentél a hotelbe?', 'Este nem mentél vissza a hotelbe?']
    }
  }
};

// A Gyorskör 10 kártyája (a NihonCore sorrendjében; a körben megkeverve). tag: a NihonCore felirata
export const MASU_DRILL_CARDS = [
  { verb: 'imasu', tag: 'Múlt + Állító', tense: 'Past', polarity: 'Affirmative', question: false },
  { verb: 'tabemasu', tag: 'Most + Kérdő', tense: 'Non-past', polarity: 'Affirmative', question: true },
  { verb: 'ikimasu', tag: 'Most + Tagadó', tense: 'Non-past', polarity: 'Negative', question: false },
  { verb: 'arimasu', tag: 'Múlt + Tagadó', tense: 'Past', polarity: 'Negative', question: false },
  { verb: 'nomimasu', tag: 'Múlt + Állító', tense: 'Past', polarity: 'Affirmative', question: false },
  { verb: 'kaerimasu', tag: 'Most + Állító', tense: 'Non-past', polarity: 'Affirmative', question: false },
  { verb: 'kaimasu', tag: 'Múlt + Tagadó', tense: 'Past', polarity: 'Negative', question: false },
  { verb: 'kimasu', tag: 'Múlt + Kérdő', tense: 'Past', polarity: 'Affirmative', question: true },
  { verb: 'arimasu', tag: 'Most + Állító', tense: 'Non-past', polarity: 'Affirmative', question: false },
  { verb: 'tabemasu', tag: 'Múlt + Tagadó', tense: 'Past', polarity: 'Negative', question: false }
];
export const MASU_DRILL_LIMIT_MS = 5000; // a NihonCore időkorlátja kártyánként

// Az Összerakó feladatainak magyar mondatai. A NihonCore igénként egy alanylistát és négy igealakot ad
// (például „Sushi — eszek.”); itt ugyanazok a tárgyak és helyek ragozva, a kijelentés egyes szám első, a kérdés
// második személyben (a japán kérdés tipikusan a másiknak szól), gondolatjel és nyíl nélkül.
// forms: [most állító, most tagadó, régen állító, régen tagadó]; ask: ugyanez kérdésben; order: 'verb' (az ige előbb)
// vagy 'subject' (az alany előbb); a létezésnél a NihonCore mondata maradt („Van ott egy könyv.”).
export const MASU_PROMPTS = {
  arimasu: { order: 'verb', forms: ['Van ott egy', 'Nincs ott egy', 'Volt ott egy', 'Nem volt ott egy'], subjects: ['könyv', 'asztal', 'kávé', 'autó', 'mobil', 'óra', 'kalap', 'táska'] },
  imasu: { order: 'verb', forms: ['Van ott egy', 'Nincs ott egy', 'Volt ott egy', 'Nem volt ott egy'], subjects: ['kutya', 'macska', 'gyerek', 'tanár', 'barát', 'madár', 'vendég'] },
  tabemasu: {
    order: 'verb', forms: ['Eszem', 'Nem eszem', 'Ettem', 'Nem ettem'], ask: ['Eszel', 'Nem eszel', 'Ettél', 'Nem ettél'],
    subjects: ['sushit', 'rizst', 'levest', 'kenyeret', 'reggelit', 'ebédet', 'almát', 'sajtot']
  },
  nomimasu: {
    order: 'verb', forms: ['Iszom', 'Nem iszom', 'Ittam', 'Nem ittam'], ask: ['Iszol', 'Nem iszol', 'Ittál', 'Nem ittál'],
    subjects: ['vizet', 'teát', 'kávét', 'sört', 'gyümölcslevet', 'matchát', 'tejet', 'narancslevet']
  },
  kaimasu: {
    order: 'verb', forms: ['Veszek', 'Nem veszek', 'Vettem', 'Nem vettem'], ask: ['Veszel', 'Nem veszel', 'Vettél', 'Nem vettél'],
    subjects: ['könyvet', 'jegyet', 'pólót', 'táskát', 'cipőt', 'szuvenírt', 'kávét', 'újságot']
  },
  ikimasu: {
    order: 'verb', forms: ['Megyek', 'Nem megyek', 'Mentem', 'Nem mentem'], ask: ['Mész', 'Nem mész', 'Mentél', 'Nem mentél'],
    subjects: ['az iskolába', 'a parkba', 'a boltba', 'Tokióba', 'Kiotóba', 'a moziba', 'a munkahelyre', 'az edzőterembe']
  },
  kimasu: { order: 'subject', forms: ['jön', 'nem jön', 'jött', 'nem jött'], subjects: ['A barátom', 'A tanár', 'A gyerek', 'A vendég', 'A család', 'A kollégám', 'A szomszéd'] },
  kaerimasu: {
    order: 'verb', forms: ['Visszamegyek', 'Nem megyek vissza', 'Visszamentem', 'Nem mentem vissza'],
    ask: ['Visszamész', 'Nem mész vissza', 'Visszamentél', 'Nem mentél vissza'],
    subjects: ['a hotelbe', 'a szállásra', 'a lakásba', 'az irodába', 'a faluba']
  }
};
