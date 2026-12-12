// LexiLearn – features/grammar-screen.js (V13.134, V13.148)
// Nyelvtan: a Gyakorlás alképernyője (mint a Lecke-zárások). Fent egy kétállású választó: N3 (a Dekiruban
// nem szereplő N3 szerkezetek témakörönként) és Leckék (V13.148: a NihonCore tananyaga: előkészítő lecke, a
// Dekiru 48 leckéje könyvenként, 8 kiegészítő lecke). Minden sor egy egységet nyit a lapozó olvasóban
// (grammar.js); a Befejezés után a sor elolvasottként látszik a dátummal.
// V13.173: a leckék sorában a lecke állapota (lesson-status.js): az elsajátított lecke zöld pipát kap, a többinél a
// legfontosabb állapot egy sorban (Ellenőrizve, Tananyag megvan, X / Y lap). A régi elolvasva dátum a leckéknél nem
// számít teljesítésnek. A fejlécben az elsajátított és az ellenőrzött leckék száma.
// A választott fül módonként a gyakorlás beállításai közt mentődik (a Leckék fül kulcsa a régi 'dekiru').
import { fmtDay } from '../core/dates.js';
import { currentMode, state } from '../core/state.js';
import { saveSettings } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { roundResumeHtml } from '../core/round-runs.js';
import { renderLessonTools } from '../practice/lesson-test.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { prefetchCourse } from './course.js';
import { grammarLessons, grammarN3Topics, grammarOf, grammarReadOn, grammarSummary, plainText } from './grammar.js';
import { lessonStatusLine, lessonStatuses } from './lesson-status.js';
import { practicePanelHtml, unitPracticeLine } from './grammar-practice.js';

const TABS = ['n3', 'dekiru'];
// A leckék csoportjai (a lecke book mezője szerint)
const BOOKS = [
  { name: 'Előkészítő', book: 'Előkészítő' },
  { name: 'Dekiru 1', book: 'Dekiru 1' },
  { name: 'Dekiru 2', book: 'Dekiru 2' },
  { name: 'Kiegészítő leckék', book: 'Kiegészítő' }
];
const JA = /[぀-ヿ㐀-鿿]/;
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
const grammarTab = () => (TABS.includes(state.practiceOptions?.grammarTab) ? state.practiceOptions.grammarTab : 'n3');

function openGrammarScreen() { showScreen('grammar'); }
function grammarScreenBack() { openPracticeModules(); } // V13.155: a Gyakorlás Modulok nézetébe

function setGrammarTab(tab) {
  if (!TABS.includes(tab)) return;
  state.practiceOptions = { ...(state.practiceOptions || {}), grammarTab: tab };
  saveSettings();
  renderGrammarScreen();
  document.getElementById(`gs-tab-${tab}`)?.focus({ preventScroll: true });
}

// Egy egység sora: bal oldalt a sorszám (elolvasva, a leckénél elsajátítva zöld pipa), középen a cím és az állapot, a
// végén chevron. st: a lecke állapota (V13.173; az N3 témakörnél nincs)
function rowHtml(key, num, st = null) {
  const g = grammarOf(key);
  const line = st ? lessonStatusLine(st) : null;
  const read = st ? null : grammarReadOn(key);
  const done = st ? st.mastered : !!read;
  const n = `${g.points.length} szerkezet`;
  const arg = typeof key === 'string' ? `'${key}'` : key;
  const prac = unitPracticeLine(key); // V13.141: „3 / 7 begyakorolva”
  // a japán minták a cím alatt; ahol nincs japán minta (az előkészítő lecke), a lecke célja
  const patterns = g.points.map(p => plainText(p.pattern)).filter(p => JA.test(p));
  const sub = line
    ? `<span>${escHtml(line)} · ${prac || n}</span>`
    : read
      ? `<span>Elolvasva · ${escHtml(fmtDay(read))} · ${prac || n}</span>`
      : patterns.length
        ? `<span>${n} · <span lang="ja">${escHtml(patterns.join('　'))}</span></span>`
        : `<span>${n} · ${escHtml(g.lead || '')}</span>`;
  return `
    <li><button class="lt-row gs-row${read ? ' is-read' : ''}${st?.mastered ? ' is-mastered' : ''}" onclick="openGrammar(${arg})">
      <span class="lt-num${!done && JA.test(num) ? ' is-ja" lang="ja' : ''}">${done ? CHECK : escHtml(String(num))}</span>
      <span class="lt-main"><b>${escHtml(g.title)}</b>${sub}</span>
      ${CHEVRON}
    </button></li>`;
}

