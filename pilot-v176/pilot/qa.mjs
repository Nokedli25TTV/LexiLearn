// V13.176 pilot, 3. szint (tanulói ellenőrzés) gépi előszűrése. Csak a scratchpadben.
// A szint forrása az app saját beosztása (js/exam/data.js próbavizsgák):
//   N5 = Dekiru 1 (l1–l24) + K1–K4 kiegészítő lecke, N4 = Dekiru 2 (l25–l48) + K5–K8.
// A gépi előszűrés jelez, nem dönt: a tanuló és a lektor mondja meg, valóban gond-e.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FUNC, RUBY, kanaView, parseNote, VOCAB } from './lib.mjs';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); // a LexiLearn repó gyökere
const DIR = fileURLToPath(new URL('.', import.meta.url));

export const lessonLevel = l => {
  const n = +l.slice(1);
  if (l[0] === 'k') return n <= 4 ? 'N5' : 'N4';
  return n <= 24 ? 'N5' : 'N4';
};

/* ── Nyelvtani minták ──────────────────────────────────────
   A bekezdés kana nézetét egységenként | választja el: |きょう|は|あさ|...
   lesson: az a lecke, ahol az app tanítja (a course/*.json pontjai alapján, kézzel kikeresve).
   A lista csak a felsorolt szerkezeteket ismeri fel; nem nyelvtani elemző.                    */
export const GRAMMAR = [
  // N5 (Dekiru 1, K1–K4)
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
  { id: 'temoii', name: '～てもいい', re: /[てで]\|?も\|?いい/, lesson: 'l15' },
  { id: 'kotogadekiru', name: '～ことができる', re: /こと\|が\|でき/, lesson: 'l16' },
  { id: 'toki', name: '～とき', re: /\|とき\|/, lesson: 'l17' },
  { id: 'teha', name: '～てはいけない', re: /[てで]は\|?いけ/, lesson: 'l17' },
  { id: 'naru', name: '～く / ～に なる', re: /(く|に)\|な(り|る|っ)/, lesson: 'l18' },
  { id: 'kamo', name: '～かもしれない', re: /かもしれ/, lesson: 'l18' },
  { id: 'shika', name: 'しか + tagadás', re: /\|しか\|/, lesson: 'l19' },
  { id: 'niwa', name: 'に は (kiemelés)', re: /\|に\|は\|/, lesson: 'l19' },
  { id: 'nakereba', name: '～なければならない', re: /なければ|なくては|なきゃ/, lesson: 'l19' },
  { id: 'toiu', name: 'A という B', re: /と\|いう\|/, lesson: 'l20' },
  { id: 'tearu', name: '～てある', re: /[てで]あ(り|る|っ)/, lesson: 'l21' },
  { id: 'quote', name: '「…」と言う / 聞く (idézet)', re: /」\|と\|/, lesson: 'l21' },
  { id: 'teageru', name: '～てあげる / くれる / もらう', re: /[てで](あげ|くれ|もら)/, lesson: 'l22' },
  { id: 'teoku', name: '～ておく', re: /[てで]お(き|く|い)/, lesson: 'l22' },
  { id: 'nagara', name: '～ながら', re: /ながら/, lesson: 'l22' },
  { id: 'no-wo', name: 'ige + の + を / は / が', re: /(る|た|う|く|す|つ|む|ぶ|ぐ)\|の\|(を|は|が)\|/, lesson: 'l23' },
  { id: 'mou-num', name: 'もう + 一つ / 一度', re: /もう\|?(いっ|いち|ひと)/, lesson: 'l23' },
  { id: 'tekuru', name: '～てくる', re: /[ぁ-ゖ][てで]き(ます|ました|た)\|/, lesson: 'l24' },
  { id: 'no-q', name: 'rövid alak + の？', re: /\|の\|？/, lesson: 'k2' },
  { id: 'kana', name: '～かな', re: /\|かな\|/, lesson: 'k2' },
  { id: 'gurai', name: 'mennyiség + ぐらい', re: /\|(ぐらい|くらい)\|/, lesson: 'l5', note: 'az 5. leckében mellékesen, a 33. leckében külön pontként' },
  // N4 (Dekiru 2, K5–K8)
  { id: 'tara', name: '～たら', re: /[^あ](たら|だら)\|/, lesson: 'l26' },
  { id: 'kanou', name: 'ható alak', re: null, lesson: 'l27' },
  { id: 'ba', name: '～ば', re: /[えけせてねへめれげべ]ば\|/, lesson: 'l28' },
  { id: 'shi', name: '～し、', re: /\|し\|、/, lesson: 'l28' },
  { id: 'tokoro', name: '～ところです', re: /ところ\|?です/, lesson: 'l29' },
  { id: 'noni', name: '～のに', re: /\|のに\|/, lesson: 'l30' },
  { id: 'to-cond', name: 'szótári alak + と、…', re: /(る|う|く|す|つ|ぬ|む|ぶ|ぐ)\|と\|、/, lesson: 'l31' },
  { id: 'mieru', name: '見える / 聞こえる', re: /\|(みえ|きこえ)(ます|ました|る|た)/, lesson: 'l31' },
  { id: 'youda', name: '～ようです / ように', re: /\|(ようです|ような|ように)/, lesson: 'l31' },
  { id: 'kotoninaru', name: '～ことになる', re: /こと\|に\|な(り|る|っ)/, lesson: 'l32' },
  { id: 'temo', name: '～ても', re: /[ぁ-ゖ][てで]\|?も\|、/, lesson: 'l32' },
  { id: 'tame', name: '～ために', re: /ために/, lesson: 'l32' },
  { id: 'sou-look', name: '～そう (látszat)', re: /そう(に|な)\|/, lesson: 'l33' },
  { id: 'niyoruto', name: '～によると', re: /によると/, lesson: 'l34' },
  { id: 'sou-hear', name: '～そうです (hallomás)', re: /(る|た|だ|い|かった)\|そうです/, lesson: 'l34' },
  { id: 'rashii', name: '～らしい', re: /\|らしい/, lesson: 'l34' },
  { id: 'passive', name: 'szenvedő / műveltető alak', re: /(られ|させ|され)(ます|ました|る|た|て)/, lesson: 'l36' },
  { id: 'tehoshii', name: '～てほしい', re: /[てで]\|?ほしい/, lesson: 'k6' },
  { id: 'hazu', name: '～はず', re: /はず/, lesson: 'l25' }
];

