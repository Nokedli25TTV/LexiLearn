// LexiLearn – spanish/practice.js
// A spanyol gyakorlómodulok közös köre: igeragozás, jelentés, választás, kiegészítés, mondatépítés, hibajavítás.
//  - A kérdéseket a modulok képernyője adja (spanish/modules.js), a sorrendjüket és a lehetőségeket a spanish/tasks.js.
//  - Minden válasz azonnal mentődik (spanish/progress.js), a kör állása is (core/round-runs.js): a félbehagyott kör folytatható.
//  - A szavak ismétlését és állapotát a körök nem érintik.
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, leaveRound, registerRoundModule, storeRound } from '../core/round-runs.js';
import { currentMode } from '../core/state.js';
import { escHtml, shuffle } from '../core/util.js';
import { speakWord } from '../practice/tts.js';
import { showScreen } from '../ui/screens.js';
import { letterKeysHtml } from './cards.js';
import { PRONOUNS, checkExact, dropPronoun } from './check.js';
import { TENSES, conjugate, describe, explain, formIndex, personName } from './conjugate.js';
import { loadSpanishCourse, spanishCourse } from './lessons.js';
import { recordSpanishAnswer } from './progress.js';
import { TASK_KINDS, conjItem, conjOptions, orderDiff, taskItem, taskOptions } from './tasks.js';
import { spanishMeaning } from './words.js';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isEs = () => currentMode === 'spanish';
const AUTO_NEXT_MS = 1000;
const PLACES = {
  grammar: 'a Nyelvtani szerkezetek oldalán', conj: 'az Igeragozás oldalán', order: 'a Mondatépítés oldalán',
  cloze: 'a Hiányos mondatok oldalán', errors: 'a Hibáim oldalán'
};
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const SPEAKER = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';

const es = text => `<b lang="es">${escHtml(text)}</b>`;
// A magyar magyarázatban {…} közt áll a spanyol
const mixedHtml = text => escHtml(text).replace(/\{([^{}]*)\}/g, '<b lang="es">$1</b>');

/* ── A kérdés adatai ─────────────────────────────────────── */
const modeOf = item => ({ mean: 'choice', choice: 'choice', order: 'build' })[item.task?.t] || R.input;
const kindOf = item => (item.task ? TASK_KINDS[item.task.t] : TENSES[item.tense].name);
// A megoldott mondat: ezt mutatja a válasz, és ezt mondja a hang
function solved(item) {
  if (!item.task) return conjugate(item.verb, item.tense, item.person).form;
  const { t, q, a } = item.task;
  return t === 'mean' ? q : /___/.test(q || '') ? q.replace('___', a[0]) : a[0];
}
const answersOf = item => {
  if (item.task) return item.task.a;
  const c = conjugate(item.verb, item.tense, item.person);
  return [c.form, ...c.alt];
};

let _index = null; // a tanult igék összes alakja: a hibajelzés megmondja, mit írt be a tanuló
function knownForm(form) {
  const { verbs, twins } = spanishCourse();
  _index ||= formIndex(verbs);
  const at = _index.get(form);
  return at ? at.map(describe).join('; ') : Object.hasOwn(twins, form) ? twins[form] : spanishMeaning(form);
}

/* ── A kör ───────────────────────────────────────────────── */
let R = null;
let _timer = null;

/**
 * @param {{ mod: string, title: string, items: object[], input: 'type'|'choice', vosotros?: boolean, origin?: string, point?: string }} round
 *   mod: melyik modul köre; origin: ide tér vissza; point: a nyelvtani elem, ha egy elem oldaláról indult
 */
function startSpanishRound({ mod, title, items, input, vosotros = false, origin = 'esmodule', point = '' }) {
  if (!isEs() || !items.length) return false;
  clearTimeout(_timer);
  closeRound(`es-${mod}`);
  R = { mod, title, items, input, vosotros, origin, point, idx: 0, answers: [], mastered: [], cur: null, ended: false };
  return showRound();
}
function showRound() {
  showScreen('esquiz');
  $('screen-es-quiz')?.classList.remove('is-end');
  if (R.idx >= R.items.length) finish(); else renderQuestion();
  return true;
}

function sentenceHtml(text, fill = '') {
  const gap = fill ? `<span class="gq-mark is-reveal">${escHtml(fill)}</span>` : '<span class="gq-blank"><span class="sr-only">hiányzó szó</span></span>';
  return escHtml(text).replace('___', gap);
}

