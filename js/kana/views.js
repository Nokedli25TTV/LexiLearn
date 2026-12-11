// LexiLearn – kana/views.js (V13.139, V13.140)
// A Kana mód képernyői. A mód a japán nyelv Kana területe (V13.166: a fejléc területválasztójából); ilyenkor
// a Kezdőlap, a Gyakorlás és a Statisztika a saját kana nézetét mutatja (body.mode-kana), a szavas tartalom rejtve marad.
//  - Kezdőlap: a megtanult kanák sávja írásonként, a Gyakorlás gomb, alatta a kana-tábla (hiragana /
//    katakana); a cella színe a kana állapota. V13.140: koppintásra alulról a kana lapja nyílik: a vonássorrend
//    megrajzolódik, a jel felolvasódik, és innen indul a jel sorának írása.
//  - Gyakorlás: mit gyakorolsz (írás × csoport gyorsválasztó, egyenként a táblából), kérdésfajták (olvasás,
//    felismerés, V13.140-től írás, V13.162-től párosítás), válaszadás, sorrend, kérdésszám, Kör indítása.
//  - Kanák kiválasztása (alképernyő): a tábla kijelölő változata, soronként és csoportonként is.
//  - Statisztika: megtanultak, pontosság, állapot írásonként, kérdésfajtánként, a legtöbbet hibázott
//    kanák és a legutóbbi körök.
import { fmtDay, fmtDuration, fmtNum } from '../core/dates.js';
import { registerRoundModule, roundResumeHtml } from '../core/round-runs.js';
import { currentMode } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { mountStrokes, playStrokes, strokeFigureHtml, warmKanaStrokes } from '../features/strokes.js';
import { speakWord } from '../practice/tts.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { GROUPS, KANA, SCRIPTS, isWritable, kanaIn, kanaOf, rowOf } from './data.js';
import { KANA_ROUND, startKanaWriteRow } from './quiz.js';
import {
  COUNT_MAX, COUNT_MIN, DIRS, LEVELS, MASTER_STREAK, groupState, hardestKana, itemStats, kanaData, kanaOpts, levelCounts, levelOf,
  questionPool, selectedSet, setKanaOpts, setSelection, toggleChars
} from './store.js';

const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const LEVEL_NAME = Object.fromEntries(LEVELS.map(l => [l.key, l.name]));

