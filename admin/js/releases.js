// Kiadások: mi mehet ki, mi nem, és miért. Csak mutat: a jóváhagyás a nyilvántartásba, az élesítés a GitHubra tartozik.
import { approvalValid, guardValid, timeOf, dayOf } from './derive.js';
import { KIND, gateOf, layersOf, protectionOf, releaseBoard, releaseSteps } from './gate.js';
import { NEED, capped, fold, panel, table } from './charts.js';
import { h, icon, badge, code } from './dom.js';
import { chevron, holdFolds, taskLink, taskLinks } from './parts.js';

const STEP = { kesz: ['rendben', 'Kész: '], hianyzik: ['var', 'Hiányzik: '], hiba: ['hiba', 'Hiba: '], ismeretlen: ['dontes', 'Nem ismert: '] };
const stepList = steps => h('ol', { class: 'steps' }, ...steps.map(s => h('li', { class: s.state }, icon(STEP[s.state][0]), h('div', null, h('strong', null, h('span', { class: 'sr' }, STEP[s.state][1]), s.title), h('p', { class: 'muted' }, s.text)))));
const gateBadge = g => (g.shipped ? badge('ok', 'rendben', 'Éles') : g.ready ? badge('ok', 'rendben', 'Élesíthető') : g.state === 'hiba' ? badge('bad', 'hiba', 'Nem mehet ki') : badge('calm', 'var', 'Még nem mehet ki'));

const CHANGE = { A: 'új', M: 'módosult', D: 'törölve' };
function changeFold(snapshot, release) {
  const c = snapshot?.changes; if (c?.candidate !== release.candidate) return null;
  return fold(`${c.total} módosított fájl az éles verzióhoz képest`, h('ul', { class: 'files' }, ...c.files.map(f => h('li', null, code(f.file), ` ${CHANGE[f.kind] || f.kind}`)), c.total > c.files.length && h('li', null, `és még ${c.total - c.files.length}`)));
}

function next(data, snapshot, steps, board) {
  const r = data.releases.releases.at(-1), g = r && gateOf(steps(r)), waiting = board.columns.find(c => c.id === 'kiadasra-var').tasks.length;
  if (!r || g.shipped) return panel('Következő kiadás', null, h('p', null, h('strong', null, 'Nincs előkészített kiadás. '), snapshot ? `Az éles verzió a V${snapshot.live.version || '?'} (${snapshot.live.commit}).` : NEED),
    h('p', { class: 'muted' }, waiting ? `${waiting} kész feladat vár kiadásra.` : 'Minden kiadható, kész feladat éles.'));
  return panel(`Következő kiadás: ${r.id}`, r.candidateNote || null, h('div', { class: 'tags' }, gateBadge(g)), stepList(steps(r)), changeFold(snapshot, r));
}

const SHOWN = 4;
function columnOf(c) {
  const item = ({ task, why }) => h('li', null, taskLink(task), h('p', { class: 'muted' }, why)), rest = c.tasks.slice(SHOWN);
  return h('section', { 'data-column': c.id }, h('h3', null, c.title, ' ', h('span', { class: 'num' }, String(c.tasks.length))),
    c.tasks.length ? h('ul', null, ...c.tasks.slice(0, SHOWN).map(item)) : h('p', { class: 'muted' }, 'Nincs ilyen feladat.'),
    rest.length > 0 && fold(`További ${rest.length}`, h('ul', null, ...rest.map(item))));
}
const boardPanel = (board, snapshot) => panel('Mi mehet ki, és mi nem', `${snapshot ? '' : 'GitHub-adat nélkül az éles állapot nem látszik. '}${board.rest} feladatnak nincs kiadandó kódja: terv, leírás, vagy a központ sajátja.`, h('div', { class: 'board' }, ...board.columns.map(columnOf)));

function guardPanel(data, snapshot) {
  const r = data.releases.releases.at(-1), g = r?.guard, own = g?.candidate === r?.candidate, ex = r?.exceptions;
  const layer = l => h('li', { class: l.problems.length ? 'hiba' : 'kesz' }, icon(l.problems.length ? 'hiba' : 'rendben'), h('div', null, h('strong', null, l.title), h('p', { class: 'muted' }, l.rule),
    l.problems.length > 0 && fold(`${l.problems.length} tétel`, table(['Mi a baj', 'Hol', 'Részlet'], l.problems.map(p => [KIND[p.kind] || p.kind, code(p.item), p.text]), 'tight'))));
  return panel('A kiadási őr', !r ? 'Még nincs kiadás.' : g && own ? `${r.id}, ${r.candidate}, ${g.commits} commit. Lefutott: ${timeOf(g.at)}.` : `A ${r.id} jelöltjét az őr még nem nézte.`,
    g && own && h('ul', { class: 'steps' }, ...layersOf(g).map(layer)),
    ex && h('details', null, h('summary', null, icon('figyelem'), h('span', null, `Név szerinti kivétel, ${ex.files.length} fájl`), chevron()), h('p', { class: 'muted' }, ex.reason), h('ul', { class: 'files' }, ...ex.files.map(f => h('li', null, code(f))))),
    ...holdFolds(data.releases.holds, snapshot));
}

