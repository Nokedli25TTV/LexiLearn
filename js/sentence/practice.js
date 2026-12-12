// LexiLearn – sentence/practice.js (V13.157)
// Mondat-Mester japán módban, a NihonCore Mondat-Mester moduljából: a Gyakorlás Modulok nézetének alképernyője
// (#screen-sentence) és a kör (#screen-sentence-quiz). A képernyőn a NihonCore lobbija: szint (N5, N4, N3), mód
// (Partikula-kitöltő vagy Mondat-puzzle), fókusz (funkció, idő, stílus; soronként legalább egy marad), a segítség
// (romaji, magyar szójelentés: a NihonCore Segítők kapcsolója) és a kör hossza (3, 5, 10 vagy 20 mondat; alapból
// 5, mint a NihonCore-ban). A mondatok (627, mondat/sentences.json) a képernyő első megnyitásakor töltődnek be.
// Partikula-kitöltő: a mondatból hiányoznak a partikulák; a kijelölt helyre a tálca 16 partikulájának egyike kerül
// (koppintással, egérrel húzva is), a következő üres hely magától kijelölődik; a kitöltött hely koppintásra kiürül.
// Hibánál helyenként: miért nem jó, mi a helyes, miért itt, és ha van, a hibaszabály (Plusz). Mondat-puzzle: az
// összekevert szavak koppintásra a válaszba kerülnek (és vissza), egérrel húzva át is rendezhetők; a sorrendet a
// NihonCore mondat-ellenőrzője nézi (engine.js). A NihonCore pontszáma és sorozata helyett a LexiLearn haladása:
// mondatonként és módonként a japán globalStats.sentences-ben; egy mondat 3 egymás utáni helyes után begyakorolt;
// a gyengébb és az új mondatok jönnek előbb; a válaszok a napi naplóba kerülnek, és a nap tanult nap.
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, leaveRound, registerRoundModule, roundResumeHtml, storeRound } from '../core/round-runs.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml, shuffle } from '../core/util.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { PARTICLES, SENTENCE_COUNT, SENTENCE_LEVELS, SENTENCES_HASH, SENTENCES_URL } from './data.js';
import { DIMS, LEVELS, LEVEL_NAMES, MODES, PUZZLE_TITLES, analyseSlot, checkParticles, filterSentences, metaLabel, particleById, sentenceFunction, sentenceJp, slotIndices, validatePuzzle } from './engine.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const MASTER_STREAK = 3;
const ROUNDS_KEPT = 40;
const COUNTS = [3, 5, 10, 20];
const DIM_KEYS = { fn: s => sentenceFunction(s), tense: s => s.metadata.tense, reg: s => s.metadata.register };
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';
// **X** → kiemelés (a motor szövegei HTML nélkül); a többi szöveg escapelve
const marked = t => escHtml(t).replace(/\*\*(.+?)\*\*/g, '<b lang="ja">$1</b>');

/* ── A mondatok betöltése ────────────────────────────────── */

let _sentences = null;
let _loading = null;
let _loadFailed = false;
function loadSentences() {
  if (_sentences) return Promise.resolve(_sentences);
  if (_loading) return _loading;
  _loadFailed = false;
  _loading = fetch(`${SENTENCES_URL}?v=${SENTENCES_HASH}`)
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(list => { _sentences = Array.isArray(list) ? list : []; _loading = null; return _sentences; })
    .catch(e => { _loading = null; _loadFailed = true; throw e; });
  return _loading;
}
const loadedSentences = () => _sentences;

/* ── Haladás és beállítások ──────────────────────────────── */

function mmData() {
  const gs = appData.japanese.globalStats;
  if (!gs.sentences) gs.sentences = { items: {}, totals: {}, rounds: [] };
  return gs.sentences;
}
const itemKey = (mode, id) => `${mode}|${id}`;
function levelOf(key) {
  const s = appData.japanese.globalStats.sentences?.items?.[key];
  if (!s || !(s.c + s.w)) return 'new';
  if (s.s >= MASTER_STREAK) return 'mastered';
  return s.s > 0 ? 'learning' : 'bad';
}
// A begyakorolt mondatok (bármelyik módban)
function masteredIds() {
  const items = appData.japanese.globalStats.sentences?.items || {};
  return new Set(Object.keys(items).filter(k => levelOf(k) === 'mastered').map(k => k.split('|')[1]));
}