const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const secs = ms => {
  const s = Math.round((ms || 0) / 1000);
  return s < 60 ? `${s} mp` : fmtDuration(s);
};
const dec = n => n.toLocaleString('hu-HU', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const isKana = () => currentMode === 'kana';

/* ── A tábla (állapot vagy kijelölés) ────────────────────── */

const levelClass = { mastered: 'lv-mastered', good: 'lv-learning', confirm: 'lv-learning', bad: 'lv-bad', new: '' };

function cellHtml(k, mode, sel) {
  if (mode === 'select') {
    const on = sel.has(k.char);
    return `<button type="button" class="kt-cell${on ? ' is-on' : ''}" aria-pressed="${on}" onclick="toggleKanaChar('${k.char}')"><span class="kt-kana" lang="ja">${k.char}</span><span class="kt-romaji">${escHtml(k.romaji)}</span></button>`;
  }
  const lvl = levelOf(k.char);
  return `<button type="button" class="kt-cell ${levelClass[lvl]}" onclick="openKanaInfo('${k.char}')" aria-haspopup="dialog" aria-label="${k.char}, ${escHtml(k.romaji)}, ${LEVEL_NAME[lvl].toLowerCase()}"><span class="kt-kana" lang="ja">${k.char}</span><span class="kt-romaji">${escHtml(k.romaji)}</span></button>`;
}

function rowToggleHtml(chars, label, sel) {
  const n = chars.filter(ch => sel.has(ch)).length;
  const st = n === 0 ? 'is-none' : n === chars.length ? 'is-all' : 'is-some';
  return `<button type="button" class="kt-rowbtn ${st}" aria-pressed="${n === chars.length}" aria-label="${escHtml(label)}: ${n === chars.length ? 'kijelölés törlése' : 'mind kijelölése'}" onclick="toggleKanaRow('${chars.join('')}')">${n === chars.length ? CHECK : ''}</button>`;
}

function kanaTableHtml(script, mode = 'status') {
  const sel = mode === 'select' ? selectedSet() : null;
  return GROUPS.map(g => {
    const list = kanaIn(script, g.key);
    const byPos = new Map(list.map(k => [`${k.row}:${k.col}`, k]));
    const cols = g.cols.length;
    const head = `<span></span>${g.cols.map(c => `<span class="kt-colh">${c}</span>`).join('')}${mode === 'select' ? '<span></span>' : ''}`;
    const rows = g.rows.map(([rowKey], r) => {
      const cells = g.cols.map((_, c) => { const k = byPos.get(`${r}:${c}`); return k ? cellHtml(k, mode, sel) : '<span class="kt-gap"></span>'; }).join('');
      const chars = list.filter(k => k.row === r).map(k => k.char);
      const label = `${rowKey ? `${rowKey}-` : ''}sor`;
      return `<span class="kt-rowh">${rowKey ? `${escHtml(rowKey)}–` : ''}</span>${cells}${mode === 'select' ? rowToggleHtml(chars, label, sel) : ''}`;
    }).join('');
    const gs = mode === 'select' ? groupState(script, g.key, sel) : null;
    const action = mode === 'select'
      ? `<button type="button" class="kt-groupbtn" onclick="toggleKanaRow('${list.map(k => k.char).join('')}')">${gs.state === 'all' ? 'Egyik sem' : 'Mind'}</button>`
      : '';
    return `
      <section class="kt-sec" aria-label="${escHtml(g.name)}">
        <div class="kt-sec-head"><h2 class="detail-title">${escHtml(g.name)} <span>${escHtml(g.sub)} · ${gs ? `${gs.n} / ` : ''}${list.length}</span></h2>${action}</div>
        <div class="kt-grid${mode === 'select' ? ' is-select' : ''}" style="--cols:${cols}">${head}${rows}</div>
      </section>`;
  }).join('');
}

function scriptTabsHtml(active, handler) {
  return Object.entries(SCRIPTS).map(([key, name]) => `<button role="tab" class="${active === key ? 'active' : ''}" aria-selected="${active === key}" onclick="${handler}('${key}')">${name}</button>`).join('');
}

/* ── Kezdőlap ────────────────────────────────────────────── */

function progressRowHtml(script) {
  const list = kanaIn(script);
  const m = list.filter(k => levelOf(k.char) === 'mastered').length;
  return `
    <div class="perf-row">
      <span class="perf-name">${SCRIPTS[script]}<small>${m} / ${list.length}</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${m / list.length})"></span></span>
      <span class="perf-pct">${pct(m, list.length)}%</span>
    </div>`;
}

function renderKanaHome() {
  const o = kanaOpts();
  const m = levelCounts().mastered;
  const qCount = Math.min(o.count, questionPool(o).length);
  warmKanaStrokes(); // az íráshoz és a vonássorrendhez: offline is meglegyen
  setHtml('kana-home', `
    <div class="kana-page">
      <header class="kana-head">
        <h1 class="page-title">Kana</h1>
        <p class="kana-sub">Hiragana és katakana, ${KANA.length} jel</p>
      </header>
      <section class="goal kana-progress${m === KANA.length ? ' is-done' : ''}" aria-label="Megtanult kanák">
        <div class="goal-head">
          <span class="goal-label">Megtanult</span>
          <span class="goal-count"><strong>${m}</strong> / ${KANA.length}</span>
        </div>
        <div class="kana-progress-rows">${progressRowHtml('h')}${progressRowHtml('k')}</div>
        <p class="kana-note">${MASTER_STREAK} egymás utáni helyes válasz után megtanult.</p>
      </section>
      <button class="cta-learn kana-cta" onclick="showScreen('dashboard')">
        <span class="cta-main">Gyakorlás</span>
        <span class="cta-sub">${o.sel.length ? `${o.sel.length} kana kiválasztva · ${qCount} kérdés` : 'Válaszd ki, mit gyakorolsz'}</span>
        <span class="cta-arrow" aria-hidden="true">${ARROW}</span>
      </button>
      <div class="segmented kana-tabs" role="tablist" aria-label="Írás">${scriptTabsHtml(o.table, 'setKanaTable')}</div>
      ${kanaTableHtml(o.table)}
      <ul class="kt-legend" aria-label="Jelmagyarázat">
        <li><i class="kt-sw lv-mastered"></i>Megtanult</li>
        <li><i class="kt-sw lv-learning"></i>Gyakorlás alatt</li>
        <li><i class="kt-sw lv-bad"></i>Legutóbb hibás</li>
        <li><i class="kt-sw"></i>Új</li>
      </ul>
      <p class="kana-note">Egy jelre koppintva megnézheted a vonássorrendjét, és gyakorolhatod a sora írását.</p>
    </div>`);
}

function setKanaTable(script) {
  if (!SCRIPTS[script]) return;
  setKanaOpts({ table: script });
  renderKanaHome();
}

function speakKana(ch) {
  if (kanaOf(ch)) speakWord(ch, false);
}

/* ── A kana lapja (V13.140): vonássorrend, kiejtés, a sor írása ── */

let _infoReturn = null;
const infoHost = () => document.getElementById('kana-info-modal');

function kanaInfoHtml(k) {
  const glyphs = [...k.char];
  const st = itemStats(k.char);
  const group = GROUPS.find(g => g.key === k.group);
  const row = rowOf(k.char).filter(x => isWritable(x.char));
  const status = st && (st.c + st.w)
    ? `${LEVEL_NAME[levelOf(k.char)]} · ${st.c} helyes, ${st.w} hibás válasz`
    : 'Még nem gyakoroltad';
  return `
    <div class="wi-head">
      <div class="wi-title">
        <div class="wi-word" id="kana-info-char" lang="ja">${k.char}</div>
        <div class="wi-sub">${escHtml(k.romaji)} · ${SCRIPTS[k.script]} · ${escHtml(group.name)}</div>
      </div>
      <button type="button" class="inspector-close" onclick="closeKanaInfo()" aria-label="Bezárás">×</button>
    </div>
    <div class="kinfo-strokes${glyphs.length > 1 ? ' is-pair' : ''}">${glyphs.map(strokeFigureHtml).join('')}</div>
    ${glyphs.length > 1 ? `<p class="kinfo-note">Két jelből áll: <span lang="ja">${glyphs[0]}</span> és egy kis <span lang="ja">${glyphs[1]}</span>, ami fele akkora, és a sor aljához igazodik.</p>` : ''}
    <div class="kinfo-meta">
      <button type="button" class="wr-tool kinfo-speak" onclick="speakKana('${k.char}')">${SPEAKER}<span>Kiejtés</span></button>
      <span class="kinfo-status">${escHtml(status)}</span>
    </div>
    ${row.length ? `<button type="button" class="hw-practice kinfo-write" onclick="writeKanaRow('${k.char}')">Írás gyakorlása · <span lang="ja">${row.map(x => x.char).join(' ')}</span></button>` : ''}`;
}

function openKanaInfo(ch) {
  const k = kanaOf(ch);
  const host = infoHost();
  if (!k || !host) return;
  if (!host.classList.contains('open')) _infoReturn = document.activeElement;
  setHtml('kana-info-body', kanaInfoHtml(k));
  host.classList.add('open');
  host.setAttribute('aria-hidden', 'false');
  // a vonások sorban: összevont hangnál a kis jel az első után jön
  host.querySelectorAll('#kana-info-body .ks').forEach((fig, i) => {
    const delay = 160 + i * 1500;
    fig.dataset.loadDelay = String(delay);
    mountStrokes(fig);
    playStrokes(fig, delay);
  });
  speakKana(ch);
  setTimeout(() => host.querySelector('.inspector-close')?.focus({ preventScroll: true }), 30);
}

function closeKanaInfo() {
  const host = infoHost();
  if (!host || !host.classList.contains('open')) return;
  host.classList.remove('open');
  host.setAttribute('aria-hidden', 'true');
  if (_infoReturn && document.contains(_infoReturn)) {
    try { _infoReturn.focus({ preventScroll: true }); } catch (e) { /* régi böngésző */ }
  }
  _infoReturn = null;
}
const isKanaInfoOpen = () => !!infoHost()?.classList.contains('open');

// A lapról: a jel sorának írása (a kör beállításaihoz nem nyúl)
function writeKanaRow(ch) {
  _infoReturn = null;
  closeKanaInfo();
  startKanaWriteRow(ch);
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isKanaInfoOpen()) { e.preventDefault(); closeKanaInfo(); }
  });
  document.addEventListener('click', e => {
    const host = infoHost();
    if (host && e.target === host && isKanaInfoOpen()) closeKanaInfo(); // a sötétített háttérre koppintva
  });
}