function askOf(item, mode) {
  if (item.task.ask) return mixedHtml(item.task.ask);
  return {
    mean: 'Mit jelent?', choice: 'Melyik illik a helyére?', cloze: mode === 'type' ? 'Írd be a hiányzó szót' : 'Melyik szó hiányzik?',
    order: 'Rakd ki spanyolul', fix: mode === 'type' ? 'Hibás a mondat. Javítsd ki' : 'Hibás a mondat. Melyik a helyes?'
  }[item.task.t];
}

function promptHtml(item, mode) {
  if (!item.task) {
    return `
      <div class="cq-dict"><span class="cq-word" lang="es">${escHtml(item.verb.inf)}</span><span class="cq-meaning">${escHtml(item.verb.hu)}</span></div>
      <p class="cq-target">${escHtml(TENSES[item.tense].name)}: <b lang="es">${escHtml(R.cur.who)}</b></p>`;
  }
  const { t, q, hu } = item.task;
  return `
      <p class="gq-ask">${askOf(item, mode)}</p>
      ${q ? `<p class="es-sentence" id="esq-sentence" lang="es">${sentenceHtml(q)}</p>` : ''}
      ${hu ? `<p class="${t === 'order' ? 'es-sentence' : 'gq-hu'}">${escHtml(hu)}</p>` : ''}`;
}

const DUNNO = '<button type="button" class="kq-dunno" onclick="esQuizDontKnow()">Nem tudom</button>';
function controlsHtml(item, mode) {
  if (mode === 'choice') {
    const hu = item.task?.t === 'mean';
    return `<div class="gq-options" role="group" aria-label="Lehetőségek">${R.cur.options.map((o, i) =>
      `<button type="button" class="gq-opt" data-i="${i}" onclick="esQuizPick(${i})"${hu ? '' : ' lang="es"'}>${escHtml(o)}</button>`).join('')}</div>`;
  }
  if (mode === 'build') {
    return `
      <p class="cj-build-label mm-area-label">A mondat</p>
      <div class="mm-answer" id="esq-answer" role="group" aria-label="A válaszod"></div>
      <div class="mm-pool" id="esq-pool" role="group" aria-label="Szavak"></div>
      <div class="es-build-bottom">${DUNNO}<button type="button" class="kq-check" id="esq-check" onclick="esQuizBuildCheck()" disabled>Ellenőrzés</button></div>`;
  }
  const attrs = `id="esq-input" class="kq-input${item.task?.t === 'fix' ? ' es-area' : ''}" lang="es" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"`;
  return `
      ${letterKeysHtml('esq-input')}
      <form class="kq-type${item.task?.t === 'fix' ? ' es-type-area' : ''}" onsubmit="esQuizSubmit(event)">
        ${item.task?.t === 'fix'
    ? `<textarea ${attrs} rows="2" aria-label="A javított mondat">${escHtml(item.task.q)}</textarea>`
    : `<input type="text" ${attrs} aria-label="${item.task ? 'A hiányzó szó' : 'A ragozott alak'}">`}
        <button type="submit" class="kq-check">Ellenőrzés</button>
      </form>
      ${DUNNO}`;
}

