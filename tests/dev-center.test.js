// A fejlesztői központ kiadott kódja (LL-048): csak a felülete van a kiadásban, a nyilvántartás és az eszközei nincsenek. A központ
// a tanulói appból egyetlen modulból nyílik, és a tanulói adatokhoz nem nyúl.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVIL, olderSample, sampleData, samplePack, sampleSnapshot } from './fakes/dev-pack.js';
import { _devTest } from '../js/app/dev-panel.js';
import { overview } from '../admin/js/overview.js';
import { roadmap } from '../admin/js/roadmap.js';
import { worklog } from '../admin/js/worklog.js';
import { tasksPage } from '../admin/js/tasks.js';
import { releasesPage } from '../admin/js/releases.js';
import { statistics } from '../admin/js/statistics.js';
import { tech } from '../admin/js/tech.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..').replaceAll('\\', '/') + '/', read = f => readFileSync(ROOT + f, 'utf8');
const list = dir => readdirSync(ROOT + dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => `${e.parentPath}/${e.name}`.replaceAll('\\', '/').slice(ROOT.length)).sort();
const CENTER = ['admin/css/dashboard.css', 'admin/index.html', ...['charts', 'dashboard', 'derive', 'dom', 'gate', 'overview', 'parts', 'releases', 'roadmap', 'statistics', 'stats', 'tasks', 'tech', 'theme', 'worklog'].map(n => `admin/js/${n}.js`)];

describe('ami a kiadásba kerül', () => {
  it('az admin mappában pontosan a felület fájljai vannak: adatfájl, kivitt adat és eszköz nincs', () => {
    expect(list('admin')).toEqual(CENTER);
    expect(readdirSync(ROOT + 'tools').filter(f => /^(admin-|release-)/.test(f))).toEqual([]);
    expect(existsSync(ROOT + 'tests/admin')).toBe(false);
  });
  it('a kódjában nincs e-mail-cím és kulcs', () => {
    for (const f of CENTER) expect(read(f), f).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}|AIza[\w-]{20,}|gh[pousr]_\w{16,}|github_pat_/i);
  });
});

describe('elkülönítés', () => {
  const js = list('js').filter(f => f.endsWith('.js')), PANEL = 'js/app/dev-panel.js';
  const APP = ['index.html', 'sw.js', 'firebase-sync.js', 'recover.html', 'manifest.json', 'style.css', ...js];
  it('az app csak a fejlesztői panelből nyitja meg a központot, és adatfájlra sehol nem hivatkozik', () => {
    for (const f of APP) expect(read(f), f).not.toMatch(/admin\/(data|export)/i);
    const code = f => read(f).replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
    for (const f of APP.filter(f => f !== PANEL && f !== 'sw.js')) expect(code(f), f).not.toMatch(/admin\//i);
    expect(code(PANEL).match(/admin\/[\w./-]*/g)).toEqual(['admin/']);
    expect(code(PANEL)).not.toMatch(/^import .*admin/m);
  });
  it('a központ nincs az előtöltött fájlok között, és a service worker nem nyúl hozzá', () => {
    expect(/const STATIC_ASSETS = \[([\s\S]*?)\n\];/.exec(read('sw.js'))[1]).not.toMatch(/admin\//);
    expect(read('sw.js')).toContain("url.pathname.includes('/admin/'))) return;");
  });
  it('a központ nem nyúl a tanulói adatokhoz, és nem hív külső címet', () => {
    for (const f of list('admin/js')) expect(read(f), f).not.toMatch(/localforage|indexedDB|firebase|lexi_|api\.github|token|innerHTML|https?:\/\/(?!www\.w3\.org)/i);
  });
  it('a színei a tanulói app színei', () => {
    const tokens = (css, sel) => { const clean = css.replace(/\/\*[\s\S]*?\*\//g, ''), body = clean.slice(clean.indexOf(sel + ' {')).split('\n}')[0]; return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()])); };
    for (const sel of [':root', '[data-theme="dark"]']) { const a = tokens(read('style.css'), sel), b = tokens(read(CENTER[0]), sel); for (const k of Object.keys(b)) if (!['--data', '--track'].includes(k)) expect(b[k], `${sel} ${k}`).toBe(a[k]); }
  });
});

describe('mind a hét oldal a mintaadattal', () => {
  const pages = [['Áttekintés', overview], ['Roadmap', roadmap], ['Munkanapló', worklog], ['Feladatok', tasksPage], ['Kiadások', releasesPage], ['Statisztikák', statistics], ['Technika', tech]];
  it('a panel elfogadja a mintát, és minden oldal kirajzolódik, GitHub-adat nélkül is', () => {
    expect([...read('admin/js/dashboard.js').matchAll(/id: '[a-z]+', title: '([^']+)', render: \w+ }/g)].map(m => m[1])).toEqual(pages.map(([title]) => title)); // a menü mind a hét oldalt megnyitja
    const pack = _devTest.parsePack(samplePack());
    expect(pack).toMatchObject({ data: sampleData(), snapshot: sampleSnapshot() });
    for (const [title, page] of pages) for (const snap of [pack.snapshot, null]) expect(page(pack.data, snap).querySelector('h1').textContent).toBe(title);
  });
  it('a V13.179-cel feltöltött, régebbi alakú adatfájl is megnyílik minden oldalon: ami hiányzik belőle, arról az oldal szól', () => {
    const { data, snapshot } = olderSample(), pack = _devTest.parsePack(samplePack({ data, snapshot }));
    for (const [title, page] of pages) for (const snap of [pack.snapshot, null]) expect(page(pack.data, snap).querySelector('h1').textContent, title).toBe(title);
    const of = title => pages.find(([t]) => t === title)[1](pack.data, pack.snapshot).textContent;
    expect(of('Technika')).toContain('Ehhez GitHub-adat kell'); expect(of('Kiadások')).toContain('A GitHub most nem adta meg a védelem állapotát.');
  });
  it('az idegen szöveg szövegként jelenik meg', () => {
    for (const [title, page] of pages) { const root = page(sampleData(), sampleSnapshot()); expect(root.querySelector('img, script'), title).toBeNull(); expect(root.textContent, title).toContain(EVIL); }
    expect(globalThis.betort).toBeUndefined();
  });
  it('a Kiadások oldalon nincs művelet: nem ad ki, nem hagy jóvá, nem kér adatot', () => {
    expect(releasesPage(sampleData(), sampleSnapshot()).querySelector('button, form, input, select, textarea')).toBeNull();
  });
  it('az oldalak a kapott adatot nem módosítják', () => {
    const data = sampleData(), snap = sampleSnapshot(), before = JSON.stringify([data, snap]);
    for (const [, page] of pages) page(data, snap);
    expect(JSON.stringify([data, snap])).toBe(before);
  });
});
