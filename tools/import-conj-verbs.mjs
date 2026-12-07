// LexiLearn – tools/import-conj-verbs.mjs (V13.150)
// A ragozás alapigéi: a NihonCore Ragozó modul igelistája (168 ige), 1:1-ben átvéve.
//
//   node tools/import-conj-verbs.mjs <NihonCore js/data/verbs.js>
//
// Egyszeri átvétel: a NIHONCORE_VERBS tömbből a js/conj/verbs.js (CORE_VERBS). A csoport a LexiLearn
// ragozási osztályára áll át (conj/engine.js): godan → u (a 行く: iku, a くださる: honor), ichidan → ru,
// rendhagyó → suru / kuru. A jelentés, a szint (N5 / N4), a téma, a példamondat és a megjegyzés változatlan;
// az ál-ru-igék (látszólag ru-igék, de u-igék: 帰る, 走る, 入る …) jelet kapnak (pseudo). A hullámvonal
// 〜 → ～, mint a leckékben. Az átvétel után a js/conj/verbs.js kézzel szerkeszthető.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'conj', 'verbs.js');

const src = process.argv[2];
if (!src) {
  console.error('Használat: node tools/import-conj-verbs.mjs <NihonCore js/data/verbs.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(src, 'utf8')}\nthis.VERBS = NIHONCORE_VERBS;`, ctx);

const wave = s => String(s ?? '').replace(/〜/g, '～');
const clsOf = v => {
  if (v.group === 'ichidan') return 'ru';
  if (v.group === 'irregular') return v.id; // suru, kuru
  if (v.irregularTe) return 'iku';
  if (v.kana === 'くださる') return 'honor';
  return 'u';
};

const verbs = ctx.VERBS.map(v => {
  const out = { id: v.id, kanji: v.kanji, kana: v.kana, cls: clsOf(v), level: v.level, theme: v.theme || 'daily', hu: v.meaningHu };
  if (v.pseudoIchidan) out.pseudo = true;
  out.ex = { jp: wave(v.example.jp), romaji: v.example.romaji, hu: wave(v.example.hu) };
  if (v.note) out.note = wave(v.note);
  return out;
});

const header = `// LexiLearn – conj/verbs.js (V13.150)
// A ragozás alapigéi: a NihonCore Ragozó modul igelistája (${verbs.length} ige), 1:1-ben átvéve
// (tools/import-conj-verbs.mjs). Mezők: id, kanji, kana, cls (a ragozási osztály, conj/engine.js: u, iku, honor,
// ru, suru, kuru), level (N5 / N4), theme (daily, movement, transitivity, clothing, giving, state, weather), hu
// (jelentés), pseudo (ál-ru-ige: る-re végződik, de u-ige), ex (példamondat: jp, romaji, hu), note (megjegyzés).
// Kézzel szerkeszthető; új ige = új sor.
`;
const body = verbs.map(v => `  ${JSON.stringify(v)}`).join(',\n');
writeFileSync(OUT, `${header}export const CORE_VERBS = [\n${body}\n];\n`);
console.log(`${verbs.length} ige → ${path.relative(ROOT, OUT)}`);
