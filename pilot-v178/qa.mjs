// LexiLearn – pilot-v178/qa.mjs (V13.178 pilot)
// Az 1. kapu (technikai ellenőrzés) és a 3. kapu gépi előszűrése az öt új szövegre. A repó saját ellenőrzőjét
// használja (tools/build-reading.mjs, tools/reading-lib.mjs, js/reading/text.js), ugyanazokkal a szabályokkal,
// amelyekkel a kiadásban a reading-src/ fut. A tanulói előszűrés a V13.176 pilot qa.mjs-éből való, a 25–48.
// lecke itt használt szerkezeteivel bővítve. Jelez, nem dönt: a lektor és a tanuló mondja meg, valóban gond-e.
//
// Futtatás a repó gyökeréből:
//   node pilot-v178/qa.mjs            összesítő a képernyőre, és két fájl a pilot-v178/ mappába:
//     qa-kimenet.txt                  ugyanez az összesítő
//     jelentes-lista.txt              a kézi jelentés-ellenőrzés listája (a technikai ellenőrzés kötelező lépése,
//                                     döntés: 2026-12-16); az átnézés eredménye: jelentes-ellenorzes.md
// Csak olvas: a reading/ és a reading_index.js nem változik. Hiba esetén a kilépési kód 1.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSources, indexSource, jsonText, SRC, OUT, INDEX_FILE } from '../tools/build-reading.mjs';
import { ALL_WORDS, UNTAUGHT_SENSES, LESSON_EXCEPTIONS, kanaSplits, wordCount, isLongChapter } from '../tools/reading-lib.mjs';
import { FUNC, PUNCT, kanaView, kanjiView, surf, lemmaOf, kanaText, kanjiText } from '../js/reading/text.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PILOT_SRC = path.join(HERE, 'src');

/* ── A szint forrása az app saját beosztása: N5 = 1–24. lecke (és K1–K4), N4 = 25–48. lecke (és K5–K8) ── */
export const lessonLevel = l => {
  const n = +l.slice(1);
  if (l[0] === 'k') return n <= 4 ? 'N5' : 'N4';
  return n <= 24 ? 'N5' : 'N4';
};

/* ── Nyelvtani minták ──────────────────────────────────────
   A bekezdés kana nézetét egységenként | választja el: |きょう|は|あさ|...
   lesson: ahol az app tanítja (a course_index.js pontjai alapján, kézzel kikeresve; l16 #4 = 16. lecke 4. pontja).
   A lista csak a felsorolt szerkezeteket ismeri fel; nem nyelvtani elemző.                                     */
