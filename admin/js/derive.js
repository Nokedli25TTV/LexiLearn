// A nyilvántartásból és a GitHub-pillanatképből számolt állapotok. Tiszta függvények: a böngésző, az eszközök és a tesztek
// ugyanezt használják. Ami itt kiszámolható, azt a nyilvántartásba nem írjuk be kézzel.

export const STATUS = {
  tervezett: 'Tervezett', folyamatban: 'Folyamatban', teszteles: 'Tesztelés alatt', kesz: 'Kész', blokkolt: 'Blokkolt', felretett: 'Félretéve'
};
export const RELEASE_CLASS = { kiadhato: 'Kiadható', 'csak-leiras': 'Csak leírás', kizart: 'Kizárt', 'kulon-dontes': 'Külön döntésre vár' };
export const RELEASE_STATE = {
  'nincs-kiadando': 'Nincs kiadandó', 'nem-kesz': 'Tesztelésre vár', 'kiadasra-var': 'Kiadásra vár', jovahagyva: 'Jóváhagyva',
  'reszben-eles': 'Részben éles', eles: 'Éles', kizart: 'Kizárt', 'kulon-dontes': 'Külön döntésre vár'
};
export const TYPE = { fejlesztes: 'Fejlesztés', hiba: 'Hiba', tananyag: 'Tananyag', terv: 'Terv', teszt: 'Teszt', eszkoz: 'Eszköz', kiadas: 'Kiadás' };
export const PRIORITY = { magas: 'Magas', kozepes: 'Közepes', alacsony: 'Alacsony' };
export const RESULT = { sikeres: 'sikeres', bukott: 'elbukott', megszakitva: 'megszakítva', fut: 'fut' };

// A main ág szabályai a kötelező ellenőrzéseken túl: az előzménye nem írható át, és nem törölhető
export const MAIN_RULES = ['non_fast_forward', 'deletion'];

// A nyilvántartás kilenc fájlja, ebben a sorrendben
export const DATA_FILES = ['settings', 'projects', 'roadmap', 'tasks', 'worklog', 'releases', 'tests', 'history', 'activity'];

export const short = sha => String(sha || '').slice(0, 7);
export const isDocsOnly = files => files.length > 0 && files.every(f => /^(docs|admin\/data)\//.test(f) || /\.md$/.test(f));

// A commit üzenetének két sora: "Feladat: LL-001, HB-01" és "Átvezetve: d93afe9"
export function parseTrailers(message) {
  const list = name => [...String(message || '').matchAll(new RegExp(`^${name}:[ \\t]*(.+)$`, 'gm'))].flatMap(m => m[1].split(/[,\s]+/)).filter(Boolean);
  return { tasks: list('Feladat'), ported: list('Átvezetve').map(short) };
}

// Melyik feladathoz tartozik egy commit: az üzenete, a feladat commitlistája és a kiadás átvezetései szerint
export function tasksOfCommit(commit, tasks, release = null) {
  const sha = short(commit.sha), trailers = parseTrailers(commit.message), byId = new Map(tasks.map(t => [t.id, t]));
  const shas = new Set([sha, ...trailers.ported, ...(release?.ported?.[sha] ? [release.ported[sha]] : [])]);
  const found = new Map();
  for (const id of trailers.tasks) if (byId.has(id)) found.set(id, byId.get(id));
  for (const t of tasks) if (t.commits.some(c => shas.has(c))) found.set(t.id, t);
  return [...found.values()];
}

// A feladat minden committal: a nyilvántartásban felsoroltak és az üzenetükben rá hivatkozók
export function commitsOfTask(task, commits = []) {
  const linked = commits.filter(c => parseTrailers(c.message).tasks.includes(task.id)).map(c => short(c.sha));
  return [...new Set([...task.commits, ...linked])];
}

// Tartalmazza-e a hivatkozás (az éles vagy a jelölt commitjai) a commitot, közvetlenül vagy átvezetve
export function contains(refShas, sha, ported = {}) {
  if (refShas.has(sha)) return true;
  return Object.entries(ported).some(([to, from]) => from === sha && refShas.has(to));
}

// A jóváhagyás és az őr eredménye is egyetlen commitra szól: ha a jelölt azóta változott, egyik sem érvényes
export const approvalValid = r => !!r?.candidate && r.approval?.commit === r.candidate;
export const guardValid = r => !!r?.candidate && !!r.guard?.ok && r.guard.candidate === r.candidate;

export function releaseState(task, { releases = [], snapshot = null } = {}) {
  if (task.release === 'kizart' || task.release === 'kulon-dontes') return task.release;
  if (task.release === 'csak-leiras') return 'nincs-kiadando';
  const known = new Map((snapshot?.commits || []).map(c => [short(c.sha), c]));
  // a leírás, a nyilvántartás és a központ saját kódja nem az app része: azon nincs mit kiadni
  const app = commitsOfTask(task, snapshot?.commits).filter(sha => !known.get(sha)?.docsOnly && !known.get(sha)?.toolOnly);
  if (task.status !== 'kesz') return app.length ? 'nem-kesz' : 'nincs-kiadando';
  if (!app.length) return 'nincs-kiadando';
  const live = new Set((snapshot?.live?.commits || []).map(short));
  const ported = Object.assign({}, ...releases.map(r => r.ported || {}));
  const inLive = app.filter(sha => contains(live, sha, ported)).length;
  if (inLive === app.length) return 'eles';
  if (inLive) return 'reszben-eles';
  return releases.some(r => approvalValid(r) && guardValid(r) && r.guard.tasks.includes(task.id)) ? 'jovahagyva' : 'kiadasra-var';
}

const count = (list, fn) => list.filter(fn).length;
const open = t => t.status !== 'kesz' && t.status !== 'felretett';

export function progress(tasks) {
  return { done: count(tasks, t => t.status === 'kesz'), total: tasks.length };
}

// Lefelé kerekít: 100% csak akkor látszik, ha minden feladat kész
export const percent = (done, total) => (total ? Math.floor((done / total) * 100) : 0);

// A mérföldkövek sorrendben: a feladataik, a készültségük, mire épülnek, és mi vár rájuk
export function milestones({ roadmap, tasks }) {
  const parents = m => m.dependsOn || [], list = [...roadmap].sort((a, b) => a.order - b.order).map(m => { const own = tasks.filter(t => t.milestone === m.id), p = progress(own); return { ...m, tasks: own, ...p, complete: p.total > 0 && p.done === p.total }; });
  return list.map(m => ({ ...m, needs: list.filter(x => parents(m).includes(x.id)), unlocks: list.filter(x => parents(x).includes(m.id)) }));
}

// Ékezet és kisbetű nélkül hasonlít, így az „osszevonas” is megtalálja az összevonást
const plain = text => String(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const STATUS_ORDER = ['blokkolt', 'folyamatban', 'teszteles', 'tervezett', 'kesz', 'felretett'], PRIORITY_ORDER = Object.keys(PRIORITY);

// Szűrés és sorrend: előbb ami dolgozik vagy elakadt, azon belül a fontosabb, majd a frissebb. A keresés minden szava kell.
export function filterTasks(tasks, { query = '', project = '', type = '', status = '', priority = '', release = '' } = {}, { state = new Map(), commits = [] } = {}) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const hit = t => { if (!words.length) return true; const text = plain([t.id, t.title, t.why, ...t.subtasks.map(s => s.title), ...t.limits, ...commitsOfTask(t, commits)].join(' ')); return words.every(w => text.includes(w)); };
  return tasks.filter(t => (!project || t.project === project) && (!type || t.type === type) && (!status || t.status === status) && (!priority || t.priority === priority) && (!release || state.get(t.id) === release) && hit(t))
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) || b.opened.localeCompare(a.opened) || a.id.localeCompare(b.id));
}

