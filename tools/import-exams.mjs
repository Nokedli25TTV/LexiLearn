// LexiLearn – tools/import-exams.mjs (V13.164)
// A dolgozatok leírása: a NihonCore NIHONCORE_EXAMS listája (8 kis teszt, 4 nagy dolgozat, 2 próbavizsga), 1:1-ben.
//
//   node tools/import-exams.mjs <NihonCore js/data/core.js>
//
// Egyszeri átvétel; ez írja a GENERÁLT js/exam/data.js-t. Mezők: id (a tanulási út lépésének azonosítója is), kind
// (quick | big | mock), glyph, title, desc, lessons (a leckék azonosítói), a próbavizsgánál level, plan (kérdésszám
// típusonként) és parts (a külön mért részek: title, minutes, secs). A tipográfia a LexiLearné: a gondolatjel helyén
// kettőspont, felkiáltójel nélkül. Az átvétel ellenőrzi, hogy minden lecke létezik a LexiLearnben (course/<id>.json),
// és hogy minden dolgozat lépése megvan a tanulási úton (js/path/data.js).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'exam', 'data.js');

const [coreSrc] = process.argv.slice(2);
if (!coreSrc) {
  console.error('Használat: node tools/import-exams.mjs <NihonCore js/data/core.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(coreSrc, 'utf8')}\nthis.E = NIHONCORE_EXAMS;`, ctx);

const text = s => String(s ?? '').replace(/\s+—\s+/g, ': ').replace(/\.\.\./g, '…');
function clean(where, s) {
  const out = text(s);
  if (/[—!"]/.test(out)) throw new Error(`${where}: gondolatjel, felkiáltójel vagy egyenes idézőjel maradt: ${out}`);
  return out;
}

const lessonExists = id => { try { readFileSync(path.join(ROOT, 'course', `${id}.json`)); return true; } catch (e) { return false; } };
const pathSrc = readFileSync(path.join(ROOT, 'js', 'path', 'data.js'), 'utf8');
const SECS = new Set(['gram', 'part', 'write', 'read', 'listen']);
const PLAN_KEYS = new Set(['quiz', 'pattern', 'read', 'particle', 'puzzle', 'conj', 'cloze', 'passage', 'listen']);

const exams = ctx.E.map(e => {
  const where = `dolgozat ${e.id}`;
  if (!['quick', 'big', 'mock'].includes(e.kind)) throw new Error(`${where}: ismeretlen fajta: ${e.kind}`);
  e.lessons.forEach(id => { if (!lessonExists(id)) throw new Error(`${where}: nincs ilyen lecke: ${id}`); });
  if (!pathSrc.includes(`"module":"exam","exam":"${e.id}"`)) throw new Error(`${where}: nincs lépése a tanulási úton`);
  const out = { id: e.id, kind: e.kind, glyph: e.glyph, title: clean(where, e.title), desc: clean(where, e.desc), lessons: e.lessons.slice() };
  if (e.level) out.level = e.level;
  if (e.plan) {
    Object.keys(e.plan).forEach(k => { if (!PLAN_KEYS.has(k)) throw new Error(`${where}: ismeretlen kérdéstípus: ${k}`); });
    out.plan = { ...e.plan };
  }
  if (e.parts) {
    out.parts = e.parts.map(p => {
      p.secs.forEach(s => { if (!SECS.has(s)) throw new Error(`${where}: ismeretlen rész: ${s}`); });
      return { title: clean(where, p.title), minutes: p.minutes, secs: p.secs.slice() };
    });
  }
  return out;
});

const kinds = exams.reduce((m, e) => ({ ...m, [e.kind]: (m[e.kind] || 0) + 1 }), {});
const head = `// LexiLearn – exam/data.js (V13.164) · GENERÁLT FÁJL: node tools/import-exams.mjs <NihonCore js/data/core.js>
// A dolgozatok a NihonCore-ból (NIHONCORE_EXAMS), 1:1-ben: ${kinds.quick} kis teszt (négy leckénként, 30 perc, 30 kérdés),
// ${kinds.big} nagy dolgozat (tizenkét leckénként, 60 perc, 60 kérdés), ${kinds.mock} próbavizsga (a JLPT N5 és N4 mintájára, saját
// tervvel és külön mért részekkel). Mezők: id (a tanulási út lépésének azonosítója is), kind (quick | big | mock),
// glyph, title, desc, lessons; a próbavizsgánál level, plan (kérdésszám típusonként), parts (title, minutes, secs).
// A kérdések kitöltésenként a leckék anyagából állnak össze (exam/engine.js).
`;
const body = `export const EXAMS = [\n${exams.map(e => `  ${JSON.stringify(e)}`).join(',\n')}\n];\n`;
writeFileSync(OUT, head + body);
console.log(`${exams.length} dolgozat → ${path.relative(ROOT, OUT)} (${JSON.stringify(kinds)})`);
