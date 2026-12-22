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
// V13.162 (a NihonCore kana trénerével összevetve): párosítás-kérdés (öt jel, öt olvasat egy táblán; előbb az
// egyik oldalon koppintasz, aztán a párján; a hibás pár a jelnél számít, a Nem tudom a maradék párokat mutatja
// meg), a számláló a táblát annyi kérdésnek veszi, ahány jel van rajta (6–10 / 20); rossz válasznál a
// visszajelzés azt is megmondja, mi volt, amit választottál vagy beírtál (A tsu a ツ olvasata.).
// V13.171: minden válasz azonnal mentődik (korábban csak a kör végén vagy a Kilépés gombra, így az app bezárásakor a
// kör válaszai elvesztek). A félbehagyott kör folytatható (core/round-runs.js): a Kilépés gombra és háttérbe tételkor
// az állása az eszközre kerül, a Gyakorlás tetején Folytatom / Elvetem. V13.172: a tanulási útról indított kör is (a Tanulási útról is).
// V13.178: a sorozat („5 egymás után helyes”) csak a válasz után, a helyes válasz visszajelzésében jelenik meg, a kérdés
// alatt nem (a kérdés közben elárulta, mennyire megy a jel). Telefonon a négy lehetőség a képernyő aljáig ér (is-choice),
// hibás válasz után a Tovább sávnak helyet adva (is-next).
import { fmtDuration, todayKey } from '../core/dates.js';
import { clearRound, closeRound, leaveRound, storeRound } from '../core/round-runs.js';
import { currentMode } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { setMode, showScreen } from '../ui/screens.js';
import { pathActive, pathRoundEnd } from '../path/session.js';
import { showToast } from '../ui/toast.js';
import { initWriting, isWritingCorrect, resetWritingOutline, writingPadHtml } from '../practice/writing.js';
import { SCRIPTS, distractorPool, isAccepted, isWritable, kanaOf, kanaReaderOf, normRomaji, rowOf } from './data.js';
import {
  DIRS, buildQuestions, itemStats, kanaOpts, kanaQuestionWeight, kanaWithBoards, recordKanaAnswer, saveKanaRound, shuffleWith
} from './store.js';

const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const AUTO_NEXT_MS = 650;
const AUTO_NEXT_WRITE_MS = 1100; // íráskor a kész jel egy kicsit tovább látszik
const AUTO_NEXT_MATCH_MS = 900;  // a kész tábla is
const MISS_FLASH_MS = 450;       // a hibás pár ennyi ideig piros

let Q = null;   // a futó kör
let _timer = null;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const $ = id => document.getElementById(id);

/* ── Indítás ─────────────────────────────────────────────── */

function startKanaRound(over = null) {
  const opts = over ? { ...kanaOpts(), ...over } : kanaOpts(); // V13.163: a tanulási út lépése (a mentett beállítások érintetlenek)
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
  return runRound(items, 'choice', { again: () => startKanaWriteRow(ch), back: 'home', row: ch });
}

