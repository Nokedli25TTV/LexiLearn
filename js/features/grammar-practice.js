// LexiLearn – features/grammar-practice.js (V13.141, V13.172)
// Nyelvtan gyakorlás japán módban. A szerkezetek saját példamondataiból dolgozik (grammar-match.js keresi
// meg bennük a mintát). Két kérdésfajta:
//  - Jelentés: a mondatban kiemelt szerkezet mit jelent (négy magyar név közül);
//  - Kiegészítés: a mondatban üres hely, alatta a magyar fordítás; melyik szerkezet illik a helyére.
// Egy kör a Nyelvtan képernyőről indul (az elolvasott vagy az összes egységből, okos sorrendben, 10 kérdés),
// vagy az olvasó utolsó lépéséről egy leckére / témakörre. A kör teljes képernyős (fejléc és menü nélkül),
// a végén összesítés és a hibásak újra. Egy szerkezet 3 egymás utáni helyes válasz után begyakorolt.
// A válaszok a japán mód napi naplójába kerülnek, és a nap tanult napnak számít (a felhasználó döntése);
// a haladás a japán globalStats.grammarPractice-ben szinkronizál, a szavak adatait nem érinti.
// V13.172: a félbehagyott kör folytatható (core/round-runs.js 'grammar'; a sáv a Nyelvtan Gyakorlás paneljén).
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, leaveRound, registerRoundModule, roundResumeHtml, storeRound } from '../core/round-runs.js';
import { currentMode, state } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { N3_PREFIX, closeGrammar, completeGrammarUnit, grammarKey, grammarLessons, grammarN3Topics, grammarOf, grammarReadOn, grammarTextHtml, grammarUnitLabel, openGrammar, patternHtml } from './grammar.js';
import { findPattern, patternForms, readingText, sentenceHtml } from './grammar-match.js';

const MASTER_STREAK = 3;
const ROUND_SIZE = 10;
const HISTORY = 12;
const ROUNDS_KEPT = 40;
const AUTO_NEXT_MS = 1400;
const TYPES = { meaning: 'Jelentés', fill: 'Kiegészítés', mixed: 'Vegyes' };
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

const isN3 = key => typeof key === 'string' && key.startsWith(N3_PREFIX);
const normKey = grammarKey; // N3: 'n3:…'; leckék: 6, 'l0', 'k1' (V13.148)
const pointId = (key, p) => `${key}|${p.pattern}`;
const unitName = key => {
  const g = grammarOf(key);
  if (!g) return '';
  return isN3(key) ? `N3 · ${g.title}` : `${grammarUnitLabel(key)} · ${g.title}`;
};
// V13.147: a kérdés címkéje. Kiegészítésnél a rossz válaszok más egységekből jönnek, ezért ott az egység neve
// elárulná a helyeset: válasz előtt csak a gyűjtemény látszik, a válasz után az egység.
const kindLabel = (it, answered = false) => (it.type === 'fill' && !answered ? `${isN3(it.key) ? 'N3' : 'Leckék'} · Kiegészítés` : unitName(it.key));
const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/* ── Gyakorolható szerkezetek ────────────────────────────── */

// Egységenként a szerkezetek, amelyeknek legalább egy példájában megvan a minta (gyorsítótárazva)
const _cache = new Map();
function practicable(key) {
  key = normKey(key);
  if (_cache.has(key)) return _cache.get(key);
  const g = grammarOf(key);
  // az előkészítő lecke (írás, kiejtés) nem gyakorolható így
  const list = (g?.own ? [] : g?.points || []).map((p, i) => {
    const forms = patternForms(p.pattern);
    const hits = (p.ex || []).map(([ja], exIdx) => ({ exIdx, hit: findPattern(ja, forms) })).filter(h => h.hit);
    return { key, i, p, id: pointId(key, p), hits };
  }).filter(x => x.hits.length);
  _cache.set(key, list);
  return list;
}
const collectionKeys = coll => (coll === 'n3' ? grammarN3Topics() : grammarLessons());
const practicableCount = key => practicable(key).length;

/* ── Haladás (japán globalStats.grammarPractice) ─────────── */

