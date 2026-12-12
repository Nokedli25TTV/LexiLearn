// LexiLearn – patterns/practice.js (V13.159)
// Nyelvtani minták japán módban, a NihonCore Nyelvtani minták moduljából: a Gyakorlás Modulok nézetének
// alképernyője (#screen-patterns) és a kör (#screen-patterns-quiz). A képernyőn a NihonCore lobbija: szint (N5, N4,
// N3; több is), kategóriák (32, chipekkel; Mind vagy Egyik sem), mód (Felismerés: a mondat kiemelt része melyik
// minta, négy lehetőség; Kiegészítés: a hiányzó részt beírod kanával vagy romajival; Fordítás: a magyar mondatot a
// tálca elemeiből rakod össze japánul, két csapdával), a segítség (romaji, magyar fordítás: a NihonCore Segítők
// kapcsolója), a kör hossza (5, 8, 15 vagy 30 kártya; alapból 8, mint a NihonCore-ban), az ismétlés-ütemezés (az
// esedékes elemek előre kerülnek; lépcsők: 1, 3, 7, 14, 30 nap) és az adaptív gyakorlás (a gyengébb minták
// gyakrabban, legalább 10 válasz után). A kártyán a Súgó (első: a kategória, a felismerésen kívül az összefoglaló
// is; második: a kiegészítésnél az első jel, különben a szerkezet; súgónként 3 ponttal kevesebb). A válasz után a
// hiba felismerése (másik mintázat, rokon mintázattal kevered, elírás, másik morféma; a fordításnál sorrend), a
// minta összefoglalója, szerkezete és hibánál a magyarázata, a teljes mondat, és a kiegészítésnél az eltérés jelenként.
// A minták (283 minta, 1065 példamondat, mondat/patterns.json) a képernyő első megnyitásakor töltődnek be. A haladás
// mintánként és módonként a japán globalStats.patterns-ben (a hibák típusonként, az ismétlés-ütemező állapota is);
// egy minta 3 egymás utáni helyes válasz után begyakorolt; a válaszok a napi naplóba kerülnek, és a nap tanult nap.
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, intIn, leaveRound, registerRoundModule, roundResumeHtml, storeRound, streakOf } from '../core/round-runs.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { ja } from '../features/course-text.js';
import { logActivity } from '../habit/goal.js';
import { romajiToKana } from '../listening/engine.js';
import { speakWord } from '../practice/tts.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { EXAMPLE_COUNT, PATTERN_CATEGORIES, PATTERN_COUNT, PATTERN_INDEX, PATTERN_LEVELS, PATTERNS_HASH, PATTERNS_URL } from './data.js';
import {
  PATTERN_ADAPTIVE_MIN, BOX_LABELS, HINT_COST, INTERVALS_DAYS, PATTERN_LEVEL_ORDER, PATTERN_MODES, activePool, patternCategoryName, diagnoseCloze, diagnoseTranslate, patternErrorText,
  exampleItemId, highlightParts, itemIdsFor, patternItemId, patternOptions, pickRound, patternPoints, srsBoxes, srsDue, srsQuality, srsRecord, translateTray
} from './engine.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const MASTER_STREAK = 3;
const ROUNDS_KEPT = 40;
const COUNTS = [5, 8, 15, 30];
const CAT_IDS = PATTERN_CATEGORIES.map(c => c.id);
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const CHEV = '<svg class="pt-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
const BULB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';
const allOn = keys => Object.fromEntries(keys.map(k => [k, true]));
// **X** → kiemelés (a hibák szövegei HTML nélkül, a {…} helyére már escapelt HTML kerül)
const boldMarks = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

/* ── A minták betöltése ──────────────────────────────────── */

let _patterns = null;
let _loading = null;
let _loadFailed = false;
function loadPatterns() {
  if (_patterns) return Promise.resolve(_patterns);
  if (_loading) return _loading;
  _loadFailed = false;
  _loading = fetch(`${PATTERNS_URL}?v=${PATTERNS_HASH}`)
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(list => { _patterns = Array.isArray(list) ? list : []; _loading = null; return _patterns; })
    .catch(e => { _loading = null; _loadFailed = true; throw e; });
  return _loading;
}
const loadedPatterns = () => _patterns;

/* ── Haladás és beállítások ──────────────────────────────── */

function ptData() {
  const gs = appData.japanese.globalStats;
  if (!gs.patterns) gs.patterns = {};
  const d = gs.patterns;
  d.items = d.items || {}; // mintánként: s sorozat, c helyes, w hibás, t az utolsó nap
  d.totals = d.totals || {}; // módonként
  d.errors = d.errors || {}; // hibatípusonként
  d.srs = d.srs || {}; // az ismétlés-ütemező (mintánként, a kiegészítésnél példánként)
  d.best = d.best || 0;
  d.rounds = d.rounds || [];
  return d;
}
const attemptsOf = d => Object.values(d?.totals || {}).reduce((s, t) => s + t.c + t.w, 0);
const masteredCount = d => Object.values(d?.items || {}).filter(s => s.s >= MASTER_STREAK).length;

function ptOpts() {
  const saved = appData.japanese.practiceOptions?.patterns || {};
  const o = { mode: 'recognition', count: 8, srs: false, adaptive: false, romaji: true, hu: true, ...saved };
  o.jlpt = { ...allOn(PATTERN_LEVEL_ORDER), ...(saved.jlpt || {}) };
  o.cats = { ...allOn(CAT_IDS), ...(saved.cats || {}) };
  if (!PATTERN_MODES[o.mode]) o.mode = 'recognition';
  if (!COUNTS.includes(o.count)) o.count = 8;
  if (!PATTERN_LEVEL_ORDER.some(l => o.jlpt[l])) o.jlpt = allOn(PATTERN_LEVEL_ORDER);
  ['srs', 'adaptive'].forEach(k => { o[k] = !!o[k]; });
  ['romaji', 'hu'].forEach(k => { o[k] = o[k] !== false; });
  return o;
}
function setPtOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.patterns = { ...ptOpts(), ...patch };
  saveSettings();
}

// Egy válasz: a minta sorozata és eredménye, a mód összesítője, a hiba típusa, az ismétlés-ütemező (súgóval csak egy
// lépcső, hibára vissza az elejére) és a leghosszabb sorozat; a nap tanult nap, a válasz a napi naplóba kerül
function recordPatternAnswer(mode, pattern, ok, { code = null, hint = 0, srsId = null, streak = 0, at = Date.now() } = {}) {
  const d = ptData();
  const prev = d.items[pattern.id] || { s: 0, c: 0, w: 0 };
  d.items[pattern.id] = { s: ok ? (prev.s || 0) + 1 : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1), t: todayKey() };
  const t = d.totals[mode] || { c: 0, w: 0 };
  d.totals[mode] = { c: t.c + (ok ? 1 : 0), w: t.w + (ok ? 0 : 1) };
  if (!ok && code) d.errors[code] = (d.errors[code] || 0) + 1;
  if (srsId) srsRecord(d.srs, srsId, srsQuality(ok, hint), at);
  d.best = Math.max(d.best, streak);
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
  return { justMastered: ok && d.items[pattern.id].s === MASTER_STREAK };
}

