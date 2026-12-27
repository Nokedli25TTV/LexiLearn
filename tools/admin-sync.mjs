// A központ GitHub-pillanatképe (admin/data/github.json, nem kerül a repóba) és a CI tesztszámai.
// Használat: node tools/admin-sync.mjs [--tests]
// A GitHubot csak ez a program hívja, a böngésző soha: a bejelentkezett gh-val, vagy a GITHUB_TOKEN-nel, vagy azok nélkül.
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { short, tasksOfCommit, isDocsOnly } from '../admin/js/derive.js';
import { EXCEPTION_PROJECT as TOOL } from './release-guard.mjs';
import { ROOT, readData, git, tryGit, hasCommit, commitsBetween, filesAt } from './admin-git.mjs';

const run = promisify(execFile), OUT = ROOT + 'admin/data/github.json';
const RESULT = { success: 'sikeres', failure: 'bukott', timed_out: 'bukott', cancelled: 'megszakitva' };

export function client(repo) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const viaGh = async path => (await run('gh', ['api', `repos/${repo}/${path}`], { maxBuffer: 1 << 28, encoding: 'utf8', timeout: 30000 })).stdout;
  const viaFetch = async path => {
    const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'fejlesztoi-kozpont', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`GitHub: ${res.status}`);
    return res.text();
  };
  let useGh = true;
  return async path => { if (useGh) { try { return await viaGh(path); } catch { useGh = false; } } return viaFetch(path); };
}

const ciOf = r => r && { run: r.id, commit: short(r.head_sha), result: r.status === 'completed' ? RESULT[r.conclusion] || r.conclusion : 'fut', date: r.created_at };
const versionAt = ref => { const text = tryGit('show', `${ref}:package.json`); return text ? JSON.parse(text).version : null; };

// A mentett adat formájához tartozó fájlok, fajtánként (Technika oldal)
const STORAGE = [['helyi mentés', /^js\/core\/(storage|local-store)\.js$/], ['felhő és összefésülés', /^(js\/app\/cloud-store\.js|js\/core\/merge\.js|firebase-sync\.js)$/], ['mentésfájl', /^(js\/core\/backup\.js|recover\.html)$/], ['Firestore-szabály', /^firestore\.rules$/]];
export const storageKinds = files => STORAGE.filter(([, re]) => files.some(f => re.test(f))).map(([name]) => name);

// Hatosával: a GitHub egyszerre indított sok kérést visszautasíthat
async function inParts(list, fn, size = 6) { const out = []; for (let i = 0; i < list.length; i += size) out.push(...await Promise.all(list.slice(i, i + size).map(fn))); return out; }

// Minden ág, és hogy a fő ághoz képest hány commit van csak rajta, illetve hány hiányzik róla. Ami az előző letöltés óta
// nem változott, azt nem kéri le újra: bejelentkezés nélkül a GitHub óránként 60 kérést enged.
export async function branchList(get, main, prev = null, dates = new Map()) {
  const old = new Map((prev?.refs?.base === main.commit ? prev.refs.list : []).map(r => [`${r.name} ${r.commit}`, r]));
  const list = await inParts((await get('branches?per_page=100')).filter(b => b.name !== main.name), async b => {
    const commit = short(b.commit.sha), same = old.get(`${b.name} ${commit}`);
    if (same) return same;
    const c = await get(`compare/${encodeURIComponent(main.name)}...${encodeURIComponent(b.name)}?per_page=1`);
    // ha nincs rajta új commit, a közös pont maga az ág vége
    const date = dates.get(commit) || (c.ahead_by ? (await get(`commits/${b.commit.sha}`)).commit : c.merge_base_commit.commit).committer?.date || dates.get(commit);
    return { name: b.name, commit, date, ahead: c.ahead_by, behind: c.behind_by };
  });
  return { base: main.commit, list: list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name))) };
}

