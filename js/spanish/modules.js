// LexiLearn – spanish/modules.js
// A spanyol gyakorlómodulok a Modulok képernyőn, a modulok oldala (miből, hány kérdés, hogyan) és a nyelvtani elemek magyarázata.
// A kör a spanish/practice.js-ben fut. A beállítások közösek a modulokban, a spanyol gyakorlás beállításaival mentődnek.
import { pausedRound, roundResumeHtml } from '../core/round-runs.js';
import { appData, currentMode } from '../core/state.js';
import { contentState, saveSettings } from '../core/storage.js';
import { escHtml, jsArg } from '../core/util.js';
import { speakWord } from '../practice/tts.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { openModules, showScreen } from '../ui/screens.js';
import { TENSES, conjugate, personName, personsOf } from './conjugate.js';
import { courseState, spanishCourse, startedLessons } from './lessons.js';
import { esQuizState, itemOf, mixedHtml, startSpanishRound } from './practice.js';
import { itemStat, masteryOf, needsRepair, totalOf } from './progress.js';
import { TASK_KINDS, conjItems, pickItems, scopeTest, taskItem } from './tasks.js';

const $ = id => document.getElementById(id);
const isEs = () => currentMode === 'spanish';

// kinds: a modul feladattípusai; input: gépelős és választós kérdése is van
const MODULES = {
  grammar: { title: 'Nyelvtani szerkezetek', kinds: ['mean', 'choice'], icon: 'la', tone: 'green', phase: 'Nyelvtan', desc: 'Szabályok magyarul, példákkal és kérdésekkel.' },
  order: { title: 'Mondatépítés', kinds: ['order'], icon: '¿?', tone: 'teal', phase: 'Szórend', desc: 'A magyar mondatot kirakod spanyolul, szavakból.' },
  cloze: { title: 'Hiányos mondatok', kinds: ['cloze', 'fix'], input: true, icon: '…', tone: 'violet', phase: 'Igealak, névelő, névmás', desc: 'Pótolod a hiányzó szót, vagy kijavítod a hibás mondatot.' },
  conj: { title: 'Igeragozás', input: true, icon: '-o', tone: 'blue', phase: 'Igék', desc: 'Beírod vagy kiválasztod a kért igealakot.' },
  errors: { title: 'Hibáim', input: true, icon: '2×', tone: 'amber', phase: 'Hibajavítás', desc: 'A rontott mondatok, amíg jól nem mennek.' }
};
const INPUTS = { type: 'Gépelés', choice: 'Választás' };
const SIZES = [10, 15, 20];

const view = { mod: 'grammar', filter: '', point: '' }; // a nyitott modul, a kiválasztott elem a szűrőben, és a nyitott magyarázat

/* ── Beállítások ─────────────────────────────────────────── */
function options() {
  const o = appData.spanish.practiceOptions?.modules || {};
  const weeks = weeksOf();
  return {
    scope: o.scope === 'all' || weeks.includes(Number(o.scope)) ? String(o.scope) : 'started',
    size: SIZES.includes(o.size) ? o.size : SIZES[0],
    input: Object.hasOwn(INPUTS, o.input) ? o.input : 'type',
    vosotros: o.vosotros === true
  };
}
function setOptions(patch) {
  const all = appData.spanish.practiceOptions;
  all.modules = { ...options(), ...patch };
  saveSettings();
  renderEsModule();
}
const setEsScope = scope => setOptions({ scope });
const setEsSize = size => setOptions({ size });
const setEsInput = input => setOptions({ input });
const toggleVosotros = () => setOptions({ vosotros: !options().vosotros });
function setEsFilter(point) { view.filter = point; renderEsModule(); }

/* ── Kérdések ────────────────────────────────────────────── */
const weeksOf = () => [...new Set((spanishCourse()?.lessons || []).map(l => l.week))];
const fitsNow = scope => scopeTest(scope, { started: startedLessons(), lessons: new Set(spanishCourse().lessons.map(l => l.no)) });
const statOf = item => itemStat(item.task ? 'tasks' : 'conj', item.id);
const repairs = () => [...spanishCourse().tasks.values()].filter(t => needsRepair(t.id));

