// LexiLearn – conj/practice.js (V13.145, V13.150, V13.151)
// Ragozás gyakorló japán módban: a Gyakorlás alképernyője (#screen-conj) és a kör (#screen-conj-quiz).
// A képernyőn az alakok csoportjai (udvarias, て-alak, egyszerű, … a Dekiru-lecke számával, ahol először
// szerepelnek), a szavak köre (alapból a tanult igék és melléknevek, ha kevés, a Dekiru első leckéinek szavaival
// kiegészítve; vagy a Dekiru szavai, vagy mind), a válaszadás (gépelés élő kana-előnézettel, vagy választós
// a csoport-szabály csapdáival) és a haladás alakonként. A kör 10 kérdés, a gyengébbek elöl; a válasz után a
// helyes alak (kandzsival, ha lehet) és hibánál a szabály egy mondatban.
// A válaszok a japán napi naplóba kerülnek, és a nap tanult nap (a felhasználó döntése); a szavak tanulási
// adatait (megtanult, ismétlés) nem érinti. Egy alak (szó × alak) 3 egymás utáni helyes válasz után begyakorolt.
// V13.150 (a NihonCore Ragozójából): az Alapigék köre (168 gyakori ige témák szerint, jelentéssel és
// példamondattal, conj/verbs.js), műveltető-szenvedő alak, Építés (a tő a godan sorai közül, utána a
// toldalék), súgó (először a tő, aztán a toldalék; a súgós helyes válasz nem visz közelebb a begyakoroláshoz),
// a hibás válasz felismerése (másik alak, csoport-tévesztés, rossz sor, kis っ …) jelenkénti eltéréssel, az
// alapigéknél a példamondat és a megjegyzés, a kör végén alakonkénti bontás.
// V13.151 (a NihonCore Melléknév moduljából): az Alapszavak köre a 149 melléknévvel bővül (i- és na-melléknevek
// témaként, conj/adjectives.js), a melléknevek udvarias alakjai és a típuskérdés (i vagy na? két gomb, a
// válaszadás módjától függetlenül), az Építés a melléknevekre is (az いい-nél a tő is kérdés: い vagy よ), és ha
// a válasz egy elfogadott változat (じゃありません, くありません), a visszajelzés ezt is kiírja.
// V13.171: a félbehagyott kör folytatható (core/round-runs.js): a Kilépés gombra és háttérbe tételkor az állása az
// eszközre kerül, a képernyő tetején Folytatom / Elvetem. V13.172: a tanulási útról indított kör is (a Tanulási útról is).
import { WORD_NOTES } from '../core/data.js';
import { fmtDuration, todayKey } from '../core/dates.js';
import { romajiToHiragana } from '../core/romaji.js';
import { clearRound, closeRound, leaveRound, registerRoundModule, roundResumeHtml, storeRound } from '../core/round-runs.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { isStartedWord } from '../goal/jlpt.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { openPracticeModules, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { GROUPS, accepted, allowedForms, buildOptions, buildable, charDiff, classify, conjBase, conjugate, diagnose, distractors, explain, formsFor, isAdj, split, withKanji } from './engine.js';
import { CORE_ADJECTIVES } from './adjectives.js';
import { CORE_VERBS } from './verbs.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { pathActive, pathRoundEnd } from '../path/session.js';

const ROUND_SIZE = 10;
const MIN_POOL = 12;          // ennyi szó alatt a tanultakat a Dekiru első leckéivel egészítjük ki
const MASTER_STREAK = 3;
const ROUNDS_KEPT = 40;
const AUTO_NEXT_MS = 1000;
const DEFAULT_GROUPS = ['polite', 'te', 'plain'];
const SCOPES = { learned: 'Tanult', core: 'Alapszavak', dekiru: 'Dekiru', all: 'Mind' };
const INPUTS = { type: 'Gépelés', choice: 'Választós', build: 'Építés' };
// V13.150: az alapigék témái (a NihonCore Ragozójából); alapból a mindennapi és a mozgást jelentő igék.
// V13.151: a melléknevek két témája (i- és na-melléknevek), alapból bekapcsolva (alakjaik csak a melléknév-
// csoportokkal kerülnek a körbe)
const THEMES = [
  { key: 'daily', name: 'Mindennapok', sub: '飲む, 書く, 話す' },
  { key: 'movement', name: 'Mozgás', sub: '行く, 帰る, 走る' },
  { key: 'transitivity', name: 'Tárgyas és tárgyatlan párok', sub: '開ける / 開く, 止める / 止まる' },
  { key: 'clothing', name: 'Öltözködés', sub: '着る, 脱ぐ, 履く' },
  { key: 'giving', name: 'Adás-kapás', sub: '上げる, 貰う, くれる' },
  { key: 'state', name: 'Állapot és érzékelés', sub: '分かる, 見える, 疲れる' },
  { key: 'weather', name: 'Időjárás', sub: '降る, 吹く, 咲く' },
  { key: 'iadj', name: 'i-melléknevek', sub: '大きい, 高い, 楽しい', adj: true },
  { key: 'naadj', name: 'na-melléknevek', sub: '静か, 有名, きれい', adj: true }
];
const DEFAULT_THEMES = ['daily', 'movement', 'iadj', 'naadj'];
const THEME_KEYS = THEMES.map(t => t.key);
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const BULB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const GROUP_BY_KEY = Object.fromEntries(GROUPS.map(g => [g.key, g]));
// V13.151: a típuskérdés két gombja (a válasz a típus neve, conj/engine.js)
const TYPE_OPTS = [
  { name: 'i-melléknév', sub: '～い, maga ragozódik' },
  { name: 'na-melléknév', sub: 'főnév előtt ～な, utána です' }
];

const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isJa = () => currentMode === 'japanese';
const firstLesson = w => (Array.isArray(w.lesson) ? Math.min(...w.lesson) : Number(w.lesson)) || 999;

/* ── A ragozható szavak ──────────────────────────────────── */

// A japán szótár igéi és melléknevei, amelyeknek ismert a csoportja (a homográf, kétféle írású szavak nélkül)
function conjWords() {
  const seen = new Map();
  for (const w of appData.japanese.words || []) {
    if (seen.has(w.en) || /[・／/]/.test(w.kanji || '')) continue;
    const b = conjBase(w.en);
    const cls = b && classify(b.base, WORD_NOTES[w.en]?.pos);
    if (cls) seen.set(w.en, { w, cls, base: b.base });
  }
  return [...seen.values()];
}

// V13.150: az alapigék (conj/verbs.js), V13.151: és az alapmelléknevek (conj/adjectives.js; a témájuk a
// típusuk). A kulcs a kana (a haladás így közös a szótár azonos szavával); ha két alapszó kanája egyezik, de
// másként ragozódik (帰る / 変える, 切る / 着る), a kandzsi is a kulcs része
let _core = null;
function coreWords() {
  if (_core) return _core;
  const list = [...CORE_VERBS, ...CORE_ADJECTIVES.map(a => ({ ...a, theme: a.cls }))];
  const clsOf = new Map();
  list.forEach(v => { const set = clsOf.get(v.kana) || new Set(); set.add(v.cls); clsOf.set(v.kana, set); });
  _core = list.map(v => ({
    w: { en: clsOf.get(v.kana).size > 1 ? `${v.kana}（${v.kanji}）` : v.kana, kanji: v.kanji, hu: v.hu, level: v.level, ex: v.ex, note: v.note },
    cls: v.cls, base: v.kana, core: true, pseudo: !!v.pseudo, theme: v.theme
  }));
  return _core;
}

function scopeWords(scope, all = conjWords(), themes = cjOpts().themes) {
  if (scope === 'core') { const on = new Set(themes); return coreWords().filter(x => on.has(x.theme)); }
  if (scope === 'all') return all;
  const dekiru = all.filter(x => x.w.lesson && (x.w.source === 'dekiru' || x.w.book)).sort((a, b) => firstLesson(a.w) - firstLesson(b.w));
  if (scope === 'dekiru') return dekiru;
  const learned = all.filter(x => isStartedWord(x.w));
  if (learned.length >= MIN_POOL) return learned;
  const have = new Set(learned.map(x => x.w.en));
  return [...learned, ...dekiru.filter(x => !have.has(x.w.en)).slice(0, MIN_POOL - learned.length)];
}

/* ── Haladás és beállítások ──────────────────────────────── */

function cjData() {
  const gs = appData.japanese.globalStats;
  if (!gs.conjugation) gs.conjugation = { items: {}, totals: {}, rounds: [] };
  return gs.conjugation;
}
const itemId = (kana, form) => `${kana}|${form}`;
const itemStats = id => appData.japanese.globalStats.conjugation?.items?.[id] || null;
function levelOf(id) {
  const s = itemStats(id);
  if (!s || !(s.c + s.w)) return 'new';
  if (s.s >= MASTER_STREAK) return 'mastered';
  return s.s > 0 ? 'learning' : 'bad';
}

function cjOpts() {
  const o = { groups: DEFAULT_GROUPS, scope: 'learned', input: 'type', themes: DEFAULT_THEMES, ...(appData.japanese.practiceOptions?.conj || {}) };
  o.groups = (Array.isArray(o.groups) ? o.groups : DEFAULT_GROUPS).filter(g => GROUP_BY_KEY[g]);
  o.themes = (Array.isArray(o.themes) ? o.themes : DEFAULT_THEMES).filter(t => THEME_KEYS.includes(t));
  if (!o.themes.length) o.themes = DEFAULT_THEMES;
  if (!SCOPES[o.scope]) o.scope = 'learned';
  if (!INPUTS[o.input]) o.input = 'type';
  return o;
}
function setCjOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.conj = { ...cjOpts(), ...patch };
  saveSettings();
}

