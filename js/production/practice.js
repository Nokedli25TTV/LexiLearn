// LexiLearn – production/practice.js (V13.160)
// Szabad fordítás japán módban, a NihonCore Szabad fordítás moduljából: a Gyakorlás Modulok nézetének alképernyője
// (#screen-production) és a kör (#screen-production-quiz). A képernyőn a NihonCore lobbija: szint (N5, N4, N3; több
// is, alapból N5), forrás (a Nyelvtani minták példamondatai és a Mondat-Mester mondatai; legalább egy), a segítség
// (romaji a visszajelzésben: a NihonCore Segítők kapcsolója) és a kör hossza (3, 6, 10 vagy 20 mondat; alapból 6).
// A kártyán a magyar mondat, alatta a japán szabadon beírva, kanával vagy romajival (romajinál élőben a kana; Enter:
// ellenőrzés, Shift+Enter: új sor). Az ítélet ötfokú (Tökéletes 16, Majdnem 12, Közel jó 8, Még gyakorold 4, Nézzük
// meg együtt 0 pont); a Tökéletes és a Majdnem helyes. A visszajelzésben szavanként a beírt mondat (a helyén, máshol a
// mondatban, elírás jelenkénti eltéréssel, nem illik) és a hiányzó szavak, a mintamondat (kana, romaji, magyar), a
// nyelvtani példáknál a minta. Ha a beírt más, de helyes, „Az én válaszom is helyes”: a kártya helyes, a pontja a
// „Közel jó” pontjáig egészül ki. A mondatok (mondat/patterns.json és mondat/sentences.json) a képernyő első
// megnyitásakor töltődnek be (a két modullal közösen). A haladás a japán globalStats.production-ben; a válaszok a
// napi naplóba kerülnek, és a nap tanult nap.
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, leaveRound, registerRoundModule, roundResumeHtml, storeRound } from '../core/round-runs.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { ja } from '../features/course-text.js';
import { logActivity } from '../habit/goal.js';
import { loadPatterns, loadedPatterns } from '../patterns/practice.js';
import { PATTERN_INDEX } from '../patterns/data.js';
import { speakWord } from '../practice/tts.js';
import { loadSentences, loadedSentences } from '../sentence/practice.js';
import { SENTENCE_LEVELS } from '../sentence/data.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import {
  PROD_LEVEL_ORDER, PROD_PTS, PROD_SOURCES, PROD_VERDICT_ORDER, PROD_VERDICTS, prodAcceptGain, prodCountFor, prodDiagnose, prodDontKnowDiag,
  prodFromRomaji, prodIsCorrect, prodIsKanaDominant, prodPickRound, prodPool, prodPoolCounts
} from './engine.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const ROUNDS_KEPT = 40;
const COUNTS = [3, 6, 10, 20];
const MIN_INPUT = 3; // a NihonCore-ban is: legalább 3 jel után ellenőrizhető
const COUNTS_BY_SOURCE = prodPoolCounts(PATTERN_INDEX, SENTENCE_LEVELS);
const TOTAL = prodCountFor(COUNTS_BY_SOURCE, { jlpt: { N5: true, N4: true, N3: true }, sources: { grammar: true, sentences: true } });
const SOURCE_NAMES = { grammar: 'Nyelvtani minták', sentences: 'Mondat-Mester' };
const SOURCE_HINTS = { grammar: 'a minták példamondatai', sentences: 'hétköznapi mondatok' };
const LEVEL_HINTS = { N5: 'alapmondatok', N4: 'nyelvtani minták', N3: 'haladó' };
const TOKEN_STATES = { correct: 'A helyén', misplaced: 'Máshol a mondatban', typo: 'Elírás', wrong: 'Nem illik' };
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';

/* ── A mondatok betöltése (a Nyelvtani minták és a Mondat-Mester adata, közösen) ── */

let _loadFailed = false;
let _loading = null;
const loaded = () => !!(loadedPatterns() && loadedSentences());
function loadProduction() {
  if (loaded()) return Promise.resolve();
  if (_loading) return _loading;
  _loadFailed = false;
  _loading = Promise.all([loadPatterns(), loadSentences()])
    .then(() => { _loading = null; })
    .catch(e => { _loading = null; _loadFailed = true; throw e; });
  return _loading;
}

