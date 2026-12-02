// LexiLearn – kana/quiz.js (V13.139)
// A kana kör: teljes képernyő (fejléc és alsó menü nélkül), fent kilépés, töltődő csík és számláló.
// Kérdésenként egy kártya: olvasásnál a kana, felismerésnél a romaji; alatta a „Nem tudom” és négy
// lehetőség (2×2), gépelésnél az olvasás egy beviteli mező. Helyes válasz után magától lép tovább,
// hibásnál megmutatja a helyeset (felolvasható), és a képernyő aljára rögzül a Tovább.
// A végén a kör összesítése (pontosság, helyes, hibás, idő), az ebben a körben megtanult kanák és ami
// nem ült; innen a hibásak újra, új kör vagy vissza. Billentyű: 1–4 választ, Enter tovább, Escape kilép.
// V13.140: írás-kérdésnél a romaji alatt a kandzsi írásgyakorlás rajzfelülete (practice/writing.js): hibátlanul
// vagy javítással kész = helyes; segítséggel vagy Nem tudommal = hibás; körvonallal átrajzolva csak gyakorlás
// (nem számít bele), ahogy a Kandzsi módban is. A körvonal minden kör elején kikapcsol.
import { fmtDuration } from '../core/dates.js';
import { escHtml } from '../core/util.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { initWriting, isWritingCorrect, resetWritingOutline, writingPadHtml } from '../practice/writing.js';
import { SCRIPTS, distractorPool, isAccepted, isWritable, kanaOf, rowOf } from './data.js';
import { DIRS, buildQuestions, itemStats, kanaOpts, recordKanaAnswer, saveKanaRound, shuffleWith } from './store.js';

const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const AUTO_NEXT_MS = 650;
const AUTO_NEXT_WRITE_MS = 1100; // íráskor a kész jel egy kicsit tovább látszik

let Q = null;   // a futó kör
let _timer = null;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const $ = id => document.getElementById(id);

/* ── Indítás ─────────────────────────────────────────────── */

function startKanaRound() {
  const opts = kanaOpts();
  const items = buildQuestions(opts);
  if (!items.length) { showToast('Válassz ki legalább egy kanát.'); return false; }
  return runRound(items, opts.input);
}

// V13.140: a Kezdőlap kana-lapjáról: a jel sorának írása (か → か き く け こ, véletlen sorrendben). A kör
// beállításaihoz nem nyúl; az Új kör ugyanezt a sort kérdezi újra, a Vissza a Kezdőlapra visz.
function startKanaWriteRow(ch) {
  const row = rowOf(ch).filter(k => isWritable(k.char));
  if (!row.length) return false;
  const items = shuffleWith(row.map(k => ({ ch: k.char, dir: 'write' })), Math.random);
  return runRound(items, 'choice', { again: () => startKanaWriteRow(ch), back: 'home' });
}

// again: az Új kör (alapból a Gyakorlás fül beállításaival); back: ahova a kör végén a Vissza visz
function runRound(items, input, { again = null, back = 'dashboard' } = {}) {
  clearTimeout(_timer);
  resetWritingOutline(); // minden kör emlékezetből indul; a körvonal menet közben kapcsolható be
  Q = { items, input, again, back, idx: 0, answers: [], mastered: [], traced: [], startedAt: now(), cur: null, saved: false };
  showScreen('kanaquiz');
  $('screen-kana-quiz')?.classList.remove('is-end');
  renderQuestion();
  return true;
}

/* ── Kérdés ──────────────────────────────────────────────── */

// Négy lehetőség: a helyes és három rossz a legjobb jelöltek közül, különböző felirattal
function optionsFor(k, dir) {
  const label = x => (dir === 'read' ? x.romaji : x.char);
  const pool = distractorPool(k).slice(0, 9);
  const picked = [];
  const seen = new Set([label(k)]);
  for (const x of shuffle(pool.slice(0, 5)).concat(shuffle(pool.slice(5)))) {
    if (picked.length === 3) break;
    if (seen.has(label(x))) continue;
    seen.add(label(x));
    picked.push(x);
  }
  return shuffle([k, ...picked]);
}
function shuffle(a) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

