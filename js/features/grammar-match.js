// LexiLearn – features/grammar-match.js (V13.141)
// A nyelvtani gyakorlás alapja: egy szerkezet mintáját (pl. '～最中[さいちゅう]に', '～て しまいます',
// '～込[こ]む') megkeresi a saját példamondatában, hogy ott kihagyható (kiegészítés) vagy kiemelhető
// (jelentés) legyen. A minta alakjaiból keresőalakok lesznek: a ／ és a ・ mentén szétszedve, a ～, a szóköz,
// a magyar szavak és a zárójel nélkül (a zárójeles rész nélkül is), a több részes minta (～さえ～ば)
// részenként is, és ragozott tövekkel (ます → ました, 込む → 込んだ, 上がる → 上がった, だ / です / か nélkül).
// A keresés a szóközöket nem nézi, és a kandzsis alakon és a furigana kanáján is fut (恐[おそ]れ = おそれ).
// V13.147: a több részes minta (～を ～ます, ～から ～まで) részei sorrendben, köztük szabad hellyel is
// megtalálhatók („sorozat”); a találatnak ilyenkor több szakasza van, a jellemzők (nem ます / です) a kulcsok.
// V13.148: a … is részhatár (～は…が): a sorozat elválasztója is ez, a mintában maradva üres részt adna.
// Egy több részes minta általános végződése (ます) magában már nem találat: az a mondat mást emelne ki.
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
const isGeneric = p => GENERIC.has(p) || GENERIC.has(p.replace(/か$/, '')); // ですか is

// u-sor → i-sor (ます-tő) és a て-alak töve
const MASU = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
const TE = { う: 'っ', つ: 'っ', る: 'っ', む: 'ん', ぶ: 'ん', ぬ: 'ん', く: 'い', ぐ: 'い', す: 'し' };
const I_TO_TE = { い: 'っ', ち: 'っ', り: 'っ', み: 'ん', び: 'ん', に: 'ん', き: 'い', ぎ: 'い', し: 'し' };

const keep = f => f.length >= 2 || KANJI.test(f);

// Sorozat: a részek elválasztója a keresőalakban; két rész között legfeljebb ennyi jel lehet
const SEQ = '…';
const MAX_GAP = 16;
// Az egyjegyű partikula a sorozatban csak szó végén számít (utána szóköz vagy 、): így a mondatvégi
// ～ますか か-ja nem lesz egy beágyazott kérdés („～か ～か”) második tagja
const PARTICLES = new Set(['を', 'で', 'に', 'へ', 'と', 'が', 'は', 'も', 'か', 'や', 'の', 'し', 'ば']);
// Az általános végződések ragozott alakjai a sorozatban (a hosszabb elöl)
const GENERIC_ALT = {
  ます: ['ませんでした', 'ましょう', 'ました', 'ません', 'ます'],
  ません: ['ませんでした', 'ません'],
  ました: ['ました'],
  です: ['でした', 'です'],
  でした: ['でした'],
  ください: ['ください'],
  ある: ['あります', 'ありました', 'ある', 'あった'],
  いる: ['います', 'いました', 'いる', 'いた'],
  する: ['します', 'しました', 'する', 'した']
};