// hinted: súgóval (V13.150): helyesnek számít, de a sorozat nem nő (nem visz közelebb a begyakoroláshoz)
function recordConjAnswer(kana, form, group, ok, hinted = false) {
  const d = cjData();
  const id = itemId(kana, form);
  const prev = d.items[id] || { s: 0, c: 0, w: 0 };
  d.items[id] = { s: ok ? (prev.s || 0) + (hinted ? 0 : 1) : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1), t: todayKey() };
  const tot = d.totals[group] || { c: 0, w: 0 };
  d.totals[group] = { c: tot.c + (ok ? 1 : 0), w: tot.w + (ok ? 0 : 1) };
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

// A szavak × a kiválasztott csoportok alakjai; a gyengébbek elöl, szavanként legfeljebb kettő.
// Építésnél csak az építhető alakok (szabályos ige, sorváltós alak)
function buildQuestions(opts = cjOpts(), count = ROUND_SIZE) {
  const groups = new Set(opts.groups);
  const items = [];
  for (const x of scopeWords(opts.scope, undefined, opts.themes)) {
    const { w, cls, base } = x;
    const forms = formsFor(cls);
    for (const f of allowedForms(base, cls)) {
      const g = forms[f].group;
      // V13.163: a tanulási út lépése alakokat sorol fel (igénél a nevük, melléknévnél a típussal: iadj:pol, naadj:mod)
      const inForms = opts.forms ? opts.forms.includes(f) || opts.forms.includes(`${cls}:${f}`) : groups.has(g);
      if (!inForms || (opts.input === 'build' && !buildable(base, cls, f))) continue;
      items.push({ w, cls, base, form: f, group: g, id: itemId(w.en, f), core: !!x.core, pseudo: !!x.pseudo });
    }
  }
  const ordered = items.map(q => ({ q, s: needScore(q.id) + Math.random() * 1.5 })).sort((a, b) => b.s - a.s).map(x => x.q);
  const perWord = new Map();
  const out = [];
  for (const q of ordered) {
    const n = perWord.get(q.w.en) || 0;
    if (n >= 2) continue;
    perWord.set(q.w.en, n + 1);
    out.push(q);
    if (out.length >= count) break;
  }
  return shuffle(out);
}

