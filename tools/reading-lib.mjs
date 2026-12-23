// LexiLearn – tools/reading-lib.mjs (V13.176, V13.177, V13.178)
// Az olvasmányok építése és tartalmi ellenőrzése (Node). V13.177: a kiegészítő réteg (jelentésválasztás, nyelvtani
// megjegyzések, szövegértési kérdések; lásd lent, parseExtra és extraJson). V13.178: négy új műfaj (levél, párbeszéd,
// hirdetmény, napló), a párbeszéd beszélői (@cast), sortörés a bekezdésen belül, és a hosszú fejezet olvasás közbeni
// kérdései (?>, lásd extraJson). A V13.176 pilotjának lib.mjs-éből és qa.mjs-éből
// (a pilot anyaga a fejlesztői ág előzményeiben: 4226c40, pilot-v176/). A tools/build-reading.mjs és a
// tests/reading-data.test.js használja; a böngészős rész (tagolás, nézetek) a js/reading/text.js.
//
// Az ellenőrzés három pillére (a felhasználó szabályai, 2026-12-13):
// 1. A szó szintjét az első kifejezett tanítási helye adja: a Dekiru 1 szólistái (1–24. lecke) = N5, a Dekiru 2
//    szólistái (25–48. lecke) = N4. A JLPT-címke csak metaadat.
// 2. Ha a szó nincs leckéhez rendelve, szómagyarázat kell, vagy leckére hivatkozó, indokolt kivétel.
// 3. A kandzsik szintje külön marad: a kandzsiadat JLPT-szintje szerint.
// És (2026-12-16): a leckében nem tanított jelentésben álló kanaszó (UNTAUGHT_SENSES) szómagyarázatot kér.
//
// Olvasmányok 2.0 (docs/OLVASMANYOK-2.md; döntés: 2026-12-23): az új szövegek forrása „@format 2”. Ezeknél a 2. pont
// enyhébb (kártyával bíró, lecke nélküli N5 és N4 szó is lehet), és több a kötelező adat: témakör, eredet, lektoráltság,
// tulajdonnevek (@name), kézzel ellenőrzött szókártya-hozzárendelés (@card), válaszmagyarázat, 3–6 kérdés, hossz a
// szint sávjában, és a ragozott alak meg a szótári alak egyezése. A szabályok a fájl végén (2.0). A régi formátumú
// szövegekre semmi nem változik, a JSON-juk betűre a régi.
// N3 (2.0, harmadik adag): csak az új formátumban. A szó kártyája N3-as is lehet; a szint fölötti kandzsi állandó
// furiganát kap (a JSON ruby listája, lásd rubyList); a nyelvtani elem (@phrase) nem szókincs; a jegyzet az N3
// nyelvtanra (grammar_n3.js) is hivatkozhat.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUNC, LINE, NO_SPACE_AFTER, PUNCT, RUBY, isWord, kanaView, kanjiView, lemmaOf, lengthLabel, surf } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ── Az app adatai ─────────────────────────────────────── */
const ctx = {}; vm.createContext(ctx);
let src = readFileSync(path.join(ROOT, 'kanji_data.js'), 'utf8') + '\n';
for (const f of ['japanese_words.js', 'dekiru.js', 'dekiru2.js', 'jlpt_n3_words.js']) src += readFileSync(path.join(ROOT, f), 'utf8') + '\n';
src += ';this.KD=KANJI_DATA;this.ALL=[...JAPANESE_WORDS,...N3_WORDS,...DEKIRU_2_WORDS];for(let i=1;i<=60;i++){try{this.ALL.push(...eval("DEKIRU_L"+i))}catch(e){}}';
vm.runInContext(src, ctx);
const LV = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
export const KANJI = new Map(ctx.KD.map(k => [k.kanji, k]));
export const ALL_WORDS = ctx.ALL;
const SLASH_KANA = [...new Set(ctx.ALL.map(w => w.kana))].filter(k => k.includes('/'));
// kana → a legalacsonyabb JLPT-szint (csak azt mondja meg, szó-e; a perjeles alakok mindkét fele külön szó)
export const VOCAB = new Map();
ctx.ALL.forEach(w => { const o = LV[w.jlpt] || 9; for (const k of w.kana.split('/')) if (!VOCAB.has(k) || VOCAB.get(k) > o) VOCAB.set(k, o); });

/* ── Szókincs-szint: a LexiLearn saját leckéi ── */
const LESSON = new Map(); // kana → az első lecke száma
ctx.ALL.forEach(w => { if (!w.lesson?.length) return; const l = Math.min(...w.lesson); for (const k of w.kana.split('/')) if (!LESSON.has(k) || LESSON.get(k) > l) LESSON.set(k, l); });
export const LESSON_EXCEPTIONS = {
  ありがとう: { lesson: 1, why: 'ありがとうございます, az 1. lecke kifejezései között' },
  こんにちは: { lesson: 1, why: 'köszönés, az 1. lecke magyarázza' },
  ぜんぶ: { lesson: 4, why: 'ぜんぶで, a 4. lecke magyarázza' },
  もういちど: { lesson: 10, why: 'もう一度言ってください (10. lecke), もう一度 magyarázattal (23. lecke)' },
  つもり: { lesson: 14, why: '～つもりです, a 14. lecke nyelvtani pontja' },
  つぎ: { lesson: 21, why: '次に (21. lecke; a szólistában つぎに)' },
  // V13.178 (döntés: 2026-12-17; az おかげ új javaslat, a technikai ellenőrzés kapujában jóváhagyásra)
  すみません: { lesson: 1, why: 'az 1. lecke kifejezései között (Elnézést)' },
  よろしく: { lesson: 1, why: 'どうぞ よろしく おねがいします, az 1. lecke kifejezései között', hu: 'szíves üdvözlet, jóindulatot kérő kifejezés' },
  さいご: { lesson: 10, why: 'まず… それから… 最後に… (10. lecke, 8. pont; újra: 37. lecke, 5. pont)' },
  なさる: { lesson: 38, why: 'なさいます, a 38. lecke tiszteleti igéi között (3. pont)', hu: 'tesz, csinál (tiszteleti)' },
  おかげ: { lesson: 24, why: 'A のおかげで, a 24. lecke nyelvtani pontja (7. pont; újra: 37. lecke, 6. pont)' }
};
/* Nem tanított jelentések (jelentés-ellenőrzés, 2026-12-13; döntés 2026-12-16).
   A vocabLevel a kana alapján keres, így egy nem tanított szó, amelynek ugyanaz a kanája, mint egy
   tanítottnak, a tanított szó leckéje alapján átmenne. Az itt felsorolt kanaszavaknak van leckében
   nem tanított jelentése: szómagyarázat nélkül hiba. Ha a szöveg a tanított jelentésben használja,
   a SENSE_EXCEPTIONS-be kell szövegenkénti, indokolt kivétel. Új szövegnél a tools/reading-senses.mjs
   listájának kézi átnézése a technikai ellenőrzés kötelező lépése: onnan bővül ez a lista. */
export const UNTAUGHT_SENSES = {
  いつか: { taught: 'ötödike, öt nap (5. lecke)', untaught: 'egyszer, valamikor' },
  なくなる: { taught: 'eltűnik, megsemmisül (25. lecke)', untaught: 'meghal (亡くなる)' },
  おく: { taught: 'letesz (21. lecke)', untaught: 'valaminek a belső, hátsó része (奥)' },
  // V13.178: a szókincsben ezen a kanán csak egy másik szó van (居間, 火), a szólap annak a jelentését mutatná
  いま: { taught: 'nappali (居間, 2. lecke)', untaught: 'most (今)' },
  ひ: { taught: 'tűz (火, 20. lecke)', untaught: 'nap (日)' }
};
// szöveg-azonosító → { kana: indoklás }; jelenleg egyik szöveg sem használja a tanított jelentést
export const SENSE_EXCEPTIONS = {};
const lessonLv = l => (l <= 24 ? 1 : l <= 48 ? 2 : 9);
export function vocabLevel(lemma) {
  const l = LESSON.get(lemma) ?? LESSON_EXCEPTIONS[lemma]?.lesson;
  return l ? { lv: lessonLv(l), lesson: l, exception: !LESSON.has(lemma) } : null;
}

/* ── Szerzői jegyzet → JSON ────────────────────────────────
   @id, @type, @jlpt, @title, @titleHu, @lead, @gloss szó = magyarázat
   @cast név = magyar név               (V13.178, párbeszéd: a beszélők; a név furiganával is állhat)
   @format 2, @topic, @origin, @review  (2.0: új formátum, témakör, eredet, lektoráltság)
   @name név = magyarázat               (2.0: tulajdonnév; a lapon szómagyarázat, a fedettségbe nem számít)
   @phrase につれて = ahogy …            (2.0, N3: nyelvtani elem a PHRASES listájából; a lapon magyarázat, nem szókincs)
   # c1 | 漢字[かな]cím | magyar cím      (fejezet; rövid szövegnél cím nélkül: "# c1")
   p1: egység egység まっていました{まつ} 五十年[ごじゅうねん]{#} 。
   p2 マリア: egység …                   (V13.178, párbeszéd: a bekezdés beszélője; beszélő nélkül elbeszélés)
   = magyar fordítás
   A bekezdésben az önálló „/” egység sortörés (V13.178; a JSON-ban "\n", lásd text.js LINE). A fordításban a
   szóközök közti „ / ” a sortörés (a JSON-ban "\n"); ha van, ugyanannyi, mint a japánban.                          */
