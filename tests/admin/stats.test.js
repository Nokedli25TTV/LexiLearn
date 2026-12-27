// A Statisztikák és a Technika oldal: a számítások kézzel ellenőrizhető adaton és a valódi nyilvántartással, a letöltő hálózat nélkül
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readData } from '../../tools/admin-git.mjs';
import { branchList, readSnapshot, storageKinds, sync } from '../../tools/admin-sync.mjs';
import { dayOf } from '../../admin/js/derive.js';
import * as S from '../../admin/js/stats.js';
import { axisTicks, columnChart, lineChart } from '../../admin/js/charts.js';
import { statistics } from '../../admin/js/statistics.js';
import { tech } from '../../admin/js/tech.js';

const data = readData(), EVIL = '<img src=x onerror="globalThis.betort=1">';
const all = (root, sel) => [...root.querySelectorAll(sel)], squash = t => t.replace(/\s+/g, ' ').trim();
const set = (root, name, value) => { const f = root.querySelector(`[data-filter="${name}"]`); f.value = value; f.dispatchEvent(new Event('change')); };
const figure = (root, title) => all(root, '.figure').find(f => f.querySelector('h2').textContent === title);
const rows = el => all(el, '.fold tbody tr').map(r => all(r, 'th, td').map(c => squash(c.textContent)));

const task = o => ({ type: 'fejlesztes', project: 'japan', title: o.id, why: 'x', status: 'kesz', priority: 'kozepes', release: 'kiadhato', milestone: null, dependsOn: [], opened: '2026-01-01', closed: null, subtasks: [], commits: [], tests: [], docs: [], limits: [], ...o });
const run = (commit, date, branch, result, vitest) => ({ commit, source: 'ci', run: Date.parse(date), date, branch, result, ...(vitest ? { vitest } : {}) });
const full = { browser: [5, 0, 0], offline: [4, 0, 0], security: [3, 0, 0], rules: [2, 0, 0] };
const small = {
  settings: { liveBranch: 'main', devBranch: 'claude/dev' }, projects: [{ id: 'japan', name: 'Japán', releasable: true }, { id: 'spanyol', name: 'Spanyol', releasable: false }],
  roadmap: [{ id: 'a', project: 'japan', title: 'Első', order: 1, dependsOn: [], spec: null, goal: 'cél' }],
  releases: { holds: [], releases: [{ id: 'V2.0', approval: { scope: 'Második nagy kiadás' }, ported: { ddddddd: 'bbbbbbb' } }] },
  activity: [{ date: '2025-10-01', commits: 4 }, { date: '2026-01-02', commits: 2 }],
  history: [{ version: '1.0', title: 'első', commits: 2, first: '2025-10-01T10:00:00Z', date: '2025-10-01T10:05:00Z', deployed: '2025-10-01T10:10:00Z' }, { version: '1.1', title: 'második', commits: 1, first: '2025-10-02T10:00:00Z', date: '2025-10-02T10:00:00Z', deployed: null }, { version: '1.2', title: 'harmadik', commits: 1, first: '2026-01-02T10:00:00Z', date: '2026-01-02T10:00:00Z', deployed: '2026-01-02T10:40:00Z' }],
  tasks: [task({ id: 'LL-001', milestone: 'a', closed: '2026-01-03', commits: ['aaaaaaa'] }), task({ id: 'LL-002', project: 'spanyol', release: 'kizart', closed: '2026-01-05', commits: ['bbbbbbb'], tests: [{ source: 'ci', commit: 'ccccccc' }] }), task({ id: 'HB-01', type: 'hiba', opened: '2026-01-02', closed: '2026-01-05' }), task({ id: 'HB-02', type: 'hiba', status: 'blokkolt', opened: '2026-01-04', blocker: 'ok' })],
  worklog: [{ date: '2026-01-06', task: 'LL-001', summary: ['x'] }],
  tests: [run('aaaaaaa', '2026-01-03T09:00:00Z', 'claude/dev', 'sikeres', [10, 0, 0]), run('aaaaaaa', '2026-01-03T12:00:00Z', 'claude/dev', 'bukott', [11, 1, 2]), run('bbbbbbb', '2026-01-04T23:30:00Z', 'claude/dev', 'megszakitva'), { ...run('ccccccc', '2026-01-05T09:00:00Z', 'claude/dev', 'sikeres', [12, 0, 0]), ...full }, { ...run('ddddddd', '2026-01-05T10:00:00Z', 'main', 'sikeres', [8, 0, 0]), ...full }, run('ddddddd', '2026-01-05T08:00:00Z', 'release/v2', 'sikeres', [8, 0, 0])]
};
const commit = (sha, date, tasks, more = {}) => ({ sha, date, subject: sha, message: `Feladat: ${tasks}`, docsOnly: false, ...more });
const snap = {
  at: '2026-01-07T10:00:00Z', live: { commit: 'ddddddd', version: '2.0.0', commits: ['ddddddd'] }, local: { unpushed: 0 }, unlinked: [], holds: [],
  branches: [{ label: 'Éles', name: 'main', commit: 'ddddddd', date: '2026-01-05T07:00:00Z', version: '2.0.0', ci: { result: 'sikeres', commit: 'ddddddd' } }, { label: 'Fejlesztői', name: 'claude/dev', commit: 'ccccccc', date: '2026-01-05T08:00:00Z', version: '1.2.0', ci: { result: 'sikeres', commit: 'ccccccc' } }],
  commits: [commit('aaaaaaa', '2026-01-02T23:30:00Z', 'LL-001'), commit('bbbbbbb', '2026-01-04T09:00:00Z', 'LL-002', { storage: ['mentésfájl'], subject: EVIL }), commit('ccccccc', '2026-01-05T08:00:00Z', 'LL-002')],
  releaseCommits: [commit('eeeeeee', '2026-01-05T07:00:00Z', 'LL-001')], shipped: [{ version: '2.0', commits: 2, first: '2026-01-04T09:00:00.000Z', deployed: '2026-01-06T12:00:00Z' }],
  refs: { base: 'ddddddd', list: [{ name: 'claude/dev', commit: 'ccccccc', date: '2026-01-05T08:00:00Z', ahead: 3, behind: 2 }, { name: 'release/v2', commit: 'ddddddd', date: '2026-01-05T07:00:00Z', ahead: 0, behind: 0 }, { name: 'regi/a', commit: '1111111', date: '2025-11-01T07:00:00Z', ahead: 0, behind: 9 }] }
};

