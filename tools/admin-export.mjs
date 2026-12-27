// Telefonra való, csak olvasható pillanatkép: egyetlen HTML-fájl, benne az adat, a stílus és a kód.
// Használat: npm run admin:export [-- <fájl>] (alapból admin/export/lexilearn-kozpont.html)
// npm run admin:data: ugyanez az adat az app fejlesztői paneljének, feltöltésre (admin/export/lexilearn-kozpont-adat.json)
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { contents, fingerprint } from '../admin/js/derive.js';
import { ROOT, readData } from './admin-git.mjs';
import { sync, readSnapshot } from './admin-sync.mjs';
import { checkData } from './admin-check.mjs';

export const MODULES = ['derive', 'dom', 'parts', 'overview', 'roadmap', 'worklog', 'tasks', 'stats', 'charts', 'gate', 'releases', 'statistics', 'tech', 'dashboard']; // függőségi sorrendben
const read = f => readFileSync(`${ROOT}admin/${f}`, 'utf8');
const hash = text => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
// a </script> és a <!-- a JSON-ban sem zárhatja le a blokkot
const json = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, c => '\\u' + c.charCodeAt(0).toString(16));

export function buildExport(data, snapshot) {
  // Az import sorok kiesnek, minden modul egy közös hatókörbe kerül; névütközésnél a kód el sem indulna (teszt őrzi)
  const code = `(() => {\n${MODULES.map(m => read(`js/${m}.js`).replace(/^import .*;\n/gm, '').replace(/^export /gm, '')).join('\n')}\n})();`;
  if (/^\s*(import|export)\s/m.test(code) || code.includes('</script')) throw new Error('A kód nem fűzhető egybe.');
  const theme = read('js/theme.js'), css = read('css/dashboard.css');
  const csp = `default-src 'none'; script-src ${hash(theme)} ${hash(code)}; style-src ${hash(css)} https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; base-uri 'none'; form-action 'none'`;
  return read('index.html')
    .replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`)
    .replace('<link rel="stylesheet" href="css/dashboard.css">', () => `<style>${css}</style>`)
    .replace('<script src="js/theme.js"></script>', () => `<script>${theme}</script>`)
    .replace('<script type="module" src="js/dashboard.js"></script>\n', '')
    .replace('</body>', () => `<script type="application/json" id="adat">${json({ data, snapshot })}</script>\n<script>${code}</script>\n</body>`);
}

// Az app fejlesztői panelje ezt a fájlt tölti fel (js/app/dev-panel.js). Hibás vagy magánadatot tartalmazó nyilvántartásból nem készül
export const PACK_FORMAT = 'lexilearn_kozpont_1';
export function buildPack(data, snapshot, now = new Date()) {
  const errors = checkData(data);
  if (errors.length) throw new Error(`A nyilvántartás hibás, az adatfájl nem készült el: ${errors.slice(0, 5).join('; ')}`);
  return JSON.stringify({ _format: PACK_FORMAT, at: now.toISOString(), data, snapshot });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2).filter(a => !a.startsWith('--')), pack = process.argv.includes('--adat'), out = resolve(args[0] || ROOT + `admin/export/lexilearn-kozpont${pack ? '-adat.json' : '.html'}`);
  if (!process.argv.includes('--no-sync')) await sync().catch(e => console.error(`A GitHub-adat nem frissült (${e.message}).`));
  mkdirSync(dirname(out), { recursive: true });
  const data = readData();
  writeFileSync(out, (pack ? buildPack : buildExport)(data, readSnapshot()));
  console.log(`${pack ? 'Adatfájl a fejlesztői panelnek' : 'Pillanatkép'}: ${out}\nAzonosító: ${fingerprint(data)}\nTartalma: ${contents(data)}`);
}
