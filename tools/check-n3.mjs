// LexiLearn – tools/check-n3.mjs (V13.178)
// Az N3 próbavizsga kérdésbankjának (n3/bank.json) gépi ellenőrzője: adatforma, szint, ismétlődés, furigana, hossz, a
// magyar szöveg, és hogy egyik szókincskérdés se árulja el egy másik megoldását. A szabályok leírása:
// docs/N3-PROBAVIZSGA.md, 5. és 6. fejezet. A tests/n3-bank.test.js is ezt futtatja.
//
//   node tools/check-n3.mjs [fájl]         ellenőrzés és összesítés (hibánál 1-es kilépési kód)
//   node tools/check-n3.mjs --feladatlap   a kérdések kulcs nélkül, kevert válaszokkal (az újramegoldáshoz)
//
// Amit gép nem tud eldönteni (jó-e a mondat, tényleg csak egy jó válasz van-e), azt a kézi átnézés dönti el; annak a
// jegyzőkönyve adagonként egy fájl (docs/N3-ATNEZES-A.md). Az ujjlenyomat köti össze a kettőt: ha egy kérdés szövege
// változik, a régi átnézése érvényét veszti, és a teszt jelez.
//
// Most az A adag (szókincs) öt feladattípusát ismeri. Más típusú kérdés, szöveg vagy hanganyag hiba, amíg a szabályai
// nincsenek itt: így ellenőrizetlen adag nem kerülhet a bankba.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_WORDS, HU_BAD, KANJI, READING_EXCEPTIONS, derivable } from './reading-lib.mjs';
import { RUBY, kanjiView } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BANK_FILE = path.join(ROOT, 'n3', 'bank.json');

export const FIELDS = ['id', 'type', 'jp', 'a', 'wrong', 'hu', 'why', 'whyNot', 'src', 'level', 'status'];
export const STATUSES = ['lektoralatlan', 'lektoralt'];
export const GAP = '（　　）';
const EXAM_KANJI = new Set(['N5', 'N4', 'N3']); // furigana nélkül csak ilyen kandzsi állhat

const KANJI_RE = /[㐀-鿿々]/;
const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;
const SENTENCE_END = /[。？]$/;
const HU_START = /^[A-ZÁÉÍÓÖŐÚÜŰ]/;
const HU_END = /[.?]$/;
const kanjiOf = s => [...s].filter(c => KANJI_RE.test(c));
const count = (s, part) => s.split(part).length - 1;
const sha = s => createHash('sha1').update(s).digest('hex');

/* ── Szavak és alakjaik ────────────────────────────────── */
// Ami ragozáskor nem változik: igénél és い-melléknévnél az utolsó kana nélkül (疑う → 疑, まずしい → まずし). Főnévnél is
// levághat egy kanát (びょうどう → びょうど), ott csak enyhébb a vizsgálat.
export const stem = w => (w.length > 1 && /[うくぐすつぬぶむるい]$/.test(w) ? w.slice(0, -1) : w);
const okurigana = s => s.match(/[ぁ-ゖー]*$/)[0];
const head = s => s.slice(0, s.length - okurigana(s).length);
const byKana = new Map();
for (const w of ALL_WORDS) for (const k of w.kana.split('/')) byKana.set(k, [...(byKana.get(k) || []), w]);
const writingsOf = w => (w.kanji || '').split('・').filter(Boolean);
// Egy célszó szótári alakjai: a kanája és a szókincsben álló kandzsis írásmódjai
const formsOf = src => [...new Set([src, ...(byKana.get(src) || []).flatMap(writingsOf)])];
const startsWithWord = (text, src) => formsOf(src).some(f => kanjiView(text).startsWith(stem(f)));
// A kandzsis rész a célszóé-e (ha a szókincsben van kandzsis írásmódja)
const writtenAs = (src, base) => { const f = formsOf(src).filter(x => KANJI_RE.test(x)); return !f.length || f.some(x => head(x) === base); };
// Kézzel írt kivételek, indoklással: a kandzsiadatból hiányzó vagy ott csak a teljes alakkal álló olvasatok
export const N3_READINGS = {
  '締[し]': '締める: a kandzsiadatban csak a teljes しめる',
  '軽[かる]': '軽い: a kandzsiadatban csak a teljes かるい',
  '間[ま]': 'いつの間にか: a kandzsiadatban csak あいだ, a kandzsi jegyzetében megvan'
};
const readable = (kanji, reading) => {
  const key = `${kanji}[${reading}]`;
  return derivable(kanji, reading) || key in READING_EXCEPTIONS || key in N3_READINGS;
};