function gpData() {
  const gs = state.globalStats;
  if (!gs.grammarPractice) gs.grammarPractice = { items: {}, rounds: [] };
  return gs.grammarPractice;
}
const pointStats = id => (currentMode === 'japanese' && state.globalStats.grammarPractice?.items?.[id]) || null;
function levelOf(id) {
  const s = pointStats(id);
  if (!s || !(s.c + s.w)) return 'new';
  if (s.s >= MASTER_STREAK) return 'mastered';
  if (s.s === 2) return 'good';
  if (s.s === 1) return 'confirm';
  return 'bad';
}
const masteredIn = key => practicable(key).filter(x => levelOf(x.id) === 'mastered').length;

function recordGrammarAnswer(id, ok) {
  const d = gpData();
  const prev = d.items[id] || { s: 0, c: 0, w: 0, h: '' };
  d.items[id] = {
    s: ok ? (prev.s || 0) + 1 : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1),
    t: todayKey(), h: `${prev.h || ''}${ok ? 1 : 0}`.slice(-HISTORY)
  };
  // a japán mód napi naplója (pontosság, fókuszált idő) és a konzisztencia
  if (!state.globalStats.studyDays) state.globalStats.studyDays = {};
  state.globalStats.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // ez menti is a statisztikát
  return { justMastered: ok && d.items[id].s === MASTER_STREAK };
}

/* ── Beállítások (japán practiceOptions.grammar) ─────────── */

function gpOpts() {
  const o = { type: 'mixed', scope: 'read', ...(state.practiceOptions?.grammar || {}) };
  if (!TYPES[o.type]) o.type = 'mixed';
  if (o.scope !== 'read' && o.scope !== 'all') o.scope = 'read';
  return o;
}
function setGpOpts(patch) {
  state.practiceOptions = { ...(state.practiceOptions || {}), grammar: { ...gpOpts(), ...patch } };
  saveSettings();
}

/* ── A kérdések ──────────────────────────────────────────── */

const DAY = 86400000;
function needScore(id) {
  const lvl = levelOf(id);
  if (lvl === 'bad') return 5;
  if (lvl === 'confirm') return 4;
  if (lvl === 'new') return 3;
  if (lvl === 'good') return 2;
  const t = pointStats(id)?.t;
  const days = t ? Math.max(0, (Date.now() - new Date(`${t}T12:00:00`).getTime()) / DAY) : 30;
  return Math.min(1.8, 0.4 + days * 0.1);
}
function shuffle(a) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// A kör egységei a Nyelvtan képernyő fülén: az elolvasottak vagy mind
function scopeKeys(coll, scope) {
  const keys = collectionKeys(coll);
  return scope === 'read' ? keys.filter(k => grammarReadOn(k)) : keys;
}

// Rossz válaszok. Jelentésnél: más szerkezetek nevei (előbb ugyanabból az egységből, ott a legközelebbiek);
// kiegészítésnél: más egységek mintái (a közeli rokonok, pl. から / からこそ, kimaradnak)
function optionsFor(item, type) {
  const coll = isN3(item.key) ? 'n3' : 'dekiru';
  const all = collectionKeys(coll).flatMap(k => (grammarOf(k)?.points || []).map((p, i) => ({ key: k, i, p })));
  const others = all.filter(x => !(x.key === item.key && x.i === item.i));
  let picks;
  if (type === 'meaning') {
    const seen = new Set([item.p.name]);
    const same = shuffle(others.filter(x => x.key === item.key));
    const rest = shuffle(others.filter(x => x.key !== item.key));
    picks = [...same, ...rest].filter(x => !seen.has(x.p.name) && seen.add(x.p.name)).slice(0, 3);
  } else {
    const blank = item.hit.text.replace(/\s+/g, '');
    const myForms = patternForms(item.p.pattern);
    const clash = x => {
      const f = patternForms(x.p.pattern);
      return f.some(a => blank.includes(a) || a.includes(blank) || myForms.some(b => a.includes(b) || b.includes(a)));
    };
    const seen = new Set([item.p.pattern]);
    picks = shuffle(others.filter(x => x.key !== item.key)).filter(x => !seen.has(x.p.pattern) && !clash(x) && seen.add(x.p.pattern)).slice(0, 3);
  }
  const opts = [{ key: item.key, i: item.i, p: item.p, ok: true }, ...picks.map(x => ({ ...x, ok: false }))];
  return shuffle(opts);
}

