// LexiLearn – core/merge.js
// V13.178: két állapot összefésülése adatvesztés nélkül (a felhő és az eszköz, vagy ugyanazon az eszközön két ablak).
// Tiszta függvények, DOM és tárolás nélkül. Háromutas: a közös alap (amit mindkét oldal utoljára egyformán látott)
// mutatja meg, melyik oldal változott:
//   - csak az egyik oldal változott → az a változat marad;
//   - mindkettő → szavanként és kártyánként (eredeti, fordított) a frissebb ismétlés, a számlálók összeadódnak;
//   - nincs közös alap (az első szinkron ezzel a verzióval) → a frissebb ismétlés, a számlálókból a nagyobb.
// Egy ismétlés sosem íródik vissza egy régebbire (cardOrder), és a napi napló meg a tanult napok sosem fogynak: egy régi
// verziójú eszköz a felhőt még vakon írja felül, és ez a két védelem ellene is megtartja a frisset.
//   - két külön szerzett haladás (disjoint: vendég → fiók, vagy egy fiók első szinkronja egy új eszközön) → a frissebb
//     ismétlés, a számlálók összeadódnak; az alap itt csak az, ami mindkettőben meglehet (egy visszatöltött mentés).
// Az ütemezéshez (srs/) nem nyúl: a kártyákat egészben hagyja, csak azt dönti el, melyik oldalé marad.

// Kulcssorrendtől független JSON (a Firestore-ból visszaolvasott objektumok sorrendje eltérhet)
function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(v => stableStringify(v === undefined ? null : v)).join(',') + ']';
  const keys = Object.keys(value).filter(k => value[k] !== undefined).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
}

// A __proto__ nevű mező sosem adat: átmásolva az összes objektum közös ősét (Object.prototype) írná felül
const keysOf = o => Object.keys(o).filter(k => k !== '__proto__');
const eq = (a, b) => a === b || stableStringify(a) === stableStringify(b);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const num = v => (isNum(v) ? v : 0);

// Számláló: az alaphoz képest mindkét oldal növekménye; alap nélkül a nagyobb
const addUp = (b, l, r, known) => (known ? num(b) + Math.max(0, num(l) - num(b)) + Math.max(0, num(r) - num(b)) : Math.max(num(l), num(r)));

/* ── Kártyák és szavak ───────────────────────────────────── */

// Melyik ismétlés a frissebb: > 0, ha az a. Előbb az utolsó ismétlés napja, azon belül az ismétlések száma.
function cardOrder(a, b) {
  if (!a || !b) return (a ? 1 : 0) - (b ? 1 : 0);
  return String(a.last || '').localeCompare(String(b.last || '')) || num(a.reps) - num(b.reps);
}

// A fordított kártyát (srsRev) az app magától osztja ki, a megnyitáskor, még a szinkron előtt. A kiosztás napja ezért nem ismétlés:
// ami már értékelt, azt egy értékeletlen példány sosem előzi meg, bármilyen napú; két értékeletlenből a korábban kiosztott marad.
const isRated = card => num(card.reps) > 0 || num(card.s) > 0;
function reverseOrder(a, b) {
  if (!a || !b || (isRated(a) && isRated(b))) return cardOrder(a, b);
  if (isRated(a) || isRated(b)) return isRated(a) ? 1 : -1;
  return String(b.last || '').localeCompare(String(a.last || '')) || String(b.due || '').localeCompare(String(a.due || ''));
}
const orderOf = field => (field === 'srsRev' ? reverseOrder : cardOrder);
// Egészben átvett szóállapot (csak az egyik oldal változott): az értékelt fordított kártya ekkor is megmarad
const keepRated = (stats, other) => (stats.srsRev && other.srsRev && !isRated(stats.srsRev) && isRated(other.srsRev) ? { ...stats, srsRev: other.srsRev } : stats);

function mergeCard(b, l, r, known, keepLocal, cmp = cardOrder) {
  if (eq(l, r)) return l;
  const order = cmp(l, r);
  if (order) return order > 0 ? l : r;
  if (known && eq(l, b)) return r; // azonos ismétlés, más esedékesség (halasztás, gyakorlásban rontott szó)
  return known || keepLocal ? l : r;
}

