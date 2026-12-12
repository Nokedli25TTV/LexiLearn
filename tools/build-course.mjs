// LexiLearn – tools/build-course.mjs (V13.148)
// A leckék (a NihonCore-ból átvett tananyag) adatfájljai.
//
//   node tools/build-course.mjs                    a course/*.json-ból újraírja a course_index.js-t
//   node tools/build-course.mjs --import <fájl>    egyszeri átvétel: a NihonCore js/data/course.js
//                                                   NIHONCORE_COURSE tömbjéből course/<id>.json, majd az index
//
// A forrás a course/<id>.json: egy fájl egy lecke (l0 előkészítő, l1–l48 a Dekiru leckéi, k1–k8 kiegészítő),
// kézzel szerkeszthető. Ha egy lecke változik, ezt a szkriptet újra kell futtatni: az index a lecke
// tartalmának kivonata (h), ebből tudja az app és a service worker, hogy az új változat kell
// (tests/course-data.test.js ellenőrzi, hogy az index friss).
//
// Az átvételkor a szövegek a LexiLearn jelöléseire állnak át: a furigana {漢字|かな} → 漢字[かな],
// a hullámvonal 〜 (U+301C) → ～ (U+FF5E), mint a grammar_n3.js-ben.
//
// course_index.js (indításkor töltődik, globális COURSE_INDEX): leckénként a fejléc (id, no, book, badge,
// kicker, label, title, lead), a kivonat (h), own (csak a saját kérdései: az előkészítő lecke), és a
// nyelvtani pontok a gyakorláshoz: pattern (a pont címe), name (mit jelent), ex ([[japán, magyar], …]),
// watch (a „Figyelj”, ha van). A teljes leckét az olvasó a course/<id>.json-ból tölti be.
// V13.173: laps, a lecke tartalmi lapjainak kulcsai az olvasó sorrendjében (js/features/course-laps.js); ezzel ellenőrzi az
// app a visszaolvasott lapkövetést (csak a lecke mostani lapjai érvényesek), a lecke betöltése nélkül is.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { courseLapIds } from '../js/features/course-laps.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'course');
const INDEX = path.join(ROOT, 'course_index.js');

const NC_RUBY = /\{([^|{}]+)\|([^|{}]+)\}/g;
const convert = v => {
  if (typeof v === 'string') return v.replace(NC_RUBY, '$1[$2]').replace(/〜/g, '～');
  if (Array.isArray(v)) return v.map(convert);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, convert(x)]));
  return v;
};

const lessonJson = lesson => `${JSON.stringify(lesson, null, 2)}\n`;
const hashOf = text => createHash('sha1').update(text).digest('hex').slice(0, 10);
const plain = s => String(s || '').replace(/<\/?[bi]>/g, '');

// Az index egy leckéje (a course-data teszt is ezzel számol)
export function indexEntry(lesson, text) {
  const e = { id: lesson.id, no: lesson.no, book: lesson.book };
  for (const k of ['badge', 'kicker', 'label']) if (lesson[k] !== undefined) e[k] = lesson[k];
  Object.assign(e, { title: lesson.title, lead: lesson.lead, h: hashOf(text) });
  if (lesson.ownOnly) e.own = true;
  e.laps = courseLapIds(lesson);
  e.points = lesson.points.map(p => {
    const out = { pattern: p.title, name: p.sub, ex: (p.examples || []).map(x => [x.jp, x.hu]) };
    if (p.tip) out.watch = plain(p.tip);
    return out;
  });
  return e;
}

export function readLessons(dir = DIR) {
  return readdirSync(dir).filter(f => f.endsWith('.json'))
    .map(f => { const text = readFileSync(path.join(dir, f), 'utf8'); return { lesson: JSON.parse(text), text }; })
    .sort((a, b) => a.lesson.no - b.lesson.no);
}

export function indexSource(lessons) {
  const rows = lessons.map(({ lesson, text }) => `  ${JSON.stringify(indexEntry(lesson, text))}`);
  return `/* ─── V13.148: a leckék indexe (GENERÁLT FÁJL, ne szerkeszd kézzel) ───
   Előállítja: node tools/build-course.mjs (a course/*.json leckékből). A teljes lecke az olvasóban
   töltődik be a course/<id>.json-ból; itt a listákhoz és a nyelvtan gyakorláshoz kellő rész van:
   { id, no, book, badge?, kicker?, label?, title, lead, h (a lecke kivonata), own? (csak saját kérdés),
     laps (V13.173: a tartalmi lapok kulcsai), points: [{ pattern, name, ex: [[japán, magyar], …], watch? }] } */
const COURSE_INDEX = [
${rows.join(',\n')}
];
`;
}

function importFrom(file) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${readFileSync(file, 'utf8')}\n;globalThis.__C = NIHONCORE_COURSE;`, ctx, { filename: file });
  const course = ctx.__C;
  mkdirSync(DIR, { recursive: true });
  course.forEach(l => writeFileSync(path.join(DIR, `${l.id}.json`), lessonJson(convert(l))));
  console.log(`${course.length} lecke → course/`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--import');
  if (i > 0) importFrom(path.resolve(process.argv[i + 1]));
  const lessons = readLessons();
  writeFileSync(INDEX, indexSource(lessons));
  console.log(`course_index.js: ${lessons.length} lecke, ${lessons.reduce((n, x) => n + x.lesson.points.length, 0)} pont`);
}
