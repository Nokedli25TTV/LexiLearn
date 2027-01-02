// LexiLearn – exam/n3.js (LL-036)
// Az N3 próbavizsga leírása (docs/N3-PROBAVIZSGA.md, 1. és 7. fejezet): a 17 feladattípus a vizsga sorrendjében, a három rész és az
// idejük. Nem a js/exam/data.js-ben áll, mert az generált. A többi dolgozattól eltérően a kérdései nem a leckékből készülnek, hanem egy
// kézzel írt, ellenőrzött kérdésbankból (n3/bank.json; bank: true), amely a dolgozat első megnyitásakor töltődik be.
//   · hidden: fejlesztés alatt áll, a tanulók elől rejtve (core/preview.js, a kapcsolója: ?n3=be, ?n3=ki).
//   · voice: false, amíg nincsenek kész hangfájlok. Vizsga-módban addig kimarad a hallás rész, gyakorló módban a szövege olvasható.
//   · areas: a három terület, amelyet a vizsga külön értékel (LL-037, exam/score.js); short: a neve az összehasonlító táblázatban.
//   · free: ezen a részen belül vizsga-módban ki lehet hagyni egy kérdést, és vissza lehet lépni, mint a papíron.
// Változik a bank? Az N3_BANK_HASH a fájl kivonata: sha1sum n3/bank.json, az első tíz jel (tests/unit/exam-bank.test.js ellenőrzi).
export const N3_BANK_URL = 'n3/bank.json';
export const N3_BANK_HASH = '7e25dee4c5';

// name: a feladattípus neve; ask: mit kell csinálni (ahol nincs, ott a bank kérdése áll); hu: gyakorló módban a magyar segítség a mondat
// fordítása is lehet (ahol a fordítás nem árulja el a választ)
export const BANK_KINDS = {
  kanji_read: { name: 'Kandzsi olvasása', ask: 'Hogyan olvassuk az aláhúzott szót?', hu: true },
  orthography: { name: 'Írásmód', ask: 'Hogyan írjuk kandzsival az aláhúzott szót?', hu: true },
  context: { name: 'Hiányzó szó', ask: 'Melyik szó illik a hiány helyére?' },
  paraphrase: { name: 'Rokon jelentés', ask: 'Melyik áll jelentésben a legközelebb az aláhúzott részhez?' },
  usage: { name: 'Szóhasználat', ask: 'Melyik mondat használja helyesen ezt a szót?' },
  grammar_form: { name: 'Nyelvtani alak', ask: 'Melyik illik a hiány helyére?', hu: true },
  grammar_order: { name: 'Mondat összeállítása', ask: 'Rakd sorba a négy darabot: melyik kerül a csillag helyére?', hu: true },
  grammar_text: { name: 'Szöveg hiányokkal', ask: 'Melyik illik a kiemelt hiány helyére?' },
  read_short: { name: 'Rövid szöveg' },
  read_medium: { name: 'Közepes szöveg' },
  read_long: { name: 'Hosszú szöveg' },
  read_info: { name: 'Tájékoztató' },
  listen_task: { name: 'Mi a teendő?' },
  listen_point: { name: 'Lényeges részlet' },
  listen_gist: { name: 'Miről van szó?' },
  listen_say: { name: 'Mit mondasz?' },
  listen_reply: { name: 'Azonnali válasz' }
};

export const EXAM_N3 = {
  id: 'n3', kind: 'mock', level: 'N3', glyph: '模', title: 'N3 próbavizsga', lessons: [], bank: true, hidden: true, voice: false,
  desc: 'JLPT N3 teljes vizsgaszerkezet: szókincs, nyelvtan, olvasás és hallás.',
  secNames: { gram: 'Nyelvtan', read: 'Olvasás' },
  tasks: [
    { type: 'kanji_read', sec: 'vocab', n: 8 }, { type: 'orthography', sec: 'vocab', n: 6 }, { type: 'context', sec: 'vocab', n: 11 },
    { type: 'paraphrase', sec: 'vocab', n: 5 }, { type: 'usage', sec: 'vocab', n: 5 },
    { type: 'grammar_form', sec: 'gram', n: 13 }, { type: 'grammar_order', sec: 'gram', n: 5 }, { type: 'grammar_text', sec: 'gram', n: 5 },
    { type: 'read_short', sec: 'read', n: 4 }, { type: 'read_medium', sec: 'read', n: 6 }, { type: 'read_long', sec: 'read', n: 4 }, { type: 'read_info', sec: 'read', n: 2 },
    { type: 'listen_task', sec: 'listen', n: 6 }, { type: 'listen_point', sec: 'listen', n: 6 }, { type: 'listen_gist', sec: 'listen', n: 3 },
    { type: 'listen_say', sec: 'listen', n: 4 }, { type: 'listen_reply', sec: 'listen', n: 9 }
  ],
  parts: [
    { title: 'Szókincs', minutes: 30, secs: ['vocab'], free: true },
    { title: 'Nyelvtan és olvasás', minutes: 70, secs: ['gram', 'read'], free: true },
    { title: 'Hallás', minutes: 40, secs: ['listen'] }
  ],
  areas: [
    { title: 'Nyelvi ismeretek', short: 'Nyelvi', secs: ['vocab', 'gram'] },
    { title: 'Olvasás', short: 'Olvasás', secs: ['read'] },
    { title: 'Hallás', short: 'Hallás', secs: ['listen'] }
  ]
};
