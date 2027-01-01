// A nyilvántartás ellenőrzője: azonosítók, hivatkozások, állapotok, tesztek, kiadási besorolás, magánadat, és hogy minden
// commitnak van feladata. Használat: npm run admin:check
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { STATUS, RELEASE_CLASS, TYPE, parseTrailers, tasksOfCommit, commitsOfTask, approvalValid, guardValid, dayOf } from '../admin/js/derive.js';
import { ROOT, readData, hasCommit, isAncestor, commitsBetween } from './admin-git.mjs';
import { EXCEPTION_PROJECT, NEVER, NEVER_WORD } from './release-guard.mjs';

const ID = /^(LL-\d{3,}|HB-\d{2,})$/, DAY = /^\d{4}-\d{2}-\d{2}$/, SHA = /^[0-9a-f]{7}$/;
const PRIVATE = [[/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'e-mail-cím'], [/gh[pousr]_[A-Za-z0-9]{16,}|github_pat_\w+|AIza[\w-]{20,}|sk-[\w-]{16,}|-----BEGIN|eyJ[\w-]{10,}\.[\w-]+\./, 'kulcsnak látszó szöveg']];
// Ebből a három commitból kimaradt a „Feladat:” sor. Feltöltött előzményt nem írunk át, ezért a felhasználó 2027-01-01-i döntése szerint
// név szerint csak ezek mentesülnek; a feladatukat a nyilvántartás `commits` mezője adja. Más commit nem kerülhet ide.
export const NO_TRAILER = ['7a94a58', '56f7617', 'bda1eeb'];
const LANGS = ['japan', 'angol', 'spanyol'], PRIORITY = ['magas', 'kozepes', 'alacsony'];

