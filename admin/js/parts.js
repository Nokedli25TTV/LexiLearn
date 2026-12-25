// Az oldalak közös elemei: állapotjelölések, készültségi sáv, tesztszámok, részfeladatok, hivatkozás egy feladatra
import { STATUS, RELEASE_STATE, percent } from './derive.js';
import { h, icon, badge } from './dom.js';

const STATUS_LOOK = { kesz: ['ok', 'rendben'], blokkolt: ['bad', 'hiba'], felretett: ['calm', 'zarva'] };
export const statusBadge = status => badge(...(STATUS_LOOK[status] || ['calm', 'var']), STATUS[status] || status);
const RELEASE_LOOK = { eles: ['ok', 'rendben'], jovahagyva: ['calm', 'rendben'], kizart: ['calm', 'zarva'], 'kulon-dontes': ['calm', 'dontes'] };
export const releaseBadge = state => badge(...(RELEASE_LOOK[state] || ['calm', 'var']), RELEASE_STATE[state] || state);

export const meter = (done, total, label) => h('div', { class: 'meter', role: 'img', 'aria-label': `${label}: ${done} / ${total} feladat kész` }, h('span', { 'data-w': percent(done, total) }));
// A sáv hossza kódból kerül be: a lap tartalomszabálya az elemekbe írt stílust tiltja
export function fillMeters(root) { for (const el of root.querySelectorAll('[data-w]')) el.style.setProperty('--w', el.dataset.w + '%'); return root; }

const SUITES = [['vitest', 'egységteszt'], ['browser', 'böngészős'], ['offline', 'offline'], ['security', 'biztonsági'], ['rules', 'Firestore-szabály']];
export const suiteText = row => SUITES.filter(([k]) => row[k]).map(([k, name]) => `${row[k][0]} ${name}${row[k][1] ? `, ${row[k][1]} sikertelen` : ''}`).join(', ');

export const taskLink = (task, text = task.title) => h('a', { class: 'link', href: `#/feladatok/${task.id}` }, text);
export const taskLinks = tasks => tasks.flatMap((t, i) => [i ? ', ' : '', taskLink(t)]);
export const subtaskList = subtasks => h('ul', { class: 'subtasks' }, ...subtasks.map(s => h('li', { class: s.done ? 'done' : 'open' }, icon(s.done ? 'rendben' : 'var'), h('span', null, h('span', { class: 'sr' }, s.done ? 'Kész: ' : 'Hátravan: '), s.title))));
export const chevron = () => icon('lenyit', 'icon chevron');

// Szűrőmező; a neve a data-filter, ezen éri el az oldal
export const field = (label, name, control) => { control.setAttribute('data-filter', name); return h('label', null, h('span', null, label), control); };
export const choice = pairs => h('select', null, h('option', { value: '' }, 'Mind'), ...pairs.map(([value, label]) => h('option', { value }, label)));
export const clearButton = () => h('button', { type: 'button', class: 'button', 'data-clear': true }, 'Szűrők törlése');

// A szűrőmezők értékei, és újrarajzolás minden változáskor
export function bindFilters(root, draw) {
  const fields = [...root.querySelectorAll('[data-filter]')], read = () => Object.fromEntries(fields.map(f => [f.dataset.filter, f.value]));
  for (const f of fields) f.addEventListener(f.type === 'search' ? 'input' : 'change', () => draw(read()));
  root.querySelector('[data-clear]').addEventListener('click', () => { for (const f of fields) f.value = ''; draw(read()); });
  draw(read());
}
