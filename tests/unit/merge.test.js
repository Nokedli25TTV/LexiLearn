// V13.178: két állapot háromutas összefésülése (js/core/merge.js): se friss ismétlés, se napi statisztika, se előzmény
// nem veszhet el, semmi nem számolódik kétszer, és két eszköz egymás után egyeztetve ugyanoda jut.
import { describe, expect, it } from 'vitest';
import { cardOrder, hasText, mergeIntoAppData, mergePlaylists, mergeQuests, mergeStats, mergeWordStats, mergeWords, stableStringify } from '../../js/core/merge.js';

const copy = v => JSON.parse(JSON.stringify(v));
const card = (due, last, reps, more) => ({ due, s: 15, d: 5, last, reps, lapses: 0, ...more });
const OLD = card('2026-09-29', '2026-09-14', 3);
const NEW = card('2026-11-16', '2026-09-29', 4);
const known = { known: true };

describe('a vendég csillagai és zászlói (adopt)', () => {
  const w = (id, flags, more) => ({ id, en: id, source: 'dekiru', stats: {}, bookmarked: flags.includes('a'), lessonFocus: flags.includes('b'), ...more });
  const flagsOf = list => list.map(x => `${x.id}:${x.bookmarked ? 'a' : ''}${x.lessonFocus ? 'b' : ''}`).join(' ');
  const merge = (local, guest, { backup = [], all = false, on = true } = {}) => {
    const took = [];
    mergeWords(backup, local, guest, { keepLocal: true, disjoint: true, adopt: on ? { all, took: (x, k) => took.push(`${x.id}.${k}`) } : null });
    return { flags: flagsOf(local), took };
  };
  it('a két oldal jelölései együtt maradnak meg', () => {
    expect(merge([w('1', 'a'), w('2', ''), w('3', 'b'), w('4', 'ab')], [w('1', 'b'), w('2', 'ab'), w('3', 'b'), w('4', '')]))
      .toEqual({ flags: '1:ab 2:ab 3:b 4:ab', took: ['1.lessonFocus', '2.bookmarked', '2.lessonFocus', '3.lessonFocus'] });
  });
  it('ami egy visszatöltött mentésből való, csak üres fiókba kerül át', () => {
    const guest = [w('1', 'a'), w('2', 'ab')], backup = [w('1', 'a'), w('2', 'b')];
    expect(merge([w('1', ''), w('2', '')], copy(guest), { backup })).toEqual({ flags: '1: 2:a', took: ['2.bookmarked'] });
    expect(merge([w('1', ''), w('2', '')], copy(guest), { backup, all: true })).toEqual({ flags: '1:a 2:ab', took: ['2.bookmarked'] });
  });
  it('a vendég saját szava a jelölésével együtt jön; adopt nélkül a jelölésekről a szokásos szabály dönt', () => {
    expect(merge([], [w('x', 'a', { source: 'manual' })])).toEqual({ flags: 'x:a', took: ['x.bookmarked'] });
    expect(merge([w('1', '')], [w('1', 'ab')], { on: false }).flags).toBe('1:');
  });
});

