// LexiLearn – exam/bank-view.js (LL-036)
// A kérdésbankos dolgozat (N3 próbavizsga) saját nézetei, HTML-szövegként; állapot és mentés nincs benne, a kör az exam/practice.js-ben fut.
//   · Mondat: {…} az aláhúzott rész, （　　） a hiány; két megszólalás (A「…」 B「…」) külön sorban.
//   · Mondat-összeállítás: négy hely, a harmadik (vagy a bank szerinti) a csillagos; a válasz után a darabok a helyükre kerülnek.
//   · Szöveg: bekezdések, számozott hiányok （１）–（５） (a kérdezett kiemelve), táblázat (keskeny kijelzőn soronként egy kártya).
//   · Hallás: a helyzet és a párbeszéd leírva, beszélőnként címkével. Vizsga-módban nem jelenik meg (exam/practice.js).
//   · A válasz után: a magyarázat, a választott rossz válaszé is, és a szövegben a bizonyíték mondatai.
// Minden szöveg a ja(), a rich() vagy az escHtml() függvényen megy át: a mentett körből visszaolvasott is.
import { escHtml } from '../core/util.js';
import { hasJa, ja, rich } from '../features/course-text.js';
import { BANK_KINDS } from './n3.js';

const DIGITS = '１２３４５';
const WHO = { f: 'Nő', m: 'Férfi', n: 'Narrátor' };
const MARK = /(\{[^{}]+\}|（　+）|（[１-５]）|＿＿|★)/;
const list = x => (Array.isArray(x) ? x : []);

// Egy japán szövegrész jelölésekkel. slots: true a mondat-összeállításnál (a helyek); pieces: a darabok a helyükön (a válasz után);
// gap: a kérdezett számozott hiány; fills: a hiányok kitöltve { 1: 'ところが', … }
function marked(s, { slots = false, pieces = null, gap = 0, fills = null } = {}) {
  let at = 0;
  // a hiány, a hely és a szám után álló írásjel ne kerüljön a következő sor elejére (U+2060: itt nem törhet a sor)
  return String(s ?? '').split(MARK).map((p, i) => {
    if (i && /^[、。」』）？]/.test(p)) return `\u2060${ja(p)}`;
    if (/^\{[^{}]+\}$/.test(p)) return `<u class="ex-u">${ja(p.slice(1, -1))}</u>`;
    if (/^（　+）$/.test(p)) return '<span class="ex-gap" role="img" aria-label="hiány">＿＿</span>';
    if (/^（[１-５]）$/.test(p)) {
      const n = DIGITS.indexOf(p[1]) + 1;
      if (fills) return fills[n] ? `<b class="ex-fill">${ja(fills[n])}</b>` : ja(p);
      return `<span class="ex-num${n === gap ? ' is-active' : ''}" role="img" aria-label="${n}. hiány${n === gap ? ', ez a kérdés' : ''}">${n}</span>`;
    }
    if (slots && (p === '★' || p === '＿＿')) {
      const star = p === '★';
      const piece = list(pieces)[at++];
      if (piece) return `<span class="ex-slot is-full${star ? ' is-star' : ''}">${ja(piece)}</span>`;
      return `<span class="ex-slot${star ? ' is-star' : ''}" role="img" aria-label="${star ? 'a csillag helye' : 'üres hely'}">${star ? '★' : ''}</span>`;
    }
    return ja(p);
  }).join('');
}
// a mondat; két megszólalásnál mindegyik külön sorban
const sentence = (s, o) => String(s ?? '').split(/\s+(?=[AB]「)/).map(t => marked(t, o)).join('<br>');

// Táblázat. A fejléc nevei a cellákra is rákerülnek: keskeny kijelzőn a sorok kártyák, és a cella előtt áll a neve (style.css).
function tableHtml(rows, lang = 'ja') {
  const [head, ...body] = list(rows).map(r => list(r));
  if (!head) return '';
  const cell = c => (lang === 'ja' ? ja(c) : escHtml(c));
  const plain = c => String(c ?? '').replace(/\[[ぁ-ゖー]+\]/g, '');
  return `
      <table class="ex-table" role="table" lang="${lang}">
        <thead role="rowgroup"><tr role="row">${head.map(c => `<th scope="col" role="columnheader">${cell(c)}</th>`).join('')}</tr></thead>
        <tbody role="rowgroup">${body.map(r => `<tr role="row">${r.map((c, i) => (i
    ? `<td role="cell" data-label="${escHtml(plain(head[i]))}">${cell(c)}</td>` : `<th scope="row" role="rowheader">${cell(c)}</th>`)).join('')}</tr>`).join('')}</tbody>
      </table>`;
}

