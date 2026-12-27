// Statisztikák: balra ami időben változik (lezárt feladatok, tesztek, átfutás), jobbra a mai állapot (feladatok, mérföldkövek, hibák)
import { STATUS, milestones, percent, timeOf, dayOf } from './derive.js';
import { PERIODS, periodOf, bins, commitActivity, closedTasks, statusTable, bugList, bugTrend, leadTimes, leadSummary, durationText, testTrend, runTotals, daysBetween } from './stats.js';
import { figure, columnChart, lineChart, barRows, axisTicks, fold } from './charts.js';
import { h, badge, code } from './dom.js';
import { statusBadge, milestoneList, fillMeters, taskLink, stamp, field, choice, clearButton, bindFilters } from './parts.js';

const missing = text => h('p', { class: 'missing' }, text);
const binRows = list => [...list].reverse().map(b => [b.from === b.to ? b.from : `${b.from} és ${b.to} között`, String(b.n)]);
const NOT_PROJECT = ' A projektszűrő erre nem hat.', NOT_PERIOD = ' Az időszak erre nem hat, ez a mai állapot.';

function activityFigure(data, snapshot, f) {
  const a = commitActivity(data, snapshot, f.project), source = snapshot ? `Forrás: git és GitHub, ${timeOf(snapshot.at)}` : 'Forrás: nyilvántartás. Az újabb commitokhoz GitHub-adat kell, a frissítés: npm run admin.';
  if (!a.first || !a.last) return figure({ title: 'Aktivitás', wide: true, body: missing('Projektenkénti commitokhoz GitHub-adat kell.'), source });
  const range = periodOf(f.period, a.first, a.last), b = bins(a.counts, range), how = b.daily ? 'naponta' : 'hetente';
  return figure({ title: 'Aktivitás', wide: true, value: b.total, unit: `commit ${range.from} óta`, source,
    note: `Commitok ${how}, az éles és a fejlesztői ágon együtt. Az aktivitást mutatja, nem a sebességet.${f.project ? ` Projekthez kötve ${a.first} óta van adat.` : ''}`,
    body: columnChart(`Commitok ${how}`, b.list, 'commit'), data: { head: [b.daily ? 'Nap' : 'Hét', 'Commit'], rows: binRows(b.list) } });
}

function closedFigure(data, f, source) {
  const c = closedTasks(data, f.project); if (!c.first) return figure({ title: 'Lezárt feladatok', body: missing('Még nincs lezárt feladat.'), source });
  const range = periodOf(f.period, c.first, c.last), b = bins(c.counts, range), how = b.daily ? 'naponta' : 'hetente';
  return figure({ title: 'Lezárt feladatok', value: b.total, unit: `feladat ${range.from} óta`, note: `Lezárások ${how}. A nyilvántartás ${c.first} óta vezeti.`, source,
    body: columnChart(`Lezárt feladatok ${how}`, b.list, 'lezárt feladat'), data: { head: [b.daily ? 'Nap' : 'Hét', 'Lezárt feladat'], rows: binRows(b.list) } });
}

const SIDES = [['fejlesztes', 'Fejlesztés'], ['eles', 'Éles ág']];
function testFigure(data, f) {
  const all = SIDES.map(([id, name]) => ({ name, points: testTrend(data, id) })), days = all.flatMap(s => s.points.map(p => p.date)).sort(), last = data.tests.map(t => t.date).sort().at(-1);
  if (!days.length) return figure({ title: 'Tesztek', body: missing('Még nincs átvett CI-eredmény.'), source: 'Forrás: CI-napló' });
  const range = periodOf(f.period, days[0], days.at(-1)), max = axisTicks(Math.max(...all.flatMap(s => s.points.map(p => p.value)))).at(-1);
  const sides = all.map(s => ({ ...s, points: s.points.filter(p => p.date >= range.from) })), runs = runTotals(data.tests.filter(t => dayOf(t.date) >= range.from));
  return figure({ title: 'Tesztek', value: sides[0].points.at(-1)?.value ?? 'nincs adat', unit: 'sikeres egységteszt a fejlesztői ágon', source: `Forrás: a CI naplója, utolsó futás: ${timeOf(last)}`,
    note: `Az egységtesztek száma a nap utolsó futásából, közös skálán.${f.project ? NOT_PROJECT : ''}`,
    body: [...sides.map(s => h('div', { class: 'facet' }, h('h3', null, s.name), s.points.length ? lineChart(`Sikeres egységtesztek, ${s.name}`, s.points.map(p => ({ ...p, note: p.failed ? `${p.failed} sikertelen` : '' })), { ...range, max, unit: 'egységteszt' }) : missing('Ebben az időszakban nem volt futás.'))),
      h('div', { class: 'tags' }, badge('ok', 'rendben', `${runs.passed} sikeres futás`), badge(runs.failed ? 'bad' : 'calm', 'hiba', `${runs.failed} elbukott futás`), badge('calm', 'var', `${runs.stopped} megszakítva`), badge('calm', 'figyelem', `${runs.skippedTests} kihagyott teszt`))],
    data: { head: ['Nap', 'Ág', 'Sikeres', 'Sikertelen', 'Kihagyott', 'Commit'], rows: sides.flatMap(s => s.points.map(p => ({ ...p, side: s.name }))).sort((a, b) => b.date.localeCompare(a.date)).map(p => [p.date, p.side, String(p.value), String(p.failed), String(p.skipped), code(p.commit)]) } });
}