function renderQuestion() {
  const item = R.items[R.idx], n = R.items.length, mode = modeOf(item);
  const fill = $('esq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / n})`;
  $('esq-count').textContent = `${R.idx + 1} / ${n}`;
  R.cur = {
    item, mode, t0: now(), done: false,
    who: item.task ? '' : shuffle(PRONOUNS[item.person])[0],
    options: mode === 'choice' ? (item.task ? taskOptions(item.task) : conjOptions(item, R.vosotros)) : [],
    tiles: mode === 'build' ? shuffle(item.task.tiles) : [], placed: []
  };
  $('esq-body').innerHTML = `
    <div class="kq-card ${item.task ? 'gq-card' : 'cq-card'}">
      <p class="kq-kind">${escHtml(kindOf(item))}</p>
      ${promptHtml(item, mode)}
      <div class="gq-feedback es-feedback" id="esq-feedback" aria-live="polite"></div>
    </div>
    <div class="es-controls" id="esq-controls">${controlsHtml(item, mode)}</div>
    <div class="next-bar" id="esq-next" hidden><button class="next-btn" onclick="esQuizNext()">Tovább ${ARROW}</button></div>`;
  if (mode === 'build') renderTiles();
  if (mode === 'type') setTimeout(focusInput, 100);
}
function focusInput() {
  const input = $('esq-input');
  if (!input || R?.cur?.done || document.body.dataset.screen !== 'esquiz') return;
  input.focus({ preventScroll: true });
  input.setSelectionRange?.(input.value.length, input.value.length);
}

/* ── Mondatépítés ────────────────────────────────────────── */
const placedText = c => c.placed.map(i => c.tiles[i]).join(' ');
function renderTiles(focus = null) {
  const c = R.cur;
  const tile = i => `<button type="button" class="cj-piece mm-piece es-piece" data-i="${i}" onclick="esQuizMove(${i})"${c.done ? ' disabled' : ''}><span lang="es">${escHtml(c.tiles[i])}</span></button>`;
  $('esq-answer').innerHTML = c.placed.map(tile).join('') || '<p class="mm-empty">Koppints a szavakra a mondat sorrendjében</p>';
  $('esq-pool').innerHTML = c.tiles.map((_, i) => i).filter(i => !c.placed.includes(i)).map(tile).join('');
  $('esq-check').disabled = c.done || !c.placed.length;
  if (focus !== null) document.querySelector(`#esq-controls .es-piece[data-i="${focus}"]`)?.focus({ preventScroll: true });
}
// Egy szó a tálcáról a mondat végére, vagy a mondatból vissza
function esQuizMove(i) {
  const c = R?.cur;
  if (!c || c.done || c.mode !== 'build' || !c.tiles[i]) return;
  c.placed = c.placed.includes(i) ? c.placed.filter(x => x !== i) : [...c.placed, i];
  renderTiles(i);
}
function esQuizBuildCheck() {
  const c = R?.cur;
  if (!c || c.done || c.mode !== 'build' || !c.placed.length) return;
  const given = placedText(c), v = checkExact(given, c.item.task.a);
  // Itt az ékezetes és az ékezet nélküli szó külön csempe (tu, tú): a rossz csempe nem elírás
  settle(v.kind === 'accent' ? { ...v, ok: false, kind: 'wrong' } : v, given);
}

/* ── Válasz ──────────────────────────────────────────────── */
function esQuizPick(i) {
  const c = R?.cur;
  if (!c || c.done || c.mode !== 'choice' || c.options[i] === undefined) return;
  const given = c.options[i], ok = answersOf(c.item).includes(given), about = ok || c.item.task ? '' : knownForm(given);
  settle({ ok, kind: ok ? 'exact' : about ? 'other' : 'wrong', form: answersOf(c.item)[0], other: given, about }, given);
}
function esQuizSubmit(e) {
  e?.preventDefault?.();
  const c = R?.cur, input = $('esq-input');
  if (!c || c.done || c.mode !== 'type') return;
  const given = input.value.trim();
  if (!given) { input.focus(); return; }
  settle(checkExact(c.item.task ? given : dropPronoun(given, c.item.person), answersOf(c.item), knownForm), given);
}
function esQuizDontKnow() {
  const c = R?.cur;
  if (c && !c.done) settle({ ok: false, kind: 'wrong', form: answersOf(c.item)[0] }, null);
}

function settle(verdict, given) {
  const c = R.cur, { item } = c, { ok } = verdict;
  c.done = true;
  const res = recordSpanishAnswer(item.task
    ? { area: 'tasks', id: item.id, kind: item.task.t, point: item.task.g[0] }
    : { area: 'conj', id: item.id, kind: item.tense }, ok);
  if (res.justMastered) R.mastered.push(item);
  R.answers.push({ item, ok, ms: Math.max(0, now() - c.t0), given });
  storeRound(`es-${R.mod}`);
  showResult(verdict, given, res.justMastered);
}

function showResult(verdict, given, justMastered) {
  const c = R.cur, { item, mode } = c, { ok } = verdict;
  if (mode === 'choice') {
    document.querySelectorAll('#esq-controls .gq-opt').forEach(b => {
      const o = c.options[Number(b.dataset.i)];
      b.disabled = true;
      b.classList.add(answersOf(item).includes(o) ? 'is-correct' : o === given ? 'is-wrong' : 'is-dim');
    });
  } else if (mode === 'build') {
    renderTiles();
    $('esq-answer').classList.add(ok ? 'is-correct' : 'is-wrong');
    $('esq-controls').classList.add('is-answered');
  } else {
    const input = $('esq-input');
    input.disabled = true;
    input.classList.add(ok ? 'is-correct' : 'is-wrong');
    $('esq-controls').classList.add('is-answered');
  }
  const gap = item.task && /___/.test(item.task.q || '');
  if (gap) $('esq-sentence').innerHTML = sentenceHtml(item.task.q, verdict.form);
  $('esq-feedback').innerHTML = feedbackHtml(verdict, given, justMastered);
  // A ragozásnál a hibátlan válasz után magától jön a következő; a mondatoknál a magyarázat is olvasnivaló
  if (!item.task && ok && verdict.kind === 'exact') { _timer = setTimeout(esQuizNext, AUTO_NEXT_MS); return; }
  const next = $('esq-next');
  next.hidden = false;
  setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30);
}

