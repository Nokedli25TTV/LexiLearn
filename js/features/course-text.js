// LexiLearn – features/course-text.js (V13.149)
// A leckék szövegeinek közös kirajzolása (az olvasó és a lecke körei használja): a furigana 漢字[かな] → ruby,
// a hiány (＿) aláhúzott üres hely, a magyarázó szövegben csak a <b> és az <i> marad meg; felolvasásra a kana.
import { escHtml } from '../core/util.js';

const RUBY = /([㐀-鿿々〆ヶ]+)\[([ぁ-ゖー]+)\]/g;
const rubyOn = s => s.replace(RUBY, '<ruby>$1<rt>$2</rt></ruby>');
// Sima szöveg (japán mondat, cím, kérdés): escape, furigana; a hiány (＿) kiemelve
const ja = s => rubyOn(escHtml(s)).replace(/＿+/g, '<span class="cr-gap" aria-label="hiány"></span>');
// A magyarázó szöveg: csak a <b> és az <i> marad meg
const rich = s => rubyOn(escHtml(s).replace(/&lt;(\/?)([bi])&gt;/g, '<$1$2>'));
// Felolvasásra: a furigana kanája, szóközök és jelek nélkül
const say = s => String(s).replace(RUBY, '$2').replace(/<[^>]+>/g, '').replace(/[\s　＿…]/g, '').replace(/[→・]/g, '、');
const plain = s => String(s).replace(RUBY, '$1').replace(/<[^>]+>/g, '');
const hasJa = s => /[぀-ヿ㐀-鿿]/.test(s);
const shuffle = a => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

export { hasJa, ja, plain, rich, say, shuffle };
