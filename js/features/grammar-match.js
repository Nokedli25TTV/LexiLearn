// LexiLearn – features/grammar-match.js (V13.141)
// A nyelvtani gyakorlás alapja: egy szerkezet mintáját (pl. '～最中[さいちゅう]に', '～て しまいます',
// '～込[こ]む') megkeresi a saját példamondatában, hogy ott kihagyható (kiegészítés) vagy kiemelhető
// (jelentés) legyen. A minta alakjaiból keresőalakok lesznek: a ／ és a ・ mentén szétszedve, a ～, a szóköz,
// a magyar szavak és a zárójel nélkül (a zárójeles rész nélkül is), a több részes minta (～さえ～ば)
// részenként is, és ragozott tövekkel (ます → ました, 込む → 込んだ, 上がる → 上がった, だ / です / か nélkül).
// A keresés a szóközöket nem nézi, és a kandzsis alakon és a furigana kanáján is fut (恐[おそ]れ = おそれ).
// Tiszta modul (DOM nélkül), a tests/unit/grammar-match.test.js méri.

const RUBY = /([㐀-鿿々〆ヶ]+)\[([ぁ-ゖー]+)\]/g;
const JA = /[぀-ヿ㐀-鿿々]/;
const KANJI = /[㐀-鿿々〆ヶ]/;

// Egyedi kivételek: ahol a minta és a példa alakja nem vezethető le szabállyal
const OVERRIDES = {
  '～たものだ': ['だものだ', 'たものだ', 'ものだ'],
  '～させて ください': ['せてください', 'させてください'],
  '～げ': ['しげな', 'しげに', 'げな', 'げに']
};
// Általános végződések: csak akkor kihagyandók, ha a mintában nincs jellemzőbb rész
const GENERIC = new Set(['ます', 'ません', 'です', 'でした', 'ました', 'ください', 'ある', 'いる', 'する']);

// u-sor → i-sor (ます-tő) és a て-alak töve
const MASU = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
const TE = { う: 'っ', つ: 'っ', る: 'っ', む: 'ん', ぶ: 'ん', ぬ: 'ん', く: 'い', ぐ: 'い', す: 'し' };
const I_TO_TE = { い: 'っ', ち: 'っ', り: 'っ', み: 'ん', び: 'ん', に: 'ん', き: 'い', ぎ: 'い', し: 'し' };

const keep = f => f.length >= 2 || KANJI.test(f);

function variants(f) {
  const out = [f];
  if (f.includes('だから')) out.push(f.replace('だから', 'ですから'));
  if (/(だ|です|か)$/.test(f) && f.length > 2) out.push(f.replace(/(だ|です|か)$/, ''));
  if (f.endsWith('する') && f.length > 2) { out.push(`${f.slice(0, -2)}し`); return out; } // する → し (した, します)
  if (f.endsWith('ます') && f.length > 2) {
    const stem = f.slice(0, -2);
    out.push(stem);
    const last = stem.slice(-1);
    if (I_TO_TE[last]) out.push(stem.slice(0, -1) + I_TO_TE[last]);
  } else {
    const last = f.slice(-1);
    if (MASU[last] && f.length >= 2) {
      const base = f.slice(0, -1);
      out.push(base + MASU[last]);
      out.push(base + TE[last]);
      if (last === 'る') out.push(base); // る-ige töve (なれる → なれ)
    }
  }
  return out;
}

