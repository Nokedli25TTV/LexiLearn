// LexiLearn – tools/import-patterns.mjs (V13.159)
// A Nyelvtani minták adata: a NihonCore Nyelvtani minták modulja (283 mondatszintű minta, N5–N3, 32 kategória,
// mintánként 2–5 példamondat), 1:1-ben.
//
//   node tools/import-patterns.mjs <NihonCore js/data/core.js> <NihonCore js/data/grammar.js>
//
// Egyszeri átvétel. A minták a mondat/patterns.json-ba kerülnek, soronként egy: { id, label, jlpt, category, lesson?,
// summary, structure, explanation, contrasts, examples: [{ jp, kana, romaji, hu, cloze: [előtte, utána], answer,
// tokens }] }; a modul az első megnyitáskor tölti be (a service worker a leckék tárában tartja; az URL-ben a tartalom
// kivonata). A js/patterns/data.js (GENERÁLT) a kategóriákat, a hibák szövegét és a minták rövid jegyzékét tartja
// (a beállítások ebből számolnak a teljes adat betöltése előtt is).
// A furigana a LexiLearn jelölésével: <ruby>水<rt>みず</rt></ruby> → 水[みず] (a features/course-text.js rajzolja ki);
// a kiegészítős mondat a hiány előtti és utáni rész (a ___BLANK___ helyén vág). A tipográfia a LexiLearné: „…”
// idézőjel, a gondolatjel helyén vessző vagy kettőspont; az érték- és a forrásmezők (from) nem kellenek.
// Ellenőrzi: a kategóriák és a rokon minták léteznek, a furigana alapja kandzsi és az olvasata kana, nincs más HTML,
// a tokenek összeolvasva a kana mondatot adják, és a kiemelés (a mondat és a kiegészítős alak különbsége) épen vág.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_JSON = path.join(ROOT, 'mondat', 'patterns.json');
const OUT_JS = path.join(ROOT, 'js', 'patterns', 'data.js');

