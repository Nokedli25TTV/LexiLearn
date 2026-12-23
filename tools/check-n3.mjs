// LexiLearn – tools/check-n3.mjs (V13.178)
// Az N3 próbavizsga kérdésbankjának (n3/bank.json) gépi ellenőrzője: adatforma, szint, ismétlődés, furigana, hossz, a
// magyar szöveg, a célszó vagy a célszerkezet megléte, és hogy egyik szókincskérdés megoldása se látsszon máshol. A
// szabályok leírása: docs/N3-PROBAVIZSGA.md, 5. és 6. fejezet. A tests/n3-bank.test.js is ezt futtatja.
//
//   node tools/check-n3.mjs [fájl]         ellenőrzés és összesítés (hibánál 1-es kilépési kód)
//   node tools/check-n3.mjs --feladatlap   a kérdések kulcs nélkül, kevert válaszokkal (az újramegoldáshoz)
//
// Amit gép nem tud eldönteni (jó-e a mondat, tényleg csak egy jó válasz van-e), azt a kézi átnézés dönti el; annak a
// jegyzőkönyve adagonként egy fájl (docs/N3-ATNEZES-A.md, docs/N3-ATNEZES-B.md). Az ujjlenyomat köti össze a kettőt: ha egy kérdés szövege
// változik, a régi átnézése érvényét veszti, és a teszt jelez.
//
// Most az A adag (szókincs) öt és a B adag (nyelvtan) három feladattípusát ismeri. Más típusú kérdés, más szöveg és
// minden hanganyag hiba, amíg a szabályai nincsenek itt: így ellenőrizetlen adag nem kerülhet a bankba.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { findPattern, patternForms } from '../js/features/grammar-match.js';
import { ALL_WORDS, HU_BAD, KANJI, READING_EXCEPTIONS, derivable } from './reading-lib.mjs';
import { RUBY, kanjiView } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BANK_FILE = path.join(ROOT, 'n3', 'bank.json');

export const FIELDS = ['id', 'type', 'jp', 'a', 'wrong', 'hu', 'why', 'whyNot', 'src', 'level', 'status'];
export const STATUSES = ['lektoralatlan', 'lektoralt'];
export const GAP = '（　　）'; // a hiány
export const SLOTS = ' ＿＿ ＿＿ ★ ＿＿ '; // a mondat-összeállítás négy helye; a ★ mindig a harmadik
const textGap = n => `（${'１２３４５'[n - 1]}）`; // a szöveg számozott hiányai
const GAPS_PER_TEXT = 5;
const TEXT_LENGTH = [300, 400]; // jelben, a jó válaszokkal kitöltve
const DIALOG = /^A「[^「」]+[。？]」 B「[^「」]+[。？]」$/; // két megszólalás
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
  '間[ま]': 'いつの間にか: a kandzsiadatban csak あいだ, a kandzsi jegyzetében megvan',
  '間違[まちが]': '間違える: a 間 olvasata itt is ま',
  '焼[や]': '焼く, 焼きたて: a kandzsiadatban csak a teljes やく',
  '泣[な]': '泣く, 泣き出す: a kandzsiadatban csak a teljes なく',
  '日本人[にほんじん]': 'a 日 olvasata itt に, mint a 日本 szóban'
};
const readable = (kanji, reading) => {
  const key = `${kanji}[${reading}]`;
  return derivable(kanji, reading) || key in READING_EXCEPTIONS || key in N3_READINGS;
};

/* ── Szerkezetek ───────────────────────────────────────── */
// A grammar_n3.js szerkezetei, a kérdés src mezőjének alakjában: témakör:minta, furigana nélkül (ido:～たびに)
const grammarCtx = vm.createContext({});
vm.runInContext(readFileSync(path.join(ROOT, 'grammar_n3.js'), 'utf8') + '\n;this.G=GRAMMAR_N3;', grammarCtx);
export const GRAMMAR = new Map(grammarCtx.G.flatMap(t => t.points.map(p => [`${t.id}:${kanjiView(p.pattern)}`, p.pattern])));
// Benne van-e a szerkezet a mondatban; a tagadó végű minta udvarias alakban is állhat (わけではない → わけではありません)
const hasPattern = (sentence, src) => {
  const forms = patternForms(GRAMMAR.get(src));
  return !!findPattern(sentence, [...forms, ...forms.filter(f => f.endsWith('ない')).map(f => f.replace(/ない$/, 'ありません'))]);
};

