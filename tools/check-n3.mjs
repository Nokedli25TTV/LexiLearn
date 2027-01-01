// LexiLearn – tools/check-n3.mjs (V13.178)
// Az N3 próbavizsga kérdésbankjának (n3/bank.json) gépi ellenőrzője: adatforma, szint, ismétlődés, furigana, hossz, a
// magyar szöveg, a célszó vagy a célszerkezet megléte, és hogy egyik szókincskérdés megoldása se látsszon máshol. A
// szabályok leírása: docs/N3-PROBAVIZSGA.md, 5. és 6. fejezet. A tests/n3-bank.test.js is ezt futtatja.
//
//   node tools/check-n3.mjs [fájl]         ellenőrzés és összesítés (hibánál 1-es kilépési kód)
//   node tools/check-n3.mjs --feladatlap   a kérdések kulcs nélkül, kevert válaszokkal (az újramegoldáshoz)
//
// Amit gép nem tud eldönteni (jó-e a mondat, tényleg csak egy jó válasz van-e), azt a kézi átnézés dönti el; annak a
// jegyzőkönyve adagonként egy fájl (docs/N3-ATNEZES-A.md, -B.md, -C.md, -D.md). Az ujjlenyomat köti össze a kettőt: ha egy
// kérdés szövege változik, a régi átnézése érvényét veszti, és a teszt jelez.
//
// Az A adag (szókincs) öt, a B adag (nyelvtan) három, a C adag (olvasás) négy és a D adag (hallás) öt feladattípusát
// ismeri. Más típusú kérdés hiba, amíg a szabálya nincs itt: így ellenőrizetlen adag nem kerülhet a bankba.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { findPattern, patternForms } from '../js/features/grammar-match.js';
import { ALL_WORDS, HU_BAD, KANJI, READING_EXCEPTIONS, derivable } from './reading-lib.mjs';
import { RUBY, kanjiView } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BANK_FILE = path.join(ROOT, 'n3', 'bank.json');

export const FIELDS = ['id', 'type', 'jp', 'a', 'wrong', 'hu', 'why', 'whyNot', 'src', 'level', 'status'];
export const STATUSES = ['lektoralatlan', 'lektoralt'];
export const GAP = '（　　）'; // a hiány
export const SLOTS = ' ＿＿ ＿＿ ★ ＿＿ '; // a mondat-összeállítás négy helye; a ★ mindig a harmadik
const textGap = n => `（${'１２３４５'[n - 1]}）`; // a szöveg számozott hiányai
// A szövegek az azonosítójuk betűjele szerint. n: ennyi kérdés jár hozzá; len: a hossza jelben (a hiányok kitöltve);
// focus: mire kérdezzen, legalább egyszer; lines: lehet benne mondatvég nélküli sor (címzés, aláírás, alcím); rows: táblázat
const TEXTS = {
  gt: { n: 5, len: [300, 400], gaps: true },
  rs: { n: 1, len: [150, 200], lines: true },
  rm: { n: 3, len: [300, 400], focus: ['reference', 'reason', 'gist'] },
  rl: { n: 4, len: [500, 600], focus: ['reference', 'reason', 'gist'] },
  ri: { n: 2, len: [550, 650], focus: ['conditions'], lines: true, rows: true }
};
// A hanganyagok az azonosítójuk betűjele szerint; mindegyikhez egy kérdés jár. keys: a mezői; scene: a helyzet hossza;
// lines: hány megszólalás, két beszélővel felváltva; sentences: hány mondat; len: a megszólalások hossza együtt, jelben
// (a hivatalos 2018-as szövegkönyv méretei alapján, docs/N3-ATNEZES-D.md)
const AUDIO = {
  lt: { keys: 'id,scene,sceneHu,lines', scene: [10, 50], lines: [6, 10], len: [200, 360] },
  lp: { keys: 'id,scene,sceneHu,lines', scene: [10, 50], lines: [6, 10], len: [220, 360] },
  lg: { keys: 'id,scene,sceneHu,lines', scene: [10, 50], sentences: [5, 8], len: [180, 260] },
  ls: { keys: 'id,scene,sceneHu', scene: [15, 60] },
  lr: { keys: 'id,lines', lines: [1, 1], len: [8, 40] }
};
const audioKind = id => String(id).match(/^n3-(lt|lp|lg|ls|lr)-\d{3}$/)?.[1];
export const REPLY_ASK = 'どの返事が一番いいですか。'; // a 即時応答-nál nincs külön kérdés, ez áll a helyén
const WHO = { f: '女', m: '男', n: '声' }; // nő, férfi, narrátor
const WHY_MIN = 80; // a hallás indoklása legalább ennyi jel: a szöveg itt nem olvasható vissza a vizsgán
const textKind = id => String(id).match(/^n3-(gt|rs|rm|rl|ri)-\d{3}$/)?.[1];
export const FOCUS = ['detail', 'reason', 'reference', 'gist', 'conditions']; // részlet, ok, utalás, mondanivaló, több feltétel
const DIALOG = /^A「[^「」]+[。？]」 B「[^「」]+[。？]」$/; // két megszólalás
const EXAM_KANJI = new Set(['N5', 'N4', 'N3']); // furigana nélkül csak ilyen kandzsi állhat

const KANJI_RE = /[㐀-鿿々]/;
const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;
const SENTENCE_END = /[。？]$/;
const HU_START = /^„?[A-ZÁÉÍÓÖŐÚÜŰ]/;
const HU_END = /[.?]”?$/;
const kanjiOf = s => [...s].filter(c => KANJI_RE.test(c));
const count = (s, part) => s.split(part).length - 1;
const sha = s => createHash('sha1').update(s).digest('hex');

