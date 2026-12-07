// LexiLearn – datetime/engine.js (V13.153)
// A Dátum és idő gyakorló motorja (tiszta, DOM nélkül), a NihonCore Dátum & Idő moduljából. Egy kérdés: egy elem
// (4月, 14日, 7時半, 3分, 令和元年, 一昨日 …), a válasz az olvasata. Jó a második helyes olvasat is (ななじかん a
// しちじかん mellett), gépelésnél az adat romajija is (kinyoubi). A választós mód csapdái a NihonCore szerint: a
// rendhagyó elem hibás „szabályos” alakja (よんがつ, よんにち, いちふん, れいわいちねん), aztán ugyanannak a
// kategóriának más olvasatai (a számlálós alakoknál előbb az azonos számlálójúak). Építés: a számrész és az egység
// (し + がつ, さん + ぷん); a rendhagyó, egy szóból álló alakok (ついたち, はたち), az évek, a relatív kifejezések és
// a 午前 / 午後 összetett alakok nem építhetők. A hibás válasz felismerése: rendhagyó olvasat, ugyanannak a
// kategóriának másik eleme, másik kategória, hiányzó kis っ, hiányzó hosszú hang, elírás.
import { DT_CATEGORIES, DT_ITEMS } from './data.js';

const BY_ID = Object.fromEntries(DT_ITEMS.map(i => [i.id, i]));
const CAT = Object.fromEntries(DT_CATEGORIES.map(c => [c.id, c]));
const dtItem = id => BY_ID[id] || null;
const dtCategory = id => CAT[id] || null;
const dtItemsIn = cat => DT_ITEMS.filter(i => i.cat === cat);

// Elfogadott olvasatok (kana): az olvasat és a második helyes olvasat
const dtAccepted = item => (item ? [item.kana, ...(item.alt ? [item.alt.kana] : [])] : []);

