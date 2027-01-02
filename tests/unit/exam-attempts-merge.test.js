// LL-037: a dolgozatok kitöltései két eszközön (js/core/merge.js). Egyik eszköz kitöltése sem veszhet el, a közös lista mindkét eszközön
// ugyanaz, időrendben, és legfeljebb 200 elemű. A régi eszközt a kiadott V13.180.1 változatlan összefésülője játssza.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAX_EXAM_ATTEMPTS, mergeStats, stableStringify } from '../../js/core/merge.js';
import { EXAM_MAX_ATTEMPTS, examPushAttempt } from '../../js/exam/engine.js';
import { mergeStats as releasedMerge } from '../fixtures/release-dff0aa4/merge.js';

const FIXTURE = path.join(import.meta.dirname, '../fixtures/release-dff0aa4/merge.js');
const copy = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const at = (id, ts, more) => ({ id, ts, exam: 'n3', kind: 'mock', examMode: true, total: 74, correct: 40, sections: { vocab: [20, 35], gram: [12, 23], read: [8, 16] }, wrong: [`w-${id}`], ...more });
const old = (id, ts) => ({ id, ts, exam: 't04', kind: 'quick', examMode: true, total: 30, correct: 20, sections: { gram: [20, 30] }, lessons: { l1: [20, 30] }, wrong: [{ k: 'x', s: 'gram', l: 'l1', c: 'timeout' }] });
const ids = gs => gs.exams.map(a => a.id).join(' ');
const known = { known: true };
const join = (b, l, r, o = known) => mergeStats(copy(b), copy(l), copy(r), o);

it('a régi eszközt a kiadott verzió változatlan kódja játssza', () => {
  expect(createHash('sha256').update(readFileSync(FIXTURE)).digest('hex')).toBe('4f97a34826fbd7bdac75ae70bb35cef57258fadad4b4702e0f59fa873021c144');
});

describe('két eszköz új kitöltései', () => {
  const base = { exams: [old('a', 1), at('b', 2)] };
  it('mindkettő megmarad, és a két irány ugyanazt a listát adja, időrendben', () => {
    const l = { exams: [...base.exams, at('d', 4), at('f', 6)] }, r = { exams: [...base.exams, at('c', 3), at('e', 5)] };
    expect(ids(join(base, l, r))).toBe('a b c d e f');
    expect(join(base, l, r)).toEqual(join(base, r, l));
  });
  it('ugyanaz a pillanat két eszközön: két kitöltés marad, mindkét oldalon azonos sorrendben', () => {
    const l = { exams: [...base.exams, at('x', 9)] }, r = { exams: [...base.exams, at('y', 9)] };
    expect(join(base, l, r).exams).toHaveLength(4);
    expect(join(base, l, r)).toEqual(join(base, r, l));
  });
  it('a kitöltés egészben marad: a hibalista és a részek nem keverednek össze', () => {
    const mine = at('m', 5, { wrong: ['n3-kr-001'], late: ['n3-gt-001-5'] }), other = at('o', 5, { wrong: ['n3-kr-002'], heard: true });
    const out = join(base, { exams: [...base.exams, mine] }, { exams: [...base.exams, other] }).exams;
    expect(out).toContainEqual(mine);
    expect(out).toContainEqual(other);
  });
  it('közös alap nélkül (első szinkron, vendég és fiók) is minden kitöltés megmarad, és ami mindkettőben megvan, egyszer', () => {
    const l = { exams: [at('b', 2), at('d', 4)] }, r = { exams: [at('a', 1), at('b', 2)] };
    for (const o of [{}, { disjoint: true }, { disjoint: true, keepLocal: true }, { trusted: false }, { known: true, trusted: false }]) expect(ids(join(undefined, l, r, o))).toBe('a b d');
  });
  it('ha csak az egyik oldalon van lista, az marad', () => {
    const one = { exams: [at('a', 1)] };
    for (const o of [{}, { disjoint: true }, { known: true, trusted: false }]) {
      expect(join({}, one, {}, o)).toEqual(one);
      expect(join({}, {}, one, o)).toEqual(one);
    }
    expect(join({}, one, {})).toEqual(one);
  });
  it('ami csak az egyik oldalról hiányzik, az nem törlés: közben mindkét eszköz változott, és egy kitöltés sem vész el', () => {
    const all = [...base.exams, at('c', 3)], b0 = { totalSessions: 5, exams: all };
    for (const o of [known, {}, { known: true, trusted: false }]) for (const less of [[at('b', 2)], []]) {
      const l = { totalSessions: 6, exams: less }, r = { totalSessions: 7, exams: all };
      expect(ids(join(b0, l, r, o))).toBe('a b c');
      expect(ids(join(b0, r, l, o))).toBe('a b c');
    }
  });
  it('ha közben csak az egyik eszköz változott, az a változat marad, mint minden más adatnál (például egy visszatöltött mentés)', () => {
    const all = { exams: [...base.exams, at('c', 3)] }, restored = { exams: [old('a', 1)] };
    expect(ids(join(all, restored, all))).toBe('a');
    expect(ids(join(all, all, restored))).toBe('a');
    expect(ids(join(all, all, restored, { known: true, trusted: false }))).toBe('a b c'); // vak felülírás egy régi verziótól
  });
  it('sérült elem vagy sérült lista a másik oldalon nem viszi el a jó kitöltéseket', () => {
    const good = { exams: [at('a', 1), at('b', 2)] };
    for (const bad of [[5, 'x', null, at('c', 3)], 'x', 5, { a: 1 }, null]) for (const o of [known, {}, { disjoint: true }, { known: true, trusted: false }]) {
      for (const [l, r] of [[good, { exams: bad }], [{ exams: bad }, good]]) {
        expect(ids(join({ exams: [at('a', 1)] }, l, r, o)), `${JSON.stringify(bad)?.slice(0, 20)} ${JSON.stringify(o)}`).toBe(Array.isArray(bad) ? 'a b c' : 'a b');
      }
    }
  });
});

