// LexiLearn – exam/score.js (LL-037)
// A kitöltések kiértékelése: nincs DOM, nincs mentés. A lista, a lobbi, az eredménylap és a Statisztika mind innen kérdezi, mi sikeres, hogy
// ugyanarról a kitöltésről ne mondhassanak mást.
//   · Terület (exam/n3.js, areas): az N3-nál három, a kitöltésben tárolt részenkénti számokból. A többi dolgozatnak nincs területe, ott a
//     szabály a régi: összesen 60%.
//   · Mért terület: minden része végig megvan, a terv szerinti kérdésszámmal; a hallásnál az is kell, hogy a hanganyag szólt (heard). Ami nem
//     mért, annak nincs százaléka: nem nulla. Amíg egy terület is hiányzik, a kitöltés nem teljes vizsga, és se sikeres, se sikertelen.
//   · Megvan: összesen legalább 60%, és minden területen legalább 40%.
//   · Felkészültség: becslés a legutóbbi, legfeljebb három teljes, vizsga-módú kitöltés összegéből. Nem JLPT-pontszám: a hivatalos pont
//     skálázott, a jó válaszok arányából nem számolható.
// A területes dolgozat százaléka lefelé kerekít, hogy a kiírt szám és a döntés ne mondjon ellent (61 / 102 = 59,8%: 59%, nem 60%).
import { EXAM_PASS, examAttemptsInOrder, examPct } from './engine.js';

export const EXAM_AREA_MIN = 0.4;
export const READY_ATTEMPTS = 3;
// a két fokozat feltétele százalékban (összesen, területenként), lentről felfelé; ami egyiket sem éri el: „practice”
const PASS = [EXAM_PASS * 100, EXAM_AREA_MIN * 100];
export const READY_LEVELS = [['near', ...PASS], ['ready', 75, 60]];
const meets = (pct, areas, [all, each]) => pct >= all && areas.every(a => a.pct >= each);

const isCount = n => Number.isInteger(n) && n >= 0;
const pair = v => (Array.isArray(v) && isCount(v[0]) && isCount(v[1]) && v[0] <= v[1] ? v : null);
const pctDown = (c, t) => (t ? Math.floor((c * 100) / t) : null);
const sum = (list, k) => list.reduce((s, x) => s + x[k], 0);
const needOf = (ex, sec) => ex.tasks.filter(t => t.sec === sec).reduce((s, t) => s + t.n, 0);
export const examHasAreas = ex => !!ex?.areas;

// Egy kitöltés: { areas, correct, total, need, pct, full, passed }. A correct, a total és a pct a mért területeké; passed: true, false, vagy null,
// ha a kitöltés nem teljes vizsga. Terület: { title, need, measured, correct, total, pct, ok }, leírva olvasott hallásnál read: [jó, összes]
export function examScore(ex, att) {
  const a = att || {};
  if (!examHasAreas(ex)) {
    const correct = a.correct || 0;
    const total = a.total || 0;
    const pct = examPct(correct, total);
    return { areas: [], correct, total, need: total, pct, full: true, passed: pct >= PASS[0] };
  }
  const areas = ex.areas.map(({ title, secs }) => {
    const need = secs.reduce((s, sec) => s + needOf(ex, sec), 0);
    const got = secs.map(sec => pair(a.sections?.[sec]));
    const whole = got.every((v, i) => v && v[1] === needOf(ex, secs[i]));
    const [correct, total] = [0, 1].map(i => got.reduce((s, v) => s + (v ? v[i] : 0), 0));
    const byEar = secs.includes('listen');
    if (!whole || (byEar && a.heard !== true)) {
      return { title, need, measured: false, correct: null, total: null, pct: null, ok: null, ...(byEar && whole ? { read: [correct, total] } : {}) };
    }
    const pct = pctDown(correct, total);
    return { title, need, measured: true, correct, total, pct, ok: pct >= PASS[1] };
  });
  const known = areas.filter(x => x.measured);
  const correct = sum(known, 'correct');
  const total = sum(known, 'total');
  const pct = pctDown(correct, total);
  const full = known.length === areas.length;
  return { areas, correct, total, need: sum(areas, 'need'), pct, full, passed: full ? meets(pct, areas, PASS) : null };
}

// A dolgozat kitöltései együtt (a lista sora, a lobbi, a Statisztika fejléce): { count, full, best, passed }. A legjobb a teljes kitöltéseké
export function examBest(ex, attempts) {
  const full = attempts.map(a => examScore(ex, a)).filter(s => s.full);
  return { count: attempts.length, full: full.length, best: full.length ? Math.max(...full.map(s => s.pct)) : null, passed: full.some(s => s.passed) };
}

