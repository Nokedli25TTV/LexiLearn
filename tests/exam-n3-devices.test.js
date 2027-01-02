// LL-037: az N3 próbavizsga kitöltései a valódi appban, a valódi firebase-sync.js-szel és memóriabeli Firestore-ral. A kitöltés tömören
// mentődik, két eszköz egyszerre született kitöltéseiből egy sem vész el, offline is megmarad, és 200 kitöltés is elfér a felhőben.
// A „telefon” a másik eszköz: ugyanaz a felhőtár, saját állapottal és saját közös alappal; a régi telefon a kiadott V13.180.1 összefésülőjével.
// Valódi Firebase-zel ez nem volt kipróbálva.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootSpanish, copy, device, loadFrom, wait } from './harness/spanish.js';
import { mergeIntoAppData } from '../js/core/merge.js';
import { mergeIntoAppData as releasedMerge } from './fixtures/release-dff0aa4/merge.js';

const DAY = 86400000;
let api, win, f, keys, stamp = 0;
const modes = () => api.DATA_GROUPS.core.modes;
const R = () => api.examQuizState();
const here = () => win.appData.japanese.globalStats.exams || [];
const ids = list => list.map(a => a.id).sort();
const meta = () => [...f.docs].find(([k]) => k.endsWith('v2_japanese_meta'))[1];
const cloud = () => meta().stats.globalStats;
const bytes = v => new TextEncoder().encode(JSON.stringify(v)).length;
const sync = async () => { expect(await win.LexiFirebase.forcePush()).toBe(true); };
const stored = async () => (await win.localforage.getItem(keys.stats)).japanese.globalStats;

// Egy vizsga-módú kitöltés a képernyőn át: az első részben n helyes és 2 hibás válasz, a többi üres; a második részben lejár az idő
async function write(n = 3) {
  api.openExam('n3');
  await vi.waitFor(() => expect(win.document.querySelector('#ex-start')).not.toBeNull());
  expect(api.startExam()).toBe(true);
  for (let i = 0; i < n + 2; i++) {
    const it = R().items[i];
    api.examGoto(i);
    api.examPick(it.options.findIndex(o => (o === it.answer) === (i < n)));
  }
  const order = R().items.map(x => x.key);
  api.examOverview();
  api.examClosePart();
  api.examClosePart();
  api.examStartPart();
  api.finishExam(true);
  api.examToList();
  return order;
}
const made = (id, ts, more) => ({ id, ts, exam: 'n3', kind: 'mock', examMode: true, timeUp: false, durationMs: 5000000, limitMs: 6000000, total: 74, correct: 50, sections: { vocab: [25, 35], gram: [15, 23], read: [10, 16] }, lessons: {}, opts: { romaji: false, hu: false, audio: true }, wrong: ['n3-kr-001', 'n3-gf-002'], ...more });

function phone(merge, name) {
  const store = device(api, f, 'core', name);
  const own = { d: null, base: null };
  own.sync = async () => {
    for (let i = 0; i < 6; i++) {
      const snap = await loadFrom(store);
      own.d ||= Object.fromEntries(modes().map(m => [m, { words: [], globalStats: copy(snap.stats[m].globalStats), dailyQuests: copy(snap.stats[m].dailyQuests), playlists: [] }]));
      merge(own.d, copy(snap), own.base, { langs: modes(), keepUnknown: true });
      const out = { ...copy(snap), stats: Object.fromEntries(modes().map(m => [m, copy({ globalStats: own.d[m].globalStats, dailyQuests: own.d[m].dailyQuests })])), updatedAt: stamp = Math.max(stamp + 1, Date.now()) };
      const plan = store.diff(out);
      if (plan.same) { own.base = copy(snap); return; }
      if ((await store.save(out, plan)).conflict) continue;
      own.base = copy(out);
      return;
    }
    throw new Error('a telefon szinkronja nem jutott nyugalomra');
  };
  own.list = () => own.d.japanese.globalStats.exams || [];
  own.add = a => { const gs = own.d.japanese.globalStats; gs.exams = api.examPushAttempt(gs.exams, a); };
  return own;
}

beforeAll(async () => {
  for (const k of ['log', 'error', 'warn']) vi.spyOn(console, k).mockImplementation(() => {});
  ({ api, win, f } = await bootSpanish({ on: false, before: w => w.localStorage.setItem('lexi_preview_n3', '1') }));
  keys = api.DATA_GROUPS.core.keys;
  api._getTTSAudio().play = () => new Promise(() => {});
  api.setMode('japanese');
}, 60000);
afterAll(() => vi.restoreAllMocks());

beforeEach(async () => {
  f.net.offline = false;
  f.docs.clear();
  await win.localforage.removeItem(keys.syncBase);
  const w = win.appData.japanese.words[0];
  Object.assign(w.stats, { totalCorrect: 1, streak: 1, lastAttempt: 1790000000000 });
  win.appData.japanese.globalStats.exams = [made('regi-1', 1000)];
  await win.saveWords();
  await win.saveStats();
  await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
  await wait(60);
}, 30000);