function protection(data, snapshot) {
  const main = data.settings.liveBranch, p = protectionOf(snapshot?.protection, data.settings.requiredChecks);
  if (!p) return panel(`A ${main} ág védelme`, null, h('p', null, snapshot ? 'A GitHub most nem adta meg a védelem állapotát.' : NEED));
  return panel(`A ${main} ág védelme`, `A GitHub szabályai szerint, ${timeOf(snapshot.at)}.`,
    h('div', { class: 'tags' }, p.on ? badge('ok', 'rendben', 'Bekapcsolva') : badge('calm', 'figyelem', p.any ? 'Hiányos' : 'Nincs bekapcsolva')),
    h('ul', { class: 'steps' }, ...p.items.map(i => h('li', { class: i.on ? 'kesz' : 'hianyzik' }, icon(i.on ? 'rendben' : 'var'), h('div', null, h('span', { class: 'sr' }, i.on ? 'Bekapcsolva: ' : 'Hiányzik: '), i.title)))),
    !p.on && h('p', { class: 'muted' }, `Amíg ez nincs meg, az őr csak jelez: a ${main} ágra ellenőrizetlen commit is kerülhet. A bekapcsolás a repó beállítása, lépésenként a docs/FEJLESZTOI-KOZPONT.md 14. pontjában.`));
}

function approvals(data) {
  const byId = new Map(data.tasks.map(t => [t.id, t])), newest = (a, b) => b.date.localeCompare(a.date), given = data.releases.releases.filter(r => r.approval).reverse();
  return panel('Jóváhagyások', 'A kiadási jóváhagyás egyetlen commitra szól. Ha a jelölt változik, új kell. A fejlesztési engedély külön típus, kiadást nem enged.',
    h('h3', null, 'Kiadásra'), given.length ? table(['Kiadás', 'Commit', 'Nap', 'Hatókör'], given.map(r => [r.id, [code(r.approval.commit || 'nincs'), !approvalValid(r) && [' ', badge('bad', 'hiba', 'Nem a jelöltre szól')]], h('span', { class: 'nowrap' }, r.approval.date), r.approval.scope]), 'tight') : h('p', null, 'Még nincs kiadási jóváhagyás.'),
    h('h3', null, 'Fejlesztésre'), ...capped(['Nap', 'Feladat', 'Hatókör'], [...(data.releases.permits || [])].reverse().sort(newest).map(p => [h('span', { class: 'nowrap' }, p.date), taskLinks(p.tasks.map(id => byId.get(id)).filter(Boolean)), p.scope]), 'engedély'));
}

function past(data, snapshot, steps) {
  const byId = new Map(data.tasks.map(t => [t.id, t])), up = new Map((snapshot?.shipped || []).map(s => [`V${s.version}`, s.deployed]));
  const line = r => {
    const g = gateOf(steps(r)), day = up.get(r.id) ? dayOf(up.get(r.id)) : r.started, tasks = (r.guard?.tasks || []).map(id => byId.get(id)).filter(Boolean);
    return h('li', null, h('details', { class: 'line', 'data-key': r.id }, h('summary', null, h('span', { class: 'line-title' }, h('strong', null, r.id), h('span', { class: 'muted' }, [day, r.candidate].filter(Boolean).join(', '))), gateBadge(g), chevron()),
      h('div', { class: 'line-body' }, stepList(steps(r)),
        h('dl', { class: 'facts' }, ...[['Alap', code(r.base)], ['Visszaállási pont', code(r.rollback || r.base)], ['Commit', String(r.guard?.commits ?? 'nincs adat')], ['Az őr eredménye', guardValid(r) ? 'Átengedte' : 'Nem engedte át']].map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
        tasks.length > 0 && h('p', null, 'Feladatok: ', ...taskLinks(tasks)))));
  };
  return panel('Kiadási előzmények', `A nyilvántartás kezdete óta. A korábbi ${data.history.length} verzió a Technika oldalon van.`, h('ul', { class: 'lines' }, ...[...data.releases.releases].reverse().map(line)));
}

export function releasesPage(data, snapshot = null) {
  const steps = r => releaseSteps(r, { tests: data.tests, live: snapshot?.live || null, main: data.settings.liveBranch }), board = releaseBoard(data, snapshot);
  return h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Kiadások'), h('p', { class: 'muted' }, snapshot ? `GitHub-adat: ${timeOf(snapshot.at)}` : 'GitHub-adat: nincs')),
    next(data, snapshot, steps, board), boardPanel(board, snapshot),
    h('div', { class: 'columns' }, guardPanel(data, snapshot), protection(data, snapshot)), approvals(data), past(data, snapshot, steps));
}
