// A fejlesztői központ számításai: a kiadási állapotot, a készültséget és a figyelmeztetéseket a gép adja, nem a nyilvántartás
import { describe, it, expect } from 'vitest';
import { releaseState, parseTrailers, tasksOfCommit, isDocsOnly, summarize, contains, recentWork } from '../../admin/js/derive.js';

const task = (id, o = {}) => ({ id, project: 'japan', type: 'fejlesztes', title: id, status: 'kesz', release: 'kiadhato', milestone: null, commits: [], tests: [], ...o });
const commit = (sha, o = {}) => ({ sha, subject: sha, message: '', docsOnly: false, ...o });
const release = o => ({ id: 'V1', allow: ['japan'], candidate: 'ccccccc', ported: {}, own: [], approval: null, guard: null, ...o });
const snap = (commits, live = []) => ({ at: '2026-12-25T10:00:00Z', live: { commits: live }, commits, branches: [], unlinked: [], holds: [] });
const NOW = new Date('2026-12-25T11:00:00Z');

describe('commit és feladat kapcsolata', () => {
  it('a Feladat: és az Átvezetve: sort a commit üzenetéből olvassa', () => {
    expect(parseTrailers('Cím\n\nSzöveg Feladat: nem sor eleje\nFeladat: LL-001, HB-01\nÁtvezetve: d93afe9abcd')).toEqual({ tasks: ['LL-001', 'HB-01'], ported: ['d93afe9'] });
    expect(parseTrailers(undefined)).toEqual({ tasks: [], ported: [] });
  });
  it('a régi commitot a feladat listája, az átvezetettet a kiadás köti a feladathoz', () => {
    const tasks = [task('LL-001', { commits: ['aaaaaaa'] }), task('LL-002')];
    expect(tasksOfCommit(commit('aaaaaaa'), tasks).map(t => t.id)).toEqual(['LL-001']);
    expect(tasksOfCommit(commit('bbbbbbb'), tasks, { ported: { bbbbbbb: 'aaaaaaa' } }).map(t => t.id)).toEqual(['LL-001']);
    expect(tasksOfCommit(commit('ddddddd', { message: 'x\n\nÁtvezetve: aaaaaaa' }), tasks).map(t => t.id)).toEqual(['LL-001']);
    expect(tasksOfCommit(commit('eeeeeee', { message: 'x\n\nFeladat: LL-002' }), tasks).map(t => t.id)).toEqual(['LL-002']);
    expect(tasksOfCommit(commit('fffffff', { message: 'x\n\nFeladat: LL-999' }), tasks)).toEqual([]);
  });
  it('csak leírás: minden fájl a docs alatt van, vagy md', () => {
    expect(isDocsOnly(['docs/a.txt', 'README.md'])).toBe(true);
    expect(isDocsOnly(['docs/a.md', 'js/a.js'])).toBe(false);
    expect(isDocsOnly(['admin/data/tasks.json', 'docs/a.md'])).toBe(true); // egy hiba rögzítése nem kiadandó kód
    expect(isDocsOnly(['admin/data/tasks.json', 'admin/js/derive.js'])).toBe(false);
    expect(isDocsOnly([])).toBe(false);
  });
});

