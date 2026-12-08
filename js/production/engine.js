// LexiLearn – production/engine.js (V13.160)
// A Szabad fordítás tiszta motorja, a NihonCore Szabad fordítás moduljának (initProductionPage) 1:1 átvétele: a
// mondatok készlete (a Nyelvtani minták példamondatai és a Mondat-Mester mondatai), a NihonCore romaji-átírója
// (NihonCoreKana.fromRomaji), a beírt válasz és a mintamondat összevetése (normalizálás, partikulák szerinti
// szavakra bontás, szavankénti párosítás, elírásnál jelenkénti eltérés) és az ötfokú ítélet a pontjaival. Eltérés:
// a katakana szavanként is a hiraganának számít (prodAlignTokens, prodMatchScript).
// A nevek prod… előtaggal, mert a tesztkörnyezet minden modul exportját egy helyre gyűjti.
import { repairSpoken } from '../listening/engine.js';

export const PROD_LEVEL_ORDER = ['N5', 'N4', 'N3'];
export const PROD_SOURCES = ['grammar', 'sentences'];
// Az ítélet pontja (a NihonCore PROD_PTS táblája); a „Az én válaszom is helyes” a „közel jó” pontjáig egészít ki
export const PROD_PTS = { perfect: 16, close: 12, near: 8, far: 4, wrong: 0 };
export const PROD_VERDICT_ORDER = ['perfect', 'close', 'near', 'far', 'wrong'];
// Az ítéletek címe és mondata a NihonCore-ból (a LexiLearn írásmódjával: felkiáltójel és emoji nélkül)
export const PROD_VERDICTS = {
  perfect: { title: 'Tökéletes', sub: 'Pontos volt.' },
  close: { title: 'Majdnem', sub: 'Egy-két karakter csúszott. Nézd meg.' },
  near: { title: 'Közel jó', sub: 'A szerkezet jó, részletek elcsúsztak.' },
  far: { title: 'Még gyakorold', sub: 'A mondat szerkezete eltér a mintától.' },
  wrong: { title: 'Nézzük meg együtt', sub: 'Lent látod a mintamondatot. Ha a tiéd is jó, jelöld helyesnek.' }
};
export const prodIsCorrect = verdict => verdict === 'perfect' || verdict === 'close';

/* ── Írás ────────────────────────────────────────────────── */

const PUNCT_RE = /[、。・！？「」『』（）]/g;
export const prodKataToHira = s => String(s || '').replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
// Normalizálás: katakana → hiragana, szóköz és írásjel nélkül (a hosszújel marad)
export const prodNorm = s => prodKataToHira(String(s || '').trim()).replace(/\s+/g, '').replace(PUNCT_RE, '');
// A furigana jelölése nélkül (漢字[かな] → 漢字): a kandzsis írás, amivel a választ szintén be lehet írni
export const prodStripFurigana = s => String(s || '').replace(/\[[^\]]*\]/g, '');

// Csak kana és írásjel? (a Mondat-Mester szavainál: a partikula és a kanás szó marad, a többit a romajiból írjuk át)
export function prodIsPureKana(s) {
  if (!s) return false;
  for (const ch of String(s)) {
    const code = ch.charCodeAt(0);
    const hira = code >= 0x3040 && code <= 0x309f;
    const kata = code >= 0x30a0 && code <= 0x30ff;
    if (!hira && !kata && !'、。・！？「」（）'.includes(ch)) return false;
  }
  return true;
}

// Kana a beírtban? Ha legalább annyi a kana, mint a latin betű, a beírt kana marad; különben romajinak vesszük
export function prodIsKanaDominant(s) {
  let kana = 0;
  let latin = 0;
  for (const ch of String(s || '')) {
    const code = ch.charCodeAt(0);
    if ((code >= 0x3040 && code <= 0x309f) || (code >= 0x30a0 && code <= 0x30ff)) kana++;
    else if (code >= 0x61 && code <= 0x7a) latin++;
  }
  return kana > 0 && kana >= latin;
}

/* A NihonCore romaji-átírója (NihonCoreKana.fromRomaji): Hepburn, a gépelős (wāpuro) változatokkal és az idegen
   szavak szótagjaival (ti: てぃ, di: でぃ, fa: ふぁ …); a szóköz és az aposztróf szóhatár (kin'youbi). */
