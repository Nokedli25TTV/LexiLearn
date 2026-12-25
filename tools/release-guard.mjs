// Kiadási őr: minden commitról igazolást kér, hogy engedélyezett projekt feladatához tartozik, és a zárt fájlokat is keresi.
// Használat: node tools/release-guard.mjs [--release V13.178] [--ref <commit>] [--write] [--strict]
// Alapból csak figyelmeztet (a kilépési kód 0); a --strict hibakóddal áll meg. A --write az eredményt a releases.json-ba írja.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tasksOfCommit, commitsOfTask, contains, isDocsOnly, short } from '../admin/js/derive.js';
import { ROOT, readData, hasCommit, isAncestor, commitsBetween, filesAt, grepAt } from './admin-git.mjs';

const matches = (file, patterns) => patterns.some(p => new RegExp(p, 'i').test(file));

// Egy kiadás szűk kivétele (release.exceptions): { files, words, holds, reason }. Csak a név szerint felsorolt fájlokra hat, és csak
// a fejlesztői eszköz meg a megnevezett zárolás tiltását oldja fel. Más projektet és a nyilvántartás adatát semmilyen kivétel nem engedi ki.
export const EXCEPTION_PROJECT = 'eszkoz', NEVER = /^(admin\/(?!(index\.html|css\/.+\.css|js\/.+\.js)$)|tools\/|tests\/admin\/)/, NEVER_WORD = 'admin/data';

export function evaluateGuard({ commits, files, grep, release, data }) {
  const { tasks, projects, releases } = data, allow = new Set(release.allow), own = new Set(release.own || []), problems = [];
  const ex = { files: [], words: [], holds: [], ...release.exceptions }, used = new Set();
  const named = f => ex.files.includes(f) && !NEVER.test(f) && !!used.add(f);
  // a feloldott zárolás feladata a többihez hasonlóan csak lezárva mehet ki
  const kept = releases.holds.filter(h => !ex.holds.includes(h.id)), held = new Set(kept.map(h => h.task)), holdPaths = kept.flatMap(h => h.paths);
  const add = (kind, item, text) => problems.push({ kind, item, text });
  // 1. nyilvántartás
  for (const c of commits) {
    if (own.has(c.sha)) continue;
    const found = tasksOfCommit(c, tasks, release);
    if (!found.length) { add('feladat-nelkul', c.sha, c.subject); continue; }
    const other = found.filter(t => !allow.has(t.project));
    if (other.length) add('tiltott-projekt', c.sha, `${other.map(t => t.id).join(', ')}: ${c.subject}`);
    // félretett munka commitja csak akkor maradhat az előzményben, ha kizárólag a zárolt fájlokhoz nyúlt
    else if (found.some(t => held.has(t.id)) && !c.files.every(f => matches(f, holdPaths))) add('zarolt-commit', c.sha, c.subject);
    // kiadni csak lezárt, tesztelt feladatot lehet; a puszta leírás nem változtat az appon
    const unfinished = found.filter(t => t.status !== 'kesz' && !held.has(t.id));
    if (!other.length && unfinished.length && !isDocsOnly(c.files)) add('befejezetlen', c.sha, `${unfinished.map(t => t.id).join(', ')}: ${c.subject}`);
  }
  // 2. útvonal
  for (const p of projects.filter(p => !allow.has(p.id))) for (const f of files) if (matches(f, p.paths) && !(p.id === EXCEPTION_PROJECT && named(f))) add('tiltott-fajl', f, p.name);
  for (const h of releases.holds) for (const f of files) if (matches(f, h.paths) && !(ex.holds.includes(h.id) && named(f))) add('zarolt-fajl', f, h.title);
  // 3. szöveg az app fájljaiban
  for (const p of projects.filter(p => !allow.has(p.id))) {
    const words = p.words.filter(w => w === NEVER_WORD || !ex.words.includes(w)), free = p.id === EXCEPTION_PROJECT && words.length < p.words.length;
    const still = free ? new Set(grep(words)) : null;
    for (const f of grep(p.words)) if (!(free && !still.has(f) && named(f))) add('tiltott-szoveg', f, p.name);
  }
  for (const f of ex.files) if (!used.has(f)) add('folosleges-kivetel', f, 'erre a fájlra nem kell vagy nem adható kivétel');
  const shas = new Set(commits.map(c => c.sha));
  const covered = tasks.filter(t => allow.has(t.project) && !held.has(t.id) && t.status === 'kesz').filter(t => {
    const list = commitsOfTask(t, commits).filter(s => !data.docsOnly?.has(s));
    return list.length && list.every(s => contains(shas, s, release.ported));
  }).map(t => t.id);
  return { ok: !problems.length, commits: commits.length, problems, tasks: covered };
}