// A main védelme: a rá érvényes szabályok és a kötelező ellenőrzések neve. A hibás válasz null, nem „nincs védelem”
export async function protectionAt(get, name) {
  const rules = await get(`rules/branches/${encodeURIComponent(name)}`).catch(() => null);
  if (!Array.isArray(rules)) return null;
  return { rules: [...new Set(rules.map(r => r.type))], checks: [...new Set(rules.filter(r => r.type === 'required_status_checks').flatMap(r => r.parameters?.required_status_checks || []).map(c => c.context))] };
}
// Mit változtat a legutóbbi kiadás az alapjához képest: ezt kell látni a jóváhagyás előtt
function changesOf(r) {
  if (!r?.candidate || !hasCommit(r.base) || !hasCommit(r.candidate)) return null;
  const list = git('-c', 'core.quotepath=off', 'diff', '--name-status', '--no-renames', r.base, r.candidate).split('\n').filter(Boolean).map(l => l.split('\t'));
  return { id: r.id, candidate: r.candidate, total: list.length, files: list.slice(0, 200).map(([kind, file]) => ({ kind, file })) };
}

export async function buildSnapshot(data, api, { now = new Date(), prev = null } = {}) {
  const { settings: s, tasks, releases, projects } = data;
  const get = async path => JSON.parse(await api(path)), enc = encodeURIComponent;
  const branch = async (name, label) => {
    const [b, runs] = await Promise.all([get(`branches/${enc(name)}`), get(`actions/runs?branch=${enc(name)}&per_page=20`)]);
    const own = runs.workflow_runs.filter(r => r.path?.endsWith('check.yml'));
    return { label, name, commit: short(b.commit.sha), date: b.commit.commit.committer.date, version: versionAt(short(b.commit.sha)), ci: ciOf(own[0]) || null };
  };
  const [live, dev, deployments] = await Promise.all([branch(s.liveBranch, 'Éles'), branch(s.devBranch, 'Fejlesztői'), get('deployments?environment=github-pages&per_page=100')]);
  // élesnek az számít, amit a GitHub Pages sikeresen kiszolgált, nem az ág vége
  let deployed = null;
  for (const d of deployments) { const st = await get(`deployments/${d.id}/statuses?per_page=1`); if (st[0]?.state === 'success') { deployed = d; break; } }
  const liveSha = deployed ? short(deployed.sha) : live.commit, history = hasCommit(s.start);
  const head = history ? commitsBetween(s.start, 'HEAD') : [], ours = new Set(head.map(c => c.sha)), ports = new Set(releases.releases.flatMap(r => Object.keys(r.ported)));
  const tool = (projects.find(p => p.id === TOOL)?.paths || []).map(p => new RegExp(p)), toolOnly = files => files.length > 0 && files.every(f => isDocsOnly([f]) || tool.some(re => re.test(f)));
  const slim = ({ sha, date, subject, message, files, docsOnly }) => ({ sha, date, subject, message: message.split('\n').filter(l => /^(Feladat|Átvezetve):/.test(l)).join('\n'), docsOnly, ...(!docsOnly && toolOnly(files) ? { toolOnly: true } : {}), ...(storageKinds(files).length ? { storage: storageKinds(files) } : {}) });
  // a nyilvántartott kiadások átfutásához: az első commitjuk és az élesítésük ideje
  const shipped = r => {
    const own = r.candidate && hasCommit(r.base) && hasCommit(r.candidate) ? commitsBetween(r.base, r.candidate) : [], up = deployments.filter(d => short(d.sha) === r.candidate).at(-1);
    return { version: r.id.replace(/^V/, ''), commits: own.length, first: own.map(c => new Date(c.date).toISOString()).sort()[0] || null, deployed: up?.created_at || null };
  };
  return {
    at: now.toISOString(),
    live: { commit: liveSha, version: versionAt(liveSha), date: deployed?.created_at || null, commits: history && hasCommit(liveSha) ? git('rev-list', '--abbrev-commit', '--abbrev=7', `${s.start}..${liveSha}`).split('\n').filter(Boolean) : [] },
    branches: [live, dev],
    local: { commit: short(git('rev-parse', 'HEAD')), unpushed: history && hasCommit(dev.commit) ? commitsBetween(dev.commit, 'HEAD').length : null },
    commits: head.map(slim),
    // a kiadási ágakon született, a fejlesztői ágon nem szereplő commitok; az átvezetett példány nem új munka
    releaseCommits: history && hasCommit(liveSha) ? commitsBetween(s.start, liveSha).filter(c => !ours.has(c.sha) && !ports.has(c.sha)).map(slim) : [],
    shipped: releases.releases.map(shipped),
    changes: changesOf(releases.releases.at(-1)),
    protection: await protectionAt(get, s.liveBranch),
    refs: await branchList(get, live, prev, new Map([[dev.commit, dev.date]])),
    unlinked: head.filter(c => !tasksOfCommit(c, tasks).length).map(({ sha, subject }) => ({ sha, subject })),
    holds: releases.holds.map(h => ({ id: h.id, files: filesAt('HEAD').filter(f => h.paths.some(p => new RegExp(p).test(f))) }))
  };
}