const ROMAJI = {
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
  pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ', mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  sya: 'しゃ', syu: 'しゅ', syo: 'しょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
  zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  si: 'し', tu: 'つ', hu: 'ふ', zi: 'じ',
  she: 'しぇ', che: 'ちぇ', je: 'じぇ',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ti: 'てぃ', di: 'でぃ',
  wi: 'うぃ', we: 'うぇ', va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', shi: 'し', su: 'す', se: 'せ', so: 'そ',
  za: 'ざ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', chi: 'ち', tsu: 'つ', te: 'て', to: 'と',
  da: 'だ', du: 'づ', de: 'で', do: 'ど',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', fu: 'ふ', he: 'へ', ho: 'ほ',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
  wa: 'わ', wo: 'を', n: 'ん',
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お'
};
export function prodFromRomaji(text) {
  const s = String(text || '').toLowerCase().replace(/[^a-z\s、。']/g, '');
  let out = '';
  let i = 0;
  while (i < s.length) {
    if (s[i] === ' ' || s[i] === "'") { i++; continue; } // szóhatár: kin'youbi → きんようび
    if (s[i] === 't' && s[i + 1] === 'c' && s[i + 2] === 'h') { out += 'っ'; i++; continue; } // sawatcha → さわっちゃ
    // kis っ: kettőzött mássalhangzó (kk, tt, pp, ss …)
    if (i + 1 < s.length && /[bcdfghjkmpqrstvwxyz]/.test(s[i]) && s[i] === s[i + 1]) { out += 'っ'; i++; continue; }
    if (i + 3 <= s.length && ROMAJI[s.slice(i, i + 3)]) { out += ROMAJI[s.slice(i, i + 3)]; i += 3; continue; }
    if (i + 2 <= s.length && ROMAJI[s.slice(i, i + 2)]) { out += ROMAJI[s.slice(i, i + 2)]; i += 2; continue; }
    if (ROMAJI[s[i]]) { out += ROMAJI[s[i]]; i++; continue; }
    i++; // minden más (írásjel, sortörés): kimarad
  }
  return out;
}

/* ── A mondatok készlete ─────────────────────────────────── */

// A Mondat-Mester mondatának kanája szavanként: a kanás szó és a partikula marad, a többi a saját olvasata (kana),
// ennek híján a romajiból
export const prodSentenceKana = s => (s.tokens || []).map(t => (prodIsPureKana(t.jp) ? t.jp : (t.kana || prodFromRomaji(t.romaji)))).join('');

// A kör kártyái a NihonCore sémájában: { id, kana, romaji, hu, jp, source, jlpt, pattern? } (a minta a nyelvtani
// példáknál: azonosító, címke, összefoglaló)
export function prodPool(patterns, sentences, opts) {
  const out = [];
  if (opts.sources?.grammar) {
    (patterns || []).forEach(p => {
      if (!opts.jlpt?.[p.jlpt]) return;
      (p.examples || []).forEach((ex, i) => {
        if (!ex.kana || !ex.hu) return;
        out.push({ id: `grm_${p.id}_${i}`, kana: ex.kana, romaji: ex.romaji || '', hu: ex.hu, jp: ex.jp || ex.kana, source: 'grammar', jlpt: p.jlpt, pattern: { id: p.id, label: p.label, summary: p.summary } });
      });
    });
  }
  if (opts.sources?.sentences) {
    (sentences || []).forEach(s => {
      if (!s.tokens) return;
      const level = s.level || 'N5';
      if (!opts.jlpt?.[level]) return;
      out.push({ id: `sm_${s.id}`, kana: prodSentenceKana(s), romaji: s.tokens.map(t => t.romaji).join(' '), hu: s.translation || '', jp: s.tokens.map(t => t.jp).join(''), source: 'sentences', jlpt: level, pattern: null });
    });
  }
  return out;
}

// A készlet mérete betöltés nélkül: forrásonként és szintenként (a minták jegyzékéből és a Mondat-Mester szintjeiből)
export function prodPoolCounts(patternIndex, sentenceLevels) {
  const grammar = {};
  (patternIndex || []).forEach(p => { grammar[p.jlpt] = (grammar[p.jlpt] || 0) + (p.n || 0); });
  return { grammar, sentences: { ...(sentenceLevels || {}) } };
}
export const prodCountFor = (counts, opts) => PROD_LEVEL_ORDER.filter(l => opts.jlpt?.[l])
  .reduce((s, l) => s + PROD_SOURCES.filter(src => opts.sources?.[src]).reduce((t, src) => t + (counts[src]?.[l] || 0), 0), 0);

// A kör: a készlet megkeverve; ha kevesebb a mondat, a maradék véletlenül ismétel (a NihonCore-ban is)
export function prodPickRound(pool, count, rnd = Math.random) {
  if (!pool?.length) return [];
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const out = [];
  for (let i = 0; i < count; i++) out.push(i < shuffled.length ? shuffled[i] : pool[Math.floor(rnd() * pool.length)]);
  return out;
}

/* ── Az összevetés ───────────────────────────────────────── */

// Szavakra bontás a partikulák után (a többjelű partikula előnyt kap); a mondat elején nem bont
const MULTI = ['まで', 'から', 'でも', 'など', 'より', 'こそ', 'のに', 'ても', 'なら', 'ながら'];
const SINGLE = ['は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'へ', 'や', 'か'];
export function prodTokenize(kana) {
  const tokens = [];
  const text = String(kana || '');
  let cur = '';
  let i = 0;
  while (i < text.length) {
    let matched = null;
    if (cur.length > 0) {
      matched = MULTI.find(p => text.slice(i, i + p.length) === p) || SINGLE.find(p => text.slice(i, i + p.length) === p) || null;
    }
    if (matched) {
      cur += matched;
      tokens.push(cur);
      cur = '';
      i += matched.length;
    } else {
      cur += text[i];
      i++;
    }
  }
  if (cur) tokens.push(cur);
  return tokens.filter(t => t.length > 0);
}

export function prodLevDist(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + c);
    }
  }
  return dp[m][n];
}