/* ── Gyakorlás fül ───────────────────────────────────────── */

function matrixHtml(sel) {
  const head = `<span></span>${Object.values(SCRIPTS).map(n => `<span class="kq-colh">${n}</span>`).join('')}`;
  const rows = GROUPS.map(g => `
    <span class="kq-rowh">${escHtml(g.name)}<small>${kanaIn('h', g.key).length}</small></span>
    ${Object.keys(SCRIPTS).map(s => {
    const st = groupState(s, g.key, sel);
    const inner = st.state === 'all' ? CHECK : st.state === 'some' ? `<span>${st.n} / ${st.total}</span>` : '';
    return `<button type="button" class="kq-cell is-${st.state}" aria-pressed="${st.state === 'all'}" aria-label="${SCRIPTS[s]}, ${escHtml(g.name)}: ${st.n} / ${st.total} kiválasztva" onclick="toggleKanaGroup('${s}', '${g.key}')">${inner}</button>`;
  }).join('')}`).join('');
  return `<div class="kq-matrix" role="group" aria-label="Gyorsválasztó">${head}${rows}</div>`;
}

function segHtml(id, label, items, active, handler) {
  return `<div class="segmented" id="${id}" role="radiogroup" aria-label="${label}">${items.map(([key, name]) => `<button role="radio" class="${active === key ? 'active' : ''}" aria-checked="${active === key}" onclick="${handler}('${key}')">${name}</button>`).join('')}</div>`;
}