export const GRAMMAR = [
  // N5 (1–24. lecke, K1–K4); a V13.176 pilot listája
  { id: 'teiru', name: '～ている (folyamat, állapot)', re: /[てで]い(ます|ました|る|た|ない|ません|ませんでした|て)/, lesson: 'l12' },
  { id: 'te-seq', name: 'て-alak, majd a következő cselekvés', re: /[てで]\|、/, lesson: 'l9' },
  { id: 'kute', name: 'い-melléknév くて', re: /くて\|/, lesson: 'l9' },
  { id: 'tai', name: '～たい', re: /[きしちにひみりいぎびじ](たい|たかった)(\||$)/, lesson: 'l8' },
  { id: 'tekudasai', name: '～てください', re: /[てで]ください/, lesson: 'l10' },
  { id: 'yori', name: 'より (összehasonlítás)', re: /\|より\|/, lesson: 'l10' },
  { id: 'ndesu', name: '～んです', re: /\|んです/, lesson: 'l11' },
  { id: 'ageru', name: 'あげる (ad valakinek)', re: /\|あげ(ます|ました|る|た)\|/, lesson: 'l13' },
  { id: 'kureru', name: 'くれる / もらう', re: /\|(くれ(ます|ました|る|た)|もら(い|う|っ))/, lesson: 'l13' },
  { id: 'node', name: '～ので', re: /\|ので\|/, lesson: 'l13' },
  { id: 'to-omou', name: '～と思う', re: /と\|おも(い|う|っ)/, lesson: 'l14' },
  { id: 'tsumori', name: '～つもり', re: /\|つもり\|/, lesson: 'l14' },
  { id: 'atode', name: '～あとで', re: /あと\|で\|/, lesson: 'l14' },
  { id: 'deshou', name: '～でしょう', re: /でしょう/, lesson: 'l15' },
  { id: 'teshimau', name: '～てしまう', re: /[てで]しま/, lesson: 'l15' },
  { id: 'tari', name: '～たり～たりする', re: /(たり|だり)\|/, lesson: 'l15' },
  { id: 'temoii', name: '～てもいい', re: /(?<!と)[てで]\|?も\|?いい/, lesson: 'l15' }, // a とても いい nem az
  { id: 'o-kudasai', name: 'お～ください (udvarias kérés)', re: /お[ぁ-ゖ]+ください/, lesson: 'l16' },
  { id: 'kotogadekiru', name: '～ことができる', re: /こと\|が\|でき/, lesson: 'l16' },
  { id: 'toki', name: '～とき', re: /\|とき\|/, lesson: 'l17' },
  { id: 'teha', name: '～てはいけない', re: /[てで]は\|?いけ/, lesson: 'l17' },
  { id: 'naru', name: '～く / ～に なる', re: /(く|に)\|な(り|る|っ)/, lesson: 'l18' },
  { id: 'kamo', name: '～かもしれない', re: /かもしれ/, lesson: 'l18' },
  { id: 'kotonisuru', name: '～ことにする (saját döntés)', re: /こと\|に\|(し(ます|ました|た|て)|する)/, lesson: 'l18' },
  { id: 'sashiageru', name: 'さしあげる', re: /さしあげ/, lesson: 'l18' },
  { id: 'shika', name: 'しか + tagadás', re: /\|しか\|/, lesson: 'l19' },
  { id: 'niwa', name: 'に は (kiemelés)', re: /\|に\|は\|/, lesson: 'l19' },
  { id: 'nakereba', name: '～なければならない', re: /なければ|なくては|なきゃ/, lesson: 'l19' },
  { id: 'teiku', name: '～ていく', re: /[てで]い(き|く|っ|こ)/, lesson: 'l19' },
  { id: 'toiu', name: 'A という B', re: /と\|いう\|/, lesson: 'l20' },
  { id: 'tearu', name: '～てある', re: /[てで]あ(り|る|っ)/, lesson: 'l21' },
  { id: 'quote', name: '「…」と言う / 聞く (idézet)', re: /」\|と\|/, lesson: 'l21' },
  { id: 'tte', name: '～って (idézet, hallomás)', re: /\|って\|/, lesson: 'l21' },
  { id: 'teageru', name: '～てあげる / くれる / もらう', re: /[てで](あげ|くれ|もら)/, lesson: 'l22' },
  { id: 'teoku', name: '～ておく', re: /[てで]お(き|く|い)/, lesson: 'l22' },
  { id: 'nagara', name: '～ながら', re: /ながら/, lesson: 'l22' },
  { id: 'tekudasaru', name: '～てくださる', re: /[てで]くださ(いま|った|る)/, lesson: 'l23' },
  { id: 'no-wo', name: 'ige + の + を / は / が', re: /(る|た|う|く|す|つ|む|ぶ|ぐ)\|の\|(を|は|が)\|/, lesson: 'l23' },
  { id: 'mou-num', name: 'もう + 一つ / 一度', re: /もう\|?(いっ|いち|ひと)/, lesson: 'l23' },
  { id: 'tekuru', name: '～てくる', re: /[ぁ-ゖ][てで]き(ます|ました|た)\|/, lesson: 'l24' },
  { id: 'okage', name: '～のおかげで', re: /おかげ\|で/, lesson: 'l24' },
  { id: 'no-q', name: 'rövid alak + の？', re: /\|の\|？/, lesson: 'k2' },
  { id: 'kana', name: '～かな', re: /\|かな\|/, lesson: 'k2' },
  { id: 'gurai', name: 'mennyiség + ぐらい', re: /\|(ぐらい|くらい)\|/, lesson: 'l5', note: 'az 5. leckében mellékesen, a 33. leckében külön pontként' },
  // N4 (25–48. lecke, K5–K8)
  { id: 'hazu', name: '～はず', re: /\|はず(\||で|だ)/, lesson: 'l25' }, // a はずかしい nem az
  { id: 'tara', name: '～たら', re: /[^あ](たら|だら)\|/, lesson: 'l26' },
  { id: 'ikou', name: 'szándékos alak (～よう, ～おう)', re: null, lesson: 'l26' },
  { id: 'you-omou', name: '～ようと思う', re: /(よう|おう|こう|そう|とう|のう|もう|ぼう|ごう|ろう)\|と\|おも/, lesson: 'l26' },
  { id: 'madeni', name: '～までに (határidő)', re: /\|まで\|に\|/, lesson: 'l26' },
  { id: 'kanou', name: 'ható alak', re: null, lesson: 'l27' },
  { id: 'ba', name: '～ば', re: /[えけせてねへめれげべ]ば\|/, lesson: 'l28' },
  { id: 'shi', name: '～し、', re: /\|し\|、/, lesson: 'l28' },
  { id: 'tokoro', name: '～ところです', re: /ところ\|?です/, lesson: 'l29' },
  { id: 'noni', name: '～のに', re: /\|のに\|/, lesson: 'l30' },
  { id: 'to-cond', name: 'szótári alak + と、…', re: /(る|う|く|す|つ|ぬ|む|ぶ|ぐ)\|と\|、/, lesson: 'l31' },
  { id: 'mieru', name: '見える / 聞こえる', re: /\|(みえ|きこえ)(ます|ました|る|た)/, lesson: 'l31' },
  { id: 'youda', name: '～ようです / ように', re: /(ようです|ような|ように)/, lesson: 'l31' },
  { id: 'kotoninaru', name: '～ことになる', re: /こと\|に\|な(り|る|っ)/, lesson: 'l32' },
  { id: 'kotoninatteiru', name: '～ことになっている (szabály)', re: /こと\|に\|なってい/, lesson: 'l32' },
  { id: 'temo', name: '～ても', re: /[ぁ-ゖ][てで]\|?も\|、/, lesson: 'l32' },
  { id: 'tame', name: '～ために', re: /ために/, lesson: 'l32' },
  { id: 'sou-look', name: '～そう (látszat)', re: null, lesson: 'l33' },
  { id: 'niyoruto', name: '～によると', re: /によると/, lesson: 'l34' },
  { id: 'sou-hear', name: '～そうです (hallomás)', re: /(る|た|だ|い|かった)\|そうです/, lesson: 'l34' },
  { id: 'rashii', name: '～らしい', re: /\|らしい/, lesson: 'l34' },
  { id: 'passive', name: 'szenvedő alak', re: null, lesson: 'l36' },
  { id: 'nikakete', name: '～から～にかけて', re: /にかけて/, lesson: 'l36' },
  { id: 'toii', name: '～といいですよ (tanács)', re: /\|と\|いい\|です/, lesson: 'l37' },
  { id: 'sonkei', name: 'tiszteleti igék (いらっしゃる, なさる)', re: /いらっしゃ|なさ[っいら]/, lesson: 'l38' },
  { id: 'sugiru', name: '～すぎる', re: /[ぁ-ゖ]すぎ/, lesson: 'l39' },
  { id: 'hajimeru', name: '～はじめる', re: /[ぁ-ゖ]はじめ(ます|ました|る|た|て)/, lesson: 'l40' },
  { id: 'tsuzukeru', name: '～つづける', re: /[ぁ-ゖ]つづけ/, lesson: 'l40' },
  { id: 'tehoshii', name: '～てほしい', re: /[てで]\|?ほしい/, lesson: 'k6' }
];

