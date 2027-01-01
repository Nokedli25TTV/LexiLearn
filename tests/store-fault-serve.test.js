// A valódi Firebase-próba kiszolgálója (tools/store-fault-serve.mjs): a próbamentések betölthetők, a számaik a forgatókönyv táblázatának
// felelnek meg, és a hibát kiváltó szkript ?hiba= nélkül semmihez sem nyúl.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { readBackup } from '../js/core/backup.js';
import { FAULTS, sampleBackup, startFaultServer, withFault } from '../tools/store-fault-serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOW = new Date(2027, 0, 1, 15, 0);
const numbers = (words, stats) => ({
  card: words.filter(w => w.stats.srs).length,
  good: words.reduce((n, w) => n + w.stats.totalCorrect, 0),
  bad: words.reduce((n, w) => n + w.stats.totalWrong, 0),
  star: words.filter(w => w.bookmarked).length,
  days: Object.keys(stats.globalStats.studyDays).length,
  reviews: Object.values(stats.globalStats.daily).reduce((n, d) => n + d.r, 0)
});

describe('a Firebase-próba kiszolgálója', () => {
  it.each([
    ['A', { card: 12, good: 138, bad: 12, star: 2, days: 1, reviews: 24 }],
    ['B', { card: 6, good: 51, bad: 6, star: 2, days: 1, reviews: 12 }],
    ['vendeg', { card: 3, good: 21, bad: 3, star: 2, days: 1, reviews: 6 }]
  ])('a(z) %s próbamentés a forgatókönyv számait adja, és az app ellenőrzése is elfogadja', (name, want) => {
    const raw = sampleBackup(name, NOW);
    expect(numbers(raw.words.japanese, raw.stats.japanese)).toEqual(want);
    const { data: read, dropped } = readBackup(JSON.stringify(raw));
    expect(dropped).toBe(0);
    expect(numbers(read.words.japanese, read.stats.japanese)).toEqual(want);
    expect(read.playlists.japanese).toEqual([{ id: 'pl_proba', name: 'Próbalista', wordIds: raw.words.japanese.slice(0, 2).map(w => w.id) }]);
  });

  it('a hiba szkriptje az index.html-be és a recover.html-be az első szkript elé kerül, a könyvtáré közvetlenül a könyvtár után', () => {
    for (const file of ['index.html', 'recover.html']) {
      const src = readFileSync(path.join(ROOT, file), 'utf8'), html = withFault(src);
      expect(html.indexOf("get('hiba')")).toBeGreaterThan(0);
      expect(html.indexOf("get('hiba')")).toBeLessThan(html.indexOf('<script', html.indexOf("get('hiba')")));
      expect(html).toMatch(/<script src="[^"]*localforage[^"]*"><\/script><script>if \(window\.__probaKonyvtar\)/);
      expect(html.replace(/<script>\(\(\) => \{\n {2}const q =[\s\S]*?<\/script>/, '').replace(/<script>if \(window\.__probaKonyvtar\).*?<\/script>/, '')).toBe(src);
    }
  });

  it('?hiba= nélkül és ismeretlen névvel a szkript semmit sem módosít', () => {
    const code = withFault('<head></head>').match(/<script>([\s\S]*?)<\/script>/)[1];
    for (const search of ['', '?hiba=', '?hiba=mas', '?HIBA=szavak']) {
      const store = { get: () => 1 }, factory = { open: () => 1 }, win = {};
      const before = [store.get, factory.open];
      new Function('location', 'performance', 'IDBObjectStore', 'IDBFactory', 'window', code)({ search }, { getEntriesByType: () => [{ type: 'navigate' }] }, { prototype: store }, { prototype: factory }, win);
      expect([store.get, factory.open]).toEqual(before);
      expect(win).toEqual({});
    }
    expect(FAULTS).toHaveLength(6);
  });

  it('csak a megadott mappából szolgál ki, és a lapokon kívül mindent változatlanul', async () => {
    const s = await startFaultServer(path.join(ROOT, 'js'), 0);
    try {
      const get = p => fetch(`http://localhost:${s.port}${p}`);
      expect(await (await get('/main.js')).text()).toBe(readFileSync(path.join(ROOT, 'js/main.js'), 'utf8'));
      expect((await get('/..%2fpackage.json')).status).toBe(403);
      expect((await get('/nincs.js')).status).toBe(404);
      expect((await (await get('/proba/A.json')).json())._format).toBe('lexilearn_v10_5');
    } finally { await s.stop(); }
  });
});
