// A központ kiadott számításai (V13.180), kitalált adaton, amelynek minden száma fejben ellenőrizhető. A nyilvántartást és a
// kiadási őrt használó bővebb tesztek a fejlesztői ágon vannak, mert azok az eszközök nincsenek a kiadásban.
import { describe, expect, it } from 'vitest';
import { contents, fingerprint, releaseState, workDays } from '../admin/js/derive.js';
import { fullGreen, gateOf, protectionOf, releaseBoard, releaseSteps } from '../admin/js/gate.js';
import { axisTicks, columnChart, lineChart } from '../admin/js/charts.js';
import * as S from '../admin/js/stats.js';
import { releasesPage } from '../admin/js/releases.js';
import { statistics } from '../admin/js/statistics.js';
import { tech } from '../admin/js/tech.js';
import { olderSample, sampleData, sampleSnapshot } from './fakes/dev-pack.js';

const all = (root, sel) => [...root.querySelectorAll(sel)], states = steps => Object.fromEntries(steps.map(s => [s.id, s.state]));
const green = { source: 'ci', result: 'sikeres', vitest: [9, 0, 0], browser: [5, 0, 0], offline: [4, 0, 0], security: [3, 0, 0], rules: [2, 0, 0], commit: 'ccccccc', branch: 'release/v2', date: '2026-01-02T10:00:00Z' };
const release = { id: 'V2.0', branch: 'release/v2', base: 'aaaaaaa', candidate: 'ccccccc', ported: {}, started: null, guard: { ok: true, candidate: 'ccccccc', commits: 2, problems: [], tasks: ['T-1'] }, approval: { date: '2026-01-02', commit: 'ccccccc', scope: 'próba' } };
const steps = (r = {}, c = {}) => releaseSteps({ ...release, ...r }, { tests: [green], live: { commit: 'aaaaaaa', commits: ['aaaaaaa'] }, tip: 'ccccccc', ...c });

describe('a kiadás feltételei', () => {
  it('csak akkor nyitott, ha mind az öt teljesül; bármelyik hiánya egyedül is megállítja', () => {
    expect(gateOf(steps())).toMatchObject({ ready: true, state: 'nyitva', open: [] });
    const cases = { jelolt: [{}, { tip: 'ddddddd' }], alap: [{ base: 'bbbbbbb' }], or: [{ guard: null }], ci: [{}, { tests: [] }], jovahagyas: [{ approval: null }] };
    for (const [id, args] of Object.entries(cases)) { const g = gateOf(steps(...args)); expect(g.open.map(x => x.id)).toEqual([id]); expect(g.ready).toBe(false); }
  });
  it('az őr eredménye és a jóváhagyás csak pontosan a jelölt commitjára számít', () => {
    expect(states(steps({ guard: { ...release.guard, candidate: 'bbbbbbb' } })).or).toBe('hianyzik');
    expect(states(steps({ approval: { ...release.approval, commit: 'bbbbbbb' } })).jovahagyas).toBe('hiba');
    const task = { id: 'T-1', status: 'kesz', release: 'kiadhato', commits: ['bbbbbbb'] }, state = r => releaseState(task, { releases: [{ ...release, ...r }] });
    expect([state({}), state({ candidate: 'ddddddd' }), state({ approval: null })]).toEqual(['jovahagyva', 'kiadasra-var', 'kiadasra-var']);
  });
  it('a CI csak mind az öt tesztcsoporttal számít teljesnek', () => {
    expect(fullGreen(green)).toBe(true);
    for (const bad of [{ rules: undefined }, { browser: [0, 0, 0] }, { offline: [4, 1, 0] }, { result: 'bukott' }]) expect(fullGreen({ ...green, ...bad })).toBe(false);
  });
  it('GitHub-adat nélkül nem állít valótlant az éles állapotról és a védelemről', () => {
    expect(states(steps({}, { live: null, tip: undefined }))).toMatchObject({ alap: 'ismeretlen', eles: 'ismeretlen' });
    expect(protectionOf(null, ['a'])).toBeNull();
    expect(protectionOf({ rules: ['deletion', 'non_fast_forward'], checks: ['a'] }, ['a'])).toMatchObject({ on: true });
    expect(protectionOf({ rules: ['deletion'], checks: ['a'] }, ['a'])).toMatchObject({ on: false, any: true });
  });
  it('minden feladat legfeljebb egy oszlopban áll, és egy sem vész el', () => {
    const data = sampleData(), board = releaseBoard(data, sampleSnapshot()), ids = board.columns.flatMap(c => c.tasks.map(x => x.task.id));
    expect(new Set(ids).size).toBe(ids.length); expect(ids.length + board.rest).toBe(data.tasks.length);
  });
  it('a megállított jelölt oldalán látszik a tétel és a nem rá szóló jóváhagyás', () => {
    const text = releasesPage(sampleData(), sampleSnapshot()).textContent;
    for (const part of ['Következő kiadás: V0.2', 'Nem mehet ki', 'minta/a.txt', 'Nem a jelöltre szól', '3 módosított fájl']) expect(text).toContain(part);
  });
});