describe('a 200-as korlát', () => {
  const list = (n, from = 1, pre = 'k') => Array.from({ length: n }, (_, i) => at(`${pre}${from + i}`, from + i));
  it('ugyanaz a szám a mentésnél és az összefésülésnél', () => { expect([MAX_EXAM_ATTEMPTS, EXAM_MAX_ATTEMPTS]).toEqual([200, 200]); });
  it('a tele lista mindkét eszközön kap egy újat: 200 marad, a két új benne van, a két legrégebbi kiesik', () => {
    const base = { exams: list(200) };
    const l = { exams: examPushAttempt(base.exams, at('uj-l', 1001)) }, r = { exams: examPushAttempt(base.exams, at('uj-r', 1002)) };
    const m = join(base, l, r);
    expect(m.exams).toHaveLength(200);
    expect(m.exams.slice(-2).map(a => a.id)).toEqual(['uj-l', 'uj-r']);
    expect(m.exams[0].id).toBe('k3');
    expect(m).toEqual(join(base, r, l));
  });
  it('két külön szerzett, tele lista (vendég és fiók): a legutóbbi 200 marad', () => {
    const m = join(undefined, { exams: list(200, 1, 'v') }, { exams: list(200, 101, 'f') }, { disjoint: true });
    expect(m.exams).toHaveLength(200);
    expect(m.exams[0].ts).toBe(151);
    expect(m.exams.at(-1).id).toBe('f300');
  });
  it('200 alatt semmi nem esik ki', () => {
    expect(join({ exams: [] }, { exams: list(100, 1, 'l') }, { exams: list(100, 1, 'r') }).exams).toHaveLength(200);
  });
});

describe('vegyes verziójú eszközök: az új és a kiadott V13.180.1', () => {
  // Két eszköz felváltva szinkronizál egy közös felhővel; az egyik a régi összefésülővel
  function world(mergers) {
    const cloud = { gs: { exams: [old('a', 1)] } };
    const devs = mergers.map(merge => ({ merge, gs: copy(cloud.gs), base: copy(cloud.gs) }));
    let writes = 0;
    const sync = d => {
      d.gs = d.merge(copy(d.base), d.gs, copy(cloud.gs), { known: true, trusted: true });
      if (stableStringify(d.gs) !== stableStringify(cloud.gs)) { cloud.gs = copy(d.gs); writes++; }
      d.base = copy(cloud.gs);
    };
    const add = (d, a) => { d.gs = { ...d.gs, exams: examPushAttempt(d.gs.exams, a) }; };
    return { cloud, devs, sync, add, writes: () => writes };
  }
  it.each([['új és régi', [mergeStats, releasedMerge]], ['régi és új', [releasedMerge, mergeStats]], ['két új', [mergeStats, mergeStats]]])('%s: 30 váltott, részben egyidejű kitöltésből egy sem vész el, és utána nincs több írás', (_, mergers) => {
    const w = world(mergers), all = ['a'];
    for (let i = 0; i < 30; i++) {
      const who = i % 3 === 0 ? [0, 1] : [i % 2]; // minden harmadik alkalommal mindkét eszköz ír, szinkron nélkül
      who.forEach(n => { const id = `k${i}-${n}`; all.push(id); w.add(w.devs[n], at(id, 10 + i * 2 + (i % 5 === 0 ? 0 : n))); });
      if (i % 4 !== 0) w.sync(w.devs[i % 2]);
      if (i % 5 === 0) w.sync(w.devs[1 - (i % 2)]);
    }
    for (let i = 0; i < 4; i++) w.devs.forEach(w.sync);
    const n = w.writes();
    for (let i = 0; i < 4; i++) w.devs.forEach(w.sync);
    expect(w.writes()).toBe(n);
    for (const gs of [w.cloud.gs, w.devs[0].gs, w.devs[1].gs]) expect(gs.exams.map(a => a.id).sort()).toEqual([...all].sort());
  });
});
