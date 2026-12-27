// A Roadmap, a Munkanapló és a Feladatok oldal: a valódi nyilvántartással, és kézzel kiszámolt kis adattal
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { ROOT, readData } from '../../tools/admin-git.mjs';
import { buildExport, MODULES } from '../../tools/admin-export.mjs';
import { filterTasks, milestones, percent, workDays, releaseState, RELEASE_STATE } from '../../admin/js/derive.js';
import { roadmap } from '../../admin/js/roadmap.js';
import { worklog } from '../../admin/js/worklog.js';
import { tasksPage } from '../../admin/js/tasks.js';

const data = readData(), EVIL = '<img src=x onerror="globalThis.betort=1">';
const snapshot = { at: '2026-12-25T10:00:00Z', live: { commit: 'abcdef1', version: '1.0.0', commits: ['abcdef1'] }, branches: [], holds: [], unlinked: [], local: { commit: 'abcdef1', unpushed: 0 }, commits: [
  { sha: 'abcdef1', date: '2026-12-22T09:00:00+01:00', message: 'Feladat: LL-002', subject: 'Olvasó fejlesztés' },
  { sha: '1234567', date: '2026-12-30T23:30:00Z', message: 'Feladat: LL-006', subject: EVIL }] };
const all = (root, sel) => [...root.querySelectorAll(sel)], keys = root => all(root, '[data-key]').map(e => e.dataset.key);
const set = (root, name, value) => { const f = root.querySelector(`[data-filter="${name}"]`); f.value = value; f.dispatchEvent(new Event(f.type === 'search' ? 'input' : 'change')); };

// Kis nyilvántartás, amelynek minden száma fejben ellenőrizhető
const task = o => ({ type: 'fejlesztes', project: 'japan', title: o.id, why: 'x', status: 'kesz', priority: 'kozepes', release: 'kiadhato', milestone: 'a', dependsOn: [], opened: '2026-01-01', closed: null, subtasks: [], commits: [], tests: [], docs: [], limits: [], ...o });
const small = {
  projects: [{ id: 'japan', name: 'Japán' }, { id: 'kozos', name: 'Közös alap' }], releases: { holds: [], releases: [] }, history: [],
  roadmap: [{ id: 'b', project: 'kozos', title: 'Második', order: 2, dependsOn: ['a'], spec: null, goal: 'cél' }, { id: 'a', project: 'japan', title: 'Első', order: 1, dependsOn: [], spec: 'docs/A.md', goal: 'cél' }, { id: 'c', project: 'japan', title: 'Üres', order: 3, dependsOn: ['a', 'b'], spec: null, goal: 'cél' }],
  tasks: [task({ id: 'LL-001' }), task({ id: 'LL-002' }), task({ id: 'LL-003', status: 'folyamatban', subtasks: [{ title: 'egyik', done: true }, { title: 'másik', done: false }] }),
    task({ id: 'LL-004', project: 'kozos', milestone: 'b', type: 'hiba', dependsOn: ['LL-001'], tests: [{ source: 'kezi', name: 'Kézi próba', date: '2026-01-03', result: '4 / 4' }] }), task({ id: 'LL-005', milestone: null, status: 'tervezett', priority: 'magas' })],
  worklog: [{ date: '2026-01-02', task: 'LL-001', summary: ['egy'] }, { date: '2026-01-02', task: 'LL-004', summary: ['kettő'] }, { date: '2026-01-01', task: 'LL-002', summary: ['három'] }],
  tests: [{ commit: 'aaaaaaa', source: 'ci', run: 1, date: '2026-01-02T10:00:00Z', result: 'bukott', vitest: [9, 1, 0] }]
};
const smallSnap = { ...snapshot, live: { commits: [] }, commits: [{ sha: 'aaaaaaa', date: '2026-01-02T09:00:00Z', message: 'Feladat: LL-004', subject: 'Javítás' }, { sha: 'bbbbbbb', date: '2026-01-04T23:30:00Z', message: 'Feladat: LL-001', subject: 'Éjjeli commit' }] };

