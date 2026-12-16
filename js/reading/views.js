// LexiLearn – reading/views.js (V13.176)
// Az Olvasmányok terület képernyői. A terület a japán nyelv része (a fejléc területválasztójából, a fejlécben
// „Olvasás”); ilyenkor a Kezdőlap a könyvtárat, a Statisztika az olvasás haladását mutatja (body.mode-reading),
// a Gyakorlás és a Modulok nem látszik.
//  - Könyvtár (Kezdőlap): a Folytatás az utoljára megkezdett szövegre, szint szerinti szűrő, a szövegek listája
//    (cím, magyar cím, szint, műfaj, terjedelem, állapot). Online az első megnyitás után a háttérben minden
//    szöveg letöltődik (a service worker eltárolja), hogy offline is olvasható legyen.
//  - Olvasó (alképernyő): Kandzsi és Kana nézet (a kana szóközökkel tagolva, a build egyértelműsítéseivel),
//    bekezdésenként rejtett fordítás, a fejezet szómagyarázatai, fejezetváltás, a végén Elolvastam.
//    A pozíció fejezetváltáskor, görgetéskor (1 mp után) és a lap elhagyásakor mentődik.
//  - Statisztika: elolvasott és megkezdett szövegek, elolvasott szavak, szintenként, a legutóbb olvasottak.
import { fmtDay, fmtNum } from '../core/dates.js';
import { READING_INDEX } from '../core/data.js';
import { currentMode } from '../core/state.js';
import { escHtml, jsArg } from '../core/util.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { FUNC, PUNCT, kanaView, kanjiView, lemmaOf, lengthLabel, surf } from './text.js';
import { LEVELS, markDone, readingOpts, readingSummary, resumeTarget, savePosition, setReadingOpts, textMeta, textState, validPos } from './store.js';

const ARROW = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const BACK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const TYPE_NAME = { story: 'Történet', news: 'Hír', serial: 'Folytatásos' };
const LEVEL_NAME = { all: 'Mind', N5: 'N5', N4: 'N4' };

const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
const isReading = () => currentMode === 'reading';
const jaTitle = (s, script) => escHtml(script === 'kana' ? kanaView(s) : kanjiView(s));
const metaLine = m => `${m.jlpt} · ${TYPE_NAME[m.type] || ''} · ${lengthLabel(m.words)}, ${fmtNum(m.words)} szó`;
const chapterLabel = (m, c) => { const i = m.ch.findIndex(x => x.id === c); return m.ch.length > 1 ? `${i + 1}. fejezet` : ''; };