/* ── Szavak és alakjaik ────────────────────────────────── */
// Ami ragozáskor nem változik: igénél és い-melléknévnél az utolsó kana nélkül (疑う → 疑, まずしい → まずし). Főnévnél is
// levághat egy kanát (びょうどう → びょうど), ott csak enyhébb a vizsgálat.
export const stem = w => (w.length > 1 && /[うくぐすつぬぶむるい]$/.test(w) ? w.slice(0, -1) : w);
const okurigana = s => s.match(/[ぁ-ゖー]*$/)[0];
const head = s => s.slice(0, s.length - okurigana(s).length);
const byKana = new Map();
for (const w of ALL_WORDS) for (const k of w.kana.split('/')) byKana.set(k, [...(byKana.get(k) || []), w]);
const writingsOf = w => (w.kanji || '').split('・').filter(Boolean);
// Egy célszó szótári alakjai: a kanája és a szókincsben álló kandzsis írásmódjai
const formsOf = src => [...new Set([src, ...(byKana.get(src) || []).flatMap(writingsOf)])];
const startsWithWord = (text, src) => formsOf(src).some(f => kanjiView(text).startsWith(stem(f)));
// A kandzsis rész a célszóé-e (ha a szókincsben van kandzsis írásmódja)
const writtenAs = (src, base) => { const f = formsOf(src).filter(x => KANJI_RE.test(x)); return !f.length || f.some(x => head(x) === base); };
// A kandzsiadatban a kun olvasat teljes szótári alak (すてる), a furigana viszont csak a tövét adja (捨[す]てる): ha a
// kandzsi után kana áll, a szótári végződés nélküli alak is olvasat. Ha az alak てる, びる végű, a tő két kanával rövidebb
// (捨[す]てる), eggyel csak akkor, ha a folytatás る-s ragozás (帰[かえ]らない).
const kunStems = (c, next) => (KANJI.get(c)?.kunyomi || '').split('・').flatMap(k => {
  const two = /.[いきぎしじちにびみりえけげせぜてでねべめれ]る$/.test(k);
  return [/[うくぐすつぬぶむるい]$/.test(k) && (!two || /^[らりるれろっ]/.test(next)) ? k.slice(0, -1) : '', two ? k.slice(0, -2) : ''];
}).filter(Boolean);
const stemRead = (kanji, reading, next) => /^[ぁ-ゖ]/.test(next) && kunStems(kanji.at(-1), next).some(k => (kanji.length === 1 ? reading === k : reading.endsWith(k) && derivable(kanji.slice(0, -1), reading.slice(0, -k.length))));
// Kézzel írt kivételek, indoklással: a kandzsiadatból hiányzó olvasatok
export const N3_READINGS = {
  '間[ま]': 'いつの間にか: a kandzsiadatban csak あいだ, a kandzsi jegyzetében megvan',
  '間違[まちが]': '間違える: a 間 olvasata itt is ま',
  '日本人[にほんじん]': 'a 日 olvasata itt に, mint a 日本 szóban',
  '棚[たな]': 'a 棚 nincs a kandzsiadatban',
  '先輩[せんぱい]': 'a 輩 nincs a kandzsiadatban',
  '大丈夫[だいじょうぶ]': 'a 丈 nincs a kandzsiadatban',
  '暑[あつ]': 'a 暑 nincs a kandzsiadatban',
  '畑[はたけ]': 'a 畑 nincs a kandzsiadatban',
  '泊[と]': '泊まる: a kandzsiadatban a teljes とまる áll, és a まる végződés két kana'
};
const readable = (kanji, reading, next) => {
  const key = `${kanji}[${reading}]`;
  return derivable(kanji, reading) || key in READING_EXCEPTIONS || key in N3_READINGS || stemRead(kanji, reading, next);
};

/* ── Szerkezetek ───────────────────────────────────────── */
// A grammar_n3.js szerkezetei, a kérdés src mezőjének alakjában: témakör:minta, furigana nélkül (ido:～たびに)
const grammarCtx = vm.createContext({});
vm.runInContext(readFileSync(path.join(ROOT, 'grammar_n3.js'), 'utf8') + '\n;this.G=GRAMMAR_N3;', grammarCtx);
export const GRAMMAR = new Map(grammarCtx.G.flatMap(t => t.points.map(p => [`${t.id}:${kanjiView(p.pattern)}`, p.pattern])));
// Benne van-e a szerkezet a mondatban; a tagadó végű minta udvarias alakban is állhat (わけではない → わけではありません)
const hasPattern = (sentence, src) => {
  const forms = patternForms(GRAMMAR.get(src));
  return !!findPattern(sentence, [...forms, ...forms.filter(f => f.endsWith('ない')).map(f => f.replace(/ない$/, 'ありません'))]);
};

/* ── A kérdés szövegei ─────────────────────────────────── */
export const optionsOf = q => [q.a, ...q.wrong];
export const plain = s => kanjiView(s).replace(/[{}]/g, ''); // furigana és aláhúzás nélkül, ahogy a papíron állna
const gapNo = q => Number(q.id.at(-1)); // n3-gt-001-3: a szöveg harmadik hiánya, illetve kérdése
const strOf = p => (p.rows ? p.rows.flat() : [p.jp]); // a szöveg egy eleme: mondat, sor vagy táblázat
const textJp = t => t.text.flatMap(strOf).join('');
const spokenOf = t => [t?.scene, ...(Array.isArray(t?.lines) ? t.lines.map(l => l?.jp) : [])].filter(Boolean); // ami a hanganyagban elhangzik
// A kérdés mondatai a jó válasszal kitöltve (a szöveg kérdéséhez a hiány mondata a szövegben van)
export function sentencesOf(q) {
  if (q.type === 'usage') return optionsOf(q);
  if (q.type === 'grammar_order') return [q.jp.replace(SLOTS, q.order.join(''))];
  return q.jp ? [q.jp.replace(GAP, q.a)] : [];
}
const underlined = q => { const m = [...q.jp.matchAll(/\{([^{}]*)\}/g)]; return m.length === 1 ? m[0][1] : null; };
// A látható tartalom ujjlenyomata: az átnézési jegyzőkönyv ezzel azonosítja, melyik szövegre vonatkozik. A szöveg
// kérdéséhez a cím és az egész szöveg is hozzátartozik, a mondat-összeállításhoz a sorrend, az olvasáshoz a kérdés, a
// halláshoz a helyzet, a megszólalások a beszélőjükkel, és hogy kinek a hangján szólnak a válaszok.
export function fingerprint(q, texts = [], audio = []) {
  const t = q.text && texts.find(x => x.id === q.text);
  const s = q.audio && audio.find(x => x.id === q.audio);
  const shown = t ? [t.title, ...t.text.map(p => p.rows || p.jp)] : s ? [s.scene || '', ...(s.lines || []).map(l => [l.who, l.jp])] : q.jp;
  return sha(JSON.stringify([q.type, shown, q.a, q.wrong, ...[q.order, q.q, q.voice].filter(Boolean)])).slice(0, 8);
}
// A válaszok sorrendje a feladatlapon: állandó, de nem a bank sorrendje (ott a jó válasz az első)
export const sheetOptions = q => optionsOf(q).map(o => [sha(q.id + o), o]).sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(x => x[1]);