function poolOf(mod, o = options()) {
  const { verbs, tasks } = spanishCourse(), fits = fitsNow(o.scope);
  if (mod === 'conj') return conjItems(verbs, fits, o.vosotros);
  if (mod === 'errors') return repairs().map(taskItem);
  return [...tasks.values()].filter(t => MODULES[mod].kinds.includes(t.t) && fits([t.lesson])).map(taskItem);
}
const filtered = (items, point) => (point ? items.filter(x => x.task.g[0] === point) : items);
// Egy elem feladatai a magyarázata végén: a saját leckéjéből és a már elkezdettekből, minden típusból
function pointItems(point) {
  const started = startedLessons();
  return [...spanishCourse().tasks.values()].filter(t => t.g[0] === point.id && (t.lesson === point.lesson || started.has(t.lesson))).map(taskItem);
}

function startEsModule(mod = view.mod) {
  const o = options(), items = pickItems(filtered(poolOf(mod, o), mod === view.mod ? view.filter : ''), statOf, o.size);
  view.mod = mod;
  return startSpanishRound({ mod, title: MODULES[mod].title, items, input: o.input, vosotros: o.vosotros });
}
function startEsPoint(id = view.point) {
  const point = spanishCourse()?.points.find(p => p.id === id), o = options();
  if (!point) return false;
  return startSpanishRound({ mod: 'grammar', title: point.title, items: pickItems(pointItems(point), statOf, o.size), input: o.input, origin: 'esgrammar', point: id });
}
// „Új kör” a kör végén: ugyanonnan, friss kérdésekkel
function esQuizAgain() {
  const r = esQuizState();
  if (!r) return false;
  return (r.point ? startEsPoint(r.point) : startEsModule(r.mod)) || (showScreen('esmodule'), false);
}
// Kör megadott szerkezetekből vagy alakokból (a Statisztika „Gyakorlás ezekkel” gombjai); a vége oda tér vissza
function practiceEsPoints(ids) {
  const points = (spanishCourse()?.points || []).filter(p => ids.includes(p.id)), o = options();
  return startSpanishRound({ mod: 'grammar', title: 'Leggyengébb szerkezetek', items: pickItems(points.flatMap(pointItems), statOf, o.size), input: o.input, origin: 'stats' });
}
function practiceEsForms(ids) {
  const items = spanishCourse() ? ids.map(itemOf).filter(Boolean) : [];
  return startSpanishRound({ mod: 'conj', title: 'Leggyengébb alakok', items, input: options().input, origin: 'stats' });
}

/* ── A Modulok képernyő kártyái ──────────────────────────── */
// A tananyag állapota a kártyák és az oldalak helyén, amíg nincs meg; üres, ha megvan
function courseNoteHtml() {
  if (courseState() === 'ready') return '';
  return contentState() === 'failed' || courseState() === 'failed'
    ? '<p class="lt-note">A spanyol nyelvtan első letöltéséhez kapcsolat kell. Utána kapcsolat nélkül is gyakorolhatsz.</p><button type="button" class="btn-quiet es-retry" onclick="retryContent()">Újra</button>'
    : '<p class="lt-note" role="status">A spanyol nyelvtan betöltése. Az első megnyitáskor letöltődik erre az eszközre.</p>';
}
const mastered = (area, ids) => ids.filter(id => masteryOf(itemStat(area, id)) === 'mastered').length;
const tasksOf = mod => [...spanishCourse().tasks.values()].filter(t => MODULES[mod].kinds.includes(t.t)).map(t => t.id);
function metaOf(mod) {
  const { points, verbs } = spanishCourse();
  if (mod === 'errors') return `${repairs().length} feladat vár javításra`;
  if (mod === 'conj') { const n = mastered('conj', allForms().map(x => x.id)); return n ? `${n} alak begyakorolt` : `${verbs.length} ige · jelen idő`; }
  const [area, ids, unit] = mod === 'grammar' ? ['grammar', points.map(p => p.id), 'szerkezet'] : ['tasks', tasksOf(mod), 'mondat'];
  const n = mastered(area, ids);
  return n ? `${n} / ${ids.length} ${unit} begyakorolt` : `${ids.length} ${unit}`;
}
const allForms = () => conjItems(spanishCourse().verbs, fitsNow('all'), true);

