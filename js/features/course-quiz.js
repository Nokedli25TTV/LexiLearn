// LexiLearn – features/course-quiz.js (V13.149, V13.172, V13.172.1)
// A lecke körei (a NihonCore lecke-ellenőrzése), az olvasó „Ellenőrizd magad” lapjáról:
//   · Ellenőrző kör: 10 kérdés, 6 a lecke saját kérdéseiből, a többi a példamondatokból (japán → magyar és
//     magyar → japán); az előkészítő leckénél csak a saját kérdései (ott még nem olvasol kanát).
//   · Hallás utáni kör: 10 példamondat hallás után, mit jelent (legalább 8 példa kell; az előkészítőnél nincs).
//   · Olvasás: a lecke rövid szövege minden kérdés fölött, a kérdések a tartalmáról; a fordítás a végén.
// 60%-tól megvan. A „Hibáim újra” az elrontott kérdéseket hozza vissza: ez nem számít eredménynek.
// Minden válasz a japán napi naplóba megy (logActivity, studyDays). Az eredmény a japán statisztikában:
// globalStats.courseRounds[leckeId][fajta] = { best, last, n, t, passed } (százalék, körök száma, utolsó nap,
// az első sikeres kör napja). A kör keretét a nyelvtani kör adja (#screen-course-quiz, kq-* / gq-* stílusok).
// V13.172: a félbehagyott kör folytatható (core/round-runs.js, 'lesson'): mindhárom fajta, a tanulási útról indított is.
// A mentés a lecke azonosítóját, a lecke adatának változatát (hash), a kör fajtáját, a Hibáim újra jelzőt és a
// kártyákat őrzi; a kártyák nem szövegként, hanem a lecke anyagára mutató sorszámokként (saját kérdés, példamondat, a
// rossz válaszok példái, az olvasás kérdése) és a lehetőségek sorrendjével. A folytatás ugyanazokkal a függvényekkel
// építi vissza a kártyákat, mint a kör indítása: új kérdés nem keletkezik, és más lecke vagy más fajta mentése nem
// tölthető be (ha a lecke közben frissült, a kör nem folytatható). A courseRounds a kör végén egyszer frissül; a
// félbehagyott kör (Elvetem, új kör) a mostani szabály szerint nem számít eredménynek, a válaszai a naplóban maradnak.
// V13.173: a kör vége a lecke állapotát is mutatja (lesson-status.js: Tananyag, Ellenőrzés, Elsajátítva, a kiegészítő
// körök és a Lecke-zárás sora), és a fő gomb a következő lépés: a hallás utáni kör és az olvasás kiegészítő gyakorlás,
// ezért nem ezeket kínálja tovább. Az ellenőrző körnél a mentés az elsajátító kör napját is őrzi (check.m).
// V13.172.1: Romaji gomb a kártyán (ugyanaz a kapcsoló és beállítás, mint az olvasóban: course-text.js), ahol a lecke
// saját romajija megvan: a példamondatból készült kérdés japán mondata, a japán lehetőségek (ha mindnek van) és a
// hallott mondat leírva. Gépi átírás nincs: a lecke saját kérdéseinél és az olvasmánynál nincs romaji (ott furigana van).
import { todayKey } from '../core/dates.js';
import { clearRound, closeRound, intIn, leaveRound, registerRoundModule, storeRound } from '../core/round-runs.js';
import { currentMode, state } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { logActivity } from '../habit/goal.js';
import { speakWord } from '../practice/tts.js';
import { showScreen } from '../ui/screens.js';
import { pathActive, pathRoundEnd } from '../path/session.js';
import { courseKey, courseLabel, courseMeta, loadCourseLesson, loadedCourseLesson } from './course.js';
import { hasJa, ja, rich, romajiOn, romajiToggleHtml, say, shuffle } from './course-text.js';
import { COURSE_MASTER, COURSE_PASS, lessonNextStep, lessonStatus, lessonStatusHtml } from './lesson-status.js';

const ROUND = 10;
const OWN_PER_ROUND = 6;
const PASS = COURSE_PASS; // V13.173: a közös érték (lesson-status.js)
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
// A kártyák kérdései (a kör és a folytatás közösen): a példamondatból „mit jelent?” vagy „melyik a japán?”, és hallás
// után „mit hallasz?”
const genQ = (item, toHu, wrong) => (toHu
  ? { q: 'Mit jelent ez a mondat?', jp: item.ex.jp, a: item.ex.hu, wrong, why: `Így olvasod: ${item.ex.romaji}`, gen: true }
  : { q: `„${item.ex.hu}” Melyik a japán mondat?`, a: item.ex.jp, wrong, why: `Így olvasod: ${item.ex.romaji}`, gen: true });