// Jelenkénti eltérés (LCS): eq egyező, del csak a beírtban, ins csak a helyesben
export function prodCharDiff(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  }
  const ops = [];
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { ops.unshift({ type: 'eq', char: a[i - 1] }); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) { ops.unshift({ type: 'del', char: a[i - 1] }); i--; }
    else { ops.unshift({ type: 'ins', char: b[j - 1] }); j--; }
  }
  while (i > 0) { ops.unshift({ type: 'del', char: a[i - 1] }); i--; }
  while (j > 0) { ops.unshift({ type: 'ins', char: b[j - 1] }); j--; }
  return ops;
}

// Szavankénti párosítás (mohón): a helyén (correct), máshol a mondatban (misplaced), elírás (typo: a legközelebbi
// még szabad szó, legfeljebb a hossza felének eltérésével), vagy nem illik (wrong); a párosítatlan helyes szavak hiányoznak.
// A katakana a hiraganának számít, mint az egész mondat összevetésénél (a NihonCore itt még írásonként hasonlított,
// így a romajiból kapott ぼてぃさん a ボティさん mellett elírás lett); a kijelzés az eredeti írást mutatja.
export function prodAlignTokens(userToks, targetToks) {
  const tokenDiff = [];
  const used = new Set();
  const tKeys = targetToks.map(prodKataToHira);
  for (let i = 0; i < userToks.length; i++) {
    const u = userToks[i];
    const uk = prodKataToHira(u);
    if (i < targetToks.length && uk === tKeys[i] && !used.has(i)) {
      tokenDiff.push({ user: u, state: 'correct', targetIdx: i });
      used.add(i);
      continue;
    }
    const otherIdx = tKeys.findIndex((t, k) => t === uk && !used.has(k));
    if (otherIdx !== -1) {
      tokenDiff.push({ user: u, state: 'misplaced', targetIdx: otherIdx });
      used.add(otherIdx);
      continue;
    }
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let k = 0; k < targetToks.length; k++) {
      if (used.has(k)) continue;
      const d = prodLevDist(uk, tKeys[k]);
      if (d < bestDist) { bestDist = d; bestIdx = k; }
    }
    if (bestIdx !== -1 && bestDist <= Math.max(1, Math.floor(targetToks[bestIdx].length / 2))) {
      tokenDiff.push({ user: u, state: 'typo', targetIdx: bestIdx, target: targetToks[bestIdx], charDiff: prodCharDiff(uk, tKeys[bestIdx]) });
      used.add(bestIdx);
      continue;
    }
    tokenDiff.push({ user: u, state: 'wrong' });
  }
  const missingTokens = targetToks.filter((_, k) => !used.has(k));
  return { tokenDiff, missingTokens, extraTokens: tokenDiff.filter(d => d.state === 'wrong').map(d => d.user) };
}

const stripPunct = s => String(s || '').replace(/[、。・！？「」『』（）\s]/g, '');

