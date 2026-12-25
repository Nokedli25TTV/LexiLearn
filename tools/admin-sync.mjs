// A központ GitHub-pillanatképe (admin/data/github.json, nem kerül a repóba) és a CI tesztszámai.
// Használat: node tools/admin-sync.mjs [--tests]
// A GitHubot csak ez a program hívja, a böngésző soha: a bejelentkezett gh-val, vagy a GITHUB_TOKEN-nel, vagy azok nélkül.
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { short, tasksOfCommit } from '../admin/js/derive.js';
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

export async function buildSnapshot(data, api, now = new Date()) {
  const { settings: s, tasks, releases } = data;
  const get = async path => JSON.parse(await api(path)), enc = encodeURIComponent;
  const branch = async (name, label) => {
    const [b, runs] = await Promise.all([get(`branches/${enc(name)}`), get(`actions/runs?branch=${enc(name)}&per_page=20`)]);
    const own = runs.workflow_runs.filter(r => r.path?.endsWith('check.yml'));
    return { label, name, commit: short(b.commit.sha), date: b.commit.commit.committer.date, version: versionAt(short(b.commit.sha)), ci: ciOf(own[0]) || null };
  };
  const [live, dev, deployments] = await Promise.all([branch(s.liveBranch, 'Éles'), branch(s.devBranch, 'Fejlesztői'), get('deployments?environment=github-pages&per_page=5')]);
  // élesnek az számít, amit a GitHub Pages sikeresen kiszolgált, nem az ág vége
  let deployed = null;
  for (const d of deployments) { const st = await get(`deployments/${d.id}/statuses?per_page=1`); if (st[0]?.state === 'success') { deployed = d; break; } }
  const liveSha = deployed ? short(deployed.sha) : live.commit, history = hasCommit(s.start);
  const head = history ? commitsBetween(s.start, 'HEAD') : [];
  return {
    at: now.toISOString(),
    live: { commit: liveSha, version: versionAt(liveSha), date: deployed?.created_at || null, commits: history && hasCommit(liveSha) ? git('rev-list', '--abbrev-commit', '--abbrev=7', `${s.start}..${liveSha}`).split('\n').filter(Boolean) : [] },
    branches: [live, dev],
    local: { commit: short(git('rev-parse', 'HEAD')), unpushed: history && hasCommit(dev.commit) ? commitsBetween(dev.commit, 'HEAD').length : null },
    commits: head.map(({ sha, date, subject, message, docsOnly }) => ({ sha, date, subject, message: message.split('\n').filter(l => /^(Feladat|Átvezetve):/.test(l)).join('\n'), docsOnly })),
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

export async function sync() {
  const data = readData();
  const snapshot = await buildSnapshot(data, client(data.settings.repo));
  writeFileSync(OUT, JSON.stringify(snapshot) + '\n');
  return snapshot;
}
export const readSnapshot = () => { try { return JSON.parse(readFileSync(OUT, 'utf8')); } catch { return null; } };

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
