// LexiLearn – tools/import-conj-adjectives.mjs (V13.151)
// A ragozás alapmelléknevei: a NihonCore Melléknév modul listája (109 i- és 40 na-melléknév), 1:1-ben átvéve.
//
//   node tools/import-conj-adjectives.mjs <NihonCore js/data/adjectives.js>
//
// Egyszeri átvétel: a NIHONCORE_I_ADJECTIVES és NIHONCORE_NA_ADJECTIVES tömbökből a js/conj/adjectives.js
// (CORE_ADJECTIVES). A típus a LexiLearn ragozási osztályára áll át (conj/engine.js): i-adj → iadj, na-adj →
// naadj. A jelentés, a szint (N5–N1), a példamondat és a megjegyzés változatlan; a tő, a romaji és az いい-
// kivétel jele elmarad (a motor a kanából számolja: いい → よくない). A hullámvonal 〜 → ～, mint a leckékben.
// Az átvétel után a js/conj/adjectives.js kézzel szerkeszthető.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'conj', 'adjectives.js');

const src = process.argv[2];
if (!src) {
  console.error('Használat: node tools/import-conj-adjectives.mjs <NihonCore js/data/adjectives.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(src, 'utf8')}\nthis.ADJ = [...NIHONCORE_I_ADJECTIVES, ...NIHONCORE_NA_ADJECTIVES];`, ctx);

const wave = s => String(s ?? '').replace(/〜/g, '～');
const adjs = ctx.ADJ.map(a => {
  const out = { id: a.id, kanji: a.kanji, kana: a.kana, cls: a.type === 'na-adj' ? 'naadj' : 'iadj', level: a.level, hu: a.meaningHu };
  out.ex = { jp: wave(a.example.jp), romaji: a.example.romaji, hu: wave(a.example.hu) };
  if (a.note) out.note = wave(a.note);
  return out;
});
const n = cls => adjs.filter(a => a.cls === cls).length;

const header = `// LexiLearn – conj/adjectives.js (V13.151)
// A ragozás alapmelléknevei: a NihonCore Melléknév modul listája (${n('iadj')} i- és ${n('naadj')} na-melléknév), 1:1-ben
// átvéve (tools/import-conj-adjectives.mjs). Mezők: id, kanji, kana, cls (a ragozási osztály, conj/engine.js: iadj,
// naadj), level (N5–N1), hu (jelentés), ex (példamondat: jp, romaji, hu), note (megjegyzés).
// Kézzel szerkeszthető; új melléknév = új sor.
`;
const body = adjs.map(a => `  ${JSON.stringify(a)}`).join(',\n');
writeFileSync(OUT, `${header}export const CORE_ADJECTIVES = [\n${body}\n];\n`);
console.log(`${adjs.length} melléknév → ${path.relative(ROOT, OUT)}`);