// Egy szóegység a forrás egy tagjából: 漢字[かな] | まっていました{まつ} | / (sortörés)
const unitOf = tok => {
  if (tok === '/') return LINE;
  const m = tok.match(/^(.*)\{(.+)\}$/);
  return m ? [m[1], m[2]] : tok;
};
export function parseNote(text) {
  const t = { chapters: [], gloss: {}, cast: [], names: [], phrases: [] };
  let ch = null, para = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('@')) {
      const [, key, val] = line.match(/^@(\w+)\s+(.*)$/);
      if (key === 'gloss') { const [w, g] = val.split(/\s+=\s+/); t.gloss[w.trim()] = g.trim(); }
      else if (key === 'name') { const [w, g = ''] = val.split(/\s+=\s+/); t.gloss[w.trim()] = g.trim(); t.names.push(w.trim()); }
      else if (key === 'phrase') { const [w, g = ''] = val.split(/\s+=\s+/); t.gloss[w.trim()] = g.trim(); t.phrases.push(w.trim()); }
      else if (key === 'format') t.format = Number(val);
      else if (key === 'cast') { const [name, hu = ''] = val.split(/\s+=\s+/); t.cast.push({ name: name.trim(), hu: hu.trim() }); }
      else t[key] = val.trim();
    } else if (line.startsWith('#')) {
      const [id, title, titleHu] = line.slice(1).split('|').map(s => s.trim());
      ch = { id, ...(title ? { title, titleHu } : {}), paras: [] };
      t.chapters.push(ch);
    } else if (/^p\d+(\s+[^\s:]+)?:/.test(line)) {
      const [, id, sp, body] = line.match(/^(p\d+)(?:\s+([^\s:]+))?:\s*(.*)$/);
      const w = body.split(/\s+/).filter(Boolean).map(unitOf);
      para = { id, ...(sp ? { sp } : {}), w, hu: '' };
      ch.paras.push(para);
    } else if (line.startsWith('=')) {
      para.hu = (para.hu ? para.hu + ' ' : '') + line.slice(1).trim();
    } else throw new Error(`Értelmezhetetlen sor: ${line}`);
  }
  // V13.178: a fordítás sortörése (a hat régi szöveg fordításában nincs „ / ”, így azok JSON-ja nem változik)
  for (const c of t.chapters) for (const p of c.paras) if (p.hu.includes('/')) p.hu = p.hu.split(/\s+\/\s+/).join('\n');
  if (!Object.keys(t.gloss).length) delete t.gloss;
  if (!t.cast.length) delete t.cast;
  if (!t.names.length) delete t.names;
  if (!t.phrases.length) delete t.phrases;
  return t;
}
// A reading/<id>.json tartalma (a mezők sorrendje rögzített; a cast V13.178 óta, csak párbeszédben)
export function textJson(t) {
  const { id, type, jlpt, title, titleHu, lead, chapters, gloss, cast, names, phrases, format, topic, origin, review } = t;
  const ruby = rubyList(t);
  return { id, type, jlpt, title, titleHu, lead, ...(format ? { format, topic, origin, review } : {}), chapters,
    ...(gloss ? { gloss } : {}), ...(cast ? { cast } : {}), ...(names ? { names } : {}), ...(phrases ? { phrases } : {}), ...(ruby.length ? { ruby } : {}) };
}

/* ── Olvasat levezetése a kandzsiadatból ───────────────── */
const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const DAK = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const HAN = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
function variants(r) {
  const out = new Set([r]);
  if (DAK[r[0]]) out.add(DAK[r[0]] + r.slice(1));
  if (HAN[r[0]]) out.add(HAN[r[0]] + r.slice(1));
  for (const x of [...out]) if (x.length > 1 && /[つちくき]$/.test(x)) out.add(x.slice(0, -1) + 'っ');
  return out;
}
const readingsOf = ch => {
  const k = KANJI.get(ch); if (!k) return null;
  return [...(k.onyomi || '').split(/[・、,\s]+/), ...(k.kunyomi || '').split(/[・、,\s]+/)].filter(Boolean).map(hira).flatMap(r => [...variants(r)]);
};
/* Az N2-es és N1-es kandzsik kun olvasata az adatban a teljes szótári alak (減: へる, 短: みじかい), az alsóbb szinteké a tő.
   Ezeknél az utolsó kandzsi olvasata a szótári alak eleje is lehet, ha a szövegben utána álló kana (next) az elhagyott rész
   folytatása: 減[へ]る, 減[へ]らす, 短[みじか]く; de 減[へ]く, 減[へる] és 短[みじ]かい hiba. Az elhagyott rész egy kana, ～る vagy
   しい lehet; ami ennél hosszabb (暖[あたた]かい), indokolt kivétel. Az N5-ös és N4-es szövegekben ilyen kandzsi nincs. */
const okurigana = (cut, next) => next !== '' && (cut === 'い' ? 'いくかけさそ'.includes(next)
  : /^(.|.る|しい)$/.test(cut) && (next === cut[0] || Object.values(ROW).some(r => r.includes(cut[0]) && r.includes(next)))); // 預[あず]ける és 預[あず]かる
const cutKun = (ch, rest, next) => LV[KANJI.get(ch)?.jlpt] > LV.N3
  && (KANJI.get(ch).kunyomi || '').split(/[・、,\s]+/).map(hira).some(r => rest && r.startsWith(rest) && r !== rest && okurigana(r.slice(rest.length), next));
export function derivable(kanji, reading, next = '') {
  const chars = [...kanji];
  const go = (i, rest) => {
    if (i === chars.length) return rest === '';
    const rs = readingsOf(chars[i]); if (!rs) return false;
    return rs.some(r => r && rest.startsWith(r) && go(i + 1, rest.slice(r.length))) || (i === chars.length - 1 && cutKun(chars[i], rest, next));
  };
  return go(0, reading);
}
// Egy furiganás rész olvasata a kandzsiadatból levezethető-e (m: a RUBY találata az s szövegben), vagy indokolt kivétel
const readingOk = (m, s) => derivable(m[1], m[2], s[m.index + m[0].length] || '') || Boolean(READING_EXCEPTIONS[m[0]]);
// Kézzel írt kivételek (jukujikun és a kandzsiadatban hiányzó olvasatok), indoklással
export const READING_EXCEPTIONS = {
  '今日[きょう]': 'jukujikun (ma)',
  '一人[ひとり]': 'jukujikun (egy ember)',
  '二人[ふたり]': 'jukujikun (két ember)',
  '日本[にほん]': 'a 日 olvasata itt に (ニチ rövidül)',
  '日本語[にほんご]': 'a 日 olvasata itt に',
  '来[き]': 'a くる ige ます- és て-töve, a kandzsiadatban csak く',
  '話[はなし]': 'főnév (はなし), a kandzsiadatban csak はな',
  '切手[きって]': 'a 手 olvasata itt って (kettőzés)',
  // V13.178: a dátumok rendhagyó olvasata (5. lecke, 6. pont) és a くる ige ない-töve
  '一日[ついたち]': 'dátum: a hónap első napja (5. lecke, 6. pont)',
  '三日[みっか]': 'dátum: a hónap harmadik napja (5. lecke, 6. pont)',
  '七日[なのか]': 'dátum: a hónap hetedik napja (5. lecke, 6. pont)',
  '来[こ]': 'a くる ige ない-töve, a kandzsiadatban csak く',
  // N3 (2.0, harmadik adag)
  '昨日[きのう]': 'jukujikun (tegnap)',
  '四日[よっか]': 'dátum: a hónap negyedik napja (5. lecke, 6. pont)',
  '仲間[なかま]': 'a 間 olvasata itt ま, a kandzsiadatban nincs',
  '校舎[こうしゃ]': 'a 舎 (しゃ) nincs a kandzsiadatban',
  '八十歳[はちじゅっさい]': 'a 十 olvasata itt じゅっ (kettőzés)',
  '明[あ]': 'a 明かり olvasata あかり, a kandzsiadatban a tő あか',
  '建物[たてもの]': 'a 建てる töve okurigana nélkül (たてもの)',
  '間違[まちが]': 'a 間 olvasata itt ま, a kandzsiadatban nincs',
  '部屋[へや]': 'jukujikun (szoba)',
  '時計[とけい]': 'jukujikun (óra)',
  '物置[ものおき]': 'a 置く töve okurigana nélkül (ものおき)',
  '兄[にい]': 'megszólítás: 兄さん (にいさん)'
};