/* ── A kör kártyái ───────────────────────────────────────── */

// A kártya: a minta, a példa, felismerésnél a négy lehetőség, fordításnál a tálca; az ütemező eleme
function cardFor(pattern, ex, mode, pool, all) {
  const example = pattern.examples[ex];
  const card = { pattern, ex, example, srsId: mode === 'cloze' ? exampleItemId(pattern, ex) : patternItemId(pattern) };
  if (mode === 'recognition') card.options = patternOptions(pattern, pool, all);
  if (mode === 'translate') card.tray = translateTray(pattern, example, pool, all);
  return card;
}

function buildPatternRound(o = ptOpts(), all = _patterns) {
  if (!all?.length) return [];
  const pool = activePool(all, o);
  const d = appData.japanese.globalStats.patterns;
  const stats = d?.items || {};
  const picks = pickRound(pool, { mode: o.mode, count: o.count, srs: o.srs, store: d?.srs || {}, adaptive: o.adaptive, stats, attempts: attemptsOf(d) });
  return picks.map(({ pattern, ex }) => cardFor(pattern, ex, o.mode, pool, all));
}

/* ── A Nyelvtani minták képernyő ─────────────────────────── */

function openPatternsScreen() { _loadFailed = false; showScreen('patterns'); }
function patternsScreenBack() { openPracticeModules(); }
function setPatternsMode(v) { if (PATTERN_MODES[v]) { setPtOpts({ mode: v }); renderPatternsScreen(); } }
function setPatternsCount(v) { const n = Number(v); if (COUNTS.includes(n)) { setPtOpts({ count: n }); renderPatternsScreen(); } }
function togglePatternsLevel(l) {
  if (!PATTERN_LEVEL_ORDER.includes(l)) return;
  const cur = ptOpts().jlpt;
  const next = { ...cur, [l]: !cur[l] };
  if (!PATTERN_LEVEL_ORDER.some(k => next[k])) { showToast('Szint: legalább egy maradjon bekapcsolva.'); return; }
  setPtOpts({ jlpt: next });
  renderPatternsScreen();
}
function togglePatternsCategory(id) {
  if (!CAT_IDS.includes(id)) return;
  const cur = ptOpts().cats;
  setPtOpts({ cats: { ...cur, [id]: !cur[id] } });
  renderPatternsScreen();
}
// Mind: minden kategória; Egyik sem: egy sem (utána egyenként választhatsz)
function setPatternsCategories(v) {
  if (v !== 'all' && v !== 'none') return;
  setPtOpts({ cats: Object.fromEntries(CAT_IDS.map(id => [id, v === 'all'])) });
  renderPatternsScreen();
}
function togglePatternsOption(key) {
  if (!['srs', 'adaptive', 'romaji', 'hu'].includes(key)) return;
  setPtOpts({ [key]: !ptOpts()[key] });
  renderPatternsScreen();
}
function resetPatternsSchedule() {
  const d = appData.japanese.globalStats.patterns;
  const n = Object.keys(d?.srs || {}).length;
  if (!n) return;
  if (!confirm(`Biztosan törlöd az ismétlés-ütemezést (${n} elem)? A haladásod megmarad.`)) return;
  d.srs = {};
  saveStats();
  renderPatternsScreen();
}

const MODE_NOTES = {
  recognition: 'A mondat kiemelt része melyik minta? Négy lehetőség közül választasz; a rokon minták mindig köztük vannak.',
  cloze: 'A mondatból hiányzik a minta: írd be kanával vagy romajival (a partikulát írhatod kiejtés szerint: wa, o, e). Hibánál jelenként látod az eltérést.',
  translate: 'A magyar mondatot rakd össze japánul a tálca elemeiből (koppintással vagy egérrel húzva). A tálcán két csapda is van.'
};

function progressHtml() {
  const d = appData.japanese.globalStats.patterns;
  const total = attemptsOf(d);
  const srsN = Object.keys(d?.srs || {}).length;
  if (!total && !srsN) return '';
  const correct = Object.values(d.totals || {}).reduce((s, t) => s + t.c, 0);
  const rows = Object.keys(PATTERN_MODES).filter(m => d.totals?.[m]).map(m => {
    const t = d.totals[m];
    const n = t.c + t.w;
    return `
      <div class="perf-row">
        <span class="perf-name"><span>${PATTERN_MODES[m]}</span><small>${n} válasz</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${Math.round((t.c / n) * 100)}%</span>
      </div>`;
  }).join('');
  // a gyenge minták: legalább 2 válasz, 80% alatt, a leggyengébb három
  const byId = new Map(PATTERN_INDEX.map(p => [p.id, p]));
  const weak = Object.entries(d.items || {})
    .map(([id, s]) => ({ p: byId.get(id), n: s.c + s.w, pct: s.c + s.w ? Math.round((s.c / (s.c + s.w)) * 100) : 0 }))
    .filter(x => x.p && x.n >= 2 && x.pct < 80)
    .sort((a, b) => a.pct - b.pct || b.n - a.n)
    .slice(0, 3);
  const boxes = srsBoxes(d.srs);
  const boxRows = boxes.map((n, i) => `
      <div class="perf-row">
        <span class="perf-name"><span>${i}. lépcső</span><small>${BOX_LABELS[i]}</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${srsN ? n / srsN : 0})"></span></span>
        <span class="perf-pct">${n}</span>
      </div>`).join('');
  return `
    <section class="pf-section" aria-labelledby="pt-prog">
      <h2 class="pf-title" id="pt-prog">Haladás</h2>
      ${total ? `<p class="pf-text">${total} válasz, ${Math.round((correct / total) * 100)}% helyes. Leghosszabb sorozat: ${d.best || 0}. ${masteredCount(d)} minta begyakorolt (${MASTER_STREAK} egymás után helyes).</p>` : ''}
      ${rows}
      ${weak.length ? `
      <p class="cj-sublabel">Gyenge minták</p>
      <ul class="ls-traps pt-weak">${weak.map(w => `<li><span lang="ja">${ja(w.p.label)}</span> <b>${w.pct}%</b></li>`).join('')}</ul>
      <p class="pf-text cj-note">Kapcsold be az ismétlés-ütemezést: a gyenge minták hamarabb esedékesek lesznek.</p>` : ''}
      ${srsN ? `
      <details class="viz-table pt-boxes">
        <summary>Ismétlés-ütemezés · ${srsN} elem ${CHEV}</summary>
        ${boxRows}
        <button type="button" class="btn-quiet pt-srs-reset" onclick="resetPatternsSchedule()">Ütemezés törlése</button>
      </details>` : ''}
    </section>`;
}

