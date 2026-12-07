// LexiLearn – counter/engine.js (V13.152)
// A Számlálók gyakorló motorja (tiszta, DOM nélkül), a NihonCore Számláló moduljából. Egy kérdés: egy tárgy és
// egy szám 1–10-ig; a válasz a tárgy számlálójával kimondott szám (3 ceruza → さんぼん). Jó az elsődleges és az
// elfogadott további számláló (ペン: 本 vagy つ), és néhány bevett változat (じっぽん a じゅっぽん mellett,
// ななにん a しちにん mellett). A választós mód csapdái a NihonCore szerint: a „naiv szabályos” alak (いちほん),
// a számláló másik számának olvasata, a つ (vagy a 枚, 本) ugyanazzal a számmal. A hibás válasz felismerése:
// hangváltozás, zöngésülés, japán számnév, よ-alak, hiányzó kis っ vagy p-hang, 3階 / 3回, másik számláló,
// másik szám, elírás. A válasz értelmezése (interpretAnswer) egy helyen: melyik számlálóval készült (két lépésnél a
// választott, egyébként a beírt alakból felismert), helyes-e, mi a helyes olvasat ezzel a számlálóval; a haladás,
// a visszajelzés és a felismerés ugyanezt használja (a ペン つ-val adott válasza a つ-é, nem a 本-é).
import { COUNTERS, ITEMS } from './data.js';

const BY_ID = Object.fromEntries(COUNTERS.map(c => [c.id, c]));
const NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const NUM_KANA = { 1: 'いち', 2: 'に', 3: 'さん', 4: 'よん', 5: 'ご', 6: 'ろく', 7: 'なな', 8: 'はち', 9: 'きゅう', 10: 'じゅう' };
const KANJI_NUM = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', 10: '十' };

const counterOf = id => BY_ID[id] || null;
const reading = (cid, n) => BY_ID[cid]?.readings?.[n]?.kana || null;
const changeOf = (cid, n) => BY_ID[cid]?.readings?.[n]?.change || null;
// A számláló alapalakja (a szabályos 5-ösből: ごほん → ほん; a つ maga)
const baseOf = cid => { const five = reading(cid, 5); return five && five.startsWith('ご') ? five.slice(1) : BY_ID[cid]?.jp; };

// Elfogadott olvasatok: a 10 kis っ-val じゅっ- és じっ- is, a 7 ember しちにん és ななにん
function accepted(cid, n) {
  const main = reading(cid, n);
  if (!main) return [];
  const out = [main];
  if (n === 10 && main.startsWith('じゅっ')) out.push(`じっ${main.slice(3)}`);
  if (cid === 'nin' && n === 7) out.push('ななにん');
  return out;
}

// A tárgy elfogadott számlálói (elöl az elsődleges)
const countersFor = item => [item.primary, ...(item.alt || [])];
const counterOk = (item, cid) => countersFor(item).includes(cid);
// Minden elfogadott olvasat a tárgyra: { kana: cid }
function acceptedFor(item, n) {
  const map = new Map();
  countersFor(item).forEach(cid => accepted(cid, n).forEach(k => { if (!map.has(k)) map.set(k, cid); }));
  return map;
}

// Írásban: 3本, 1人; a つ kandzsi számmal (三つ, a 10 十)
function written(cid, n) {
  if (cid === 'tsu') return n === 10 ? '十' : `${KANJI_NUM[n]}つ`;
  return `${n}${BY_ID[cid]?.jp || ''}`;
}

// A „naiv szabályos” alak (amit a hangváltozás nélkül mondanánk: いちほん, さんほん, よんにん, いちつ)
function naive(cid, n) {
  const out = (NUM_KANA[n] || '') + (baseOf(cid) || '');
  return out && out !== reading(cid, n) ? out : null;
}

