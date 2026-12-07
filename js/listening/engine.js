// LexiLearn – listening/engine.js (V13.158)
// A Hallás & Kiejtés motorja, a NihonCore Hallás & Kiejtés moduljából (tiszta függvények, DOM nélkül).
// Felismerés: négy lehetőség, a minimális pár másik tagja mindig köztük (ez a gyakorlás magja), aztán az azonos
// kategória, végül bármi; a hiba felismerése: ha a választott a pár másik tagja, és közös a hangcsapdájuk, a
// csapda (hosszú magánhangzó, kis っ, mora), különben hibás felismerés. Diktálás: a romaji (Hepburn, a gépelős
// változatokkal; a kettőzött mássalhangzó kis っ, a szóvégi n ん, a hosszújeles betű kettőzött magánhangzó)
// kanává alakul, és a helyes kanához mérődik; a partikulák kiejtés szerinti írása (wa, o, e) és a ず / づ nem hiba
// (repairSpoken). Eltérésnél a mora-összevetés (Levenshtein) adja a csapdát: kis っ > hosszú magánhangzó > mora; ha
// több az eltérés, mint az egyezés, a beírt egy másik szó (hibás felismerés). V13.158 (LexiLearn): kanával is
// beírható. A kör: a NihonCore-ban véletlen húzás, adaptív módban (legalább 10 válasz után) a gyenge hangcsapdák
// hanganyagai nagyobb súllyal (legfeljebb kb. háromszoros); itt egy körön belül nincs ismétlés.
import { AUDIO_CATEGORIES, AUDIO_ERRORS, AUDIO_LESSONS, AUDIO_TIERS } from './data.js';

export const LISTENING_MODES = { recognition: 'Felismerés', dictation: 'Diktálás', pro: 'Mondatok' };
export const AUDIO_TRAPS = { long_vowel: 'Hosszú magánhangzó', sokuon: 'Kis っ', mora: 'Mora' };
export const ADAPTIVE_MIN = 10;
export const SLOW_SPEED = 0.6;
export const PRO_SPEED = 1.0;
export const PRO_SLOW_SPEED = 0.75;
export const MIN_SPEED = 0.55;
export const MAX_PENALTY = 0.3;

const BY_ID = new Map(AUDIO_LESSONS.map(l => [l.id, l]));
const CAT_NAMES = Object.fromEntries(AUDIO_CATEGORIES.map(c => [c.id, c.name]));

export const lessonById = id => BY_ID.get(id) || null;
export const categoryName = id => CAT_NAMES[id] || id;
export const tierOf = id => AUDIO_TIERS.find(t => t.id === id) || AUDIO_TIERS[0];

/* ── A lejátszás tempója ─────────────────────────────────── */

// A Mondatok mód mindig természetes tempóban szól (a lassítás a mondat dallamát rontaná), lassan 0,75×; a
// többi a választott tempóval, lassan 0,6×. Adaptív módban a nehézség (penalty) a normál tempót lassítja.
export function playSpeed({ pro = false, slow = false, tier = 'beginner', penalty = 0 } = {}) {
  const speed = pro ? (slow ? PRO_SLOW_SPEED : PRO_SPEED) : slow ? SLOW_SPEED : tierOf(tier).speed;
  return !slow && penalty > 0 ? Math.max(MIN_SPEED, speed - penalty) : speed;
}
// Adaptív: helyes válasz után kicsit gyorsul, hibánál lassul (legfeljebb 0,3-del)
export const nextPenalty = (penalty, ok) => (ok ? Math.max(0, penalty - 0.05) : Math.min(MAX_PENALTY, penalty + 0.1));
// a NihonCore pontszáma: 10 (felismerés), 12 (diktálás, mondat); négy lejátszástól 2-vel kevesebb
export const pointsFor = (mode, replays) => (mode === 'recognition' ? 10 : 12) - (replays >= 4 ? 2 : 0);

/* ── A kör ───────────────────────────────────────────────── */