const allOn = values => Object.fromEntries(Object.keys(values).map(k => [k, true]));
const allDims = () => Object.fromEntries(Object.entries(DIMS).map(([k, d]) => [k, allOn(d.values)]));
function mmOpts() {
  const saved = appData.japanese.practiceOptions?.sentence || {};
  const o = {
    level: LEVELS.includes(saved.level) ? saved.level : 'N5',
    mode: MODES[saved.mode] ? saved.mode : 'particles',
    count: COUNTS.includes(saved.count) ? saved.count : 5,
    romaji: saved.romaji !== false,
    hu: saved.hu !== false
  };
  Object.entries(DIMS).forEach(([dim, d]) => {
    const on = { ...allOn(d.values), ...(saved[dim] || {}) };
    o[dim] = Object.values(on).some(Boolean) ? on : allOn(d.values);
  });
  return o;
}
function setMmOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.sentence = { ...mmOpts(), ...patch };
  saveSettings();
}

function recordSentenceAnswer(mode, id, ok) {
  const d = mmData();
  const key = itemKey(mode, id);
  const prev = d.items[key] || { s: 0, c: 0, w: 0 };
  d.items[key] = { s: ok ? (prev.s || 0) + 1 : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1), t: todayKey() };
  const tot = d.totals[mode] || { c: 0, w: 0 };
  d.totals[mode] = { c: tot.c + (ok ? 1 : 0), w: tot.w + (ok ? 0 : 1) };
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
  return { justMastered: ok && d.items[key].s === MASTER_STREAK };
}

/* ── A kör mondatai ──────────────────────────────────────── */

const needScore = key => ({ bad: 5, learning: 4, new: 3 })[levelOf(key)] ?? 0.5;

// A szűrőknek megfelelő mondatok, a gyengébbek és az újak elöl (kis véletlennel); a kör legfeljebb a készletnyi
function buildRound(opts = mmOpts(), list = _sentences) {
  const pool = filterSentences(list, opts);
  return pool.map(s => ({ s, k: needScore(itemKey(opts.mode, s.id)) + Math.random() * 1.5 }))
    .sort((a, b) => b.k - a.k).slice(0, opts.count).map(x => x.s);
}

/* ── A Mondat-Mester képernyő ────────────────────────────── */

// A képernyő megnyitása (a betöltési hiba után az Újra is ez: újra megpróbálja)
function openSentenceScreen() { _loadFailed = false; showScreen('sentence'); }
function sentenceScreenBack() { openPracticeModules(); }

function setSentenceLevel(l) { if (LEVELS.includes(l)) { setMmOpts({ level: l }); renderSentenceScreen(); } }
function setSentenceMode(m) { if (MODES[m]) { setMmOpts({ mode: m }); renderSentenceScreen(); } }
function setSentenceCount(n) { n = Number(n); if (COUNTS.includes(n)) { setMmOpts({ count: n }); renderSentenceScreen(); } }
function toggleSentenceHelper(key) { if (key === 'romaji' || key === 'hu') { setMmOpts({ [key]: !mmOpts()[key] }); renderSentenceScreen(); } }
function toggleSentenceFocus(dim, val) {
  const d = DIMS[dim];
  if (!d || !(val in d.values)) return;
  const cur = mmOpts()[dim];
  const next = { ...cur, [val]: !cur[val] };
  if (!Object.values(next).some(Boolean)) { showToast(`${d.label}: legalább egy maradjon bekapcsolva.`); return; }
  setMmOpts({ [dim]: next });
  renderSentenceScreen();
}

function progressHtml() {
  const d = appData.japanese.globalStats.sentences;
  if (!d || !Object.keys(d.totals || {}).length) return '';
  const rows = Object.keys(MODES).filter(m => d.totals[m]).map(m => {
    const t = d.totals[m];
    const n = t.c + t.w;
    return `
      <div class="perf-row">
        <span class="perf-name"><span>${MODES[m]}</span><small>${n} mondat</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${Math.round((t.c / n) * 100)}%</span>
      </div>`;
  }).join('');
  return `
    <section class="pf-section" aria-labelledby="mm-prog">
      <h2 class="pf-title" id="mm-prog">Haladás</h2>
      <p class="pf-text">${masteredIds().size} mondat begyakorolt (${MASTER_STREAK} egymás után helyes).</p>
      ${rows}
    </section>`;
}

const MODE_NOTES = {
  particles: 'A mondatból hiányoznak a partikulák: a kijelölt helyre válaszd ki a tálcáról a valót (egérrel húzva is). Hibánál helyenként a magyarázat: miért nem jó, mi a helyes, miért itt.',
  puzzle: 'Az összekevert szavakat rakd helyes sorrendbe: koppints rájuk sorban (egérrel húzva is átrendezheted). Az ige a mondat végén áll, a szó és a partikulája együtt marad.'
};