// Az ige u-hangja a- és e-hangra (ható alak: つかう → つかえる; szenvedő alak: おこなう → おこなわれる)
const U2E = { う: 'え', く: 'け', ぐ: 'げ', す: 'せ', つ: 'て', ぬ: 'ね', ぶ: 'べ', む: 'め', る: 'れ' };
const U2A = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' };
const U2O = { う: 'お', く: 'こ', ぐ: 'ご', す: 'そ', つ: 'と', ぬ: 'の', ぶ: 'ぼ', む: 'も', る: 'ろ' };
const isVerb = l => !!l && l !== '#' && /[うくぐすつぬぶむる]$/.test(l);
const isPotential = (s, l) => {
  if (!isVerb(l) || l.endsWith('る')) return false;
  const stem = l.slice(0, -1) + U2E[l.slice(-1)];
  return s.startsWith(stem) && /^(ます|ました|ません|る|ない|た|て)/.test(s.slice(stem.length));
};
const isPassive = (s, l) => {
  if (!isVerb(l)) return false;
  if (l.endsWith('する')) return s.startsWith(l.slice(0, -2) + 'され');
  if (l === 'くる') return s.startsWith('こられ');
  return s.startsWith(l.slice(0, -1) + U2A[l.slice(-1)] + 'れ') || (l.endsWith('る') && s.startsWith(l.slice(0, -1) + 'られ'));
};
const isVolitional = (s, l) => {
  if (!isVerb(l) || s === l) return false;
  if (l.endsWith('する')) return s.endsWith(l.slice(0, -2) + 'しよう');
  if (l === 'くる') return s.endsWith('こよう');
  return s.endsWith(l.slice(0, -1) + U2O[l.slice(-1)] + 'う') || (l.endsWith('る') && s.endsWith(l.slice(0, -1) + 'よう')) || /[てで](こ|い)よう$/.test(s);
};
const isSouLook = (s, l) => /い$/.test(l || '') && /そう(に|な)?$/.test(s) && s.startsWith(l.slice(0, -1));