/* ── Típusonkénti szabályok ────────────────────────────── */
// Pontosan egy aláhúzott rész, hiány nélkül
function oneUnderline(q, err) {
  if (q.jp.includes(GAP)) err('hiány csak a hiányzó szó feladatában lehet');
  const u = underlined(q);
  if (!u || count(q.jp, '{') !== 1 || count(q.jp, '}') !== 1) { err('pontosan egy aláhúzott rész kell: {…}'); return null; }
  return u;
}

// 漢字読み: az aláhúzott kandzsis szó olvasata
function kanjiRead(q, err) {
  const u = oneUnderline(q, err); if (!u) return;
  if (!KANJI_RE.test(u) || u.includes('[')) return err('az aláhúzott szó kandzsival álljon, furigana nélkül');
  const oku = okurigana(u), base = head(u);
  for (const o of optionsOf(q)) {
    if (!KANA_ONLY.test(o)) err(`a válasz csak kana lehet: ${o}`);
    if (!o.endsWith(oku)) err(`a válasz végződése nem az aláhúzott szóé (${oku}): ${o}`);
  }
  if (!readable(base, q.a.slice(0, q.a.length - oku.length), oku)) err(`az olvasat nem vezethető le a kandzsikból: ${base} ${q.a}`);
  if (!q.a.startsWith(stem(q.src)) || !writtenAs(q.src, base)) err(`az aláhúzott szó nem a célszó: ${u} ${q.a} / ${q.src}`);
  // Ugyanennek az írásmódnak a szókincsben álló bármely olvasata tilos rossz válaszként
  const accepted = ALL_WORDS.filter(w => writingsOf(w).some(f => head(f) === base)).flatMap(w => w.kana.split('/'));
  for (const o of q.wrong) if (accepted.some(k => o === k || (oku && o.startsWith(stem(k))))) err(`a rossz válasz a szó elfogadott olvasata: ${o}`);
}

// 表記: az aláhúzott kanás szó írásmódja
function orthography(q, err) {
  const u = oneUnderline(q, err); if (!u) return;
  if (!KANA_ONLY.test(u)) return err('az aláhúzott szó csak kanával állhat');
  const oku = okurigana(q.a);
  for (const o of optionsOf(q)) {
    if (!KANJI_RE.test(o) || o.includes('[')) err(`a válasz kandzsis alak legyen, furigana nélkül: ${o}`);
    if (okurigana(o) !== oku) err(`a válaszok végződése nem egyforma: ${o}`);
  }
  if (!u.endsWith(oku) || !readable(head(q.a), u.slice(0, u.length - oku.length), oku)) err(`a jó írásmód olvasata nem az aláhúzott szó: ${q.a} ${u}`);
  if (!u.startsWith(stem(q.src)) || !writtenAs(q.src, head(q.a))) err(`az aláhúzott szó nem a célszó: ${u} ${q.a} / ${q.src}`);
}

// 文脈規定: a hiányzó szó
function context(q, err) {
  if (count(q.jp, GAP) !== 1) return err(`pontosan egy hiány kell: ${GAP}`);
  if (/[{}]/.test(q.jp)) err('aláhúzás a hiányzó szó feladatában nem lehet');
  for (const o of optionsOf(q)) if (kanjiView(q.jp).includes(kanjiView(o))) err(`a válasz a mondatban is szerepel: ${o}`);
  if (!startsWithWord(q.a, q.src)) err(`a jó válasz nem a célszó: ${q.a} / ${q.src}`);
}

// 言い換え類義: a legközelebbi jelentés
function paraphrase(q, err) {
  const u = oneUnderline(q, err); if (!u) return;
  if (!startsWithWord(u, q.src)) err(`az aláhúzott rész nem a célszó: ${u} / ${q.src}`);
  for (const o of optionsOf(q)) if (formsOf(q.src).some(f => kanjiView(o).includes(stem(f)))) err(`a válasz magát a célszót tartalmazza: ${o}`);
}

// 用法: egy szó, négy teljes mondat
function usage(q, err) {
  if (!formsOf(q.src).includes(kanjiView(q.jp))) err(`a kérdezett szó nem a célszó szótári alakja: ${q.jp} / ${q.src}`);
  for (const s of optionsOf(q)) if (count(kanjiView(s), stem(kanjiView(q.jp))) !== 1) err(`a szó nem pontosan egyszer szerepel: ${s}`);
}

// 文法形式の判断: a hiányzó alak, mondatban vagy két megszólalásban
function grammarForm(q, err) {
  if (count(q.jp, GAP) !== 1) return err(`pontosan egy hiány kell: ${GAP}`);
  if (/[「」]/.test(q.jp) && !DIALOG.test(q.jp)) err(`a párbeszéd alakja A「…。」 B「…。」: ${q.jp}`);
}

// 文の組み立て: négy darab, ebből a ★ helyére kerülő a kulcs
function grammarOrder(q, err) {
  if (count(q.jp, SLOTS) !== 1 || /[＿★]/.test(q.jp.replace(SLOTS, ''))) return err(`pontosan négy hely kell, a harmadik a ★:${SLOTS}`);
  if (q.jp.startsWith(SLOTS)) err('a négy hely előtt is álljon szöveg');
  if (count(sentencesOf(q)[0], '。') + count(sentencesOf(q)[0], '？') !== 1) err('a feladat egyetlen mondat legyen');
  if ([...q.order].sort().join('\n') !== optionsOf(q).sort().join('\n')) err(`a sorrend négy darabja nem a négy válasz: ${q.order.join('、')}`);
  if (q.order[2] !== q.a) err(`a ★ helyén a sorrend szerint nem a kulcs áll: ${q.order[2]} / ${q.a}`);
}

