// LexiLearn – core/answer.js
// V13.31: hibatűrő válaszellenőrzés (gépelős ismétlés, Gépelős gyakorlás). Ne egy ékezet, szóköz vagy
// elütés döntsön arról, hogy tudtad-e: a kis- és nagybetű, az ékezet, az írásjel, a névelő és a zárójeles
// megjegyzés nem számít, több jelentésből (vessző, perjel, pontosvessző) egy is elég, és a hossztól függően
// egy-két betű elírás belefér. Japán válasznál kana, kandzsi és romaji is jó, a hosszú magánhangzó mindegy.
// Spanyolul (magyar → spanyol) más a szabály: ott az ékezet, az ñ és a névelő a szó része, ezért külön függvény dönt, és
// mindig megmondja, mi volt az eltérés (checkSpanish, spanishVerdict; docs/SPANYOL-SPECIFIKACIO.md, 7. pont).
import { romajiToHiragana } from './romaji.js';

const ARTICLES = { hu: ['a', 'az', 'egy'], en: ['a', 'an', 'the', 'to'] };
const SEPARATORS = /\s*(?:[,;/]|\s(?:vagy|or)\s)\s*/;
const JAPANESE = /[぀-ヿ㐀-鿿]/;

const stripAccents = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
// V13.178: a hossz korlátos: egy beillesztett, több tízezer jeles szövegen a kifejezés percekre lefagyasztaná az appot
const MAX_LENGTH = 1000;
const dropNotes = s => String(s || '').slice(0, MAX_LENGTH).replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');

function normalizeText(s, lang = 'hu') {
  const t = stripAccents(dropNotes(s).toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (!t) return '';
  const words = t.split(' ');
  const articles = ARTICLES[lang] || [];
  while (words.length > 1 && articles.includes(words[0])) words.shift();
  return words.join(' ');
}

// Egy jelentés összes elfogadható alakja: a teljes szöveg és az elválasztott részek
function variantsOf(meaning, lang = 'hu') {
  const clean = dropNotes(meaning);
  const parts = clean.split(SEPARATORS).map(p => normalizeText(p, lang)).filter(Boolean);
  const whole = normalizeText(clean, lang);
  return [...new Set(whole ? [...parts, whole] : parts)];
}

// Ennyi elírás fér bele a hosszhoz képest: rövid szónál egy betű már másik szó is lehet
function typoLimit(length) {
  if (length <= 3) return 0;
  return length <= 6 ? 1 : 2;
}

// Szerkesztési távolság (két szomszédos betű cseréje egynek számít); max fölött korán kilép
function editDistance(a, b, max = Infinity) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2 = null;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Magyar (vagy angol) jelentés ellenőrzése.
 * @param {Set<string>} [known] más tanult szavak jelentései (knownMeanings): ami köztük betűre megvan, az nem elírás, hanem másik szó.
 *   A spanyol használja (édesanya / édesapa, tizenegy / tizennégy); nélküle az elírástűrés a régi.
 * @returns {{ ok: boolean, exact: boolean }} exact: betűre (a normalizálás után) egyezik, nem elírással
 */
function checkMeaning(input, meaning, lang = 'hu', known = null) {
  const answers = variantsOf(input, lang);
  const targets = variantsOf(meaning, lang);
  let close = false;
  for (const a of answers) {
    const ac = a.replace(/ /g, '');
    for (const t of targets) {
      const tc = t.replace(/ /g, '');
      if (a === t || ac === tc) return { ok: true, exact: true };
      const limit = known?.has(ac) ? 0 : typoLimit(tc.length);
      if (limit && editDistance(ac, tc, limit) <= limit) close = true;
    }
  }
  return { ok: close, exact: false };
}

// Egy szólista összes jelentése a checkMeaning known paraméteréhez (normalizálva, szóköz nélkül)
const knownMeanings = (words, lang = 'hu') => new Set(words.flatMap(w => variantsOf(w.hu, lang)).map(v => v.replace(/ /g, '')));

function normalizeRomaji(str) {
  if (!str) return "";
  let s = str.toLowerCase().trim();
  s = s.replace(/[\s\-]/g, '');
  s = s.replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/ō/g, 'o').replace(/uu/g, 'u').replace(/ū/g, 'u').replace(/aa/g, 'a').replace(/ā/g, 'a').replace(/ii/g, 'i').replace(/ī/g, 'i').replace(/ee/g, 'e').replace(/ē/g, 'e');
  s = s.replace(/([bcdfghjklmnpqrstvwxyz])\1/g, '$1');
  return s;
}