const earliest = (a, b) => (a && b ? (a < b ? a : b) : a || b);
const CARD_FIELDS = ['srs', 'srsRev'];
const FIRST_DAYS = ['learnedAt', 'practiceLearnedAt', 'introducedAt'];
const WORD_COUNTERS = ['totalCorrect', 'totalWrong'];

const isBlankStats = s => !Object.values(s).some(Boolean);
// Haladás és jelölés nélküli szó: ezeket nem mentjük a közös alapba és nem töltjük fel (a „Tudom”-mal elkezdett már nem ilyen)
const isBlankWord = w => !w.bookmarked && !w.lessonFocus && isBlankStats(w.stats || {});

// r régebbi, mint amit már láttunk: egy elavult eszköz írta vissza
const wentBack = (l, r) => num(r.lastAttempt) < num(l.lastAttempt)
  || CARD_FIELDS.some(f => (r[f] || !r.srsSuspended) && orderOf(f)(l[f], r[f]) > 0);

function mergeWordStats(b, l, r, { trusted = true, keepLocal = false, disjoint = false } = {}) {
  if (!r || (!disjoint && eq(l, r))) return l;
  if (!l || isBlankStats(l)) return r;
  let known = isObj(b) && !disjoint;
  if (known && eq(r, b)) return keepRated(l, r);
  if (known && eq(l, b)) {
    if (trusted || !wentBack(l, r)) return keepRated(r, l);
    known = false;
  }
  const base = known || disjoint ? b || {} : {};
  const lAt = num(l.lastAttempt), rAt = num(r.lastAttempt);
  const newer = lAt === rAt ? (known || keepLocal ? l : r) : lAt > rAt ? l : r;
  const out = { ...(newer === l ? r : l), ...newer };
  WORD_COUNTERS.forEach(k => { if (k in out) out[k] = addUp(base[k], l[k], r[k], known || disjoint); });
  if (lAt || rAt) out.lastAttempt = Math.max(lAt, rAt);
  FIRST_DAYS.forEach(k => { const d = earliest(l[k], r[k]); if (d) out[k] = d; });
  // Kézi szüneteltetés: amelyik oldal változtatott rajta, az dönt; alap nélkül a frissebb kártya, egyébként a felhő
  const paused = known ? (!!l.srsSuspended === !!base.srsSuspended ? !!r.srsSuspended : !!l.srsSuspended) : !!(keepLocal ? l : r).srsSuspended;
  if (paused) out.srsSuspended = true; else delete out.srsSuspended;
  CARD_FIELDS.forEach(k => {
    const card = k === 'srs' && paused ? null : mergeCard(base[k], l[k], r[k], known, keepLocal, orderOf(k));
    if (card) out[k] = card; else delete out[k];
  });
  return out;
}

// Egy mező, amelynél nincs mit összeadni: a változtató oldalé; ütközésnél a helyi, alap nélkül a másiké
function pickField(b, l, r, known, keepLocal) {
  if (r === undefined || eq(l, r)) return l;
  if (!known) return keepLocal ? l : r;
  return eq(l, b) ? r : l;
}

const isBuiltIn = w => w.source === 'data_js' || w.source === 'dekiru';
// A szövege is megvan-e. A felhőből és egy frissebb verzió tárából a beépített szónak csak a haladása jön (keepUnknown): amíg a jelentése
// nincs meg, a haladását megtartjuk, de a tanuló sehol sem találkozik vele. A saját szónak mindig van szövege
const hasText = w => !isBuiltIn(w) || !!w.hu;
const FLAGS = ['bookmarked', 'lessonFocus'];
const OWN_FIELDS = ['en', 'hu', 'tags', 'diff', 'syn', 'sentence', 'romaji', 'onyomi', 'kunyomi', 'lesson'];