// again: az Új kör (alapból a Gyakorlás fül beállításaival); back: ahova a kör végén a Vissza visz; row: a sor írása
function runRound(items, input, { again = null, back = 'dashboard', row = null } = {}) {
  clearTimeout(_timer);
  resetWritingOutline(); // minden kör emlékezetből indul; a körvonal menet közben kapcsolható be
  closeRound('kana'); // V13.171: új kör indul, a félbehagyott a körök közé kerül
  Q = { items, input, again, back, row, idx: 0, answers: [], mastered: [], traced: [], startedAt: now(), cur: null, saved: false };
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

// A képernyő állapota a CSS-nek: választós kérdés (a lehetőségek kitöltik a helyet), és látszik-e a Tovább sáv
function setStage({ choice = false, next = false } = {}) {
  const cl = $('screen-kana-quiz')?.classList;
  cl?.toggle('is-choice', choice);
  cl?.toggle('is-next', next);
}

function renderQuestion() {
  const q = Q.items[Q.idx];
  setStage({ choice: q.dir !== 'match' && q.dir !== 'write' && !(Q.input === 'type' && q.dir === 'read') });
  if (q.dir === 'match') { renderMatchQuestion(q); return; }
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

// A számláló kérdésekben: a tábla annyi, ahány jel van rajta (6–10 / 20)
function updateTop() {
  const total = Q.items.reduce((n, q) => n + kanaQuestionWeight(q), 0);
  const start = Q.items.slice(0, Q.idx).reduce((n, q) => n + kanaQuestionWeight(q), 0);
  const w = kanaQuestionWeight(Q.items[Q.idx]);
  const fill = $('kq-fill');
  if (fill) fill.style.transform = `scaleX(${start / total})`;
  const count = $('kq-count');
  if (count) count.textContent = `${w > 1 ? `${start + 1}–${start + w}` : start + 1} / ${total}`;
}

// A sorozat a most adott válasszal együtt; csak a helyes válasz visszajelzésébe kerül (answer), a kérdésre nem
function streakHtml(k) {
  const streak = itemStats(k.char)?.s || 0;
  return streak ? ` <span class="kq-streak">${streak} egymás után helyes</span>` : '';
}

// Írás: a romaji (és az írás) a kártyán, alatta a rajzfelület; a Nem tudom a hátralévő vonásokat rajzolja ki.
// Az eredmény a kártya üresen tartott, fix magasságú sorába kerül, így a kész rajz alatt nem ugrik el a felület.
function renderWriteQuestion(q, k) {
  Q.cur = { q, k, write: true, typed: false, options: [], done: false, t0: now() };
  updateTop();
  $('kq-body').innerHTML = `
    <div class="kq-card is-write">
      <p class="kq-kind">${SCRIPTS[k.script]} · ${DIRS.write}</p>
      <div class="kq-prompt is-romaji">${escHtml(k.romaji)}</div>
      <div class="kq-feedback" id="kq-feedback" aria-live="polite"></div>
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

// V13.162: párosítás. Bal oldalt a jelek, jobbra az olvasatok, mindkettő keverve. Egy koppintás kijelöl, a
// másik oldalon a második párt alkot; ugyanazon az oldalon másikra koppintva a kijelölés átvált.
function renderMatchQuestion(q) {
  const board = q.board.map(kanaOf);
  const scripts = [...new Set(board.map(k => k.script))].map(s => SCRIPTS[s]).join(' és ');
  Q.cur = { q, match: true, left: shuffle(board), right: shuffle(board), pick: null, paired: new Set(), missed: new Map(), done: false, t0: now() };
  updateTop();
  const btn = (k, side, i) => `<button type="button" class="kq-mbtn${side === 'k' ? ' is-kana' : ''}" data-side="${side}" data-ch="${k.char}" aria-pressed="false" onclick="kanaMatchPick('${side}', ${i})"${side === 'k' ? ' lang="ja"' : ''}>${side === 'k' ? k.char : escHtml(k.romaji)}</button>`;
  $('kq-body').innerHTML = `
    <div class="kq-card is-match">
      <p class="kq-kind">${escHtml(scripts)} · ${DIRS.match}</p>
      <p class="kq-task">Párosítsd a jeleket az olvasatukkal.</p>
      <div class="kq-feedback" id="kq-feedback" aria-live="polite"></div>
    </div>
    <button type="button" class="kq-dunno" id="kq-dunno" onclick="kanaDontKnow()">Nem tudom</button>
    <div class="kq-match" role="group" aria-label="Párosítás">
      <div class="kq-mcol" aria-label="Jelek">${Q.cur.left.map((k, i) => btn(k, 'k', i)).join('')}</div>
      <div class="kq-mcol" aria-label="Olvasatok">${Q.cur.right.map((k, i) => btn(k, 'r', i)).join('')}</div>
    </div>
    ${NEXT_BAR}`;
}

function paintMatch() {
  const c = Q.cur;
  document.querySelectorAll('#kq-body .kq-mbtn').forEach(b => {
    const on = !!c.pick && c.pick.side === b.dataset.side && c.pick.k.char === b.dataset.ch;
    const paired = c.paired.has(b.dataset.ch);
    b.classList.toggle('is-picked', on);
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('is-paired', paired && !c.revealed?.has(b.dataset.ch));
    b.classList.toggle('is-revealed', !!c.revealed?.has(b.dataset.ch));
    b.classList.toggle('is-missed', c.done && c.missed.has(b.dataset.ch)); // a tábla végén: ezt elsőre nem találtad el
    b.disabled = paired || c.done;
  });
}

function kanaMatchPick(side, i) {
  const c = Q?.cur;
  if (!c || !c.match || c.done || (side !== 'k' && side !== 'r')) return;
  const k = (side === 'k' ? c.left : c.right)[Number(i)];
  if (!k || c.paired.has(k.char)) return;
  if (!c.pick || c.pick.side === side) {
    c.pick = c.pick && c.pick.side === side && c.pick.k === k ? null : { side, k };
    paintMatch();
    return;
  }
  const kana = side === 'k' ? k : c.pick.k;
  const reading = side === 'k' ? c.pick.k : k;
  c.pick = null;
  const fb = $('kq-feedback');
  if (kana === reading) {
    c.paired.add(kana.char);
    if (fb) fb.innerHTML = `<span class="kq-ok"><b lang="ja">${kana.char}</b> · ${escHtml(kana.romaji)}</span>`;
    paintMatch();
    if (c.paired.size === c.left.length) finishMatch();
    return;
  }
  // a hibás pár a jelnél számít: azt kell még tanulni
  if (!c.missed.has(kana.char)) c.missed.set(kana.char, reading);
  if (fb) fb.innerHTML = `<span class="kq-miss"><b lang="ja">${kana.char}</b> nem ${escHtml(reading.romaji)}</span>`;
  paintMatch();
  const flash = [...document.querySelectorAll('#kq-body .kq-mbtn')].filter(b => (b.dataset.side === 'k' && b.dataset.ch === kana.char) || (b.dataset.side === 'r' && b.dataset.ch === reading.char));
  flash.forEach(b => b.classList.add('is-miss'));
  setTimeout(() => flash.forEach(b => b.classList.remove('is-miss')), MISS_FLASH_MS);
}

// A tábla vége: a tábla minden jele egy válasz (helyes, ha elsőre jó párt kapott); hiba nélkül magától lép tovább
function finishMatch() {
  const c = Q.cur;
  c.done = true;
  c.pick = null;
  const ms = (now() - c.t0) / c.left.length;
  c.left.forEach(k => {
    const ok = !c.missed.has(k.char);
    const res = recordKanaAnswer(k.char, 'match', ok, ms);
    if (res?.justMastered && !Q.mastered.includes(k.char)) Q.mastered.push(k.char);
    Q.answers.push({ ch: k.char, dir: 'match', ok, ms, given: c.missed.get(k.char) || null });
  });
  saveStats(); // V13.171: a tábla válaszai azonnal
  storeRound('kana'); // V13.172: a kör állása is, válaszonként
  paintMatch();
  $('kq-dunno')?.setAttribute('disabled', '');
  const misses = c.left.filter(k => c.missed.has(k.char));
  const fb = $('kq-feedback');
  if (fb) {
    fb.innerHTML = misses.length
      ? `<span class="kq-right">${misses.length > 1 ? 'Elhibázott párok' : 'Elhibázott pár'}: ${misses.map(k => `<b lang="ja">${k.char}</b> ${escHtml(k.romaji)}`).join(', ')}</span>`
      : `<span class="kq-ok">Hibátlan · ${c.left.length} pár</span>`;
  }
  if (misses.length) showNext();
  else _timer = setTimeout(kanaNext, AUTO_NEXT_MATCH_MS);
}

// Nem tudom a táblán: a még párosítatlan jelek hibásak, és a párjuk megjelenik
function matchDontKnow() {
  const c = Q.cur;
  c.revealed = new Set();
  c.left.filter(k => !c.paired.has(k.char)).forEach(k => {
    c.paired.add(k.char);
    c.revealed.add(k.char);
    if (!c.missed.has(k.char)) c.missed.set(k.char, null);
  });
  finishMatch();
}

function showNext() {
  const next = $('kq-next');
  $('screen-kana-quiz')?.classList.add('is-next');
  if (next) { next.hidden = false; setTimeout(() => next.querySelector('button')?.focus({ preventScroll: true }), 30); }
}

/* ── Válasz ──────────────────────────────────────────────── */

// V13.162: a rossz válasz magyarázata: mi az, amit választottál vagy beírtál (a NihonCore visszajelzése szerint)
const art = w => (/^[aeiou]/i.test(w) ? 'az' : 'a');
const Art = w => (art(w) === 'az' ? 'Az' : 'A');
function whyHtml(c, given) {
  if (!given) return '';
  if (typeof given === 'string') {
    const typed = normRomaji(given);
    if (!typed) return '';
    const other = kanaReaderOf(c.k.script, typed);
    return other
      ? `${Art(typed)} <b>${escHtml(typed)}</b> ${art(other.romaji)} <b lang="ja">${other.char}</b> olvasata.`
      : `${Art(typed)} <b>${escHtml(typed)}</b> egyik ${SCRIPTS[c.k.script].toLowerCase()} jel olvasata sem.`;
  }
  return c.q.dir === 'read'
    ? `${Art(given.romaji)} <b>${escHtml(given.romaji)}</b> ${art(given.romaji)} <b lang="ja">${given.char}</b> olvasata.`
    : `${Art(given.romaji)} <b lang="ja">${given.char}</b> olvasata <b>${escHtml(given.romaji)}</b>.`;
}

function answer(ok, given) {
  const c = Q?.cur;
  if (!c || c.done) return;
  c.done = true;
  const ms = now() - c.t0;
  const res = recordKanaAnswer(c.k.char, c.q.dir, ok, ms);
  if (res?.justMastered && !Q.mastered.includes(c.k.char)) Q.mastered.push(c.k.char);
  Q.answers.push({ ch: c.k.char, dir: c.q.dir, ok, ms, given });
  saveStats(); // V13.171: a válasz azonnal (az app bezárásakor sem vész el)
  storeRound('kana'); // V13.172: a kör állása is, válaszonként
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
      ? `<span class="kq-ok">Helyes${res?.justMastered ? ' · megtanult' : ''}</span>${streakHtml(c.k)}`
      : `<span class="kq-right">Helyesen: <b lang="ja">${c.k.char}</b> · <b>${escHtml(c.k.romaji)}</b></span>
         <button type="button" class="kq-speak" onclick="speakKana('${c.k.char}')" aria-label="Felolvasás: ${c.k.char}">${SPEAKER}</button>${
  given ? `<span class="kq-why">${whyHtml(c, given)}</span>` : ''}`;
  }
  if (ok) _timer = setTimeout(kanaNext, c.write ? AUTO_NEXT_WRITE_MS : AUTO_NEXT_MS);
  else showNext();
}

function kanaPick(i) {
  const c = Q?.cur;
  if (!c || c.done || c.write || c.match) return;
  const o = c.options[Number(i)];
  if (o) answer(o === c.k, o);
}
function kanaDontKnow() {
  const c = Q?.cur;
  if (!c || c.done || c.write) return;
  if (c.match) matchDontKnow(); else answer(false, null);
}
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

// A kör sora a körök közé (befejezéskor; a félbehagyott kör ugyanilyen sora a mentett állásában)
function roundEntry() {
  const correct = Q.answers.filter(a => a.ok).length;
  const ms = Q.answers.reduce((s, a) => s + a.ms, 0);
  return { date: todayKey(), total: Q.answers.length, correct, ms: Math.round(ms), dirs: [...new Set(Q.answers.map(a => a.dir))], input: Q.input };
}
function saveRound() {
  if (!Q || Q.saved || !Q.answers.length) return;
  Q.saved = true;
  saveKanaRound(roundEntry());
}

const fmtSecs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} mp` : fmtDuration(s); };

function finishRound() {
  saveRound();
  clearRound('kana'); // V13.171: a kör véget ért, nincs mit folytatni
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
  setStage();
  $('screen-kana-quiz')?.classList.add('is-end');
  const path = pathRoundEnd('kana', correct, total); // V13.163: a tanulási út lépésének eredménye
  const actions = wrong
    ? `<button class="cta-learn cta-compact" onclick="kanaRetryWrong()"><span class="cta-main">Hibásak újra · ${misses.length} kérdés</span></button>
       <button class="btn-quiet" onclick="${path.active ? 'pathStepAgain()' : 'kanaNewRound()'}">Új kör</button>
       <button class="btn-quiet" onclick="kanaQuizDone()">Vissza</button>`
    : `<button class="cta-learn cta-compact" onclick="${path.active ? 'pathStepAgain()' : 'kanaNewRound()'}"><span class="cta-main">Új kör</span></button>
       <button class="btn-quiet" onclick="kanaQuizDone()">Vissza</button>`;
  $('kq-body').innerHTML = `
    <div class="round-end kana-end">
      <header class="re-head">
        <h1 class="re-title">${!total ? 'Átrajzolás' : wrong ? 'Kör vége' : 'Hibátlan kör'}</h1>
        <p class="re-subtitle">${escHtml(scripts)} · ${escHtml(dirs)} · ${total} kérdés${traced}</p>
      </header>
      ${path.html}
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
          <li class="re-err"><span class="re-err-word"><span lang="ja">${a.ch}</span><span class="re-err-kind">${DIRS[a.dir]}</span></span><span class="re-err-meaning">${escHtml(kanaOf(a.ch).romaji)}${a.given ? ` · te: <span${a.dir === 'rec' ? ' lang="ja"' : ''}>${escHtml(typeof a.given === 'string' ? a.given : (a.dir === 'rec' ? a.given.char : a.given.romaji))}</span>` : ''}</span></li>`).join('')}
        </ul>
      </section>` : ''}
      <div class="re-actions">${actions}</div>
    </div>`;
  Q.cur = null;
  Q.misses = misses.map(a => ({ ch: a.ch, dir: a.dir }));
}

