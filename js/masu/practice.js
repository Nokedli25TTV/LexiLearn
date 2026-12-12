// LexiLearn – masu/practice.js (V13.161)
// Alap igék japán módban, a NihonCore „Alap igék (Masu forma)” moduljából: a Gyakorlás Modulok nézetének alképernyője
// (#screen-masu) és a kör (#screen-masu-quiz). A NihonCore három fázisa: a Megértés (magyarázat és bemutató: igét,
// időt, polaritást és kérdő alakot választasz, és élőben látod az alakot és a példamondatot) itt a képernyő tetején
// van; az Alkalmazás (Összerakó: a magyar mondathoz kiválasztod az igét, az idő és a polaritás celláját és a kérdő
// alakot) és az Automatizálás (Gyorskör: 10 kártya, kártyánként 5 másodperc, négy alak közül a helyes) a Gyakorlás
// része. Az Összerakó beállításai a NihonCore lobbija: kategóriák, igék, idő, polaritás, forma (mindegyikből legalább
// egy) és a kör hossza (1, 5, 10 vagy 16 feladat). A Gyorskörnél az időkorlát állítható (5 vagy 10 másodperc, vagy
// nincs). A haladás a japán globalStats.masu-ban; a válaszok a napi naplóba kerülnek, és a nap tanult nap.
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, intIn, leaveRound, registerRoundModule, roundResumeHtml, storeRound, streakOf } from '../core/round-runs.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import {
  MASU_CATEGORIES, MASU_DRILL_CARDS, MASU_DRILL_LIMIT_MS, MASU_EXPLANATION, MASU_POLARITIES, MASU_POLARITY_LABELS,
  MASU_SUFFIXES, MASU_TENSE_LABELS, MASU_TENSES, MASU_VERB_ORDER, MASU_VERBS
} from './data.js';
import {
  MASU_COMBO_TOTAL, MASU_DRILL_FAST_BONUS, MASU_DRILL_PTS, MASU_MATRIX_PTS, masuCategoryOn, masuCheck, masuContext, masuDefaultFilters, masuDictForm,
  masuDrillOptions, masuDrillPoints, masuExample, masuForm, masuMatrixTasks, masuPool, masuPrompt, masuShuffle
} from './engine.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const ROUNDS_KEPT = 40;
const COUNTS = [1, 5, 10, 16]; // a NihonCore lobbijának gombjai
const DEF_TIME = MASU_DRILL_LIMIT_MS / 1000; // a NihonCore 5 másodperce
const TIMES = [DEF_TIME, 10, 0]; // másodperc; 0: nincs időkorlát
const MODES = { matrix: 'Összerakó', drill: 'Gyorskör' };
const FIELD_NAMES = { verb: 'Ige', tense: 'Idő', polarity: 'Polaritás', question: 'Forma' };
const FILTER_DIMS = {
  tense: { name: 'Idő', vals: [['Non-past', 'Most (jelen)'], ['Past', 'Régen (múlt)']] },
  polarity: { name: 'Polaritás', vals: [['Affirmative', 'Állító'], ['Negative', 'Tagadó']] },
  question: { name: 'Forma', vals: [['false', 'Kijelentő'], ['true', 'Kérdő']] }
};
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const CROSS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';
const catName = id => MASU_CATEGORIES.find(c => c.id === id)?.name || '';
// a NihonCore magyarázatának kiemelése: **…** vastag, *…* dőlt
const marked = s => escHtml(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/([ぁ-んァ-ヶ一-龯ー]+)/g, '<span lang="ja">$1</span>');

/* ── Haladás és beállítások ──────────────────────────────── */

function msData() {
  const gs = appData.japanese.globalStats;
  if (!gs.masu) gs.masu = {};
  const d = gs.masu;
  d.totals = { matrix: { c: 0, w: 0 }, drill: { c: 0, w: 0 }, ...(d.totals || {}) };
  d.verbs = d.verbs || {}; // igénként helyes és hibás (mindkét módban)
  d.fields = d.fields || {}; // az Összerakó hibái mezőnként
  d.best = { matrix: 0, drill: 0, ...(d.best || {}) }; // leghosszabb sorozat módonként
  d.bestScore = d.bestScore || 0; // a Gyorskör legjobb pontszáma
  d.rounds = d.rounds || [];
  return d;
}
const attemptsOf = t => (t ? t.c + t.w : 0);

function msOpts() {
  const saved = appData.japanese.practiceOptions?.masu || {};
  const def = masuDefaultFilters();
  const o = { mode: 'matrix', count: 5, time: DEF_TIME, ...saved };
  o.verbs = { ...def.verbs, ...(saved.verbs || {}) };
  o.tense = { ...def.tense, ...(saved.tense || {}) };
  o.polarity = { ...def.polarity, ...(saved.polarity || {}) };
  o.question = { ...def.question, ...(saved.question || {}) };
  if (!MODES[o.mode]) o.mode = 'matrix';
  if (!COUNTS.includes(o.count)) o.count = 5;
  if (!TIMES.includes(o.time)) o.time = DEF_TIME;
  if (!MASU_VERB_ORDER.some(v => o.verbs[v])) o.verbs = def.verbs;
  Object.keys(FILTER_DIMS).forEach(dim => { if (!Object.values(o[dim]).some(Boolean)) o[dim] = def[dim]; });
  return o;
}
function setMsOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.masu = { ...msOpts(), ...patch };
  saveSettings();
}

// Egy válasz: módonként és igénként a helyes és a hibás válaszok, az Összerakó hibás mezői, a leghosszabb sorozat;
// a nap tanult nap, a válasz a napi naplóba kerül
function recordMasuAnswer(mode, verb, ok, { fields = null, streak = 0 } = {}) {
  const d = msData();
  const t = d.totals[mode] || { c: 0, w: 0 };
  d.totals[mode] = { c: t.c + (ok ? 1 : 0), w: t.w + (ok ? 0 : 1) };
  const v = d.verbs[verb] || { c: 0, w: 0 };
  d.verbs[verb] = { c: v.c + (ok ? 1 : 0), w: v.w + (ok ? 0 : 1) };
  if (fields && !ok) Object.entries(fields).forEach(([k, good]) => { if (!good) d.fields[k] = (d.fields[k] || 0) + 1; });
  d.best[mode] = Math.max(d.best[mode] || 0, streak);
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
}

