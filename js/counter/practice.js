// LexiLearn – counter/practice.js (V13.152)
// Számlálók gyakorló japán módban, a NihonCore Számláló Szavak moduljából: a Gyakorlás alképernyője
// (#screen-counter) és a kör (#screen-counter-quiz). A képernyőn a számlálószavak kategóriánként (kijelölhető
// sorok, jobbra a tárgyak száma; alapból az élőlények, a tárgyak és az általános számlálók), a válaszadás
// (Választós: négy olvasat a NihonCore csapdáival; Két lépés: előbb a számláló, aztán az olvasat; Gépelés:
// romajival vagy kanával, élő kana-előnézettel), az olvasatok táblázata (1–10, a rendhagyók kiemelve, a leírás
// és a tárgyak: ez a NihonCore szókártyáinak helye) és a haladás számlálónként. A kör 10 kérdés: egy tárgy és
// egy szám (3 ceruza → さんぼん), a gyengébb olvasatok elöl. A válasz után a helyes olvasat írva is (3本), hibánál
// a hiba felismerése (hangváltozás, zöngésülés, másik számláló, másik szám …), a hangváltozás szabálya és a
// számláló leírása. Az elfogadott további számláló (ペン: 本 vagy つ) is jó, a visszajelzés kiírja.
// A haladás olvasatonként (számláló × szám) a japán globalStats.counters-ben; egy olvasat 3 egymás utáni helyes
// válasz után begyakorolt; a válaszok a napi naplóba kerülnek, és a nap tanult nap. Gépelésnél a súgó a
// számlálót mutatja; a súgós helyes válasz nem visz közelebb a begyakoroláshoz. A haladás és a visszajelzés a
// használt számlálóé (a ペン つ-val: tsu|3 és みっつ, a つ szabályával), lásd interpretAnswer (engine.js).
// V13.171: a félbehagyott kör folytatható (core/round-runs.js): a Kilépés gombra és háttérbe tételkor az állása az
// eszközre kerül, a képernyő tetején Folytatom / Elvetem. V13.172: a tanulási útról indított kör is (a Tanulási útról is).
import { charDiff } from '../conj/engine.js';
import { toKanaInput } from '../conj/practice.js';
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, leaveRound, registerRoundModule, roundResumeHtml, storeRound } from '../core/round-runs.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { CATEGORIES, COUNTERS } from './data.js';
import { Article, NUMS, acceptedFor, counterMistake, counterOf, counterOk, diagnose, explainChange, interpretAnswer, irregular, itemsOf, options, reading, written } from './engine.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const ROUND_SIZE = 10;
const MASTER_STREAK = 3;
const ROUNDS_KEPT = 40;
const AUTO_NEXT_MS = 1000;
const DEFAULT_COUNTERS = ['nin', 'hiki', 'mai', 'hon', 'satsu', 'soku', 'dai', 'tsu', 'ko'];
const COUNTER_IDS = COUNTERS.map(c => c.id);
const INPUTS = { choice: 'Választós', two: 'Két lépés', type: 'Gépelés' };
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const BULB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';

/* ── Haladás és beállítások ──────────────────────────────── */

function cnData() {
  const gs = appData.japanese.globalStats;
  if (!gs.counters) gs.counters = { items: {}, totals: {}, rounds: [] };
  return gs.counters;
}
const itemId = (cid, n) => `${cid}|${n}`;
const itemStats = id => appData.japanese.globalStats.counters?.items?.[id] || null;
function levelOf(id) {
  const s = itemStats(id);
  if (!s || !(s.c + s.w)) return 'new';
  if (s.s >= MASTER_STREAK) return 'mastered';
  return s.s > 0 ? 'learning' : 'bad';
}

function cnOpts() {
  const o = { counters: DEFAULT_COUNTERS, input: 'choice', ...(appData.japanese.practiceOptions?.counter || {}) };
  o.counters = (Array.isArray(o.counters) ? o.counters : DEFAULT_COUNTERS).filter(id => COUNTER_IDS.includes(id));
  if (!o.counters.length) o.counters = DEFAULT_COUNTERS;
  if (!INPUTS[o.input]) o.input = 'choice';
  return o;
}
function setCnOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.counter = { ...cnOpts(), ...patch };
  saveSettings();
}