function kanaRetryWrong() {
  if (!Q?.misses?.length) return;
  runRound(kanaWithBoards(shuffle(Q.misses)), Q.input, { again: Q.again, back: Q.back }); // a párosítás hibásai újra táblán
}
function kanaNewRound() { if (Q?.again) Q.again(); else startKanaRound(); }
// V13.163: a tanulási út lépéséről indított kör után vissza a japán módba, az útra
function leaveKanaQuiz(back) {
  Q = null;
  if (pathActive('kana')) { setMode('japanese'); showScreen('path'); return; }
  showScreen(back);
}
function kanaQuizDone() { leaveKanaQuiz(Q?.back || 'dashboard'); }

// Kilépés a kör közben: az eddigi válaszok megmaradnak (V13.171: válaszonként mentve), a kör állása az eszközre kerül,
// és a Gyakorlásból folytatható; V13.172: a tanulási útról indított a Tanulási útról is.
function quitKanaQuiz() {
  clearTimeout(_timer);
  if (Q && !$('screen-kana-quiz')?.classList.contains('is-end')) {
    leaveRound('kana');
  }
  leaveKanaQuiz(Q?.back || 'dashboard');
}

/* ── V13.171: a félbehagyott kör (core/round-runs.js) ────── */

const isEnded = () => !!$('screen-kana-quiz')?.classList.contains('is-end');
// a választott lehetőség felirata (a kör végén ez látszik): felismerésnél a jel, különben az olvasat
const givenText = a => (a.given == null || typeof a.given === 'string' ? a.given ?? null : a.dir === 'rec' ? a.given.char : a.given.romaji);