/* ── A kérdés szövegei ─────────────────────────────────── */
export const optionsOf = q => [q.a, ...q.wrong];
export const sentencesOf = q => (q.type === 'usage' ? optionsOf(q) : [q.jp]);
export const plain = s => kanjiView(s).replace(/[{}]/g, ''); // furigana és aláhúzás nélkül, ahogy a papíron állna
const underlined = q => { const m = [...q.jp.matchAll(/\{([^{}]*)\}/g)]; return m.length === 1 ? m[0][1] : null; };
// A látható tartalom ujjlenyomata: az átnézési jegyzőkönyv ezzel azonosítja, melyik szövegre vonatkozik
export const fingerprint = q => sha(JSON.stringify([q.type, q.jp, q.a, q.wrong])).slice(0, 8);
// A válaszok sorrendje a feladatlapon: állandó, de nem a bank sorrendje (ott a jó válasz az első)
export const sheetOptions = q => optionsOf(q).map(o => [sha(q.id + o), o]).sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(x => x[1]);

/* ── Típusonkénti szabályok ────────────────────────────── */
// Pontosan egy aláhúzott rész, hiány nélkül
function oneUnderline(q, err) {
  if (q.jp.includes(GAP)) err('hiány csak a hiányzó szó feladatában lehet');
  const u = underlined(q);
  if (!u || count(q.jp, '{') !== 1 || count(q.jp, '}') !== 1) { err('pontosan egy aláhúzott rész kell: {…}'); return null; }
  return u;
}

// 漢字読み: az aláhúzott kandzsis szó olvasata
function kanjiRead(q, err) {
  const u = oneUnderline(q, err); if (!u) return;
  if (!KANJI_RE.test(u) || u.includes('[')) return err('az aláhúzott szó kandzsival álljon, furigana nélkül');
  const oku = okurigana(u), base = head(u);
  for (const o of optionsOf(q)) {
    if (!KANA_ONLY.test(o)) err(`a válasz csak kana lehet: ${o}`);
    if (!o.endsWith(oku)) err(`a válasz végződése nem az aláhúzott szóé (${oku}): ${o}`);
  }
  if (!readable(base, q.a.slice(0, q.a.length - oku.length))) err(`az olvasat nem vezethető le a kandzsikból: ${base} ${q.a}`);
  if (!q.a.startsWith(stem(q.src)) || !writtenAs(q.src, base)) err(`az aláhúzott szó nem a célszó: ${u} ${q.a} / ${q.src}`);
  // Ugyanennek az írásmódnak a szókincsben álló bármely olvasata tilos rossz válaszként
  const accepted = ALL_WORDS.filter(w => writingsOf(w).some(f => head(f) === base)).flatMap(w => w.kana.split('/'));
  for (const o of q.wrong) if (accepted.some(k => o === k || (oku && o.startsWith(stem(k))))) err(`a rossz válasz a szó elfogadott olvasata: ${o}`);
}