// A szöveg bekezdésekben; az elemek sorszáma (data-s) a bizonyíték kiemeléséhez kell
function textBody(src, o = {}) {
  const blocks = [];
  list(src?.text).forEach((s, i) => {
    if (s.rows) { blocks.push({ table: `<div class="ex-s is-table" data-s="${i + 1}">${tableHtml(s.rows)}</div>` }); return; }
    if (s.par || !blocks.length || blocks.at(-1).table) blocks.push({ text: [] });
    blocks.at(-1).text.push(`<span class="ex-s" data-s="${i + 1}">${marked(s.jp, o)}</span>`);
  });
  return blocks.map(b => b.table || `<p>${b.text.join('')}</p>`).join('');
}
function textHtml(it, src) {
  return `
    <section class="lq-passage ex-text" aria-label="A szöveg">
      <p class="wi-label">${it.kind === 'read_info' ? 'Nézd át a tájékoztatót' : 'Olvasd el a szöveget'}</p>
      ${src.title ? `<h2 class="lq-passage-title" lang="ja">${ja(src.title)}</h2>` : ''}
      <div class="lq-passage-text" lang="ja">${textBody(src, { gap: it.gap || 0 })}</div>
      ${list(src.words).length ? `<dl class="lq-words">${src.words.map(w => `<div><dt lang="ja">${ja(w.jp)}</dt><dd>${escHtml(w.hu)}</dd></div>`).join('')}</dl>` : ''}
    </section>`;
}
const linesHtml = (src, hu = false) => (list(src?.lines).length ? `
      <ol class="ex-lines">${src.lines.map((l, i) => `
        <li class="ex-line is-${l.who === 'f' ? 'f' : 'm'}" data-s="${i + 1}"><span class="ex-who">${WHO[l.who] || ''}</span><span class="ex-line-text"><span lang="ja">${ja(l.jp)}</span>${hu ? `<span class="ex-line-hu">${escHtml(l.hu)}</span>` : ''}</span></li>`).join('')}
      </ol>` : '');
function audioHtml(src, hu) {
  return `
    <section class="lq-passage ex-text ex-script" aria-label="A hanganyag szövege">
      <p class="wi-label">A hanganyag szövege</p>
      ${src.scene ? `<p class="ex-scene"><span lang="ja">${ja(src.scene)}</span>${hu && src.sceneHu ? `<span class="ex-line-hu">${escHtml(src.sceneHu)}</span>` : ''}</p>` : ''}
      ${linesHtml(src)}
    </section>`;
}

// A kérdés a válaszok fölött. source: a kérdés szövege vagy hanganyaga; hu: kell-e magyar segítség (csak gyakorló módban)
function bankQuestionHtml(it, source, { hu = false } = {}) {
  const top = !source ? '' : source.lines || source.scene ? audioHtml(source, hu) : textHtml(it, source);
  const help = hu && it.hu && (it.source || BANK_KINDS[it.kind]?.hu) ? `<p class="ex-hint-hu">${escHtml(it.hu)}</p>` : '';
  const jp = !it.jp ? '' : it.kind === 'usage' ? `<p class="ex-word"><span class="ex-word-jp" lang="ja">${ja(it.jp)}</span></p>`
    : `<p class="gq-ja lq-ja ex-jp${it.pieces ? ' is-slots' : ''}" id="exq-jp" lang="ja">${sentence(it.jp, { slots: !!it.pieces })}</p>`;
  return `
      ${top}
      <p class="lq-ask" id="exq-ask"${hasJa(it.prompt) ? ' lang="ja"' : ''}>${ja(it.prompt)}</p>
      ${jp}${help}`;
}
// a mondat-összeállítás kész mondata
const bankFullSentence = it => sentence(it.jp, { slots: true, pieces: it.pieces });
const noteOf = (it, given) => list(it.notes).find(n => n?.[0] === given)?.[1] || '';

