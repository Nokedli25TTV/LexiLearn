// A mentett és a felhőbe írt adatok formájának rögzítése: egy régi eszköz mentett állapotából indulva végigmegy a tárolás útjain
// (betöltés, átalakítás, mentés minden módban, gyors bezárás, bejelentkezés, két irányú szinkron, biztonsági mentés, visszaállítás),
// és minden lépés után pontosan azt adja vissza, ami a helyi tárban, a localStorage-ban és a felhőben van.
// A véletlen jelek (mentés azonosítója, eszköz, ablak) sorszámot kapnak, minden más karakterre pontos.
import { vi } from 'vitest';
import { bootApp } from './boot.js';
import { FIXED_NOW } from './env.js';
import { createFakeFirestore } from '../fakes/firestore.js';

export const wait = ms => new Promise(r => setTimeout(r, ms));
export const until = async (check, ms = 4000) => { for (let t = 0; t < ms; t += 25) { if (await check()) return true; await wait(25); } throw new Error('Időtúllépés: ' + check); };
const T = 1790000000000; // 2026-09-21
const stats = (streak, ok, bad, extra = {}) => ({ streak, totalCorrect: ok, totalWrong: bad, lastAttempt: ok + bad ? T : null, ...extra });
const card = due => ({ due, s: 15, d: 5, last: '2026-09-14', reps: 3, lapses: 0 });
const emptyFilters = extra => ({ search: '', tags: [], diff: [], lesson: 'all', status: 'all', day: 'all', sort: 'az', list: 'all', ...extra });

// Egy régebbi verzió mentett állapota: időbélyeges azonosítók, azóta átnevezett szavak, saját szó és lista, a radikálok nélkül
export function oldState() {
  const words = {
    english: [
      { id: 'en_3_1717171717171', en: 'assesment', hu: 'értékelés', tags: ['munka'], diff: 'B2', syn: '', sentence: '', source: 'data_js', bookmarked: true, stats: stats(5, 7, 1, { learnedAt: '2026-09-01' }) },
      { id: 'en_man_zebra-crossing', en: 'zebra-crossing', hu: 'zebra, gyalogátkelő', tags: ['Közlekedés '], diff: 'B1', syn: '', sentence: 'Use the zebra-crossing.', bookmarked: false, stats: stats(1, 1, 0) }
    ],
    japanese: [
      { id: 'ja_1_1717171717171', en: 'わたし', hu: 'én', romaji: 'watashi', tags: ['alap'], diff: 'N5', source: 'data_js', sentence: '', bookmarked: false, lessonFocus: true, stats: stats(6, 9, 2, { learnedAt: '2026-08-20', srs: card('2026-10-20') }) },
      { id: 'ja_ハンがリー', en: 'ハンがリー', hu: 'Magyarország', romaji: 'hangarii', tags: ['ország'], diff: 'N5', source: 'dekiru', sentence: '', bookmarked: true, stats: stats(2, 3, 1, { introducedAt: '2026-09-10' }) },
      { id: 'jp_man_ぎゅうどん', en: 'ぎゅうどん', hu: 'marhahúsos rizstál', romaji: 'gyuudon', tags: ['étel'], diff: 'N4', sentence: '', bookmarked: false, stats: stats(0, 0, 0) }
    ],
    kanji: [
      { id: 'kj_1_1717171717171', en: '日', hu: 'nap', romaji: 'nichi', onyomi: 'ニチ', kunyomi: 'ひ', tags: [], diff: 'N5', source: 'data_js', sentence: '', bookmarked: false, stats: stats(5, 5, 0, { learnedAt: '2026-09-05', srs: card('2026-09-29') }) }
    ]
  };
  const gs = n => ({ totalSessions: n, totalCorrect: n * 8, totalWrong: n, sessionHistory: [{ date: '2026. 09. 15. 18:10:00', correct: 18, wrong: 2, rounds: 2, duration: 420 }], studyDays: { '2026-09-28': true, '2026-09-27': true }, recordStreak: n, lastStudiedTopic: null, dailyGoal: 5 + n, dailySince: '2026-09-20', daily: { '2026-09-28': { a: 12, c: 10, k: 1, g: 0, s: 300, r: 4, rp: 3 } } });
  const quests = { date: '2026-09-28', list: [{ id: 'q1', type: 'DailyWord', target: 1, progress: 0, label: 'A nap szava', params: { wordId: 'ja_1_1717171717171' } }] };
  return {
    lexi_words: words,
    lexi_stats: { english: { globalStats: gs(1), dailyQuests: { date: '', list: [] } }, japanese: { globalStats: { ...gs(4), kana: { items: { 'あ': { c: 3, w: 0, s: 3 } } }, streakRestores: 1 }, dailyQuests: quests }, kanji: { globalStats: gs(2), dailyQuests: { date: '', list: [] } } },
    lexi_playlists: { english: [], japanese: [{ id: 'pl_1', name: 'Saját lista', wordIds: ['ja_1_1717171717171', 'ja_ハンがリー', 'jp_man_ぎゅうどん'] }], kanji: [] },
    lexi_settings: { lastMode: 'kanji', lastArea: { english: 'english', japanese: 'kanji' }, theme: 'light', uiVersion: 13,
      english: { direction: 'hu-en', filters: emptyFilters({ diff: ['B2'] }), selectedIds: ['en_3_1717171717171'], practiceOptions: { type: 'hardcore', count: 10, order: 'az' } },
      japanese: { direction: 'en-hu', filters: emptyFilters({ lesson: ['3', '4'], tags: ['ország'] }), selectedIds: ['ja_1_1717171717171'], practiceOptions: { type: 'classic', count: 20, order: 'random', kana: { group: 'base' } } },
      kanji: { direction: 'en-hu', filters: emptyFilters({ status: 'learned' }), selectedIds: [] } }
  };
}

