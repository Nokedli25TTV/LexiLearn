// LexiLearn – kana/data.js (V13.139)
// A kana gyakorló adatai: hiragana és katakana, írásonként 107 jel négy csoportban (alapjelek 46, zöngés 20,
// félzöngés 5, összevont hangok 36), a táblabeli helyükkel. A katakana a hiragana kódpontjából jön (+0x60).
// Romaji: Hepburn a kijelzésben; gépelésnél a kunrei alakot is elfogadjuk (si, ti, tu, hu, zi, sya…).
// Az azonos hangzásúak (じ/ぢ, ず/づ, お/を, じゃ/ぢゃ) nem lehetnek egymás rossz válaszai.
// V13.140: írni az egyjegyű kanákat lehet (írásonként 71); az összevont hang két jel (き + ゃ), az írásnál kimarad.

const COLS = ['a', 'i', 'u', 'e', 'o'];
const YOON_COLS = ['ya', 'yu', 'yo'];

// [sor jele, [kana, romaji] | null × 5]; a romaji zárójeles része csak kijelzés: 'ji (di)'
const GOJUON = [
  ['', ['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']],
  ['k', ['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']],
  ['s', ['さ', 'sa'], ['し', 'shi'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']],
  ['t', ['た', 'ta'], ['ち', 'chi'], ['つ', 'tsu'], ['て', 'te'], ['と', 'to']],
  ['n', ['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']],
  ['h', ['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu'], ['へ', 'he'], ['ほ', 'ho']],
  ['m', ['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']],
  ['y', ['や', 'ya'], null, ['ゆ', 'yu'], null, ['よ', 'yo']],
  ['r', ['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']],
  ['w', ['わ', 'wa'], null, null, null, ['を', 'wo']],
  ['', null, null, ['ん', 'n'], null, null]
];
const DAKUON = [
  ['g', ['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']],
  ['z', ['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']],
  ['d', ['だ', 'da'], ['ぢ', 'ji (di)'], ['づ', 'zu (du)'], ['で', 'de'], ['ど', 'do']],
  ['b', ['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']]
];
const HANDAKUON = [
  ['p', ['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']]
];
const YOON = [
  ['ky', ['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo']],
  ['sh', ['しゃ', 'sha'], ['しゅ', 'shu'], ['しょ', 'sho']],
  ['ch', ['ちゃ', 'cha'], ['ちゅ', 'chu'], ['ちょ', 'cho']],
  ['ny', ['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo']],
  ['hy', ['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo']],
  ['my', ['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo']],
  ['ry', ['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo']],
  ['gy', ['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo']],
  ['j', ['じゃ', 'ja'], ['じゅ', 'ju'], ['じょ', 'jo']],
  ['dy', ['ぢゃ', 'ja (dya)'], ['ぢゅ', 'ju (dyu)'], ['ぢょ', 'jo (dyo)']],
  ['by', ['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo']],
  ['py', ['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo']]
];

const GROUPS = [
  { key: 'basic', name: 'Alapjelek', sub: 'gojúon', rows: GOJUON, cols: COLS },
  { key: 'dakuon', name: 'Zöngés', sub: 'dakuon', rows: DAKUON, cols: COLS },
  { key: 'handakuon', name: 'Félzöngés', sub: 'handakuon', rows: HANDAKUON, cols: COLS },
  { key: 'yoon', name: 'Összevont hangok', sub: 'jóon', rows: YOON, cols: YOON_COLS }
];
const SCRIPTS = { h: 'Hiragana', k: 'Katakana' };

// Gépelésnél elfogadott más átírások (kunrei-siki és gyakori változatok)
const ALT = {
  shi: ['si'], chi: ['ti'], tsu: ['tu'], fu: ['hu'], ji: ['zi'], wo: ['o'], n: ['nn', 'm'],
  sha: ['sya'], shu: ['syu'], sho: ['syo'], cha: ['tya', 'cya'], chu: ['tyu', 'cyu'], cho: ['tyo', 'cyo'],
  ja: ['zya', 'jya'], ju: ['zyu', 'jyu'], jo: ['zyo', 'jyo']
};
// Hasonló alakú jelek (rossz válasznak először ezekből választunk)
const LOOKALIKES = [
  'あお', 'いり', 'うら', 'きさち', 'こに', 'ぬめ', 'ねれわ', 'るろ', 'はほけ', 'まも', 'たな', 'すむ',
  'シツ', 'ソンリ', 'クケタ', 'ワウフラ', 'ノメ', 'コユロ', 'チテ', 'ナメヌス', 'ヲラ', 'セヤ', 'マムア', 'ルレ', 'エユ'
];

const toKatakana = s => [...s].map(c => String.fromCharCode(c.charCodeAt(0) + 0x60)).join('');
const primary = romaji => romaji.replace(/\s*\(.*\)$/, '');

function build() {
  const list = [];
  for (const script of ['h', 'k']) {
    for (const g of GROUPS) {
      g.rows.forEach(([rowKey, ...cells], row) => cells.forEach((cell, col) => {
        if (!cell) return;
        const [hira, romaji] = cell;
        const main = primary(romaji);
        const paren = (romaji.match(/\((.*)\)/) || [])[1];
        list.push({
          char: script === 'h' ? hira : toKatakana(hira), script, group: g.key, rowKey, row, col, romaji,
          // a hangzás kulcsa: azonos hangzásúak nem lehetnek egymás rossz válaszai (を: o)
          sound: hira === 'を' ? 'o' : main,
          accept: [...new Set([main, ...(paren ? [paren] : []), ...(ALT[main] || [])])]
        });
      }));
    }
  }
  return list;
}

const KANA = build();
const KANA_BY_CHAR = new Map(KANA.map(k => [k.char, k]));
const kanaOf = ch => KANA_BY_CHAR.get(ch) || null;
const kanaIn = (script, group) => KANA.filter(k => k.script === script && (!group || k.group === group));
const isWritable = ch => { const k = kanaOf(ch); return !!k && k.group !== 'yoon'; };
// A kana sora a táblában (ugyanaz az írás, csoport és sor), a tábla sorrendjében: か → か き く け こ
const rowOf = ch => { const k = kanaOf(ch); return k ? KANA.filter(x => x.script === k.script && x.group === k.group && x.row === k.row) : []; };

// Gépelt válasz: kisbetű, szóköz, kötőjel és aposztróf nélkül; a hosszú magánhangzó jele (ā) is egyszerűsödik
const normRomaji = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s'’\-.]/g, '');
const isAccepted = (k, typed) => k.accept.includes(normRomaji(typed));

// Rossz válaszok jelöltjei, a legjobbak elöl: hasonló alak, zöngés párja, ugyanaz a sor, ugyanaz az oszlop, többi
function distractorPool(k) {
  const same = KANA.filter(x => x.script === k.script && x.char !== k.char && x.sound !== k.sound);
  const look = LOOKALIKES.find(g => g.includes(k.char));
  const base = k.char.normalize('NFD')[0];
  const voiced = x => x.char.normalize('NFD')[0] === base && x.char.length === k.char.length;
  const tiers = [
    x => look && look.includes(x.char) && k.char.length === 1,
    voiced,
    x => x.group === k.group && x.rowKey === k.rowKey,
    x => x.group === k.group && x.col === k.col,
    x => x.group === k.group,
    () => true
  ];
  const out = [];
  for (const t of tiers) same.forEach(x => { if (!out.includes(x) && t(x)) out.push(x); });
  return out;
}

export { COLS, GROUPS, KANA, SCRIPTS, YOON_COLS, distractorPool, isAccepted, isWritable, kanaIn, kanaOf, normRomaji, primary, rowOf };
