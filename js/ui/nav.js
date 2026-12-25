// LexiLearn – ui/nav.js (V13.166)
// Kétlépcsős navigáció a fejlécben (az öt módgomb helyett): balra a nyelv (alsó panel: Angol, Japán),
// jobbra a tanulási terület (külön oldal az adott nyelv területeinek kártyáival). A terület maga a mód
// (english, japanese, kanji, radicals, kana): a váltás a meglévő módváltáson megy, a tanulási adatokhoz
// nem nyúl. Nyelvenként az utoljára használt terület a lexi_settings-ben marad meg (core/state.js).
// Fejlesztés alatt álló nyelv csak bekapcsolva választható (core/preview.js).
// A panel és az oldal a böngésző előzményeibe is bekerül: a vissza gomb (Android, böngésző) előbb ezeket zárja.
import { LANG_AREAS, LANG_INFO, MODE_INFO, langInfoOf } from '../core/modes.js';
import { SHOWN_LANGS, isShownLang } from '../core/preview.js';
import { currentMode, langOf, lastArea } from '../core/state.js';
import { escHtml, jsArg } from '../core/util.js';
import { openArea } from './screens.js';

const svg = (inner, size = 18, w = 2.4) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const BOOK = svg('<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>', 18, 2.2);
const CHEV_RIGHT = svg('<polyline points="9 6 15 12 9 18"/>', 20, 2.6);
const flagHtml = code => `<span class="nav-flag"><svg viewBox="0 0 30 20" aria-hidden="true" focusable="false"><use href="#flag-${code}"></use></svg></span>`;
// A fejlécben a Szókincs könyv-ikont kap, a többi terület a saját írásjegyét
const areaIcon = mode => (MODE_INFO[mode].area.book ? BOOK : `<span class="nav-pick-glyph" lang="${langInfoOf(mode).speech}">${escHtml(MODE_INFO[mode].area.glyph)}</span>`);

let _open = null;        // 'lang' | 'area' | null
let _inerted = [];
// Előzmények: a saját vissza-lépésünk aszinkron; amíg függ, az új bejegyzést csak utána tesszük fel,
// különben a gyors bezárás és újranyitás összekeverné a vissza gomb sorrendjét
let _pendingBack = 0;
let _deferPush = null;
// A panelek és oldalak: host: az elem; btn: a nyitó gomb (ide megy vissza a fókusz); first: mi kapja a fókuszt; sheet: a mögötte
// lévő sötétített háttérre koppintva bezárul. Más modul az addOverlay-jel vehet fel újat (app/dev-panel.js)
const OVERLAYS = {
  lang: { host: 'lang-sheet', btn: 'lang-pick', first: '.nav-lang.is-active', sheet: true, onOpen: renderLangSheet },
  area: { host: 'area-page', btn: 'area-pick', first: '.area-card.is-active', onOpen: renderAreaPage }
};
const addOverlay = (kind, spec) => { OVERLAYS[kind] = spec; };
const host = kind => document.getElementById(OVERLAYS[kind].host);
const pickBtn = kind => (OVERLAYS[kind].btn ? document.getElementById(OVERLAYS[kind].btn) : null);
const navOverlay = () => _open;

/* ── Fejléc: a két választó az aktuális állapotot mutatja ── */
function renderNavPickers() {
  if (typeof document === 'undefined') return;
  const lang = langOf();
  const L = LANG_INFO[lang];
  const A = MODE_INFO[currentMode].area;
  const lb = document.getElementById('lang-pick');
  if (lb) {
    lb.dataset.lang = lang;
    lb.querySelector('.nav-pick-ico').innerHTML = flagHtml(L.flag);
    lb.querySelector('.nav-pick-label').textContent = L.name;
    lb.setAttribute('aria-label', `Nyelv: ${L.name}. Nyelv választása`);
  }
  const ab = document.getElementById('area-pick');
  if (ab) {
    ab.dataset.area = currentMode;
    ab.querySelector('.nav-pick-ico').innerHTML = areaIcon(currentMode);
    ab.querySelector('.nav-pick-label').textContent = A.short || A.name;
    ab.setAttribute('aria-label', `Tanulási terület: ${A.name}. Terület választása`);
  }
  if (_open === 'lang') renderLangSheet();
  if (_open === 'area') renderAreaPage();
}

/* ── Nyelv választása (alsó panel) ── */
function renderLangSheet() {
  const list = document.getElementById('lang-sheet-list');
  if (!list) return;
  const cur = langOf();
  list.innerHTML = SHOWN_LANGS.map(lang => {
    const L = LANG_INFO[lang], on = lang === cur;
    return `<li><button type="button" class="nav-lang${on ? ' is-active' : ''}" data-lang="${lang}"${on ? ' aria-current="true"' : ''} onclick="chooseLang(${jsArg(lang)})">
      ${flagHtml(L.flag)}
      <span class="nav-lang-text"><span class="nav-lang-name">${escHtml(L.name)}</span><span class="nav-lang-desc">${escHtml(L.desc)}</span></span>
      <span class="nav-radio${on ? ' is-on' : ''}" aria-hidden="true"></span>
    </button></li>`;
  }).join('');
}

