// Kitalált nyilvántartás a fejlesztői központ tesztjeihez (LL-048). A valódi nyilvántartás nincs a kiadott kódban, csak a
// fejlesztői ágon. A minta minden mezőt kitölt, amit a központ oldalai olvasnak, hosszú és ellenséges szöveggel is.
export const PACK_FORMAT = 'lexilearn_kozpont_1';
export const EVIL = '<img src=x onerror="globalThis.betort=1">';
const LONG = 'Hosszú leírás, amelynek a keskeny telefonon is több sorba kell törnie, például egy tests/egy-nagyon-hosszu-nevu-ellenorzo-fajl.test.js hivatkozással';
const STATES = ['kesz', 'folyamatban', 'teszteles', 'tervezett', 'blokkolt', 'felretett'], TYPES = ['fejlesztes', 'hiba', 'tananyag', 'terv', 'teszt', 'eszkoz', 'kiadas'];
const id = i => `MINTA-${String(i + 1).padStart(3, '0')}`, day = i => `2026-01-${String(i + 1).padStart(2, '0')}`;

export function sampleData() {
  const tasks = Array.from({ length: 24 }, (_, i) => {
    const status = i < 6 ? STATES[i] : 'kesz', project = ['japan', 'kozos', 'eszkoz'][i % 3];
    return { id: id(i), type: TYPES[i % 7], project, affects: project === 'eszkoz' ? [] : ['japan'], title: i === 23 ? EVIL : `Mintafeladat ${i + 1}`, why: i === 8 ? LONG : 'Minta ok.', status,
      priority: ['magas', 'kozepes', 'alacsony'][i % 3], release: project === 'eszkoz' ? 'kizart' : 'kiadhato', milestone: i % 4 ? `m-${project}` : null, dependsOn: i > 6 ? [id(6)] : [],
      opened: day(i), closed: status === 'kesz' ? day(i) : null, ...(status === 'blokkolt' && { blocker: 'Döntésre vár.' }), subtasks: [{ title: 'Első rész', done: true }, { title: i === 9 ? LONG : 'Második rész', done: status === 'kesz' }],
      commits: [], tests: status === 'kesz' ? [{ source: 'kezi', name: 'Kézi próba', date: day(i), result: '4 / 4' }, { source: 'helyi', name: 'Helyi futás', date: day(i), vitest: [100 + i, 0, 0] }] : [], docs: ['docs/MINTA.md'], limits: ['Minta korlát.'] };
  });
  return {
    settings: { repo: 'pelda/minta', liveBranch: 'main', devBranch: 'fejlesztes', start: 'aaaaaaa' },
    projects: [{ id: 'japan', name: 'Japán', releasable: true, note: '', paths: [], words: [] }, { id: 'kozos', name: 'Közös alap', releasable: true, note: '', paths: [], words: [] }, { id: 'eszkoz', name: 'Fejlesztői eszköz', releasable: false, note: '', paths: [], words: [] }],
    roadmap: ['japan', 'kozos', 'eszkoz'].map((p, i, all) => ({ id: `m-${p}`, project: p, title: `Mérföldkő ${i + 1}`, order: i + 1, dependsOn: i ? [`m-${all[i - 1]}`] : [], spec: 'docs/MINTA.md', goal: i ? 'Minta cél.' : LONG })),
    tasks,
    worklog: tasks.map(t => ({ date: t.opened, task: t.id, summary: ['Elkészült egy rész.', LONG] })),
    releases: { holds: [{ id: 'minta', title: 'Zárolt minta', task: id(5), paths: ['^minta/'], since: day(0), reason: 'Külön döntésig zárolva.' }],
      releases: [{ id: 'V0.1', allow: ['japan', 'kozos'], base: 'aaaaaaa', candidate: 'bbbbbbb', candidateNote: 'Minta jelölt.', ported: {}, own: [], approval: { date: day(3), scope: 'Minta hatókör.' }, started: null, rollback: 'aaaaaaa', guard: { at: `${day(3)}T10:00:00Z`, candidate: 'bbbbbbb', commits: 2, ok: true, problems: [], tasks: [id(0)] } }] },
    tests: [{ commit: 'bbbbbbb', source: 'ci', run: 1, date: `${day(3)}T10:00:00Z`, branch: 'fejlesztes', result: 'sikeres', vitest: [120, 0, 0], browser: [12, 0, 0] }],
    history: [{ version: '0.1', title: 'Minta', commits: 1, date: `${day(0)}T10:00:00Z`, deployed: `${day(0)}T11:00:00Z` }]
  };
}
export const sampleSnapshot = () => ({ at: `${day(4)}T10:00:00Z`, live: { commit: 'aaaaaaa', version: '0.1.0', date: `${day(0)}T10:00:00Z`, commits: ['aaaaaaa'] }, local: { commit: 'bbbbbbb', unpushed: 1 }, unlinked: [], holds: [{ id: 'minta', files: ['minta/a.txt'] }],
  branches: [{ label: 'Fejlesztői', name: 'fejlesztes', commit: 'bbbbbbb', date: `${day(3)}T10:00:00Z`, version: '0.1.0', ci: { result: 'sikeres', commit: 'bbbbbbb' } }], commits: [{ sha: 'bbbbbbb', date: `${day(3)}T10:00:00Z`, subject: EVIL, message: `Feladat: ${id(3)}`, docsOnly: false }] });
// Az adatfájl szövege, ahogy a panel feltölti
export const samplePack = (o = {}) => JSON.stringify({ _format: PACK_FORMAT, at: '2026-01-25T10:00:00.000Z', data: sampleData(), snapshot: sampleSnapshot(), ...o });
