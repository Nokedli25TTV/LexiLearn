// LexiLearn – conj/practice.js (V13.145)
// Ragozás gyakorló japán módban: a Gyakorlás alképernyője (#screen-conj) és a kör (#screen-conj-quiz).
// A képernyőn az alakok csoportjai (udvarias, て-alak, egyszerű, … a Dekiru-lecke számával, ahol először
// szerepelnek), a szavak köre (alapból a tanult igék és melléknevek, ha kevés, a Dekiru első leckéinek szavaival
// kiegészítve; vagy a Dekiru szavai, vagy mind), a válaszadás (gépelés élő kana-előnézettel, vagy választós
// a csoport-szabály csapdáival) és a haladás alakonként. A kör 10 kérdés, a gyengébbek elöl; a válasz után a
// helyes alak (kandzsival, ha lehet) és hibánál a szabály egy mondatban.
// A válaszok a japán napi naplóba kerülnek, és a nap tanult nap (a felhasználó döntése); a szavak tanulási
// adatait (megtanult, ismétlés) nem érinti. Egy alak (szó × alak) 3 egymás utáni helyes válasz után begyakorolt.
import { WORD_NOTES } from '../core/data.js';
import { fmtDuration, todayKey } from '../core/dates.js';
import { romajiToHiragana } from '../core/romaji.js';
import { appData, currentMode } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { isStartedWord } from '../goal/jlpt.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { GROUPS, accepted, allowedForms, classify, conjBase, conjugate, distractors, explain, formsFor, isAdj, withKanji } from './engine.js';

const ROUND_SIZE = 10;
const MIN_POOL = 12;          // ennyi szó alatt a tanultakat a Dekiru első leckéivel egészítjük ki
const MASTER_STREAK = 3;
const ROUNDS_KEPT = 40;
const AUTO_NEXT_MS = 1000;
const DEFAULT_GROUPS = ['polite', 'te', 'plain'];
const SCOPES = { learned: 'Tanult', dekiru: 'Dekiru', all: 'Mind' };
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const GROUP_BY_KEY = Object.fromEntries(GROUPS.map(g => [g.key, g]));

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

function scopeWords(scope, all = conjWords()) {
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
  const o = { groups: DEFAULT_GROUPS, scope: 'learned', input: 'type', ...(appData.japanese.practiceOptions?.conj || {}) };
  o.groups = (Array.isArray(o.groups) ? o.groups : DEFAULT_GROUPS).filter(g => GROUP_BY_KEY[g]);
  if (!SCOPES[o.scope]) o.scope = 'learned';
  if (o.input !== 'type' && o.input !== 'choice') o.input = 'type';
  return o;
}
function setCjOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.conj = { ...cjOpts(), ...patch };
  saveSettings();
}

function recordConjAnswer(kana, form, group, ok) {
  const d = cjData();
  const id = itemId(kana, form);
  const prev = d.items[id] || { s: 0, c: 0, w: 0 };
  d.items[id] = { s: ok ? (prev.s || 0) + 1 : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1), t: todayKey() };
  const tot = d.totals[group] || { c: 0, w: 0 };
  d.totals[group] = { c: tot.c + (ok ? 1 : 0), w: tot.w + (ok ? 0 : 1) };
  const gs = appData.japanese.globalStats;
  if (!gs.studyDays) gs.studyDays = {};
  gs.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // japán módban: a napi napló, és ment
  return { justMastered: ok && d.items[id].s === MASTER_STREAK };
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