/* ── A tartalmi ellenőrzés ─────────────────────────────── */
// V13.178: levél, párbeszéd, hirdetmény, napló
export const TYPES = ['story', 'news', 'serial', 'letter', 'dialogue', 'notice', 'diary', 'article']; // article: ismertető (2.0)
// A több fejezetes műfajok legkisebb fejezetszáma; ezek fejezeteinek címe van (a levél címzettje, a napló dátuma).
// A többi műfaj pontosan egy fejezet.
export const MULTI_CHAPTER = { serial: 2, letter: 1, diary: 1 };
export const LENGTH = lengthLabel;
export const GLOSS_MAX = 0.1;

/* V13.178: a párbeszéd beszélői. A @cast sorai a beszélők (japán név, furiganával is; magyar név); a bekezdés
   beszélője (sp) a cast egyik neve. Beszélő nélküli bekezdés elbeszélés (döntés: 2026-12-17). Beszélő és cast
   csak párbeszédben áll; legalább két beszélő van, és mindegyik megszólal.                              */
function castProblems(t) {
  const out = [];
  const names = (t.cast || []).map(c => c.name);
  if (t.type === 'dialogue') { if (names.length < 2) out.push(`a párbeszédnek legalább két beszélője legyen (@cast): ${names.length}`); }
  else if (t.cast) out.push(`beszélők (@cast) csak párbeszédben: ${names.join(', ')}`);
  if (new Set(names).size !== names.length) out.push(`ismétlődő beszélő: ${names.join(', ')}`);
  for (const c of t.cast || []) {
    if (!c.name || !c.hu) out.push(`beszélő japán vagy magyar név nélkül: ${c.name || '?'}`);
    else if (HU_BAD.test(c.hu)) out.push(`gondolatjel, felkiáltójel vagy emodzsi: beszélő ${c.name}`);
  }
  const spoken = new Set();
  for (const c of t.chapters) for (const p of c.paras) {
    if (!p.sp) continue;
    if (t.type !== 'dialogue') out.push(`beszélő csak párbeszédben: ${c.id}/${p.id}`);
    else if (!names.includes(p.sp)) out.push(`ismeretlen beszélő: ${p.sp} (${c.id}/${p.id})`);
    spoken.add(p.sp);
  }
  if (t.type === 'dialogue') for (const n of names) if (!spoken.has(n)) out.push(`a beszélő nem szólal meg: ${n}`);
  return out;
}

export function checkText(t) {
  const errors = [], notes = [];
  const lvl = LV[t.jlpt];
  if (!/^n[345]-[a-z0-9-]+$/.test(t.id || '')) errors.push(`azonosító: ${t.id}`);
  if (!TYPES.includes(t.type)) errors.push(`műfaj: ${t.type}`);
  if (!['N5', 'N4', 'N3'].includes(t.jlpt)) errors.push(`szint: ${t.jlpt}`);
  if (t.jlpt === 'N3' && !isV2(t)) errors.push('N3-as szöveg csak az új formátumban (@format 2)');
  for (const k of ['title', 'titleHu', 'lead']) if (!t[k]) errors.push(`hiányzik: ${k}`);
  const multi = MULTI_CHAPTER[t.type];
  if (multi ? t.chapters.length < multi : t.chapters.length !== 1) errors.push(`fejezetszám: ${t.chapters.length}`);
  errors.push(...castProblems(t));
  const chIds = new Set();
  let words = 0;
  const contentSet = new Set(), glossedSet = new Set();
  const v2 = isV2(t), unlisted = new Set();
  const kanjiSet = new Set(), bad = { level: [], reading: [], loose: [], vocab: [], sense: [] };
  const texts = [t.title, ...(t.cast || []).map(c => c.name), ...t.chapters.flatMap(c => [c.title || '', ...c.paras.flatMap(p => p.w.map(surf))])];
  for (const s of texts) {
    const loose = s.replace(RUBY, '').match(/[㐀-鿿々]/g); if (loose) bad.loose.push(s);
    if (/[[\]]/.test(s.replace(RUBY, ''))) bad.loose.push(s);
    for (const m of s.matchAll(RUBY)) {
      [...m[1]].forEach(c => {
        kanjiSet.add(c);
        if (!aboveLevel(c, lvl)) return;
        // N3 (D3 döntés): a szint fölötti kandzsi állandó furiganát kap (rubyList); a címekben, ahol nincs furigana, hiba
        if (t.jlpt !== 'N3' || s === t.title || t.chapters.some(x => x.title === s)) bad.level.push(`${c}(${KANJI.get(c)?.jlpt || '?'})`);
      });
      if (!readingOk(m, s)) bad.reading.push(m[0]);
    }
  }
  for (const c of t.chapters) {
    if (chIds.has(c.id) || !/^c\d+$/.test(c.id)) errors.push(`fejezet-azonosító: ${c.id}`); chIds.add(c.id);
    if (multi && !(c.title && c.titleHu)) errors.push(`fejezetcím: ${c.id}`);
    const pIds = new Set();
    if (!c.paras.length) errors.push(`üres fejezet: ${c.id}`);
    for (const p of c.paras) {
      if (pIds.has(p.id) || !/^p\d+$/.test(p.id)) errors.push(`bekezdés-azonosító: ${c.id}/${p.id}`); pIds.add(p.id);
      if (!p.w.length || !p.hu) errors.push(`üres bekezdés vagy fordítás: ${c.id}/${p.id}`);
      // V13.178: a sortörés két sor között áll, nem a bekezdés elején vagy végén, és nem kettesével
      if (p.w[0] === LINE || p.w[p.w.length - 1] === LINE || p.w.some((u, i) => u === LINE && p.w[i + 1] === LINE)) errors.push(`sortörés a bekezdés elején, végén vagy kettesével: ${c.id}/${p.id}`);
      // a fordítás sortörése: nincs, vagy ugyanannyi, mint a japánban; magányos „/” (a sor elején vagy végén) nincs
      const huBreaks = (p.hu.match(/\n/g) || []).length, jaBreaks = p.w.filter(u => u === LINE).length;
      if (huBreaks && huBreaks !== jaBreaks) errors.push(`a fordítás sortörése (${huBreaks}) nem egyezik a japánéval (${jaBreaks}): ${c.id}/${p.id}`);
      if (/(^|\s)\/(\s|$)/.test(p.hu)) errors.push(`magányos „/” a fordításban: ${c.id}/${p.id}`);
      for (const u of p.w) {
        if (!isWord(u)) continue;
        words++;
        const s = surf(u);
        const lemma = Array.isArray(u) ? u[1] : kanaView(s);
        if (lemma === '#') continue; // szám + számláló
        if (Array.isArray(u) && /[^ぁ-ゖァ-ヺー]/.test(lemma)) errors.push(`szótári alak nem kana: ${lemma}`);
        if (FUNC.has(lemma)) continue;
        if (v2 && t.names?.some(n => n === kanjiView(s) || n === lemma)) continue; // 2.0: a tulajdonnév nem szókincs
        if (v2 && t.phrases?.includes(lemma)) { // 2.0, N3: a nyelvtani elem sem az
          if (PHRASES[lemma] && !PHRASES[lemma].form.test(kanaView(s))) errors.push(`a nyelvtani elem alakja: ${kanjiView(s)}→${lemma} (${c.id}/${p.id})`);
          continue;
        }
        contentSet.add(lemma);
        if (v2 && Array.isArray(u) && !fitsLemma(kanaView(s), lemma)) errors.push(`a ragozott alak nem illik a szótári alakhoz: ${kanjiView(s)}→${lemma} (${c.id}/${p.id})`);
        const v = vocabLevel(lemma);
        const g = t.gloss?.[kanjiView(s)] || t.gloss?.[lemma];
        if (g) { glossedSet.add(lemma); continue; }
        if (UNTAUGHT_SENSES[lemma] && !SENSE_EXCEPTIONS[t.id]?.[lemma]) bad.sense.push(`${kanjiView(s)}→${lemma} (${c.id}/${p.id}; a lecke: ${UNTAUGHT_SENSES[lemma].taught})`);
        if (v2 && !v && plainCard(lemma, lvl)) { unlisted.add(lemma); continue; }
        if (!v || v.lv > lvl) bad.vocab.push(`${kanjiView(s)}→${lemma} (${v ? `${v.lesson}. lecke` : 'nincs leckében'})`);
      }
    }
  }
  if (bad.loose.length) errors.push(`zárójel nélküli kandzsi vagy hibás jelölés: ${bad.loose.join(' / ')}`);
  if (bad.level.length) errors.push(`szint feletti kandzsi: ${[...new Set(bad.level)].join(' ')}`);
  if (bad.reading.length) errors.push(`nem levezethető olvasat: ${[...new Set(bad.reading)].join(' ')}`);
  if (bad.vocab.length) errors.push(`a szint leckéiben nincs, szómagyarázat nélkül: ${[...new Set(bad.vocab)].join(' ')}`);
  if (bad.sense.length) errors.push(`nem tanított jelentés lehet, szómagyarázat vagy indokolt kivétel nélkül: ${[...new Set(bad.sense)].join(' ')}`);
  // Az いい és a よい egy kártya (いい/よい), ezért egy szó: a szám így egyezik a fedettségével (reading-cards.mjs contentWords)
  const oneCard = k => SLASH_KANA.find(x => x.split('/').includes(k)) || k;
  const content = new Set([...contentSet].map(oneCard)).size, glossed = glossedSet.size;
  const share = content ? glossed / content : 0;
  if (share > GLOSS_MAX) errors.push(`gloss aránya ${Math.round(share * 100)}% (legfeljebb 10%)`);
  const n3 = [...contentSet].filter(k => VOCAB.get(k) === LV.N3 && !glossedSet.has(k));
  if (v2) errors.push(...formatProblems(t, words, content, unlisted, n3));
  if (unlisted.size) notes.push(`lecke nélküli, kártyás szó: ${[...unlisted].map(k => `${k} (${plainCard(k, lvl).jlpt})`).join(', ')}`);
  if (t.jlpt === 'N3') notes.push(`N3-as szó: ${n3.length} (${Math.round((100 * n3.length) / content)}%): ${n3.join(', ')}`);
  notes.push(`${words} szó (${LENGTH(words)}), ${content} különböző tartalmi szó, ${glossed} szómagyarázattal (${Math.round(share * 100)}%), ${kanjiSet.size} kandzsi`);
  return { errors, notes, words, kanji: kanjiSet.size, glossed: [...glossedSet] };
}

