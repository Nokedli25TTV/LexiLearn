// A fejlesztői központ helyi szervere: csak a saját gépről érhető el, csak olvas, és csak az admin/ mappát adja ki.
// Használat: npm run admin (frissít, majd elindul), vagy node tools/admin-serve.mjs --no-sync
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './admin-git.mjs';
import { sync } from './admin-sync.mjs';

export const PORT = 5610, HOST = '127.0.0.1';
const DIR = resolve(ROOT, 'admin');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
export const CSP = "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const HEADERS = { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin' };

export function createAdminServer() {
  const server = createServer(async (req, res) => {
    const send = (code, body, type = 'text/plain; charset=utf-8') => { res.writeHead(code, { ...HEADERS, 'Content-Type': type }); res.end(req.method === 'HEAD' ? undefined : body); };
    const port = server.address()?.port;
    if (![`${HOST}:${port}`, `localhost:${port}`].includes(req.headers.host)) return send(403, 'Csak a saját gépről érhető el.');
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Csak olvasható.');
    let path;
    try { path = decodeURIComponent(req.url.split('?')[0]); } catch { return send(400, 'Hibás cím.'); }
    const file = resolve(DIR, '.' + (path === '/' ? '/index.html' : path)), type = TYPES[extname(file)];
    if (!file.startsWith(DIR + sep) || !type || path.includes('\0')) return send(404, 'Nincs ilyen fájl.');
    try { send(200, await readFile(file), type); } catch { send(404, 'Nincs ilyen fájl.'); }
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv.includes('--no-sync')) await sync().then(() => console.log('GitHub-adat frissítve.'), e => console.error(`A GitHub-adat nem frissült (${e.message}). A legutóbbi letöltött adat látszik.`));
  createAdminServer().on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Az ${PORT}-es port foglalt: a központ már fut.` : e.message); process.exit(1); })
    .listen(PORT, HOST, () => console.log(`LexiLearn fejlesztői központ: http://localhost:${PORT}`));
}