// A CI naplójából a tesztszámok: [sikeres, sikertelen, kihagyott]
export function parseLog(text) {
  const t = text.replace(/\x1b\[[0-9;]*m/g, ''), out = {}, v = /Tests\s+(?:(\d+) failed \| )?(\d+) passed(?: \| (\d+) skipped)?/.exec(t);
  if (v) out.vitest = [+v[2], +(v[1] || 0), +(v[3] || 0)];
  for (const [k, re] of [['browser', /Böngészős ellenőrzés: (\d+)\/(\d+)/], ['offline', /offline működése: (\d+)\/(\d+)/], ['security', /Biztonsági ellenőrzés: (\d+)\/(\d+)/], ['rules', /Firestore-szabályok: (\d+)\/(\d+)/]]) {
    const m = re.exec(t); if (m) out[k] = [+m[1], m[2] - m[1], 0];
  }
  return out;
}

export async function newTests(data, api) {
  const known = new Set(data.tests.map(t => t.run)), { workflow_runs: runs } = JSON.parse(await api('actions/runs?per_page=100'));
  const todo = runs.filter(r => r.path?.endsWith('check.yml') && r.status === 'completed' && !known.has(r.id));
  const rows = await Promise.all(todo.map(async r => {
    const row = { commit: short(r.head_sha), source: 'ci', run: r.id, date: r.created_at, branch: r.head_branch, result: RESULT[r.conclusion] || r.conclusion };
    if (row.result === 'megszakitva') return row;
    const { jobs } = JSON.parse(await api(`actions/runs/${r.id}/jobs`));
    for (const j of jobs) Object.assign(row, parseLog(await api(`actions/jobs/${j.id}/logs`)));
    return row;
  }));
  return rows.sort((a, b) => (a.date < b.date ? -1 : 1));
}

export const readSnapshot = (file = OUT) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };
// Csak a teljes, sikeres letöltés írja felül a fájlt: hálózat nélkül a legutóbbi adat marad, a saját idejével
export async function sync({ data = readData(), api = client(data.settings.repo), file = OUT } = {}) {
  const snapshot = await buildSnapshot(data, api, { prev: readSnapshot(file) });
  writeFileSync(file, JSON.stringify(snapshot) + '\n');
  return snapshot;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.includes('--tests')) {
      const data = readData(), rows = await newTests(data, client(data.settings.repo));
      if (rows.length) writeFileSync(ROOT + 'admin/data/tests.json', '[\n' + [...data.tests, ...rows].map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n');
      console.log(`CI-eredmények: ${rows.length} új`);
    }
    const s = await sync();
    console.log(`GitHub-adat frissítve. Éles: ${s.live.version || '?'} (${s.live.commit}), fejlesztői ág: ${s.branches[1].commit}, CI: ${s.branches[1].ci?.result || 'nincs adat'}`);
  } catch (e) { console.error(`A GitHub-adat nem frissült: ${e.message}`); process.exit(1); }
}
