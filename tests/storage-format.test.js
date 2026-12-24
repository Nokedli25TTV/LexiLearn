// A mentett és a felhőbe írt adatok formája nem változhat észrevétlenül: egy régi eszköz állapotából indulva a tárolás minden
// útja (betöltés, mentés minden módból, gyors bezárás, bejelentkezés, két irányú szinkron, biztonsági mentés, visszaállítás,
// vendég haladás átvétele, kijelentkezés) pontosan azt írja, ami a rögzített szövegben áll: a kulcsok neve, sorrendje, a
// dokumentumok neve és a teljes haladás. Az első rögzítés a 292c7fd kódjával készült, a nyelvi átalakítás előtt.
// Szándékos változásnál: UPDATE_GOLDEN=1 npx vitest run tests/storage-format, majd a git diff átnézése.
import { expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { goldenOf, runStorageScenario } from './harness/storage-format.js';

const GOLDEN = path.join(path.dirname(fileURLToPath(import.meta.url)), 'golden', 'storage-format.txt');

it('a helyi tár, a localStorage és a felhő tartalma minden lépés után a rögzített', async () => {
  const steps = await runStorageScenario();
  if (process.env.STORAGE_DUMP) writeFileSync(`${process.env.STORAGE_DUMP}-uj.json`, JSON.stringify(steps, null, 1)); // a teljes, vágatlan tartalom
  const text = goldenOf(steps);
  if (process.env.UPDATE_GOLDEN) writeFileSync(GOLDEN, text);
  expect(steps['hibaüzenetek']).toEqual([]);
  expect(text).toBe(readFileSync(GOLDEN, 'utf8'));
}, 60000);
