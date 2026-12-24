// V13.178: a tároló és a felhő egy adatcsoporthoz tartozik (core/modes.js: DATA_GROUPS). Itt két, csak ebben a tesztben létező
// csoport él egymás mellett az app valódi csoportjával: egyik mentése, törlése, szinkronja sem nyúlhat a másikéhoz.
import { beforeEach, describe, expect, it } from 'vitest';
import { DATA_GROUPS } from '../../js/core/modes.js';
import { createFakeFirestore } from '../fakes/firestore.js';

const db = new Map();
const clone = v => JSON.parse(JSON.stringify(v));
globalThis.localforage = {
  getItem: async k => (db.has(k) ? clone(db.get(k)) : null),
  setItem: async (k, v) => { db.set(k, clone(v)); return v; },
  removeItem: async k => { db.delete(k); }
};
const { appData, createEmptyState } = await import('../../js/core/state.js');
const { createLocalStore, coreStore } = await import('../../js/core/local-store.js');
const { createCloudStore, joinParts, partIdsFor } = await import('../../js/app/cloud-store.js');

const group = (name, modes, cloud) => ({
  modes, lock: `${name}-store`, cloudLock: `${name}-cloud`, cloud,
  keys: Object.fromEntries(Object.entries(DATA_GROUPS.core.keys).map(([k, v]) => [k, v.replace('lexi_', `${name}_`)]))
});
// Az egyiknek nincs régi felhődokumentuma, és ugyanazzal a v2_ kezdettel ír, mint az app csoportja
const A = group('proba_a', ['proba1', 'proba2'], { manifest: 'v2_a_manifest', legacy: null, prefix: 'v2_' });
const B = group('proba_b', ['proba3'], { manifest: 'b_manifest', legacy: 'b_snapshot', prefix: 'b_' });

const word = (id, n = 1) => ({ id, en: id, hu: 'szó', tags: [], source: 'manual', bookmarked: false, stats: { streak: n, totalCorrect: n, totalWrong: 0, lastAttempt: 1000 + n } });
const keysOf = g => Object.values(g.keys);
const stored = g => [...db.keys()].filter(k => keysOf(g).includes(k)).sort();
let a, b;

beforeEach(() => {
  db.clear();
  localStorage.clear();
  [...A.modes, ...B.modes].forEach(m => { appData[m] = createEmptyState(); });
  DATA_GROUPS.core.modes.forEach(m => { appData[m].words = []; });
  a = createLocalStore(A);
  b = createLocalStore(B);
});

describe('helyi tár', () => {
  it('egy csoport mentése csak a saját kulcsait írja, és csak a saját módjait tartalmazza', async () => {
    appData.proba1.words = [word('a1')];
    appData.proba3.words = [word('b1')];
    appData.japanese.words = [word('ja1')];
    await a.saveLocal('words', 'stats', 'playlists');
    expect([...db.keys()].sort()).toEqual(['proba_a_playlists', 'proba_a_rev', 'proba_a_stats', 'proba_a_words']);
    expect(Object.keys(db.get('proba_a_words'))).toEqual(['proba1', 'proba2']);

    await coreStore.saveLocal('words');
    expect(Object.keys(db.get('lexi_words'))).toEqual(['english', 'japanese', 'kanji', 'radicals']);
    expect(db.get('lexi_words').japanese.map(w => w.id)).toEqual(['ja1']);
    expect(stored(B)).toEqual([]);
  });

  it('egy másik ablak mentése csak a saját csoportjába fésülődik be', async () => {
    appData.proba1.words = [word('a1')];
    appData.proba3.words = [word('b1')];
    await a.saveLocal('words');
    await b.saveLocal('words');
    // Egy másik ablak a B csoportban tanult tovább
    const words = db.get('proba_b_words');
    words.proba3[0].stats = { ...words.proba3[0].stats, totalCorrect: 5, lastAttempt: 9000 };
    db.set('proba_b_rev', { ...db.get('proba_b_rev'), words: 'masik-ablak' });
    expect(await a.refreshLocal()).toBe(false);
    expect(appData.proba3.words[0].stats.totalCorrect).toBe(1);
    expect(await b.refreshLocal()).toBe(true);
    expect(appData.proba3.words[0].stats.totalCorrect).toBe(5);
  });

  it('a felhő jele, a friss fiók jele és a gyorsmentés csoportonként külön van', async () => {
    a.markFresh();
    b.setCloudMark(7);
    expect([a.isFresh('words'), b.isFresh('words'), coreStore.isFresh('words')]).toEqual([true, false, false]);
    expect([a.cloudMarks().words, b.cloudMarks().words, coreStore.cloudMarks().words]).toEqual([0, 7, 0]);

    await a.readLocal();
    await b.readLocal();
    appData.proba1.words = [word('a1')];
    a._storeTest.unsaved.add('words');
    expect(a._storeTest.keepUnsaved()).toBe(true);
    expect(b._storeTest.keepUnsaved()).toBe(false);
    expect(Object.keys(localStorage).every(k => k.startsWith('proba_a_unsaved:'))).toBe(true);
    expect(b.takeUnsaved()).toBeNull();
    expect(coreStore.takeUnsaved()).toBeNull();
    appData.proba1.words = [];
    expect(a.takeUnsaved()).toBeTypeOf('function');
    expect(appData.proba1.words.map(w => w.id)).toEqual(['a1']);
  });

  it('egy tár törlése a másik csoportét nem érinti', async () => {
    for (const g of [A, B, DATA_GROUPS.core]) for (const k of keysOf(g)) if (!k.endsWith('_unsaved')) db.set(k + '@guest', { itt: 1 });
    await a.clearSlot('guest');
    const left = [...db.keys()];
    expect(left.some(k => k.startsWith('proba_a_'))).toBe(false);
    expect(left.filter(k => k.startsWith('proba_b_'))).toHaveLength(8);
    expect(left.filter(k => k.startsWith('lexi_'))).toHaveLength(8);
  });
});