function leadFigure(data, snapshot, f) {
  const all = leadTimes(data, snapshot), day = r => dayOf(r.deployed || r.first), last = all.map(day).sort().at(-1), from = f.period ? periodOf(f.period, day(all[0]), snapshot ? dayOf(snapshot.at) : last).from : '';
  const rows = all.filter(r => day(r) >= from), s = leadSummary(rows);
  return figure({ title: 'Átfutás', value: s.median === null ? 'nincs adat' : durationText(s.median), unit: s.median === null ? '' : 'a középső érték', source: `Forrás: git és GitHub Pages, ${snapshot ? timeOf(snapshot.at) : last}`,
    note: `Az első commit és az élesítés között eltelt idő, ${s.measured} kiadásnál.${s.missing ? ` További ${s.missing} kiadáshoz nincs élesítési adat.` : ''}${f.project ? NOT_PROJECT : ''}`,
    body: barRows(s.bands.map(b => [b.label, b.n]), Math.max(1, ...s.bands.map(b => b.n)), 'kiadás'),
    data: { head: ['Verzió', 'Első commit', 'Élesítve', 'Átfutás'], rows: [...rows].reverse().map(r => [`V${r.version}`, stamp(r.first), stamp(r.deployed), durationText(r.minutes)]) } });
}

function statusFigure(data, f, source) {
  const { rows, max } = statusTable(data), shown = rows.filter(r => !f.project || r.id === f.project), states = Object.entries(STATUS);
  return figure({ title: 'Feladatok állapota', value: shown.reduce((n, r) => n + r.total, 0), unit: 'feladat', note: `Projektenként, közös skálával.${f.period ? NOT_PERIOD : ''}`, source,
    body: shown.map(r => h('div', { class: 'facet' }, h('h3', null, r.name), r.total ? barRows(r.counts.map(([s, n]) => [STATUS[s], n]), max, 'feladat') : missing('Nincs feladata.'))),
    data: { head: ['Projekt', ...states.map(([, name]) => name)], rows: shown.map(r => [r.name, ...states.map(([id]) => String(r.counts.find(([s]) => s === id)?.[1] || 0))]) } });
}

function roadmapFigure(data, f, source) {
  const list = milestones(data).filter(m => !f.project || m.project === f.project), name = new Map(data.projects.map(p => [p.id, p.name])), done = list.filter(m => m.complete).length;
  return figure({ title: 'Mérföldkövek', value: `${done} / ${list.length}`, unit: 'teljesen kész', note: `A sáv a lezárt feladatok aránya.${f.period ? NOT_PERIOD : ''}`, source,
    body: list.length ? milestoneList(list) : missing('Ehhez a projekthez nincs mérföldkő.'),
    data: list.length ? { head: ['Mérföldkő', 'Projekt', 'Kész', 'Összes', 'Arány'], rows: list.map(m => [m.title, name.get(m.project), String(m.done), String(m.total), m.total ? `${percent(m.done, m.total)}%` : 'nincs adat']) } : null });
}

const BUGS_SHOWN = 5;
const bugRow = b => h('li', null, h('div', null, taskLink(b.task), h('p', { class: 'muted' }, `${b.task.id}, felvéve: ${b.task.opened}, ${b.days === null ? 'nincs lezárva' : b.days ? `lezárva ${b.days} nap alatt` : 'lezárva aznap'}`)), statusBadge(b.task.status));
function bugFigure(data, f, last, source) {
  const list = bugList(data.tasks, f.project), trend = f.project ? null : bugTrend(data.tasks, last), open = list.filter(b => b.open).length;
  return figure({ title: 'Hibák', value: open, unit: `nyitott, ${list.length - open} lezárva`, note: `A lezárás ideje a felvételtől számít.${f.period ? NOT_PERIOD : ''}`, source,
    body: [trend && lineChart('Nyitott hibajegyek', trend, { from: trend[0].date, to: last, max: Math.max(...trend.map(d => d.value)), unit: 'nyitott hibajegy' }),
      list.length ? h('ul', { class: 'bugs' }, ...list.slice(0, BUGS_SHOWN).map(bugRow)) : missing('Nincs felvett hiba.'),
      list.length > BUGS_SHOWN && fold(`További ${list.length - BUGS_SHOWN} hiba`, h('ul', { class: 'bugs' }, ...list.slice(BUGS_SHOWN).map(bugRow)))],
    data: trend && { head: ['Nap', 'Nyitott hibajegy'], rows: [...trend].reverse().map(d => [d.date, String(d.value)]) } });
}

export function statistics(data, snapshot = null) {
  const last = [...data.worklog.map(w => w.date), ...data.tasks.map(t => t.closed || t.opened)].sort().at(-1), own = `Forrás: nyilvántartás, ${last}`;
  const area = h('div', { class: 'stack charts' }), info = h('p', { class: 'muted', 'aria-live': 'polite' });
  const root = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Statisztikák'), info),
    h('section', { class: 'panel filters', 'aria-label': 'Szűrők' }, field('Időszak', 'period', choice(PERIODS, 'Teljes idő')), field('Projekt', 'project', choice(data.projects.map(p => [p.id, p.name]))), clearButton()), area);
  bindFilters(root, f => {
    const old = snapshot ? daysBetween(dayOf(snapshot.at), last) : 0;
    info.textContent = snapshot ? `GitHub-adat: ${timeOf(snapshot.at)}${old > 0 ? ', régebbi a nyilvántartásnál' : ''}` : 'GitHub-adat: nincs';
    area.replaceChildren(activityFigure(data, snapshot, f), h('div', { class: 'columns' },
      h('div', null, closedFigure(data, f, own), testFigure(data, f), leadFigure(data, snapshot, f)),
      h('div', null, statusFigure(data, f, own), roadmapFigure(data, f, own), bugFigure(data, f, last, own))));
    fillMeters(area);
  });
  return root;
}