/* ── Tanulási területek (külön oldal) ── */
function renderAreaPage() {
  const list = document.getElementById('area-list');
  if (!list) return;
  list.innerHTML = LANG_AREAS[langOf()].map(mode => {
    const A = MODE_INFO[mode].area, L = langInfoOf(mode);
    const on = mode === currentMode;
    return `<li><button type="button" class="area-card${on ? ' is-active' : ''}" data-area="${mode}"${on ? ' aria-current="true"' : ''} onclick="chooseArea(${jsArg(mode)})">
      <span class="area-glyph${L.latin ? ' is-latin' : A.glyph.length > 1 ? ' is-wide' : ''}"${L.latin ? '' : ` lang="${L.speech}"`} aria-hidden="true">${escHtml(A.glyph)}</span>
      <span class="area-text"><span class="area-name">${escHtml(A.name)}</span><span class="area-desc">${escHtml(A.desc)}</span></span>
      ${on ? '<span class="area-badge">Aktív</span>' : `<span class="area-chev">${CHEV_RIGHT}</span>`}
    </button></li>`;
  }).join('');
}

/* ── Nyitás, zárás: előzmény-bejegyzés, a háttér inert, a fókusz visszaadása ── */
function lockBackground(except) {
  _inerted = [...document.body.children].filter(el => el !== except && el.tagName !== 'SCRIPT' && !el.hasAttribute('inert')
    && !el.hasAttribute('aria-live') && !el.classList.contains('toast'));
  _inerted.forEach(el => el.setAttribute('inert', ''));
  document.body.classList.add('nav-locked');
}
function unlockBackground() {
  _inerted.forEach(el => el.removeAttribute('inert'));
  _inerted = [];
  document.body.classList.remove('nav-locked');
}

function pushEntry(kind) {
  if (_pendingBack) { _deferPush = kind; return; }
  try { history.pushState({ lexiNav: kind }, ''); } catch (e) { /* előzmény nélkül is működik */ }
}
function popEntry(kind) {
  if (_deferPush === kind) { _deferPush = null; return; } // a bejegyzése még fel sem került
  try {
    if (history.state?.lexiNav === kind) { _pendingBack++; history.back(); }
  } catch (e) { /* nincs előzmény */ }
}

function openNav(kind) {
  if (_open === kind) return;
  if (_open) closeNav(_open, { focus: false });
  const el = host(kind);
  if (!el) return;
  _open = kind;
  OVERLAYS[kind].onOpen?.();
  el.classList.add('open');
  el.removeAttribute('aria-hidden');
  pickBtn(kind)?.setAttribute('aria-expanded', 'true');
  lockBackground(el);
  pushEntry(kind);
  const first = (OVERLAYS[kind].first && el.querySelector(OVERLAYS[kind].first)) || el.querySelector('button');
  first?.focus({ preventScroll: true });
}

function closeNav(kind, { fromHistory = false, focus = true } = {}) {
  if (_open !== kind) return;
  _open = null;
  const el = host(kind);
  el?.classList.remove('open');
  el?.setAttribute('aria-hidden', 'true');
  pickBtn(kind)?.setAttribute('aria-expanded', 'false');
  unlockBackground();
  OVERLAYS[kind].onClose?.();
  if (!fromHistory) popEntry(kind);
  if (focus) pickBtn(kind)?.focus({ preventScroll: true });
}

const openLangSheet = () => openNav('lang');
const closeLangSheet = () => closeNav('lang');
const openAreaPicker = () => openNav('area');
const closeAreaPicker = () => closeNav('area');

// A választás után a terület kezdőoldala finoman úszik be (csökkentett mozgásnál a CSS kikapcsolja)
function playEnter() {
  const scr = document.getElementById('screen-home');
  if (!scr) return;
  scr.classList.remove('nav-enter');
  void scr.offsetWidth;
  scr.classList.add('nav-enter');
  setTimeout(() => scr.classList.remove('nav-enter'), 400);
}

// Terület: más terület → a kezdőoldala (Kezdőlap fül); ugyanaz → csak bezárul, a háttér oldal marad
function chooseArea(mode) {
  if (!LANG_AREAS[langOf()].includes(mode)) return;
  if (mode === currentMode) { closeAreaPicker(); return; }
  closeNav('area', { focus: false });
  openArea(mode);
  playEnter();
  pickBtn('area')?.focus({ preventScroll: true });
}

// Nyelv: másik nyelv → annak utoljára használt területe, a kezdőoldalán; ugyanaz → csak bezárul
function chooseLang(lang) {
  if (!isShownLang(lang)) return;
  if (lang === langOf()) { closeLangSheet(); return; }
  closeNav('lang', { focus: false });
  openArea(lastArea[lang] || LANG_AREAS[lang][0]);
  playEnter();
  pickBtn('lang')?.focus({ preventScroll: true });
}

if (typeof window !== 'undefined') {
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* régi böngésző */ }
  // Vissza gomb: az előzmény-bejegyzés eltűnt, a nyitott panel vagy oldal bezárul
  window.addEventListener('popstate', () => {
    if (_pendingBack) { // a saját bezárásunk lépése ért ide
      _pendingBack--;
      if (!_pendingBack && _deferPush) { const k = _deferPush; _deferPush = null; if (_open === k) pushEntry(k); }
      return;
    }
    if (_open && history.state?.lexiNav !== _open) closeNav(_open, { fromHistory: true });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && _open) { e.preventDefault(); closeNav(_open); }
  });
  // A panel mögötti sötétített háttérre koppintva bezárul
  document.addEventListener('click', e => {
    if (_open && OVERLAYS[_open].sheet && e.target === host(_open)) closeNav(_open);
  });
}

export { addOverlay, chooseArea, chooseLang, closeAreaPicker, closeLangSheet, closeNav, navOverlay, openAreaPicker, openLangSheet, openNav, renderNavPickers };
