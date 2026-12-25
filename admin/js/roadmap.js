// Roadmap: mérföldkövek, a feladataik részfeladatokkal, a függőségek és a lezárt feladatokból számolt készültség
import { milestones, percent } from './derive.js';
import { h, badge, code } from './dom.js';
import { statusBadge, meter, fillMeters, taskLink, taskLinks, subtaskList, chevron } from './parts.js';

const doneOf = list => list.filter(s => s.done).length;

function taskRow(task, byId) {
  const parents = task.dependsOn.map(id => byId.get(id)).filter(Boolean);
  return h('li', null, h('details', { class: 'line' },
    h('summary', null, h('span', { class: 'line-title' }, h('strong', null, task.title), h('span', { class: 'muted' }, task.subtasks.length ? `${task.id}, részfeladat: ${doneOf(task.subtasks)} / ${task.subtasks.length}` : task.id)), statusBadge(task.status), chevron()),
    h('div', { class: 'line-body' },
      task.subtasks.length ? subtaskList(task.subtasks) : h('p', { class: 'muted' }, 'Nincs részfeladatokra bontva.'),
      parents.length > 0 && h('p', null, 'Erre épül: ', ...taskLinks(parents)),
      h('p', null, taskLink(task, 'A feladat minden adata')))));
}

const links = (label, list) => list.length > 0 && h('div', { class: 'deps' }, h('span', { class: 'muted' }, label), ...list.map(m => badge(m.complete ? 'ok' : 'calm', m.complete ? 'rendben' : 'var', m.title)));

function milestone(m, projects, byId) {
  const list = h('ul', { class: 'lines' }, ...m.tasks.map(t => taskRow(t, byId)));
  return h('section', { class: 'panel milestone', 'data-key': m.id },
    h('div', { class: 'milestone-head' }, h('div', null, h('h2', null, m.title), h('p', { class: 'muted' }, projects.get(m.project))),
      h('p', { class: 'num' }, m.total ? `${m.done} / ${m.total} feladat, ${percent(m.done, m.total)}%` : 'Nincs feladatokra bontva')),
    h('p', null, m.goal),
    m.total > 0 && meter(m.done, m.total, m.title),
    links('Erre épül:', m.needs), links('Ráépül:', m.unlocks),
    m.spec && h('p', { class: 'muted' }, 'Leírás: ', code(m.spec)),
    m.total > 0 && h('details', { class: 'group', open: !m.complete }, h('summary', null, m.complete ? `${m.total} feladat, mind kész` : `${m.total} feladat, ebből ${m.total - m.done} nincs kész`, chevron()), list));
}

export function roadmap(data) {
  const projects = new Map(data.projects.map(p => [p.id, p.name])), byId = new Map(data.tasks.map(t => [t.id, t])), rest = data.tasks.filter(t => !t.milestone);
  return fillMeters(h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Roadmap'), h('p', { class: 'muted' }, 'A készültség a lezárt feladatok aránya, nem becslés.')),
    ...milestones(data).map(m => milestone(m, projects, byId)),
    rest.length > 0 && h('section', { class: 'panel milestone', 'data-key': 'egyeb' }, h('h2', null, 'Mérföldkő nélküli feladatok'),
      h('details', { class: 'group' }, h('summary', null, `${rest.length} feladat, ebből ${rest.filter(t => t.status !== 'kesz').length} nincs kész`, chevron()), h('ul', { class: 'lines' }, ...rest.map(t => taskRow(t, byId)))))));
}
