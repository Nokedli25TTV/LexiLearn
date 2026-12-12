// LexiLearn – datetime/practice.js (V13.153)
// Dátum és idő gyakorló japán módban, a NihonCore Dátum & Idő moduljából: a Gyakorlás alképernyője
// (#screen-datetime) és a kör (#screen-datetime-quiz). A képernyőn a tíz kategória (kijelölhető sorok; alapból a
// hónapok, a napok, a hét napjai és az időpontok), a válaszadás (Választós: négy olvasat a NihonCore csapdáival;
// Építés: a számrész és az egység, し + がつ; Gépelés: romajival vagy kanával, élő kana-előnézettel), az olvasatok
// táblázata kategóriánként (a rendhagyók kiemelve) és a haladás kategóriánként. A kör 10 kérdés: egy kifejezés
// (4月, 14日, 7時半, 令和元年 …), a válasz az olvasata, a gyengébbek elöl. A válasz után a helyes olvasat, hibánál a
// hiba felismerése (rendhagyó olvasat, másik hónap, másik kategória, hiányzó kis っ …) és a szabály. A második
// helyes olvasat (ななじかん a しちじかん mellett) is jó. Építésnél a nem építhető kifejezés (évek, relatív
// kifejezések, ついたち, はたち, 午前 / 午後) választós. A haladás kifejezésenként a japán globalStats.datetime-ban;
// egy kifejezés 3 egymás utáni helyes válasz után begyakorolt; a válaszok a napi naplóba kerülnek, és a nap tanult
// nap. Gépelésnél a súgó előbb azt mutatja, rendhagyó-e az olvasat, aztán az első két kanát; a súgós helyes
// válasz nem visz közelebb a begyakoroláshoz.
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
import { DT_CATEGORIES, DT_ITEMS } from './data.js';
import { dtAccepted, dtBuildOptions, dtBuildable, dtCategory, dtDiagnose, dtExplain, dtItem, dtItemsIn, dtMatch, dtOptions } from './engine.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const ROUND_SIZE = 10;
const MASTER_STREAK = 3;
const ROUNDS_KEPT = 40;
const AUTO_NEXT_MS = 1000;
const CAT_IDS = DT_CATEGORIES.map(c => c.id);
const DEFAULT_CATS = DT_CATEGORIES.filter(c => c.on).map(c => c.id);
const INPUTS = { choice: 'Választós', build: 'Építés', type: 'Gépelés' };
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const BULB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';

/* ── Haladás és beállítások ──────────────────────────────── */

function dtData() {
  const gs = appData.japanese.globalStats;
  if (!gs.datetime) gs.datetime = { items: {}, totals: {}, rounds: [] };
  return gs.datetime;
}
const itemStats = id => appData.japanese.globalStats.datetime?.items?.[id] || null;
function levelOf(id) {
  const s = itemStats(id);
  if (!s || !(s.c + s.w)) return 'new';
  if (s.s >= MASTER_STREAK) return 'mastered';
  return s.s > 0 ? 'learning' : 'bad';
}

function dtOpts() {
  const o = { cats: DEFAULT_CATS, input: 'choice', ...(appData.japanese.practiceOptions?.datetime || {}) };
  o.cats = (Array.isArray(o.cats) ? o.cats : DEFAULT_CATS).filter(id => CAT_IDS.includes(id));
  if (!o.cats.length) o.cats = DEFAULT_CATS;
  if (!INPUTS[o.input]) o.input = 'choice';
  return o;
}
function setDtOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.datetime = { ...dtOpts(), ...patch };
  saveSettings();
}

// hinted: súgóval: helyesnek számít, de a sorozat nem nő
function recordDatetimeAnswer(id, ok, hinted = false) {
  const item = dtItem(id);
  if (!item) return { justMastered: false };
  const d = dtData();
  const prev = d.items[id] || { s: 0, c: 0, w: 0 };
  d.items[id] = { s: ok ? (prev.s || 0) + (hinted ? 0 : 1) : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1), t: todayKey() };
  const tot = d.totals[item.cat] || { c: 0, w: 0 };
  d.totals[item.cat] = { c: tot.c + (ok ? 1 : 0), w: tot.w + (ok ? 0 : 1) };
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