describe('kártyák', () => {
  it('a frissebb ismétlés marad: előbb a nap, azon belül az ismétlések száma', () => {
    expect(cardOrder(NEW, OLD)).toBeGreaterThan(0);
    expect(cardOrder(card('2026-09-29', '2026-09-29', 5), NEW)).toBeGreaterThan(0);
    expect(cardOrder(NEW, null)).toBeGreaterThan(0);
  });
  it('az eredeti és a fordított kártya külön dől el, a számlálók összeadódnak', () => {
    const b = { srs: OLD, srsRev: OLD, totalCorrect: 6, totalWrong: 1, streak: 5, lastAttempt: 100 };
    const l = { ...b, srs: NEW, totalCorrect: 8, lastAttempt: 300, streak: 7 };
    const r = { ...b, srsRev: NEW, totalCorrect: 7, totalWrong: 2, lastAttempt: 200, streak: 0 };
    const m = mergeWordStats(b, l, r);
    expect(m).toEqual({ srs: NEW, srsRev: NEW, totalCorrect: 9, totalWrong: 2, streak: 7, lastAttempt: 300 });
    expect(mergeWordStats(b, r, l)).toEqual(m); // a másik oldalról nézve ugyanaz
  });
  it('csak az egyik oldal változott: az marad, a halasztás és a szüneteltetés is', () => {
    const b = { srs: OLD, totalCorrect: 6 };
    const postponed = { srs: { ...OLD, due: '2026-10-02' }, totalCorrect: 6 };
    const paused = { srsSuspended: true, totalCorrect: 6 };
    expect(mergeWordStats(b, b, postponed)).toEqual(postponed);
    expect(mergeWordStats(b, postponed, b)).toEqual(postponed);
    expect(mergeWordStats(b, b, paused)).toEqual(paused);
    expect(mergeWordStats(b, paused, { ...b, totalCorrect: 7 })).toEqual({ srsSuspended: true, totalCorrect: 7 });
  });
  it('régi verziójú eszköz visszaírása (nem megbízható): a frissebb kártya marad; összefésülve író eszköztől elfogadva', () => {
    const synced = { srs: NEW, totalCorrect: 7 };
    expect(mergeWordStats(synced, synced, { srs: OLD, totalCorrect: 6 }, { trusted: false })).toEqual(synced);
    expect(mergeWordStats(synced, synced, { srs: OLD, totalCorrect: 6 }, { trusted: true })).toEqual({ srs: OLD, totalCorrect: 6 });
  });
  it('alap nélkül (első szinkron ezzel a verzióval): a frissebb kártya, a nagyobb számláló', () => {
    expect(mergeWordStats(undefined, { srs: NEW, totalCorrect: 7, learnedAt: '2026-09-02' }, { srs: OLD, totalCorrect: 6, learnedAt: '2026-09-01' }))
      .toEqual({ srs: NEW, totalCorrect: 7, learnedAt: '2026-09-01' });
  });
});

describe('statisztika', () => {
  const day = { a: 3, c: 2, k: 1, g: 0, s: 60, r: 1, rp: 1 };
  const base = { totalSessions: 5, dailyGoal: 10, daily: { '2026-09-28': day }, studyDays: { '2026-09-28': true }, sessionHistory: [] };
  it('ugyanaz a nap két eszközön: összeadódik, akkor is, ha mindkettő ugyanannyit nőtt; újra összefésülve nem nő tovább', () => {
    const l = copy(base), r = copy(base);
    [l, r].forEach(x => { x.daily['2026-09-28'].r = 2; x.daily['2026-09-29'] = { a: 5, r: 1 }; x.totalSessions = 6; });
    const m = mergeStats(base, l, r, known);
    expect(m.daily).toEqual({ '2026-09-28': { ...day, r: 3 }, '2026-09-29': { a: 10, r: 2 } });
    expect(m.totalSessions).toBe(7);
    expect(mergeStats(r, m, r, known)).toEqual(m);
    expect(mergeStats(m, m, m, known)).toEqual(m);
  });
  it('a napok és a tanult napok sosem fogynak, egy elavult vagy hiányos másik oldaltól sem', () => {
    const l = { ...copy(base), daily: { ...base.daily, '2026-09-29': { a: 9 } }, studyDays: { '2026-09-28': true, '2026-09-29': true } };
    const m = mergeStats(l, l, { ...copy(base), daily: {}, studyDays: {} }, { known: true, trusted: false });
    expect(m.daily).toEqual(l.daily);
    expect(m.studyDays).toEqual(l.studyDays);
  });
  it('beállítás: aki változtatta, az nyer', () => {
    expect(mergeStats(base, { ...base, dailyGoal: 15 }, base, known).dailyGoal).toBe(15);
    expect(mergeStats(base, base, { ...base, dailyGoal: 20 }, known).dailyGoal).toBe(20);
  });
  it('gyakorlóelemek és körök: a jó és hibás összeadódik, a sorozat a későbbi válaszé, egyik kör sem vész el', () => {
    const b = { conj: { items: { te: { c: 4, w: 1, s: 2, t: '2026-09-20' } }, totals: { c: 4, w: 1 }, rounds: [{ d: '1', c: 5 }] } };
    const l = { conj: { items: { te: { c: 6, w: 1, s: 4, t: '2026-09-28' } }, totals: { c: 6, w: 1 }, rounds: [{ d: '1', c: 5 }, { d: '2', c: 6 }] } };
    const r = { conj: { items: { te: { c: 4, w: 2, s: 0, t: '2026-09-29' } }, totals: { c: 4, w: 2 }, rounds: [{ d: '1', c: 5 }, { d: '3', c: 7 }] } };
    expect(mergeStats(b, l, r, known)).toEqual({ conj: {
      items: { te: { c: 6, w: 2, s: 0, t: '2026-09-29' } }, totals: { c: 6, w: 2 }, rounds: [{ d: '1', c: 5 }, { d: '2', c: 6 }, { d: '3', c: 7 }] } });
  });
  it('előzmények: a felhő utolsó 100 eleme nem rövidíti a helyi hosszabb listát, és a sorrend mindkét oldalon ugyanaz', () => {
    const e = i => ({ date: `2026. 09. ${10 + Math.floor(i / 24)}. ${i % 24}:05:00`, correct: i });
    const all = Array.from({ length: 150 }, (_, i) => e(i));
    const l = { sessionHistory: all }, cloud = { sessionHistory: all.slice(-100) };
    expect(mergeStats(cloud, l, cloud, known).sessionHistory).toEqual(all);
    const mine = { sessionHistory: [...all, e(151)] }, other = { sessionHistory: [...all.slice(-99), e(150)] };
    const m1 = mergeStats(cloud, mine, other, known).sessionHistory, m2 = mergeStats(cloud, other, mine, known).sessionHistory;
    expect(m1).toHaveLength(152);
    expect(m1.slice(-100)).toEqual(m2.slice(-100));
  });
});