export function summarize(data, snapshot = null, now = new Date()) {
  const { tasks, projects, releases } = data, ctx = { releases: releases.releases, snapshot };
  const state = new Map(tasks.map(t => [t.id, releaseState(t, ctx)]));
  const waiting = tasks.filter(t => ['kiadasra-var', 'jovahagyva', 'reszben-eles'].includes(state.get(t.id)));
  const release = releases.releases.at(-1) || null;
  return {
    state,
    kpi: {
      done: count(tasks, t => t.status === 'kesz'), total: tasks.length,
      waiting: waiting.length, approved: count(waiting, t => state.get(t.id) === 'jovahagyva'),
      active: tasks.filter(t => t.status === 'folyamatban' || t.status === 'teszteles'),
      bugs: tasks.filter(t => t.type === 'hiba' && open(t))
    },
    projects: projects.map(p => {
      const own = tasks.filter(t => t.project === p.id);
      return { ...p, ...progress(own), byStatus: Object.fromEntries(Object.keys(STATUS).map(s => [s, count(own, t => t.status === s)])),
        waiting: count(own, t => waiting.includes(t)), live: count(own, t => state.get(t.id) === 'eles') };
    }),
    milestones: milestones(data),
    release,
    alerts: alerts(data, snapshot, release, now)
  };
}

const HOURS_24 = 24 * 3600 * 1000;

export function alerts(data, snapshot, release, now = new Date()) {
  const list = [], add = (level, text) => list.push({ level, text });
  if (!snapshot) add('hiba', 'Nincs letöltött GitHub-adat. A frissítés: npm run admin.');
  else {
    if (now - new Date(snapshot.at) > HOURS_24) add('figyelem', 'A GitHub-adat 24 óránál régebbi.');
    for (const b of snapshot.branches || []) if (b.ci?.result === 'bukott') add('hiba', `A CI elbukott: ${b.label}, ${short(b.ci.commit)}.`);
    const guarded = snapshot.protection, needed = data.settings?.requiredChecks || [];
    if (guarded && (MAIN_RULES.some(r => !guarded.rules.includes(r)) || needed.some(name => !guarded.checks.includes(name)))) add('figyelem', 'A main ág védelme nincs teljesen bekapcsolva a GitHubon. A hiányzó szabályok a Kiadások oldalon vannak.');
    for (const c of snapshot.unlinked || []) add('hiba', `Feladat nélküli commit: ${short(c.sha)}, ${c.subject}`);
  }
  const guard = release?.guard;
  if (release?.candidate && (!guard || guard.candidate !== release.candidate)) add('figyelem', `A ${release.id} jelöltjét a kiadási őr még nem ellenőrizte.`);
  else if (guard && !guard.ok) add('hiba', `A kiadási őr hibát talált a ${release.id} jelöltjében: ${guard.problems.length} tétel.`);
  if (release && guardValid(release) && !release.started && !approvalValid(release)) add('dontes', `${release.id}: a(z) ${release.candidate} commit kiadási jóváhagyásra vár.`);
  for (const t of data.tasks) if (t.status === 'blokkolt') add('dontes', `${t.id}: ${t.title}. ${t.blocker}`);
  return list;
}