// Katakana → hiragana, a hosszú magánhangzó jele és a díszítők nélkül (a hosszúság a gépelésnél mindegy)
const KANA_LONG = { a: 'あかさたなはまやらわがざだばぱ', i: 'いきしちにひみりぎじぢびぴ', u: 'うくすつぬふむゆるぐずづぶぷ', e: 'えけせてねへめれげぜでべぺ', o: 'おこそとのほもよろごぞどぼぽ' };
const VOWEL_OF = Object.fromEntries(Object.entries(KANA_LONG).flatMap(([v, chars]) => [...chars].map(c => [c, v])));
const LONG_MARK = { a: 'あ', i: 'い', u: 'う', e: 'い', o: 'う' };
function foldKana(s) {
  let t = String(s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  t = t.replace(/[\s〜~・･。、.,!?！？]/g, '');
  // ー → az előző hang magánhangzója; a hosszú o / e kétféle írása (おう / おお, えい / ええ) egy alakra
  t = t.replace(/(.)ー/g, (m, c) => c + (LONG_MARK[VOWEL_OF[c]] || ''));
  t = t.replace(/([おこそとのほもよろごぞどぼぽょ])お/g, '$1う').replace(/([えけせてねへめれげぜでべぺ])え/g, '$1い');
  return t;
}

/**
 * Japán válasz ellenőrzése (a fordított, magyar → japán kártyán és a Gépelős gyakorlásban).
 * @param {string} input romaji, kana vagy kandzsi
 * @param {{ kana?: string, writing?: string, romaji?: string }} word
 */
function checkJapanese(input, { kana, writing, romaji } = {}) {
  const raw = String(input || '').trim();
  if (!raw) return { ok: false, exact: false };
  if (JAPANESE.test(raw)) {
    const a = foldKana(raw);
    // V13.45: több írásmód (以下・烏賊, 性格・正確) közül egy is elég, vagy mind együtt
    const writings = [writing, ...String(writing || '').split('・')];
    return { ok: [kana, ...writings].filter(Boolean).some(t => foldKana(t) === a), exact: true };
  }
  if (romaji && normalizeRomaji(raw) === normalizeRomaji(romaji)) return { ok: true, exact: true };
  if (kana && foldKana(romajiToHiragana(raw.toLowerCase())) === foldKana(kana)) return { ok: true, exact: true };
  return { ok: false, exact: false };
}

/* ── Spanyol válasz (magyar → spanyol) ───────────────────────
   Egy szó: { en: 'la habitación', pos: 'n', pl: 'las habitaciones', fem, femHu, forms, alt: [{ w, where }], hu }. A femHu a nőnemű alak
   jelentése, ha más, mint a kártyáé (el señor: úr, la señora: hölgy): az ilyen nőnemű alak nem jó válasz, hanem másik szó. A szójegyzék (lexicon)
   egy Map: a kisbetűs, ékezetes alak → a jelentése. Ami benne van és nem a kérdezett szó alakja, az másik létező szó: olyankor sem
   az ékezet hiánya, sem az egybetűs eltérés nem elírás (hablo / habló, ano / año, pero / perro). */
const INDEFINITE = { el: 'un', la: 'una', los: 'unos', las: 'unas' };
const SPANISH_ARTICLES = [...Object.keys(INDEFINITE), ...Object.values(INDEFINITE)];
const REGION_IN = { 'Latin-Amerika': 'Latin-Amerikában', 'Mexikó': 'Mexikóban', 'Argentína': 'Argentínában', 'Chile, Kolumbia': 'Chilében és Kolumbiában' };
const CONJUGATED = /(?:o|as?|es?|an|en|mos|is)$/; // egy ige beírt alakja ilyen végződéssel nem elírt főnévi igenév

const spanishText = s => dropNotes(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const foldAccents = s => s.normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]/g, '').normalize('NFC'); // az ñ hullámjele (U+0303) megmarad
const foldEnye = s => s.replace(/ñ/g, 'n');
const foldSpanish = s => foldEnye(foldAccents(s));

// „la habitación” → névelő és szó; névelőt csak főnévnél választunk le
function splitArticle(text, isNoun) {
  const [first, ...rest] = text.split(' ');
  return isNoun && rest.length && SPANISH_ARTICLES.includes(first) ? { article: first, base: rest.join(' ') } : { article: '', base: text };
}

