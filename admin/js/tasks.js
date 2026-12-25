// Feladatok: kereshető, szűrhető lista; kinyitva a feladat teljes története
import { STATUS, TYPE, PRIORITY, RELEASE_STATE, RESULT, releaseState, filterTasks, commitsOfTask, dayName, short } from './derive.js';
import { h, badge, code } from './dom.js';
import { statusBadge, releaseBadge, suiteText, taskLinks, subtaskList, chevron, field, choice, clearButton, bindFilters } from './parts.js';

const part = (title, ...body) => h('section', { class: 'block' }, h('h3', null, title), ...body);

function testRow(t, data) {
  if (t.source !== 'ci') return h('li', null, h('div', null, t.name || 'Helyi futás'), h('p', { class: 'muted' }, `${dayName(t.date)}: ${t.result || suiteText(t)}`));
  const run = data.tests.findLast(r => r.commit === t.commit && r.result === 'sikeres');
  return h('li', null, h('div', { class: 'test-head' }, code(t.commit), badge(run ? 'ok' : 'calm', run ? 'rendben' : 'var', run ? `CI ${RESULT[run.result]}` : 'Nincs CI-eredmény')), run && suiteText(run) && h('p', { class: 'muted' }, suiteText(run)));
}

function card(task, state, data, snapshot, byId) {
  const project = data.projects.find(p => p.id === task.project)?.name, milestone = data.roadmap.find(m => m.id === task.milestone)?.title;
  const subjects = new Map((snapshot?.commits || []).map(c => [short(c.sha), c.subject])), commits = commitsOfTask(task, snapshot?.commits), parents = task.dependsOn.map(id => byId.get(id)).filter(Boolean);
  const fact = (label, value) => value && h('div', null, h('dt', null, label), h('dd', null, value));
  return h('details', { class: 'panel task', 'data-key': task.id },
    h('summary', null, h('span', { class: 'line-title' }, h('strong', null, task.title), h('span', { class: 'muted' }, `${task.id}, ${TYPE[task.type].toLowerCase()}, ${PRIORITY[task.priority].toLowerCase()} prioritás`)),
      h('span', { class: 'badges' }, statusBadge(task.status), releaseBadge(state)), chevron()),
    h('div', { class: 'task-body' },
      h('p', null, task.why),
      task.blocker && h('p', { class: 'blocker' }, h('strong', null, 'Ezért áll: '), task.blocker),
      h('dl', { class: 'facts' }, fact('Projekt', project), fact('Mérföldkő', milestone), fact('Kezdés', dayName(task.opened)), fact('Lezárás', task.closed && dayName(task.closed))),
      task.subtasks.length > 0 && part(`Részfeladatok, ${task.subtasks.filter(s => s.done).length} / ${task.subtasks.length} kész`, subtaskList(task.subtasks)),
      parents.length > 0 && part('Függőségek', h('p', null, ...taskLinks(parents))),
      part('Tesztek', task.tests.length ? h('ul', { class: 'tests' }, ...task.tests.map(t => testRow(t, data))) : h('p', { class: 'muted' }, 'Ehhez a feladathoz még nincs teszteredmény.')),
      commits.length > 0 && part('Commitok', h('ul', { class: 'commits' }, ...commits.map(sha => h('li', null, code(sha), subjects.has(sha) && h('span', null, subjects.get(sha)))))),
      task.limits.length > 0 && part('Megjegyzések', h('ul', { class: 'bullets' }, ...task.limits.map(x => h('li', null, x)))),
      task.docs.length > 0 && part('Leírások', h('ul', { class: 'files' }, ...task.docs.map(d => h('li', null, code(d)))))));
}

export function tasksPage(data, snapshot = null) {
  const byId = new Map(data.tasks.map(t => [t.id, t])), state = new Map(data.tasks.map(t => [t.id, releaseState(t, { releases: data.releases.releases, snapshot })]));
  const list = h('div', { class: 'stack' }), count = h('p', { class: 'muted', 'aria-live': 'polite' }), used = new Set(state.values());
  const root = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Feladatok'), count),
    h('section', { class: 'panel filters wide', 'aria-label': 'Szűrők' },
      field('Keresés', 'query', h('input', { type: 'search', placeholder: 'Azonosító, cím, leírás vagy commit' })),
      field('Projekt', 'project', choice(data.projects.map(p => [p.id, p.name]))),
      field('Típus', 'type', choice(Object.entries(TYPE))),
      field('Státusz', 'status', choice(Object.entries(STATUS))),
      field('Prioritás', 'priority', choice(Object.entries(PRIORITY))),
      field('Kiadás', 'release', choice(Object.entries(RELEASE_STATE).filter(([k]) => used.has(k)))), clearButton()),
    !snapshot && h('p', { class: 'panel' }, 'Nincs letöltött GitHub-adat, ezért az éles állapot nem látszik. A frissítés: npm run admin.'), list);
  bindFilters(root, f => {
    const tasks = filterTasks(data.tasks, f, { state, commits: snapshot?.commits });
    count.textContent = `${tasks.length} / ${data.tasks.length} feladat`;
    list.replaceChildren(...(tasks.length ? tasks.map(t => card(t, state.get(t.id), data, snapshot, byId)) : [h('p', { class: 'panel' }, 'Nincs a szűrésnek megfelelő feladat.')]));
  });
  return root;
}