describe('felhő', () => {
  const snap = (modes, at) => ({
    words: Object.fromEntries(modes.map(m => [m, [word(`${m}_w`)]])),
    stats: Object.fromEntries(modes.map(m => [m, { globalStats: { totalCorrect: 1 }, dailyQuests: { date: '', list: [] } }])),
    playlists: Object.fromEntries(modes.map(m => [m, []])), updatedAt: at
  });
  const ids = f => [...f.docs.keys()].map(p => p.split('/').pop()).sort();

  it('minden csoport a saját jegyzékébe és dokumentumaiba ír; a másik figyelője és tartalma nem mozdul', async () => {
    const f = createFakeFirestore();
    const open = g => createCloudStore({ fs: f.fs, db: f.db, uid: 'u1', log: { warn() {} }, group: g });
    const core = open(DATA_GROUPS.core), ca = open(A), cb = open(B);
    for (const s of [core, ca, cb]) expect((await s.load({ firstOnThisDevice: true })).source).toBe('empty');
    const heard = [];
    core.watch(() => heard.push('core'));
    cb.watch(() => heard.push('b'));

    await ca.save(snap(A.modes, 100));
    expect(ids(f)).toEqual([...A.modes.flatMap(m => partIdsFor(m, A)), 'v2_a_manifest'].sort());
    await core.save(snap(DATA_GROUPS.core.modes, 200));
    const before = JSON.stringify([...f.docs].filter(([p]) => !p.includes('proba')));
    await ca.save({ ...snap(A.modes, 300), words: { proba1: [word('uj', 3)], proba2: [] } });
    expect(JSON.stringify([...f.docs].filter(([p]) => !p.includes('proba') && !p.endsWith('v2_a_manifest')))).toBe(
      JSON.stringify(JSON.parse(before).filter(([p]) => !p.endsWith('v2_a_manifest'))));
    expect(heard).toEqual([]);

    const back = await open(DATA_GROUPS.core).load({ firstOnThisDevice: false });
    expect(Object.keys(back.snap.words).sort()).toEqual(['english', 'japanese', 'kanji', 'radicals']);
    const own = await open(A).load({ firstOnThisDevice: true });
    expect(own.snap.words.proba1.map(w => w.id)).toEqual(['uj']);
    expect(ids(f).some(id => id.startsWith('b_'))).toBe(false);
  });

  it('akinek nincs régi dokumentuma, az az app régi mentését sem veszi át', async () => {
    const f = createFakeFirestore();
    f.docs.set('users/u1/data/snapshot', snap(DATA_GROUPS.core.modes, 50));
    const ca = createCloudStore({ fs: f.fs, db: f.db, uid: 'u1', group: A });
    expect(await ca.load({ firstOnThisDevice: true })).toEqual({ source: 'empty', snap: null });
    const core = createCloudStore({ fs: f.fs, db: f.db, uid: 'u1' });
    expect((await core.load({ firstOnThisDevice: true })).source).toBe('legacy');
  });

  it('idegen mód része kimarad az összerakásból', () => {
    const part = { x: { lang: 'proba1', kind: 'words', words: [word('w')] } };
    expect(joinParts(part, 1).words).toEqual({});
    expect(joinParts(part, 1, A).words.proba1).toHaveLength(1);
  });
});