describe('napok és oszlopok', () => {
  it('negyvenöt napig naponta, fölötte hetente számol, hétfőtől vasárnapig, és az összeg pontosan az időszaké', () => {
    const counts = new Map([['2026-01-01', 1], ['2026-01-04', 2], ['2026-01-05', 4], ['2026-02-20', 8], ['2026-02-21', 99]]);
    expect(S.bins(counts, { from: '2026-01-01', to: '2026-01-05' })).toEqual({ daily: true, total: 7, list: ['01', '02', '03', '04', '05'].map((d, i) => ({ from: `2026-01-${d}`, to: `2026-01-${d}`, n: [1, 0, 0, 2, 4][i] })) });
    const weekly = S.bins(counts, { from: '2026-01-01', to: '2026-02-20' });
    expect(weekly).toMatchObject({ daily: false, total: 15 });
    expect(weekly.list.slice(0, 2)).toEqual([{ from: '2026-01-01', to: '2026-01-04', n: 3 }, { from: '2026-01-05', to: '2026-01-11', n: 4 }]);
    expect(weekly.list.at(-1)).toEqual({ from: '2026-02-16', to: '2026-02-20', n: 8 });
  });
  it('az időszak nem nyúlik a mérés kezdete elé', () => {
    expect(S.periodOf('30', '2026-01-01', '2026-03-31')).toEqual({ from: '2026-03-02', to: '2026-03-31' });
    expect(S.periodOf('30', '2026-03-20', '2026-03-31').from).toBe('2026-03-20');
    expect(S.periodOf('', '2026-01-01', '2026-03-31').from).toBe('2026-01-01');
  });
});

