// LexiLearn – features/course-quiz.js (V13.149)
// A lecke körei (a NihonCore lecke-ellenőrzése), az olvasó „Ellenőrizd magad” lapjáról:
//   · Ellenőrző kör: 10 kérdés, 6 a lecke saját kérdéseiből, a többi a példamondatokból (japán → magyar és
//     magyar → japán); az előkészítő leckénél csak a saját kérdései (ott még nem olvasol kanát).
//   · Hallás utáni kör: 10 példamondat hallás után, mit jelent (legalább 8 példa kell; az előkészítőnél nincs).
//   · Olvasás: a lecke rövid szövege minden kérdés fölött, a kérdések a tartalmáról; a fordítás a végén.
// 60%-tól megvan. A „Hibáim újra” az elrontott kérdéseket hozza vissza: ez nem számít eredménynek.
// Minden válasz a japán napi naplóba megy (logActivity, studyDays). Az eredmény a japán statisztikában:
// globalStats.courseRounds[leckeId][fajta] = { best, last, n, t, passed } (százalék, körök száma, utolsó nap,
// az első sikeres kör napja). A kör keretét a nyelvtani kör adja (#screen-course-quiz, kq-* / gq-* stílusok).
import { todayKey } from '../core/dates.js';
import { currentMode, state } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { showScreen } from '../ui/screens.js';
import { pathActive, pathRoundEnd } from '../path/session.js';
import { courseKey, courseLabel } from './course.js';
import { hasJa, ja, rich, say, shuffle } from './course-text.js';

const ROUND = 10;
const OWN_PER_ROUND = 6;
const PASS = 60;
const ROUND_KINDS = ['check', 'listen', 'read'];
const KIND_NAME = { check: 'Ellenőrző kör', listen: 'Hallás utáni kör', read: 'Olvasás' };
const KIND_TAG = { check: 'Ellenőrzés', listen: 'Hallás', read: 'Olvasás' };
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const PLAY = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5z"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

/* ── A körök kérdései ───────────────────────────────────── */

// A lecke példamondatai és kifejezései (a pont sorszámával: a rossz válaszok előbb ugyanonnan jönnek)
const examplesOf = lesson => [
  ...lesson.points.flatMap((p, pi) => p.examples.map(ex => ({ ex, point: pi }))),
  ...(lesson.phrases || []).map(ex => ({ ex, point: 'phrases' }))
];
function pickOthers(all, item, field) {
  const out = [];
  [...shuffle(all.filter(x => x !== item && x.point === item.point)), ...shuffle(all.filter(x => x.point !== item.point))].forEach(x => {
    const v = x.ex[field];
    if (out.length < 3 && v !== item.ex[field] && !out.includes(v)) out.push(v);
  });
  return out;
}
// A példamondatokból: felváltva „mit jelent?” (japán → magyar) és „melyik a japán mondat?” (magyar → japán)
function generated(lesson, n) {
  const all = examplesOf(lesson);
  const out = [];
  shuffle(all).forEach(item => {
    if (out.length >= n) return;
    const toHu = out.length % 2 === 0;
    const wrong = pickOthers(all, item, toHu ? 'hu' : 'jp');
    if (wrong.length < 3) return;
    out.push(toHu
      ? { q: 'Mit jelent ez a mondat?', jp: item.ex.jp, a: item.ex.hu, wrong, why: `Így olvasod: ${item.ex.romaji}`, gen: true }
      : { q: `„${item.ex.hu}” Melyik a japán mondat?`, a: item.ex.jp, wrong, why: `Így olvasod: ${item.ex.romaji}`, gen: true });
  });
  return out;
}
const card = q => ({ q, options: shuffle([q.a, ...q.wrong]) });