describe('kiadási állapot', () => {
  const t = task('LL-001', { commits: ['aaaaaaa', 'bbbbbbb'] }), commits = [commit('aaaaaaa'), commit('bbbbbbb')];
  it('élesnek csak az számít, aminek minden app-commitja benne van az éles verzióban', () => {
    expect(releaseState(t, { snapshot: snap(commits) })).toBe('kiadasra-var');
    expect(releaseState(t, { snapshot: snap(commits, ['aaaaaaa']) })).toBe('reszben-eles');
    expect(releaseState(t, { snapshot: snap(commits, ['aaaaaaa', 'bbbbbbb']) })).toBe('eles');
  });
  it('az átvezetett commit is élesnek számít', () => {
    expect(contains(new Set(['ddddddd']), 'bbbbbbb', { ddddddd: 'bbbbbbb' })).toBe(true);
    expect(releaseState(t, { releases: [release({ ported: { ddddddd: 'bbbbbbb' } })], snapshot: snap(commits, ['aaaaaaa', 'ddddddd']) })).toBe('eles');
  });
  it('a csak leírást érintő commit nem tartja vissza', () => {
    expect(releaseState(t, { snapshot: snap([commit('aaaaaaa'), commit('bbbbbbb', { docsOnly: true })], ['aaaaaaa']) })).toBe('eles');
    expect(releaseState(t, { snapshot: snap(commits.map(c => ({ ...c, docsOnly: true }))) })).toBe('nincs-kiadando');
  });
  it('a központ saját kódja nem kiadandó, ezért az ezt is érintő kész feladat nem áll kiadásra várva', () => {
    expect(releaseState(t, { snapshot: snap(commits.map(c => ({ ...c, toolOnly: true }))) })).toBe('nincs-kiadando');
    expect(releaseState(t, { snapshot: snap([commit('aaaaaaa'), commit('bbbbbbb', { toolOnly: true })]) })).toBe('kiadasra-var');
  });
  it('jóváhagyott csak akkor, ha a jóváhagyás és az őr is pontosan erre a jelöltre szól', () => {
    const guard = { ok: true, candidate: 'ccccccc', tasks: ['LL-001'] }, approval = { date: '2026-12-25', commit: 'ccccccc', scope: 'x' };
    const state = r => releaseState(t, { releases: [release(r)], snapshot: snap(commits) });
    expect(state({ approval, guard })).toBe('jovahagyva');
    expect(state({ approval: null, guard })).toBe('kiadasra-var');
    expect(state({ approval: { ...approval, commit: 'eeeeeee' }, guard })).toBe('kiadasra-var');
    expect(state({ approval: { date: '2026-12-25', scope: 'commit nélkül' }, guard })).toBe('kiadasra-var');
    expect(state({ approval, guard: null })).toBe('kiadasra-var');
    expect(state({ approval, guard: { ...guard, ok: false } })).toBe('kiadasra-var');
    expect(state({ approval, guard: { ...guard, candidate: 'eeeeeee' } })).toBe('kiadasra-var');
    expect(state({ approval, guard: { ...guard, tasks: [] } })).toBe('kiadasra-var');
  });
  it('a kizárt és a külön döntésre váró munka akkor sem látszik kiadásra várónak, ha kész', () => {
    const s = snap(commits, ['aaaaaaa', 'bbbbbbb']);
    expect(releaseState({ ...t, release: 'kizart' }, { snapshot: s })).toBe('kizart');
    expect(releaseState({ ...t, release: 'kulon-dontes' }, { snapshot: s })).toBe('kulon-dontes');
    expect(releaseState({ ...t, status: 'folyamatban' }, { snapshot: s })).toBe('nem-kesz');
  });
});