function kanaSnapshot() {
  if (!Q || Q.saved || !Q.answers.length || isEnded()) return null;
  const next = Q.cur?.done ? Q.idx + 1 : Q.idx; // a megválaszolt (a Továbbra váró) kérdés után
  const weight = list => list.reduce((n, q) => n + kanaQuestionWeight(q), 0);
  return {
    entry: roundEntry(),
    where: { done: weight(Q.items.slice(0, next)), total: weight(Q.items) },
    title: Q.row ? `A ${Q.row} sor írása` : '',
    resume: {
      items: Q.items.map(q => ({ ch: q.ch, dir: q.dir, ...(q.board ? { board: [...q.board] } : {}) })),
      input: Q.input, back: Q.back, row: Q.row || null, idx: next,
      answers: Q.answers.map(a => ({ ch: a.ch, dir: a.dir, ok: !!a.ok, ms: Math.round(a.ms || 0), given: givenText(a) })),
      mastered: [...Q.mastered], traced: [...Q.traced]
    }
  };
}

function resumeKanaRound(d) {
  // a párosítás táblájának jelölése a tábla jelei egyben (あいうえお): ott a tábla jeleit nézi
  const okItem = q => q && DIRS[q.dir] && (q.dir === 'match'
    ? Array.isArray(q.board) && q.board.length > 0 && q.board.every(ch => kanaOf(ch))
    : !!kanaOf(q.ch));
  if (!d || !Array.isArray(d.items) || !d.items.length || !d.items.every(okItem) || !Number.isInteger(d.idx) || d.idx < 0 || d.idx > d.items.length) return false;
  const items = d.items.map(q => (q.dir === 'match' ? { ch: q.board.join(''), dir: 'match', board: [...q.board] } : { ch: q.ch, dir: q.dir }));
  clearTimeout(_timer);
  resetWritingOutline();
  const answers = (Array.isArray(d.answers) ? d.answers : []).filter(a => a && kanaOf(a.ch) && DIRS[a.dir])
    .map(a => ({ ch: a.ch, dir: a.dir, ok: !!a.ok, ms: Number(a.ms) || 0, given: typeof a.given === 'string' ? a.given : null }));
  const row = typeof d.row === 'string' && kanaOf(d.row) ? d.row : null;
  Q = {
    items, input: d.input === 'type' ? 'type' : 'choice', again: row ? () => startKanaWriteRow(row) : null,
    back: typeof d.back === 'string' ? d.back : 'dashboard', row, idx: d.idx, answers,
    mastered: (d.mastered || []).filter(ch => kanaOf(ch)), traced: (d.traced || []).filter(ch => kanaOf(ch)),
    startedAt: now(), cur: null, saved: false
  };
  showScreen('kanaquiz');
  $('screen-kana-quiz')?.classList.remove('is-end');
  if (Q.idx >= Q.items.length) finishRound(); else renderQuestion();
  return true;
}

// A kana kör a közös félbehagyott-kör kezelőnek (a Gyakorlás újrarajzolását a views.js teszi hozzá)
const KANA_ROUND = { screen: 'kanaquiz', place: 'a Gyakorlásban', snapshot: kanaSnapshot, commit: entry => saveKanaRound(entry), resume: resumeKanaRound, current: () => Q?.cur,
  // V13.172: a tanulási útról (japán módból) folytatott kör kana módban fut; a módváltás a munkamenet visszaállítása előtt
  prepare: () => { if (currentMode !== 'kana') setMode('kana'); } };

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
  KANA_ROUND, kanaDontKnow, kanaMatchPick, kanaNewRound, kanaNext, kanaPick, kanaQuizDone, kanaQuizState, kanaRetryWrong, kanaSubmitTyped, quitKanaQuiz,
  startKanaRound, startKanaWriteRow
};