// A hangváltozás egy mondatban
function explainChange(cid, n) {
  const c = BY_ID[cid];
  const kana = reading(cid, n);
  const w = written(cid, n);
  switch (changeOf(cid, n)) {
    case 'sokuon-p': return `${w}: a szám vége kis っ lesz, és a h-ból p (${kana}, nem ${naive(cid, n)}).`;
    case 'sokuon-s':
    case 'sokuon-k': return `${w}: a szám vége kis っ lesz, a számláló hangja megkettőződik (${kana}, nem ${naive(cid, n)}).`;
    case 'rendaku-b': return `${w}: zöngésül, a h-ból b lesz (${kana}).`;
    case 'rendaku-z': return `${w}: zöngésül, az s-ből z lesz (${kana}).`;
    case 'rendaku-g': return `${w}: zöngésül, a k-ból g lesz (${kana}).${cid === 'kai_floor' ? ' A 3回 (alkalom) viszont さんかい.' : ''}`;
    case 'native': return cid === 'tsu'
      ? `A つ a japán eredetű számnevekkel áll: ひとつ, ふたつ, みっつ … とお (${w}: ${kana}).`
      : `Az 1 és a 2 ember japán eredetű számnévvel: ひとり, ふたり (${w}: ${kana}).`;
    case 'yo-form': return `${w}: a 4 itt よ, nem よん (${kana}).`;
    default: return c ? `${w}: szabályos, a szám és a számláló egyszerűen egymás után (${kana}).` : '';
  }
}

// A rendhagyó-e (a táblázat és a magyarázat jelöli)
const irregular = (cid, n) => !!changeOf(cid, n);

// Választós mód: a helyes olvasat és három csapda, keverve. A tárgy minden elfogadott olvasata kimarad a csapdák közül.
function options(item, n, rand = Math.random) {
  const cid = item.primary;
  const right = reading(cid, n);
  const ok = acceptedFor(item, n);
  const out = [];
  const add = k => { if (k && !ok.has(k) && !out.includes(k)) out.push(k); };
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  if (irregular(cid, n)) add(naive(cid, n));
  else {
    const irr = NUMS.filter(m => m !== n && irregular(cid, m));
    if (irr.length) add(reading(cid, pick(irr)));
  }
  const others = NUMS.filter(m => m !== n);
  for (let guard = 0; out.length < 2 && guard < 20; guard++) add(reading(cid, pick(others)));
  if (cid !== 'tsu') add(reading('tsu', n));
  else { add(reading('mai', n)); add(reading('hon', n)); }
  for (let guard = 0; out.length < 3 && guard < 40; guard++) add(reading(pick(COUNTERS).id, n));
  const all = [right, ...out.slice(0, 3)];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}

// Levenshtein-távolság (rövid szavakra)
function distance(a, b) {
  const x = [...a], y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[y.length];
}

const P2H = { ぱ: 'は', ぴ: 'ひ', ぷ: 'ふ', ぺ: 'へ', ぽ: 'ほ' };
// A névelő: az alma, a ceruza; az 1, az 5, a 3
const article = w => (/^[aáeéiíoóöőuúüű]/i.test(String(w)) || /^(1|5)$/.test(String(w)) ? 'az' : 'a');
const Article = w => (article(w) === 'az' ? 'Az' : 'A');
const CHANGE_TITLE = { 'sokuon-p': 'Hangváltozás', 'sokuon-s': 'Hangváltozás', 'sokuon-k': 'Hangváltozás', 'rendaku-b': 'Zöngésülés', 'rendaku-z': 'Zöngésülés', 'rendaku-g': 'Zöngésülés', native: 'Japán számnév', 'yo-form': 'よ-alak' };

// A hibás válasz (kanával) felismerése: { title, text } vagy null. target: a számláló, amelyhez a választ mérjük (két
// lépésnél a választott, gépelésnél a felismert további számláló); nélküle az elsődleges, és a tárgy bármelyik
// elfogadott olvasata jó (a korábbi működés).
function diagnose(item, n, given, target = null) {
  const g = String(given || '');
  const cid = target || item.primary;
  const right = reading(cid, n);
  if (!g || !right || (target ? accepted(cid, n).includes(g) : acceptedFor(item, n).has(g))) return null;
  const P = BY_ID[cid];
  // 3階 / 3回
  if (cid === 'kai_floor' && n === 3 && g === 'さんかい') return { title: 'Zöngésülés', text: 'A 3階 (emelet) zöngésül: さんがい. A 3回 (alkalom) viszont さんかい.' };
  if (cid === 'kai_times' && n === 3 && g === 'さんがい') return { title: 'Nincs zöngésülés', text: 'A 3回 (alkalom) olvasata さんかい; a さんがい a 3階 (emelet).' };
  // a hangváltozás elmaradt (naiv szabályos alak), vagy csak részben
  if (g === naive(cid, n)) return { title: CHANGE_TITLE[changeOf(cid, n)] || 'Rendhagyó', text: explainChange(cid, n) };
  if (right.includes('っ') && g === right.replace('っ', '')) return { title: 'Hiányzó kis っ', text: explainChange(cid, n) };
  if (changeOf(cid, n) === 'sokuon-p' && g === right.replace(/[ぱぴぷぺぽ]/, ch => P2H[ch])) return { title: 'Hiányzó p-hang', text: explainChange(cid, n) };
  // másik számláló ugyanazzal a számmal (a mért számlálónál a tárgy másik elfogadott számlálója is az)
  const other = COUNTERS.find(c => (target ? c.id !== cid : !counterOk(item, c.id)) && accepted(c.id, n).includes(g));
  if (other) {
    return cid === item.primary && !counterOk(item, other.id)
      ? { title: 'Másik számláló', text: `Ez a ${other.jp} számlálóval mondott alak. ${Article(item.hu)} ${item.hu} számlálója ${P.jp}: ${P.hu}.` }
      : { title: 'Másik számláló', text: `Ez a ${other.jp} számlálóval mondott alak. A ${P.jp} számlálóval: ${right}.` };
  }
  // a számláló másik száma
  const m = NUMS.find(x => x !== n && accepted(cid, x).includes(g));
  if (m) return { title: 'Másik szám', text: `Ez ${article(m)} ${m} olvasata (${written(cid, m)}). ${Article(n)} ${n}: ${right}.` };
  if (distance(g, right) <= (right.length > 4 ? 2 : 1)) return { title: 'Majdnem', text: 'Csak egy-két jel csúszott el.' };
  return null;
}