/* ── A bemutató (a NihonCore Megértés fázisa) ────────────── */

const demo = { verb: 'arimasu', tense: 'Non-past', polarity: 'Affirmative', question: false };

// Az eredmény: az alak (a toldalék és a か kiemelve), a romaji, a példamondat
function demoOutHtml() {
  const out = masuForm(demo);
  const ex = masuExample(demo); // a magyar is a kiválasztott alakban
  return `
        <div class="mv-demo-head">
          <p class="mv-demo-label">Az ige most</p>
          <button type="button" class="kq-speak" onclick="masuDemoSpeak()" aria-label="Az alak felolvasása">${SPEAKER}</button>
        </div>
        <p class="mv-form" lang="ja"><span class="mv-stem">${escHtml(out.parts.stem.jp)}</span><span class="mv-suffix">${escHtml(out.parts.suffix.jp)}</span>${out.parts.question ? `<span class="mv-qmark">${out.parts.question.jp}</span>` : ''}</p>
        <p class="mv-form-ro"><span>${escHtml(out.parts.stem.roman)}</span><span class="mv-suffix">${escHtml(out.parts.suffix.roman)}</span>${out.parts.question ? `<span class="mv-qmark">${escHtml(out.parts.question.roman)}</span>` : ''}</p>
        <p class="mv-demo-label">Példamondat</p>
        <p class="mv-example" lang="ja">${escHtml(ex.before)}<b>${escHtml(out.jp)}</b>${demo.question ? '？' : '。'}</p>
        <p class="mv-example-hu">${escHtml(ex.hu)}</p>`;
}
// A kapcsolók: idő, polaritás, kérdő alak, alattuk az igék kategóriánként
function demoCtlHtml() {
  const verbChips = MASU_CATEGORIES.map(c => `
        <div class="mv-cat-group">
          <p class="mv-cat">${escHtml(c.name)}</p>
          <div class="chip-grid mm-chips" role="radiogroup" aria-label="${escHtml(c.name)}">${c.verbs.map(v => `<button type="button" role="radio" class="chip${demo.verb === v ? ' is-selected' : ''}" aria-checked="${demo.verb === v}" data-k="dv-${v}" onclick="setMasuDemoVerb('${v}')"><span lang="ja">${masuDictForm(v)}</span> <span class="chip-count">${escHtml(MASU_VERBS[v].meaning)}</span></button>`).join('')}</div>
        </div>`).join('');
  const seg = (label, entries, cur, fn) => `<div class="segmented" role="radiogroup" aria-label="${label}">${entries.map(([k, name]) => `<button role="radio" class="${cur === k ? 'active' : ''}" aria-checked="${cur === k}" data-k="${fn}-${k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  return `
        <div class="mv-demo-row">
          <div class="mv-demo-step"><p class="cj-build-label">Idő</p>${seg('Idő', MASU_TENSES.map(t => [t, MASU_TENSE_LABELS[t]]), demo.tense, 'setMasuDemoTense')}</div>
          <div class="mv-demo-step"><p class="cj-build-label">Polaritás</p>${seg('Polaritás', MASU_POLARITIES.map(p => [p, MASU_POLARITY_LABELS[p]]), demo.polarity, 'setMasuDemoPolarity')}</div>
        </div>
        <button class="pf-toggle mv-q-toggle" role="switch" aria-checked="${demo.question}" data-k="dq" onclick="toggleMasuDemoQuestion()">
          <span>Kérdő alak</span>
          <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
        </button>
        <div class="mv-demo-step">
          <p class="cj-build-label">Ige</p>
          ${verbChips}
        </div>`;
}
// Felül az eredmény (a képernyőn látszik, miközben a kapcsolókat nyomod), alatta a kapcsolók
const demoHtml = () => `
      <div class="mv-demo-out" id="mv-demo-out" aria-live="polite">${demoOutHtml()}
      </div>
      <div class="mv-demo-ctl" id="mv-demo-ctl">${demoCtlHtml()}
      </div>`;
// Csak a bemutató rajzolódik újra; a fókusz a lenyomott gombon marad
function refreshDemo() {
  const out = $('mv-demo-out');
  const ctl = $('mv-demo-ctl');
  if (!out || !ctl) return;
  const k = document.activeElement?.dataset?.k;
  out.innerHTML = demoOutHtml(); // az élő régió megmarad, csak a tartalma cserélődik (a felolvasó bemondja)
  ctl.innerHTML = demoCtlHtml();
  if (k) ctl.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true });
}
function setMasuDemoVerb(v) { if (MASU_VERBS[v]) { demo.verb = v; refreshDemo(); } }
function setMasuDemoTense(t) { if (MASU_TENSES.includes(t)) { demo.tense = t; refreshDemo(); } }
function setMasuDemoPolarity(p) { if (MASU_POLARITIES.includes(p)) { demo.polarity = p; refreshDemo(); } }
function toggleMasuDemoQuestion() { demo.question = !demo.question; refreshDemo(); }
function masuDemoSpeak() { speakWord(masuForm(demo).jp); }
const masuDemoState = () => ({ ...demo });

/* ── Az Alap igék képernyő ───────────────────────────────── */

function openMasuScreen() { showScreen('masu'); }
function masuScreenBack() { openPracticeModules(); }
function setMasuMode(m) { if (MODES[m]) { setMsOpts({ mode: m }); renderMasuScreen(); } }
function setMasuCount(v) { const n = Number(v); if (COUNTS.includes(n)) { setMsOpts({ count: n }); renderMasuScreen(); } }
function setMasuTime(v) { const n = Number(v); if (TIMES.includes(n)) { setMsOpts({ time: n }); renderMasuScreen(); } }
function toggleMasuVerb(v) {
  if (!MASU_VERBS[v]) return;
  const cur = msOpts().verbs;
  const next = { ...cur, [v]: !cur[v] };
  if (!MASU_VERB_ORDER.some(k => next[k])) { showToast('Igék: legalább egy maradjon bekapcsolva.'); return; }
  setMsOpts({ verbs: next });
  renderMasuScreen();
}
// A kategória: ha van bekapcsolt igéje, mind kikapcsol; ha nincs, mind bekapcsol
function toggleMasuCategory(id) {
  const cat = MASU_CATEGORIES.find(c => c.id === id);
  if (!cat) return;
  const cur = msOpts().verbs;
  const on = masuCategoryOn(id, cur);
  const next = { ...cur };
  cat.verbs.forEach(v => { next[v] = !on; });
  if (!MASU_VERB_ORDER.some(k => next[k])) { showToast('Kategóriák: legalább egy maradjon bekapcsolva.'); return; }
  setMsOpts({ verbs: next });
  renderMasuScreen();
}
function toggleMasuFilter(dim, val) {
  const def = FILTER_DIMS[dim];
  if (!def || !def.vals.some(([k]) => k === val)) return;
  const cur = msOpts()[dim];
  const next = { ...cur, [val]: !cur[val] };
  if (!Object.values(next).some(Boolean)) { showToast(`${def.name}: legalább egy maradjon bekapcsolva.`); return; }
  setMsOpts({ [dim]: next });
  renderMasuScreen();
}

function progressHtml() {
  const d = appData.japanese.globalStats.masu;
  if (!d?.totals) return '';
  const m = d.totals.matrix;
  const dr = d.totals.drill;
  const nm = attemptsOf(m);
  const nd = attemptsOf(dr);
  if (!nm && !nd) return '';
  const pct = t => Math.round((t.c / attemptsOf(t)) * 100);
  const lines = [];
  if (nm) lines.push(`Összerakó: ${nm} feladat, ${pct(m)}% helyes.`);
  if (nd) lines.push(`Gyorskör: ${nd} kártya, ${pct(dr)}% helyes, legjobb pontszám ${d.bestScore || 0}.`);
  const fieldErr = Object.entries(d.fields || {}).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  if (fieldErr.length) lines.push(`Az Összerakó hibái: ${fieldErr.map(([k, n]) => `${FIELD_NAMES[k].toLowerCase()} ${n}`).join(', ')}.`);
  const rows = MASU_VERB_ORDER.filter(v => attemptsOf(d.verbs?.[v])).map(v => {
    const t = d.verbs[v];
    const n = attemptsOf(t);
    return `
      <div class="perf-row">
        <span class="perf-name"><span lang="ja">${masuDictForm(v)}</span><small>${escHtml(MASU_VERBS[v].meaning)} · ${n} válasz</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${Math.round((t.c / n) * 100)}%</span>
      </div>`;
  }).join('');
  return `
    <section class="pf-section" aria-labelledby="mv-prog">
      <h2 class="pf-title" id="mv-prog">Haladás</h2>
      <p class="pf-text">${lines.join(' ')}</p>
      ${rows}
    </section>`;
}

function renderMasuScreen() {
  const body = $('mv-body');
  if (!body) return;
  const sub = $('mv-sub');
  if (!isJa()) {
    if (sub) sub.innerHTML = '';
    body.innerHTML = '<p class="lt-note">Az Alap igék a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  const o = msOpts();
  const combos = masuPool(o).length;
  if (sub) sub.innerHTML = `<span><b>${MASU_VERB_ORDER.filter(v => o.verbs[v]).length}</b> / ${MASU_VERB_ORDER.length} ige</span><span><b>${combos}</b> / ${MASU_COMBO_TOTAL} alak</span>`;
  const seg = (label, entries, cur, fn) => `<div class="segmented" role="radiogroup" aria-label="${label}">${entries.map(([k, name]) => `<button role="radio" class="${cur === k ? 'active' : ''}" aria-checked="${cur === k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  const chip = (on, onclick, label, count = null) => `<button type="button" class="chip${on ? ' is-selected' : ''}" aria-pressed="${on}" onclick="${onclick}">${label}${count == null ? '' : ` <span class="chip-count">${count}</span>`}</button>`;
  let practice;
  if (o.mode === 'matrix') {
    practice = `
    <section class="pf-section" aria-labelledby="mv-cats">
      <h2 class="pf-title" id="mv-cats">Kategóriák</h2>
      <div class="chip-grid mm-chips">${MASU_CATEGORIES.map(c => chip(masuCategoryOn(c.id, o.verbs), `toggleMasuCategory('${c.id}')`, escHtml(c.name), `${c.verbs.filter(v => o.verbs[v]).length} / ${c.verbs.length}`)).join('')}</div>
    </section>
    <section class="pf-section" aria-labelledby="mv-verbs">
      <h2 class="pf-title" id="mv-verbs">Igék</h2>
      <div class="chip-grid mm-chips">${MASU_VERB_ORDER.map(v => chip(!!o.verbs[v], `toggleMasuVerb('${v}')`, `<span lang="ja">${masuDictForm(v)}</span>`, escHtml(MASU_VERBS[v].meaning))).join('')}</div>
    </section>
    <section class="pf-section" aria-labelledby="mv-forms">
      <h2 class="pf-title" id="mv-forms">Alakok</h2>
      ${Object.entries(FILTER_DIMS).map(([dim, def]) => `
      <div class="mv-filter">
        <p class="cj-build-label">${def.name}</p>
        <div class="chip-grid mm-chips">${def.vals.map(([k, name]) => chip(!!o[dim][k], `toggleMasuFilter('${dim}','${k}')`, name)).join('')}</div>
      </div>`).join('')}
      <p class="pf-text cj-note">Lehetséges alakok: <b>${combos}</b> / ${MASU_COMBO_TOTAL}. Mindegyik csoportból legalább egy marad.</p>
    </section>
    <section class="pf-section" aria-labelledby="mv-count">
      <h2 class="pf-title" id="mv-count">Kör hossza</h2>
      ${seg('Feladatok száma egy körben', COUNTS.map(c => [String(c), String(c)]), String(o.count), 'setMasuCount')}
      <p class="pf-text cj-note">Ennyi feladat egy körben. Egy alak csak egyszer jön, amíg a kiválasztott alakok engedik.</p>
    </section>`;
  } else {
    practice = `
    <section class="pf-section" aria-labelledby="mv-time">
      <h2 class="pf-title" id="mv-time">Időkorlát</h2>
      ${seg('Időkorlát kártyánként', TIMES.map(t => [String(t), t ? `${t} mp` : 'Nincs']), String(o.time), 'setMasuTime')}
      <p class="pf-text cj-note">${MASU_DRILL_CARDS.length} kártya${o.time ? `, kártyánként ${o.time} másodperc. Válaszd ki a helyes alakot, mielőtt lejár az idő.` : ', időkorlát nélkül. Válaszd ki a helyes alakot.'} A gyors helyes válasz (1,5 másodpercen belül) 5 ponttal többet ér.</p>
    </section>`;
  }
  const cta = o.mode === 'matrix'
    ? `<button class="cta-learn cta-compact" onclick="startMasuRound()" ${combos ? '' : 'disabled'}><span class="cta-main">Kör indítása · ${o.count} feladat</span></button>`
    : `<button class="cta-learn cta-compact" onclick="startMasuRound()"><span class="cta-main">Gyorskör indítása · ${MASU_DRILL_CARDS.length} kártya</span></button>`;
  body.innerHTML = `${roundResumeHtml('masu')}
    <section class="pf-section mv-explain" aria-labelledby="mv-exp">
      <h2 class="pf-title" id="mv-exp">Magyarázat</h2>
      <p class="pf-text">${marked(MASU_EXPLANATION.hu)}</p>
      <p class="pf-text mv-explain-jp" lang="ja">${escHtml(MASU_EXPLANATION.jp)}</p>
    </section>
    <section class="pf-section" aria-labelledby="mv-demo">
      <h2 class="pf-title" id="mv-demo">Próbáld ki</h2>
      <p class="pf-text cj-note">Válassz időt, polaritást és igét: az alak és a példamondat valós időben változik.</p>
      <div class="mv-demo" id="mv-demo-box">${demoHtml()}</div>
    </section>
    <section class="pf-section" aria-labelledby="mv-mode">
      <h2 class="pf-title" id="mv-mode">Gyakorlás</h2>
      ${seg('Gyakorlás módja', Object.entries(MODES), o.mode, 'setMasuMode')}
      <p class="pf-text cj-note">${o.mode === 'matrix' ? 'Összerakó: a magyar mondathoz kiválasztod az igét, az időt és a polaritást, és hogy kérdés-e.' : 'Gyorskör: az igéhez és a jelzéshez négy alak közül választod a helyeset, gyorsan.'}</p>
    </section>
    ${practice}
    ${progressHtml()}
    <div class="kana-start">${cta}</div>`;
}

// A Modulok nézet kártyája (japán módban mindig)
function masuEntryHtml() {
  if (!isJa()) return '';
  const d = appData.japanese.globalStats.masu;
  const t = d?.totals ? { c: (d.totals.matrix?.c || 0) + (d.totals.drill?.c || 0), w: (d.totals.matrix?.w || 0) + (d.totals.drill?.w || 0) } : null;
  const n = attemptsOf(t);
  return moduleCardHtml({
    cls: 'masu-entry-btn', onclick: 'openMasuScreen()', icon: '動', tone: 'brown', phase: 'Masu-alak', title: 'Alap igék',
    desc: 'Létezés, étkezés, vásárlás és mozgás udvarias masu-alakban.',
    meta: n ? `${n} válasz · ${Math.round((t.c / n) * 100)}% helyes` : `JLPT N5 · ${MASU_VERB_ORDER.length} ige`
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let R = null;
let _timer = null;
const stopTimer = () => { if (_timer) { clearTimeout(_timer); _timer = null; } };

function startMasuRound(over = null) {
  if (!isJa()) return false;
  const o = over ? { ...msOpts(), ...over } : msOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  if (o.mode === 'drill') return run('drill', masuShuffle(MASU_DRILL_CARDS), o);
  const tasks = masuMatrixTasks(masuPool(o), o.count);
  if (!tasks.length) { showToast('Nincs kiválasztott alak.'); return false; }
  return run('matrix', tasks, o);
}

// items: Összerakónál feladatok ({ expected, prompt, context }), Gyorskörnél kártyák; opts: a beállítások (a szűrt igék
// és a Gyorskör időkorlátja)
function run(mode, items, o = msOpts()) {
  stopTimer();
  closeRound('masu'); // V13.171: új kör indul, a le nem zárt kör a körök közé kerül
  R = { mode, items, verbs: o.verbs, limit: mode === 'drill' && o.time ? o.time * 1000 : 0, idx: 0, answers: [], saved: false, cur: null, score: 0, streak: 0, best: 0 };
  showScreen('masuquiz');
  $('screen-masu-quiz')?.classList.remove('is-end');
  renderItem();
  return true;
}

function renderItem() {
  const total = R.items.length;
  const fill = $('msq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / total})`;
  const count = $('msq-count');
  if (count) count.textContent = `${R.idx + 1} / ${total}`;
  speakWord('');
  if (R.mode === 'matrix') renderTask(); else renderDrillCard();
}

/* Összerakó */

function renderTask() {
  const task = R.items[R.idx];
  const exp = task.expected;
  R.cur = { task, verb: null, tense: null, polarity: null, question: false, done: false, t0: now() };
  const last = R.idx + 1 >= R.items.length;
  const groups = MASU_CATEGORIES.map(c => {
    const vs = c.verbs.filter(v => R.verbs[v]);
    if (!vs.length) return '';
    return `
      <p class="mv-cat">${escHtml(c.name)}</p>
      <div class="mv-verbs">${vs.map(v => `<button type="button" class="mv-verb" data-verb="${v}" aria-pressed="false" onclick="masuPickVerb('${v}')"><span lang="ja">${masuDictForm(v)}</span> <small>${escHtml(MASU_VERBS[v].meaning)}</small></button>`).join('')}</div>`;
  }).join('');
  const cell = (t, p) => {
    const s = MASU_SUFFIXES[`${t}_${p}`];
    return `<button type="button" class="mv-cell" data-t="${t}" data-p="${p}" aria-pressed="false" aria-label="${MASU_TENSE_LABELS[t]}, ${MASU_POLARITY_LABELS[p].toLowerCase()}: ${s.jp}" onclick="masuPickCell('${t}','${p}')"><span lang="ja">${s.jp}</span> <small>${s.roman}</small></button>`;
  };
  $('msq-body').innerHTML = `
    <div class="kq-card cq-card mv-card">
      <p class="kq-kind">${escHtml([MODES.matrix, catName(MASU_VERBS[exp.verb].cat)].join(' · '))}</p>
      <p class="mv-prompt">${escHtml(task.prompt)}</p>
      <p class="mv-context">${escHtml(task.context)}</p>
      <div class="kq-feedback cq-feedback ls-feedback mv-feedback" id="msq-feedback" aria-live="polite"></div>
    </div>
    <section class="mv-step" aria-labelledby="msq-s1">
      <h2 class="cj-build-label mv-step-label" id="msq-s1">1. Melyik ige?</h2>
      ${groups}
    </section>
    <section class="mv-step" aria-labelledby="msq-s2">
      <h2 class="cj-build-label mv-step-label" id="msq-s2">2. Idő és polaritás</h2>
      <div class="mv-matrix" role="group" aria-labelledby="msq-s2">
        <span></span><span class="mv-col">Most</span><span class="mv-col">Régen</span>
        <span class="mv-row">Állítás</span>${cell('Non-past', 'Affirmative')}${cell('Past', 'Affirmative')}
        <span class="mv-row">Tagadás</span>${cell('Non-past', 'Negative')}${cell('Past', 'Negative')}
      </div>
    </section>
    <section class="mv-step" aria-label="3. Kérdő alak">
      <button class="pf-toggle mv-q-toggle" role="switch" aria-checked="false" id="msq-q" onclick="toggleMasuQuestion()">
        <span><span class="cj-build-label">3.</span> Kérdő alak (か)</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
    </section>
    <p class="mv-preview" id="msq-preview" aria-live="polite">Válassz igét és alakot.</p>
    <div class="next-bar" id="msq-checkbar"><button class="next-btn" id="msq-check" onclick="masuCheckTask()" disabled>Ellenőrzés</button></div>
    <div class="next-bar" id="msq-next" hidden><button class="next-btn" onclick="masuNext()">${last ? 'Eredmények' : 'Tovább'} ${ARROW}</button></div>`;
}

function updatePreview() {
  const c = R.cur;
  document.querySelectorAll('#msq-body .mv-verb').forEach(b => { const on = b.dataset.verb === c.verb; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll('#msq-body .mv-cell').forEach(b => { const on = b.dataset.t === c.tense && b.dataset.p === c.polarity; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', String(on)); });
  $('msq-q')?.setAttribute('aria-checked', String(c.question));
  const prev = $('msq-preview');
  const ready = !!(c.verb && c.tense && c.polarity);
  if (prev) {
    const out = ready ? masuForm(c) : null;
    prev.innerHTML = out ? `<span>Az alak</span> <b lang="ja">${escHtml(out.jp)}</b> <span class="mv-preview-ro">${escHtml(out.roman)}</span>` : 'Válassz igét és alakot.';
  }
  const check = $('msq-check');
  if (check) check.disabled = !ready || c.done;
}
function masuPickVerb(v) { if (R?.mode !== 'matrix' || !R.cur || R.cur.done || !R.verbs[v]) return; R.cur.verb = v; updatePreview(); }
function masuPickCell(t, p) { if (R?.mode !== 'matrix' || !R.cur || R.cur.done || !MASU_SUFFIXES[`${t}_${p}`]) return; R.cur.tense = t; R.cur.polarity = p; updatePreview(); }
function toggleMasuQuestion() { if (R?.mode !== 'matrix' || !R.cur || R.cur.done) return; R.cur.question = !R.cur.question; updatePreview(); }

function masuCheckTask() {
  const c = R?.mode === 'matrix' ? R.cur : null;
  if (!c || c.done || !c.verb || !c.tense || !c.polarity) return;
  c.done = true;
  const exp = c.task.expected;
  const attempt = { verb: c.verb, tense: c.tense, polarity: c.polarity, question: c.question };
  const { fields, ok } = masuCheck(exp, attempt);
  const points = ok ? MASU_MATRIX_PTS : 0;
  R.score += points;
  R.streak = ok ? R.streak + 1 : 0;
  R.best = Math.max(R.best, R.streak);
  recordMasuAnswer('matrix', exp.verb, ok, { fields, streak: R.streak });
  R.answers.push({ task: c.task, attempt, fields, ok, points, ms: now() - c.t0 });
  storeRound('masu'); // V13.172: a kör állása válaszonként
  // a választás lezárása: a helyes zöld, a hibás választás piros
  document.querySelectorAll('#msq-body .mv-verb').forEach(b => {
    b.disabled = true;
    b.classList.add(b.dataset.verb === exp.verb ? 'is-correct' : b.dataset.verb === c.verb ? 'is-wrong' : 'is-dim');
  });
  document.querySelectorAll('#msq-body .mv-cell').forEach(b => {
    b.disabled = true;
    const isExp = b.dataset.t === exp.tense && b.dataset.p === exp.polarity;
    const isPick = b.dataset.t === c.tense && b.dataset.p === c.polarity;
    b.classList.add(isExp ? 'is-correct' : isPick ? 'is-wrong' : 'is-dim');
  });
  const q = $('msq-q');
  if (q) { q.disabled = true; q.classList.add(fields.question ? 'is-correct' : 'is-wrong'); }
  const bar = $('msq-checkbar');
  if (bar) bar.hidden = true;
  const right = masuForm(exp);
  const val = {
    verb: x => MASU_VERBS[x.verb].label,
    tense: x => MASU_TENSE_LABELS[x.tense],
    polarity: x => MASU_POLARITY_LABELS[x.polarity],
    question: x => (x.question ? 'Kérdő' : 'Kijelentő')
  };
  const rows = Object.keys(FIELD_NAMES).map(k => `
        <li class="mv-field ${fields[k] ? 'is-ok' : 'is-bad'}"><span class="mv-mark">${fields[k] ? CHECK : CROSS}</span><span class="mv-field-name">${FIELD_NAMES[k]}</span><span class="mv-field-val">${fields[k] ? escHtml(val[k](exp)) : `te: <s>${escHtml(val[k](attempt))}</s>, helyes: <b>${escHtml(val[k](exp))}</b>`}</span></li>`).join('');
  const fb = $('msq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? 'Tökéletes' : 'Volt hiba, itt vannak a részletek'}${points ? ` <small class="pt-points">+${points} pont</small>` : ''}</span>
        <button type="button" class="kq-speak" onclick="masuSpeak()" aria-label="A helyes alak felolvasása">${SPEAKER}</button>
      </div>
      <ul class="mv-fields">${rows}
      </ul>
      <p class="mv-answer"><span>Helyes alak</span> <b lang="ja">${escHtml(right.jp)}</b> <span class="mv-answer-ro">${escHtml(right.roman)}</span></p>`;
  }
  const next = $('msq-next');
  if (next) { next.hidden = false; next.querySelector('button')?.focus({ preventScroll: true }); }
}

/* Gyorskör */

function renderDrillCard() {
  const card = R.items[R.idx];
  const options = masuDrillOptions(card);
  R.cur = { card, options, done: false, t0: now() };
  const last = R.idx + 1 >= R.items.length;
  const v = MASU_VERBS[card.verb];
  $('msq-body').innerHTML = `
    <p class="md-stats"><span>Pont <b id="mdq-score">${R.score}</b></span><span>Sorozat <b id="mdq-streak">${R.streak}</b></span></p>
    <div class="kq-card cq-card md-card">
      <p class="kq-kind">${escHtml([MODES.drill, catName(v.cat)].join(' · '))}</p>
      <p class="md-verb" lang="ja">${masuDictForm(card.verb)}</p>
      <p class="md-meaning">${escHtml(v.stemRoman + 'masu')} · ${escHtml(v.meaning)}</p>
      <p class="md-tag">${escHtml(card.tag)}</p>
      ${R.limit ? '<div class="md-timer" aria-hidden="true"><span class="md-timer-fill" id="mdq-timer"></span></div>' : ''}
      <div class="kq-feedback cq-feedback md-feedback" id="msq-feedback" aria-live="polite"></div>
    </div>
    <div class="md-options" role="group" aria-label="Lehetőségek">${options.map((op, i) => `
      <button type="button" class="kq-opt md-opt" data-i="${i}" onclick="masuDrillPick(${i})"><span lang="ja">${escHtml(op.jp)}</span> <small>${escHtml(op.roman)}</small></button>`).join('')}
    </div>
    <div class="next-bar" id="msq-next" hidden><button class="next-btn" onclick="masuNext()">${last ? 'Eredmények' : 'Tovább'} ${ARROW}</button></div>`;
  if (R.limit) {
    const bar = $('mdq-timer');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(1)';
      void bar.offsetWidth; // az új átmenet a teljes sávról indul
      bar.style.transition = `transform ${R.limit}ms linear`;
      bar.style.transform = 'scaleX(0)';
    }
    stopTimer();
    _timer = setTimeout(masuTimeUp, R.limit);
  }
}

function drillAnswer(choice, timedOut) {
  const c = R?.mode === 'drill' ? R.cur : null;
  if (!c || c.done) return;
  stopTimer();
  c.done = true;
  const ms = timedOut ? R.limit : now() - c.t0;
  const ok = !!choice?.correct;
  const points = masuDrillPoints(ok, ms);
  R.score += points;
  R.streak = ok ? R.streak + 1 : 0;
  R.best = Math.max(R.best, R.streak);
  recordMasuAnswer('drill', c.card.verb, ok, { streak: R.streak });
  R.answers.push({ card: c.card, ok, timedOut, points, ms });
  storeRound('masu'); // V13.172: a kör állása válaszonként (a háttérben lejárt kártya is)
  document.querySelectorAll('#msq-body .md-opt').forEach(b => {
    const op = c.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(op.correct ? 'is-correct' : choice && op === choice ? 'is-wrong' : 'is-dim');
  });
  const bar = $('mdq-timer');
  if (bar) { const cur = getComputedStyle(bar).transform; bar.style.transition = 'none'; bar.style.transform = cur && cur !== 'none' ? cur : 'scaleX(0)'; }
  const score = $('mdq-score');
  if (score) score.textContent = String(R.score);
  const streak = $('mdq-streak');
  if (streak) streak.textContent = String(R.streak);
  const right = c.options.find(o => o.correct);
  const msg = ok ? 'Helyes válasz' : timedOut ? 'Lejárt az idő' : 'Helytelen, nézd meg a helyes alakot';
  const fb = $('msq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${msg}${points ? ` <small class="pt-points">+${points} pont</small>` : ''}</span>
        <button type="button" class="kq-speak" onclick="masuSpeak()" aria-label="A helyes alak felolvasása">${SPEAKER}</button>
      </div>
      ${ok ? '' : `<p class="mv-answer"><span>Helyes alak</span> <b lang="ja">${escHtml(right.jp)}</b> <span class="mv-answer-ro">${escHtml(right.roman)}</span></p>`}`;
  }
  const next = $('msq-next');
  if (next) { next.hidden = false; next.querySelector('button')?.focus({ preventScroll: true }); }
}
function masuDrillPick(i) { const c = R?.mode === 'drill' ? R.cur : null; if (c && !c.done && c.options[i]) drillAnswer(c.options[i], false); }
function masuTimeUp() {
  stopTimer();
  if (document.body?.dataset.screen !== 'masuquiz' || R?.mode !== 'drill') return;
  drillAnswer(null, true);
}

function masuSpeak() {
  const c = R?.cur;
  if (!c) return;
  const exp = R.mode === 'matrix' ? c.task.expected : { verb: c.card.verb, tense: c.card.tense, polarity: c.card.polarity, question: c.card.question };
  speakWord(masuForm(exp).jp);
}

function masuNext() {
  if (!R?.cur?.done) return;
  speakWord('');
  if (R.idx + 1 >= R.items.length) { finish(); return; }
  R.idx++;
  renderItem();
}

/* A kör vége */

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a le nem zárt kör ugyanilyen sora a mentett állásában)
const roundEntry = () => ({ date: todayKey(), mode: R.mode, total: R.answers.length, correct: R.answers.filter(a => a.ok).length, score: R.score, ms: Math.round(R.answers.reduce((s, a) => s + a.ms, 0)) });
function pushRound(entry) {
  const d = msData();
  if (entry.mode === 'drill') d.bestScore = Math.max(d.bestScore || 0, entry.score);
  d.rounds = [...d.rounds, entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!R || R.saved || !R.answers.length) return;
  R.saved = true;
  pushRound(roundEntry());
}

function finish() {
  stopTimer();
  saveRound();
  clearRound('masu'); // V13.171: a kör véget ért
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const p = total ? correct / total : 0;
  const ms = R.answers.reduce((s, a) => s + a.ms, 0);
  const missed = R.answers.filter(a => !a.ok);
  R.misses = missed.map(a => (R.mode === 'matrix' ? a.task : a.card));
  const fill = $('msq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-masu-quiz')?.classList.add('is-end');
  const matrix = R.mode === 'matrix';
  const pct = Math.round(p * 100);
  // a NihonCore összesítőjének mondata (az Összerakónál)
  const blurb = !matrix ? '' : pct === 100 ? 'Minden helyes. Jöhet a Gyorskör.' : pct >= 60 ? 'Szép munka. Nézd át a hibás feladatokat, és próbáld újra.' : 'Még gyakorlás kell. Térj vissza a bemutatóhoz átismételni.';
  const kpis = matrix
    ? [['Helyes', correct], ['Hibás', total - correct], ['Pont', R.score], ['Legjobb sorozat', R.best]]
    : [['Pontszám', R.score], ['Helyes', `${correct} / ${total}`], ['Átlag idő', `${(ms / total / 1000).toFixed(1).replace('.', ',')}<span class="kpi-unit">mp</span>`], ['Legjobb sorozat', R.best]];
  const missRow = a => {
    if (matrix) {
      const right = masuForm(a.task.expected);
      const bad = Object.keys(FIELD_NAMES).filter(k => !a.fields[k]).map(k => FIELD_NAMES[k].toLowerCase()).join(', ');
      return `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(right.jp)}</span><span class="re-err-kind">Hibás: ${escHtml(bad)}</span></span><span class="re-err-meaning">${escHtml(a.task.prompt)}</span></li>`;
    }
    const right = masuForm({ verb: a.card.verb, tense: a.card.tense, polarity: a.card.polarity, question: a.card.question });
    return `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(right.jp)}</span><span class="re-err-kind">${escHtml(a.card.tag)} · ${a.timedOut ? 'Lejárt az idő' : 'Rossz alak'}</span></span><span class="re-err-meaning">${escHtml(MASU_VERBS[a.card.verb].stemRoman + 'masu')} · ${escHtml(MASU_VERBS[a.card.verb].meaning)}</span></li>`;
  };
  const path = pathRoundEnd('masu', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = matrix
    ? (missed.length
      ? `<button class="cta-learn cta-compact" onclick="masuRetryWrong()"><span class="cta-main">Hibásak újra · ${missed.length} feladat</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startMasuRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="masuQuizDone()">Vissza</button>`
      : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startMasuRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="masuQuizDone()">Vissza</button>`)
    : `<button class="cta-learn cta-compact" onclick="masuDrillAgain()"><span class="cta-main">Még egyszer</span></button>
       <button class="btn-quiet" onclick="masuQuizDone()">Vissza</button>`;
  const title = matrix ? (missed.length ? 'Kör vége' : 'Hibátlan kör') : 'Gyorskör vége';
  $('msq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${title}</h1>
        <p class="re-subtitle">${MODES[R.mode]} · ${total} ${matrix ? 'feladat' : 'kártya'} · ${fmtSecs(ms)}</p>
      </header>
      ${path.html}
      <section class="goal re-score${p === 1 ? ' is-done' : ''}" aria-label="Pontosság">
        <div class="goal-head"><span class="goal-label">Pontosság</span><span class="goal-count"><strong>${pct}%</strong> helyes</span></div>
        <div class="goal-bar" style="--p:${p}"><div class="goal-bar-fill"></div></div>
      </section>
      ${blurb ? `<p class="pf-text mv-blurb">${blurb}</p>` : ''}
      <dl class="kpi-strip re-kpis ls-kpis mv-kpis">${kpis.map(([k, v]) => `
        <div class="kpi"><dt class="kpi-label">${k}</dt><dd class="kpi-value">${v}</dd></div>`).join('')}
      </dl>
      ${missed.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Gyakorold még · ${missed.length}</h2>
        <ul class="re-err-list">${missed.map(missRow).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  R.cur = null;
}

// Hibásak újra: ugyanazok a feladatok (az Összerakónál), megkeverve
function masuRetryWrong() {
  if (R?.mode !== 'matrix' || !R.misses?.length) return;
  run('matrix', masuShuffle(R.misses), { ...msOpts(), verbs: R.verbs });
}
function masuDrillAgain() { run('drill', masuShuffle(MASU_DRILL_CARDS), msOpts()); }
function masuQuizDone() { stopTimer(); R = null; showScreen(pathActive('masu') ? 'path' : 'masu'); }
function quitMasuQuiz() {
  stopTimer();
  speakWord('');
  if (R && !$('screen-masu-quiz')?.classList.contains('is-end')) leaveRound('masu'); // V13.172: a kör állása az eszközre, a modul képernyőjéről folytatható
  masuQuizDone();
}

const masuQuizState = () => R;

/* ── V13.171, V13.172: a félbehagyott kör (core/round-runs.js) ── */
// A mentés az Összerakónál feladatonként a várt alakot (ige, idő, polaritás, kérdő) és az alany sorszámát (a magyar
// mondat ebből újraépül), a Gyorskörnél a kártyák sorrendjét őrzi; a válaszoknál a próbálkozást, a pontot és az időt.
// A pontszám és a sorozat a válaszokból számolódik újra. A Gyorskör megválaszolatlan kártyája teljes idővel indul újra.
const isEnded = () => !!$('screen-masu-quiz')?.classList.contains('is-end');
const LIMITS = new Set(TIMES.map(t => t * 1000));
const stateArr = s => [s.verb, s.tense, s.polarity, !!s.question];
const stateOf = a => (Array.isArray(a) && a.length === 4 && MASU_VERBS[a[0]] && MASU_TENSES.includes(a[1]) && MASU_POLARITIES.includes(a[2]) && typeof a[3] === 'boolean'
  ? { verb: a[0], tense: a[1], polarity: a[2], question: a[3] } : null);

function masuSnapshot() {
  if (!R || R.saved || !R.answers.length || isEnded()) return null;
  const next = R.cur?.done ? R.idx + 1 : R.idx; // a megválaszolt (a Továbbra váró) feladat után
  const matrix = R.mode === 'matrix';
  return {
    entry: roundEntry(),
    where: { done: next, total: R.items.length },
    title: MODES[R.mode],
    resume: {
      mode: R.mode, limit: R.limit, idx: next,
      verbs: MASU_VERB_ORDER.filter(v => R.verbs?.[v]),
      items: matrix ? R.items.map(t => [...stateArr(t.expected), t.subjectIdx]) : R.items.map(c => MASU_DRILL_CARDS.indexOf(c)),
      answers: R.answers.map(a => (matrix
        ? { attempt: stateArr(a.attempt), ok: !!a.ok, points: a.points, ms: Math.round(a.ms || 0) }
        : { ok: !!a.ok, timedOut: !!a.timedOut, points: a.points, ms: Math.round(a.ms || 0) }))
    }
  };
}

function resumeMasuRound(d) {
  if (!isJa() || !d || !MODES[d.mode] || !Array.isArray(d.items) || !d.items.length || d.items.length > 40 || !Array.isArray(d.answers)) return false;
  if (!Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.items.length || d.answers.length !== d.idx) return false;
  const matrix = d.mode === 'matrix';
  if (!matrix && !LIMITS.has(d.limit)) return false; // a gyorskör időkorlátja csak a választható értékek egyike lehet
  let items;
  if (matrix) {
    items = d.items.map(t => {
      const expected = Array.isArray(t) && t.length === 5 ? stateOf(t.slice(0, 4)) : null;
      const subjectIdx = Array.isArray(t) ? intIn(t[4], 0, 50) : null;
      return expected && subjectIdx !== null ? { expected, subjectIdx, prompt: masuPrompt(expected, subjectIdx), context: masuContext(expected) } : null;
    });
  } else {
    items = d.items.map(n => (Number.isInteger(n) ? MASU_DRILL_CARDS[n] : null));
  }
  if (!items.every(Boolean)) return false;
  const answers = d.answers.map((a, n) => {
    const ms = Number(a?.ms);
    if (!a || !Number.isFinite(ms) || ms < 0) return null;
    if (matrix) {
      const attempt = stateOf(a.attempt);
      if (!attempt) return null;
      const { fields, ok } = masuCheck(items[n].expected, attempt);
      return ok === !!a.ok ? { task: items[n], attempt, fields, ok, points: ok ? MASU_MATRIX_PTS : 0, ms } : null;
    }
    const ok = !!a.ok;
    const points = ok ? (a.points === MASU_DRILL_PTS + MASU_DRILL_FAST_BONUS ? a.points : MASU_DRILL_PTS) : 0;
    return { card: items[n], ok, timedOut: !ok && !!a.timedOut, points, ms };
  });
  if (!answers.every(Boolean)) return false;
  const verbs = Object.fromEntries(MASU_VERB_ORDER.map(v => [v, Array.isArray(d.verbs) && d.verbs.includes(v)]));
  if (matrix && !items.every(t => verbs[t.expected.verb])) return false; // az igék gombjai a mentett szűrőből
  stopTimer();
  const { streak, best } = streakOf(answers.map(a => a.ok));
  R = {
    mode: d.mode, items, verbs, limit: matrix ? 0 : d.limit, idx: d.idx, answers, saved: false, cur: null,
    score: answers.reduce((n, a) => n + a.points, 0), streak, best
  };
  showScreen('masuquiz');
  $('screen-masu-quiz')?.classList.remove('is-end');
  if (R.idx >= R.items.length) finish(); else renderItem();
  return true;
}

registerRoundModule('masu', {
  screen: 'masuquiz', place: 'az Alap igék oldalán', snapshot: masuSnapshot, commit: pushRound, resume: resumeMasuRound,
  current: () => R?.cur,
  render: () => { if (document.body?.dataset.screen === 'masu') renderMasuScreen(); }
});

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'masuquiz' || !R || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitMasuQuiz(); return; }
    if (R.mode === 'drill' && R.cur && !R.cur.done && /^[1-4]$/.test(e.key)) { e.preventDefault(); masuDrillPick(Number(e.key) - 1); return; }
    if (e.key !== 'Enter' || !R.cur?.done || e.target?.closest?.('button')) return;
    e.preventDefault();
    masuNext();
  });
}

export {
  masuCheckTask, masuDemoSpeak, masuDemoState, masuDrillAgain, masuDrillPick, masuEntryHtml, masuNext, masuPickCell, masuPickVerb,
  masuQuizDone, masuQuizState, masuRetryWrong, masuScreenBack, masuSpeak, masuTimeUp, openMasuScreen, quitMasuQuiz, recordMasuAnswer,
  renderMasuScreen, run as runMasuItems, setMasuCount, setMasuDemoPolarity, setMasuDemoTense, setMasuDemoVerb, setMasuMode, setMasuTime,
  startMasuRound, toggleMasuCategory, toggleMasuDemoQuestion, toggleMasuFilter, toggleMasuQuestion, toggleMasuVerb
};
