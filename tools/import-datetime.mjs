// LexiLearn – tools/import-datetime.mjs (V13.153)
// A Dátum és idő gyakorló adata: a NihonCore Dátum & Idő modulja (10 kategória, 289 elem), 1:1-ben.
//
//   node tools/import-datetime.mjs <NihonCore js/data/datetime.js> <NihonCore js/data/core.js>
//
// Egyszeri átvétel: a NIHONCORE_DT_* tömbökből (hónapok, napok, hét napjai, időpontok, 24 órás idő, percek, évek,
// relatív idő, életkor, időtartam) és a core.js NIHONCORE_DT_CATEGORIES listájából a js/datetime/data.js. Az elem
// kandzsija, kanája, romajija, magyar jelentése, a rendhagyó jelölés és a hangváltozás fajtája (change), a második
// helyes olvasat (alt), a számláló (unit), a hibás „szabályos” alak (naive), az összetett (composite) és a
// császári (imperial) jelölés változatlan; a szám (num) az időpontoknál és az éveknél a kandzsiból jön. A kategória
// emojija elmarad (a LexiLearn felülete emoji nélküli). A tipográfia a LexiLearné: a „..” helyén nagykötőjel, a
// számtartomány nagykötőjellel (1–10), a gondolatjel helyén kettőspont, „irregular” helyett „rendhagyó”, felkiáltójel
// és „...” nélkül. Az alapból bekapcsolt kategóriák a NihonCore szerint (hónapok, napok, hét napjai, időpontok).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'datetime', 'data.js');

const [src, coreSrc] = process.argv.slice(2);
if (!src || !coreSrc) {
  console.error('Használat: node tools/import-datetime.mjs <NihonCore js/data/datetime.js> <NihonCore js/data/core.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(src, 'utf8')}
this.D = { months: NIHONCORE_DT_MONTHS, days: NIHONCORE_DT_DAYS, weekdays: NIHONCORE_DT_WEEKDAYS, times: NIHONCORE_DT_TIMES,
  hours24: NIHONCORE_DT_HOURS24, minutes: NIHONCORE_DT_MINUTES, years: NIHONCORE_DT_YEARS, relative: NIHONCORE_DT_RELATIVE,
  ages: NIHONCORE_DT_AGES, durations: NIHONCORE_DT_DURATIONS };`, ctx);
// a core.js-ből csak a kategória-lista kell (a fájl többi része böngészős globálisokra épül)
const catSrc = readFileSync(coreSrc, 'utf8').match(/const NIHONCORE_DT_CATEGORIES = \[[\s\S]*?\n\];/)[0];
vm.runInContext(`${catSrc}\nthis.K = NIHONCORE_DT_CATEGORIES;`, ctx);

const DEFAULT_ON = ['months', 'days', 'weekdays', 'times'];
const typo = s => String(s ?? '')
  .replace(/\s+—\s+/g, ': ')
  .replace(/\.\.\./g, '…')
  .replace(/\.\./g, '–')
  .replace(/(\d)-(\d)/g, '$1–$2')
  .replace(/\birregular\b/g, 'rendhagyó')
  .replace(/!/g, '');

const categories = ctx.K.map(k => ({ id: k.id, name: k.nameHu, hint: typo(k.hint), on: DEFAULT_ON.includes(k.id) }));
// a szám: az időpontoknál a kandzsiból (4時半 → 4, 午前9時 → 9), az éveknél a nyugati év vagy a korszak éve (元年 → 1)
const numOf = (cat, e) => {
  if (typeof e.num === 'number') return e.num;
  if (cat === 'times' || cat === 'hours24') { const m = e.kanji.match(/(\d+)時/); return m ? Number(m[1]) : undefined; }
  if (cat === 'years') { const m = e.kanji.match(/(\d+)年/); return m ? Number(m[1]) : e.kanji.includes('元年') ? 1 : undefined; }
  return undefined;
};
const items = [];
categories.forEach(k => ctx.D[k.id].forEach(e => {
  const out = { id: e.id, cat: k.id, kanji: e.kanji, kana: e.kana, romaji: e.romaji, hu: typo(e.meaningHu) };
  const num = numOf(k.id, e);
  if (num !== undefined) out.num = num;
  if (e.short) out.short = e.short;
  if (e.unit) out.unit = e.unit;
  if (e.irregular) out.irregular = true;
  if (e.changeType) out.change = e.changeType;
  if (e.naive) out.naive = e.naive;
  if (e.alt) out.alt = { kana: e.alt.kana, romaji: e.alt.romaji };
  if (e.composite) out.composite = true;
  if (e.imperial) out.imperial = true;
  items.push(out);
}));

const header = `// LexiLearn – datetime/data.js (V13.153)
// A Dátum és idő gyakorló adata: a NihonCore Dátum & Idő modulja 1:1-ben (tools/import-datetime.mjs).
// DT_CATEGORIES: ${categories.length} kategória (id, name, hint, on: alapból bekapcsolva).
// DT_ITEMS: ${items.length} elem (id, cat: a kategória, kanji, kana, romaji, hu: jelentés; num: a szám; short: a hét napjának
// rövid alakja; unit: a számláló kanája (életkor, időtartam); irregular: rendhagyó olvasat; change: a hangváltozás
// fajtája (native, sokuon-p / -s / -k, rendaku-p, yo-form, shichi-form, ku-form); naive: a hibás „szabályos” alak;
// alt: második helyes olvasat; composite: 午前 / 午後 összetett; imperial: császári korszak éve). Kézzel szerkeszthető.
`;
const lines = [
  header,
  'export const DT_CATEGORIES = [',
  categories.map(c => `  ${JSON.stringify(c)}`).join(',\n'),
  '];',
  '',
  'export const DT_ITEMS = [',
  items.map(i => `  ${JSON.stringify(i)}`).join(',\n'),
  '];',
  ''
];
writeFileSync(OUT, lines.join('\n'));
console.log(`${categories.length} kategória, ${items.length} elem → ${path.relative(ROOT, OUT)}`);