/* ── Haladás és beállítások ──────────────────────────────── */

function pdData() {
  const gs = appData.japanese.globalStats;
  if (!gs.production) gs.production = {};
  const d = gs.production;
  d.totals = d.totals || { c: 0, w: 0 }; // helyes (Tökéletes, Majdnem, elfogadva) és nem
  d.verdicts = d.verdicts || {}; // ítéletenként (az eredeti ítélet; az elfogadás külön)
  d.accepted = d.accepted || 0;
  d.best = d.best || 0;
  d.rounds = d.rounds || [];
  return d;
}
const attemptsOf = d => (d?.totals ? d.totals.c + d.totals.w : 0);

function pdOpts() {
  const saved = appData.japanese.practiceOptions?.production || {};
  const o = { count: 6, romaji: true, ...saved };
  o.jlpt = { N5: true, N4: false, N3: false, ...(saved.jlpt || {}) };
  o.sources = { grammar: true, sentences: true, ...(saved.sources || {}) };
  if (!COUNTS.includes(o.count)) o.count = 6;
  if (!PROD_LEVEL_ORDER.some(l => o.jlpt[l])) o.jlpt = { N5: true, N4: false, N3: false };
  if (!PROD_SOURCES.some(s => o.sources[s])) o.sources = { grammar: true, sentences: true };
  o.romaji = o.romaji !== false;
  return o;
}
function setPdOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.production = { ...pdOpts(), ...patch };
  saveSettings();
}

// Egy válasz: az ítélet, a helyes és a hibás válaszok száma, a leghosszabb sorozat; a nap tanult nap, a válasz a
// napi naplóba kerül
function recordProductionAnswer(verdict, streak = 0) {
  const d = pdData();
  const ok = prodIsCorrect(verdict);
  d.totals = { c: d.totals.c + (ok ? 1 : 0), w: d.totals.w + (ok ? 0 : 1) };
  d.verdicts[verdict] = (d.verdicts[verdict] || 0) + 1;
  d.best = Math.max(d.best, streak);
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
}
// Az elfogadás: a válasz helyes lesz (az összesítőben és a mai naplóban is)
function recordProductionAccept(streak = 0) {
  const d = pdData();
  d.totals = { c: d.totals.c + 1, w: Math.max(0, d.totals.w - 1) };
  d.accepted++;
  d.best = Math.max(d.best, streak);
  const day = appData.japanese.globalStats.daily?.[todayKey()];
  if (day && day.c < day.a) day.c++;
  saveStats();
}

function buildProductionRound(o = pdOpts()) {
  if (!loaded()) return [];
  return prodPickRound(prodPool(loadedPatterns(), loadedSentences(), o), o.count);
}

/* ── A Szabad fordítás képernyő ──────────────────────────── */

function openProductionScreen() { _loadFailed = false; showScreen('production'); }
function productionScreenBack() { openPracticeModules(); }
function setProductionCount(v) { const n = Number(v); if (COUNTS.includes(n)) { setPdOpts({ count: n }); renderProductionScreen(); } }
function toggleProductionLevel(l) {
  if (!PROD_LEVEL_ORDER.includes(l)) return;
  const cur = pdOpts().jlpt;
  const next = { ...cur, [l]: !cur[l] };
  if (!PROD_LEVEL_ORDER.some(k => next[k])) { showToast('Szint: legalább egy maradjon bekapcsolva.'); return; }
  setPdOpts({ jlpt: next });
  renderProductionScreen();
}
function toggleProductionSource(s) {
  if (!PROD_SOURCES.includes(s)) return;
  const cur = pdOpts().sources;
  const next = { ...cur, [s]: !cur[s] };
  if (!PROD_SOURCES.some(k => next[k])) { showToast('Forrás: legalább egy maradjon bekapcsolva.'); return; }
  setPdOpts({ sources: next });
  renderProductionScreen();
}
function toggleProductionRomaji() { setPdOpts({ romaji: !pdOpts().romaji }); renderProductionScreen(); }

