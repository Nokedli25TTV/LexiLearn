// V13.178: az index.html import mapje minden js/ modult a kiadás ?v= címére irányít. A kiadás utáni első megnyitáskor
// a még régi service worker alatt is így jön minden modul az új verzióból (a verzió nélküli címet a régi
// gyorsítótárából adná, és régi és új modul keveredne: a V13.177 → V13.178 átmenet mérésén az app el sem indult).
// A teszt azt őrzi, hogy a térkép teljes, nincs benne elavult sor, és nincs olyan import, amely kikerülné.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const html = read('index.html');
const VERSION = /js\/main\.js\?v=([^"]+)"/.exec(html)[1];

function listModules(dir) {
  return readdirSync(path.join(ROOT, dir)).flatMap(name => {
    const rel = `${dir}/${name}`;
    return statSync(path.join(ROOT, rel)).isDirectory() ? listModules(rel) : name.endsWith('.js') ? [rel] : [];
  });
}
const modules = listModules('js').sort();

const open = html.indexOf('<script type="importmap">');
const close = html.indexOf('</script>', open);
const raw = open >= 0 ? html.slice(open + '<script type="importmap">'.length, close) : '';
const map = raw ? JSON.parse(raw) : { imports: {} };

// Statikus importok (többsoros is) és mellékhatásos importok: a feloldott, gyökérhez viszonyított útvonal
function importsOf(file) {
  const text = read(file);
  const specs = [
    ...[...text.matchAll(/(?:^|[;\n])\s*(?:import|export)\s[^;]*?\sfrom\s*['"]([^'"]+)['"]/g)].map(m => m[1]),
    ...[...text.matchAll(/(?:^|[;\n])\s*import\s*['"]([^'"]+)['"]/g)].map(m => m[1])
  ];
  return specs.map(spec => (/^https?:/.test(spec) ? spec : path.posix.normalize(path.posix.join(path.posix.dirname(file), spec))));
}

describe('import map (index.html)', () => {
  it('megvan, érvényes JSON, és az első modul szkript előtt áll', () => {
    expect(open).toBeGreaterThan(0);
    expect(Object.keys(map)).toEqual(['imports']);
    expect(open).toBeLessThan(html.indexOf('<script type="module"'));
    expect(html.indexOf('type="importmap"', close)).toBe(-1); // csak egy import map lehet
  });

  it('minden js/ modul pontosan egyszer szerepel benne, elavult sor nélkül', () => {
    const rawKeys = [...raw.matchAll(/"(\.\/[^"]+)"\s*:/g)].map(m => m[1].slice(2));
    const dup = rawKeys.filter((k, i) => rawKeys.indexOf(k) !== i);
    expect(dup).toEqual([]);
    const missing = modules.filter(m => !rawKeys.includes(m)).map(m => `"./${m}": "./${m}?v=${VERSION}"`);
    expect(missing, 'hiányzó sorok az import mapből').toEqual([]);
    expect(rawKeys.filter(k => !existsSync(path.join(ROOT, k))), 'nem létező fájl az import mapben').toEqual([]);
    expect(rawKeys.length).toBe(modules.length);
  });

  it('minden érték a kulcs és a kiadás ?v= paramétere (a main.js-ével azonos)', () => {
    const wrong = Object.entries(map.imports).filter(([k, v]) => v !== `${k}?v=${VERSION}`);
    expect(wrong).toEqual([]);
  });

  it('minden modul és a firebase-sync.js minden helyi importja térképezett fájlra mutat', () => {
    const mapped = new Set(Object.keys(map.imports).map(k => k.slice(2)));
    const offMap = [];
    for (const file of [...modules, 'firebase-sync.js']) {
      for (const target of importsOf(file)) {
        if (/^https?:/.test(target)) {
          if (file !== 'firebase-sync.js') offMap.push(`${file} → ${target} (külső import csak a firebase-sync.js-ben)`);
          continue;
        }
        if (!mapped.has(target)) offMap.push(`${file} → ${target}`);
      }
    }
    expect(offMap).toEqual([]);
    expect(importsOf('js/main.js').length).toBeGreaterThan(50);
    expect(importsOf('firebase-sync.js')).toContain('js/app/cloud-store.js');
  });

  it('nincs dinamikus import, import.meta vagy Worker (ezeket az import map és az előtöltés nem követné)', () => {
    const bad = [...modules, 'firebase-sync.js'].filter(f => /\bimport\s*\(|import\.meta|new\s+(?:Shared)?Worker\s*\(|importScripts/.test(read(f)));
    expect(bad).toEqual([]);
  });

  it('a modul szkriptek ?v= címmel töltődnek, más modul szkript nincs', () => {
    const entries = [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map(m => m[1]);
    expect(entries).toEqual([`js/main.js?v=${VERSION}`, `firebase-sync.js?v=${VERSION}`]);
    expect(html).not.toMatch(/<script type="module">/);
    expect(html).not.toMatch(/rel="modulepreload"/);
  });
});
