// HB-03: napi feladatok két vagy több eszközön. Minden eszköz maga sorsol, a szinkron előtt, ezért ugyanaz a feladat (típus, célszám) más
// témával vagy más belső adattal is állhat rajtuk. Az összefésülésnek ekkor is egy közös állapotra kell jutnia, különben az eszközök
// vég nélkül felülírják egymást a felhőben. A teljes appal: tests/quests-two-devices.test.js; valódi böngészőkkel: tools/browser-check.mjs, 3b8.
import { describe, expect, it } from 'vitest';
import { mergeIntoAppData, mergeQuests, stableStringify } from '../../js/core/merge.js';

const DAY = '2026-10-05';
const copy = v => JSON.parse(JSON.stringify(v));
const same = (a, b) => stableStringify(a) === stableStringify(b);
const theme = (tag, progress = 0, more = {}) => ({ type: 'TagMaster', target: 10, progress, completed: progress >= 10, label: `Tematikus nap: „${tag}”`, params: { tag }, ...more });
const perfect = (progress = 0) => ({ type: 'PerfectRound', target: 1, progress, completed: progress >= 1, label: 'Csinálj egy hibátlan kört', params: {} });
const fast = (progress = 0, windowStart = null) => ({ type: 'Speed5in30', target: 5, progress, completed: progress >= 5, label: '5 helyes válasz 30 mp alatt', params: { windowStart } });
const wrong = (ids, progress = 0) => ({ type: 'MistakeCleanup', target: 3, progress, completed: progress >= 3, label: 'Javítsd a 3 legtöbbször elrontott szót', params: { wordIds: ids } });
const day = (...list) => ({ date: DAY, list: list.map((q, i) => ({ id: `q${i}`, ...q })) });

// Ugyanaz, amit a firebase-sync.js egy köre tesz: a felhő beolvasása, összefésülés, és feltöltés csak akkor, ha marad eltérés
const snap = d => copy({ stats: { en: { globalStats: d.en.globalStats, dailyQuests: d.en.dailyQuests } } });
function devices(...quests) {
  const net = { cloud: null, writes: 0 };
  const list = quests.map(q => ({ app: { en: { words: [], globalStats: {}, dailyQuests: copy(q), playlists: [] } }, base: null }));
  const sync = d => {
    if (net.cloud) mergeIntoAppData(d.app, copy(net.cloud), d.base, { langs: ['en'] });
    if (!net.cloud || !same(snap(d.app), net.cloud)) { net.cloud = snap(d.app); net.writes++; }
    d.base = copy(net.cloud);
  };
  // Hány teljes körön át ír még bárki; 12 kör után a szinkron nem jut nyugalomba
  const settle = () => { for (let n = 0; n < 12; n++) { const was = net.writes; list.forEach(sync); if (net.writes === was) return n; } return Infinity; };
  return { net, list, sync, settle, quests: () => list.map(d => d.app.en.dailyQuests) };
}
const agreed = d => { const [first, ...rest] = d.quests(); rest.forEach(q => expect(q).toEqual(first)); expect(d.net.cloud.stats.en.dailyQuests).toEqual(first); return first; };

describe('két eszköz, azonos típusú és célszámú feladatok, eltérő tartalommal', () => {
  const T1 = 1790000000000, T2 = T1 + 7000;
  it.each([
    ['más téma, haladás nélkül', day(theme('étel'), perfect()), day(theme('utazás'), perfect())],
    ['más téma, azonos haladással', day(theme('étel', 4), perfect()), day(theme('utazás', 4), perfect())],
    ['más téma, mindkettő kész', day(theme('étel', 10), perfect()), day(theme('utazás', 10), perfect())],
    ['más elrontott szavak', day(wrong(['a', 'b', 'c'], 1)), day(wrong(['d', 'e', 'f'], 1))],
    ['azonos sorsolás, de a 30 másodperc máskor indult', day(fast(1, T1)), day(fast(1, T2))]
  ])('%s: egy kör után nyugalom, mindkettőn és a felhőben ugyanaz, bármelyik szinkronizál előbb', (_, a, b) => {
    for (const [first, second] of [[a, b], [b, a]]) {
      const d = devices(first, second);
      expect(d.settle()).toBeLessThanOrEqual(1);
      expect(agreed(d)).toEqual(first); // haladásban egyenlők: amelyik előbb volt a felhőben
      expect(d.net.writes).toBe(1);
    }
  });

  it('eltérő haladásnál feladatonként a haladottabb marad, a saját témájával együtt', () => {
    const a = day(theme('étel', 7), perfect(0)), b = day(theme('utazás', 2), perfect(1));
    for (const [first, second] of [[a, b], [b, a]]) {
      const d = devices(first, second);
      expect(d.settle()).toBeLessThanOrEqual(2);
      expect(agreed(d)).toEqual(day(theme('étel', 7), perfect(1)));
    }
  });

  it('a kész feladat akkor is marad, ha a másik eszközön ugyanaz a típus más témával félig áll', () => {
    const a = day(theme('étel', 10)), b = day(theme('utazás', 9));
    expect(mergeQuests(null, a, b)).toEqual(a);
    expect(mergeQuests(null, b, a)).toEqual(a);
  });

  it('a közös alap óta csak itt változott feladat a helyi marad: a futó 30 másodperc nem áll vissza a régire', () => {
    const base = day(fast(1, T1)), here = day(fast(1, T2));
    expect(mergeQuests(base, copy(here), copy(base), { known: true })).toEqual(here);
    expect(mergeQuests(base, copy(base), copy(here), { known: true })).toEqual(here);
  });

  it('egyező listánál a haladás a nagyobb, és semmi más nem változik', () => {
    const a = day(theme('étel', 3), perfect(1)), b = day(theme('étel', 6), perfect(0));
    expect(mergeQuests(null, a, b)).toEqual(day(theme('étel', 6), perfect(1)));
    expect(mergeQuests(null, a, copy(a))).toBe(a);
  });
});