describe('napi feladatok, listák, szavak', () => {
  it('napi feladat: a későbbi nap, azonos listánál feladatonként a nagyobb haladás', () => {
    const q = (p, done = false) => ({ id: 'q0', type: 'LearnWords', target: 10, progress: p, completed: done });
    const a = { date: '2026-09-29', list: [q(4)] }, b = { date: '2026-09-29', list: [q(10, true)] };
    expect(mergeQuests(null, a, b).list[0].completed).toBe(true);
    expect(mergeQuests(null, b, a).list[0].completed).toBe(true);
    expect(mergeQuests(null, a, { date: '2026-09-28', list: [q(9)] })).toEqual(a);
  });
  it('listák: mindkét új megmarad, a törölt törölve marad', () => {
    const p = id => ({ id, name: id, ids: [] });
    const m = mergePlaylists([p('regi'), p('torolt')], [p('regi'), p('en')], [p('regi'), p('torolt'), p('masik')], known);
    expect(m.map(x => x.id).sort()).toEqual(['en', 'masik', 'regi']);
  });
  it('a szó objektuma megmarad (egy futó kör hivatkozik rá), a másik oldal saját szava bekerül', () => {
    const w = { id: 'a', en: 'a', source: 'data_js', stats: { totalCorrect: 0 }, bookmarked: false };
    const words = [w];
    expect(mergeWords([], words, [{ id: 'a', en: 'a', source: 'data_js', stats: { totalCorrect: 2, srs: NEW }, bookmarked: true }, { id: 'm', en: 'm', stats: {} }])).toBe(2);
    expect(words[0]).toBe(w);
    expect(w).toMatchObject({ bookmarked: true, stats: { srs: NEW } });
    expect(words).toHaveLength(2);
  });
});

