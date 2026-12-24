// Vegyes verziójú eszközök: a kiadott verzió (162edd9) még nem ismeri a spanyolt, és ugyanazt a fiókot vagy ugyanazt az eszközt
// használja. A négy tárolási kísérlet állandó tesztként (docs/SPANYOL-AUDIT.md, 5. pont): a közös jegyzék és a közös helyi kulcs elveszti a
// spanyol haladást, a külön jegyzék és a külön kulcs nem. A régi eszközt a kiadott verzió saját kódja játssza (tests/fixtures/release-162edd9/).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createCloudStore as releasedStore } from './fixtures/release-162edd9/cloud-store.js';
import { createFakeFirestore } from './fakes/firestore.js';
import { bootSpanish, copy, device, esDocs, esKeys, esStats, esWord, loadFrom, used, wait } from './harness/spanish.js';

const FIXTURE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'release-162edd9', 'cloud-store.js');
const OLD_MODES = ['english', 'japanese', 'kanji', 'radicals'];
const user = { uid: 'u1', email: 'teszt@example.com' };
let api, win, f, es;

// A kiadott verzió egy köre: betölt, tanul egy japán szót, és a négy ismert móddal ment (firebase-sync.js: buildCloudSnapshot)
let clock = 1790000000000;
async function oldDeviceStudies(store, cloud) {
  const { snap } = await store.load({ firstOnThisDevice: false });
  const known = { words: {}, stats: {}, playlists: {}, updatedAt: clock += 1000 };
  OLD_MODES.forEach(m => { known.words[m] = copy(snap?.words?.[m] || []); known.stats[m] = snap?.stats?.[m] || { globalStats: {}, dailyQuests: { date: '', list: [] } }; known.playlists[m] = snap?.playlists?.[m] || []; });
  known.words.japanese.push({ id: `jp_man_${clock}`, en: `szó ${clock}`, hu: 'régi eszköz', tags: [], source: 'manual', bookmarked: false, stats: { streak: 1, totalCorrect: 1, totalWrong: 0, lastAttempt: clock } });
  return store.save(known, cloud);
}

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  ({ api, win, f, es } = await bootSpanish());
}, 60000);

it('a régi klienst a kiadott verzió változatlan kódja játssza', () => {
  expect(createHash('sha256').update(readFileSync(FIXTURE)).digest('hex')).toBe('4a162278b796c101809128295a24b007fe670541a38a3953751a9e93289f970b');
});

describe('a felhőben', () => {
  // Egy új eszköz a megadott adatcsoporttal, amely a spanyolt is menti
  const round = async (cloud, group, store) => {
    const snap = (await store.load({ firstOnThisDevice: false })).snap || { words: {}, stats: {}, playlists: {} };
    snap.words.spanish = [esWord('la casa', 3)];
    snap.stats.spanish = { globalStats: esStats(), dailyQuests: { date: '', list: [] } };
    snap.playlists.spanish = [];
    return store.save({ ...snap, updatedAt: clock += 1000 });
  };

  it('közös jegyzékkel a régi eszköz mentése után egy új eszköz nem látná a spanyolt (ezért nem ez a megoldás)', async () => {
    const cloud = createFakeFirestore(), core = api.DATA_GROUPS.core, shared = { ...core, modes: [...core.modes, 'spanish'] };
    const fresh = (name = 'uj') => api.createCloudStore({ ...cloud, uid: 'u1', device: name, group: shared });
    const oldPhone = releasedStore({ ...cloud, uid: 'u1' });
    let lost = 0;
    for (let i = 0; i < 20; i++) {
      await round(cloud, shared, fresh());
      await oldDeviceStudies(oldPhone);
      if (!(await loadFrom(fresh('harmadik'))).words.spanish?.length) lost++;
    }
    expect(lost).toBe(20);
  });

  it('külön jegyzékkel 20 felváltott mentésből egy sem veszít, a két csoport dokumentumai nem keverednek, és nincs fölösleges írás', async () => {
    const cloud = createFakeFirestore(), group = api.DATA_GROUPS.spanish;
    const fresh = (name = 'uj') => api.createCloudStore({ ...cloud, uid: 'u1', device: name, group });
    const oldPhone = releasedStore({ ...cloud, uid: 'u1' }), tablet = fresh();
    let lost = 0;
    for (let i = 0; i < 20; i++) {
      await round(cloud, group, tablet);
      await oldDeviceStudies(oldPhone);
      const third = await loadFrom(fresh('harmadik'));
      if (third.words.spanish?.[0]?.stats.totalCorrect !== 3) lost++;
      expect(Object.keys(third.words)).toEqual(['spanish']);
    }
    expect(lost).toBe(0);
    expect(cloud.stats.byDoc.v2_es_manifest).toBe(1); // az első után nem volt spanyol változás, tehát írás sem
    const seenByOld = await loadFrom(releasedStore({ ...cloud, uid: 'u1' }));
    expect(Object.keys(seenByOld.words)).toEqual(OLD_MODES);
    expect(seenByOld.words.japanese).toHaveLength(20);
  });
});

