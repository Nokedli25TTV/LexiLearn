// V13.172.1: a verzió minden helyen ugyanaz (docs/FEJLESZTES.md, Kiadás). A verzió három szám (fő.mellék.javítás):
// javítás → az utolsó +1 (13.172.0 → 13.172.1), új funkció → a középső +1 (13.173.0), kompatibilitást érintő nagy
// változás → az első +1 (14.0.0). A kiadás neve a .0-s kiadásnál két szám (V13.173), a javító kiadásnál három (V13.172.1).
// Ugyanez a név a ?v= paraméterekben (a Profil ebből mutatja a verziót), a service worker gyorsítótárának nevében
// (pontok helyett kötőjellel), a main.js fejlécében és indító sorában, és a README jelvényén.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const VERSION = pkg.version;
const NAME = VERSION.replace(/\.0$/, ''); // 13.172.0 → 13.172, 13.172.1 → 13.172.1

describe('verzió', () => {
  it('a package.json verziója három szám, a package-lock.json ugyanaz', () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(lock.version).toBe(VERSION);
    expect(lock.packages[''].version).toBe(VERSION);
  });

  it('az index.html minden ?v= paramétere a kiadás neve (a main.js-é is: a Profil ebből mutatja)', () => {
    const html = read('index.html');
    const all = [...html.matchAll(/\?v=([^"'&\s>]+)/g)].map(m => m[1]);
    expect(all.length).toBeGreaterThanOrEqual(10);
    expect([...new Set(all)]).toEqual([NAME]);
    expect(html).toContain(`js/main.js?v=${NAME}"`);
  });

  it('a service worker gyorsítótárának neve a kiadás neve (új név: a telepített app frissül)', () => {
    const name = /const CACHE_NAME = '([^']+)'/.exec(read('sw.js'))?.[1];
    expect(name).toBe(`lexilearn-v${NAME.replace(/\./g, '-')}`);
  });

  it('a main.js fejléce és indító sora', () => {
    const main = read('js/main.js');
    expect(main.split('\n')[0]).toBe(`// LexiLearn – belépési pont (V${NAME})`);
    expect(main).toContain(`console.log("[LexiLearn] V${NAME} indítása...");`);
  });

  it('a README jelvénye', () => {
    const readme = read('README.md');
    expect(readme).toContain(`alt="Verzió ${NAME}"`);
    expect(readme).toContain(`verzi%C3%B3-${NAME}-`);
  });
});