const shuffled = (a, rnd) => {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

// A hanganyag súlya a gyenge hangcsapdák szerint (csapdánként legfeljebb +2)
export function lessonWeight(lesson, trapErrors = {}) {
  let w = 1;
  (lesson.traps || []).forEach(t => { w += Math.min(trapErrors[t] || 0, 6) / 3; });
  return w;
}

// count elem a készletből, körön belül ismétlés nélkül (ha a készlet kisebb, elölről); weights: súlyozott húzás
export function pickQueue(pool, count, { weights = null, rnd = Math.random } = {}) {
  if (!pool.length || count < 1) return [];
  const out = [];
  while (out.length < count) {
    if (!weights) { out.push(...shuffled(pool, rnd).slice(0, count - out.length)); continue; }
    const left = pool.map((item, i) => ({ item, w: weights[i] }));
    while (left.length && out.length < count) {
      const total = left.reduce((s, x) => s + x.w, 0);
      let r = rnd() * total;
      let k = left.findIndex(x => (r -= x.w) <= 0);
      if (k < 0) k = left.length - 1;
      out.push(left.splice(k, 1)[0].item);
    }
  }
  return out;
}

// Négy lehetőség: a helyes, a minimális pár másik tagja (ha van), az azonos kategória, végül bármi
export function choiceOptions(lesson, { rnd = Math.random, pool = AUDIO_LESSONS } = {}) {
  const seen = new Set([lesson.id]);
  const picks = [];
  const partner = lesson.pairWith ? pool.find(l => l.id === lesson.pairWith) : null;
  if (partner) { picks.push(partner); seen.add(partner.id); }
  const take = list => {
    const rest = list.filter(l => !seen.has(l.id));
    while (picks.length < 3 && rest.length) {
      const l = rest.splice(Math.floor(rnd() * rest.length), 1)[0];
      picks.push(l); seen.add(l.id);
    }
  };
  take(pool.filter(l => l.category === lesson.category));
  take(pool);
  return shuffled([{ lesson, correct: true }, ...picks.slice(0, 3).map(l => ({ lesson: l, correct: false }))], rnd);
}

// A választás felismerése: a pár másik tagja közös csapdával → a csapda, különben hibás felismerés
export function diagnoseChoice(lesson, chosen) {
  if (!chosen) return { match: false, code: 'wrong_choice', chosen: null };
  if (chosen.id === lesson.id) return { match: true, code: null, chosen };
  let code = 'wrong_choice';
  if (lesson.pairWith === chosen.id) {
    const shared = (lesson.traps || []).find(t => (chosen.traps || []).includes(t));
    if (shared) code = shared;
  }
  return { match: false, code, chosen };
}

/* ── Romaji → kana ───────────────────────────────────────── */

const ROMAJI_KANA = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', shi: 'し', si: 'し', su: 'す', se: 'せ', so: 'そ',
  za: 'ざ', ji: 'じ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', chi: 'ち', ti: 'ち', tsu: 'つ', tu: 'つ', te: 'て', to: 'と',
  da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', fu: 'ふ', hu: 'ふ', he: 'へ', ho: 'ほ',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
  wa: 'わ', wo: 'を', n: 'ん',
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
  gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ',
  // a gépelős tya, zya (a NihonCore másik romaji-átírójában megvannak)
  tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
  nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
  pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ'
};
const VOWEL_ROWS = {
  'あ': 'あかさたなはまやらわがざだばぱゃ',
  'い': 'いきしちにひみりぎじぢびぴ',
  'う': 'うくすつぬふむゆるぐずづぶぷゅ',
  'え': 'えけせてねへめれげぜでべぺ',
  'お': 'おこそとのほもよろをごぞどぼぽょ'
};
const VOWEL_OF = {};
Object.entries(VOWEL_ROWS).forEach(([v, row]) => { for (const ch of row) VOWEL_OF[ch] = v; });
const isVowel = c => c === 'a' || c === 'i' || c === 'u' || c === 'e' || c === 'o';

function romajiWordToKana(s) {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    // kis っ: kettőzött mássalhangzó (és a tch)
    if (c !== 'n' && !isVowel(c) && s[i + 1] === c) { out += 'っ'; i++; continue; }
    if (c === 't' && s[i + 1] === 'c' && s[i + 2] === 'h') { out += 'っ'; i++; continue; }
    // ん: az n nem magánhangzó és nem y előtt (az aposztróf szóhatár: kin'youbi)
    if (c === 'n') {
      const nx = s[i + 1];
      if (nx === undefined || (!isVowel(nx) && nx !== 'y')) {
        out += 'ん';
        i += nx === "'" ? 2 : 1;
        continue;
      }
    }
    let matched = false;
    for (let len = 3; len >= 1; len--) {
      const chunk = s.substring(i, i + len);
      if (ROMAJI_KANA[chunk]) { out += ROMAJI_KANA[chunk]; i += chunk.length; matched = true; break; }
    }
    if (!matched) { out += c; i++; }
  }
  return out;
}