function tabsHtml(tab) {
  const btn = (key, label) => `<button role="tab" id="gs-tab-${key}" class="${tab === key ? 'active' : ''}" aria-selected="${tab === key}" aria-controls="gs-body" tabindex="${tab === key ? 0 : -1}" onclick="setGrammarTab('${key}')">${label}</button>`;
  return btn('n3', 'N3') + btn('dekiru', 'Leckék');
}

function renderGrammarScreen() {
  const tabs = document.getElementById('gs-tabs');
  if (currentMode !== 'japanese') {
    if (tabs) tabs.hidden = true;
    setHtml('gs-sub', '');
    setHtml('gs-body', '<p class="lt-note">A nyelvtan a japán módhoz tartozik. Válts japán módra a fejlécben.</p>');
    return;
  }
  const tab = grammarTab();
  const s = grammarSummary();
  if (tabs) { tabs.hidden = false; tabs.innerHTML = tabsHtml(tab); }
  if (tab === 'n3') {
    const keys = grammarN3Topics();
    setHtml('gs-sub', `<span><b>${s.n3.read}</b> / ${s.n3.units} témakör elolvasva</span><span>${s.n3.points} szerkezet</span>`);
    setHtml('gs-body', `
      ${practicePanelHtml('n3')}
      <p class="lt-note">Az N3 szerkezetei, amelyek a Dekiru leckéiben nem szerepelnek, témakörönként. Ami a Dekiruban már megvolt, azt a Leckék fülön találod.</p>
      <ul class="lt-list">${keys.map((k, i) => rowHtml(k, i + 1)).join('')}</ul>`);
    return;
  }
  const lessons = grammarLessons();
  const groups = BOOKS.map(b => ({ ...b, lessons: lessons.filter(k => grammarOf(k).book === b.book) })).filter(b => b.lessons.length);
  setHtml('gs-sub', `<span><b>${s.dekiru.mastered}</b> / ${s.dekiru.units} lecke elsajátítva</span><span>${s.dekiru.checked} ellenőrizve</span><span>${s.dekiru.points} szerkezet</span>`);
  // V13.173: a leckék állapota egyszerre (a lapkövetés egyszer olvasódik be)
  const sts = new Map(lessonStatuses(lessons).map((st, i) => [lessons[i], st]));
  // V13.172: a lecke félbehagyott köre (bármelyik leckéé) a Leckék fül tetején
  setHtml('gs-body', roundResumeHtml('lesson') + practicePanelHtml('dekiru') + groups.map(g => `
    <h2 class="detail-title">${g.name}</h2>
    <ul class="lt-list">${g.lessons.map(k => rowHtml(k, grammarOf(k).badge || k, sts.get(k) || null)).join('')}</ul>`).join(''));
  // a leckék a háttérben letöltődnek (offline olvasáshoz)
  prefetchCourse();
}

// A Befejezés után a lista és a Gyakorlás fül belépő sora frissül
if (typeof document !== 'undefined') {
  // V13.141: a gyakorlás beállításainak váltása után is
  document.addEventListener('lexi:grammar-practice', () => { if (document.body?.dataset.screen === 'grammar') renderGrammarScreen(); });
  document.addEventListener('lexi:grammar-read', () => {
    if (document.body?.dataset.screen === 'grammar') renderGrammarScreen();
    renderLessonTools();
  });
  // A fülek közt nyílbillentyűvel is lehet lépni (tablist)
  document.addEventListener('keydown', e => {
    if (!e.target?.closest?.('#gs-tabs') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    setGrammarTab(grammarTab() === 'n3' ? 'dekiru' : 'n3');
  });
}

export { grammarScreenBack, openGrammarScreen, renderGrammarScreen, setGrammarTab };