function variants(f) {
  const out = [f];
  if (f.includes('だから')) out.push(f.replace('だから', 'ですから'));
  if (/(だ|です|か)$/.test(f) && f.length > 2) {
    const cut = f.replace(/(だ|です|か)$/, '');
    if (!GENERIC.has(cut)) out.push(cut); // ですか → です nem: az egy válaszmondat です-jét emelné ki
  }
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
        const parts = o.split(/[～…]/).map(s => s.replace(/[\s()]+/g, '')).filter(s => JA.test(s));
        add(parts.join(''), 1000);
        if (parts.length > 1) {
          // a részek sorrendben, köztük szabad hellyel; egy egyjegyű partikula csak így számít
          // (vagy ha ugyanaz ismétlődik: ～も ～も, ～か ～か)
          if (parts.some(keep) || parts.every(p => p === parts[0])) {
            const seq = parts.join(SEQ);
            if (!(scores.get(seq) >= 800 + seq.length)) scores.set(seq, 800 + seq.length);
          }
          parts.forEach(p => { if (!GENERIC.has(p)) add(p, 500); });
        }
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

// Szóköz nélküli szöveg, karakterenként a jel sorszámával (kandzsis vagy kanás olvasat szerint);
// bnd: a karakter után szóhatár van (szóköz vagy 、 következik)
function compact(tokens, useReading) {
  let text = '';
  const map = [];
  tokens.forEach((t, ti) => {
    const str = useReading && t.reading ? t.reading : t.base;
    for (const ch of str) { if (/\s/.test(ch)) continue; text += ch; map.push(ti); }
  });
  const bnd = map.map((ti, i) => map[i + 1] !== ti && /^[\s、，]/.test(tokens[ti + 1]?.base || ''));
  return { text, map, bnd };
}

// Egy sorozatrész lehetséges alakjai: az általános végződés ragozva, a többi a saját ragozott töveivel
function partAlts(part) {
  if (GENERIC_ALT[part]) return GENERIC_ALT[part];
  return [...new Set(variants(part).filter(v => v && (v === part || keep(v))))].sort((a, b) => b.length - a.length);
}

// A sorozat részei sorrendben: az utolsó rész minden előfordulásától visszafelé a legközelebbi előző rész
// (így a partikula a hozzá tartozó szóé: でんしゃで … いきます → a második で). [[kezdet, hossz], …] vagy null
function findSequence(view, parts) {
  const { text, bnd } = view;
  const n = parts.length;
  const alts = parts.map(partAlts);
  const ok = (k, i, a) => !(parts[k].length === 1 && PARTICLES.has(parts[k])) || bnd[i + a.length - 1];
  const ends = [];
  for (const a of alts[n - 1]) for (let i = text.indexOf(a); i >= 0; i = text.indexOf(a, i + 1)) if (ok(n - 1, i, a)) ends.push([i, a.length]);
  ends.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
  for (const last of ends) {
    const res = [last];
    let cur = last[0];
    for (let k = n - 2; k >= 0 && res.length; k--) {
      let best = null;
      for (const a of alts[k]) {
        let i = cur - a.length >= 0 ? text.lastIndexOf(a, cur - a.length) : -1;
        while (i >= 0 && !ok(k, i, a)) i = i > 0 ? text.lastIndexOf(a, i - 1) : -1;
        if (i < 0 || cur - (i + a.length) > MAX_GAP) continue;
        if (!best || i + a.length > best[0] + best[1] || (i + a.length === best[0] + best[1] && a.length > best[1])) best = [i, a.length];
      }
      if (best) { res.unshift(best); cur = best[0]; } else res.length = 0;
    }
    if (res.length === n) return res;
  }
  return null;
}

const segText = (tokens, s) => tokens.slice(s.t0, s.t1 + 1).map(t => t.base).join('').trim();

// A minta helye a példában: { t0, t1 } (az első és az utolsó szakasz jelei, mindkét vég benne), segs
// (a szakaszok; key: a kihagyandó, jellemző rész), text (a kulcsszakaszok szövege), form (a talált alak)
function findPattern(ja, forms) {
  const tokens = tokenize(ja);
  const views = [compact(tokens, false), compact(tokens, true)];
  for (const f of forms) {
    for (const v of views) {
      let segs;
      if (f.includes(SEQ)) {
        const parts = f.split(SEQ);
        const found = findSequence(v, parts);
        if (!found) continue;
        const allGeneric = parts.every(isGeneric);
        segs = found.map(([i, len], k) => ({ t0: v.map[i], t1: v.map[i + len - 1], key: allGeneric || !isGeneric(parts[k]) }));
        // ugyanarra a jelre eső szakaszok (egy furigana alatt) egybeolvadnak
        segs = segs.reduce((acc, s) => {
          const prev = acc[acc.length - 1];
          if (prev && s.t0 <= prev.t1) { prev.t1 = Math.max(prev.t1, s.t1); prev.key = prev.key || s.key; } else acc.push({ ...s });
          return acc;
        }, []);
      } else {
        const i = v.text.indexOf(f);
        if (i < 0) continue;
        segs = [{ t0: v.map[i], t1: v.map[i + f.length - 1], key: true }];
      }
      segs.forEach(s => { s.text = segText(tokens, s); });
      const text = segs.filter(s => s.key).map(s => s.text).join(' ');
      return { t0: segs[0].t0, t1: segs[segs.length - 1].t1, segs, text, form: f };
    }
  }
  return null;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tokenHtml = t => (t.reading ? `<ruby>${esc(t.base)}<rt>${esc(t.reading)}</rt></ruby>` : esc(t.base));

// A példamondat HTML-je a mintával: 'blank' (a kulcsszakaszok helyén üres hely, a többi szakasz látszik),
// 'mark' (minden szakasz kiemelve) vagy 'reveal' (a helyes rész kiemelve)
function sentenceHtml(ja, hit, mode = 'mark') {
  const tokens = tokenize(ja);
  if (!hit) return tokens.map(tokenHtml).join('');
  const segs = hit.segs || [{ t0: hit.t0, t1: hit.t1, text: hit.text, key: true }];
  let out = '';
  let ti = 0;
  for (const sg of segs) {
    out += tokens.slice(ti, sg.t0).map(tokenHtml).join('');
    const inner = tokens.slice(sg.t0, sg.t1 + 1).map(tokenHtml).join('').trim();
    if (mode === 'blank') {
      out += sg.key
        ? `<span class="gq-blank" aria-label="kihagyott rész">${' '.repeat(Math.max(4, Math.min(10, sg.text.length * 2)))}</span>`
        : inner;
    } else out += `<mark class="gq-mark${mode === 'reveal' ? ' is-reveal' : ''}">${inner}</mark>`;
    ti = sg.t1 + 1;
  }
  return out + tokens.slice(ti).map(tokenHtml).join('');
}

// A felolvasáshoz: a furigana olvasata, ruby nélkül
const readingText = ja => String(ja).replace(RUBY, '$2');

export { findPattern, patternForms, readingText, sentenceHtml, tokenize };