describe('áttekintés', () => {
  const projects = [{ id: 'japan', name: 'Japán', releasable: true }, { id: 'spanyol', name: 'Spanyol', releasable: false }];
  const tasks = [task('LL-001', { commits: ['aaaaaaa'], milestone: 'm' }), task('LL-002', { status: 'tervezett', milestone: 'm' }), task('LL-003', { project: 'spanyol', release: 'kizart', commits: ['bbbbbbb'] }),
    task('HB-01', { type: 'hiba', status: 'blokkolt', blocker: 'Döntés kell.' }), task('HB-02', { type: 'hiba', status: 'felretett' })];
  const data = { projects, tasks, roadmap: [{ id: 'm', order: 1, title: 'M' }, { id: 'ures', order: 2, title: 'Ü' }], releases: { holds: [], releases: [release()] }, worklog: [] };
  const s = snap([commit('aaaaaaa'), commit('bbbbbbb')]);

  it('a készültség a lezárt feladatok aránya, a spanyol nem számít kiadásra várónak', () => {
    const r = summarize(data, s, NOW);
    expect(r.kpi).toMatchObject({ done: 2, total: 5, waiting: 1, approved: 0 });
    expect(r.kpi.bugs.map(t => t.id)).toEqual(['HB-01']);
    expect(r.milestones.map(m => [m.done, m.total])).toEqual([[1, 2], [0, 0]]);
    expect(r.projects.map(p => [p.id, p.done, p.total, p.waiting])).toEqual([['japan', 1, 4, 1], ['spanyol', 1, 1, 0]]);
  });
  const texts = (d, sn, now = NOW) => summarize(d, sn, now).alerts.map(a => `${a.level}: ${a.text}`).join('\n');
  it('szól a hiányzó és a régi GitHub-adatról, az elbukott CI-ről és a feladat nélküli commitról', () => {
    expect(texts(data, null)).toContain('Nincs letöltött GitHub-adat');
    expect(texts(data, s, new Date('2026-12-26T11:00:00Z'))).toContain('24 óránál régebbi');
    expect(texts(data, { ...s, branches: [{ label: 'Fejlesztői', ci: { result: 'bukott', commit: 'aaaaaaa' } }], unlinked: [{ sha: 'fffffff', subject: 'valami' }] })).toMatch(/hiba: A CI elbukott[\s\S]*Feladat nélküli commit: fffffff/);
    expect(texts(data, { ...s, branches: [{ label: 'Fejlesztői', ci: { result: 'megszakitva', commit: 'aaaaaaa' } }] })).not.toContain('elbukott');
  });
  it('szól, ha a jelöltet az őr még nem nézte, vagy megállította', () => {
    const w = guard => ({ ...data, releases: { holds: [], releases: [release({ guard })] } });
    expect(texts(w(null), s)).toContain('még nem ellenőrizte');
    expect(texts(w({ candidate: 'eeeeeee', ok: true, tasks: [], problems: [] }), s)).toContain('még nem ellenőrizte');
    expect(texts(w({ candidate: 'ccccccc', ok: false, tasks: [], problems: [1, 2] }), s)).toContain('2 tétel');
    const good = w({ candidate: 'ccccccc', ok: true, tasks: [], problems: [] }), approve = commit => ({ ...good, releases: { holds: [], releases: [release({ guard: good.releases.releases[0].guard, approval: { date: '2026-12-25', commit, scope: 'x' } })] } });
    expect(texts(good, s)).toBe('dontes: V1: a(z) ccccccc commit kiadási jóváhagyásra vár.\ndontes: HB-01: HB-01. Döntés kell.');
    expect(texts(approve('eeeeeee'), s)).toContain('kiadási jóváhagyásra vár');
    expect(texts(approve('ccccccc'), s)).toBe('dontes: HB-01: HB-01. Döntés kell.');
  });
  it('szól, ha a main védelméből bármi hiányzik; ha a GitHub nem adott adatot, nem állít semmit', () => {
    const d = { ...data, settings: { requiredChecks: ['Tesztek', 'Kiadási őr'] } }, with_ = protection => texts(d, { ...s, protection });
    expect(with_({ rules: [], checks: [] })).toContain('A main ág védelme nincs teljesen bekapcsolva');
    expect(with_({ rules: ['deletion'], checks: ['Tesztek'] })).toContain('nincs teljesen bekapcsolva');
    expect(with_({ rules: ['deletion'], checks: ['Tesztek', 'Kiadási őr'] })).toContain('nincs teljesen bekapcsolva');
    expect(with_({ rules: ['deletion', 'non_fast_forward', 'required_status_checks'], checks: ['Tesztek', 'Kiadási őr'] })).not.toContain('védelme');
    expect(with_(null)).not.toContain('védelme');
  });
  it('a legutóbbi munkák időrendben, a legfrissebb elöl', () => {
    const log = [['2026-12-24', 'LL-001'], ['2026-12-25', 'LL-002'], ['2026-12-25', 'LL-003']].map(([date, t]) => ({ date, task: t, summary: ['x'] }));
    expect(recentWork(log, tasks, 2).map(w => w.task)).toEqual(['LL-003', 'LL-002']);
  });
});