// Ható alak 1. csoportú igéknél: a szótári alak u-hangja e-hangra vált (つかう → つかえます)
const U2E = { う: 'え', く: 'け', ぐ: 'げ', す: 'せ', つ: 'て', ぬ: 'ね', ぶ: 'べ', む: 'め', る: 'れ' };
const isPotential = (surfKana, lemma) => {
  if (!lemma || lemma === '#' || !U2E[lemma.slice(-1)] || lemma.endsWith('る')) return false;
  const stem = lemma.slice(0, -1) + U2E[lemma.slice(-1)];
  return /^(ます|ました|ません|る|ない|た|て)/.test(surfKana.slice(stem.length)) && surfKana.startsWith(stem);
};

const surf = u => (Array.isArray(u) ? u[0] : u);
const lemmaOf = u => (Array.isArray(u) ? u[1] : kanaView(u));
const PUNCT = /^[。、？！「」『』（）]$/;

export function grammarOf(units) {
  const s = '|' + units.map(u => kanaView(surf(u))).join('|') + '|';
  const hits = GRAMMAR.filter(g => g.re && g.re.test(s)).map(g => g.id);
  if (units.some(u => isPotential(kanaView(surf(u)), lemmaOf(u)))) hits.push('kanou');
  return hits;
}

/* ── A kana nézet tagolása (döntés: 2026-12-13) ─────────────────────────────
   Csak megjelenítés: az adat (a szóegységek) nem változik.
   1. Mondatrész (文節): minden tartalmi szóegység új tagot kezd; a partikula, a kopula és a toldalék
      (FUNC) az előtte álló taghoz tapad. Írásjel és idézőjel után nincs szóköz (az írásjel maga is határ).
   2. Egyértelműsítés: ha a partikula hozzátapadása után a tag egy másik szónak hangzana (ほん+や → ほんや,
      mint 本屋), vagy három azonos kana kerülne egymás mellé (はは+は → ははは), a partikula külön áll.
   A 2. pontot az építés (build) számolja ki a szókincsből, az olvasó csak a kész listát alkalmazza.      */