describe('két külön szerzett haladás összevonása (disjoint: vendég → fiók)', () => {
  const day = (r, more = {}) => ({ a: r, c: r, k: 0, g: 0, s: 10 * r, r, rp: r, ...more });
  const join = (b, l, r) => mergeStats(b, l, r, { disjoint: true, keepLocal: true });
  it('az azonos nap összeadódik, akkor is, ha a két oldal betűre egyforma; a többi nap változatlan', () => {
    const l = { daily: { '2026-09-28': day(8), '2026-09-29': day(3) }, studyDays: { '2026-09-28': true, '2026-09-29': true }, totalCorrect: 10, dailyGoal: 7 };
    const r = { daily: { '2026-09-20': day(5), '2026-09-29': day(2) }, studyDays: { '2026-09-20': true, '2026-09-29': true }, totalCorrect: 4, dailyGoal: 15 };
    const m = join(null, l, r);
    expect(m.daily).toEqual({ '2026-09-20': day(5), '2026-09-28': day(8), '2026-09-29': day(5) });
    expect(Object.keys(m.studyDays)).toHaveLength(3);
    expect(m).toMatchObject({ totalCorrect: 14, dailyGoal: 7 });
    expect(join(null, { daily: { x: day(2) } }, { daily: { x: day(2) } }).daily.x).toEqual(day(4));
  });
  it('ami egy visszatöltött mentésből származik (alap), nem számít kétszer; csak az azóta hozzátett', () => {
    const saved = { daily: { x: day(3) }, totalCorrect: 3 };
    expect(join(saved, saved, saved)).toEqual(saved);
    expect(join(saved, saved, { daily: { x: day(4) }, totalCorrect: 4 })).toEqual({ daily: { x: day(4) }, totalCorrect: 4 });
    expect(join(saved, { daily: { x: day(5) } }, { daily: { x: day(4) } }).daily.x.r).toBe(6);
  });
  it('előzmények és gyakorlóelemek: a körök uniója, a jó és hibás összege', () => {
    const e = n => ({ date: `2026. 09. 0${n}. 10:00:00`, correct: n });
    const m = join(null, { sessionHistory: [e(1), e(3)], kana: { items: { a: { c: 2, w: 1, s: 1, t: '2026-09-01' } } } }, { sessionHistory: [e(2)], kana: { items: { a: { c: 1, w: 1, s: 0, t: '2026-09-02' } } } });
    expect(m.sessionHistory).toEqual([e(1), e(2), e(3)]);
    expect(m.kana.items.a).toEqual({ c: 3, w: 2, s: 0, t: '2026-09-02' });
  });
});

describe('szavak két külön szerzett haladásból (disjoint)', () => {
  const word = (stats, more = {}) => ({ id: 'a', en: 'a', source: 'data_js', bookmarked: false, lessonFocus: false, stats, ...more });
  const st = (c, w, day, reps, more = {}) => ({ streak: 1, totalCorrect: c, totalWrong: w, lastAttempt: day * 1000, srs: { due: `2026-10-${day}`, s: day, d: 5, last: `2026-09-${day}`, reps, lapses: 0 }, ...more });
  const join = (base, l, r) => { const words = [copy(l)]; mergeWords(base && [copy(base)], words, [copy(r)], { disjoint: true, keepLocal: true }); return words[0]; };
  it('a jó és a hibás találat összeadódik, akkor is, ha a két oldal betűre egyforma', () => {
    expect(join(null, word(st(6, 1, 20, 3)), word(st(2, 3, 10, 1))).stats).toMatchObject({ totalCorrect: 8, totalWrong: 4 });
    expect(join(null, word(st(2, 1, 20, 3)), word(st(2, 1, 20, 3))).stats).toMatchObject({ totalCorrect: 4, totalWrong: 2 });
    expect(join(null, word({ streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }), word(st(2, 1, 10, 1))).stats).toEqual(st(2, 1, 10, 1));
  });
  it('az ütemezés nem változik: egészben a frissebb kártya, sorozat és nap marad, ugyanaz, mint összeadás nélkül', () => {
    for (const [l, r] of [[st(6, 1, 20, 3), st(2, 3, 10, 1)], [st(6, 1, 10, 3), st(2, 3, 20, 1)], [st(6, 1, 20, 3), st(2, 3, 20, 3)]]) {
      const words = [word(copy(l))];
      mergeWords(null, words, [word(copy(r))], { keepLocal: true });
      const { totalCorrect: c1, totalWrong: w1, ...before } = words[0].stats;
      const { totalCorrect: c2, totalWrong: w2, ...now } = join(null, word(l), word(r)).stats;
      expect(now).toEqual(before);
      expect([c1, w1, c2, w2]).toEqual([6, 3, 8, 4]);
    }
  });
  it('ami egy visszatöltött mentésből való, nem számít kétszer; csak az azóta adott válasz', () => {
    const saved = word(st(6, 1, 10, 3));
    expect(join(saved, saved, saved)).toEqual(saved);
    expect(join(saved, saved, word(st(7, 1, 20, 4))).stats).toEqual(st(7, 1, 20, 4));
    expect(join(saved, word(st(8, 1, 15, 4)), word(st(7, 2, 20, 4))).stats).toMatchObject({ totalCorrect: 9, totalWrong: 2 });
  });
});

