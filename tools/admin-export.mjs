// Telefonra való, csak olvasható pillanatkép: egyetlen HTML-fájl, benne az adat, a stílus és a kód.
// Használat: npm run admin:export [-- <fájl>] (alapból admin/export/lexilearn-kozpont.html)
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, readData } from './admin-git.mjs';
import { sync, readSnapshot } from './admin-sync.mjs';

export const MODULES = ['derive', 'dom', 'parts', 'overview', 'roadmap', 'worklog', 'tasks', 'dashboard']; // függőségi sorrendben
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2).filter(a => !a.startsWith('--')), out = resolve(args[0] || ROOT + 'admin/export/lexilearn-kozpont.html');
  if (!process.argv.includes('--no-sync')) await sync().catch(e => console.error(`A GitHub-adat nem frissült (${e.message}).`));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buildExport(readData(), readSnapshot()));
  console.log(`Pillanatkép: ${out}`);
}
