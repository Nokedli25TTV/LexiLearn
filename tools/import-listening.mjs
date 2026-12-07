// LexiLearn – tools/import-listening.mjs (V13.158)
// A Hallás & Kiejtés adata: a NihonCore Hallás & Kiejtés modulja (134 hanganyag nyolc kategóriában, a
// minimális párok, a hangcsapdák, a lejátszási tempók és a hibák magyarázata), 1:1-ben; a Mondatok mód
// készlete a NihonCore nyelvtani mintáinak kanás példamondatai (a NihonCore is futás közben gyűjti őket onnan).
//
//   node tools/import-listening.mjs <NihonCore js/data/audio.js> <NihonCore js/data/core.js> <NihonCore js/data/grammar.js>
//
// Egyszeri átvétel. A hanganyagok (NIHONCORE_AUDIO_LESSONS: { id, text, romaji, meaningHu, category, difficulty,
// traps, pairWith? }) a js/listening/data.js-be kerülnek, változatlanul (a meaningHu neve itt hu). A mondatok a
// mondat/listening.json-ba: { id: a minta azonosítója és a példa sorszáma, text: a kana, romaji, hu, jlpt, label: a
// minta }; a Mondatok mód első körénél töltődnek be (a service worker a leckék tárában tartja; az URL-ben a
// tartalom kivonata). A hibák szövegében a <strong>X</strong> helyén **X**, a {correct} és a {chosen} helye
// megmarad (a felület emeli ki, HTML nélkül). A tipográfia a LexiLearné: a gondolatjel helyén kettőspont,
// pontosvessző vagy vessző, „…” idézőjel, tizedesvessző. A „Minimal pair” kategória magyarul: Minimális pár.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_JSON = path.join(ROOT, 'mondat', 'listening.json');
const OUT_JS = path.join(ROOT, 'js', 'listening', 'data.js');

