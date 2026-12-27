// A kiadási folyamat számításai, a Kiadások oldal, és hogy a main védelmének minden leírása ugyanazt kéri
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { ROOT, readData } from '../../tools/admin-git.mjs';
import { evaluateGuard } from '../../tools/release-guard.mjs';
import { protectionAt } from '../../tools/admin-sync.mjs';
import { approvalValid, contents, fingerprint, guardValid, releaseEvents, releaseState, workDays } from '../../admin/js/derive.js';
import { KIND, LAYERS, fullGreen, gateOf, layersOf, protectionOf, releaseBoard, releaseSteps } from '../../admin/js/gate.js';
import { releasesPage } from '../../admin/js/releases.js';
import { worklog } from '../../admin/js/worklog.js';
import { tech } from '../../admin/js/tech.js';

const data = readData(), read = f => readFileSync(ROOT + f, 'utf8'), EVIL = '<img src=x onerror="globalThis.betort=1">';
const all = (root, sel) => [...root.querySelectorAll(sel)], states = steps => Object.fromEntries(steps.map(s => [s.id, s.state]));
const green = { source: 'ci', result: 'sikeres', vitest: [9, 0, 0], browser: [5, 0, 0], offline: [4, 0, 0], security: [3, 0, 0], rules: [2, 0, 0], commit: 'ccccccc', branch: 'release/v2', date: '2026-01-02T10:00:00Z' };
const release = { id: 'V2.0', branch: 'release/v2', allow: ['japan'], base: 'aaaaaaa', candidate: 'ccccccc', ported: {}, own: [], rollback: 'aaaaaaa', started: null,
  guard: { ok: true, candidate: 'ccccccc', at: '2026-01-02T10:00:00Z', commits: 2, problems: [], tasks: ['LL-001'] }, approval: { date: '2026-01-02', commit: 'ccccccc', scope: 'próba' } };
const live = { commit: 'aaaaaaa', version: '1.0', commits: ['aaaaaaa'] }, ctx = { tests: [green], live, tip: 'ccccccc' };
const steps = (r = {}, c = {}) => releaseSteps({ ...release, ...r }, { ...ctx, ...c });

describe('a kapu', () => {
  it('csak akkor nyitott, ha mind az öt feltétel teljesül', () => {
    expect(gateOf(steps())).toMatchObject({ ready: true, state: 'nyitva', shipped: false, open: [] });
    const cases = { jelolt: [{}, { tip: 'ddddddd' }, 'hiba'], alap: [{ base: 'bbbbbbb' }, {}, 'hiba'], or: [{ guard: null }, {}, 'hianyzik'], ci: [{}, { tests: [] }, 'hianyzik'], jovahagyas: [{ approval: null }, {}, 'hianyzik'] };
    for (const [id, [r, c, state]] of Object.entries(cases)) { const s = steps(r, c), g = gateOf(s); expect(states(s)[id], id).toBe(state); expect(g.open.map(x => x.id)).toEqual([id]); expect(g.ready, id).toBe(false); expect(g.state).toBe(state === 'hiba' ? 'hiba' : 'var'); }
  });
  it('az őr és a jóváhagyás csak pontosan erre a jelöltre számít', () => {
    expect(states(steps({ guard: { ...release.guard, candidate: 'bbbbbbb' } })).or).toBe('hianyzik');
    expect(states(steps({ guard: { ...release.guard, ok: false, problems: [1] } })).or).toBe('hiba');
    expect(states(steps({ approval: { ...release.approval, commit: 'bbbbbbb' } })).jovahagyas).toBe('hiba');
    expect(states(steps({ approval: { date: '2026-01-02', scope: 'x' } })).jovahagyas).toBe('hiba');
    expect([approvalValid({ candidate: null, approval: { commit: null } }), guardValid({ candidate: null, guard: { ok: true, candidate: null } }), approvalValid(null)]).toEqual([false, false, false]);
  });
  it('GitHub-adat nélkül nem nyit ki, és nem állít valótlant', () => {
    const s = steps({}, { live: null, tip: undefined });
    expect(states(s)).toMatchObject({ jelolt: 'kesz', alap: 'ismeretlen', eles: 'ismeretlen' });
    expect(gateOf(s).ready).toBe(false);
  });
  it('a CI csak teljes, sikeres futással számít; a megszakított futás nem írja felül a korábbit, a későbbi bukott igen', () => {
    expect(fullGreen(green)).toBe(true);
    for (const bad of [{ rules: undefined }, { browser: [0, 0, 0] }, { offline: [4, 1, 0] }, { result: 'bukott' }]) expect(fullGreen({ ...green, ...bad })).toBe(false);
    const later = result => [{ ...green, result, date: '2026-01-03T10:00:00Z' }, green];
    expect(states(steps({}, { tests: later('megszakitva') })).ci).toBe('kesz');
    expect(states(steps({}, { tests: later('bukott') })).ci).toBe('hiba');
    expect(states(steps({}, { tests: [{ ...green, commit: 'bbbbbbb' }] })).ci).toBe('hianyzik');
  });
  it('élesítés után a main saját futása is kell az utolsó lépéshez', () => {
    const up = { live: { commit: 'ccccccc', commits: ['ccccccc', 'aaaaaaa'] } };
    expect(states(steps({ started: '2026-01-03' }, up))).toMatchObject({ alap: 'kesz', eles: 'kesz', utana: 'hianyzik' });
    expect(states(steps({ started: '2026-01-03' }, { ...up, tests: [green, { ...green, branch: 'main' }] })).utana).toBe('kesz');
    expect(states(steps({ started: '2026-01-03' }, { ...up, tests: [green, { ...green, branch: 'main', result: 'bukott' }] }))).toMatchObject({ ci: 'kesz', utana: 'hiba' });
  });
  it('az őr minden tétele pontosan egy réteghez tartozik', () => {
    expect(LAYERS.flatMap(l => l[2]).sort()).toEqual(Object.keys(KIND).sort());
    expect(layersOf({ problems: [{ kind: 'tiltott-szoveg' }] }).map(l => l.problems.length)).toEqual([0, 0, 1, 0]);
  });
});

