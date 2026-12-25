// Áttekintés: hol tart a fejlesztés, mi vár kiadásra, és van-e teendő
import { summarize, recentWork, timeOf, dayOf, STATUS, short } from './derive.js';
import { h, icon, badge, code } from './dom.js';

const CI = { sikeres: ['ok', 'rendben', 'CI sikeres'], bukott: ['bad', 'hiba', 'CI elbukott'], megszakitva: ['calm', 'var', 'CI megszakítva'], fut: ['calm', 'var', 'CI fut'] };
const ciBadge = ci => (ci ? badge(...(CI[ci.result] || ['calm', 'var', `CI: ${ci.result}`])) : badge('calm', 'var', 'Nincs CI-adat'));
const section = (title, note, ...body) => h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', null, title), note && h('p', { class: 'muted' }, note)), ...body);

function kpi(s) {
  const cell = (label, value, unit, note) => h('div', { class: 'kpi' }, h('dt', null, label), h('dd', null, h('strong', null, String(value)), unit && h('span', { class: 'unit' }, unit), h('p', null, note)));
  const k = s.kpi;
  return h('dl', { class: 'kpis' },
    cell('Elkészült feladatok', k.done, `/ ${k.total}`, 'A nyilvántartás összes feladatából'),
    cell('Kiadásra vár', k.waiting, null, k.waiting ? `Japán és közös. Jóváhagyott kiadásban: ${k.approved}` : 'Minden kiadható feladat éles'),
    cell('Folyamatban', k.active.length, null, k.active.map(t => t.id).join(', ') || 'Nincs megkezdett feladat'),
    cell('Nyitott hibajegy', k.bugs.length, null, k.bugs.map(t => t.id).join(', ') || 'Nincs nyitott hiba'));
}

const meter = (done, total, label) => h('div', { class: 'meter', role: 'img', 'aria-label': `${label}: ${done} / ${total} feladat kész` }, h('span', { 'data-w': total ? Math.round((done / total) * 100) : 0 }));

function projectTable(s) {
  const release = p => {
    if (!p.releasable) return badge('calm', 'zarva', 'Kizárt');
    if (p.waiting) return badge('info', 'var', `${p.waiting} kiadásra vár`);
    return badge('ok', 'rendben', 'Nincs elmaradás');
  };
  const rest = p => ['folyamatban', 'teszteles', 'blokkolt', 'tervezett', 'felretett'].filter(k => p.byStatus[k]).map(k => `${p.byStatus[k]} ${STATUS[k].toLowerCase()}`).join(', ') || 'nincs';
  return h('table', { class: 'grid' },
    h('thead', null, h('tr', null, ...['Projekt', 'Elkészült', 'Hátravan', 'Kiadás'].map(t => h('th', { scope: 'col' }, t)))),
    h('tbody', null, ...s.projects.map(p => h('tr', null,
      h('th', { scope: 'row' }, p.name),
      h('td', { 'data-label': 'Elkészült' }, h('div', { class: 'with-meter' }, meter(p.done, p.total, p.name), h('span', { class: 'num' }, `${p.done} / ${p.total}`))),
      h('td', { 'data-label': 'Hátravan' }, rest(p)),
      h('td', { 'data-label': 'Kiadás' }, release(p))))));
}

function milestoneList(s) {
  return h('ul', { class: 'milestones' }, ...s.milestones.map(m => h('li', null,
    h('span', { class: 'name' }, m.title), meter(m.done, m.total, m.title), h('span', { class: 'num' }, m.total ? `${m.done} / ${m.total}` : 'nincs felbontva'))));
}

const row = (label, ...value) => h('div', { class: 'row' }, h('dt', null, label), h('dd', null, ...value));