// Felkészültségi becslés: { level: 'ready' | 'near' | 'practice' | null, used, areas, correct, total, pct }; null, ha a dolgozatnak nincs területe.
// level: null, ha még nincs teljes, vizsga-módú kitöltés. used: a felhasznált kitöltések, időrendben
export function examReadiness(ex, attempts) {
  if (!examHasAreas(ex)) return null;
  const used = examAttemptsInOrder(attempts).filter(a => a.exam === ex.id && a.examMode === true && examScore(ex, a).full).slice(-READY_ATTEMPTS);
  if (!used.length) return { level: null, used, areas: [], correct: null, total: null, pct: null };
  const scores = used.map(a => examScore(ex, a));
  const areas = ex.areas.map(({ title }, i) => {
    const mine = scores.map(s => s.areas[i]);
    const correct = sum(mine, 'correct');
    const total = sum(mine, 'total');
    return { title, correct, total, pct: pctDown(correct, total) };
  });
  const correct = sum(areas, 'correct');
  const total = sum(areas, 'total');
  const pct = pctDown(correct, total);
  const level = READY_LEVELS.reduce((l, [name, ...limits]) => (meets(pct, areas, limits) ? name : l), 'practice');
  return { level, used, areas, correct, total, pct };
}

// A kitöltés az előző, ugyanolyan módban írt kitöltéshez mérve, százalékpontban: { prev, areas: [szám vagy null], total: szám vagy null };
// null, ha nincs mihez mérni. Terület csak akkor mérhető össze, ha mindkettőben mért; az összeg csak akkor, ha ugyanazok a területek mértek
export function examChange(ex, attempts, att) {
  const mine = examAttemptsInOrder(attempts).filter(a => a.exam === ex.id);
  const prev = mine.slice(0, mine.findIndex(a => a.id === att?.id)).filter(a => !!a.examMode === !!att.examMode).at(-1);
  if (!prev) return null;
  const [was, now] = [prev, att].map(a => examScore(ex, a));
  const diff = (x, y) => (x === null || y === null ? null : y - x);
  const same = was.areas.every((a, i) => a.measured === now.areas[i].measured);
  return { prev, areas: was.areas.map((a, i) => diff(a.pct, now.areas[i].pct)), total: same ? diff(was.pct, now.pct) : null };
}

/* ── Tömör tárolás, hibák ─────────────────────────────────── */

// A kérdésbankos kitöltés hibái: csak azonosítók, a többi a bankból visszakereshető. 200 kitöltés így is a felhő egy dokumentumába fér
// (docs/N3-PROBAVIZSGA.md, „Tárolás”). late: amire nem jutott idő; ebből nem derül ki, hogy a tanuló tudta volna-e
export function examCompact(results) {
  const ids = late => results.filter(r => !r.correct && (r.errorCode === 'timeout') === late).map(r => r.key);
  const late = ids(true);
  return { wrong: ids(false), ...(late.length ? { late } : {}) };
}
// Az utolsó n kitöltés hibás kérdései: { of: hány kitöltésből, ids: [[azonosító, hányszor]] }, a többször hibás elöl
export function examMisses(ex, attempts, n = READY_ATTEMPTS) {
  const mine = examAttemptsInOrder(attempts).filter(a => a.exam === ex.id).slice(-n).reverse();
  const count = new Map();
  mine.forEach(a => new Set((Array.isArray(a.wrong) ? a.wrong : []).filter(k => typeof k === 'string')).forEach(k => count.set(k, (count.get(k) || 0) + 1)));
  return { of: mine.length, ids: [...count].sort((x, y) => y[1] - x[1]) };
}
// A hibás kérdések szavai és nyelvtani szerkezetei: [{ type: 'word' | 'grammar', src, n }], a többször hibás elöl. A bank jelöli, melyik
// kérdés melyik szóra vagy szerkezetre kérdez (src); az olvasás és a hallás kérdéseinek nincs ilyen
export function examWeakSources(bank, misses) {
  const items = new Map((bank?.items || []).map(q => [q.id, q]));
  const count = new Map();
  misses.ids.forEach(([id, n]) => { const src = items.get(id)?.src; if (src) count.set(src, (count.get(src) || 0) + n); });
  return [...count].map(([src, n]) => ({ type: src.includes(':') ? 'grammar' : 'word', src, n })).sort((a, b) => b.n - a.n);
}