function renderSentenceScreen() {
  const body = $('mm-body');
  if (!body) return;
  const sub = $('mm-sub');
  if (!isJa()) {
    if (sub) sub.innerHTML = '';
    body.innerHTML = '<p class="lt-note">A Mondat-Mester a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  if (!_sentences) {
    if (sub) sub.innerHTML = `<span><b>${SENTENCE_COUNT}</b> mondat</span>`;
    // hibánál nincs magától újabb kérés (offline ne ismételje): az Újra vagy a képernyő újranyitása próbálja újra
    if (_loadFailed) {
      body.innerHTML = '<p class="lt-note">A mondatok most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p><button type="button" class="btn-quiet mm-retry" onclick="openSentenceScreen()">Újra</button>';
      return;
    }
    body.innerHTML = '<p class="lt-note mm-loading">Mondatok betöltése</p>';
    if (!_loading) {
      const again = () => { if (document.body?.dataset.screen === 'sentence') renderSentenceScreen(); };
      loadSentences().then(again, again);
    }
    return;
  }
  const o = mmOpts();
  const pool = filterSentences(_sentences, o);
  const n = Math.min(o.count, pool.length);
  if (sub) sub.innerHTML = `<span><b>${pool.length}</b> megfelelő mondat</span><span><b>${SENTENCE_COUNT}</b> összesen</span>`;
  const seg = (label, entries, cur, fn) => `<div class="segmented" role="radiogroup" aria-label="${label}">${entries.map(([k, name]) => `<button role="radio" class="${cur === k ? 'active' : ''}" aria-checked="${cur === k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  // a fókusz chipjein a szint és a mód mondatai közül az adott értékűek száma
  const base = filterSentences(_sentences, { ...o, ...allDims() });
  const focus = Object.entries(DIMS).map(([dim, d]) => `
      <p class="cj-sublabel">${d.label}</p>
      <div class="chip-grid mm-chips">${Object.entries(d.values).map(([val, name]) => {
        const on = !!o[dim][val];
        const cnt = base.filter(s => DIM_KEYS[dim](s) === val).length;
        return `<button type="button" class="chip${on ? ' is-selected' : ''}" aria-pressed="${on}" onclick="toggleSentenceFocus('${dim}', '${val}')">${name} <span class="chip-count">${cnt}</span></button>`;
      }).join('')}</div>`).join('');
  const helper = (key, name) => `<button type="button" class="chip${o[key] ? ' is-selected' : ''}" aria-pressed="${o[key]}" onclick="toggleSentenceHelper('${key}')">${name}</button>`;
  body.innerHTML = `${roundResumeHtml('sentence')}
    <section class="pf-section" aria-labelledby="mm-level">
      <h2 class="pf-title" id="mm-level">Szint</h2>
      ${seg('JLPT szint', LEVELS.map(l => [l, l]), o.level, 'setSentenceLevel')}
      <p class="pf-text cj-note">${LEVEL_NAMES[o.level]}: ${SENTENCE_LEVELS[o.level] || 0} mondat.</p>
    </section>
    <section class="pf-section" aria-labelledby="mm-mode">
      <h2 class="pf-title" id="mm-mode">Mód</h2>
      ${seg('Mód', Object.entries(MODES), o.mode, 'setSentenceMode')}
      <p class="pf-text cj-note">${MODE_NOTES[o.mode]}</p>
    </section>
    <section class="pf-section" aria-labelledby="mm-focus">
      <h2 class="pf-title" id="mm-focus">Fókusz</h2>
      <p class="pf-text cj-note">Több is választható; soronként legalább egy marad.</p>
      ${focus}
    </section>
    <section class="pf-section" aria-labelledby="mm-help">
      <h2 class="pf-title" id="mm-help">Segítség</h2>
      <p class="pf-text cj-note">A mondat szavai alatt az átírás és a jelentés.</p>
      <div class="chip-grid mm-chips">${helper('romaji', 'Romaji')}${helper('hu', 'Magyar szójelentés')}</div>
    </section>
    <section class="pf-section" aria-labelledby="mm-count">
      <h2 class="pf-title" id="mm-count">Kör hossza</h2>
      ${seg('Mondatok száma egy körben', COUNTS.map(c => [String(c), String(c)]), String(o.count), 'setSentenceCount')}
      <p class="pf-text cj-note">Ennyi mondat egy körben (legfeljebb a megfelelő mondatok száma).</p>
    </section>
    ${progressHtml()}
    <div class="kana-start">
      <button class="cta-learn cta-compact" onclick="startSentenceRound()" ${n ? '' : 'disabled'}>
        <span class="cta-main">${n ? `Kör indítása · ${n} mondat` : 'Nincs megfelelő mondat'}</span>
      </button>
    </div>`;
}

