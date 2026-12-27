// Technika: rendben van-e a repó. Ágak és eltérésük, tesztszámok, CI-futások feladatonként, verziók, az adattárolást érintő commitok
import { RESULT, timeOf, dayOf, short, contents, fingerprint } from './derive.js';
import { ciByTask, runTotals, lastFullRun, leadTimes, durationText, storageChanges, SUITE_KEYS } from './stats.js';
import { NEED, capped, fold, panel, table } from './charts.js';
import { h, badge, code } from './dom.js';
import { ciBadge, taskLink, taskLinks, stamp, SUITES } from './parts.js';

// A fejlesztői ágról hiányzó commitok vagy átvezetett példányok, vagy a kiadási ágon készültek: elveszett munkát nem jelentenek
function devDistance({ ahead, behind }, main, snapshot) {
  const own = snapshot.releaseCommits.length, copies = behind - own;
  return `${ahead} saját commit. ${behind} csak a ${main} ágon van${copies >= 0 ? `: ${copies} átvezetett példány, ${own} a kiadáskor készült` : ''}`;
}
function distance({ ahead, behind }, main) {
  if (!ahead && !behind) return `Azonos a ${main} ággal`;
  if (!ahead) return `Minden commitja a ${main} ágon van, ${behind} committal régebbi`;
  return `${ahead} saját commit${behind ? `, ${behind} hiányzik róla` : ''}`;
}