function buildCheck(lesson) {
  const own = shuffle(lesson.quiz).slice(0, lesson.ownOnly ? ROUND : OWN_PER_ROUND);
  let qs = lesson.ownOnly ? own : [...own, ...generated(lesson, ROUND - own.length)];
  if (qs.length < ROUND) qs = [...qs, ...shuffle(lesson.quiz).filter(q => !qs.includes(q)).slice(0, ROUND - qs.length)];
  return shuffle(qs).map(card);
}
const canListen = lesson => !lesson.ownOnly && examplesOf(lesson).length >= 8;
function buildListen(lesson) {
  const all = examplesOf(lesson);
  return shuffle(all).slice(0, ROUND).map(item => {
    const wrong = pickOthers(all, item, 'hu');
    return card({ listen: true, q: 'Mit hallasz?', ex: item.ex, a: item.ex.hu, wrong, why: `Így olvasod: ${item.ex.romaji}` });
  }).filter(c => c.options.length === 4);
}
const readingOf = lesson => (lesson.reading?.text?.length && lesson.reading.questions?.length >= 3 ? lesson.reading : null);
// Az olvasás kérdései a szöveg sorrendjében
const buildRead = lesson => (readingOf(lesson)?.questions || []).map((q, i) => card({ ...q, read: true, no: i }));
const roundKinds = lesson => ROUND_KINDS.filter(k => (k === 'listen' ? canListen(lesson) : k === 'read' ? !!readingOf(lesson) : true));

/* ── Eredmények (japán statisztika) ─────────────────────── */

const roundStat = (lessonId, kind) => (currentMode === 'japanese' && state.globalStats?.courseRounds?.[lessonId]?.[kind]) || null;
function recordRound(lessonId, kind, pct) {
  if (currentMode !== 'japanese' || !state.globalStats) return;
  const all = { ...(state.globalStats.courseRounds || {}) };
  const mine = { ...(all[lessonId] || {}) };
  const prev = mine[kind] || {};
  mine[kind] = { best: Math.max(prev.best || 0, pct), last: pct, n: (prev.n || 0) + 1, t: todayKey(), passed: prev.passed || (pct >= PASS ? todayKey() : null) };
  all[lessonId] = mine;
  state.globalStats.courseRounds = all;
  saveStats();
}

/* ── A kör ──────────────────────────────────────────────── */

let R = null; // { lesson, key, kind, cards, idx, answers: [{ ok, ms }], retry, origin, cur: { done, t0 }, base }
let _resume = null; // a visszatérés az olvasóba (grammar.js adja: a lecke „Ellenőrizd magad” lapja)
const $ = id => document.getElementById(id);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const unitTitle = () => `${courseLabel(R.key)} · ${KIND_TAG[R.kind]}`;

function setCourseQuizResume(fn) { _resume = fn; }

// Egy kör indítása (retryCards: az előző kör elrontott kártyái, a kör fajtája marad)
function runCourseRound(lesson, kind, origin = 'grammar', retryCards = null) {
  if (currentMode !== 'japanese' || !lesson || !ROUND_KINDS.includes(kind) || !roundKinds(lesson).includes(kind)) return false;
  const retry = Array.isArray(retryCards) && retryCards.length > 0;
  const cards = retry ? shuffle(retryCards).map(c => ({ q: c.q, options: shuffle(c.options) }))
    : kind === 'listen' ? buildListen(lesson) : kind === 'read' ? buildRead(lesson) : buildCheck(lesson);
  if (!cards.length) return false;
  R = { lesson, key: courseKey(lesson.id), kind, cards, idx: 0, answers: [], retry, origin, cur: null, base: retry ? R?.base : null };
  showScreen('coursequiz');
  $('screen-course-quiz')?.classList.remove('is-end');
  renderCard();
  return true;
}

function passageHtml(set) {
  const paras = [];
  set.text.forEach(s => { if (s.par || !paras.length) paras.push([]); paras[paras.length - 1].push(s); });
  const spaced = set.text.some(s => /\s/.test(s.jp));
  return `
    <section class="lq-passage">
      <p class="wi-label">Olvasd el a szöveget</p>
      ${set.title ? `<h2 class="lq-passage-title" lang="ja">${ja(set.title)}</h2>` : ''}
      <div class="lq-passage-text" lang="ja">${paras.map(p => `<p>${p.map(s => ja(s.jp)).join(spaced ? ' ' : '')}</p>`).join('')}</div>
      ${set.words?.length ? `<dl class="lq-words">${set.words.map(w => `<div><dt lang="ja">${ja(w.jp)}</dt><dd>${escHtml(w.hu)}</dd></div>`).join('')}</dl>` : ''}
    </section>`;
}

// Mit lehet felolvasni a kártyán: a hallott mondat, a kérdés japán mondata, vagy a japán válasz
function speakable(q) {
  if (q.listen) return q.ex.jp;
  if (q.jp) return q.jp;
  return hasJa(q.a) ? q.a : null;
}