/* ── A Ragozás képernyő ──────────────────────────────────── */

function openConjScreen() { showScreen('conj'); }
function conjScreenBack() { openPracticeModules(); } // V13.155: a Gyakorlás Modulok nézetébe

function toggleConjGroup(key) {
  if (!GROUP_BY_KEY[key]) return;
  const groups = cjOpts().groups;
  const next = groups.includes(key) ? groups.filter(g => g !== key) : [...groups, key];
  if (!next.length) { showToast('Legalább egy alakcsoport kell.'); return; }
  setCjOpts({ groups: GROUPS.map(g => g.key).filter(k => next.includes(k)) });
  renderConjScreen();
}
function setConjScope(s) { if (SCOPES[s]) { setCjOpts({ scope: s }); renderConjScreen(); } }
function setConjInput(v) { if (INPUTS[v]) { setCjOpts({ input: v }); renderConjScreen(); } }
function toggleConjTheme(key) {
  if (!THEME_KEYS.includes(key)) return;
  const themes = cjOpts().themes;
  const next = themes.includes(key) ? themes.filter(t => t !== key) : [...themes, key];
  if (!next.length) { showToast('Legalább egy téma kell.'); return; }
  setCjOpts({ themes: THEME_KEYS.filter(k => next.includes(k)) });
  renderConjScreen();
}

function progressHtml() {
  const d = appData.japanese.globalStats.conjugation;
  if (!d || !Object.keys(d.totals || {}).length) return '';
  const mastered = Object.keys(d.items || {}).filter(id => levelOf(id) === 'mastered').length;
  const rows = GROUPS.filter(g => d.totals[g.key]).map(g => {
    const t = d.totals[g.key];
    const n = t.c + t.w;
    return `
      <div class="perf-row">
        <span class="perf-name">${escHtml(g.name)}<small>${n} válasz</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${t.c / n})"></span></span>
        <span class="perf-pct">${Math.round((t.c / n) * 100)}%</span>
      </div>`;
  }).join('');
  return `
    <section class="pf-section" aria-labelledby="cj-prog">
      <h2 class="pf-title" id="cj-prog">Haladás alakonként</h2>
      <p class="pf-text">${mastered} alak begyakorolt (${MASTER_STREAK} egymás után helyes).</p>
      ${rows}
    </section>`;
}

function renderConjScreen() {
  const body = $('cj-body');
  if (!body) return;
  if (!isJa()) {
    if ($('cj-sub')) $('cj-sub').innerHTML = '';
    body.innerHTML = '<p class="lt-note">A ragozás gyakorló a japán módhoz tartozik. Válts japán módra a fejlécben.</p>';
    return;
  }
  const o = cjOpts();
  const words = scopeWords(o.scope, undefined, o.themes);
  const verbs = words.filter(x => !isAdj(x.cls)).length;
  const adjs = words.length - verbs;
  const total = buildQuestions(o, 10000).length;
  const n = Math.min(ROUND_SIZE, total);
  if ($('cj-sub')) $('cj-sub').innerHTML = `<span><b>${verbs}</b> ige</span><span><b>${adjs}</b> melléknév</span>`;
  const chip = g => {
    const on = o.groups.includes(g.key);
    return `<button type="button" class="cj-group${on ? ' is-on' : ''}" aria-pressed="${on}" onclick="toggleConjGroup('${g.key}')">
      <span class="cj-group-check" aria-hidden="true">${on ? CHECK : ''}</span>
      <span class="cj-group-text"><b>${escHtml(g.name)}</b><span lang="ja">${escHtml(g.sub)}</span></span>
      <span class="cj-group-lesson">${g.lesson}. lecke</span>
    </button>`;
  };
  const seg = (label, items, active, fn) => `<div class="segmented" role="radiogroup" aria-label="${label}">${items.map(([k, name]) => `<button role="radio" class="${active === k ? 'active' : ''}" aria-checked="${active === k}" onclick="${fn}('${k}')">${name}</button>`).join('')}</div>`;
  const themeCount = Object.fromEntries(THEMES.map(t => [t.key, coreWords().filter(x => x.theme === t.key).length]));
  const themeChip = t => {
    const on = o.themes.includes(t.key);
    return `<button type="button" class="cj-group${on ? ' is-on' : ''}" aria-pressed="${on}" onclick="toggleConjTheme('${t.key}')">
      <span class="cj-group-check" aria-hidden="true">${on ? CHECK : ''}</span>
      <span class="cj-group-text"><b>${escHtml(t.name)}</b><span lang="ja">${escHtml(t.sub)}</span></span>
      <span class="cj-group-lesson">${themeCount[t.key]} ${t.adj ? 'melléknév' : 'ige'}</span>
    </button>`;
  };
  const coreVerbs = coreWords().filter(x => !isAdj(x.cls)).length;
  const themesHtml = `
      <p class="cj-sublabel">Igék</p>
      <div class="cj-groups cj-themes">${THEMES.filter(t => !t.adj).map(themeChip).join('')}</div>
      <p class="cj-sublabel">Melléknevek</p>
      <div class="cj-groups cj-themes">${THEMES.filter(t => t.adj).map(themeChip).join('')}</div>`;
  const adjOff = o.scope === 'core' && !GROUPS.some(g => g.key.startsWith('adj') && o.groups.includes(g.key)) && THEMES.some(t => t.adj && o.themes.includes(t.key));
  const scopeNote = {
    learned: `A már elkezdett és megtanult igék és melléknevek; ha ${MIN_POOL}-nél kevesebb, a Dekiru első leckéinek szavaival egészül ki.`,
    core: `${coreVerbs} gyakori ige és ${coreWords().length - coreVerbs} melléknév témák szerint, jelentéssel és példamondattal. Válaszd ki a témákat:`,
    dekiru: 'A Dekiru mindkét könyvének igéi és melléknevei, akkor is, ha a szót még nem tanultad.',
    all: 'A szótár összes igéje és mellékneve, aminek ismert a csoportja.'
  }[o.scope];
  const inputNote = {
    type: 'Romajival gépelsz, alatta élőben látszik a kana (tabete → たべて); kanával is beírhatod. A súgó előbb a tövet, aztán a toldalékot mutatja.',
    choice: 'Négy alak közül választasz; a rossz lehetőségek a másik csoport szabályával vagy rossz hangváltozással készülnek.',
    build: 'Előbb a tövet választod (az u-igéknél az a, i, u, e, o sor közül), aztán a toldalékot. A て- és た-alak, a parancsoló, a műveltető-szenvedő és a rendhagyó igék itt nem szerepelnek.'
  }[o.input];
  body.innerHTML = `${roundResumeHtml('conj')}
    <section class="pf-section" aria-labelledby="cj-forms">
      <h2 class="pf-title" id="cj-forms">Alakok</h2>
      <div class="cj-groups">${GROUPS.map(chip).join('')}</div>
    </section>
    <section class="pf-section" aria-labelledby="cj-scope">
      <h2 class="pf-title" id="cj-scope">Szavak</h2>
      ${seg('Szavak', Object.entries(SCOPES), o.scope, 'setConjScope')}
      <p class="pf-text cj-note">${scopeNote}</p>
      ${o.scope === 'core' ? themesHtml : ''}
      ${adjOff ? '<p class="pf-text cj-note">A melléknevek a fenti melléknév-csoportokkal (udvarias, i vagy na?, egyszerű) kerülnek a körbe.</p>' : ''}
    </section>
    <section class="pf-section" aria-labelledby="cj-input">
      <h2 class="pf-title" id="cj-input">Válaszadás</h2>
      ${seg('Válaszadás', Object.entries(INPUTS), o.input, 'setConjInput')}
      <p class="pf-text cj-note">${inputNote}</p>
    </section>
    ${progressHtml()}
    <div class="kana-start">
      <button class="cta-learn cta-compact" onclick="startConjRound()" ${n ? '' : 'disabled'}>
        <span class="cta-main">${n ? `Kör indítása · ${n} kérdés` : o.input === 'build' ? 'Nincs építhető alak' : 'Nincs ragozható szó'}</span>
      </button>
    </div>`;
}