// A kérdés szövege; a szöveget magát a checkText nézi
function ownText(q, err, texts) {
  const t = texts.find(x => x?.id === q.text);
  if (!t) err(`nincs ilyen szöveg: ${q.text}`);
  else if (!q.id.startsWith(`${q.text}-`)) err(`az azonosító nem a szövegé: ${q.text}`);
  return t;
}

// 内容理解, 情報検索: kérdés egy szövegről. A from a bizonyíték: a szöveg hányadik elemeiből derül ki a válasz.
const UNDER = /\{([^{}]*)\}/g;
const ASKED = /^「([^「」]+)」と(?:は、|あるが、)/; // a szöveg aláhúzott részére kérdez
function reading(q, err, texts) {
  const t = ownText(q, err, texts);
  if (q.level !== 'N3') err(`az olvasás szintje csak N3 lehet: ${q.level}`);
  if (!FOCUS.includes(q.focus)) err(`ismeretlen kérdésfajta (focus): ${q.focus}`);
  if (!q.q.endsWith('か。')) err(`a kérdés vége か。 legyen: ${q.q}`);
  if (/[{}]/.test(q.q)) err('a kérdésben nem állhat aláhúzás');
  for (const o of optionsOf(q)) if (/[。？]$/.test(o)) err(`a válasz mondatvég nélkül álljon: ${o}`);
  const [a, ...wrong] = optionsOf(q).map(o => plain(o).length);
  if (a > Math.max(...wrong) * 1.25 || a < Math.min(...wrong) * 0.75) err(`a jó válasz hossza (${a} jel) elárulja: ${wrong.join(', ')}`);
  if (!Array.isArray(t?.text)) return;
  if (!q.from.length || q.from.some((n, i) => !Number.isInteger(n) || n < 1 || n > t.text.length || (i && n <= q.from[i - 1]))) err(`a bizonyíték (from) a szöveg elemeinek növekvő sorszáma, 1–${t.text.length}: ${q.from.join(', ')}`);
  if (q.focus === 'conditions' && q.from.length < 2) err('a több feltételes kérdéshez legalább két bizonyíték kell');
  const asked = q.q.match(ASKED)?.[1];
  if (asked && !textJp(t).includes(`{${asked}}`)) err(`a kérdezett rész nincs aláhúzva a szövegben: ${asked}`);
  if (q.type !== 'read_info' && plain(textJp(t)).includes(plain(q.a))) err(`a jó válasz szó szerint áll a szövegben: ${q.a}`);
}

// 聴解: kérdés egy hanganyagról. A from itt is a bizonyíték: hányadik megszólalásból derül ki a válasz.
// Az indoklás japán idézeteinek szó szerint el kell hangzaniuk, így egy átírt sor után nem maradhat régi idézet.
const QUOTE = /「([^「」]+)」/g;
const MARKED = /[{}（）()「」A-Za-zＡ-Ｚａ-ｚ]/; // felolvasva nem egyértelmű jelek
function listening(q, err, texts, audio) {
  const kind = TYPES[q.type].pre, t = audio.find(x => x?.id === q.audio);
  if (!t) err(`nincs ilyen hanganyag: ${q.audio}`);
  else if (!q.id.startsWith(`${q.audio}-`)) err(`az azonosító nem a hanganyagé: ${q.audio}`);
  if (q.level !== 'N3') err(`a hallás szintje csak N3 lehet: ${q.level}`);
  if (!q.q.endsWith('か。')) err(`a kérdés vége か。 legyen: ${q.q}`);
  if (kind === 'lr' && q.q !== REPLY_ASK) err(`az azonnali válasz kérdése kötött: ${REPLY_ASK}`);
  if (kind === 'ls' && !q.q.endsWith('何と言いますか。')) err(`a helyzet kérdése 何と言いますか。 végű: ${q.q}`);
  if (q.voice && !(kind === 'lg' ? ['n'] : ['f', 'm']).includes(q.voice)) err(`a válaszok hangja ${kind === 'lg' ? 'n' : 'f vagy m'}: ${q.voice}`);
  const sentence = kind === 'ls' || kind === 'lr'; // itt a válasz egy megszólalás, máshol mondatvég nélküli
  for (const o of optionsOf(q)) {
    if (SENTENCE_END.test(o) !== sentence) err(sentence ? `a válasz nem 。 vagy ？ jellel zárul: ${o}` : `a válasz mondatvég nélkül álljon: ${o}`);
    if (MARKED.test(o)) err(`felolvasva nem egyértelmű jel: ${o}`);
  }
  const [a, ...wrong] = optionsOf(q).map(o => plain(o).length);
  const [low, high] = [Math.min(...wrong), Math.max(...wrong)];
  if ((a > high * 1.25 && a > high + 2) || (a < low * 0.75 && a < low - 2)) err(`a jó válasz hossza (${a} jel) elárulja: ${wrong.join(', ')}`);
  if (q.why.length < WHY_MIN) err(`az indoklás túl rövid: ${q.why.length} jel, legalább ${WHY_MIN} kell`);
  if (!t) return;
  const heard = [...spokenOf(t), q.q, ...optionsOf(q)].map(plain);
  for (const s of [q.why, ...q.whyNot]) for (const [, part] of s.matchAll(QUOTE)) if (!heard.some(h => h.includes(plain(part)))) err(`az idézet nem hangzik el: ${part}`);
  if (!q.from) return;
  const n = t.lines?.length || 0;
  if (!q.from.length || q.from.some((x, i) => !Number.isInteger(x) || x < 1 || x > n || (i && x <= q.from[i - 1]))) err(`a bizonyíték (from) a megszólalások növekvő sorszáma, 1–${n}: ${q.from.join(', ')}`);
  if (![...q.why.matchAll(QUOTE)].length) err('az indoklás idézzen a hanganyagból: 「…」');
  if (plain(q.a).length > 8 && heard.slice(0, spokenOf(t).length).some(h => h.includes(plain(q.a)))) err(`a jó válasz szó szerint elhangzik: ${q.a}`);
}

