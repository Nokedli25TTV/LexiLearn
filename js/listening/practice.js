// LexiLearn – listening/practice.js (V13.158)
// Hallás & Kiejtés japán módban, a NihonCore Hallás & Kiejtés moduljából: a Gyakorlás Modulok nézetének
// alképernyője (#screen-listening) és a kör (#screen-listening-quiz). A képernyőn a NihonCore lobbija: mód
// (Felismerés: meghallgatod, és négyből választasz; Diktálás: leírod romajival; Mondatok: egész mondat természetes
// tempóban), lejátszási tempó (Kezdő 0,75×, Haladó 0,9×, Profi 1,0×; a tempó csak a lejátszás sebessége, a készlet
// mindig a teljes 134 hanganyag), a kör hossza (5, 8, 15 vagy 30 kártya; alapból 8, mint a NihonCore-ban) és az
// adaptív gyakorlás (a gyenge hangcsapdák hanganyagai gyakrabban jönnek, legalább 10 válasz után; a hibázott kártya
// a kör vége felé visszatér; ha nehéz, lassul a tempó). A kártyán a Lejátszás és a Lassan gomb (0,6×, mondatnál
// 0,75×); a hang nem indul magától. A válasz után a hiba felismerése (hosszú magánhangzó, kis っ, mora, hibás
// felismerés), diktálásnál a mora-bontás (fent a beírt, lent a helyes), a helyes alak és a jelentés. A Mondatok mód
// készlete (1065 mondat, mondat/listening.json) a mód első kiválasztásakor töltődik be. A NihonCore pontszáma, sorozata
// és lejátszásszáma a kör végén is látszik. A haladás kártyánként és módonként a japán globalStats.listening-ben (a
// NihonCore profilja: válaszok, leghosszabb sorozat, lejátszások, hangcsapda-hibák is); egy kártya 3 egymás utáni
// helyes válasz után begyakorolt; a válaszok a napi naplóba kerülnek, és a nap tanult nap.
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
import { AUDIO_CATEGORIES, AUDIO_LESSONS, PRO_COUNT, PRO_HASH, PRO_LEVELS, PRO_URL, AUDIO_TIERS } from './data.js';
import { ADAPTIVE_MIN, LISTENING_MODES, AUDIO_TRAPS, categoryName, choiceOptions, classifyDictation, diagnoseChoice, errorOf, lessonWeight, nextPenalty, pickQueue, playSpeed, pointsFor, romajiToKana, tierOf } from './engine.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const MASTER_STREAK = 3;
const ROUNDS_KEPT = 40;
const COUNTS = [5, 8, 15, 30];
const PRO_LEVEL_ORDER = ['N5', 'N4', 'N3'];
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const PLAY = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';
const fmtSpeed = s => `${Number.isInteger(s) ? `${s},0` : String(s).replace('.', ',')}×`; // 0,6× · 0,75× · 1,0×

/* ── A Mondatok mód mondatai ─────────────────────────────── */

let _pro = null;
let _loading = null;
let _loadFailed = false;
function loadProSentences() {
  if (_pro) return Promise.resolve(_pro);
  if (_loading) return _loading;
  _loadFailed = false;
  _loading = fetch(`${PRO_URL}?v=${PRO_HASH}`)
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(list => { _pro = Array.isArray(list) ? list : []; _loading = null; return _pro; })
    .catch(e => { _loading = null; _loadFailed = true; throw e; });
  return _loading;
}

/* ── Haladás és beállítások ──────────────────────────────── */

function lsData() {
  const gs = appData.japanese.globalStats;
  if (!gs.listening) gs.listening = {};
  const d = gs.listening;
  d.items = d.items || {};
  d.totals = d.totals || {};
  d.groups = d.groups || {};
  d.traps = { long_vowel: 0, sokuon: 0, mora: 0, ...(d.traps || {}) };
  d.best = d.best || 0;
  d.replays = d.replays || 0;
  d.rounds = d.rounds || [];
  return d;
}
const itemKey = (mode, id) => `${mode}|${id}`;
const attemptsOf = d => Object.values(d?.totals || {}).reduce((s, t) => s + t.c + t.w, 0);
const masteredCount = d => Object.values(d?.items || {}).filter(s => s.s >= MASTER_STREAK).length;

function lsOpts() {
  const o = { mode: 'recognition', tier: 'beginner', count: 8, adaptive: false, ...(appData.japanese.practiceOptions?.listening || {}) };
  if (!LISTENING_MODES[o.mode]) o.mode = 'recognition';
  if (!AUDIO_TIERS.some(t => t.id === o.tier)) o.tier = 'beginner';
  if (!COUNTS.includes(o.count)) o.count = 8;
  o.adaptive = !!o.adaptive;
  return o;
}
function setLsOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.listening = { ...lsOpts(), ...patch };
  saveSettings();
}

