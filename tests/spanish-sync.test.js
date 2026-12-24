// A spanyol adatcsoport felhőszinkronja (firebase-sync.js, a sides): saját kör, saját jegyzék. Amíg nincs spanyol haladás, semmi
// sem kerül a felhőbe; ha van, az angol és japán dokumentumok közben nem változnak; egyik csoport hibája sem állítja meg a másikat.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { WORDS, bootSpanish, coreDocs, device, esDocs, esKeys, esStats, esWord, loadFrom, openSpanish, until, used, wait } from './harness/spanish.js';

const user = { uid: 'u1', email: 'teszt@example.com' };
let api, win, f, es, ja, events;
const status = () => events.at(-1);
const signIn = async () => { await globalThis.__fakeAuth.emit(user); await wait(80); };
const push = () => win.LexiFirebase.forcePush();
const parts = api => ['v2_es_manifest', ...api.partIdsFor('spanish', api.DATA_GROUPS.spanish)].sort();
const saveEs = async () => { await win.saveWords('spanish'); await win.saveStats('spanish'); };

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  ({ api, win, f, es } = await bootSpanish());
  ja = win.appData.japanese;
  events = [];
  win.addEventListener('lexi:syncStatus', e => events.push(e.detail));
}, 60000);

describe('spanyol haladás nélkül', () => {
  it('bejelentkezve, bekapcsolt spanyollal sem készül spanyol kulcs vagy dokumentum; a jelző a többi nyelvé', async () => {
    await signIn();
    expect(f.docs.has('users/u1/data/v2_manifest')).toBe(true);
    expect(status()).toEqual({ status: 'synced', groups: { core: 'synced', spanish: 'idle' } });
    // Megnyitva, kézi szinkronnal és mentéssel sem
    expect(await openSpanish(api)).toBe(true);
    expect(es.words).toHaveLength(WORDS.length); // a letöltött, érintetlen tananyag nem haladás
    expect(await push()).toBe(true);
    await api.saveState();
    win.LexiFirebase.triggerPush('spanish');
    expect(await push()).toBe(true);
    expect(esDocs(f)).toEqual([]);
    expect(esKeys(win)).toEqual(['lexi_es_settings']); // csak a beállítás: a nyelv nyitva van
    expect(status()).toEqual({ status: 'synced', groups: { core: 'synced', spanish: 'idle' } });
  });
});

describe('az első spanyol haladás', () => {
  it('a saját dokumentumaiba kerül; a többi nyelv dokumentumai betűre változatlanok, és újra sem íródnak', async () => {
    const before = coreDocs(f), writes = { ...f.stats.byDoc };
    es.words.push(esWord('la casa', 3));
    Object.assign(es.globalStats, esStats());
    await win.saveWords(); // a nyitott mód (spanyol) csoportja
    await win.saveStats();
    expect(await push()).toBe(true);
    expect(esDocs(f)).toEqual(parts(api));
    expect(coreDocs(f)).toEqual(before);
    expect(Object.entries(f.stats.byDoc).filter(([id, n]) => n !== writes[id]).map(([id]) => id).sort()).toEqual(parts(api));
    const snap = await loadFrom(device(api, f));
    expect(snap.words.spanish.map(w => [w.id, w.stats.totalCorrect])).toEqual([['es_man_la casa', 3]]);
    expect(snap.stats.spanish.globalStats.studyDays).toEqual({ '2026-09-28': true });
    expect(status()).toEqual({ status: 'synced', groups: { core: 'synced', spanish: 'synced' } });
  });

  it('a japán mentés a spanyol dokumentumokat nem írja', async () => {
    api.setMode('japanese');
    await push();
    const before = { ...f.stats.byDoc };
    Object.assign(ja.words[0].stats, { totalCorrect: 5, streak: 5, lastAttempt: 1790000000000 });
    await win.saveWords();
    expect(await push()).toBe(true);
    const written = Object.keys(f.stats.byDoc).filter(id => f.stats.byDoc[id] !== before[id]);
    expect(written).toContain('v2_manifest');
    expect(written.filter(id => id.includes('es_') || id.includes('spanish'))).toEqual([]);
  });
});