/* ── A szövegek betöltése (reading/<id>.json, a kivonattal; a service worker cache-first tárolja) ── */
const _loaded = new Map();
const _pending = new Map();
function loadReadingText(id) {
  const meta = textMeta(id);
  if (!meta) return Promise.reject(new Error('Nincs ilyen szöveg'));
  if (_loaded.has(id)) return Promise.resolve(_loaded.get(id));
  if (_pending.has(id)) return _pending.get(id);
  const p = fetch(`reading/${id}.json?v=${meta.h}`)
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(t => {
      if (!t || t.id !== id || !Array.isArray(t.chapters)) throw new Error('Hibás szöveg');
      _loaded.set(id, t); _pending.delete(id); return t;
    })
    .catch(e => { _pending.delete(id); throw e; });
  _pending.set(id, p);
  return p;
}
// Offline olvasáshoz: a könyvtár első megnyitása után minden szöveg letöltődik, egyszerre egy; offline nem indul el
let _prefetched = false;
function prefetchReading() {
  if (_prefetched || typeof fetch !== 'function' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  _prefetched = true;
  const queue = READING_INDEX.map(m => m.id);
  const next = () => { const id = queue.shift(); if (id) loadReadingText(id).catch(() => {}).finally(next); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(next, { timeout: 4000 }); else setTimeout(next, 1500);
}

/* ── Könyvtár (Kezdőlap) ─────────────────────────────────── */
function statusHtml(m) {
  const st = textState(m.id);
  if (!st) return '<span class="rd-status is-new">Új</span>';
  if (st.s === 'done') return `<span class="rd-status is-done">${CHECK}Elolvasva</span>`;
  const i = m.ch.findIndex(x => x.id === st.c);
  return `<span class="rd-status is-progress">${m.ch.length > 1 ? `${i + 1} / ${m.ch.length} fejezet` : 'Folyamatban'}</span>`;
}

function renderReadingHome() {
  const o = readingOpts();
  const list = READING_INDEX.filter(m => o.level === 'all' || m.jlpt === o.level);
  const levels = [...new Set(READING_INDEX.map(m => m.jlpt))];
  const resume = resumeTarget();
  const firstNew = READING_INDEX.find(m => (o.level === 'all' || m.jlpt === o.level) && !textState(m.id));
  let cta = '';
  if (resume) {
    const m = textMeta(resume), st = textState(resume);
    const ch = chapterLabel(m, st.c);
    cta = `<button class="cta-learn rd-cta" onclick="openReading(${jsArg(resume)})">
        <span class="cta-main">Folytatás</span>
        <span class="cta-sub">${escHtml(m.titleHu)}${ch ? ` · ${ch}` : ''}</span>
        <span class="cta-arrow" aria-hidden="true">${ARROW}</span>
      </button>`;
  } else if (firstNew) {
    cta = `<button class="cta-learn rd-cta" onclick="openReading(${jsArg(firstNew.id)})">
        <span class="cta-main">Olvasás</span>
        <span class="cta-sub">${escHtml(firstNew.titleHu)} · ${firstNew.jlpt}</span>
        <span class="cta-arrow" aria-hidden="true">${ARROW}</span>
      </button>`;
  }
  const rows = list.map(m => `
      <li><button type="button" class="rd-row" data-text="${escHtml(m.id)}" onclick="openReading(${jsArg(m.id)})">
        <span class="rd-main">
          <b lang="ja">${jaTitle(m.title, o.script)}</b>
          <span class="rd-hu">${escHtml(m.titleHu)}</span>
          <small>${escHtml(metaLine(m))}</small>
        </span>
        ${statusHtml(m)}
        ${CHEVRON}
      </button></li>`).join('');
  const s = readingSummary();
  setHtml('reading-home', `
    <div class="rd-page">
      <header class="kana-head">
        <h1 class="page-title">Olvasmányok</h1>
        <p class="kana-sub">${READING_INDEX.length} szöveg · ${levels.join(' és ')}${s.done ? ` · ${s.done} elolvasva` : ''}</p>
      </header>
      ${cta || (READING_INDEX.length ? `<p class="lt-note">Mind a ${READING_INDEX.length} szöveget elolvastad. Újraolvasáshoz válassz a listából.</p>` : '')}
      <div class="segmented segmented-sm rd-levels" role="group" aria-label="Szint">
        ${LEVELS.map(l => `<button type="button" class="${o.level === l ? 'active' : ''}" aria-pressed="${o.level === l}" onclick="setReadingLevel(${jsArg(l)})">${LEVEL_NAME[l]}</button>`).join('')}
      </div>
      <ul class="lt-list rd-list">${rows}</ul>
      <p class="lt-note">A szövegek a szint leckéiben tanult szavakra és kandzsikra épülnek; ami nem szerepelt, a fejezet végén szómagyarázatot kap.</p>
    </div>`);
  prefetchReading();
}
function setReadingLevel(l) { if (LEVELS.includes(l)) { setReadingOpts({ level: l }); renderReadingHome(); } }

/* ── Olvasó ──────────────────────────────────────────────── */
let _cur = null; // { id, c, open: Set(bekezdés-kulcs) }
let _scrollTimer = null;

// Egy bekezdés japán szövege: a kana nézet a tagolás szóközeivel (lásd text.js kanaText), a magyarázott szavak
// jelölve; írásjel után sortörési lehetőség
function paraHtml(units, script, splitAt, gloss) {
  let out = '', plain = '';
  units.forEach((u, i) => {
    const s = surf(u), l = lemmaOf(u);
    const k = script === 'kana' ? kanaView(s) : kanjiView(s);
    if (script === 'kana') {
      const content = !PUNCT.test(kanaView(s)) && !FUNC.has(l);
      if ((content || splitAt.has(i)) && plain && !/[「『（、。？！」』）\s]$/.test(plain)) { out += ' '; plain += ' '; }
    }
    const g = gloss && (gloss[kanjiView(s)] || gloss[l]);
    out += g ? `<span class="rd-gl">${escHtml(k)}</span>` : escHtml(k);
    plain += k;
    if (script === 'kana' && /[、。？！」』]$/.test(k)) out += '<wbr>';
  });
  return out;
}

// A fejezet szómagyarázatai, az első előfordulás sorrendjében; a forma a nézethez igazodik
function chapterGloss(t, ch, script) {
  const seen = new Map();
  if (!t.gloss) return [];
  for (const p of ch.paras) for (const u of p.w) {
    const s = surf(u), l = lemmaOf(u);
    const key = t.gloss[kanjiView(s)] ? kanjiView(s) : t.gloss[l] ? l : null;
    if (!key || seen.has(key)) continue;
    const form = key === l ? l : script === 'kana' ? kanaView(s) : key;
    seen.set(key, { form, g: t.gloss[key] });
  }
  return [...seen.values()];
}

function readerHtml(t, meta, st) {
  const o = readingOpts();
  const ch = t.chapters.find(c => c.id === st.c) || t.chapters[0];
  const ci = t.chapters.indexOf(ch);
  const last = ci === t.chapters.length - 1;
  const ks = meta.ks || {};
  const paras = ch.paras.map(p => {
    const key = `${ch.id}/${p.id}`;
    const open = o.tr || _cur.open.has(key);
    return `
      <section class="rd-para" id="rd-${ch.id}-${p.id}" data-c="${escHtml(ch.id)}" data-p="${escHtml(p.id)}">
        <p class="rd-ja${o.script === 'kana' ? ' is-kana' : ''}" lang="ja">${paraHtml(p.w, o.script, new Set(ks[key] || []), t.gloss)}</p>
        <p class="rd-tr" id="rd-tr-${ch.id}-${p.id}"${open ? '' : ' hidden'}>${escHtml(p.hu)}</p>
        ${o.tr ? '' : `<button type="button" class="rd-tr-btn" aria-expanded="${open}" aria-controls="rd-tr-${ch.id}-${p.id}" onclick="toggleReadingPara(${jsArg(key)})">${open ? 'Fordítás elrejtése' : 'Fordítás'}</button>`}
      </section>`;
  }).join('');
  const gl = chapterGloss(t, ch, o.script);
  const glossHtml = gl.length ? `
      <section class="rd-gloss" aria-label="Szómagyarázat">
        <h3 class="rd-gloss-title">Szómagyarázat</h3>
        <dl>${gl.map(x => `<div><dt lang="ja">${escHtml(x.form)}</dt><dd>${escHtml(x.g)}</dd></div>`).join('')}</dl>
      </section>` : '';
  const prevBtn = ci > 0 ? `<button type="button" class="btn-quiet rd-prev" onclick="readingChapter(-1)">Előző fejezet</button>` : '';
  const doneSt = textState(t.id);
  const nextBtn = last
    ? `<button class="cta-learn rd-done" onclick="finishReading()">
        <span class="cta-main">Elolvastam</span>
        <span class="cta-sub">${doneSt?.s === 'done' && doneSt.d ? `Először elolvasva: ${fmtDay(doneSt.d)}` : 'A könyvtárban Elolvasva jelölést kap'}</span>
        <span class="cta-arrow" aria-hidden="true">${CHECK}</span>
      </button>`
    : `<button class="cta-review rd-next" onclick="readingChapter(1)">
        <span class="cta-main">Következő fejezet</span>
        <span class="cta-sub">${ci + 2}. fejezet · ${escHtml(t.chapters[ci + 1].titleHu || '')}</span>
      </button>`;
  return `
    <header class="jl-screen-head rd-head">
      <button class="goal-back" onclick="readingBack()" aria-label="Vissza: Olvasmányok">${BACK}<span>Olvasmányok</span></button>
      <h1 class="rd-title" lang="ja">${jaTitle(t.title, o.script)}</h1>
      <p class="rd-title-hu">${escHtml(t.titleHu)} · <span>${escHtml(metaLine(meta))}</span></p>
      <p class="rd-lead">${escHtml(t.lead)}</p>
    </header>
    <div class="rd-tools">
      <div class="segmented segmented-sm" role="group" aria-label="Írás">
        <button type="button" class="${o.script === 'kanji' ? 'active' : ''}" aria-pressed="${o.script === 'kanji'}" onclick="setReadingScript('kanji')"><span lang="ja">漢字</span> Kandzsi</button>
        <button type="button" class="${o.script === 'kana' ? 'active' : ''}" aria-pressed="${o.script === 'kana'}" onclick="setReadingScript('kana')"><span lang="ja">かな</span> Kana</button>
      </div>
      <button class="pf-toggle rd-tr-all" role="switch" aria-checked="${o.tr}" onclick="toggleReadingTr()"><span>Fordítás mindenhol</span><span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span></button>
    </div>
    ${t.chapters.length > 1 ? `
    <div class="rd-chapter">
      <span class="rd-kicker">${ci + 1}. fejezet / ${t.chapters.length}</span>
      <h2 lang="ja">${jaTitle(ch.title || '', o.script)}</h2>
      <p>${escHtml(ch.titleHu || '')}</p>
    </div>` : ''}
    <div class="rd-body">${paras}</div>
    ${glossHtml}
    <div class="rd-nav">${prevBtn}${nextBtn}</div>`;
}

function renderReader() {
  const root = document.getElementById('reader-root');
  if (!root || !_cur) return;
  const t = _loaded.get(_cur.id), meta = textMeta(_cur.id);
  if (!t || !meta) return;
  const st = { ...(textState(_cur.id) || validPos(meta, null, null)), c: _cur.c };
  root.innerHTML = readerHtml(t, meta, st);
}

function readerError() {
  setHtml('reader-root', `
    <header class="jl-screen-head rd-head">
      <button class="goal-back" onclick="readingBack()" aria-label="Vissza: Olvasmányok">${BACK}<span>Olvasmányok</span></button>
    </header>
    <div class="rd-error" role="alert">
      <p class="lt-note">Ez a szöveg még nincs letöltve erre az eszközre. Csatlakozz az internethez, és nyisd meg újra.</p>
      <button type="button" class="btn-quiet" onclick="readingBack()">Vissza a könyvtárhoz</button>
    </div>`);
}

function scrollToPara(c, p) {
  const el = document.getElementById(`rd-${c}-${p}`);
  if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start' });
  else if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
}

async function openReading(id) {
  const meta = textMeta(id);
  if (!meta) return;
  const st = textState(id) || validPos(meta, null, null);
  _cur = { id, c: st.c, open: new Set() };
  showScreen('reader');
  setHtml('reader-root', '<p class="lt-note rd-loading">Betöltés…</p>');
  try { await loadReadingText(id); } catch (e) { if (_cur?.id === id) readerError(); return; }
  if (_cur?.id !== id) return;
  // a befejezett szöveg újranyitva az elejéről indul; a félbehagyott ott, ahol abbamaradt
  const start = st.s === 'done' ? validPos(meta, null, null) : { c: st.c, p: st.p };
  _cur.c = start.c;
  savePosition(id, start.c, start.p);
  renderReader();
  if (start.p !== meta.ch.find(x => x.id === start.c).paras[0]) scrollToPara(start.c, start.p);
}

// Az éppen olvasott bekezdés: az utolsó, amelyiknek a teteje a képernyő felső harmadánál feljebb van
function currentPara() {
  const paras = [...document.querySelectorAll('#reader-root .rd-para')];
  if (!paras.length) return null;
  const limit = (window.innerHeight || 800) / 3;
  let cur = paras[0];
  for (const el of paras) { if (el.getBoundingClientRect().top <= limit) cur = el; else break; }
  return { c: cur.dataset.c, p: cur.dataset.p };
}
function saveReaderPos() {
  if (!_cur || document.body.dataset.screen !== 'reader' || !_loaded.has(_cur.id)) return;
  const pos = currentPara();
  if (pos) savePosition(_cur.id, pos.c, pos.p);
}
function onReaderScroll() {
  if (document.body.dataset.screen !== 'reader') return;
  clearTimeout(_scrollTimer);
  _scrollTimer = setTimeout(saveReaderPos, 1000);
}

function readingChapter(delta) {
  const t = _cur && _loaded.get(_cur.id);
  if (!t) return;
  const i = t.chapters.findIndex(c => c.id === _cur.c) + delta;
  if (i < 0 || i >= t.chapters.length) return;
  _cur.c = t.chapters[i].id;
  savePosition(_cur.id, _cur.c, t.chapters[i].paras[0].id);
  renderReader();
  if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
}

function finishReading() {
  const t = _cur && _loaded.get(_cur.id);
  if (!t) return;
  clearTimeout(_scrollTimer);
  markDone(_cur.id);
  showToast(`Elolvasva: ${t.titleHu}`);
  _cur = null;
  showScreen('home');
}

function readingBack() {
  clearTimeout(_scrollTimer);
  saveReaderPos();
  _cur = null;
  showScreen('home');
}

function setReadingScript(s) {
  if (s !== 'kanji' && s !== 'kana') return;
  const pos = currentPara();
  setReadingOpts({ script: s });
  if (_cur) { renderReader(); if (pos && pos.c === _cur.c) scrollToPara(pos.c, pos.p); }
}
function toggleReadingTr() {
  setReadingOpts({ tr: !readingOpts().tr });
  if (_cur) renderReader();
}
function toggleReadingPara(key) {
  if (!_cur) return;
  if (_cur.open.has(key)) _cur.open.delete(key); else _cur.open.add(key);
  const [c, p] = String(key).split('/');
  const tr = document.getElementById(`rd-tr-${c}-${p}`);
  const btn = tr?.parentElement?.querySelector('.rd-tr-btn');
  const open = _cur.open.has(key);
  if (tr) tr.hidden = !open;
  if (btn) { btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Fordítás elrejtése' : 'Fordítás'; }
}

/* ── Statisztika ─────────────────────────────────────────── */
function renderReadingStats() {
  const s = readingSummary();
  const kpi = (label, value, sub, unit = '') => `
    <div class="kpi"><dt class="kpi-label">${label}</dt><dd class="kpi-value">${value}${unit ? `<span class="kpi-unit">${unit}</span>` : ''}</dd>${sub ? `<dd class="kpi-sub">${sub}</dd>` : ''}</div>`;
  const kpis = `
    <dl class="kpi-strip rd-kpis">
      ${kpi('Elolvasva', s.done, s.done ? 'végigolvasott szöveg' : 'még egy sem', `/ ${s.total}`)}
      ${kpi('Folyamatban', s.progress, s.progress ? 'megkezdett szöveg' : '')}
      ${kpi('Elolvasott szavak', fmtNum(s.words), s.done ? 'a végigolvasott szövegekben' : '')}
    </dl>`;
  if (!s.recent.length) {
    setHtml('reading-stats', `
      <div class="stats rd-stats">
        <header class="stats-head"><h1 class="page-title">Statisztika</h1><p class="stats-scope">Olvasmányok</p></header>
        ${kpis}
        <p class="lt-note">Még nem nyitottál meg olvasmányt. Az első szöveg után itt látszik, mit olvastál és mit hagytál félbe.</p>
      </div>`);
    return;
  }
  const levelRows = Object.entries(s.levels).filter(([, v]) => v.total).map(([lv, v]) => `
      <div class="perf-row">
        <span class="perf-name">${lv}<small>${v.done} / ${v.total} szöveg elolvasva</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${v.done / v.total})"></span></span>
        <span class="perf-pct">${Math.round((v.done / v.total) * 100)}%</span>
      </div>`).join('');
  const recent = s.recent.slice(0, 8).map(({ id, st }) => {
    const m = textMeta(id);
    const what = st.s === 'done' ? `Elolvasva${st.n > 1 ? `, ${st.n}×` : ''}` : m.ch.length > 1 ? `${chapterLabel(m, st.c)} / ${m.ch.length}` : 'Folyamatban';
    return `<li><button type="button" class="rd-row is-compact" onclick="openReading(${jsArg(id)})">
        <span class="rd-main"><b>${escHtml(m.titleHu)}</b><small>${m.jlpt} · ${escHtml(what)}</small></span>
        <span class="rd-when">${st.t ? escHtml(fmtDay(st.t)) : ''}</span>
        ${CHEVRON}
      </button></li>`;
  }).join('');
  setHtml('reading-stats', `
    <div class="stats rd-stats">
      <header class="stats-head"><h1 class="page-title">Statisztika</h1><p class="stats-scope">Olvasmányok</p></header>
      ${kpis}
      <section class="rd-stat-block" aria-label="Szintenként">
        <h2 class="detail-title">Szintenként</h2>
        ${levelRows}
      </section>
      <section class="rd-stat-block" aria-label="Legutóbb olvasott">
        <h2 class="detail-title">Legutóbb olvasott</h2>
        <ul class="lt-list rd-list">${recent}</ul>
      </section>
    </div>`);
}

// A lap elhagyásakor (háttérbe kerülés, bezárás) a pozíció mentődik
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', onReaderScroll, { passive: true });
  window.addEventListener('pagehide', saveReaderPos);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveReaderPos(); });
}

// A showScreen hívja minden képernyőváltáskor (még a váltás előtt): az olvasóból elmenve a pozíció mentődik
const readingOnScreen = key => { if (key !== 'reader' && _cur) { clearTimeout(_scrollTimer); saveReaderPos(); _cur = null; } };

export {
  finishReading, isReading, kanaParaText, loadReadingText, openReading, paraHtml, readingBack, readingChapter, readingOnScreen, renderReader,
  renderReadingHome, renderReadingStats, setReadingLevel, setReadingScript, toggleReadingPara, toggleReadingTr
};
// A tesztekhez: egy bekezdés megjelenített kana szövege (a jelölés nélkül)
function kanaParaText(units, splitAt) { return paraHtml(units, 'kana', splitAt, null).replace(/<[^>]+>/g, ''); }