// Egy szó helyben frissítve; igaz, ha változott. b: az alap ugyanerről a szóról (vagy undefined), r: a másik oldalé
function mergeWord(b, local, r, opts) {
  let changed = false;
  const set = (k, v) => { if (v !== undefined && !eq(local[k], v)) { local[k] = v; changed = true; } };
  const known = !!b && !opts.disjoint;
  if (r.stats) set('stats', mergeWordStats(b ? b.stats || {} : undefined, local.stats, r.stats, opts));
  FLAGS.forEach(k => {
    if (r[k] === undefined) return;
    // Vendég haladás átvétele (opts.adopt): a vendégként adott jelölés átkerül, a meglévő marad. Ami egy visszatöltött
    // mentésből való (b), azt a fiókban közben szándékosan levehették: az csak akkor kerül át, ha adopt.all
    const own = !!opts.adopt && !!r[k] && !b?.[k];
    if (own) opts.adopt.took(local, k);
    set(k, own || (opts.adopt?.all && r[k]) ? true : pickField(!!b?.[k], !!local[k], !!r[k], known, opts.keepLocal));
  });
  if (!isBuiltIn(local)) OWN_FIELDS.forEach(k => { if (r[k] !== undefined) set(k, pickField(b?.[k], local[k], r[k], known, opts.keepLocal)); });
  return changed;
}

// Egy szó párja egy másik listában: azonosító, alak, vagy a régi (átnevezés előtti) alak szerint
function finder(words, renamed = new Map()) {
  const byId = new Map(), byEn = new Map();
  (words || []).forEach(w => { byId.set(w.id, w); if (w.en) byEn.set(w.en, w); });
  return w => byId.get(w.id) || byEn.get(w.en) || (renamed.has(w.en) ? byEn.get(renamed.get(w.en)) : undefined);
}

// Szólista helyben frissítve; a változott szavak száma. renamed: Map (mai alak → régi alak), a még régi alakú szóhoz
// Az alapban csak a haladással bíró szavak vannak: ha van alap, a belőle hiányzó szó akkor még érintetlen volt
function mergeWords(baseWords, localWords, remoteWords, { renamed = new Map(), trusted = true, keepLocal = false, disjoint = false, adopt = null, keepUnknown = false } = {}) {
  const remoteOf = finder(remoteWords, renamed), baseOf = finder(baseWords, renamed);
  let changed = 0;
  localWords.forEach(local => {
    const r = remoteOf(local);
    if (r && mergeWord(baseOf(local) || (baseWords ? { stats: {} } : undefined), local, r, { trusted, keepLocal, disjoint, adopt })) changed++;
  });
  // Csak a másik oldalon létező saját szavak (a beépítettek az app adataiból jönnek; keepUnknown: ha van haladásuk, azok is)
  const ids = new Set(localWords.map(w => w.id)), ens = new Set(localWords.map(w => w.en));
  (remoteWords || []).forEach(r => {
    if ((isBuiltIn(r) && (!keepUnknown || isBlankWord(r))) || ids.has(r.id) || (r.en && ens.has(r.en))) return;
    localWords.push(isBuiltIn(r) ? { hu: '', tags: [], ...r } : r); // a beépített szónak csak a haladása jön: a szövegét az app adja
    if (adopt) FLAGS.forEach(k => { if (r[k] && !baseOf(r)?.[k]) adopt.took(r, k); });
    changed++;
  });
  return changed;
}

/* ── Statisztika ─────────────────────────────────────────── */

const TOP_COUNTERS = new Set(['totalSessions', 'totalCorrect', 'totalWrong']);
const NEVER_SHRINK = new Set(['studyDays', 'restoredDays', 'grammarRead', 'courseContent']);
const LATER_DAY = new Set(['goalCelebrated', 'weekSeen']);
const huStamp = e => { const p = String(e?.date || '').match(/\d+/g); return p && p.length >= 6 ? p.slice(0, 6).map(x => x.padStart(4, '0')).join('') : null; };

// Lista objektumokból (körök, kitöltések): egyik oldal új eleme sem vész el; ami az egyik oldalon kikerült, kikerül
function mergeList(b, l, r, known, keepAll) {
  const key = v => stableStringify(v);
  const inB = new Set((known && Array.isArray(b) ? b : []).map(key)), inL = new Set(l.map(key)), inR = new Set(r.map(key));
  const kept = keepAll ? l : l.filter(v => inR.has(key(v)) || !inB.has(key(v)));
  return [...kept, ...r.filter(v => !inL.has(key(v)) && (keepAll || !inB.has(key(v))))];
}

