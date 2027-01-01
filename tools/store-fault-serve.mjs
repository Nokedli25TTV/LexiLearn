// A valódi Firebase-próba helyi kiszolgálója (docs/hibajegyek/HB-04-firebase-proba.md). Egy kiválasztott verzió mappáját adja ki
// változatlanul, és három dolgot tesz hozzá, amit kézzel nem lehet megbízhatóan előidézni vagy leolvasni:
//   ?hiba=<név>     a cím megnyitásakor egyszer elbukik a tár megadott része; az újratöltés (az Újrapróbálom gomb is) már hibátlan
//   /proba/A.json   kész próbamentés, a mai naphoz számolva (A, B, vendeg)
//   /proba/szamok   a böngészőben tárolt haladás száma és ujjlenyomata; csak olvas, nevet, címet és azonosítót nem ír ki
// Indítás: node tools/store-fault-serve.mjs <az app mappája> [port]. Semmit sem küld sehová, és az app fájljait nem módosítja.
import http from 'node:http';
import { readFile } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const FAULTS = ['konyvtar', 'adatbazis', 'szavak', 'statisztika', 'beallitas', 'egyeztetes'];

/* ── Az egyszeri hiba: a lapba írt szkript, ?hiba= nélkül semmit sem tesz ── */
const FAULT = `<script>(() => {
  const q = new URLSearchParams(location.search).get('hiba');
  if (!${JSON.stringify(FAULTS)}.includes(q) || performance.getEntriesByType('navigation')[0]?.type === 'reload') return;
  const fail = () => { throw new DOMException('próba', 'UnknownError'); };
  const key = { szavak: /^lexi_words/, statisztika: /^lexi_stats/, beallitas: /^lexi_settings/, egyeztetes: /^lexi_cloudsync_base/ }[q];
  if (key) {
    const real = IDBObjectStore.prototype.get;
    let hit = false;
    IDBObjectStore.prototype.get = function (k) { if (!hit && key.test(k)) { hit = true; fail(); } return real.call(this, k); };
  }
  if (q === 'adatbazis') {
    const real = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name, ...rest) { if (name === 'localforage') fail(); return real.call(this, name, ...rest); };
  }
  if (q === 'konyvtar') window.__probaKonyvtar = true;
})();</script>`;
const DROP = '<script>if (window.__probaKonyvtar) delete window.localforage;</script>';
export const withFault = html => html.replace(/<head[^>]*>/i, m => m + FAULT).replace(/<script src="[^"]*localforage[^"]*"><\/script>/i, m => m + DROP);

/* ── Próbamentések: kevés, előre megszámolt szó; a napok a mai naphoz számolva ── */
const WORDS = {
  A: ['わたし', 'なまえ', 'にほん', 'ハンガリー', 'イギリス', 'オーストリア', 'ドイツ', 'フランス', 'アメリカ', 'オーストラリア', 'かんこく', 'ブラジル'],
  B: ['せんせい', 'がくせい', 'かいしゃいん', 'だいがく', 'がっこう', 'せいと'],
  vendeg: ['がいこく', 'しごと', 'おんがく']
};
export function sampleBackup(name, now = new Date()) {
  const day = n => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  // az első fele mára esedékes, a többi később; az első két szó csillagot kap
  const words = WORDS[name].map((en, i, all) => ({
    id: 'ja_' + en, en, source: 'dekiru', bookmarked: i < 2,
    stats: { streak: 5, totalCorrect: 6 + i, totalWrong: 1, lastAttempt: now.getTime() - 10 * 86400000, learnedAt: day(-40),
      srs: { due: day(i < all.length / 2 ? 0 : 20), s: 30 - i, d: 5, last: day(-10), reps: 3, lapses: 0 } }
  }));
  const a = 2 * words.length, empty = () => ({ globalStats: {}, dailyQuests: { date: '', list: [] } });
  // a mai fordított kártyák már kiosztva: a megnyitás így magától semmit sem ad a haladáshoz, az ujjlenyomat összevethető
  const globalStats = { reviewStyle: 'self', dailyGoal: 5, reverseSeeded: { day: day(0), n: 99 }, daily: { [day(-10)]: { a, c: a - 1, k: 0, g: 0, s: 20 * a, r: a, rp: a - 1 } }, studyDays: { [day(-10)]: true } };
  return {
    _format: 'lexilearn_v10_5',
    words: { english: [], japanese: words, kanji: [], radicals: [] },
    stats: { english: empty(), japanese: { ...empty(), globalStats }, kanji: empty(), radicals: empty() },
    playlists: { english: [], japanese: [{ id: 'pl_proba', name: 'Próbalista', wordIds: words.slice(0, 2).map(w => w.id) }], kanji: [], radicals: [] }
  };
}

