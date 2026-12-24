// LexiLearn – reading/quiz.js (V13.177, V13.178)
// A fejezet szövegértési kérdései.
//  - A kérdések a fejezet végén, a bekezdések sorrendjében; mindegyiknek három válasza van, próbálkozásonként keverve.
//  - Válasz után visszajelzés (helyes, vagy a helyes válasz), és Megnézem a szövegben: a válasz bekezdéséhez ugrik
//    (több bekezdésnél mindet kiemeli).
//    Olvasmányok 2.0: ha a kérdésnek van magyarázata (why), a visszajelzés alatt az is; a hat első szövegnél nincs.
//  - Ha a fejezet minden kérdésére válaszolt, a próbálkozás eredménye mentődik (store.js recordQuiz: legutóbbi,
//    legjobb, összesítés), egyszer. A félbehagyott próbálkozás nem számít; az Újra új próbálkozást kezd.
//  - Az Elolvastam ettől független: a szöveg a kérdések nélkül is befejezhető.
// V13.178:
//  - Szövegbeli kérdések: a hosszú fejezet egy-három kérdése (a forrásban ?>) a válasz bekezdése után áll, összecsukott
//    sorként („Ellenőrző kérdés”). Koppintásra kinyílik, ugyanazzal a kérdéselemmel, mint a fejezet végén. Válasz után
//    a sor felirata az eredményt is mutatja („Ellenőrző kérdés · Helyes”), a sor összecsukható és újra kinyitható. Az
//    olvasást nem tartja vissza: a Következő fejezet és az Elolvastam ettől független.
//    A fejezet végi blokk: „5 kérdés, ebből 2 a szövegben”, alatta a többi kérdés, és ha a szövegben még vár kérdés,
//    az Ugrás a kérdéshez gomb. Az eredmény egyetlen próbálkozás: a szövegbeli és a fejezet végi kérdések együtt.
//  - Kérdések olvasás közben kapcsoló a Szövegértés blokkban (readingOpts().iq, az eszközön). Csak ott látszik, ahol
//    van szövegbeli kérdés; kikapcsolva minden kérdés a fejezet végén áll, mint a V13.177-ben. A váltás a futó
//    próbálkozást nem érinti.
//  - A félbehagyott próbálkozás az eszközön marad (attempts.js, 7 napig): a szöveget vagy a fejezetet elhagyva és
//    újranyitva ugyanott folytatódik, ugyanazzal a válaszsorrenddel. Befejezéskor és az Újra gombra törlődik.
import { escHtml, jsArg } from '../core/util.js';
import { shuffle } from '../features/course-text.js';
import { clearAttempt, loadAttempt, saveAttempt } from './attempts.js';
import { jaPart } from './ja-html.js';
import { quizState, readingOpts, recordQuiz } from './store.js';

const CHEVRON = '<svg class="rd-iq-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';

// A futó próbálkozás: { id, c, order: kérdésenként a válaszok sorrendje (eredeti index; 0 a helyes), picked, saved,
// open: a kinyitott szövegbeli kérdések indexe (csak a képernyőhöz, nem mentődik) }
let _q = null;

const fresh = (id, c, list) => ({ id, c, order: list.map(q => shuffle(q.a.map((_, i) => i))), picked: list.map(() => null), saved: false, open: new Set() });
// A fejezet kérdései; ha a futó próbálkozás nem ehhez a fejezethez tartozik, a mentett (félbehagyott) jön vissza, vagy új
function ensure(t, c) {
  const list = t.questions?.[c] || [];
  if (!_q || _q.id !== t.id || _q.c !== c || _q.order.length !== list.length) {
    const prev = list.length ? loadAttempt(t, c) : null;
    _q = prev ? { id: t.id, c, order: prev.order, picked: prev.picked, saved: false, open: new Set() } : fresh(t.id, c, list);
  }
  return list;
}
function resetQuiz() { _q = null; }

const hasInline = list => list.some(q => q.inline);
const inlineOn = list => hasInline(list) && readingOpts().iq;