function renderPatternsScreen() {
  const body = $('pt-body');
  if (!body) return;
  const sub = $('pt-sub');
  if (!isJa()) {
    if (sub) sub.innerHTML = '';
    body.innerHTML = '<p class="lt-note">A Nyelvtani minták a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  // a minták: a képernyő első megnyitásakor töltődnek be (hibánál nincs magától újabb kérés)
  if (!_patterns && !_loading && !_loadFailed) {
    const again = () => { if (document.body?.dataset.screen === 'patterns') renderPatternsScreen(); };
    loadPatterns().then(again, again);
  }
  const o = ptOpts();
  const pool = activePool(PATTERN_INDEX, o);
  const items = itemIdsFor(pool, o.mode);
  // a kiválasztott minták és példamondataik (a teljes készlet a Modulok kártyáján)
  if (sub) sub.innerHTML = `<span><b>${pool.length}</b> / ${PATTERN_COUNT} minta</span><span><b>${pool.reduce((s, p) => s + p.n, 0)}</b> / ${EXAMPLE_COUNT} példamondat</span>`;
  const seg = (label, entries, cur, fn) => `<div class="segmented" role="radiogroup" aria-label="${label}">${entries.map(([k, name]) => `<button role="radio" class="${cur === k ? 'active' : ''}" aria-checked="${cur === k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  const chip = (on, onclick, label, count = null, title = '') => `<button type="button" class="chip${on ? ' is-selected' : ''}" aria-pressed="${on}" onclick="${onclick}"${title ? ` title="${escHtml(title)}"` : ''}>${label}${count == null ? '' : ` <span class="chip-count">${count}</span>`}</button>`;
  const toggle = (key, name, note) => `
      <button class="pf-toggle" role="switch" aria-checked="${o[key]}" aria-describedby="pt-${key}-text" onclick="togglePatternsOption('${key}')">
        <span>${name}</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
      <p class="pf-text cj-note" id="pt-${key}-text">${note}</p>`;
  // a kategóriák a kiválasztott szintek mintáinak számával; amelyiknek nincs mintája ezeken a szinteken, nem látszik
  const levelPool = PATTERN_INDEX.filter(p => o.jlpt[p.jlpt]);
  const cats = PATTERN_CATEGORIES.map(c => ({ c, n: levelPool.filter(p => p.category === c.id).length })).filter(x => x.n);
  const allCats = cats.every(x => o.cats[x.c.id]);
  const d = appData.japanese.globalStats.patterns;
  const srsNote = (() => {
    if (!o.srs || !pool.length) return '';
    const { due, unseen } = srsDue(d?.srs || {}, items);
    return ` Most ${due.length} esedékes és ${unseen.length} új ${o.mode === 'cloze' ? 'példamondat' : 'minta'}.`;
  })();
  const attempts = attemptsOf(d);
  const n = pool.length ? o.count : 0; // a kör kisebb készletnél is teljes: elfogyás után a minták újra jönnek
  let cta;
  if (!_patterns) {
    cta = _loadFailed
      ? `<p class="lt-note">A minták most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p><button type="button" class="btn-quiet pt-retry" onclick="openPatternsScreen()">Újra</button>`
      : '<button class="cta-learn cta-compact" disabled><span class="cta-main">Minták betöltése</span></button>';
  } else {
    cta = `<button class="cta-learn cta-compact" onclick="startPatternsRound()" ${n ? '' : 'disabled'}><span class="cta-main">${n ? `Kör indítása · ${n} kártya` : 'Nincs kiválasztott minta'}</span></button>`;
  }
  body.innerHTML = `${roundResumeHtml('patterns')}
    <section class="pf-section" aria-labelledby="pt-level">
      <h2 class="pf-title" id="pt-level">Szint</h2>
      <div class="chip-grid mm-chips">${PATTERN_LEVEL_ORDER.map(l => chip(!!o.jlpt[l], `togglePatternsLevel('${l}')`, l, PATTERN_LEVELS[l] || 0)).join('')}</div>
      <p class="pf-text cj-note">Több is választható; legalább egy marad.</p>
    </section>
    <section class="pf-section" aria-labelledby="pt-cats">
      <div class="pt-head">
        <h2 class="pf-title" id="pt-cats">Kategóriák</h2>
        <button type="button" class="btn-quiet pt-all" onclick="setPatternsCategories('${allCats ? 'none' : 'all'}')">${allCats ? 'Egyik sem' : 'Mind'}</button>
      </div>
      <div class="chip-grid mm-chips pt-cats">${cats.map(({ c, n: cn }) => chip(!!o.cats[c.id], `togglePatternsCategory('${c.id}')`, escHtml(c.name), cn, c.hint)).join('')}</div>
    </section>
    <section class="pf-section" aria-labelledby="pt-mode">
      <h2 class="pf-title" id="pt-mode">Mód</h2>
      ${seg('Mód', Object.entries(PATTERN_MODES), o.mode, 'setPatternsMode')}
      <p class="pf-text cj-note">${MODE_NOTES[o.mode]}</p>
    </section>
    <section class="pf-section" aria-labelledby="pt-help">
      <h2 class="pf-title" id="pt-help">Segítség</h2>
      <div class="chip-grid mm-chips">${chip(o.romaji, "togglePatternsOption('romaji')", 'Romaji')}${chip(o.hu, "togglePatternsOption('hu')", 'Magyar fordítás')}</div>
      <p class="pf-text cj-note">A romaji a felismerés mondata alatt látszik, a magyar a kiegészítés mondata alatt és a felismerés lehetőségein. A Súgó minden kártyán kérhető (kétszer), egyenként ${HINT_COST} ponttal kevesebbet ér.</p>
    </section>
    <section class="pf-section" aria-labelledby="pt-count">
      <h2 class="pf-title" id="pt-count">Kör hossza</h2>
      ${seg('Kártyák száma egy körben', COUNTS.map(c => [String(c), String(c)]), String(o.count), 'setPatternsCount')}
      <p class="pf-text cj-note">Ennyi kártya egy körben. Egy minta csak egyszer jön, amíg a kiválasztott minták engedik.</p>
    </section>
    <section class="pf-section" aria-labelledby="pt-sched">
      <h2 class="pf-title" id="pt-sched">Ütemezés</h2>
      ${toggle('srs', 'Ismétlés-ütemezés', `Az esedékes ${o.mode === 'cloze' ? 'példamondatok' : 'minták'} kerülnek előre, utánuk az újak. Helyes válasz után a következő ismétlés napokkal később jön (${INTERVALS_DAYS.slice(1).join(', ')} nap), hibánál azonnal.${srsNote}`)}
      ${toggle('adaptive', 'Adaptív gyakorlás', `A gyengébb mintákat akár háromszor gyakrabban hozza (legalább ${PATTERN_ADAPTIVE_MIN} megválaszolt kártya után${attempts < PATTERN_ADAPTIVE_MIN ? `; eddig ${attempts}` : ''}). Az ismétlés-ütemezés felülírja.`)}
    </section>
    ${progressHtml()}
    <div class="kana-start">${cta}</div>`;
}

// A Modulok nézet kártyája (japán módban mindig)
function patternsEntryHtml() {
  if (!isJa()) return '';
  const mastered = masteredCount(appData.japanese.globalStats.patterns);
  return moduleCardHtml({
    cls: 'patterns-entry-btn', onclick: 'openPatternsScreen()', icon: '型', tone: 'olive', phase: 'Mintázatok', title: 'Nyelvtani minták',
    desc: 'Mondatszintű minták: felismerés, kiegészítés, fordítás.',
    meta: mastered ? `${mastered} minta begyakorolva · ${PATTERN_COUNT} minta` : `JLPT N5–N3 · ${PATTERN_COUNT} minta`
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let R = null;

function startPatternsRound(over = null) {
  if (!isJa() || !_patterns) return false;
  const o = over ? { ...ptOpts(), ...over } : ptOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  const cards = buildPatternRound(o);
  if (!cards.length) { showToast('Nincs kiválasztott minta.'); return false; }
  return run(cards, o);
}

function run(cards, o = ptOpts()) {
  closeRound('patterns'); // V13.171: új kör indul, a le nem zárt kör a körök közé kerül
  R = { cards, mode: o.mode, romaji: o.romaji, hu: o.hu, idx: 0, answers: [], mastered: [], saved: false, cur: null, score: 0, streak: 0, best: 0 };
  showScreen('patternsquiz');
  $('screen-patterns-quiz')?.classList.remove('is-end');
  renderCard();
  return true;
}

const kindLine = (card, mode) => (mode === 'recognition'
  ? [PATTERN_MODES.recognition, `JLPT ${card.pattern.jlpt}`]
  : [PATTERN_MODES[mode], patternCategoryName(card.pattern.category), `JLPT ${card.pattern.jlpt}`]).join(' · ');

// A mondat a minta helyén kiemelve (felismerés), hiánnyal (kiegészítés) vagy kitöltve (visszajelzés)
function sentenceHtml(example, how) {
  const parts = highlightParts(example);
  if (!parts) return ja(example.jp);
  const [before, mid, after] = parts;
  if (how === 'gap') return `${ja(before)}<span class="cr-gap pt-gap" aria-label="hiány"></span>${ja(after)}`;
  return `${ja(before)}<mark class="pt-hl">${ja(mid)}</mark>${ja(after)}`;
}

function renderCard() {
  const card = R.cards[R.idx];
  const { pattern, example } = card;
  const mode = R.mode;
  const total = R.cards.length;
  const fill = $('ptq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / total})`;
  const count = $('ptq-count');
  if (count) count.textContent = `${R.idx + 1} / ${total}`;
  speakWord(''); // az előző kártya hangja ne szóljon tovább
  R.cur = { card, done: false, hint: 0, t0: now() };
  let main;
  let area;
  if (mode === 'recognition') {
    main = `
      <p class="pt-sentence" lang="ja">${sentenceHtml(example, 'mark')}</p>
      ${R.romaji ? `<p class="pt-romaji">${escHtml(example.romaji)}</p>` : ''}
      <p class="ls-prompt">Mit fejez ki a kiemelt rész?</p>`;
    area = `<div class="pt-options" role="group" aria-label="Lehetőségek">${card.options.map((op, i) => `
        <button type="button" class="kq-opt pt-opt" data-i="${i}" onclick="patternsPick(${i})"><span class="pt-opt-label" lang="ja">${ja(op.pattern.label)}</span>${R.hu ? `<small>${ja(op.pattern.summary)}</small>` : ''}</button>`).join('')}
      </div>`;
  } else if (mode === 'cloze') {
    main = `
      <p class="pt-sentence" lang="ja">${sentenceHtml(example, 'gap')}</p>
      ${R.hu ? `<p class="pt-hu">${escHtml(example.hu)}</p>` : ''}
      <p class="ls-prompt">Mi áll a hiány helyén?</p>`;
    area = `<form class="kq-type cq-type pt-type" onsubmit="patternsSubmit(event)" autocomplete="off">
        <input id="ptq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="pl. たら vagy tara" aria-label="A hiányzó rész kanával vagy romajival" oninput="patternsPreview()">
        <button type="submit" class="kq-check" id="ptq-check">Ellenőrzés</button>
      </form>
      <div class="kana-preview cq-preview" id="ptq-preview" aria-live="polite"></div>`;
  } else {
    let order = card.tray.items.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length > 1 && order.every((x, i) => x === i)) order = [...order.slice(1), order[0]];
    Object.assign(R.cur, { tray: order, answer: [] });
    main = `
      <p class="ls-context pt-task"><span>Fordítsd le japánra</span> ${escHtml(example.hu)}</p>
      <p class="cj-build-label mm-area-label">A mondat</p>
      <div class="mm-answer pt-answer" id="ptq-answer" role="group" aria-label="A válaszod"></div>`;
    area = `
    <p class="cj-build-label pt-tray-label">Tálca <span>${card.tray.traps.length ? `${card.tray.traps.length} csapda is van benne` : 'koppints rájuk sorban'}</span></p>
    <div class="mm-pool pt-pool" id="ptq-pool" role="group" aria-label="A tálca elemei"></div>
    <div class="next-bar" id="ptq-checkbar"><button class="next-btn" id="ptq-build-check" onclick="patternsCheck()" disabled>Ellenőrzés</button></div>`;
  }
  $('ptq-body').innerHTML = `
    <div class="kq-card cq-card pt-card">
      <p class="kq-kind">${escHtml(kindLine(card, mode))}${mode === 'recognition' ? '' : ` · <span lang="ja">${ja(pattern.label)}</span>`}</p>
      ${main}
      <div class="cj-hints pt-hints" id="ptq-hints" hidden></div>
      <div class="kq-feedback cq-feedback ls-feedback pt-feedback" id="ptq-feedback" aria-live="polite"></div>
    </div>
    <div class="cj-tools">
      <button type="button" class="kq-dunno cj-hint-btn" id="ptq-hint" onclick="patternsHint()">${BULB}<span>Súgó</span></button>
      <button type="button" class="kq-dunno" id="ptq-dunno" onclick="patternsDontKnow()">Nem tudom</button>
    </div>
    ${area}
    <div class="next-bar" id="ptq-next" hidden><button class="next-btn" onclick="patternsNext()">${R.idx + 1 >= total ? 'Eredmények' : 'Tovább'} ${ARROW}</button></div>`;
  if (mode === 'translate') { renderTray(); bindDrag(); }
  if (mode === 'cloze') setTimeout(() => $('ptq-input')?.focus({ preventScroll: true }), 60);
}

/* Súgó: első a kategória (a felismerésen kívül az összefoglaló is), második a kiegészítésnél az első jel, különben a
   szerkezet; súgónként 3 ponttal kevesebb, és az ismétlés-ütemezőben csak egy lépcső */
function patternsHint() {
  const c = R?.cur;
  if (!c || c.done || c.hint >= 2) return;
  c.hint++;
  const { pattern, example } = c.card;
  const lines = [`<p><span>Kategória</span> ${escHtml(patternCategoryName(pattern.category))}${R.mode === 'recognition' ? '' : `: ${ja(pattern.summary)}`}</p>`];
  if (c.hint > 1) {
    lines.push(R.mode === 'cloze'
      ? `<p><span>Első jel</span> <b lang="ja">${escHtml(example.answer.slice(0, 1))}${example.answer.length > 1 ? '…' : ''}</b></p>`
      : `<p><span>Szerkezet</span> <b lang="ja">${ja(pattern.structure)}</b></p>`);
  }
  const box = $('ptq-hints');
  if (box) { box.hidden = false; box.innerHTML = lines.join(''); }
  if (c.hint >= 2) $('ptq-hint')?.setAttribute('disabled', '');
  if (R.mode === 'cloze') $('ptq-input')?.focus({ preventScroll: true });
}

function patternsPreview() {
  const input = $('ptq-input');
  const prev = $('ptq-preview');
  if (!input || !prev) return;
  prev.textContent = /[a-z]/i.test(input.value) ? romajiToKana(input.value.trim()) : '';
}

/* Fordítás: a tálca és a válasz */

function pieceHtml(i, area) {
  const it = R.cur.card.tray.items[i];
  const done = R.cur.done;
  return `<button type="button" class="cj-piece mm-piece pt-piece" draggable="${done ? 'false' : 'true'}" data-i="${i}" data-area="${area}" onclick="patternsMove(${i})"${done ? ' disabled' : ''}><span lang="ja">${escHtml(it.kana)}</span></button>`;
}
function renderTray() {
  const c = R.cur;
  const ans = $('ptq-answer');
  const pool = $('ptq-pool');
  if (ans) ans.innerHTML = c.answer.length ? c.answer.map(i => pieceHtml(i, 'answer')).join('') : '<span class="mm-empty">Koppints a tálca elemeire a helyes sorrendben.</span>';
  if (pool) pool.innerHTML = c.tray.length ? c.tray.map(i => pieceHtml(i, 'tray')).join('') : '<span class="mm-empty">A tálca üres.</span>';
  const check = $('ptq-build-check');
  if (check) check.disabled = c.done || !c.answer.length;
}
// Koppintás: a tálcáról a válasz végére, a válaszból vissza a tálcára
function patternsMove(i) {
  const c = R?.cur;
  i = Number(i);
  if (!c || c.done || R.mode !== 'translate' || !(i >= 0 && i < c.card.tray.items.length)) return;
  if (c.tray.includes(i)) { c.tray = c.tray.filter(x => x !== i); c.answer.push(i); } else if (c.answer.includes(i)) { c.answer = c.answer.filter(x => x !== i); c.tray.push(i); }
  renderTray();
}
// Húzás (egérrel): a válaszba a megadott helyre, vagy vissza a tálcára
function patternsDrop(i, area, at = null) {
  const c = R?.cur;
  i = Number(i);
  if (!c || c.done || R.mode !== 'translate' || !(i >= 0 && i < c.card.tray.items.length)) return;
  c.tray = c.tray.filter(x => x !== i);
  const old = c.answer.indexOf(i);
  c.answer = c.answer.filter(x => x !== i);
  if (area === 'answer') {
    let pos = at == null ? c.answer.length : Number(at);
    if (old >= 0 && old < pos) pos--;
    c.answer.splice(Math.max(0, Math.min(pos, c.answer.length)), 0, i);
  } else {
    c.tray.push(i);
  }
  renderTray();
}
function insertIndex(container, x, y) {
  const pieces = [...container.querySelectorAll('.pt-piece')];
  for (let k = 0; k < pieces.length; k++) {
    const r = pieces[k].getBoundingClientRect();
    if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) return k;
  }
  return pieces.length;
}
function bindDrag() {
  const body = $('ptq-body');
  if (!body || body.dataset.dnd) return;
  body.dataset.dnd = '1';
  body.addEventListener('dragstart', e => {
    const el = e.target.closest?.('.pt-piece[draggable="true"]');
    if (!el || !R?.cur || R.cur.done) return;
    e.dataTransfer.setData('text/plain', `pt:${el.dataset.i}`);
    e.dataTransfer.effectAllowed = 'move';
  });
  body.addEventListener('dragover', e => { if (e.target.closest?.('.pt-answer, .pt-pool')) e.preventDefault(); });
  body.addEventListener('drop', e => {
    const data = e.dataTransfer?.getData('text/plain') || '';
    if (!data.startsWith('pt:')) return;
    const ans = e.target.closest?.('.pt-answer');
    const pool = e.target.closest?.('.pt-pool');
    if (ans) { e.preventDefault(); patternsDrop(data.slice(3), 'answer', insertIndex(ans, e.clientX, e.clientY)); } else if (pool) { e.preventDefault(); patternsDrop(data.slice(3), 'tray'); }
  });
}

/* Ellenőrzés és visszajelzés */

// A hiba szövege: {correct} a helyes minta vagy kiegészítés, {chosen} a választott vagy beírt minta, {summary} az ő
// összefoglalója (a NihonCore-ban is)
function errorHtml(code, { correct, chosen = null, summary = '' }) {
  const e = patternErrorText(code, { correct: '\u0001', chosen: '\u0002', summary: '\u0003' });
  const msg = boldMarks(escHtml(e.message))
    .replace(/\u0001/g, `<span lang="ja" class="ls-ok">${correct}</span>`)
    .replace(/\u0002/g, chosen ? `<span lang="ja" class="ls-bad">${chosen}</span>` : '?')
    .replace(/\u0003/g, summary);
  return `<p class="cj-diag"><b>${escHtml(e.title)}.</b> ${msg}</p>`;
}

// Jelenkénti eltérés oszloponként (fent a beírt, lent a helyes)
function diffHtml(ops) {
  if (!ops?.length) return '';
  const cell = (t, cls) => `<span class="${cls}" lang="ja">${t ? escHtml(t) : '·'}</span>`;
  const cols = ops.map(op => {
    const top = op.type === 'ins' ? cell('', 'is-gap') : cell(op.ch, op.type === 'eq' ? 'is-eq' : 'is-sub');
    const bottom = op.type === 'del' ? cell('', 'is-gap') : cell(op.ch, op.type === 'eq' ? 'is-eq' : 'is-ok');
    return `<span class="ls-col">${top}${bottom}</span>`;
  }).join('');
  return `<div class="ls-diff"><p class="ls-diff-key">Eltérés: fent a beírt, lent a helyes</p><div class="ls-cols">${cols}</div></div>`;
}

// A minta: összefoglaló, hibánál a szerkezet és a magyarázat is
function patternHtml(pattern, full) {
  return `
      <div class="pt-pattern">
        <p class="pt-pattern-head"><b lang="ja">${ja(pattern.label)}</b> ${ja(pattern.summary)}</p>
        ${full ? `<dl class="mm-why pt-why">
          <div><dt>Szerkezet</dt><dd lang="ja">${ja(pattern.structure)}</dd></div>
          ${pattern.explanation ? `<div><dt>Magyarázat</dt><dd>${ja(pattern.explanation)}</dd></div>` : ''}
        </dl>` : ''}
      </div>`;
}

// A teljes mondat a minta helyén kiemelve, alatta a romaji és a magyar
function fullHtml(example) {
  return `
      <div class="pt-full">
        <p class="pt-full-jp" lang="ja">${sentenceHtml(example, 'mark')}</p>
        <p class="pt-full-ro">${escHtml(example.romaji)}</p>
        <p class="pt-full-hu">${escHtml(example.hu)}</p>
      </div>`;
}

// A válasz: choice (a választott lehetőség), raw (a beírt), build (a kirakott elemek), vagy egyik sem (Nem tudom)
function answer({ choice = null, raw = null, build = null } = {}) {
  const c = R?.cur;
  if (!c || c.done) return;
  c.done = true;
  const { card } = c;
  const { pattern, example } = card;
  const mode = R.mode;
  let ok = false;
  let diag = { code: 'empty' };
  let errHtml = '';
  const label = ja(pattern.label);
  if (mode === 'recognition') {
    if (choice) {
      ok = choice.correct;
      if (!ok) {
        diag = { code: (pattern.contrasts || []).includes(choice.pattern.id) ? 'contrast_confused' : 'wrong_pattern', other: choice.pattern };
        errHtml = errorHtml(diag.code, { correct: label, chosen: ja(choice.pattern.label), summary: ja(choice.pattern.summary) });
      } else diag = { code: null };
    } else errHtml = errorHtml('empty', { correct: label });
  } else if (mode === 'cloze') {
    diag = diagnoseCloze(pattern, example, raw || '', _patterns);
    ok = diag.match;
    const correct = escHtml(example.answer);
    if (!ok) {
      errHtml = diag.other
        ? errorHtml(diag.code, { correct, chosen: ja(diag.other.label), summary: ja(diag.other.summary) })
        : errorHtml(diag.code, { correct });
      if (diag.code === 'typo' || diag.code === 'wrong_form') errHtml += diffHtml(diag.diff);
    }
  } else {
    const user = (build || []).map(i => card.tray.items[i].kana);
    diag = diagnoseTranslate(user, card.tray.correct);
    ok = diag.match;
    if (!ok) {
      const title = diag.code === 'wrong_order' ? 'Jó elemek, rossz sorrend' : diag.code === 'empty' ? 'Nincs válasz' : 'Részben helyes';
      errHtml = `<p class="cj-diag"><b>${title}.</b> ${diag.code === 'empty' ? 'A helyes mondat lent látszik.' : `${diag.posOk} / ${diag.slots} elem áll a helyén.`}</p>
        ${user.length ? `<p class="pt-yours"><span>A te mondatod</span> <span lang="ja">${escHtml(user.join(' '))}</span></p>` : ''}
        <p class="pt-yours"><span>Helyesen</span> <b lang="ja">${escHtml(card.tray.correct.join(' '))}</b></p>`;
    }
  }
  const points = patternPoints(mode, ok, c.hint, diag);
  R.score += points;
  R.streak = ok ? R.streak + 1 : 0;
  R.best = Math.max(R.best, R.streak);
  const res = recordPatternAnswer(mode, pattern, ok, { code: ok ? null : diag.code, hint: c.hint, srsId: card.srsId, streak: R.streak });
  if (res.justMastered) R.mastered.push(pattern);
  R.answers.push({ pattern, example, ok, code: ok ? null : diag.code, hint: c.hint, points, ms: now() - c.t0 });
  storeRound('patterns'); // V13.172: a kör állása válaszonként
  // a választerület lezárása
  document.querySelectorAll('#ptq-body .pt-opt').forEach(b => {
    const op = card.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(op.correct ? 'is-correct' : choice && op === choice ? 'is-wrong' : 'is-dim');
  });
  const input = $('ptq-input');
  if (input) { input.disabled = true; input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  $('ptq-check')?.setAttribute('disabled', '');
  ['ptq-dunno', 'ptq-hint'].forEach(id => $(id)?.setAttribute('disabled', ''));
  if (mode === 'translate') {
    if (build) c.answer = build.slice();
    renderTray();
    // a helyén álló elem zöld, a többi piros
    document.querySelectorAll('#ptq-answer .pt-piece').forEach((b, k) => {
      b.classList.add(card.tray.items[c.answer[k]]?.kana === card.tray.correct[k] ? 'is-correct' : 'is-wrong');
    });
    const bar = $('ptq-checkbar');
    if (bar) bar.hidden = true;
  }
  const head = mode === 'cloze' ? escHtml(example.answer) : label;
  const fb = $('ptq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'} <b lang="ja">${head}</b>${points ? ` <small class="pt-points">+${points} pont</small>` : ''}</span>
        <button type="button" class="kq-speak" onclick="patternsSpeak()" aria-label="A mondat felolvasása">${SPEAKER}</button>
      </div>
      ${errHtml}
      ${patternHtml(pattern, !ok)}
      ${fullHtml(example)}`;
  }
  const next = $('ptq-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

function patternsPick(i) {
  const c = R?.cur;
  if (!c || c.done || R.mode !== 'recognition') return;
  const op = c.card.options[Number(i)];
  if (op) answer({ choice: op });
}
function patternsSubmit(e) {
  e?.preventDefault?.();
  const c = R?.cur;
  if (!c || c.done || R.mode !== 'cloze') return;
  const raw = ($('ptq-input')?.value || '').trim();
  if (!raw) { $('ptq-input')?.focus(); return; }
  answer({ raw });
}
function patternsCheck() {
  const c = R?.cur;
  if (!c || c.done || R.mode !== 'translate') return;
  if (!c.answer.length) { showToast('Még üres a mondat.'); return; }
  answer({ build: c.answer.slice() });
}
function patternsDontKnow() {
  const c = R?.cur;
  if (!c || c.done) return;
  if (R.mode === 'translate') { c.tray = [...c.answer, ...c.tray]; c.answer = []; answer({ build: [] }); } else answer();
}
function patternsSpeak() {
  const ex = R?.cur?.card?.example;
  if (ex) speakWord(ex.kana.replace(/\s+/g, ''), false);
}

function patternsNext() {
  if (!R || !R.cur?.done) return;
  R.idx++;
  if (R.idx >= R.cards.length) { finish(); return; }
  renderCard();
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a le nem zárt kör ugyanilyen sora a mentett állásában)
const roundEntry = () => ({ date: todayKey(), mode: R.mode, total: R.answers.length, correct: R.answers.filter(a => a.ok).length, score: R.score, ms: Math.round(R.answers.reduce((s, a) => s + a.ms, 0)) });
function pushRound(entry) {
  const d = ptData();
  d.rounds = [...d.rounds, entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!R || R.saved || !R.answers.length) return;
  R.saved = true;
  pushRound(roundEntry());
}

// Mintánként, mint a NihonCore összesítője (a gyengébbek elöl)
function breakdownHtml(answers) {
  const by = new Map();
  answers.forEach(a => {
    const r = by.get(a.pattern.id) || { p: a.pattern, c: 0, n: 0 };
    r.n++;
    if (a.ok) r.c++;
    by.set(a.pattern.id, r);
  });
  const rows = [...by.values()].sort((a, b) => a.c / a.n - b.c / b.n).map(r => `
    <div class="perf-row">
      <span class="perf-name"><span lang="ja">${ja(r.p.label)}</span><small>${r.c} / ${r.n} helyes</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${r.c / r.n})"></span></span>
      <span class="perf-pct">${Math.round((r.c / r.n) * 100)}%</span>
    </div>`).join('');
  return `
      <details class="viz-table cj-breakdown pt-breakdown"${by.size <= 5 ? ' open' : ''}>
        <summary>Mintánként · ${by.size} ${CHEV}</summary>
        ${rows}
      </details>`;
}

function finish() {
  saveRound();
  clearRound('patterns'); // V13.171: a kör véget ért
  speakWord('');
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const p = total ? correct / total : 0;
  const ms = R.answers.reduce((s, a) => s + a.ms, 0);
  const hints = R.answers.reduce((s, a) => s + a.hint, 0);
  // a hibásak mintánként egyszer
  const seen = new Set();
  const misses = R.answers.filter(a => !a.ok && !seen.has(a.pattern.id) && seen.add(a.pattern.id));
  R.misses = misses.map(a => ({ pattern: a.pattern, ex: R.cards.find(c => c.pattern.id === a.pattern.id)?.ex ?? 0 }));
  const fill = $('ptq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-patterns-quiz')?.classList.add('is-end');
  const row = (pt, extra = '') => `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${ja(pt.label)}</span><span class="re-err-kind">${escHtml(patternCategoryName(pt.category))} · ${pt.jlpt}${extra}</span></span><span class="re-err-meaning">${ja(pt.summary)}</span></li>`;
  const path = pathRoundEnd('patterns', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="patternsRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} minta</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startPatternsRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="patternsQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startPatternsRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="patternsQuizDone()">Vissza</button>`;
  const errTitle = code => (code === 'wrong_order' ? 'Rossz sorrend' : patternErrorText(code || 'empty').title);
  $('ptq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Nyelvtani minták · ${PATTERN_MODES[R.mode]} · ${total} kártya · ${fmtSecs(ms)}</p>
      </header>
      ${path.html}
      <section class="goal re-score${p === 1 ? ' is-done' : ''}" aria-label="Pontosság">
        <div class="goal-head"><span class="goal-label">Pontosság</span><span class="goal-count"><strong>${Math.round(p * 100)}%</strong> helyes</span></div>
        <div class="goal-bar" style="--p:${p}"><div class="goal-bar-fill"></div></div>
      </section>
      <dl class="kpi-strip re-kpis ls-kpis">
        <div class="kpi"><dt class="kpi-label">Helyes</dt><dd class="kpi-value">${correct}</dd></div>
        <div class="kpi"><dt class="kpi-label">Pont</dt><dd class="kpi-value">${R.score}</dd></div>
        <div class="kpi"><dt class="kpi-label">Legjobb sorozat</dt><dd class="kpi-value">${R.best}</dd></div>
        <div class="kpi"><dt class="kpi-label">Súgó</dt><dd class="kpi-value">${hints}×</dd></div>
      </dl>
      ${breakdownHtml(R.answers)}
      ${R.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Begyakorolt ebben a körben · ${R.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${R.mastered.map(pt => row(pt)).join('')}</ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(a => row(a.pattern, ` · ${escHtml(errTitle(a.code))}`)).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  R.cur = null;
}

// A hibásak újra: ugyanabban a módban, mintánként egy kártya (a példa új, ha van másik)
function patternsRetryWrong() {
  if (!R?.misses?.length || !_patterns) return;
  const o = { ...ptOpts(), mode: R.mode, romaji: R.romaji, hu: R.hu };
  const pool = activePool(_patterns, o);
  const cards = R.misses.map(({ pattern, ex }) => {
    const n = pattern.examples.length;
    const next = n > 1 ? (ex + 1 + Math.floor(Math.random() * (n - 1))) % n : 0;
    return cardFor(pattern, next, o.mode, pool.length ? pool : _patterns, _patterns);
  });
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  run(cards, o);
}
function patternsQuizDone() { R = null; showScreen(pathActive('patterns') ? 'path' : 'patterns'); }
function quitPatternsQuiz() {
  speakWord('');
  if (R && !$('screen-patterns-quiz')?.classList.contains('is-end')) leaveRound('patterns'); // V13.172: a kör állása az eszközre, a modul képernyőjéről folytatható
  patternsQuizDone();
}

const patternsQuizState = () => R;

/* ── V13.171, V13.172: a félbehagyott kör (core/round-runs.js) ── */
// A mentés kártyánként a mintát és a példamondatát, Felismerésnél a négy lehetőség sorrendjét, Fordításnál a tálca
// csapdáit őrzi; a válaszoknál a hibát, a súgót, a pontot és az időt. A sorozat a válaszokból számolódik újra. A
// folytatás előtt a minták betöltődnek; ha egy minta vagy példa már nincs meg, a kör nem folytatható.
const isEnded = () => !!$('screen-patterns-quiz')?.classList.contains('is-end');

function patternsSnapshot() {
  if (!R || R.saved || !R.answers.length || isEnded()) return null;
  const next = R.cur?.done ? R.idx + 1 : R.idx; // a megválaszolt (a Továbbra váró) kártya után
  return {
    entry: roundEntry(),
    where: { done: next, total: R.cards.length },
    title: PATTERN_MODES[R.mode] || '',
    resume: {
      mode: R.mode, romaji: !!R.romaji, hu: !!R.hu, idx: next,
      cards: R.cards.map(c => ({
        p: c.pattern.id, ex: c.ex,
        ...(c.options ? { opts: c.options.map(o => o.pattern.id) } : {}),
        ...(c.tray ? { traps: c.tray.traps.slice() } : {})
      })),
      answers: R.answers.map(a => ({ ok: !!a.ok, code: a.code ?? null, hint: a.hint || 0, points: a.points || 0, ms: Math.round(a.ms || 0) })),
      mastered: R.mastered.map(x => x.id)
    }
  };
}

function patternsCardOf(c, mode, byId) {
  const pattern = c && byId.get(c.p);
  const example = pattern && Number.isInteger(c.ex) ? pattern.examples?.[c.ex] : null;
  if (!example) return null;
  const card = { pattern, ex: c.ex, example, srsId: mode === 'cloze' ? exampleItemId(pattern, c.ex) : patternItemId(pattern) };
  if (mode === 'recognition') {
    const opts = Array.isArray(c.opts) && c.opts.length >= 2 && c.opts.length <= 4 ? c.opts.map(id => byId.get(id)) : null;
    if (!opts || !opts.every(Boolean) || new Set(c.opts).size !== c.opts.length || !c.opts.includes(pattern.id)) return null;
    card.options = opts.map(o => ({ pattern: o, correct: o.id === pattern.id }));
  }
  if (mode === 'translate') {
    const traps = Array.isArray(c.traps) && c.traps.length <= 4 && c.traps.every(t => typeof t === 'string' && t && t.length <= 24) ? c.traps.slice() : null;
    if (!traps || !Array.isArray(example.tokens) || !example.tokens.length) return null;
    const correct = example.tokens.slice();
    card.tray = { correct, traps, items: [...correct.map(k => ({ kana: k, trap: false })), ...traps.map(k => ({ kana: k, trap: true }))] };
  }
  return card;
}

function resumePatternsRound(d) {
  if (!isJa() || !_patterns || !d || !PATTERN_MODES[d.mode] || !Array.isArray(d.cards) || !d.cards.length || d.cards.length > 60 || !Array.isArray(d.answers)) return false;
  if (!Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.cards.length || d.answers.length !== d.idx) return false;
  const byId = new Map(_patterns.map(x => [x.id, x]));
  const cards = d.cards.map(c => patternsCardOf(c, d.mode, byId));
  if (!cards.every(Boolean)) return false;
  const answers = d.answers.map((a, n) => {
    const points = a ? intIn(a.points, 0, 100) : null;
    const hint = a ? intIn(a.hint, 0, 9) : null;
    const ms = Number(a?.ms);
    if (!a || points === null || hint === null || !Number.isFinite(ms) || ms < 0 || (a.code !== null && (typeof a.code !== 'string' || a.code.length > 40))) return null;
    const ok = !!a.ok;
    // rossz válasznál csak a Fordítás ad részpontot (legfeljebb 6)
    return { pattern: cards[n].pattern, example: cards[n].example, ok, code: ok ? null : a.code, hint, points: ok || (d.mode === 'translate' && points <= 6) ? points : 0, ms };
  });
  if (!answers.every(Boolean)) return false;
  const ids = new Set(cards.slice(0, d.idx).map(c => c.pattern.id));
  const { streak, best } = streakOf(answers.map(a => a.ok));
  speakWord('');
  R = {
    cards, mode: d.mode, romaji: d.romaji === true, hu: d.hu === true, idx: d.idx, answers, saved: false, cur: null,
    mastered: [...new Set((Array.isArray(d.mastered) ? d.mastered : []).filter(id => ids.has(id)))].map(id => byId.get(id)),
    score: answers.reduce((n, a) => n + a.points, 0), streak, best
  };
  showScreen('patternsquiz');
  $('screen-patterns-quiz')?.classList.remove('is-end');
  if (R.idx >= R.cards.length) finish(); else renderCard();
  return true;
}

registerRoundModule('patterns', {
  screen: 'patternsquiz', place: 'a Nyelvtani minták oldalán', snapshot: patternsSnapshot, commit: pushRound, resume: resumePatternsRound,
  load: () => loadPatterns(),
  current: () => R?.cur,
  render: () => { if (document.body?.dataset.screen === 'patterns') renderPatternsScreen(); }
});

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'patternsquiz' || !R || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitPatternsQuiz(); return; }
    const c = R.cur;
    if (!c) return;
    if (!c.done && R.mode === 'recognition' && /^[1-4]$/.test(e.key)) { e.preventDefault(); patternsPick(Number(e.key) - 1); return; }
    if (e.key !== 'Enter' || e.target?.closest?.('button, input')) return;
    if (c.done) { e.preventDefault(); patternsNext(); } else if (R.mode === 'translate') { e.preventDefault(); patternsCheck(); }
  });
}

export {
  buildPatternRound, loadPatterns, loadedPatterns, openPatternsScreen, patternsCheck, patternsDontKnow, patternsDrop, patternsEntryHtml, patternsHint, patternsMove,
  patternsNext, patternsPick, patternsPreview, patternsQuizDone, patternsQuizState, patternsRetryWrong, patternsScreenBack, patternsSpeak, patternsSubmit,
  quitPatternsQuiz, recordPatternAnswer, renderPatternsScreen, resetPatternsSchedule, run as runPatternCards, setPatternsCategories, setPatternsCount, setPatternsMode,
  startPatternsRound, togglePatternsCategory, togglePatternsLevel, togglePatternsOption
};