/* ── A kérdés szövegei ─────────────────────────────────── */
export const optionsOf = q => [q.a, ...q.wrong];
export const plain = s => kanjiView(s).replace(/[{}]/g, ''); // furigana és aláhúzás nélkül, ahogy a papíron állna
const gapNo = q => Number(q.id.at(-1)); // n3-gt-001-3: a szöveg harmadik hiánya
const textJp = t => t.text.map(p => p.jp).join('');
// A kérdés mondatai a jó válasszal kitöltve (a szöveg kérdéséhez a hiány mondata a szövegben van)
export function sentencesOf(q) {
  if (q.type === 'usage') return optionsOf(q);
  if (q.type === 'grammar_order') return [q.jp.replace(SLOTS, q.order.join(''))];
  return q.jp ? [q.jp.replace(GAP, q.a)] : [];
}
const underlined = q => { const m = [...q.jp.matchAll(/\{([^{}]*)\}/g)]; return m.length === 1 ? m[0][1] : null; };
// A látható tartalom ujjlenyomata: az átnézési jegyzőkönyv ezzel azonosítja, melyik szövegre vonatkozik. A szöveg
// kérdéséhez a cím és az egész szöveg is hozzátartozik, a mondat-összeállításhoz a négy darab sorrendje.
export function fingerprint(q, texts = []) {
  const t = q.text && texts.find(x => x.id === q.text);
  const shown = t ? [t.title, ...t.text.map(p => p.jp)] : q.jp;
  return sha(JSON.stringify([q.type, shown, q.a, q.wrong, ...(q.order ? [q.order] : [])])).slice(0, 8);
}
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

// 文法形式の判断: a hiányzó alak, mondatban vagy két megszólalásban
function grammarForm(q, err) {
  if (count(q.jp, GAP) !== 1) return err(`pontosan egy hiány kell: ${GAP}`);
  if (/[「」]/.test(q.jp) && !DIALOG.test(q.jp)) err(`a párbeszéd alakja A「…。」 B「…。」: ${q.jp}`);
}

// 文の組み立て: négy darab, ebből a ★ helyére kerülő a kulcs
function grammarOrder(q, err) {
  if (count(q.jp, SLOTS) !== 1 || /[＿★]/.test(q.jp.replace(SLOTS, ''))) return err(`pontosan négy hely kell, a harmadik a ★:${SLOTS}`);
  if (q.jp.startsWith(SLOTS)) err('a négy hely előtt is álljon szöveg');
  if (count(sentencesOf(q)[0], '。') + count(sentencesOf(q)[0], '？') !== 1) err('a feladat egyetlen mondat legyen');
  if ([...q.order].sort().join('\n') !== optionsOf(q).sort().join('\n')) err(`a sorrend négy darabja nem a négy válasz: ${q.order.join('、')}`);
  if (q.order[2] !== q.a) err(`a ★ helyén a sorrend szerint nem a kulcs áll: ${q.order[2]} / ${q.a}`);
}

// 文章の文法: egy szöveg számozott hiánya; a szöveget a checkText nézi
function grammarText(q, err, texts) {
  const t = texts.find(x => x?.id === q.text);
  if (!t) return err(`nincs ilyen szöveg: ${q.text}`);
  if (!q.id.startsWith(`${q.text}-`)) err(`az azonosító nem a szövegé: ${q.text}`);
}

// A nyelvtani kérdések mezői: a sorrendnél plusz order, a szövegnél text van a mondat és a fordítás helyett
const ORDER_FIELDS = FIELDS.flatMap(f => (f === 'wrong' ? [f, 'order'] : [f]));
const TEXT_FIELDS = FIELDS.flatMap(f => (f === 'jp' ? ['text'] : f === 'hu' ? [] : [f]));

