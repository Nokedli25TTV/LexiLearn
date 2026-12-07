// LexiLearn – tools/import-counters.mjs (V13.152)
// A Számlálók gyakorló adata: a NihonCore Számláló Szavak modulja (12 számlálószó, 5 kategória, 102 tárgy), 1:1-ben.
//
//   node tools/import-counters.mjs <NihonCore js/data/counters.js>
//
// Egyszeri átvétel: a NIHONCORE_COUNTERS, NIHONCORE_COUNTER_CATEGORIES és NIHONCORE_COUNTER_ITEMS tömbökből a
// js/counter/data.js. A számlálószó olvasatai 1–10-ig kanával és a hangváltozás fajtájával (change: native,
// yo-form, sokuon-p / -s / -k, rendaku-b / -z / -g); a leírás, a kategória, a tárgy neve, japán neve, szintje,
// elsődleges és elfogadott további számlálója változatlan. Az emoji elmarad (a LexiLearn felülete emoji nélküli),
// a romaji is (a gyakorló a kanából számol). A tipográfia a LexiLearné: a gondolatjel helyén kettőspont, a
// számtartomány nagykötőjellel (1–10), az & helyett „és”. Az átvétel után a js/counter/data.js kézzel szerkeszthető.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'counter', 'data.js');

const src = process.argv[2];
if (!src) {
  console.error('Használat: node tools/import-counters.mjs <NihonCore js/data/counters.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(src, 'utf8')}
this.C = NIHONCORE_COUNTERS; this.K = NIHONCORE_COUNTER_CATEGORIES; this.I = NIHONCORE_COUNTER_ITEMS;`, ctx);

const typo = s => String(s ?? '').replace(/\s+—\s+/g, ': ').replace(/(\d)-(\d)/g, '$1–$2').replace(/\s*&\s*/g, ' és ');
const counters = Object.values(ctx.C).map(c => ({
  id: c.id, jp: c.jp, romaji: c.romaji, hu: c.nameHu, desc: typo(c.description),
  readings: Object.fromEntries(Object.entries(c.readings).map(([n, r]) => [n, r.irregular ? { kana: r.kana, change: r.changeType } : { kana: r.kana }]))
}));
const categories = ctx.K.map(k => ({ id: k.id, name: typo(k.nameHu).replace(/ és ([A-ZÁÉ])/, (m, c) => ` és ${c.toLowerCase()}`), counters: [...k.counters] }));
const items = ctx.I.map(i => {
  const out = { id: i.id, hu: i.nameHu, jp: i.nameJp, level: i.minLevel, primary: i.primary };
  if (i.alternatives?.length) out.alt = [...i.alternatives];
  return out;
});

const header = `// LexiLearn – counter/data.js (V13.152)
// A Számlálók gyakorló adata: a NihonCore Számláló Szavak modulja 1:1-ben (tools/import-counters.mjs).
// COUNTERS: ${counters.length} számlálószó (id, jp, romaji, hu: mit számol, desc: leírás, readings: 1–10 olvasat kanával;
// change: a hangváltozás fajtája, ha rendhagyó: native, yo-form, sokuon-p / -s / -k, rendaku-b / -z / -g).
// CATEGORIES: ${categories.length} kategória a számlálók csoportosításához. ITEMS: ${items.length} tárgy (hu, jp, level, primary: a
// számlálója, alt: elfogadott további számláló). Kézzel szerkeszthető; új tárgy = új sor.
`;
const lines = [
  header,
  'export const COUNTERS = [',
  counters.map(c => `  ${JSON.stringify(c)}`).join(',\n'),
  '];',
  '',
  'export const CATEGORIES = [',
  categories.map(c => `  ${JSON.stringify(c)}`).join(',\n'),
  '];',
  '',
  'export const ITEMS = [',
  items.map(i => `  ${JSON.stringify(i)}`).join(',\n'),
  '];',
  ''
];
writeFileSync(OUT, lines.join('\n'));
console.log(`${counters.length} számláló, ${categories.length} kategória, ${items.length} tárgy → ${path.relative(ROOT, OUT)}`);