function renderKanaPractice() {
  const o = kanaOpts();
  const sel = new Set(o.sel);
  const nh = o.sel.filter(ch => kanaOf(ch).script === 'h').length;
  const available = questionPool(o).length;
  const count = Math.min(o.count, available);
  const yoonPicked = o.sel.filter(ch => !isWritable(ch)).length;
  const dirToggle = (key, title, sub, ja = true) => `
    <button class="pf-toggle kana-dir" role="switch" aria-checked="${o.dirs.includes(key)}" onclick="toggleKanaDir('${key}')">
      <span>${title} <small${ja ? ' lang="ja"' : ''}>${sub}</small></span>
      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
    </button>`;
  setHtml('kana-practice', `
    <div class="kana-page kana-setup">
      <header class="kana-head">
        <h1 class="page-title">Gyakorlás</h1>
        <p class="kana-sub">Kana kör</p>
      </header>
      ${roundResumeHtml('kana')}
      <section class="pf-section" aria-labelledby="kp-scope">
        <h2 class="pf-title" id="kp-scope">Mit gyakorolsz</h2>
        ${matrixHtml(sel)}
        <p class="kana-sel-line"><b>${o.sel.length}</b> kana kiválasztva<span> · Hiragana ${nh} · Katakana ${o.sel.length - nh}</span></p>
        <button class="lesson-hard-btn kana-pick-btn" onclick="openKanaSelect()">
          <span class="lesson-hard-main">Egyenként a táblából</span>
          <span class="lesson-hard-sub">Jelenként, soronként vagy csoportonként</span>
          ${CHEVRON}
        </button>
      </section>
      <section class="pf-section" aria-labelledby="kp-dirs">
        <h2 class="pf-title" id="kp-dirs">Kérdések</h2>
        ${dirToggle('read', 'Olvasás', 'かな → romaji')}
        ${dirToggle('rec', 'Felismerés', 'romaji → かな')}
        ${dirToggle('match', 'Párosítás', 'かな ↔ romaji')}
        ${o.dirs.includes('match') ? '<p class="pf-text kana-seg-note">Öt jel és öt olvasat egy táblán: koppints egy jelre, aztán az olvasatára. Egy táblán nincs két azonos hangzású jel.</p>' : ''}
        ${dirToggle('write', 'Írás', 'romaji → rajzolva', false)}
        ${o.dirs.includes('write') ? `<p class="pf-text kana-seg-note">Ujjal rajzolod meg a jelet, vonásonként, a helyes sorrendben.${yoonPicked ? ' Az összevont hangok (きゃ, しゅ…) két jelből állnak, ezeket az írás kihagyja.' : ''}</p>` : ''}
      </section>
      <section class="pf-section" aria-labelledby="kp-input">
        <h2 class="pf-title" id="kp-input">Válaszadás</h2>
        ${segHtml('kana-input-seg', 'Válaszadás', [['choice', 'Választós'], ['type', 'Gépelés']], o.input, 'setKanaInput')}
        <p class="pf-text kana-seg-note">${o.input === 'type' ? 'Az olvasásnál a romajit gépeled be (a kunrei átírás is jó: si, tu, hu). A felismerés választós marad.' : 'Négy lehetőség közül választasz; a rossz válaszok között a hasonló alakú jelek is ott vannak.'}</p>
      </section>
      <section class="pf-section" aria-labelledby="kp-order">
        <h2 class="pf-title" id="kp-order">Sorrend</h2>
        ${segHtml('kana-order-seg', 'Sorrend', [['smart', 'Okos'], ['random', 'Véletlen']], o.order, 'setKanaOrder')}
        <p class="pf-text kana-seg-note">${o.order === 'smart' ? 'A hibázott, a még bizonytalan és az új kanák kerülnek előre, a megtanultak közül a régen látottak.' : 'A kiválasztott kanák véletlen sorrendben.'}</p>
      </section>
      <section class="pf-section" aria-labelledby="kp-count">
        <h2 class="pf-title" id="kp-count">Kérdések száma</h2>
        <div class="kana-stepper">
          <button type="button" class="kana-step" onclick="stepKanaCount(-5)" aria-label="Kevesebb kérdés" ${o.count <= COUNT_MIN ? 'disabled' : ''}>−</button>
          <span class="kana-count" aria-live="polite"><b>${count}</b><small>${available ? `${available} elérhető` : 'nincs kiválasztva'}</small></span>
          <button type="button" class="kana-step" onclick="stepKanaCount(5)" aria-label="Több kérdés" ${o.count >= COUNT_MAX ? 'disabled' : ''}>+</button>
        </div>
      </section>
      <div class="kana-start">
        <button class="cta-learn cta-compact" onclick="startKanaRound()" ${available ? '' : 'disabled'}>
          <span class="cta-main">${available ? `Kör indítása · ${count} kérdés` : o.sel.length ? 'Az összevont hangokat az írás kihagyja' : 'Válassz ki legalább egy kanát'}</span>
        </button>
      </div>
    </div>`);
}