// pre: az azonosító betűjele; n: ennyi kell egy vizsgához; len: a mondat hossza jelben, a jó válasszal kitöltve;
// grammar: a célja szerkezet, nem szó
export const TYPES = {
  kanji_read: { pre: 'kr', n: 8, len: [15, 35], check: kanjiRead },
  orthography: { pre: 'or', n: 6, len: [15, 35], check: orthography },
  context: { pre: 'ct', n: 11, len: [20, 40], check: context },
  paraphrase: { pre: 'pa', n: 5, len: [15, 35], check: paraphrase },
  usage: { pre: 'us', n: 5, len: [20, 40], check: usage },
  grammar_form: { pre: 'gf', n: 13, len: [20, 50], check: grammarForm, grammar: true },
  grammar_order: { pre: 'go', n: 5, len: [25, 50], check: grammarOrder, grammar: true, fields: ORDER_FIELDS },
  grammar_text: { pre: 'gt', n: 5, check: grammarText, grammar: true, fields: TEXT_FIELDS }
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
  if (!Object.hasOwn(TYPES, q.type)) { err(`ismeretlen feladattípus: ${q.type}`); return false; }
  const fields = TYPES[q.type].fields || FIELDS;
  if (Object.keys(q).join() !== fields.join()) { err(`a mezők sora nem ${fields.join(', ')}: ${Object.keys(q).join(', ')}`); return false; }
  for (const k of ['wrong', 'whyNot']) if (!Array.isArray(q[k]) || q[k].length !== 3) { err(`pontosan három elem kell: ${k}`); return false; }
  if (q.order && (!Array.isArray(q.order) || q.order.length !== 4)) { err('pontosan négy darab kell: order'); return false; }
  const strings = fields.flatMap(k => [].concat(q[k]).map(s => [k, s]));
  const bad = strings.filter(([, s]) => typeof s !== 'string' || !s || s !== s.trim() || / {2}/.test(s) || s !== s.normalize('NFC'));
  for (const [k, s] of bad) err(`üres vagy hibás szöveg (${k}): ${s}`);
  return !bad.length;
}

function targetWord(q, err) {
  if (!['N3', 'N4'].includes(q.level)) err(`a célszó szintje csak N3 vagy N4 lehet: ${q.level}`);
  if (!byKana.has(q.src)) err(`a célszó nincs a szókincsben: ${q.src}`);
  else if (!byKana.get(q.src).some(w => w.jlpt === q.level)) err(`a célszó szintje nem ${q.level} a szókincsben: ${q.src}`);
}
// A célszerkezet a grammar_n3.js-ben van, tehát N3-as, és a kitöltött mondatban tényleg ott áll
function targetPattern(q, err, texts) {
  if (q.level !== 'N3') err(`a célszerkezet szintje csak N3 lehet: ${q.level}`);
  if (!GRAMMAR.has(q.src)) return err(`a célszerkezet nincs a grammar_n3.js-ben: ${q.src}`);
  const gap = q.text && textGap(gapNo(q));
  const from = q.text ? (texts.find(t => t?.id === q.text)?.text || []).filter(p => p.jp.includes(gap)).map(p => p.jp.replace(gap, q.a)) : sentencesOf(q);
  if (!from.some(s => hasPattern(s, q.src))) err(`a célszerkezet nincs a kitöltött mondatban: ${q.src}`);
}

const huText = (s, err) => {
  if (HU_BAD.test(s)) err(`gondolatjel, felkiáltójel vagy emodzsi: ${s}`);
  if (!HU_END.test(s)) err(`a magyar szöveg nem mondatvéggel zárul: ${s}`);
};
const translation = (s, err) => { if (!HU_START.test(s) || /[ぁ-ヺ㐀-鿿]/.test(s)) err(`a fordítás nagybetűs, tisztán magyar mondat legyen: ${s}`); };

