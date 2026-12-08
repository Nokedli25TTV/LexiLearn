// LexiLearn – patterns/engine.js (V13.159)
// A Nyelvtani minták motorja, a NihonCore Nyelvtani minták moduljából (tiszta függvények, DOM nélkül): a készlet a
// szintek és a kategóriák szerint, a kör kártyái (az ismétlés-ütemezés esedékes és új elemei, vagy adaptívan a
// gyengébb minták, vagy véletlenül; egy körben egy minta csak egyszer, amíg a készlet engedi), a felismerés négy
// lehetősége (a rokon minták, az azonos kategória, aztán bármi), a fordítás tálcája (a mondat tokenjei és legfeljebb
// két csapda a rokon mintákból), a kiegészítés és a fordítás kiértékelése (hibakódok: másik mintázat, rokon mintázat,
// elírás, másik morféma, üres; sorrendhiba), a pontozás, és az ismétlés-ütemező (a NihonCore lépcsői: azonnal, 1, 3,
// 7, 14, 30 nap; helyesre egy, súgó nélkül két lépcsővel feljebb, hibára vissza az elejére).
import { repairSpoken, romajiToKana } from '../listening/engine.js';
import { PATTERN_CATEGORIES, PATTERN_ERRORS } from './data.js';

export const PATTERN_MODES = { recognition: 'Felismerés', cloze: 'Kiegészítés', translate: 'Fordítás' };
export const PATTERN_LEVEL_ORDER = ['N5', 'N4', 'N3'];
export const INTERVALS_DAYS = [0, 1, 3, 7, 14, 30];
export const BOX_LABELS = ['Új vagy azonnal', '1 nap', '3 nap', '7 nap', '14 nap', '30 nap'];
export const PATTERN_ADAPTIVE_MIN = 10;
export const HINT_COST = 3;
const DAY_MS = 86400000;
const PUNCT = '、。・？！';

export const patternCategoryName = id => PATTERN_CATEGORIES.find(c => c.id === id)?.name || id;