const jaAttr = s => (hasJa(s) ? ' lang="ja"' : '');
// Gyakorló mód: a magyarázat a válasz után. shownHu: a mondat fordítása már a kérdésnél is látszott
function bankFeedbackHtml(it, { ok, given, shownHu }) {
  const row = (label, html, cls = '') => `<div class="ex-fb-row${cls}"><span class="wi-label">${label}</span><span>${html}</span></div>`;
  const note = ok ? '' : noteOf(it, given);
  return `
      ${it.pieces ? row('A teljes mondat', `<span class="ex-jp is-slots" lang="ja">${bankFullSentence(it)}</span>`) : ok ? '' : row('Helyes', `<b${jaAttr(it.answer)}>${ja(it.answer)}</b>`)}
      ${it.hu && !it.source && !shownHu ? row(it.kind === 'usage' ? 'A helyes mondat jelentése' : 'A mondat jelentése', escHtml(it.hu)) : ''}
      ${it.why ? `<p class="lq-why">${rich(it.why)}</p>` : ''}
      ${!ok && given ? `${row('A te válaszod', `<span${jaAttr(given)}>${ja(given)}</span>`, ' is-wrong')}${note ? `<p class="lq-why">${rich(note)}</p>` : ''}` : ''}`;
}
// A hibalista egy sorának kérdése és a választott rossz válasz magyarázata
function bankReviewHtml(it, source, given) {
  const title = source?.title ? `<span class="ex-rev-src" lang="ja">${ja(source.title)}</span> ` : '';
  const q = it.pieces ? `<span lang="ja">${bankFullSentence(it)}</span>`
    : it.gap ? `${title}${it.gap}. hiány`
      : it.kind === 'usage' ? `<span lang="ja">${ja(it.jp)}</span>: ${escHtml(it.prompt)}`
        : it.jp ? `<span lang="ja">${sentence(it.jp)}</span>` : `${title}<span${jaAttr(it.prompt)}>${ja(it.prompt)}</span>`;
  return { q, note: noteOf(it, given) };
}

// Az eredménylapon a szövegek fordítása (a számozott hiányok kitöltve) és a hanganyagok leirata, a vizsga sorrendjében
function bankSourcesHtml(items, sources) {
  const ids = [...new Set(items.map(it => it.source).filter(id => id && sources?.[id]))];
  const block = id => {
    const src = sources[id];
    if (src.lines || src.scene) return `
        ${src.scene ? `<p class="lq-trans-title"><span lang="ja">${ja(src.scene)}</span>${src.sceneHu ? `<span>${escHtml(src.sceneHu)}</span>` : ''}</p>` : ''}
        ${linesHtml(src, true)}`;
    const gaps = items.filter(it => it.source === id && it.gap);
    const fills = gaps.length ? Object.fromEntries(gaps.map(it => [it.gap, it.answer])) : null;
    return `
        ${src.title ? `<p class="lq-trans-title"><span lang="ja">${ja(src.title)}</span>${src.titleHu ? `<span>${escHtml(src.titleHu)}</span>` : ''}</p>` : ''}
        <ol class="lq-trans-list">${list(src.text).map(s => (s.rows
    ? `<li class="is-table">${tableHtml(s.rows)}${tableHtml(s.huRows, 'hu')}</li>`
    : `<li><span class="lq-trans-ja" lang="ja">${marked(s.jp, { fills: fills || {} })}</span><span class="lq-trans-hu">${escHtml(s.hu)}</span></li>`)).join('')}</ol>`;
  };
  const part = (name, mine) => (!mine.length ? '' : `
      <details class="ex-review lq-trans is-bank">
        <summary class="ex-review-sum">${name}</summary>
        ${mine.map(block).join('')}
      </details>`);
  const isAudio = id => !!(sources[id].lines || sources[id].scene);
  return part('Az olvasott szövegek fordítása', ids.filter(id => !isAudio(id))) + part('A hanganyagok szövege és fordítása', ids.filter(isAudio));
}

export { bankFeedbackHtml, bankQuestionHtml, bankReviewHtml, bankSourcesHtml };