// A Gyakorlás fül belépő sora (japán módban mindig)
function conjEntryHtml() {
  if (!isJa()) return '';
  const d = appData.japanese.globalStats.conjugation;
  const mastered = d ? Object.keys(d.items || {}).filter(id => levelOf(id) === 'mastered').length : 0;
  // V13.154: modulkártya (a NihonCore Modulok oldalának mintájára)
  return moduleCardHtml({
    cls: 'conj-entry-btn', onclick: 'openConjScreen()', icon: '活', tone: 'coral', phase: 'Igeragozás', title: 'Ragozás',
    desc: 'Igék és melléknevek: ます, て, ない és a többi alak, hibamagyarázattal.',
    meta: mastered ? `${mastered} alak begyakorolva · igék és melléknevek` : 'JLPT N5–N3 · igék és melléknevek'
  });
}

/* ── A kör ───────────────────────────────────────────────── */

let C = null;
let _timer = null;

function startConjRound(over = null) {
  if (!isJa()) return false;
  const o = over ? { ...cjOpts(), ...over } : cjOpts(); // V13.163: a tanulási út lépése a saját beállításokat felülírja (mentés nélkül)
  const items = buildQuestions(o);
  if (!items.length) { showToast('Nincs ragozható szó a kiválasztott alakokhoz.'); return false; }
  return run(items, o.input);
}

function run(items, input, origin = 'conj') {
  clearTimeout(_timer);
  closeRound('conj'); // V13.171: új kör indul, a félbehagyott a körök közé kerül
  C = { items, input, origin, idx: 0, answers: [], mastered: [], saved: false, cur: null };
  showScreen('conjquiz');
  $('screen-conj-quiz')?.classList.remove('is-end');
  renderQuestion();
  return true;
}

// A szótári alak: kandzsi, alatta a kana (a szótár szavainál a bejegyzés, a zárójeles környezettel)
// (a típuskérdésnél a na-melléknév (な) jele nélkül: az elárulná a választ)
function dictHtml(q) {
  const w = q.w;
  const plain = s => (q.form === 'type' ? String(s || '').replace(/[(（]な[)）]$/, '') : s);
  const kanji = w.kanji && !/[・／/]/.test(w.kanji) && plain(w.kanji) !== q.base ? plain(w.kanji) : null;
  const reading = q.core || q.form === 'type' ? q.base : w.en;
  return kanji
    ? `<span class="cq-word" lang="ja">${escHtml(kanji)}</span><span class="cq-reading" lang="ja">${escHtml(reading)}</span>`
    : `<span class="cq-word" lang="ja">${escHtml(reading)}</span>`;
}

function optionsFor(q) {
  const right = conjugate(q.base, q.cls, q.form);
  return shuffle([right, ...shuffle(distractors(q.base, q.cls, q.form)).slice(0, 3)]);
}

// A kérdés fölötti címke (az alapszavaknál a szinttel; a típuskérdésnél a típus nélkül)
function kindOf(q) {
  const lvl = q.core && q.w.level ? ` · ${q.w.level}` : '';
  if (q.form === 'type') return `Melléknév${lvl}`;
  return (isAdj(q.cls) ? (q.cls === 'iadj' ? 'i-melléknév' : 'na-melléknév') : 'Ige') + lvl;
}

