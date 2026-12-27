// Szándékosan rossz kiadási jelöltek egy valódi git-tárolón: a kapu (release-gate) és az őr igazi programja fut, külön
// folyamatként, egy ideiglenes mappában, saját „GitHubbal” (egy másik helyi mappa). Mindegyik réteget más hiba próbálja ki.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ROOT, readData } from '../../tools/admin-git.mjs';

const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'proba', GIT_AUTHOR_EMAIL: 'proba@example.com', GIT_COMMITTER_NAME: 'proba', GIT_COMMITTER_EMAIL: 'proba@example.com' };
let dir, repo, origin, old, live, seq = 0;
const g = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const put = (file, text) => { mkdirSync(dirname(join(repo, file)), { recursive: true }); writeFileSync(join(repo, file), text); };
const commit = (files, message) => { for (const [f, t] of Object.entries(files)) put(f, t); g('add', '-f', ...Object.keys(files)); g('commit', '-qm', message); return g('rev-parse', '--short=7', 'HEAD'); };

const task = (id, o = {}) => ({ id, type: 'fejlesztes', project: 'japan', affects: ['japan'], title: id, why: 'próba', status: 'kesz', priority: 'kozepes', release: 'kiadhato', milestone: null, dependsOn: [], opened: '2026-01-01', closed: '2026-01-02', subtasks: [{ title: 'x', done: true }], commits: [], tests: [{ source: 'kezi', name: 'próba', date: '2026-01-02', result: '1 / 1' }], docs: [], limits: [], ...o });
const TASKS = [task('LL-001'), task('LL-002', { project: 'spanyol', release: 'kizart' }), task('LL-003', { status: 'folyamatban', closed: null, subtasks: [{ title: 'x', done: false }] }), task('LL-004', { status: 'felretett', release: 'kulon-dontes', closed: null })];
const green = { source: 'ci', result: 'sikeres', vitest: [10, 0, 0], browser: [5, 0, 0], offline: [4, 0, 0], security: [3, 0, 0], rules: [2, 0, 0] };

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'lexi-kapu-')); repo = join(dir, 'repo'); origin = join(dir, 'origin.git');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin], { env });
  execFileSync('git', ['init', '-q', '-b', 'main', repo], { env });
  g('remote', 'add', 'origin', origin);
  old = commit({ 'index.html': 'régi', 'js/app/main.js': 'export {};' }, 'Régi éles verzió');
  live = commit({ 'index.html': 'éles' }, 'Éles verzió');
  g('push', '-q', 'origin', 'main');
  g('branch', 'claude/dev');
  // a kapu programja és a számításai: ugyanaz a kód, amely a valódi tárolón fut
  for (const f of ['tools/admin-git.mjs', 'tools/admin-check.mjs', 'tools/release-guard.mjs', 'tools/release-gate.mjs', 'admin/js/derive.js', 'admin/js/stats.js', 'admin/js/gate.js', 'package.json']) { mkdirSync(dirname(join(repo, f)), { recursive: true }); cpSync(ROOT + f, join(repo, f)); }
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const good = { 'js/app/main.js': 'export const uj = 1;' }, TRAILER = 'Új funkció\n\nFeladat: LL-001';
// Egy jelölt felépítése és a kapu futtatása; change: a nyilvántartás átírása az utolsó pillanatban
function gate({ commits = [[good, TRAILER]], from = live, base = live, push = true, change = () => {}, args = [], offline = false } = {}) {
  const n = ++seq, branch = `release/v1.${n}`;
  g('checkout', '-qf', '-b', branch, from);
  const shas = commits.map(([files, message]) => commit(files, message)), candidate = shas.at(-1) || g('rev-parse', '--short=7', 'HEAD');
  if (push) g('push', '-q', 'origin', branch);
  const release = { id: `V1.${n}`, branch, allow: ['japan', 'kozos'], base, candidate, ported: {}, own: [], rollback: base, started: null,
    guard: { at: '2026-01-02T10:00:00Z', candidate, commits: shas.length, ok: true, problems: [], tasks: ['LL-001'] }, // az elmentett eredmény minden esetben „rendben”: a kapu nem hihet neki
    approval: { date: '2026-01-02', commit: candidate, scope: 'próba' } };
  const data = { settings: { repo: 'x/y', liveBranch: 'main', devBranch: 'claude/dev', start: old, trailersFrom: old, requiredChecks: [] }, projects: readData().projects, roadmap: [], tasks: structuredClone(TASKS),
    worklog: TASKS.map(t => ({ date: '2026-01-02', task: t.id, summary: ['próba'] })), history: [], activity: [], tests: [{ ...green, commit: candidate, run: n, date: '2026-01-02T10:00:00Z', branch }],
    releases: { holds: [{ id: 'pilot', title: 'Félretett olvasmány', task: 'LL-004', reason: 'külön döntés kell', since: '2026-01-01', paths: ['^pilot-v178/'] }], permits: [{ date: '2026-01-01', tasks: ['LL-001'], scope: 'csak fejlesztés' }], releases: [release] } };
  change(data, release, { shas, candidate, branch });
  for (const [name, value] of Object.entries(data)) put(`admin/data/${name}.json`, JSON.stringify(value));
  const before = [g('ls-remote', 'origin'), g('show-ref'), readFileSync(join(repo, 'admin/data/releases.json'), 'utf8')].join('\n');
  const childEnv = offline ? { ...env, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.${dir}/nincs.git.insteadOf`, GIT_CONFIG_VALUE_0: origin } : env;
  let out, code = 0;
  try { out = execFileSync(process.execPath, ['tools/release-gate.mjs', ...args], { cwd: repo, encoding: 'utf8', env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { out = e.stdout + e.stderr; code = e.status; }
  expect([g('ls-remote', 'origin'), g('show-ref'), readFileSync(join(repo, 'admin/data/releases.json'), 'utf8')].join('\n'), 'a kapu semmit nem írhat').toBe(before);
  return { out, code, candidate };
}
const stopped = (r, ...texts) => { expect(r.code, r.out).toBe(1); expect(r.out).toContain('Nem mehet.'); for (const t of texts) expect(r.out).toContain(t); };

describe('a jó jelölt', () => {
  it('átmegy, és a kapu kiírja a módosított fájlokat', () => {
    const r = gate({ args: ['--files'] });
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain('Mehet:');
    expect(r.out).toContain('az éles verzióhoz képest: 1\n    M  js/app/main.js');
  });
  it('a GitHubra egy sor állapot, egy sor commit és egy sor szöveg megy', () => {
    const r = gate({ args: ['--ci'] }), lines = r.out.trim().split('\n');
    expect(lines).toEqual([`commit=${g('rev-parse', r.candidate)}`, 'state=success', expect.stringMatching(/^text=V1\.\d+: minden feltétel teljesül/)]);
  });
  it('élesben lévő jelöltről nem ír új eredményt', () => {
    const r = gate({ commits: [], args: ['--ci'], change: (d, r) => { r.base = old; r.candidate = r.guard.candidate = r.approval.commit = live; } });
    expect(r.out).toContain('state=skip');
  });
});

describe('a rossz jelölt tartalma: az őr megállítja, akkor is, ha az elmentett eredménye „rendben”', () => {
  const cases = {
    'feladat nélküli commit': [[good, 'Gyors javítás'], 'Nincs feladata'],
    'nem létező feladat': [[good, 'Javítás\n\nFeladat: LL-999'], 'Nincs feladata'],
    'spanyol feladat commitja': [[good, 'Javítás\n\nFeladat: LL-002'], 'Tiltott projekt commitja'],
    'le nem zárt feladat commitja': [[good, 'Javítás\n\nFeladat: LL-003'], 'Le nem zárt feladat commitja'],
    'spanyol fájl japán feladat alatt': [[{ 'es/words.json': '{}' }, TRAILER], 'Tiltott projekt fájlja: es/words.json'],
    'spanyol szöveg egy közös fájlban': [[{ 'js/core/modes.js': "export const es = 'Spanyol';" }, TRAILER], 'Tiltott projekt szövege az app-kódban: js/core/modes.js'],
    'félretett pilotfájl': [[{ 'pilot-v178/a.txt': 'x' }, TRAILER], 'Külön döntésre váró fájl: pilot-v178/a.txt'],
    'a nyilvántartás adata': [[{ 'admin/data/tasks.json': '[]' }, TRAILER], 'Tiltott projekt fájlja: admin/data/tasks.json']
  };
  for (const [name, [c, text]] of Object.entries(cases)) it(name, () => stopped(gate({ commits: [c] }), 'HIBA      Kiadási őr', text));
  it('korábbi commit hibája akkor is megállítja, ha az utolsó commit jó, és a rossz fájl már törölve van', () => {
    stopped(gate({ commits: [[{ 'es/words.json': '{}' }, 'Szavak\n\nFeladat: LL-002'], [good, TRAILER]] }), 'Tiltott projekt commitja');
  });
  it('spanyol fájlra név szerinti kivétel sem segít', () => {
    stopped(gate({ commits: [[{ 'es/words.json': '{}' }, TRAILER]], change: (d, r) => { r.exceptions = { files: ['es/words.json'], words: [], holds: [], reason: 'próba' }; } }), 'Tiltott projekt fájlja', 'kivétel');
  });
});

describe('a rossz jelölt körülményei', () => {
  it('nem a mostani éles verzióra épül', () => stopped(gate({ from: old, base: old }), 'HIBA      Az éles verzióra épül', live));
  it('nem az alapjának a folytatása', () => stopped(gate({ from: old, base: live }), 'Nem tekerhető előre'));
  it('a CI még nem futott le rajta', () => stopped(gate({ change: d => { d.tests = []; } }), 'hiányzik  Teljes CI'));
  it('a zöld CI egy korábbi commité', () => stopped(gate({ commits: [[good, TRAILER], [{ 'index.html': 'uj' }, TRAILER]], change: (d, r, { shas }) => { d.tests[0].commit = shas[0]; } }), 'hiányzik  Teljes CI'));
  it('a CI elbukott', () => stopped(gate({ change: d => { d.tests[0].result = 'bukott'; d.tests[0].browser = [4, 1, 0]; } }), 'HIBA      Teljes CI'));
  it('a CI-ből hiányzik egy tesztcsoport', () => stopped(gate({ change: d => { delete d.tests[0].security; } }), 'hiányzik  Teljes CI'));
  it('nincs jóváhagyás; a fejlesztési engedély nem az', () => stopped(gate({ change: (d, r) => { r.approval = null; } }), 'hiányzik  Jóváhagyás', 'A fejlesztési engedély nem az'));
  it('a jóváhagyás egy másik commitra szól', () => stopped(gate({ change: (d, r) => { r.approval.commit = live; } }), 'HIBA      Jóváhagyás'));
  it('a jóváhagyás nem nevez meg commitot', () => stopped(gate({ change: (d, r) => { delete r.approval.commit; } }), 'Nyilvántartás', 'commit és hatókör kell'));
  it('a jóváhagyás után új commit került az ágra', () => {
    stopped(gate({ change: (d, r, { branch }) => { commit({ 'index.html': 'később' }, TRAILER); g('push', '-q', 'origin', branch); } }), 'HIBA      Jelölt');
  });
  it('az ág nincs fent a GitHubon', () => stopped(gate({ push: false }), 'HIBA      Jelölt', 'nincs a GitHubon'));
  it('hibás nyilvántartás', () => stopped(gate({ change: d => { d.tasks[0].tests = []; } }), 'HIBA      Nyilvántartás'));
  it('ha a GitHub nem érhető el, a kapu zárva marad', () => {
    stopped(gate({ offline: true }), 'ismeretlen  Az éles verzióra épül');
  });
  it('a rossz jelöltre a GitHubon is hiba kerül, a hiányosra várakozás', () => {
    expect(gate({ commits: [[good, 'Gyors javítás']], args: ['--ci'] }).out).toContain('state=failure');
    expect(gate({ change: (d, r) => { r.approval = null; }, args: ['--ci'] }).out).toContain('state=pending');
  });
  it('a kiadás nevébe írt sortörés nem adhat hozzá saját állapotsort', () => {
    const lines = gate({ change: (d, r) => { r.id = 'V1\nstate=success'; }, args: ['--ci'] }).out.trim().split('\n');
    expect(lines).toHaveLength(3);
    expect(lines.filter(l => l.startsWith('state='))).toEqual(['state=failure']);
  });
});
