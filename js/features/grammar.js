// LexiLearn – features/grammar.js (V13.35, lapozó olvasó: V13.62, N3 témakörök: V13.134)
// Nyelvtan japán módban. Két gyűjtemény egy olvasóban: a Dekiru leckéi (grammar_notes.js, GRAMMAR_NOTES,
// kulcs: a lecke száma) és az N3 témakörei (grammar_n3.js, GRAMMAR_N3, kulcs: 'n3-' + a témakör azonosítója).
// A Gyakorlás fülön, ha egy Dekiru-lecke van kiválasztva, egy sor nyitja a lecke nyelvtanát; a Nyelvtan
// képernyő (grammar-screen.js) mindkét gyűjteményt listázza. Az olvasó teljes képernyős, lépésenként
// lapozható: fent töltődő csík a lépésszámmal és a Tartalom gomb (a szerkezetek listája, ugrás, előző /
// következő egység), középen egy szerkezet (minta, név, magyarázat, példák felolvasással, buktató), alul
// Vissza és Következő a hüvelykujj alatt. Az N3 példák furiganát kapnak (漢字[かんじ] → <ruby>).
// V13.134: a Befejezés elolvasottnak jelöli az egységet (japán globalStats.grammarRead: kulcs → nap).
import { GRAMMAR_N3, GRAMMAR_NOTES } from '../core/data.js';
import { todayKey } from '../core/dates.js';
import { currentMode, state } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { updateQuestProgress } from './quests.js';
import { speakWord } from '../practice/tts.js';
import { findPattern, patternForms } from './grammar-match.js';

const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
const CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const LIST = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

/* ── Egységek: Dekiru-lecke (szám) vagy N3 témakör ('n3-…') ── */

const N3_PREFIX = 'n3-';
const isN3 = key => typeof key === 'string' && key.startsWith(N3_PREFIX);
const normKey = key => (isN3(key) ? key : Number(key));
const n3Index = key => GRAMMAR_N3.findIndex(t => N3_PREFIX + t.id === key);
const grammarOf = key => {
  if (isN3(key)) return GRAMMAR_N3[n3Index(key)] || null;
  return GRAMMAR_NOTES[Number(key)] || null;
};
const hasGrammar = key => currentMode === 'japanese' && !!grammarOf(normKey(key))?.points?.length;
const grammarLessons = () => Object.keys(GRAMMAR_NOTES).map(Number).filter(n => grammarOf(n).points?.length).sort((a, b) => a - b);
const grammarN3Topics = () => GRAMMAR_N3.filter(t => t.points?.length).map(t => N3_PREFIX + t.id);
const bookOf = lesson => (Number(lesson) >= 25 ? 2 : 1);
// Az onclick-be írt argumentum: a lecke száma, a témakör idézőjelben (az azonosító csak betű és kötőjel)
const keyArg = key => (isN3(key) ? `'${key}'` : Number(key));
// Rövid név a navigációhoz és a listához: „4. lecke”, „2. témakör”
const unitLabel = key => (isN3(key) ? `${n3Index(key) + 1}. témakör` : `${Number(key)}. lecke`);

// Furigana: 漢字[かんじ] → <ruby>; a listában csak a kandzsi, a felolvasásban csak a kana marad
const RUBY = /([㐀-鿿々〆ヶ]+)\[([ぁ-ゖー]+)\]/g;
const rubyHtml = t => escHtml(t).replace(RUBY, '<ruby>$1<rt>$2</rt></ruby>');
const plainText = t => String(t).replace(RUBY, '$1');
const kanaText = t => String(t).replace(RUBY, '$2');