function progressHtml() {
  const d = appData.japanese.globalStats.production;
  const total = attemptsOf(d);
  if (!total) return '';
  const rows = PROD_VERDICT_ORDER.filter(v => d.verdicts?.[v]).map(v => {
    const n = d.verdicts[v];
    return `
      <div class="perf-row">
        <span class="perf-name"><span>${PROD_VERDICTS[v].title}</span><small>${PROD_PTS[v]} pont</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${n / total})"></span></span>
        <span class="perf-pct">${n}</span>
      </div>`;
  }).join('');
  return `
    <section class="pf-section" aria-labelledby="pd-prog">
      <h2 class="pf-title" id="pd-prog">Haladás</h2>
      <p class="pf-text">${total} fordítás, ${Math.round((d.totals.c / total) * 100)}% helyes (Tökéletes, Majdnem${d.accepted ? ' és elfogadva' : ''}). Leghosszabb sorozat: ${d.best || 0}.${d.accepted ? ` ${d.accepted} válaszodat jelölted helyesnek.` : ''}</p>
      ${rows}
    </section>`;
}

function renderProductionScreen() {
  const body = $('pd-body');
  if (!body) return;
  const sub = $('pd-sub');
  if (!isJa()) {
    if (sub) sub.innerHTML = '';
    body.innerHTML = '<p class="lt-note">A Szabad fordítás a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  // a mondatok: a képernyő első megnyitásakor töltődnek be (hibánál nincs magától újabb kérés)
  if (!loaded() && !_loading && !_loadFailed) {
    const again = () => { if (document.body?.dataset.screen === 'production') renderProductionScreen(); };
    loadProduction().then(again, again);
  }
  const o = pdOpts();
  const n = prodCountFor(COUNTS_BY_SOURCE, o);
  if (sub) sub.innerHTML = `<span><b>${n}</b> / ${TOTAL} mondat</span>`;
  const seg = (label, entries, cur, fn) => `<div class="segmented" role="radiogroup" aria-label="${label}">${entries.map(([k, name]) => `<button role="radio" class="${cur === k ? 'active' : ''}" aria-checked="${cur === k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  const chip = (on, onclick, label, count = null, title = '') => `<button type="button" class="chip${on ? ' is-selected' : ''}" aria-pressed="${on}" onclick="${onclick}"${title ? ` title="${escHtml(title)}"` : ''}>${label}${count == null ? '' : ` <span class="chip-count">${count}</span>`}</button>`;
  // szintenként a bekapcsolt források mondatai, forrásonként a bekapcsolt szintekéi
  const levelN = l => PROD_SOURCES.filter(s => o.sources[s]).reduce((t, s) => t + (COUNTS_BY_SOURCE[s][l] || 0), 0);
  const sourceN = s => PROD_LEVEL_ORDER.filter(l => o.jlpt[l]).reduce((t, l) => t + (COUNTS_BY_SOURCE[s][l] || 0), 0);
  let cta;
  if (!loaded()) {
    cta = _loadFailed
      ? `<p class="lt-note">A mondatok most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p><button type="button" class="btn-quiet pd-retry" onclick="openProductionScreen()">Újra</button>`
      : '<button class="cta-learn cta-compact" disabled><span class="cta-main">Mondatok betöltése</span></button>';
  } else {
    cta = `<button class="cta-learn cta-compact" onclick="startProductionRound()" ${n ? '' : 'disabled'}><span class="cta-main">${n ? `Kör indítása · ${o.count} mondat` : 'Nincs mondat ezen a szinten'}</span></button>`;
  }
  body.innerHTML = `${roundResumeHtml('production')}
    <p class="pf-text pd-intro">A legnehezebb mód: a magyar mondatot teljes japán mondatra fordítod, kanával vagy romajival. A visszajelzés megmutatja, mennyire jártál közel, és szavanként, hol tér el a válaszod.</p>
    <section class="pf-section" aria-labelledby="pd-level">
      <h2 class="pf-title" id="pd-level">Szint</h2>
      <div class="chip-grid mm-chips">${PROD_LEVEL_ORDER.map(l => chip(!!o.jlpt[l], `toggleProductionLevel('${l}')`, l, levelN(l), LEVEL_HINTS[l])).join('')}</div>
      <p class="pf-text cj-note">Több is választható; legalább egy marad. N5: alapmondatok, N4: nyelvtani minták, N3: haladó.</p>
    </section>
    <section class="pf-section" aria-labelledby="pd-src">
      <h2 class="pf-title" id="pd-src">Forrás</h2>
      <div class="chip-grid mm-chips">${PROD_SOURCES.map(s => chip(!!o.sources[s], `toggleProductionSource('${s}')`, SOURCE_NAMES[s], sourceN(s), SOURCE_HINTS[s])).join('')}</div>
      <p class="pf-text cj-note">A Nyelvtani minták példamondatai (a kártyán a minta neve is látszik) és a Mondat-Mester hétköznapi mondatai.</p>
    </section>
    <section class="pf-section" aria-labelledby="pd-help">
      <h2 class="pf-title" id="pd-help">Segítség</h2>
      <div class="chip-grid mm-chips">${chip(o.romaji, 'toggleProductionRomaji()', 'Romaji')}</div>
      <p class="pf-text cj-note">A romaji a mintamondat alatt látszik a visszajelzésben. A vessző és a pont nem számít, a katakana hiraganának számít, a partikulát írhatod kiejtés szerint is (wa, o, e).</p>
    </section>
    <section class="pf-section" aria-labelledby="pd-count">
      <h2 class="pf-title" id="pd-count">Kör hossza</h2>
      ${seg('Mondatok száma egy körben', COUNTS.map(c => [String(c), String(c)]), String(o.count), 'setProductionCount')}
      <p class="pf-text cj-note">Ennyi mondat egy körben. Egy mondat csak egyszer jön, amíg a kiválasztott mondatok engedik.</p>
    </section>
    ${progressHtml()}
    <div class="kana-start">${cta}</div>`;
}

// A Modulok nézet kártyája (japán módban mindig)
function productionEntryHtml() {
  if (!isJa()) return '';
  const d = appData.japanese.globalStats.production;
  const total = attemptsOf(d);
  return moduleCardHtml({
    cls: 'production-entry-btn', onclick: 'openProductionScreen()', icon: '作', tone: 'slate', phase: 'Magyarról japánra', title: 'Szabad fordítás',
    desc: 'Magyar mondatból japánt írsz, segítség nélkül.',
    meta: total ? `${total} fordítás · ${Math.round((d.totals.c / total) * 100)}% helyes` : `JLPT N5–N3 · ${TOTAL} mondat`
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let R = null;

function startProductionRound(over = null) {
  if (!isJa() || !loaded()) return false;
  const o = over ? { ...pdOpts(), ...over } : pdOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  const cards = buildProductionRound(o);
  if (!cards.length) { showToast('Nincs mondat ezen a szinten.'); return false; }
  return run(cards, o);
}

function run(cards, o = pdOpts()) {
  closeRound('production'); // V13.171: új kör indul, a le nem zárt kör a körök közé kerül
  R = { cards, romaji: o.romaji, idx: 0, answers: [], saved: false, cur: null, score: 0, streak: 0, best: 0 };
  showScreen('productionquiz');
  $('screen-production-quiz')?.classList.remove('is-end');
  renderCard();
  return true;
}

function renderCard() {
  const card = R.cards[R.idx];
  const total = R.cards.length;
  const fill = $('pdq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / total})`;
  const count = $('pdq-count');
  if (count) count.textContent = `${R.idx + 1} / ${total}`;
  speakWord(''); // az előző kártya hangja ne szóljon tovább
  R.cur = { card, done: false, t0: now() };
  const kind = ['Szabad fordítás', `JLPT ${card.jlpt}`].join(' · ');
  $('pdq-body').innerHTML = `
    <div class="kq-card cq-card pd-card">
      <p class="kq-kind">${escHtml(kind)}${card.pattern ? ` · <span lang="ja">${ja(card.pattern.label)}</span>` : ''}</p>
      <p class="pd-task-label">Fordítsd le japánra</p>
      <p class="pd-hu">${escHtml(card.hu)}</p>
      <div class="kq-feedback cq-feedback ls-feedback pd-feedback" id="pdq-feedback" aria-live="polite"></div>
    </div>
    <div class="cj-tools">
      <button type="button" class="kq-dunno" id="pdq-dunno" onclick="productionDontKnow()">Nem tudom</button>
    </div>
    <form class="pd-form" id="pdq-form" onsubmit="productionSubmit(event)" autocomplete="off">
      <label class="cj-build-label pd-input-label" for="pdq-input">A fordításod <span>kanával vagy romajival</span></label>
      <textarea id="pdq-input" class="kq-input pd-input" rows="3" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="pl. あめがふったら、うちにいます。" oninput="productionInput()" onkeydown="productionKey(event)"></textarea>
      <div class="kana-preview cq-preview pd-preview" id="pdq-preview" aria-live="polite"></div>
      <div class="next-bar" id="pdq-checkbar"><button type="submit" class="next-btn" id="pdq-check" disabled>Ellenőrzés</button></div>
    </form>
    <div class="next-bar" id="pdq-next" hidden><button class="next-btn" onclick="productionNext()">${R.idx + 1 >= total ? 'Eredmények' : 'Tovább'} ${ARROW}</button></div>`;
  setTimeout(() => $('pdq-input')?.focus({ preventScroll: true }), 60);
}

// Gépelés közben: romajinál élőben a kana; legalább 3 jel után ellenőrizhető
function productionInput() {
  const input = $('pdq-input');
  if (!input) return;
  const v = input.value.trim();
  const prev = $('pdq-preview');
  if (prev) prev.textContent = v && !prodIsKanaDominant(v) ? prodFromRomaji(v) : '';
  const check = $('pdq-check');
  if (check) check.disabled = !!R?.cur?.done || v.length < MIN_INPUT;
}
// Enter: ellenőrzés; Shift+Enter: új sor (a japán billentyűzet szóválasztása közben semmi)
function productionKey(e) {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  e.preventDefault();
  productionSubmit();
}

/* A visszajelzés */

// A beírt mondat szavanként (a helyén, máshol a mondatban, elírás jelenkénti eltéréssel, nem illik) és a hiányzók
function tokensHtml(diag) {
  if (!diag.tokenDiff?.length) return '';
  const chip = d => {
    if (d.state === 'typo') {
      const chars = d.charDiff.map(op => (op.type === 'eq' ? escHtml(op.char) : `<span class="pd-ch-${op.type}">${escHtml(op.char)}</span>`)).join('');
      return `<span class="pd-tok is-typo" title="${TOKEN_STATES.typo}"><span lang="ja">${chars}</span> <span class="pd-tok-fix" lang="ja">→ <b>${escHtml(d.target)}</b></span></span>`;
    }
    return `<span class="pd-tok is-${d.state}" title="${TOKEN_STATES[d.state]}" lang="ja">${escHtml(d.user)}</span>`;
  };
  const present = Object.keys(TOKEN_STATES).filter(s => diag.tokenDiff.some(d => d.state === s));
  const missing = diag.missingTokens || [];
  return `
      <div class="pd-diff">
        <p class="pd-diff-label">A tiéd szavanként</p>
        <div class="pd-toks">${diag.tokenDiff.map(chip).join('')}</div>
        ${missing.length ? `
        <p class="pd-diff-label">Hiányzik</p>
        <div class="pd-toks">${missing.map(t => `<span class="pd-tok is-missing" lang="ja">${escHtml(t)}</span>`).join('')}</div>` : ''}
        <p class="pd-legend">${present.map(s => `<span><i class="pd-dot is-${s}" aria-hidden="true"></i>${TOKEN_STATES[s]}</span>`).join('')}</p>
      </div>`;
}

// A mintamondat: kana, romaji (ha kéred), magyar; a nyelvtani példáknál a minta
function modelHtml(card) {
  return `
      <div class="pd-model">
        <p class="pd-model-label">Helyes mondat</p>
        <p class="pd-model-jp" lang="ja">${escHtml(card.kana)}</p>
        ${R.romaji ? `<p class="pd-model-ro">${escHtml(card.romaji)}</p>` : ''}
        <p class="pd-model-hu">${escHtml(card.hu)}</p>
      </div>
      ${card.pattern ? `<p class="pt-pattern-head pd-pattern"><b lang="ja">${ja(card.pattern.label)}</b> ${ja(card.pattern.summary)}</p>` : ''}`;
}

const TONES = { perfect: 'is-good', close: 'is-good', near: 'is-mid', far: 'is-mid', wrong: 'is-bad' };
function headHtml(title, points, tone) {
  return `
      <div class="gq-fb-line">
        <span class="pd-verdict ${tone}"><b>${escHtml(title)}</b> <small class="pt-points">+${points} pont</small></span>
        <button type="button" class="kq-speak" onclick="productionSpeak()" aria-label="A mintamondat felolvasása">${SPEAKER}</button>
      </div>`;
}

function answer(raw) {
  const c = R?.cur;
  if (!c || c.done) return;
  c.done = true;
  const { card } = c;
  const dontKnow = raw == null;
  const diag = dontKnow ? prodDontKnowDiag(card) : prodDiagnose(card, raw);
  const points = PROD_PTS[diag.verdict] ?? 0;
  const ok = prodIsCorrect(diag.verdict);
  R.score += points;
  R.streak = ok ? R.streak + 1 : 0;
  R.best = Math.max(R.best, R.streak);
  recordProductionAnswer(diag.verdict, R.streak);
  R.answers.push({ card, verdict: diag.verdict, ok, points, accepted: false, dontKnow, ms: now() - c.t0 });
  storeRound('production'); // V13.172: a kör állása válaszonként
  const input = $('pdq-input');
  if (input) { input.disabled = true; if (!dontKnow) input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  ['pdq-dunno', 'pdq-check'].forEach(id => $(id)?.setAttribute('disabled', ''));
  const bar = $('pdq-checkbar');
  if (bar) bar.hidden = true;
  // az élő kana a kiejtés szerinti írást mutatná (わ), a szavankénti eltérés már a javítottat
  const prev = $('pdq-preview');
  if (prev) prev.hidden = true;
  const meta = PROD_VERDICTS[diag.verdict];
  const title = dontKnow ? 'Nem baj, nézd meg a megoldást' : meta.title;
  const canAccept = !diag.empty && !ok;
  const fb = $('pdq-feedback');
  if (fb) {
    fb.innerHTML = `
      ${headHtml(title, points, dontKnow ? 'is-neutral' : TONES[diag.verdict])}
      ${dontKnow ? '' : `<p class="pd-sub">${escHtml(meta.sub)}</p>`}
      ${tokensHtml(diag)}
      ${modelHtml(card)}
      ${canAccept ? `<button type="button" class="btn-quiet pd-accept" id="pdq-accept" onclick="productionAccept()">${CHECK}<span>Az én válaszom is helyes</span></button>` : ''}`;
  }
  const next = $('pdq-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

function productionSubmit(e) {
  e?.preventDefault?.();
  const c = R?.cur;
  if (!c || c.done) return;
  const raw = ($('pdq-input')?.value || '').trim();
  if (raw.length < MIN_INPUT) { $('pdq-input')?.focus(); return; }
  answer(raw);
}
function productionDontKnow() {
  const c = R?.cur;
  if (!c || c.done) return;
  answer(null);
}
// A beírt más, de helyes: a kártya helyes lesz, a pontja a „Közel jó” pontjáig egészül ki
function productionAccept() {
  const last = R?.answers[R.answers.length - 1];
  if (!R?.cur?.done || !last || last.ok || last.accepted || last.dontKnow) return;
  const gain = prodAcceptGain(last.points);
  last.ok = true;
  last.accepted = true;
  last.points += gain;
  R.score += gain;
  R.streak++;
  R.best = Math.max(R.best, R.streak);
  recordProductionAccept(R.streak);
  storeRound('production'); // V13.172: az elfogadás is a kör állásába
  const fb = $('pdq-feedback');
  if (!fb) return;
  const line = fb.querySelector('.gq-fb-line');
  if (line) line.outerHTML = headHtml('Elfogadva', last.points, 'is-good');
  const sub = fb.querySelector('.pd-sub');
  if (sub) sub.textContent = 'Helyesnek jelölted. Vesd össze a mintamondattal, hátha tanulsz belőle egy másik megoldást.';
  $('pdq-input')?.classList.replace('is-wrong', 'is-correct');
  $('pdq-accept')?.remove();
  $('pdq-next')?.querySelector('button')?.focus({ preventScroll: true });
}
function productionSpeak() {
  const card = R?.cur?.card;
  if (card) speakWord(card.kana.replace(/\s+/g, ''), false);
}

function productionNext() {
  if (!R || !R.cur?.done) return;
  R.idx++;
  if (R.idx >= R.cards.length) { finish(); return; }
  renderCard();
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a le nem zárt kör ugyanilyen sora a mentett állásában)
const roundEntry = () => ({ date: todayKey(), total: R.answers.length, correct: R.answers.filter(a => a.ok).length, score: R.score, ms: Math.round(R.answers.reduce((s, a) => s + a.ms, 0)) });
function pushRound(entry) {
  const d = pdData();
  d.rounds = [...d.rounds, entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!R || R.saved || !R.answers.length) return;
  R.saved = true;
  pushRound(roundEntry());
}

function finish() {
  saveRound();
  clearRound('production'); // V13.171: a kör véget ért
  speakWord('');
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const accepted = R.answers.filter(a => a.accepted).length;
  const p = total ? correct / total : 0;
  const ms = R.answers.reduce((s, a) => s + a.ms, 0);
  const seen = new Set();
  // a hibás válaszok (egy mondat egyszer); a sor ennek a válasznak az ítéletét mutatja, ha a mondat kétszer is jött
  const missed = R.answers.filter(a => !a.ok && !seen.has(a.card.id) && seen.add(a.card.id));
  R.misses = missed.map(a => a.card);
  const fill = $('pdq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-production-quiz')?.classList.add('is-end');
  // ítéletenként, mint a NihonCore összesítője (az elfogadott külön sor)
  const counts = {};
  R.answers.forEach(a => { const k = a.accepted ? 'accepted' : a.verdict; counts[k] = (counts[k] || 0) + 1; });
  const verdictRows = [...PROD_VERDICT_ORDER.slice(0, 2), 'accepted', ...PROD_VERDICT_ORDER.slice(2)].filter(v => counts[v]).map(v => `
      <div class="perf-row">
        <span class="perf-name"><span>${v === 'accepted' ? 'Elfogadva' : PROD_VERDICTS[v].title}</span><small>${counts[v]} / ${total}</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${counts[v] / total})"></span></span>
        <span class="perf-pct">${Math.round((counts[v] / total) * 100)}%</span>
      </div>`).join('');
  const missRow = a => {
    const card = a.card;
    const why = a.dontKnow ? 'Nem tudom' : PROD_VERDICTS[a.verdict].title;
    return `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(card.kana)}</span><span class="re-err-kind">JLPT ${card.jlpt} · ${escHtml(why)}</span></span><span class="re-err-meaning">${escHtml(card.hu)}</span></li>`;
  };
  const misses = R.misses;
  const path = pathRoundEnd('production', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = misses.length
    ? `<button class="cta-learn cta-compact" onclick="productionRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} mondat</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startProductionRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="productionQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startProductionRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="productionQuizDone()">Vissza</button>`;
  $('pdq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${misses.length ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Szabad fordítás · ${total} mondat · ${fmtSecs(ms)}</p>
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
        <div class="kpi"><dt class="kpi-label">Elfogadva</dt><dd class="kpi-value">${accepted}</dd></div>
      </dl>
      <section class="pd-results" aria-labelledby="pd-res">
        <h2 class="detail-title" id="pd-res">Eredmények</h2>
        ${verdictRows}
      </section>
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Gyakorold még · ${misses.length}</h2>
        <ul class="re-err-list">${missed.map(missRow).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  R.cur = null;
}

// A hibásak újra: ugyanazok a mondatok, megkeverve
function productionRetryWrong() {
  if (!R?.misses?.length) return;
  const cards = R.misses.slice();
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  run(cards, { ...pdOpts(), romaji: R.romaji });
}
function productionQuizDone() { R = null; showScreen(pathActive('production') ? 'path' : 'production'); }
function quitProductionQuiz() {
  speakWord('');
  if (R && !$('screen-production-quiz')?.classList.contains('is-end')) leaveRound('production'); // V13.172: a kör állása az eszközre, a modul képernyőjéről folytatható
  productionQuizDone();
}

const productionQuizState = () => R;

/* ── V13.171, V13.172: a félbehagyott kör (core/round-runs.js) ── */
// A mentés a mondatok azonosítóját sorrendben (a nyelvtani példák és a Mondat-Mester mondatai), a romaji segítséget és
// a válaszokat (ítélet, elfogadva, Nem tudom, idő) őrzi; a pont és a sorozat ezekből számolódik újra. A folytatás előtt
// a mondatok betöltődnek. A beírt, még nem ellenőrzött szöveg nem marad meg, és „Az én válaszom is helyes” csak a
// Kilépés előtt választható.
const isEnded = () => !!$('screen-production-quiz')?.classList.contains('is-end');
const ALL_SOURCES = { jlpt: { N5: true, N4: true, N3: true }, sources: { grammar: true, sentences: true } };

function productionSnapshot() {
  if (!R || R.saved || !R.answers.length || isEnded()) return null;
  const next = R.cur?.done ? R.idx + 1 : R.idx; // a megválaszolt (a Továbbra váró) mondat után
  return {
    entry: roundEntry(),
    where: { done: next, total: R.cards.length },
    resume: {
      romaji: !!R.romaji, idx: next,
      ids: R.cards.map(c => c.id),
      answers: R.answers.map(a => ({ verdict: a.verdict, accepted: !!a.accepted, dontKnow: !!a.dontKnow, ms: Math.round(a.ms || 0) }))
    }
  };
}

function resumeProductionRound(d) {
  if (!isJa() || !loaded() || !d || !Array.isArray(d.ids) || !d.ids.length || d.ids.length > 40 || !Array.isArray(d.answers)) return false;
  if (!Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.ids.length || d.answers.length !== d.idx) return false;
  const byId = new Map(prodPool(loadedPatterns(), loadedSentences(), ALL_SOURCES).map(c => [c.id, c]));
  const cards = d.ids.map(id => byId.get(id));
  if (!cards.every(Boolean)) return false;
  let streak = 0;
  let best = 0;
  const answers = d.answers.map((a, n) => {
    const ms = Number(a?.ms);
    if (!a || !(a.verdict in PROD_PTS) || !Number.isFinite(ms) || ms < 0) return null;
    const right = prodIsCorrect(a.verdict);
    const dontKnow = a.dontKnow === true && a.verdict === 'wrong';
    const accepted = a.accepted === true && !right && !dontKnow;
    const base = PROD_PTS[a.verdict];
    streak = right ? streak + 1 : 0;
    if (accepted) streak++;
    best = Math.max(best, streak);
    return { card: cards[n], verdict: a.verdict, ok: right || accepted, points: base + (accepted ? prodAcceptGain(base) : 0), accepted, dontKnow, ms };
  });
  if (!answers.every(Boolean)) return false;
  speakWord('');
  R = { cards, romaji: d.romaji === true, idx: d.idx, answers, saved: false, cur: null, score: answers.reduce((n, a) => n + a.points, 0), streak, best };
  showScreen('productionquiz');
  $('screen-production-quiz')?.classList.remove('is-end');
  if (R.idx >= R.cards.length) finish(); else renderCard();
  return true;
}

registerRoundModule('production', {
  screen: 'productionquiz', place: 'a Szabad fordítás oldalán', snapshot: productionSnapshot, commit: pushRound, resume: resumeProductionRound,
  load: () => loadProduction(),
  current: () => R?.cur,
  render: () => { if (document.body?.dataset.screen === 'production') renderProductionScreen(); }
});

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'productionquiz' || !R || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitProductionQuiz(); return; }
    if (e.key !== 'Enter' || !R.cur?.done || e.target?.closest?.('button, textarea')) return;
    e.preventDefault();
    productionNext();
  });
}

export {
  buildProductionRound, loadProduction, openProductionScreen, productionAccept, productionDontKnow, productionEntryHtml, productionInput,
  productionKey, productionNext, productionQuizDone, productionQuizState, productionRetryWrong, productionScreenBack, productionSpeak,
  productionSubmit, quitProductionQuiz, recordProductionAnswer, renderProductionScreen, run as runProductionCards, setProductionCount,
  startProductionRound, toggleProductionLevel, toggleProductionRomaji, toggleProductionSource
};