function feedbackHtml(verdict, given, justMastered) {
  const { item, mode } = R.cur, { ok, kind, form } = verdict;
  const mean = item.task?.t === 'mean';
  const shown = mean ? escHtml(form) : es(form);
  const title = ok ? (kind === 'accent' ? `Helyes, az ékezetekkel: ${shown}` : `Helyes${justMastered ? ' · begyakorolt' : ''}`) : `Helyesen: ${shown}`;
  // Ami mellette jó: csak a mondatoknál, ahol több megoldás van
  const also = mean ? [] : answersOf(item).filter(a => a !== form);
  const notes = [];
  if (kind === 'other') notes.push(`Ez egy másik ${_index.has(verdict.other) ? 'alak' : 'szó'}: ${es(verdict.other)} (${escHtml(verdict.about)}).`);
  if (mode === 'build' && !ok && given) {
    const { missing, extra } = orderDiff(given, item.task.a);
    if (!missing.length && !extra.length) notes.push('A szavak jók, a sorrend nem.');
    if (missing.length) notes.push(`Kimaradt: ${es(missing.join(', '))}.`);
    if (extra.length) notes.push(`Fölösleges: ${es(extra.join(', '))}.`);
  }
  const why = item.task ? mixedHtml(item.task.why) : ok ? '' : escHtml(explain(item.verb, item.tense, item.person));
  return `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${title}</span>
        <button type="button" class="kq-speak" onclick="speakEsQuiz()" aria-label="Meghallgatás">${SPEAKER}</button>
      </div>
      ${notes.length ? `<p class="cj-diag">${notes.join(' ')}</p>` : ''}
      ${also.length ? `<p class="cj-diag">Így is jó: ${also.map(es).join(' ')}</p>` : ''}
      ${why ? `<p class="gq-fb-watch">${why}</p>` : ''}`;
}

function speakEsQuiz() { if (R?.cur) speakWord(solved(R.cur.item), false); }

function esQuizNext() {
  clearTimeout(_timer);
  if (!R?.cur?.done) return;
  R.idx++;
  if (R.idx >= R.items.length) finish(); else renderQuestion();
}

/* ── A kör vége ──────────────────────────────────────────── */
const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };
const labelOf = item => (item.task ? escHtml(solved(item)) : `${escHtml(item.verb.inf)} → ${escHtml(solved(item))}`);
const personOf = item => `${TENSES[item.tense].name.toLowerCase()}, ${personName(item.tense, item.person)}`;
const huOf = ({ task }) => task.hu || (task.t === 'mean' ? task.a[0] : '');