// Tördelés: a magyar toldalék (-ba, -tól) nem válik el a kötőjelétől (nem törő kötőjel, U+2011);
// a magyar szövegbe ágyazott japán szó sem törik ketté; a minta darabjai egyben maradnak, csak a ／,
// a ・ és a szóköz után törhet (utánuk nulla szélességű szóköz)
const huText = t => escHtml(t)
  .replace(/(^|[\s(„぀-ヿ])-(?=\p{L})/gu, '$1‑') // a „な-melléknév” sem törik a kötőjelnél
  .replace(/[぀-ヿ㐀-鿿～]+/g, m => `<span class="gr-nb" lang="ja">${m}</span>`);
const jaPattern = t => String(t).split(/([／・ ]+)/)
  .map(part => (/^[／・ ]+$/.test(part) ? `${escHtml(part)}​` : part ? `<span class="gr-nb">${rubyHtml(part)}</span>` : ''))
  .join('');
// A példamondat a szóközök mentén törik: a tagok (お客さんが) egyben maradnak, a ruby mellett sem válnak szét
const jaSentence = t => String(t).split(/( +)/)
  .map(part => (/^ +$/.test(part) ? part : part ? `<span class="gr-nb">${rubyHtml(part)}</span>` : ''))
  .join('');

/* ── Elolvasva (a japán mód statisztikájával szinkronizál) ── */

const readMap = () => (currentMode === 'japanese' && state.globalStats?.grammarRead) || {};
const grammarReadOn = key => readMap()[String(normKey(key))] || null;
function markGrammarRead(key) {
  if (currentMode !== 'japanese' || !state.globalStats) return;
  state.globalStats.grammarRead = { ...(state.globalStats.grammarRead || {}), [String(key)]: todayKey() };
  saveStats();
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('lexi:grammar-read', { detail: { key } }));
}

// Egy egység befejezése: Dekiru-leckénél a napi feladat (a lecke nyelvtana), és elolvasottnak jelölés
function completeGrammarUnit(key) {
  key = normKey(key);
  if (!isN3(key)) updateQuestProgress('grammarDone', { lesson: key });
  markGrammarRead(key);
}

// V13.141: hány szerkezete gyakorolható (a minta megvan legalább egy példájában), egységenként tárolva
const _practicable = new Map();
function practicableInUnit(key) {
  key = normKey(key);
  if (!_practicable.has(key)) {
    const g = grammarOf(key);
    _practicable.set(key, (g?.points || []).filter(p => { const f = patternForms(p.pattern); return (p.ex || []).some(([ja]) => findPattern(ja, f)); }).length);
  }
  return _practicable.get(key);
}

// Összesítés a belépő sorhoz és a Nyelvtan képernyő fejlécéhez
function grammarSummary() {
  const n3 = grammarN3Topics();
  const dekiru = grammarLessons();
  const count = keys => keys.filter(k => grammarReadOn(k)).length;
  const points = keys => keys.reduce((n, k) => n + grammarOf(k).points.length, 0);
  return {
    n3: { units: n3.length, read: count(n3), points: points(n3) },
    dekiru: { units: dekiru.length, read: count(dekiru), points: points(dekiru) }
  };
}

// Gyakorlás fül: a lecke nyelvtana (a Lecke-zárás sora fölött)
function grammarRowHtml(lesson) {
  if (!hasGrammar(lesson)) return '';
  const g = grammarOf(lesson);
  return `
    <button class="lesson-hard-btn lesson-grammar-btn" onclick="openGrammar(${Number(lesson)})">
      <span class="lesson-hard-main">${Number(lesson)}. lecke nyelvtana</span>
      <span class="lesson-hard-sub">${g.points.length} szerkezet · <span lang="ja">${escHtml(g.points.map(p => p.pattern).join('　'))}</span></span>
      ${CHEVRON}
    </button>`;
}

// Gyakorlás fül: a Nyelvtan képernyő belépője (japán módban mindig)
function grammarEntryHtml() {
  if (currentMode !== 'japanese') return '';
  const s = grammarSummary();
  const part = (name, x) => `${name}: ${x.read} / ${x.units}`;
  const sub = `Elolvasva · ${s.n3.units ? `${part('N3', s.n3)} · ` : ''}${part('Dekiru', s.dekiru)}`;
  return `
    <button class="lesson-hard-btn grammar-entry-btn" onclick="openGrammarScreen()">
      <span class="lesson-hard-main">Nyelvtan</span>
      <span class="lesson-hard-sub">${escHtml(sub)}</span>
      ${CHEVRON}
    </button>`;
}