describe('számítások kézzel ellenőrizhető adaton', () => {
  it('aktivitás: a régi napi számok, a fejlesztői és a kiadási commitok együtt, budapesti nap szerint; projektre csak a feladathoz kötöttek', () => {
    const a = S.commitActivity(small, snap);
    expect([...a.counts].sort()).toEqual([['2025-10-01', 4], ['2026-01-02', 2], ['2026-01-03', 1], ['2026-01-04', 1], ['2026-01-05', 2]]);
    expect([a.first, a.last]).toEqual(['2025-10-01', '2026-01-07']);
    const es = S.commitActivity(small, snap, 'spanyol');
    expect([[...es.counts], es.first]).toEqual([[['2026-01-04', 1], ['2026-01-05', 1]], '2026-01-03']);
    expect(S.commitActivity(small, null)).toMatchObject({ first: '2025-10-01', last: '2026-01-02' });
    expect(S.commitActivity(small, null, 'japan')).toMatchObject({ first: null, last: null });
  });
  it('lezárt feladatok, állapotok, hibák', () => {
    expect(S.closedTasks(small)).toEqual({ counts: new Map([['2026-01-03', 1], ['2026-01-05', 2]]), first: '2026-01-03', last: '2026-01-06' });
    expect(S.statusTable(small).rows.map(r => [r.id, r.total, r.counts])).toEqual([['japan', 3, [['kesz', 2], ['blokkolt', 1]]], ['spanyol', 1, [['kesz', 1]]]]);
    expect(S.statusTable(small).max).toBe(2);
    expect(S.bugList(small.tasks).map(b => [b.task.id, b.open, b.days])).toEqual([['HB-02', true, null], ['HB-01', false, 3]]);
  });
  it('a nyitott hibák vonala csak nyolc hibajegy fölött készül el', () => {
    const many = n => Array.from({ length: n }, (_, i) => task({ id: `HB-0${i + 1}`, type: 'hiba', opened: '2026-01-01', status: i ? 'kesz' : 'tervezett', closed: i ? '2026-01-02' : null }));
    expect(S.bugTrend(many(8), '2026-01-03')).toBeNull();
    expect(S.bugTrend(many(9), '2026-01-03')).toEqual([{ date: '2026-01-01', value: 9 }, { date: '2026-01-02', value: 1 }, { date: '2026-01-03', value: 1 }]);
  });
  it('átfutás: az első committól az élesítésig, élesítési adat nélkül nincs szám', () => {
    const list = S.leadTimes(small, snap);
    expect(list.map(r => [r.version, r.title, r.minutes])).toEqual([['1.0', 'első', 10], ['1.1', 'második', null], ['1.2', 'harmadik', 40], ['2.0', 'Második nagy kiadás', 3060]]);
    expect(S.leadSummary(list)).toEqual({ bands: [['15 perc alatt', 1], ['15–60 perc', 1], ['1–6 óra', 0], ['6–24 óra', 0], ['1 napnál több', 1]].map(([label, n]) => ({ label, n })), measured: 3, missing: 1, median: 40 });
    expect(S.leadSummary([]).median).toBeNull();
    expect([null, 0.4, 10, 59.6, 90, 1440, 3060].map(S.durationText)).toEqual(['nincs adat', '1 percnél kevesebb', '10 perc', '1 óra', '1 óra 30 perc', '1 nap', '2 nap 3 óra']);
  });
  it('tesztek: a nap utolsó futása számít, a kiadási ág egyik oldalhoz sem tartozik, a megszakított futásnak nincs száma', () => {
    expect(S.testTrend(small, 'fejlesztes').map(t => [t.date, t.value, t.failed, t.skipped])).toEqual([['2026-01-03', 11, 1, 2], ['2026-01-05', 12, 0, 0]]);
    expect(S.testTrend(small, 'eles').map(t => [t.date, t.value])).toEqual([['2026-01-05', 8]]);
    expect(S.runTotals(small.tests)).toEqual({ runs: 6, passed: 4, failed: 1, stopped: 1, failedTests: 1, skippedTests: 2 });
    expect([S.lastFullRun(small, 'fejlesztes').commit, S.lastFullRun(small, 'eles').commit, S.lastFullRun({ ...small, tests: [] }, 'eles')]).toEqual(['ccccccc', 'ddddddd', null]);
  });
  it('CI feladatonként: a saját commit futásai és a hivatkozott futás', () => {
    expect(S.ciByTask(small, snap).map(r => [r.task.id, r.runs.length, r.passed, r.failed, r.stopped])).toEqual([['LL-002', 2, 1, 0, 1], ['LL-001', 2, 1, 1, 0]]);
  });
  it('adattárolás: a fájlokból ismeri fel, és az átvezetett commitot is élesnek mutatja', () => {
    expect(storageKinds(['js/core/storage.js', 'firestore.rules', 'js/core/backup.js'])).toEqual(['helyi mentés', 'mentésfájl', 'Firestore-szabály']);
    expect(storageKinds(['tests/storage.test.js', 'js/core/state.js', 'docs/firestore.rules'])).toEqual([]);
    expect(S.storageChanges(small, snap)).toMatchObject([{ sha: 'bbbbbbb', live: true, kinds: ['mentésfájl'] }]);
    expect(S.storageChanges(small, { ...snap, live: { commits: [] } })[0].live).toBe(false);
  });
});