describe('az öt oszlop', () => {
  const snapshot = { live: { commit: 'f000000', version: '9', commits: data.releases.releases.map(r => r.candidate) }, commits: [], holds: [], branches: [] }, board = releaseBoard(data, snapshot);
  it('minden feladat legfeljebb egy oszlopban áll, indokkal, és egy sem vész el', () => {
    const ids = board.columns.flatMap(c => c.tasks.map(x => x.task.id));
    expect(board.columns.map(c => c.title)).toEqual(['Tesztelésre vár', 'Kiadásra vár', 'Jóváhagyva', 'Éles', 'Kizárt']);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length + board.rest).toBe(data.tasks.length);
    for (const c of board.columns) for (const x of c.tasks) expect(x.why, x.task.id).toMatch(/\S/);
  });
  it('spanyol, központi és félretett feladat csak a Kizárt oszlopban lehet', () => {
    for (const c of board.columns) for (const { task } of c.tasks) if (['spanyol', 'eszkoz'].includes(task.project) || task.release === 'kulon-dontes') expect(c.id, task.id).toBe('kizart');
    expect(board.columns.at(-1).tasks.map(x => x.task.project)).toContain('spanyol');
  });
  it('a jóváhagyott oszlophoz érvényes jóváhagyás kell; ha a jelölt változik, a feladat visszakerül a várakozók közé', () => {
    const t = { ...data.tasks.find(x => x.id === 'LL-003'), id: 'LL-001', commits: ['bbbbbbb'], release: 'kiadhato' }, one = r => ({ ...data, tasks: [t], releases: { ...data.releases, holds: [], releases: [{ ...release, ...r }] } }), s = { live, commits: [{ sha: 'bbbbbbb', message: '', date: '2026-01-01T10:00:00Z' }] };
    const where = r => releaseBoard(one(r), s).columns.find(c => c.tasks.length).id;
    expect(where({})).toBe('jovahagyva');
    expect(where({ candidate: 'ddddddd' })).toBe('kiadasra-var');
    expect(where({ approval: null })).toBe('kiadasra-var');
    expect(releaseState(t, { releases: [{ ...release, candidate: 'ddddddd' }], snapshot: s })).toBe('kiadasra-var');
  });
});