it('véletlen műveletek három eszközön, sorban egyeztetve: mind ugyanoda jut, és egyetlen válasz sem vész el', () => {
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const fresh = () => ({ ja: { words: Array.from({ length: 6 }, (_, i) => ({ id: `w${i}`, en: `w${i}`, source: 'data_js', stats: { totalCorrect: 0 }, bookmarked: false })), globalStats: { daily: {}, totalSessions: 0 }, dailyQuests: { date: '', list: [] }, playlists: [] } });
  const snap = d => copy({ words: { ja: d.ja.words }, stats: { ja: { globalStats: d.ja.globalStats, dailyQuests: d.ja.dailyQuests } }, playlists: { ja: d.ja.playlists } });
  let cloud = snap(fresh()), answers = 0;
  const devs = [0, 1, 2].map(() => ({ app: fresh(), base: copy(cloud) }));
  const latest = {};
  const sync = d => { mergeIntoAppData(d.app, copy(cloud), d.base, { langs: ['ja'] }); cloud = snap(d.app); d.base = copy(cloud); };
  for (let i = 0; i < 400; i++) {
    const d = devs[rnd(3)];
    if (rnd(4) === 0) { sync(d); continue; }
    const w = d.app.ja.words[rnd(6)], day = `2026-10-${10 + Math.floor(i / 20)}`, gs = d.app.ja.globalStats;
    w.stats.srs = card(`due${i}`, day, (w.stats.srs?.reps || 0) + 1);
    w.stats.totalCorrect++;
    (gs.daily[day] ||= { a: 0 }).a++;
    gs.totalSessions++;
    answers++;
    if (!latest[w.id] || day > latest[w.id]) latest[w.id] = day;
  }
  devs.forEach(sync); devs.forEach(sync);
  devs.forEach(d => expect(stableStringify(snap(d.app))).toBe(stableStringify(cloud)));
  expect(cloud.stats.ja.globalStats.totalSessions).toBe(answers);
  expect(Object.values(cloud.stats.ja.globalStats.daily).reduce((n, x) => n + x.a, 0)).toBe(answers);
  expect(cloud.words.ja.reduce((n, w) => n + w.stats.totalCorrect, 0)).toBe(answers);
  cloud.words.ja.forEach(w => expect(w.stats.srs.last).toBe(latest[w.id]));
});

describe('ismeretlen beépített szó (keepUnknown)', () => {
  const built = (id, more) => ({ id, en: id, source: 'data_js', bookmarked: false, lessonFocus: false, stats: { streak: 1, totalCorrect: 2, totalWrong: 0, lastAttempt: 5 }, ...more });
  const blank = id => built(id, { stats: {} });
  it('alapból kimarad; keepUnknown mellett a haladással bíró megmarad, az érintetlen nem', () => {
    const a = [blank('1')], b = [blank('1')];
    expect(mergeWords([], a, [built('2'), blank('3')])).toBe(0);
    expect(a.map(w => w.id)).toEqual(['1']);
    expect(mergeWords([], b, [built('2'), blank('3')], { keepUnknown: true })).toBe(1);
    expect(b.map(w => w.id)).toEqual(['1', '2']);
    expect(mergeWords([], b, [built('2')], { keepUnknown: true })).toBe(0); // másodszorra nem kerül be újra
  });
  it('szöveg nélkül kerül be, ép szóként (üres jelentés, címkék), és a hasText felismeri; a saját szónak mindig van szövege', () => {
    const list = [];
    mergeWords([], list, [built('2'), built('3', { hu: 'három', tags: ['szám'] }), built('4', { source: 'manual' })], { keepUnknown: true });
    expect(list.map(w => [w.id, w.hu, w.tags, w.stats.totalCorrect, hasText(w)])).toEqual([
      ['2', '', [], 2, false], ['3', 'három', ['szám'], 2, true], ['4', undefined, undefined, 2, true]]);
  });
});
