// HB-04: a mentést végző könyvtár (localForage) saját, változatlan példány a tárolóban. Külső kiszolgáló hibája nem hagyhatja az appot
// tároló nélkül, és a fájl egyetlen bájtja sem változhat észrevétlenül: ezzel íródik és olvasódik minden tanuló haladása.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const FILE = 'vendor/localforage-1.10.0.min.js';
// Az npm localforage@1.10.0 csomag dist/localforage.min.js fájlja; bájtra azonos a korábban használt cdnjs-példánnyal
const SHA256 = 'cc168d95fb927d46b1043726cfe13998e08902ff63f24330e2bb2290109ed145';

describe('saját LocalForage', () => {
  it('a fájl bájtra az 1.10.0 kiadott példánya, a licence mellette van', () => {
    expect(createHash('sha256').update(readFileSync(path.join(ROOT, FILE))).digest('hex')).toBe(SHA256);
    expect(readdirSync(path.join(ROOT, 'vendor')).sort()).toEqual(['localforage-1.10.0.min.js', 'localforage-LICENSE.txt']);
    expect(read('vendor/localforage-LICENSE.txt')).toContain('Apache License');
  });

  it('az app és a visszaállító lap is ezt tölti be, minden modul előtt', () => {
    for (const page of ['index.html', 'recover.html']) {
      const html = read(page);
      expect(html.match(/<script src="[^"]*localforage[^"]*"><\/script>/g), page).toEqual([`<script src="${FILE}"></script>`]);
    }
    const html = read('index.html');
    expect(html.indexOf(FILE)).toBeLessThan(html.indexOf('type="module"'));
  });

  it('a service worker a kötelező helyi fájlok közt telepíti, és az app sehol sem fordul a cdnjs-hez', () => {
    expect(read('sw.js')).toContain(`'./${FILE}'`);
    for (const f of ['index.html', 'recover.html', 'sw.js', 'firebase-sync.js', 'tools/demo.html']) expect(read(f), f).not.toMatch(/cdnjs/);
  });
});