function esModuleCard(mod) {
  if (!spanishCourse() || (mod === 'errors' && !repairs().length && !pausedRound('es-errors'))) return '';
  const { title, icon, tone, phase, desc } = MODULES[mod];
  return moduleCardHtml({ cls: `es-${mod}-card`, onclick: `openEsModule('${mod}')`, icon, tone, phase, title, desc, meta: metaOf(mod), lang: 'es' });
}

/* ── Egy modul oldala ────────────────────────────────────── */
function openEsModule(mod) {
  if (!Object.hasOwn(MODULES, mod)) return;
  if (mod !== view.mod) view.filter = '';
  view.mod = mod;
  showScreen('esmodule');
}
const esModuleBack = () => openModules();

const seg = (label, items, active, fn) => `<div class="segmented${items.length > 3 ? ' segmented-wrap' : ''}" role="radiogroup" aria-label="${label}">${items.map(([k, name]) =>
  `<button role="radio" class="${active === k ? 'active' : ''}" aria-checked="${active === k}" onclick="${fn}(${jsArg(k)})">${name}</button>`).join('')}</div>`;
const section = (id, title, body) => `
    <section class="pf-section" aria-labelledby="${id}">
      <h2 class="pf-title" id="${id}">${title}</h2>
      ${body}
    </section>`;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>';
const LEVEL_NAMES = { new: '', bad: 'legutóbb hibás', learning: 'gyakorlás alatt', mastered: 'begyakorolt' };
function pointsHtml(points) {
  return `<div class="cj-groups">${points.map(p => {
    const level = masteryOf(itemStat('grammar', p.id)), done = level === 'mastered';
    return `<button type="button" class="cj-group es-point${done ? ' is-on' : ''}" onclick="openEsGrammar('${p.id}')">
      <span class="cj-group-check" aria-hidden="true">${done ? CHECK : ''}</span>
      <span class="cj-group-text"><b>${escHtml(p.title)}</b><span lang="es">${escHtml(p.pattern)}</span></span>
      <span class="cj-group-lesson">${p.lesson}. lecke${LEVEL_NAMES[level] ? `<br>${LEVEL_NAMES[level]}` : ''}</span>
    </button>`;
  }).join('')}</div>`;
}

function progressHtml(mod) {
  const rows = mod === 'conj'
    ? Object.entries(TENSES).map(([key, t]) => [t.name, totalOf('conj', key)])
    : (MODULES[mod].kinds || []).map(k => [TASK_KINDS[k], totalOf('tasks', k)]);
  const done = rows.filter(([, s]) => s.c + s.w);
  return done.length ? section('em-progress', 'Eddigi válaszaid', done.map(([name, s]) => `
      <div class="perf-row">
        <span class="perf-name">${escHtml(name)}<small>${s.c} / ${s.c + s.w} helyes</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${s.c / (s.c + s.w)})"></span></span>
        <span class="perf-pct">${pct(s.c, s.c + s.w)}%</span>
      </div>`).join('')) : '';
}