function rerenderPractice() { if (isKana()) renderKanaPractice(); }

// V13.171: a félbehagyott kana kör (Elvetem után a Gyakorlás újrarajzolódik)
registerRoundModule('kana', { ...KANA_ROUND, render: rerenderPractice });

function toggleKanaGroup(script, group) {
  toggleChars(kanaIn(script, group).map(k => k.char));
  rerenderPractice();
}
function toggleKanaDir(dir) {
  if (!DIRS[dir]) return;
  const dirs = kanaOpts().dirs;
  const next = dirs.includes(dir) ? dirs.filter(d => d !== dir) : [...dirs, dir];
  if (!next.length) { showToast('Legalább egy kérdésfajta kell.'); return; }
  setKanaOpts({ dirs: Object.keys(DIRS).filter(d => next.includes(d)) });
  rerenderPractice();
}
function setKanaInput(v) { if (v === 'choice' || v === 'type') { setKanaOpts({ input: v }); rerenderPractice(); } }
function setKanaOrder(v) { if (v === 'smart' || v === 'random') { setKanaOpts({ order: v }); rerenderPractice(); } }
function stepKanaCount(delta) {
  const o = kanaOpts();
  const base = Math.min(o.count, Math.max(COUNT_MIN, questionPool(o).length));
  setKanaOpts({ count: Math.max(COUNT_MIN, Math.min(COUNT_MAX, Math.round((base + delta) / 5) * 5)) });
  rerenderPractice();
}

/* ── Kanák kiválasztása (alképernyő) ─────────────────────── */

function openKanaSelect() { showScreen('kanasel'); }
function kanaSelectBack() { showScreen('dashboard'); }