// Gépelés: a beírt romaji az adat romajijával is egyezhet (a kinyoubi kanára alakítva きにょうび lenne)
const normRomaji = s => String(s || '').toLowerCase().replace(/[\s'’-]/g, '');
// A válasz elfogadott olvasata (kana), vagy null. given: kana (gépelésnél a romajiból alakítva), raw: a beírt szöveg
function dtMatch(item, given, raw = '') {
  if (!item) return null;
  const g = String(given || '');
  const hit = dtAccepted(item).find(k => k === g);
  if (hit) return hit;
  const r = normRomaji(raw);
  if (r && /^[a-z]+$/.test(r)) {
    if (r === normRomaji(item.romaji)) return item.kana;
    if (item.alt && r === normRomaji(item.alt.romaji)) return item.alt.kana;
  }
  return null;
}

// Sino-japán szám hangváltozás nélkül (1–99): a „szabályos” alakokhoz
const ONES = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
function numKana(n) {
  if (!(n >= 1 && n <= 99)) return null;
  const t = Math.floor(n / 10);
  return (t ? `${t > 1 ? ONES[t] : ''}じゅう` : '') + ONES[n % 10];
}
const UNIT = { months: 'がつ', days: 'にち', times: 'じ', hours24: 'じ', minutes: 'ふん' };

// A rendhagyó elem hibás „szabályos” alakja (よんがつ, いちにち, よんじはん, いちふん, にせんにじゅうよんねん,
// れいわいちねん); az életkornál és az időtartamnál az adatból. Szabályos elemnél null.
function dtNaive(item) {
  if (!item?.irregular) return null;
  if (item.naive) return item.naive;
  const k = item.kana;
  let out = null;
  if (item.cat === 'years') out = k.replace(/がんねん$/, 'いちねん').replace(/よねん$/, 'よんねん');
  else if (UNIT[item.cat] && !item.composite && numKana(item.num)) out = numKana(item.num) + UNIT[item.cat] + (k.endsWith('はん') ? 'はん' : '');
  return out && out !== k ? out : null;
}

// A névelő a kandzsi elé: az 1月, az 5時, a 4月, a 11日, a 令和元年
function article(s) {
  const m = String(s).match(/^(\d+)/);
  if (!m) return 'a';
  const d = m[1];
  return d === '1' || d[0] === '5' || (d[0] === '1' && (d.length === 4 || d.length === 7)) ? 'az' : 'a';
}
const Article = s => (article(s) === 'az' ? 'Az' : 'A');

const WEEKDAY_SIGN = { 月: 'hold', 火: 'tűz', 水: 'víz', 木: 'fa', 金: 'arany', 土: 'föld', 日: 'nap' };
const RELATIVE_RULE = [
  [/前$/, '～前 (まえ): ennyivel előtte, ezelőtt.'],
  [/後$/, '～後 (ご): ennyi múlva, utána.'],
  [/頃$/, '～頃 (ごろ): körül, tájban.'],
  [/過ぎ$/, '～過ぎ (すぎ): valamivel utána.'],
  [/(くらい|ほど)$/, '～くらい, ～ほど: körülbelül, nagyjából.']
];

// A relatív kifejezés toldaléka (a 前 / 後 / 頃 / 過ぎ / くらい csoport sorszáma; toldalék nélkül -1). A 午後
// (délután) egy szó, nem „～後”.
const relGroup = item => (/^午/.test(item.kanji) ? -1 : RELATIVE_RULE.findIndex(([re]) => re.test(item.kanji)));

// A szabály egy mondatban (a visszajelzés és a táblázat alatt); a relatív kifejezéseknél csak a toldalékra
function dtExplain(item) {
  if (!item) return '';
  const { kanji: w, kana } = item;
  const nv = dtNaive(item);
  const not = nv ? ` (nem ${nv})` : '';
  const alt = item.alt ? ` (a ${item.alt.kana} is jó)` : '';
  switch (item.cat) {
    case 'months':
      return item.irregular ? `${w}: a 4月, a 7月 és a 9月 rendhagyó (し, しち, く): ${kana}${not}.` : `${w}: szabályos, a szám és a がつ: ${kana}.`;
    case 'days':
      return item.irregular ? `${w}: az 1–10., a 14., a 20. és a 24. nap japán eredetű számnévvel: ${kana}${not}.` : `${w}: szabályos, a szám és a にち: ${kana}.`;
    case 'weekdays':
      return `${w}: ${item.short} (${WEEKDAY_SIGN[item.short] || ''}) és 曜日 (ようび): ${kana}.`;
    case 'times':
    case 'hours24':
      if (item.irregular) return `${w}: a 4, a 7 és a 9 óra rendhagyó (よ, しち, く): ${kana}${not}.`;
      if (item.composite) return `${w}: 午前 (ごぜん): délelőtt, 午後 (ごご): délután, utána az óra: ${kana}.`;
      return `${w}: szabályos, a szám és a じ${kana.endsWith('はん') ? ', a fél óra 半 (はん)' : ''}: ${kana}.`;
    case 'minutes':
      if (item.change === 'sokuon-p') return `${w}: a szám vége kis っ lesz, és a ふ-ból ぷ: ${kana}${not}.`;
      if (item.change === 'rendaku-p') return `${w}: a ふ-ból ぷ lesz: ${kana}${not}.`;
      return `${w}: szabályos, a szám és a ふん: ${kana}.`;
    case 'years':
      if (item.irregular && kana.endsWith('がんねん')) return `${w}: a korszak első éve 元年 (がんねん): ${kana}${not}.`;
      if (item.irregular) return `${w}: a 4 a 年 előtt よ: ${kana}${not}.`;
      return item.imperial ? `${w}: a korszak neve, a szám és a ねん: ${kana}.` : `${w}: a szám és a ねん: ${kana}.`;
    case 'relative':
      return relGroup(item) >= 0 ? RELATIVE_RULE[relGroup(item)][1] : `${w}: ${kana}, ${item.hu}.`;
    default: // életkor, időtartam
      switch (item.change) {
        case 'sokuon-s':
        case 'sokuon-k': return `${w}: a szám vége kis っ lesz: ${kana}${not}.`;
        case 'yo-form': return `${w}: a 4 itt よ: ${kana}${not}.`;
        case 'ku-form': return `${w}: a 9 itt く: ${kana}${not}.`;
        case 'shichi-form': return `${w}: a 7 itt しち: ${kana}${alt}.`;
        case 'native': return `${w}: a 20 éves külön szó: ${kana}${not}.`;
        default: return `${w}: szabályos, a szám és a ${item.unit || ''}: ${kana}${alt}.`;
      }
  }
}

const shuffleWith = (arr, rand) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Választós mód: a helyes olvasat és három csapda, keverve (a második helyes olvasat nem csapda). A relatív
// kifejezéseknél előbb az azonos tövűek (一時間半後: 一時間半前), aztán az azonos toldalékúak (後), illetve a toldalék
// nélküliek egymás közt (今日: 明日, 昨日)
function dtOptions(item, rand = Math.random) {
  const seen = new Set(dtAccepted(item));
  const out = [];
  const add = k => { if (k && !seen.has(k) && out.length < 3) { out.push(k); seen.add(k); } };
  add(dtNaive(item));
  const same = shuffleWith(dtItemsIn(item.cat).filter(o => o.id !== item.id), rand);
  if (item.unit) same.filter(o => o.unit === item.unit).forEach(o => add(o.kana));
  if (item.cat === 'relative') {
    const g = relGroup(item);
    const stem = g < 0 ? null : item.kanji.replace(RELATIVE_RULE[g][0], '');
    if (stem) same.filter(o => relGroup(o) >= 0 && o.kanji.replace(RELATIVE_RULE[relGroup(o)][0], '') === stem).forEach(o => add(o.kana));
    same.filter(o => relGroup(o) === g).forEach(o => add(o.kana));
  }
  same.forEach(o => add(o.kana));
  return shuffleWith([item.kana, ...out], rand);
}

// Építés: a számrész és az egység (null: nem építhető)
function dtBuildParts(item) {
  if (!item) return null;
  const k = item.kana;
  const c = item.cat;
  if (c === 'months' && k.endsWith('がつ')) return { a: k.slice(0, -2), b: 'がつ' };
  if (c === 'days' && k.endsWith('にち')) return { a: k.slice(0, -2), b: 'にち' };
  if (c === 'weekdays' && k.endsWith('ようび')) return { a: k.slice(0, -3), b: 'ようび' };
  if ((c === 'times' || c === 'hours24') && k.endsWith('じ') && !item.composite) return { a: k.slice(0, -1), b: 'じ' };
  if (c === 'minutes' && /[ふぷ]ん$/.test(k)) return { a: k.slice(0, -2), b: k.slice(-2) };
  if (item.unit && k.endsWith(item.unit) && k.length > item.unit.length) return { a: k.slice(0, -item.unit.length), b: item.unit };
  return null;
}
const dtBuildable = item => !!dtBuildParts(item);
const BUILD_UNITS = ['がつ', 'にち', 'じ', 'ふん', 'ぷん', 'ようび'];

// Építés lehetőségei: öt számrész (a helyes, a hibás „szabályos” alak számrésze, a kategória más számrészei) és
// négy egység (a helyes, a kategória más egységei, a percnél ふん és ぷん, aztán a többi); mindkettő keverve
function dtBuildOptions(item, rand = Math.random) {
  const p = dtBuildParts(item);
  if (!p) return null;
  const parts = [p.a];
  const addA = a => { if (a && !parts.includes(a) && parts.length < 5) parts.push(a); };
  const nv = dtNaive(item);
  if (nv && nv.endsWith(p.b)) addA(nv.slice(0, -p.b.length));
  if (nv && p.b === 'ぷん' && nv.endsWith('ふん')) addA(nv.slice(0, -2));
  shuffleWith(dtItemsIn(item.cat).filter(o => o.id !== item.id), rand).forEach(o => addA(dtBuildParts(o)?.a));
  const units = [p.b];
  const catUnits = [...new Set(dtItemsIn(item.cat).map(o => dtBuildParts(o)?.b).filter(Boolean))]; // percnél ふん és ぷん
  [...catUnits, ...BUILD_UNITS].forEach(u => { if (!units.includes(u) && units.length < 4) units.push(u); });
  return { parts: shuffleWith(parts, rand), units: shuffleWith(units, rand), a: p.a, b: p.b };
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
// A hosszú hang (う, お) kimaradt: じゅうじ → じゅじ, ようか → よか, とおか → とか
const longDropped = (kana, g) => [...kana].some((ch, i) => i > 0 && (ch === 'う' || ch === 'お') && kana.slice(0, i) + kana.slice(i + 1) === g);

const SAME_TITLE = {
  months: 'Másik hónap', days: 'Másik nap', weekdays: 'Másik nap', times: 'Másik időpont', hours24: 'Másik időpont', minutes: 'Másik perc',
  years: 'Másik év', relative: 'Másik kifejezés', ages: 'Másik életkor', durations: 'Másik időtartam'
};

// A hibás válasz (kanával) felismerése: { title, text } vagy null
function dtDiagnose(item, given) {
  const g = String(given || '');
  if (!item || !g || dtAccepted(item).includes(g)) return null;
  const nv = dtNaive(item);
  if (nv && g === nv) return { title: 'Rendhagyó olvasat', text: dtExplain(item) };
  const other = DT_ITEMS.find(o => o.id !== item.id && dtAccepted(o).includes(g));
  if (other) {
    const hu = other.hu.replace(/\s*\(([^)]*)\)/g, ', $1'); // Heisei 1 (1989) → Heisei 1, 1989: nincs zárójel a zárójelben
    const what = `Ez ${article(other.kanji)} ${other.kanji} (${hu}) olvasata`;
    return other.cat === item.cat
      ? { title: SAME_TITLE[item.cat] || 'Másik elem', text: `${what}. ${Article(item.kanji)} ${item.kanji}: ${item.kana}.` }
      : { title: 'Másik kategória', text: `${what}, egy másik kategóriából (${dtCategory(other.cat)?.name || ''}). ${Article(item.kanji)} ${item.kanji}: ${item.kana}.` };
  }
  if (item.kana.includes('っ') && g === item.kana.replace('っ', '')) return { title: 'Hiányzó kis っ', text: item.irregular ? dtExplain(item) : `A kis っ kettőzi a következő hangot: ${item.kana}.` };
  if (longDropped(item.kana, g)) return { title: 'Hiányzó hosszú hang', text: `A hosszú magánhangzó kimaradt: ${item.kana}.` };
  if (distance(g, item.kana) <= ([...item.kana].length > 4 ? 2 : 1)) return { title: 'Majdnem', text: 'Csak egy-két jel csúszott el.' };
  return null;
}

export {
  Article as dtArticle, article as dtArticleOf, dtAccepted, dtBuildOptions, dtBuildParts, dtBuildable, dtCategory, dtDiagnose, dtExplain, dtItem, dtItemsIn,
  dtMatch, dtNaive, dtOptions, numKana as dtNumKana
};