// A nyelvtani kérdések mezői: a sorrendnél plusz order, a szövegnél text van a mondat és a fordítás helyett
const ORDER_FIELDS = FIELDS.flatMap(f => (f === 'wrong' ? [f, 'order'] : [f]));
const TEXT_FIELDS = FIELDS.flatMap(f => (f === 'jp' ? ['text'] : f === 'hu' ? [] : [f]));
// Az olvasás kérdései: a szöveg, a kérdés és a fordítása, végül mire kérdez, és hol a bizonyíték
const READ_FIELDS = ['id', 'type', 'text', 'q', 'hu', 'a', 'wrong', 'why', 'whyNot', 'focus', 'from', 'level', 'status'];
// A hallás kérdései: a hanganyag, a kérdés és a fordítása; voice: a csak elhangzó válaszok hangja; from: a bizonyíték
const LISTEN_FIELDS = ['id', 'type', 'audio', 'q', 'hu', 'a', 'wrong', 'why', 'whyNot', 'from', 'level', 'status'];
const withVoice = fields => fields.flatMap(f => (f === 'a' ? ['voice', f] : [f]));
const SAY_FIELDS = withVoice(LISTEN_FIELDS).filter(f => f !== 'from');

// pre: az azonosító betűjele; n: ennyi kell egy vizsgához; len: a mondat hossza jelben, a jó válasszal kitöltve;
// grammar: a célja szerkezet, nem szó; wrong: a rossz válaszok száma, ha nem három
export const TYPES = {
  kanji_read: { pre: 'kr', n: 8, len: [15, 35], check: kanjiRead },
  orthography: { pre: 'or', n: 6, len: [15, 35], check: orthography },
  context: { pre: 'ct', n: 11, len: [20, 40], check: context },
  paraphrase: { pre: 'pa', n: 5, len: [15, 35], check: paraphrase },
  usage: { pre: 'us', n: 5, len: [20, 40], check: usage },
  grammar_form: { pre: 'gf', n: 13, len: [20, 50], check: grammarForm, grammar: true },
  grammar_order: { pre: 'go', n: 5, len: [25, 50], check: grammarOrder, grammar: true, fields: ORDER_FIELDS },
  grammar_text: { pre: 'gt', n: 5, check: ownText, grammar: true, fields: TEXT_FIELDS },
  read_short: { pre: 'rs', n: 4, check: reading, fields: READ_FIELDS },
  read_medium: { pre: 'rm', n: 6, check: reading, fields: READ_FIELDS },
  read_long: { pre: 'rl', n: 4, check: reading, fields: READ_FIELDS },
  read_info: { pre: 'ri', n: 2, check: reading, fields: READ_FIELDS },
  listen_task: { pre: 'lt', n: 6, check: listening, fields: LISTEN_FIELDS },
  listen_point: { pre: 'lp', n: 6, check: listening, fields: LISTEN_FIELDS },
  listen_gist: { pre: 'lg', n: 3, check: listening, fields: withVoice(LISTEN_FIELDS) },
  listen_say: { pre: 'ls', n: 4, check: listening, fields: SAY_FIELDS, wrong: 2 },
  listen_reply: { pre: 'lr', n: 9, check: listening, fields: SAY_FIELDS, wrong: 2 }
};
const wrongCount = q => TYPES[q.type].wrong || 3;

/* ── Közös szabályok ───────────────────────────────────── */
// A furigana levezethető; a japán kérdésszövegben csak ott áll, ahol N3 fölötti kandzsi kéri
function furigana(s, err, needed) {
  for (const m of s.matchAll(RUBY)) {
    const [all, base, reading] = m;
    if (!readable(base, reading, s.slice(m.index + all.length))) err(`a furigana nem vezethető le: ${base}[${reading}]`);
    if (needed && kanjiOf(base).every(c => EXAM_KANJI.has(KANJI.get(c)?.jlpt))) err(`fölösleges furigana (N5–N3 kandzsi): ${base}[${reading}]`);
  }
  if (/[[\]]/.test(s.replace(RUBY, ''))) err(`hibás furigana-jelölés: ${s}`);
}
function kanjiLevel(s, err) {
  for (const c of kanjiOf(s.replace(RUBY, ''))) {
    const lv = KANJI.get(c)?.jlpt;
    if (!EXAM_KANJI.has(lv)) err(`N3 fölötti kandzsi furigana nélkül: ${c} (${lv || 'nincs a kandzsiadatban'})`);
  }
}

// Az alak ellenőrzése; hamis, ha a többi szabály ezen a kérdésen nem futtatható
function shape(q, err) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) { err('nem kérdés'); return false; }
  if (!Object.hasOwn(TYPES, q.type)) { err(`ismeretlen feladattípus: ${q.type}`); return false; }
  const fields = TYPES[q.type].fields || FIELDS;
  if (Object.keys(q).join() !== fields.join()) { err(`a mezők sora nem ${fields.join(', ')}: ${Object.keys(q).join(', ')}`); return false; }
  for (const k of ['wrong', 'whyNot']) if (!Array.isArray(q[k]) || q[k].length !== wrongCount(q)) { err(`pontosan ${wrongCount(q) === 2 ? 'két' : 'három'} elem kell: ${k}`); return false; }
  if (q.order && (!Array.isArray(q.order) || q.order.length !== 4)) { err('pontosan négy darab kell: order'); return false; }
  if (q.from !== undefined && !Array.isArray(q.from)) { err('lista kell: from'); return false; }
  const strings = fields.filter(k => k !== 'from').flatMap(k => [].concat(q[k]).map(s => [k, s]));
  const bad = strings.filter(([, s]) => typeof s !== 'string' || !s || s !== s.trim() || / {2}/.test(s) || s !== s.normalize('NFC'));
  for (const [k, s] of bad) err(`üres vagy hibás szöveg (${k}): ${s}`);
  return !bad.length;
}

