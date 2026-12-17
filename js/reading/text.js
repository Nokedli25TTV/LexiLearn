// LexiLearn – reading/text.js (V13.176, V13.178)
// Az olvasmányok szövegének tiszta függvényei: jelölés, kandzsi és kana nézet, a kana nézet tagolása.
// Böngészőben és Node-ban is fut (a tools/build-reading.mjs és a tesztek is innen veszik), ezért nincs
// benne DOM és nincs importja.
//
// Egy bekezdés szóegységekből áll: "今日[きょう]" | "は" | ["まっていました", "まつ"] | "。"
// (a tömbös egység második eleme a szótári alak kanával; "#" = szám és számláló).
// A jelölés a leckék olvasójáé (course-text.js): 漢字[かな].
// V13.178: sortörés a bekezdésen belül (LINE, a forrásban önálló „/” egység: levél záró sorai, hirdetmény
// adatsorai), és a „：” írásjel (hirdetmény: 日時：…). Mindkettő határ, mint az írásjelek; szó egyik sem.

export const RUBY = /([㐀-鿿々〆ヶ]+)\[([ぁ-ゖー]+)\]/g;
export const kanjiView = s => String(s).replace(RUBY, '$1');
export const kanaView = s => String(s).replace(RUBY, '$2');
export const surf = u => (Array.isArray(u) ? u[0] : u);
export const lemmaOf = u => (Array.isArray(u) ? u[1] : kanaView(u));
export const isWord = u => /[぀-ヿ㐀-鿿A-Za-z0-9０-９]/.test(surf(u));
export const LINE = '\n';
export const PUNCT = /^[。、？！「」『』（）：\n]$/;
// Ezek után a kana nézetben nincs szóköz (írásjel, nyitó és záró idézőjel, sortörés)
export const NO_SPACE_AFTER = /[「『（、。？！」』）：\s]$/;

// Partikulák, kopula, toldalékok és megszólítások: a kana nézetben az előttük álló szóhoz tapadnak, és a
// szókincs-ellenőrzés sem számolja őket tartalmi szónak. Egy helyen: a build és a tesztek is innen veszik.
// V13.178: にかけて (A から B にかけて, 36. lecke), mint a によると.
export const FUNC = new Set(['かな', 'あ', 'ああ', 'によると', 'にかけて', 'そうです', 'んです', 'さま', 'は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'へ', 'や', 'から', 'まで', 'より', 'か', 'ね', 'よ', 'な', 'けど', 'ので', 'のに', 'って', 'し', 'です', 'でした', 'だ', 'だった', 'でしょう', 'ではありません', 'じゃありません', 'じゃない', 'さん', 'くん', 'ちゃん', 'ごろ', 'ぐらい', 'くらい', 'だけ', 'しか', 'など', 'ずつ']);

/* ── A kana nézet tagolása (döntés: 2026-12-13) ───────────────────────────
   Csak megjelenítés, az adat nem változik.
   1. Mondatrész: minden tartalmi szóegység új tagot kezd; a FUNC elemei az előttük álló taghoz tapadnak.
      Írásjel és idézőjel után és előtt nincs szóköz (az írásjel maga is határ).
   2. Egyértelműsítés: a splitAt indexein a partikula mégis külön áll (はは は, ほん や). A listát a build
      számolja ki a szókincsből (reading_index.js, ks), az olvasó csak alkalmazza.                    */
export function kanaText(units, splitAt = new Set()) {
  let out = '';
  units.forEach((u, i) => {
    const k = kanaView(surf(u)), l = lemmaOf(u);
    const content = !PUNCT.test(k) && !FUNC.has(l);
    if ((content || splitAt.has(i)) && out && !NO_SPACE_AFTER.test(out)) out += ' ';
    out += k;
  });
  return out;
}

// Terjedelem a szavak száma szerint (a könyvtár és a build közös szabálya)
export const lengthLabel = n => (n <= 120 ? 'Rövid' : n <= 300 ? 'Közepes' : 'Hosszú');

// A kandzsi nézet: a szóegységek szóköz nélkül
export const kanjiText = units => units.map(u => kanjiView(surf(u))).join('');
