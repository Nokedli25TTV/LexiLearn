// node run.mjs: a notes/*.txt szerzői jegyzetekből reading/<id>.json, majd az ellenőrzések
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkText, parseNote } from './lib.mjs';
const DIR = path.dirname(fileURLToPath(import.meta.url));
mkdirSync(path.join(DIR, 'reading'), { recursive: true });
const files = readdirSync(path.join(DIR, 'notes')).filter(f => f.endsWith('.txt')).sort();
const ids = new Set();
let failed = 0;
for (const f of files) {
  const t = parseNote(readFileSync(path.join(DIR, 'notes', f), 'utf8'));
  const { id, type, jlpt, title, titleHu, lead, chapters, gloss } = t;
  const json = { id, type, jlpt, title, titleHu, lead, chapters, ...(gloss ? { gloss } : {}) };
  writeFileSync(path.join(DIR, 'reading', `${id}.json`), JSON.stringify(json, null, 1) + '\n');
  const r = checkText(json);
  if (ids.has(id)) r.errors.push('ismétlődő azonosító'); ids.add(id);
  if (r.errors.length) failed++;
  console.log(`${r.errors.length ? 'HIBA' : 'rendben'}  ${id} (${jlpt}, ${type}, ${chapters.length} fejezet): ${r.notes.join('; ')}`);
  r.errors.forEach(e => console.log('   - ' + e));
}
console.log(failed ? `${failed} szövegben van hiba` : `mind a ${files.length} szöveg rendben`);