export function grammarOf(units) {
  const s = '|' + units.map(u => kanaView(surf(u))).join('|') + '|';
  const hits = GRAMMAR.filter(g => g.re && g.re.test(s)).map(g => g.id);
  const unit = (id, f) => { if (units.some(u => f(kanaView(surf(u)), lemmaOf(u)))) hits.push(id); };
  unit('kanou', isPotential);
  unit('passive', isPassive);
  unit('ikou', isVolitional);
  unit('sou-look', isSouLook);
  return hits;
}

/* ── Mondatok: minden 。？！ után bont, idézeten belül is; a záró 」 és az utána jövő と… az előzőhöz tartozik ── */
export function sentences(str) {
  const parts = [];
  let cur = '';
  const chars = [...str];
  for (let i = 0; i < chars.length; i++) {
    cur += chars[i];
    if (/[。？！]/.test(chars[i])) {
      while (/[」』]/.test(chars[i + 1] || '')) cur += chars[++i];
      parts.push(cur); cur = '';
    }
  }
  if (cur.trim()) parts.push(cur);
  const out = [];
  for (const p of parts) {
    const t = p.trim();
    const prev = out[out.length - 1];
    if (prev && (/^[」』]/.test(t) || (/[」』]$/.test(prev) && /^と/.test(t)))) out[out.length - 1] += t; else out.push(t);
  }
  return out.filter(s => /[ぁ-ゖァ-ヺ]/.test(s));
}
export const kanaLen = s => (s.match(/[ぁ-ゖァ-ヺー]/g) || []).length;

