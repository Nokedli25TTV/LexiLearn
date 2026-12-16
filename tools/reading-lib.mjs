// LexiLearn – tools/reading-lib.mjs (V13.176)
// Az olvasmányok építése és tartalmi ellenőrzése (Node). A V13.176 pilotjának lib.mjs-éből és qa.mjs-éből
// (a pilot anyaga a fejlesztői ág előzményeiben: 4226c40, pilot-v176/). A tools/build-reading.mjs és a
// tests/reading-data.test.js használja; a böngészős rész (tagolás, nézetek) a js/reading/text.js.
//
// Az ellenőrzés három pillére (a felhasználó szabályai, 2026-12-13):
// 1. A szó szintjét az első kifejezett tanítási helye adja: a Dekiru 1 szólistái (1–24. lecke) = N5, a Dekiru 2
//    szólistái (25–48. lecke) = N4. A JLPT-címke csak metaadat.
// 2. Ha a szó nincs leckéhez rendelve, szómagyarázat kell, vagy leckére hivatkozó, indokolt kivétel.
// 3. A kandzsik szintje külön marad: a kandzsiadat JLPT-szintje szerint.
// És (2026-12-16): a leckében nem tanított jelentésben álló kanaszó (UNTAUGHT_SENSES) szómagyarázatot kér.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUNC, PUNCT, RUBY, isWord, kanaView, kanjiView, lemmaOf, lengthLabel, surf } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ── Az app adatai ─────────────────────────────────────── */
const ctx = {}; vm.createContext(ctx);
let src = readFileSync(path.join(ROOT, 'kanji_data.js'), 'utf8') + '\n';
for (const f of ['japanese_words.js', 'dekiru.js', 'dekiru2.js', 'jlpt_n3_words.js']) src += readFileSync(path.join(ROOT, f), 'utf8') + '\n';
src += ';this.KD=KANJI_DATA;this.ALL=[...JAPANESE_WORDS,...N3_WORDS,...DEKIRU_2_WORDS];for(let i=1;i<=60;i++){try{this.ALL.push(...eval("DEKIRU_L"+i))}catch(e){}}';
vm.runInContext(src, ctx);
const LV = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
export const KANJI = new Map(ctx.KD.map(k => [k.kanji, k]));
export const ALL_WORDS = ctx.ALL;
// kana → a legalacsonyabb JLPT-szint (csak azt mondja meg, szó-e; a perjeles alakok mindkét fele külön szó)
export const VOCAB = new Map();
ctx.ALL.forEach(w => { const o = LV[w.jlpt] || 9; for (const k of w.kana.split('/')) if (!VOCAB.has(k) || VOCAB.get(k) > o) VOCAB.set(k, o); });

/* ── Szókincs-szint: a LexiLearn saját leckéi ── */
const LESSON = new Map(); // kana → az első lecke száma
ctx.ALL.forEach(w => { if (!w.lesson?.length) return; const l = Math.min(...w.lesson); for (const k of w.kana.split('/')) if (!LESSON.has(k) || LESSON.get(k) > l) LESSON.set(k, l); });
export const LESSON_EXCEPTIONS = {
  ありがとう: { lesson: 1, why: 'ありがとうございます, az 1. lecke kifejezései között' },
  こんにちは: { lesson: 1, why: 'köszönés, az 1. lecke magyarázza' },
  ぜんぶ: { lesson: 4, why: 'ぜんぶで, a 4. lecke magyarázza' },
  もういちど: { lesson: 10, why: 'もう一度言ってください (10. lecke), もう一度 magyarázattal (23. lecke)' },
  つもり: { lesson: 14, why: '～つもりです, a 14. lecke nyelvtani pontja' },
  つぎ: { lesson: 21, why: '次に (21. lecke; a szólistában つぎに)' }
};
/* Nem tanított jelentések (jelentés-ellenőrzés, 2026-12-13; döntés 2026-12-16).
   A vocabLevel a kana alapján keres, így egy nem tanított szó, amelynek ugyanaz a kanája, mint egy
   tanítottnak, a tanított szó leckéje alapján átmenne. Az itt felsorolt kanaszavaknak van leckében
   nem tanított jelentése: szómagyarázat nélkül hiba. Ha a szöveg a tanított jelentésben használja,
   a SENSE_EXCEPTIONS-be kell szövegenkénti, indokolt kivétel. Új szövegnél a tools/reading-senses.mjs
   listájának kézi átnézése a technikai ellenőrzés kötelező lépése: onnan bővül ez a lista. */
export const UNTAUGHT_SENSES = {
  いつか: { taught: 'ötödike, öt nap (5. lecke)', untaught: 'egyszer, valamikor' },
  なくなる: { taught: 'eltűnik, megsemmisül (25. lecke)', untaught: 'meghal (亡くなる)' },
  おく: { taught: 'letesz (21. lecke)', untaught: 'valaminek a belső, hátsó része (奥)' }
};
// szöveg-azonosító → { kana: indoklás }; jelenleg egyik szöveg sem használja a tanított jelentést
export const SENSE_EXCEPTIONS = {};
const lessonLv = l => (l <= 24 ? 1 : l <= 48 ? 2 : 9);
export function vocabLevel(lemma) {
  const l = LESSON.get(lemma) ?? LESSON_EXCEPTIONS[lemma]?.lesson;
  return l ? { lv: lessonLv(l), lesson: l, exception: !LESSON.has(lemma) } : null;
}

