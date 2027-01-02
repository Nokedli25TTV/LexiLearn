// LexiLearn – exam/bank.js (LL-036)
// A kérdésbankos dolgozat (most az N3 próbavizsga) számításai: nincs DOM, nincs mentés, nincs hálózat.
//   · Összeállítás: a feladattípusok a vizsga sorrendjében, típusonként a terv szerinti kérdésszám (exam/n3.js, tasks). Egy szöveg vagy
//     hanganyag kérdései együtt maradnak, a saját sorrendjükben. Egy vizsgában nem ismétlődhet kérdés, szöveg, célszó vagy célszerkezet.
//   · A kérdés alakja a többi dolgozatéval egyezik (type, sec, kind, key, prompt, answer, options, why, part), így a válasz ellenőrzése,
//     a mentés, az összesítés és a hibalista közös. A szövegek és a hanganyagok leirata külön megy (sources), hogy a mentett kör a bank
//     nélkül is folytatható legyen.
//   · Hiányos bankból nem készül vizsga: bankGaps() megmondja, miből mennyi hiányzik.
import { BANK_KINDS } from './n3.js';

function shuffle(arr, rnd) {
  const r = typeof rnd === 'function' ? rnd : Math.random;
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const isList = x => Array.isArray(x) && x.length > 0;
const tasksOf = (ex, { audio = true } = {}) => ex.tasks.filter(t => audio || t.sec !== 'listen');

// kérdésszám részenként (a lobbihoz és a fejléchez)
export function bankPlanSummary(ex, o = {}) {
  const out = {};
  ex.tasks.forEach(t => { out[t.sec] = out[t.sec] || 0; });
  tasksOf(ex, o).forEach(t => { out[t.sec] += t.n; });
  return out;
}
// a feladattípusok egy részben: [{ type, name, n }]
export const bankTasksOfPart = (ex, part, o = {}) => tasksOf(ex, o).filter(t => part.secs.includes(t.sec)).map(t => ({ type: t.type, name: BANK_KINDS[t.type].name, n: t.n }));

const sourceId = q => q.text || q.audio || '';
const sourcesOf = bank => new Map([...(isList(bank?.texts) ? bank.texts : []), ...(isList(bank?.audio) ? bank.audio : [])].map(s => [s.id, s]));
// használható-e egy kérdés: megvan a jó válasz, legalább két rossz, és ha szöveghez tartozik, a szövege is
const usable = (q, sources) => !!(q && q.id && q.a && isList(q.wrong) && q.wrong.length >= 2 && (!sourceId(q) || sources.has(sourceId(q))));

// Egy típus kérdései csoportokban: a közös szöveg kérdései együtt, a többi egyesével
function groupsOf(bank, type, sources) {
  const groups = new Map();
  (isList(bank?.items) ? bank.items : []).forEach(q => {
    if (q?.type !== type || !usable(q, sources)) return;
    const id = sourceId(q) || q.id;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(q);
  });
  return [...groups.values()];
}
// n kérdés egész csoportokból; a már használt célszó vagy célszerkezet csoportja kimarad
function pickTask(groups, n, used, rnd) {
  const out = [];
  for (const g of shuffle(groups, rnd)) {
    if (out.length === n) break;
    const srcs = g.map(q => q.src).filter(Boolean);
    if (out.length + g.length > n || srcs.some(s => used.has(s)) || new Set(srcs).size < srcs.length) continue;
    srcs.forEach(s => used.add(s));
    out.push(...g);
  }
  return out.length === n ? out : null;
}

// Mi hiányzik egy teljes vizsgához: [{ type, need, have }]; üres lista, ha a bank elég
export function bankGaps(ex, bank, o = {}) {
  const sources = sourcesOf(bank);
  return tasksOf(ex, o).map(t => ({ type: t.type, need: t.n, have: groupsOf(bank, t.type, sources).reduce((s, g) => s + g.length, 0) })).filter(t => t.have < t.need);
}

function toItem(q, task, part, rnd) {
  const kind = BANK_KINDS[task.type];
  const it = {
    type: 'choice', sec: task.sec, kind: task.type, lesson: '', key: q.id, part, prompt: kind.ask || q.q, answer: q.a, options: shuffle([q.a, ...q.wrong], rnd),
    why: q.why || '', notes: q.wrong.map((w, i) => [w, q.whyNot?.[i] || ''])
  };
  // csak ami megvan: az elem mentés (JSON) után is ugyanaz marad. A pieces a darabok helyes sorrendje; az „order” a mondatrakós kártyáé.
  const more = { jp: q.jp, hu: q.hu, source: sourceId(q), from: q.from, pieces: q.order, gap: task.type === 'grammar_text' ? Number(/-(\d+)$/.exec(q.id)?.[1]) || 0 : 0 };
  Object.entries(more).forEach(([k, v]) => { if (v && (!Array.isArray(v) || v.length)) it[k] = v; });
  return it;
}

// A vizsga kérdései és a hozzájuk tartozó szövegek: { items, sources }; null, ha a bankból nem telik ki.
// o: { audio } (false: a hallás rész kimarad), rnd: véletlenszám-függvény (a tesztekhez)
export function buildBankExam(ex, bank, { audio = true, rnd } = {}) {
  if (bankGaps(ex, bank, { audio }).length) return null;
  const sources = sourcesOf(bank);
  const tasks = tasksOf(ex, { audio });
  // több kérdéssornál egy célszó két típusban is előfordulhat: ha a válogatás elakad, új keveréssel újrakezdi
  for (let round = 0; round < 60; round++) {
    const used = new Set();
    const picked = [];
    for (const t of tasks) {
      const qs = pickTask(groupsOf(bank, t.type, sources), t.n, used, rnd);
      if (!qs) break;
      picked.push(...qs.map(q => toItem(q, t, Math.max(0, ex.parts.findIndex(p => p.secs.includes(t.sec))), rnd)));
    }
    if (picked.length !== tasks.reduce((s, t) => s + t.n, 0)) continue;
    const mine = {};
    picked.forEach(it => { if (it.source) mine[it.source] = sources.get(it.source); });
    return { items: picked, sources: mine };
  }
  return null;
}

/* ── Lépkedés egy részen belül ─────────────────────────────── */

// a kérdés részének határai a kérdéssorban: [első, az utolsó utáni]
export function examPartRange(items, idx) {
  const part = items[idx]?.part || 0;
  let from = idx;
  let to = idx;
  while (from > 0 && (items[from - 1].part || 0) === part) from--;
  while (to < items.length && (items[to].part || 0) === part) to++;
  return [from, to];
}
// a mentett, még le nem zárt rész válaszai: { kérdés sorszáma: a választott lehetőség sorszáma }; ami nem ide tartozik, kimarad
export function examCleanDraft(items, draft, from, to) {
  const out = {};
  for (let i = from; i < to; i++) {
    const v = draft?.[i];
    if (Number.isInteger(v) && items[i].options?.[v] !== undefined) out[i] = v;
  }
  return out;
}
// a rész áttekintése feladattípusonként: [{ name, list: [{ i, no, done }] }]
export function examPartOverview(items, draft, from, to) {
  const out = [];
  for (let i = from; i < to; i++) {
    const name = BANK_KINDS[items[i].kind]?.name || '';
    if (out.at(-1)?.name !== name) out.push({ name, list: [] });
    out.at(-1).list.push({ i, no: i - from + 1, done: draft[i] !== undefined });
  }
  return out;
}
