// V13.140: a kanák vonássorrendje a KanjiVG-ből (https://kanjivg.tagaini.net), a Kana mód írásgyakorlásához.
// Használat: node tools/build-kana-strokes.mjs <KanjiVG mappa, amiben a kanji/ van>
//
// A js/kana/data.js minden jelét kiveszi (hiragana és katakana: alapjelek, zöngés, félzöngés, és az
// összevont hangok kis ゃゅょ / ャュョ jele), egyetlen tömör JSON fájlba, a kanjivg/n5.json formátumában:
//   kanjivg/kana.json   { "あ": [["M31.01,33c…", 22.51, 35], …], … }
// Elég a KanjiVG-ből a 148 kana SVG-je is, nem kell a teljes kiadás. A mostani fájl a r20250816 kiadásból
// készült (raw.githubusercontent.com/KanjiVG/kanjivg/r20250816/kanji/<kód>.svg).
//
// Licenc: a KanjiVG adatai CC BY-SA 3.0 (© Ulrich Apel); a kimenet ugyanezen licenc alatt áll.
// Újragenerálás után léptesd a sw.js KANJIVG_CACHE nevét (a telepített appok különben a régit tartják meg).
import fs from 'node:fs';
import path from 'node:path';
import { KANA } from '../js/kana/data.js';

const src = process.argv[2];
if (!src || !fs.existsSync(path.join(src, 'kanji'))) {
  console.error('Add meg a KanjiVG mappát (amiben a kanji/ alkönyvtár van).');
  process.exit(1);
}

const LICENSE = 'KanjiVG (c) Ulrich Apel, CC BY-SA 3.0, https://kanjivg.tagaini.net';

// Ugyanaz a feldolgozás, mint a tools/build-kanjivg.mjs-ben: vonásonként [útvonal, a szám x, y helye]
function parse(svg) {
  const strokes = [...svg.matchAll(/<path[^>]*\bid="kvg:[0-9a-f]+(?:-[a-zA-Z0-9]+)*-s(\d+)"[^>]*\bd="([^"]+)"/g)]
    .map(m => ({ n: Number(m[1]), d: m[2] }))
    .sort((a, b) => a.n - b.n);
  const numbers = [...svg.matchAll(/<text transform="matrix\(1 0 0 1 ([\d.-]+) ([\d.-]+)\)">(\d+)<\/text>/g)]
    .map(m => ({ n: Number(m[3]), x: Number(m[1]), y: Number(m[2]) }));
  const pos = new Map(numbers.map(t => [t.n, t]));
  return strokes.map(s => [s.d, pos.get(s.n)?.x ?? null, pos.get(s.n)?.y ?? null]);
}

// A táblázat sorrendjében, írásonként; az összevont hangokból csak a kis jel kell (a nagy már megvan)
const chars = [...new Set(KANA.flatMap(k => [...k.char]))];
const out = { _license: LICENSE };
const missing = [];
for (const ch of chars) {
  const code = ch.codePointAt(0).toString(16).padStart(5, '0');
  const file = path.join(src, 'kanji', `${code}.svg`);
  const strokes = fs.existsSync(file) ? parse(fs.readFileSync(file, 'utf8')) : [];
  if (strokes.length) out[ch] = strokes; else missing.push(ch);
}

const json = JSON.stringify(out);
fs.mkdirSync('kanjivg', { recursive: true });
fs.writeFileSync(path.join('kanjivg', 'kana.json'), json);
console.log(`kana: ${Object.keys(out).length - 1} jel, ${(json.length / 1024).toFixed(0)} KB`);
if (missing.length) {
  console.log(`Hiányzik a KanjiVG-ből (${missing.length}): ${missing.join(' ')}`);
  process.exit(1);
}
