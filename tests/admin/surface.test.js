// A központ felülete, szervere és elkülönítése a tanulói apptól
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { request } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createAdminServer, CSP } from '../../tools/admin-serve.mjs';
import { buildExport } from '../../tools/admin-export.mjs';
import { ROOT, readData } from '../../tools/admin-git.mjs';
import { overview } from '../../admin/js/overview.js';

const read = f => readFileSync(ROOT + f, 'utf8');
const EVIL = '<img src=x onerror="globalThis.betort=1"></script><script>globalThis.betort=1</script>';
const snapshot = { at: '2026-12-25T10:00:00Z', live: { commit: '162edd9', version: '13.177.0', date: '2026-12-17T06:09:32Z', commits: [] }, local: { commit: 'aaaaaaa', unpushed: 0 }, commits: [], holds: [{ id: 'pilot-v178', files: ['pilot-v178/a.txt', 'pilot-v178/b.txt'] }],
  branches: [{ label: 'Fejlesztői', name: 'claude/x', commit: 'd93afe9', date: '2026-12-24T19:50:00Z', version: '13.177.0', ci: { result: 'bukott', commit: 'd93afe9' } }], unlinked: [{ sha: 'fffffff', subject: EVIL }] };
const NOW = new Date('2026-12-25T11:00:00Z');