// hinted: súgóval: helyesnek számít, de a sorozat nem nő
function recordCounterAnswer(cid, n, ok, hinted = false) {
  const d = cnData();
  const id = itemId(cid, n);
  const prev = d.items[id] || { s: 0, c: 0, w: 0 };
  d.items[id] = { s: ok ? (prev.s || 0) + (hinted ? 0 : 1) : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1), t: todayKey() };
  const tot = d.totals[cid] || { c: 0, w: 0 };
  d.totals[cid] = { c: tot.c + (ok ? 1 : 0), w: tot.w + (ok ? 0 : 1) };
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
  return { justMastered: ok && !hinted && d.items[id].s === MASTER_STREAK };
}

/* ── A kör kérdései ──────────────────────────────────────── */

function needScore(id) {
  const lvl = levelOf(id);
  return lvl === 'bad' ? 5 : lvl === 'learning' ? 4 : lvl === 'new' ? 3 : 0.5;
}
function shuffle(a) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// A kiválasztott számlálók olvasatai (1–10) a gyengébbek elöl, számlálónként legfeljebb néhány; mindegyikhez
// egy tárgy a számláló tárgyai közül (amíg lehet, különbözők)
function buildQuestions(opts = cnOpts(), count = ROUND_SIZE) {
  const cids = opts.counters.filter(cid => itemsOf(cid).length);
  if (!cids.length) return [];
  const pairs = [];
  cids.forEach(cid => NUMS.forEach(n => pairs.push({ cid, n, id: itemId(cid, n) })));
  const ordered = pairs.map(p => ({ p, s: needScore(p.id) + Math.random() * 1.5 })).sort((a, b) => b.s - a.s).map(x => x.p);
  const perCounter = Math.max(3, Math.ceil(count / cids.length) + 1);
  const used = new Map();
  const seenItems = new Set();
  const out = [];
  for (const p of ordered) {
    const k = used.get(p.cid) || 0;
    if (k >= perCounter) continue;
    used.set(p.cid, k + 1);
    const pool = itemsOf(p.cid);
    const fresh = pool.filter(i => !seenItems.has(i.id));
    const item = shuffle(fresh.length ? fresh : pool)[0];
    seenItems.add(item.id);
    out.push({ ...p, item });
    if (out.length >= count) break;
  }
  return shuffle(out);
}

/* ── A Számlálók képernyő ────────────────────────────────── */

function openCounterScreen() { showScreen('counter'); }
function counterScreenBack() { openPracticeModules(); } // V13.155: a Gyakorlás Modulok nézetébe

function toggleCounter(cid) {
  if (!COUNTER_IDS.includes(cid)) return;
  const list = cnOpts().counters;
  const next = list.includes(cid) ? list.filter(x => x !== cid) : [...list, cid];
  if (!next.length) { showToast('Legalább egy számláló kell.'); return; }
  setCnOpts({ counters: COUNTER_IDS.filter(x => next.includes(x)) });
  renderCounterScreen();
}
function setCounterInput(v) { if (INPUTS[v]) { setCnOpts({ input: v }); renderCounterScreen(); } }

function progressHtml() {
  const d = appData.japanese.globalStats.counters;
  if (!d || !Object.keys(d.totals || {}).length) return '';
  const mastered = Object.keys(d.items || {}).filter(id => levelOf(id) === 'mastered').length;
  const rows = COUNTERS.filter(c => d.totals[c.id]).map(c => {
    const t = d.totals[c.id];
    const n = t.c + t.w;
    return `
      <div class="perf-row">
        <span class="perf-name"><span><span lang="ja">${escHtml(c.jp)}</span> ${escHtml(c.romaji)}</span><small>${n} válasz</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${Math.round((t.c / n) * 100)}%</span>
      </div>`;
  }).join('');
  return `
    <section class="pf-section" aria-labelledby="cn-prog">
      <h2 class="pf-title" id="cn-prog">Haladás számlálónként</h2>
      <p class="pf-text">${mastered} olvasat begyakorolt (${MASTER_STREAK} egymás után helyes).</p>
      ${rows}
    </section>`;
}