// Két lépésnél a rossz számláló
function counterMistake(item, cid) {
  if (counterOk(item, cid)) return null;
  const P = BY_ID[item.primary];
  const C = BY_ID[cid];
  return C ? { title: 'Rossz számláló', text: `${Article(item.hu)} ${item.hu} számlálója ${P.jp}, nem ${C.jp}. ${P.jp}: ${P.hu}.` } : null;
}

// A hibás (vagy helyes) válasz melyik elfogadott számlálóval készült: helyesnél az olvasat számlálója; hibásnál az,
// amelyiknek az alakjára hasonlít (a naiv alakja, egy másik száma, vagy egyértelműen közelebb van az olvasatához,
// legfeljebb két jel eltéréssel); egyébként az elsődleges. among: a szóba jöhető számlálók (választósnál csak azok,
// amelyeknek az olvasata a lehetőségek közt van); az elsődleges mindig szóba jön.
function attemptedCounter(item, n, given, among = null) {
  const g = String(given || '');
  const cids = countersFor(item).filter(cid => cid === item.primary || !among || among.includes(cid));
  if (!g) return item.primary;
  const first = test => cids.find(test);
  const found = first(cid => accepted(cid, n).includes(g))
    || first(cid => g === naive(cid, n))
    || first(cid => NUMS.some(m => m !== n && accepted(cid, m).includes(g)));
  if (found) return found;
  const d = cids.map(cid => distance(g, reading(cid, n)));
  const best = d.indexOf(Math.min(...d));
  return best > 0 && d[best] < d[0] && d[best] <= 2 ? cids[best] : item.primary;
}

// Egy válasz értelmezése: { cid: a használt számláló, ok, right: a helyes olvasat ezzel a számlálóval, target: a
// felismeréshez mért számláló (null: az elsődleges, a korábbi működés), wrongCounter: két lépésnél a tárgyhoz nem
// illő választott számláló }. given: kana; chosen: a választott számláló (két lépés); among: lásd attemptedCounter.
// Két lépésnél a választott számlálónak illenie kell a tárgyhoz, és az olvasatnak az övének kell lennie; a tárgyhoz
// nem illő számlálónál a kérdés számlálója a hibás (a 枚 olvasatát nem rontotta el, a tárgy számlálóját nem tudta).
function interpretAnswer(item, n, given, { chosen = null, among = null } = {}) {
  const g = String(given || '');
  if (chosen && !counterOk(item, chosen)) return { cid: item.primary, ok: false, right: reading(item.primary, n), target: null, wrongCounter: chosen };
  const cid = chosen || attemptedCounter(item, n, g, among);
  return { cid, ok: accepted(cid, n).includes(g), right: reading(cid, n), target: chosen || (cid === item.primary ? null : cid), wrongCounter: null };
}

const itemsOf = cid => ITEMS.filter(i => i.primary === cid);

export { Article, NUMS, accepted, acceptedFor, article, attemptedCounter, counterMistake, counterOf, counterOk, countersFor, diagnose, explainChange, interpretAnswer, irregular, itemsOf, naive, options, reading, written };