function renderKanaSelect() {
  const o = kanaOpts();
  const body = document.getElementById('ks-body');
  if (!body) return;
  if (!isKana()) {
    setHtml('ks-sub', '');
    body.innerHTML = '<p class="lt-note">A kanák kiválasztása a Kana módhoz tartozik. Válts Kana módra a fejlécben.</p>';
    return;
  }
  const nh = o.sel.filter(ch => kanaOf(ch).script === 'h').length;
  setHtml('ks-sub', `<span><b>${o.sel.length}</b> kana kiválasztva</span><span>Hiragana ${nh} · Katakana ${o.sel.length - nh}</span>`);
  body.innerHTML = `
    <div class="segmented kana-tabs" role="tablist" aria-label="Írás">${scriptTabsHtml(o.selTable, 'setKanaSelTable')}</div>
    ${kanaTableHtml(o.selTable, 'select')}
    <div class="kana-sel-done"><button class="hw-practice" onclick="kanaSelectBack()">Kész · ${o.sel.length} kana</button></div>`;
}
function setKanaSelTable(script) { if (SCRIPTS[script]) { setKanaOpts({ selTable: script }); renderKanaSelect(); } }
function toggleKanaChar(ch) { if (kanaOf(ch)) { toggleChars([ch]); renderKanaSelect(); } }
function toggleKanaRow(chars) {
  const list = [...String(chars)].reduce((acc, c) => {
    // az összevont hangok két karakteresek (きゃ): a kis ゃゅょ az előzőhöz tartozik
    if (/[ゃゅょャュョ]/.test(c) && acc.length) acc[acc.length - 1] += c; else acc.push(c);
    return acc;
  }, []).filter(ch => kanaOf(ch));
  if (!list.length) return;
  toggleChars(list);
  renderKanaSelect();
}

/* ── Statisztika ─────────────────────────────────────────── */

function distHtml(script) {
  const list = kanaIn(script);
  const c = levelCounts(list);
  const shades = { mastered: 'kd-4', good: 'kd-3', confirm: 'kd-2', bad: 'kd-1', new: 'kd-0' };
  const segs = LEVELS.filter(l => c[l.key]).map(l => `<span class="mat-seg ${shades[l.key]}" style="flex-grow:${c[l.key]}" title="${l.name}: ${c[l.key]}"></span>`).join('');
  return `
    <div class="kd-block">
      <div class="kd-head"><span class="kd-name">${SCRIPTS[script]}</span><span class="kd-count"><b>${c.mastered}</b> / ${list.length} megtanult</span></div>
      <div class="mat-bar kd-bar" role="img" aria-label="${SCRIPTS[script]}: ${LEVELS.map(l => `${l.name} ${c[l.key]}`).join(', ')}">${segs}</div>
      <ul class="kd-legend">${LEVELS.map(l => `<li><i class="mat-sw ${shades[l.key]}"></i>${l.name}<b>${c[l.key]}</b></li>`).join('')}</ul>
    </div>`;
}