function common(q, err, texts) {
  const t = TYPES[q.type];
  const tail = q.text ? '-[1-5]' : '';
  if (!new RegExp(`^n3-${t.pre}-\\d{3}${tail}$`).test(q.id)) err(`az azonosító nem n3-${t.pre}-000${q.text ? '-1' : ''} alakú`);
  if (!STATUSES.includes(q.status)) err(`ismeretlen állapot: ${q.status}`);
  if (t.grammar) targetPattern(q, err, texts); else targetWord(q, err);
  if (new Set(optionsOf(q).map(kanjiView)).size !== 4) err('ismétlődő válasz');
  if (new Set(q.whyNot).size !== 3) err('ismétlődő indoklás');
  if (/[{}（）]/.test(optionsOf(q).join(''))) err('a válaszban nem állhat aláhúzás vagy hiány');

  // Japán szöveg: szint, furigana, hossz. Az írásmód rossz válaszaiban N3 fölötti kandzsi is állhat, de ismert legyen.
  const loose = q.type === 'orthography' ? q.wrong : [];
  for (const s of [q.jp, ...optionsOf(q)].filter(Boolean)) {
    furigana(s, err, true);
    if (!loose.includes(s)) kanjiLevel(s, err);
    else for (const c of kanjiOf(s)) if (!KANJI.has(c)) err(`a kandzsi nincs a kandzsiadatban: ${c}`);
  }
  for (const s of sentencesOf(q)) {
    const n = plain(s).length;
    if (!SENTENCE_END.test(s) && !DIALOG.test(s)) err(`a mondat nem 。 vagy ？ jellel zárul: ${s}`);
    if (n < t.len[0] || n > t.len[1]) err(`a mondat hossza ${n} jel, ${t.len.join('–')} kell: ${plain(s)}`);
  }

  // Magyar szöveg
  for (const s of [q.hu, q.why, ...q.whyNot].filter(Boolean)) { huText(s, err); furigana(s, err, false); }
  if (q.hu) translation(q.hu, err);
}

/* ── Szövegek ──────────────────────────────────────────── */
// Az öthiányos szöveg: ugyanaz a forma, mint a leckék olvasmánya, öt számozott hiánnyal, mindegyikhez egy kérdéssel
function checkText(t, items, err) {
  const TEXT = ['id', 'title', 'titleHu', 'text', 'words'];
  if (!t || typeof t !== 'object' || Object.keys(t).join() !== TEXT.join()) return err(`a szöveg mezőinek sora nem ${TEXT.join(', ')}`);
  if (!/^n3-gt-\d{3}$/.test(t.id)) return err('ilyen szöveghez még nincs ellenőrző szabály, csak az öthiányoshoz: n3-gt-000');
  if (!Array.isArray(t.words) || t.words.length) err('a szómagyarázatnak (words) még nincs ellenőrző szabálya');
  if (!Array.isArray(t.text) || !t.text.length) return err('a szöveg üres');
  for (const p of t.text) {
    if (!/^jp,hu(,par)?$/.test(Object.keys(p || {}).join()) || typeof p.jp !== 'string' || typeof p.hu !== 'string' || ('par' in p && p.par !== true)) return err('egy mondat mezői: jp, hu és új bekezdésnél par: true');
    if (!SENTENCE_END.test(p.jp)) err(`a mondat nem 。 vagy ？ jellel zárul: ${p.jp}`);
    huText(p.hu, err);
  }
  for (const s of [t.title, ...t.text.map(p => p.jp)]) { furigana(s, err, true); kanjiLevel(s, err); }
  for (const s of [t.titleHu, ...t.text.map(p => p.hu)]) translation(s, err);

  const whole = textJp(t);
  const marks = [...Array(GAPS_PER_TEXT).keys()].map(i => textGap(i + 1));
  if ((whole.match(/（[^）]*）/g) || []).join('') !== marks.join('')) err(`a hiányok sorban, egyszer-egyszer kellenek: ${marks.join('')}`);
  const own = items.filter(q => q.text === t.id);
  if (own.map(gapNo).join('') !== marks.map((_, i) => i + 1).join('')) return err(`a szövegnek ${GAPS_PER_TEXT} kérdése legyen, a hiányok sorrendjében: ${own.map(q => q.id).join(', ')}`);
  const n = plain(own.reduce((s, q) => s.replace(textGap(gapNo(q)), q.a), whole)).length;
  if (n < TEXT_LENGTH[0] || n > TEXT_LENGTH[1]) err(`a szöveg hossza ${n} jel, ${TEXT_LENGTH.join('–')} kell`);
}