// 表記: az aláhúzott kanás szó írásmódja
function orthography(q, err) {
  const u = oneUnderline(q, err); if (!u) return;
  if (!KANA_ONLY.test(u)) return err('az aláhúzott szó csak kanával állhat');
  const oku = okurigana(q.a);
  for (const o of optionsOf(q)) {
    if (!KANJI_RE.test(o) || o.includes('[')) err(`a válasz kandzsis alak legyen, furigana nélkül: ${o}`);
    if (okurigana(o) !== oku) err(`a válaszok végződése nem egyforma: ${o}`);
  }
  if (!u.endsWith(oku) || !readable(head(q.a), u.slice(0, u.length - oku.length))) err(`a jó írásmód olvasata nem az aláhúzott szó: ${q.a} ${u}`);
  if (!u.startsWith(stem(q.src)) || !writtenAs(q.src, head(q.a))) err(`az aláhúzott szó nem a célszó: ${u} ${q.a} / ${q.src}`);
}

// 文脈規定: a hiányzó szó
function context(q, err) {
  if (count(q.jp, GAP) !== 1) return err(`pontosan egy hiány kell: ${GAP}`);
  if (/[{}]/.test(q.jp)) err('aláhúzás a hiányzó szó feladatában nem lehet');
  for (const o of optionsOf(q)) if (kanjiView(q.jp).includes(kanjiView(o))) err(`a válasz a mondatban is szerepel: ${o}`);
  if (!startsWithWord(q.a, q.src)) err(`a jó válasz nem a célszó: ${q.a} / ${q.src}`);
}

// 言い換え類義: a legközelebbi jelentés
function paraphrase(q, err) {
  const u = oneUnderline(q, err); if (!u) return;
  if (!startsWithWord(u, q.src)) err(`az aláhúzott rész nem a célszó: ${u} / ${q.src}`);
  for (const o of optionsOf(q)) if (formsOf(q.src).some(f => kanjiView(o).includes(stem(f)))) err(`a válasz magát a célszót tartalmazza: ${o}`);
}

// 用法: egy szó, négy teljes mondat
function usage(q, err) {
  if (!formsOf(q.src).includes(kanjiView(q.jp))) err(`a kérdezett szó nem a célszó szótári alakja: ${q.jp} / ${q.src}`);
  for (const s of optionsOf(q)) if (count(kanjiView(s), stem(kanjiView(q.jp))) !== 1) err(`a szó nem pontosan egyszer szerepel: ${s}`);
}

// pre: az azonosító betűjele; n: ennyi kell egy vizsgához; len: a mondat hossza jelben, a jó válasszal kitöltve
export const TYPES = {
  kanji_read: { pre: 'kr', n: 8, len: [15, 35], check: kanjiRead },
  orthography: { pre: 'or', n: 6, len: [15, 35], check: orthography },
  context: { pre: 'ct', n: 11, len: [20, 40], check: context },
  paraphrase: { pre: 'pa', n: 5, len: [15, 35], check: paraphrase },
  usage: { pre: 'us', n: 5, len: [20, 40], check: usage }
};

/* ── Közös szabályok ───────────────────────────────────── */
// A furigana levezethető; a japán kérdésszövegben csak ott áll, ahol N3 fölötti kandzsi kéri
function furigana(s, err, needed) {
  for (const [, base, reading] of s.matchAll(RUBY)) {
    if (!readable(base, reading)) err(`a furigana nem vezethető le: ${base}[${reading}]`);
    if (needed && kanjiOf(base).every(c => EXAM_KANJI.has(KANJI.get(c)?.jlpt))) err(`fölösleges furigana (N5–N3 kandzsi): ${base}[${reading}]`);
  }
  if (/[[\]]/.test(s.replace(RUBY, ''))) err(`hibás furigana-jelölés: ${s}`);
}
function kanjiLevel(s, err) {
  for (const c of kanjiOf(s.replace(RUBY, ''))) {
    const lv = KANJI.get(c)?.jlpt;
    if (!EXAM_KANJI.has(lv)) err(`N3 fölötti kandzsi furigana nélkül: ${c} (${lv || 'nincs a kandzsiadatban'})`);
  }
}