describe('a futó app és egy régi eszköz ugyanazzal a fiókkal', () => {
  it('a spanyol és a japán haladás is megmarad mindkét irányban', async () => {
    await globalThis.__fakeAuth.emit(user);
    api.setMode('spanish');
    es.words.push(esWord('la casa', 3), esWord('el perro', 2));
    Object.assign(es.globalStats, esStats());
    await win.saveWords();
    await win.saveStats();
    api.renderHome(); // a mai spanyol napi feladatok is elkészülnek
    api.setMode('japanese');
    expect(await win.LexiFirebase.forcePush()).toBe(true);
    const docs = esDocs(f).map(id => JSON.stringify(f.docs.get(`users/u1/data/${id}`)));
    const oldPhone = releasedStore({ ...f, uid: 'u1' });
    clock = Date.now();
    for (let i = 0; i < 5; i++) {
      await oldDeviceStudies(oldPhone);
      await wait(120);
    }
    expect(await win.LexiFirebase.forcePush()).toBe(true);
    expect(esDocs(f).map(id => JSON.stringify(f.docs.get(`users/u1/data/${id}`)))).toEqual(docs);
    expect(used(es.words).map(w => w.en)).toEqual(['la casa', 'el perro']);
    expect(win.appData.japanese.words.filter(w => w.hu === 'régi eszköz')).toHaveLength(5);
    const third = device(api, f, 'spanish', 'harmadik');
    expect((await loadFrom(third)).words.spanish.map(w => w.en).sort()).toEqual(['el perro', 'la casa']);
  });
});

describe('ugyanazon az eszközön', () => {
  // A kiadott verzió ablaka: a négy ismert móddal ír, a saját, név szerint felsorolt kulcsaiba (core/storage.js, import-export.js)
  const oldWindowSaves = async (prefix = 'lexi_') => {
    const only = d => Object.fromEntries(OLD_MODES.map(m => [m, d?.[m]]).filter(([, v]) => v));
    for (const k of ['words', 'stats', 'playlists']) await win.localforage.setItem(prefix + k, only(await win.localforage.getItem(prefix + k)));
  };

  it('közös helyi kulccsal egy régi ablak mentése eltüntetné a spanyolt; a külön kulcsokhoz 20 mentés sem nyúl', async () => {
    // Ha a spanyol a közös kulcsokban élne
    await win.localforage.setItem('proba_words', { japanese: [], spanish: es.words });
    await win.localforage.setItem('proba_stats', { japanese: {}, spanish: { globalStats: es.globalStats } });
    await oldWindowSaves('proba_');
    expect((await win.localforage.getItem('proba_words')).spanish).toBeUndefined();
    expect((await win.localforage.getItem('proba_stats')).spanish).toBeUndefined();

    const before = esKeys(win).map(k => [k, JSON.stringify(win.localforage.__dump()[k])]);
    expect(before.map(([k]) => k)).toContain('lexi_es_words');
    for (let i = 0; i < 20; i++) await oldWindowSaves();
    expect(esKeys(win).map(k => [k, JSON.stringify(win.localforage.__dump()[k])])).toEqual(before);
    expect(used((await api.stores.spanish.readLocal()).words.spanish).map(w => w.en)).toEqual(['la casa', 'el perro']);
  });

  it('a kiadott verzió az új mentésfájlból a saját nyelveit visszatölti, a spanyolt kihagyja', async () => {
    const files = [], RealBlob = globalThis.Blob, { createObjectURL, revokeObjectURL } = URL;
    globalThis.Blob = function (p) { files.push(p.join('')); };
    URL.createObjectURL = () => 'blob:proba'; URL.revokeObjectURL = () => {};
    vi.spyOn(win.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await api.exportData();
    globalThis.Blob = RealBlob; Object.assign(URL, { createObjectURL, revokeObjectURL });
    // Az ő importálója a négy mezőt változtatás nélkül a négy kulcsba írja, a betöltője a négy módot olvassa, a mentője azt írja vissza
    const file = JSON.parse(files[0]);
    expect(file._format).toBe('lexilearn_v10_5');
    expect(used(file.words.spanish).map(w => w.en)).toEqual(['la casa', 'el perro']);
    for (const m of OLD_MODES) {
      expect(Array.isArray(file.words[m]), m).toBe(true);
      expect(file.stats[m].globalStats, m).toBeTruthy();
      expect(file.settings[m].filters, m).toBeTruthy();
    }
    expect(OLD_MODES.concat('kana', 'reading')).toContain(file.settings.lastMode); // ismeretlen mód nem lehet benne
    expect(Object.keys(file.settings.lastArea)).toEqual(['english', 'japanese']);
  });
});