describe('a mentett kitöltés', () => {
  it('tömör: a három terület számai és a hibák azonosítói, szöveg nélkül; a hang nélküli vizsgában nincs hallás', async () => {
    const order = await write(3);
    const att = here().at(-1);
    expect(Object.keys(att).sort()).toEqual(['correct', 'durationMs', 'exam', 'examMode', 'id', 'kind', 'late', 'lessons', 'limitMs', 'opts', 'sections', 'timeUp', 'total', 'ts', 'wrong'].sort());
    expect(att).toMatchObject({ exam: 'n3', examMode: true, total: 74, correct: 3, lessons: {} });
    expect(Object.keys(att.sections).sort()).toEqual(['gram', 'read', 'vocab']);
    expect(Object.values(att.sections).map(v => v[1])).toEqual([35, 23, 16]);
    expect(att.wrong).toEqual(order.slice(3, 35)); // hibás vagy üresen hagyott
    expect(att.late).toEqual(order.slice(35)); // amire nem jutott idő
    expect(bytes(att)).toBeLessThan(1800);
    await wait(30);
    expect((await stored()).exams).toEqual(here());
  });
  it('a korábbi dolgozatok és minden más haladás érintetlen marad', async () => {
    const t04 = { id: 't', ts: 2000, exam: 't04', kind: 'quick', examMode: true, total: 30, correct: 20, sections: { gram: [20, 30] }, lessons: { l1: [20, 30] }, wrong: [{ k: 'x', s: 'gram', l: 'l1', c: 'timeout' }] };
    win.appData.japanese.globalStats.exams.push(copy(t04));
    const strip = gs => { const { exams, daily, studyDays, ...rest } = copy(gs); return rest; };
    const before = strip(win.appData.japanese.globalStats), words = JSON.stringify(win.appData.japanese.words);
    await write();
    expect(here().slice(0, 2)).toEqual([made('regi-1', 1000), t04]);
    expect(strip(win.appData.japanese.globalStats)).toEqual(before);
    expect(JSON.stringify(win.appData.japanese.words)).toBe(words);
  });
});

describe.each([['a mai verzióval', mergeIntoAppData], ['a kiadott V13.180.1-gyel', releasedMerge]])('két eszköz, a másik %s', (name, merge) => {
  let p;
  beforeEach(async () => {
    await sync();
    p = phone(merge, `telefon-${name}`);
    await p.sync();
  });
  const settle = async () => { for (let i = 0; i < 3; i++) { await sync(); await p.sync(); } };
  const quiet = async () => { const n = f.stats.commits; await settle(); expect(f.stats.commits).toBe(n); };
  const everywhere = async want => {
    expect(ids(here())).toEqual([...want].sort());
    expect(ids(p.list())).toEqual([...want].sort());
    expect(ids(cloud().exams)).toEqual([...want].sort());
    expect(ids((await stored()).exams)).toEqual([...want].sort());
  };

  it('egyszerre írt kitöltések: mindkettő megmarad, mindkét eszközön és a felhőben, aztán csend van', async () => {
    p.add(made('tel-1', Date.now() - 5000));
    await write();
    const mine = here().at(-1).id;
    await p.sync();
    await settle();
    await everywhere(['regi-1', 'tel-1', mine]);
    await quiet();
  });
  it('offline írt kitöltések: a tárban azonnal megvannak, a kapcsolat visszatértekor mindkét eszközre átérnek', async () => {
    f.net.offline = true;
    await write(1); await write(2);
    await wait(30);
    const mine = here().slice(-2).map(a => a.id);
    expect(ids((await stored()).exams)).toEqual(ids([{ id: 'regi-1' }, ...here().slice(-2)]));
    await win.LexiFirebase.forcePush();
    f.net.offline = false;
    p.add(made('tel-1', 1500)); p.add(made('tel-2', Date.now() + DAY));
    await p.sync();
    await settle();
    await everywhere(['regi-1', 'tel-1', 'tel-2', ...mine]);
    await quiet();
  });
  it('tele lista mindkét oldalon: 200 marad, minden új benne van, és nem indul oda-vissza írás', async () => {
    const full = Array.from({ length: 200 }, (_, i) => made(`k${i}`, 2000 + i));
    win.appData.japanese.globalStats.exams = copy(full);
    await win.saveStats();
    await settle();
    p.add(made('tel-uj', Date.now() - 1000));
    await write();
    const mine = here().at(-1).id;
    await p.sync();
    await settle();
    await quiet();
    for (const list of [here(), p.list()]) {
      expect(list).toHaveLength(200);
      expect(ids(list)).toEqual(expect.arrayContaining(['tel-uj', mine, 'k199', 'k2']));
      expect(list.some(a => a.id === 'k0')).toBe(false);
    }
  });
});

describe('a méretkorlát', () => {
  // A legrosszabb eset: mind a 102 kérdés benne van, mind hibás. Az azonosítók a valódi bankéi
  const allWrong = () => {
    const bank = JSON.parse(readFileSync(path.join(import.meta.dirname, '../n3/bank.json'), 'utf8'));
    expect(bank.items).toHaveLength(102);
    return bank.items.map(i => i.id);
  };
  it('200 végig hibás, 102 kérdéses kitöltés 400 KB alatt marad, feltöltődik, és a másik eszköz betűre visszakapja', async () => {
    const wrong = allWrong();
    const list = Array.from({ length: 200 }, (_, i) => made(`e${1790000000000 + i}abcde`, 1790000000000 + i, { total: 102, correct: 0, heard: true, sections: { vocab: [0, 35], gram: [0, 23], read: [0, 16], listen: [0, 28] }, wrong }));
    expect(bytes(list)).toBeLessThan(400 * 1024);
    win.appData.japanese.globalStats.exams = copy(list);
    await win.saveStats();
    await sync();
    expect(bytes(meta())).toBeLessThan(800 * 1024);
    const p = phone(mergeIntoAppData, 'telefon-tele');
    await p.sync();
    expect(p.list()).toEqual(list);
  });
});