function targetWord(q, err) {
  if (!['N3', 'N4'].includes(q.level)) err(`a célszó szintje csak N3 vagy N4 lehet: ${q.level}`);
  if (!byKana.has(q.src)) err(`a célszó nincs a szókincsben: ${q.src}`);
  else if (!byKana.get(q.src).some(w => w.jlpt === q.level)) err(`a célszó szintje nem ${q.level} a szókincsben: ${q.src}`);
}
// A célszerkezet a grammar_n3.js-ben van, tehát N3-as, és a kitöltött mondatban tényleg ott áll
function targetPattern(q, err, texts) {
  if (q.level !== 'N3') err(`a célszerkezet szintje csak N3 lehet: ${q.level}`);
  if (!GRAMMAR.has(q.src)) return err(`a célszerkezet nincs a grammar_n3.js-ben: ${q.src}`);
  const gap = q.text && textGap(gapNo(q));
  const from = q.text ? (texts.find(t => t?.id === q.text)?.text || []).filter(p => p.jp.includes(gap)).map(p => p.jp.replace(gap, q.a)) : sentencesOf(q);
  if (!from.some(s => hasPattern(s, q.src))) err(`a célszerkezet nincs a kitöltött mondatban: ${q.src}`);
}

const huText = (s, err) => {
  if (HU_BAD.test(s)) err(`gondolatjel, felkiáltójel vagy emodzsi: ${s}`);
  if (!HU_END.test(s)) err(`a magyar szöveg nem mondatvéggel zárul: ${s}`);
};
const JP = /[ぁ-ヺ㐀-鿿]/;
const translation = (s, err) => { if (!HU_START.test(s) || JP.test(s)) err(`a fordítás nagybetűs, tisztán magyar mondat legyen: ${s}`); };

function common(q, err, texts) {
  const t = TYPES[q.type];
  const tail = q.text ? `-[1-${TEXTS[t.pre].n}]` : q.audio ? '-1' : '';
  if (!new RegExp(`^n3-${t.pre}-\\d{3}${tail}$`).test(q.id)) err(`az azonosító nem n3-${t.pre}-000${tail && '-1'} alakú`);
  if (!STATUSES.includes(q.status)) err(`ismeretlen állapot: ${q.status}`);
  if (t.grammar) targetPattern(q, err, texts); else if (q.src) targetWord(q, err);
  if (new Set(optionsOf(q).map(kanjiView)).size !== wrongCount(q) + 1) err('ismétlődő válasz');
  if (new Set(q.whyNot).size !== wrongCount(q)) err('ismétlődő indoklás');
  if (/[{}（）]/.test(optionsOf(q).join(''))) err('a válaszban nem állhat aláhúzás vagy hiány');

  // Japán szöveg: szint, furigana, hossz. Az írásmód rossz válaszaiban N3 fölötti kandzsi is állhat, de ismert legyen.
  const loose = q.type === 'orthography' ? q.wrong : [];
  for (const s of [q.jp, q.q, ...optionsOf(q)].filter(Boolean)) {
    furigana(s, err, true);
    if (!loose.includes(s)) kanjiLevel(s, err);
    else for (const c of kanjiOf(s)) if (!KANJI.has(c)) err(`a kandzsi nincs a kandzsiadatban: ${c}`);
  }
  for (const s of sentencesOf(q)) {
    const n = plain(s).length;
    if (!SENTENCE_END.test(s) && !DIALOG.test(s)) err(`a mondat nem 。 vagy ？ jellel zárul: ${s}`);
    if (n < t.len[0] || n > t.len[1]) err(`a mondat hossza ${n} jel, ${t.len.join('–')} kell: ${plain(s)}`);
  }

  // Magyar szöveg
  for (const s of [q.hu, q.why, ...q.whyNot].filter(Boolean)) { huText(s, err); furigana(s, err, false); }
  if (q.hu) translation(q.hu, err);
}

/* ── Szövegek ──────────────────────────────────────────── */
// Ugyanaz a forma, mint a leckék olvasmánya (title, titleHu, text, words), a tájékoztatóban táblázattal is
const TEXT_FIELDS_OF = ['id', 'title', 'titleHu', 'text', 'words'];
const TEXT_END = /[。？]」?$/;
const filled = s => typeof s === 'string' && s && s === s.trim();
const isTable = r => Array.isArray(r) && r.length > 2 && r.every(row => Array.isArray(row) && row.length > 1 && row.length === r[0].length && row.every(filled));
// Egy elem hibája; next: az utána álló elem. A mondatvég nélküli sor és a táblázat után új sornak kell kezdődnie.
function partError(p, next, kind) {
  const keys = Object.keys(p || {}).join();
  const alone = !next || next.par || next.rows;
  if (keys === 'rows,huRows') {
    if (!kind.rows) return 'ebben a szövegben nem lehet táblázat';
    if (![p.rows, p.huRows].every(isTable) || p.rows.length !== p.huRows.length || p.rows[0].length !== p.huRows[0].length) return 'a táblázat (rows, huRows) legalább fejléc és két sor, a kettő azonos alakú';
    return alone ? '' : 'a táblázat után új sor kell (par)';
  }
  if (!/^jp,hu(,par)?$/.test(keys) || !filled(p.jp) || !filled(p.hu) || ('par' in p && p.par !== true)) return 'egy mondat mezői: jp, hu és új bekezdésnél par: true';
  if (!TEXT_END.test(p.jp) && !(kind.lines && p.par && alone)) return `a mondat nem 。 vagy ？ jellel zárul: ${p.jp}`;
  return '';
}