describe('a Kiadások oldal', () => {
  const snapshot = { at: '2026-01-04T10:00:00Z', live, commits: [], holds: [{ id: 'pilot-v178', files: ['pilot-v178/a.txt'] }], branches: [], shipped: [], protection: { rules: [], checks: [] }, changes: { id: 'V2.0', candidate: 'ccccccc', total: 2, files: [{ kind: 'A', file: 'js/uj.js' }, { kind: 'M', file: EVIL }] } };
  const withRelease = r => ({ ...data, tests: [green], releases: { ...data.releases, releases: [...data.releases.releases, { ...release, ...r }] } });
  const panel = (page, title) => all(page, '.panel').find(p => p.querySelector('h2').textContent.startsWith(title));
  it('előkészített jelöltnél lépésenként mutatja, mi hiányzik, és felsorolja a módosított fájlokat', () => {
    const p = panel(releasesPage(withRelease({ approval: null }), snapshot), 'Következő kiadás');
    expect(p.textContent).toContain('Még nem mehet ki');
    expect(all(p, '.steps > li').map(l => l.className)).toEqual(['kesz', 'kesz', 'kesz', 'kesz', 'hianyzik', 'hianyzik', 'hianyzik']);
    expect(all(p, '.files li').map(l => l.textContent)).toEqual(['js/uj.js új', `${EVIL} módosult`]);
    expect(panel(releasesPage(withRelease({}), snapshot), 'Következő kiadás').textContent).toContain('Élesíthető');
  });
  it('a megállított jelöltnél a réteget és a tételt is kiírja, a nem rá szóló jóváhagyást pedig megjelöli', () => {
    const page = releasesPage(withRelease({ guard: { ...release.guard, ok: false, problems: [{ kind: 'tiltott-fajl', item: 'es/words.json', text: 'Spanyol' }] }, approval: { ...release.approval, commit: 'bbbbbbb' } }), snapshot);
    expect(panel(page, 'Következő kiadás').textContent).toContain('Nem mehet ki');
    expect(panel(page, 'A kiadási őr').querySelector('.hiba').textContent).toContain('es/words.json');
    expect(panel(page, 'Jóváhagyások').textContent).toContain('Nem a jelöltre szól');
  });
  it('a fejlesztési engedély külön táblában van, és sehol nem számít kiadási jóváhagyásnak', () => {
    const tables = all(panel(releasesPage(data, snapshot), 'Jóváhagyások'), 'table');
    expect(all(tables[0], 'tbody tr')).toHaveLength(data.releases.releases.filter(r => r.approval).length);
    expect(tables.slice(1).reduce((n, t) => n + all(t, 'tbody tr').length, 0)).toBe(data.releases.permits.length);
  });
  it('GitHub-adat nélkül is kirajzolódik; a védelem hiányát nem állítja, ha nem ismert', () => {
    const page = releasesPage(data, null);
    expect(page.textContent).toContain('GitHub-adat: nincs');
    expect(panel(page, 'A main ág védelme').textContent).not.toContain('Nincs bekapcsolva');
    expect(panel(releasesPage(data, { ...snapshot, protection: null }), 'A main ág védelme').textContent).toContain('nem adta meg');
  });
  it('az oldal csak olvas: nincs rajta gomb, amely kiadna vagy jóváhagyna, és az idegen szöveg szöveg marad', () => {
    const d = withRelease({}); d.tasks = d.tasks.map((t, i) => (i ? t : { ...t, title: EVIL }));
    const page = releasesPage(d, snapshot);
    expect(page.querySelector('button, form, input, img, script')).toBeNull();
    expect(page.textContent).toContain(EVIL);
  });
});

describe('automatikus napló', () => {
  it('az engedély, a jóváhagyás és az élesítés a saját napján megjelenik, a nyilvántartásból', () => {
    const list = releaseEvents({ releases: { permits: [{ date: '2026-01-01', tasks: ['LL-001'], scope: 'mehet' }], releases: [{ ...release, started: '2026-01-03' }] } }, null);
    expect(list.map(e => [e.date, e.kind, e.title])).toEqual([['2026-01-01', 'engedely', 'Fejlesztési engedély'], ['2026-01-02', 'jovahagyas', 'V2.0: kiadás jóváhagyva'], ['2026-01-03', 'eles', 'V2.0: élesben']]);
  });
  it('a GitHub kiszolgálási ideje erősebb a beírt napnál, budapesti nap szerint', () => {
    const [, up] = releaseEvents({ releases: { releases: [{ ...release, started: '2026-01-03' }] } }, { shipped: [{ version: '2.0', deployed: '2026-01-03T23:30:00Z' }] });
    expect(up).toMatchObject({ date: '2026-01-04', text: expect.stringContaining('2026-01-04 00:30') });
  });
  it('a Munkanaplóban minden jóváhagyás, élesítés és engedély pontosan egyszer szerepel, a projektszűrő rájuk is hat', () => {
    const events = releaseEvents(data), days = workDays(data).flatMap(d => d.events);
    expect(days).toHaveLength(events.length);
    expect(events).toHaveLength(data.releases.permits.length + data.releases.releases.reduce((n, r) => n + !!r.approval + !!r.started, 0));
    expect(worklog(data, null).textContent).toContain('V13.179: élesben');
    expect(workDays(data, null, 'spanyol').flatMap(d => d.events).every(e => e.tasks.some(id => data.tasks.find(t => t.id === id).project === 'spanyol'))).toBe(true);
  });
});

