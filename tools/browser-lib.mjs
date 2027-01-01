// A valódi böngészős ellenőrzések közös része (tools/offline-check.mjs, tools/browser-check.mjs):
// a helyi szerver, a Playwright betöltése és a külső szolgáltatások listája.
import http from 'node:http';
import { readFile } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// HB-04: a tárolást végző könyvtár a tárolóból jön. A cdnjs-hez az app nem fordulhat: minden próba tiltja, és a kérését hibának veszi
export const LF_FILE = 'vendor/localforage-1.10.0.min.js';
export const isOldCdn = url => new URL(url).hostname === 'cdnjs.cloudflare.com';

// A külső szolgáltatások: az app nélkülük is működik (offline nem érhetők el, a böngészős próba le is tiltja őket)
export const EXTERNAL = [
  [/translate\.googleapis\.com|texttospeech/, 'Kiejtés (Google TTS)'],
  [/gstatic\.com\/firebasejs|firestore\.googleapis|identitytoolkit|securetoken|firebaseio|firebaseapp|googleapis\.com\/(?:v1|google\.firestore)/, 'Felhő-szinkron (Firebase)'],
  [/fonts\.(?:googleapis|gstatic)\.com/, 'Betűtípusok (Google Fonts)']
];
export const externalOf = url => (EXTERNAL.find(([re]) => re.test(url)) || [null, null])[1];

/* ── Helyi szerver: leállítható, így az offline állapot valódi (a kérés nem ér célba) ── */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2'
};
// V13.178: transform (elhagyható): (útvonal, tartalom) → új tartalom vagy null (változatlan). A service worker frissítési
// próbája (tools/browser-check.mjs, „sw” szakasz) ezzel szolgál ki egy következő verziót a lemez módosítása nélkül.
export function startServer(port = 0, { transform = null } = {}) {
  const sockets = new Set();
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (e) { res.writeHead(400).end(); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    readFile(file, (err, buf) => {
      if (err) { res.writeHead(404).end(); return; }
      const out = transform ? transform(rel, buf) : null;
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' }); // mint a GitHub Pages
      res.end(out == null ? buf : out);
    });
  });
  server.on('connection', s => { sockets.add(s); s.on('close', () => sockets.delete(s)); });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => ok({
      port: server.address().port,
      stop: () => new Promise(done => { sockets.forEach(s => s.destroy()); server.close(() => done()); })
    }));
  });
}

// A repó saját Playwrightja (package.json, fejlesztői függőség), ha nincs, a futtatás helyéről elérhető
export function loadPlaywright() {
  for (const from of [path.join(ROOT, 'package.json'), path.join(process.cwd(), 'index.js')]) {
    try { return createRequire(from)('playwright'); } catch (e) { /* a következő helyen keressük */ }
  }
  return null;
}