// Egy válasz: a kártya sorozata, a mód és a csoport (kategória vagy mondatnál a szint) eredménye, a hangcsapda-hiba,
// a lejátszások és a leghosszabb sorozat; a nap tanult nap, a válasz a napi naplóba kerül
function recordListeningAnswer(mode, item, ok, { code = null, replays = 0, streak = 0 } = {}) {
  const d = lsData();
  const key = itemKey(mode, item.id);
  const prev = d.items[key] || { s: 0, c: 0, w: 0 };
  d.items[key] = { s: ok ? (prev.s || 0) + 1 : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1), t: todayKey() };
  const bump = (obj, k) => { const t = obj[k] || { c: 0, w: 0 }; obj[k] = { c: t.c + (ok ? 1 : 0), w: t.w + (ok ? 0 : 1) }; };
  bump(d.totals, mode);
  bump(d.groups, mode === 'pro' ? item.jlpt : item.category);
  if (!ok && code && code in d.traps) d.traps[code]++;
  d.replays += replays;
  d.best = Math.max(d.best, streak);
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
  return { justMastered: ok && d.items[key].s === MASTER_STREAK };
}

/* ── A kör kártyái ───────────────────────────────────────── */

// Felismerésnél kártyánként négy lehetőség; adaptív módban (legalább 10 válasz után) a hangcsapdák szerint súlyozva
function buildListeningRound(o = lsOpts(), pro = _pro) {
  if (o.mode === 'pro') return pickQueue(pro || [], o.count).map(item => ({ item }));
  const d = appData.japanese.globalStats.listening;
  const weights = o.adaptive && attemptsOf(d) >= ADAPTIVE_MIN ? AUDIO_LESSONS.map(l => lessonWeight(l, d.traps)) : null;
  return pickQueue(AUDIO_LESSONS, o.count, { weights }).map(item => (o.mode === 'recognition' ? { item, options: choiceOptions(item) } : { item }));
}

/* ── A Hallás & Kiejtés képernyő ─────────────────────────── */

function openListeningScreen() { _loadFailed = false; showScreen('listening'); }
function listeningScreenBack() { openPracticeModules(); }
function setListeningMode(v) { if (LISTENING_MODES[v]) { setLsOpts({ mode: v }); renderListeningScreen(); } }
function setListeningTier(v) { if (AUDIO_TIERS.some(t => t.id === v)) { setLsOpts({ tier: v }); renderListeningScreen(); } }
function setListeningCount(v) { const n = Number(v); if (COUNTS.includes(n)) { setLsOpts({ count: n }); renderListeningScreen(); } }
function toggleListeningAdaptive() { setLsOpts({ adaptive: !lsOpts().adaptive }); renderListeningScreen(); }

const MODE_NOTES = {
  recognition: 'Meghallgatod, és négy lehetőség közül választasz. A minimális pár másik tagja (ビル és ビール, きて és きって) mindig a lehetőségek közt van.',
  dictation: 'Meghallgatod, és leírod romajival (alatta élőben látszik a kana; kanával is beírhatod). Hibánál a mora-bontás mutatja, hol tér el.',
  pro: `Egész mondat természetes tempóban (a nyelvtani minták ${PRO_COUNT} példamondata), romajival írod le; a magyar fordítás segít. A partikulákat írhatod kiejtés szerint (wa, o, e).`
};

function progressHtml() {
  const d = appData.japanese.globalStats.listening;
  const total = attemptsOf(d);
  if (!total) return '';
  const correct = Object.values(d.totals).reduce((s, t) => s + t.c, 0);
  const rows = Object.keys(LISTENING_MODES).filter(m => d.totals[m]).map(m => {
    const t = d.totals[m];
    const n = t.c + t.w;
    return `
      <div class="perf-row">
        <span class="perf-name"><span>${LISTENING_MODES[m]}</span><small>${n} válasz</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${Math.round((t.c / n) * 100)}%</span>
      </div>`;
  }).join('');
  const traps = Object.entries(AUDIO_TRAPS).map(([k, name]) => `<li><span>${escHtml(name)}</span> <b>${d.traps?.[k] || 0}</b></li>`).join('');
  return `
    <section class="pf-section" aria-labelledby="ls-prog">
      <h2 class="pf-title" id="ls-prog">Haladás</h2>
      <p class="pf-text">${total} válasz, ${Math.round((correct / total) * 100)}% helyes. Leghosszabb sorozat: ${d.best || 0}. ${masteredCount(d)} kártya begyakorolt (${MASTER_STREAK} egymás után helyes).</p>
      ${rows}
      <p class="cj-sublabel">Hibák hangcsapdánként</p>
      <ul class="ls-traps">${traps}</ul>
    </section>`;
}