const rand = rnd => (typeof rnd === 'function' ? rnd : Math.random);
function shuffled(arr, rnd) {
  const r = rand(rnd);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ── A készlet ───────────────────────────────────────────── */

// A szintek és a kategóriák szerinti készlet (a jegyzékre és a teljes adatra is működik)
// V13.163: a tanulási út lépése felsorolt mintákkal (only): akkor pontosan azok, a szint- és kategória-szűrő nélkül
export const activePool = (list, opts) => (list || []).filter(p => (opts.only ? opts.only.includes(p.id) : opts.jlpt?.[p.jlpt] && opts.cats?.[p.category]));

// Az ütemező elemei: a felismerés és a fordítás mintánként, a kiegészítés példánként egy
export const patternItemId = p => p.id;
export const exampleItemId = (p, i) => `${p.id}:${i}`;
const exampleCount = p => (Array.isArray(p.examples) ? p.examples.length : p.n || 0);
export function itemIdsFor(pool, mode) {
  if (mode !== 'cloze') return pool.map(patternItemId);
  const ids = [];
  pool.forEach(p => { for (let i = 0; i < exampleCount(p); i++) ids.push(exampleItemId(p, i)); });
  return ids;
}

/* ── Az ismétlés-ütemező (a NihonCoreSRS) ───────────────── */

// Egy válasz: 0 = hibás (vissza az elejére, azonnal újra), 1 = helyes súgóval (egy lépcső), 2 = helyes (két lépcső).
// Az állapot: b lépcső, r ismétlések, l hibák, t az utolsó válasz, d a következő esedékesség (ms)
export function srsRecord(store, id, quality, now = Date.now()) {
  const max = INTERVALS_DAYS.length - 1;
  const cur = { b: 0, r: 0, l: 0, t: 0, d: 0, ...(store[id] || {}) };
  cur.r++;
  if (quality === 0) {
    cur.l++;
    cur.b = 0;
    cur.d = now;
  } else {
    cur.b = Math.min(max, cur.b + (quality === 2 ? 2 : 1));
    cur.d = now + INTERVALS_DAYS[cur.b] * DAY_MS;
  }
  cur.t = now;
  store[id] = cur;
  return cur;
}
export const srsQuality = (ok, hintLevel) => (ok ? (hintLevel ? 1 : 2) : 0);

// Az elemek közül az esedékesek, a már látottak és a még újak
export function srsDue(store, ids, now = Date.now()) {
  const due = [];
  const seen = [];
  const unseen = [];
  (ids || []).forEach(id => {
    const s = store?.[id];
    if (!s) { unseen.push(id); return; }
    seen.push(id);
    if ((s.d || 0) <= now) due.push(id);
  });
  return { due, seen, unseen };
}
export function srsBoxes(store) {
  const boxes = INTERVALS_DAYS.map(() => 0);
  Object.values(store || {}).forEach(s => { const b = s.b || 0; if (b >= 0 && b < boxes.length) boxes[b]++; });
  return boxes;
}

/* ── A kör ───────────────────────────────────────────────── */

// Adaptív súly: a pontosság szerint 1× (100%) és 3× (0%) között; még nem gyakorolt mintánál 60%-kal számol
export function adaptiveWeight(stat) {
  const rate = stat && stat.c + stat.w > 0 ? stat.c / (stat.c + stat.w) : 0.6;
  return 1 + (1 - rate) * 2;
}

// Súlyozott húzás visszatevés nélkül; ha a kör hosszabb a készletnél, elölről
function drawWeighted(pool, count, weightOf, rnd) {
  const r = rand(rnd);
  const out = [];
  let bag = pool.slice();
  while (out.length < count && pool.length) {
    if (!bag.length) bag = pool.slice();
    const ws = bag.map(weightOf);
    let x = r() * ws.reduce((s, w) => s + w, 0);
    let k = 0;
    while (k < bag.length - 1 && (x -= ws[k]) > 0) k++;
    out.push(bag.splice(k, 1)[0]);
  }
  return out;
}

// A kör: [{ pattern, ex }] (ex: a példa sorszáma). SRS-nél az esedékesek, aztán az újak (mindkettő keverve), a
// maradék véletlenül; adaptívan (legalább 10 válasz után) a gyengébb minták gyakrabban; különben véletlenül
export function pickRound(pool, { mode = 'recognition', count = 8, srs = false, store = {}, adaptive = false, stats = {}, attempts = 0, rnd, now = Date.now() } = {}) {
  if (!pool.length || count < 1) return [];
  const r = rand(rnd);
  const randomEx = p => Math.floor(r() * exampleCount(p));
  if (srs) {
    const { due, unseen } = srsDue(store, itemIdsFor(pool, mode), now);
    const ordered = [...shuffled(due, r), ...shuffled(unseen, r)];
    const byId = new Map(pool.map(p => [p.id, p]));
    const out = [];
    for (const id of ordered) {
      if (out.length >= count) break;
      const [pid, exs] = id.split(':');
      const p = byId.get(pid);
      if (!p) continue;
      out.push({ pattern: p, ex: mode === 'cloze' ? Math.max(0, Math.min(exampleCount(p) - 1, Number(exs) || 0)) : randomEx(p) });
    }
    if (out.length < count) {
      const used = new Set(out.map(c => c.pattern.id));
      const rest = pool.filter(p => !used.has(p.id));
      drawWeighted(rest.length ? rest : pool, count - out.length, () => 1, r).forEach(p => out.push({ pattern: p, ex: randomEx(p) }));
    }
    return out;
  }
  const weighted = adaptive && attempts >= PATTERN_ADAPTIVE_MIN;
  return drawWeighted(pool, count, weighted ? p => adaptiveWeight(stats[p.id]) : () => 1, r).map(p => ({ pattern: p, ex: randomEx(p) }));
}

// Négy lehetőség: a helyes és három másik minta; előbb a rokonok, aztán az azonos kategória, aztán a készlet bármelyike;
// szűk készletnél a teljes mintakészletből (rokon, kategória, szint, bármi). Keverve.
export function patternOptions(correct, pool, all, rnd) {
  const r = rand(rnd);
  const seen = new Set([correct.id]);
  const picked = [];
  const take = list => {
    let bag = list.filter(p => !seen.has(p.id));
    while (picked.length < 3 && bag.length) {
      const p = bag.splice(Math.floor(r() * bag.length), 1)[0];
      if (!seen.has(p.id)) { picked.push(p); seen.add(p.id); }
      bag = bag.filter(x => !seen.has(x.id));
    }
  };
  const others = pool.filter(p => p.id !== correct.id);
  (correct.contrasts || []).forEach(cid => {
    const p = others.find(x => x.id === cid);
    if (p && picked.length < 3 && !seen.has(p.id)) { picked.push(p); seen.add(p.id); }
  });
  take(others.filter(p => p.category === correct.category));
  take(others);
  if (picked.length < 3) {
    const wider = (all || []).filter(p => !seen.has(p.id));
    take(wider.filter(p => (correct.contrasts || []).includes(p.id)));
    take(wider.filter(p => p.category === correct.category));
    take(wider.filter(p => p.jlpt === correct.jlpt));
    take(wider);
  }
  return shuffled([{ pattern: correct, correct: true }, ...picked.slice(0, 3).map(p => ({ pattern: p, correct: false }))], r);
}

// A fordítás tálcája: a mondat tokenjei és legfeljebb két csapda (a rokon minták első példájából, aztán a készlet
// véletlen mintáiból; nem írásjel, nem a mondat része, legalább két jel)
export function translateTray(pattern, example, pool, all, rnd) {
  const r = rand(rnd);
  const correct = example.tokens.slice();
  const seen = new Set(correct);
  const traps = [];
  const tryFrom = p => {
    if (!p || traps.length >= 2) return;
    const cands = (p.examples?.[0]?.tokens || []).filter(t => !PUNCT.includes(t) && !seen.has(t) && t.length >= 2);
    if (!cands.length) return;
    const t = cands[Math.floor(r() * cands.length)];
    traps.push(t);
    seen.add(t);
  };
  (pattern.contrasts || []).forEach(cid => tryFrom((all || []).find(p => p.id === cid)));
  const rest = pool.filter(p => p.id !== pattern.id);
  while (traps.length < 2 && rest.length) tryFrom(rest.splice(Math.floor(r() * rest.length), 1)[0]);
  const items = [...correct.map(k => ({ kana: k, trap: false })), ...traps.map(k => ({ kana: k, trap: true }))];
  return { correct, traps, items };
}

/* ── A válasz kiértékelése ───────────────────────────────── */

// Katakana → hiragana, szóközök nélkül (a kiegészítés mindig hiragana)
export const normKana = s => String(s || '').trim().replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60)).replace(/\s+/g, '');
const ROMAJI = /^[a-z'\s-]+$/i;
// A beírt válasz kanája: romajinál átírva, a kiejtés szerinti partikula (wa, o, e) nem hiba
export function clozeKana(raw, target) {
  const s = String(raw || '').trim();
  if (s && ROMAJI.test(s)) return repairSpoken(romajiToKana(s), normKana(target));
  return normKana(s);
}

// Jelenkénti eltérés (LCS): eq egyező, del felesleges (a beírtban), ins hiányzó (a helyesből)
export function kanaDiff(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const ops = [];
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { ops.unshift({ type: 'eq', ch: a[i - 1] }); i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) { ops.unshift({ type: 'del', ch: a[i - 1] }); i--; } else { ops.unshift({ type: 'ins', ch: b[j - 1] }); j--; }
  }
  while (i > 0) { ops.unshift({ type: 'del', ch: a[i - 1] }); i--; }
  while (j > 0) { ops.unshift({ type: 'ins', ch: b[j - 1] }); j--; }
  return ops;
}