/* ── Pillanatkép ─────────────────────────────────────────── */
// Az uid() jelei: <idő 36-os számrendszerben>-<véletlen>. A rögzített idő miatt az eleje mindig ugyanaz.
const TOKEN = new RegExp(`\\b${FIXED_NOW.toString(36)}-[0-9a-z]{4,16}\\b`, 'g');
// A felhőmentés időbélyege mentésenként eggyel nő; hogy hány üres kör fut közben, az a gép sebességétől függ
const STAMP = new RegExp(`\\b${String(FIXED_NOW).slice(0, 9)}\\d{4}\\b`, 'g');
function numberTokens(dump) {
  const seen = new Map();
  const tidy = s => s.replace(STAMP, '"<most>"').replace(TOKEN, t => { if (!seen.has(t)) seen.set(t, `<jel${seen.size + 1}>`); return seen.get(t); });
  return Object.fromEntries(Object.entries(dump).map(([k, v]) => [tidy(k), tidy(v)]));
}
// Minden tároló minden kulcsa a pontos szövegével
export function dump(win, f) {
  const out = {};
  const local = win.localforage.__dump();
  Object.keys(local).sort().forEach(k => { out[`IndexedDB ${k}`] = JSON.stringify(local[k]); });
  const ls = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).sort();
  ls.forEach(k => { out[`localStorage ${k}`] = localStorage.getItem(k); });
  if (f) [...f.docs.keys()].sort().forEach(k => { out[`felhő ${k}`] = JSON.stringify(f.docs.get(k)); });
  return numberTokens(out);
}

