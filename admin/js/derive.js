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

export const short = sha => String(sha || '').slice(0, 7);
export const isDocsOnly = files => files.length > 0 && files.every(f => /^docs\//.test(f) || /\.md$/.test(f));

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

export function releaseState(task, { releases = [], snapshot = null } = {}) {
  if (task.release === 'kizart' || task.release === 'kulon-dontes') return task.release;
  if (task.release === 'csak-leiras') return 'nincs-kiadando';
  const known = new Map((snapshot?.commits || []).map(c => [short(c.sha), c]));
  const app = commitsOfTask(task, snapshot?.commits).filter(sha => !known.get(sha)?.docsOnly);
  if (task.status !== 'kesz') return app.length ? 'nem-kesz' : 'nincs-kiadando';
  if (!app.length) return 'nincs-kiadando';
  const live = new Set((snapshot?.live?.commits || []).map(short));
  const ported = Object.assign({}, ...releases.map(r => r.ported || {}));
  const inLive = app.filter(sha => contains(live, sha, ported)).length;
  if (inLive === app.length) return 'eles';
  if (inLive) return 'reszben-eles';
  return releases.some(r => r.approval && r.guard?.ok && r.guard.candidate === r.candidate && r.guard.tasks.includes(task.id)) ? 'jovahagyva' : 'kiadasra-var';
}

const count = (list, fn) => list.filter(fn).length;
const open = t => t.status !== 'kesz' && t.status !== 'felretett';

export function progress(tasks) {
  return { done: count(tasks, t => t.status === 'kesz'), total: tasks.length };
}

export function summarize(data, snapshot = null, now = new Date()) {
  const { tasks, projects, roadmap, releases } = data, ctx = { releases: releases.releases, snapshot };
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
    milestones: [...roadmap].sort((a, b) => a.order - b.order).map(m => ({ ...m, ...progress(tasks.filter(t => t.milestone === m.id)) })),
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
    for (const c of snapshot.unlinked || []) add('hiba', `Feladat nélküli commit: ${short(c.sha)}, ${c.subject}`);
  }
  const guard = release?.guard;
  if (release?.candidate && (!guard || guard.candidate !== release.candidate)) add('figyelem', `A ${release.id} jelöltjét a kiadási őr még nem ellenőrizte.`);
  else if (guard && !guard.ok) add('hiba', `A kiadási őr hibát talált a ${release.id} jelöltjében: ${guard.problems.length} tétel.`);
  for (const t of data.tasks) if (t.status === 'blokkolt') add('dontes', `${t.id}: ${t.title}. ${t.blocker}`);
  return list;
}

// Budapesti idő szerinti nap és időpont
export const dayOf = iso => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest' }).format(new Date(iso));
export const timeOf = iso => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export function recentWork(worklog, tasks, limit = 6) {
  const byId = new Map(tasks.map(t => [t.id, t]));
  return worklog.map((w, i) => ({ ...w, i, title: byId.get(w.task)?.title || '', project: byId.get(w.task)?.project || '' }))
    .sort((a, b) => (a.date === b.date ? b.i - a.i : a.date < b.date ? 1 : -1)).slice(0, limit);
}