export function runGuard(data, release, ref = release.candidate) {
  if (!hasCommit(ref)) return null;
  const { start, devBranch } = data.settings, head = hasCommit(devBranch) ? devBranch : 'HEAD';
  const docsOnly = new Set(commitsBetween(start, head).filter(c => c.docsOnly).map(c => c.sha));
  const result = evaluateGuard({ commits: commitsBetween(release.base, ref), files: filesAt(ref), grep: w => grepAt(ref, w), release, data: { ...data, docsOnly } });
  if (!isAncestor(release.base, ref)) { result.ok = false; result.problems.unshift({ kind: 'nem-eloretekerheto', item: short(ref), text: `nem a(z) ${release.base} folytatása` }); }
  return { ...result, candidate: short(ref) };
}

export const KIND = {
  'feladat-nelkul': 'Nincs feladata', 'tiltott-projekt': 'Tiltott projekt commitja', 'zarolt-commit': 'Zárolt munka más fájlt is érint', befejezetlen: 'Le nem zárt feladat commitja',
  'tiltott-fajl': 'Tiltott projekt fájlja', 'zarolt-fajl': 'Külön döntésre váró fájl', 'tiltott-szoveg': 'Tiltott projekt szövege az app-kódban', 'nem-eloretekerheto': 'Nem tekerhető előre',
  'folosleges-kivetel': 'Érvénytelen vagy fölösleges kivétel'
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
  const data = readData(), id = arg('--release'), release = id ? data.releases.releases.find(r => r.id === id) : data.releases.releases.at(-1);
  if (!release) { console.error(`Nincs ilyen kiadás: ${id}`); process.exit(2); }
  const ref = arg('--ref') || release.candidate, r = runGuard(data, release, ref);
  if (!r) { console.error(`A(z) ${ref} commit nincs ezen a gépen.`); process.exit(2); }
  console.log(`${release.id}, jelölt: ${r.candidate}, ${r.commits} commit, engedélyezett: ${release.allow.join(', ')}`);
  for (const kind of Object.keys(KIND)) {
    const list = r.problems.filter(p => p.kind === kind);
    if (!list.length) continue;
    console.log(`  ${KIND[kind]}: ${list.length}`);
    for (const p of list.slice(0, 8)) console.log(`    ${p.item}  ${p.text}`);
    if (list.length > 8) console.log(`    és még ${list.length - 8}`);
  }
  if (release.exceptions) console.log(`  Kivétel ebben a kiadásban, név szerint: ${release.exceptions.files.length} fájl. ${release.exceptions.reason}`);
  console.log(r.ok ? `Rendben: ${r.tasks.length} kész feladat van benne, tiltott vagy zárolt tartalom nincs.` : `Figyelem: ${r.problems.length} tétel miatt nem adható ki.`);
  if (process.argv.includes('--write')) {
    if (r.candidate !== release.candidate) { console.error('A --write csak a nyilvántartott jelöltre használható.'); process.exit(2); }
    release.guard = { at: new Date().toISOString(), candidate: r.candidate, commits: r.commits, ok: r.ok, problems: r.problems, tasks: r.tasks };
    writeFileSync(ROOT + 'admin/data/releases.json', JSON.stringify(data.releases, null, 2) + '\n');
  }
  if (!r.ok && process.argv.includes('--strict')) process.exit(1);
}
