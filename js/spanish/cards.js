// LexiLearn – spanish/cards.js
// A spanyol szó megjelenítése a közös képernyőkön: a kártya hátoldala, a szólap, a hibajelzés és az ékezetgombok.
// Állapotot nem ír. A spanyol szöveg mindenhol lang="es" jelölést kap, hogy a képernyőolvasó is spanyolul mondja.
import { spanishForms, spanishText, spanishVerdict } from '../core/answer.js';
import { escHtml, jsArg } from '../core/util.js';

const es = text => `<span lang="es">${escHtml(text)}</span>`;
const ipaHtml = word => (word.ipa ? `<span lang="es-fonipa">${escHtml(word.ipa)}</span>` : '');
const GENDER = { m: 'hímnem', f: 'nőnem' };
const POS = { n: 'Főnév', v: 'Ige', adj: 'Melléknév', adv: 'Határozószó', num: 'Számnév', phr: 'Kifejezés' };
const PERSONS = ['yo', 'tú', 'él, ella, usted', 'nosotros', 'vosotros', 'ellos, ustedes'];

// A példamondat, benne a szó kiemelve abban az alakban, ahogy a mondatban áll
function spanishExample(word, cls = 'fc-highlight') {
  const { es: text = '', hu = '' } = word.ex || {};
  if (!text) return { html: '', hu: '' };
  const tokens = [...text.matchAll(/[\p{L}\p{N}]+/gu)];
  const words = tokens.map(t => spanishText(t[0]));
  let from = 0, to = 0;
  for (const form of spanishForms(word).map(f => f.form.split(' ')).sort((a, b) => b.length - a.length)) {
    const at = words.findIndex((_, i) => form.every((f, j) => words[i + j] === f));
    if (at < 0) continue;
    const last = tokens[at + form.length - 1];
    [from, to] = [tokens[at].index, last.index + last[0].length];
    break;
  }
  const marked = to ? `<span class="${cls}">${escHtml(text.slice(from, to))}</span>` : '';
  return { html: `<span lang="es">${escHtml(text.slice(0, from))}${marked}${escHtml(text.slice(to))}</span>`, hu };
}

// A kártya hátoldalán a jelentés alatt: a kiejtés, és hogy milyen a nőnemű alakja és a többes száma
function spanishBackHtml(word) {
  const forms = [word.fem && `nőnemben ${es(word.fem)}`, word.pl && `többes számban ${es(word.pl)}`].filter(Boolean).join(', ');
  return `${word.ipa ? `<div class="learn-readings">${ipaHtml(word)}</div>` : ''}${forms ? `<div class="es-forms">${forms}</div>` : ''}`;
}

/* ── Szólap (features/word-info.js nyitja) ───────────────── */
const section = (label, body) => (body ? `<section class="wi-sec"><h3 class="wi-label">${label}</h3>${body}</section>` : '');
const rows = list => (list.length ? `<dl class="es-rows">${list.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('')}</dl>` : '');

function spanishSheetHtml(word, closeButton) {
  const chips = [
    [POS[word.pos], GENDER[word.g]].filter(Boolean).join(', '), word.irregular ? 'Rendhagyó' : '',
    ...(word.tags || []).map(t => `Témakör: ${t}`), [word.diff, word.lesson ? `Spanyol ${word.lesson}. lecke` : ''].filter(Boolean).join(' · '),
    word.review === 'unreviewed' ? 'Lektorálatlan' : ''
  ].filter(Boolean);
  const forms = [
    word.fem && ['Nőnemben', `${es(word.fem)}${word.femHu ? ` = ${escHtml(word.femHu)}` : ''}`],
    word.pl && ['Többes számban', es(word.pl)]
  ].filter(Boolean);
  const present = (word.forms || []).map((form, i) => [`<span lang="es">${PERSONS[i] || ''}</span>`, es(form)]);
  const others = (word.alt || []).map(a => [escHtml(a.where || 'Így is mondják'), es(a.w)]);
  const example = spanishExample(word);
  return `
    <div class="wi-head">
      <div class="wi-title">
        <div class="wi-word" id="word-info-word" lang="es">${escHtml(word.en)}</div>
        ${word.ipa ? `<div class="wi-sub">${ipaHtml(word)}</div>` : ''}
      </div>
      ${closeButton}
    </div>
    <p class="wi-meaning">${escHtml(word.hu)}</p>
    <div class="wi-chips">${chips.map(c => `<span class="wi-chip">${escHtml(c)}</span>`).join('')}</div>
    ${section('Használat', `${word.rection ? `<p class="wi-text" lang="es">${escHtml(word.rection)}</p>` : ''}${word.note ? `<p class="wi-text">${escHtml(word.note)}</p>` : ''}`)}
    ${section('Alakok', rows(forms))}
    ${section('Jelen idő', rows(present))}
    ${section('Más szóval', rows(others))}
    ${section('Példa', example.html && `<div class="wi-example">${example.html}</div><p class="wi-example-hu">${escHtml(example.hu)}</p>`)}`;
}

/* ── Beírt válasz ────────────────────────────────────────── */
// A hibajelzés, a helyes alak kiemelve
const spanishVerdictHtml = result => spanishVerdict(result).map(({ text, form, end }) => `${escHtml(text)}${form ? ` <b lang="es">${escHtml(form)}</b>${end}` : ''}`).join(' ');

// A magyar billentyűzeten nincs ñ, és telefonon az ékezet hosszú nyomás: a hét betű a válaszmező fölött egy koppintás.
// Az egérgomb lenyomása nem viszi el a fókuszt a mezőről, így a telefon billentyűzete is nyitva marad.
const LETTERS = ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ'];
// field: a válaszmező azonosítója, ha nem az ismétlőé vagy a gyakorlásé
const letterKeysHtml = (field = '') => `<div class="es-keys" role="group" aria-label="Spanyol betűk">${LETTERS.map(l =>
  `<button type="button" class="es-key" lang="es" onmousedown="event.preventDefault()" onclick="typeSpanishLetter(${jsArg(l)}${field ? `, ${jsArg(field)}` : ''})">${l}</button>`).join('')}</div>`;

function typeSpanishLetter(letter, field = '') {
  const input = field ? document.getElementById(field) : document.querySelector('#review-input, #hardcore-input');
  if (!input || input.disabled || !LETTERS.includes(letter)) return;
  input.setRangeText(letter, input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length, 'end');
  input.focus({ preventScroll: true });
}

export { letterKeysHtml, spanishBackHtml, spanishExample, spanishSheetHtml, spanishVerdictHtml, typeSpanishLetter };