// A nyilvántartás rövid azonosítója: két másolat (a repóé és a telefoné) akkor azonos, ha ez egyezik. Csak összevetésre való,
// nem titkosítás; saját számítás, mert a böngésző ellenőrzőösszege egy fájlból megnyitott pillanatképben nem mindig érhető el.
export function fingerprint(data) {
  const text = JSON.stringify(DATA_FILES.map(name => data?.[name] ?? null));
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return [a, b].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('').toUpperCase().replace(/(.{4})(?!$)/g, '$1-');
}
export const contents = data => `${data.tasks.length} feladat, ${data.worklog.length} naplóbejegyzés, ${data.releases.releases.length} kiadás, ${data.tests.length} CI-futás, ${data.history.length} korábbi verzió`;

// Budapesti idő szerinti nap és időpont
export const dayOf = iso => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest' }).format(new Date(iso));
export const timeOf = iso => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export function recentWork(worklog, tasks, limit = 6) {
  const byId = new Map(tasks.map(t => [t.id, t]));
  return worklog.map((w, i) => ({ ...w, i, title: byId.get(w.task)?.title || '', project: byId.get(w.task)?.project || '' }))
    .sort((a, b) => (a.date === b.date ? b.i - a.i : a.date < b.date ? 1 : -1)).slice(0, limit);
}

// A nap neve kiírva. Délben számol, így az időzóna nem viheti át a szomszéd napra.
export const dayName = date => new Intl.DateTimeFormat('hu-HU', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${date}T12:00:00Z`));

// Naponként, a legfrissebbel kezdve: a napló munkái, a tesztek és a commitok. Az a nap is szerepel, amelyről nincs összefoglaló.
// A kiadások és az engedélyek a nyilvántartásból és a GitHub adatából kerülnek a naplóba, külön bejegyzés nem kell róluk
export function releaseEvents({ releases }, snapshot = null) {
  const up = new Map((snapshot?.shipped || []).filter(s => s.deployed).map(s => [`V${s.version}`, s.deployed]));
  return [
    ...(releases.permits || []).map(p => ({ date: p.date, kind: 'engedely', title: 'Fejlesztési engedély', text: p.scope, tasks: p.tasks })),
    ...releases.releases.flatMap(r => [
      r.approval && { date: r.approval.date, kind: 'jovahagyas', title: `${r.id}: kiadás jóváhagyva`, text: r.approval.scope, tasks: r.guard?.tasks || [] },
      (up.has(r.id) || r.started) && { date: up.has(r.id) ? dayOf(up.get(r.id)) : r.started, kind: 'eles', title: `${r.id}: élesben`, text: up.has(r.id) ? `Kiszolgálva ${timeOf(up.get(r.id))} óta, ${short(r.candidate)}.` : `A main ág a(z) ${short(r.candidate)} commitra lépett.`, tasks: r.guard?.tasks || [] }
    ])
  ].filter(Boolean);
}

export function workDays({ tasks, worklog, tests, releases }, snapshot = null, project = '') {
  const byId = new Map(tasks.map(t => [t.id, t])), days = new Map(), mine = list => !project || list.some(t => t.project === project);
  const add = (date, key, value) => { if (!days.has(date)) days.set(date, { date, work: [], own: [], ci: [], commits: [], events: [] }); days.get(date)[key].push(value); };
  const commits = (snapshot?.commits || []).map(c => ({ sha: short(c.sha), subject: c.subject, date: c.date, tasks: tasksOfCommit(c, tasks) })), owner = new Map(commits.map(c => [c.sha, c.tasks]));
  for (const w of worklog) if (byId.has(w.task) && mine([byId.get(w.task)])) add(w.date, 'work', { task: byId.get(w.task), summary: w.summary });
  for (const t of tasks) for (const test of t.tests) if (test.source !== 'ci' && mine([t])) add(test.date, 'own', { task: t, test });
  for (const r of tests) if (mine(owner.get(r.commit) || [])) add(dayOf(r.date), 'ci', r);
  for (const c of commits) if (mine(c.tasks)) add(dayOf(c.date), 'commits', c);
  for (const e of releaseEvents({ releases }, snapshot)) if (mine(e.tasks.map(id => byId.get(id)).filter(Boolean))) add(e.date, 'events', e);
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
}