function branches(data, snapshot) {
  if (!snapshot?.refs) return panel('Ágak', null, h('p', null, NEED));
  const { liveBranch: main, devBranch: dev } = data.settings, known = new Map(snapshot.branches.map(b => [b.name, b]));
  const ci = (name, commit) => known.get(name)?.ci || data.tests.filter(t => t.branch === name && t.commit === commit).sort((a, b) => a.date.localeCompare(b.date)).at(-1) || null;
  const line = (b, diff) => [b.name, [code(b.commit), ' ', stamp(b.date)], diff, ciBadge(ci(b.name, b.commit))];
  const head = ['Ág', 'Utolsó commit', `Eltérés a ${main} ágtól`, 'CI'], list = snapshot.refs.list, active = list.filter(b => b.name === dev || /^release\//.test(b.name)), rest = list.filter(b => !active.includes(b)), extra = rest.filter(b => b.ahead);
  return panel('Ágak', `${list.length + 1} ág van a GitHubon.`,
    table(head, [line(known.get(main), 'Ez az éles ág'), ...active.sort((a, b) => (b.name === dev) - (a.name === dev)).map(b => line(b, b.name === dev ? devDistance(b, main, snapshot) : distance(b, main)))], 'tight'),
    rest.length > 0 && h('p', null, extra.length ? `${extra.length} régebbi ágon van olyan commit, amely nincs a ${main} ágon: ${extra.map(b => b.name).join(', ')}.` : `A ${rest.length} régebbi ág minden commitja a ${main} ágon van, egyiken sincs máshol nem szereplő munka.`),
    rest.length > 0 && fold(`${rest.length} régebbi ág`, table(head.slice(0, 3), rest.map(b => line(b, distance(b, main)).slice(0, 3)), 'tight')));
}

function suites(data) {
  const last = [lastFullRun(data, 'eles'), lastFullRun(data, 'fejlesztes')], count = (r, k) => (r ? [h('span', { class: 'num' }, String(r[k][0])), r[k][1] ? `, ${r[k][1]} sikertelen` : '', r[k][2] ? `, ${r[k][2]} kihagyva` : ''] : 'nincs adat');
  const when = (name, r) => `${name}: ${r ? `${r.commit}, ${timeOf(r.date)}` : 'nincs adat'}`;
  return panel('Tesztszámok', `A CI naplójából, az utolsó teljes futás szerint. ${when('Éles', last[0])}. ${when('Fejlesztői', last[1])}.`,
    table(['Ellenőrzés', 'Éles', 'Fejlesztői'], SUITE_KEYS.map(k => [SUITES.find(([id]) => id === k)[1], count(last[0], k), count(last[1], k)]), 'tight compact'));
}

const outcome = r => [r.passed && `${r.passed} sikeres`, r.failed && `${r.failed} elbukott`, r.stopped && `${r.stopped} megszakítva`].filter(Boolean).join(', ');
function runs(data, snapshot) {
  const total = runTotals(data.tests), rows = ciByTask(data, snapshot), newest = [...data.tests].sort((a, b) => b.date.localeCompare(a.date));
  return panel('CI-futások feladatonként', 'A feladat saját commitjain futott ellenőrzések, és az, amelyikre a teszteredménye hivatkozik.',
    h('div', { class: 'tags' }, badge('ok', 'rendben', `${total.passed} sikeres`), badge(total.failed ? 'bad' : 'calm', 'hiba', `${total.failed} elbukott`), badge('calm', 'var', `${total.stopped} megszakítva`)),
    ...capped(['Feladat', 'Futások', 'Legutóbbi'], rows.map(r => [[taskLink(r.task), h('p', { class: 'muted' }, r.task.id)], outcome(r), [ciBadge(r.runs[0]), ' ', stamp(r.runs[0].date)]]), 'feladat'),
    fold(`Mind a ${newest.length} futás`, table(['Idő', 'Ág', 'Commit', 'Eredmény', 'Egységteszt'], newest.map(t => [stamp(t.date), t.branch, code(t.commit), RESULT[t.result] || t.result, t.vitest ? String(t.vitest[0]) : 'nincs adat']), 'tight')));
}

function versions(data, snapshot) {
  const rows = leadTimes(data, snapshot).reverse(), [live, dev] = snapshot?.branches || [];
  return panel('Verziók', snapshot ? `Éles: V${snapshot.live.version || '?'} (${snapshot.live.commit}). A fejlesztői ág a V${dev?.version || '?'} számot viseli, a kiadáskor kap újat.` : `${NEED} A lista a nyilvántartásból való.`,
    live && live.commit !== snapshot.live.commit ? h('p', null, `Az éles ág vége (${live.commit}) még nincs kiszolgálva.`) : null,
    ...capped(['Verzió', 'Tartalom', 'Commit', 'Élesítve', 'Átfutás'], rows.map(r => [h('span', { class: 'nowrap' }, `V${r.version}`), r.title, String(r.commits), stamp(r.deployed), h('span', { class: 'nowrap' }, durationText(r.minutes))]), 'verzió'));
}

function storage(data, snapshot) {
  if (!snapshot) return panel('Adattárolást érintő változások', null, h('p', null, NEED));
  const rows = storageChanges(data, snapshot), since = snapshot.commits[0] ? dayOf(snapshot.commits[0].date) : null;
  return panel('Adattárolást érintő változások', `Commitok, amelyek a mentést, a szinkront, a mentésfájlt vagy a Firestore-szabályt kezelő fájlokhoz nyúltak${since ? `, ${since} óta` : ''}. Az érintettség a fájlokból látszik, nem jelenti, hogy a formátum is megváltozott.`,
    ...(rows.length ? capped(['Commit', 'Mit érint', 'Feladat', 'Hol van'], rows.map(r => [[r.subject, h('p', { class: 'muted' }, code(short(r.sha)), ` ${dayOf(r.date)}`)], r.kinds.join(', '), r.tasks.length ? taskLinks(r.tasks) : 'nincs', r.live ? badge('ok', 'rendben', 'Éles') : badge('calm', 'var', 'Fejlesztői ág')]), 'commit') : [h('p', null, 'Nincs ilyen commit.')]));
}

// Ugyanez az azonosító áll az npm run admin:data kimenetében: így ellenőrizhető, hogy a feltöltött másolat teljes és friss
const copy = (data, snapshot) => panel('A nyilvántartás ezen a képernyőn', 'Két másolat akkor azonos, ha az azonosítójuk egyezik. Feltöltés után ezt vesd össze az adatfájléval.',
  h('dl', { class: 'facts' }, ...[['Azonosító', h('strong', { class: 'num' }, fingerprint(data))], ['Tartalma', contents(data)], ['GitHub-adat', snapshot ? `${timeOf(snapshot.at)}, ${snapshot.commits.length} commit` : 'nincs']].map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))));

export function tech(data, snapshot = null) {
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Technika'), h('p', { class: 'muted' }, snapshot ? `GitHub-adat: ${timeOf(snapshot.at)}` : 'GitHub-adat: nincs')),
    branches(data, snapshot), suites(data), runs(data, snapshot), versions(data, snapshot), storage(data, snapshot), copy(data, snapshot));
}