/* ── Viszonyítás: az app tananyag-olvasmányai (lecke → szint), mondathossz kanában ── */
export function baseline() {
  const files = readdirSync(path.join(ROOT, 'course')).filter(f => /^[lk]\d+\.json$/.test(f) && f !== 'l0.json');
  const lens = { N5: [], N4: [] };
  for (const f of files) {
    const c = JSON.parse(readFileSync(path.join(ROOT, 'course', f), 'utf8'));
    const lv = lessonLevel(f.replace('.json', ''));
    for (const x of c.reading?.text || []) for (const s of sentences(kanaView(x.jp).replace(/\s+/g, ''))) lens[lv].push(kanaLen(s));
  }
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
  const stat = a => ({ n: a.length, median: q(a, 0.5), p90: q(a, 0.9), max: Math.max(...a) });
  return { N5: stat(lens.N5), N4: stat(lens.N4) };
}

/* ── Azonos hangzású szavak a kana nézetben ──
   Ugyanaz a kana, egymással nem rokon magyar jelentés, a szöveg szintjén vagy alatta (a szint a leckékből). */
const LVN = { N5: 1, N4: 2, N3: 3 };
const huWords = s => new Set(s.toLowerCase().replace(/\(.*?\)/g, '').split(/[^a-záéíóöőúüű]+/).filter(w => w.length > 2));
const MEANINGS = new Map();
for (const w of ALL_WORDS) {
  if (!w.kana || !w.hu) continue;
  const lv = w.lesson?.length ? (Math.min(...w.lesson) <= 24 ? 1 : 2) : (LVN[w.jlpt] || 9);
  for (const k of w.kana.split('/')) {
    if (!MEANINGS.has(k)) MEANINGS.set(k, []);
    MEANINGS.get(k).push({ hu: w.hu, lv, kanji: w.kanji, lesson: w.lesson?.length ? Math.min(...w.lesson) : null });
  }
}
export function homophones(lemma, level) {
  const list = (MEANINGS.get(lemma) || []).filter(m => m.lv <= LVN[level]);
  const groups = [];
  for (const m of list) {
    const ws = huWords(m.hu);
    const g = groups.find(x => [...ws].some(w => x.ws.has(w)) || (m.kanji && x.kanji === m.kanji));
    if (g) ws.forEach(w => g.ws.add(w)); else groups.push({ ws, hu: m.hu, kanji: m.kanji });
  }
  return groups.length > 1 ? groups.map(g => g.hu) : null;
}

// A kana nézet úgy, ahogy az olvasó mutatja (a build egyértelműsítő szóközeivel)
export const spaced = units => kanaText(units, new Set(kanaSplits(units).map(x => x.i)));

/* ── A tanulói előszűrés egy szövegre ── */
export function learnerCheck(t, base) {
  const lvl = t.jlpt;
  const out = { grammar: new Map(), above: [], long: [], homo: new Map(), merged: [], maxRun: 0, maxRunSpaced: 0, sentences: 0 };
  for (const c of t.chapters) for (const p of c.paras) {
    const where = `${c.id}/${p.id}`;
    for (const id of grammarOf(p.w)) {
      const g = GRAMMAR.find(x => x.id === id);
      if (!out.grammar.has(id)) out.grammar.set(id, []);
      out.grammar.get(id).push(where);
      if (lvl === 'N5' && lessonLevel(g.lesson) === 'N4') out.above.push(`${where}: ${g.name} (${g.lesson})`);
    }
    for (const x of kanaSplits(p.w)) out.merged.push(`${where} ${x.from} → ${x.to} (${x.why})`);
    // a sortörés (levél záró sorai, hirdetmény adatsorai) mondathatár
    const plain = p.w.map(u => kanaView(surf(u))).join('');
    for (const s of plain.split('\n').flatMap(sentences)) {
      out.sentences++;
      const n = kanaLen(s);
      if (n > base[lvl].p90) out.long.push(`${where} ${n}: ${s}`);
      for (const run of s.split(/[、。？！「」：（）]/)) out.maxRun = Math.max(out.maxRun, kanaLen(run));
    }
    for (const b of spaced(p.w).split(/[\s、。？！「」：（）]+/)) out.maxRunSpaced = Math.max(out.maxRunSpaced, kanaLen(b));
    for (const u of p.w) {
      const lem = lemmaOf(u);
      if (!lem || lem === '#' || FUNC.has(lem) || PUNCT.test(surf(u))) continue;
      if (t.gloss?.[kanjiView(surf(u))] || t.gloss?.[lem]) continue;
      const h = homophones(lem, lvl);
      if (h) out.homo.set(lem, h);
    }
  }
  return out;
}

