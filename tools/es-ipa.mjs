// LexiLearn – tools/es-ipa.mjs
// Spanyol szó kiejtése a helyesírásból (IPA), a spanyolországi minta szerint: c/z = θ, ll és y = ʝ. A spanyol írásból a kiejtés
// és a hangsúly szabályokkal megadható; ami kivétel (idegen szó, México), azt a forrás ipa mezője írja le. Az átírás fonémákat ad,
// a szó belsejében lágyabb b, d, g hangot nem jelöli. A szótagokat pont, a hangsúlyos szótag elejét ˈ jelöli.
// Független ellenőrzése az eSpeak NG spanyolországi hangjával készült (docs/SPANYOL-ATNEZES-SZAVAK.md).

const STRONG = 'aeoáéó', WEAK = 'iuü', ACCENTED_WEAK = 'íú';
const VOWELS = STRONG + WEAK + ACCENTED_WEAK;
const isVowel = c => !!c && VOWELS.includes(c);
const PLAIN = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };
const plain = c => PLAIN[c] || c;
const CLUSTERS = new Set(['pɾ', 'bɾ', 'tɾ', 'dɾ', 'kɾ', 'ɡɾ', 'fɾ', 'pl', 'bl', 'kl', 'ɡl', 'fl']);
// Névelő, elöljáró, visszaható névmás: a kifejezésben nem kap hangsúlyt
const UNSTRESSED = new Set(['de', 'por', 'se', 'la', 'el', 'y', 'un', 'una', 'en', 'con', 'a']);

// Betűk → hangok: { s: hang, v: magánhangzó-e, l: a betű }
function sounds(word) {
  const out = [];
  const w = word.toLowerCase().normalize('NFC');
  for (let i = 0; i < w.length; i++) {
    const c = w[i], n = w[i + 1], prev = w[i - 1];
    const push = s => out.push({ s, v: false, l: c });
    if (isVowel(c)) { out.push({ s: plain(c), v: true, l: c }); continue; }
    const front = n && 'eéií'.includes(n);
    if (c === 'c' && n === 'h') { push('tʃ'); i++; }
    else if (c === 'l' && n === 'l') { push('ʝ'); i++; }
    else if (c === 'r' && n === 'r') { push('r'); i++; }
    else if (c === 'q') { push('k'); if (n === 'u') i++; }
    else if (c === 'g' && n === 'u' && w[i + 2] && 'eéií'.includes(w[i + 2])) { push('ɡ'); i++; }
    else if (c === 'c') push(front ? 'θ' : 'k');
    else if (c === 'g') push(front ? 'x' : 'ɡ');
    else if (c === 'z') push('θ');
    else if (c === 'j') push('x');
    else if (c === 'ñ') push('ɲ');
    else if (c === 'v' || c === 'b') push('b');
    else if (c === 'h') continue;
    else if (c === 'r') push(!prev || 'nls'.includes(prev) ? 'r' : 'ɾ');
    else if (c === 'y') { if (isVowel(n)) push('ʝ'); else out.push({ s: 'i', v: true, l: 'i' }); }
    else if (c === 'x') { push('k'); push('s'); }
    else if (/[dfklmnpst]/.test(c)) push(c);
    else throw new Error(`Nincs szabály erre a betűre: „${c}” (${word})`);
  }
  return out;
}

// Szótagok: { onset, nucleus, coda }; két erős magánhangzó, vagy ékezetes í/ú és erős külön szótag
function syllables(word) {
  const s = sounds(word);
  const groups = [];
  for (let i = 0; i < s.length; i++) {
    if (!s[i].v) { groups.push({ c: s[i] }); continue; }
    const last = groups.at(-1);
    const a = last?.v?.at(-1);
    const hiatus = a && ((STRONG.includes(a.l) && STRONG.includes(s[i].l)) || ACCENTED_WEAK.includes(a.l) || ACCENTED_WEAK.includes(s[i].l) || a.l === s[i].l);
    if (a && !hiatus) last.v.push(s[i]); else groups.push({ v: [s[i]] });
  }
  const out = [];
  let pending = [];
  groups.forEach(g => {
    if (g.c) { pending.push(g.c.s); return; }
    let onset = pending;
    if (out.length && pending.length) {
      const keep = pending.length > 1 && CLUSTERS.has(pending.slice(-2).join('')) ? 2 : 1;
      out.at(-1).coda = pending.slice(0, -keep);
      onset = pending.slice(-keep);
    }
    out.push({ onset, nucleus: g.v, coda: [] });
    pending = [];
  });
  if (out.length) out.at(-1).coda = pending;
  return out;
}

const nucleusText = v => v.map((x, i) => {
  // Emelkedő kettőshangzóban az i / u félhangzó (ie = je, ua = wa)
  if (i < v.length - 1 && 'iuü'.includes(x.l)) return x.s === 'i' ? 'j' : 'w';
  return x.s;
}).join('');

function stressIndex(word, syl) {
  const marked = syl.findIndex(s => s.nucleus.some(x => 'áéíóú'.includes(x.l)));
  if (marked >= 0) return marked;
  if (syl.length === 1) return 0;
  return /[aeiouns]$/i.test(word) ? syl.length - 2 : syl.length - 1;
}

function wordIpa(word, inPhrase) {
  const syl = syllables(word);
  const stress = stressIndex(word, syl);
  const mark = syl.length > 1 || (inPhrase && !UNSTRESSED.has(word));
  return syl.map((s, i) => (mark && i === stress && !(inPhrase && UNSTRESSED.has(word)) ? 'ˈ' : i ? '.' : '') + s.onset.join('') + nucleusText(s.nucleus) + s.coda.join('')).join('');
}

/** Szó vagy kifejezés fonémikus átírása perjelek közt: „habitación” → /a.bi.taˈθjon/ */
export function spanishIpa(text) {
  const words = text.toLowerCase().normalize('NFC').replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/);
  return `/${words.map(w => wordIpa(w, words.length > 1)).join(' ')}/`;
}