function renderQuestion() {
  const q = Q.items[Q.idx];
  const k = kanaOf(q.ch);
  if (q.dir === 'write') { renderWriteQuestion(q, k); return; }
  const typed = Q.input === 'type' && q.dir === 'read';
  const options = typed ? [] : optionsFor(k, q.dir);
  Q.cur = { q, k, typed, options, done: false, t0: now() };
  updateTop();
  const prompt = q.dir === 'read'
    ? `<div class="kq-prompt" lang="ja">${k.char}</div>`
    : `<div class="kq-prompt is-romaji">${escHtml(k.romaji)}</div>`;
  const answerArea = typed
    ? `<form class="kq-type" onsubmit="kanaSubmitTyped(event)" autocomplete="off">
        <input id="kq-input" class="kq-input" type="text" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="romaji" aria-label="A kana olvasata romajival">
        <button type="submit" class="kq-check">Ellenőrzés</button>
      </form>`
    : `<div class="kq-options" role="group" aria-label="Lehetőségek">${options.map((o, i) => `
        <button type="button" class="kq-opt${q.dir === 'rec' ? ' is-kana' : ''}" data-i="${i}" onclick="kanaPick(${i})"${q.dir === 'rec' ? ' lang="ja"' : ''}>${escHtml(q.dir === 'read' ? o.romaji : o.char)}</button>`).join('')}
      </div>`;
  $('kq-body').innerHTML = `
    <div class="kq-card">
      <p class="kq-kind">${SCRIPTS[k.script]} · ${DIRS[q.dir]}</p>
      ${prompt}
      <p class="kq-streak">${streakText(k)}</p>
      <div class="kq-feedback" id="kq-feedback" aria-live="polite"></div>
    </div>
    <button type="button" class="kq-dunno" id="kq-dunno" onclick="kanaDontKnow()">Nem tudom</button>
    ${answerArea}
    ${NEXT_BAR}`;
  if (typed) setTimeout(() => $('kq-input')?.focus({ preventScroll: true }), 30);
}

const NEXT_BAR = `
    <div class="next-bar" id="kq-next" hidden>
      <button class="next-btn" onclick="kanaNext()">Tovább ${ARROW}</button>
    </div>`;

function updateTop() {
  const n = Q.items.length;
  const fill = $('kq-fill');
  if (fill) fill.style.transform = `scaleX(${Q.idx / n})`;
  const count = $('kq-count');
  if (count) count.textContent = `${Q.idx + 1} / ${n}`;
}

function streakText(k) {
  const st = itemStats(k.char);
  const streak = st?.s || 0;
  return streak ? `${streak} egymás után helyes` : st ? 'Legutóbb hibás' : 'Új';
}

// Írás: a romaji (és az írás) a kártyán, alatta a rajzfelület; a Nem tudom a hátralévő vonásokat rajzolja ki.
// Az eredmény a sorozat sorának helyére kerül (fix magasság), így a kész rajz alatt nem ugrik el a felület.
function renderWriteQuestion(q, k) {
  Q.cur = { q, k, write: true, typed: false, options: [], done: false, t0: now() };
  updateTop();
  $('kq-body').innerHTML = `
    <div class="kq-card is-write">
      <p class="kq-kind">${SCRIPTS[k.script]} · ${DIRS.write}</p>
      <div class="kq-prompt is-romaji">${escHtml(k.romaji)}</div>
      <div class="kq-feedback" id="kq-feedback" aria-live="polite"><span class="kq-streak">${streakText(k)}</span></div>
    </div>
    <div class="kq-pad">${writingPadHtml({ label: `Rajzfelület: ${SCRIPTS[k.script].toLowerCase()} ${k.romaji}`, revealClass: 'kq-dunno' })}</div>
    ${NEXT_BAR}`;
  const cur = Q.cur;
  initWriting({ en: k.char }, result => { if (Q && Q.cur === cur) writeDone(result); }, { noun: 'jelhez' });
}

// A kész rajz eredménye: helyes / hibás válasz, vagy (átrajzolva, adat nélkül) csak gyakorlás
function writeDone(result) {
  const c = Q.cur;
  if (result === 'traced' || result === 'skipped') {
    c.done = true;
    if (result === 'traced' && !Q.traced.includes(c.k.char)) Q.traced.push(c.k.char);
    const fb = $('kq-feedback');
    if (fb) fb.innerHTML = `<span class="kq-right">${result === 'traced' ? 'Átrajzolva: gyakorlás, nem számít bele' : 'Kimarad: nincs vonásadat'}</span>`;
    showNext();
    return;
  }
  answer(isWritingCorrect(result), null);
}

