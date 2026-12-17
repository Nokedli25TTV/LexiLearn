// LexiLearn – reading/quiz.js (V13.177)
// A fejezet végi szövegértési kérdések.
//  - A kérdések a fejezet végén, a bekezdések sorrendjében; mindegyiknek három válasza van, próbálkozásonként keverve.
//  - Válasz után visszajelzés (helyes, vagy a helyes válasz), és Megnézem a szövegben: a válasz bekezdéséhez ugrik
//    (több bekezdésnél mindet kiemeli).
//  - Ha a fejezet minden kérdésére válaszolt, a próbálkozás eredménye mentődik (store.js recordQuiz: legutóbbi,
//    legjobb, összesítés). A félbehagyott próbálkozás nem számít; az Újra új próbálkozást kezd.
//  - Az Elolvastam ettől független: a szöveg a kérdések nélkül is befejezhető.
import { escHtml, jsArg } from '../core/util.js';
import { shuffle } from '../features/course-text.js';
import { quizState, recordQuiz } from './store.js';

// A futó próbálkozás: { id, c, order: kérdésenként a válaszok sorrendje (eredeti index; 0 a helyes), picked, saved }
let _q = null;

const fresh = (id, c, list) => ({ id, c, order: list.map(q => shuffle(q.a.map((_, i) => i))), picked: list.map(() => null), saved: false });
function ensure(t, c) {
  const list = t.questions?.[c] || [];
  if (!_q || _q.id !== t.id || _q.c !== c || _q.order.length !== list.length) _q = fresh(t.id, c, list);
  return list;
}
function resetQuiz() { _q = null; }

function questionHtml(q, qi) {
  const picked = _q.picked[qi];
  const done = picked !== null;
  const opts = _q.order[qi].map(oi => {
    const cls = !done ? '' : oi === 0 ? ' is-correct' : oi === picked ? ' is-wrong' : ' is-dim';
    return `<button type="button" class="gq-opt rd-opt${cls}"${done ? ' disabled' : ''} onclick="answerReadingQuiz(${qi}, ${oi})">${escHtml(q.a[oi])}</button>`;
  }).join('');
  const fb = !done ? '' : picked === 0 ? 'Helyes.' : `Nem jó. A helyes válasz: ${q.a[0]}`;
  return `
      <li class="rd-q${done ? (picked === 0 ? ' is-right' : ' is-wrong') : ''}" id="rd-q-${qi}">
        <p class="rd-q-text" id="rd-q-text-${qi}">${escHtml(q.q)}</p>
        <div class="gq-options rd-opts" role="group" aria-labelledby="rd-q-text-${qi}">${opts}</div>
        ${done ? `<p class="rd-q-fb" tabindex="-1">${escHtml(fb)}</p>
        <button type="button" class="gq-fb-open rd-q-ref" onclick="readingJump(${jsArg(_q.c)}, ${jsArg(q.p)}, ${jsArg(q.to || q.p)})">Megnézem a szövegben</button>` : ''}
      </li>`;
}

// A kérdések alatti sor: a kérdések száma, a legutóbbi és (ha más) a legjobb eredmény
function subLine(id, c, n) {
  const st = quizState(id, c) || {};
  const parts = [`${n} kérdés`];
  if (st.l) parts.push(`Legutóbb: ${st.l.k}/${st.l.n}`);
  if (st.b && (!st.l || st.b.k !== st.l.k)) parts.push(`Legjobb: ${st.b.k}/${st.b.n}`);
  return parts.join(' · ');
}

function resultHtml(id, c, n) {
  if (!_q || _q.picked.some(p => p === null)) return '';
  const k = _q.picked.filter(p => p === 0).length;
  const b = quizState(id, c)?.b;
  return `
        <p class="rd-quiz-score"><b>${k} / ${n}</b> helyes válasz</p>
        ${b && b.k > k ? `<p class="rd-quiz-best">A legjobb eredményed: ${b.k} / ${b.n}</p>` : ''}
        <button type="button" class="btn-quiet rd-quiz-again" onclick="restartReadingQuiz()">Újra</button>`;
}

// A fejezet kérdései (üres, ha a fejezetnek nincs kérdése)
function quizHtml(t, c) {
  const list = ensure(t, c);
  if (!list.length) return '';
  return `
    <section class="rd-quiz" id="rd-quiz" aria-labelledby="rd-quiz-title">
      <h3 class="rd-quiz-title" id="rd-quiz-title">Szövegértés</h3>
      <p class="rd-quiz-sub" id="rd-quiz-sub">${escHtml(subLine(t.id, c, list.length))}</p>
      <ol class="rd-qlist">${list.map(questionHtml).join('')}</ol>
      <div class="rd-quiz-result" id="rd-quiz-result" role="status">${resultHtml(t.id, c, list.length)}</div>
    </section>`;
}

function answerQuiz(t, qi, oi) {
  if (!_q || _q.id !== t?.id) return;
  const list = t.questions?.[_q.c] || [];
  const q = list[qi];
  if (!q || !Number.isInteger(oi) || oi < 0 || oi >= q.a.length || _q.picked[qi] !== null) return;
  _q.picked[qi] = oi;
  const li = document.getElementById(`rd-q-${qi}`);
  if (li) li.outerHTML = questionHtml(q, qi);
  if (!_q.saved && _q.picked.every(p => p !== null)) {
    _q.saved = true;
    recordQuiz(t.id, _q.c, _q.picked.filter(p => p === 0).length);
    const res = document.getElementById('rd-quiz-result');
    if (res) res.innerHTML = resultHtml(t.id, _q.c, list.length);
    const sub = document.getElementById('rd-quiz-sub');
    if (sub) sub.textContent = subLine(t.id, _q.c, list.length);
  }
  document.querySelector(`#rd-q-${qi} .rd-q-fb`)?.focus({ preventScroll: true });
}

function restartQuiz(t) {
  if (!_q || _q.id !== t?.id) return;
  _q = fresh(t.id, _q.c, t.questions?.[_q.c] || []);
  const sec = document.getElementById('rd-quiz');
  if (sec) sec.outerHTML = quizHtml(t, _q.c);
  document.querySelector('#rd-q-0 .rd-opt')?.focus({ preventScroll: true });
}

// A tesztekhez: a futó próbálkozás (kérdésenként a válaszok sorrendje és a választás)
const quizRun = () => (_q ? { id: _q.id, c: _q.c, order: _q.order.map(o => o.slice()), picked: _q.picked.slice(), saved: _q.saved } : null);

export { answerQuiz, quizHtml, quizRun, resetQuiz, restartQuiz };
