// V13.149: az index.html minden azonosítója egyszer szerepel. Két azonos id esetén a getElementById az elsőt
// adja, így az egyik képernyő a másik (rejtett) elemeibe rajzol; a jsdom ezt nem jelzi (a lecke köre a
// ragozási kör #cq-body-jába írt, a böngészőben üres maradt).
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

it('az index.html azonosítói egyediek', () => {
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  expect(ids.length).toBeGreaterThan(100);
  const dups = ids.filter((id, i) => ids.indexOf(id) !== i);
  expect(dups).toEqual([]);
});