/* ── Vázlat az állandó teszthez ──────────────────────────── */
// A beépített szavak tartalma (jelentés, címke, lecke) az adatfájlokkal együtt változhat, ezért itt csak a mezők neve és
// sorrendje szerepel; a haladás, a jelölések, a saját szavak, a statisztika és a beállítások teljes egészében. A kulcsok
// sorrendje is a forma része: minden sor az eredeti sorrendben áll.
const CONTENT = new Set(['hu', 'tags', 'diff', 'lesson', 'kanji', 'romaji', 'onyomi', 'kunyomi', 'syn', 'sentence', 'path', 'strokes']);
const builtIn = w => w.source === 'data_js' || w.source === 'dekiru';
const touched = w => !builtIn(w) || w.bookmarked || w.lessonFocus || Object.values(w.stats || {}).some(v => !!v);
const wordLine = w => JSON.stringify(builtIn(w) ? Object.fromEntries(Object.entries(w).map(([k, v]) => [k, CONTENT.has(k) ? '…' : v])) : w);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isWords = v => Array.isArray(v) && v.length > 0 && v.every(w => isObj(w) && 'id' in w && 'en' in w && 'stats' in w);
const holdsWords = v => isWords(v) || (Array.isArray(v) ? v.some(holdsWords) : isObj(v) && Object.values(v).some(holdsWords));
function lines(v, name, out) {
  if (isWords(v)) {
    [...new Set(v.map(w => Object.keys(w).join()))].sort().forEach(keys => out.push(`${name} mezők: ${keys}`));
    v.filter(touched).forEach(w => out.push(`${name} szó: ${wordLine(w)}`));
  } else if ((isObj(v) || Array.isArray(v)) && (!name || holdsWords(v))) {
    if (name) out.push(`${name} kulcsok: ${Object.keys(v).join()}`);
    Object.keys(v).forEach(k => lines(v[k], name ? `${name}.${k}` : k, out));
  } else out.push(`${name}: ${JSON.stringify(v)}`);
  return out;
}
function textOf(key, raw) {
  let v;
  try { v = JSON.parse(raw); } catch (e) { return raw; }
  // A manifest ujjlenyomatai a szavak tartalmától függenek: csak a részek neve és sorrendje
  if (key.endsWith('/v2_manifest')) v = { ...v, parts: Object.keys(v.parts) };
  return isObj(v) ? lines(v, '', []).join('\n') : JSON.stringify(v);
}
// Lépésenként csak az, ami az előzőhöz képest változott vagy eltűnt
export function goldenOf(steps) {
  const out = [];
  let prev = {};
  Object.entries(steps).forEach(([name, raw]) => {
    out.push(`=== ${name}`);
    if (!isObj(raw)) { out.push(...[raw].flat()); return; }
    const now = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, textOf(k, v)]));
    Object.entries(now).filter(([k, v]) => prev[k] !== v).forEach(([k, v]) => out.push(`[${k}]`, v));
    if ('fajl' in raw) return; // a mentésfájl nem a tárolók képe
    Object.keys(prev).filter(k => !(k in now)).forEach(k => out.push(`[${k}] eltűnt`));
    prev = now;
  });
  return out.join('\n') + '\n';
}

/* ── A lépések ───────────────────────────────────────────── */
const set = (win, id, v) => { win.document.getElementById(id).value = v; };
function addWord(api, win, mode, en, hu, syn) {
  api.setMode(mode);
  api.openAddModal();
  [['add-en', en], ['add-hu', hu], ['add-tags', 'próba, saját'], ['add-syn', syn], ['add-sentence', '']].forEach(([id, v]) => set(win, id, v));
  api.doAddWord();
}
function importWords(api, win, mode, text) {
  api.setMode(mode);
  api.openImportModal();
  set(win, 'import-textarea', text);
  api.doImport();
}