const [audioSrc, coreSrc, grammarSrc] = process.argv.slice(2);
if (!audioSrc || !coreSrc || !grammarSrc) {
  console.error('Használat: node tools/import-listening.mjs <NihonCore js/data/audio.js> <NihonCore js/data/core.js> <NihonCore js/data/grammar.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(coreSrc, 'utf8')}\n${readFileSync(audioSrc, 'utf8')}\n${readFileSync(grammarSrc, 'utf8')}
this.L = NIHONCORE_AUDIO_LESSONS; this.C = NIHONCORE_AUDIO_CATEGORIES; this.T = NIHONCORE_AUDIO_TIERS;
this.E = NIHONCORE_AUDIO_ERROR_TYPES; this.G = NIHONCORE_GRAMMAR_PATTERNS;`, ctx);

// a NihonCore-ban „X" (magyar nyitó, egyenes záró) és "X" is előfordul: előbb az előbbi, aztán a maradék pár
const quotes = s => String(s ?? '').replace(/„([^”"„]*)"/g, '„$1”').replace(/"([^"]*)"/g, '„$1”');
const dash = (s, sep = ', ') => String(s).replace(/\s+—\s+/g, sep);
const decimal = s => String(s).replace(/(\d)\.(\d)/g, '$1,$2');
const noHtml = s => String(s)
  .replace(/<strong class="pfe-jp-ok">\{correct\}<\/strong>/g, '{correct}')
  .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
  .replace(/<em>(.*?)<\/em>/g, '$1');

const CAT_NAMES = { pair: 'Minimális pár' };
const categories = Object.entries(ctx.C).map(([id, name]) => ({ id, name: CAT_NAMES[id] || name }));
const catIds = new Set(categories.map(c => c.id));

const lessons = ctx.L.map(l => {
  if (!catIds.has(l.category)) throw new Error(`Ismeretlen kategória: ${l.id} (${l.category})`);
  const o = { id: l.id, text: l.text, romaji: l.romaji, hu: dash(quotes(l.meaningHu)), category: l.category, difficulty: l.difficulty, traps: [...(l.traps || [])] };
  if (l.pairWith) o.pairWith = l.pairWith;
  return o;
});
const ids = new Set(lessons.map(l => l.id));
if (ids.size !== lessons.length) throw new Error('Ismétlődő hanganyag-azonosító');
if (new Set(lessons.map(l => l.text)).size !== lessons.length) throw new Error('Két hanganyag szövege azonos');
lessons.forEach(l => {
  if (!l.pairWith) return;
  const p = lessons.find(x => x.id === l.pairWith);
  if (!p || p.pairWith !== l.id) throw new Error(`Hibás minimális pár: ${l.id} → ${l.pairWith}`);
});

const tiers = ctx.T.map(t => ({ id: t.id, name: t.nameHu, sub: decimal(t.sub), speed: t.speed }));
// a mora-hiba szövegében a gondolatjel két tagmondatot választ el: pontosvessző
const errors = Object.fromEntries(Object.entries(ctx.E).map(([code, e]) => [code, {
  title: e.title,
  message: dash(noHtml(e.template), code === 'mora' ? '; ' : ': ')
}]));
const leftover = Object.values(errors).filter(e => /[<>—]/.test(e.title + e.message));
if (leftover.length) throw new Error(`Maradt HTML vagy gondolatjel a hibák szövegében: ${JSON.stringify(leftover)}`);

const sentences = [];
ctx.G.forEach(p => (p.examples || []).forEach((ex, i) => {
  if (!ex.kana) return;
  sentences.push({ id: `${p.id}_${i}`, text: ex.kana, romaji: ex.romaji || '', hu: quotes(ex.hu || ''), jlpt: p.jlpt || 'N4', label: p.label });
}));
if (new Set(sentences.map(s => s.id)).size !== sentences.length) throw new Error('Ismétlődő mondat-azonosító');
const levels = {};
sentences.forEach(s => { levels[s.jlpt] = (levels[s.jlpt] || 0) + 1; });

const json = `[\n${sentences.map(s => JSON.stringify(s)).join(',\n')}\n]\n`;
const hash = createHash('sha1').update(json).digest('hex').slice(0, 10);
mkdirSync(path.dirname(OUT_JSON), { recursive: true });
mkdirSync(path.dirname(OUT_JS), { recursive: true });
writeFileSync(OUT_JSON, json);

const js = `// LexiLearn – listening/data.js (V13.158)
// A Hallás & Kiejtés adata: a NihonCore Hallás & Kiejtés modulja 1:1-ben (tools/import-listening.mjs; GENERÁLT FÁJL).
// AUDIO_LESSONS: a ${lessons.length} hanganyag (text: kana, romaji, hu: jelentés, category, difficulty, traps: a hangcsapdák:
// long_vowel hosszú magánhangzó, sokuon kis っ, mora; pairWith: a minimális pár másik tagja). AUDIO_CATEGORIES: a
// kategóriák sorrendben. AUDIO_TIERS: a lejátszási tempók (a tempó csak a lejátszás sebessége, a készlet mindig a
// teljes). AUDIO_ERRORS: a hibák címe és magyarázata (**…** = kiemelés; {correct}: a helyes, {chosen}: a választott vagy
// beírt alak, {romaji}, {meaning}). A Mondatok mód ${sentences.length} mondata (a nyelvtani minták kanás példái) a
// mondat/listening.json-ban; az URL-ben a kivonat: PRO_HASH.
export const PRO_URL = 'mondat/listening.json';
export const PRO_HASH = '${hash}';
export const PRO_COUNT = ${sentences.length};
export const PRO_LEVELS = ${JSON.stringify(levels)};

export const AUDIO_CATEGORIES = [
${categories.map(c => `  ${JSON.stringify(c)}`).join(',\n')}
];

export const AUDIO_TIERS = [
${tiers.map(t => `  ${JSON.stringify(t)}`).join(',\n')}
];

export const AUDIO_ERRORS = {
${Object.entries(errors).map(([k, e]) => `  ${k}: ${JSON.stringify(e)}`).join(',\n')}
};

export const AUDIO_LESSONS = [
${lessons.map(l => `  ${JSON.stringify(l)}`).join(',\n')}
];
`;
writeFileSync(OUT_JS, js);
const cats = {};
lessons.forEach(l => { cats[l.category] = (cats[l.category] || 0) + 1; });
console.log(`${lessons.length} hanganyag (${Object.entries(cats).map(([k, v]) => `${k}: ${v}`).join(', ')}), ${sentences.length} mondat (${Object.entries(levels).map(([k, v]) => `${k}: ${v}`).join(', ')}) → ${path.relative(ROOT, OUT_JS)}, ${path.relative(ROOT, OUT_JSON)} (${hash})`);