// A kiválasztott kategóriák kifejezései a gyengébbek elöl, kategóriánként legfeljebb néhány; Építésnél az
// építhetők előnyben
function buildQuestions(opts = dtOpts(), count = ROUND_SIZE) {
  const cats = opts.cats.filter(c => dtItemsIn(c).length);
  if (!cats.length) return [];
  const pool = DT_ITEMS.filter(i => cats.includes(i.cat));
  const bonus = i => (opts.input === 'build' && dtBuildable(i) ? 2 : 0);
  const ordered = pool.map(i => ({ i, s: needScore(i.id) + bonus(i) + Math.random() * 1.5 })).sort((a, b) => b.s - a.s).map(x => x.i);
  const perCat = Math.max(3, Math.ceil(count / cats.length) + 1);
  const used = new Map();
  const out = [];
  for (const item of ordered) {
    const k = used.get(item.cat) || 0;
    if (k >= perCat) continue;
    used.set(item.cat, k + 1);
    out.push({ id: item.id, item });
    if (out.length >= count) break;
  }
  return shuffle(out);
}

/* ── A Dátum és idő képernyő ─────────────────────────────── */

function openDatetimeScreen() { showScreen('datetime'); }
function datetimeScreenBack() { openPracticeModules(); } // V13.155: a Gyakorlás Modulok nézetébe

function toggleDtCategory(cat) {
  if (!CAT_IDS.includes(cat)) return;
  const list = dtOpts().cats;
  const next = list.includes(cat) ? list.filter(x => x !== cat) : [...list, cat];
  if (!next.length) { showToast('Legalább egy kategória kell.'); return; }
  setDtOpts({ cats: CAT_IDS.filter(x => next.includes(x)) });
  renderDatetimeScreen();
}
function setDatetimeInput(v) { if (INPUTS[v]) { setDtOpts({ input: v }); renderDatetimeScreen(); } }

function masteredCount() {
  const d = appData.japanese.globalStats.datetime;
  return d ? Object.keys(d.items || {}).filter(id => dtItem(id) && levelOf(id) === 'mastered').length : 0;
}

function progressHtml() {
  const d = appData.japanese.globalStats.datetime;
  if (!d || !Object.keys(d.totals || {}).length) return '';
  const rows = DT_CATEGORIES.filter(k => d.totals[k.id]).map(k => {
    const t = d.totals[k.id];
    const n = t.c + t.w;
    return `
      <div class="perf-row">
        <span class="perf-name"><span>${escHtml(k.name)}</span><small>${n} válasz</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${Math.round((t.c / n) * 100)}%</span>
      </div>`;
  }).join('');
  return `
    <section class="pf-section" aria-labelledby="dt-prog">
      <h2 class="pf-title" id="dt-prog">Haladás kategóriánként</h2>
      <p class="pf-text">${masteredCount()} kifejezés begyakorolt (${MASTER_STREAK} egymás után helyes).</p>
      ${rows}
    </section>`;
}

// Az olvasatok táblázata (a NihonCore szókártyái helyett): kategóriánként nyitható, a rendhagyók kiemelve
function refHtml(cats) {
  return cats.map(cat => {
    const k = dtCategory(cat);
    const items = dtItemsIn(cat);
    const rows = items.map(i => `<li class="${i.irregular ? 'is-irr' : ''}"><b lang="ja">${escHtml(i.kanji)}</b><span><span lang="ja">${escHtml(i.kana)}${i.alt ? ` · ${escHtml(i.alt.kana)}` : ''}</span><small>${escHtml(i.hu)}</small></span></li>`).join('');
    return `
      <details class="cn-ref dt-ref">
        <summary><span><b>${escHtml(k.name)}</b> · <span lang="ja">${escHtml(k.hint)}</span></span>${CHEVRON}</summary>
        <div class="cn-ref-body">
          <ul class="dt-list" aria-label="${escHtml(k.name)}: olvasatok">${rows}</ul>
        </div>
      </details>`;
  }).join('');
}