/* ── A teljes képernyős olvasó ──────────────────────────── */

let _returnFocus = null;
let _unit = null;
let _step = 0;
let _tocOpen = false;
const modal = () => document.getElementById('grammar-modal');
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function stepHtml(key, i) {
  const p = grammarOf(key).points[i];
  const examples = (p.ex || []).map(([ja, hu], j) => `
    <li class="gr-ex">
      <button type="button" class="gr-speak" onclick="speakGrammar(${keyArg(key)}, ${i}, ${j})" aria-label="Felolvasás: ${escHtml(plainText(ja))}">${SPEAKER}</button>
      <span class="gr-ex-text"><span class="gr-ja" lang="ja">${jaSentence(ja)}</span><span class="gr-hu">${huText(hu)}</span></span>
    </li>`).join('');
  return `
    <article class="gr-step${isN3(key) ? ' has-ruby' : ''}" data-step="${i}">
      <h3 class="gr-pattern" lang="ja">${jaPattern(p.pattern)}</h3>
      <p class="gr-name">${huText(p.name)}</p>
      <p class="gr-text">${huText(p.text)}</p>
      ${examples ? `<section class="gr-sec"><h4 class="wi-label">Példák</h4><ul class="gr-examples">${examples}</ul></section>` : ''}
      ${p.watch ? `<section class="wi-sec is-watch"><h4 class="wi-label">Figyelj</h4><p class="wi-text">${huText(p.watch)}</p></section>` : ''}
    </article>`;
}

function neighbours(key) {
  const all = isN3(key) ? grammarN3Topics() : grammarLessons();
  const i = all.indexOf(key);
  return { prev: i > 0 ? all[i - 1] : null, next: i >= 0 && i < all.length - 1 ? all[i + 1] : null };
}

function tocHtml(key) {
  const g = grammarOf(key);
  const { prev, next } = neighbours(key);
  return `
    <div class="gr-toc" id="gr-toc" role="dialog" aria-label="Tartalom" hidden>
      <div class="gr-toc-list">
        ${g.points.map((p, n) => `
          <button type="button" class="gr-toc-item" data-step="${n}" onclick="grammarGo(${n})">
            <span class="gr-toc-num">${n + 1}</span>
            <span class="gr-toc-text"><span class="gr-toc-pattern" lang="ja">${jaPattern(p.pattern)}</span><span class="gr-toc-name">${huText(p.name)}</span></span>
          </button>`).join('')}
      </div>
      <nav class="gr-nav" aria-label="${isN3(key) ? 'Témakörök' : 'Leckék'}">
        ${prev !== null ? `<button type="button" class="gr-nav-btn" onclick="openGrammar(${keyArg(prev)})">${BACK}${unitLabel(prev)}</button>` : '<span></span>'}
        ${next !== null ? `<button type="button" class="gr-nav-btn is-next" onclick="openGrammar(${keyArg(next)})">${unitLabel(next)}${CHEVRON}</button>` : ''}
      </nav>
    </div>`;
}

function readerHtml(key) {
  const g = grammarOf(key);
  const n = g.points.length;
  const title = isN3(key) ? g.title : `${key}. lecke · ${g.title}`; // N3-nál a „N3 · 2. témakör” a címkében áll
  const kicker = isN3(key) ? `Nyelvtan · N3 · ${unitLabel(key)}` : `Nyelvtan · Dekiru ${bookOf(key)}. könyv`;
  return `
    <header class="gr-top">
      <button type="button" class="gr-icon-btn gr-close" onclick="closeGrammar()" aria-label="Bezárás">${CLOSE}</button>
      <div class="gr-progress">
        <div class="gr-track" role="progressbar" aria-label="Haladás a ${isN3(key) ? 'témakörben' : 'lecke nyelvtanában'}" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="1">
          <div class="gr-fill" id="gr-fill"></div>
        </div>
        <div class="gr-caption">
          <h2 class="gr-title" id="grammar-title">${escHtml(title)}</h2>
          <span class="gr-count" id="gr-count" aria-live="polite">1 / ${n}</span>
        </div>
      </div>
      <button type="button" class="gr-toc-btn" id="gr-toc-btn" onclick="toggleGrammarToc()" aria-expanded="false" aria-controls="gr-toc">${LIST}<span>Tartalom</span></button>
    </header>
    ${tocHtml(key)}
    <div class="gr-stage" id="gr-stage">
      <div class="gr-kicker">${escHtml(kicker)}</div>
      <div class="gr-slot" id="gr-slot"></div>
      <div class="gr-after" id="gr-after"></div>
    </div>
    <footer class="gr-bottom">
      <button type="button" class="gr-prev" id="gr-prev" onclick="grammarStep(-1)">Vissza</button>
      <button type="button" class="gr-next" id="gr-next" onclick="grammarStep(1)">Következő</button>
    </footer>`;
}

