// LexiLearn – core/util.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)

// Érték biztonságos átadása inline onclick-nek (idézőjelek, aposztrófok is)
const jsArg = v => escHtml(JSON.stringify(v));
// V13.178: szöveg egyszeres idézőjelben az inline onclick-ben. Az escHtml ide önmagában kevés: a böngésző előbb a HTML-t
// bontja ki, utána olvassa kódként, így egy aposztróf (don't) lezárná a szöveget, és ami utána áll, kódként futna.
const jsStr = v => `'${escHtml(String(v).replace(/[\\']/g, '\\$&').replace(/[\n\r\u2028\u2029]/g, ' '))}'`;
function shuffle(arr) { const a=[...arr]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function escHtml(str) { return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function escRegex(str) { return String(str).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }

// Kártya hátoldalának forrás-sora: japán módban kandzsi írásmód (ha van) · kana · romaji
// (V13.7); más módban maga a szó
function japaneseBackLine(word, mode, writing = word.kanji) {
  if (mode !== 'japanese' || !word.romaji) return word.en;
  return [writing, word.en, word.romaji].filter(Boolean).join(' · ');
}

// V13.18: szöveges fájl letöltése (naptár-emlékeztető, Anki export)
function downloadText(filename, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// V13.26: határozott névelő egy szám (sorszám) elé: "az 1." (első), "az 5." (ötödik), "a 2." (második)
function az(n) {
  const d = String(Math.abs(Math.trunc(Number(n) || 0)));
  return d === '1' || d[0] === '5' || (d[0] === '1' && (d.length === 4 || d.length === 7)) ? 'az' : 'a';
}

// V13.144: a válaszgomb osztálya és nyelve. A japán (kana, kandzsi) lehetőség lang="ja"-t kap (helyes betűkép,
// nagyobb betű), az egyetlen írásjegyből álló még nagyobbat (kandzsi, radikál).
const JA_TEXT = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/;
// lang: a latin betűs lehetőség nyelve, ha jelölni kell (a spanyol szó)
function optionAttrs(text, lang = '') {
  const s = String(text ?? '');
  if (!JA_TEXT.test(s)) return `class="opt-btn"${lang}`;
  return `class="opt-btn${[...s].length === 1 ? ' opt-char' : ''}" lang="ja"`;
}

export { az, downloadText, escHtml, escRegex, japaneseBackLine, jsArg, jsStr, optionAttrs, shuffle };
