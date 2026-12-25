// Roadmap: mérföldkövek, függőségek és a hozzájuk tartozó feladatok.
import { STATUS, progress } from './derive.js';
import { h, badge, code } from './dom.js';
const stateBadge = status => badge(status === 'kesz' ? 'ok' : status === 'blokkolt' ? 'bad' : 'calm',
  status === 'kesz' ? 'rendben' : status === 'blokkolt' ? 'hiba' : 'var', STATUS[status] || status);
const meter = (done, total, label) => h('div', { class: 'meter', role: 'img', 'aria-label': label + ': ' + done + ' / ' + total + ' feladat kész' },
  h('span', { 'data-w': total ? Math.round(done / total * 100) : 0 }));
function milestoneCard(m, data, byId, projects) {
  const tasks = data.tasks.filter(t => t.milestone === m.id), p = progress(tasks);
  const dependencies = (m.dependsOn || []).map(id => byId.get(id)).filter(Boolean);
  return h('article', { class: 'panel roadmap-card', 'data-project': m.project },
    h('div', { class: 'panel-head roadmap-head' },
      h('div', null, h('p', { class: 'eyebrow' }, 'Mérföldkő ' + m.order + ' · ' + (projects.get(m.project) || m.project)), h('h2', null, m.title)),
      badge(p.total && p.done === p.total ? 'ok' : 'calm', p.total && p.done === p.total ? 'rendben' : 'var', p.total ? p.done + '/' + p.total + ' kész' : 'Nincs feladat')),
    h('p', { class: 'roadmap-goal' }, m.goal || ''),
    h('div', { class: 'with-meter roadmap-meter' }, meter(p.done, p.total, m.title), h('span', { class: 'num' }, p.total ? Math.round(p.done / p.total * 100) + '%' : '–')),
    dependencies.length ? h('div', { class: 'roadmap-deps' }, h('strong', null, 'Függőségek: '), ...dependencies.map(d => h('span', { class: 'dependency' }, d.title))) : null,
    m.spec ? h('p', { class: 'muted roadmap-spec' }, 'Specifikáció: ', code(m.spec)) : null,
    tasks.length ? h('ul', { class: 'roadmap-tasks' }, ...tasks.map(t => h('li', null,
      h('span', null, h('strong', null, t.id), ' ', t.title), stateBadge(t.status)))) : h('p', { class: 'muted' }, 'Ehhez a mérföldkőhöz még nincs feladat rendelve.'));
}
export function roadmap(data) {
  const projects = new Map(data.projects.map(p => [p.id, p.name])), byId = new Map(data.roadmap.map(m => [m.id, m]));
  const root = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Roadmap'), h('p', { class: 'muted' }, 'Mérföldkövek, függőségek és tényleges feladatelőrehaladás.')),
    h('div', { class: 'roadmap-list' }, ...[...data.roadmap].sort((a, b) => a.order - b.order).map(m => milestoneCard(m, data, byId, projects))));
  for (const el of root.querySelectorAll('[data-w]')) el.style.setProperty('--w', el.dataset.w + '%');
  return root;
}