// Egy kérdés: a fejezet végén listaelem (li), a szövegben a sor tartalma (div)
function questionHtml(q, qi, tag = 'li') {
  const picked = _q.picked[qi];
  const done = picked !== null;
  const opts = _q.order[qi].map(oi => {
    const cls = !done ? '' : oi === 0 ? ' is-correct' : oi === picked ? ' is-wrong' : ' is-dim';
    return `<button type="button" class="gq-opt rd-opt${cls}"${done ? ' disabled' : ''} onclick="answerReadingQuiz(${qi}, ${oi})">${escHtml(q.a[oi])}</button>`;
  }).join('');
  const fb = !done ? '' : picked === 0 ? 'Helyes.' : `Nem jó. A helyes válasz: ${q.a[0]}`;
  return `
      <${tag} class="rd-q${done ? (picked === 0 ? ' is-right' : ' is-wrong') : ''}" id="rd-q-${qi}">
        <p class="rd-q-text" id="rd-q-text-${qi}">${escHtml(q.q)}</p>
        <div class="gq-options rd-opts" role="group" aria-labelledby="rd-q-text-${qi}">${opts}</div>
        ${done ? `<p class="rd-q-fb" tabindex="-1">${escHtml(fb)}</p>${q.why ? `
        <p class="rd-q-why">${jaPart(q.why, readingOpts().script)}</p>` : ''}
        <button type="button" class="gq-fb-open rd-q-ref" onclick="readingJump(${jsArg(_q.c)}, ${jsArg(q.p)}, ${jsArg(q.to || q.p)})">Megnézem a szövegben</button>` : ''}
      </${tag}>`;
}

// V13.178: a szövegbeli kérdés sora (a bekezdés után)
function inlineHtml(q, qi) {
  const open = _q.open.has(qi), picked = _q.picked[qi];
  const st = picked === null ? '' : picked === 0 ? 'Helyes' : 'Nem jó';
  return `
      <div class="rd-iq${open ? ' is-open' : ''}${st ? (picked === 0 ? ' is-right' : ' is-wrong') : ''}" id="rd-iq-${qi}">
        <button type="button" class="rd-iq-btn" aria-expanded="${open}" aria-controls="rd-iq-body-${qi}" onclick="toggleReadingInline(${qi})"><span class="rd-iq-label">Ellenőrző kérdés${st ? ` · <b>${st}</b>` : ''}</span>${CHEVRON}</button>
        <div class="rd-iq-body" id="rd-iq-body-${qi}"${open ? '' : ' hidden'}>${questionHtml(q, qi, 'div')}</div>
      </div>`;
}

// A kérdések alatti sor: a kérdések száma (V13.178: ebből mennyi áll a szövegben), a legutóbbi és (ha más) a legjobb
function subLine(id, c, list, on) {
  const st = quizState(id, c) || {};
  const inText = on ? list.filter(q => q.inline).length : 0;
  const parts = [inText ? `${list.length} kérdés, ebből ${inText} a szövegben` : `${list.length} kérdés`];
  if (st.l) parts.push(`Legutóbb: ${st.l.k}/${st.l.n}`);
  if (st.b && (!st.l || st.b.k !== st.l.k)) parts.push(`Legjobb: ${st.b.k}/${st.b.n}`);
  return parts.join(' · ');
}

// V13.178: hány szövegbeli kérdés vár még válaszra, és az ugrás az elsőhöz
function waitHtml(list) {
  const k = list.filter((q, qi) => q.inline && _q.picked[qi] === null).length;
  return k ? `<p class="rd-iq-wait-text">A szövegben még ${k} kérdés vár.</p>
        <button type="button" class="btn-quiet rd-iq-jump" onclick="readingInlineJump()">Ugrás a kérdéshez</button>` : '';
}

const switchHtml = on => `
      <button type="button" class="pf-toggle rd-iq-switch" role="switch" aria-checked="${on}" onclick="toggleReadingInlineMode()"><span>Kérdések olvasás közben</span><span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span></button>`;

function resultHtml(id, c, n) {
  if (!_q || _q.picked.some(p => p === null)) return '';
  const k = _q.picked.filter(p => p === 0).length;
  const b = quizState(id, c)?.b;
  return `
        <p class="rd-quiz-score"><b>${k} / ${n}</b> helyes válasz</p>
        ${b && b.k > k ? `<p class="rd-quiz-best">A legjobb eredményed: ${b.k} / ${b.n}</p>` : ''}
        <button type="button" class="btn-quiet rd-quiz-again" onclick="restartReadingQuiz()">Újra</button>`;
}

// A fejezet végi blokk (a szövegbeli kérdések nélkül, ha azok a szövegben állnak)
function endHtml(t, c, list) {
  const has = hasInline(list), on = has && readingOpts().iq;
  const ends = list.map((q, qi) => ({ q, qi })).filter(x => !(on && x.q.inline));
  return `
    <section class="rd-quiz" id="rd-quiz" aria-labelledby="rd-quiz-title">
      <h3 class="rd-quiz-title" id="rd-quiz-title">Szövegértés</h3>
      <p class="rd-quiz-sub" id="rd-quiz-sub">${escHtml(subLine(t.id, c, list, on))}</p>${has ? switchHtml(on) : ''}${on ? `
      <div class="rd-iq-wait" id="rd-iq-wait">${waitHtml(list)}</div>` : ''}
      ${ends.length ? `<ol class="rd-qlist">${ends.map(x => questionHtml(x.q, x.qi)).join('')}</ol>` : ''}
      <div class="rd-quiz-result" id="rd-quiz-result" role="status">${resultHtml(t.id, c, list.length)}</div>
    </section>`;
}