function renderListeningScreen() {
  const body = $('ls-body');
  if (!body) return;
  const sub = $('ls-sub');
  if (!isJa()) {
    if (sub) sub.innerHTML = '';
    body.innerHTML = '<p class="lt-note">A Hallás & Kiejtés a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  const o = lsOpts();
  const pro = o.mode === 'pro';
  if (sub) sub.innerHTML = `<span><b>${AUDIO_LESSONS.length}</b> hanganyag</span><span><b>${PRO_COUNT}</b> mondat</span>`;
  // a Mondatok mód mondatai: az első kiválasztáskor töltődnek be (hibánál nincs magától újabb kérés)
  if (pro && !_pro && !_loading && !_loadFailed) {
    const again = () => { if (document.body?.dataset.screen === 'listening') renderListeningScreen(); };
    loadProSentences().then(again, again);
  }
  const seg = (label, entries, cur, fn) => `<div class="segmented" role="radiogroup" aria-label="${label}">${entries.map(([k, name]) => `<button role="radio" class="${cur === k ? 'active' : ''}" aria-checked="${cur === k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  const tier = tierOf(o.tier);
  const unit = pro ? 'mondat' : 'kártya';
  let cta;
  if (pro && !_pro) {
    cta = _loadFailed
      ? `<p class="lt-note">A mondatok most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p><button type="button" class="btn-quiet ls-retry" onclick="openListeningScreen()">Újra</button>`
      : '<button class="cta-learn cta-compact" disabled><span class="cta-main">Mondatok betöltése</span></button>';
  } else {
    cta = `<button class="cta-learn cta-compact" onclick="startListeningRound()"><span class="cta-main">Kör indítása · ${o.count} ${unit}</span></button>`;
  }
  body.innerHTML = `${roundResumeHtml('listening')}
    <section class="pf-section" aria-labelledby="ls-mode">
      <h2 class="pf-title" id="ls-mode">Mód</h2>
      ${seg('Mód', Object.entries(LISTENING_MODES), o.mode, 'setListeningMode')}
      <p class="pf-text cj-note">${MODE_NOTES[o.mode]}</p>
    </section>
    <section class="pf-section" aria-labelledby="ls-tier">
      <h2 class="pf-title" id="ls-tier">Lejátszási tempó</h2>
      ${pro
        ? `<p class="pf-text cj-note">Mondatoknál mindig természetes tempó (1,0×), a Lassan gomb 0,75×: a lassítás a mondat dallamát rontaná. Szintenként: ${PRO_LEVEL_ORDER.map(l => `${l} ${PRO_LEVELS[l] || 0}`).join(', ')} mondat.</p>`
        : `${seg('Lejátszási tempó', AUDIO_TIERS.map(t => [t.id, t.name]), o.tier, 'setListeningTier')}
      <p class="pf-text cj-note">${escHtml(tier.name)}: ${escHtml(tier.sub)}. A tempó csak a lejátszás sebessége, mindig a teljes készleten gyakorolsz; a Lassan gomb ${fmtSpeed(playSpeed({ slow: true }))}.</p>`}
      <p class="pf-text cj-note">A hang a Google felolvasójából jön; az első lejátszás kicsit késhet.</p>
    </section>
    <section class="pf-section" aria-labelledby="ls-count">
      <h2 class="pf-title" id="ls-count">Kör hossza</h2>
      ${seg(`${pro ? 'Mondatok' : 'Kártyák'} száma egy körben`, COUNTS.map(c => [String(c), String(c)]), String(o.count), 'setListeningCount')}
      <p class="pf-text cj-note">Ennyi ${unit} egy körben.</p>
    </section>
    <section class="pf-section" aria-labelledby="ls-adapt">
      <h2 class="pf-title" id="ls-adapt">Adaptív gyakorlás</h2>
      <button class="pf-toggle" role="switch" aria-checked="${o.adaptive}" aria-describedby="ls-adapt-text" onclick="toggleListeningAdaptive()">
        <span>Adaptív gyakorlás</span>
        <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      </button>
      <p class="pf-text cj-note" id="ls-adapt-text">A gyenge hangcsapdáidat gyakrabban hozza (legalább ${ADAPTIVE_MIN} megválaszolt kártya után), a hibázott kártyát a kör vége felé visszahozza, és lassítja a tempót, ha nehéz.</p>
    </section>
    ${progressHtml()}
    <div class="kana-start">${cta}</div>`;
}

// A Modulok nézet kártyája (japán módban mindig)
function listeningEntryHtml() {
  if (!isJa()) return '';
  const mastered = masteredCount(appData.japanese.globalStats.listening);
  return moduleCardHtml({
    cls: 'listening-entry-btn', onclick: 'openListeningScreen()', icon: '聴', tone: 'rose', phase: 'Hallás', title: 'Hallás & Kiejtés',
    desc: 'Hosszú magánhangzó, kis っ és mora: felismerés, diktálás, mondatok.',
    meta: mastered ? `${mastered} kártya begyakorolva · ${AUDIO_LESSONS.length} hanganyag` : `${AUDIO_LESSONS.length} hanganyag · ${PRO_COUNT} mondat`
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let R = null;

function startListeningRound(over = null) {
  if (!isJa()) return false;
  const o = over ? { ...lsOpts(), ...over } : lsOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  if (o.mode === 'pro' && !_pro) { renderListeningScreen(); return false; }
  const cards = buildListeningRound(o);
  if (!cards.length) { showToast('Nincs gyakorolható kártya.'); return false; }
  return run(cards, o);
}

function run(cards, o = lsOpts()) {
  closeRound('listening'); // V13.171: új kör indul, a le nem zárt kör a körök közé kerül
  R = { cards, mode: o.mode, tier: o.tier, adaptive: o.adaptive, idx: 0, answers: [], mastered: [], saved: false, cur: null, score: 0, streak: 0, best: 0, penalty: 0 };
  showScreen('listeningquiz');
  $('screen-listening-quiz')?.classList.remove('is-end');
  renderCard();
  return true;
}

const kindLine = item => (R.mode === 'pro' ? [LISTENING_MODES.pro, item.jlpt, item.label] : [LISTENING_MODES[R.mode], categoryName(item.category)]).join(' · ');

function renderCard() {
  const card = R.cards[R.idx];
  const { item } = card;
  const total = R.cards.length;
  const fill = $('lsq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / total})`;
  const count = $('lsq-count');
  if (count) count.textContent = `${R.idx + 1} / ${total}`;
  speakWord(''); // az előző kártya hangja ne szóljon tovább
  const typed = R.mode !== 'recognition';
  R.cur = { card, item, typed, done: false, replays: 0, slow: false, failed: false, t0: now() };
  const slowSpeed = playSpeed({ pro: R.mode === 'pro', slow: true });
  const answerArea = typed
    ? `<form class="kq-type cq-type ls-type" onsubmit="listeningSubmit(event)" autocomplete="off">
        <input id="lsq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="${R.mode === 'pro' ? 'pl. ame ga futtara, uchi ni imasu' : 'pl. tooka'}" aria-label="${R.mode === 'pro' ? 'A mondat romajival' : 'Amit hallottál, romajival'}" oninput="listeningPreview()">
        <button type="submit" class="kq-check" id="lsq-check">Ellenőrzés</button>
      </form>
      <div class="kana-preview cq-preview" id="lsq-preview" aria-live="polite"></div>`
    : `<div class="ls-options" role="group" aria-label="Lehetőségek">${card.options.map((o, i) => `
        <button type="button" class="kq-opt ls-opt" data-i="${i}" onclick="listeningPick(${i})"><span class="ls-opt-jp" lang="ja">${escHtml(o.lesson.text)}</span><small>${escHtml(o.lesson.hu)}</small></button>`).join('')}
      </div>`;
  $('lsq-body').innerHTML = `
    <div class="kq-card cq-card ls-card">
      <p class="kq-kind">${escHtml(kindLine(item))}</p>
      ${R.mode === 'pro' ? `<p class="ls-context"><span>Magyarul</span> ${escHtml(item.hu)}</p>` : ''}
      <div class="ls-audio">
        <button type="button" class="ls-play is-pulse" id="lsq-play" onclick="listeningPlay()">${PLAY}<span>Lejátszás</span></button>
        <button type="button" class="ls-slow" id="lsq-slow" onclick="listeningPlay(true)">Lassan <small>${fmtSpeed(slowSpeed)}</small></button>
      </div>
      <p class="ls-replays" id="lsq-replays" aria-live="polite"></p>
      <p class="ls-fallback" id="lsq-fallback" hidden></p>
      <p class="ls-prompt">${R.mode === 'recognition' ? 'Mit hallottál?' : R.mode === 'pro' ? 'Írd le romajival a teljes mondatot' : 'Írd le romajival, amit hallottál'}</p>
      <div class="kq-feedback cq-feedback ls-feedback" id="lsq-feedback" aria-live="polite"></div>
    </div>
    <div class="cj-tools">
      <button type="button" class="kq-dunno" id="lsq-dunno" onclick="listeningDontKnow()">Nem tudom</button>
    </div>
    ${answerArea}
    <div class="next-bar" id="lsq-next" hidden><button class="next-btn" onclick="listeningNext()">${R.idx + 1 >= total ? 'Eredmények' : 'Tovább'} ${ARROW}</button></div>`;
  if (typed) setTimeout(() => $('lsq-input')?.focus({ preventScroll: true }), 60);
}

function audioFailed() {
  const c = R?.cur;
  if (!c) return;
  c.failed = true;
  const fb = $('lsq-fallback');
  if (fb) { fb.hidden = false; fb.innerHTML = `A hang most nem érhető el. A szöveg: <b lang="ja">${escHtml(c.item.text)}</b>`; }
  ['lsq-play', 'lsq-slow', 'lsq-replay'].forEach(id => $(id)?.setAttribute('disabled', ''));
}

// Lejátszás (slow: lassan); adaptív módban a nehézség lassítja a normál tempót
function listeningPlay(slow = false) {
  const c = R?.cur;
  if (!c || c.failed) return;
  const speed = playSpeed({ pro: R.mode === 'pro', slow: !!slow, tier: R.tier, penalty: R.adaptive ? R.penalty : 0 });
  if (slow) c.slow = true;
  c.replays++;
  const info = $('lsq-replays');
  if (info) info.textContent = c.replays > 1 ? `${c.replays}× lejátszva` : '';
  $('lsq-play')?.classList.remove('is-pulse');
  const card = c;
  speakWord(c.item.text, false, { speed, onError: () => { if (R?.cur === card) audioFailed(); } });
}
// A válasz után: újra a kártya tempójával (nem számít lejátszásnak)
function listeningReplay() {
  const c = R?.cur;
  if (!c || c.failed) return;
  const card = c;
  speakWord(c.item.text, false, { speed: playSpeed({ pro: R.mode === 'pro', tier: R.tier }), onError: () => { if (R?.cur === card) audioFailed(); } });
}

function listeningPreview() {
  const input = $('lsq-input');
  const prev = $('lsq-preview');
  if (!input || !prev) return;
  prev.textContent = /[a-z]/i.test(input.value) ? romajiToKana(input.value.trim()) : '';
}

// **X** → kiemelés; {correct} a helyes, {chosen} a választott vagy beírt alak (a hibák szövegei HTML nélkül)
function errorHtml(code, item, chosen) {
  const e = errorOf(code);
  const fill = {
    correct: `<b lang="ja" class="ls-ok">${escHtml(item.text)}</b>`,
    chosen: chosen ? `<b lang="ja" class="ls-bad">${escHtml(chosen)}</b>` : '?',
    romaji: escHtml(item.romaji),
    meaning: escHtml(item.hu)
  };
  // a jelentés saját írásjele után nem kell még egy pont („beszél..”)
  const msg = escHtml(e.message).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{(correct|chosen|romaji|meaning)\}/g, (_, k) => fill[k]).replace(/([.?!…])\.$/, '$1');
  return `<p class="cj-diag"><b>${escHtml(e.title)}.</b> ${msg}</p>`;
}

// Mora-bontás oszloponként (fent a beírt, lent a helyes), hogy hosszú mondatnál is egymás alatt maradjanak
function diffHtml(ops) {
  if (!ops.length) return '';
  const cell = (t, cls) => `<span class="${cls}" lang="ja">${t ? escHtml(t) : '·'}</span>`;
  const cols = ops.map(op => {
    const top = op.type === 'del' ? cell('', 'is-gap') : cell(op.user, op.type === 'eq' ? 'is-eq' : op.type === 'sub' ? 'is-sub' : 'is-ins');
    const bottom = op.type === 'ins' ? cell('', 'is-gap') : cell(op.ans, op.type === 'eq' ? 'is-eq' : op.type === 'sub' ? 'is-ok' : 'is-miss');
    return `<span class="ls-col">${top}${bottom}</span>`;
  }).join('');
  return `<div class="ls-diff"><p class="ls-diff-key">Mora-bontás: fent a beírt, lent a helyes</p><div class="ls-cols">${cols}</div></div>`;
}

// A válasz: choice (a választott lehetőség), raw (a beírt), vagy egyik sem (Nem tudom)
function answer({ choice = null, raw = null } = {}) {
  const c = R?.cur;
  if (!c || c.done) return;
  c.done = true;
  const { item, card } = c;
  let diag;
  if (choice) {
    const d = diagnoseChoice(item, choice.lesson);
    diag = { ok: d.match, code: d.code, chosen: choice.lesson.text, ops: [] };
  } else if (raw != null) {
    const d = classifyDictation(raw, item.text);
    diag = { ok: d.match, code: d.code, chosen: d.kana, ops: d.ops };
  } else {
    diag = { ok: false, code: 'wrong_choice', chosen: '', ops: [], dunno: true };
  }
  const { ok } = diag;
  const points = ok ? pointsFor(R.mode, c.replays) : 0;
  R.score += points;
  R.streak = ok ? R.streak + 1 : 0;
  R.best = Math.max(R.best, R.streak);
  const res = recordListeningAnswer(R.mode, item, ok, { code: diag.code, replays: c.replays, streak: R.streak });
  if (res.justMastered) R.mastered.push(item);
  R.answers.push({ item, ok, code: diag.code, chosen: diag.chosen, replays: c.replays, points, ms: now() - c.t0 });
  // adaptív: a tempó igazítása, a hibázott kártya egyszer visszatér (két kártyával később)
  if (R.adaptive) {
    R.penalty = nextPenalty(R.penalty, ok);
    if (!ok && !card.again) R.cards.splice(Math.min(R.idx + 3, R.cards.length), 0, { ...card, again: true });
  }
  storeRound('listening'); // V13.172: a kör állása válaszonként (az adaptív ismétlés kártyájával)
  document.querySelectorAll('#lsq-body .ls-opt').forEach(b => {
    const o = card.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(o.correct ? 'is-correct' : choice && o === choice ? 'is-wrong' : 'is-dim');
  });
  const input = $('lsq-input');
  if (input) { input.disabled = true; input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  $('lsq-check')?.setAttribute('disabled', '');
  $('lsq-dunno')?.setAttribute('disabled', '');
  const count = $('lsq-count');
  if (count) count.textContent = `${R.idx + 1} / ${R.cards.length}`;
  const fb = $('lsq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'} <b lang="ja">${escHtml(item.text)}</b></span>
        <button type="button" class="kq-speak" id="lsq-replay" onclick="listeningReplay()" aria-label="Hallgasd újra: ${escHtml(item.text)}"${c.failed ? ' disabled' : ''}>${SPEAKER}</button>
      </div>
      ${ok || diag.code !== 'wrong_choice' ? `<p class="ls-meaning"><span>${escHtml(item.romaji)}</span> ${escHtml(item.hu)}</p>` : ''}
      ${ok ? '' : `${errorHtml(diag.code, item, diag.chosen)}${diffHtml(diag.ops)}`}`;
  }
  const next = $('lsq-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

function listeningPick(i) {
  const c = R?.cur;
  if (!c || c.done || c.typed) return;
  const o = c.card.options[Number(i)];
  if (o) answer({ choice: o });
}
function listeningSubmit(e) {
  e?.preventDefault?.();
  const c = R?.cur;
  if (!c || c.done || !c.typed) return;
  const raw = ($('lsq-input')?.value || '').trim();
  if (!raw) { $('lsq-input')?.focus(); return; }
  answer({ raw });
}
function listeningDontKnow() { if (R?.cur && !R.cur.done) answer(); }

function listeningNext() {
  if (!R || !R.cur?.done) return;
  R.idx++;
  if (R.idx >= R.cards.length) { finish(); return; }
  renderCard();
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

// A kör sora a körök közé (befejezéskor; a le nem zárt kör ugyanilyen sora a mentett állásában)
const roundEntry = () => ({ date: todayKey(), mode: R.mode, total: R.answers.length, correct: R.answers.filter(a => a.ok).length, score: R.score, ms: Math.round(R.answers.reduce((s, a) => s + a.ms, 0)) });
function pushRound(entry) {
  const d = lsData();
  d.rounds = [...d.rounds, entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!R || R.saved || !R.answers.length) return;
  R.saved = true;
  pushRound(roundEntry());
}

// Kategóriánként (mondatnál szintenként), mint a NihonCore összesítője
function breakdownHtml(answers) {
  const pro = R.mode === 'pro';
  const by = new Map();
  answers.forEach(a => {
    const k = pro ? a.item.jlpt : a.item.category;
    const r = by.get(k) || { k, c: 0, n: 0 };
    r.n++;
    if (a.ok) r.c++;
    by.set(k, r);
  });
  const order = pro ? PRO_LEVEL_ORDER : AUDIO_CATEGORIES.map(c => c.id);
  const rows = [...by.values()].sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)).map(r => `
    <div class="perf-row">
      <span class="perf-name"><span>${escHtml(pro ? r.k : categoryName(r.k))}</span><small>${r.c} / ${r.n} helyes</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${r.c / r.n})"></span></span>
      <span class="perf-pct">${Math.round((r.c / r.n) * 100)}%</span>
    </div>`).join('');
  return `
      <section class="cj-breakdown" aria-labelledby="ls-bd">
        <h2 class="detail-title" id="ls-bd">${pro ? 'Szintenként' : 'Kategóriánként'}</h2>
        ${rows}
      </section>`;
}

function finish() {
  saveRound();
  clearRound('listening'); // V13.171: a kör véget ért
  speakWord('');
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const p = total ? correct / total : 0;
  const replays = R.answers.reduce((s, a) => s + a.replays, 0);
  const ms = R.answers.reduce((s, a) => s + a.ms, 0);
  // a hibásak kártyánként egyszer (az adaptív ismétlés miatt egy kártya kétszer is szerepelhet)
  const seen = new Set();
  const misses = R.answers.filter(a => !a.ok && !seen.has(a.item.id) && seen.add(a.item.id));
  R.misses = misses.map(a => a.item);
  const fill = $('lsq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-listening-quiz')?.classList.add('is-end');
  const unit = R.mode === 'pro' ? 'mondat' : 'kártya';
  const row = a => `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(a.item.text)}</span><span class="re-err-kind">${escHtml(a.item.romaji)}${a.chosen ? ` · nem <span lang="ja">${escHtml(a.chosen)}</span>` : ''}</span></span><span class="re-err-meaning">${escHtml(a.item.hu)} · ${escHtml(errorOf(a.code).title)}</span></li>`;
  const path = pathRoundEnd('listening', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="listeningRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} ${unit}</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startListeningRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="listeningQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startListeningRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="listeningQuizDone()">Vissza</button>`;
  $('lsq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Hallás & Kiejtés · ${LISTENING_MODES[R.mode]} · ${total} ${unit} · ${fmtSecs(ms)}</p>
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
        <div class="kpi"><dt class="kpi-label">Lejátszás</dt><dd class="kpi-value">${replays}×</dd></div>
      </dl>
      ${breakdownHtml(R.answers)}
      ${R.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Begyakorolt ebben a körben · ${R.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${R.mastered.map(i => `<li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(i.text)}</span><span class="re-err-kind">${escHtml(i.romaji)}</span></span><span class="re-err-meaning">${escHtml(i.hu)}</span></li>`).join('')}</ul>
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

function listeningRetryWrong() {
  if (!R?.misses?.length) return;
  const o = { ...lsOpts(), mode: R.mode, tier: R.tier, adaptive: R.adaptive };
  const items = pickQueue(R.misses, R.misses.length);
  run(items.map(item => (o.mode === 'recognition' ? { item, options: choiceOptions(item) } : { item })), o);
}
function listeningQuizDone() { R = null; showScreen(pathActive('listening') ? 'path' : 'listening'); }
function quitListeningQuiz() {
  speakWord('');
  if (R && !$('screen-listening-quiz')?.classList.contains('is-end')) leaveRound('listening'); // V13.172: a kör állása az eszközre, a modul képernyőjéről folytatható
  listeningQuizDone();
}

const listeningQuizState = () => R;

/* ── V13.171, V13.172: a félbehagyott kör (core/round-runs.js) ── */
// A mentés kártyánként a hanganyag (a Mondatok módban a mondat) azonosítóját, Felismerésnél a négy lehetőség
// sorrendjét, és az adaptív ismétlés beszúrt kártyáit őrzi; a válaszoknál a hibát, a választottat, a lejátszások
// számát és az időt. A pont, a sorozat és az adaptív tempó a válaszokból számolódik újra. A megválaszolatlan kártya
// lejátszásszáma nullázódik. A Mondatok mód mondatai a folytatás előtt töltődnek be.
const isEnded = () => !!$('screen-listening-quiz')?.classList.contains('is-end');
const shortText = (v, max) => (typeof v === 'string' && v.length <= max ? v : null);

function listeningSnapshot() {
  if (!R || R.saved || !R.answers.length || isEnded()) return null;
  const next = R.cur?.done ? R.idx + 1 : R.idx; // a megválaszolt (a Továbbra váró) kártya után
  return {
    entry: roundEntry(),
    where: { done: next, total: R.cards.length },
    title: LISTENING_MODES[R.mode],
    resume: {
      mode: R.mode, tier: R.tier, adaptive: !!R.adaptive, idx: next,
      cards: R.cards.map(c => ({ id: c.item.id, ...(c.options ? { opts: c.options.map(o => o.lesson.id) } : {}), ...(c.again ? { again: true } : {}) })),
      answers: R.answers.map(a => ({ ok: !!a.ok, code: a.code ?? null, chosen: a.chosen || '', replays: a.replays || 0, ms: Math.round(a.ms || 0) })),
      mastered: R.mastered.map(i => i.id)
    }
  };
}

function resumeListeningRound(d) {
  if (!isJa() || !d || !LISTENING_MODES[d.mode] || !Array.isArray(d.cards) || !d.cards.length || d.cards.length > 70 || !Array.isArray(d.answers)) return false;
  if (!Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.cards.length || d.answers.length !== d.idx) return false;
  const pro = d.mode === 'pro';
  if (pro && !_pro) return false;
  const pool = new Map((pro ? _pro : AUDIO_LESSONS).map(i => [i.id, i]));
  const lessons = new Map(AUDIO_LESSONS.map(l => [l.id, l]));
  const cards = d.cards.map(c => {
    const item = c && pool.get(c.id);
    if (!item) return null;
    const card = { item };
    if (d.mode === 'recognition') {
      const opts = Array.isArray(c.opts) && c.opts.length === 4 ? c.opts.map(id => lessons.get(id)) : null;
      if (!opts || !opts.every(Boolean) || new Set(c.opts).size !== 4 || !c.opts.includes(item.id)) return null;
      card.options = opts.map(l => ({ lesson: l, correct: l.id === item.id }));
    }
    if (c.again === true) card.again = true;
    return card;
  });
  if (!cards.every(Boolean)) return false;
  const answers = d.answers.map((a, n) => {
    const replays = a ? intIn(a.replays, 0, 999) : null;
    const ms = Number(a?.ms);
    const chosen = a ? shortText(a.chosen, 400) : null;
    if (!a || replays === null || !Number.isFinite(ms) || ms < 0 || chosen === null || (a.code !== null && !shortText(a.code, 40))) return null;
    const ok = !!a.ok;
    return { item: cards[n].item, ok, code: a.code, chosen, replays, points: ok ? pointsFor(d.mode, replays) : 0, ms };
  });
  if (!answers.every(Boolean)) return false;
  const adaptive = d.adaptive === true;
  const ids = new Set(cards.map(c => c.item.id));
  const { streak, best } = streakOf(answers.map(a => a.ok));
  speakWord('');
  R = {
    cards, mode: d.mode, tier: AUDIO_TIERS.some(t => t.id === d.tier) ? d.tier : AUDIO_TIERS[0].id, adaptive, idx: d.idx, answers,
    mastered: [...new Set((Array.isArray(d.mastered) ? d.mastered : []).filter(id => ids.has(id)))].map(id => pool.get(id)),
    saved: false, cur: null, score: answers.reduce((n, a) => n + a.points, 0), streak, best,
    penalty: adaptive ? answers.reduce((p, a) => nextPenalty(p, a.ok), 0) : 0
  };
  showScreen('listeningquiz');
  $('screen-listening-quiz')?.classList.remove('is-end');
  if (R.idx >= R.cards.length) finish(); else renderCard();
  return true;
}

registerRoundModule('listening', {
  screen: 'listeningquiz', place: 'a Hallás & Kiejtés oldalán', snapshot: listeningSnapshot, commit: pushRound, resume: resumeListeningRound,
  load: d => (d?.mode === 'pro' ? loadProSentences() : null),
  current: () => R?.cur,
  render: () => { if (document.body?.dataset.screen === 'listening') renderListeningScreen(); }
});

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'listeningquiz' || !R || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitListeningQuiz(); return; }
    const c = R.cur;
    if (!c) return;
    if (!c.done && !c.typed && /^[1-4]$/.test(e.key)) { e.preventDefault(); listeningPick(Number(e.key) - 1); return; }
    if (c.done && e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); listeningNext(); }
  });
}

export {
  buildListeningRound, listeningDontKnow, listeningEntryHtml, listeningNext, listeningPick, listeningPlay, listeningPreview, listeningQuizDone, listeningQuizState, listeningReplay,
  listeningRetryWrong, listeningScreenBack, listeningSubmit, loadProSentences, openListeningScreen, quitListeningQuiz, recordListeningAnswer, renderListeningScreen, run as runListeningCards,
  setListeningCount, setListeningMode, setListeningTier, startListeningRound, toggleListeningAdaptive
};