// Az előzmények: a felhőben csak az utolsó 100 van, a helyi régebbiek ezért sosem törlődnek; időrendben
// A sorrend mindkét eszközön ugyanaz kell legyen, különben egymás sorrendjét írogatnák felül a felhőben.
function mergeHistory(l, r, onlyRemoteChanged) {
  const inR = new Set(r.map(stableStringify)), extra = l.filter(v => !inR.has(stableStringify(v)));
  if (onlyRemoteChanged || !extra.length) return [...extra, ...r];
  const all = mergeList(null, l, r, false, true);
  const key = v => huStamp(v) + stableStringify(v);
  return all.every(huStamp) ? all.map(v => [key(v), v]).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)).map(x => x[1]) : all;
}

// Dolgozatok kitöltései (globalStats.exams): mindig a két lista uniója, mint az előzményeknél. Kitöltést törölni nem lehet, csak a
// legrégebbi esik ki a korlát fölött; ami az egyik oldalról hiányzik, az ezért nem törlés (a 200-as határnál az unióból úgyis újra kiesik).
// Időrendben, a legutóbbi MAX_EXAM_ATTEMPTS: így két eszköz ugyanarra a listára jut, és a lista nem nőheti ki a felhő dokumentumát.
// Azonos időnél a tartalom dönti el a sorrendet. Ami nem kitöltés (sérült elem), az kimarad.
const MAX_EXAM_ATTEMPTS = 200;
function mergeAttempts(l, r) {
  const list = v => (Array.isArray(v) ? v.filter(isObj) : []);
  return mergeList(null, list(l), list(r), false, true).map(v => [num(v.ts), stableStringify(v), v])
    .sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0)).map(x => x[2]).slice(-MAX_EXAM_ATTEMPTS);
}

const isCounter = path => (path.length === 1 && TOP_COUNTERS.has(path[0])) || path.includes('totals')
  || (path.includes('items') && ['c', 'w'].includes(path[path.length - 1]));

// disjoint: két külön szerzett haladás (vendég és fiók): a számlálók összeadódnak, az alap (b) csak az, ami mindkettőben
// benne lehet (egy visszatöltött mentés); minden más úgy dől el, mintha nem volna alap
// ctx: { known: van közös alap, trusted: a másik oldal is összefésülve írt (nem egy régi verzió vak felülírása) }
function mergeValue(b, l, r, ctx, path) {
  const top = path[0];
  // Az egyenlő számláló nem biztos, hogy ugyanaz a változás (mindkét eszközön egy új válasz), ezért ez az első
  if (top === 'daily' && path.length === 3) return addUp(b, l, r, ctx.known || ctx.disjoint);
  if (isNum(l) && isNum(r) && isCounter(path)) {
    if (ctx.disjoint) return addUp(b, l, r, true);
    if (ctx.known && l !== b && r === b) return l;
    if (ctx.known && ctx.trusted) return l === b ? r : addUp(b, l, r, true);
    return Math.max(l, r);
  }
  // Két egyforma objektum is lehet két külön változás (mindkét eszközön ugyanannyi új válasz): a számlálókig le kell menni
  if (eq(l, r) && !((ctx.known || ctx.disjoint) && isObj(l) && !eq(l, b))) return l;
  const known = ctx.known && ctx.trusted;
  if (top === 'sessionHistory' && path.length === 1 && Array.isArray(l) && Array.isArray(r)) return mergeHistory(l, r, known && eq(l.slice(-r.length), b));
  if (top === 'exams' && path.length === 1 && l !== undefined && r !== undefined) return mergeAttempts(l, r);
  const guarded = top === 'daily' || NEVER_SHRINK.has(top);
  if (guarded && l === undefined) return r;
  if (guarded && r === undefined) return l;
  if (!(guarded && isObj(l) && isObj(r))) {
    if (ctx.known && eq(r, b)) return l;
    if (ctx.known && ctx.trusted && eq(l, b)) return r;
  }
  if (l === undefined) return r;
  if (r === undefined) return l;
  const mine = known || ctx.keepLocal; // ütközésnél ki nyer: a helyi, vagy (alap nélkül) a másik oldal

  if (top === 'lessonTestRuns' && path.length === 2) return mine ? l : r; // egy zárás folyamata egyben marad
  if (top === 'reverseSeeded') return l.day === r.day ? { ...l, n: Math.max(num(l.n), num(r.n)) } : String(l.day) > String(r.day) ? l : r;
  if (isObj(l) && isObj(r)) {
    const out = {};
    [...new Set([...keysOf(l), ...keysOf(r)])].forEach(k => {
      const v = mergeValue(isObj(b) ? b[k] : undefined, l[k], r[k], ctx, [...path, k]);
      if (v !== undefined) out[k] = v;
    });
    // Egy gyakorlóelem (c jó, w hibás, s egymás utáni, t nap): a jó és a hibás összeadódik, a többi a későbbi válaszé
    if (isNum(l.c) && isNum(r.c) && isNum(l.w) && isNum(r.w) && path.includes('items')) {
      const last = String(r.t || '') > String(l.t || '') || (!mine && r.t === l.t) ? r : l;
      return { ...out, ...last, c: out.c, w: out.w };
    }
    return out;
  }
  if (Array.isArray(l) && Array.isArray(r) && [...l, ...r].every(isObj)) return mergeList(b, l, r, known);
  if (isNum(l) && isNum(r)) {
    if (top === 'recordStreak') return Math.max(l, r);
    if (top === 'streakRestores' && known && isNum(b)) return Math.max(0, l + r - b);
  }
  if (top === 'dailySince') return earliest(l, r);
  if (LATER_DAY.has(top)) return String(l) > String(r) ? l : r;
  return mine ? l : r;
}