// Egy lépés kirajzolása: a csík, a számláló, a tartalom és a gombok (dir: honnan jöttünk, az áttűnés irányához)
function renderStep(dir = 0) {
  const g = grammarOf(_unit);
  if (!g) return;
  const n = g.points.length;
  const last = _step === n - 1;
  const slot = document.getElementById('gr-slot');
  if (slot) {
    slot.innerHTML = stepHtml(_unit, _step);
    const step = slot.firstElementChild;
    if (dir && step && !reduceMotion()) step.classList.add(dir > 0 ? 'enter-next' : 'enter-prev');
  }
  const fill = document.getElementById('gr-fill');
  if (fill) fill.style.transform = `scaleX(${(_step + 1) / n})`;
  const track = fill && fill.parentElement;
  if (track) track.setAttribute('aria-valuenow', String(_step + 1));
  const count = document.getElementById('gr-count');
  if (count) count.textContent = `${_step + 1} / ${n}`;
  const prev = document.getElementById('gr-prev');
  if (prev) prev.disabled = _step === 0;
  const nextBtn = document.getElementById('gr-next');
  if (nextBtn) nextBtn.textContent = last ? 'Befejezés' : 'Következő';
  // Az utolsó lépés alatt egy csendes továbblépés a következő egységre
  // V13.141: és a lecke / témakör gyakorlása (a szerkezetek példamondataiból)
  const after = document.getElementById('gr-after');
  if (after) {
    const { next } = neighbours(_unit);
    const label = next === null ? '' : isN3(next) ? `${unitLabel(next)}: ${escHtml(grammarOf(next).title)}` : `${next}. lecke nyelvtana`;
    const n = practicableInUnit(_unit);
    after.innerHTML = last
      ? `${n ? `<button type="button" class="gr-practice-btn" onclick="practiceGrammarUnit(${keyArg(_unit)})">Gyakorold · ${n} kérdés</button>` : ''}${next !== null ? `<button type="button" class="gr-nav-btn gr-next-lesson" onclick="openGrammar(${keyArg(next)})">${label}${CHEVRON}</button>` : ''}`
      : '';
  }
  document.querySelectorAll('#gr-toc .gr-toc-item').forEach(b => {
    const on = Number(b.dataset.step) === _step;
    b.classList.toggle('is-current', on);
    if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const stage = document.getElementById('gr-stage');
  if (stage) stage.scrollTop = 0;
}

function openGrammar(key, step = 0) {
  key = normKey(key);
  const host = modal();
  const body = document.getElementById('grammar-body');
  if (!host || !body || !hasGrammar(key)) return;
  const wasOpen = host.classList.contains('open');
  if (!wasOpen) _returnFocus = document.activeElement;
  _unit = key;
  _step = Math.max(0, Math.min(Number(step) || 0, grammarOf(key).points.length - 1));
  _tocOpen = false;
  body.innerHTML = readerHtml(key);
  renderStep(0);
  if (!wasOpen) {
    host.classList.add('open');
    host.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('gr-lock');
  }
  setTimeout(() => (wasOpen ? document.getElementById('gr-next') : host.querySelector('.gr-close'))?.focus({ preventScroll: true }), 30);
}

function closeGrammar() {
  const host = modal();
  if (!host || !host.classList.contains('open')) return;
  host.classList.remove('open');
  host.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('gr-lock');
  _unit = null;
  _tocOpen = false;
  if (_returnFocus && document.contains(_returnFocus)) {
    try { _returnFocus.focus({ preventScroll: true }); } catch (e) { /* régi böngésző */ }
  }
  _returnFocus = null;
}

// Lapozás: az utolsó lépés után a Befejezés elolvasottnak jelöli az egységet és bezárja az olvasót
function grammarStep(delta) {
  const g = grammarOf(_unit);
  if (!g || !isGrammarOpen()) return;
  const target = _step + delta;
  if (target >= g.points.length) {
    const key = _unit;
    closeGrammar();
    completeGrammarUnit(key);
    return;
  }
  if (target < 0) return;
  _step = target;
  renderStep(delta);
}

function grammarGo(i) {
  const g = grammarOf(_unit);
  if (!g) return;
  const target = Math.max(0, Math.min(Number(i) || 0, g.points.length - 1));
  const dir = Math.sign(target - _step);
  _step = target;
  toggleGrammarToc(false);
  renderStep(dir);
  document.getElementById('gr-next')?.focus({ preventScroll: true });
}

function toggleGrammarToc(force) {
  const toc = document.getElementById('gr-toc');
  const btn = document.getElementById('gr-toc-btn');
  if (!toc) return;
  _tocOpen = typeof force === 'boolean' ? force : !_tocOpen;
  toc.hidden = !_tocOpen;
  if (btn) btn.setAttribute('aria-expanded', _tocOpen ? 'true' : 'false');
  modal()?.classList.toggle('toc-open', _tocOpen);
  if (_tocOpen) toc.querySelector('.gr-toc-item.is-current')?.focus({ preventScroll: true });
}

// A példák felolvasása: a furigana olvasata (a nyíl a ragozási példákban szünet)
function speakGrammar(key, i, j) {
  const ex = grammarOf(normKey(key))?.points?.[i]?.ex?.[j];
  if (ex) speakWord(kanaText(ex[0]).replace(/[→・]/g, '、').replace(/…/g, ''), false);
}

const isGrammarOpen = () => !!modal()?.classList.contains('open');
const openGrammarLesson = () => _unit;
const grammarStepIndex = () => _step;
// Húzás és nyílbillentyű az utolsó lépésen nem zár be: arra a Befejezés gomb való
const atLastStep = () => { const g = grammarOf(_unit); return !g || _step >= g.points.length - 1; };

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (!isGrammarOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (_tocOpen) { toggleGrammarToc(false); document.getElementById('gr-toc-btn')?.focus({ preventScroll: true }); } else closeGrammar();
      return;
    }
    if (_tocOpen || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowRight' && !atLastStep()) { e.preventDefault(); grammarStep(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); grammarStep(-1); }
  });
  // A nyitott Tartalom a mellé koppintásra bezárul
  document.addEventListener('click', e => {
    if (!_tocOpen || !isGrammarOpen() || !e.target.closest) return;
    if (!e.target.closest('#gr-toc, #gr-toc-btn')) toggleGrammarToc(false);
  });
  // Vízszintes húzás a tartalmon: balra a következő, jobbra az előző lépés
  let _touch = null;
  document.addEventListener('touchstart', e => {
    if (!isGrammarOpen() || _tocOpen || !e.target.closest || !e.target.closest('#gr-stage')) { _touch = null; return; }
    const t = e.touches[0];
    _touch = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!_touch || !isGrammarOpen()) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - _touch.x;
    const dy = t.clientY - _touch.y;
    _touch = null;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6 && !(dx < 0 && atLastStep())) grammarStep(dx < 0 ? 1 : -1);
  }, { passive: true });
}

export {
  N3_PREFIX, closeGrammar, completeGrammarUnit, grammarEntryHtml, grammarGo, grammarLessons, grammarN3Topics, grammarOf, grammarReadOn, grammarRowHtml,
  grammarStep, grammarStepIndex, grammarSummary, hasGrammar, isGrammarOpen, markGrammarRead, openGrammar, openGrammarLesson, jaPattern as patternHtml,
  plainText, practicableInUnit, speakGrammar, toggleGrammarToc
};
