// Ugyanaz, mint a storage-format.test.js, a legrégebbi (V10 előtti, egyetlen objektumos) mentéssel: az átalakítása a négy mai
// kulcsra és ugyanilyen mentésfájl beolvasása. Külön fájl, mert az app egy tesztfájlban egyszer indul.
import { expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { goldenOf, runMonolithScenario } from './harness/storage-format.js';

const GOLDEN = path.join(path.dirname(fileURLToPath(import.meta.url)), 'golden', 'storage-format-old.txt');

it('a régi, egyetlen objektumos mentés átalakítása a rögzített', async () => {
  const steps = await runMonolithScenario();
  if (process.env.STORAGE_DUMP) writeFileSync(`${process.env.STORAGE_DUMP}-regi.json`, JSON.stringify(steps, null, 1));
  const text = goldenOf(steps);
  if (process.env.UPDATE_GOLDEN) writeFileSync(GOLDEN, text);
  expect(text).toBe(readFileSync(GOLDEN, 'utf8'));
}, 60000);
