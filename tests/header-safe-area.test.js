// V13.169: a fejléc teteje a kezdőképernyős appban (telefonon).
// A viewport-fit=cover és a black-translucent állapotsor miatt a tartalom az állapotsor alá is benyúlik, a felső
// biztonsági sáv a --safe-t (env(safe-area-inset-top), böngészőben 0). Mobilon a fejléc a sáv aljánál kezdődik
// (max(12px, var(--safe-t))), nem még 12 px-szel lejjebb; böngészőben, ahol a sáv 0, marad a 12 px.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const CSS = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');

// Egy @media blokk belseje (kapcsos zárójelek párosításával)
function mediaBlock(css, query) {
  const start = css.indexOf(`@media ${query}`);
  if (start < 0) return '';
  let i = css.indexOf('{', start) + 1, depth = 1;
  const from = i;
  for (; i < css.length && depth; i++) depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
  return css.slice(from, i - 1);
}
// A CSS @media blokkok nélkül (a felső szintű szabályok)
function withoutMedia(css) {
  let out = '', i = 0;
  while (i < css.length) {
    const at = css.indexOf('@media', i);
    if (at < 0) { out += css.slice(i); break; }
    out += css.slice(i, at);
    let j = css.indexOf('{', at) + 1, depth = 1;
    for (; j < css.length && depth; j++) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    i = j;
  }
  return out;
}
const rule = (css, sel) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].trim() === sel).map(m => m[2]);

describe('fejléc és biztonsági sáv', () => {
  it('a tartalom az állapotsor alá nyúlik, a sáv a --safe-t', () => {
    expect(HTML).toMatch(/<meta name="viewport" content="[^"]*viewport-fit=cover/);
    expect(HTML).toContain('<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">');
    expect(CSS).toMatch(/--safe-t:\s*env\(safe-area-inset-top,\s*0px\)/);
  });

  it('mobilon a fejléc a sáv aljánál kezdődik, böngészőben 12 px', () => {
    const mobile = rule(mediaBlock(CSS, '(max-width: 680px)'), '.app-header');
    expect(mobile).toHaveLength(1);
    expect(mobile[0]).toMatch(/padding:\s*max\(12px,\s*var\(--safe-t\)\)\s+16px\s+14px;/);
  });

  it('a fejlécre sehol nincs a sáv fölé tett 12 px', () => {
    const headerRules = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].split(',').some(s => s.trim() === '.app-header'));
    expect(headerRules.length).toBeGreaterThanOrEqual(2);
    headerRules.forEach(m => expect(m[2]).not.toMatch(/calc\(\s*12px\s*\+\s*var\(--safe-t\)\s*\)/));
  });

  it('asztali nézetben a fejléc változatlan (a sáv a magasságban)', () => {
    const desktop = rule(withoutMedia(CSS), '.app-header');
    expect(desktop).toHaveLength(1);
    expect(desktop[0]).toMatch(/padding:\s*var\(--safe-t\)\s+20px\s+0;/);
    expect(desktop[0]).toMatch(/height:\s*calc\(64px \+ var\(--safe-t\)\);/);
  });
});