function mergeStats(b, l, r, { known = false, trusted = true, keepLocal = false, disjoint = false } = {}) {
  if (!isObj(r)) return l;
  if (!isObj(l)) return r;
  return mergeValue(known || disjoint ? b || {} : undefined, l, r, { known: known && !disjoint, trusted, keepLocal, disjoint }, []);
}

// Egy napi feladat: egészben a haladottabb marad, a saját témájával együtt. HB-03: azonos típusnál és célszámnál is eltérhet a téma
// (címke, szavak) vagy a futó 30 másodperc kezdete, mert minden eszköz maga sorsol. Egyenlő haladásnál ezért a másik oldalé marad,
// hacsak az a közös alap óta nem változott: ha mindkét eszköz a sajátját tartaná meg, vég nélkül írnák felül egymást a felhőben.
const questOrder = (a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0) || num(a.progress) - num(b.progress);
function mergeQuest(b, l, r, known) {
  if (eq(l, r)) return l;
  const order = questOrder(l, r);
  if (order) return order > 0 ? l : r;
  return known && eq(r, b) ? l : r;
}

// Napi feladatok: a későbbi nap listája; azonos típusoknál és célszámoknál feladatonként (mergeQuest); ha a két eszköz mást
// sorsolt, az a lista, amelyikben több haladás van (egyenlőnél a felhőé, így mindenhol ugyanaz lesz)
const questScore = q => q.list.reduce((n, x) => n + (x.completed ? 1 : Math.min(0.99, num(x.progress) / (num(x.target) || 1))), 0);
function mergeQuests(b, l, r, { known = false } = {}) {
  if (!isObj(r) || !Array.isArray(r.list) || eq(l, r)) return l;
  if (!isObj(l) || !Array.isArray(l.list)) return r;
  if (l.date !== r.date) return String(l.date || '') > String(r.date || '') ? l : r;
  const id = q => stableStringify([q.id, q.type, q.target]);
  if (l.list.length !== r.list.length || l.list.some((q, i) => id(q) !== id(r.list[i]))) return !(known && eq(l, b)) && questScore(l) > questScore(r) ? l : r;
  return { ...l, list: l.list.map((q, i) => mergeQuest(b?.list?.[i], q, r.list[i], known)) };
}

