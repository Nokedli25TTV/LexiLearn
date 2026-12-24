// Két eszköz, amelyeken a fiók már be volt jelentkezve, amikor a fiókonkénti tár először megnyílt: mindkettőn elkezdik a spanyolt, mielőtt
// az egyik a másikét látná. Az első szinkron a szavak és a gyakorlómodulok számait összeadja (nem a nagyobbat tartja meg), és egy
// későbbi kör sem számolja őket újra. A japán és az angol dokumentumok közben nem változnak.
import { expect, it, vi } from 'vitest';
import { bootSpanish, coreDocs, device, esStats, esWord, loadFrom, wait } from './harness/spanish.js';

const item = (c, w, s, t) => ({ c, w, s, t });

it('a külön kezdett spanyol haladás számai az első szinkronkor összeadódnak, másodszorra nem', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const { api, win, f, es } = await bootSpanish();
  // Itt, a bejelentkezés visszajelzése előtt
  es.words.push(esWord('la casa', 3), esWord('el libro', 1));
  Object.assign(es.globalStats, esStats(), {
    conj: { items: { 'ser|pres|1s': item(2, 1, 1, '2026-09-28') }, totals: { pres: { c: 2, w: 1 } } },
    grammar: { items: { ser: item(1, 0, 1, '2026-09-28') }, totals: {} }
  });
  const here = structuredClone(es.globalStats.daily['2026-09-28']);
  // A másik eszköz közben a saját haladását töltötte fel, ugyanazzal a fiókkal
  const phone = device(api, f);
  await loadFrom(phone);
  await phone.save({
    words: { spanish: [esWord('la casa', 2), esWord('el perro', 4)] },
    stats: { spanish: { globalStats: { ...esStats(),
      conj: { items: { 'ser|pres|1s': item(1, 0, 1, '2026-09-29'), 'ser|pres|2s': item(0, 1, 0, '2026-09-29') }, totals: { pres: { c: 1, w: 1 } } },
      grammar: { items: { ser: item(1, 0, 1, '2026-09-27') }, totals: {} } }, dailyQuests: { date: '', list: [] } } },
    playlists: { spanish: [] }, updatedAt: Date.now() - 5000
  });
  await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
  await wait(80);
  const core = coreDocs(f);

  const check = when => {
    const count = en => es.words.find(w => w.en === en)?.stats.totalCorrect;
    expect([count('la casa'), count('el libro'), count('el perro')], when).toEqual([5, 1, 4]);
    expect(es.globalStats.daily['2026-09-28'].a, when).toBe(here.a * 2);
    expect(es.globalStats.conj, when).toEqual({ items: { 'ser|pres|1s': item(3, 1, 1, '2026-09-29'), 'ser|pres|2s': item(0, 1, 0, '2026-09-29') }, totals: { pres: { c: 3, w: 2 } } });
    expect(es.globalStats.grammar.items.ser, when).toEqual(item(2, 0, 1, '2026-09-28'));
  };
  for (const when of ['az első szinkron után', 'újra szinkronizálva', 'harmadszorra']) {
    expect(await win.LexiFirebase.forcePush()).toBe(true);
    await win.LexiFirebase.forcePull();
    check(when);
  }
  const cloud = await loadFrom(device(api, f));
  expect(cloud.stats.spanish.globalStats.conj.totals).toEqual({ pres: { c: 3, w: 2 } });
  expect(cloud.words.spanish.find(w => w.en === 'la casa').stats.totalCorrect).toBe(5);
  expect(coreDocs(f)).toEqual(core);
}, 60000);