// Egy szó minden ismert alakja névelő nélkül: a szótári alak, a többes szám, a nőnemű pár és az igék megadott alakjai
function spanishForms(word) {
  const base = s => splitArticle(spanishText(s), word.pos === 'n').base;
  const forms = [{ form: base(word.en), kind: 'main' }];
  if (word.pl) forms.push({ form: base(word.pl), kind: 'plural' });
  if (word.fem) forms.push({ form: base(word.fem), kind: word.femHu ? 'pair' : 'fem' }, { form: `${base(word.fem)}s`, kind: word.femHu ? 'pairs' : 'plural' });
  (word.forms || []).forEach(f => forms.push({ form: spanishText(f), kind: 'conjugated' }));
  return forms;
}

// A tanult szavak alakjai és a kézi jegyzék (others: { alak: jelentés }): gyakori szavak, amelyek egy tanult szótól egy betűben térnek el
function spanishLexicon(words, others = {}) {
  const lexicon = new Map();
  words.forEach(w => spanishForms(w).forEach(({ form, kind }) => {
    const hu = kind === 'pair' || kind === 'pairs' ? w.femHu : w.hu;
    if (!lexicon.has(form)) lexicon.set(form, kind === 'plural' || kind === 'pairs' ? `${hu} (többes szám)` : hu);
  }));
  Object.entries(others).forEach(([form, hu]) => { const key = spanishText(form); if (!lexicon.has(key)) lexicon.set(key, hu); });
  return lexicon;
}

const answerRank = r => (r.ok ? (r.exact ? 3 : 2) : r.kind === 'wrong' ? 0 : 1);

/**
 * Magyar → spanyol válasz ellenőrzése.
 * @param {string} input
 * @param {{ en: string, pos?: string, pl?: string, fem?: string, forms?: string[], alt?: { w: string, where?: string }[] }} word
 * @param {Map<string, string>} [lexicon] a létező alakok és a jelentésük (spanishLexicon)
 * @returns {{ ok: boolean, exact: boolean, kind: string, how: string, form: string, main: string, article: string, spelling: string[] }}
 *   kind: exact | spelling | typo (elfogadva), article | plural | conjugated | other | wrong (rossz); how: '' | fem | region | same
 */
function checkSpanish(input, word, lexicon = new Map()) {
  const parts = String(input || '').slice(0, MAX_LENGTH).split(/[,;/]/).map(spanishText).filter(Boolean);
  const results = (parts.length ? parts : ['']).map(text => checkSpanishPart(text, word, lexicon));
  // Több beírt alaknál (el médico, la médica) mindnek jónak kell lennie: két névelőt nem lehet végigpróbálni
  return results.reduce((worst, r) => (answerRank(r) < answerRank(worst) ? r : worst));
}

function checkSpanishPart(text, word, lexicon) {
  const isNoun = word.pos === 'n';
  const typed = splitArticle(text, isNoun);
  const targets = [
    { full: word.en, how: '' }, ...(word.fem && !word.femHu ? [{ full: word.fem, how: 'fem' }] : []),
    ...(word.alt || []).map(a => ({ full: a.w, how: a.where ? 'region' : 'same', where: a.where || '' }))
  ].map(t => ({ ...t, ...splitArticle(spanishText(t.full), isNoun) }));
  const own = spanishForms(word).filter(f => f.kind !== 'pair' && f.kind !== 'pairs');
  const result = (ok, kind, target = targets[0], more = {}) =>
    ({ ok, exact: false, kind, how: target.how, where: target.where || '', form: target.full, main: word.en, article: target.article, typed: text, spelling: [], ...more });
  const otherWord = (form, more) => result(false, 'other', targets[0], { other: form, hu: lexicon.get(form), ...more });
  const isOther = form => lexicon.has(form) && !own.some(f => f.form === form) && !targets.some(t => t.base === form);

  // A szó megvan: a névelő dönt, és összegyűlik, mi hiányzott a helyes alakhoz
  const accept = (target, kind, spelling) => {
    const notes = [];
    if (typed.article && target.article && ![target.article, INDEFINITE[target.article]].includes(typed.article)) return result(false, 'article', target, { typo: kind === 'typo' });
    if (typed.article && !target.article) notes.push('noArticle');
    else if (!typed.article && target.article) notes.push('article');
    else if (typed.article !== target.article) notes.push('definite');
    const all = [...notes, ...spelling];
    const exact = !all.length && kind !== 'typo';
    return result(true, exact ? 'exact' : kind, target, { exact: exact && !target.how, spelling: all });
  };

  const folded = foldSpanish(typed.base);
  if (!folded) return result(false, 'wrong');
  // Azonos alaknál a névelő választ: la estudiante, la policía a nőnemű pár, nem rossz névelő
  const fits = t => !typed.article || !t.article || [t.article, INDEFINITE[t.article]].includes(typed.article);
  const pick = same => targets.find(t => same(t) && fits(t)) || targets.find(same);
  const target = pick(t => t.base === typed.base) || pick(t => foldSpanish(t.base) === folded);
  if (target) {
    const spelling = [];
    if (foldEnye(typed.base) !== foldEnye(target.base)) spelling.push(foldAccents(target.base) === target.base ? 'noAccent' : foldAccents(typed.base) === typed.base ? 'accent' : 'accentPlace');
    if (foldAccents(typed.base) !== foldAccents(target.base)) spelling.push(target.base.includes('ñ') ? 'enye' : 'noEnye');
    if (spelling.length && isOther(typed.base)) return otherWord(typed.base, { without: spelling.includes('enye') ? 'ñ' : spelling.includes('accent') ? 'ékezet' : '' });
    return accept(target, 'spelling', spelling);
  }

  const form = own.find(f => f.form === typed.base) || own.find(f => foldSpanish(f.form) === folded);
  if (form) return result(false, form.kind);
  if (isOther(typed.base)) return otherWord(typed.base);

  // Elírás: egy betű, és három betűnél hosszabb szóban
  const compact = s => s.replace(/ /g, '');
  const near = targets.find(t => compact(t.base).length > 3 && editDistance(compact(folded), compact(foldSpanish(t.base)), 1) <= 1);
  if (!near) return result(false, 'wrong');
  if (word.pos === 'v' && CONJUGATED.test(folded)) return result(false, 'conjugated');
  // Kifejezésben az eltérő szó is lehet másik létező szó (mucha gusto)
  const words = typed.base.split(' '), expected = near.base.split(' ');
  const swapped = words.length === expected.length ? words.find((w, i) => w !== expected[i] && isOther(w)) : null;
  return swapped ? otherWord(swapped) : accept(near, 'typo', []);
}