/* ── A tárolt haladás számai: a könyvtár nélkül, nyersen, csak olvasva ── */
const NUMBERS = `<!DOCTYPE html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tárolt haladás</title>
<style>body { font: 16px/1.5 system-ui, sans-serif; margin: 24px; } table { border-collapse: collapse; } th, td { border: 1px solid #999; padding: 6px 10px; text-align: left; } code { font-size: 18px; }</style></head>
<body><h1>Az ebben a böngészőben tárolt haladás</h1><p>Csak olvas. Egyforma ujjlenyomat: a haladás betűre ugyanaz.</p><div id="out">Betöltés…</div>
<script type="module">
const ask = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const out = document.getElementById('out'), has = (await indexedDB.databases()).some(d => d.name === 'localforage');
const data = {};
if (has) {
  const db = await ask(indexedDB.open('localforage')), store = () => db.transaction('keyvaluepairs').objectStore('keyvaluepairs');
  for (const k of await ask(store().getAllKeys())) if (/^lexi_(words|stats|playlists)/.test(k)) data[k] = await ask(store().get(k));
  db.close();
}
const rows = [];
for (const key of Object.keys(data).filter(k => k.startsWith('lexi_words')).sort()) {
  const tail = key.slice('lexi_words'.length), langs = ['japanese', 'english', 'kanji'], n = { card: 0, good: 0, bad: 0, star: 0, days: 0, reviews: 0, lists: 0 }, print = [];
  for (const l of langs) {
    const words = (data[key]?.[l] || []).filter(w => w.stats?.totalCorrect || w.stats?.totalWrong || w.stats?.srs || w.bookmarked || w.flagged);
    const g = data['lexi_stats' + tail]?.[l]?.globalStats || {}, lists = (data['lexi_playlists' + tail]?.[l] || []).filter(x => x.id === 'pl_proba');
    for (const w of words) { n.card += w.stats?.srs ? 1 : 0; n.good += w.stats?.totalCorrect || 0; n.bad += w.stats?.totalWrong || 0; n.star += w.bookmarked ? 1 : 0; }
    n.days += Object.keys(g.studyDays || {}).length; n.reviews += Object.values(g.daily || {}).reduce((s, d) => s + (d.r || 0), 0); n.lists += lists.length;
    print.push([words.map(w => [w.id, w.stats, !!w.bookmarked, !!w.flagged]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), g.daily || {}, g.studyDays || {}, lists]);
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(canon(print)))));
  rows.push([rows.length + 1 + '.', n.card, n.good, n.bad, n.star, n.days, n.reviews, n.lists, [...hash.slice(0, 4)].map(b => b.toString(16).padStart(2, '0')).join('')]);
}
if (!rows.length) out.textContent = 'Ebben a böngészőben még nincs tárolt haladás.';
else {
  const table = document.createElement('table'), line = (cells, tag) => { const tr = document.createElement('tr'); cells.forEach((c, i) => { const td = document.createElement(tag), t = i === 8 && tag === 'td' ? td.appendChild(document.createElement('code')) : td; t.textContent = c; tr.append(td); }); table.append(tr); };
  line(['Tár', 'Kártya', 'Jó', 'Hibás', 'Csillag', 'Nap', 'Ismétlés', 'Próbalista', 'Ujjlenyomat'], 'th');
  rows.forEach(r => line(r, 'td'));
  out.replaceChildren(table);
}
</script></body></html>`;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2'
};

export function startFaultServer(dir, port = 5599) {
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    const send = (code, type, body) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache' }); res.end(body); };
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (e) { send(400, MIME['.txt'], ''); return; }
    const sample = /^\/proba\/(A|B|vendeg)\.json$/.exec(rel);
    if (sample) { res.setHeader('content-disposition', `attachment; filename="lexi-proba-${sample[1]}.json"`); send(200, MIME['.json'], JSON.stringify(sampleBackup(sample[1]))); return; }
    if (rel === '/proba/szamok') { send(200, MIME['.html'], NUMBERS); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(root, rel);
    if (!file.startsWith(root + path.sep)) { send(403, MIME['.txt'], ''); return; }
    readFile(file, (err, buf) => {
      if (err) { send(404, MIME['.txt'], ''); return; }
      send(200, MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', /^\/(index|recover)\.html$/.test(rel) ? withFault(buf.toString('utf8')) : buf);
    });
  });
  return new Promise((ok, no) => {
    server.once('error', no);
    server.listen(port, 'localhost', () => ok({ port: server.address().port, stop: () => new Promise(done => { server.closeAllConnections?.(); server.close(done); }) }));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir, port = '5599'] = process.argv.slice(2);
  if (!dir) { console.error('Használat: node tools/store-fault-serve.mjs <az app mappája> [port]'); process.exit(1); }
  readFile(path.join(dir, 'package.json'), 'utf8', (err, text) => {
    if (err) { console.error(`Ebben a mappában nincs LexiLearn: ${path.resolve(dir)}`); process.exit(1); }
    startFaultServer(dir, Number(port)).then(
      s => console.log(`LexiLearn ${JSON.parse(text).version}\n  az app:       http://localhost:${s.port}/index.html\n  a számok:     http://localhost:${s.port}/proba/szamok\n  hibával:      http://localhost:${s.port}/index.html?hiba=<${FAULTS.join('|')}>\nLeállítás: Ctrl + C`),
      e => { console.error(e.code === 'EADDRINUSE' ? `A ${port} port foglalt. Zárd be a másik kiszolgálót.` : e.message); process.exit(1); });
  });
}