function releasePanel(s, data, snap) {
  const r = s.release, live = snap?.live;
  const holds = data.releases.holds.map(x => {
    const files = snap?.holds?.find(f => f.id === x.id)?.files || [];
    return h('details', null, h('summary', null, icon('zarva'), h('span', null, `${x.title}, ${files.length} fájl`), icon('lenyit', 'icon chevron')),
      h('p', { class: 'muted' }, `${x.reason} (${x.since}, ${x.task})`), h('ul', { class: 'files' }, ...files.map(f => h('li', null, code(f)))));
  });
  const guard = !r?.guard || r.guard.candidate !== r.candidate ? badge('calm', 'var', 'Az őr még nem nézte') : r.guard.ok ? badge('ok', 'rendben', 'Az őr átengedte') : badge('bad', 'hiba', `Az őr megállította, ${r.guard.problems.length} tétel`);
  return h('dl', { class: 'rows' },
    row('Éles', live ? [h('strong', null, `V${live.version || '?'}`), ' ', code(live.commit), live.date && h('span', { class: 'muted' }, ` ${dayOf(live.date)} óta`)] : 'nincs adat'),
    r && row('Jelölt', h('strong', null, r.id), ' ', code(short(r.candidate)), ' ', guard, h('p', { class: 'muted' }, `${r.guard?.commits ?? '?'} commit. ${r.candidateNote}`)),
    r && row('Jóváhagyás', r.approval ? [`${r.approval.date}. ${r.approval.scope}`] : 'nincs'),
    r && row('Indítás', r.started ? `Elindítva: ${r.started}` : 'Még nem indult el. A main és az éles app változatlan.'),
    row('Kizárva', h('p', null, `Projektek: ${data.projects.filter(p => !p.releasable).map(p => p.name).join(', ')}`), ...holds));
}

// A tesztszámok a nyilvántartásból valók: a CI naplójából átvett eredmény
const SUITES = [['vitest', 'egységteszt'], ['browser', 'böngészős'], ['offline', 'offline'], ['security', 'biztonsági'], ['rules', 'Firestore-szabály']];
function testLine(tests, commit) {
  const row = tests.findLast(t => t.commit === commit && t.vitest);
  if (!row) return h('span', { class: 'muted' }, 'A tesztek száma ehhez a commithoz még nincs átvéve.');
  return h('span', { class: 'muted' }, SUITES.filter(([k]) => row[k]).map(([k, name]) => `${row[k][0]} ${name}${row[k][1] ? `, ${row[k][1]} sikertelen` : ''}`).join(', '));
}

function branchPanel(snap, tests) {
  if (!snap) return h('p', null, 'Nincs letöltött GitHub-adat. A frissítés: npm run admin.');
  return h('ul', { class: 'branches' }, ...snap.branches.map(b => h('li', null,
    h('div', null, h('strong', null, b.label), h('span', { class: 'muted' }, ` ${b.name}`)),
    h('div', null, code(b.commit), h('span', { class: 'muted' }, ` ${timeOf(b.date)}`)),
    ciBadge(b.ci), testLine(tests, b.commit))),
    snap.local?.unpushed ? h('li', null, h('div', null, h('strong', null, 'Ezen a gépen')), h('div', null, code(snap.local.commit)), badge('info', 'var', `${snap.local.unpushed} feltöltetlen commit`)) : null);
}

const recent = data => h('ol', { class: 'recent' }, ...recentWork(data.worklog, data.tasks).map(w => h('li', null,
  h('div', { class: 'meta' }, h('time', { datetime: w.date }, w.date), h('span', null, w.task), h('span', null, data.projects.find(p => p.id === w.project)?.name || '')),
  h('strong', null, w.title), h('p', null, w.summary.join(' ')))));

const ALERT = { hiba: 'Hiba', figyelem: 'Figyelem', dontes: 'Döntésre vár' };

export function overview(data, snap, now = new Date()) {
  const s = summarize(data, snap, now);
  const root = h('div', { class: 'page' },
    h('div', { class: 'page-head' }, h('h1', null, 'Áttekintés'), h('p', { class: 'muted' }, snap ? `GitHub-adat: ${timeOf(snap.at)}` : 'GitHub-adat: nincs')),
    s.alerts.length ? h('ul', { class: 'alerts', 'aria-label': 'Teendők és figyelmeztetések' }, ...s.alerts.map(a => h('li', { class: a.level }, icon(a.level), h('p', null, h('strong', null, `${ALERT[a.level]}: `), a.text)))) : null,
    kpi(s),
    section('Projektek', 'A készültség a lezárt feladatok aránya, nem becslés.', projectTable(s)),
    h('div', { class: 'columns' },
      h('div', null, section('Kiadás', null, releasePanel(s, data, snap)), section('Legutóbbi munkák', null, recent(data))),
      h('div', null, section('Mérföldkövek', null, milestoneList(s)), section('Ágak és tesztek', null, branchPanel(snap, data.tests)))));
  for (const el of root.querySelectorAll('[data-w]')) el.style.setProperty('--w', el.dataset.w + '%');
  return root;
}