function finish() {
  clearRound(`es-${R.mod}`);
  R.ended = true;
  const total = R.answers.length, misses = R.answers.filter(a => !a.ok), correct = total - misses.length, p = total ? correct / total : 0;
  R.misses = misses.map(a => a.item);
  const fill = $('esq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-es-quiz')?.classList.add('is-end');
  const row = (item, note) => `<li class="re-err gq-end-row"><span class="re-err-word"><span lang="es">${labelOf(item)}</span></span><span class="re-err-meaning">${note}</span></li>`;
  const again = R.origin === 'stats' ? '' : `<button class="${misses.length ? 'btn-quiet' : 'cta-learn cta-compact'}" onclick="esQuizAgain()">${misses.length ? 'Új kör' : '<span class="cta-main">Új kör</span>'}</button>`;
  $('esq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${misses.length ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">${escHtml(R.title)} · ${total} kérdés</p>
      </header>
      <section class="goal re-score${p === 1 ? ' is-done' : ''}" aria-label="Pontosság">
        <div class="goal-head"><span class="goal-label">Pontosság</span><span class="goal-count"><strong>${Math.round(p * 100)}%</strong> helyes</span></div>
        <div class="goal-bar" style="--p:${p}"><div class="goal-bar-fill"></div></div>
      </section>
      <dl class="kpi-strip re-kpis">
        <div class="kpi"><dt class="kpi-label">Helyes</dt><dd class="kpi-value">${correct}</dd></div>
        <div class="kpi"><dt class="kpi-label">Hibás</dt><dd class="kpi-value">${misses.length}</dd></div>
        <div class="kpi"><dt class="kpi-label">Idő</dt><dd class="kpi-value">${fmtSecs(R.answers.reduce((s, a) => s + a.ms, 0))}</dd></div>
      </dl>
      ${R.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Begyakorolt ebben a körben · ${R.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${R.mastered.map(x => row(x, escHtml(x.task ? huOf(x) : personOf(x)))).join('')}</ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(({ item }) => row(item, item.task ? mixedHtml(item.task.why) : escHtml(explain(item.verb, item.tense, item.person)))).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">
        ${misses.length ? `<button class="cta-learn cta-compact" onclick="esQuizRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>` : ''}
        ${again}
        <button class="btn-quiet" onclick="esQuizDone()">Vissza</button>
      </div>
    </div>`;
  R.cur = null;
}

function esQuizRetryWrong() {
  if (R?.misses?.length) startSpanishRound({ ...R, items: shuffle(R.misses) });
}
function esQuizDone() {
  const origin = R?.origin || 'esmodule';
  clearTimeout(_timer);
  R = null;
  $('esq-body').innerHTML = '';
  showScreen(origin);
}
// Kilépés a kör közben: a válaszok már mentve vannak, a kör a modul oldalán folytatható
function quitEsQuiz() {
  if (R && !R.ended) leaveRound(`es-${R.mod}`);
  esQuizDone();
}

/* ── Félbehagyott kör ────────────────────────────────────── */
function snapshot(mod) {
  if (!R || R.mod !== mod || R.ended || !R.answers.length) return null;
  const next = R.cur?.done ? R.idx + 1 : R.idx;
  const ids = list => list.map(x => x.id);
  return {
    entry: { date: todayKey(), total: R.answers.length, correct: R.answers.filter(a => a.ok).length },
    where: { done: next, total: R.items.length },
    resume: {
      title: R.title, ids: ids(R.items), input: R.input, vosotros: R.vosotros, origin: R.origin, point: R.point, idx: next,
      answers: R.answers.map(a => ({ id: a.item.id, ok: a.ok, ms: Math.round(a.ms) })), mastered: ids(R.mastered)
    }
  };
}
// Egy kérdés az azonosítójából; null, ha már nincs a tananyagban
function itemOf(id) {
  const { tasks, verbs } = spanishCourse();
  return tasks.has(id) ? taskItem(tasks.get(id)) : conjItem(id, verbs);
}
function resume(mod, d) {
  if (!isEs() || !Array.isArray(d.ids) || !d.ids.length || !Array.isArray(d.answers) || !Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.ids.length) return false;
  const items = d.ids.map(itemOf), answered = d.answers.map(a => itemOf(a?.id)), mastered = (d.mastered || []).map(itemOf);
  if (![...items, ...answered, ...mastered].every(Boolean)) return false;
  clearTimeout(_timer);
  R = {
    mod, title: String(d.title || ''), point: String(d.point || ''), items, mastered, idx: d.idx, cur: null, ended: false, vosotros: d.vosotros === true,
    input: d.input === 'choice' ? 'choice' : 'type', origin: ['esmodule', 'esgrammar', 'stats'].includes(d.origin) ? d.origin : 'esmodule',
    answers: d.answers.map((a, i) => ({ item: answered[i], ok: a.ok === true, ms: Number(a.ms) || 0, given: null }))
  };
  return showRound();
}
Object.entries(PLACES).forEach(([mod, place]) => registerRoundModule(`es-${mod}`, {
  screen: 'esquiz', place, snapshot: () => snapshot(mod), commit: () => {}, resume: d => resume(mod, d), current: () => R?.cur,
  load: async () => { if (!(await loadSpanishCourse())) throw new Error('A spanyol nyelvtan nem töltődött le'); },
  render: () => { if (document.body?.dataset.screen === 'esmodule') showScreen('esmodule'); }
}));

const esQuizState = () => R;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'esquiz' || !R || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitEsQuiz(); return; }
    const c = R.cur;
    if (!c) return;
    if (c.done) { if (e.key === 'Enter') { e.preventDefault(); esQuizNext(); } return; }
    if (c.mode === 'choice' && /^[1-4]$/.test(e.key)) { e.preventDefault(); esQuizPick(Number(e.key) - 1); return; }
    if (e.key !== 'Enter' || e.target.closest?.('button')) return;
    if (c.mode === 'build') { e.preventDefault(); esQuizBuildCheck(); }
    if (c.mode === 'type' && e.target.id === 'esq-input') { e.preventDefault(); esQuizSubmit(); } // a többsoros mezőben sem új sor
  });
}

export {
  esQuizBuildCheck, esQuizDone, esQuizDontKnow, esQuizMove, esQuizNext, esQuizPick, esQuizRetryWrong, esQuizState, esQuizSubmit,
  itemOf, mixedHtml, quitEsQuiz, speakEsQuiz, startSpanishRound
};