function renderDatetimeScreen() {
  const body = $('dt-body');
  if (!body) return;
  if (!isJa()) {
    if ($('dt-sub')) $('dt-sub').innerHTML = '';
    body.innerHTML = '<p class="lt-note">A dátum és idő gyakorló a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  const o = dtOpts();
  const items = o.cats.reduce((s, c) => s + dtItemsIn(c).length, 0);
  const n = Math.min(ROUND_SIZE, buildQuestions(o, 10000).length);
  if ($('dt-sub')) $('dt-sub').innerHTML = `<span><b>${o.cats.length}</b> kategória</span><span><b>${items}</b> kifejezés</span>`;
  const chip = k => {
    const on = o.cats.includes(k.id);
    return `<button type="button" class="cj-group dt-chip${on ? ' is-on' : ''}" aria-pressed="${on}" onclick="toggleDtCategory('${k.id}')">
      <span class="cj-group-check" aria-hidden="true">${on ? CHECK : ''}</span>
      <span class="cj-group-text"><b>${escHtml(k.name)}</b><span lang="ja">${escHtml(k.hint)}</span></span>
      <span class="cj-group-lesson">${dtItemsIn(k.id).length} elem</span>
    </button>`;
  };
  const seg = `<div class="segmented" role="radiogroup" aria-label="Válaszadás">${Object.entries(INPUTS).map(([k, name]) => `<button role="radio" class="${o.input === k ? 'active' : ''}" aria-checked="${o.input === k}" onclick="setDatetimeInput('${k}')">${name}</button>`).join('')}</div>`;
  const inputNote = {
    choice: 'Négy olvasat közül választasz; a rossz lehetőségek a rendhagyó kifejezés „szabályos” alakja (よんがつ) és a kategória más olvasatai.',
    build: 'Előbb a számrészt, aztán az egységet választod (し + がつ). Az évek, a relatív kifejezések és az egy szóból álló alakok (ついたち, はたち) választósak.',
    type: 'Romajival gépelsz, alatta élőben látszik a kana (shigatsu → しがつ); kanával is beírhatod. A súgó előbb azt mutatja, rendhagyó-e, aztán az első két kanát.'
  }[o.input];
  body.innerHTML = `${roundResumeHtml('datetime')}
    <section class="pf-section" aria-labelledby="dt-cats">
      <h2 class="pf-title" id="dt-cats">Kategóriák</h2>
      <p class="pf-text cj-note">A dátumok és az idő kifejezései sok rendhagyó olvasattal: 4月 しがつ, 1日 ついたち, 4時 よじ, 1分 いっぷん.</p>
      <div class="cj-groups dt-cats">${DT_CATEGORIES.map(chip).join('')}</div>
    </section>
    <section class="pf-section" aria-labelledby="dt-input">
      <h2 class="pf-title" id="dt-input">Válaszadás</h2>
      ${seg}
      <p class="pf-text cj-note">${inputNote}</p>
    </section>
    <section class="pf-section" aria-labelledby="dt-ref">
      <h2 class="pf-title" id="dt-ref">Olvasatok</h2>
      <p class="pf-text cj-note">A kiválasztott kategóriák kifejezései; a kiemeltek rendhagyók.</p>
      <div class="cn-refs">${refHtml(o.cats)}</div>
    </section>
    ${progressHtml()}
    <div class="kana-start">
      <button class="cta-learn cta-compact" onclick="startDatetimeRound()" ${n ? '' : 'disabled'}>
        <span class="cta-main">${n ? `Kör indítása · ${n} kérdés` : 'Nincs gyakorolható kifejezés'}</span>
      </button>
    </div>`;
}

// A Gyakorlás fül belépő sora (japán módban mindig)
function datetimeEntryHtml() {
  if (!isJa()) return '';
  const mastered = masteredCount();
  // V13.154: modulkártya (a NihonCore Modulok oldalának mintájára)
  return moduleCardHtml({
    cls: 'datetime-entry-btn', onclick: 'openDatetimeScreen()', icon: '時', tone: 'violet', phase: 'Naptár és óra', title: 'Dátum és idő',
    desc: 'Hónapok, napok, időpontok és évek, sok rendhagyó olvasattal.',
    meta: mastered ? `${mastered} kifejezés begyakorolva · ${DT_ITEMS.length} kifejezés` : `JLPT N5 · ${DT_ITEMS.length} kifejezés`
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let D = null;
let _timer = null;

function startDatetimeRound(over = null) {
  if (!isJa()) return false;
  const o = over ? { ...dtOpts(), ...over } : dtOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  const items = buildQuestions(o);
  if (!items.length) { showToast('Nincs gyakorolható kifejezés.'); return false; }
  return run(items, o.input);
}

function run(items, input) {
  clearTimeout(_timer);
  closeRound('datetime'); // V13.171: új kör indul, a félbehagyott a körök közé kerül
  D = { items, input, idx: 0, answers: [], mastered: [], saved: false, cur: null };
  showScreen('datetimequiz');
  $('screen-datetime-quiz')?.classList.remove('is-end');
  renderQuestion();
  return true;
}

const TARGET = { choice: 'hogyan mondod?', build: 'rakd össze az olvasatot', type: 'írd be az olvasatot' };

function buildHtml(c) {
  const b = c.build;
  const len = Math.max(...b.parts.map(p => [...p].length));
  const piece = (cls, i, text, fn) => `<button type="button" class="cj-piece ${cls}" data-i="${i}" aria-pressed="false" onclick="${fn}(${i})"><span lang="ja">${escHtml(text)}</span></button>`;
  return `
    <div class="cj-build dt-build" role="group" aria-label="Építés">
      <p class="cj-build-label">1. Szám</p>
      <div class="cj-build-row cj-build-stems${len > 3 ? ' is-long' : ''}${len > 4 ? ' is-xlong' : ''}">${b.parts.map((p, i) => piece('dt-part', i, p, 'datetimeBuildPart')).join('')}</div>
      <p class="cj-build-label">2. Egység</p>
      <div class="cj-build-row cj-build-sufs">${b.units.map((u, i) => piece('dt-unit', i, u, 'datetimeBuildUnit')).join('')}</div>
      <div class="cj-build-bottom">
        <p class="cj-build-preview" id="dtq-build-preview" aria-live="polite">${buildPreview(c)}</p>
        <button type="button" class="kq-check" id="dtq-build-check" onclick="datetimeBuildCheck()" disabled>Ellenőrzés</button>
      </div>
    </div>`;
}
function buildPreview(c) {
  const a = c.pick.part !== null ? c.build.parts[c.pick.part] : '…';
  const u = c.pick.unit !== null ? c.build.units[c.pick.unit] : '…';
  return `<span lang="ja">${escHtml(a)}</span><span class="cj-plus">+</span><span lang="ja">${escHtml(u)}</span>`;
}

function renderQuestion() {
  const q = D.items[D.idx];
  const total = D.items.length;
  const fill = $('dtq-fill');
  if (fill) fill.style.transform = `scaleX(${D.idx / total})`;
  const count = $('dtq-count');
  if (count) count.textContent = `${D.idx + 1} / ${total}`;
  // Építésnél a nem építhető kifejezés választós
  const build = D.input === 'build' ? dtBuildOptions(q.item) : null;
  const mode = D.input === 'build' ? (build ? 'build' : 'choice') : D.input;
  const opts = mode === 'choice' ? dtOptions(q.item) : [];
  D.cur = { q, mode, typed: mode === 'type', options: opts, build, pick: { part: null, unit: null }, done: false, t0: now(), hint: 0 };
  const answerArea = mode === 'choice'
    ? `<div class="kq-options cq-options" role="group" aria-label="Lehetőségek">${opts.map((o, i) => `
        <button type="button" class="kq-opt is-kana cq-opt" data-i="${i}" lang="ja" onclick="datetimePick(${i})">${escHtml(o)}</button>`).join('')}
      </div>`
    : mode === 'build'
      ? buildHtml(D.cur)
      : `<form class="kq-type cq-type" onsubmit="datetimeSubmitTyped(event)" autocomplete="off">
        <input id="dtq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="romaji vagy kana" aria-label="Az olvasat" oninput="datetimePreview()">
        <button type="submit" class="kq-check">Ellenőrzés</button>
      </form>
      <div class="kana-preview cq-preview" id="dtq-preview" aria-live="polite"></div>`;
  const k = dtCategory(q.item.cat);
  const long = [...q.item.kanji].length > 4;
  $('dtq-body').innerHTML = `
    <div class="kq-card cq-card dt-card">
      <p class="kq-kind">Dátum és idő · ${escHtml(k?.name || '')}</p>
      <div class="cq-dict"><span class="cq-word dt-word${long ? ' is-long' : ''}" lang="ja">${escHtml(q.item.kanji)}</span></div>
      <p class="cq-meaning">${escHtml(q.item.hu)}</p>
      <p class="cq-target"><span>→</span> <b>${TARGET[mode]}</b></p>
      <div class="cj-hints" id="dtq-hints" hidden></div>
      <div class="kq-feedback cq-feedback" id="dtq-feedback" aria-live="polite"></div>
    </div>
    <div class="cj-tools">
      ${mode === 'type' ? `<button type="button" class="kq-dunno cj-hint-btn" id="dtq-hint" onclick="datetimeHint()">${BULB}<span>Súgó</span></button>` : ''}
      <button type="button" class="kq-dunno" id="dtq-dunno" onclick="datetimeDontKnow()">Nem tudom</button>
    </div>
    ${answerArea}
    <div class="next-bar" id="dtq-next" hidden><button class="next-btn" onclick="datetimeNext()">Tovább ${ARROW}</button></div>`;
  if (mode === 'type') setTimeout(() => $('dtq-input')?.focus({ preventScroll: true }), 30);
}

// Súgó (gépelésnél): először, rendhagyó-e az olvasat, másodszorra az első két kana
function datetimeHint() {
  const c = D?.cur;
  if (!c || c.done || c.mode !== 'type' || c.hint >= 2) return;
  c.hint++;
  const box = $('dtq-hints');
  if (box) {
    box.hidden = false;
    const kind = c.q.item.irregular ? 'rendhagyó' : 'szabályos';
    box.innerHTML = `<p><span>Olvasat</span> <b>${kind}</b></p>${c.hint > 1 ? ` <p><span>Eleje</span> <b lang="ja">${escHtml([...c.q.item.kana].slice(0, 2).join(''))}…</b></p>` : ''}`;
  }
  if (c.hint >= 2) $('dtq-hint')?.setAttribute('disabled', '');
  $('dtq-input')?.focus({ preventScroll: true });
}

// Építés: a számrész és az egység kiválasztása, ellenőrzés
function pickPiece(kind, i) {
  const c = D?.cur;
  if (!c || c.done || c.mode !== 'build') return;
  i = Number(i);
  const list = kind === 'part' ? c.build.parts : c.build.units;
  if (!(i >= 0 && i < list.length)) return;
  c.pick[kind] = i;
  document.querySelectorAll(`#dtq-body .dt-${kind}`).forEach(b => {
    const on = Number(b.dataset.i) === i;
    b.classList.toggle('is-picked', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const prev = $('dtq-build-preview');
  if (prev) prev.innerHTML = buildPreview(c);
  const check = $('dtq-build-check');
  if (check) check.disabled = c.pick.part === null || c.pick.unit === null;
}
function datetimeBuildPart(i) { pickPiece('part', i); }
function datetimeBuildUnit(i) { pickPiece('unit', i); }
function datetimeBuildCheck() {
  const c = D?.cur;
  if (!c || c.done || c.mode !== 'build' || c.pick.part === null || c.pick.unit === null) return;
  answer(c.build.parts[c.pick.part] + c.build.units[c.pick.unit]);
}

function datetimePreview() {
  const input = $('dtq-input');
  const prev = $('dtq-preview');
  if (!input || !prev) return;
  prev.textContent = /[a-z]/i.test(input.value) ? toKanaInput(input.value) : '';
}

// Szöveg, benne a japán részek (しがつ, 4月) szó közben nem törnek
const JA_RUN = /[0-9]*[぀-ヿ㐀-鿿][぀-ヿ㐀-鿿]*/g;
const jaHtml = t => escHtml(t).replace(JA_RUN, m => `<span lang="ja" class="dt-ja">${m}</span>`);
const diffHtml = (chars, cls) => chars.map(x => (x.ok ? escHtml(x.ch) : `<mark class="${cls}">${escHtml(x.ch)}</mark>`)).join('');

// A válasz kiértékelése. given: a választott / összerakott / beírt olvasat (gépelésnél romaji vagy kana; Nem
// tudomnál null). Jó az elfogadott olvasat (a második helyes olvasat is), gépelésnél az adat romajija is.
function answer(given) {
  const c = D?.cur;
  if (!c || c.done) return;
  c.done = true;
  const { q } = c;
  const item = q.item;
  const raw = given == null ? '' : String(given);
  const givenKana = c.typed ? toKanaInput(raw) : raw;
  const hit = given == null ? null : dtMatch(item, givenKana, c.typed ? raw : '');
  const ok = !!hit;
  const right = hit || item.kana;
  const hinted = ok && c.hint > 0;
  const res = recordDatetimeAnswer(q.id, ok, hinted);
  if (res.justMastered) D.mastered.push(q);
  c.shown = right;
  D.answers.push({ q, ok, ms: now() - c.t0, given, right, hinted });
  storeRound('datetime'); // V13.172: a kör állása válaszonként
  const accepted = dtAccepted(item);
  document.querySelectorAll('#dtq-body .cq-opt').forEach(b => {
    const o = c.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(accepted.includes(o) ? 'is-correct' : o === given ? 'is-wrong' : 'is-dim');
  });
  if (c.mode === 'build') {
    const mark = (kind, list, want) => document.querySelectorAll(`#dtq-body .dt-${kind}`).forEach(b => {
      const i = Number(b.dataset.i);
      const picked = c.pick[kind] === i;
      b.disabled = true;
      b.classList.remove('is-picked');
      b.classList.add((ok ? picked : list[i] === want) ? 'is-correct' : picked ? 'is-wrong' : 'is-dim');
    });
    mark('part', c.build.parts, c.build.a);
    mark('unit', c.build.units, c.build.b);
  }
  const input = $('dtq-input');
  if (input) { input.disabled = true; input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  document.querySelectorAll('#dtq-body .kq-check').forEach(b => b.setAttribute('disabled', ''));
  $('dtq-dunno')?.setAttribute('disabled', '');
  $('dtq-hint')?.setAttribute('disabled', '');
  const diag = ok || !givenKana ? null : dtDiagnose(item, givenKana);
  const diff = !ok && c.typed && /^[ぁ-ゖー]+$/.test(givenKana) && givenKana !== right ? charDiff(givenKana, right) : null;
  const rule = dtExplain(item);
  const other = accepted.find(k => k !== right);
  const fb = $('dtq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${hinted ? ' · súgóval' : res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'} <b lang="ja">${diff ? diffHtml(diff.right, 'cj-add') : escHtml(right)}</b> <span class="cq-fb-kanji" lang="ja">${escHtml(item.kanji)}</span></span>
        <button type="button" class="kq-speak" onclick="speakDatetime()" aria-label="Felolvasás: ${escHtml(right)}">${SPEAKER}</button>
      </div>
      ${other ? `<p class="cj-alt">A <b lang="ja">${escHtml(other)}</b> is jó.</p>` : ''}
      ${ok ? '' : `
      ${diff ? `<p class="cj-yours"><span>Te</span> <b lang="ja">${diffHtml(diff.given, 'cj-del')}</b></p>` : ''}
      ${diag ? `<p class="cj-diag"><b>${escHtml(diag.title)}.</b> ${jaHtml(diag.text)}</p>` : ''}
      ${!rule || diag?.text === rule ? '' : `<p class="gq-fb-watch">${jaHtml(rule)}</p>`}`}`;
  }
  if (ok) {
    _timer = setTimeout(datetimeNext, other ? AUTO_NEXT_MS * 2 : AUTO_NEXT_MS);
  } else {
    const next = $('dtq-next');
    if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
  }
}

function datetimePick(i) {
  const c = D?.cur;
  if (!c || c.done || c.mode !== 'choice') return;
  const o = c.options[Number(i)];
  if (o !== undefined) answer(o);
}
function datetimeSubmitTyped(e) {
  e?.preventDefault?.();
  const c = D?.cur;
  if (!c || c.done || !c.typed) return;
  const raw = $('dtq-input')?.value || '';
  if (!raw.trim()) { $('dtq-input')?.focus(); return; }
  answer(raw.trim());
}
function datetimeDontKnow() { if (D?.cur && !D.cur.done) answer(null); }
// Válasz előtt a kifejezés olvasata, utána a helyes (vagy a válaszként elfogadott) alak
function speakDatetime() {
  const c = D?.cur;
  if (c) speakWord(c.done && c.shown ? c.shown : c.q.item.kana, false);
}

function datetimeNext() {
  clearTimeout(_timer);
  if (!D || !D.cur?.done) return;
  D.idx++;
  if (D.idx >= D.items.length) { finish(); return; }
  renderQuestion();
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a félbehagyott kör ugyanilyen sora a mentett állásában)
const roundEntry = () => ({ date: todayKey(), total: D.answers.length, correct: D.answers.filter(a => a.ok).length, ms: Math.round(D.answers.reduce((s, a) => s + a.ms, 0)) });
function pushRound(entry) {
  const d = dtData();
  d.rounds = [...(d.rounds || []), entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!D || D.saved || !D.answers.length) return;
  D.saved = true;
  pushRound(roundEntry());
}

// Kategóriánként (ha a körben több kategória volt)
function breakdownHtml(answers) {
  const by = new Map();
  answers.forEach(a => {
    const k = dtCategory(a.q.item.cat);
    const r = by.get(k.id) || { k, c: 0, n: 0 };
    r.n++;
    if (a.ok) r.c++;
    by.set(k.id, r);
  });
  if (by.size < 2) return '';
  const rows = DT_CATEGORIES.filter(k => by.has(k.id)).map(k => by.get(k.id)).map(r => `
    <div class="perf-row">
      <span class="perf-name"><span>${escHtml(r.k.name)}</span><small>${r.c} / ${r.n} helyes</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${r.c / r.n})"></span></span>
      <span class="perf-pct">${Math.round((r.c / r.n) * 100)}%</span>
    </div>`).join('');
  return `
      <section class="cj-breakdown" aria-labelledby="dt-bd">
        <h2 class="detail-title" id="dt-bd">Kategóriánként</h2>
        ${rows}
      </section>`;
}

function finish() {
  saveRound();
  clearRound('datetime'); // V13.171: a kör véget ért, nincs mit folytatni
  const total = D.answers.length;
  const correct = D.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const p = total ? correct / total : 0;
  const ms = D.answers.reduce((s, a) => s + a.ms, 0);
  const misses = D.answers.filter(a => !a.ok);
  D.misses = misses.map(a => a.q);
  const fill = $('dtq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-datetime-quiz')?.classList.add('is-end');
  const row = ({ q }) => `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(q.item.kanji)} → ${escHtml(q.item.kana)}</span><span class="re-err-kind">${escHtml(q.item.hu)}</span></span><span class="re-err-meaning">${jaHtml(dtExplain(q.item))}</span></li>`;
  const path = pathRoundEnd('datetime', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="datetimeRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startDatetimeRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="datetimeQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startDatetimeRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="datetimeQuizDone()">Vissza</button>`;
  $('dtq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Dátum és idő · ${total} kérdés</p>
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
      ${breakdownHtml(D.answers)}
      ${D.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Begyakorolt ebben a körben · ${D.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${D.mastered.map(q => `<li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(q.item.kanji)} → ${escHtml(q.item.kana)}</span></span><span class="re-err-meaning">${escHtml(q.item.hu)}</span></li>`).join('')}</ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(row).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  D.cur = null;
}

function datetimeRetryWrong() {
  if (!D?.misses?.length) return;
  run(shuffle(D.misses), D.input);
}
function datetimeQuizDone() { D = null; showScreen(pathActive('datetime') ? 'path' : 'datetime'); }
// Kilépés a kör közben: a válaszok már mentve vannak; V13.171: a kör állása az eszközre kerül, és a képernyő tetejéről
// folytatható (a tanulási útról indított kör nem: az a körök közé kerül félbehagyva)
function quitDatetimeQuiz() {
  clearTimeout(_timer);
  if (D && !$('screen-datetime-quiz')?.classList.contains('is-end')) {
    leaveRound('datetime');
  }
  datetimeQuizDone();
}

/* ── V13.171: a félbehagyott kör (core/round-runs.js) ────── */

// Egy kérdés az azonosítójából (ha a kifejezés már nincs meg, null)
const qOf = id => { const item = dtItem(id); return item ? { id: item.id, item } : null; };

function datetimeSnapshot() {
  if (!D || D.saved || !D.answers.length || $('screen-datetime-quiz')?.classList.contains('is-end')) return null;
  const next = D.cur?.done ? D.idx + 1 : D.idx; // a megválaszolt (a Továbbra váró) kérdés után
  return {
    entry: roundEntry(),
    where: { done: next, total: D.items.length },
    resume: {
      ids: D.items.map(q => q.id), input: D.input, idx: next,
      answers: D.answers.map(a => ({ id: a.q.id, ok: !!a.ok, ms: Math.round(a.ms || 0), given: a.given ?? null, right: a.right, hinted: !!a.hinted })),
      mastered: D.mastered.map(q => q.id)
    }
  };
}

function resumeDatetimeRound(d) {
  if (!isJa() || !d || !Array.isArray(d.ids) || !d.ids.length || !Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.ids.length) return false;
  const items = d.ids.map(qOf);
  const answered = Array.isArray(d.answers) ? d.answers : [];
  const answers = answered.map(a => { const q = qOf(a?.id); return q ? { q, ok: !!a.ok, ms: Number(a.ms) || 0, given: a.given ?? null, right: a.right, hinted: !!a.hinted } : null; });
  const mastered = (d.mastered || []).map(qOf);
  if (!items.every(Boolean) || !answers.every(Boolean) || !mastered.every(Boolean)) return false;
  clearTimeout(_timer);
  D = { items, input: INPUTS[d.input] ? d.input : 'choice', idx: d.idx, answers, mastered, saved: false, cur: null };
  showScreen('datetimequiz');
  $('screen-datetime-quiz')?.classList.remove('is-end');
  if (D.idx >= D.items.length) finish(); else renderQuestion();
  return true;
}

registerRoundModule('datetime', {
  screen: 'datetimequiz', place: 'a Dátum és idő oldalán', snapshot: datetimeSnapshot, commit: pushRound, resume: resumeDatetimeRound, current: () => D?.cur,
  render: () => { if (document.body?.dataset.screen === 'datetime') renderDatetimeScreen(); }
});

const datetimeQuizState = () => D;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'datetimequiz' || !D || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitDatetimeQuiz(); return; }
    const c = D.cur;
    if (!c) return;
    if (!c.done && c.mode === 'choice' && /^[1-4]$/.test(e.key)) { e.preventDefault(); datetimePick(Number(e.key) - 1); return; }
    if (c.done && e.key === 'Enter') { e.preventDefault(); datetimeNext(); }
  });
}

export {
  buildQuestions as buildDatetimeQuestions, datetimeBuildCheck, datetimeBuildPart, datetimeBuildUnit, datetimeDontKnow, datetimeEntryHtml, datetimeHint, datetimeNext, datetimePick,
  datetimePreview, datetimeQuizDone, datetimeQuizState, datetimeRetryWrong, datetimeScreenBack, datetimeSubmitTyped, levelOf as datetimeLevel, openDatetimeScreen, quitDatetimeQuiz,
  recordDatetimeAnswer, renderDatetimeScreen, run as runDatetimeItems, setDatetimeInput, speakDatetime, startDatetimeRound, toggleDtCategory
};