const listenQ = (item, wrong) => ({ listen: true, q: 'Mit hallasz?', ex: item.ex, a: item.ex.hu, wrong, why: `Így olvasod: ${item.ex.romaji}` });
const readQ = (set, no) => ({ ...set.questions[no], read: true, no });

// A példamondatokból: felváltva „mit jelent?” (japán → magyar) és „melyik a japán mondat?” (magyar → japán)
function generated(lesson, n) {
  const all = examplesOf(lesson);
  const out = [];
  shuffle(all).forEach(item => {
    if (out.length >= n) return;
    const toHu = out.length % 2 === 0;
    const wrong = pickOthers(all, item, toHu ? 'hu' : 'jp');
    if (wrong.length < 3) return;
    out.push(genQ(item, toHu, wrong));
  });
  return out;
}
const card = q => ({ q, options: shuffle([q.a, ...q.wrong]) });

// V13.172.1: a lecke saját romajija a japán szöveg szerint (példamondatok, kifejezések, párbeszéd, szavak)
const _romaji = new WeakMap();
function romajiMap(lesson) {
  let m = _romaji.get(lesson);
  if (!m) {
    m = new Map();
    const add = x => { if (x && typeof x.jp === 'string' && typeof x.romaji === 'string' && x.romaji && !m.has(x.jp)) m.set(x.jp, x.romaji); };
    examplesOf(lesson).forEach(({ ex }) => add(ex));
    (lesson.dialogue?.lines || []).forEach(add);
    (lesson.words || []).forEach(g => (g.items || []).forEach(add));
    _romaji.set(lesson, m);
  }
  return m;
}
// A kártya romajija: a kérdés japán mondatáé, a hallott mondaté, és a lehetőségeké (csak ha minden japán lehetőségnek
// van, különben egyiké sem)
function cardRomaji(lesson, c) {
  const m = romajiMap(lesson);
  const jp = c.q.jp ? m.get(c.q.jp) || '' : '';
  const heard = c.q.listen && typeof c.q.ex?.romaji === 'string' ? c.q.ex.romaji : '';
  const jaOpts = c.options.filter(hasJa);
  const opts = jaOpts.length && jaOpts.every(o => m.has(o)) ? c.options.map(o => (hasJa(o) ? m.get(o) : '')) : null;
  return { jp, heard, opts, any: !!(jp || heard || opts) };
}
const roLine = r => (r ? `<span class="cr-romaji lq-romaji" lang="ja-Latn">${escHtml(r)}</span>` : '');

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
    return card(listenQ(item, wrong));
  }).filter(c => c.options.length === 4);
}
const readingOf = lesson => (lesson.reading?.text?.length && lesson.reading.questions?.length >= 3 ? lesson.reading : null);
// Az olvasás kérdései a szöveg sorrendjében
const buildRead = lesson => (readingOf(lesson)?.questions || []).map((q, i) => card(readQ(readingOf(lesson), i)));
const roundKinds = lesson => ROUND_KINDS.filter(k => (k === 'listen' ? canListen(lesson) : k === 'read' ? !!readingOf(lesson) : true));

/* ── Eredmények (japán statisztika) ─────────────────────── */

const roundStat = (lessonId, kind) => (currentMode === 'japanese' && state.globalStats?.courseRounds?.[lessonId]?.[kind]) || null;
// V13.173: az ellenőrző körnél m: az elsajátító kör napja (legalább 80%, az első sikeres körnél későbbi napon); egyszer
// íródik, és megmarad. A régi bejegyzésnél a legutóbbi kör is igazolhatja (ugyanez a feltétel), ezt is megőrzi.
const DAY = /^\d{4}-\d{2}-\d{2}$/;
function masteryOf(prev, pct, today) {
  const passed = DAY.test(prev.passed || '') ? prev.passed : null;
  if (!passed) return null;
  if (DAY.test(prev.m || '') && prev.m > passed) return prev.m;
  if (typeof prev.last === 'number' && prev.last >= COURSE_MASTER && DAY.test(prev.t || '') && prev.t > passed) return prev.t;
  return pct >= COURSE_MASTER && today > passed ? today : null;
}
function recordRound(lessonId, kind, pct) {
  if (currentMode !== 'japanese' || !state.globalStats) return;
  const all = { ...(state.globalStats.courseRounds || {}) };
  const mine = { ...(all[lessonId] || {}) };
  const prev = mine[kind] || {};
  const today = todayKey();
  const m = kind === 'check' ? masteryOf(prev, pct, today) : null;
  mine[kind] = { best: Math.max(prev.best || 0, pct), last: pct, n: (prev.n || 0) + 1, t: today, passed: prev.passed || (pct >= PASS ? today : null), ...(m ? { m } : {}) };
  all[lessonId] = mine;
  state.globalStats.courseRounds = all;
  saveStats();
}