// Romaji → hiragana; szavanként (a szóvégi n mindig ん: hon ya → ほんや), a hosszújeles betű kettőzött magánhangzó
export function romajiToKana(input) {
  const s = String(input || '').toLowerCase().normalize('NFKC')
    .replace(/[āâ]/g, 'aa').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'uu')
    .replace(/[ēê]/g, 'ee').replace(/[ōô]/g, 'oo');
  return s.replace(/[^a-z'\s]/g, '').split(/\s+/).map(romajiWordToKana).join('');
}

// Kana egységes alakra: katakana → hiragana, a ー az előző magánhangzója, szóköz nélkül
export function normalizeKana(str) {
  const s = String(str || '').normalize('NFKC').replace(/\s+/g, '')
    .replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  let out = '';
  for (const ch of s) out += ch === 'ー' && out ? (VOWEL_OF[out[out.length - 1]] || '') : ch;
  return out;
}

const PUNCT = /[、。？！?!「」・,.]/g;
const HAS_KANA = /[ぁ-ゖァ-ヶー]/;
// A beírt válasz kanája: romaji vagy (V13.158) kana
export const answerKana = raw => (HAS_KANA.test(raw || '') ? normalizeKana(raw).replace(PUNCT, '').replace(/[^ぁ-ゖ]/g, '') : romajiToKana(raw));

/* ── A kiejtés szerinti írás igazítása (a NihonCore repairSpoken-je) ── */

// helyes írás → amit a romajiból kapunk (csak ebben az irányban fogadjuk el)
const SPOKEN = { 'は': 'わ', 'を': 'お', 'へ': 'え', 'づ': 'ず', 'ぢ': 'じ' };
const ROWS = {
  'あ': 'あかがさざただなはばぱまやらわゃぁ',
  'い': 'いきぎしじちぢにひびぴみりぃ',
  'う': 'うくぐすずつづぬふぶぷむゆるゅぅ',
  'え': 'えけげせぜてでねへべぺめれぇ',
  'お': 'おこごそぞとどのほぼぽもよろをょぉ'
};
const NA = { 'あ': 'な', 'い': 'に', 'う': 'ぬ', 'え': 'ね', 'お': 'の' };
const YA = { 'や': 'ゃ', 'ゆ': 'ゅ', 'よ': 'ょ' };
function rowVowel(ch) {
  for (const v in ROWS) { if (ROWS[v].indexOf(ch) >= 0) return v; }
  return '';
}
function tolerated(u, t, prev) {
  if (SPOKEN[t] === u) return true;
  if (t === 'ー' && prev) {
    const v = rowVowel(prev);
    return !!v && (u === v || (v === 'お' && u === 'う') || (v === 'え' && u === 'い'));
  }
  return false;
}

// A beírt kanát a helyeshez igazítja ott, ahol csak a kiejtés szerinti írás tér el (a は helyén わ jó, fordítva
// nem; ん + magánhangzó helyén な-sori jel, ん + や helyén にゃ); minden más eltérés megmarad
export function repairSpoken(user, target) {
  user = String(user || '');
  target = String(target || '');
  if (!user || !target || user === target) return user;
  const n = user.length;
  const m = target.length;
  const one = (x, y) => user[x - 1] === target[y - 1] || tolerated(user[x - 1], target[y - 1], target[y - 2]);
  const nasal1 = (x, y) => y >= 2 && target[y - 2] === 'ん' && NA[target[y - 1]] === user[x - 1];
  const nasal2 = (x, y) => x >= 2 && y >= 2 && target[y - 2] === 'ん' && user[x - 2] === 'に' && YA[target[y - 1]] === user[x - 1];
  const dp = [];
  for (let x = 0; x <= n; x++) { dp.push(new Array(m + 1).fill(0)); dp[x][0] = x; }
  for (let y = 0; y <= m; y++) dp[0][y] = y;
  for (let x = 1; x <= n; x++) {
    for (let y = 1; y <= m; y++) {
      let best = one(x, y) ? dp[x - 1][y - 1] : 1 + Math.min(dp[x - 1][y - 1], dp[x - 1][y], dp[x][y - 1]);
      if (nasal1(x, y)) best = Math.min(best, dp[x - 1][y - 2]);
      if (nasal2(x, y)) best = Math.min(best, dp[x - 2][y - 2]);
      dp[x][y] = best;
    }
  }
  let out = '';
  let x = n;
  let y = m;
  while (x > 0) {
    if (y > 0 && nasal2(x, y) && dp[x][y] === dp[x - 2][y - 2]) { out = target[y - 2] + target[y - 1] + out; x -= 2; y -= 2; }
    else if (y > 0 && nasal1(x, y) && dp[x][y] === dp[x - 1][y - 2]) { out = target[y - 2] + target[y - 1] + out; x--; y -= 2; }
    else if (y > 0 && one(x, y) && dp[x][y] === dp[x - 1][y - 1]) { out = target[y - 1] + out; x--; y--; }
    else if (y > 0 && dp[x][y] === dp[x - 1][y - 1] + 1) { out = user[x - 1] + out; x--; y--; }
    else if (dp[x][y] === dp[x - 1][y] + 1) { out = user[x - 1] + out; x--; }
    else y--;
  }
  return out;
}

/* ── Mora-összevetés ─────────────────────────────────────── */

// Kana → morák: a kis ゃ ゅ ょ az előzőhöz tapad, a kis っ önálló mora
export function toMorae(kana) {
  const morae = [];
  for (let k = 0; k < kana.length; k++) {
    const nx = kana[k + 1];
    if (nx && 'ゃゅょ'.includes(nx)) { morae.push(kana[k] + nx); k++; }
    else morae.push(kana[k]);
  }
  return morae;
}

// Mora-szintű igazítás. type: eq egyezés, sub csere, ins a beírtban több, del a beírtból hiányzik
export function moraDiff(a, b) {
  const n = a.length;
  const m = b.length;
  const dp = [];
  for (let x = 0; x <= n; x++) { dp.push(new Array(m + 1).fill(0)); dp[x][0] = x; }
  for (let y = 0; y <= m; y++) dp[0][y] = y;
  for (let x = 1; x <= n; x++) {
    for (let y = 1; y <= m; y++) {
      dp[x][y] = a[x - 1] === b[y - 1] ? dp[x - 1][y - 1] : 1 + Math.min(dp[x - 1][y - 1], dp[x - 1][y], dp[x][y - 1]);
    }
  }
  const ops = [];
  let x = n;
  let y = m;
  while (x > 0 || y > 0) {
    if (x > 0 && y > 0 && a[x - 1] === b[y - 1]) { ops.push({ type: 'eq', user: a[x - 1], ans: b[y - 1] }); x--; y--; }
    else if (x > 0 && y > 0 && dp[x][y] === dp[x - 1][y - 1] + 1) { ops.push({ type: 'sub', user: a[x - 1], ans: b[y - 1] }); x--; y--; }
    else if (x > 0 && dp[x][y] === dp[x - 1][y] + 1) { ops.push({ type: 'ins', user: a[x - 1], ans: null }); x--; }
    else { ops.push({ type: 'del', user: null, ans: b[y - 1] }); y--; }
  }
  return ops.reverse();
}

// Az eltérések csapdája: kis っ > hosszú magánhangzó > mora; ha több az eltérés, mint az egyezés (és legalább
// kettő), a beírt egy másik szó: hibás felismerés (két idegen szó igazítása félrevezető csapdát adna)
export function classifyMoraOps(ops) {
  let sokuon = false;
  let longVowel = false;
  let mora = false;
  let eq = 0;
  let diff = 0;
  ops.forEach(op => {
    if (op.type === 'eq') { eq++; return; }
    diff++;
    if (op.type === 'sub') {
      if (op.user === 'っ' || op.ans === 'っ') sokuon = true;
      else mora = true;
      return;
    }
    const tok = op.ans || op.user;
    if (tok === 'っ') sokuon = true;
    else if (tok.length === 1 && 'あいうえお'.includes(tok)) longVowel = true;
    else mora = true;
  });
  if (diff >= 2 && diff > eq) return 'wrong_choice';
  if (sokuon) return 'sokuon';
  if (longVowel) return 'long_vowel';
  if (mora) return 'mora';
  return 'wrong_choice';
}

// A diktálás kiértékelése: a beírt (romaji vagy kana) a helyes kanához mérve, írásjelek nélkül
export function classifyDictation(raw, text) {
  const ans = normalizeKana(text).replace(PUNCT, '');
  const user = repairSpoken(answerKana(raw), ans);
  if (user && user === ans) return { match: true, code: null, kana: user, ops: [] };
  if (!user) return { match: false, code: 'wrong_choice', kana: '', ops: [] };
  const ops = moraDiff(toMorae(user), toMorae(ans));
  return { match: false, code: classifyMoraOps(ops), kana: user, ops };
}

/* ── A hiba magyarázata ──────────────────────────────────── */

// A hiba címe és szövege; a szövegben {correct}, {chosen}, {romaji}, {meaning} (a felület emeli ki)
export const errorOf = code => AUDIO_ERRORS[code] || AUDIO_ERRORS.wrong_choice;
export function errorText(code, { correct = '', chosen = '', romaji = '', meaning = '' } = {}) {
  const e = errorOf(code);
  const fill = { correct, chosen: chosen || '?', romaji, meaning };
  const message = e.message.replace(/\{(correct|chosen|romaji|meaning)\}/g, (_, k) => fill[k]).replace(/\*\*(.+?)\*\*/g, '$1');
  return { title: e.title, message: message.replace(/([.?!…])\.$/, '$1') }; // a jelentés saját írásjele után nincs még egy pont
}