describe('a valódi nyilvántartás', () => {
  it('a számok a nyers adatból újraszámolva is egyeznek', () => {
    const total = m => [...m.values()].reduce((a, b) => a + b, 0), done = data.tasks.filter(t => t.status === 'kesz').length;
    expect(total(S.closedTasks(data).counts)).toBe(done);
    expect(data.activity.reduce((n, a) => n + a.commits, 0)).toBe(271); // a 162edd9-ig tartó előzmény commitjai
    expect(S.leadTimes(data).filter(r => r.minutes !== null)).toHaveLength(141);
    expect(Math.min(...S.leadTimes(data).map(r => r.minutes ?? 0))).toBeGreaterThanOrEqual(0);
    expect(S.statusTable(data).rows.reduce((n, r) => n + r.total, 0)).toBe(data.tasks.length);
    const t = S.runTotals(data.tests); expect(t.passed + t.failed + t.stopped).toBe(data.tests.length);
  });
  it('az oldal tesztszáma szó szerint a CI-ből átvett szám', () => {
    const newest = data.tests.filter(t => t.vitest && !/^(main$|release\/)/.test(t.branch)).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    expect(figure(statistics(data, null), 'Tesztek').querySelector('.figure-value strong').textContent).toBe(String(newest.vitest[0]));
    const suites = tech(data, null).textContent; for (const n of S.SUITE_KEYS.map(k => S.lastFullRun(data, 'eles')[k][0])) expect(suites).toContain(String(n));
  });
});

describe('ábrák', () => {
  const press = (svg, key) => svg.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  it('a tengely nulláról indul, kerek egész osztással, és a legnagyobb érték fölé ér', () => {
    expect([1, 3, 11, 91, 2241].map(axisTicks)).toEqual([[0, 1], [0, 1, 2, 3], [0, 5, 10, 15], [0, 25, 50, 75, 100], [0, 1000, 2000, 3000]]);
    for (let n = 0; n < 3000; n += 7) { const t = axisTicks(n); expect(t.at(-1)).toBeGreaterThanOrEqual(n); expect(t.length).toBeLessThan(7); expect(t.every(Number.isInteger)).toBe(true); }
  });
  it('a nullás nap nem kap oszlopot, csak a csúcs kap számot, és a buborék billentyűzettel is végigjárható', () => {
    const box = columnChart('Próba', [{ from: '2026-01-01', to: '2026-01-01', n: 2 }, { from: '2026-01-02', to: '2026-01-02', n: 0 }, { from: '2026-01-03', to: '2026-01-04', n: 5 }], 'commit'), svg = box.querySelector('svg'), tip = box.querySelector('.tip');
    expect([all(box, '.bar').length, all(box, '.value').map(v => v.textContent)]).toEqual([2, ['5']]);
    expect(svg.getAttribute('tabindex')).toBe('0'); expect(tip.hidden).toBe(true);
    press(svg, 'ArrowLeft'); expect(tip.textContent).toBe('5 commitjan. 3. és jan. 4. között'); expect(all(box, '.bar.on')).toHaveLength(1);
    press(svg, 'ArrowLeft'); expect(tip.textContent).toBe('0 commitjan. 2.');
    press(svg, 'Home'); expect(tip.textContent).toContain('2 commit');
    press(svg, 'Escape'); expect(tip.hidden).toBe(true); expect(all(box, '.on')).toHaveLength(0);
  });
  it('a vonal lépcsős: két mérés között nem mutat emelkedést', () => {
    const box = lineChart('Próba', [{ date: '2026-01-01', value: 10 }, { date: '2026-01-05', value: 20 }], { from: '2026-01-01', to: '2026-01-05', max: 20, unit: 'teszt' });
    expect(box.querySelector('.line').getAttribute('d')).toMatch(/^M[\d.]+ [\d.]+H[\d.]+V[\d.]+$/);
    expect(all(box, '.dot.end')).toHaveLength(1);
  });
});

