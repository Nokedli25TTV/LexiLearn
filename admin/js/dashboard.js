// A központ váza: adatok betöltése, menü, oldalváltás, téma
import { h, icon } from './dom.js';
import { overview } from './overview.js';
import { roadmap } from './roadmap.js';
import { worklog } from './worklog.js';
import { tasksPage } from './tasks.js';

const FILES = ['settings', 'projects', 'roadmap', 'tasks', 'worklog', 'releases', 'tests', 'history'];
export const PAGES = [
  { id: 'attekintes', title: 'Áttekintés', render: overview },
  { id: 'roadmap', title: 'Roadmap', render: roadmap },
  { id: 'naplo', title: 'Munkanapló', render: worklog },
  { id: 'feladatok', title: 'Feladatok', render: tasksPage },
  { id: 'kiadasok', title: 'Kiadások', phase: 4, about: 'Mi vár kiadásra, mi van élesben, mi van kizárva, és mit talált a kiadási őr.' },
  { id: 'statisztikak', title: 'Statisztikák', phase: 3, about: 'Aktivitás, feladatállapotok, átfutás és teszteredmények időben.' },
  { id: 'technika', title: 'Technika', phase: 3, about: 'Ágak, CI-futások, tesztszámok és verziók.' }
];

// Az appban elszigetelt keretben fut: az adatot az app adja át, miután a szabály kiadta neki (js/app/dev-panel.js)
const framed = window.parent !== window && !document.getElementById('adat');
const tell = tipus => window.parent.postMessage({ tipus }, '*');
const fromApp = () => new Promise(ok => {
  addEventListener('message', function take(e) {
    if (e.source !== window.parent || e.data?.tipus !== 'kozpont:adat') return;
    removeEventListener('message', take);
    ok({ data: e.data.data, snapshot: e.data.snapshot });
  });
  tell('kozpont:kesz');
});

async function load() {
  const embedded = document.getElementById('adat');
  if (embedded) return JSON.parse(embedded.textContent);
  if (framed) return fromApp();
  const get = async name => { const res = await fetch(`data/${name}.json`); if (!res.ok) throw new Error(`${name}.json: ${res.status}`); return res.json(); };
  const data = Object.fromEntries(await Promise.all(FILES.map(async n => [n, await get(n)])));
  // a GitHub-pillanatkép hiányozhat: az Áttekintés ezt kimondja
  return { data, snapshot: await get('github').catch(() => null) };
}

const planned = page => h('div', { class: 'page' }, h('div', { class: 'page-head' }, h('h1', null, page.title)),
  h('section', { class: 'panel' }, h('p', null, page.about), h('p', { class: 'muted' }, `Ez az oldal a ${page.phase}. fázisban készül el. Az adatai már a nyilvántartásban vannak.`)));

function show(state) {
  // #/oldal vagy #/oldal/elem: a feladat, a nap és a mérföldkő közvetlenül is megnyitható
  const [id, key] = location.hash.replace(/^#\/?/, '').split('/'), page = PAGES.find(p => p.id === id) || PAGES[0], main = document.getElementById('tartalom');
  main.replaceChildren(page.render ? page.render(state.data, state.snapshot) : planned(page));
  document.title = `${page.title} · LexiLearn fejlesztői központ`;
  for (const a of document.querySelectorAll('#menu a')) {
    if (a.dataset.page === page.id) { a.setAttribute('aria-current', 'page'); a.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current');
  }
  const target = key && [...main.querySelectorAll('[data-key]')].find(el => el.dataset.key === key);
  if (target?.tagName === 'DETAILS') target.open = true;
  return target || null;
}

function go(state) {
  const target = show(state);
  if (!target) { document.getElementById('tartalom').focus({ preventScroll: true }); scrollTo(0, 0); return; }
  target.scrollIntoView?.({ block: 'start' });
  target.querySelector('summary')?.focus({ preventScroll: true });
}

function theme() {
  const root = document.documentElement, button = document.getElementById('tema');
  const paint = () => { button.textContent = root.dataset.theme === 'dark' ? 'Világos téma' : 'Sötét téma'; };
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('kozpont_tema', root.dataset.theme); } catch { /* a tárhely tiltva: csak erre a megnyitásra szól */ }
    paint();
  });
  paint();
}

// A keretben az oldalváltás nem kerül az előzményekbe, így a vissza gomb a központot zárja be. A téma az appé
function framedLinks() {
  document.documentElement.dataset.keret = '';
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="#/"]');
    if (a) { e.preventDefault(); location.replace(a.getAttribute('href')); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') tell('kozpont:bezar'); });
}

export async function start() {
  if (framed) framedLinks();
  document.getElementById('menu').replaceChildren(...PAGES.map(p => h('a', { href: `#/${p.id}`, 'data-page': p.id }, icon(p.id), p.title)));
  theme();
  const main = document.getElementById('tartalom');
  try {
    const state = await load();
    show(state)?.scrollIntoView?.({ block: 'start' });
    addEventListener('hashchange', () => go(state));
  } catch (e) {
    main.replaceChildren(h('div', { class: 'page' }, h('h1', null, 'Az adatok nem töltődtek be'), h('p', null, `${e.message}. A saját gépen: npm run admin. Az appban a Profil fejlesztői paneljéről nyílik.`)));
  }
}

start();