export function checkData(data, { fileExists = () => true } = {}) {
  const errors = [], err = (where, text) => errors.push(`${where}: ${text}`);
  const { projects, roadmap, tasks, worklog, releases, tests, history, activity } = data;
  const dup = (list, key, where) => { const seen = new Set(); for (const x of list) { const k = key(x); if (seen.has(k)) err(where, `kétszer szerepel: ${k}`); seen.add(k); } };
  const project = new Map(projects.map(p => [p.id, p])), task = new Map(tasks.map(t => [t.id, t])), milestone = new Map(roadmap.map(m => [m.id, m]));
  const passed = new Set(tests.filter(t => t.result === 'sikeres').map(t => t.commit)), held = new Set(releases.holds.map(h => h.task));
  dup(projects, p => p.id, 'projects'); dup(roadmap, m => m.id, 'roadmap'); dup(tasks, t => t.id, 'tasks'); dup(history, h => h.version, 'history'); dup(worklog, w => `${w.date} ${w.task}`, 'worklog'); dup(tests, t => t.run, 'tests'); dup(activity, a => a.date, 'activity');
  for (const h of history) if (!h.first || h.first > h.date || (h.deployed && h.first > h.deployed)) err(`verzió ${h.version}`, 'az első commit nem lehet későbbi az utolsónál vagy az élesítésnél');
  for (const a of activity) if (!DAY.test(a.date) || !Number.isInteger(a.commits) || a.commits < 1) err(`aktivitás ${a.date}`, 'nap és pozitív darabszám kell');

  for (const m of roadmap) {
    if (!project.has(m.project)) err(m.id, `ismeretlen projekt: ${m.project}`);
    for (const d of m.dependsOn) if (!milestone.has(d)) err(m.id, `ismeretlen függőség: ${d}`);
    if (m.spec && !fileExists(m.spec)) err(m.id, `nincs ilyen fájl: ${m.spec}`);
  }
  for (const t of tasks) {
    const e = text => err(t.id, text), done = t.status === 'kesz', p = project.get(t.project);
    if (!ID.test(t.id)) e('hibás azonosító');
    for (const [k, map] of [['type', TYPE], ['status', STATUS], ['release', RELEASE_CLASS]]) if (!Object.hasOwn(map, t[k])) e(`ismeretlen ${k}: ${t[k]}`);
    if (!PRIORITY.includes(t.priority)) e(`ismeretlen priority: ${t.priority}`);
    if (!t.title || !t.why) e('a cím és az ok kötelező');
    if (!p) { e(`ismeretlen projekt: ${t.project}`); continue; }
    for (const a of t.affects) if (!LANGS.includes(a)) e(`ismeretlen érintett nyelv: ${a}`);
    if (p.releasable && !t.affects.length) e('hiányzik, melyik nyelvet érinti');
    if (!p.releasable && t.release !== 'kizart') e(`a(z) ${p.name} projekt nem adható ki, a besorolás csak „kizart” lehet`);
    if (p.releasable && t.release === 'kizart') e('kiadható projekt feladata nem lehet „kizart”');
    if ((t.release === 'kulon-dontes') !== held.has(t.id)) e('a külön döntésre váró feladatok és a zárolt fájlok listája eltér');
    if (t.milestone && !milestone.has(t.milestone)) e(`ismeretlen mérföldkő: ${t.milestone}`);
    if (t.milestone && milestone.get(t.milestone)?.project !== t.project) e('a mérföldkő más projekthez tartozik');
    for (const d of t.dependsOn) { if (!task.has(d)) e(`ismeretlen függőség: ${d}`); else if (done && task.get(d).status !== 'kesz') e(`kész, de a függősége nem: ${d}`); }
    if (!DAY.test(t.opened)) e('hiányzik a kezdés napja');
    if (done !== DAY.test(t.closed)) e(done ? 'kész, de nincs lezárási napja' : 'nincs kész, de van lezárási napja');
    if (done && t.closed < t.opened) e('előbb zárult le, mint ahogy elkezdődött');
    if (done && t.subtasks.some(s => !s.done)) e('kész, de van nyitott részfeladata');
    if (done && !t.tests.length) e('kész, de nincs teszteredménye');
    if ((t.status === 'blokkolt') !== !!t.blocker) e('a blokkolt állapothoz ok kell, máshoz nem');
    for (const c of t.commits) if (!SHA.test(c)) e(`hibás commitazonosító: ${c}`);
    dup(t.commits, c => c, t.id);
    for (const r of t.tests) {
      if (r.source === 'ci') { if (!passed.has(r.commit)) e(`nincs sikeres CI-eredmény ehhez: ${r.commit}`); }
      else if (r.source === 'kezi') { if (!r.name || !r.result || !DAY.test(r.date)) e('a kézi próbának név, nap és eredmény kell'); }
      else if (r.source === 'helyi') { if (!Array.isArray(r.vitest) || !DAY.test(r.date)) e('a helyi tesztnek nap és számok kellenek'); else if (Object.values(r).some(v => Array.isArray(v) && v[1])) e('a helyi tesztben van sikertelen'); }
      else e(`ismeretlen tesztforrás: ${r.source}`);
    }
    for (const d of t.docs) if (!fileExists(d)) e(`nincs ilyen fájl: ${d}`);
  }
  const state = new Map(), walk = id => { if (state.get(id) === 2 || !task.has(id)) return; if (state.get(id) === 1) { err(id, 'körbe érő függőség'); return; } state.set(id, 1); task.get(id).dependsOn.forEach(walk); state.set(id, 2); };
  tasks.forEach(t => walk(t.id));

  for (const w of worklog) {
    const t = task.get(w.task), where = `napló ${w.date} ${w.task}`;
    if (!t) { err(where, 'ismeretlen feladat'); continue; }
    if (!DAY.test(w.date)) err(where, 'hibás dátum');
    if (!w.summary?.length || w.summary.some(s => !s)) err(where, 'üres összefoglaló');
    if (w.date < t.opened || (t.closed && w.date > t.closed)) err(where, 'a feladat napjain kívül esik');
  }
  for (const t of tasks) if (t.status === 'kesz' && !worklog.some(w => w.task === t.id)) err(t.id, 'kész, de nincs róla napló');
  for (const h of releases.holds) if (!task.has(h.task) || !h.paths.length || !h.reason) err(`zárolás ${h.id}`, 'feladat, útvonal és ok kell');
  dup(releases.releases, r => r.id, 'kiadások');
  // A fejlesztési engedély külön típus: feladatra szól, commitra és kiadásra soha
  for (const p of releases.permits) {
    const where = `engedély ${p.date} ${p.tasks?.join(', ')}`;
    if (!DAY.test(p.date) || !p.tasks?.length || !p.scope) err(where, 'nap, feladat és hatókör kell');
    for (const id of p.tasks || []) if (!task.has(id)) err(where, `ismeretlen feladat: ${id}`);
    if (['commit', 'release', 'candidate'].some(k => k in p)) err(where, 'a fejlesztési engedély nem szólhat kiadásra');
  }
  for (const r of releases.releases) {
    for (const p of r.allow) if (!project.get(p)?.releasable) err(r.id, `nem kiadható projekt az engedélyezettek között: ${p}`);
    for (const c of [r.base, r.candidate, r.rollback, ...Object.entries(r.ported).flat(), ...r.own]) if (c && !SHA.test(c)) err(r.id, `hibás commitazonosító: ${c}`);
    if (!/^V\d+(\.\d+)+$/.test(r.id)) err(r.id, 'a kiadás neve V és a verziószám');
    if (!/^release\/[\w.-]+$/.test(r.branch || '')) err(r.id, 'a kiadásnak saját release/ ága van, a neve kell');
    if (r.approval && (!DAY.test(r.approval.date) || !r.approval.scope || !SHA.test(r.approval.commit))) err(r.id, 'a jóváhagyásnak nap, commit és hatókör kell');
    if (r.started && !r.approval) err(r.id, 'jóváhagyás nélkül indult el');
    // indulás előtt a felület és a kapu szól; elindított kiadásnál már maga a nyilvántartás hibás
    else if (r.started && !approvalValid(r)) err(r.id, 'más commit jóváhagyásával indult el');
    else if (r.started && r.approval.date > r.started) err(r.id, 'a jóváhagyása előtt indult el');
    if (r.started && !guardValid(r)) err(r.id, 'a kiadási őr engedélye nélkül indult el');
    if (r.exceptions) checkException(r.id, r.exceptions);
  }
  // A kiadási őr kivétele: csak pontos fájlnevek, csak a fejlesztői eszköz szavai, létező zárolás
  function checkException(id, { files = [], words = [], holds = [], reason }) {
    if (!files.length || !reason) err(id, 'a kivételhez fájlnevek és ok kell');
    for (const f of files) if (!/^([\w-][\w.-]*\/)*[\w-][\w.-]*\.\w+$/.test(f)) err(id, `a kivétel nem pontos fájlnév: ${f}`); else if (NEVER.test(f)) err(id, `erre nem adható kivétel: ${f}`);
    dup(files, f => f, id);
    for (const w of words) if (w === NEVER_WORD || !project.get(EXCEPTION_PROJECT)?.words.includes(w)) err(id, `erre a szóra nem adható kivétel: ${w}`);
    for (const h of holds) if (!releases.holds.some(x => x.id === h)) err(id, `ismeretlen zárolás a kivételben: ${h}`);
  }
  const scan = (value, where) => {
    if (typeof value === 'string') { for (const [re, name] of PRIVATE) if (re.test(value)) err(where, `${name} van benne`); }
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) scan(v, `${where}.${k}`);
  };
  for (const [name, value] of Object.entries(data)) if (!(value instanceof Set)) scan(value, name);
  return errors;
}