describe('Statisztikák oldal', () => {
  it('minden ábrának van táblázata, forrása és ideje, és a táblázat összege a kiemelt szám', () => {
    const page = statistics(small, snap);
    expect(all(page, '.figure h2').map(e => e.textContent)).toEqual(['Aktivitás', 'Lezárt feladatok', 'Tesztek', 'Átfutás', 'Feladatok állapota', 'Mérföldkövek', 'Hibák']);
    for (const f of all(page, '.figure')) { expect(f.querySelector('.source').textContent).toMatch(/^Forrás: .+\d{4}-\d{2}-\d{2}/); if (f.querySelector('.plot, .bars, .milestones')) expect(rows(f).length, f.querySelector('h2').textContent).toBeGreaterThan(0); }
    for (const [title, n] of [['Aktivitás', 10], ['Lezárt feladatok', 3]]) { const f = figure(page, title); expect(f.querySelector('strong').textContent).toBe(String(n)); expect(rows(f).reduce((s, r) => s + Number(r[1]), 0)).toBe(n); }
    expect(figure(page, 'Aktivitás').textContent).toContain('nem a sebességet');
    expect(rows(figure(page, 'Átfutás')).find(r => r[0] === 'V1.1')).toEqual(['V1.1', '2025-10-02 12:00', 'nincs adat', 'nincs adat']);
  });
  it('a japán és a spanyol külön, egymás alatti ábra, közös skálával', () => {
    const f = figure(statistics(small, snap), 'Feladatok állapota');
    expect(all(f, '.facet h3').map(e => e.textContent)).toEqual(['Japán', 'Spanyol']);
    expect(all(f, '.facet').map(x => all(x, '.hbar').map(b => Number(b.dataset.w)))).toEqual([[100, 50], [50]]);
    expect(all(f, '.hbar')[1].style.getPropertyValue('--w')).toBe('50%');
  });
  it('időszakra és projektre szűr, kimondja, mire nem hat a szűrő, és törölhető', () => {
    const page = statistics(small, snap), value = title => figure(page, title).querySelector('strong').textContent;
    set(page, 'period', '30'); expect([value('Aktivitás'), value('Átfutás')]).toEqual(['6', '1 nap 1 óra']);
    expect(figure(page, 'Feladatok állapota').textContent).toContain('Az időszak erre nem hat');
    set(page, 'project', 'spanyol'); expect([value('Aktivitás'), value('Lezárt feladatok'), value('Hibák')]).toEqual(['2', '1', '0']);
    expect(all(figure(page, 'Feladatok állapota'), '.facet')).toHaveLength(1);
    expect(figure(page, 'Tesztek').textContent).toContain('A projektszűrő erre nem hat');
    page.querySelector('[data-clear]').click(); expect(value('Aktivitás')).toBe('10');
  });
});

describe('Technika oldal', () => {
  const section = (page, title) => all(page, '.panel').find(p => p.querySelector('h2').textContent === title), lines = el => all(el, 'table')[0] ? all(all(el, 'table')[0], 'tbody tr').map(r => squash(r.textContent)) : [];
  it('az ágak eltérése, a CI-juk, és hogy a régi ágakon maradt-e munka', () => {
    const page = tech(small, snap), s = section(page, 'Ágak'), list = lines(s);
    expect(list.map(l => l.split(/[a-f]{7} |ddddddd|ccccccc/)[0])).toEqual(['main', 'claude/dev', 'release/v2']);
    expect(list[1]).toContain('3 saját commit. 2 csak a main ágon van: 1 átvezetett példány, 1 a kiadáskor készült');
    expect(list[2]).toContain('Azonos a main ággal'); expect(list[2]).toContain('CI sikeres');
    expect(s.textContent).toContain('A 1 régebbi ág minden commitja a main ágon van');
    const kept = structuredClone(snap); kept.refs.list[2].ahead = 2; expect(section(tech(small, kept), 'Ágak').textContent).toContain('1 régebbi ágon van olyan commit, amely nincs a main ágon: regi/a.');
  });
  it('tesztszámok az éles és a fejlesztői ágról, futások, verziók, adattárolás', () => {
    const page = tech(small, snap);
    expect(lines(section(page, 'Tesztszámok'))).toEqual(['egységteszt812', 'böngészős55', 'offline44', 'biztonsági33', 'Firestore-szabály22']);
    expect(section(page, 'CI-futások feladatonként').textContent).toContain('1 sikeres, 1 elbukott');
    expect(lines(section(page, 'Verziók'))[0]).toBe('V2.0Második nagy kiadás22026-01-06 13:002 nap 3 óra');
    expect(lines(section(page, 'Adattárolást érintő változások'))[0]).toContain('Éles');
  });
});