// A szavakra bontás előtt a beírás írása a mintához igazodik: ahol a minta katakanás jelét hiraganával írtad (romajiból
// mindig így jön), a minta jele kerül a helyére. Különben a テニス helyén a てにす a に-nél kettétörne, mintha partikula
// volna, és a szavak nem állnának párba (a NihonCore-ban ez is így volt).
export function prodMatchScript(user, target) {
  const ops = prodCharDiff(prodKataToHira(user), prodKataToHira(target));
  let i = 0;
  let j = 0;
  let out = '';
  for (const op of ops) {
    if (op.type === 'eq') { out += /[ァ-ヶー]/.test(target[j]) && !/[ァ-ヶ]/.test(user[i]) ? target[j] : user[i]; i++; j++; }
    else if (op.type === 'del') { out += user[i]; i++; }
    else j++;
  }
  return out;
}

// A beírt kana: kanás beírás marad; romajinál átírva, és ahol csak a kiejtés szerinti írás tér el (wa, o, e, a
// hosszújel helyén kettőzött magánhangzó), a helyes jel
export const prodUserKana = (raw, card) => {
  const r = String(raw || '').trim();
  return prodIsKanaDominant(r) ? r : repairSpoken(prodFromRomaji(r), stripPunct(prodKataToHira(card.kana)));
};

// Az ítélet: tökéletes (a kanával vagy a kandzsis írással egyezik), majdnem, közel jó, még gyakorold, rossz
export function prodDiagnose(card, rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return { verdict: 'wrong', empty: true };
  const userKana = prodUserKana(raw, card);
  const userNorm = prodNorm(userKana);
  const targetNormKana = prodNorm(card.kana);
  const jpStripped = card.jp ? prodStripFurigana(card.jp) : null;
  const targetNormJp = jpStripped ? prodNorm(jpStripped) : null;
  if (userNorm === targetNormKana || (targetNormJp && userNorm === targetNormJp)) {
    return { verdict: 'perfect', userKana, userNorm, targetNorm: targetNormKana, tokensCorrect: 1, tokensTotal: 1, charLevDist: 0 };
  }
  // az összevetés a közelebbi írással (kana vagy kandzsis)
  const charDistKana = prodLevDist(userNorm, targetNormKana);
  const charDistJp = targetNormJp ? prodLevDist(userNorm, targetNormJp) : Infinity;
  const useKana = charDistKana <= charDistJp;
  const targetForTokens = useKana ? card.kana : (jpStripped || card.kana);
  const targetNorm = useKana ? targetNormKana : targetNormJp;
  const charDist = useKana ? charDistKana : charDistJp;
  const targetPlain = stripPunct(targetForTokens);
  const userToks = prodTokenize(prodMatchScript(stripPunct(userKana), targetPlain));
  const targetToks = prodTokenize(targetPlain);
  const align = prodAlignTokens(userToks, targetToks);
  const tokensCorrect = align.tokenDiff.filter(d => d.state === 'correct').length;
  const tokensTotal = Math.max(userToks.length, targetToks.length);
  const tokenRate = tokensTotal > 0 ? tokensCorrect / tokensTotal : 0;
  const charRate = targetNorm.length > 0 ? charDist / targetNorm.length : 1;
  let verdict;
  if (tokenRate >= 0.8 && charRate <= 0.15) verdict = 'close';
  else if (tokenRate >= 0.6 && charRate <= 0.3) verdict = 'near';
  else if (tokenRate >= 0.4) verdict = 'far';
  else verdict = 'wrong';
  return {
    verdict, userKana, userNorm, targetNorm, tokensCorrect, tokensTotal, charLevDist: charDist, charRate, tokenRate,
    tokenDiff: align.tokenDiff, missingTokens: align.missingTokens, extraTokens: align.extraTokens
  };
}

// Nem tudom: rossz, üres, a mintamondat minden szava hiányzik
export const prodDontKnowDiag = card => ({
  verdict: 'wrong', empty: true, userKana: '', userNorm: '', targetNorm: prodNorm(card.kana), tokensCorrect: 0,
  tokensTotal: prodTokenize(card.kana).length, tokenDiff: [], missingTokens: prodTokenize(card.kana), extraTokens: []
});

// A „Az én válaszom is helyes”: a pont a „közel jó” pontjáig egészül ki
export const prodAcceptGain = points => Math.max(0, PROD_PTS.near - (points || 0));
