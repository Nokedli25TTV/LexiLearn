// V13.178: az index.html védőhálója (script#sw-heal) az import mapet nem ismerő böngészőkre. Csak akkor tölt újra,
// ha az oldal már egy service worker alatt nyílt meg, azt egy új váltotta fel, és a betöltés végére az app nem indult el;
// akkor is legfeljebb egyszer (munkamenet-kulcs), és sikeres induláskor a kulcs törlődik. Első telepítéskor nem lép működésbe.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const start = html.indexOf('<script id="sw-heal">');
const code = html.slice(start + '<script id="sw-heal">'.length, html.indexOf('</script>', start));
const KEY = 'lexi_sw_heal';

function page({ controller = true, sw = true, key = null, storageThrows = false } = {}) {
  const swl = {}, winl = {};
  const store = new Map(key ? [[KEY, key]] : []);
  let reloads = 0;
  const doc = { readyState: 'loading' };
  const win = { addEventListener: (t, fn) => { winl[t] = fn; } };
  const storage = {
    getItem: k => { if (storageThrows) throw new Error('tiltott'); return store.has(k) ? store.get(k) : null; },
    setItem: (k, v) => { if (storageThrows) throw new Error('tiltott'); store.set(k, String(v)); },
    removeItem: k => { if (storageThrows) throw new Error('tiltott'); store.delete(k); }
  };
  const ctx = {
    window: win, document: doc, sessionStorage: storage, location: { reload: () => { reloads++; } },
    navigator: sw ? { serviceWorker: { controller: controller ? {} : null, addEventListener: (t, fn) => { swl[t] = fn; } } } : {}
  };
  vm.runInNewContext(code, ctx);
  return {
    swap: () => swl.controllerchange?.(),
    load: () => { doc.readyState = 'complete'; winl.load?.(); },
    start: () => { win.showScreen = () => {}; },
    reloads: () => reloads,
    key: () => (store.has(KEY) ? store.get(KEY) : null)
  };
}

describe('védőháló (index.html, script#sw-heal)', () => {
  it('a szkript megvan, és az import map és a modulok előtt áll', () => {
    expect(start).toBeGreaterThan(0);
    expect(start).toBeLessThan(html.indexOf('<script type="importmap">'));
    expect(start).toBeLessThan(html.indexOf('<script type="module"'));
  });

  it('elindult app: a vezérlő cseréje után sincs újratöltés, és a kulcs törlődik', () => {
    const p = page({ key: '1' });
    p.start(); p.load(); p.swap();
    expect(p.reloads()).toBe(0);
    expect(p.key()).toBeNull();
  });

  it('el nem indult app, a betöltés után jön a csere: pontosan egy újratöltés', () => {
    const p = page();
    p.load();
    expect(p.reloads()).toBe(0);
    p.swap();
    expect(p.reloads()).toBe(1);
    expect(p.key()).toBe('1');
    p.swap(); // újabb csere ugyanazon az oldalon
    expect(p.reloads()).toBe(1);
  });

  it('a csere a betöltés vége előtt jön: a döntés a betöltés végén születik', () => {
    const p = page();
    p.swap();
    expect(p.reloads()).toBe(0);
    p.load();
    expect(p.reloads()).toBe(1);
  });

  it('a munkamenetben már volt javító újratöltés: nincs újabb (nincs hurok)', () => {
    const p = page({ key: '1' });
    p.load(); p.swap();
    expect(p.reloads()).toBe(0);
  });

  it('első telepítés (vezérlő nélküli oldal): nem lép működésbe', () => {
    const p = page({ controller: false });
    p.swap(); p.load();
    expect(p.reloads()).toBe(0);
    expect(p.key()).toBeNull();
  });

  it('csere nélkül (nem frissítés okozta hiba) nincs újratöltés', () => {
    const p = page();
    p.load();
    expect(p.reloads()).toBe(0);
  });

  it('tiltott munkamenet-tár vagy hiányzó service worker: nincs újratöltés és nincs hiba', () => {
    const p = page({ storageThrows: true });
    p.load(); p.swap();
    expect(p.reloads()).toBe(0);
    const q = page({ sw: false });
    q.load(); q.swap();
    expect(q.reloads()).toBe(0);
  });

  it('a javító újratöltés utáni sikeres indulás törli a kulcsot', () => {
    const first = page();
    first.load(); first.swap();
    expect(first.reloads()).toBe(1);
    const second = page({ key: first.key() });
    second.start(); second.load();
    expect(second.reloads()).toBe(0);
    expect(second.key()).toBeNull();
  });
});