// Egy bekezdés (vagy fejezet) szavainak száma a checkText szabályával (a szám és számláló is egy szó)
export const wordCount = units => units.filter(isWord).length;

/* ── A kana nézet egyértelműsítése (a build számolja, a reading_index.js ks mezője) ──
   Ha a partikula hozzátapadása után a tag egy másik szónak hangzana (ほん+や → ほんや, mint 本屋), vagy három
   azonos kana kerülne egymás mellé (はは+は → ははは), a partikula külön áll. */
export function kanaSplits(units) {
  const out = []; let cur = null;
  units.forEach((u, i) => {
    const k = kanaView(surf(u)), l = lemmaOf(u);
    if (PUNCT.test(k)) { cur = null; return; }
    if (!FUNC.has(l) || !cur) { cur = { s: k, lemma: l }; return; }
    const cand = cur.s + k;
    const triple = /(.)\1\1/.test(cur.s.slice(-2) + k.slice(0, 2));
    const word = VOCAB.has(cand) && cand !== cur.lemma;
    if (triple || word) {
      out.push({ i, from: cand, to: `${cur.s} ${k}`, why: triple ? 'három azonos kana egymás mellett' : `a ${cand} önálló szó is` });
      cur = { s: k, lemma: l };
    } else cur.s = cand;
  });
  return out;
}
// Téves egyértelműsítés esetére indokolt kivételek (szöveg/fejezet/bekezdés → index → indoklás); most üres
export const KANA_JOIN_OK = {};

/* ══════════════════════════════════════════════════════════
   V13.177: a kiegészítő réteg (reading-src/extra/<ugyanaz a név>.txt)
   A jóváhagyott szövegek forrása változatlan marad; a szóinformáció jelentésválasztásai, a nyelvtani
   megjegyzések és a szövegértési kérdések külön fájlban vannak. A build a szöveg JSON-jának végére három
   kulcsot ír (vocab, notes, questions); ezek nélkül a JSON betűre a V13.176-os.

   @text <a szöveg azonosítója>
   @sense c1/p2 いる 3                  jelentésválasztás: bekezdés (vagy * = az egész szöveg), szótári alak, a lecke
   @sense c1/p1 できる 21 | megnyílik    ahol a lecke jelentése mellé pontosítás kell, az „itt:” sora
   == c1/p3 | cím                       nyelvtani megjegyzés a bekezdéshez; utána:
   text: magyarázat                     (több sor egybefűzve; japán rész furiganával: 食[た]べました)
   ref: szerkezet l12 0 | Közvetlen stílus    hivatkozás a lecke egy pontjára (szerepe: szerkezet | kapcsolodo |
                                              ellenpelda; a lecke, a pont sorszáma, a pont címe ellenőrzésre)
   ref: szerkezet n3-valtozas 0 | ～につれて   N3-as szövegben az N3 nyelvtan (grammar_n3.js) egy pontjára; az ex: is lehet ilyen
   ref: szo l21 できる                  hivatkozás a lecke szólistájának egy szavára
   ex: l23 5 0 | コーヒーを… = Parancsol még egy csésze kávét?   a lecke példája (lecke, pont, példa; a build ellenőrzi)
   ex: 「 かさ が ない の ？ 」 = „Nincs esernyőd?”                saját példa szóegységekkel (szintellenőrzéssel)
   ? c1/p4 | kérdés                     szövegértési kérdés; a bekezdés az, amelyben a válasz áll (c1/p4-p5: több)
   ?> c1/p4 | kérdés                    V13.178: olvasás közbeni kérdés, a bekezdés (tartománynál az utolsó) után áll;
                                        csak hosszú fejezetben (lásd LONG_CHAPTER, INLINE)
   + helyes válasz
   - rossz válasz                       (legalább kettő)
   = magyarázat                         2.0: miért ez a jó válasz; idézi a szöveget 「…」 között (furiganával is)
   @card おきる = 起きる | felkel         2.0: a szó, ahogy itt értjük (írásmód) | a jelentése, ahogy a szókártyán áll;
                                        szómagyarázatos szónál azt jelenti: a kártya ugyanez a szó, tehát számít
   @other いま = 今 | nappali             2.0: szómagyarázatos szó, amelynek a kanáján más szó kártyája áll (nem számít)
   ══════════════════════════════════════════════════════════ */
const ctxC = {}; vm.createContext(ctxC);
vm.runInContext(readFileSync(path.join(ROOT, 'course_index.js'), 'utf8') + ';this.C=COURSE_INDEX;', ctxC);
export const COURSE = new Map(ctxC.C.map(l => [l.id, l]));
// Az N3 nyelvtan témakörei (grammar_n3.js) ugyanilyen egységként: n3-valtozas → { points: [{ pattern, ex }] }
const ctxG = {}; vm.createContext(ctxG);
vm.runInContext(readFileSync(path.join(ROOT, 'grammar_n3.js'), 'utf8') + ';this.G=GRAMMAR_N3;', ctxG);
export const GRAMMAR = new Map(ctxG.G.map(g => [`n3-${g.id}`, g]));
const grammarUnit = id => COURSE.get(id) || GRAMMAR.get(id);

export const NOTE_ROLES = ['szerkezet', 'kapcsolodo', 'ellenpelda', 'szo'];
export const QUESTION_MIN = 2; // fejezetenként legalább ennyi kérdés
/* V13.178 (döntés: 2026-12-17, D és E pont): hosszú a fejezet, ha legalább 200 szava vagy 10 bekezdése van. A hosszú
   fejezetnek legalább 4 kérdése van, ebből 1–3 olvasás közbeni (a szerző jelöli: ?>), egymástól legalább 4 bekezdésnyire,
   és egyik sem az utolsó bekezdés után (ott már a fejezet végi kérdések jönnek). Rövid fejezetben nincs ilyen kérdés. */
export const LONG_CHAPTER = { words: 200, paras: 10 };
export const LONG_QUESTION_MIN = 4;
export const INLINE = { min: 1, max: 3, gap: 4 };
export const isLongChapter = c => wordCount(c.paras.flatMap(p => p.w)) >= LONG_CHAPTER.words || c.paras.length >= LONG_CHAPTER.paras;
export const HU_BAD = /[—!]|\p{Extended_Pictographic}/u; // a magyar szövegekben nincs gondolatjel, felkiáltójel és emodzsi

// A szóegységek egy sorból (a parseNote bekezdés-sorával azonos szabály: szóköz, a szótári alak {}-ben)
export const unitsOf = body => body.split(/\s+/).filter(Boolean).map(unitOf);

