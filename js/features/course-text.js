// LexiLearn – features/course-text.js (V13.149, V13.172.1)
// A leckék szövegeinek közös kirajzolása (az olvasó és a lecke körei használja): a furigana 漢字[かな] → ruby,
// a hiány (＿) aláhúzott üres hely, a magyarázó szövegben csak a <b> és az <i> marad meg; felolvasásra a kana.
// V13.172.1: a Romaji kapcsoló is itt (az olvasóból ide költözött, hogy a lecke körei is ugyanazt használják).
import { state } from '../core/state.js';
import { saveSettings } from '../core/storage.js';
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

/* ── Romaji kapcsoló ────────────────────────────────────── */

// Egy beállítás (practiceOptions.courseRomaji, a japán gyakorlás beállításai közt; az eszközön marad, a felhővel nem
// szinkronizál; alapból rejtve) az olvasóban (V13.148: példák, párbeszéd, kifejezések, szavak) és a lecke köreiben
// (V13.172.1). A kapcsoló a kör eredményét nem befolyásolja.
const EYE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const ROMAJI_HOSTS = ['grammar-modal', 'screen-course-quiz'];
const romajiOn = () => !!state.practiceOptions?.courseRomaji;
const romajiToggleHtml = () => `<button type="button" class="cr-romaji-btn" onclick="toggleCourseRomaji()" aria-pressed="${romajiOn()}">${EYE}<span>Romaji</span></button>`;
function toggleCourseRomaji() {
  const on = !romajiOn();
  state.practiceOptions = { ...(state.practiceOptions || {}), courseRomaji: on };
  saveSettings();
  ROMAJI_HOSTS.forEach(id => document.getElementById(id)?.classList.toggle('show-romaji', on));
  document.querySelectorAll('.cr-romaji-btn').forEach(b => b.setAttribute('aria-pressed', String(on)));
}

export { hasJa, ja, plain, rich, romajiOn, romajiToggleHtml, say, shuffle, toggleCourseRomaji };
