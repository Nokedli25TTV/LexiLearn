// A kapcsoló kikapcsolása nem veszíthet el haladást: ha ebben a tárban már van spanyol haladás, rejtve is betöltődik,
// szinkronizál, bekerül a mentésfájlba és a fiókváltás kérdésébe, de a tanuló semmit sem lát belőle.
import { expect, it, vi } from 'vitest';
import { bootSpanish, coreKeys, device, esDocs, esKeys, esStats, esWord, loadFrom, modeNow, until } from './harness/spanish.js';

it('rejtett spanyol meglévő haladással: megmarad, szinkronizál, a mentésben benne van, a felületen nem látszik', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const settings = { open: true, spanish: { direction: 'hu-en', filters: { search: '', tags: [], diff: [], lesson: 'all', status: 'all', day: 'all', sort: 'az', list: 'all' }, selectedIds: [], practiceOptions: { type: 'hardcore', count: 10, order: 'az' } } };
  const { api, win, f, es } = await bootSpanish({ on: false, before: async w => {
    await w.localforage.setItem('lexi_es_words', { spanish: [esWord('la casa', 3)] });
    await w.localforage.setItem('lexi_es_stats', { spanish: { globalStats: esStats(), dailyQuests: { date: '', list: [] } } });
    await w.localforage.setItem('lexi_es_rev', { words: 'v', stats: 'v' });
    await w.localforage.setItem('lexi_es_settings', settings);
  } });
  expect(api.isGroupOpen('spanish')).toBe(true);
  expect(await modeNow()).toBe('english'); // a nyitva hagyott spanyol sem jön elő
  expect(es.words.map(w => w.en)).toEqual(['la casa']);
  expect(win.document.body.textContent).not.toMatch(/spanyol/i);
  expect(api.ownProgress()).toMatchObject({ any: true, words: 1, days: 1 });

  // A közös mentések a spanyol beállítást nem írják át
  api.setMode('japanese');
  await api.saveState();
  expect(win.localforage.__dump().lexi_es_settings).toEqual(settings);
  expect(JSON.stringify(coreKeys(win))).not.toMatch(/la casa|"spanish"/);

  await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
  expect(await until(() => esDocs(f).length > 0)).toBe(true);
  await win.LexiFirebase.forcePush();
  expect((await loadFrom(device(api, f))).words.spanish.map(w => w.en)).toEqual(['la casa']);

  // Egy másik eszköz haladása rejtve is megérkezik és a tárba kerül
  const phone = device(api, f), snap = await loadFrom(phone);
  snap.words.spanish.push(esWord('el perro', 2));
  await phone.save({ ...snap, updatedAt: Date.now() + 5000 });
  expect(await until(() => win.localforage.__dump().lexi_es_words.spanish.length === 2)).toBe(true);
  expect(win.document.body.textContent).not.toMatch(/spanyol/i);
  expect(esKeys(win)).toContain('lexi_es_cloudsync_base');
}, 60000);