describe('hiányzó, régi és idegen adat', () => {
  it('GitHub-adat nélkül is kirajzolódik mindkét oldal, és kimondja, mi hiányzik', () => {
    const page = statistics(data, null), other = tech(data, null);
    expect(page.textContent).toContain('GitHub-adat: nincs'); expect(figure(page, 'Aktivitás').textContent).toContain('Az újabb commitokhoz GitHub-adat kell');
    set(page, 'project', 'spanyol'); expect(figure(page, 'Aktivitás').textContent).toContain('Projektenkénti commitokhoz GitHub-adat kell');
    expect(other.textContent).toContain('Ehhez GitHub-adat kell');
  });
  it('a 3. fázis előtt feltöltött adatfájl is megnyílik: a hiányzó mezők helyén nincs adat áll', () => {
    const old = structuredClone(data), before = structuredClone(snap); delete old.activity; for (const h of old.history) delete h.first;
    for (const k of ['refs', 'shipped', 'releaseCommits']) delete before[k];
    expect(rows(figure(statistics(old, before), 'Átfutás'))[0].slice(1)).toEqual(['nincs adat', expect.any(String), 'nincs adat']);
    expect(statistics(old, null).textContent).toContain('Aktivitás'); expect(tech(old, before).textContent).toContain('Ehhez GitHub-adat kell');
  });
  it('az idegen szöveg szövegként jelenik meg, és az adat nem változik', () => {
    const own = JSON.stringify([small, snap]);
    for (const render of [statistics, tech]) expect(render(small, snap).querySelector('img, script')).toBeNull();
    expect(tech(small, snap).textContent).toContain(EVIL); expect(JSON.stringify([small, snap])).toBe(own);
  });
});

describe('letöltő', () => {
  let dir; beforeAll(() => { dir = mkdtempSync(join(tmpdir(), 'kozpont-')); }); afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const sha = c => c.repeat(40), at = date => ({ committer: { date } }), main = { name: 'main', commit: sha('d').slice(0, 7) };
  const answers = { 'branches?per_page=100': [{ name: 'main', commit: { sha: sha('d') } }, { name: 'uj/a', commit: { sha: sha('a') } }, { name: 'regi', commit: { sha: sha('b') } }],
    'compare/main...uj%2Fa?per_page=1': { ahead_by: 2, behind_by: 1, merge_base_commit: { commit: at('2026-01-01T00:00:00Z') } }, [`commits/${sha('a')}`]: { commit: at('2026-01-09T00:00:00Z') },
    'compare/main...regi?per_page=1': { ahead_by: 0, behind_by: 7, merge_base_commit: { commit: at('2026-01-02T00:00:00Z') } } };
  const api = calls => async path => { calls.push(path); if (!(path in answers)) throw new Error('nincs hálózat'); return answers[path]; };
  it('az ágak eltérését a fő ághoz méri, és a változatlan ágat nem kéri le újra', async () => {
    const calls = [], first = await branchList(api(calls), main);
    expect(first).toEqual({ base: 'ddddddd', list: [{ name: 'uj/a', commit: 'aaaaaaa', date: '2026-01-09T00:00:00Z', ahead: 2, behind: 1 }, { name: 'regi', commit: 'bbbbbbb', date: '2026-01-02T00:00:00Z', ahead: 0, behind: 7 }] });
    expect(calls).toHaveLength(4);
    const again = []; expect(await branchList(api(again), main, { refs: first })).toEqual(first); expect(again).toEqual(['branches?per_page=100']);
    const moved = []; await branchList(api(moved), { name: 'main', commit: 'eeeeeee' }, { refs: first }); expect(moved).toHaveLength(4); // a fő ág lépett: minden eltérés változhat
  });
  it('hálózat nélkül a legutóbbi letöltés marad meg, bájtra pontosan, a saját idejével', async () => {
    const file = join(dir, 'github.json'), { writeFileSync } = await import('node:fs'); writeFileSync(file, JSON.stringify(snap));
    await expect(sync({ data, api: async () => { throw new Error('nincs hálózat'); }, file })).rejects.toThrow('nincs hálózat');
    expect(readFileSync(file, 'utf8')).toBe(JSON.stringify(snap)); expect(readSnapshot(file).at).toBe(snap.at);
    expect(statistics(small, readSnapshot(file)).querySelector('.page-head p').textContent).toBe('GitHub-adat: 2026-01-07 11:00');
    expect(dayOf(readSnapshot(file).at)).toBe('2026-01-07'); expect(readSnapshot(join(dir, 'nincs.json'))).toBeNull();
  });
});