// A kiegészítés: helyes; egy másik minta kiegészítése (rokon vagy más); legfeljebb két jel eltérés: elírás; különben
// másik morféma
export function diagnoseCloze(pattern, example, raw, all) {
  const target = normKana(example.answer);
  const user = clozeKana(raw, example.answer);
  if (!user) return { match: false, code: 'empty', user, target };
  if (user === target) return { match: true, code: null, user, target };
  for (const p of all || []) {
    if (p.id === pattern.id) continue;
    if ((p.examples || []).some(ex => normKana(ex.answer) === user)) {
      return { match: false, code: (pattern.contrasts || []).includes(p.id) ? 'contrast_confused' : 'wrong_pattern', other: p, user, target };
    }
  }
  const diff = kanaDiff(user, target);
  const distance = diff.filter(op => op.type !== 'eq').length;
  return { match: false, code: distance > 0 && distance <= 2 ? 'typo' : 'wrong_form', diff, distance, user, target };
}

// A fordítás: pontos sorrend; ugyanazok a tokenek rossz sorrendben; más tokenek; üres. Részpont: a helyén álló tokenek
export function diagnoseTranslate(user, correct) {
  if (!user.length) return { match: false, code: 'empty', posOk: 0, slots: correct.length };
  if (user.length === correct.length && user.every((t, i) => t === correct[i])) return { match: true, code: null, posOk: correct.length, slots: correct.length };
  let posOk = 0;
  for (let i = 0; i < Math.min(user.length, correct.length); i++) if (user[i] === correct[i]) posOk++;
  const same = user.slice().sort().join('|') === correct.slice().sort().join('|');
  return { match: false, code: same ? 'wrong_order' : 'wrong_form', posOk, slots: Math.max(user.length, correct.length) };
}

// Pont: felismerés 10, kiegészítés 12, fordítás 14; súgónként −3; hibás fordításnál részpont (a helyén álló tokenek
// arányában legfeljebb 6)
export function patternPoints(mode, ok, hintLevel = 0, diag = null) {
  if (ok) return Math.max(0, ({ recognition: 10, cloze: 12, translate: 14 }[mode] || 10) - hintLevel * HINT_COST);
  if (mode === 'translate' && diag?.posOk > 0 && diag.slots > 0) return Math.max(0, Math.round((diag.posOk / diag.slots) * 6) - hintLevel * HINT_COST);
  return 0;
}

// A hiba címe és szövege (**…** kiemeléssel); a mondat saját írásjele után nincs még egy pont
export function patternErrorText(code, fill = {}) {
  const e = PATTERN_ERRORS[code] || PATTERN_ERRORS.wrong_form;
  const message = e.message.replace(/\{(correct|chosen|summary)\}/g, (_, k) => fill[k] ?? '').replace(/([.?!…])\.$/, '$1').trim();
  return { title: e.title, message };
}

// A felismerés kiemelése: a mondat a hiány előtt, a minta helye, utána (a kiegészítős alak két része szerint)
export function highlightParts(example) {
  const [before, after] = example.cloze || [];
  const jp = example.jp || '';
  if (before == null || !jp.startsWith(before) || !jp.endsWith(after) || jp.length < before.length + after.length) return null;
  return [before, jp.slice(before.length, jp.length - after.length), after];
}