// A fejezet kérdései: after (bekezdés azonosítója → a utána álló szövegbeli kérdések, ha be vannak kapcsolva) és a
// fejezet végi blokk (üres, ha a fejezetnek nincs kérdése). A szövegbeli kérdés a válasz bekezdése után áll, több
// bekezdésnél az utolsó után (q.to).
function quizParts(t, c) {
  const list = ensure(t, c);
  if (!list.length) return { after: {}, end: '' };
  const after = {};
  if (inlineOn(list)) list.forEach((q, qi) => { if (q.inline) { const p = q.to || q.p; after[p] = (after[p] || '') + inlineHtml(q, qi); } });
  return { after, end: endHtml(t, c, list) };
}

function answerQuiz(t, qi, oi) {
  if (!_q || _q.id !== t?.id) return;
  const list = t.questions?.[_q.c] || [];
  const q = list[qi];
  if (!q || !Number.isInteger(oi) || oi < 0 || oi >= q.a.length || _q.picked[qi] !== null) return;
  _q.picked[qi] = oi;
  const iq = document.getElementById(`rd-iq-${qi}`);
  if (iq) { _q.open.add(qi); iq.outerHTML = inlineHtml(q, qi); } else {
    const li = document.getElementById(`rd-q-${qi}`);
    if (li) li.outerHTML = questionHtml(q, qi);
  }
  const wait = document.getElementById('rd-iq-wait');
  if (wait) wait.innerHTML = waitHtml(list);
  if (!_q.saved && _q.picked.every(p => p !== null)) {
    // a befejezett próbálkozás egyszer kerül az eredmények közé; a mentett állás csak utána törlődik
    _q.saved = true;
    recordQuiz(t.id, _q.c, _q.picked.filter(p => p === 0).length);
    clearAttempt(t.id, _q.c);
    const res = document.getElementById('rd-quiz-result');
    if (res) res.innerHTML = resultHtml(t.id, _q.c, list.length);
    const sub = document.getElementById('rd-quiz-sub');
    if (sub) sub.textContent = subLine(t.id, _q.c, list, inlineOn(list));
  } else if (!_q.saved) saveAttempt(t, _q.c, _q.order, _q.picked);
  document.querySelector(`#rd-q-${qi} .rd-q-fb`)?.focus({ preventScroll: true });
}

function restartQuiz(t) {
  if (!_q || _q.id !== t?.id) return;
  const list = t.questions?.[_q.c] || [];
  clearAttempt(t.id, _q.c);
  _q = fresh(t.id, _q.c, list);
  list.forEach((q, qi) => { const iq = document.getElementById(`rd-iq-${qi}`); if (iq) iq.outerHTML = inlineHtml(q, qi); });
  const sec = document.getElementById('rd-quiz');
  if (sec) sec.outerHTML = endHtml(t, _q.c, list);
  document.querySelector('#rd-quiz .rd-opt')?.focus({ preventScroll: true });
}

// V13.178: a szövegbeli kérdés sorának kinyitása és összecsukása
function toggleInline(qi) {
  const box = _q && Number.isInteger(qi) ? document.getElementById(`rd-iq-${qi}`) : null;
  if (!box) return false;
  const open = !_q.open.has(qi);
  if (open) _q.open.add(qi); else _q.open.delete(qi);
  box.classList.toggle('is-open', open);
  box.querySelector('.rd-iq-btn')?.setAttribute('aria-expanded', String(open));
  const body = document.getElementById(`rd-iq-body-${qi}`);
  if (body) body.hidden = !open;
  return true;
}

// V13.178: Ugrás a kérdéshez: az első megválaszolatlan szövegbeli kérdéshez görget, kinyitja, a fókusz az első válaszra
function jumpInline(t) {
  if (!_q || _q.id !== t?.id) return;
  const list = t.questions?.[_q.c] || [];
  const qi = list.findIndex((q, i) => q.inline && _q.picked[i] === null);
  const box = qi < 0 ? null : document.getElementById(`rd-iq-${qi}`);
  if (!box) return;
  if (!_q.open.has(qi)) toggleInline(qi);
  if (typeof box.scrollIntoView === 'function') box.scrollIntoView({ block: 'center' });
  box.querySelector('.rd-opt')?.focus({ preventScroll: true });
}

// A tesztekhez: a futó próbálkozás (kérdésenként a válaszok sorrendje és a választás; a kinyitott szövegbeli kérdések)
const quizRun = () => (_q ? { id: _q.id, c: _q.c, order: _q.order.map(o => o.slice()), picked: _q.picked.slice(), saved: _q.saved, open: [..._q.open].sort((a, b) => a - b) } : null);

export { answerQuiz, jumpInline, quizParts, quizRun, resetQuiz, restartQuiz, toggleInline };