/* ── A kézi jelentés-ellenőrzés listája ──
   Minden szómagyarázat nélküli tartalmi szó: hol áll először, milyen jelentést mutat a szólap az adott helyen
   (alapjelentés, @sense választás, „itt:” pontosítás), és a szókincs összes jelentése a lecke számával.
   Jelölések: [T] több tanított jelentés, a szöveg @sense sorral választ; [U] a nem tanított jelentések listáján
   (UNTAUGHT_SENSES); [K] leckéhez rendelt kivétel (LESSON_EXCEPTIONS); [-] leckéhez nem rendelt jelentés.        */
const ALL_MEANINGS = new Map();
for (const w of ALL_WORDS) for (const k of (w.kana || '').split('/')) {
  if (!ALL_MEANINGS.has(k)) ALL_MEANINGS.set(k, []);
  const s = `${w.hu}${w.lesson?.length ? ' [' + Math.min(...w.lesson) + ']' : ' [-]'}`;
  if (!ALL_MEANINGS.get(k).includes(s)) ALL_MEANINGS.get(k).push(s);
}
export function senseLines(t) {
  const groups = new Map();
  for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
    const s = surf(u);
    if (PUNCT.test(s)) continue;
    const lemma = lemmaOf(u);
    if (lemma === '#' || FUNC.has(lemma)) continue;
    if (t.gloss?.[kanjiView(s)] || t.gloss?.[lemma]) continue;
    const where = `${c.id}/${p.id}`;
    const sense = t.vocab.senses?.[where]?.[lemma] || t.vocab.senses?.['*']?.[lemma];
    const shown = sense ? `${sense.hu} [${sense.l}]${sense.here ? ' · ' + sense.here : ''}` : t.vocab.words?.[lemma] ? `${t.vocab.words[lemma].hu} [${t.vocab.words[lemma].l}]` : 'NINCS';
    const flags = [sense ? 'T' : '', UNTAUGHT_SENSES[lemma] ? 'U' : '', LESSON_EXCEPTIONS[lemma] ? 'K' : ''].join('');
    const key = `${kanjiView(s)}→${lemma}→${shown}`;
    if (!groups.has(key)) groups.set(key, { form: kanjiView(s), lemma, shown, flags, places: [] });
    const g = groups.get(key);
    if (!g.places.includes(where)) g.places.push(where);
  }
  const out = [`== ${t.id} (${t.jlpt})`];
  for (const g of groups.values()) {
    const all = ALL_MEANINGS.get(g.lemma) || ['NINCS'];
    const places = g.places.length > 3 ? `${g.places.slice(0, 3).join(',')} +${g.places.length - 3}` : g.places.join(',');
    out.push(`${(g.flags ? '[' + g.flags + ']' : '').padEnd(5)}${places.padEnd(22)} ${g.form}→${g.lemma}  ==  ${g.shown}${all.length > 1 || g.flags ? '   ::  ' + all.join(' | ') : ''}`);
  }
  return out;
}