function checkText(t, items, err) {
  if (!t || typeof t !== 'object' || Object.keys(t).join() !== TEXT_FIELDS_OF.join()) return err(`a szöveg mezőinek sora nem ${TEXT_FIELDS_OF.join(', ')}`);
  const kind = TEXTS[textKind(t.id)];
  if (!kind) return err('ilyen szöveghez még nincs ellenőrző szabály');
  if (!Array.isArray(t.words) || t.words.length) err('a szómagyarázatnak (words) még nincs ellenőrző szabálya');
  if (!Array.isArray(t.text) || !t.text.length) return err('a szöveg üres');
  const bad = t.text.map((p, i) => partError(p, t.text[i + 1], kind)).filter(Boolean);
  if (bad.length) return bad.forEach(err);
  const parts = t.text.filter(p => p.jp);
  if (kind.rows && parts.length === t.text.length) err('a tájékoztatóban táblázat is kell');
  for (const s of [t.title, ...t.text.flatMap(strOf)]) { furigana(s, err, true); kanjiLevel(s, err); }
  for (const p of parts) if (TEXT_END.test(p.jp)) huText(p.hu, err);
  for (const s of [t.titleHu, ...parts.map(p => p.hu)]) translation(s, err);
  for (const s of t.text.filter(p => p.rows).flatMap(p => p.huRows.flat())) if (HU_BAD.test(s) || JP.test(s)) err(`a fordított táblázat tisztán magyar legyen, gondolatjel nélkül: ${s}`);

  const whole = textJp(t);
  const own = items.filter(q => q.text === t.id);
  const nums = [...Array(kind.n).keys()].map(i => i + 1);
  if (kind.gaps && (whole.match(/（[^）]*）/g) || []).join('') !== nums.map(textGap).join('')) err(`a hiányok sorban, egyszer-egyszer kellenek: ${nums.map(textGap).join('')}`);
  if (own.map(gapNo).join('') !== nums.join('')) return err(`a szövegnek ${kind.n} kérdése legyen, ${kind.gaps ? 'a hiányok sorrendjében' : 'sorszám szerint'}: ${own.map(q => q.id).join(', ')}`);
  const missing = (kind.focus || []).filter(f => !own.some(q => q.focus === f));
  if (missing.length) err(`hiányzó kérdésfajta: ${missing.join(', ')}`);
  if (!kind.gaps) for (const [, part] of whole.matchAll(UNDER)) {
    if (own.filter(q => q.q.match(ASKED)?.[1] === part).length !== 1) err(`az aláhúzott részre pontosan egy kérdés kell: ${part}`);
  }
  const n = plain(kind.gaps ? own.reduce((s, q) => s.replace(textGap(gapNo(q)), q.a), whole) : whole).length;
  if (n < kind.len[0] || n > kind.len[1]) err(`a szöveg hossza ${n} jel, ${kind.len.join('–')} kell`);
}

/* ── Hanganyagok ───────────────────────────────────────── */
const between = (n, [low, high]) => n >= low && n <= high;
function checkAudio(t, items, err) {
  const kind = t && typeof t === 'object' && AUDIO[audioKind(t.id)];
  if (!kind) return err('ilyen hanganyaghoz még nincs ellenőrző szabály');
  if (Object.keys(t).join() !== kind.keys) return err(`a hanganyag mezőinek sora nem ${kind.keys.replaceAll(',', ', ')}`);
  const lines = t.lines || [];
  if (!Array.isArray(lines) || lines.some(l => Object.keys(l || {}).join() !== 'who,jp,hu' || !filled(l.jp) || !filled(l.hu))) return err('egy megszólalás mezői: who, jp, hu');
  if (kind.scene && ![t.scene, t.sceneHu].every(filled)) return err('üres helyzetleírás');
  const own = items.filter(q => q.audio === t.id);
  if (own.length !== 1) err(`a hanganyagnak pontosan egy kérdése legyen: ${own.map(q => q.id).join(', ') || 'nincs'}`);

  for (const s of spokenOf(t)) {
    furigana(s, err, true); kanjiLevel(s, err);
    if (!SENTENCE_END.test(s)) err(`a mondat nem 。 vagy ？ jellel zárul: ${s}`);
    if (MARKED.test(s)) err(`felolvasva nem egyértelmű jel: ${s}`);
  }
  for (const s of [t.sceneHu, ...lines.map(l => l.hu)].filter(Boolean)) { huText(s, err); translation(s, err); }
  if (kind.scene && !between(plain(t.scene).length, kind.scene)) err(`a helyzet hossza ${plain(t.scene).length} jel, ${kind.scene.join('–')} kell`);
  if (!kind.len) return;

  if (lines.some(l => !['f', 'm'].includes(l.who))) err('a beszélő f vagy m');
  const speakers = new Set(lines.map(l => l.who)).size;
  const turns = lines.every((l, i) => !i || l.who !== lines[i - 1].who);
  if (kind.sentences ? speakers > 1 && !turns : !turns) err('a két beszélő felváltva szólal meg');
  if (kind.lines && !between(lines.length, kind.lines)) err(`${lines.length} megszólalás, ${kind.lines.join('–')} kell`);
  const whole = lines.map(l => plain(l.jp)).join('');
  const sentences = (whole.match(/[。？]/g) || []).length;
  if (kind.sentences && !between(sentences, kind.sentences)) err(`${sentences} mondat, ${kind.sentences.join('–')} kell`);
  if (!between(whole.length, kind.len)) err(`a hanganyag hossza ${whole.length} jel, ${kind.len.join('–')} kell`);
  if (kind === AUDIO.lr && own[0] && own[0].voice === lines[0]?.who) err('a válasz a másik beszélő hangján szóljon');
}

/* ── Az egész bank ─────────────────────────────────────── */
// Az olvasat-kérdés szavának olvasata, illetve az írásmód-kérdés szavának kandzsis alakja más kérdésben nem látszhat
function leaks(items, texts, audio, err) {
  const visible = q => [...(q.text ? texts.find(t => t?.id === q.text)?.text?.flatMap?.(strOf) || [] : q.audio ? spokenOf(audio.find(t => t?.id === q.audio)) : [q.jp]), q.q, ...optionsOf(q)].filter(Boolean);
  for (const q of items) {
    const u = q.type === 'kanji_read' ? underlined(q) : null;
    if (q.type === 'kanji_read' && u) {
      for (const o of items) if (o !== q) for (const s of visible(o)) {
        const ruby = [...s.matchAll(RUBY)].some(m => m[1] === head(u) && q.a.startsWith(m[2]));
        if (ruby || [q.a, q.src].some(k => s.includes(k))) err(q.id, `a megoldása (${q.a}) látszik itt: ${o.id}`);
      }
    }
    if (q.type === 'orthography') {
      const forms = [q.a, ...formsOf(q.src).filter(f => KANJI_RE.test(f) && head(f) === head(q.a))];
      for (const o of items) if (o !== q) for (const s of visible(o)) {
        if (forms.some(f => kanjiView(s).includes(f))) err(q.id, `a megoldása (${q.a}) látszik itt: ${o.id}`);
      }
    }
  }
}