// Az alak ellenőrzése; hamis, ha a többi szabály ezen a kérdésen nem futtatható
function shape(q, err) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) { err('nem kérdés'); return false; }
  if (Object.keys(q).join() !== FIELDS.join()) { err(`a mezők sora nem ${FIELDS.join(', ')}: ${Object.keys(q).join(', ')}`); return false; }
  if (!TYPES[q.type]) { err(`ismeretlen feladattípus: ${q.type}`); return false; }
  for (const k of ['wrong', 'whyNot']) if (!Array.isArray(q[k]) || q[k].length !== 3) { err(`pontosan három elem kell: ${k}`); return false; }
  const strings = FIELDS.flatMap(k => [].concat(q[k]).map(s => [k, s]));
  const bad = strings.filter(([, s]) => typeof s !== 'string' || !s || s !== s.trim() || / {2}/.test(s) || s !== s.normalize('NFC'));
  for (const [k, s] of bad) err(`üres vagy hibás szöveg (${k}): ${s}`);
  return !bad.length;
}

function common(q, err) {
  const t = TYPES[q.type];
  if (!new RegExp(`^n3-${t.pre}-\\d{3}$`).test(q.id)) err(`az azonosító nem n3-${t.pre}-000 alakú`);
  if (!STATUSES.includes(q.status)) err(`ismeretlen állapot: ${q.status}`);
  if (!['N3', 'N4'].includes(q.level)) err(`a célszó szintje csak N3 vagy N4 lehet: ${q.level}`);
  if (!byKana.has(q.src)) err(`a célszó nincs a szókincsben: ${q.src}`);
  else if (!byKana.get(q.src).some(w => w.jlpt === q.level)) err(`a célszó szintje nem ${q.level} a szókincsben: ${q.src}`);
  if (new Set(optionsOf(q).map(kanjiView)).size !== 4) err('ismétlődő válasz');
  if (new Set(q.whyNot).size !== 3) err('ismétlődő indoklás');
  if (/[{}（）]/.test(optionsOf(q).join(''))) err('a válaszban nem állhat aláhúzás vagy hiány');

  // Japán szöveg: szint, furigana, hossz. Az írásmód rossz válaszaiban N3 fölötti kandzsi is állhat, de ismert legyen.
  const loose = q.type === 'orthography' ? q.wrong : [];
  for (const s of [q.jp, ...optionsOf(q)]) {
    furigana(s, err, true);
    if (!loose.includes(s)) kanjiLevel(s, err);
    else for (const c of kanjiOf(s)) if (!KANJI.has(c)) err(`a kandzsi nincs a kandzsiadatban: ${c}`);
  }
  for (const s of sentencesOf(q)) {
    const n = plain(s.replace(GAP, q.a)).length;
    if (!SENTENCE_END.test(s)) err(`a mondat nem 。 vagy ？ jellel zárul: ${s}`);
    if (n < t.len[0] || n > t.len[1]) err(`a mondat hossza ${n} jel, ${t.len.join('–')} kell: ${plain(s)}`);
  }

  // Magyar szöveg
  for (const s of [q.hu, q.why, ...q.whyNot]) {
    if (HU_BAD.test(s)) err(`gondolatjel, felkiáltójel vagy emodzsi: ${s}`);
    if (!HU_END.test(s)) err(`a magyar szöveg nem mondatvéggel zárul: ${s}`);
    furigana(s, err, false);
  }
  if (!HU_START.test(q.hu) || /[ぁ-ヺ㐀-鿿]/.test(q.hu)) err(`a fordítás nagybetűs, tisztán magyar mondat legyen: ${q.hu}`);
}

/* ── Az egész bank ─────────────────────────────────────── */
// A szókincsrész egy lapon van: az olvasat-kérdés szavának olvasata, illetve az írásmód-kérdés szavának kandzsis alakja
// más kérdésben nem látszhat.
function leaks(items, err) {
  const visible = q => [q.jp, ...optionsOf(q)];
  for (const q of items) {
    const u = q.type === 'kanji_read' ? underlined(q) : null;
    if (q.type === 'kanji_read' && u) {
      for (const o of items) if (o !== q) for (const s of visible(o)) {
        const ruby = [...s.matchAll(RUBY)].some(m => m[1] === head(u) && q.a.startsWith(m[2]));
        if (ruby || [q.a, q.src].some(k => s.includes(k))) err(q.id, `a megoldása (${q.a}) látszik itt: ${o.id}`);
      }
    }
    if (q.type === 'orthography') {
      const forms = [q.a, ...formsOf(q.src).filter(f => KANJI_RE.test(f) && head(f) === head(q.a))];
      for (const o of items) if (o !== q) for (const s of visible(o)) {
        if (forms.some(f => kanjiView(s).includes(f))) err(q.id, `a megoldása (${q.a}) látszik itt: ${o.id}`);
      }
    }
  }
}