describe('két eszköz', () => {
  // Kiindulás: mindkét oldal egyezik
  beforeEach(async () => { await push(); });

  it('a másik eszköz spanyol haladása magától megérkezik, és összeadódik a mienkkel', async () => {
    const phone = device(api, f), snap = await loadFrom(phone);
    snap.words.spanish.push(esWord('el perro', 2));
    Object.assign(snap.stats.spanish.globalStats.daily['2026-09-28'], { a: 10, c: 9 });
    await phone.save({ ...snap, updatedAt: Date.now() + 5000 });
    expect(await until(() => es.words.some(w => w.en === 'el perro'))).toBe(true);
    await push();
    expect(used(es.words).map(w => w.en)).toEqual(['la casa', 'el perro']);
    expect(es.globalStats.daily['2026-09-28']).toMatchObject({ a: 10, c: 9 });
    expect(used(win.localforage.__dump().lexi_es_words.spanish).map(w => w.en)).toEqual(['la casa', 'el perro']);
    expect(JSON.stringify(win.localforage.__dump().lexi_words)).not.toContain('el perro');
  });

  it('mindkét eszköz tanult: a szavankénti és a napi számok összeadódnak, semmi sem vész el', async () => {
    const phone = device(api, f), snap = await loadFrom(phone);
    const casa = () => es.words.find(w => w.en === 'la casa');
    // Itt két helyes válasz, a telefonon három, ugyanarra a szóra, a szinkron előtt
    f.net.offline = true;
    Object.assign(casa().stats, { totalCorrect: casa().stats.totalCorrect + 2, streak: 5, lastAttempt: 1790000100000 });
    es.globalStats.daily['2026-09-28'].a += 2;
    await saveEs();
    expect(await push()).toBe(false);
    f.net.offline = false;
    const theirs = snap.words.spanish.find(w => w.en === 'la casa');
    Object.assign(theirs.stats, { totalCorrect: theirs.stats.totalCorrect + 3, streak: 6, lastAttempt: 1790000200000 });
    snap.stats.spanish.globalStats.daily['2026-09-28'].a += 3;
    await phone.save({ ...snap, updatedAt: Date.now() + 9000 });
    win.dispatchEvent(new Event('online'));
    expect(await until(() => casa().stats.totalCorrect === 8)).toBe(true); // 3 + 2 + 3
    expect(es.globalStats.daily['2026-09-28'].a).toBe(15);                 // 10 + 2 + 3
    await push();
    const now = await loadFrom(device(api, f));
    expect(now.words.spanish.find(w => w.en === 'la casa').stats.totalCorrect).toBe(8);
  });

  it('egy frissebb verzió új beépített szava itt is megmarad, és a mi mentésünk után is a felhőben van', async () => {
    const phone = device(api, f), snap = await loadFrom(phone);
    snap.words.spanish.push({ id: 'es_holnapi', en: 'holnapi', source: 'data_js', stats: esWord('x', 4).stats, bookmarked: true, lessonFocus: false });
    await phone.save({ ...snap, updatedAt: Date.now() + 13000 });
    expect(await until(() => es.words.some(w => w.id === 'es_holnapi'))).toBe(true);
    expect(api.getBookmarkedWords().length).toBe(0); // szöveg nélkül sehol sem látszik
    es.words.find(w => w.en === 'el perro').stats.totalCorrect++;
    await saveEs();
    await push();
    const later = (await loadFrom(device(api, f))).words.spanish.find(w => w.id === 'es_holnapi');
    expect(later).toMatchObject({ bookmarked: true, stats: { totalCorrect: 4 } });
  });

  it('a tananyag szavának csak a haladása utazik; a szövegét mindkét oldalon a letöltött tananyag adja', async () => {
    const phone = device(api, f), snap = await loadFrom(phone);
    snap.words.spanish.push({ id: 'es_mesa', en: 'la mesa', source: 'data_js', stats: esWord('x', 2).stats, bookmarked: false, lessonFocus: false });
    await phone.save({ ...snap, updatedAt: Date.now() + 17000 });
    const mesa = () => es.words.find(w => w.id === 'es_mesa');
    expect(await until(() => mesa().stats.totalCorrect === 2)).toBe(true);
    expect(mesa()).toMatchObject({ hu: 'asztal', g: 'f', pl: 'las mesas' });
    await push();
    const sent = (await loadFrom(device(api, f))).words.spanish.find(w => w.id === 'es_mesa');
    expect(sent.stats.totalCorrect).toBe(2);
    expect(['hu', 'ipa', 'ex', 'pl'].filter(k => k in sent)).toEqual([]);
  });
});