export function kanaSplits(units) {
  const out = []; let cur = null;
  units.forEach((u, i) => {
    const k = kanaView(surf(u)), l = lemmaOf(u);
    if (PUNCT.test(k)) { cur = null; return; }
    if (!FUNC.has(l) || !cur) { cur = { s: k, lemma: l }; return; }
    const cand = cur.s + k;
    const triple = /(.)\1\1/.test(cur.s.slice(-2) + k.slice(0, 2));
    const word = VOCAB.has(cand) && cand !== cur.lemma;
    if (triple || word) {
      out.push({ i, from: cand, to: `${cur.s} ${k}`, why: triple ? 'három azonos kana egymás mellett' : `a ${cand} önálló szó is` });
      cur = { s: k, lemma: l };
    } else cur.s = cand;
  });
  return out;
}
export function kanaText(units, splitAt = new Set()) {
  let out = '';
  units.forEach((u, i) => {
    const k = kanaView(surf(u)), l = lemmaOf(u);
    const content = !PUNCT.test(k) && !FUNC.has(l);
    if ((content || splitAt.has(i)) && out && !/[「『（、。？！」』）\s]$/.test(out)) out += ' ';
    out += k;
  });
  return out;
}
export const spaced = units => kanaText(units, new Set(kanaSplits(units).map(x => x.i)));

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
    // a záró idézőjel, illetve közvetlenül utána a と… (idézetzáró と) az előző mondathoz tartozik;
    // 。 után a と kezdetű szó (となり, ともだち) új mondatot kezd
    const prev = out[out.length - 1];
    if (prev && (/^[」』]/.test(t) || (/[」』]$/.test(prev) && /^と/.test(t)))) out[out.length - 1] += t; else out.push(t);
  }
  return out.filter(s => /[ぁ-ゖァ-ヺ]/.test(s));
}
export const kanaLen = s => (s.match(/[ぁ-ゖァ-ヺー]/g) || []).length;

/* ── Viszonyítás: az app tananyag-olvasmányai (lecke → szint) ── */
export function baseline() {
  const files = readdirSync(ROOT + 'course').filter(f => /^[lk]\d+\.json$/.test(f) && f !== 'l0.json');
  const lens = { N5: [], N4: [] }, style = { spacedKana: [], kanji: [] };
  for (const f of files) {
    const c = JSON.parse(readFileSync(ROOT + 'course/' + f, 'utf8'));
    const items = c.reading?.text || [];
    const id = f.replace('.json', ''), lv = lessonLevel(id);
    const all = items.map(x => x.jp).join('');
    (/[㐀-鿿]/.test(all) ? style.kanji : style.spacedKana).push(id);
    for (const x of items) for (const s of sentences(kanaView(x.jp).replace(/\s+/g, ''))) lens[lv].push(kanaLen(s));
  }
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
  const stat = a => ({ n: a.length, median: q(a, 0.5), p90: q(a, 0.9), max: Math.max(...a) });
  return { N5: stat(lens.N5), N4: stat(lens.N4), style };
}

/* ── Azonos hangzású szavak a kana nézetben ──
   Az app szókincséből: ugyanaz a kana, egymással nem rokon magyar jelentés, a szöveg szintjén vagy alatta
   (a szint a leckékből, lásd lib.mjs). */
const vm = await import('node:vm');
const ctx = {}; vm.createContext(ctx);
let src = '';
for (const f of ['japanese_words.js', 'dekiru.js', 'dekiru2.js', 'jlpt_n3_words.js']) src += readFileSync(ROOT + f, 'utf8') + '\n';
src += ';this.ALL=[...JAPANESE_WORDS,...N3_WORDS,...DEKIRU_2_WORDS];for(let i=1;i<=60;i++){try{this.ALL.push(...eval("DEKIRU_L"+i))}catch(e){}}';
vm.runInContext(src, ctx);
const LVN = { N5: 1, N4: 2, N3: 3 };
const words = s => new Set(s.toLowerCase().replace(/\(.*?\)/g, '').split(/[^a-záéíóöőúüű]+/).filter(w => w.length > 2));
const MEANINGS = new Map();
for (const w of ctx.ALL) {
  if (!w.kana || !w.hu) continue;
  if (!MEANINGS.has(w.kana)) MEANINGS.set(w.kana, []);
  // a jelentés szintje a leckéből jön (Dekiru 1 = N5, Dekiru 2 = N4), mint a szókincs-ellenőrzésben;
  // lecke nélküli jelentésnél óvatosságból a JLPT-címke marad (inkább figyelmeztet, mint hallgat)
  const lv = w.lesson?.length ? (Math.min(...w.lesson) <= 24 ? 1 : 2) : (LVN[w.jlpt] || 9);
  MEANINGS.get(w.kana).push({ hu: w.hu, lv, kanji: w.kanji });
}
export function homophones(lemma, level) {
  const list = (MEANINGS.get(lemma) || []).filter(m => m.lv <= LVN[level]);
  const groups = [];
  for (const m of list) {
    const ws = words(m.hu);
    const g = groups.find(x => [...ws].some(w => x.ws.has(w)) || (m.kanji && x.kanji === m.kanji));
    if (g) ws.forEach(w => g.ws.add(w)); else groups.push({ ws, hu: m.hu, kanji: m.kanji });
  }
  return groups.length > 1 ? groups.map(g => g.hu) : null;
}

