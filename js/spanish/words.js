// LexiLearn – spanish/words.js
// A spanyol szavak betöltése (es/words.json) és beépítése a spanyol adatcsoportba.
//  - Igény szerint: csak a spanyol terület megnyitása tölti le, utána a service worker tárolja, és kapcsolat nélkül is megvan.
//    Aki nem tanul spanyolul, semmit sem tölt le.
//  - A szó szövege (jelentés, nem, alakok, példamondat) mindig a tananyagból jön, a haladás és a jelölések a tanulóé.
//  - A felhőből a szó csak a haladásával érkezik; a szövegét itt kapja meg. Amelyik szót ez a tananyag nem ismeri (egy frissebb
//    verzióé), annak a haladása megmarad, de a szó rejtve van (core/merge.js: hasText).
import { checkMeaning, checkSpanish, knownMeanings, spanishLexicon, variantsOf } from '../core/answer.js';
import { hasText, isBlankWord, isBuiltIn } from '../core/merge.js';
import { appData } from '../core/state.js';
import { SPANISH_WORDS } from './index.js';

const TEXT = ['en', 'base', 'hu', 'pos', 'g', 'pl', 'fem', 'femHu', 'ipa', 'ex', 'lesson', 'topic', 'diff', 'alt', 'verb', 'irregular', 'forms', 'rection', 'note', 'review'];
const wordsUrl = () => `${SPANISH_WORDS.file}?v=${SPANISH_WORDS.hash}`;

let _content = null; // { topics, words, others }
let _pending = null, _failed = false;
let _checks = null;  // a válaszellenőrzéshez: a létező alakok és a tanult szavak jelentései

const isWord = w => !!w && typeof w === 'object' && !!w.id && !!w.en && !!w.hu;

// Igaz, ha a tananyag megvan. Sikertelen letöltés után a következő hívás újra megpróbálja
function loadSpanishWords() {
  if (_content) return Promise.resolve(true);
  _failed = false;
  _pending ||= fetch(wordsUrl())
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(d => {
      if (!Array.isArray(d?.words) || !d.words.length || !d.words.every(isWord)) throw new Error('Hibás tananyag');
      _content = d;
      return true;
    })
    .catch(err => { _failed = true; console.warn('[LexiLearn] Spanyol szavak:', err); return false; })
    .finally(() => { _pending = null; });
  return _pending;
}

const spanishContentState = () => (_content ? 'ready' : _failed ? 'failed' : 'loading');

const newWord = id => ({ id, bookmarked: false, stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null } });
function withText(word, src) {
  TEXT.forEach(k => { if (src[k] === undefined) delete word[k]; else word[k] = src[k]; });
  const topic = _content.topics?.[src.topic];
  return Object.assign(word, { source: 'data_js', tags: topic ? [topic] : [] });
}

// A letöltött szavak beépítése, a tananyag sorrendjében; többször is hívható (szinkron, átvétel, másik ablak mentése után)
function fillSpanishWords() {
  if (!_content) return false;
  const d = appData.spanish, mine = new Map(d.words.map(w => [w.id, w])), known = new Set(_content.words.map(w => w.id));
  const own = new Set(d.words.filter(w => !isBuiltIn(w)).map(w => w.en));
  const words = _content.words.filter(src => mine.has(src.id) || !own.has(src.en)).map(src => withText(mine.get(src.id) || newWord(src.id), src));
  d.words = [...words, ...d.words.filter(w => !known.has(w.id) && !(isBuiltIn(w) && isBlankWord(w)))];
  _checks = null;
  return true;
}

/* ── Válaszellenőrzés a tananyaggal ──────────────────────── */
function checks() {
  const words = appData.spanish.words.filter(hasText);
  if (_checks?.count !== words.length) _checks = { count: words.length, lexicon: spanishLexicon(words, _content?.others), meanings: knownMeanings(words) };
  return _checks;
}
const checkSpanishWord = (input, word) => checkSpanish(input, word, checks().lexicon);
const checkSpanishMeaning = (input, word) => checkMeaning(input, word.hu, 'hu', checks().meanings);

// Egy tanult szó vagy ismert alak jelentése a nyelvtani feladatok hibajelzéséhez, vagy ''
const spanishMeaning = form => checks().lexicon.get(form) || '';

// Rossz válasznak nem ajánlható fel: van közös jelentésük (el amigo, el novio: barát), vagy ugyanazt mondják másképp (adiós, hasta luego)
function sameAnswer(a, b) {
  const says = (x, y) => (x.alt || []).some(alt => alt.w === y.en);
  const meanings = new Set(variantsOf(a.hu, 'hu'));
  return says(a, b) || says(b, a) || variantsOf(b.hu, 'hu').some(m => meanings.has(m));
}

export { checkSpanishMeaning, checkSpanishWord, fillSpanishWords, loadSpanishWords, sameAnswer, spanishContentState, spanishMeaning };