// A Modulok nézet kártyája (japán módban mindig)
function sentenceEntryHtml() {
  if (!isJa()) return '';
  const mastered = appData.japanese.globalStats.sentences ? masteredIds().size : 0;
  return moduleCardHtml({
    cls: 'sentence-entry-btn', onclick: 'openSentenceScreen()', icon: '句', tone: 'teal', phase: 'Mondatépítés', title: 'Mondat-Mester',
    desc: 'Partikulák és szórend: kitöltés vagy sorba rendezés.',
    meta: mastered ? `${mastered} mondat begyakorolva · ${SENTENCE_COUNT} mondat` : `JLPT N5–N3 · ${SENTENCE_COUNT} mondat`
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let R = null;

function startSentenceRound(over = null) {
  if (!isJa() || !_sentences) return false;
  const o = over ? { ...mmOpts(), ...over } : mmOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  if (o.step) Object.assign(o, allDims()); // a lépés köre a mondat fajtájára, idejére és stílusára nem szűr (mint a NihonCore-ban)
  const items = buildRound(o);
  if (!items.length) { showToast('Nincs megfelelő mondat.'); return false; }
  return run(items, o.mode);
}

function run(items, mode) {
  const o = mmOpts();
  closeRound('sentence'); // V13.171: új kör indul, a le nem zárt kör a körök közé kerül
  R = { items, mode, idx: 0, answers: [], mastered: [], saved: false, cur: null, romaji: o.romaji, hu: o.hu };
  showScreen('sentencequiz');
  $('screen-sentence-quiz')?.classList.remove('is-end');
  renderQuestion();
  return true;
}

const kindLine = (s, withReg) => [s.level, metaLabel(sentenceFunction(s)), metaLabel(s.metadata.tense), withReg ? metaLabel(s.metadata.register) : ''].filter(Boolean).join(' · ');

function tokenHtml(t) {
  return `<span class="mm-tok is-${t.type}"><span class="mm-jp" lang="ja">${escHtml(t.jp)}</span>${R.romaji ? `<small class="mm-ro">${escHtml(t.romaji)}</small>` : ''}${R.hu && t.hu ? `<small class="mm-hu">${escHtml(t.hu)}</small>` : ''}</span>`;
}

function renderQuestion() {
  const s = R.items[R.idx];
  const total = R.items.length;
  const fill = $('mmq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / total})`;
  const count = $('mmq-count');
  if (count) count.textContent = `${R.idx + 1} / ${total}`;
  const puzzle = R.mode === 'puzzle';
  if (puzzle) {
    let tray = shuffle(s.tokens.map((_, i) => i));
    if (tray.length > 1 && tray.every((x, i) => x === i)) tray = [...tray.slice(1), tray[0]];
    R.cur = { s, tray, answer: [], done: false, t0: now() };
  } else {
    const slots = slotIndices(s);
    R.cur = { s, slots, fill: {}, active: slots[0], done: false, t0: now() };
  }
  const main = puzzle
    ? `<p class="cj-build-label mm-area-label">A mondat</p>
      <div class="mm-answer" id="mmq-answer" role="group" aria-label="A válaszod"></div>`
    : `<div class="mm-sentence" id="mmq-sentence" role="group" aria-label="A mondat"></div>`;
  $('mmq-body').innerHTML = `
    <div class="kq-card cq-card mm-card">
      <p class="kq-kind">${escHtml(kindLine(s, puzzle))}</p>
      <p class="mm-tr">${escHtml(s.translation)}</p>
      ${main}
      <div class="kq-feedback cq-feedback mm-feedback" id="mmq-feedback" aria-live="polite"></div>
    </div>
    <div class="mm-tray-head">
      <p class="cj-build-label">${puzzle ? 'Szavak <span>koppints rájuk sorban</span>' : 'Partikulák <span>a kijelölt helyre</span>'}</p>
      <button type="button" class="kq-dunno" id="mmq-dunno" onclick="sentenceDontKnow()">Nem tudom</button>
    </div>
    ${puzzle
      ? '<div class="mm-pool" id="mmq-pool" role="group" aria-label="Szavak"></div>'
      : `<div class="mm-tray" id="mmq-tray" role="group" aria-label="Partikulák">${PARTICLES.map(p => `
      <button type="button" class="cj-piece mm-particle" draggable="true" data-p="${p.id}" title="${escHtml(p.hint)}" aria-label="${escHtml(`${p.jp} ${p.romaji}: ${p.short}`)}" onclick="sentencePick('${p.id}')"><span lang="ja">${escHtml(p.jp)}</span><small>${escHtml(p.romaji)}</small></button>`).join('')}
    </div>`}
    <div class="next-bar" id="mmq-checkbar"><button class="next-btn" id="mmq-check" onclick="sentenceCheck()" disabled>Ellenőrzés</button></div>
    <div class="next-bar" id="mmq-next" hidden><button class="next-btn" onclick="sentenceNext()">${R.idx + 1 >= total ? 'Eredmények' : 'Tovább'} ${ARROW}</button></div>`;
  if (puzzle) renderPuzzle(); else renderSlots();
  bindDrag();
}

/* Partikula-kitöltő */

function renderSlots() {
  const c = R.cur;
  const box = $('mmq-sentence');
  if (!box) return;
  box.innerHTML = c.s.tokens.map((t, i) => {
    if (t.type !== 'particle') return tokenHtml(t);
    const n = c.slots.indexOf(i) + 1;
    const p = c.fill[i] ? particleById(c.fill[i]) : null;
    const state = c.done ? (c.fill[i] === t.romaji ? ' is-correct' : ' is-wrong') : i === c.active ? ' is-active' : '';
    const label = `${n}. partikula helye, ${p ? `benne ${p.jp}` : 'üres'}`;
    return `<button type="button" class="mm-slot${p ? ' is-filled' : ''}${state}" data-slot="${i}" aria-label="${escHtml(label)}" aria-pressed="${i === c.active && !c.done}" onclick="sentenceSlot(${i})"${c.done ? ' disabled' : ''}>
      <span lang="ja">${p ? escHtml(p.jp) : '？'}</span>${p && R.romaji ? `<small>${escHtml(p.romaji)}</small>` : ''}</button>`;
  }).join('');
  const check = $('mmq-check');
  if (check) check.disabled = c.done || c.slots.some(i => !c.fill[i]);
}

const nextEmpty = (c, from) => {
  const order = [...c.slots.filter(i => i > from), ...c.slots.filter(i => i <= from)];
  return order.find(i => !c.fill[i]) ?? null;
};

function placeParticle(slotIdx, pid) {
  const c = R?.cur;
  if (!c || c.done || R.mode !== 'particles' || !c.slots.includes(slotIdx) || !particleById(pid)) return;
  c.fill[slotIdx] = pid;
  c.active = nextEmpty(c, slotIdx);
  renderSlots();
}
// A tálca: a kijelölt helyre (ha nincs kijelölt, az első üresre)
function sentencePick(pid) {
  const c = R?.cur;
  if (!c || c.done || R.mode !== 'particles') return;
  const target = c.active ?? nextEmpty(c, -1);
  if (target == null) { showToast('Minden hely kitöltve: koppints egy helyre a cseréhez.'); return; }
  placeParticle(target, pid);
}
// Egy hely: kijelöli; a kitöltött hely kiürül és kijelölt lesz
function sentenceSlot(i) {
  const c = R?.cur;
  i = Number(i);
  if (!c || c.done || R.mode !== 'particles' || !c.slots.includes(i)) return;
  if (c.fill[i]) delete c.fill[i];
  c.active = i;
  renderSlots();
}

/* Mondat-puzzle */

function pieceHtml(i, area) {
  const t = R.cur.s.tokens[i];
  return `<button type="button" class="cj-piece mm-piece is-${t.type}" draggable="${R.cur.done ? 'false' : 'true'}" data-i="${i}" data-area="${area}" onclick="sentenceMove(${i})"${R.cur.done ? ' disabled' : ''}>
    <span lang="ja">${escHtml(t.jp)}</span>${R.romaji ? `<small>${escHtml(t.romaji)}</small>` : ''}${R.hu && t.hu ? `<small class="mm-hu">${escHtml(t.hu)}</small>` : ''}</button>`;
}
function renderPuzzle() {
  const c = R.cur;
  const ans = $('mmq-answer');
  const pool = $('mmq-pool');
  if (ans) ans.innerHTML = c.answer.length ? c.answer.map(i => pieceHtml(i, 'answer')).join('') : '<span class="mm-empty">Koppints a szavakra a helyes sorrendben.</span>';
  if (pool) pool.innerHTML = c.tray.map(i => pieceHtml(i, 'tray')).join('');
  const check = $('mmq-check');
  if (check) check.disabled = c.done || c.answer.length !== c.s.tokens.length;
}
// Koppintás: a tálcáról a válasz végére, a válaszból vissza a tálcára
function sentenceMove(i) {
  const c = R?.cur;
  i = Number(i);
  if (!c || c.done || R.mode !== 'puzzle' || !(i >= 0 && i < c.s.tokens.length)) return;
  if (c.tray.includes(i)) { c.tray = c.tray.filter(x => x !== i); c.answer.push(i); } else if (c.answer.includes(i)) { c.answer = c.answer.filter(x => x !== i); c.tray.push(i); }
  renderPuzzle();
}
// Húzás (egérrel): a válaszba a megadott helyre, vagy vissza a tálcára
function sentenceDrop(i, area, at = null) {
  const c = R?.cur;
  i = Number(i);
  if (!c || c.done || R.mode !== 'puzzle' || !(i >= 0 && i < c.s.tokens.length)) return;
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
  renderPuzzle();
}

// Egérrel húzás (a NihonCore-ban is): partikula a helyre, szó a válaszba (a beszúrás helye a mutató szerint) vagy vissza
function insertIndex(container, x, y) {
  const pieces = [...container.querySelectorAll('.mm-piece')];
  for (let k = 0; k < pieces.length; k++) {
    const r = pieces[k].getBoundingClientRect();
    if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) return k;
  }
  return pieces.length;
}
function bindDrag() {
  const body = $('mmq-body');
  if (!body || body.dataset.dnd) return;
  body.dataset.dnd = '1';
  body.addEventListener('dragstart', e => {
    const el = e.target.closest?.('[draggable="true"]');
    if (!el || !R?.cur || R.cur.done) return;
    e.dataTransfer.setData('text/plain', el.dataset.p ? `p:${el.dataset.p}` : `t:${el.dataset.i}`);
    e.dataTransfer.effectAllowed = 'move';
  });
  body.addEventListener('dragover', e => {
    if (e.target.closest?.('.mm-slot, .mm-answer, .mm-pool')) e.preventDefault();
  });
  body.addEventListener('drop', e => {
    const data = e.dataTransfer?.getData('text/plain') || '';
    const slot = e.target.closest?.('.mm-slot');
    if (slot && data.startsWith('p:')) { e.preventDefault(); placeParticle(Number(slot.dataset.slot), data.slice(2)); return; }
    if (!data.startsWith('t:')) return;
    const ans = e.target.closest?.('.mm-answer');
    const pool = e.target.closest?.('.mm-pool');
    if (ans) { e.preventDefault(); sentenceDrop(data.slice(2), 'answer', insertIndex(ans, e.clientX, e.clientY)); } else if (pool) { e.preventDefault(); sentenceDrop(data.slice(2), 'tray'); }
  });
}

/* Ellenőrzés és visszajelzés */

function fullSentenceHtml(s, order = null) {
  const toks = (order || s.tokens.map((_, i) => i)).map(i => s.tokens[i]);
  return `
    <div class="mm-full">
      <p class="mm-full-jp" lang="ja">${toks.map(t => (t.type === 'particle' ? `<mark>${escHtml(t.jp)}</mark>` : `<span>${escHtml(t.jp)}</span>`)).join('')}</p>
      <p class="mm-full-ro">${toks.map(t => (t.type === 'particle' ? `<b>${escHtml(t.romaji)}</b>` : escHtml(t.romaji))).join(' ')}</p>
    </div>`;
}

function slotErrorHtml(s, a, n) {
  const row = (label, html) => `<div><dt>${label}</dt><dd>${html}</dd></div>`;
  return `
    <div class="mm-err">
      <p class="mm-err-head"><b>${n}. partikula:</b> ${a.placed ? `te <span class="mm-bad" lang="ja">${escHtml(a.placed.jp)}</span>, ` : ''}helyesen <span class="mm-good" lang="ja">${escHtml(a.expected.jp)}</span></p>
      <dl class="mm-why">
        ${a.placed ? row('Miért nem jó?', `A <b lang="ja">${escHtml(a.placed.jp)}</b> (${escHtml(a.placed.romaji)}) ${escHtml(a.placed.explain)}; itt nem ez kell.`) : ''}
        ${row('Mi a helyes?', `<b lang="ja">${escHtml(a.expected.jp)}</b> (${escHtml(a.expected.romaji)}): ${escHtml(a.expected.explain)}.`)}
        ${row('Miért itt?', marked(a.context))}
        ${a.rule ? row('Plusz', marked(a.rule)) : ''}
      </dl>
    </div>`;
}

function finishAnswer(ok, html) {
  const c = R.cur;
  c.done = true;
  const res = recordSentenceAnswer(R.mode, c.s.id, ok);
  if (res.justMastered) R.mastered.push(c.s);
  R.answers.push({ s: c.s, ok, ms: now() - c.t0 });
  storeRound('sentence'); // V13.172: a kör állása válaszonként
  const fb = $('mmq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'}</span>
        <button type="button" class="kq-speak" onclick="speakSentence()" aria-label="Felolvasás">${SPEAKER}</button>
      </div>
      ${html}`;
  }
  $('mmq-dunno')?.setAttribute('disabled', '');
  document.querySelectorAll('#mmq-tray .mm-particle').forEach(b => { b.disabled = true; b.draggable = false; });
  const checkbar = $('mmq-checkbar');
  if (checkbar) checkbar.hidden = true;
  const next = $('mmq-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

function checkParticleAnswer(dunno = false) {
  const c = R.cur;
  const s = c.s;
  const fill = dunno ? {} : c.fill;
  if (dunno) c.fill = {};
  const { ok, perSlot } = checkParticles(s, fill);
  const errors = perSlot.filter(x => !x.ok).map(x => slotErrorHtml(s, analyseSlot(s, x.slotIdx, x.fillId), c.slots.indexOf(x.slotIdx) + 1)).join('');
  c.done = true;
  renderSlots();
  finishAnswer(ok, `${fullSentenceHtml(s)}${errors}`);
}

function checkPuzzleAnswer(dunno = false) {
  const c = R.cur;
  const s = c.s;
  const res = dunno ? { valid: false } : validatePuzzle(c.answer, s);
  c.done = true;
  renderPuzzle();
  // jó sorrendnél minden szó zöld; hibásnál a mondat eredeti sorrendjéhez mérve: a helyén álló zöld, a többi piros
  document.querySelectorAll('#mmq-answer .mm-piece').forEach((b, k) => {
    const here = s.tokens[c.answer[k]];
    b.classList.add(res.valid || (here && here.jp === s.tokens[k]?.jp) ? 'is-correct' : 'is-wrong');
  });
  const html = res.valid
    ? `${fullSentenceHtml(s, c.answer)}${c.answer.some((x, i) => s.tokens[x].jp !== s.tokens[i].jp) ? `<p class="gq-fb-watch">Az eredeti sorrend: <span lang="ja">${escHtml(sentenceJp(s))}</span>. A „szó + partikula” párok sorrendje itt szabad.</p>` : ''}`
    : `${fullSentenceHtml(s)}${res.errorType ? `
      <p class="cj-diag"><b>${escHtml(PUZZLE_TITLES[res.errorType] || 'Hibás sorrend')}.</b> ${marked(res.message)}</p>
      ${res.hint ? `<p class="gq-fb-watch">${marked(res.hint)}</p>` : ''}` : ''}`;
  finishAnswer(!!res.valid, html);
}

function sentenceCheck() {
  const c = R?.cur;
  if (!c || c.done) return;
  if (R.mode === 'puzzle') {
    if (c.answer.length !== c.s.tokens.length) { showToast('Még nincs minden szó a mondatban.'); return; }
    checkPuzzleAnswer();
  } else {
    if (c.slots.some(i => !c.fill[i])) { showToast('Még van üres hely.'); return; }
    checkParticleAnswer();
  }
}
function sentenceDontKnow() {
  const c = R?.cur;
  if (!c || c.done) return;
  if (R.mode === 'puzzle') checkPuzzleAnswer(true); else checkParticleAnswer(true);
}
function speakSentence() {
  const s = R?.cur?.s;
  if (s) speakWord(sentenceJp(s), false);
}

function sentenceNext() {
  if (!R || !R.cur?.done) return;
  R.idx++;
  if (R.idx >= R.items.length) { finish(); return; }
  renderQuestion();
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a le nem zárt kör ugyanilyen sora a mentett állásában)
const roundEntry = () => ({ date: todayKey(), mode: R.mode, total: R.answers.length, correct: R.answers.filter(a => a.ok).length, ms: Math.round(R.answers.reduce((x, a) => x + a.ms, 0)) });
function pushRound(entry) {
  const d = mmData();
  d.rounds = [...(d.rounds || []), entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!R || R.saved || !R.answers.length) return;
  R.saved = true;
  pushRound(roundEntry());
}

function finish() {
  saveRound();
  clearRound('sentence'); // V13.171: a kör véget ért
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const p = total ? correct / total : 0;
  const ms = R.answers.reduce((x, a) => x + a.ms, 0);
  const misses = R.answers.filter(a => !a.ok).map(a => a.s);
  R.misses = misses;
  const fill = $('mmq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-sentence-quiz')?.classList.add('is-end');
  const row = s => `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(sentenceJp(s))}</span><span class="re-err-kind">${escHtml(kindLine(s, false))}</span></span><span class="re-err-meaning">${escHtml(s.translation)}</span></li>`;
  const path = pathRoundEnd('sentence', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="sentenceRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} mondat</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startSentenceRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="sentenceQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startSentenceRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="sentenceQuizDone()">Vissza</button>`;
  $('mmq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Mondat-Mester · ${MODES[R.mode]} · ${total} mondat</p>
      </header>
      ${path.html}
      <section class="goal re-score${p === 1 ? ' is-done' : ''}" aria-label="Pontosság">
        <div class="goal-head"><span class="goal-label">Pontosság</span><span class="goal-count"><strong>${Math.round(p * 100)}%</strong> helyes</span></div>
        <div class="goal-bar" style="--p:${p}"><div class="goal-bar-fill"></div></div>
      </section>
      <dl class="kpi-strip re-kpis">
        <div class="kpi"><dt class="kpi-label">Helyes</dt><dd class="kpi-value">${correct}</dd></div>
        <div class="kpi"><dt class="kpi-label">Hibás</dt><dd class="kpi-value">${wrong}</dd></div>
        <div class="kpi"><dt class="kpi-label">Idő</dt><dd class="kpi-value">${fmtSecs(ms)}</dd></div>
      </dl>
      ${R.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Begyakorolt ebben a körben · ${R.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${R.mastered.map(row).join('')}</ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(row).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  R.cur = null;
}

function sentenceRetryWrong() {
  if (!R?.misses?.length) return;
  run(shuffle(R.misses), R.mode);
}
function sentenceQuizDone() { R = null; showScreen(pathActive('sentence') ? 'path' : 'sentence'); }
function quitSentenceQuiz() {
  if (R && !$('screen-sentence-quiz')?.classList.contains('is-end')) leaveRound('sentence'); // V13.172: a kör állása az eszközre, a modul képernyőjéről folytatható
  sentenceQuizDone();
}

const sentenceQuizState = () => R;

/* ── V13.171, V13.172: a félbehagyott kör (core/round-runs.js) ── */
// A mentés a mondatok azonosítóját sorrendben, a módot, a segítőket (romaji, magyar) és a válaszokat őrzi. A folytatás
// előtt a mondatok betöltődnek; ha egy mondat már nincs meg, a kör nem folytatható. A megválaszolatlan mondat elölről
// indul (a puzzle elemei újra keverve, a félig kitöltött partikulák nélkül).
const isEnded = () => !!$('screen-sentence-quiz')?.classList.contains('is-end');

function sentenceSnapshot() {
  if (!R || R.saved || !R.answers.length || isEnded()) return null;
  const next = R.cur?.done ? R.idx + 1 : R.idx; // a megválaszolt (a Továbbra váró) mondat után
  return {
    entry: roundEntry(),
    where: { done: next, total: R.items.length },
    title: MODES[R.mode] || '',
    resume: {
      mode: R.mode, romaji: !!R.romaji, hu: !!R.hu, idx: next,
      ids: R.items.map(x => x.id),
      answers: R.answers.map(a => ({ ok: !!a.ok, ms: Math.round(a.ms || 0) })),
      mastered: R.mastered.map(x => x.id)
    }
  };
}

function resumeSentenceRound(d) {
  if (!isJa() || !_sentences || !d || !MODES[d.mode] || !Array.isArray(d.ids) || !d.ids.length || d.ids.length > 60 || !Array.isArray(d.answers)) return false;
  if (!Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.ids.length || d.answers.length !== d.idx) return false;
  const byId = new Map(_sentences.map(x => [x.id, x]));
  const items = d.ids.map(id => byId.get(id));
  if (!items.every(x => x && Array.isArray(x.tokens) && x.tokens.length)) return false;
  if (d.mode === 'particle' && !items.every(x => slotIndices(x).length)) return false;
  if (!d.answers.every(a => a && Number.isFinite(Number(a.ms)) && Number(a.ms) >= 0)) return false;
  const ids = new Set(d.ids.slice(0, d.idx));
  R = {
    items, mode: d.mode, idx: d.idx, saved: false, cur: null, romaji: d.romaji === true, hu: d.hu === true,
    answers: d.answers.map((a, n) => ({ s: items[n], ok: !!a.ok, ms: Number(a.ms) })),
    mastered: [...new Set((Array.isArray(d.mastered) ? d.mastered : []).filter(id => ids.has(id)))].map(id => byId.get(id))
  };
  showScreen('sentencequiz');
  $('screen-sentence-quiz')?.classList.remove('is-end');
  if (R.idx >= R.items.length) finish(); else renderQuestion();
  return true;
}

registerRoundModule('sentence', {
  screen: 'sentencequiz', place: 'a Mondat-Mester oldalán', snapshot: sentenceSnapshot, commit: pushRound, resume: resumeSentenceRound,
  load: () => loadSentences(),
  current: () => R?.cur,
  render: () => { if (document.body?.dataset.screen === 'sentence') renderSentenceScreen(); }
});

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'sentencequiz' || !R || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitSentenceQuiz(); return; }
    const c = R.cur;
    if (!c || e.key !== 'Enter' || e.target?.closest?.('button')) return;
    e.preventDefault();
    if (c.done) sentenceNext(); else sentenceCheck();
  });
}

export {
  buildRound as buildSentenceRound, loadSentences, loadedSentences, openSentenceScreen, quitSentenceQuiz, recordSentenceAnswer, renderSentenceScreen,
  run as runSentenceItems, sentenceCheck, sentenceDontKnow, sentenceDrop, sentenceEntryHtml, sentenceMove, sentenceNext, sentencePick, sentenceQuizDone,
  sentenceQuizState, sentenceRetryWrong, sentenceScreenBack, sentenceSlot, setSentenceCount, setSentenceLevel, setSentenceMode, speakSentence,
  startSentenceRound, toggleSentenceFocus, toggleSentenceHelper
};
