// Napi munkanapló: a dátum és a feladat a nyilvántartásból, a commitok a GitHub-pillanatképből jönnek.
import { STATUS, commitsOfTask, short } from './derive.js';
import { h, badge, code } from './dom.js';
const taskBadge = status => badge(status === 'kesz' ? 'ok' : status === 'blokkolt' ? 'bad' : 'calm',
  status === 'kesz' ? 'rendben' : status === 'blokkolt' ? 'hiba' : 'var', STATUS[status] || status);
function entry(item, task, data, snapshot) {
  if (!task) return h('article', { class: 'log-entry' }, h('p', null, item.summary.join(' ')));
  const commits = commitsOfTask(task, snapshot?.commits || []);
  const project = data.projects.find(p => p.id === task.project)?.name || task.project;
  return h('article', { class: 'log-entry' },
    h('div', { class: 'log-entry-head' }, h('div', null, h('strong', null, task.title), h('p', { class: 'muted' }, task.id + ' · ' + project)), taskBadge(task.status)),
    h('ul', { class: 'log-summary' }, ...item.summary.map(s => h('li', null, s))),
    commits.length ? h('p', { class: 'muted log-commits' }, 'Kapcsolódó commitok: ', ...commits.map((sha, i) => [i ? ' ' : '', code(short(sha))])) : null);
}
function renderEntries(host, data, snapshot, selectedDay, selectedProject) {
  const tasks = new Map(data.tasks.map(t => [t.id, t]));
  const filtered = data.worklog.filter(w => (!selectedDay || w.date === selectedDay) &&
    (!selectedProject || tasks.get(w.task)?.project === selectedProject)).slice().sort((a, b) => b.date.localeCompare(a.date));
  host.replaceChildren();
  if (!filtered.length) { host.append(h('section', { class: 'panel empty-state' }, 'Nincs bejegyzés a kiválasztott szűrőkkel.')); return; }
  const groups = new Map();
  for (const item of filtered) { if (!groups.has(item.date)) groups.set(item.date, []); groups.get(item.date).push(item); }
  for (const [date, items] of groups) {
    const group = h('section', { class: 'panel log-day' }, h('div', { class: 'log-day-head' },
      h('h2', null, date), badge('calm', 'var', items.length + ' bejegyzés')));
    for (const item of items) group.append(entry(item, tasks.get(item.task), data, snapshot));
    host.append(group);
  }
}
export function worklog(data, snapshot = null) {
  const project = h('select', { 'aria-label': 'Projekt szűrése', 'data-filter': 'project' },
    h('option', { value: '' }, 'Minden projekt'), ...data.projects.map(p => h('option', { value: p.id }, p.name)));
  const date = h('input', { type: 'date', 'aria-label': 'Nap szűrése', 'data-filter': 'day' });
  const clear = h('button', { type: 'button', class: 'quiet-button' }, 'Szűrők törlése');
  const list = h('div', { class: 'log-list', 'aria-live': 'polite' });
  const root = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Munkanapló'), h('p', { class: 'muted' }, 'Napi bontásban minden rögzített fejlesztés, javítás és ellenőrzés.')),
    h('section', { class: 'panel filters' }, h('label', null, 'Dátum', date), h('label', null, 'Projekt', project), clear), list);
  const update = () => renderEntries(list, data, snapshot, date.value, project.value);
  date.addEventListener('change', update); project.addEventListener('change', update);
  clear.addEventListener('click', () => { date.value = ''; project.value = ''; update(); });
  update();
  return root;
}
