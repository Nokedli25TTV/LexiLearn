// LexiLearn – reading/ja-html.js
// A furiganás jelölés (漢字[かな]) és a vegyes, magyar és japán szöveg közös megjelenítése: a szöveg és a nyelvtani
// megjegyzések (views.js) és a kérdések magyarázata (quiz.js) is ezt használja. Külön modul, hogy a quiz.js-nek ne kelljen a views.js-t
// importálnia (kör lenne). Minden szöveg escHtml-en megy át.
import { escHtml } from '../core/util.js';
import { RUBY, kanaView, kanjiView } from './text.js';

// A japán szöveg furiganával; a kana nézetben csak a kana
const rubyText = (s, script) => (script === 'kana' ? escHtml(kanaView(s)) : escHtml(s).replace(RUBY, '<ruby>$1<rt>$2</rt></ruby>'));

// Állandó furigana a szövegben (N3): kandzsi nézetben csak a szöveg ruby listájának részei fölött áll olvasat (a szint
// fölötti kandzsi és a tulajdonnevek; a listát a build számolja, tools/reading-lib.mjs rubyList). Lista nélkül (N5, N4,
// és a hat első szöveg) a sima kandzsi nézet, a kana nézetben a kana.
function fixedRuby(s, script, set) {
  if (script === 'kana') return escHtml(kanaView(s));
  if (!set?.size) return escHtml(kanjiView(s));
  return escHtml(s).replace(RUBY, (m, k, y) => (set.has(m) ? `<ruby>${k}<rt>${y}</rt></ruby>` : k));
}

// Vegyes szöveg: a japán szakaszok lang="ja" jelölést kapnak (felolvasó, betűválasztás). Egy szakasz japán jelekből,
// olvasatokból és japán jelek közti szóközökből áll.
const JC = '\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef';
const JA_RUN = new RegExp(`[${JC}](?:[${JC}]|\\[[ぁ-ゖー]+\\]|[ ](?=[${JC}]))*`, 'g');
function jaPart(s, script) {
  let out = '', last = 0;
  for (const m of String(s).matchAll(JA_RUN)) {
    out += escHtml(s.slice(last, m.index)) + `<span lang="ja">${rubyText(m[0], script)}</span>`;
    last = m.index + m[0].length;
  }
  return out + escHtml(String(s).slice(last));
}

export { fixedRuby, jaPart, rubyText };