function renderEsModule() {
  const body = $('em-body'), mod = view.mod, m = MODULES[mod];
  if (!body) return;
  $('em-title').textContent = m.title;
  $('em-sub').textContent = m.desc;
  if (!isEs() || courseState() !== 'ready') { body.innerHTML = courseNoteHtml(); return; }
  const { points } = spanishCourse(), o = options(), all = poolOf(mod, o);
  const usable = m.kinds ? points.filter(p => all.some(x => x.task.g[0] === p.id)) : [];
  if (!usable.some(p => p.id === view.filter)) view.filter = '';
  const n = Math.min(o.size, filtered(all, view.filter).length);
  const scopes = [['started', 'Elkezdett leckék'], ...weeksOf().map(w => [String(w), `${w}. hét`]), ['all', 'Mind']];
  body.innerHTML = `${roundResumeHtml(`es-${mod}`)}
    ${mod === 'grammar' ? section('em-points', 'Magyarázatok', pointsHtml(points)) : ''}
    ${mod === 'errors' ? '<p class="pf-text cj-note">Egy mondat két egymás utáni jó válasz után kerül ki innen.</p>' : section('em-scope', 'Miből', `${seg('Miből', scopes, o.scope, 'setEsScope')}
      ${o.scope === 'started' ? '<p class="pf-text cj-note">Az a lecke elkezdett, amelyikből már tanultál szót. Az első mindig az.</p>' : ''}
      ${usable.length > 1 ? `<label class="cj-sublabel" for="em-filter">Nyelvtani elem</label>
      <select class="sort-select es-select" id="em-filter" onchange="setEsFilter(this.value)">
        <option value="">Mindegyik</option>
        ${usable.map(p => `<option value="${p.id}"${p.id === view.filter ? ' selected' : ''}>${p.lesson}. lecke: ${escHtml(p.title)}</option>`).join('')}
      </select>` : ''}
      ${mod === 'conj' ? `<button type="button" class="pf-toggle" role="switch" aria-checked="${o.vosotros}" onclick="toggleVosotros()">
        <span>A vosotros alakokat is kérdezze</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
      <p class="pf-text">A vosotros Spanyolországban a tegező többes szám. Latin-Amerikában az ustedes áll helyette.</p>` : ''}`)}
    ${m.input ? section('em-input', 'Válaszadás', seg('Válaszadás', Object.entries(INPUTS), o.input, 'setEsInput')) : ''}
    ${section('em-size', 'Kérdések száma', seg('Kérdések száma', SIZES.map(s => [s, s]), o.size, 'setEsSize'))}
    ${progressHtml(mod)}
    <div class="kana-start">
      <button class="cta-learn cta-compact" onclick="startEsModule()" ${n ? '' : 'disabled'}>
        <span class="cta-main">${n ? `Kör indítása · ${n} kérdés` : mod === 'errors' ? 'Nincs javításra váró feladat' : 'Ebben a szűkítésben nincs kérdés'}</span>
      </button>
    </div>`;
}

/* ── Egy nyelvtani elem magyarázata ──────────────────────── */
function openEsGrammar(id) {
  view.point = id;
  showScreen('esgrammar');
}
function esGrammarBack() {
  openEsModule('grammar');
}
const SPEAKER = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';