/* ── Az egész bank ─────────────────────────────────────── */
// Az olvasat-kérdés szavának olvasata, illetve az írásmód-kérdés szavának kandzsis alakja más kérdésben nem látszhat
function leaks(items, texts, err) {
  const visible = q => [...(q.text ? texts.find(t => t?.id === q.text)?.text?.map(p => p.jp) || [] : [q.jp]), ...optionsOf(q)];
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
  if (bank.audio.length) err('bank', 'hanganyaghoz még nincs ellenőrző szabály');

  const good = [];
  const ids = new Set(), seen = new Map(), srcs = new Map();
  bank.items.forEach((q, i) => {
    const id = q?.id || `${i + 1}. kérdés`;
    if (ids.has(id)) err(id, 'ismétlődő azonosító');
    ids.add(id);
    if (!shape(q, m => err(id, m))) return;
    good.push(q);
    counts[q.type]++;
    common(q, m => err(id, m), bank.texts);
    TYPES[q.type].check(q, m => err(id, m), bank.texts);
    for (const s of sentencesOf(q).map(plain)) { if (seen.has(s)) err(id, `ismétlődő mondat (${seen.get(s)}): ${s}`); seen.set(s, id); }
    // Egy szó feladattípusonként, egy szerkezet a három nyelvtani típusban együtt is csak egyszer lehet cél
    const { grammar } = TYPES[q.type];
    const key = grammar ? q.src : `${q.type}:${q.src}`;
    if (srcs.has(key)) err(id, `ugyanez a ${grammar ? 'célszerkezet' : 'célszó ebben a feladattípusban'} már szerepel (${srcs.get(key)}): ${q.src}`);
    srcs.set(key, id);
  });
  bank.texts.forEach((t, i) => {
    const id = t?.id || `${i + 1}. szöveg`;
    if (ids.has(id)) err(id, 'ismétlődő azonosító');
    ids.add(id);
    checkText(t, good, m => err(id, m));
  });
  for (const t of Object.keys(TYPES)) {
    const n4 = good.filter(q => q.type === t && q.level === 'N4').length;
    if (n4 * 5 > counts[t]) err('bank', `túl sok N4-es célszó (${t}): ${n4} / ${counts[t]}, legfeljebb minden ötödik lehet`);
  }
  leaks(good, bank.texts, err);
  return { errors, counts };
}

/* ── Fájl, feladatlap, parancssor ──────────────────────── */
export const loadBank = (file = BANK_FILE) => JSON.parse(readFileSync(file, 'utf8'));
// A bank kötött szövege: egy kérdés egy sor, hogy a változás a verziókezelőben kérdésenként olvasható legyen
const listText = (name, list) => `"${name}": [${list.length ? `\n${list.map(x => JSON.stringify(x)).join(',\n')}\n` : ''}]`;
export const bankText = bank => `{\n${['items', 'texts', 'audio'].map(k => listText(k, bank[k])).join(',\n')}\n}\n`;

// A kérdések kulcs nélkül: az aláhúzott rész 【…】, a furigana 漢字[かな]; a szöveg az első kérdése előtt áll
export function sheet({ items, texts }) {
  const shown = new Set();
  const head = q => {
    if (!q.text) return `${q.id}  ${q.jp.replace('{', '【').replace('}', '】')}`;
    const t = texts.find(x => x.id === q.text), first = !shown.has(q.text);
    shown.add(q.text);
    const body = first ? `${t.id}  ${t.title}\n${t.text.map(p => (p.par ? '\n' : '') + p.jp).join('')}\n\n` : '';
    return `${body}${q.id}  ${textGap(gapNo(q))}`;
  };
  return items.map(q => [head(q), ...sheetOptions(q).map((o, i) => `   ${i + 1}. ${o}`)].join('\n')).join('\n\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find(a => !a.startsWith('--'));
  const bank = loadBank(file ? path.resolve(file) : BANK_FILE);
  if (args.includes('--feladatlap')) console.log(sheet(bank));
  else {
    const { errors, counts } = checkBank(bank);
    for (const e of errors) console.error(`HIBA  ${e}`);
    console.log(`N3 kérdésbank: ${Object.entries(counts).map(([t, n]) => `${t} ${n}`).join(', ')}; hiba: ${errors.length}`);
    if (errors.length) process.exitCode = 1;
  }
}