export function parseExtra(text) {
  const x = { text: null, senses: [], cards: [], others: [], notes: [], questions: [] };
  let note = null, q = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    let m;
    if ((m = line.match(/^@text\s+(\S+)$/))) x.text = m[1];
    else if ((m = line.match(/^@sense\s+(\*|c\d+\/p\d+)\s+(\S+)\s+(\d+)(?:\s*\|\s*(.+))?$/))) x.senses.push({ where: m[1], lemma: m[2], l: Number(m[3]), ...(m[4] ? { here: m[4].trim() } : {}) });
    else if ((m = line.match(/^@card\s+(\S+)\s+=\s+(\S+)\s+\|\s+(.+)$/))) x.cards.push({ lemma: m[1], writing: m[2], hu: m[3].trim() });
    else if ((m = line.match(/^@other\s+(\S+)\s+=\s+(\S+)\s+\|\s+(.+)$/))) x.others.push({ lemma: m[1], writing: m[2], hu: m[3].trim() });
    else if ((m = line.match(/^==\s*(c\d+\/p\d+)\s*\|\s*(.+)$/))) { note = { where: m[1], title: m[2].trim(), text: '', refs: [], ex: [] }; x.notes.push(note); q = null; }
    else if (note && (m = line.match(/^text:\s*(.+)$/))) note.text = (note.text ? note.text + ' ' : '') + m[1].trim();
    else if (note && (m = line.match(/^ref:\s*(szerkezet|kapcsolodo|ellenpelda)\s+([lk]\d+|n3-[a-z]+)\s+(\d+)\s*\|\s*(.+)$/))) note.refs.push({ role: m[1], unit: m[2], point: Number(m[3]), title: m[4].trim() });
    else if (note && (m = line.match(/^ref:\s*szo\s+([lk]\d+)\s+(\S+)$/))) note.refs.push({ role: 'szo', unit: m[1], word: m[2] });
    else if (note && (m = line.match(/^ex:\s*([lk]\d+|n3-[a-z]+)\s+(\d+)\s+(\d+)\s*\|\s*(.+?)\s+=\s+(.+)$/))) note.ex.push({ ja: m[4].trim(), hu: m[5].trim(), src: { unit: m[1], point: Number(m[2]), i: Number(m[3]) } });
    else if (note && (m = line.match(/^ex:\s*(.+?)\s+=\s+(.+)$/))) note.ex.push({ w: unitsOf(m[1]), hu: m[2].trim() });
    else if ((m = line.match(/^\?(>?)\s*(c\d+)\/(p\d+)(?:-(p\d+))?\s*\|\s*(.+)$/))) {
      q = { c: m[2], p: m[3], ...(m[4] ? { to: m[4] } : {}), q: m[5].trim(), right: [], wrong: [], ...(m[1] ? { inline: true } : {}) };
      x.questions.push(q); note = null;
    } else if (q && (m = line.match(/^([+-])\s*(.+)$/))) (m[1] === '+' ? q.right : q.wrong).push(m[2].trim());
    else if (q && (m = line.match(/^=\s*(.+)$/))) q.why = (q.why ? q.why + ' ' : '') + m[1].trim();
    else throw new Error(`Értelmezhetetlen sor a kiegészítő rétegben: ${line}`);
  }
  return x;
}

// A szótári alak tanított jelentései a leckék szólistáiból: [{ l, hu }], leckeszám szerint
const LESSON_SENSES = new Map();
ctx.ALL.forEach(w => {
  if (!w.lesson?.length) return;
  const l = Math.min(...w.lesson);
  for (const k of w.kana.split('/')) {
    const list = LESSON_SENSES.get(k) || [];
    const same = list.find(s => s.hu === w.hu);
    if (same) same.l = Math.min(same.l, l); else list.push({ l, hu: w.hu });
    LESSON_SENSES.set(k, list);
  }
});
for (const list of LESSON_SENSES.values()) list.sort((a, b) => a.l - b.l);
export const lessonSenses = lemma => LESSON_SENSES.get(lemma) || [];
// A leckéhez nem rendelt, kivétellel elfogadott szavak jelentése (pl. ありがとう): a szókincs első bejegyzése
const plainMeaning = lemma => ctx.ALL.find(w => w.kana.split('/').includes(lemma))?.hu || null;

// A furigana olvasata és a zárójel nélküli kandzsi egy magyarázó szövegben (megjegyzés, példa)
function rubyProblems(s) {
  const out = [];
  if (/[㐀-鿿々]/.test(s.replace(RUBY, ''))) out.push(`zárójel nélküli kandzsi: ${s}`);
  for (const m of s.matchAll(RUBY)) if (!readingOk(m, s)) out.push(`nem levezethető olvasat: ${m[0]}`);
  return out;
}

// Egy saját példa szóegységeinek ellenőrzése a szöveg szintjén (kandzsi, olvasat, szókincs, nem tanított jelentés)
function checkExampleUnits(w, lvl, v2 = false, phrases = []) {
  const out = [];
  for (const u of w) {
    if (!isWord(u)) continue;
    const s = surf(u);
    out.push(...rubyProblems(s));
    for (const m of s.matchAll(RUBY)) [...m[1]].forEach(c => { if (aboveLevel(c, lvl) && lvl < LV.N3) out.push(`szint feletti kandzsi: ${c}`); });
    const lemma = Array.isArray(u) ? u[1] : kanaView(s);
    if (lemma === '#' || FUNC.has(lemma) || phrases.includes(lemma)) continue;
    const v = vocabLevel(lemma);
    if ((!v && !(v2 && plainCard(lemma, lvl))) || v?.lv > lvl) out.push(`a szint leckéiben nincs: ${lemma}`);
    if (UNTAUGHT_SENSES[lemma]) out.push(`nem tanított jelentés lehet: ${lemma}`);
  }
  return out;
}

// A saját példa megjelenített alakja: a kana nézet tagolása (mondatrészek szóközzel), a furigana megmarad
export function exampleJa(w) {
  let out = '';
  w.forEach(u => {
    const s = surf(u), l = lemmaOf(u);
    const content = !PUNCT.test(kanaView(s)) && !FUNC.has(l);
    if (content && out && !NO_SPACE_AFTER.test(out)) out += ' ';
    out += s;
  });
  return out;
}

const huProblems = (what, s) => (HU_BAD.test(s) ? [`gondolatjel, felkiáltójel vagy emodzsi: ${what}`] : []);

/* A kiegészítő réteg a szöveghez: { json: { vocab, notes, questions }, errors }
   vocab: { words: { szótári alak: { l, hu } }, senses: { 'c1/p2' | '*': { szótári alak: { l, hu, here? } } } }
     A szövegben koppintható minden tartalmi szó (a FUNC, a szám és számláló, valamint a szómagyarázatos szavak
     kivételével, ezek a szómagyarázatot mutatják). Az egy jelentésű szó a words-ben van; a több jelentésűnél
     (a leckék szólistáiban több jelentés) minden előfordulásnak jelentésválasztás kell, és az a senses-ben van.
   notes: { 'c1/p3': [{ title, text, refs: [...], ex: [{ ja, hu, src? }] }] }
   questions: { c1: [{ p, to?, q, a: [helyes, rossz, rossz, …], inline? (V13.178: olvasás közbeni) }] }            */