/* ── Ismert jelentéshiány (a kézi átnézés lelete, 2026-12-17) ──
   A szókincsben ezen a kanán csak egy másik szó van, a szólap pedig a kana alapján keres: szómagyarázat nélkül
   a másik szó jelentése jelenne meg. A hat meglévő szövegben ugyanez megvan (lásd jelentes-ellenorzes.md, ott
   a kiadás feltétele miatt nem javítható); az öt új szövegben a pilot hibának veszi.                          */
const KNOWN_GAPS = {
  ひ: { taught: '火', shown: 'tűz (火, 20. lecke)', meant: 'nap (日)' },
  いま: { taught: '居間', shown: 'nappali (居間, 2. lecke)', meant: 'most (今)' }
};
export function gapProblems(t) {
  const out = [];
  for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
    const s = surf(u), lemma = lemmaOf(u), g = KNOWN_GAPS[lemma];
    if (!g || kanjiView(s) === g.taught || t.gloss?.[kanjiView(s)] || t.gloss?.[lemma]) continue;
    out.push(`ismert jelentéshiány: ${kanjiView(s)}→${lemma} (${c.id}/${p.id}), a szólapon ${g.shown} jelenne meg; szómagyarázat kell: ${g.meant}`);
  }
  return out;
}

const sha = s => createHash('sha256').update(s).digest('hex');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lines = [];
  const log = (...a) => lines.push(a.join(' '));
  let failed = 0;

  // 1. A hat meglévő szöveg: a forrásból most készülő JSON és index betűre egyezik a repóban lévővel
  const old = readSources(SRC);
  const same = old.filter(({ t, text }) => readFileSync(path.join(OUT, `${t.id}.json`), 'utf8') === text).length;
  const indexSame = readFileSync(INDEX_FILE, 'utf8') === indexSource(old);
  log('1. kapu: technikai ellenőrzés (V13.178 pilot, öt új szöveg)');
  log('');
  log(`A hat meglévő szöveg: ${same}/${old.length} JSON betűre egyezik a reading/ mappával; reading_index.js: ${indexSame ? 'egyezik' : 'ELTÉR'}`);
  if (same !== old.length || !indexSame) failed++;

  // 2. Az öt új szöveg a repó ellenőrzőjével
  const items = readSources(PILOT_SRC);
  const ids = new Set(old.map(x => x.t.id));
  let words = 0, notes = 0, qs = 0, inline = 0, glosses = 0;
  log('');
  for (const { file, t, check } of items) {
    if (ids.has(t.id)) check.errors.push('ismétlődő azonosító (a hat meglévő szöveg egyikével)');
    ids.add(t.id);
    check.errors.push(...gapProblems(t));
    words += check.words;
    const nNotes = Object.values(t.notes || {}).reduce((a, l) => a + l.length, 0);
    const nQ = Object.values(t.questions || {}).reduce((a, l) => a + l.length, 0);
    const nIn = Object.values(t.questions || {}).reduce((a, l) => a + l.filter(q => q.inline).length, 0);
    notes += nNotes; qs += nQ; inline += nIn; glosses += Object.keys(t.gloss || {}).length;
    if (check.errors.length) failed++;
    log(`${check.errors.length ? 'HIBA' : 'rendben'}  ${file} · ${t.id} (${t.jlpt}, ${t.type}): ${check.notes.join('; ')}`);
    log(`   nyelvtani megjegyzés: ${nNotes}, kérdés: ${nQ} (ebből a szövegben: ${nIn}), szómagyarázat: ${Object.keys(t.gloss || {}).join(', ') || 'nincs'}`);
    for (const c of t.chapters) {
      const cq = t.questions?.[c.id] || [];
      const anchors = cq.filter(q => q.inline).map(q => q.to || q.p).join(', ') || 'nincs';
      log(`   ${c.id}${c.title ? ' ' + kanjiView(c.title) : ''}: ${wordCount(c.paras.flatMap(p => p.w))} szó, ${c.paras.length} bekezdés${isLongChapter(c) ? ', hosszú fejezet' : ''}; ${cq.length} kérdés, a szövegben: ${anchors}`);
    }
    check.errors.forEach(e => log('   - ' + e));
  }
  log('');
  log(`Összesen: ${items.length} szöveg, ${words} szó, ${notes} nyelvtani megjegyzés, ${qs} kérdés (ebből ${inline} a szövegben), ${glosses} szómagyarázat.`);

  // 3. A források ellenőrzőösszege (ez a változat ment a lektorhoz és a tanulóhoz; lásd allapot.md)
  log('');
  log('A források ellenőrzőösszege (sha256, az első 16 jegy):');
  for (const f of readdirSync(PILOT_SRC).filter(x => x.endsWith('.txt')).sort()) {
    log(`   ${sha(readFileSync(path.join(PILOT_SRC, f), 'utf8')).slice(0, 16)}  src/${f}`);
    log(`   ${sha(readFileSync(path.join(PILOT_SRC, 'extra', f), 'utf8')).slice(0, 16)}  src/extra/${f}`);
  }

  // 4. A tanulói előszűrés
  const base = baseline();
  log('');
  log('3. kapu, gépi előszűrés (tanulói szempont)');
  log(`Viszonyítás, a tananyag olvasmányai (mondathossz kanában): N5 medián ${base.N5.median}, p90 ${base.N5.p90} (${base.N5.n} mondat); N4 medián ${base.N4.median}, p90 ${base.N4.p90} (${base.N4.n} mondat)`);
  for (const { t } of items) {
    const r = learnerCheck(t, base);
    log('');
    log(`${t.id} (${t.jlpt}): ${r.sentences} mondat`);
    log('   nyelvtan: ' + [...r.grammar].map(([id, w]) => { const g = GRAMMAR.find(x => x.id === id); return `${g.name} [${g.lesson}] ${w.length}×`; }).join(' · '));
    log('   szint feletti nyelvtan: ' + (r.above.length ? r.above.join(' / ') : 'nincs'));
    log(`   hosszú mondat (> ${base[t.jlpt].p90} kana): ` + (r.long.length ? '' : 'nincs'));
    r.long.forEach(x => log('      ' + x));
    log(`   leghosszabb tagolatlan kana-szakasz: ${r.maxRun} (a kana nézet szóközeivel: ${r.maxRunSpaced})`);
    log('   összeolvadás, a build szóközzel feloldja: ' + (r.merged.length ? r.merged.join(' / ') : 'nincs'));
    log('   azonos hangzás: ' + (r.homo.size ? [...r.homo].map(([k, v]) => `${k} = ${v.join(' | ')}`).join(' ; ') : 'nincs'));
  }

  const text = lines.join('\n') + '\n';
  writeFileSync(path.join(HERE, 'qa-kimenet.txt'), text);
  const senses = ['A kézi jelentés-ellenőrzés listája (V13.178 pilot, öt új szöveg). Előállítja: node pilot-v178/qa.mjs',
    'Soronként: jelölés, hely (az első három), alak→szótári alak == a szólapon látható jelentés [lecke] :: a szókincs összes jelentése [első lecke].',
    'Jelölés: [T] több tanított jelentés, a szöveg @sense sorral választ; [U] nem tanított jelentés listáján; [K] leckéhez rendelt kivétel.',
    'Az átnézés eredménye: jelentes-ellenorzes.md.', ''];
  for (const { t } of items) senses.push(...senseLines(t), '');
  writeFileSync(path.join(HERE, 'jelentes-lista.txt'), senses.join('\n'));
  process.stdout.write(text);
  console.log(`\nKimenet: pilot-v178/qa-kimenet.txt, pilot-v178/jelentes-lista.txt (${senses.filter(l => /→/.test(l)).length} szósor)`);
  if (failed) process.exitCode = 1;
}