it('egy még V13.178-as eszközzel is nyugalomba jut: elég, ha az egyik már az új szabályt ismeri', () => {
  const num = v => v || 0;
  // A V13.178 szabálya: azonos típusnál és célszámnál, egyenlő haladással mindig a helyi maradt
  const old = (l, r) => ({ ...l, list: l.list.map((q, i) => (r.list[i].completed || num(r.list[i].progress) > num(q.progress) ? (q.completed ? q : r.list[i]) : q)) });
  const run = (mineFirst, bothOld) => {
    let cloud = null, writes = 0, base = null, a = day(theme('étel', 2), perfect()), b = day(theme('utazás', 2), perfect());
    const put = v => { if (!cloud || !same(v, cloud)) { cloud = copy(v); writes++; } };
    const mine = () => { if (cloud) a = bothOld ? old(a, cloud) : mergeQuests(base, a, copy(cloud), { known: !!base }); put(a); base = copy(cloud); };
    const theirs = () => { if (cloud) b = old(b, cloud); put(b); };
    let last = 0;
    for (let i = 0; i < 10; i++) { const was = writes; (mineFirst ? [mine, theirs] : [theirs, mine]).forEach(f => f()); if (writes !== was) last = i + 1; }
    return { last, equal: same(a, b) };
  };
  expect(run(true, true)).toEqual({ last: 10, equal: false }); // két régi eszköz: ez volt a hiba
  expect(run(true, false)).toEqual({ last: 1, equal: true });
  expect(run(false, false)).toEqual({ last: 1, equal: true });
});

it('véletlen sorsolás és haladás három eszközön, 300 napon át: minden nap nyugalomba jut, és egy feladat haladása sem csökken', () => {
  let seed = 11;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const TAGS = ['étel', 'utazás', 'idő', 'család'];
  const draw = ([x, y] = [rnd(3), rnd(2)]) => day([theme(TAGS[rnd(4)]), wrong([`w${rnd(3)}`]), theme(TAGS[rnd(4)], 0, { target: 6 })][x], [fast(), perfect()][y]);
  const step = q => { if (q.completed) return; if (q.type === 'Speed5in30') q.params.windowStart = 1790000000000 + rnd(100000); q.progress++; q.completed = q.progress >= q.target; };
  const kind = q => stableStringify(q.list.map(x => [x.type, x.target]));
  let clashes = 0;
  for (let n = 0; n < 300; n++) {
    const types = n % 2 ? [rnd(3), rnd(2)] : undefined; // minden második nap azonos típusok, eltérő témák
    const d = devices(draw(types), draw(types), draw(types));
    if (new Set(d.quests().map(kind)).size === 1 && new Set(d.quests().map(stableStringify)).size > 1) clashes++;
    for (let i = 0; i < 25; i++) {
      const x = d.list[rnd(3)], q = x.app.en.dailyQuests;
      if (rnd(3)) { step(q.list[rnd(q.list.length)]); continue; }
      const was = copy(q);
      d.sync(x);
      const now = x.app.en.dailyQuests;
      if (kind(was) === kind(now)) now.list.forEach((y, k) => expect(y.progress).toBeGreaterThanOrEqual(was.list[k].progress));
    }
    expect(d.settle()).toBeLessThanOrEqual(2);
    agreed(d);
  }
  expect(clashes).toBeGreaterThan(100); // a próba tényleg előállította a hibát kiváltó helyzetet
});