function renderCard() {
  const c = R.cards[R.idx];
  const q = c.q;
  const n = R.cards.length;
  R.cur = { done: false, t0: now() };
  const fill = $('lq-fill');
  if (fill) fill.style.transform = `scaleX(${R.idx / n})`;
  const count = $('lq-count');
  if (count) count.textContent = `${R.idx + 1} / ${n}`;
  $('lq-body').innerHTML = `
    <div class="kq-card gq-card lq-card${q.read ? ' is-read' : ''}">
      <p class="kq-kind">${escHtml(unitTitle())}${R.retry ? ' · Hibáim újra' : ''}</p>
      ${q.read ? passageHtml(readingOf(R.lesson)) : ''}
      <p class="lq-ask" id="lq-ask">${ja(q.q)}</p>
      ${q.jp ? `<p class="gq-ja lq-ja" lang="ja">${ja(q.jp)}</p>` : ''}
      ${q.listen ? `
      <div class="lq-listen">
        <button type="button" class="lq-play" onclick="courseQuizPlay()" aria-label="Lejátszás">${PLAY}</button>
        <button type="button" class="lq-show" id="lq-show" onclick="courseQuizShowText()">Nem szól? Mutasd leírva</button>
      </div>
      <p class="gq-ja lq-ja lq-listen-text" id="lq-listen-text" lang="ja" hidden>${ja(q.ex.jp)}</p>` : ''}
      <div class="gq-feedback" id="lq-feedback" aria-live="polite"></div>
    </div>
    <div class="gq-options" role="group" aria-label="Lehetőségek">
      ${c.options.map((o, i) => `<button type="button" class="gq-opt${hasJa(o) ? ' is-ja' : ''}"${hasJa(o) ? ' lang="ja"' : ''} data-i="${i}" onclick="courseQuizPick(${i})">${ja(o)}</button>`).join('')}
    </div>
    <button type="button" class="kq-dunno lq-dunno" id="lq-dunno" onclick="courseQuizPick(-1)">Nem tudom</button>
    <div class="next-bar" id="lq-next" hidden><button class="next-btn" onclick="courseQuizNext()">${R.idx + 1 >= n ? 'Eredmény' : 'Tovább'} ${ARROW}</button></div>`;
  if (q.listen) courseQuizPlay();
  // olvasásnál a második kérdéstől a kérdéshez görget (a szöveg fölötte marad)
  if (q.read && R.idx > 0) $('lq-ask')?.scrollIntoView?.({ block: 'start' });
  else if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

function courseQuizPlay() {
  const q = R?.cards[R.idx]?.q;
  if (q?.listen) speakWord(say(q.ex.jp), false);
}
function courseQuizShowText() {
  const el = $('lq-listen-text');
  if (el) el.hidden = false;
  const btn = $('lq-show');
  if (btn) btn.hidden = true;
}
function courseQuizSpeak() {
  const q = R?.cards[R.idx]?.q;
  const t = q && speakable(q);
  if (t) speakWord(say(t), false);
}

// Válasz: i a lehetőség sorszáma, -1 a „Nem tudom”
function courseQuizPick(i) {
  const c = R?.cards[R.idx];
  if (!c || !R.cur || R.cur.done) return;
  i = Number(i);
  if (i !== -1 && c.options[i] === undefined) return;
  R.cur.done = true;
  const q = c.q;
  const right = c.options.indexOf(q.a);
  const ok = i === right;
  R.answers.push({ ok, ms: now() - R.cur.t0, pick: i });
  if (!state.globalStats.studyDays) state.globalStats.studyDays = {};
  state.globalStats.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // a japán napi napló (ez menti is a statisztikát)
  document.querySelectorAll('#lq-body .gq-opt').forEach(b => {
    const k = Number(b.dataset.i);
    b.disabled = true;
    b.classList.add(k === right ? 'is-correct' : k === i ? 'is-wrong' : 'is-dim');
  });
  const dunno = $('lq-dunno');
  if (dunno) dunno.hidden = true;
  const show = $('lq-show');
  if (show) show.hidden = true;
  const title = ok ? 'Így van' : i === -1 ? 'Ez a helyes válasz' : 'Nézzük meg együtt';
  const fb = $('lq-feedback');
  if (fb) {
    fb.innerHTML = `
      <div class="gq-fb-line">
        <span class="${ok ? 'kq-ok' : 'gq-fb-wrong'}">${title}</span>
        ${speakable(q) ? `<button type="button" class="kq-speak" onclick="courseQuizSpeak()" aria-label="Felolvasás">${SPEAKER}</button>` : ''}
      </div>
      ${q.listen ? `<p class="lq-heard"><span class="wi-label">Ezt hallottad</span><span class="gq-ja" lang="ja">${ja(q.ex.jp)}</span></p>` : ''}
      ${q.why ? `<p class="lq-why">${rich(q.why)}</p>` : ''}`;
  }
  const text = $('lq-listen-text');
  if (text) text.hidden = true; // a válasz után a „Ezt hallottad” mutatja
  const next = $('lq-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

function courseQuizNext() {
  if (!R?.cur?.done) return;
  R.idx++;
  if (R.idx >= R.cards.length) finish(); else renderCard();
}

/* ── Összesítő ──────────────────────────────────────────── */

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : `${Math.floor(s / 60)} p ${s % 60} mp`; };

function finish() {
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const wasPassed = !!roundStat(R.lesson.id, R.kind)?.passed; // V13.163: a tanulási út lépéséhez (kész volt-e előtte)
  if (!R.retry) {
    R.base = { passed: pct >= PASS };
    recordRound(R.lesson.id, R.kind, pct);
  }
  const passed = R.base ? R.base.passed : pct >= PASS;
  const missed = R.cards.filter((c, i) => R.answers[i] && !R.answers[i].ok);
  R.missed = missed;
  R.cur = null;
  const kinds = roundKinds(R.lesson);
  const nextKind = kinds.find(k => k !== R.kind && !roundStat(R.lesson.id, k)?.passed) || null;
  R.nextKind = nextKind;
  const fill = $('lq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-course-quiz')?.classList.add('is-end');

  const title = R.retry
    ? (missed.length ? `Még ${missed.length} kérdés nem megy` : 'Kijavítottad a hibáidat')
    : !passed ? 'Még egy kör, és megvan' : R.kind === 'listen' ? 'Megvan a hallás utáni kör' : R.kind === 'read' ? 'Megvan az olvasás' : 'Megvan a lecke';
  const note = missed.length
    ? (passed ? 'Amit elrontottál, most rögtön átveheted újra, vagy mehetsz tovább.' : `Előbb vedd át újra, amit elrontottál, aztán jöhet egy új kör: ${PASS}% kell.`)
    : R.retry ? (passed ? 'Minden kérdés megvan.' : `Minden kérdés megvan. Most jöhet egy új, teljes kör: ${PASS}% kell.`)
    : nextKind ? `Jöhet a következő: ${KIND_NAME[nextKind].toLowerCase()}.` : 'A lecke minden köre megvan.';
  const row = c => {
    const q = c.q;
    const ask = q.listen ? q.ex.jp : q.jp || q.q;
    return `<li class="re-err gq-end-row lq-end-row"><span class="lq-end-q"${hasJa(ask) ? ' lang="ja"' : ''}>${ja(ask)}</span><span class="lq-end-a"${hasJa(q.a) ? ' lang="ja"' : ''}>${ja(q.a)}</span></li>`;
  };
  // V13.163: a tanulási út lépéséről indított kör: a lépés eredménye, és a Vissza az útra visz
  const path = pathRoundEnd('lesson', correct, total, { retry: R.retry, lesson: R.lesson.id, round: R.kind, wasDone: wasPassed });
  const backLabel = path.active ? 'Vissza az útra' : 'Vissza a leckéhez';
  const primary = missed.length ? ['courseQuizRetry()', `Hibáim újra · ${missed.length} kérdés`]
    : !passed ? ['courseQuizAgain()', 'Új kör']
    : nextKind ? [`courseQuizGo('${nextKind}')`, KIND_NAME[nextKind]]
    : ['courseQuizBack()', backLabel];
  const quiet = [
    primary[0] !== 'courseQuizAgain()' ? ['courseQuizAgain()', 'Új kör'] : null,
    missed.length && passed && nextKind ? [`courseQuizGo('${nextKind}')`, KIND_NAME[nextKind]] : null,
    primary[0] !== 'courseQuizBack()' ? ['courseQuizBack()', backLabel] : null
  ].filter(Boolean);
  const set = R.kind === 'read' ? readingOf(R.lesson) : null;
  $('lq-body').innerHTML = `
    <div class="round-end gq-end lq-end">
      <header class="re-head">
        <h1 class="re-title">${title}</h1>
        <p class="re-subtitle">${escHtml(courseLabel(R.key))} · ${KIND_NAME[R.kind]}${R.retry ? ' · Hibáim újra' : ''} · ${total} kérdés</p>
      </header>
      ${path.html}
      <section class="goal re-score${passed && !missed.length ? ' is-done' : ''}" aria-label="Eredmény">
        <div class="goal-head"><span class="goal-label">Eredmény</span><span class="goal-count"><strong>${correct} / ${total}</strong> · ${pct}%</span></div>
        <div class="goal-bar" style="--p:${total ? correct / total : 0}"><div class="goal-bar-fill"></div></div>
      </section>
      <p class="lq-end-note">${escHtml(note)}</p>
      <dl class="kpi-strip re-kpis">
        <div class="kpi"><dt class="kpi-label">Helyes</dt><dd class="kpi-value">${correct}</dd></div>
        <div class="kpi"><dt class="kpi-label">Hibás</dt><dd class="kpi-value">${total - correct}</dd></div>
        <div class="kpi"><dt class="kpi-label">Idő</dt><dd class="kpi-value">${fmtSecs(R.answers.reduce((s, a) => s + a.ms, 0))}</dd></div>
      </dl>
      ${missed.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ment · ${missed.length}</h2>
        <ul class="re-err-list">${missed.map(row).join('')}</ul>
      </section>` : ''}
      ${set ? `
      <section class="lq-trans">
        <h2 class="detail-title">A szöveg és a fordítása</h2>
        ${set.title ? `<p class="lq-trans-title"><span lang="ja">${ja(set.title)}</span>${set.titleHu ? `<span>${escHtml(set.titleHu)}</span>` : ''}</p>` : ''}
        <ol class="lq-trans-list">${set.text.map(s => `<li><span class="lq-trans-ja" lang="ja">${ja(s.jp)}</span><span class="lq-trans-hu">${escHtml(s.hu)}</span></li>`).join('')}</ol>
      </section>` : ''}
      <div class="re-actions">
        <button class="cta-learn cta-compact" onclick="${primary[0]}"><span class="cta-main">${primary[1]}</span></button>
        ${quiet.map(([fn, label]) => `<button class="btn-quiet" onclick="${fn}">${label}</button>`).join('')}
      </div>
    </div>`;
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

function courseQuizRetry() { if (R?.missed?.length) runCourseRound(R.lesson, R.kind, R.origin, R.missed); }
function courseQuizAgain() { if (R) runCourseRound(R.lesson, R.kind, R.origin); }
function courseQuizGo(kind) { if (R) runCourseRound(R.lesson, kind, R.origin); }
// Vissza a leckéhez: az alatta lévő képernyő, fölötte az olvasó a lecke „Ellenőrizd magad” lapján
function courseQuizBack() {
  if (!R) return;
  const { key, origin } = R;
  R = null;
  if (pathActive('lesson')) { showScreen('path'); return; } // V13.163: a tanulási útról indult
  showScreen(origin);
  if (_resume) _resume(key);
}
// Kilépés a kör közepén: a válaszok már a naplóban vannak, a kör nem számít eredménynek
const quitCourseQuiz = courseQuizBack;

const courseQuizState = () => R;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'coursequiz' || !R || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.defaultPrevented || document.documentElement.classList.contains('gr-lock')) return;
    if (e.key === 'Escape') { e.preventDefault(); quitCourseQuiz(); return; }
    if (!R.cur) return;
    if (!R.cur.done && /^[1-4]$/.test(e.key)) { e.preventDefault(); courseQuizPick(Number(e.key) - 1); return; }
    if (R.cur.done && e.key === 'Enter') { e.preventDefault(); courseQuizNext(); }
  });
}

export {
  KIND_NAME as COURSE_ROUND_NAMES, ROUND_KINDS, canListen, courseQuizAgain, courseQuizBack, courseQuizGo, courseQuizNext, courseQuizPick, courseQuizPlay,
  courseQuizRetry, courseQuizShowText, courseQuizSpeak, courseQuizState, quitCourseQuiz, readingOf, roundKinds, roundStat, runCourseRound, setCourseQuizResume
};
