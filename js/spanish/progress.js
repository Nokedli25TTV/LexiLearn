// LexiLearn – spanish/progress.js
// A spanyol gyakorlómodulok haladása: globalStats.conj (ragozott alakok), .grammar (nyelvtani elemek) és .tasks (feladatok), mind
// { items: { azonosító: { c, w, s, t } }, totals: { fajta: { c, w } } } alakban. Ezt az alakot a közös összefésülés ismeri
// (core/merge.js): két eszköz jó és rossz válaszai összeadódnak, a sorozat a későbbi válaszé.
// A szavak állapotához nem nyúl; a napi naplóba és a konzisztenciába beleszámít, mint a japán nyelvtani gyakorlás.
import { todayKey } from '../core/dates.js';
import { appData } from '../core/state.js';
import { logActivity } from '../habit/goal.js';

const MASTER_STREAK = 3;  // ennyi egymás utáni jó válasz után begyakorolt
const REPAIR_STREAK = 2;  // ennyi után kerül ki egy rontott feladat a hibák közül

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num = x => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
const stat = x => (isObj(x) ? { c: num(x.c), w: num(x.w), s: num(x.s), t: typeof x.t === 'string' ? x.t : '' } : null);

const stored = area => appData.spanish.globalStats[area];
const itemStat = (area, id) => { const items = stored(area)?.items; return isObj(items) && Object.hasOwn(items, id) ? stat(items[id]) : null; };
const totalOf = (area, kind) => { const totals = stored(area)?.totals; return (isObj(totals) && Object.hasOwn(totals, kind) && stat(totals[kind])) || { c: 0, w: 0 }; };

function masteryOf(s) {
  if (!s || !(s.c + s.w)) return 'new';
  return s.s >= MASTER_STREAK ? 'mastered' : s.s > 0 ? 'learning' : 'bad';
}

function note(area, id, kind, ok) {
  const gs = appData.spanish.globalStats;
  if (!isObj(gs[area])) gs[area] = {};
  const d = gs[area];
  if (!isObj(d.items)) d.items = {};
  if (!isObj(d.totals)) d.totals = {};
  const was = itemStat(area, id) || { c: 0, w: 0, s: 0 }, sum = totalOf(area, kind);
  d.items[id] = { c: was.c + (ok ? 1 : 0), w: was.w + (ok ? 0 : 1), s: ok ? was.s + 1 : 0, t: todayKey() };
  d.totals[kind] = { c: sum.c + (ok ? 1 : 0), w: sum.w + (ok ? 0 : 1) };
  return d.items[id].s;
}

// Egy válasz. A feladat az első nyelvtani eleméhez is beszámít: arról szól a kérdés, a többi csak előfordul benne
function recordSpanishAnswer({ area, id, kind, point }, ok) {
  const streak = note(area, id, kind, ok);
  if (point) note('grammar', point, kind, ok);
  const gs = appData.spanish.globalStats;
  gs.studyDays = { ...(gs.studyDays || {}), [todayKey()]: true };
  logActivity({ correct: ok }); // a napi napló; ez menti is a statisztikát
  return { justMastered: ok && streak === MASTER_STREAK };
}

// A hibajavításra váró feladatok a megadottak közül: volt rossz válasz, és azóta nem jött meg a két egymás utáni jó
const needsRepair = id => { const s = itemStat('tasks', id); return !!s && s.w > 0 && s.s < REPAIR_STREAK; };

export { REPAIR_STREAK, itemStat, masteryOf, needsRepair, recordSpanishAnswer, totalOf };