describe('Roadmap', () => {
  it('a készültség a lezárt feladatok száma, és csak a teljesen kész mérföldkő 100%', () => {
    expect(milestones(small).map(m => [m.id, m.done, m.total, m.complete])).toEqual([['a', 2, 3, false], ['b', 1, 1, true], ['c', 0, 0, false]]);
    expect([percent(2, 3), percent(199, 200), percent(3, 3), percent(0, 0)]).toEqual([66, 99, 100, 0]);
    const heads = all(roadmap(small), '.milestone-head').map(e => e.querySelector('.num').textContent);
    expect(heads).toEqual(['2 / 3 feladat, 66%', '1 / 1 feladat, 100%', 'Nincs feladatokra bontva']);
    expect(all(roadmap(small), '[data-w]').map(e => e.style.getPropertyValue('--w'))).toEqual(['66%', '100%']);
  });
  it('mutatja a függőségeket mindkét irányban, a részfeladatokat és a leírást', () => {
    const [a, b] = all(roadmap(small), '.milestone');
    expect(a.textContent).toContain('Ráépül:MásodikÜres');
    expect(b.textContent).toContain('Erre épül:Első');
    expect(a.textContent).toContain('docs/A.md');
    expect(a.textContent).toContain('LL-003, részfeladat: 1 / 2');
    expect(all(a, '.subtasks li').map(l => [l.className, l.textContent])).toEqual([['done', 'Kész: egyik'], ['open', 'Hátravan: másik']]);
    expect(b.querySelector('.line-body a').getAttribute('href')).toBe('#/feladatok/LL-001');
  });
  it('a valódi nyilvántartásban minden feladat pontosan egyszer szerepel, és mind kinyitható', () => {
    const page = roadmap(data), links = all(page, '.line-body > p:last-child a').map(a => a.getAttribute('href'));
    expect(links.sort()).toEqual(data.tasks.map(t => `#/feladatok/${t.id}`).sort());
    expect(all(page, 'details.line')).toHaveLength(data.tasks.length);
    for (const m of data.roadmap) { const own = data.tasks.filter(t => t.milestone === m.id); expect(page.querySelector(`[data-key="${m.id}"] .num`).textContent).toContain(own.length ? `${own.filter(t => t.status === 'kesz').length} / ${own.length} feladat` : 'Nincs'); }
  });
});

describe('Munkanapló', () => {
  it('a nap a munkákat, a teszteket és a commitokat is összefogja, budapesti idő szerint', () => {
    expect(workDays(small, smallSnap).map(d => [d.date, d.work.length, d.own.length, d.ci.length, d.commits.length])).toEqual([['2026-01-05', 0, 0, 0, 1], ['2026-01-03', 0, 1, 0, 0], ['2026-01-02', 2, 0, 1, 1], ['2026-01-01', 1, 0, 0, 0]]);
    const day = worklog(small, smallSnap).querySelector('[data-key="2026-01-02"]');
    expect(day.querySelector('summary').textContent).toBe('2026. január 2., péntek2 munka, 1 teszt, 1 commit');
    expect(all(day, 'h3').map(e => e.textContent)).toEqual(['Fejlesztések', 'Javítások', 'Tesztek', 'Commitok']);
    expect(day.textContent).toContain('CI elbukott');
    expect(day.textContent).toContain('9 egységteszt, 1 sikertelen');
    expect(day.textContent).toContain('Javítás (LL-004)');
  });
  it('minden nap kinyitható, a legfrissebb nyitva van, és egyetlen bejegyzés sem marad ki', () => {
    const page = worklog(data, snapshot), days = all(page, 'details.day');
    expect(days.map(d => d.open)).toEqual(days.map((_, i) => i === 0));
    expect(all(page, '.works > li')).toHaveLength(data.worklog.length);
    for (const w of data.worklog) expect(page.querySelector(`[data-key="${w.date}"]`).textContent).toContain(w.summary[0]);
  });
  it('napra és projektre szűrhető, és a szűrők törölhetők', () => {
    const page = worklog(small, smallSnap);
    set(page, 'project', 'kozos'); expect(keys(page)).toEqual(['2026-01-03', '2026-01-02']);
    expect(page.textContent).not.toContain('Éjjeli commit');
    set(page, 'day', '2026-01-01'); expect(keys(page)).toEqual([]); expect(page.textContent).toContain('Nincs a szűrésnek megfelelő nap.');
    page.querySelector('[data-clear]').click(); expect(keys(page)).toHaveLength(4); expect(page.textContent).toContain('4 / 4 nap');
  });
  it('GitHub-adat nélkül megmondja, hogy a commitok hiányoznak', () => { expect(worklog(data, null).textContent).toContain('A commitokhoz GitHub-adat kell'); });
});