export function checkBank(bank) {
  const errors = [];
  const err = (id, msg) => { const line = `${id}: ${msg}`; if (!errors.includes(line)) errors.push(line); };
  const counts = Object.fromEntries(Object.keys(TYPES).map(t => [t, 0]));
  if (Object.keys(bank || {}).join() !== 'items,texts,audio' || ![bank.items, bank.texts, bank.audio].every(Array.isArray)) {
    err('bank', 'a felső szint három lista: items, texts, audio');
    return { errors, counts };
  }
  if (bank.texts.length || bank.audio.length) err('bank', 'szöveghez és hanganyaghoz még nincs ellenőrző szabály');

  const good = [];
  const ids = new Set(), seen = new Map(), srcs = new Map();
  bank.items.forEach((q, i) => {
    const id = q?.id || `${i + 1}. kérdés`;
    if (ids.has(id)) err(id, 'ismétlődő azonosító');
    ids.add(id);
    if (!shape(q, m => err(id, m))) return;
    good.push(q);
    counts[q.type]++;
    common(q, m => err(id, m));
    TYPES[q.type].check(q, m => err(id, m));
    for (const s of sentencesOf(q).map(plain)) { if (seen.has(s)) err(id, `ismétlődő mondat (${seen.get(s)}): ${s}`); seen.set(s, id); }
    const key = `${q.type}:${q.src}`;
    if (srcs.has(key)) err(id, `ugyanez a célszó ebben a feladattípusban már szerepel (${srcs.get(key)}): ${q.src}`);
    srcs.set(key, id);
  });
  for (const t of Object.keys(TYPES)) {
    const n4 = good.filter(q => q.type === t && q.level === 'N4').length;
    if (n4 * 5 > counts[t]) err('bank', `túl sok N4-es célszó (${t}): ${n4} / ${counts[t]}, legfeljebb minden ötödik lehet`);
  }
  leaks(good, err);
  return { errors, counts };
}

/* ── Fájl, feladatlap, parancssor ──────────────────────── */
export const loadBank = (file = BANK_FILE) => JSON.parse(readFileSync(file, 'utf8'));
// A bank kötött szövege: egy kérdés egy sor, hogy a változás a verziókezelőben kérdésenként olvasható legyen
const listText = (name, list) => `"${name}": [${list.length ? `\n${list.map(x => JSON.stringify(x)).join(',\n')}\n` : ''}]`;
export const bankText = bank => `{\n${['items', 'texts', 'audio'].map(k => listText(k, bank[k])).join(',\n')}\n}\n`;

// A kérdések kulcs nélkül: az aláhúzott rész 【…】, a furigana 漢字[かな]
export const sheet = items => items.map(q => [
  `${q.id}  ${q.jp.replace('{', '【').replace('}', '】')}`,
  ...sheetOptions(q).map((o, i) => `   ${i + 1}. ${o}`)
].join('\n')).join('\n\n');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find(a => !a.startsWith('--'));
  const bank = loadBank(file ? path.resolve(file) : BANK_FILE);
  if (args.includes('--feladatlap')) console.log(sheet(bank.items));
  else {
    const { errors, counts } = checkBank(bank);
    for (const e of errors) console.error(`HIBA  ${e}`);
    console.log(`N3 kérdésbank: ${Object.entries(counts).map(([t, n]) => `${t} ${n}`).join(', ')}; hiba: ${errors.length}`);
    if (errors.length) process.exitCode = 1;
  }
}
