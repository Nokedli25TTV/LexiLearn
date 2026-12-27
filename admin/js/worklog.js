// Munkanapló: naponként a munkák fajtánként, az aznapi tesztek és commitok. Minden nap kinyitható.
import { workDays, dayName, RESULT } from './derive.js';
import { h, badge, code } from './dom.js';
import { statusBadge, suiteText, taskLink, taskLinks, chevron, field, choice, clearButton, bindFilters } from './parts.js';

const KINDS = [['Fejlesztések', ['fejlesztes', 'eszkoz']], ['Javítások', ['hiba']], ['Tananyag', ['tananyag']], ['Ellenőrzések', ['teszt']], ['Tervek', ['terv']], ['Kiadás', ['kiadas']]];
const RESULT_LOOK = { sikeres: ['ok', 'rendben'], bukott: ['bad', 'hiba'] };

const block = (title, className, items) => items.length > 0 && h('section', { class: 'block' }, h('h3', null, title), h('ul', { class: className }, ...items));

const work = ({ task, summary }, projects) => h('li', null,
  h('div', { class: 'work-head' }, h('div', null, taskLink(task), h('p', { class: 'muted' }, `${task.id}, ${projects.get(task.project)}`)), statusBadge(task.status)),
  h('ul', { class: 'bullets' }, ...summary.map(s => h('li', null, s))));

const ciRow = r => h('li', null, h('div', { class: 'test-head' }, code(r.commit), badge(...(RESULT_LOOK[r.result] || ['calm', 'var']), `CI ${RESULT[r.result] || r.result}`)), suiteText(r) && h('p', { class: 'muted' }, suiteText(r)));
const ownRow = ({ task, test }) => h('li', null, h('div', null, test.name || 'Helyi futás', ' (', taskLink(task, task.id), ')'), h('p', { class: 'muted' }, test.result || suiteText(test)));
const eventRow = (e, byId) => h('li', null, h('strong', null, e.title), h('p', { class: 'muted' }, e.text, e.kind === 'engedely' ? [' (', ...taskLinks(e.tasks.map(id => byId.get(id)).filter(Boolean)), ')'] : null));
const commitRow = ({ sha, subject, tasks }) => h('li', null, code(sha), h('span', null, subject, tasks.length ? ' (' : null, ...tasks.flatMap((t, i) => [i ? ', ' : null, taskLink(t, t.id)]), tasks.length ? ')' : null));

function day(d, open, projects, hasGit, byId) {
  const counts = [d.work.length && `${d.work.length} munka`, d.ci.length + d.own.length && `${d.ci.length + d.own.length} teszt`, d.commits.length && `${d.commits.length} commit`, d.events.length && `${d.events.length} engedély és kiadás`].filter(Boolean);
  return h('details', { class: 'panel day', 'data-key': d.date, open },
    h('summary', null, h('span', { class: 'line-title' }, h('strong', null, dayName(d.date)), h('span', { class: 'muted' }, counts.join(', '))), chevron()),
    h('div', { class: 'day-body' },
      !d.work.length && h('p', { class: 'muted' }, 'Ehhez a naphoz nincs összefoglaló.'),
      ...KINDS.map(([title, types]) => block(title, 'works', d.work.filter(w => types.includes(w.task.type)).map(w => work(w, projects)))),
      block('Engedélyek és kiadások', 'tests', d.events.map(e => eventRow(e, byId))),
      block('Tesztek', 'tests', [...d.own.map(ownRow), ...d.ci.map(ciRow)]),
      block('Commitok', 'commits', d.commits.map(commitRow)),
      !hasGit && h('p', { class: 'muted' }, 'A commitokhoz GitHub-adat kell. A frissítés: npm run admin.')));
}

export function worklog(data, snapshot = null) {
  const projects = new Map(data.projects.map(p => [p.id, p.name])), byId = new Map(data.tasks.map(t => [t.id, t])), all = workDays(data, snapshot);
  const list = h('div', { class: 'stack' }), count = h('p', { class: 'muted', 'aria-live': 'polite' });
  const root = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Munkanapló'), count),
    h('section', { class: 'panel filters', 'aria-label': 'Szűrők' },
      field('Nap', 'day', choice(all.map(d => [d.date, dayName(d.date)]))),
      field('Projekt', 'project', choice(data.projects.map(p => [p.id, p.name]))), clearButton()), list);
  bindFilters(root, f => {
    const days = workDays(data, snapshot, f.project).filter(d => !f.day || d.date === f.day);
    count.textContent = `${days.length} / ${all.length} nap`;
    list.replaceChildren(...(days.length ? days.map((d, i) => day(d, i === 0, projects, !!snapshot, byId)) : [h('p', { class: 'panel' }, 'Nincs a szűrésnek megfelelő nap.')]));
  });
  return root;
}