export const merged = units => kanaSplits(units).map(x => ({ s: x.from, shown: x.to, why: x.why }));

/* ── A teljes előszűrés egy szövegre ── */
export function learnerCheck(t, base) {
  const lvl = t.jlpt, out = { grammar: new Map(), above: [], long: [], homo: new Map(), merged: [], maxRun: 0, maxRunSpaced: 0, sentences: 0 };
  for (const c of t.chapters) for (const p of c.paras) {
    for (const id of grammarOf(p.w)) {
      const g = GRAMMAR.find(x => x.id === id);
      if (!out.grammar.has(id)) out.grammar.set(id, []);
      out.grammar.get(id).push(`${c.id}/${p.id}`);
      if (lvl === 'N5' && lessonLevel(g.lesson) === 'N4') out.above.push(`${c.id}/${p.id}: ${g.name} (${g.lesson})`);
    }
    for (const m of merged(p.w)) out.merged.push({ where: `${c.id}/${p.id}`, ...m });
    const plain = p.w.map(u => kanaView(surf(u))).join('');
    for (const s of sentences(plain)) {
      out.sentences++;
      const n = kanaLen(s);
      if (n > base[lvl].p90) out.long.push({ where: `${c.id}/${p.id}`, n, s });
      for (const run of s.split(/[、。？！「」]/)) out.maxRun = Math.max(out.maxRun, kanaLen(run));
    }
    for (const b of spaced(p.w).split(/[\s、。？！「」]+/)) out.maxRunSpaced = Math.max(out.maxRunSpaced, kanaLen(b));
    for (const u of p.w) {
      const lem = lemmaOf(u);
      if (!lem || lem === '#' || FUNC.has(lem) || PUNCT.test(lem)) continue;
      const h = homophones(lem, lvl);
      if (h) out.homo.set(lem, h);
    }
  }
  return out;
}

// node qa.mjs: jelentés a hat szövegről
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = baseline();
  console.log('Viszonyítás (a tananyag olvasmányai, mondathossz kanában):');
  console.log('  N5', base.N5, ' N4', base.N4);
  console.log('  Szóközös kana olvasmány:', base.style.spacedKana.join(' '));
  console.log('  Kandzsis olvasmány:', base.style.kanji.length, 'lecke, az első:', base.style.kanji.slice().sort((a, b) => (a[0] === b[0] ? +a.slice(1) - +b.slice(1) : a < b ? -1 : 1))[0]);
  for (const f of readdirSync(DIR + 'notes').filter(f => f.endsWith('.txt')).sort()) {
    const t = parseNote(readFileSync(DIR + 'notes/' + f, 'utf8'));
    const r = learnerCheck(t, base);
    console.log(`\n${t.id} (${t.jlpt}): ${r.sentences} mondat`);
    console.log('  nyelvtan:', [...r.grammar.keys()].map(id => { const g = GRAMMAR.find(x => x.id === id); return `${g.name} [${g.lesson}]`; }).join(' · '));
    console.log('  szint feletti nyelvtan:', r.above.length ? r.above.join(' / ') : 'nincs');
    console.log(`  hosszú mondat (> ${base[t.jlpt].p90} kana):`, r.long.length ? r.long.map(x => `${x.where} ${x.n}: ${x.s}`).join(' / ') : 'nincs');
    console.log(`  leghosszabb tagolatlan kana-szakasz: ${r.maxRun} (szóközzel: ${r.maxRunSpaced})`);
    console.log('  összeolvadás:', r.merged.length ? r.merged.map(m => `${m.where} ${m.s} → ${m.shown} (${m.why})`).join(' / ') : 'nincs');
    console.log('  azonos hangzás:', r.homo.size ? [...r.homo].map(([k, v]) => `${k} = ${v.join(' | ')}`).join(' ; ') : 'nincs');
  }
}