function tableHtml(p) {
  const cell = text => mixedHtml(text);
  if (p.table) {
    return `<div class="cr-table"><div class="cr-table-wrap" tabindex="0" role="region" aria-label="Táblázat: ${escHtml(p.title)}"><table>
      <thead><tr>${p.table.head.map(h => `<th scope="col">${cell(h)}</th>`).join('')}</tr></thead>
      <tbody>${p.table.rows.map(([first, ...rest]) => `<tr><th scope="row">${cell(first)}</th>${rest.map(c => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div></div>`;
  }
  if (!p.verb) return '';
  const { inf, tense } = p.verb, verb = spanishCourse().verbs.find(v => v.inf === inf);
  return `<div class="cr-table"><p class="cr-table-cap"><b lang="es">${escHtml(inf)}</b> (${escHtml(verb.hu)}), ${TENSES[tense].name.toLowerCase()}</p><div class="cr-table-wrap"><table>
      <thead><tr><th scope="col">Személy</th><th scope="col">Alak</th></tr></thead>
      <tbody>${personsOf(tense).map(person => `<tr${person === '2p' ? ' class="es-rare"' : ''}><th scope="row" lang="es">${escHtml(personName(tense, person))}</th><td lang="es">${escHtml(conjugate(verb, tense, person).form)}</td></tr>`).join('')}</tbody>
    </table></div></div>`;
}

function renderEsGrammar() {
  const body = $('eg-body'), points = spanishCourse()?.points || [], at = points.findIndex(p => p.id === view.point), p = points[at];
  if (!body) return;
  if (!isEs() || !p) { $('eg-title').textContent = 'Nyelvtan'; $('eg-sub').textContent = ''; body.innerHTML = courseNoteHtml(); return; }
  const n = Math.min(options().size, pointItems(p).length);
  const [wrong, right, why] = p.trap;
  const step = (q, label) => (q ? `<button type="button" class="btn-quiet" onclick="openEsGrammar('${q.id}')"><span class="es-step">${label}</span>${escHtml(q.title)}</button>` : '<span></span>');
  $('eg-title').textContent = p.title;
  $('eg-sub').textContent = `${p.lesson}. lecke · ${p.level} · lektorálatlan`;
  body.innerHTML = `${view.point === pausedRound('es-grammar')?.resume.point ? roundResumeHtml('es-grammar', { idSuffix: '-point' }) : ''}
    <p class="es-pattern" lang="es">${escHtml(p.pattern)}</p>
    ${p.text.map(t => `<p class="es-text">${mixedHtml(t)}</p>`).join('')}
    ${tableHtml(p)}
    <section class="wi-sec" aria-labelledby="eg-ex">
      <h2 class="pf-title" id="eg-ex">Példák</h2>
      <ul class="gr-examples">${p.ex.map(([es, hu], i) => `
        <li class="gr-ex">
          <button type="button" class="gr-speak" onclick="speakEsExample(${i})" aria-label="Meghallgatás: ${escHtml(es)}">${SPEAKER}</button>
          <span class="gr-ex-text"><span class="gr-ja" lang="es">${escHtml(es)}</span><span class="gr-hu">${escHtml(hu)}</span></span>
        </li>`).join('')}</ul>
    </section>
    <section class="wi-sec is-watch" aria-labelledby="eg-trap">
      <h2 class="pf-title" id="eg-trap">Tipikus hiba</h2>
      <p class="es-trap"><span class="es-trap-label">Nem így:</span> <s lang="es">${escHtml(wrong)}</s></p>
      <p class="es-trap"><span class="es-trap-label">Hanem így:</span> <b lang="es">${escHtml(right)}</b></p>
      <p class="gr-hu">${mixedHtml(why)}</p>
    </section>
    <nav class="es-steps" aria-label="További magyarázatok">${step(points[at - 1], 'Előző')}${step(points[at + 1], 'Következő')}</nav>
    <div class="kana-start">
      <button class="cta-learn cta-compact" onclick="startEsPoint()"><span class="cta-main">Gyakorlás ezzel · ${n} kérdés</span></button>
    </div>`;
}
function speakEsExample(i) {
  const ex = spanishCourse()?.points.find(p => p.id === view.point)?.ex[i];
  if (ex) speakWord(ex[0], false);
}

if (typeof document !== 'undefined') {
  document.addEventListener('lexi:es-course', () => {
    const { screen } = document.body.dataset;
    if (screen === 'esmodule') renderEsModule();
    if (screen === 'esgrammar') renderEsGrammar();
  });
}

export {
  courseNoteHtml, esGrammarBack, esModuleBack, esModuleCard, esQuizAgain, openEsGrammar, openEsModule, practiceEsForms, practiceEsPoints, renderEsGrammar, renderEsModule,
  setEsFilter, setEsInput, setEsScope, setEsSize, speakEsExample, startEsModule, startEsPoint, toggleVosotros
};