function renderKanaStats() {
  const d = kanaData();
  const totals = d.totals || {};
  const sum = Object.values(totals).reduce((a, t) => ({ c: a.c + (t.c || 0), w: a.w + (t.w || 0), ms: a.ms + (t.ms || 0) }), { c: 0, w: 0, ms: 0 });
  const answers = sum.c + sum.w;
  const mastered = levelCounts().mastered;
  const kpi = (label, value, sub, unit = '') => `
    <div class="kpi"><dt class="kpi-label">${label}</dt><dd class="kpi-value">${value}${unit ? `<span class="kpi-unit">${unit}</span>` : ''}</dd>${sub ? `<dd class="kpi-sub">${sub}</dd>` : ''}</div>`;
  const kpis = `
    <dl class="kpi-strip kana-kpis">
      ${kpi('Megtanult', mastered, `${MASTER_STREAK} egymás után helyes`, `/ ${KANA.length}`)}
      ${kpi('Pontosság', answers ? `${pct(sum.c, answers)}%` : '–', answers ? `${fmtNum(sum.c)} helyes` : 'még nincs válasz')}
      ${kpi('Válaszok', fmtNum(answers), `${(d.rounds || []).length} kör`)}
      ${kpi('Idő', secs(sum.ms), answers ? `${dec(sum.ms / answers / 1000)} mp kérdésenként` : '')}
    </dl>`;
  if (!answers) {
    setHtml('kana-stats', `
      <div class="stats kana-stats">
        <header class="stats-head"><h1 class="page-title">Statisztika</h1><p class="stats-scope">Kana mód</p></header>
        ${kpis}
        <p class="lt-note">Még nincs kana-válasz. Az első kör után itt látszik, mi megy már és mi nem.</p>
      </div>`);
    return;
  }
  const accRows = ['h', 'k'].flatMap(s => Object.keys(DIRS).map(dir => [s, dir])).map(([s, dir]) => {
    const t = totals[`${s}-${dir}`];
    if (!t || !(t.c + t.w)) return '';
    const n = t.c + t.w;
    return `
      <div class="perf-row">
        <span class="perf-name">${SCRIPTS[s]} · ${DIRS[dir]}<small>${fmtNum(n)} válasz · ${dec(t.ms / n / 1000)} mp</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${pct(t.c, n)}%</span>
      </div>`;
  }).join('');
  const hard = hardestKana(10);
  const rounds = (d.rounds || []).slice(-8).reverse();
  setHtml('kana-stats', `
    <div class="stats kana-stats">
      <header class="stats-head"><h1 class="page-title">Statisztika</h1><p class="stats-scope">Kana mód</p></header>
      ${kpis}
      <section class="viz-card kana-viz" aria-labelledby="ks-dist">
        <h2 class="viz-title" id="ks-dist">Állapot</h2>
        ${distHtml('h')}${distHtml('k')}
      </section>
      ${accRows ? `<section class="viz-card kana-viz" aria-labelledby="ks-acc"><h2 class="viz-title" id="ks-acc">Pontosság kérdésfajtánként</h2>${accRows}</section>` : ''}
      ${hard.length ? `
      <section class="viz-card kana-viz" aria-labelledby="ks-hard">
        <h2 class="viz-title" id="ks-hard">Legtöbbet hibázott</h2>
        <ul class="re-err-list">${hard.map(h => `
          <li class="re-err"><span class="re-err-word" lang="ja">${h.ch}<span class="re-err-kind">${escHtml(kanaOf(h.ch).romaji)}</span></span><span class="re-err-meaning">${h.w} hiba · ${pct(h.w, h.w + h.c)}%</span></li>`).join('')}
        </ul>
        <button type="button" class="hw-practice" onclick="practiceHardestKana()">Gyakorlás ezekkel · ${hard.length} kana</button>
      </section>` : ''}
      ${rounds.length ? `
      <section class="viz-card kana-viz" aria-labelledby="ks-rounds">
        <h2 class="viz-title" id="ks-rounds">Legutóbbi körök</h2>
        ${rounds.map(r => `
          <div class="perf-row">
            <span class="perf-name">${escHtml(fmtDay(r.date))}<small>${r.total} kérdés${r.partial ? ' · félbehagyva' : ''} · ${secs(r.ms)}</small></span>
            <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${r.total ? r.correct / r.total : 0})"></span></span>
            <span class="perf-pct">${pct(r.correct, r.total)}%</span>
          </div>`).join('')}
      </section>` : ''}
    </div>`);
}

// A legtöbbet hibázott kanák lesznek a kijelöltek (okos sorrenddel), és a Gyakorlás fülre visz
function practiceHardestKana() {
  const hard = hardestKana(10).map(h => h.ch);
  if (!hard.length) return;
  setSelection(hard);
  setKanaOpts({ order: 'smart' });
  showScreen('dashboard');
  showToast(`${hard.length} kana kiválasztva. Indíthatod a kört.`);
}

export {
  closeKanaInfo, isKanaInfoOpen, kanaSelectBack, kanaTableHtml, openKanaInfo, openKanaSelect, practiceHardestKana, renderKanaHome,
  renderKanaPractice, renderKanaSelect, renderKanaStats, setKanaInput, setKanaOrder, setKanaSelTable, setKanaTable, speakKana, stepKanaCount,
  toggleKanaChar, toggleKanaDir, toggleKanaGroup, toggleKanaRow, writeKanaRow
};