export function extraJson(t, x) {
  const errors = [];
  const lvl = LV[t.jlpt];
  const maxLesson = lvl === 1 ? 24 : 48;
  const v2 = isV2(t);
  if (x.text !== t.id) errors.push(`a kiegészítő réteg más szövegé: ${x.text}`);
  const paraSet = new Set(t.chapters.flatMap(c => c.paras.map(p => `${c.id}/${p.id}`)));

  /* ── Szavak és jelentésválasztás ── */
  const words = {}, senses = {};
  const senseKey = (where, lemma) => `${where} ${lemma}`;
  const senseLines = new Map();
  for (const s of x.senses) {
    const k = senseKey(s.where, s.lemma);
    if (senseLines.has(k)) errors.push(`ismétlődő jelentésválasztás: ${s.where} ${s.lemma}`);
    senseLines.set(k, { ...s, used: false });
    if (s.where !== '*' && !paraSet.has(s.where)) errors.push(`jelentésválasztás ismeretlen bekezdésre: ${s.where}`);
    const opts = lessonSenses(s.lemma);
    const hit = opts.find(o => o.l === s.l);
    if (!hit) errors.push(`a ${s.lemma} szót a ${s.l}. lecke nem tanítja (${opts.map(o => o.l).join(', ') || 'nincs leckében'})`);
    else if (s.l > maxLesson) errors.push(`a választott jelentés a szint felett van: ${s.lemma} (${s.l}. lecke)`);
    if (s.here) errors.push(...huProblems(`${s.where} ${s.lemma}`, s.here));
    if (/\bitt:/i.test(s.here || '')) errors.push(`a pontosítás elé a szólap írja az „Itt:” szót: ${s.where} ${s.lemma}`);
  }
  for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
    if (!isWord(u)) continue;
    const s = surf(u);
    const lemma = Array.isArray(u) ? u[1] : kanaView(s);
    if (lemma === '#' || FUNC.has(lemma)) continue;
    if (t.gloss?.[kanjiView(s)] || t.gloss?.[lemma]) continue;
    const where = `${c.id}/${p.id}`;
    const line = senseLines.get(senseKey(where, lemma)) || senseLines.get(senseKey('*', lemma));
    const opts = lessonSenses(lemma);
    if (line) {
      line.used = true;
      const hit = opts.find(o => o.l === line.l);
      if (hit) (senses[line.where] ||= {})[lemma] = { l: hit.l, hu: hit.hu, ...(line.here ? { here: line.here } : {}) };
      continue;
    }
    if (opts.length > 1) { errors.push(`több jelentésű szó jelentésválasztás nélkül: ${lemma} (${where}; ${opts.map(o => `${o.l}: ${o.hu}`).join(' / ')})`); continue; }
    if (words[lemma]) continue;
    const v = vocabLevel(lemma);
    if (v2 && !v && plainCard(lemma, lvl)) { words[lemma] = { hu: plainCard(lemma, lvl).hu }; continue; } // lecke nélküli kártya: a lapon nincs lecke
    const hu = opts[0]?.hu || plainMeaning(lemma) || LESSON_EXCEPTIONS[lemma]?.hu; // V13.178: a szókincsben nem szereplő kivételek jelentése
    if (!v || !hu) { errors.push(`nincs jelentés a szóinformációhoz: ${lemma}`); continue; }
    words[lemma] = { l: v.lesson, hu };
  }
  for (const s of senseLines.values()) if (!s.used) errors.push(`fölösleges jelentésválasztás (a szó nincs ott): ${s.where} ${s.lemma}`);

  /* ── Nyelvtani megjegyzések ── */
  const notes = {};
  for (const n of x.notes) {
    const where = n.where;
    if (!paraSet.has(where)) errors.push(`megjegyzés ismeretlen bekezdéshez: ${where}`);
    if (!n.title || !n.text) errors.push(`üres megjegyzés: ${where}`);
    errors.push(...huProblems(`${where} ${n.title}`, n.title), ...huProblems(`${where} szöveg`, n.text));
    errors.push(...rubyProblems(n.title).map(e => `${where}: ${e}`), ...rubyProblems(n.text).map(e => `${where}: ${e}`));
    if (!n.refs.length) errors.push(`megjegyzés hivatkozás nélkül: ${where}`);
    for (const r of n.refs) {
      const unit = grammarUnit(r.unit);
      if (!unit) { errors.push(`ismeretlen lecke: ${r.unit} (${where})`); continue; }
      if (GRAMMAR.has(r.unit) && t.jlpt !== 'N3') errors.push(`az N3 nyelvtanra csak N3-as szöveg hivatkozhat: ${r.unit} (${where})`);
      if (r.role === 'szo') {
        const no = Number(r.unit.slice(1));
        if (!(r.unit.startsWith('l') && lessonSenses(r.word).some(o => o.l === no))) errors.push(`a ${r.unit} szólistájában nincs: ${r.word} (${where})`);
        continue;
      }
      const pt = unit.points[r.point];
      if (!pt) errors.push(`ismeretlen pont: ${r.unit} ${r.point} (${where})`);
      else if (pt.pattern !== r.title) errors.push(`a hivatkozott pont címe más: ${r.unit} ${r.point} „${pt.pattern}”, a jegyzetben „${r.title}” (${where})`);
    }
    const ex = n.ex.map(e => {
      errors.push(...huProblems(`${where} példa`, e.hu));
      if (e.src) {
        const real = grammarUnit(e.src.unit)?.points[e.src.point]?.ex?.[e.src.i];
        if (!real) errors.push(`ismeretlen példa: ${e.src.unit} ${e.src.point} ${e.src.i} (${where})`);
        else if (real[0] !== e.ja || real[1] !== e.hu) errors.push(`a példa nem egyezik a leckével: ${e.src.unit} ${e.src.point} ${e.src.i} (${where}): „${real[0]}” = „${real[1]}”`);
        return { ja: e.ja, hu: e.hu, src: e.src };
      }
      errors.push(...checkExampleUnits(e.w, lvl, v2, t.phrases).map(m => `saját példa (${where}): ${m}`));
      return { ja: exampleJa(e.w), hu: e.hu };
    });
    (notes[where] ||= []).push({ title: n.title, text: n.text, refs: n.refs, ...(ex.length ? { ex } : {}) });
  }

  /* ── Szövegértési kérdések ── */
  const questions = {};
  for (const q of x.questions) {
    const ch = t.chapters.find(c => c.id === q.c);
    const where = `${q.c}/${q.p}${q.to ? '-' + q.to : ''}`;
    const pi = ch ? ch.paras.findIndex(p => p.id === q.p) : -1;
    const ti = q.to ? ch?.paras.findIndex(p => p.id === q.to) ?? -1 : pi;
    if (!ch || pi < 0 || ti < pi || (q.to && ti === pi)) errors.push(`kérdés ismeretlen vagy hibás bekezdéshez: ${where}`);
    if (q.right.length !== 1) errors.push(`a kérdésnek pontosan egy helyes válasza legyen: ${where} ${q.q}`);
    if (q.wrong.length < 2) errors.push(`a kérdésnek legalább két rossz válasza legyen: ${where} ${q.q}`);
    const a = [...q.right, ...q.wrong];
    if (new Set(a).size !== a.length) errors.push(`ismétlődő válasz: ${where} ${q.q}`);
    if (!/\?$/.test(q.q)) errors.push(`a kérdés kérdőjellel végződjön: ${where} ${q.q}`);
    errors.push(...huProblems(`${where} kérdés`, q.q), ...a.flatMap(s => huProblems(`${where} válasz`, s)));
    (questions[q.c] ||= []).push({ p: q.p, ...(q.to ? { to: q.to } : {}), q: q.q, a, ...(q.inline ? { inline: true } : {}), ...(v2 && q.why ? { why: q.why } : {}) });
    if (v2) errors.push(...whyProblems(ch, pi, ti, q).map(e => `${where} ${q.q} ${e}`));
    else if (q.why) errors.push(`válaszmagyarázat csak az új formátumban (@format 2): ${where}`);
  }
  for (const c of t.chapters) {
    const n = questions[c.id]?.length || 0;
    if (n < QUESTION_MIN) errors.push(`a ${c.id} fejezetnek ${n} kérdése van (legalább ${QUESTION_MIN})`);
  }
  // A kérdések a fejezet végén a bekezdések sorrendjében jönnek: a forrásban is így legyenek
  for (const [c, list] of Object.entries(questions)) {
    const order = t.chapters.find(x2 => x2.id === c)?.paras.map(p => p.id) || [];
    const idx = list.map(q => order.indexOf(q.p));
    if (idx.some((v, i) => i && v < idx[i - 1])) errors.push(`a ${c} kérdései nem a bekezdések sorrendjében vannak`);
  }
  // V13.178: a hosszú fejezet olvasás közbeni kérdései (LONG_CHAPTER, INLINE)
  for (const c of t.chapters) {
    const list = questions[c.id] || [];
    const order = c.paras.map(p => p.id);
    const inl = list.filter(q => q.inline);
    if (isLongChapter(c)) {
      if (list.length < LONG_QUESTION_MIN) errors.push(`a ${c.id} hosszú fejezet, ${list.length} kérdése van (legalább ${LONG_QUESTION_MIN})`);
      if (inl.length < INLINE.min || inl.length > INLINE.max) errors.push(`a ${c.id} hosszú fejezet, ${inl.length} olvasás közbeni kérdése van (${INLINE.min}–${INLINE.max})`);
    } else if (inl.length) errors.push(`olvasás közbeni kérdés csak hosszú fejezetben (legalább ${LONG_CHAPTER.words} szó vagy ${LONG_CHAPTER.paras} bekezdés): ${c.id}`);
    const at = inl.map(q => order.indexOf(q.to || q.p));
    at.forEach((a, i) => {
      if (a === order.length - 1) errors.push(`az olvasás közbeni kérdés az utolsó bekezdés után állna: ${c.id}/${order[a]}`);
      if (i && a - at[i - 1] < INLINE.gap) errors.push(`két olvasás közbeni kérdés túl közel: ${c.id}/${order[at[i - 1]]} és ${order[a]} (legalább ${INLINE.gap} bekezdés)`);
    });
  }
  const linked = v2 ? glossLemmas(t).filter(k => x.cards.some(c => c.lemma === k)) : []; // szómagyarázat, de ugyanaz a kártya
  if (v2) errors.push(...cardProblems(t, x, words, senses, linked), ...questionCountProblems(questions, t.chapters.length));
  else if (x.cards.length || x.others.length) errors.push('szókártya-hozzárendelés (@card, @other) csak az új formátumban (@format 2)');
  if (t.jlpt === 'N3' && x.notes.filter(n => n.refs.some(r => GRAMMAR.has(r.unit))).length < N3_MIN.notes) errors.push(`az N3 nyelvtanra (grammar_n3.js) legalább ${N3_MIN.notes} megjegyzés hivatkozzon`);
  return { json: { vocab: { words, senses, ...(linked.length ? { linked } : {}) }, notes, questions }, errors };
}

/* ══════════════════════════════════════════════════════════
   Olvasmányok 2.0: az új formátumú szövegek („@format 2”) szabályai (docs/OLVASMANYOK-2.md, 6. és 8. pont)
   ══════════════════════════════════════════════════════════ */