/* ── A kör ──────────────────────────────────────────────── */

let R = null; // { lesson, key, kind, cards, idx, answers: [{ ok, ms }], retry, origin, cur: { done, t0 }, base }
let _resume = null; // a visszatérés az olvasóba (grammar.js adja): (kulcs, lap) → az olvasó; alapból az „Ellenőrizd magad” lap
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
  closeRound('lesson'); // V13.172: új kör indul, a félbehagyott (bármelyik leckéé) lezárul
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
  const ro = cardRomaji(R.lesson, c);
  $('screen-course-quiz')?.classList.toggle('show-romaji', romajiOn());
  const kind = `<p class="kq-kind">${escHtml(unitTitle())}${R.retry ? ' · Hibáim újra' : ''}</p>`;
  $('lq-body').innerHTML = `
    <div class="kq-card gq-card lq-card${q.read ? ' is-read' : ''}">
      ${ro.any ? `<div class="lq-head">${kind}${romajiToggleHtml()}</div>` : kind}
      ${q.read ? passageHtml(readingOf(R.lesson)) : ''}
      <p class="lq-ask" id="lq-ask">${ja(q.q)}</p>
      ${q.jp ? `<p class="gq-ja lq-ja" lang="ja">${ja(q.jp)}${roLine(ro.jp)}</p>` : ''}
      ${q.listen ? `
      <div class="lq-listen">
        <button type="button" class="lq-play" onclick="courseQuizPlay()" aria-label="Lejátszás">${PLAY}</button>
        <button type="button" class="lq-show" id="lq-show" onclick="courseQuizShowText()">Nem szól? Mutasd leírva</button>
      </div>
      <p class="gq-ja lq-ja lq-listen-text" id="lq-listen-text" lang="ja" hidden>${ja(q.ex.jp)}${roLine(ro.heard)}</p>` : ''}
      <div class="gq-feedback" id="lq-feedback" aria-live="polite"></div>
    </div>
    <div class="gq-options" role="group" aria-label="Lehetőségek">
      ${c.options.map((o, i) => `<button type="button" class="gq-opt${hasJa(o) ? ' is-ja' : ''}"${hasJa(o) ? ' lang="ja"' : ''} data-i="${i}" onclick="courseQuizPick(${i})">${ja(o)}${roLine(ro.opts?.[i])}</button>`).join('')}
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
  storeRound('lesson'); // V13.172: a kör állása válaszonként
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

// A kör végének megjegyzése hiba nélkül (V13.173: a lecke állapotából; a hallás és az olvasás kiegészítő gyakorlás)
function stepNote(st, kind, masteredNow) {
  if (kind !== 'check') return 'Ez kiegészítő gyakorlás, a lecke állapotához nem kötelező.';
  if (!st) return '';
  if (st.mastered) return masteredNow ? 'A tananyag, az ellenőrzés és egy későbbi napon írt kör is megvan.' : 'A lecke elsajátítva.';
  if (!st.content.done) return 'Az elsajátításhoz a tananyag minden lapja is kell.';
  return st.masterToday ? `Az elsajátításhoz egy legalább ${COURSE_MASTER}%-os ellenőrző kör kell.`
    : `Holnaptól jöhet egy legalább ${COURSE_MASTER}%-os ellenőrző kör az elsajátításhoz.`;
}
// A következő lépés gombja: [onclick, felirat], vagy null (az utolsó lecke is elsajátítva)
function stepAction(next) {
  if (!next) return null;
  if (next.kind === 'content') return ['courseQuizContent()', next.label];
  if (next.kind === 'check' || next.kind === 'master') return ["courseQuizGo('check')", next.label];
  if (next.kind === 'next') return ['courseQuizNextLesson()', next.label];
  return null;
}

function finish() {
  clearRound('lesson'); // V13.172: a kör véget ért (a courseRounds itt, egyszer frissül)
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const wasPassed = !!roundStat(R.lesson.id, R.kind)?.passed; // V13.163: a tanulási út lépéséhez (kész volt-e előtte)
  const wasMastered = !!lessonStatus(R.lesson.id)?.mastered; // V13.173: most lett-e elsajátított
  if (!R.retry) {
    R.base = { passed: pct >= PASS };
    recordRound(R.lesson.id, R.kind, pct);
  }
  const passed = R.base ? R.base.passed : pct >= PASS;
  const missed = R.cards.filter((c, i) => R.answers[i] && !R.answers[i].ok);
  R.missed = missed;
  R.cur = null;
  const kinds = roundKinds(R.lesson);
  const st = lessonStatus(R.lesson.id);
  const next = lessonNextStep(st);
  R.next = next;
  const masteredNow = !!st?.mastered && !wasMastered;
  const fill = $('lq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-course-quiz')?.classList.add('is-end');

  const title = R.retry
    ? (missed.length ? `Még ${missed.length} kérdés nem megy` : 'Kijavítottad a hibáidat')
    : !passed ? 'Még egy kör, és megvan'
      : R.kind === 'listen' ? 'Megvan a hallás utáni kör' : R.kind === 'read' ? 'Megvan az olvasás'
        : masteredNow ? 'Lecke elsajátítva' : 'Ellenőrzés teljesítve';
  const note = missed.length
    ? (passed ? 'Amit elrontottál, most rögtön átveheted újra, vagy mehetsz tovább.' : `Előbb vedd át újra, amit elrontottál, aztán jöhet egy új kör: ${PASS}% kell.`)
    : R.retry ? (passed ? 'Minden kérdés megvan.' : `Minden kérdés megvan. Most jöhet egy új, teljes kör: ${PASS}% kell.`)
      : stepNote(st, R.kind, masteredNow);
  const row = c => {
    const q = c.q;
    const ask = q.listen ? q.ex.jp : q.jp || q.q;
    return `<li class="re-err gq-end-row lq-end-row"><span class="lq-end-q"${hasJa(ask) ? ' lang="ja"' : ''}>${ja(ask)}</span><span class="lq-end-a"${hasJa(q.a) ? ' lang="ja"' : ''}>${ja(q.a)}</span></li>`;
  };
  // V13.163: a tanulási út lépéséről indított kör: a lépés eredménye, és a Vissza az útra visz
  const path = pathRoundEnd('lesson', correct, total, { retry: R.retry, lesson: R.lesson.id, round: R.kind, wasDone: wasPassed });
  const backLabel = path.active ? 'Vissza az útra' : 'Vissza a leckéhez';
  // V13.173: a következő lépés (az úton az út Következő lépés gombja az egyetlen továbbvivő)
  const step = path.active ? null : stepAction(next);
  const retryBtn = ['courseQuizRetry()', `Hibáim újra · ${missed.length} kérdés`];
  const againBtn = ['courseQuizAgain()', 'Új kör'];
  const backBtn = ['courseQuizBack()', backLabel];
  const primary = missed.length ? retryBtn : !passed ? againBtn : step || backBtn;
  // az ellenőrző körnél a következő lépés ellenőrző köre ugyanaz, mint az Új kör
  const sameAsAgain = b => b && b[0] === "courseQuizGo('check')" && R.kind === 'check';
  const quiet = [
    passed && step && step !== primary ? step : null,
    primary !== againBtn && !sameAsAgain(primary) && !(passed && sameAsAgain(step)) ? againBtn : null,
    primary !== backBtn ? backBtn : null
  ].filter(Boolean);
  // a kiegészítő körök a blokkban (az úton nem: ott az út Következő lépése az egyetlen továbbvivő)
  const extra = kinds.filter(k => k !== 'check').map(k => ({
    name: KIND_NAME[k], onclick: `courseQuizGo('${k}')`, best: st?.extra[k]?.best ?? null, done: !!st?.extra[k]?.done
  }));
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
      ${lessonStatusHtml(st, path.active ? { words: false } : { extra })}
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
        <button class="cta-learn cta-compact" onclick="${primary[0]}"><span class="cta-main">${escHtml(primary[1])}</span></button>
        ${quiet.map(([fn, label]) => `<button class="btn-quiet" onclick="${fn}">${escHtml(label)}</button>`).join('')}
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
// V13.173: a következő lépés a kör végéről: a tananyag folytatása (az olvasó az első meg nem nyitott lapon), vagy a
// következő lecke (az olvasó a legutóbbi lapján)
function courseQuizContent() {
  if (!R) return;
  const { key, origin } = R;
  R = null;
  showScreen(origin);
  if (_resume) _resume(key, 'unseen');
}
function courseQuizNextLesson() {
  const key = R?.next?.kind === 'next' ? R.next.key : null;
  if (key === null) return;
  const { origin } = R;
  R = null;
  showScreen(origin);
  if (_resume) _resume(key, null);
}
// Kilépés a kör közepén: a válaszok már a naplóban vannak; V13.172: a kör állása az eszközre kerül (folytatható)
function quitCourseQuiz() {
  if (R && !isEnded()) leaveRound('lesson');
  courseQuizBack();
}

const courseQuizState = () => R;

/* ── V13.172: a félbehagyott kör (core/round-runs.js) ────── */

const isEnded = () => !!$('screen-course-quiz')?.classList.contains('is-end');
const ORIGINS = new Set(['grammar', 'dashboard', 'home', 'path', 'stats']);
const isPerm = (a, n) => Array.isArray(a) && a.length === n && a.every(k => Number.isInteger(k) && k >= 0 && k < n) && new Set(a).size === n;

// A kártya mentése: sorszámok a lecke anyagába (null, ha valami nem a leckéből jön)
function encodeCard(lesson, all, c) {
  const q = c.q;
  const base = [q.a, ...(q.wrong || [])];
  const opts = c.options.map(o => base.indexOf(o));
  if (!isPerm(opts, base.length)) return null;
  const at = (field, v) => all.findIndex(x => x.ex[field] === v);
  const many = (field, list) => { const w = (list || []).map(v => at(field, v)); return w.every(k => k >= 0) ? w : null; };
  let enc = null;
  if (q.read) enc = Number.isInteger(q.no) ? { t: 'read', no: q.no } : null;
  else if (q.listen) { const e = all.findIndex(x => x.ex === q.ex); const w = many('hu', q.wrong); enc = e >= 0 && w ? { t: 'listen', e, w } : null; }
  else if (q.gen) {
    const toHu = !!q.jp;
    // az a példamondat, amelyből a folytatás pontosan ugyanezt a kérdést építi (azonos japán, magyar és olvasat)
    const e = all.findIndex(x => { const g = genQ(x, toHu, q.wrong); return g.q === q.q && g.a === q.a && g.jp === q.jp && g.why === q.why; });
    const w = many(toHu ? 'hu' : 'jp', q.wrong);
    enc = e >= 0 && w ? { t: 'gen', d: toHu ? 'hu' : 'jp', e, w } : null;
  } else { const i = lesson.quiz.indexOf(q); enc = i >= 0 ? { t: 'own', i } : null; }
  return enc && { ...enc, opts };
}

// A kártya a mentéséből, ugyanazokkal az építőkkel, mint a körben; null, ha a sorszámok nem a leckére mutatnak
function decodeCard(lesson, all, kind, d) {
  if (!d || typeof d !== 'object') return null;
  const ex = k => (Number.isInteger(k) ? all[k] : null);
  const exs = list => (Array.isArray(list) && list.length >= 1 && list.length <= 5 && list.every(k => ex(k)) ? list.map(ex) : null);
  let q = null;
  if (kind === 'read') {
    const set = readingOf(lesson);
    q = d.t === 'read' && set && Number.isInteger(d.no) && set.questions[d.no] ? readQ(set, d.no) : null;
  } else if (kind === 'listen') {
    const item = ex(d.e);
    const wrong = exs(d.w);
    q = d.t === 'listen' && item && wrong ? listenQ(item, wrong.map(x => x.ex.hu)) : null;
  } else if (d.t === 'own') {
    q = Number.isInteger(d.i) ? lesson.quiz[d.i] || null : null;
  } else if (d.t === 'gen' && !lesson.ownOnly) {
    const item = ex(d.e);
    const wrong = exs(d.w);
    const toHu = d.d === 'hu';
    q = item && wrong && (toHu || d.d === 'jp') ? genQ(item, toHu, wrong.map(x => (toHu ? x.ex.hu : x.ex.jp))) : null;
  }
  if (!q || typeof q.a !== 'string') return null;
  const base = [q.a, ...(q.wrong || [])];
  return isPerm(d.opts, base.length) ? { q, options: d.opts.map(k => base[k]) } : null;
}

function lessonSnapshot() {
  if (!R || !R.answers.length || isEnded()) return null;
  const next = R.cur?.done ? R.idx + 1 : R.idx; // a megválaszolt (a Továbbra váró) kérdés után
  const total = R.answers.length;
  const correct = R.answers.filter(a => a.ok).length;
  const all = examplesOf(R.lesson);
  const cards = R.cards.map(c => encodeCard(R.lesson, all, c));
  const meta = courseMeta(R.key);
  return {
    entry: { date: todayKey(), lesson: R.lesson.id, kind: R.kind, total, correct, ms: Math.round(R.answers.reduce((n, a) => n + a.ms, 0)) },
    where: { done: next, total: R.cards.length },
    title: `${unitTitle()}${R.retry ? ' · Hibáim újra' : ''}`,
    // ha egy kártya nem a lecke anyagából jönne, a kör nem folytatható (a válaszai így is a naplóban vannak)
    resume: meta && cards.every(Boolean) ? {
      lesson: R.lesson.id, h: meta.h ?? null, kind: R.kind, retry: !!R.retry, base: R.base ? { passed: !!R.base.passed } : null,
      origin: R.origin, idx: next, cards,
      answers: R.answers.map(a => ({ ok: !!a.ok, ms: Math.round(a.ms || 0), pick: a.pick }))
    } : null
  };
}

// a folytatáshoz a lecke (a lecke azonosítója a mentésből; a betöltés a leckék tárából). Ismeretlen lecke: nincs mit
// betölteni, a folytatás ellenőrzése elutasítja (a kör nem folytatható)
function lessonLoad(d) {
  const key = d && typeof d.lesson === 'string' ? courseKey(d.lesson) : null;
  return key === null || key === undefined ? null : loadCourseLesson(key);
}

function restoreLessonRound(d) {
  if (currentMode !== 'japanese' || !d || typeof d.lesson !== 'string' || !ROUND_KINDS.includes(d.kind)) return false;
  const key = courseKey(d.lesson);
  const meta = key === null || key === undefined ? null : courseMeta(key);
  const lesson = meta ? loadedCourseLesson(key) : null;
  // a lecke és a fajta együtt: más lecke, más fajta, vagy közben frissült lecke mentése nem tölthető be
  if (!lesson || lesson.id !== d.lesson || meta.id !== d.lesson || (meta.h ?? null) !== d.h || !roundKinds(lesson).includes(d.kind)) return false;
  if (!Array.isArray(d.cards) || !d.cards.length || d.cards.length > 20 || !Array.isArray(d.answers)) return false;
  if (!Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.cards.length || d.answers.length !== d.idx) return false;
  const all = examplesOf(lesson);
  const cards = d.cards.map(c => decodeCard(lesson, all, d.kind, c));
  if (!cards.every(Boolean)) return false;
  const answers = d.answers.map((a, n) => {
    const pick = a ? intIn(a.pick, -1, cards[n].options.length - 1) : null;
    const ms = Number(a?.ms);
    if (pick === null || !Number.isFinite(ms) || ms < 0) return null;
    const ok = pick === cards[n].options.indexOf(cards[n].q.a);
    return ok === !!a.ok ? { ok, ms, pick } : null;
  });
  if (!answers.every(Boolean)) return false;
  const retry = d.retry === true;
  R = {
    lesson, key, kind: d.kind, cards, idx: d.idx, answers, retry, cur: null,
    origin: ORIGINS.has(d.origin) ? d.origin : 'grammar',
    base: retry && d.base && typeof d.base === 'object' ? { passed: d.base.passed === true } : null
  };
  speakWord('');
  showScreen('coursequiz');
  $('screen-course-quiz')?.classList.remove('is-end');
  if (R.idx >= R.cards.length) finish(); else renderCard();
  return true;
}

registerRoundModule('lesson', {
  screen: 'coursequiz', place: 'a lecke Ellenőrizd magad lapján és a Nyelvtan oldalán', snapshot: lessonSnapshot, resume: restoreLessonRound, load: lessonLoad,
  commit: () => {}, // a félbehagyott lecke-kör nem számít eredménynek (a válaszai már a naplóban vannak)
  current: () => R?.cur,
  render: () => document.dispatchEvent(new CustomEvent('lexi:grammar-practice'))
});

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
  KIND_NAME as COURSE_ROUND_NAMES, ROUND_KINDS, canListen, courseQuizAgain, courseQuizBack, courseQuizContent, courseQuizGo, courseQuizNext, courseQuizNextLesson, courseQuizPick, courseQuizPlay,
  courseQuizRetry, courseQuizShowText, courseQuizSpeak, courseQuizState, quitCourseQuiz, readingOf, roundKinds, roundStat, runCourseRound, setCourseQuizResume
};