function buildRound(entries, typeSetting, count) {
  return entries.slice(0, count).map(x => {
    const h = x.hits[Math.floor(Math.random() * x.hits.length)];
    const type = typeSetting === 'mixed' ? (Math.random() < 0.5 ? 'meaning' : 'fill') : typeSetting;
    const item = { key: x.key, i: x.i, p: x.p, id: x.id, exIdx: h.exIdx, hit: h.hit, type };
    item.options = optionsFor(item, type);
    return item;
  });
}

/* ── Indítás ─────────────────────────────────────────────── */

let G = null;
let _timer = null;

function startGrammarPractice() {
  if (currentMode !== 'japanese') return false;
  const o = gpOpts();
  const coll = state.practiceOptions?.grammarTab === 'dekiru' ? 'dekiru' : 'n3';
  const entries = scopeKeys(coll, o.scope).flatMap(practicable);
  if (!entries.length) { showToast(o.scope === 'read' ? 'Előbb olvass el legalább egy egységet, vagy válaszd a Mind lehetőséget.' : 'Nincs gyakorolható szerkezet.'); return false; }
  const ordered = entries.map(x => ({ x, s: needScore(x.id) + Math.random() * 0.9 })).sort((a, b) => b.s - a.s).map(e => e.x);
  return run(buildRound(ordered, o.type, ROUND_SIZE), { title: coll === 'n3' ? 'N3' : 'Leckék', origin: 'grammar' });
}

// Egy lecke / témakör gyakorlása az olvasó végéről: elolvasottnak jelöli, és minden szerkezete egyszer
function practiceGrammarUnit(key) {
  key = normKey(key);
  const entries = practicable(key);
  if (!entries.length || currentMode !== 'japanese') return false;
  const origin = document.body?.dataset.screen === 'grammar' ? 'grammar' : 'dashboard';
  closeGrammar();
  completeGrammarUnit(key);
  return run(buildRound(shuffle(entries), gpOpts().type, entries.length), { title: unitName(key), origin, unit: key });
}

function run(items, meta) {
  clearTimeout(_timer);
  closeRound('grammar'); // V13.171: új kör indul, a le nem zárt kör a körök közé kerül
  G = { items, idx: 0, answers: [], mastered: [], meta, saved: false, cur: null, startedAt: now() };
  showScreen('grammarquiz');
  $('screen-grammar-quiz')?.classList.remove('is-end');
  renderQuestion();
  return true;
}

/* ── Kérdés ──────────────────────────────────────────────── */

function optionHtml(o, type, idx) {
  const label = type === 'meaning'
    ? `<span class="gq-opt-name">${grammarTextHtml(o.p.name)}</span>`
    : `<span class="gq-opt-pattern" lang="ja">${patternHtml(o.p.pattern)}</span>`;
  return `<button type="button" class="gq-opt${type === 'fill' ? ' is-ja' : ''}" data-i="${idx}" onclick="grammarQuizPick(${idx})">${label}</button>`;
}

function renderQuestion() {
  const it = G.items[G.idx];
  const n = G.items.length;
  const fill = $('gq-fill');
  if (fill) fill.style.transform = `scaleX(${G.idx / n})`;
  const count = $('gq-count');
  if (count) count.textContent = `${G.idx + 1} / ${n}`;
  const [ja, hu] = it.p.ex[it.exIdx];
  G.cur = { it, t0: now(), done: false };
  $('gq-body').innerHTML = `
    <div class="kq-card gq-card">
      <p class="kq-kind" id="gq-kind">${escHtml(kindLabel(it))}</p>
      <p class="gq-ask">${it.type === 'meaning' ? 'Mit jelent a kiemelt rész?' : 'Melyik szerkezet illik a helyére?'}</p>
      <p class="gq-ja" id="gq-ja" lang="ja">${sentenceHtml(ja, it.hit, it.type === 'fill' ? 'blank' : 'mark')}</p>
      <p class="gq-hu" id="gq-hu"${it.type === 'fill' ? '' : ' hidden'}>${escHtml(hu)}</p>
      <div class="gq-feedback" id="gq-feedback" aria-live="polite"></div>
    </div>
    <div class="gq-options" role="group" aria-label="Lehetőségek">${it.options.map((o, i) => optionHtml(o, it.type, i)).join('')}</div>
    <div class="next-bar" id="gq-next" hidden><button class="next-btn" onclick="grammarQuizNext()">Tovább ${ARROW}</button></div>`;
}