export function isV2(t) { return t.format === 2; }
export const TOPICS = { daily: 'Hétköznapok', work: 'Munka és tanulás', travel: 'Utazás', food: 'Étel és szokások', society: 'Társadalom és technika' };
export const REVIEWS = ['none', 'native']; // lektorálatlan | anyanyelvi lektor jóváhagyta
export const LEVEL_WORDS = { N5: [80, 130], N4: [130, 220], N3: [200, 350] };
export const QUESTION_RANGE = [3, 6]; // fejezetenként; több fejezetnél fejezetenként 2–6, összesen legalább MULTI_QUESTION_MIN
export const MULTI_QUESTION_MIN = 5;
// Az N3-as szöveg tényleg N3-as: ennyi különböző N3-as szókártya, és ennyi megjegyzés az N3 nyelvtanról
export const N3_MIN = { words: 12, notes: 2 };
export const UNLISTED_N4_MAX = 0.1; // N5-ös szövegben az N4-es címkéjű, lecke nélküli szavak aránya

/* A lecke nélküli szó kártyája (D2 döntés: kártyával, N5 vagy N4 címkével leckés szó nélkül is használható).
   N3-as szövegben az N3-as címke is elég. Csak akkor, ha a kanán egyetlen jelentés áll: a több jelentésű kártyáról (そば: tészta, illetve mellett) a gép nem
   tudja, melyik szó, ezért az nem elfogadott. */
export function plainCard(lemma, lvl = LV.N4) {
  const recs = ctx.ALL.filter(w => w.kana.split('/').includes(lemma));
  if (!recs.length || recs.some(w => w.lesson?.length)) return null;
  if (new Set(recs.map(w => w.hu)).size > 1 || recs.some(w => /・/.test(w.kanji || '') || /\) \/ /.test(w.hu))) return null;
  return LV[recs[0].jlpt] <= Math.max(LV.N4, lvl) ? { hu: recs[0].hu, jlpt: recs[0].jlpt } : null;
}

/* Állandó furigana (D3 döntés): az N3-as szövegben a szint fölötti (N2, N1 vagy a kandzsiadatban nem szereplő) kandzsi és
   minden tulajdonnév (az olvasata nem kitalálható) olvasata mindig látszik. A build a szövegből számolja; a JSON ruby
   listája a jelölt részek teljes alakja (影響[えいきょう]), az első előfordulás sorrendjében. N5-ös és N4-es szövegben szint
   fölötti kandzsi nem állhat, ezért ott nincs ilyen lista. */
const aboveLevel = (c, lvl) => { const k = KANJI.get(c); return !k || LV[k.jlpt] > lvl; };
export function rubyList(t) {
  if (t.jlpt !== 'N3') return [];
  const out = new Set(), cast = (t.cast || []).map(c => c.name);
  for (const s of [...cast, ...t.chapters.flatMap(c => c.paras.flatMap(p => p.w)).filter(isWord).map(surf)]) {
    const name = cast.includes(s) || t.names?.includes(kanjiView(s));
    for (const m of s.matchAll(RUBY)) if (name || [...m[1]].some(c => aboveLevel(c, LV.N3))) out.add(m[0]);
  }
  return [...out];
}

/* A nyelvtani elemek (@phrase), csak N3-as szövegben: amit a LexiLearn nyelvtana szerkezetként tanít (egy lecke vagy a
   grammar_n3.js pontja), és nincs szókártyája. Koppintva magyarázatot ad, de nem szókincs: a szómagyarázatok 10%-os
   keretébe és a fedettségbe nem számít (D4 döntés). Zárt lista, hogy szó ne kerülhessen ki így az ellenőrzés alól.
   szótári alak → { src: a pontok („egység sorszám”), form: a szövegbeli alak kanával } */
const PH = (src, form) => ({ src: src.split(', ').map(x => { const [u, p] = x.split(' '); return [u, Number(p)]; }), form });
export const PHRASES = {
  によって: PH('l30 3', /^よって$/),
  にとって: PH('l42 0', /^とって$/),
  にたいして: PH('n3-viszony 0', /^たいして$/),
  につれて: PH('n3-valtozas 0', /^つれて$/),
  とともに: PH('n3-valtozas 2', /^ともに$/),
  として: PH('l48 3', /^して$/),
  という: PH('l20 6', /^いう$/),
  というより: PH('n3-beszelt 6', /^いうより$/),
  からといって: PH('n3-ok 7', /^いって$/),
  いっぽう: PH('n3-ellentet 6', /^いっぽう$/),
  ばかり: PH('l32 3, k5 3', /^ばかり$/),
  ばかりでなく: PH('n3-kiemeles 1', /^ばかりでなく$/),
  うちに: PH('l38 5', /^うちに$/),
  たびに: PH('n3-ido 2', /^たびに$/),
  まま: PH('l35 4', /^まま$/),
  ため: PH('l32 6, l43 4', /^ため$/),
  べき: PH('l44 0', /^べき$/),
  ではない: PH('l2 5', /^では(ない|なく)$/),
  わけではない: PH('n3-wake 1', /^わけ(ではない|ではありません)$/),
  とはかぎらない: PH('n3-wake 6', /^かぎ(らない|りません)$/),
  ずにはいられない: PH('n3-erzes 3', /^いられ(ない|ません|なかった)$/),
  おそれがある: PH('n3-latszat 1', /^おそれがあ(る|ります)$/),
  ようなきがする: PH('n3-latszat 4', /^ようなきが(する|した|します)$/),
  ようだ: PH('l43 2', /^よう(な|に)$/),
  らしい: PH('l26 6', /^らしく(ない)?$/),
  だろう: PH('l25 0', /^だろう$/),
  かもしれない: PH('l18 0', /^かもしれ(ない|ません)$/),
  んだ: PH('l11 6, k3 7', /^んだ$/),
  じゃあ: PH('k1 6', /^じゃあ$/),
  そのため: PH('n3-kotoszo 7', /^そのため$/),
  それでも: PH('n3-kotoszo 1', /^それでも$/),
  それなのに: PH('n3-kotoszo 0', /^それなのに$/)
};

/* A ragozott alak a szótári alaké-e (kanával). Kiszűri az elírt szótári alakot (食べました{のむ}); az azonos alakú
   párokat (いって: いく vagy いう) nem tudja, azt a kézi átnézés és a @card dönti el. Az igesorok: a, i, u, e, o tő és
   a て-alak hangváltozása; utánuk csak a rájuk épülő végződés állhat. */
const ROW = { う: 'わいうえおっ', く: 'かきくけこい', ぐ: 'がぎぐげごい', す: 'さしすせそし', つ: 'たちつてとっ', ぬ: 'なにぬねのん', ぶ: 'ばびぶべぼん', む: 'まみむめもん', る: 'らりるれろっ' };
const AFTER = [/^(な|れ|せ|ず)/, /^(ま|た|な|そ|に|は|や|すぎ|ください|つづけ|おわ|$)/, /^(と|な|の|ら|だ|で|よう|$)/, /^(ば|る|ま|な|た|て|$)/, /^う/, /^[てたでだ]/];
const ICHIDAN = /^(ま|て|た|な|ら|れば|る|よ|ろ$|ず(に|$)|さ|ちゃ|や|そ|に|すぎ|ください|はじめ|おわ|つづけ|$)/;
const SURU = /^(し($|ま|て|た|な|よ|そ|ろ|に|は|や)|する|すれ|され|させ|せず)/;
const KURU = /^(き($|ま|て|た|な|そ|に|は|や)|くる|くれ|こ(な|よ|ら|い|ず|させ))/;
const HONORIFIC = /(いらっしゃ|くださ|なさ|おっしゃ|ござ)る$/; // ～います, ～い (いらっしゃいます, ください)
export function fitsLemma(kana, lemma) {
  if (kana === lemma) return true;
  if (kana.startsWith(lemma) && /^(な|に|だ|で|と|さ|じゃ|ございま|する|し(ま|て|た))/.test(kana.slice(lemma.length))) return true; // しずかな
  if (/^[おご]./.test(kana) && !/^[おご]/.test(lemma)) { // お名前, お待ちください
    const bare = kana.slice(1);
    return bare === lemma || (/(ください|になりま|します)/.test(bare) && fitsLemma(bare, lemma));
  }
  const irregular = (end, re) => lemma.endsWith(end) && kana.startsWith(lemma.slice(0, -end.length)) && re.test(kana.slice(lemma.length - end.length));
  if (irregular('する', SURU) || (lemma.endsWith('する') && lemma !== 'する' && irregular('する', /^でき/))) return true; // さんぽしました
  if (/(^|[てで])くる$/.test(lemma) && irregular('くる', KURU)) return true; // きました, やってきました
  if (/^(する|くる)$/.test(lemma)) return false;
  if (lemma.endsWith('する') && kana === lemma.slice(0, -2)) return true; // a főnév a する-ige kártyáján (べんきょう)
  if (/^(いい|よい|かっこいい)$/.test(lemma)) return /^(いい|よ(い|く|か|け|さ|そ))/.test(kana.replace(/^かっこ/, ''));
  if (lemma === 'ある' && /^な(い|かった|く(て|$))/.test(kana)) return true;
  const stem = lemma.slice(0, -1), last = lemma.slice(-1);
  if (!kana.startsWith(stem)) return false;
  const rest = kana.slice(stem.length);
  if (lemma.endsWith('いく') && /^っ[てた]/.test(rest)) return true;
  if (HONORIFIC.test(lemma) && rest[0] === 'い') return true;
  if (last === 'い') return /^(く|か[っろ]|け|さ|そ|す)/.test(rest);
  if (last === 'る' && /[いきしちにひみりぎじびえけせてねへめれげぜでべ]$/.test(stem) && ICHIDAN.test(rest)) return true;
  if (!ROW[last] || !rest) return false;
  return [...ROW[last]].some((c, i) => c === rest[0] && AFTER[i].test(rest.slice(1)));
}