describe('statisztikák', () => {
  const task = o => ({ type: 'fejlesztes', project: 'a', status: 'kesz', opened: '2026-01-01', closed: null, commits: [], tests: [], ...o });
  it('negyvenöt napig naponta, fölötte hetente számol, és az összeg pontosan az időszaké', () => {
    const counts = new Map([['2026-01-01', 1], ['2026-01-04', 2], ['2026-01-05', 4], ['2026-02-20', 8], ['2026-02-21', 99]]);
    expect(S.bins(counts, { from: '2026-01-01', to: '2026-01-05' })).toMatchObject({ daily: true, total: 7 });
    expect(S.bins(counts, { from: '2026-01-01', to: '2026-02-20' })).toMatchObject({ daily: false, total: 15 });
  });
  it('a lezárások, az átfutás és a tesztek száma; ami nincs mérve, az nem nulla', () => {
    expect([...S.closedTasks({ tasks: [task({ closed: '2026-01-03' }), task({ closed: '2026-01-03' }), task({})], worklog: [] }).counts]).toEqual([['2026-01-03', 2]]);
    const lead = S.leadTimes({ history: [{ version: '1', first: '2026-01-01T10:00:00Z', deployed: '2026-01-01T10:10:00Z' }, { version: '2', deployed: null }], releases: { releases: [] } });
    expect(lead.map(r => r.minutes)).toEqual([10, null]); expect(S.leadSummary(lead)).toMatchObject({ measured: 1, missing: 1, median: 10 });
    expect([null, 0.4, 59.6, 90, 3060].map(S.durationText)).toEqual(['nincs adat', '1 percnél kevesebb', '1 óra', '1 óra 30 perc', '2 nap 3 óra']);
    expect(S.runTotals(sampleData().tests)).toMatchObject({ runs: 5, passed: 3, failed: 1, stopped: 1, failedTests: 2, skippedTests: 1 });
  });
  it('minden ábrának van forrása és táblázata, és a tengely nulláról indul', () => {
    const page = statistics(sampleData(), sampleSnapshot());
    expect(all(page, '.figure h2').map(e => e.textContent)).toEqual(['Aktivitás', 'Lezárt feladatok', 'Tesztek', 'Átfutás', 'Feladatok állapota', 'Mérföldkövek', 'Hibák']);
    for (const f of all(page, '.figure')) { expect(f.querySelector('.source').textContent).toMatch(/^Forrás: /); if (f.querySelector('.plot, .bars, .milestones')) expect(all(f, '.fold tbody tr').length).toBeGreaterThan(0); }
    for (const n of [1, 3, 11, 91, 2241]) { const t = axisTicks(n); expect(t[0]).toBe(0); expect(t.at(-1)).toBeGreaterThanOrEqual(n); }
  });
  it('az ábrák billentyűzettel is végigjárhatók, és a vonal két mérés között nem mutat emelkedést', () => {
    const box = columnChart('Próba', [{ from: '2026-01-01', to: '2026-01-01', n: 2 }, { from: '2026-01-02', to: '2026-01-02', n: 5 }], 'commit'), svg = box.querySelector('svg'), tip = box.querySelector('.tip');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); expect(tip.textContent).toBe('5 commitjan. 2.');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); expect(tip.hidden).toBe(true);
    expect(lineChart('Próba', [{ date: '2026-01-01', value: 10 }, { date: '2026-01-05', value: 20 }], { from: '2026-01-01', to: '2026-01-05', max: 20, unit: 'teszt' }).querySelector('.line').getAttribute('d')).toMatch(/^M[\d.]+ [\d.]+H[\d.]+V[\d.]+$/);
  });
});

describe('napló és azonosító', () => {
  it('az engedély, a jóváhagyás és az élesítés maguktól a napjukra kerülnek; régebbi adatfájlnál az engedély hiánya nem hiba', () => {
    const kinds = (data, snap) => workDays(data, snap).flatMap(d => d.events.map(e => e.kind)), count = (list, k) => list.filter(x => x === k).length, now = kinds(sampleData(), sampleSnapshot());
    expect([count(now, 'engedely'), count(now, 'jovahagyas'), count(now, 'eles')]).toEqual([12, 2, 1]);
    const old = olderSample(); expect(count(kinds(old.data, old.snapshot), 'engedely')).toBe(0);
  });
  it('a feltöltött másolat azonosítója csak betűre azonos adatnál egyezik, és a Technika oldalon ez áll', () => {
    const data = sampleData(), own = fingerprint(data), other = sampleData(); other.worklog[0].summary[0] += '.';
    expect(own).toMatch(/^([0-9A-F]{4}-){3}[0-9A-F]{4}$/); expect(fingerprint(JSON.parse(JSON.stringify(data)))).toBe(own); expect(fingerprint(other)).not.toBe(own);
    const text = tech(data, sampleSnapshot()).textContent; expect(text).toContain(own); expect(text).toContain(contents(data));
  });
});