export async function runStorageScenario() {
  const steps = {};
  const f = createFakeFirestore();
  globalThis.__fakeFirestore = f;
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const problems = [];
  vi.spyOn(console, 'error').mockImplementation((...a) => problems.push(a.map(String).join(' ')));
  vi.spyOn(console, 'warn').mockImplementation((...a) => problems.push(a.map(String).join(' ')));
  const files = [], writes = [];
  const { api, win } = await bootApp({ before: async w => {
    for (const [k, v] of Object.entries(oldState())) await w.localforage.setItem(k, v);
    // Az összefésülés belső jelei (_cloud, _fresh, _adopted, _guest) csak rövid ideig vannak a tárban: minden írásnál rögzítve
    const { setItem } = w.localforage;
    w.localforage.setItem = (k, v) => {
      const marks = Object.entries(v || {}).filter(([name]) => name.startsWith('_'));
      if (marks.length) writes.push(`${k} ${JSON.stringify(Object.fromEntries(marks))}`);
      return setItem(k, v);
    };
  } });
  await api.appLoaded;
  const quiet = async () => { await api.saveLocal('words', 'stats', 'playlists'); await wait(60); };
  const app = win.appData;
  const byKana = kana => app.japanese.words.find(w => w.en === kana);

  // 1. Betöltés: az új azonosítók, az átnevezett szavak, a hiányzó mód; a beállítások első mentése
  await quiet();
  steps['1. régi állapot betöltve'] = dump(win, f);

  // 2. Minden mód mentése: saját szó, importált szó, csillag, zászló, értékelés, lista, beállítás
  addWord(api, win, 'english', 'to dither', 'habozik', 'to hesitate');
  addWord(api, win, 'japanese', 'てんぷらや', 'tempurás étterem', 'tenpuraya');
  addWord(api, win, 'kanji', '鰻', 'angolna', 'unagi');
  importWords(api, win, 'english', 'ad hoc,alkalmi,"munka;iroda",C1\nrossz sor');
  importWords(api, win, 'japanese', 'おこのみやきや,okonomijakis,okonomiyakiya,étel,N3');
  importWords(api, win, 'kanji', '鯖,makréla,saba,hal,XX');
  api.setMode('radicals');
  Object.assign(app.radicals.words[0].stats, stats(3, 3, 0));
  api.toggleLessonFocus(app.radicals.words[1].id);
  api.toggleBookmark(app.radicals.words[2].id);
  app.radicals.globalStats.dailyGoal = 7;
  api.setMode('japanese');
  api.toggleBookmark(byKana('がくせい').id);
  app.japanese.globalStats.studyDays['2026-09-29'] = true;
  app.japanese.filters.search = 'ta';
  app.japanese.filters.diff = new Set(['N5', 'N3']);
  app.english.playlists.push({ id: 'pl_2', name: 'Angol lista', wordIds: ['en_man_to_dither'] });
  await Promise.all([win.saveWords(), win.saveStats(), win.savePlaylists()]);
  api.setMode('reading');
  api.setMode('kana');
  await quiet();
  steps['2. mentés minden módból'] = dump(win, f);

  // 3. Gyors bezárás: a még folyó mentés a localStorage-ba is kikerül
  byKana('せんせい').bookmarked = true;
  const pending = win.saveWords();
  win.dispatchEvent(new win.Event('pagehide'));
  steps['3. gyors bezárás mentés közben'] = dump(win, f);
  await pending;
  await quiet();
  steps['4. a mentés beért, a gyorsmentés törölve'] = dump(win, f);

  // 5. Bejelentkezés a bejelentkezés nélküli haladással: a felhőben egy másik eszköz állapota van
  const reload = vi.spyOn(api._accountsPage, 'reload').mockImplementation(() => {});
  const phone = api.createCloudStore({ ...f, uid: 'u1', device: 'telefon' });
  await phone.load({ firstOnThisDevice: false });
  const sensei = byKana('せんせい'), gakusei = byKana('がくせい');
  await phone.save({ words: { japanese: [{ id: sensei.id, en: sensei.en, source: sensei.source, stats: stats(4, 4, 0), bookmarked: false, lessonFocus: false }] },
    stats: { japanese: { globalStats: { totalSessions: 3, totalCorrect: 20, totalWrong: 2, sessionHistory: [], studyDays: { '2026-09-26': true }, recordStreak: 2, daily: { '2026-09-26': { a: 5, c: 5, k: 0, g: 0, s: 60 } }, dailyGoal: 12 }, dailyQuests: { date: '', list: [] } } },
    playlists: { japanese: [] }, updatedAt: T });
  steps['5. a másik eszköz mentése a felhőben'] = dump(win, f);
  await import('../../firebase-sync.js');
  await globalThis.__fakeAuth.emit(null); // a lap kijelentkezve nyílt meg; a belépés ezután, a felhasználó kérésére történik
  const signedIn = globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
  await until(() => win.document.getElementById('guest-modal').classList.contains('open'));
  win.document.getElementById('guest-yes').click();
  await signedIn;
  await until(async () => (await win.localforage.getItem('lexi_cloudsync_meta'))?.cloudV2Uid === 'u1');
  await quiet();
  await win.LexiFirebase.forcePush();
  steps['6. első szinkron'] = dump(win, f);

  // 7. A másik eszköz újra ír, majd ez az eszköz is
  const { snap } = await phone.load({ firstOnThisDevice: false });
  snap.words.japanese.push({ id: gakusei.id, en: gakusei.en, source: gakusei.source, stats: stats(1, 1, 0), bookmarked: true, lessonFocus: false });
  await phone.save({ ...snap, updatedAt: Date.now() + 1000 });
  await until(() => gakusei.stats.totalCorrect === 1);
  app.kanji.words.find(w => w.en === '日').stats.totalCorrect++;
  await win.saveWords();
  await win.LexiFirebase.forcePush();
  await quiet();
  steps['7. két irányú szinkron'] = dump(win, f);

  // 8. Biztonsági mentés, és ugyanennek a visszaolvasása
  const RealBlob = globalThis.Blob;
  globalThis.Blob = function (parts) { files.push(parts.join('')); };
  const urls = [URL.createObjectURL, URL.revokeObjectURL];
  URL.createObjectURL = () => 'blob:proba'; URL.revokeObjectURL = () => {};
  const click = vi.spyOn(win.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  await api.exportData();
  [URL.createObjectURL, URL.revokeObjectURL] = urls;
  globalThis.Blob = RealBlob;
  click.mockRestore();
  const backup = api.readBackup(files[0]);
  steps['8. biztonsági mentés'] = numberTokens({ fajl: files[0], visszaolvasva: JSON.stringify(backup.data), kimaradt: String(backup.dropped), formatum: backup.format });
  await api.replaceLocal(backup.data);
  await api.setSharedPart({ ...backup.data, backup: true });
  steps['9. visszaállítva'] = dump(win, f);

  // 9b. Egy bejelentkezés nélküli tár átvétele a nyitott fiókba, majd a forrás törlése
  const { lexi_words, lexi_stats, lexi_playlists } = oldState();
  const guest = { lexi_words, lexi_stats, lexi_playlists, lexi_rev: { words: 'v', stats: 'v', playlists: 'v' }, lexi_settings: { lastMode: 'english' } };
  for (const [k, v] of Object.entries(guest)) await win.localforage.setItem(`${k}@guest`, v);
  localStorage.setItem('lexi_unsaved@guest:ablak', JSON.stringify({ seen: { words: 'v', stats: 'v', playlists: 'v' }, words: { english: [{ ...lexi_words.english[1], bookmarked: true }] } }));
  const clear = await api.absorbSlot('guest', 'atvetel-1');
  await quiet();
  steps['9b. vendég haladás átvéve'] = dump(win, f);
  await clear();
  steps['9c. a vendég tára törölve'] = dump(win, f);

  // 10. Kijelentkezés: a fiók tára a helyén marad, a vendégé külön nyílik
  await globalThis.__fakeAuth.emit(null);
  await until(async () => (await win.localforage.getItem('lexi_profiles')).active === 'guest');
  await wait(60);
  steps['10. kijelentkezve'] = dump(win, f);
  steps['az összefésülés jelei az írásokban'] = [...new Set(writes)];
  steps['újratöltés'] = [`${reload.mock.calls.length} alkalom`];
  steps['hibaüzenetek'] = problems;
  return steps;
}

// A V10 előtti, egyetlen objektumos mentés átalakítása
export async function runMonolithScenario() {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const { lexi_words: w, lexi_stats: s, lexi_playlists: p, lexi_settings: o } = oldState();
  const mono = Object.fromEntries(['english', 'japanese', 'kanji'].map(m => [m, { words: w[m], playlists: p[m], ...s[m], direction: o[m].direction, filters: o[m].filters, selectedIds: o[m].selectedIds }]));
  const { api, win } = await bootApp({ before: async x => { await x.localforage.setItem('lexilearn_v5', { ...mono, lastMode: 'japanese', theme: 'light' }); } });
  await api.appLoaded;
  const steps = { 'betöltve': dump(win) };
  const backup = api.readBackup(JSON.stringify({ ...mono, lastMode: 'japanese', theme: 'light' }));
  steps['régi fájl beolvasva'] = { fajl: JSON.stringify(backup.data), formatum: backup.format };
  await api.saveState();
  steps['mentve'] = dump(win);
  return steps;
}