const [coreSrc, grammarSrc] = process.argv.slice(2);
if (!coreSrc || !grammarSrc) {
  console.error('Használat: node tools/import-patterns.mjs <NihonCore js/data/core.js> <NihonCore js/data/grammar.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(coreSrc, 'utf8')}\n${readFileSync(grammarSrc, 'utf8')}
this.G = NIHONCORE_GRAMMAR_PATTERNS; this.C = NIHONCORE_GRAMMAR_CATEGORIES;`, ctx);

// a NihonCore-ban „X" (magyar nyitó, egyenes záró) és "X" is előfordul: előbb az előbbi, aztán a maradék pár
const quotes = s => String(s ?? '').replace(/„([^”"„]*)"/g, '„$1”').replace(/"([^"]*)"/g, '„$1”');
// a gondolatjel helyén: a két mintánál a mondat szerint vessző vagy kettőspont
const DASH = { tsumori: ', ', sou_da_hearsay: ': ' };
const dash = (s, id) => String(s).replace(/\s+—\s+/g, DASH[id] || ', ');
const KANJI = '㐀-鿿々〆ヶ';
const RUBY_RE = /<ruby>(.*?)<rt>(.*?)<\/rt><\/ruby>/g;
function furigana(s, where) {
  const src = String(s ?? '');
  if (new RegExp(`[${KANJI}]<ruby>`).test(src)) throw new Error(`Furigana előtt kandzsi (összeolvadna): ${where}`);
  const out = src.replace(RUBY_RE, (_, base, rt) => {
    if (!new RegExp(`^[${KANJI}]+$`).test(base) || !/^[ぁ-ゖー]+$/.test(rt)) throw new Error(`Furigana: ${where}: ${base}[${rt}]`);
    return `${base}[${rt}]`;
  });
  if (/<[^>]+>/.test(out)) throw new Error(`Maradt HTML: ${where}: ${out}`);
  return out;
}
const text = (s, id) => dash(quotes(furigana(s, id)), id);

const categories = ctx.C.map(c => ({ id: c.id, name: c.nameHu, hint: c.hint }));
const catIds = new Set(categories.map(c => c.id));
const ids = new Set(ctx.G.map(p => p.id));
if (ids.size !== ctx.G.length) throw new Error('Ismétlődő minta-azonosító');

const patterns = ctx.G.map(p => {
  if (!catIds.has(p.category)) throw new Error(`Ismeretlen kategória: ${p.id} (${p.category})`);
  if (!['N5', 'N4', 'N3'].includes(p.jlpt)) throw new Error(`Ismeretlen szint: ${p.id} (${p.jlpt})`);
  (p.contrasts || []).forEach(c => { if (!ids.has(c)) throw new Error(`Ismeretlen rokon minta: ${p.id} → ${c}`); });
  if (!p.examples || p.examples.length < 2) throw new Error(`Kevés példa: ${p.id}`);
  const o = { id: p.id, label: p.label, jlpt: p.jlpt, category: p.category };
  if (p.lesson) o.lesson = p.lesson;
  Object.assign(o, {
    summary: text(p.summary, p.id),
    structure: text(p.structure, p.id),
    explanation: text(p.explanation, p.id),
    contrasts: [...(p.contrasts || [])],
    examples: p.examples.map((ex, i) => {
      const where = `${p.id}:${i}`;
      const jp = furigana(ex.jp, where);
      const cz = furigana(ex.cloze, where).split('___BLANK___');
      if (cz.length !== 2) throw new Error(`A kiegészítős mondatban nem egy hiány van: ${where}`);
      const [before, after] = cz;
      if (!(jp.startsWith(before) && jp.endsWith(after) && jp.length >= before.length + after.length)) throw new Error(`A kiemelés nem vág: ${where}`);
      const mid = jp.slice(before.length, jp.length - after.length);
      if (!mid || mid.startsWith('[') || after.startsWith('[')) throw new Error(`A kiemelés furiganát vág: ${where}`);
      if (!Array.isArray(ex.tokens) || ex.tokens.join('') !== ex.kana) throw new Error(`A tokenek nem a mondatot adják: ${where}`);
      if (!ex.clozeAnswer) throw new Error(`Nincs kiegészítés: ${where}`);
      return { jp, kana: ex.kana, romaji: ex.romaji, hu: quotes(ex.hu), cloze: [before, after], answer: ex.clozeAnswer, tokens: [...ex.tokens] };
    })
  });
  return o;
});

const leftover = patterns.filter(p => /—|"/.test([p.summary, p.structure, p.explanation, ...p.examples.map(e => e.hu)].join(' ')));
if (leftover.length) throw new Error(`Maradt gondolatjel vagy egyenes idézőjel: ${leftover.map(p => p.id).join(', ')}`);

// A hibák szövege (a NihonCore hibakódjai és címei; a {correct} a helyes minta vagy kiegészítés, a {chosen} a
// választott vagy beírt minta, a {summary} az ő összefoglalója, mint a NihonCore-ban): a gondolatjel helyén új mondat,
// a választott minta neve az összefoglalója előtt, a „blank” helyén hiány
const errors = {
  wrong_pattern: { title: 'Másik mintázat', message: 'Ez egy másik mintázat. A **{chosen}**: {summary} Itt a helyes: **{correct}**.' },
  contrast_confused: { title: 'Rokon mintázattal kevered', message: 'A **{chosen}** hasonló, de itt a **{correct}** kell. A **{chosen}**: {summary}' },
  typo: { title: 'Közel jó', message: 'Pár karakter csúszott el. Helyes: **{correct}**.' },
  wrong_form: { title: 'Másik morféma', message: 'Más formát írtál a hiány helyére. A helyes: **{correct}**.' },
  empty: { title: 'Nincs válasz', message: 'A helyes: **{correct}**.' }
};

const index = patterns.map(p => ({ id: p.id, label: p.label, jlpt: p.jlpt, category: p.category, n: p.examples.length }));
const levels = {};
patterns.forEach(p => { levels[p.jlpt] = (levels[p.jlpt] || 0) + 1; });
const exampleCount = patterns.reduce((s, p) => s + p.examples.length, 0);

const json = `[\n${patterns.map(p => JSON.stringify(p)).join(',\n')}\n]\n`;
const hash = createHash('sha1').update(json).digest('hex').slice(0, 10);
mkdirSync(path.dirname(OUT_JSON), { recursive: true });
mkdirSync(path.dirname(OUT_JS), { recursive: true });
writeFileSync(OUT_JSON, json);

const js = `// LexiLearn – patterns/data.js (V13.159)
// A Nyelvtani minták adata: a NihonCore Nyelvtani minták modulja 1:1-ben (tools/import-patterns.mjs; GENERÁLT FÁJL).
// A ${patterns.length} minta és ${exampleCount} példamondatuk a mondat/patterns.json-ban (az URL-ben a kivonat: PATTERNS_HASH);
// itt a kategóriák (sorrendben, a NihonCore rövid jelzésével), a hibák címe és szövege (**…** = kiemelés; {correct}: a
// helyes minta vagy kiegészítés, {chosen}: a választott minta, {summary}: az összefoglalója) és a minták jegyzéke
// (PATTERN_INDEX: azonosító, címke, szint, kategória, a példák száma), hogy a beállítások a betöltés előtt is számoljanak.
export const PATTERNS_URL = 'mondat/patterns.json';
export const PATTERNS_HASH = '${hash}';
export const PATTERN_COUNT = ${patterns.length};
export const EXAMPLE_COUNT = ${exampleCount};
export const PATTERN_LEVELS = ${JSON.stringify(levels)};

export const PATTERN_CATEGORIES = [
${categories.map(c => `  ${JSON.stringify(c)}`).join(',\n')}
];

export const PATTERN_ERRORS = {
${Object.entries(errors).map(([k, e]) => `  ${k}: ${JSON.stringify(e)}`).join(',\n')}
};

export const PATTERN_INDEX = [
${index.map(p => `  ${JSON.stringify(p)}`).join(',\n')}
];
`;
writeFileSync(OUT_JS, js);
console.log(`${patterns.length} minta (${Object.entries(levels).map(([k, v]) => `${k}: ${v}`).join(', ')}), ${exampleCount} példa, ${categories.length} kategória → ${path.relative(ROOT, OUT_JS)}, ${path.relative(ROOT, OUT_JSON)} (${hash})`);
