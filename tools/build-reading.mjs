// LexiLearn – tools/build-reading.mjs (V13.176, V13.177, V13.178)
// Az olvasmányok adatfájljai.
//
//   node tools/build-reading.mjs        a reading-src/*.txt szerzői jegyzetekből: reading/<id>.json és reading_index.js,
//                                       közben a tartalmi ellenőrzés (tools/reading-lib.mjs); hibánál kilépési kód 1
//   node tools/build-reading.mjs --check olvasmanyok-2/src
//                                       egy másik mappa szövegeinek ellenőrzése; nem ír semmit
//
// A forrás a reading-src/<n>-<szint>-<név>.txt (kézzel szerkeszthető, a formátum a reading-lib.mjs parseNote-jánál).
// V13.177: mellette a reading-src/extra/<ugyanaz a név>.txt, a kiegészítő réteg (jelentésválasztás, nyelvtani
// megjegyzések, szövegértési kérdések; a formátum a reading-lib.mjs parseExtra-jánál). A JSON végére három kulcs
// kerül (vocab, notes, questions); ezek nélkül a JSON betűre a V13.176-os, a jóváhagyott szöveg tehát nem változik.
// A reading/<id>.json és a reading_index.js generált: ha egy jegyzet változik, ezt a szkriptet újra kell futtatni
// (a tests/reading-data.test.js ellenőrzi, hogy mindkettő friss). Új szövegnél a tools/reading-senses.mjs
// listáját kézzel át kell nézni (a nem tanított jelentések miatt, lásd reading-lib.mjs UNTAUGHT_SENSES).
//
// reading_index.js (indításkor töltődik, globális READING_INDEX): szövegenként
// { id, type, jlpt, title, titleHu, lead, words, kanji, h (a JSON kivonata), ch: [{ id, title?, titleHu?, words, paras, q?, qh? }], ks? }
// ks: a kana nézet egyértelműsítő szóközei, { 'c3/p3': [2] } (bekezdés → a szóegységek indexei).
// q, qh (V13.177): a fejezet szövegértési kérdéseinek száma és a kérdéssor kivonata; a mentett eredmény (legutóbbi,
// legjobb) csak ugyanahhoz a kérdéssorhoz számít.
// Olvasmányok 2.0: mellette READING_WORDS, a szövegek szólistája a személyes szókincsfedettséghez (js/reading/coverage.js):
// szöveg → { w: { n: [a szókártya kanája, …] }, g: { n: [kártya nélküli szó, …] } }, n az előfordulások száma.
// V13.178: a sorrend a fájl sorszáma szerint (a 10 a 9 után), a könyvtárban szintenként: előbb az N5, aztán az N4,
// a szinten belül a sorszám rendjében (döntés: 2026-12-17).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardKana, contentWords } from './reading-cards.mjs';
import { KANA_JOIN_OK, checkText, extraJson, isV2, kanaSplits, parseExtra, parseNote, textJson, wordCount } from './reading-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SRC = path.join(ROOT, 'reading-src');
export const EXTRA = path.join(SRC, 'extra');
export const OUT = path.join(ROOT, 'reading');
export const INDEX_FILE = path.join(ROOT, 'reading_index.js');

const hashOf = text => createHash('sha1').update(text).digest('hex').slice(0, 10);
// A fejezet kérdéssorának kivonata (a kérdések, a bekezdések és a válaszok sorrendben)
export const questionHash = list => hashOf(JSON.stringify(list));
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
  if (isV2(t)) Object.assign(e, { topic: t.topic, review: t.review }); // Olvasmányok 2.0: témakör és lektoráltság
  e.ch = t.chapters.map(c => {
    const qs = t.questions?.[c.id] || [];
    return { id: c.id, ...(c.title ? { title: c.title, titleHu: c.titleHu } : {}), words: wordCount(c.paras.flatMap(p => p.w)), paras: c.paras.map(p => p.id), ...(qs.length ? { q: qs.length, qh: questionHash(qs) } : {}) };
  });
  const ks = textSplits(t);
  if (Object.keys(ks).length) e.ks = ks;
  return e;
}

// A fedettség szólistája: a számolandó szavak (reading-cards.mjs contentWords) az előfordulásaik száma szerint csoportosítva.
// w: a szókártya kanája, ahogy az app kártyáján áll (よい → いい/よい); g: a kártya nélküli szó a szótári alakjával. A név, a
// szám és a nyelvtani elem kimarad. A hozzárendelést (@card, @other) így egyedül a build dönti el, az app nem találgat.
export function wordsEntry(t) {
  const e = { w: {}, g: {} };
  for (const c of contentWords(t)) {
    if (c.id) (e.w[c.n] ||= []).push(cardKana(c.key));
    else (e.g[c.n] ||= []).push(c.key.split('|')[0]);
  }
  return e;
}