describe('a nyilvántartás azonosítója (a feltöltött másolat ellenőrzéséhez)', () => {
  it('a feltöltés és a letöltés után ugyanaz; egyetlen betű eltérése is látszik', () => {
    const own = fingerprint(data);
    expect(own).toMatch(/^([0-9A-F]{4}-){3}[0-9A-F]{4}$/);
    expect(fingerprint(JSON.parse(JSON.stringify({ data })).data)).toBe(own);
    const d = structuredClone(data); d.worklog.at(-1).summary[0] += '.'; expect(fingerprint(d)).not.toBe(own);
    for (const name of Object.keys(data)) expect(fingerprint({ ...data, [name]: null }), name).not.toBe(own);
  });
  it('a Technika oldal kiírja, a darabszámokkal együtt', () => {
    const text = tech(data, null).textContent;
    expect(text).toContain(fingerprint(data)); expect(text).toContain(contents(data)); expect(contents(data)).toContain(`${data.tasks.length} feladat`);
  });
});

describe('a main védelme', () => {
  const rules = JSON.parse(read('.github/main-vedelem.json')), flow = read('.github/workflows/kiadasi-or.yml'), check = read('.github/workflows/check.yml'), needed = data.settings.requiredChecks;
  const asRules = r => r.rules.map(x => ({ type: x.type, parameters: x.parameters }));
  it('a GitHubba tölthető szabály, a beállítás és a munkafolyamatok ugyanazokat az ellenőrzéseket nevezik meg', () => {
    const status = rules.rules.find(r => r.type === 'required_status_checks').parameters.required_status_checks;
    expect(status.map(s => s.context)).toEqual(needed);
    const jobs = [...check.matchAll(/^ {4}name: (.+)$/gm)].map(m => m[1]);
    expect(needed.filter(n => n !== 'Kiadási őr').sort()).toEqual(jobs.sort());
    expect(flow).toContain('context="Kiadási őr"');
  });
  it('a szabály tiltja az előzmény átírását és a törlést, a main ágra szól, és senkit nem enged át', () => {
    expect(rules).toMatchObject({ target: 'branch', enforcement: 'active', bypass_actors: [], conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } } });
    expect(rules.rules.map(r => r.type).sort()).toEqual(['deletion', 'non_fast_forward', 'required_status_checks']);
  });
  it('ha be van töltve, a Kiadások oldal bekapcsoltnak mutatja; ha bármi hiányzik, hiányosnak', async () => {
    const at = list => protectionAt(async path => { expect(path).toBe('rules/branches/main'); return list; }, 'main');
    expect(protectionOf(await at(asRules(rules)), needed)).toMatchObject({ on: true, any: true });
    for (const type of ['deletion', 'non_fast_forward', 'required_status_checks']) expect(protectionOf(await at(asRules(rules).filter(r => r.type !== type)), needed)).toMatchObject({ on: false, any: true });
    expect(protectionOf(await at([]), needed)).toMatchObject({ on: false, any: false });
    expect(await protectionAt(async () => { throw new Error('403'); }, 'main')).toBeNull();
    expect(protectionOf(null, needed)).toBeNull();
  });
  it('a munkafolyamat csak a fejlesztői ágon indul, a kódhoz csak olvasási joga van, ágat nem ír, és titkot nem kap', () => {
    expect(flow).toContain(`branches: [${data.settings.devBranch}]`);
    expect(/^permissions:\n((?: {2}.+\n)+)/m.exec(flow)[1]).toBe('  contents: read\n  statuses: write\n');
    const code = flow.replace(/^\s*#.*$/gm, '');
    expect(code).not.toMatch(/secrets\.|git push|contents: write|pull_request_target|update-ref|\/merges|\/git\/refs/);
    for (const line of code.split('\n').filter(l => /^\s*run:/.test(l))) expect(line).not.toContain('${{'); // idegen szöveg nem kerülhet a parancsba
  });
  it('a kapu és az őr programja semmilyen módon nem ír a GitHubra', () => {
    for (const f of ['tools/release-gate.mjs', 'tools/release-guard.mjs', 'tools/admin-git.mjs']) expect(read(f), f).not.toMatch(/['"`](push|update-ref|branch|merge|commit|reset|checkout)['"`]|fetch\(|https?:\/\//);
  });
  it('a védelem fájljai a fejlesztői eszközhöz tartoznak: kiadásba kivétellel sem kerülhetnek', () => {
    const files = ['.github/main-vedelem.json', '.github/workflows/kiadasi-or.yml', 'tools/release-gate.mjs', 'tests/admin/gate-git.test.js'];
    for (const f of files) expect(existsSync(ROOT + f), f).toBe(true);
    const got = evaluateGuard({ commits: [], files, grep: () => [], release: { allow: ['japan', 'kozos'], exceptions: { files, reason: 'x' } }, data });
    expect(got.problems.filter(p => p.kind === 'tiltott-fajl').map(p => p.item).sort()).toEqual([...files].sort());
    expect(evaluateGuard({ commits: [], files: ['.github/workflows/check.yml'], grep: () => [], release: { allow: ['japan', 'kozos'] }, data }).ok).toBe(true);
  });
});
