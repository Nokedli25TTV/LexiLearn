// Kereshető feladatnyilvántartás részfeladatokkal, tesztekkel, commitokkal és kiadási állapottal.
import { STATUS, RELEASE_STATE, TYPE, releaseState, commitsOfTask, short } from './derive.js';
import { h, badge, code } from './dom.js';
const options = (values, first) => [h('option', { value: '' }, first), ...values.map(([value, label]) => h('option', { value }, label))];
const stateBadge = status => badge(status === 'kesz' ? 'ok' : status === 'blokkolt' ? 'bad' : 'calm',
  status === 'kesz' ? 'rendben' : status === 'blokkolt' ? 'hiba' : 'var', STATUS[status] || status);
const releaseBadge = state => badge(['eles', 'jovahagyva'].includes(state) ? 'ok' : ['kizart', 'kulon-dontes'].includes(state) ? 'calm' : 'info',
  state === 'eles' ? 'rendben' : state === 'kizart' || state === 'kulon-dontes' ? 'zarva' : 'var', RELEASE_STATE[state] || state);
function detail(task, data, snapshot, state) {
  const byId = new Map(data.tasks.map(t => [t.id, t])), commits = commitsOfTask(task, snapshot?.commits || []);
  const tests = (task.tests || []).map(t => {
    const suites = ['vitest', 'browser', 'offline', 'security', 'rules'].filter(k => t[k])
      .map(k => t[k][0] + ' ' + k + (t[k][1] ? ' (' + t[k][1] + ' sikertelen)' : ''));
    return h('li', null, h('strong', null, t.source === 'ci' ? 'CI · ' + t.commit : t.name || t.source),
      h('span', { class: 'muted' }, [t.date, t.result, ...suites].filter(Boolean).join(' · ')));
  });
  return h('details', { class: 'task-card' },
    h('summary', null, h('div', { class: 'task-title' }, h('strong', null, task.title), h('span', { class: 'muted' }, task.id + ' · ' + (TYPE[task.type] || task.type))),
      h('div', { class: 'task-badges' }, stateBadge(task.status), releaseBadge(state))),
    h('div', { class: 'task-detail' },
      h('p', null, task.why || ''),
      task.blocker ? h('p', { class: 'task-blocker' }, 'Blokkoló ok: ', task.blocker) : null,
      task.subtasks?.length ? h('section', null, h('h3', null, 'Részfeladatok'), h('ul', { class: 'check-list' }, ...task.subtasks.map(s => h('li', { class: s.done ? 'is-done' : '' }, h('span', null, s.done ? 'Kész' : 'Hátra van'), s.title)))) : null,
      task.dependsOn?.length ? h('p', { class: 'muted' }, 'Függőségek: ', ...task.dependsOn.map((id, i) => [i ? ', ' : '', byId.get(id)?.title || id])) : null,
      h('div', { class: 'task-meta' },
        h('span', null, 'Prioritás: ', h('strong', null, task.priority || 'nincs')),
        h('span', null, 'Projekt: ', h('strong', null, data.projects.find(p => p.id === task.project)?.name || task.project)),
        h('span', null, 'Kezdés: ', h('strong', null, task.opened || 'nincs')),
        h('span', null, 'Lezárás: ', h('strong', null, task.closed || 'nincs'))),
      task.limits?.length ? h('section', null, h('h3', null, 'Korlátok és megjegyzések'), h('ul', null, ...task.limits.map(x => h('li', null, x)))) : null,
      tests.length ? h('section', null, h('h3', null, 'Ellenőrzések'), h('ul', { class: 'task-tests' }, ...tests)) : h('p', { class: 'muted' }, 'Ehhez a feladathoz még nincs rögzített teszteredmény.'),
      commits.length ? h('section', null, h('h3', null, 'Kapcsolódó commitok'), h('div', { class: 'task-commits' }, ...commits.map(sha => code(short(sha))))) : null,
      task.docs?.length ? h('p', { class: 'muted' }, 'Dokumentáció: ', task.docs.join(', ')) : null));
}
function renderList(host, data, snapshot, filters) {
  const query = filters.query.trim().toLocaleLowerCase('hu-HU');
  const order = { blokkolt: 0, folyamatban: 1, teszteles: 2, tervezett: 3, kesz: 4, felretett: 5 };
  const tasks = data.tasks.filter(t => (!filters.project || t.project === filters.project) &&
    (!filters.status || t.status === filters.status) &&
    (!query || [t.id, t.title, t.why, ...(t.subtasks || []).map(s => s.title)].join(' ').toLocaleLowerCase('hu-HU').includes(query)))
    .slice().sort((a, b) => order[a.status] - order[b.status] || b.opened.localeCompare(a.opened) || a.id.localeCompare(b.id));
  host.replaceChildren();
  host.append(h('p', { class: 'muted task-count' }, tasks.length + ' / ' + data.tasks.length + ' feladat'));
  if (!tasks.length) { host.append(h('section', { class: 'panel empty-state' }, 'Nincs a szűrésnek megfelelő feladat.')); return; }
  for (const task of tasks) host.append(detail(task, data, snapshot, releaseState(task, { releases: data.releases.releases, snapshot })));
}
export function tasksPage(data, snapshot = null) {
  const search = h('input', { type: 'search', placeholder: 'Keresés azonosító, cím vagy leírás alapján', 'aria-label': 'Feladatok keresése', 'data-filter': 'query' });
  const project = h('select', { 'aria-label': 'Projekt szűrése', 'data-filter': 'project' }, ...options(data.projects.map(p => [p.id, p.name]), 'Minden projekt'));
  const status = h('select', { 'aria-label': 'Állapot szűrése', 'data-filter': 'status' }, ...options(Object.entries(STATUS), 'Minden állapot'));
  const list = h('div', { class: 'task-list', 'aria-live': 'polite' });
  const root = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Feladatok'), h('p', { class: 'muted' }, 'Keresés és szűrés a teljes fejlesztési nyilvántartásban.')),
    h('section', { class: 'panel filters task-filters' }, h('label', null, 'Keresés', search), h('label', null, 'Projekt', project), h('label', null, 'Állapot', status)), list);
  const update = () => renderList(list, data, snapshot, { query: search.value, project: project.value, status: status.value });
  search.addEventListener('input', update); project.addEventListener('change', update); status.addEventListener('change', update);
  update();
  return root;
}
