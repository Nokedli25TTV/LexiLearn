// Kitalált nyilvántartás a fejlesztői központ tesztjeihez (LL-048). A valódi nyilvántartás nincs a kiadott kódban, csak a
// fejlesztői ágon. A minta minden mezőt kitölt, amit a központ hét oldala olvas, hosszú és ellenséges szöveggel is.
export const PACK_FORMAT = 'lexilearn_kozpont_1';
export const EVIL = '<img src=x onerror="globalThis.betort=1">';
const LONG = 'Hosszú leírás, amelynek a keskeny telefonon is több sorba kell törnie, például egy tests/egy-nagyon-hosszu-nevu-ellenorzo-fajl.test.js hivatkozással';
const STATES = ['kesz', 'folyamatban', 'teszteles', 'tervezett', 'blokkolt', 'felretett'], TYPES = ['fejlesztes', 'hiba', 'tananyag', 'terv', 'teszt', 'eszkoz', 'kiadas'];
const id = i => `MINTA-${String(i + 1).padStart(3, '0')}`, day = i => `2026-01-${String(i + 1).padStart(2, '0')}`;

const run = (commit, i, branch, result, suites = {}) => ({ commit, source: 'ci', run: i, date: `${day(i)}T10:00:00Z`, branch, result, ...suites });
const FULL = { vitest: [120, 0, 0], browser: [12, 0, 0], offline: [7, 0, 0], security: [4, 0, 0], rules: [5, 0, 0] };