// 2.0: a szóközök közti nagykötőjel ( – ) is gondolatjel; a tartomány (3–6) nem
const huBad = s => HU_BAD.test(s) || /\s–|–\s/.test(s);

// Az adatok, a hossz és az N4-es, lecke nélküli szavak aránya
function formatProblems(t, words, content, unlisted, n3) {
  const out = [];
  if (!TOPICS[t.topic]) out.push(`témakör: ${t.topic}`);
  if (!(t.origin === 'own' || /\S \| \S/.test(t.origin || ''))) out.push(`eredet („own”, vagy „forrás | licenc”): ${t.origin}`);
  if (!REVIEWS.includes(t.review)) out.push(`lektoráltság: ${t.review}`);
  if (t.id?.slice(0, 2).toUpperCase() !== t.jlpt) out.push(`az azonosító eleje nem a szint: ${t.id} (${t.jlpt})`);
  if (t.jlpt === 'N3' && n3.length < N3_MIN.words) out.push(`kevés az N3-as szó: ${n3.length} (legalább ${N3_MIN.words})`);
  for (const k of t.phrases || []) {
    const src = PHRASES[k]?.src;
    if (t.jlpt !== 'N3') out.push(`nyelvtani elem (@phrase) csak N3-as szövegben: ${k}`);
    else if (!src) out.push(`ismeretlen nyelvtani elem (PHRASES): ${k}`);
    if (ctx.ALL.some(w => w.kana.split('/').includes(k))) out.push(`a nyelvtani elemnek szókártyája van, szóként kell számolni: ${k}`);
  }
  const range = LEVEL_WORDS[t.jlpt];
  if (range && (words < range[0] || words > range[1])) out.push(`hossz: ${words} szó (${t.jlpt}: ${range[0]}–${range[1]})`);
  const used = new Set(t.chapters.flatMap(c => c.paras.flatMap(p => p.w.flatMap(u => [kanjiView(surf(u)), lemmaOf(u)]))));
  for (const g of Object.keys(t.gloss || {})) {
    if (!used.has(g)) out.push(`fölösleges szómagyarázat vagy név (a szövegben nincs ilyen alak): ${g}`);
    if (!t.gloss[g] || huBad(t.gloss[g])) out.push(`szómagyarázat: ${g}`);
  }
  for (const s of [t.titleHu, t.lead, ...t.chapters.flatMap(c => c.paras.map(p => p.hu))]) if (huBad(s)) out.push(`gondolatjel, felkiáltójel vagy emodzsi: ${s}`);
  if (t.jlpt === 'N5') {
    const n4 = [...unlisted].filter(k => plainCard(k).jlpt === 'N4');
    if (n4.length / content > UNLISTED_N4_MAX) out.push(`sok az N4-es, lecke nélküli szó (${n4.length} / ${content}): ${n4.join(' ')}`);
  }
  return out;
}

function questionCountProblems(questions, chapters) {
  const min = chapters > 1 ? QUESTION_MIN : QUESTION_RANGE[0], lists = Object.entries(questions);
  const out = lists.filter(([, l]) => l.length < min || l.length > QUESTION_RANGE[1]).map(([c, l]) => `a ${c} fejezetnek ${l.length} kérdése van (${min}–${QUESTION_RANGE[1]})`);
  const all = lists.reduce((s, [, l]) => s + l.length, 0);
  if (chapters > 1 && all < MULTI_QUESTION_MIN) out.push(`a több fejezetes szövegnek ${all} kérdése van (összesen legalább ${MULTI_QUESTION_MIN})`);
  return out;
}

// A válaszmagyarázat: van, magyarul rendben, és minden 「…」 idézete szó szerint a kérdés bekezdéseiben áll
function whyProblems(ch, from, to, q) {
  if (!q.why) return ['magyarázat nélkül'];
  const out = [...(huBad(q.why) ? ['gondolatjel, felkiáltójel vagy emodzsi: magyarázat'] : []), ...rubyProblems(q.why)];
  for (const s of [q.q, q.right, ...q.wrong].flat()) if (huBad(s)) out.push(`gondolatjel, felkiáltójel vagy emodzsi: ${s}`);
  const quotes = [...q.why.matchAll(/「([^」]+)」/g)].map(m => kanjiView(m[1]));
  if (!quotes.length) out.push('a magyarázat nem idézi a szöveget (「…」)');
  const body = ch ? ch.paras.slice(from, to + 1).map(p => p.w.map(u => kanjiView(surf(u))).join('')).join('\n') : '';
  for (const s of quotes) if (!body.includes(s)) out.push(`a magyarázat idézete nincs a megadott bekezdésben: 「${s}」`);
  return out;
}

// A szómagyarázatos szavak szótári alakja (a tulajdonnevek és a nyelvtani elemek nélkül)
const glossLemmas = t => [...new Set(t.chapters.flatMap(c => c.paras.flatMap(p => p.w)).filter(isWord)
  .filter(u => !FUNC.has(lemmaOf(u)) && lemmaOf(u) !== '#' && !t.phrases?.includes(lemmaOf(u)) && !t.names?.some(n => n === kanjiView(surf(u)) || n === lemmaOf(u)))
  .filter(u => t.gloss?.[kanjiView(surf(u))] || t.gloss?.[lemmaOf(u)]).map(lemmaOf))];

/* A kézi szókártya-hozzárendelés: minden kártyával számolt szó pontosan egyszer szerepel (@card); a leírt jelentés
   szó szerint ott van a szólap jelentésében; és ha a kártyának van írásmódja, a szándékolt írásmód az egyik. A
   szómagyarázatos szónál, ha a kanáján áll kártya, dönteni kell: ugyanaz a szó (@card) vagy más (@other). Így egy azonos
   kanájú másik szó (今 és 居間) nem csúszhat át, és az adat későbbi változása is kiderül. */
function cardProblems(t, { cards, others }, words, senses, linked) {
  const out = [], seen = new Map();
  for (const c of [...cards, ...others]) { if (seen.has(c.lemma)) out.push(`ismétlődő @card vagy @other: ${c.lemma}`); seen.set(c.lemma, c); }
  const recsOf = lemma => ctx.ALL.filter(w => w.kana.split('/').includes(lemma));
  const shown = new Map(Object.entries(words).map(([k, v]) => [k, [v.hu]]));
  for (const o of Object.values(senses)) for (const [k, v] of Object.entries(o)) shown.set(k, [...(shown.get(k) || []), v.hu]);
  for (const k of linked) { const hu = recsOf(k).map(w => w.hu).join('; '); if (hu) shown.set(k, [hu]); }
  for (const [lemma, hus] of shown) {
    const c = cards.find(x => x.lemma === lemma);
    if (!c) { out.push(`szókártya-hozzárendelés nélkül (@card): ${lemma} („${hus.join('”, „')}”)`); continue; }
    if (hus.some(h => !h.includes(c.hu))) out.push(`a szókártya mást jelent: ${lemma} (${c.writing}): a kártyán „${hus.join('”, „')}”, itt „${c.hu}”`);
    const writings = [...new Set(recsOf(lemma).filter(w => w.kanji).flatMap(w => w.kanji.split('・')))];
    if (writings.length && /[㐀-鿿]/.test(c.writing) && !writings.includes(c.writing)) out.push(`a szókártya írásmódja más: ${lemma}: a kártyán ${writings.join('・')}, itt ${c.writing}`);
  }
  for (const c of cards) if (!shown.has(c.lemma)) out.push(`fölösleges @card (nincs a szövegben, vagy nincs kártyája): ${c.lemma}`);
  const gloss = glossLemmas(t);
  for (const k of gloss) if (recsOf(k).length && !seen.has(k)) out.push(`a szómagyarázatos szó kanáján kártya áll („${[...new Set(recsOf(k).map(w => w.hu))].join('”, „')}”): @card, ha ugyanaz a szó, @other, ha más: ${k}`);
  for (const o of others) {
    if (!gloss.includes(o.lemma) || !recsOf(o.lemma).length) out.push(`fölösleges @other: ${o.lemma}`);
    else if (!recsOf(o.lemma).some(w => w.hu.includes(o.hu))) out.push(`@other: a kártyán nem ez áll: ${o.lemma}, „${o.hu}”`);
  }
  return out;
}
