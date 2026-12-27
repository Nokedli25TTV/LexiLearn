// A Statisztikák és a Technika oldal számai. Tiszta függvények: a nyilvántartásból és a GitHub-pillanatképből számolnak.
// Ami nincs mérve, az null vagy hiányzó sor, soha nem nulla.
import { STATUS, short, dayOf, tasksOfCommit, commitsOfTask, contains } from './derive.js';

const DAY_MS = 24 * 3600 * 1000, noon = date => Date.parse(`${date}T12:00:00Z`);
export const addDays = (date, n) => new Date(noon(date) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((noon(to) - noon(from)) / DAY_MS);
const sundayOf = date => addDays(date, (7 - new Date(noon(date)).getUTCDay()) % 7);
const later = (a, b) => (a > b ? a : b);
const sum = list => list.reduce((a, b) => a + b, 0);

export const PERIODS = [['90', 'Utolsó 90 nap'], ['30', 'Utolsó 30 nap']];
// A vizsgált napok: a mérés kezdete előttre soha nem nyúlik
export const periodOf = (period, first, last) => ({ from: period ? later(first, addDays(last, 1 - period)) : first, to: last });

// Oszlopok: 45 napig naponként, fölötte hetenként. A szélső hét csonka lehet, így az összeg pontosan az időszaké.
const DAILY_MAX = 45;
export function bins(counts, { from, to }) {
  const out = [], daily = daysBetween(from, to) < DAILY_MAX;
  for (let start = from; start <= to;) {
    const end = daily ? start : [sundayOf(start), to].sort()[0];
    let n = 0; for (let d = start; d <= end; d = addDays(d, 1)) n += counts.get(d) || 0;
    out.push({ from: start, to: end, n }); start = addDays(end, 1);
  }
  return { daily, list: out, total: sum(out.map(b => b.n)) };
}

const tally = days => { const m = new Map(); for (const d of days) m.set(d, (m.get(d) || 0) + 1); return m; };

// Commitok naponta. A nyilvántartás kezdete előttiekről csak a napi szám van meg, projekt nélkül.
// Az átvezetett példányok kimaradnak, különben ugyanaz a munka kétszer számítana.
export function commitActivity({ tasks, activity = [] }, snapshot = null, project = '') {
  const recent = [...(snapshot?.commits || []), ...(snapshot?.releaseCommits || [])];
  const own = project ? recent.filter(c => tasksOfCommit(c, tasks).some(t => t.project === project)) : recent;
  const counts = tally(own.map(c => dayOf(c.date))), linked = recent.map(c => dayOf(c.date)).sort()[0] || null;
  if (!project) for (const a of activity) counts.set(a.date, (counts.get(a.date) || 0) + a.commits);
  const first = project ? linked : activity[0]?.date || linked, last = snapshot ? dayOf(snapshot.at) : project ? null : activity.at(-1)?.date || null;
  return { counts, first, last };
}

// Lezárt feladatok naponta, az első lezárástól a nyilvántartás utolsó napjáig
export function closedTasks({ tasks, worklog }, project = '') {
  const closed = tasks.filter(t => t.closed), days = closed.map(t => t.closed).sort();
  return { counts: tally(closed.filter(t => !project || t.project === project).map(t => t.closed)), first: days[0] || null, last: [...days, ...worklog.map(w => w.date)].sort().at(-1) || null };
}

// Projektenként hány feladat áll az egyes állapotokban; a skála közös, hogy a projektek összevethetők legyenek
export function statusTable({ projects, tasks }) {
  const rows = projects.map(p => { const own = tasks.filter(t => t.project === p.id); return { ...p, total: own.length, counts: Object.keys(STATUS).map(s => [s, own.filter(t => t.status === s).length]).filter(([, n]) => n) }; });
  return { rows, max: Math.max(1, ...rows.flatMap(r => r.counts.map(([, n]) => n))) };
}

const isOpen = t => t.status !== 'kesz' && t.status !== 'felretett';
// Hibák: a nyitottak elöl, utána a legfrissebb. A days az elejétől a lezárásig eltelt napok száma.
export function bugList(tasks, project = '') {
  return tasks.filter(t => t.type === 'hiba' && (!project || t.project === project)).map(t => ({ task: t, open: isOpen(t), days: t.closed ? daysBetween(t.opened, t.closed) : null }))
    .sort((a, b) => b.open - a.open || b.task.opened.localeCompare(a.task.opened) || b.task.id.localeCompare(a.task.id));
}
// A nyitott hibajegyek (HB) naponta; nyolc jegyig null, mert abból nem lesz értelmes görbe
export const TREND_ABOVE = 8;
export function bugTrend(tasks, last) {
  const own = tasks.filter(t => /^HB-/.test(t.id));
  if (own.length <= TREND_ABOVE) return null;
  const days = []; for (let d = own.map(t => t.opened).sort()[0]; d <= last; d = addDays(d, 1)) days.push({ date: d, value: own.filter(t => t.opened <= d && (!t.closed || t.closed > d)).length });
  return days;
}

// Kiadásonként az első commit és az élesítés közötti idő percben; élesítési adat nélkül null
export function leadTimes({ history, releases }, snapshot = null) {
  const known = new Set(history.map(h => h.version)), rows = [...history, ...(snapshot?.shipped || []).filter(s => !known.has(s.version))];
  // a nyilvántartott kiadásnak nincs külön címe, azt a jóváhagyás hatóköre írja le
  const scope = new Map(releases.releases.map(r => [r.id, r.approval?.scope]));
  return rows.map(r => ({ version: r.version, title: r.title || scope.get(`V${r.version}`) || '', commits: r.commits, first: r.first || null, deployed: r.deployed || null, minutes: r.first && r.deployed ? (Date.parse(r.deployed) - Date.parse(r.first)) / 60000 : null }));
}
export const LEAD_BANDS = [['15 perc alatt', 15], ['15–60 perc', 60], ['1–6 óra', 360], ['6–24 óra', 1440], ['1 napnál több', Infinity]];
export function leadSummary(rows) {
  const min = rows.map(r => r.minutes).filter(m => m !== null).sort((a, b) => a - b), mid = min.length >> 1;
  const bands = LEAD_BANDS.map(([label, below], i) => ({ label, n: min.filter(m => m < below && (!i || m >= LEAD_BANDS[i - 1][1])).length }));
  return { bands, measured: min.length, missing: rows.length - min.length, median: min.length ? (min.length % 2 ? min[mid] : (min[mid - 1] + min[mid]) / 2) : null };
}
const whole = (n, unit) => (n ? `${n} ${unit}` : '');
export function durationText(minutes) {
  if (minutes === null) return 'nincs adat';
  if (minutes < 1) return '1 percnél kevesebb';
  const m = Math.round(minutes), d = Math.floor(m / 1440), hours = Math.floor((m % 1440) / 60);
  return [whole(d, 'nap'), whole(hours, 'óra'), d ? '' : whole(m % 60, 'perc')].filter(Boolean).join(' ');
}

// Melyik oldalhoz tartozik egy futás: az éles ág, egy kiadási ág vagy a fejlesztés
export const sideOf = (branch, liveBranch = 'main') => (branch === liveBranch ? 'eles' : /^release\//.test(branch) ? 'kiadas' : 'fejlesztes');
// Az egységtesztek száma a nap utolsó olyan futásából, amelyik eljutott a számolásig
export function testTrend({ tests, settings }, side) {
  const days = new Map();
  for (const t of [...tests].sort((a, b) => a.date.localeCompare(b.date))) if (t.vitest && sideOf(t.branch, settings.liveBranch) === side) days.set(dayOf(t.date), t);
  return [...days].map(([date, t]) => ({ date, value: t.vitest[0], failed: t.vitest[1], skipped: t.vitest[2], commit: t.commit }));
}
export const SUITE_KEYS = ['vitest', 'browser', 'offline', 'security', 'rules'];
export function runTotals(tests) {
  const of = r => tests.filter(t => t.result === r).length, at = i => sum(tests.flatMap(t => SUITE_KEYS.map(k => t[k]?.[i] || 0)));
  return { runs: tests.length, passed: of('sikeres'), failed: of('bukott'), stopped: of('megszakitva'), failedTests: at(1), skippedTests: at(2) };
}
// Az oldal legutóbbi teljes futása, mind az öt fajta számmal
export const lastFullRun = ({ tests, settings }, side) => tests.filter(t => sideOf(t.branch, settings.liveBranch) === side && SUITE_KEYS.every(k => t[k])).sort((a, b) => a.date.localeCompare(b.date)).at(-1) || null;

// Feladatonként a saját commitjain futott CI, és az a futás, amelyre a feladat teszteredménye hivatkozik
export function ciByTask({ tasks, tests }, snapshot = null) {
  const commits = [...(snapshot?.commits || []), ...(snapshot?.releaseCommits || [])];
  return tasks.map(task => {
    const own = new Set([...commitsOfTask(task, commits), ...task.tests.filter(t => t.source === 'ci').map(t => t.commit)]), runs = tests.filter(t => own.has(t.commit)).sort((a, b) => b.date.localeCompare(a.date));
    return { ...runTotals(runs), task, runs };
  }).filter(r => r.runs.length).sort((a, b) => b.runs[0].date.localeCompare(a.runs[0].date) || a.task.id.localeCompare(b.task.id));
}

// Azok a commitok, amelyek a mentett adatot kezelő fájlokhoz nyúltak, a legfrissebb elöl
export function storageChanges({ tasks, releases }, snapshot = null) {
  const live = new Set((snapshot?.live?.commits || []).map(short)), ported = Object.assign({}, ...releases.releases.map(r => r.ported));
  return (snapshot?.commits || []).filter(c => c.storage).map(c => ({ sha: short(c.sha), date: c.date, subject: c.subject, kinds: c.storage, tasks: tasksOfCommit(c, tasks), live: contains(live, short(c.sha), ported) })).reverse();
}