describe('Áttekintés', () => {
  const page = overview(readData(), snapshot, NOW), text = page.textContent;
  it('külön sorban áll a japán, a közös, a spanyol és az eszköz projekt, a kiadási állapotukkal', () => {
    const rows = [...page.querySelectorAll('.grid tbody tr')].map(r => r.textContent);
    expect(rows.map(r => /^(Japán|Közös alap|Spanyol|Fejlesztői eszköz)/.exec(r)?.[0])).toEqual(['Japán', 'Közös alap', 'Spanyol', 'Fejlesztői eszköz']);
    expect(rows[2]).toContain('Kizárt');
    expect(rows[0]).not.toContain('Kizárt');
  });
  it('felsorolja a kizárt pilotfájlokat, és kimondja, hogy a kiadás nem indult el', () => {
    expect([...page.querySelectorAll('.files li')].map(l => l.textContent)).toEqual(['pilot-v178/a.txt', 'pilot-v178/b.txt']);
    if (!readData().releases.releases.at(-1).started) expect(text).toContain('Még nem indult el');
  });
  it('a tesztek számát a nyilvántartásból írja ki', () => { expect(text).toContain('2110 egységteszt, 216 böngészős, 74 offline, 43 biztonsági, 27 Firestore-szabály'); });
  it('az idegen szöveg szövegként jelenik meg', () => {
    expect(text).toContain(EVIL);
    expect(page.querySelector('img, script')).toBeNull();
  });
  it('GitHub-adat nélkül is kirajzolódik, és szól róla', () => { expect(overview(readData(), null, NOW).textContent).toContain('Nincs letöltött GitHub-adat'); });
  it('a felület szövegében nincs gondolatjel, felkiáltójel és emodzsi', () => {
    const own = [...readdirSync(ROOT + 'admin/js').map(f => 'js/' + f), 'index.html'].map(f => read('admin/' + f)).join('\n');
    const strings = [...own.replace(/^\s*\/\/.*$/gm, '').matchAll(/'([^'\n]*)'|`([^`]*)`/g)].map(m => m[1] ?? m[2].replace(/\$\{[^}]*\}/g, ''));
    for (const s of strings) if (/[a-záéíóöőúüű]{3}/i.test(s) && !/^[a-z./#-]+$/i.test(s)) expect(s).not.toMatch(/ [–—] |—|[a-záéíóöőúüű]!|\p{Extended_Pictographic}/u);
  });
});

describe('a helyi szerver', () => {
  const server = createAdminServer(); let port;
  beforeAll(() => new Promise(r => server.listen(0, '127.0.0.1', () => { port = server.address().port; r(); })));
  afterAll(() => new Promise(r => server.close(r)));
  const get = (path, { method = 'GET', host = `localhost:${port}` } = {}) => new Promise((ok, bad) => request({ host: '127.0.0.1', port, path, method, headers: { host } }, res => { let body = ''; res.on('data', d => { body += d; }).on('end', () => ok({ status: res.statusCode, headers: res.headers, body })); }).on('error', bad).end());

  it('kiadja a lapot és az adatokat, szigorú tartalomszabállyal, gyorsítótár nélkül', async () => {
    const page = await get('/');
    expect(page).toMatchObject({ status: 200, headers: { 'content-security-policy': CSP, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
    expect(CSP).not.toContain('unsafe');
    expect(JSON.parse((await get('/data/tasks.json')).body).length).toBeGreaterThan(40);
  });
  it('az admin mappán kívülre nem enged', async () => {
    for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/..%5cpackage.json', '/js/../../index.html', '/data/%00.json', '/nincs.js', '/data', '/%zz']) { const r = await get(p); expect([400, 404], p).toContain(r.status); expect(r.body).not.toContain('"scripts"'); }
  });
  it('idegen címre érkező kérést és írást elutasít', async () => {
    expect((await get('/', { host: 'tamado.pelda' })).status).toBe(403);
    for (const method of ['POST', 'PUT', 'DELETE']) expect((await get('/', { method })).status).toBe(405);
  });
});

describe('telefonos pillanatkép', () => {
  const data = readData(), html = buildExport(data, snapshot);
  it('egyetlen fájl: nem hivatkozik helyi fájlra, és a beágyazott kód elindítható', () => {
    expect(html).not.toMatch(/(src|href)="(js|css|data)\//);
    const code = /<script>(\(\(\) => \{[\s\S]*?\}\)\(\);)<\/script>/.exec(html)[1];
    expect(() => new Function(code)).not.toThrow();
  });
  it('az idegen szöveg nem tud kilépni az adatblokkból, és az adat változatlan', () => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelectorAll('script')).toHaveLength(3);
    expect(JSON.parse(doc.getElementById('adat').textContent)).toEqual({ data, snapshot });
  });
});

describe('elkülönítés', () => {
  // A rejtett belépés (LL-048) óta egyetlen modul nyithatja meg a központot, és csak a lapját: az adatát (admin/data) az app sosem kéri le
  const js = readdirSync(ROOT + 'js', { recursive: true }).filter(f => f.endsWith('.js')).map(f => 'js/' + f.replaceAll('\\', '/'));
  const APP = ['index.html', 'sw.js', 'firebase-sync.js', 'recover.html', 'manifest.json', 'style.css', ...js], PANEL = 'js/app/dev-panel.js';
  it('a tanulói app csak a fejlesztői panelből nyitja meg a központot, és az adatfájljaira sehol nem hivatkozik', () => {
    for (const f of APP) expect(read(f), f).not.toMatch(/admin\/(data|export)|5610/i);
    const code = f => read(f).replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
    for (const f of APP.filter(f => f !== PANEL && f !== 'sw.js')) expect(code(f), f).not.toMatch(/admin\//i);
    expect(code(PANEL).match(/admin\/[\w./-]*/g)).toEqual(['admin/']);
    expect(code(PANEL)).not.toMatch(/^import .*admin/m);
  });
  it('a központ nincs az app előtöltött fájljai között, és a service worker nem nyúl hozzá', () => {
    const list = /const STATIC_ASSETS = \[([\s\S]*?)\n\];/.exec(read('sw.js'))[1];
    expect(list).not.toMatch(/admin\//);
    expect(read('sw.js')).toContain("url.pathname.includes('/admin/'))) return;");
  });
  it('a központ nem nyúl a tanulói adatokhoz, és a böngészőben nem hív külső címet', () => {
    for (const f of readdirSync(ROOT + 'admin/js')) expect(read('admin/js/' + f), f).not.toMatch(/localforage|indexedDB|firebase|lexi_|api\.github|token|innerHTML|https?:\/\/(?!www\.w3\.org)/i);
  });
  it('a színei a tanulói app színei', () => {
    const tokens = (css, sel) => { const clean = css.replace(/\/\*[\s\S]*?\*\//g, ''), body = clean.slice(clean.indexOf(sel + ' {')).split('\n}')[0]; return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()])); };
    const app = read('style.css'), own = read('admin/css/dashboard.css');
    for (const sel of [':root', '[data-theme="dark"]']) { const a = tokens(app, sel), b = tokens(own, sel); for (const k of Object.keys(b)) if (!['--data', '--track'].includes(k)) expect(b[k], `${sel} ${k}`).toBe(a[k]); }
  });
});