function grammarQuizPick(i) {
  const c = G?.cur;
  if (!c || c.done) return;
  const it = c.it;
  const o = it.options[Number(i)];
  if (!o) return;
  c.done = true;
  const ok = !!o.ok;
  const ms = now() - c.t0;
  const res = recordGrammarAnswer(it.id, ok);
  if (res.justMastered && !G.mastered.some(m => m.id === it.id)) G.mastered.push(it);
  G.answers.push({ it, ok, ms, given: o });
  storeRound('grammar'); // V13.172: a kör állása válaszonként
  document.querySelectorAll('#gq-body .gq-opt').forEach(b => {
    const x = it.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(x.ok ? 'is-correct' : x === o ? 'is-wrong' : 'is-dim');
  });
  // a mondat a helyes szerkezettel, a fordítás mindkét kérdésfajtánál látszik
  const [ja] = it.p.ex[it.exIdx];
  const jaEl = $('gq-ja');
  if (jaEl) jaEl.innerHTML = sentenceHtml(ja, it.hit, 'reveal');
  const huEl = $('gq-hu');
  if (huEl) huEl.hidden = false;
  const kindEl = $('gq-kind');
  if (kindEl) kindEl.textContent = kindLabel(it, true);
  const fb = $('gq-feedback');
  if (fb) {
    const what = `<span class="gq-fb-pattern" lang="ja">${patternHtml(it.p.pattern)}</span><span class="gq-fb-name">${grammarTextHtml(it.p.name)}</span>`;
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'}</span>
        <button type="button" class="kq-speak" onclick="speakGrammarQuiz()" aria-label="A mondat felolvasása">${SPEAKER}</button>
      </div>
      <div class="gq-fb-what">${what}</div>
      ${!ok && it.p.watch ? `<p class="gq-fb-watch">${grammarTextHtml(it.p.watch)}</p>` : ''}
      ${!ok ? `<button type="button" class="gq-fb-open" onclick="openGrammarFromQuiz()">Megnézem a nyelvtanban</button>` : ''}`;
  }
  if (ok) {
    _timer = setTimeout(grammarQuizNext, AUTO_NEXT_MS);
  } else {
    const next = $('gq-next');
    if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
  }
}

function speakGrammarQuiz() {
  const it = G?.cur?.it;
  if (it) speakWord(readingText(it.p.ex[it.exIdx][0]).replace(/[→・]/g, '、'), false);
}
function openGrammarFromQuiz() {
  const it = G?.cur?.it;
  if (it) { clearTimeout(_timer); openGrammar(it.key, it.i); }
}

function grammarQuizNext() {
  clearTimeout(_timer);
  if (!G || !G.cur?.done) return;
  G.idx++;
  if (G.idx >= G.items.length) { finish(); return; }
  renderQuestion();
}

/* ── Vége ────────────────────────────────────────────────── */

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a le nem zárt kör ugyanilyen sora a mentett állásában)
function roundEntry() {
  const correct = G.answers.filter(a => a.ok).length;
  return { date: todayKey(), total: G.answers.length, correct, ms: Math.round(G.answers.reduce((s, a) => s + a.ms, 0)), unit: G.meta.unit ?? null };
}
function pushRound(entry) {
  const d = gpData();
  d.rounds = [...(d.rounds || []), entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!G || G.saved || !G.answers.length) return;
  G.saved = true;
  pushRound(roundEntry());
}

function finish() {
  saveRound();
  clearRound('grammar'); // V13.171: a kör véget ért
  const total = G.answers.length;
  const correct = G.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const ms = G.answers.reduce((s, a) => s + a.ms, 0);
  const p = total ? correct / total : 0;
  const seen = new Set();
  const misses = G.answers.filter(a => !a.ok && !seen.has(a.it.id) && seen.add(a.it.id)).map(a => a.it);
  G.misses = misses;
  const fill = $('gq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-grammar-quiz')?.classList.add('is-end');
  const row = it => `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${patternHtml(it.p.pattern)}</span><span class="re-err-kind">${it.type === 'meaning' ? 'jelentés' : 'kiegészítés'}</span></span><span class="re-err-meaning">${grammarTextHtml(it.p.name)}</span></li>`;
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="grammarQuizRetry()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>
       <button class="btn-quiet" onclick="grammarQuizAgain()">Új kör</button>
       <button class="btn-quiet" onclick="grammarQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="grammarQuizAgain()"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="grammarQuizDone()">Vissza</button>`;
  $('gq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Nyelvtan · ${escHtml(G.meta.title)} · ${total} kérdés</p>
      </header>
      <section class="goal re-score${p === 1 ? ' is-done' : ''}" aria-label="Pontosság">
        <div class="goal-head"><span class="goal-label">Pontosság</span><span class="goal-count"><strong>${Math.round(p * 100)}%</strong> helyes</span></div>
        <div class="goal-bar" style="--p:${p}"><div class="goal-bar-fill"></div></div>
      </section>
      <dl class="kpi-strip re-kpis">
        <div class="kpi"><dt class="kpi-label">Helyes</dt><dd class="kpi-value">${correct}</dd></div>
        <div class="kpi"><dt class="kpi-label">Hibás</dt><dd class="kpi-value">${wrong}</dd></div>
        <div class="kpi"><dt class="kpi-label">Idő</dt><dd class="kpi-value">${fmtSecs(ms)}</dd></div>
      </dl>
      ${G.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Begyakorolt ebben a körben · ${G.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${G.mastered.map(row).join('')}</ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(row).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  G.cur = null;
}

function grammarQuizRetry() {
  if (!G?.misses?.length) return;
  const meta = { ...G.meta };
  const items = shuffle(G.misses).map(it => {
    const x = practicable(it.key).find(e => e.i === it.i);
    return buildRound([x], it.type, 1)[0];
  });
  run(items, meta);
}
function grammarQuizAgain() {
  const unit = G?.meta?.unit;
  const origin = G?.meta?.origin;
  if (unit !== undefined && unit !== null) {
    run(buildRound(shuffle(practicable(unit)), gpOpts().type, practicableCount(unit)), { title: unitName(unit), origin, unit });
  } else {
    startGrammarPractice();
  }
}
function grammarQuizDone() {
  const origin = G?.meta?.origin || 'grammar';
  G = null;
  showScreen(origin);
}
function quitGrammarQuiz() {
  clearTimeout(_timer);
  if (G && !$('screen-grammar-quiz')?.classList.contains('is-end')) leaveRound('grammar'); // V13.172: a kör állása az eszközre, a Nyelvtan oldaláról folytatható
  grammarQuizDone();
}

/* ── A Nyelvtan képernyő gyakorló része ──────────────────── */

function setGrammarPracticeType(t) { if (TYPES[t]) { setGpOpts({ type: t }); document.dispatchEvent(new CustomEvent('lexi:grammar-practice')); } }
function setGrammarPracticeScope(s) { if (s === 'read' || s === 'all') { setGpOpts({ scope: s }); document.dispatchEvent(new CustomEvent('lexi:grammar-practice')); } }

function practicePanelHtml(coll) {
  const o = gpOpts();
  const readKeys = scopeKeys(coll, 'read');
  const keys = scopeKeys(coll, o.scope);
  const total = keys.reduce((n, k) => n + practicableCount(k), 0);
  const mastered = collectionKeys(coll).reduce((n, k) => n + masteredIn(k), 0);
  const all = collectionKeys(coll).reduce((n, k) => n + practicableCount(k), 0);
  const seg = (id, label, items, active, fn) => `<div class="segmented gp-seg" id="${id}" role="radiogroup" aria-label="${label}">${items.map(([k, name]) => `<button role="radio" class="${active === k ? 'active' : ''}" aria-checked="${active === k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  const n = Math.min(ROUND_SIZE, total);
  return `${roundResumeHtml('grammar')}
    <section class="gp-panel" aria-labelledby="gp-title">
      <div class="gp-head"><h2 class="pf-title" id="gp-title">Gyakorlás</h2><span class="gp-count"><b>${mastered}</b> / ${all} begyakorolva</span></div>
      ${seg('gp-scope', 'Miből', [['read', `Elolvasott · ${readKeys.length}`], ['all', 'Mind']], o.scope, 'setGrammarPracticeScope')}
      ${seg('gp-type', 'Kérdések', Object.entries(TYPES), o.type, 'setGrammarPracticeType')}
      <p class="lt-note gp-note">${o.type === 'meaning' ? 'A mondatban kiemelt szerkezet: mit jelent?' : o.type === 'fill' ? 'A mondatban üres hely, alatta a fordítás: melyik szerkezet illik oda?' : 'Jelentés és kiegészítés vegyesen.'} A gyengébb és az új szerkezetek kerülnek előre; ${MASTER_STREAK} egymás utáni helyes válasz után begyakorolt.</p>
      <button class="cta-learn cta-compact" onclick="startGrammarPractice()" ${total ? '' : 'disabled'}>
        <span class="cta-main">${total ? `Kör indítása · ${n} kérdés` : 'Előbb olvass el egy egységet'}</span>
      </button>
    </section>`;
}

// A Nyelvtan lista sorának kiegészítése: „3 / 7 begyakorolva”
function unitPracticeLine(key) {
  const n = practicableCount(key);
  if (!n) return '';
  const m = masteredIn(key);
  const started = practicable(key).some(x => pointStats(x.id));
  return started ? `${m} / ${n} begyakorolva` : '';
}

/* ── A Statisztika kártyája (V13.146) ─────────────────────── */

// Gyűjteményenként a gyakorolható és a begyakorolt szerkezetek, a válaszok; a legtöbbet rontott szerkezetek
function grammarStatsSummary(limit = 5) {
  const out = {};
  const all = [];
  for (const coll of ['n3', 'dekiru']) {
    const entries = collectionKeys(coll).flatMap(practicable);
    all.push(...entries);
    let c = 0;
    let w = 0;
    entries.forEach(x => { const s = pointStats(x.id); if (s) { c += s.c || 0; w += s.w || 0; } });
    out[coll] = { total: entries.length, mastered: entries.filter(x => levelOf(x.id) === 'mastered').length, c, w };
  }
  out.hardest = all.map(x => ({ x, s: pointStats(x.id) })).filter(e => e.s && e.s.w > 0)
    .sort((a, b) => b.s.w / (b.s.c + b.s.w) - a.s.w / (a.s.c + a.s.w) || b.s.w - a.s.w)
    .slice(0, limit)
    .map(e => ({ ...e.x, c: e.s.c, w: e.s.w }));
  out.answers = out.n3.c + out.n3.w + out.dekiru.c + out.dekiru.w;
  return out;
}

// Kör a megadott szerkezetekből (a Statisztika „Gyakorlás ezekkel” gombja); a vége a Statisztikába tér vissza
function practiceGrammarIds(ids) {
  if (currentMode !== 'japanese' || !ids?.length) return false;
  const want = new Set(ids);
  const entries = ['n3', 'dekiru'].flatMap(coll => collectionKeys(coll).flatMap(practicable)).filter(x => want.has(x.id));
  if (!entries.length) return false;
  return run(buildRound(shuffle(entries), gpOpts().type, entries.length), { title: 'Legnehezebb szerkezetek', origin: 'stats' });
}

const grammarQuizState = () => G;

/* ── V13.171, V13.172: a félbehagyott kör (core/round-runs.js) ── */
// A mentés kérdésenként az egységet, a szerkezetet, a példamondatot, a kérdésfajtát és a négy lehetőség sorrendjét
// őrzi; a válaszoknál a választott lehetőség sorszámát. A folytatás ugyanezt a kört építi vissza (a kiemelt rész a
// példamondatból újra megkeresve); ha egy szerkezet vagy példa már nincs meg, a kör nem folytatható.
const ORIGINS = new Set(['grammar', 'dashboard', 'stats']);
const isEnded = () => !!$('screen-grammar-quiz')?.classList.contains('is-end');

function grammarSnapshot() {
  if (!G || G.saved || !G.answers.length || isEnded()) return null;
  const next = G.cur?.done ? G.idx + 1 : G.idx; // a megválaszolt (a Továbbra váró) kérdés után
  return {
    entry: roundEntry(),
    where: { done: next, total: G.items.length },
    title: G.meta.title || '',
    resume: {
      items: G.items.map(it => ({ key: it.key, i: it.i, ex: it.exIdx, type: it.type, opts: it.options.map(o => [o.key, o.i]) })),
      idx: next,
      answers: G.answers.map((a, n) => ({ ok: !!a.ok, ms: Math.round(a.ms || 0), pick: G.items[n].options.indexOf(a.given) })),
      mastered: G.mastered.map(m => G.items.indexOf(m)).filter(n => n >= 0),
      meta: { title: G.meta.title || '', origin: G.meta.origin, unit: G.meta.unit ?? null }
    }
  };
}

// Egy kérdés a mentéséből (a lehetőségek közül pontosan egy a helyes); null, ha már nem építhető vissza
function grammarItemOf(d) {
  if (!d || (typeof d.key !== 'string' && typeof d.key !== 'number') || !Number.isInteger(d.i) || !Number.isInteger(d.ex) || !(d.type === 'meaning' || d.type === 'fill')) return null;
  const x = practicable(d.key).find(e => e.i === d.i);
  const h = x?.hits.find(e => e.exIdx === d.ex);
  if (!x || !h || !Array.isArray(d.opts) || d.opts.length < 2 || d.opts.length > 4) return null;
  const options = d.opts.map(o => {
    if (!Array.isArray(o) || o.length !== 2 || !Number.isInteger(o[1])) return null;
    const k = normKey(o[0]);
    const p = k === null || k === undefined ? null : grammarOf(k)?.points?.[o[1]];
    return p ? { key: k, i: o[1], p, ok: k === x.key && o[1] === x.i } : null;
  });
  if (!options.every(Boolean) || options.filter(o => o.ok).length !== 1) return null;
  return { key: x.key, i: x.i, p: x.p, id: x.id, exIdx: h.exIdx, hit: h.hit, type: d.type, options };
}

function resumeGrammarRound(d) {
  if (currentMode !== 'japanese' || !d || !Array.isArray(d.items) || !d.items.length || d.items.length > 60) return false;
  const items = d.items.map(grammarItemOf);
  const answers = Array.isArray(d.answers) ? d.answers : null;
  if (!items.every(Boolean) || !answers || !Number.isInteger(d.idx) || d.idx < 0 || d.idx > items.length || answers.length !== d.idx) return false;
  if (!answers.every((a, n) => a && Number.isInteger(a.pick) && items[n].options[a.pick] && !!items[n].options[a.pick].ok === !!a.ok)) return false;
  const m = d.meta && typeof d.meta === 'object' ? d.meta : {};
  const unit = m.unit === null || m.unit === undefined ? null : normKey(m.unit);
  const meta = {
    title: typeof m.title === 'string' ? m.title.slice(0, 80) : '',
    origin: ORIGINS.has(m.origin) ? m.origin : 'grammar',
    ...(unit !== null && unit !== undefined && practicableCount(unit) ? { unit } : {})
  };
  clearTimeout(_timer);
  G = {
    items, idx: d.idx, meta, saved: false, cur: null, startedAt: now(),
    answers: answers.map((a, n) => ({ it: items[n], ok: !!a.ok, ms: Number(a.ms) || 0, given: items[n].options[a.pick] })),
    mastered: [...new Set((Array.isArray(d.mastered) ? d.mastered : []).filter(n => Number.isInteger(n) && n >= 0 && n < d.idx))].map(n => items[n])
  };
  showScreen('grammarquiz');
  $('screen-grammar-quiz')?.classList.remove('is-end');
  if (G.idx >= G.items.length) finish(); else renderQuestion();
  return true;
}

registerRoundModule('grammar', {
  screen: 'grammarquiz', place: 'a Nyelvtan oldalán', snapshot: grammarSnapshot, commit: pushRound, resume: resumeGrammarRound,
  current: () => G?.cur,
  render: () => document.dispatchEvent(new CustomEvent('lexi:grammar-practice'))
});

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'grammarquiz' || !G || e.altKey || e.ctrlKey || e.metaKey) return;
    // a nyitott nyelvtani olvasó (fölötte) a saját billentyűit maga kezeli, az Escape-et is
    if (e.defaultPrevented || document.documentElement.classList.contains('gr-lock')) return;
    if (e.key === 'Escape') { e.preventDefault(); quitGrammarQuiz(); return; }
    const c = G.cur;
    if (!c) return;
    if (!c.done && /^[1-4]$/.test(e.key)) { e.preventDefault(); grammarQuizPick(Number(e.key) - 1); return; }
    if (c.done && e.key === 'Enter') { e.preventDefault(); grammarQuizNext(); }
  });
}

export {
  grammarQuizAgain, grammarQuizDone, grammarQuizNext, grammarQuizPick, grammarQuizRetry, grammarQuizState, grammarStatsSummary, practiceGrammarIds, levelOf as grammarPointLevel,
  openGrammarFromQuiz, practicable, practicableCount, practicePanelHtml, practiceGrammarUnit, quitGrammarQuiz, recordGrammarAnswer,
  setGrammarPracticeScope, setGrammarPracticeType, speakGrammarQuiz, startGrammarPractice, unitPracticeLine
};
