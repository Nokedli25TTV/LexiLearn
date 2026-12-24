// LexiLearn – reading/ja-html.js
// A furiganás jelölés (漢字[かな]) és a vegyes, magyar és japán szöveg közös megjelenítése: a nyelvtani megjegyzések
// (views.js) és a kérdések (quiz.js) is ezt használják. Külön modul, hogy a quiz.js-nek ne kelljen a views.js-t
// importálnia (kör lenne). Minden szöveg escHtml-en megy át.
import { escHtml } from '../core/util.js';
import { RUBY, kanaView } from './text.js';

// A japán szöveg furiganával; a kana nézetben csak a kana
const rubyText = (s, script) => (script === 'kana' ? escHtml(kanaView(s)) : escHtml(s).replace(RUBY, '<ruby>$1<rt>$2</rt></ruby>'));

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

export { jaPart, rubyText };