// A minta keresőalakjai, a legjobb elöl: az egész minta, aztán a jellemző részek, végül az általános végződések;
// egy szinten belül a hosszabb. A helyőrzős mintáknál (A は B です) csak a legalább háromjegyű szavak számítanak.
function patternForms(pattern) {
  if (OVERRIDES[pattern]) return OVERRIDES[pattern];
  const scores = new Map();
  const add = (f, tier) => variants(f).forEach(v => {
    if (!v || !keep(v)) return;
    const sc = tier + v.length;
    if (!(scores.get(v) >= sc)) scores.set(v, sc);
  });
  const slots = /(^|[\s(])[A-D](?=[\s)]|$)/.test(pattern);
  for (const alt of String(pattern).split(/[／・]/)) {
    for (const reading of [alt.replace(RUBY, '$1'), alt.replace(RUBY, '$2')]) {
      const clean = reading.replace(/[A-Za-zÀ-ž0-9.,+\-?]+/g, ' ').replace(/[、。]/g, ' ');
      for (const o of [clean.replace(/\(([^)]*)\)/g, '$1'), clean.replace(/\([^)]*\)/g, '')]) {
        if (slots) {
          o.split(/[\s～()]+/).filter(w => JA.test(w) && (w.length >= 3 || KANJI.test(w))).forEach(w => add(w, GENERIC.has(w) ? 0 : 500));
          continue;
        }
        const parts = o.split('～').map(s => s.replace(/[\s()]+/g, '')).filter(s => JA.test(s));
        add(parts.join(''), 1000);
        if (parts.length > 1) parts.forEach(p => add(p, GENERIC.has(p) ? 0 : 500));
      }
    }
  }
  return [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f);
}

// A példa jelei: ruby (alap + olvasat) vagy egy-egy karakter
function tokenize(ja) {
  const tokens = [];
  let i = 0;
  const s = String(ja);
  RUBY.lastIndex = 0;
  for (const m of s.matchAll(RUBY)) {
    for (const ch of s.slice(i, m.index)) tokens.push({ base: ch, reading: null });
    tokens.push({ base: m[1], reading: m[2] });
    i = m.index + m[0].length;
  }
  for (const ch of s.slice(i)) tokens.push({ base: ch, reading: null });
  return tokens;
}

// Szóköz nélküli szöveg, karakterenként a jel sorszámával (kandzsis vagy kanás olvasat szerint)
function compact(tokens, useReading) {
  let text = '';
  const map = [];
  tokens.forEach((t, ti) => {
    const str = useReading && t.reading ? t.reading : t.base;
    for (const ch of str) { if (/\s/.test(ch)) continue; text += ch; map.push(ti); }
  });
  return { text, map };
}

// A minta helye a példában: { t0, t1 } (a jelek tartománya, mindkét vég benne), text (a kihagyott rész)
function findPattern(ja, forms) {
  const tokens = tokenize(ja);
  const views = [compact(tokens, false), compact(tokens, true)];
  for (const f of forms) {
    for (const v of views) {
      const i = v.text.indexOf(f);
      if (i < 0) continue;
      const t0 = v.map[i];
      const t1 = v.map[i + f.length - 1];
      const text = tokens.slice(t0, t1 + 1).map(t => t.base).join('').trim();
      return { t0, t1, text, form: f };
    }
  }
  return null;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tokenHtml = t => (t.reading ? `<ruby>${esc(t.base)}<rt>${esc(t.reading)}</rt></ruby>` : esc(t.base));

// A példamondat HTML-je a mintával: 'blank' (üres hely), 'mark' (kiemelve) vagy 'reveal' (a helyes rész kiemelve)
function sentenceHtml(ja, hit, mode = 'mark') {
  const tokens = tokenize(ja);
  if (!hit) return tokens.map(tokenHtml).join('');
  const before = tokens.slice(0, hit.t0).map(tokenHtml).join('');
  const inner = tokens.slice(hit.t0, hit.t1 + 1).map(tokenHtml).join('').trim();
  const after = tokens.slice(hit.t1 + 1).map(tokenHtml).join('');
  const mid = mode === 'blank'
    ? `<span class="gq-blank" aria-label="kihagyott rész">${' '.repeat(Math.max(4, Math.min(10, hit.text.length * 2)))}</span>`
    : `<mark class="gq-mark${mode === 'reveal' ? ' is-reveal' : ''}">${inner}</mark>`;
  return before + mid + after;
}

// A felolvasáshoz: a furigana olvasata, ruby nélkül
const readingText = ja => String(ja).replace(RUBY, '$2');

export { findPattern, patternForms, readingText, sentenceHtml, tokenize };