// Saját listák azonosító szerint; a data.js-ből jövők mindig a helyiek
function mergePlaylists(b, l, r, { known = false } = {}) {
  const own = list => (Array.isArray(list) ? list : []).filter(p => p.source !== 'data_js');
  const file = (Array.isArray(l) ? l : []).filter(p => p.source === 'data_js');
  const lo = own(l), ro = own(r), bo = known ? own(b) : [];
  const at = (list, id) => list.find(p => p.id === id);
  const out = [];
  [...new Set([...ro, ...lo].map(p => p.id))].forEach(id => {
    const x = at(lo, id), y = at(ro, id), z = at(bo, id);
    if (x && y) out.push(pickField(z, x, y, known && !!z));
    else if (x ? !(z && eq(x, z)) : !(z && eq(y, z))) out.push(x || y); // új, vagy a törlés óta módosult
  });
  return [...file, ...out];
}

// Az új érték a meglévő objektumba írva, hogy a futó kör hivatkozásai érvényesek maradjanak
function patchInPlace(target, value) {
  if (target === value) return;
  Object.keys(target).forEach(k => { if (!Object.hasOwn(value, k)) delete target[k]; });
  keysOf(value).forEach(k => {
    if (target[k] === value[k]) return;
    if (Object.hasOwn(target, k) && isObj(target[k]) && isObj(value[k])) patchInPlace(target[k], value[k]);
    else target[k] = value[k];
  });
}

/**
 * A másik oldal állapota az élő állapotba fésülve (helyben).
 * @param appData  { mód: { words, globalStats, dailyQuests, playlists } }
 * @param remote   { words: {mód: []}, stats: {mód: {globalStats, dailyQuests}}, playlists: {mód: []} } – friss, saját példány
 * @param base     ugyanilyen alakú közös alap, vagy null
 * @param opts     { langs, trusted, renamed: mód → Map,
 *                   disjoint: két külön szerzett haladás, a szavak és a statisztika számlálói összeadódnak,
 *                   adopt: { all, took(szó, mező) } a vendég csillagai és zászlói is átkerülnek (csak a vendég haladás átvételekor),
 *                   keepLocal: alap nélkül, döntetlennél a helyi marad (egyébként a másik oldalé) }
 * @returns {boolean} változott-e a helyi állapot
 */
function mergeIntoAppData(appData, remote, base, { langs, trusted = true, keepLocal = false, disjoint = false, renamed = {}, adopt = null, keepUnknown = false } = {}) {
  let changed = false;
  langs.forEach(lang => {
    const local = appData[lang];
    if (remote.words?.[lang]) {
      if (mergeWords(base?.words?.[lang], local.words, remote.words[lang], { renamed: renamed[lang], trusted, keepLocal, disjoint, adopt, keepUnknown })) changed = true;
    }
    const known = !disjoint && !!base?.stats?.[lang];
    const rs = remote.stats?.[lang], bs = base?.stats?.[lang];
    if (rs?.globalStats) {
      const next = mergeStats(bs?.globalStats, local.globalStats, rs.globalStats, { known, trusted, keepLocal, disjoint });
      if (!eq(next, local.globalStats)) { patchInPlace(local.globalStats, next); changed = true; }
    }
    if (rs?.dailyQuests) {
      const next = mergeQuests(bs?.dailyQuests, local.dailyQuests, rs.dailyQuests, { known });
      if (!eq(next, local.dailyQuests)) { local.dailyQuests = next; changed = true; }
    }
    if (remote.playlists?.[lang]) {
      const hasBase = !!base?.playlists?.[lang];
      const next = mergePlaylists(base?.playlists?.[lang], local.playlists, remote.playlists[lang], { known: hasBase });
      if (!eq(next, local.playlists || [])) { local.playlists = next; changed = true; }
    }
  });
  return changed;
}

export {
  cardOrder, finder, FLAGS, hasText, isBlankWord, isBuiltIn, MAX_EXAM_ATTEMPTS, mergeCard, mergeIntoAppData, mergePlaylists, mergeQuests, mergeStats, mergeWordStats, mergeWords, patchInPlace, stableStringify
};