// V13.150: Építés: a tő (u-igénél öt sor) és a toldalék gombjai, alatta az összerakott alak
function buildHtml(c) {
  const b = c.build;
  const n = b.stems.length;
  const long = Math.max(...b.stems.map(st => [...st.kana].length)) > 3;
  const piece = (cls, i, text, small, fn, on) => `<button type="button" class="cj-piece ${cls}${on ? ' is-picked' : ''}" data-i="${i}" aria-pressed="${on}" onclick="${fn}(${i})">${small ? `<small>${small}</small>` : ''}<span lang="ja">${escHtml(text)}</span></button>`;
  return `
    <div class="cj-build" role="group" aria-label="Építés">
      <p class="cj-build-label">1. Tő <span>· ${escHtml(b.note)}</span></p>
      <div class="cj-build-row cj-build-stems${n === 1 ? ' is-one' : n === 2 ? ' is-two' : long ? ' is-long' : ''}">${b.stems.map((st, i) => piece('cj-stem', i, st.kana, st.label, 'conjBuildStem', c.pick.stem === i)).join('')}</div>
      <p class="cj-build-label">2. Toldalék</p>
      <div class="cj-build-row cj-build-sufs">${b.suffixes.map((sf, i) => piece('cj-suf', i, sf, '', 'conjBuildSuffix', c.pick.suffix === i)).join('')}</div>
      <div class="cj-build-bottom">
        <p class="cj-build-preview" id="cj-build-preview" aria-live="polite">${buildPreview(c)}</p>
        <button type="button" class="kq-check" id="cj-build-check" onclick="conjBuildCheck()" ${c.pick.stem !== null && c.pick.suffix !== null ? '' : 'disabled'}>Ellenőrzés</button>
      </div>
    </div>`;
}
function buildPreview(c) {
  const st = c.pick.stem !== null ? c.build.stems[c.pick.stem].kana : '…';
  const sf = c.pick.suffix !== null ? c.build.suffixes[c.pick.suffix] : '…';
  return `<span lang="ja">${escHtml(st)}</span><span class="cj-plus">+</span><span lang="ja">${escHtml(sf)}</span>`;
}

function renderQuestion() {
  const q = C.items[C.idx];
  const n = C.items.length;
  const fill = $('cq-fill');
  if (fill) fill.style.transform = `scaleX(${C.idx / n})`;
  const count = $('cq-count');
  if (count) count.textContent = `${C.idx + 1} / ${n}`;
  // Építésnél a nem építhető alak (a Statisztikából vagy régi beállításból indított kör) választós lesz
  // V13.151: a típuskérdés mindig két gomb (i- vagy na-melléknév)
  const isType = q.form === 'type';
  const build = C.input === 'build' && !isType ? buildOptions(q.base, q.cls, q.form) : null;
  const mode = isType ? 'choice' : C.input === 'build' ? (build ? 'build' : 'choice') : C.input;
  const typed = mode === 'type';
  const options = isType ? TYPE_OPTS.map(t => t.name) : mode === 'choice' ? optionsFor(q) : [];
  const sp = split(q.base, q.cls, q.form);
  const hintable = mode !== 'build' && !!(sp && sp.stem && sp.suffix);
  C.cur = { q, mode, typed, build, options, done: false, t0: now(), hint: 0, sp: hintable ? sp : null, pick: { stem: build && build.stems.length === 1 ? 0 : null, suffix: null } };
  const formLabel = formsFor(q.cls)[q.form].label;
  const answerArea = mode === 'type'
    ? `<form class="kq-type cq-type" onsubmit="conjSubmitTyped(event)" autocomplete="off">
        <input id="cq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="romaji vagy kana" aria-label="A ragozott alak" oninput="conjPreview()">
        <button type="submit" class="kq-check">Ellenőrzés</button>
      </form>
      <div class="kana-preview cq-preview" id="cq-preview" aria-live="polite"></div>`
    : mode === 'build'
      ? buildHtml(C.cur)
      : isType
        ? `<div class="kq-options cq-options cj-type-opts" role="group" aria-label="Melyik melléknév?">${TYPE_OPTS.map((t, i) => `
        <button type="button" class="kq-opt cq-opt cj-type-opt" data-i="${i}" onclick="conjPick(${i})"><b>${escHtml(t.name)}</b><small>${escHtml(t.sub)}</small></button>`).join('')}
      </div>`
        : `<div class="kq-options cq-options" role="group" aria-label="Lehetőségek">${options.map((o, i) => `
        <button type="button" class="kq-opt is-kana cq-opt" data-i="${i}" lang="ja" onclick="conjPick(${i})">${escHtml(o)}</button>`).join('')}
      </div>`;
  $('cq-body').innerHTML = `
    <div class="kq-card cq-card">
      <p class="kq-kind">${escHtml(kindOf(q))}</p>
      <div class="cq-dict">${dictHtml(q)}</div>
      <p class="cq-meaning">${escHtml(q.w.hu)}</p>
      <p class="cq-target"><span>→</span> <b>${escHtml(formLabel)}</b></p>
      <div class="cj-hints" id="cj-hints" hidden></div>
      <div class="kq-feedback cq-feedback" id="cq-feedback" aria-live="polite"></div>
    </div>
    <div class="cj-tools">
      ${hintable ? `<button type="button" class="kq-dunno cj-hint-btn" id="cj-hint" onclick="conjHint()">${BULB}<span>Súgó</span></button>` : ''}
      <button type="button" class="kq-dunno" id="cq-dunno" onclick="conjDontKnow()">Nem tudom</button>
    </div>
    ${answerArea}
    <div class="next-bar" id="cq-next" hidden><button class="next-btn" onclick="conjNext()">Tovább ${ARROW}</button></div>`;
  if (typed) setTimeout(() => $('cq-input')?.focus({ preventScroll: true }), 30);
}

// V13.150: súgó: először a tő, másodszorra a toldalék
function conjHint() {
  const c = C?.cur;
  if (!c || c.done || !c.sp || c.hint >= 2) return;
  c.hint++;
  const box = $('cj-hints');
  if (box) {
    box.hidden = false;
    box.innerHTML = `<p><span>Tő</span> <b lang="ja">${escHtml(c.sp.stem)}</b></p>${c.hint > 1 ? ` <p><span>Toldalék</span> <b lang="ja">${escHtml(c.sp.suffix)}</b></p>` : ''}`;
  }
  if (c.hint >= 2) $('cj-hint')?.setAttribute('disabled', '');
  if (c.typed) $('cq-input')?.focus({ preventScroll: true });
}