// A git-előzménnyel együtt: csak teljes előzménynél fut (a GitHub Actions sekély másolatában nem)
export function checkCommits(data, commits, ancestor = isAncestor) {
  const errors = [], bySha = new Map(commits.map(c => [c.sha, c])), from = commits.findIndex(c => c.sha === data.settings.trailersFrom);
  commits.forEach((c, i) => {
    const ids = parseTrailers(c.message).tasks;
    for (const id of ids) if (!data.tasks.some(t => t.id === id)) errors.push(`${c.sha}: ismeretlen feladatra hivatkozik: ${id}`);
    if (from >= 0 && i > from && !ids.length && !NO_TRAILER.includes(c.sha)) errors.push(`${c.sha}: nincs „Feladat:” sora`);
    else if (!tasksOfCommit(c, data.tasks).length) errors.push(`${c.sha}: nincs feladata (${c.subject})`);
    // ami nem puszta leírás, arról aznap naplóbejegyzés is kell, így a napló nem maradhat el
    if (!c.docsOnly && c.date) for (const t of tasksOfCommit(c, data.tasks)) if (!data.worklog.some(w => w.task === t.id && w.date === dayOf(c.date))) errors.push(`${c.sha}: a(z) ${t.id} feladatnak nincs naplója ezen a napon: ${dayOf(c.date)}`);
  });
  // a csak kiadási ágon létező commit is ismert, ha a kiadás bejegyzése név szerint felsorolja
  const released = new Set(data.releases.releases.flatMap(r => [...Object.keys(r.ported), ...r.own]));
  for (const t of data.tasks) {
    for (const s of t.commits) if (!bySha.has(s) && !released.has(s)) errors.push(`${t.id}: ismeretlen commit: ${s}`);
    const list = commitsOfTask(t, commits).filter(s => bySha.has(s)), docs = list.length && list.every(s => bySha.get(s).docsOnly);
    if (t.status === 'kesz' && list.length && t.release !== 'kizart' && docs !== (t.release === 'csak-leiras')) errors.push(`${t.id}: a besorolása ${t.release}, de a commitjai ${docs ? 'csak leírást' : 'nem csak leírást'} érintenek`);
    for (const r of t.tests.filter(r => r.source === 'ci')) for (const s of list) if (!ancestor(s, r.commit)) errors.push(`${t.id}: a(z) ${r.commit} CI-eredménye nem tartalmazza ezt: ${s}`);
  }
  // commit nélkül a kiadott feladat nem látszana élesnek
  for (const r of data.releases.releases) if (r.started) for (const t of data.tasks) if (r.guard?.tasks?.includes(t.id) && !commitsOfTask(t, commits).length) errors.push(`${t.id}: a ${r.id} kiadásban van, de egy commitja sincs felsorolva`);
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = readData(), errors = checkData(data, { fileExists: f => existsSync(ROOT + f) });
  let commits = null;
  if (hasCommit(data.settings.start)) { commits = commitsBetween(data.settings.start, 'HEAD'); errors.push(...checkCommits(data, commits)); }
  for (const e of errors) console.error('  ' + e);
  console.log(errors.length ? `Nyilvántartás: ${errors.length} hiba` : `Nyilvántartás: rendben. ${data.tasks.length} feladat, ${data.worklog.length} naplóbejegyzés, ${commits ? `${commits.length} commit, mindnek van feladata` : 'a commitok ellenőrzése a teljes git-előzmény nélkül kimaradt'}.`);
  process.exit(errors.length ? 1 : 0);
}