// Az olvasatok táblázata (a NihonCore szókártyái helyett): számlálónként nyitható, 1–10, a rendhagyók kiemelve
function refHtml(cids) {
  return cids.map(cid => {
    const c = counterOf(cid);
    const items = itemsOf(cid);
    const cells = NUMS.map(n => `<li class="${irregular(cid, n) ? 'is-irr' : ''}"><small>${n}</small><span lang="ja">${escHtml(reading(cid, n))}</span></li>`).join('');
    return `
      <details class="cn-ref">
        <summary><b lang="ja">${escHtml(c.jp)}</b><span><b>${escHtml(c.romaji)}</b> · ${escHtml(c.hu)}</span>${CHEVRON}</summary>
        <div class="cn-ref-body">
          <p class="cn-ref-desc">${escHtml(c.desc)}</p>
          <ol class="cn-grid" aria-label="Olvasatok 1-től 10-ig">${cells}</ol>
          <p class="cn-ref-items">${items.map(i => `<span><span lang="ja">${escHtml(i.jp)}</span> ${escHtml(i.hu)}</span>`).join('')}</p>
        </div>
      </details>`;
  }).join('');
}

function renderCounterScreen() {
  const body = $('cn-body');
  if (!body) return;
  if (!isJa()) {
    if ($('cn-sub')) $('cn-sub').innerHTML = '';
    body.innerHTML = '<p class="lt-note">A számlálók gyakorló a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  const o = cnOpts();
  const items = o.counters.reduce((s, cid) => s + itemsOf(cid).length, 0);
  const n = Math.min(ROUND_SIZE, buildQuestions(o, 10000).length);
  if ($('cn-sub')) $('cn-sub').innerHTML = `<span><b>${o.counters.length}</b> számláló</span><span><b>${items}</b> tárgy</span>`;
  const chip = c => {
    const on = o.counters.includes(c.id);
    return `<button type="button" class="cj-group cn-chip${on ? ' is-on' : ''}" aria-pressed="${on}" onclick="toggleCounter('${c.id}')">
      <span class="cj-group-check" aria-hidden="true">${on ? CHECK : ''}</span>
      <span class="cj-group-text"><b><span lang="ja">${escHtml(c.jp)}</span> ${escHtml(c.romaji)}</b><span>${escHtml(c.hu)}</span></span>
      <span class="cj-group-lesson">${itemsOf(c.id).length} tárgy</span>
    </button>`;
  };
  const cats = CATEGORIES.map(k => `
      <p class="cj-sublabel">${escHtml(k.name)}</p>
      <div class="cj-groups cn-counters">${k.counters.map(id => chip(counterOf(id))).join('')}</div>`).join('');
  const seg = `<div class="segmented" role="radiogroup" aria-label="Válaszadás">${Object.entries(INPUTS).map(([k, name]) => `<button role="radio" class="${o.input === k ? 'active' : ''}" aria-checked="${o.input === k}" onclick="setCounterInput('${k}')">${name}</button>`).join('')}</div>`;
  const inputNote = {
    choice: 'Négy olvasat közül választasz; a rossz lehetőségek a hangváltozás nélküli alak, a számláló más számai és egy másik számláló.',
    two: 'Előbb kiválasztod a tárgy számlálóját, aztán beírod az olvasatot (romajival vagy kanával).',
    type: 'Romajival gépelsz, alatta élőben látszik a kana (ippon → いっぽん); kanával is beírhatod. A súgó a számlálót mutatja.'
  }[o.input];
  body.innerHTML = `${roundResumeHtml('counter')}
    <section class="pf-section" aria-labelledby="cn-counters">
      <h2 class="pf-title" id="cn-counters">Számlálók</h2>
      <p class="pf-text cj-note">A japánban a tárgy fajtája szerint más a számlálószó: a lapos tárgyaké 枚, a hosszúké 本, az embereké 人.</p>
      ${cats}
    </section>
    <section class="pf-section" aria-labelledby="cn-input">
      <h2 class="pf-title" id="cn-input">Válaszadás</h2>
      ${seg}
      <p class="pf-text cj-note">${inputNote}</p>
    </section>
    <section class="pf-section" aria-labelledby="cn-ref">
      <h2 class="pf-title" id="cn-ref">Olvasatok</h2>
      <p class="pf-text cj-note">1-től 10-ig; a kiemeltek rendhagyók (hangváltozás, zöngésülés, japán számnév).</p>
      <div class="cn-refs">${refHtml(o.counters)}</div>
    </section>
    ${progressHtml()}
    <div class="kana-start">
      <button class="cta-learn cta-compact" onclick="startCounterRound()" ${n ? '' : 'disabled'}>
        <span class="cta-main">${n ? `Kör indítása · ${n} kérdés` : 'Nincs gyakorolható számláló'}</span>
      </button>
    </div>`;
}

// A Gyakorlás fül belépő sora (japán módban mindig)
function counterEntryHtml() {
  if (!isJa()) return '';
  const d = appData.japanese.globalStats.counters;
  const mastered = d ? Object.keys(d.items || {}).filter(id => levelOf(id) === 'mastered').length : 0;
  // V13.154: modulkártya (a NihonCore Modulok oldalának mintájára)
  return moduleCardHtml({
    cls: 'counter-entry-btn', onclick: 'openCounterScreen()', icon: '数', tone: 'blue', phase: 'Számolás', title: 'Számlálók',
    desc: '本, 枚, 冊, 人 és a többi: az olvasatok 1-től 10-ig.',
    meta: mastered ? `${mastered} olvasat begyakorolva · ${COUNTERS.length} számlálószó` : `JLPT N5–N3 · ${COUNTERS.length} számlálószó`
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let C = null;
let _timer = null;

function startCounterRound(over = null) {
  if (!isJa()) return false;
  const o = over ? { ...cnOpts(), ...over } : cnOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  const items = buildQuestions(o);
  if (!items.length) { showToast('Nincs gyakorolható számláló.'); return false; }
  return run(items, o.input, o.counters);
}

function run(items, input, pills) {
  clearTimeout(_timer);
  closeRound('counter'); // V13.171: új kör indul, a félbehagyott a körök közé kerül
  C = { items, input, pills, idx: 0, answers: [], mastered: [], saved: false, cur: null };
  showScreen('counterquiz');
  $('screen-counter-quiz')?.classList.remove('is-end');
  renderQuestion();
  return true;
}

const MIN_PILLS = 4;
function pillsFor(cid, chosen) {
  const set = new Set([...chosen, cid]);
  for (const id of DEFAULT_COUNTERS) { if (set.size >= MIN_PILLS) break; set.add(id); }
  return COUNTER_IDS.filter(id => set.has(id));
}

const TARGET = { choice: 'hogyan mondod?', two: 'számláló és olvasat', type: 'írd be az olvasatot' };

function renderQuestion() {
  const q = C.items[C.idx];
  const total = C.items.length;
  const fill = $('cnq-fill');
  if (fill) fill.style.transform = `scaleX(${C.idx / total})`;
  const count = $('cnq-count');
  if (count) count.textContent = `${C.idx + 1} / ${total}`;
  const mode = C.input;
  const opts = mode === 'choice' ? options(q.item, q.n) : [];
  // Két lépésnél a kiválasztott számlálók gombjai (a tárgy számlálója mindig köztük; legalább négy)
  const pills = mode === 'two' ? pillsFor(q.cid, C.pills) : [];
  C.cur = { q, mode, typed: mode !== 'choice', options: opts, pills, pick: null, done: false, t0: now(), hint: 0 };
  const typeForm = `
      <form class="kq-type cq-type" onsubmit="counterSubmitTyped(event)" autocomplete="off">
        <input id="cnq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="romaji vagy kana" aria-label="Az olvasat" oninput="counterPreview()">
        <button type="submit" class="kq-check" id="cnq-check"${mode === 'two' ? ' disabled' : ''}>Ellenőrzés</button>
      </form>
      <div class="kana-preview cq-preview" id="cnq-preview" aria-live="polite"></div>`;
  const answerArea = mode === 'choice'
    ? `<div class="kq-options cq-options" role="group" aria-label="Lehetőségek">${opts.map((o, i) => `
        <button type="button" class="kq-opt is-kana cq-opt" data-i="${i}" lang="ja" onclick="counterPick(${i})">${escHtml(o)}</button>`).join('')}
      </div>`
    : mode === 'two'
      ? `<div class="cj-build cn-two">
        <p class="cj-build-label">1. Számláló</p>
        <div class="cn-pills" role="group" aria-label="Számláló">${pills.map((id, i) => {
          const c = counterOf(id);
          return `<button type="button" class="cj-piece cn-pill" data-i="${i}" aria-pressed="false" onclick="counterChoose(${i})"><span lang="ja">${escHtml(c.jp)}</span><small>${escHtml(c.romaji)}</small></button>`;
        }).join('')}</div>
        <p class="cj-build-label">2. Olvasat</p>
      </div>${typeForm}`
      : typeForm;
  $('cnq-body').innerHTML = `
    <div class="kq-card cq-card cn-card">
      <p class="kq-kind">Számláló · ${escHtml(q.item.level || 'N5')}</p>
      <div class="cn-prompt"><span class="cn-num">${q.n}</span><span class="cq-word" lang="ja">${escHtml(q.item.jp)}</span></div>
      <p class="cq-meaning">${q.n} ${escHtml(q.item.hu)}</p>
      <p class="cq-target"><span>→</span> <b>${TARGET[mode]}</b></p>
      <div class="cj-hints" id="cnq-hints" hidden></div>
      <div class="kq-feedback cq-feedback" id="cnq-feedback" aria-live="polite"></div>
    </div>
    <div class="cj-tools">
      ${mode === 'type' ? `<button type="button" class="kq-dunno cj-hint-btn" id="cnq-hint" onclick="counterHint()">${BULB}<span>Súgó</span></button>` : ''}
      <button type="button" class="kq-dunno" id="cnq-dunno" onclick="counterDontKnow()">Nem tudom</button>
    </div>
    ${answerArea}
    <div class="next-bar" id="cnq-next" hidden><button class="next-btn" onclick="counterNext()">Tovább ${ARROW}</button></div>`;
  if (mode === 'type') setTimeout(() => $('cnq-input')?.focus({ preventScroll: true }), 30);
}

// Súgó (gépelésnél): a tárgy számlálója
function counterHint() {
  const c = C?.cur;
  if (!c || c.done || c.mode !== 'type' || c.hint) return;
  c.hint = 1;
  const k = counterOf(c.q.cid);
  const box = $('cnq-hints');
  if (box) { box.hidden = false; box.innerHTML = `<p><span>Számláló</span> <b lang="ja">${escHtml(k.jp)}</b> ${escHtml(k.hu)}</p>`; }
  $('cnq-hint')?.setAttribute('disabled', '');
  $('cnq-input')?.focus({ preventScroll: true });
}

// Két lépés: a számláló kiválasztása
function counterChoose(i) {
  const c = C?.cur;
  if (!c || c.done || c.mode !== 'two') return;
  i = Number(i);
  if (!(i >= 0 && i < c.pills.length)) return;
  c.pick = i;
  document.querySelectorAll('#cnq-body .cn-pill').forEach(b => {
    const on = Number(b.dataset.i) === i;
    b.classList.toggle('is-picked', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const check = $('cnq-check');
  if (check) check.disabled = false;
  $('cnq-input')?.focus({ preventScroll: true });
}

function counterPreview() {
  const input = $('cnq-input');
  const prev = $('cnq-preview');
  if (!input || !prev) return;
  prev.textContent = /[a-z]/i.test(input.value) ? toKanaInput(input.value) : '';
}

// Szöveg, benne a japán részek (いっぽん, 3本) szó közben nem törnek
const JA_RUN = /[0-9]*[\u3040-\u30ff\u3400-\u9fff][\u3040-\u30ff\u3400-\u9fff]*/g;
const jaHtml = t => escHtml(t).replace(JA_RUN, m => `<span lang="ja" class="cn-ja">${m}</span>`);
const diffHtml = (chars, cls) => chars.map(x => (x.ok ? escHtml(x.ch) : `<mark class="${cls}">${escHtml(x.ch)}</mark>`)).join('');

// A válasz kiértékelése. given: a választott / beírt olvasat (kana vagy romaji, Nem tudomnál null); chosen: a
// választott számláló (két lépés); among: a szóba jöhető számlálók (választós). Az értelmezés (interpretAnswer) adja
// a használt számlálót: ennek a haladása változik, ennek az olvasata a helyes alak, ehhez mér a felismerés, ennek
// a szabálya és a leírása látszik (a ペン つ-val: みっつ, a つ szabályával; a 本-val: さんぼん, mint eddig).
function answer(given, { chosen = null, among = null } = {}) {
  const c = C?.cur;
  if (!c || c.done) return;
  c.done = true;
  const { q } = c;
  const givenKana = given == null ? '' : c.typed ? toKanaInput(given) : String(given);
  const A = interpretAnswer(q.item, q.n, givenKana, { chosen, among });
  const { ok, cid: usedCid, right } = A;
  const P = counterOf(q.cid); // a tárgy elsődleges számlálója
  const U = counterOf(usedCid); // a használt számláló
  const hinted = ok && c.hint > 0;
  const res = recordCounterAnswer(usedCid, q.n, ok, hinted);
  if (res.justMastered) C.mastered.push({ ...q, cid: usedCid });
  c.shown = right;
  C.answers.push({ q, cid: usedCid, ok, ms: now() - c.t0, given, right, hinted });
  storeRound('counter'); // V13.172: a kör állása válaszonként
  document.querySelectorAll('#cnq-body .cq-opt').forEach(b => {
    const o = c.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(acceptedFor(q.item, q.n).has(o) ? 'is-correct' : o === given ? 'is-wrong' : 'is-dim');
  });
  document.querySelectorAll('#cnq-body .cn-pill').forEach(b => {
    const id = c.pills[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.remove('is-picked');
    b.classList.add(id === q.cid || (id === chosen && counterOk(q.item, id)) ? 'is-correct' : id === chosen ? 'is-wrong' : 'is-dim');
  });
  const input = $('cnq-input');
  if (input) { input.disabled = true; input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  document.querySelectorAll('#cnq-body .kq-check').forEach(b => b.setAttribute('disabled', ''));
  $('cnq-dunno')?.setAttribute('disabled', '');
  $('cnq-hint')?.setAttribute('disabled', '');
  // a hiba felismerése: két lépésnél előbb a számláló, aztán az olvasat (a használt számlálóhoz mérve)
  const diag = ok ? null : A.wrongCounter ? counterMistake(q.item, A.wrongCounter) : givenKana ? diagnose(q.item, q.n, givenKana, A.target) : null;
  const diff = !ok && c.typed && /^[ぁ-ゖー]+$/.test(givenKana) && givenKana !== right ? charDiff(givenKana, right) : null;
  const rule = irregular(usedCid, q.n) ? explainChange(usedCid, q.n) : `${written(usedCid, q.n)}: szabályos, a szám és a számláló egymás után (${right}).`;
  const fb = $('cnq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${hinted ? ' · súgóval' : res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'} <b lang="ja">${diff ? diffHtml(diff.right, 'cj-add') : escHtml(right)}</b> <span class="cq-fb-kanji" lang="ja">${escHtml(written(usedCid, q.n))}</span></span>
        <button type="button" class="kq-speak" onclick="speakCounter()" aria-label="Felolvasás: ${escHtml(right)}">${SPEAKER}</button>
      </div>
      ${ok && usedCid !== q.cid ? `<p class="cj-alt">A <span lang="ja">${escHtml(U.jp)}</span> is jó. ${Article(q.item.hu)} ${escHtml(q.item.hu)} számlálója főleg <span lang="ja">${escHtml(P.jp)}</span>: <b lang="ja">${escHtml(reading(q.cid, q.n))}</b></p>` : ''}
      ${ok ? '' : `
      ${diff ? `<p class="cj-yours"><span>Te</span> <b lang="ja">${diffHtml(diff.given, 'cj-del')}</b></p>` : ''}
      ${diag ? `<p class="cj-diag"><b>${escHtml(diag.title)}.</b> ${jaHtml(diag.text)}</p>` : ''}
      ${diag?.text === rule ? '' : `<p class="gq-fb-watch">${jaHtml(rule)}</p>`}
      <p class="cj-vnote"><span lang="ja">${escHtml(U.jp)}</span> (${escHtml(U.romaji)}): ${jaHtml(U.desc)}</p>`}`;
  }
  if (ok) {
    _timer = setTimeout(counterNext, usedCid !== q.cid ? AUTO_NEXT_MS * 2 : AUTO_NEXT_MS);
  } else {
    const next = $('cnq-next');
    if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
  }
}

function counterPick(i) {
  const c = C?.cur;
  if (!c || c.done || c.mode !== 'choice') return;
  const o = c.options[Number(i)];
  if (o === undefined) return;
  // választósnál csak azok a számlálók jönnek szóba, amelyeknek az olvasata a lehetőségek közt van
  const ok = acceptedFor(c.q.item, c.q.n);
  answer(o, { among: [...new Set(c.options.filter(x => ok.has(x)).map(x => ok.get(x)))] });
}
function counterSubmitTyped(e) {
  e?.preventDefault?.();
  const c = C?.cur;
  if (!c || c.done || !c.typed) return;
  if (c.mode === 'two' && c.pick === null) { showToast('Előbb válaszd ki a számlálót.'); return; }
  const raw = $('cnq-input')?.value || '';
  if (!raw.trim()) { $('cnq-input')?.focus(); return; }
  answer(raw.trim(), { chosen: c.mode === 'two' ? c.pills[c.pick] : null });
}
function counterDontKnow() { if (C?.cur && !C.cur.done) answer(null, { chosen: C.cur.mode === 'two' && C.cur.pick !== null ? C.cur.pills[C.cur.pick] : null }); }
// Válasz előtt a kérdés számlálójának olvasata, utána a helyes alak (a használt számlálóval)
function speakCounter() {
  const c = C?.cur;
  if (c) speakWord(c.done && c.shown ? c.shown : reading(c.q.cid, c.q.n), false);
}

function counterNext() {
  clearTimeout(_timer);
  if (!C || !C.cur?.done) return;
  C.idx++;
  if (C.idx >= C.items.length) { finish(); return; }
  renderQuestion();
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a félbehagyott kör ugyanilyen sora a mentett állásában)
const roundEntry = () => ({ date: todayKey(), total: C.answers.length, correct: C.answers.filter(a => a.ok).length, ms: Math.round(C.answers.reduce((s, a) => s + a.ms, 0)) });
function pushRound(entry) {
  const d = cnData();
  d.rounds = [...(d.rounds || []), entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!C || C.saved || !C.answers.length) return;
  C.saved = true;
  pushRound(roundEntry());
}

// Számlálónként (ha a körben több számláló volt)
function breakdownHtml(answers) {
  const by = new Map();
  answers.forEach(a => {
    const k = counterOf(a.cid);
    const r = by.get(k.id) || { k, c: 0, n: 0 };
    r.n++;
    if (a.ok) r.c++;
    by.set(k.id, r);
  });
  if (by.size < 2) return '';
  const rows = [...by.values()].map(r => `
    <div class="perf-row">
      <span class="perf-name"><span><span lang="ja">${escHtml(r.k.jp)}</span> ${escHtml(r.k.romaji)}</span><small>${r.c} / ${r.n} helyes</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${r.c / r.n})"></span></span>
      <span class="perf-pct">${Math.round((r.c / r.n) * 100)}%</span>
    </div>`).join('');
  return `
      <section class="cj-breakdown" aria-labelledby="cn-bd">
        <h2 class="detail-title" id="cn-bd">Számlálónként</h2>
        ${rows}
      </section>`;
}

function finish() {
  saveRound();
  clearRound('counter'); // V13.171: a kör véget ért, nincs mit folytatni
  const total = C.answers.length;
  const correct = C.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const p = total ? correct / total : 0;
  const ms = C.answers.reduce((s, a) => s + a.ms, 0);
  const misses = C.answers.filter(a => !a.ok);
  C.misses = misses.map(a => a.q);
  const fill = $('cnq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-counter-quiz')?.classList.add('is-end');
  // a hibák a használt számlálóval (a ペン つ-val: ペン 3 → みっつ)
  const row = ({ q, cid }) => `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(q.item.jp)} ${q.n} → ${escHtml(reading(cid, q.n))}</span><span class="re-err-kind">${escHtml(q.item.hu)} · ${escHtml(written(cid, q.n))}</span></span><span class="re-err-meaning">${jaHtml(irregular(cid, q.n) ? explainChange(cid, q.n) : `${counterOf(cid).jp}: ${counterOf(cid).hu}`)}</span></li>`;
  const path = pathRoundEnd('counter', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="counterRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startCounterRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="counterQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startCounterRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="counterQuizDone()">Vissza</button>`;
  $('cnq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Számlálók · ${total} kérdés</p>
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
      ${breakdownHtml(C.answers)}
      ${C.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Begyakorolt ebben a körben · ${C.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${C.mastered.map(q => `<li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(written(q.cid, q.n))} → ${escHtml(reading(q.cid, q.n))}</span></span><span class="re-err-meaning">${escHtml(counterOf(q.cid).hu)}</span></li>`).join('')}</ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(row).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  C.cur = null;
}

function counterRetryWrong() {
  if (!C?.misses?.length) return;
  run(shuffle(C.misses), C.input, C.pills);
}
function counterQuizDone() { C = null; showScreen(pathActive('counter') ? 'path' : 'counter'); }
// Kilépés a kör közben: a válaszok már mentve vannak; V13.171: a kör állása az eszközre kerül, és a képernyő tetejéről
// folytatható (a tanulási útról indított kör nem: az a körök közé kerül félbehagyva)
function quitCounterQuiz() {
  clearTimeout(_timer);
  if (C && !$('screen-counter-quiz')?.classList.contains('is-end')) {
    leaveRound('counter');
  }
  counterQuizDone();
}

/* ── V13.171: a félbehagyott kör (core/round-runs.js) ────── */

// Egy kérdés sima adatként (a tárgy az azonosítójával) és vissza; a mesterré vált olvasatnál a használt számláló is
const qData = q => ({ cid: q.cid, n: q.n, item: q.item.id });
function qOf(d) {
  const item = d && COUNTER_IDS.includes(d.cid) && NUMS.includes(d.n) ? itemsOf(d.cid).find(i => i.id === d.item) : null;
  return item ? { cid: d.cid, n: d.n, id: itemId(d.cid, d.n), item } : null;
}

function counterSnapshot() {
  if (!C || C.saved || !C.answers.length || $('screen-counter-quiz')?.classList.contains('is-end')) return null;
  const next = C.cur?.done ? C.idx + 1 : C.idx; // a megválaszolt (a Továbbra váró) kérdés után
  return {
    entry: roundEntry(),
    where: { done: next, total: C.items.length },
    resume: {
      items: C.items.map(qData), input: C.input, pills: C.pills, idx: next,
      answers: C.answers.map(a => ({ q: qData(a.q), cid: a.cid, ok: !!a.ok, ms: Math.round(a.ms || 0), given: a.given ?? null, right: a.right, hinted: !!a.hinted })),
      mastered: C.mastered.map(q => ({ ...qData(q), used: q.cid }))
    }
  };
}

function resumeCounterRound(d) {
  if (!isJa() || !d || !Array.isArray(d.items) || !d.items.length || !Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.items.length) return false;
  const items = d.items.map(qOf);
  const answered = Array.isArray(d.answers) ? d.answers : [];
  const answers = answered.map(a => {
    const q = qOf(a?.q);
    return q && COUNTER_IDS.includes(a.cid) ? { q, cid: a.cid, ok: !!a.ok, ms: Number(a.ms) || 0, given: a.given ?? null, right: a.right, hinted: !!a.hinted } : null;
  });
  // a mesterré vált olvasat a használt számlálóval (a ペン つ-val: tsu)
  const mastered = (d.mastered || []).map(m => { const q = qOf(m); return q && COUNTER_IDS.includes(m.used) ? { ...q, cid: m.used } : null; });
  if (!items.every(Boolean) || !answers.every(Boolean) || !mastered.every(Boolean)) return false;
  clearTimeout(_timer);
  C = {
    items, input: INPUTS[d.input] ? d.input : 'choice', pills: Array.isArray(d.pills) ? d.pills.filter(id => COUNTER_IDS.includes(id)) : [],
    idx: d.idx, answers, mastered, saved: false, cur: null
  };
  showScreen('counterquiz');
  $('screen-counter-quiz')?.classList.remove('is-end');
  if (C.idx >= C.items.length) finish(); else renderQuestion();
  return true;
}

registerRoundModule('counter', {
  screen: 'counterquiz', place: 'a Számlálók oldalán', snapshot: counterSnapshot, commit: pushRound, resume: resumeCounterRound, current: () => C?.cur,
  render: () => { if (document.body?.dataset.screen === 'counter') renderCounterScreen(); }
});

const counterQuizState = () => C;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'counterquiz' || !C || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitCounterQuiz(); return; }
    const c = C.cur;
    if (!c) return;
    if (!c.done && c.mode === 'choice' && /^[1-4]$/.test(e.key)) { e.preventDefault(); counterPick(Number(e.key) - 1); return; }
    if (c.done && e.key === 'Enter') { e.preventDefault(); counterNext(); }
  });
}

export {
  buildQuestions as buildCounterQuestions, counterChoose, counterDontKnow, counterEntryHtml, counterHint, counterNext, counterPick, counterPreview, counterQuizDone, counterQuizState,
  counterRetryWrong, counterScreenBack, counterSubmitTyped, levelOf as counterLevel, openCounterScreen, quitCounterQuiz, recordCounterAnswer, renderCounterScreen, run as runCounterItems, setCounterInput,
  speakCounter, startCounterRound, toggleCounter
};