const SPELLING_NOTES = {
  article: 'névelővel', definite: 'határozott névelővel', noArticle: 'névelő nélkül', accent: 'ékezettel', noAccent: 'ékezet nélkül', accentPlace: 'a helyes ékezettel',
  enye: 'ñ betűvel', noEnye: 'ñ nélkül'
};
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Az eredmény szövege: mi volt az eltérés, és mi a helyes alak.
 * @returns {{ text: string, form: string, end: string }[]} a form spanyol szöveg (kiemelve, lang="es" jelöléssel), az end az írásjel utána
 */
function spanishVerdict(r) {
  const say = (text, form = '') => ({ text, form, end: form && !/[.?!]$/.test(form) ? '.' : '' });
  if (r.ok) {
    if (r.exact) return [say('Helyes.')];
    if (r.kind === 'exact' && r.how === 'fem') return [say('Helyes, ez a nőnemű alak. A kártyán:', r.main)];
    const out = [];
    if (r.kind === 'typo') out.push(say('Elírás, elfogadva. Helyesen:', r.form));
    else if (r.spelling.length) {
      const notes = r.spelling.map(n => SPELLING_NOTES[n]);
      out.push(say(`Elfogadva. ${capital(notes.length > 1 ? `${notes.slice(0, -1).join(', ')} és ${notes.at(-1)}` : notes[0])}:`, r.form));
    }
    if (r.how === 'fem') out.push(say('Ez a nőnemű alak, a kártyán:', r.main));
    if (r.how === 'region') out.push(say(`${REGION_IN[r.where] || 'Más országban'} így mondják. Spanyolországban:`, r.main));
    if (r.how === 'same') out.push(say('Ez is jó. A kártyán:', r.main));
    return out;
  }
  if (r.kind === 'article') return r.typo ? [say('A névelője', r.article), say('Helyesen:', r.form)] : [say('A szó jó, a névelője', r.article)];
  if (r.kind === 'plural') return [say('Ez a többes szám. Egyes számban:', r.main)];
  if (r.kind === 'conjugated') return [say('Ez ragozott alak. A szótári alak:', r.main)];
  if (r.kind === 'other') return [say(r.without ? `${capital(r.without)} nélkül másik szó:` : 'Másik szó:', r.other), ...(r.hu ? [say(`Jelentése: ${r.hu}.`)] : [])];
  return [say('Nem ez volt.')];
}

export { REGION_IN, checkJapanese, checkMeaning, checkSpanish, editDistance, foldKana, foldSpanish, knownMeanings, normalizeRomaji, normalizeText, spanishForms, spanishLexicon, spanishText, spanishVerdict, splitArticle, typoLimit, variantsOf };