/* ── Szerzői jegyzet → JSON ────────────────────────────────
   @id, @type, @jlpt, @title, @titleHu, @lead, @gloss szó = magyarázat
   # c1 | 漢字[かな]cím | magyar cím      (fejezet; rövid szövegnél cím nélkül: "# c1")
   p1: egység egység まっていました{まつ} 五十年[ごじゅうねん]{#} 。
   = magyar fordítás                                                   */
export function parseNote(text) {
  const t = { chapters: [], gloss: {} };
  let ch = null, para = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('@')) {
      const [, key, val] = line.match(/^@(\w+)\s+(.*)$/);
      if (key === 'gloss') { const [w, g] = val.split(/\s+=\s+/); t.gloss[w.trim()] = g.trim(); } else t[key] = val.trim();
    } else if (line.startsWith('#')) {
      const [id, title, titleHu] = line.slice(1).split('|').map(s => s.trim());
      ch = { id, ...(title ? { title, titleHu } : {}), paras: [] };
      t.chapters.push(ch);
    } else if (/^p\d+:/.test(line)) {
      const [, id, body] = line.match(/^(p\d+):\s*(.*)$/);
      const w = body.split(/\s+/).filter(Boolean).map(tok => {
        const m = tok.match(/^(.*)\{(.+)\}$/);
        return m ? [m[1], m[2]] : tok;
      });
      para = { id, w, hu: '' };
      ch.paras.push(para);
    } else if (line.startsWith('=')) {
      para.hu = (para.hu ? para.hu + ' ' : '') + line.slice(1).trim();
    } else throw new Error(`Értelmezhetetlen sor: ${line}`);
  }
  if (!Object.keys(t.gloss).length) delete t.gloss;
  return t;
}
// A reading/<id>.json tartalma (a mezők sorrendje rögzített)
export function textJson(t) {
  const { id, type, jlpt, title, titleHu, lead, chapters, gloss } = t;
  return { id, type, jlpt, title, titleHu, lead, chapters, ...(gloss ? { gloss } : {}) };
}

/* ── Olvasat levezetése a kandzsiadatból ───────────────── */
const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const DAK = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const HAN = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
function variants(r) {
  const out = new Set([r]);
  if (DAK[r[0]]) out.add(DAK[r[0]] + r.slice(1));
  if (HAN[r[0]]) out.add(HAN[r[0]] + r.slice(1));
  for (const x of [...out]) if (x.length > 1 && /[つちくき]$/.test(x)) out.add(x.slice(0, -1) + 'っ');
  return out;
}
const readingsOf = ch => {
  const k = KANJI.get(ch); if (!k) return null;
  return [...(k.onyomi || '').split(/[・、,\s]+/), ...(k.kunyomi || '').split(/[・、,\s]+/)].filter(Boolean).map(hira).flatMap(r => [...variants(r)]);
};
export function derivable(kanji, reading) {
  const chars = [...kanji];
  const go = (i, rest) => {
    if (i === chars.length) return rest === '';
    const rs = readingsOf(chars[i]); if (!rs) return false;
    return rs.some(r => r && rest.startsWith(r) && go(i + 1, rest.slice(r.length)));
  };
  return go(0, reading);
}
// Kézzel írt kivételek (jukujikun és a kandzsiadatban hiányzó olvasatok), indoklással
export const READING_EXCEPTIONS = {
  '今日[きょう]': 'jukujikun (ma)',
  '一人[ひとり]': 'jukujikun (egy ember)',
  '二人[ふたり]': 'jukujikun (két ember)',
  '日本[にほん]': 'a 日 olvasata itt に (ニチ rövidül)',
  '日本語[にほんご]': 'a 日 olvasata itt に',
  '来[き]': 'a くる ige ます- és て-töve, a kandzsiadatban csak く',
  '話[はなし]': 'főnév (はなし), a kandzsiadatban csak はな',
  '切手[きって]': 'a 手 olvasata itt って (kettőzés)'
};

/* ── A tartalmi ellenőrzés ─────────────────────────────── */
export const TYPES = ['story', 'news', 'serial'];
export const LENGTH = lengthLabel;
export const GLOSS_MAX = 0.1;