export function checkBank(bank) {
  const errors = [];
  const err = (id, msg) => { const line = `${id}: ${msg}`; if (!errors.includes(line)) errors.push(line); };
  const counts = Object.fromEntries(Object.keys(TYPES).map(t => [t, 0]));
  if (Object.keys(bank || {}).join() !== 'items,texts,audio' || ![bank.items, bank.texts, bank.audio].every(Array.isArray)) {
    err('bank', 'a felső szint három lista: items, texts, audio');
    return { errors, counts };
  }

  const good = [];
  const ids = new Set(), seen = new Map(), srcs = new Map();
  bank.items.forEach((q, i) => {
    const id = q?.id || `${i + 1}. kérdés`;
    if (ids.has(id)) err(id, 'ismétlődő azonosító');
    ids.add(id);
    if (!shape(q, m => err(id, m))) return;
    good.push(q);
    counts[q.type]++;
    common(q, m => err(id, m), bank.texts);
    TYPES[q.type].check(q, m => err(id, m), bank.texts, bank.audio);
    for (const s of sentencesOf(q).map(plain)) { if (seen.has(s)) err(id, `ismétlődő mondat (${seen.get(s)}): ${s}`); seen.set(s, id); }
    if (!q.src) return;
    // Egy szó feladattípusonként, egy szerkezet a három nyelvtani típusban együtt is csak egyszer lehet cél
    const { grammar } = TYPES[q.type];
    const key = grammar ? q.src : `${q.type}:${q.src}`;
    if (srcs.has(key)) err(id, `ugyanez a ${grammar ? 'célszerkezet' : 'célszó ebben a feladattípusban'} már szerepel (${srcs.get(key)}): ${q.src}`);
    srcs.set(key, id);
  });
  bank.texts.forEach((t, i) => {
    const id = t?.id || `${i + 1}. szöveg`;
    if (ids.has(id)) err(id, 'ismétlődő azonosító');
    ids.add(id);
    checkText(t, good, m => err(id, m));
  });
  const heard = new Map(); // ugyanaz a megszólalás vagy helyzet két hanganyagban
  bank.audio.forEach((t, i) => {
    const id = t?.id || `${i + 1}. hanganyag`;
    if (ids.has(id)) err(id, 'ismétlődő azonosító');
    ids.add(id);
    checkAudio(t, good, m => err(id, m));
    for (const s of spokenOf(t).map(x => plain(String(x)))) { if (s.length > 12 && heard.has(s)) err(id, `ismétlődő megszólalás (${heard.get(s)}): ${s}`); heard.set(s, id); }
  });
  for (const t of Object.keys(TYPES)) {
    const n4 = good.filter(q => q.type === t && q.level === 'N4').length;
    if (n4 * 5 > counts[t]) err('bank', `túl sok N4-es célszó (${t}): ${n4} / ${counts[t]}, legfeljebb minden ötödik lehet`);
  }
  // Az olvasás és a hallás jó válasza ne legyen rendszeresen a leghosszabb
  for (const [name, list] of [['az olvasás', good.filter(q => q.focus)], ['a hallás', good.filter(q => q.audio)]]) {
    const longest = list.filter(q => q.wrong.every(w => plain(w).length < plain(q.a).length)).length;
    if (longest * 2 > list.length) err('bank', `${name} kérdéseiben túl gyakran a jó válasz a leghosszabb: ${longest} / ${list.length}, legfeljebb minden második lehet`);
  }
  leaks(good, bank.texts, bank.audio, err);
  return { errors, counts };
}

/* ── Fájl, feladatlap, parancssor ──────────────────────── */
export const loadBank = (file = BANK_FILE) => JSON.parse(readFileSync(file, 'utf8'));
// A bank kötött szövege: egy kérdés egy sor, hogy a változás a verziókezelőben kérdésenként olvasható legyen
const listText = (name, list) => `"${name}": [${list.length ? `\n${list.map(x => JSON.stringify(x)).join(',\n')}\n` : ''}]`;
export const bankText = bank => `{\n${['items', 'texts', 'audio'].map(k => listText(k, bank[k])).join(',\n')}\n}\n`;

// A kérdések kulcs nélkül: az aláhúzott rész 【…】, a furigana 漢字[かな]; a szöveg az első kérdése előtt áll. A hallásnál a
// leírt hanganyag a vizsga sorrendjében: ahol a válaszok le vannak írva, a kérdés a párbeszéd előtt is elhangzik.
const mark = s => s.replaceAll('{', '【').replaceAll('}', '】');
export function sheet({ items, texts, audio = [] }) {
  const shown = new Set();
  const head = q => {
    if (q.audio) {
      const t = audio.find(x => x.id === q.audio);
      return [q.id, t.scene, !q.voice && q.q, ...(t.lines || []).map(l => `${WHO[l.who]}：${l.jp}`), q.q].filter(Boolean).join('\n');
    }
    if (!q.text) return `${q.id}  ${mark(q.jp)}`;
    const t = texts.find(x => x.id === q.text), first = !shown.has(q.text);
    shown.add(q.text);
    const part = p => (p.rows ? `\n${p.rows.map(r => r.join(' | ')).join('\n')}` : (p.par ? '\n' : '') + mark(p.jp));
    const body = first ? `${t.id}  ${t.title}\n${t.text.map(part).join('')}\n\n` : '';
    return `${body}${q.id}  ${q.q || textGap(gapNo(q))}`;
  };
  return items.map(q => [head(q), ...sheetOptions(q).map((o, i) => `   ${i + 1}. ${o}`)].join('\n')).join('\n\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find(a => !a.startsWith('--'));
  const bank = loadBank(file ? path.resolve(file) : BANK_FILE);
  if (args.includes('--feladatlap')) console.log(sheet(bank));
  else {
    const { errors, counts } = checkBank(bank);
    for (const e of errors) console.error(`HIBA  ${e}`);
    console.log(`N3 kérdésbank: ${Object.entries(counts).map(([t, n]) => `${t} ${n}`).join(', ')}; hiba: ${errors.length}`);
    if (errors.length) process.exitCode = 1;
  }
}