describe('Feladatok', () => {
  it('minden feladat szerepel, státusszal, prioritással, részfeladatokkal és a számolt kiadási állapottal', () => {
    const page = tasksPage(data, snapshot), cards = new Map(all(page, 'details.task').map(c => [c.dataset.key, c]));
    expect(cards.size).toBe(data.tasks.length);
    for (const t of data.tasks) {
      const text = cards.get(t.id).textContent;
      expect(cards.get(t.id).querySelector('.badges').textContent, t.id).toContain(RELEASE_STATE[releaseState(t, { releases: data.releases.releases, snapshot })]);
      expect(text, t.id).toMatch(/(magas|közepes|alacsony) prioritás/);
      for (const s of [...t.subtasks.map(x => x.title), ...t.limits, ...t.docs]) expect(text, t.id).toContain(s);
    }
  });
  it('minden szűrő magában és együtt is szűr, a darabszám követi', () => {
    const page = tasksPage(data, snapshot), counts = [['project', 'project', 'spanyol'], ['type', 'type', 'hiba'], ['status', 'status', 'tervezett'], ['priority', 'priority', 'magas']];
    for (const [name, key, value] of counts) {
      const own = data.tasks.filter(t => t[key] === value);
      set(page, name, value); expect(keys(page).sort(), name).toEqual(own.map(t => t.id).sort());
      expect(page.querySelector('[aria-live]').textContent).toBe(`${own.length} / ${data.tasks.length} feladat`);
      set(page, name, '');
    }
    set(page, 'release', 'kizart'); expect(keys(page).sort()).toEqual(data.tasks.filter(t => t.release === 'kizart').map(t => t.id).sort());
    set(page, 'status', 'blokkolt'); expect(keys(page)).toEqual([]); expect(page.textContent).toContain('Nincs a szűrésnek megfelelő feladat.');
    page.querySelector('[data-clear]').click(); expect(keys(page)).toHaveLength(data.tasks.length);
  });
  it('a keresés ékezet nélkül, több szóra, azonosítóra és commitra is talál', () => {
    const page = tasksPage(data, snapshot);
    for (const [query, id] of [['HB-02', 'HB-02'], ['osszevonasa vendeg', 'LL-046'], ['abcdef1', 'LL-002']]) { set(page, 'query', query); expect(keys(page), query).toContain(id); expect(keys(page).length, query).toBeLessThan(6); }
    set(page, 'query', 'nincsilyenszó'); expect(keys(page)).toEqual([]);
  });
  it('elöl az áll, ami elakadt vagy folyamatban van, azon belül a fontosabb', () => {
    const list = [task({ id: 'LL-001' }), task({ id: 'LL-002', status: 'tervezett' }), task({ id: 'LL-003', status: 'tervezett', priority: 'magas' }), task({ id: 'LL-004', status: 'folyamatban' }), task({ id: 'LL-005', status: 'blokkolt' })];
    expect(filterTasks(list).map(t => t.id)).toEqual(['LL-005', 'LL-004', 'LL-003', 'LL-002', 'LL-001']);
  });
  it('GitHub-adat nélkül kimondja, hogy az éles állapot nem látszik', () => { expect(tasksPage(data, null).textContent).toContain('az éles állapot nem látszik'); });
});

describe('mindhárom oldal', () => {
  it('az idegen szöveg szövegként jelenik meg, és a nyilvántartás nem változik', () => {
    const altered = structuredClone(data); altered.tasks[0].title = EVIL; const before = JSON.stringify(altered);
    for (const render of [roadmap, worklog, tasksPage]) { const page = render(altered, snapshot); expect(page.querySelector('img, script')).toBeNull(); expect(page.textContent).toContain(EVIL); }
    expect(JSON.stringify(altered)).toBe(before);
  });
  it('az egybefűzött kódban egyetlen név sem szerepel két modulban: a függvényeknél a későbbi csendben felülírná a korábbit', () => {
    const names = MODULES.flatMap(m => [...readFileSync(`${ROOT}admin/js/${m}.js`, 'utf8').matchAll(/^(?:export )?(?:async )?(?:const|let|function) (\w+)/gm)].map(x => x[1]));
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });
  it('a telefonos pillanatkép elindul, minden oldala kirajzolódik, és a feladat közvetlenül megnyílik', async () => {
    expect([...MODULES, 'theme'].sort()).toEqual(readdirSync(ROOT + 'admin/js').map(f => f.replace('.js', '')).sort());
    const html = buildExport(data, snapshot), doc = new DOMParser().parseFromString(html, 'text/html'), code = /<script>(\(\(\) => \{[\s\S]*?\}\)\(\);)<\/script>/.exec(html)[1];
    doc.querySelectorAll('script:not([type="application/json"])').forEach(s => s.remove());
    document.body.innerHTML = doc.body.innerHTML; globalThis.scrollTo = () => {}; location.hash = '';
    new Function(code)();
    const main = document.getElementById('tartalom'), title = async (hash, text) => { location.hash = hash; await expect.poll(() => main.querySelector('h1')?.textContent).toBe(text); };
    await title('#/attekintes', 'Áttekintés'); await title('#/roadmap', 'Roadmap'); await title('#/naplo', 'Munkanapló'); await title('#/feladatok/LL-006', 'Feladatok');
    expect(main.querySelector('[data-key="LL-006"]').open).toBe(true);
    expect(all(main, 'details.task[open]')).toHaveLength(1);
    expect(document.querySelector('#menu [aria-current]').textContent).toBe('Feladatok');
    await title('#/statisztikak', 'Statisztikák'); expect(all(main, 'svg.plot-svg').length).toBeGreaterThan(2); await title('#/technika', 'Technika');
    await title('#/feladatok/%3Cimg%3E', 'Feladatok'); await title('#/kiadasok', 'Kiadások'); await title('#/nincs-ilyen', 'Áttekintés');
  });
});