describe('hibák', () => {
  it('a spanyol felhő hibája alatt a többi nyelv szinkronizál, a jelző hibát mutat, és a hiba után a spanyol is felmegy', async () => {
    f.net.denied = path => path.includes('_es_') || path.includes('spanish');
    es.words.push(esWord('el libro', 1));
    await saveEs();
    ja.words[1].stats.totalCorrect = 7;
    await win.saveWords('core');
    expect(await push()).toBe(false);
    expect(status()).toEqual({ status: 'error', groups: { core: 'synced', spanish: 'error' } });
    expect((await loadFrom(device(api, f, 'core'))).words.japanese.find(w => w.id === ja.words[1].id).stats.totalCorrect).toBe(7);
    f.net.denied = null;
    expect(await push()).toBe(true);
    expect(status()).toEqual({ status: 'synced', groups: { core: 'synced', spanish: 'synced' } });
    expect((await loadFrom(device(api, f))).words.spanish.map(w => w.en)).toContain('el libro');
  });

  it('a többi nyelv hibája alatt a spanyol szinkronizál', async () => {
    f.net.denied = path => /v2_(manifest|english|japanese|kanji|radicals)/.test(path);
    es.words.find(w => w.en === 'el libro').stats.totalCorrect = 6;
    await saveEs();
    ja.words[1].stats.totalCorrect = 9;
    await win.saveWords('core');
    expect(await push()).toBe(false);
    expect(status()).toEqual({ status: 'error', groups: { core: 'error', spanish: 'synced' } });
    expect((await loadFrom(device(api, f))).words.spanish.find(w => w.en === 'el libro').stats.totalCorrect).toBe(6);
    f.net.denied = null;
    expect(await push()).toBe(true);
    expect((await loadFrom(device(api, f, 'core'))).words.japanese.find(w => w.id === ja.words[1].id).stats.totalCorrect).toBe(9);
  });

  it('a hibás oldal magától újrapróbálja, a felhasználó beavatkozása nélkül', async () => {
    f.net.denied = path => path.includes('_es_');
    es.words.find(w => w.en === 'el libro').stats.totalCorrect = 8;
    await saveEs();
    expect(await push()).toBe(false);
    f.net.denied = null;
    win.dispatchEvent(new Event('online'));
    expect(await until(async () => (await loadFrom(device(api, f))).words.spanish.find(w => w.en === 'el libro').stats.totalCorrect === 8)).toBe(true);
  });
});

describe('üres eszköz', () => {
  it('ha a felhőben már van spanyol haladás, egy itt még üres spanyol átveszi, és utána figyeli a változását', async () => {
    // Az állapot, mintha ez az eszköz most kezdené: se szó, se alap; a felhőben a fenti haladás
    const cloud = await loadFrom(device(api, f));
    await globalThis.__fakeAuth.emit(null);
    es.words.length = 0;
    es.globalStats = api.createEmptyState().globalStats;
    for (const k of ['words', 'stats', 'playlists', 'rev', 'cloudsync_base', 'cloudsync_meta', 'shared']) await win.localforage.removeItem(`lexi_es_${k}`);
    await api.stores.spanish.readLocal();
    await win.localforage.setItem('lexi_profiles', { accounts: [], declined: {}, active: '', owner: 'u1' });
    await signIn();
    expect(await until(() => used(es.words).length === used(cloud.words.spanish).length)).toBe(true);
    expect(used(es.words).map(w => w.id).sort()).toEqual(used(cloud.words.spanish).map(w => w.id).sort());
    expect(es.globalStats.daily).toEqual(cloud.stats.spanish.globalStats.daily);
    const phone = device(api, f), snap = await loadFrom(phone);
    snap.words.spanish.push(esWord('el gato', 1));
    await phone.save({ ...snap, updatedAt: Date.now() + 20000 });
    expect(await until(() => es.words.some(w => w.en === 'el gato'))).toBe(true);
  });
});