export function checkText(t) {
  const errors = [], notes = [];
  const lvl = LV[t.jlpt];
  if (!/^n[45]-[a-z0-9-]+$/.test(t.id || '')) errors.push(`azonosító: ${t.id}`);
  if (!TYPES.includes(t.type)) errors.push(`műfaj: ${t.type}`);
  if (!['N5', 'N4'].includes(t.jlpt)) errors.push(`szint: ${t.jlpt}`);
  for (const k of ['title', 'titleHu', 'lead']) if (!t[k]) errors.push(`hiányzik: ${k}`);
  if (t.type === 'serial' ? t.chapters.length < 2 : t.chapters.length !== 1) errors.push(`fejezetszám: ${t.chapters.length}`);
  const chIds = new Set();
  let words = 0;
  const contentSet = new Set(), glossedSet = new Set();
  const kanjiSet = new Set(), bad = { level: [], reading: [], loose: [], vocab: [], sense: [] };
  const texts = [t.title, ...t.chapters.flatMap(c => [c.title || '', ...c.paras.flatMap(p => p.w.map(surf))])];
  for (const s of texts) {
    const loose = s.replace(RUBY, '').match(/[㐀-鿿々]/g); if (loose) bad.loose.push(s);
    if (/[[\]]/.test(s.replace(RUBY, ''))) bad.loose.push(s);
    for (const m of s.matchAll(RUBY)) {
      [...m[1]].forEach(c => { kanjiSet.add(c); const k = KANJI.get(c); if (!k || LV[k.jlpt] > lvl) bad.level.push(`${c}(${k ? k.jlpt : '?'})`); });
      if (!derivable(m[1], m[2]) && !READING_EXCEPTIONS[m[0]]) bad.reading.push(m[0]);
    }
  }
  for (const c of t.chapters) {
    if (chIds.has(c.id) || !/^c\d+$/.test(c.id)) errors.push(`fejezet-azonosító: ${c.id}`); chIds.add(c.id);
    if (t.type === 'serial' && !(c.title && c.titleHu)) errors.push(`fejezetcím: ${c.id}`);
    const pIds = new Set();
    if (!c.paras.length) errors.push(`üres fejezet: ${c.id}`);
    for (const p of c.paras) {
      if (pIds.has(p.id) || !/^p\d+$/.test(p.id)) errors.push(`bekezdés-azonosító: ${c.id}/${p.id}`); pIds.add(p.id);
      if (!p.w.length || !p.hu) errors.push(`üres bekezdés vagy fordítás: ${c.id}/${p.id}`);
      for (const u of p.w) {
        if (!isWord(u)) continue;
        words++;
        const s = surf(u);
        const lemma = Array.isArray(u) ? u[1] : kanaView(s);
        if (lemma === '#') continue; // szám + számláló
        if (Array.isArray(u) && /[^ぁ-ゖァ-ヺー]/.test(lemma)) errors.push(`szótári alak nem kana: ${lemma}`);
        if (FUNC.has(lemma)) continue;
        contentSet.add(lemma);
        const v = vocabLevel(lemma);
        const g = t.gloss?.[kanjiView(s)] || t.gloss?.[lemma];
        if (g) { glossedSet.add(lemma); continue; }
        if (UNTAUGHT_SENSES[lemma] && !SENSE_EXCEPTIONS[t.id]?.[lemma]) bad.sense.push(`${kanjiView(s)}→${lemma} (${c.id}/${p.id}; a lecke: ${UNTAUGHT_SENSES[lemma].taught})`);
        if (!v || v.lv > lvl) bad.vocab.push(`${kanjiView(s)}→${lemma} (${v ? `${v.lesson}. lecke` : 'nincs leckében'})`);
      }
    }
  }
  if (bad.loose.length) errors.push(`zárójel nélküli kandzsi vagy hibás jelölés: ${bad.loose.join(' / ')}`);
  if (bad.level.length) errors.push(`szint feletti kandzsi: ${[...new Set(bad.level)].join(' ')}`);
  if (bad.reading.length) errors.push(`nem levezethető olvasat: ${[...new Set(bad.reading)].join(' ')}`);
  if (bad.vocab.length) errors.push(`a szint leckéiben nincs, szómagyarázat nélkül: ${[...new Set(bad.vocab)].join(' ')}`);
  if (bad.sense.length) errors.push(`nem tanított jelentés lehet, szómagyarázat vagy indokolt kivétel nélkül: ${[...new Set(bad.sense)].join(' ')}`);
  const content = contentSet.size, glossed = glossedSet.size;
  const share = content ? glossed / content : 0;
  if (share > GLOSS_MAX) errors.push(`gloss aránya ${Math.round(share * 100)}% (legfeljebb 10%)`);
  notes.push(`${words} szó (${LENGTH(words)}), ${content} különböző tartalmi szó, ${glossed} szómagyarázattal (${Math.round(share * 100)}%), ${kanjiSet.size} kandzsi`);
  return { errors, notes, words, kanji: kanjiSet.size, glossed: [...glossedSet] };
}

// Egy bekezdés (vagy fejezet) szavainak száma a checkText szabályával (a szám és számláló is egy szó)
export const wordCount = units => units.filter(isWord).length;

/* ── A kana nézet egyértelműsítése (a build számolja, a reading_index.js ks mezője) ──
   Ha a partikula hozzátapadása után a tag egy másik szónak hangzana (ほん+や → ほんや, mint 本屋), vagy három
   azonos kana kerülne egymás mellé (はは+は → ははは), a partikula külön áll. */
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
// Téves egyértelműsítés esetére indokolt kivételek (szöveg/fejezet/bekezdés → index → indoklás); most üres
export const KANA_JOIN_OK = {};