// A szavak × a kiválasztott csoportok alakjai; a gyengébbek elöl, szavanként legfeljebb kettő
function buildQuestions(opts = cjOpts(), count = ROUND_SIZE) {
  const groups = new Set(opts.groups);
  const items = [];
  for (const { w, cls, base } of scopeWords(opts.scope)) {
    const forms = formsFor(cls);
    for (const f of allowedForms(base, cls)) {
      const g = forms[f].group;
      if (groups.has(g)) items.push({ w, cls, base, form: f, group: g, id: itemId(w.en, f) });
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
function conjScreenBack() { showScreen('dashboard'); }

function toggleConjGroup(key) {
  if (!GROUP_BY_KEY[key]) return;
  const groups = cjOpts().groups;
  const next = groups.includes(key) ? groups.filter(g => g !== key) : [...groups, key];
  if (!next.length) { showToast('Legalább egy alakcsoport kell.'); return; }
  setCjOpts({ groups: GROUPS.map(g => g.key).filter(k => next.includes(k)) });
  renderConjScreen();
}
function setConjScope(s) { if (SCOPES[s]) { setCjOpts({ scope: s }); renderConjScreen(); } }
function setConjInput(v) { if (v === 'type' || v === 'choice') { setCjOpts({ input: v }); renderConjScreen(); } }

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
  const words = scopeWords(o.scope);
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
  body.innerHTML = `
    <section class="pf-section" aria-labelledby="cj-forms">
      <h2 class="pf-title" id="cj-forms">Alakok</h2>
      <div class="cj-groups">${GROUPS.map(chip).join('')}</div>
    </section>
    <section class="pf-section" aria-labelledby="cj-scope">
      <h2 class="pf-title" id="cj-scope">Szavak</h2>
      ${seg('Szavak', Object.entries(SCOPES), o.scope, 'setConjScope')}
      <p class="pf-text cj-note">${o.scope === 'learned' ? `A már elkezdett és megtanult igék és melléknevek; ha ${MIN_POOL}-nél kevesebb, a Dekiru első leckéinek szavaival egészül ki.` : o.scope === 'dekiru' ? 'A Dekiru mindkét könyvének igéi és melléknevei, akkor is, ha a szót még nem tanultad.' : 'A szótár összes igéje és mellékneve, aminek ismert a csoportja.'}</p>
    </section>
    <section class="pf-section" aria-labelledby="cj-input">
      <h2 class="pf-title" id="cj-input">Válaszadás</h2>
      ${seg('Válaszadás', [['type', 'Gépelés'], ['choice', 'Választós']], o.input, 'setConjInput')}
      <p class="pf-text cj-note">${o.input === 'type' ? 'Romajival gépelsz, alatta élőben látszik a kana (tabete → たべて); kanával is beírhatod.' : 'Négy alak közül választasz; a rossz lehetőségek a másik csoport szabályával vagy rossz hangváltozással készülnek.'}</p>
    </section>
    ${progressHtml()}
    <div class="kana-start">
      <button class="cta-learn cta-compact" onclick="startConjRound()" ${n ? '' : 'disabled'}>
        <span class="cta-main">${n ? `Kör indítása · ${n} kérdés` : 'Nincs ragozható szó'}</span>
      </button>
    </div>`;
}

// A Gyakorlás fül belépő sora (japán módban mindig)
function conjEntryHtml() {
  if (!isJa()) return '';
  const d = appData.japanese.globalStats.conjugation;
  const mastered = d ? Object.keys(d.items || {}).filter(id => levelOf(id) === 'mastered').length : 0;
  const sub = mastered ? `${mastered} alak begyakorolva · igék és melléknevek` : 'Igék és melléknevek: ます, て, ない és a többi';
  return `
    <button class="lesson-hard-btn conj-entry-btn" onclick="openConjScreen()">
      <span class="lesson-hard-main">Ragozás</span>
      <span class="lesson-hard-sub">${escHtml(sub)}</span>
      ${CHEVRON}
    </button>`;
}

/* ── A kör ───────────────────────────────────────────────── */

let C = null;
let _timer = null;

function startConjRound() {
  if (!isJa()) return false;
  const o = cjOpts();
  const items = buildQuestions(o);
  if (!items.length) { showToast('Nincs ragozható szó a kiválasztott alakokhoz.'); return false; }
  return run(items, o.input);
}

function run(items, input, origin = 'conj') {
  clearTimeout(_timer);
  C = { items, input, origin, idx: 0, answers: [], mastered: [], saved: false, cur: null };
  showScreen('conjquiz');
  $('screen-conj-quiz')?.classList.remove('is-end');
  renderQuestion();
  return true;
}

function dictHtml(w) {
  const kanji = w.kanji && !/[・／/]/.test(w.kanji) ? w.kanji : null;
  return kanji
    ? `<span class="cq-word" lang="ja">${escHtml(kanji)}</span><span class="cq-reading" lang="ja">${escHtml(w.en)}</span>`
    : `<span class="cq-word" lang="ja">${escHtml(w.en)}</span>`;
}

function optionsFor(q) {
  const right = conjugate(q.base, q.cls, q.form);
  return shuffle([right, ...shuffle(distractors(q.base, q.cls, q.form)).slice(0, 3)]);
}

function renderQuestion() {
  const q = C.items[C.idx];
  const n = C.items.length;
  const fill = $('cq-fill');
  if (fill) fill.style.transform = `scaleX(${C.idx / n})`;
  const count = $('cq-count');
  if (count) count.textContent = `${C.idx + 1} / ${n}`;
  const typed = C.input === 'type';
  const options = typed ? [] : optionsFor(q);
  C.cur = { q, typed, options, done: false, t0: now() };
  const formLabel = formsFor(q.cls)[q.form].label;
  const answerArea = typed
    ? `<form class="kq-type cq-type" onsubmit="conjSubmitTyped(event)" autocomplete="off">
        <input id="cq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="romaji vagy kana" aria-label="A ragozott alak" oninput="conjPreview()">
        <button type="submit" class="kq-check">Ellenőrzés</button>
      </form>
      <div class="kana-preview cq-preview" id="cq-preview" aria-live="polite"></div>`
    : `<div class="kq-options cq-options" role="group" aria-label="Lehetőségek">${options.map((o, i) => `
        <button type="button" class="kq-opt is-kana cq-opt" data-i="${i}" lang="ja" onclick="conjPick(${i})">${escHtml(o)}</button>`).join('')}
      </div>`;
  $('cq-body').innerHTML = `
    <div class="kq-card cq-card">
      <p class="kq-kind">${isAdj(q.cls) ? (q.cls === 'iadj' ? 'i-melléknév' : 'na-melléknév') : 'Ige'}</p>
      <div class="cq-dict">${dictHtml(q.w)}</div>
      <p class="cq-meaning">${escHtml(q.w.hu)}</p>
      <p class="cq-target"><span>→</span> <b>${escHtml(formLabel)}</b></p>
      <div class="kq-feedback cq-feedback" id="cq-feedback" aria-live="polite"></div>
    </div>
    <button type="button" class="kq-dunno" id="cq-dunno" onclick="conjDontKnow()">Nem tudom</button>
    ${answerArea}
    <div class="next-bar" id="cq-next" hidden><button class="next-btn" onclick="conjNext()">Tovább ${ARROW}</button></div>`;
  if (typed) setTimeout(() => $('cq-input')?.focus({ preventScroll: true }), 30);
}

// Gépelés: romaji → kana élő előnézet
function toKanaInput(s) {
  const t = String(s || '').trim().replace(/\s+/g, '');
  const hira = /[a-z]/i.test(t) ? romajiToHiragana(t.toLowerCase(), { dash: '' }) : t;
  return hira.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}
function conjPreview() {
  const input = $('cq-input');
  const prev = $('cq-preview');
  if (!input || !prev) return;
  prev.textContent = /[a-z]/i.test(input.value) ? toKanaInput(input.value) : '';
}

function answer(ok, given) {
  const c = C?.cur;
  if (!c || c.done) return;
  c.done = true;
  const { q } = c;
  const right = conjugate(q.base, q.cls, q.form);
  const res = recordConjAnswer(q.w.en, q.form, q.group, ok);
  if (res.justMastered) C.mastered.push(q);
  C.answers.push({ q, ok, ms: now() - c.t0, given, right });
  document.querySelectorAll('#cq-body .cq-opt').forEach(b => {
    const o = c.options[Number(b.dataset.i)];
    b.disabled = true;
    b.classList.add(o === right ? 'is-correct' : o === given ? 'is-wrong' : 'is-dim');
  });
  const input = $('cq-input');
  if (input) { input.disabled = true; input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  document.querySelector('#cq-body .kq-check')?.setAttribute('disabled', '');
  $('cq-dunno')?.setAttribute('disabled', '');
  const kanji = withKanji(q.w.kanji, q.base, right);
  const fb = $('cq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${ok ? `Helyes${res.justMastered ? ' · begyakorolt' : ''}` : 'Helyesen:'} <b lang="ja">${escHtml(right)}</b>${kanji ? ` <span class="cq-fb-kanji" lang="ja">${escHtml(kanji)}</span>` : ''}</span>
        <button type="button" class="kq-speak" onclick="speakConj()" aria-label="Felolvasás: ${escHtml(right)}">${SPEAKER}</button>
      </div>
      ${ok ? '' : `<p class="gq-fb-watch">${escHtml(explain(q.base, q.cls, q.form))}</p>`}`;
  }
  if (ok) {
    _timer = setTimeout(conjNext, AUTO_NEXT_MS);
  } else {
    const next = $('cq-next');
    if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
  }
}

function conjPick(i) {
  const c = C?.cur;
  if (!c || c.done || c.typed) return;
  const o = c.options[Number(i)];
  if (o === undefined) return;
  answer(o === conjugate(c.q.base, c.q.cls, c.q.form), o);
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
  if (c) speakWord(conjugate(c.q.base, c.q.cls, c.q.form), false);
}

function conjNext() {
  clearTimeout(_timer);
  if (!C || !C.cur?.done) return;
  C.idx++;
  if (C.idx >= C.items.length) { finish(); return; }
  renderQuestion();
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

function saveRound() {
  if (!C || C.saved || !C.answers.length) return;
  C.saved = true;
  const d = cjData();
  d.rounds = [...(d.rounds || []), { date: todayKey(), total: C.answers.length, correct: C.answers.filter(a => a.ok).length, ms: Math.round(C.answers.reduce((s, a) => s + a.ms, 0)) }].slice(-ROUNDS_KEPT);
  saveStats();
}

function finish() {
  saveRound();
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
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="conjRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>
       <button class="btn-quiet" onclick="startConjRound()">Új kör</button>
       <button class="btn-quiet" onclick="conjQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="startConjRound()"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="conjQuizDone()">Vissza</button>`;
  $('cq-body').innerHTML = `
    <div class="round-end gq-end">
      <header class="re-head">
        <h1 class="re-title">${wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">Ragozás · ${total} kérdés</p>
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

function conjRetryWrong() {
  if (!C?.misses?.length) return;
  run(shuffle(C.misses), C.input, C.origin);
}
function conjQuizDone() { const origin = C?.origin || 'conj'; C = null; showScreen(origin); }
function quitConjQuiz() {
  clearTimeout(_timer);
  if (C && !C.saved && C.answers.length && !$('screen-conj-quiz')?.classList.contains('is-end')) saveRound();
  conjQuizDone();
}

/* ── A Statisztika kártyája (V13.146) ─────────────────────── */

// Összesítés: begyakorolt alakok, csoportonként a pontosság, a legtöbbet rontott ragozások
function conjStatsSummary(limit = 5) {
  const d = appData.japanese.globalStats.conjugation || { items: {}, totals: {} };
  const byEn = new Map(conjWords().map(x => [x.w.en, x]));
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
  const byEn = new Map(conjWords().map(x => [x.w.en, x]));
  const items = ids.map(id => {
    const [en, form] = id.split('|');
    const x = byEn.get(en);
    const f = x && formsFor(x.cls)[form];
    return f ? { w: x.w, cls: x.cls, base: x.base, form, group: f.group, id } : null;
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
    if (!c.done && !c.typed && /^[1-4]$/.test(e.key)) { e.preventDefault(); conjPick(Number(e.key) - 1); return; }
    if (c.done && e.key === 'Enter') { e.preventDefault(); conjNext(); }
  });
}

export {
  buildQuestions, conjDontKnow, conjEntryHtml, conjStatsSummary, conjugateFor, practiceConjIds, conjNext, conjPick, conjPreview, conjQuizDone, conjQuizState, conjRetryWrong, conjScreenBack,
  conjSubmitTyped, conjWords, levelOf as conjLevel, openConjScreen, quitConjQuiz, recordConjAnswer, renderConjScreen, scopeWords,
  setConjInput, setConjScope, speakConj, startConjRound, toKanaInput, toggleConjGroup
};