export function sampleData() {
  const tasks = Array.from({ length: 24 }, (_, i) => {
    const status = i < 6 ? STATES[i] : 'kesz', project = ['japan', 'kozos', 'eszkoz'][i % 3];
    return { id: id(i), type: TYPES[i % 7], project, affects: project === 'eszkoz' ? [] : ['japan'], title: i > 21 ? EVIL : `Mintafeladat ${i + 1}`, why: i === 8 ? LONG : 'Minta ok.', status,
      priority: ['magas', 'kozepes', 'alacsony'][i % 3], release: project === 'eszkoz' ? 'kizart' : 'kiadhato', milestone: i % 4 ? `m-${project}` : null, dependsOn: i > 6 ? [id(6)] : [],
      opened: day(i), closed: status === 'kesz' ? day(i) : null, ...(status === 'blokkolt' && { blocker: 'Döntésre vár.' }), subtasks: [{ title: 'Első rész', done: true }, { title: i === 9 ? LONG : 'Második rész', done: status === 'kesz' }],
      commits: [], tests: status === 'kesz' ? [{ source: 'kezi', name: 'Kézi próba', date: day(i), result: '4 / 4' }, { source: 'helyi', name: 'Helyi futás', date: day(i), vitest: [100 + i, 0, 0] }] : [], docs: ['docs/MINTA.md'], limits: ['Minta korlát.'] };
  });
  return {
    settings: { repo: 'pelda/minta', liveBranch: 'main', devBranch: 'fejlesztes', start: 'aaaaaaa', requiredChecks: ['Minta tesztek', 'Minta őr'] },
    projects: [{ id: 'japan', name: 'Japán', releasable: true, note: '', paths: [], words: [] }, { id: 'kozos', name: 'Közös alap', releasable: true, note: '', paths: [], words: [] }, { id: 'eszkoz', name: 'Fejlesztői eszköz', releasable: false, note: '', paths: [], words: [] }],
    roadmap: ['japan', 'kozos', 'eszkoz'].map((p, i, all) => ({ id: `m-${p}`, project: p, title: `Mérföldkő ${i + 1}`, order: i + 1, dependsOn: i ? [`m-${all[i - 1]}`] : [], spec: 'docs/MINTA.md', goal: i ? 'Minta cél.' : LONG })),
    tasks,
    worklog: tasks.map(t => ({ date: t.opened, task: t.id, summary: ['Elkészült egy rész.', LONG] })),
    releases: { holds: [{ id: 'minta', title: 'Zárolt minta', task: id(5), paths: ['^minta/'], since: day(0), reason: 'Külön döntésig zárolva.' }],
      permits: Array.from({ length: 12 }, (_, i) => ({ date: day(i), tasks: [id(i)], scope: i ? 'Minta fejlesztési engedély.' : LONG })),
      releases: [
        { id: 'V0.1', branch: 'release/v0.1', allow: ['japan', 'kozos'], base: 'aaaaaaa', candidate: 'ddddddd', candidateNote: 'Minta kiadás.', ported: { ddddddd: 'eeeeeee' }, own: [], approval: { date: day(2), commit: 'ddddddd', scope: 'Minta hatókör.' }, started: day(2), rollback: 'aaaaaaa', guard: { at: `${day(2)}T10:00:00Z`, candidate: 'ddddddd', commits: 1, ok: true, problems: [], tasks: [id(0)] } },
        { id: 'V0.2', branch: 'release/v0.2', allow: ['japan', 'kozos'], base: 'ddddddd', candidate: 'bbbbbbb', candidateNote: 'Minta jelölt.', ported: {}, own: [], exceptions: { files: ['minta/egyik.js', `minta/${'hosszu-'.repeat(12)}nev.js`], reason: 'Minta kivétel.' }, approval: { date: day(3), commit: 'ccccccc', scope: LONG }, started: null, rollback: 'ddddddd',
          guard: { at: `${day(3)}T10:00:00Z`, candidate: 'bbbbbbb', commits: 2, ok: false, problems: [{ kind: 'zarolt-fajl', item: 'minta/a.txt', text: EVIL }], tasks: [id(0)] } }] },
    tests: [run('ddddddd', 1, 'release/v0.1', 'sikeres', FULL), run('ddddddd', 2, 'main', 'sikeres', FULL), run('bbbbbbb', 3, 'fejlesztes', 'bukott', { ...FULL, vitest: [118, 2, 1] }), run('bbbbbbb', 4, 'fejlesztes', 'megszakitva'), run('bbbbbbb', 5, 'fejlesztes', 'sikeres', { ...FULL, vitest: [124, 0, 0] })],
    history: Array.from({ length: 14 }, (_, i) => ({ version: `0.0.${i + 1}`, title: i ? `Mintaverzió ${i + 1}` : LONG, commits: 1 + i % 3, first: `2025-11-${10 + i}T09:00:00Z`, date: `2025-11-${10 + i}T10:00:00Z`, deployed: i % 4 ? `2025-11-${10 + i}T${10 + i % 9}:12:00Z` : null })),
    activity: Array.from({ length: 30 }, (_, i) => ({ date: `2025-11-${String(i + 1).padStart(2, '0')}`, commits: 1 + (i * 5) % 11 }))
  };
}
const commit = (sha, i, subject, more = {}) => ({ sha, date: `${day(i)}T10:00:00Z`, subject, message: `Feladat: ${id(i)}`, docsOnly: false, ...more });
export const sampleSnapshot = () => ({ at: `${day(6)}T10:00:00Z`, live: { commit: 'ddddddd', version: '0.1.0', date: `${day(2)}T10:00:00Z`, commits: ['ddddddd', 'aaaaaaa'] }, local: { commit: 'bbbbbbb', unpushed: 1 }, unlinked: [], holds: [{ id: 'minta', files: ['minta/a.txt'] }],
  branches: [{ label: 'Éles', name: 'main', commit: 'ddddddd', date: `${day(2)}T10:00:00Z`, version: '0.1.0', ci: { result: 'sikeres', commit: 'ddddddd' } }, { label: 'Fejlesztői', name: 'fejlesztes', commit: 'bbbbbbb', date: `${day(3)}T10:00:00Z`, version: '0.1.0', ci: { result: 'sikeres', commit: 'bbbbbbb' } }],
  commits: [commit('eeeeeee', 0, 'Minta commit', { storage: ['mentésfájl', 'szinkron'] }), commit('bbbbbbb', 3, EVIL, { storage: ['helyi mentés'] })], releaseCommits: [commit('ddddddd', 2, 'Minta kiadás')],
  refs: { base: 'ddddddd', list: [{ name: 'fejlesztes', commit: 'bbbbbbb', date: `${day(3)}T10:00:00Z`, ahead: 2, behind: 1 }, { name: 'release/v0.1', commit: 'ddddddd', date: `${day(2)}T10:00:00Z`, ahead: 0, behind: 0 }, { name: 'regi/minta', commit: 'aaaaaaa', date: `${day(0)}T10:00:00Z`, ahead: 0, behind: 4 }] },
  shipped: [{ version: '0.1', commits: 1, first: `${day(1)}T10:00:00Z`, deployed: `${day(2)}T12:00:00Z` }], protection: { rules: ['deletion'], checks: ['Minta tesztek'] },
  changes: { id: 'V0.2', candidate: 'bbbbbbb', total: 3, files: [{ kind: 'A', file: 'minta/uj.js' }, { kind: 'M', file: 'minta/egyik.js' }] } });
// Ugyanez a V13.179-cel feltöltött adatfájl alakjában: a később bevezetett mezők nélkül. Ilyen van a felhőben, amíg nem töltenek fel újat.
export function olderSample() {
  const data = sampleData(), snapshot = sampleSnapshot();
  delete data.activity; delete data.settings.requiredChecks; delete data.releases.permits;
  for (const h of data.history) delete h.first;
  for (const r of data.releases.releases) { delete r.branch; delete r.approval.commit; }
  for (const k of ['refs', 'shipped', 'releaseCommits', 'protection', 'changes']) delete snapshot[k];
  for (const c of snapshot.commits) delete c.storage;
  return { data, snapshot };
}
// Az adatfájl szövege, ahogy a panel feltölti
export const samplePack = (o = {}) => JSON.stringify({ _format: PACK_FORMAT, at: '2026-01-25T10:00:00.000Z', data: sampleData(), snapshot: sampleSnapshot(), ...o });