// A forrásfájlok sorrendje: a sorszám (a név eleje) számként, egyezésnél a név
const fileNo = f => parseInt(f, 10);
export const byFileNo = (a, b) => (fileNo(a) - fileNo(b)) || (a < b ? -1 : a > b ? 1 : 0);
const LEVEL_ORDER = { N5: 0, N4: 1, N3: 2 };

// Minden szöveg a forrásból: { file, t (a JSON tartalma), text (a JSON fájl szövege), check }
// V13.177: a kiegészítő réteg (extra/<file>) a JSON végére kerül; a hibái a check.errors közé.
export function readSources(dir = SRC, extraDir = path.join(dir, 'extra')) {
  return readdirSync(dir).filter(f => f.endsWith('.txt')).sort(byFileNo).map(file => {
    const base = textJson(parseNote(readFileSync(path.join(dir, file), 'utf8')));
    const check = checkText(base);
    const xf = path.join(extraDir, file);
    let t = base;
    if (!existsSync(xf)) check.errors.push(`hiányzik a kiegészítő réteg: extra/${file}`);
    else {
      try {
        const x = extraJson(base, parseExtra(readFileSync(xf, 'utf8')));
        t = { ...base, ...x.json };
        check.errors.push(...x.errors);
      } catch (e) { check.errors.push(`kiegészítő réteg: ${e.message}`); }
    }
    return { file, t, text: jsonText(t), check };
  }).sort((a, b) => (LEVEL_ORDER[a.t.jlpt] ?? 9) - (LEVEL_ORDER[b.t.jlpt] ?? 9));
}

export function indexSource(items) {
  const rows = items.map(({ t, text }) => `  ${JSON.stringify(indexEntry(t, text))}`);
  const words = items.map(({ t }) => `  ${JSON.stringify(t.id)}: ${JSON.stringify(wordsEntry(t))}`);
  return `/* ─── V13.176: az olvasmányok indexe (GENERÁLT FÁJL, ne szerkeszd kézzel) ───
   Előállítja: node tools/build-reading.mjs (a reading-src/*.txt jegyzetekből). A teljes szöveg az olvasóban
   töltődik be a reading/<id>.json-ból; itt a könyvtárhoz és a haladás ellenőrzéséhez kellő rész van:
   { id, type, jlpt, title, titleHu, lead, words, kanji, h (a szöveg kivonata),
     ch: [{ id, title?, titleHu?, words, paras, q?, qh? (V13.177: a kérdések száma és a kérdéssor kivonata) }],
     ks? (a kana nézet egyértelműsítő szóközei) }
   READING_WORDS: a szövegek szólistája a szókincsfedettséghez (js/reading/coverage.js), az előfordulások száma szerint:
   { w: { n: [a szókártya kanája, …] }, g: { n: [kártya nélküli szó, …] } } */
const READING_INDEX = [
${rows.join(',\n')}
];
const READING_WORDS = {
${words.join(',\n')}
};
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checkDir = process.argv[2] === '--check' ? path.resolve(process.argv[3] || SRC) : null;
  const items = checkDir ? readSources(checkDir) : readSources();
  const ids = new Set();
  let failed = 0;
  if (!checkDir) mkdirSync(OUT, { recursive: true });
  for (const { t, text, check } of items) {
    if (ids.has(t.id)) check.errors.push('ismétlődő azonosító');
    ids.add(t.id);
    if (!checkDir) writeFileSync(path.join(OUT, `${t.id}.json`), text);
    if (check.errors.length) failed++;
    console.log(`${check.errors.length ? 'HIBA' : 'rendben'}  ${t.id} (${t.jlpt}, ${t.type}, ${t.chapters.length} fejezet): ${check.notes.join('; ')}`);
    check.errors.forEach(e => console.log('   - ' + e));
  }
  if (!checkDir) writeFileSync(INDEX_FILE, indexSource(items));
  console.log(failed ? `${failed} szövegben van hiba` : `mind a ${items.length} szöveg rendben${checkDir ? ' (csak ellenőrzés)' : '; reading_index.js frissítve'}`);
  if (failed) process.exitCode = 1;
}
