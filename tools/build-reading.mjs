// LexiLearn – tools/build-reading.mjs (V13.176)
// Az olvasmányok adatfájljai.
//
//   node tools/build-reading.mjs        a reading-src/*.txt szerzői jegyzetekből: reading/<id>.json és reading_index.js,
//                                       közben a tartalmi ellenőrzés (tools/reading-lib.mjs); hibánál kilépési kód 1
//
// A forrás a reading-src/<n>-<szint>-<név>.txt (kézzel szerkeszthető, a formátum a reading-lib.mjs parseNote-jánál).
// A reading/<id>.json és a reading_index.js generált: ha egy jegyzet változik, ezt a szkriptet újra kell futtatni
// (a tests/reading-data.test.js ellenőrzi, hogy mindkettő friss). Új szövegnél a tools/reading-senses.mjs
// listáját kézzel át kell nézni (a nem tanított jelentések miatt, lásd reading-lib.mjs UNTAUGHT_SENSES).
//
// reading_index.js (indításkor töltődik, globális READING_INDEX): szövegenként
// { id, type, jlpt, title, titleHu, lead, words, kanji, h (a JSON kivonata), ch: [{ id, title?, titleHu?, words, paras }], ks? }
// ks: a kana nézet egyértelműsítő szóközei, { 'c3/p3': [2] } (bekezdés → a szóegységek indexei).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KANA_JOIN_OK, checkText, kanaSplits, parseNote, textJson, wordCount } from './reading-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SRC = path.join(ROOT, 'reading-src');
export const OUT = path.join(ROOT, 'reading');
export const INDEX_FILE = path.join(ROOT, 'reading_index.js');

const hashOf = text => createHash('sha1').update(text).digest('hex').slice(0, 10);
export const jsonText = t => JSON.stringify(t, null, 1) + '\n';

// A kana nézet egyértelműsítései egy szövegben (a KANA_JOIN_OK kivételeivel)
export function textSplits(t) {
  const ks = {};
  for (const c of t.chapters) for (const p of c.paras) {
    const key = `${c.id}/${p.id}`;
    const ok = KANA_JOIN_OK[`${t.id}/${key}`] || {};
    const s = kanaSplits(p.w).map(x => x.i).filter(i => !ok[i]);
    if (s.length) ks[key] = s;
  }
  return ks;
}

export function indexEntry(t, text) {
  const r = checkText(t);
  const e = { id: t.id, type: t.type, jlpt: t.jlpt, title: t.title, titleHu: t.titleHu, lead: t.lead, words: r.words, kanji: r.kanji, h: hashOf(text) };
  e.ch = t.chapters.map(c => ({ id: c.id, ...(c.title ? { title: c.title, titleHu: c.titleHu } : {}), words: wordCount(c.paras.flatMap(p => p.w)), paras: c.paras.map(p => p.id) }));
  const ks = textSplits(t);
  if (Object.keys(ks).length) e.ks = ks;
  return e;
}

// Minden szöveg a forrásból: { file, t (a JSON tartalma), text (a JSON fájl szövege), check }
export function readSources(dir = SRC) {
  return readdirSync(dir).filter(f => f.endsWith('.txt')).sort().map(file => {
    const t = textJson(parseNote(readFileSync(path.join(dir, file), 'utf8')));
    return { file, t, text: jsonText(t), check: checkText(t) };
  });
}

export function indexSource(items) {
  const rows = items.map(({ t, text }) => `  ${JSON.stringify(indexEntry(t, text))}`);
  return `/* ─── V13.176: az olvasmányok indexe (GENERÁLT FÁJL, ne szerkeszd kézzel) ───
   Előállítja: node tools/build-reading.mjs (a reading-src/*.txt jegyzetekből). A teljes szöveg az olvasóban
   töltődik be a reading/<id>.json-ból; itt a könyvtárhoz és a haladás ellenőrzéséhez kellő rész van:
   { id, type, jlpt, title, titleHu, lead, words, kanji, h (a szöveg kivonata),
     ch: [{ id, title?, titleHu?, words, paras }], ks? (a kana nézet egyértelműsítő szóközei) } */
const READING_INDEX = [
${rows.join(',\n')}
];
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const items = readSources();
  const ids = new Set();
  let failed = 0;
  mkdirSync(OUT, { recursive: true });
  for (const { t, text, check } of items) {
    if (ids.has(t.id)) check.errors.push('ismétlődő azonosító');
    ids.add(t.id);
    writeFileSync(path.join(OUT, `${t.id}.json`), text);
    if (check.errors.length) failed++;
    console.log(`${check.errors.length ? 'HIBA' : 'rendben'}  ${t.id} (${t.jlpt}, ${t.type}, ${t.chapters.length} fejezet): ${check.notes.join('; ')}`);
    check.errors.forEach(e => console.log('   - ' + e));
  }
  writeFileSync(INDEX_FILE, indexSource(items));
  console.log(failed ? `${failed} szövegben van hiba` : `mind a ${items.length} szöveg rendben; reading_index.js frissítve`);
  if (failed) process.exitCode = 1;
}