// V13.150: Építés: a tő és a toldalék kiválasztása, ellenőrzés
function pickPiece(kind, i) {
  const c = C?.cur;
  if (!c || c.done || c.mode !== 'build') return;
  i = Number(i);
  const list = kind === 'stem' ? c.build.stems : c.build.suffixes;
  if (!(i >= 0 && i < list.length)) return;
  c.pick[kind] = i;
  document.querySelectorAll(`#cq-body .cj-${kind === 'stem' ? 'stem' : 'suf'}`).forEach(b => {
    const on = Number(b.dataset.i) === i;
    b.classList.toggle('is-picked', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const prev = $('cj-build-preview');
  if (prev) prev.innerHTML = buildPreview(c);
  const check = $('cj-build-check');
  if (check) check.disabled = c.pick.stem === null || c.pick.suffix === null;
}
function conjBuildStem(i) { pickPiece('stem', i); }
function conjBuildSuffix(i) { pickPiece('suffix', i); }
function conjBuildCheck() {
  const c = C?.cur;
  if (!c || c.done || c.mode !== 'build' || c.pick.stem === null || c.pick.suffix === null) return;
  const st = c.build.stems[c.pick.stem];
  const sf = c.build.suffixes[c.pick.suffix];
  answer(st.col === c.build.stem && sf === c.build.suffix, st.kana + sf);
}

// Gépelés: romaji → kana élő előnézet
// (romajival a „dewa” では: kirei dewa arimasen → きれいではありません)
function toKanaInput(s) {
  const t = String(s || '').trim().replace(/\s+/g, '');
  const hira = /[a-z]/i.test(t) ? romajiToHiragana(t.toLowerCase(), { dash: '' }).replace(/でわ/g, 'では') : t;
  return hira.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}
function conjPreview() {
  const input = $('cq-input');
  const prev = $('cq-preview');
  if (!input || !prev) return;
  prev.textContent = /[a-z]/i.test(input.value) ? toKanaInput(input.value) : '';
}

// A jelek: a beírtban a hibás jel, a helyesben a hiányzó jel kiemelve
const diffHtml = (chars, cls) => chars.map(x => (x.ok ? escHtml(x.ch) : `<mark class="${cls}">${escHtml(x.ch)}</mark>`)).join('');

function answer(ok, given) {
  const c = C?.cur;
  if (!c || c.done) return;
  c.done = true;
  const { q } = c;
  const right = conjugate(q.base, q.cls, q.form);
  const hinted = ok && c.hint > 0;
  const res = recordConjAnswer(q.w.en, q.form, q.group, ok, hinted);
  if (res.justMastered) C.mastered.push(q);
  C.answers.push({ q, ok, ms: now() - c.t0, given, right, hinted });
  storeRound('conj'); // V13.172: a kör állása válaszonként
  document.querySelectorAll('#cq-body .cq-opt').forEach(b => {
    const o = c.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(o === right ? 'is-correct' : o === given ? 'is-wrong' : 'is-dim');
  });
  const input = $('cq-input');
  if (input) { input.disabled = true; input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  document.querySelectorAll('#cq-body .kq-check').forEach(b => b.setAttribute('disabled', ''));
  $('cq-dunno')?.setAttribute('disabled', '');
  $('cj-hint')?.setAttribute('disabled', '');
  if (c.build) {
    const mark = (sel, isRight, picked) => document.querySelectorAll(`#cq-body ${sel}`).forEach(b => {
      const i = Number(b.dataset.i);
      b.disabled = true;
      b.classList.remove('is-picked');
      b.classList.add(isRight(i) ? 'is-correct' : i === picked ? 'is-wrong' : 'is-dim');
    });
    mark('.cj-stem', i => c.build.stems[i].col === c.build.stem, c.pick.stem);
    mark('.cj-suf', i => c.build.suffixes[i] === c.build.suffix, c.pick.suffix);
  }
  // V13.150: a hiba felismerése (a beírt, választott vagy összerakott alakból) és gépelésnél a jelenkénti eltérés
  const isType = q.form === 'type';
  const givenKana = given == null ? '' : c.typed ? toKanaInput(given) : String(given);
  const diag = !ok && givenKana ? diagnose(q.base, q.cls, q.form, givenKana, { pseudo: q.pseudo }) : null;
  const rightKana = isType ? right : toKanaInput(right);
  const diff = !ok && c.typed && /^[ぁ-ゖー]+$/.test(givenKana) && givenKana !== rightKana ? charDiff(givenKana, rightKana) : null;
  const kanji = isType ? null : withKanji(q.w.kanji, q.base, right);
  // V13.151: elfogadott változat (じゃありません, くありません …): a visszajelzés kiírja, hogy ez is jó
  const variant = ok && !isType && givenKana && givenKana !== rightKana && accepted(q.base, q.cls, q.form).map(toKanaInput).includes(givenKana) ? givenKana : null;
  const ex = q.core ? q.w.ex : null;
  const say = isType ? q.base : right;
  const fb = $('cq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${hinted ? ' · súgóval' : res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'} <b${isType ? '' : ' lang="ja"'}>${diff && right === rightKana ? diffHtml(diff.right, 'cj-add') : escHtml(right)}</b>${kanji ? ` <span class="cq-fb-kanji" lang="ja">${escHtml(kanji)}</span>` : ''}</span>
        <button type="button" class="kq-speak" onclick="speakConj()" aria-label="Felolvasás: ${escHtml(say)}">${SPEAKER}</button>
      </div>
      ${variant ? `<p class="cj-alt">A te alakod is jó: <b lang="ja">${escHtml(variant)}</b></p>` : ''}
      ${ok ? '' : `
      ${diff ? `<p class="cj-yours"><span>Te</span> <b lang="ja">${diffHtml(diff.given, 'cj-del')}</b></p>` : ''}
      ${diag ? `<p class="cj-diag"><b>${escHtml(diag.title)}.</b> ${escHtml(diag.text)}</p>` : ''}
      <p class="gq-fb-watch">${escHtml(explain(q.base, q.cls, q.form))}</p>
      ${ex ? `<p class="cj-ex"><span lang="ja">${escHtml(ex.jp)}</span><span>${escHtml(ex.hu)}</span></p>` : ''}
      ${q.core && q.w.note ? `<p class="cj-vnote">${escHtml(q.w.note)}</p>` : ''}`}`;
  }
  if (ok) {
    _timer = setTimeout(conjNext, variant ? AUTO_NEXT_MS * 2 : AUTO_NEXT_MS);
  } else {
    const next = $('cq-next');
    if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
  }
}

function conjPick(i) {
  const c = C?.cur;
  if (!c || c.done || c.mode !== 'choice') return;
  const o = c.options[Number(i)];
  if (o === undefined) return;
  answer(accepted(c.q.base, c.q.cls, c.q.form).includes(o), o);
}
function conjSubmitTyped(e) {
  e?.preventDefault?.();
  const c = C?.cur;
  if (!c || c.done || !c.typed) return;
  const raw = $('cq-input')?.value || '';
  if (!raw.trim()) { $('cq-input')?.focus(); return; }
  const kana = toKanaInput(raw);
  const right = conjugate(c.q.base, c.q.cls, c.q.form);
  // a katakanás szavaknál (ハンサム, メールする) a beírt hiragana is jó: mindkét oldal hiraganára hozva
  const ok = accepted(c.q.base, c.q.cls, c.q.form).map(toKanaInput).includes(kana) || raw.trim() === withKanji(c.q.w.kanji, c.q.base, right);
  answer(ok, raw.trim());
}
function conjDontKnow() { if (C?.cur && !C.cur.done) answer(false, null); }
function speakConj() {
  const c = C?.cur;
  if (c) speakWord(c.q.form === 'type' ? c.q.base : conjugate(c.q.base, c.q.cls, c.q.form), false);
}

function conjNext() {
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
  const d = cjData();
  d.rounds = [...(d.rounds || []), entry].slice(-ROUNDS_KEPT);
  saveStats();
}
function saveRound() {
  if (!C || C.saved || !C.answers.length) return;
  C.saved = true;
  pushRound(roundEntry());
}

function finish() {
  saveRound();
  clearRound('conj'); // V13.171: a kör véget ért, nincs mit folytatni
  const total = C.answers.length;
  const correct = C.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const p = total ? correct / total : 0;
  const ms = C.answers.reduce((s, a) => s + a.ms, 0);
  const misses = C.answers.filter(a => !a.ok);
  C.misses = misses.map(a => a.q);
  const fill = $('cq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-conj-quiz')?.classList.add('is-end');
  const row = (q, right) => `
    <li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(q.base)} → ${escHtml(right)}</span><span class="re-err-kind">${escHtml(formsFor(q.cls)[q.form].label)}</span></span><span class="re-err-meaning">${escHtml(explain(q.base, q.cls, q.form))}</span></li>`;
  const path = pathRoundEnd('conj', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="conjRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'startConjRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="conjQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'startConjRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="conjQuizDone()">Vissza</button>`;
  $('cq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Ragozás · ${total} kérdés</p>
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
        <ul class="re-err-list re-learned-list">${C.mastered.map(q => `<li class="re-err gq-end-row"><span class="re-err-word"><span lang="ja">${escHtml(q.base)} → ${escHtml(conjugate(q.base, q.cls, q.form))}</span></span><span class="re-err-meaning">${escHtml(formsFor(q.cls)[q.form].label)}</span></li>`).join('')}</ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(a => row(a.q, a.right)).join('')}</ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  C.cur = null;
}

// V13.150: alakonként (ha a körben több alak volt)
function breakdownHtml(answers) {
  const by = new Map();
  answers.forEach(a => {
    const key = `${isAdj(a.q.cls) ? 'a' : 'v'}:${a.q.form}`;
    const r = by.get(key) || { label: formsFor(a.q.cls)[a.q.form].label.replace(/\s*\(.*\)$/, ''), c: 0, n: 0 };
    r.n++;
    if (a.ok) r.c++;
    by.set(key, r);
  });
  if (by.size < 2) return '';
  const rows = [...by.values()].map(r => `
    <div class="perf-row">
      <span class="perf-name">${escHtml(r.label)}<small>${r.c} / ${r.n} helyes</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${r.c / r.n})"></span></span>
      <span class="perf-pct">${Math.round((r.c / r.n) * 100)}%</span>
    </div>`).join('');
  return `
      <section class="cj-breakdown" aria-labelledby="cj-bd">
        <h2 class="detail-title" id="cj-bd">Alakonként</h2>
        ${rows}
      </section>`;
}

function conjRetryWrong() {
  if (!C?.misses?.length) return;
  run(shuffle(C.misses), C.input, C.origin);
}
function conjQuizDone() { const origin = C?.origin || 'conj'; C = null; showScreen(pathActive('conj') ? 'path' : origin); }
// Kilépés a kör közben: a válaszok már mentve vannak; V13.171: a kör állása az eszközre kerül, és a képernyő tetejéről
// folytatható (a tanulási útról indított kör nem: az a körök közé kerül félbehagyva)
function quitConjQuiz() {
  clearTimeout(_timer);
  if (C && !$('screen-conj-quiz')?.classList.contains('is-end')) {
    leaveRound('conj');
  }
  conjQuizDone();
}

/* ── V13.171: a félbehagyott kör (core/round-runs.js) ────── */

function conjSnapshot() {
  if (!C || C.saved || !C.answers.length || $('screen-conj-quiz')?.classList.contains('is-end')) return null;
  const next = C.cur?.done ? C.idx + 1 : C.idx; // a megválaszolt (a Továbbra váró) kérdés után
  return {
    entry: roundEntry(),
    where: { done: next, total: C.items.length },
    resume: {
      ids: C.items.map(q => q.id), input: C.input, origin: C.origin, idx: next,
      answers: C.answers.map(a => ({ id: a.q.id, ok: !!a.ok, ms: Math.round(a.ms || 0), given: a.given ?? null, right: a.right, hinted: !!a.hinted })),
      mastered: C.mastered.map(q => q.id)
    }
  };
}

// A kérdések az azonosítójukból (mint a Statisztika „Gyakorlás ezekkel” köre); ha egy már nincs meg, a kör nem folytatható
function conjItemsOf(ids, byEn = wordsByKey()) {
  const items = ids.map(id => {
    const [en, form] = String(id).split('|');
    const x = byEn.get(en);
    const f = x && formsFor(x.cls)[form];
    return f ? { w: x.w, cls: x.cls, base: x.base, form, group: f.group, id, core: !!x.core, pseudo: !!x.pseudo } : null;
  });
  return items.every(Boolean) ? items : null;
}

function resumeConjRound(d) {
  if (!isJa() || !d || !Array.isArray(d.ids) || !d.ids.length || !Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.ids.length) return false;
  const byEn = wordsByKey();
  const items = conjItemsOf(d.ids, byEn);
  const answered = Array.isArray(d.answers) ? d.answers : [];
  const qs = conjItemsOf(answered.map(a => a?.id), byEn);
  const mastered = conjItemsOf(d.mastered || [], byEn);
  if (!items || !qs || !mastered) return false;
  clearTimeout(_timer);
  C = {
    items, input: INPUTS[d.input] ? d.input : 'choice', origin: typeof d.origin === 'string' ? d.origin : 'conj', idx: d.idx,
    answers: answered.map((a, i) => ({ q: qs[i], ok: !!a.ok, ms: Number(a.ms) || 0, given: a.given ?? null, right: a.right, hinted: !!a.hinted })),
    mastered, saved: false, cur: null
  };
  showScreen('conjquiz');
  $('screen-conj-quiz')?.classList.remove('is-end');
  if (C.idx >= C.items.length) finish(); else renderQuestion();
  return true;
}

registerRoundModule('conj', {
  screen: 'conjquiz', place: 'a Ragozás oldalán', snapshot: conjSnapshot, commit: pushRound, resume: resumeConjRound, current: () => C?.cur,
  render: () => { if (document.body?.dataset.screen === 'conj') renderConjScreen(); }
});

/* ── A Statisztika kártyája (V13.146) ─────────────────────── */

// A haladás kulcsa → a szó (az alapszavak és a szótár szavai). Azonos kulcsnál az alapszó (jelentéssel, szinttel,
// példamondattal; V13.151), ha ugyanúgy ragozódik, különben a szótár szava
function wordsByKey() {
  const map = new Map(conjWords().map(x => [x.w.en, x]));
  coreWords().forEach(x => { const d = map.get(x.w.en); if (!d || d.cls === x.cls) map.set(x.w.en, x); });
  return map;
}

// Összesítés: begyakorolt alakok, csoportonként a pontosság, a legtöbbet rontott ragozások
function conjStatsSummary(limit = 5) {
  const d = appData.japanese.globalStats.conjugation || { items: {}, totals: {} };
  const byEn = wordsByKey();
  const items = Object.entries(d.items || {});
  const mastered = items.filter(([id]) => levelOf(id) === 'mastered').length;
  const groups = GROUPS.filter(g => d.totals?.[g.key]).map(g => ({ key: g.key, name: g.name, ...d.totals[g.key] }));
  const hardest = items.filter(([, s]) => s.w > 0)
    .sort((a, b) => b[1].w / (b[1].c + b[1].w) - a[1].w / (a[1].c + a[1].w) || b[1].w - a[1].w)
    .map(([id, s]) => {
      const [en, form] = id.split('|');
      const x = byEn.get(en);
      if (!x || !formsFor(x.cls)[form]) return null;
      return { id, en, form, base: x.base, cls: x.cls, w: s.w, c: s.c, right: conjugate(x.base, x.cls, form), label: formsFor(x.cls)[form].label };
    })
    .filter(Boolean)
    .slice(0, limit);
  return { mastered, groups, hardest, answers: groups.reduce((n, g) => n + g.c + g.w, 0) };
}

// Kör a megadott ragozásokból (a Statisztika „Gyakorlás ezekkel” gombja); a vége a Statisztikába tér vissza
function practiceConjIds(ids) {
  if (!isJa() || !ids?.length) return false;
  const byEn = wordsByKey();
  const items = ids.map(id => {
    const [en, form] = id.split('|');
    const x = byEn.get(en);
    const f = x && formsFor(x.cls)[form];
    return f ? { w: x.w, cls: x.cls, base: x.base, form, group: f.group, id, core: !!x.core, pseudo: !!x.pseudo } : null;
  }).filter(Boolean);
  if (!items.length) return false;
  return run(shuffle(items), cjOpts().input, 'stats');
}

const conjQuizState = () => C;
const conjugateFor = q => conjugate(q.base, q.cls, q.form);

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'conjquiz' || !C || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); quitConjQuiz(); return; }
    const c = C.cur;
    if (!c) return;
    if (!c.done && c.mode === 'choice' && /^[1-4]$/.test(e.key)) { e.preventDefault(); conjPick(Number(e.key) - 1); return; }
    if (!c.done && c.mode === 'build' && e.key === 'Enter') { e.preventDefault(); conjBuildCheck(); return; }
    if (c.done && e.key === 'Enter') { e.preventDefault(); conjNext(); }
  });
}

export {
  buildQuestions, conjBuildCheck, conjBuildStem, conjBuildSuffix, conjDontKnow, conjEntryHtml, conjHint, conjStatsSummary, conjugateFor, practiceConjIds, conjNext, conjPick, conjPreview, conjQuizDone, conjQuizState, conjRetryWrong, conjScreenBack,
  conjSubmitTyped, conjWords, coreWords as conjCoreWords, levelOf as conjLevel, openConjScreen, quitConjQuiz, recordConjAnswer, renderConjScreen, scopeWords,
  setConjInput, setConjScope, speakConj, startConjRound, toKanaInput, toggleConjGroup, toggleConjTheme
};