function showNext() {
  const next = $('kq-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

/* ── Válasz ──────────────────────────────────────────────── */

function answer(ok, given) {
  const c = Q?.cur;
  if (!c || c.done) return;
  c.done = true;
  const ms = now() - c.t0;
  const res = recordKanaAnswer(c.k.char, c.q.dir, ok, ms);
  if (res?.justMastered && !Q.mastered.includes(c.k.char)) Q.mastered.push(c.k.char);
  Q.answers.push({ ch: c.k.char, dir: c.q.dir, ok, ms, given });
  // a lehetőségek: a helyes zöld, a rosszul választott piros, a többi elhalványul
  document.querySelectorAll('#kq-body .kq-opt').forEach(b => {
    const o = c.options[Number(b.dataset.i)];
    b.disabled = true;
    if (o === c.k) b.classList.add('is-correct');
    else if (given === o) b.classList.add('is-wrong');
    else b.classList.add('is-dim');
  });
  const input = $('kq-input');
  if (input) { input.disabled = true; input.classList.add(ok ? 'is-correct' : 'is-wrong'); }
  document.querySelector('#kq-body .kq-check')?.setAttribute('disabled', '');
  $('kq-dunno')?.setAttribute('disabled', '');
  const fb = $('kq-feedback');
  if (fb) {
    fb.innerHTML = ok
      ? `<span class="kq-ok">Helyes${res?.justMastered ? ' · megtanult' : ''}</span>`
      : `<span class="kq-right">Helyesen: <b lang="ja">${c.k.char}</b> · <b>${escHtml(c.k.romaji)}</b></span>
         <button type="button" class="kq-speak" onclick="speakKana('${c.k.char}')" aria-label="Felolvasás: ${c.k.char}">${SPEAKER}</button>`;
  }
  if (ok) _timer = setTimeout(kanaNext, c.write ? AUTO_NEXT_WRITE_MS : AUTO_NEXT_MS);
  else showNext();
}

function kanaPick(i) {
  const c = Q?.cur;
  if (!c || c.done || c.write) return;
  const o = c.options[Number(i)];
  if (o) answer(o === c.k, o);
}
function kanaDontKnow() { if (Q?.cur && !Q.cur.done && !Q.cur.write) answer(false, null); }
function kanaSubmitTyped(e) {
  e?.preventDefault?.();
  const c = Q?.cur;
  if (!c || c.done || !c.typed) return;
  const val = $('kq-input')?.value || '';
  if (!val.trim()) { $('kq-input')?.focus(); return; }
  answer(isAccepted(c.k, val), val.trim());
}

function kanaNext() {
  clearTimeout(_timer);
  if (!Q || !Q.cur?.done) return;
  Q.idx++;
  if (Q.idx >= Q.items.length) { finishRound(); return; }
  renderQuestion();
}

/* ── Vége ────────────────────────────────────────────────── */

function saveRound() {
  if (!Q || Q.saved || !Q.answers.length) return;
  Q.saved = true;
  const correct = Q.answers.filter(a => a.ok).length;
  const ms = Q.answers.reduce((s, a) => s + a.ms, 0);
  saveKanaRound({ total: Q.answers.length, correct, ms: Math.round(ms), dirs: [...new Set(Q.answers.map(a => a.dir))], input: Q.input });
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

function finishRound() {
  saveRound();
  const total = Q.answers.length;
  const correct = Q.answers.filter(a => a.ok).length;
  const wrong = total - correct;
  const ms = Q.answers.reduce((s, a) => s + a.ms, 0);
  const p = total ? correct / total : 0;
  const asked = [...Q.answers, ...Q.traced.map(ch => ({ ch, dir: 'write' }))];
  const scripts = [...new Set(asked.map(a => kanaOf(a.ch).script))].map(s => SCRIPTS[s]).join(' és ');
  const dirs = [...new Set(asked.map(a => DIRS[a.dir]))].join(' és ');
  const traced = Q.traced.length ? ` · ${Q.traced.length} átrajzolva` : '';
  // a hibásak: kérdésfajtánként egyszer
  const seen = new Set();
  const misses = Q.answers.filter(a => !a.ok && !seen.has(`${a.ch}|${a.dir}`) && seen.add(`${a.ch}|${a.dir}`));
  const fill = $('kq-fill');
  if (fill) fill.style.transform = 'scaleX(1)';
  $('screen-kana-quiz')?.classList.add('is-end');
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="kanaRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>
       <button class="btn-quiet" onclick="kanaNewRound()">Új kör</button>
       <button class="btn-quiet" onclick="kanaQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="kanaNewRound()"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="kanaQuizDone()">Vissza</button>`;
  $('kq-body').innerHTML = `
    <div class="round-end kana-end">
      <header class="re-head">
        <h1 class="re-title">${!total ? 'Átrajzolás' : wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">${escHtml(scripts)} · ${escHtml(dirs)} · ${total} kérdés${traced}</p>
      </header>
      ${total ? `
      <section class="goal re-score${p === 1 ? ' is-done' : ''}" aria-label="Pontosság">
        <div class="goal-head"><span class="goal-label">Pontosság</span><span class="goal-count"><strong>${Math.round(p * 100)}%</strong> helyes</span></div>
        <div class="goal-bar" style="--p:${p}"><div class="goal-bar-fill"></div></div>
      </section>
      <dl class="kpi-strip re-kpis">
        <div class="kpi"><dt class="kpi-label">Helyes</dt><dd class="kpi-value">${correct}</dd></div>
        <div class="kpi"><dt class="kpi-label">Hibás</dt><dd class="kpi-value">${wrong}</dd></div>
        <div class="kpi"><dt class="kpi-label">Idő</dt><dd class="kpi-value">${fmtSecs(ms)}</dd></div>
      </dl>` : '<p class="lt-note">A körvonalon átrajzolt jelek gyakorlásnak számítanak, a haladásba nem.</p>'}
      ${Q.mastered.length ? `
      <section class="re-learned">
        <h2 class="detail-title">Megtanult ebben a körben · ${Q.mastered.length}</h2>
        <ul class="re-err-list re-learned-list">${Q.mastered.map((ch, i) => `
          <li class="re-err re-learned-item" style="--i:${i}"><span class="re-err-word" lang="ja">${ch}</span><span class="re-err-meaning">${escHtml(kanaOf(ch).romaji)}</span></li>`).join('')}
        </ul>
      </section>` : ''}
      ${misses.length ? `
      <section class="re-errors">
        <h2 class="detail-title">Nem ült · ${misses.length}</h2>
        <ul class="re-err-list">${misses.map(a => `
          <li class="re-err"><span class="re-err-word"><span lang="ja">${a.ch}</span><span class="re-err-kind">${DIRS[a.dir]}</span></span><span class="re-err-meaning">${escHtml(kanaOf(a.ch).romaji)}${a.given ? ` · te: <span${a.dir === 'rec' ? ' lang="ja"' : ''}>${escHtml(typeof a.given === 'string' ? a.given : (a.dir === 'read' ? a.given.romaji : a.given.char))}</span>` : ''}</span></li>`).join('')}
        </ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  Q.cur = null;
  Q.misses = misses.map(a => ({ ch: a.ch, dir: a.dir }));
}

function kanaRetryWrong() {
  if (!Q?.misses?.length) return;
  runRound(shuffle(Q.misses), Q.input, { again: Q.again, back: Q.back });
}
function kanaNewRound() { if (Q?.again) Q.again(); else startKanaRound(); }
function kanaQuizDone() { const back = Q?.back || 'dashboard'; Q = null; showScreen(back); }

// Kilépés a kör közben: az eddigi válaszok megmaradnak
function quitKanaQuiz() {
  clearTimeout(_timer);
  if (Q && !Q.saved && Q.answers.length && !$('screen-kana-quiz')?.classList.contains('is-end')) saveRound();
  const back = Q?.back || 'dashboard';
  Q = null;
  showScreen(back);
}

const kanaQuizState = () => Q;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (document.body?.dataset.screen !== 'kanaquiz' || !Q || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { e.preventDefault(); quitKanaQuiz(); return; }
    const c = Q.cur;
    if (!c) return;
    if (!c.done && !c.typed && /^[1-4]$/.test(e.key)) { e.preventDefault(); kanaPick(Number(e.key) - 1); return; }
    if (c.done && e.key === 'Enter') { e.preventDefault(); kanaNext(); }
  });
}

export {
  kanaDontKnow, kanaNewRound, kanaNext, kanaPick, kanaQuizDone, kanaQuizState, kanaRetryWrong, kanaSubmitTyped, quitKanaQuiz, startKanaRound,
  startKanaWriteRow
};
