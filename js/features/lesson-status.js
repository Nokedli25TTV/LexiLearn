// LexiLearn – features/lesson-status.js (V13.173)
// A lecke állapota: három külön állapot, mindegyik a saját adatából.
//   · Tananyag teljesítve: a lecke minden tartalmi lapját legalább egyszer megnyitottad (bármilyen sorrendben), és minden
//     gyors kérdésre válaszoltál; az „Ellenőrizd magad” lap nem számít bele. Ezt csak a lapkövetés igazolja: a megnyitott
//     lapok kulcsai az eszközön (lexi_course_seen_v1), és amikor az utolsó hiányzó lap is megvan, a teljesítés napja a
//     japán statisztikába kerül (globalStats.courseContent[leckeId], szinkronizál). Ezt a mezőt csak a lapkövetés írja.
//     A régi globalStats.grammarRead dátumok megmaradnak, de nem számítanak tananyag-teljesítésnek (a régi kódban a kör
//     indítása is elolvasottnak jelölhetett).
//   · Ellenőrzés teljesítve: egy teljes ellenőrző kör legalább 60%-kal (courseRounds[leckeId].check.passed).
//   · Lecke elsajátítva: tananyag és ellenőrzés teljesítve, és az első sikeres ellenőrzésnél későbbi napon egy legalább
//     80%-os teljes ellenőrző kör (courseRounds[leckeId].check.m, a kör napja). A régebbi eredményeknél a legutóbbi kör is
//     igazolhatja: ha legalább 80%-os volt, és későbbi napon, mint az első sikeres.
// Egyik állapot sem vész el egy gyengébb kör után. A hallás utáni kör, az olvasás és a szerkezetek gyakorlása kiegészítő
// gyakorlás: az eredményük látszik, de egyik állapothoz sem kell.
// A visszaolvasott adatot mindig ellenőrizzük: a lecke azonosítója az indexben, a lecke kivonata (h) egyezik, a lapkövetés
// csak a lecke mostani lapjainak kulcsait tartalmazhatja (az index laps mezője, a lecke adatából generálva:
// course-laps.js), és a lapok száma is a mostani; a dátumok formája, a százalékok 0 és 100 között. Ami hibás, hiányzónak
// számít.
import { slotKey } from '../core/profile.js';
import { fmtDay, todayKey } from '../core/dates.js';
import { appData } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { courseId, courseKey, courseKeys, courseLabel, courseMeta } from './course.js';

const COURSE_PASS = 60;   // a lecke köre ennyitől megvan
const COURSE_MASTER = 80; // az elsajátító kör
const SEEN_KEY = 'lexi_course_seen_v1';
const MAX_LAPS = 200;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const LAP_ID = /^[a-z]+(?:-[a-z]+)?(?::\d{1,2})?$/;

const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const dateOf = v => (typeof v === 'string' && DATE.test(v) ? v : null);
const pctOf = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100 ? v : null);
const isPlain = o => !!o && typeof o === 'object' && !Array.isArray(o);

// A lecke azonosítója ('l4', 'l0', 'k1'): csak az index leckéi; a kulcs (4, 'k1') is elfogadott
function lessonId(key) {
  const k = courseKey(key);
  return k === null ? null : courseId(k);
}
const validId = id => typeof id === 'string' && lessonId(id) === id;

/* ── Lapkövetés (az eszközön) ───────────────────────────── */

// A lecke tartalmi lapjainak kulcsai az indexből (course_index.js laps); null, ha hiányzik vagy hibás. Ez az egyetlen
// mérce: a lapkövetésben csak ezek a kulcsok érvényesek.
function lapIdsOf(id) {
  const laps = validId(id) ? courseMeta(id)?.laps : null;
  if (!Array.isArray(laps) || !laps.length || laps.length > MAX_LAPS) return null;
  if (!laps.every(x => typeof x === 'string' && LAP_ID.test(x)) || new Set(laps).size !== laps.length) return null;
  return laps;
}
// Az olvasó lapjai ugyanazok, mint az indexé (ha nem, inkább nem írunk és nem számolunk)
const sameLaps = (a, laps) => Array.isArray(a) && a.length === laps.length && laps.every(x => a.includes(x));

function readSeenAll() {
  try {
    const o = JSON.parse(localStorage.getItem(slotKey(SEEN_KEY)) || '{}');
    return isPlain(o) ? o : {};
  } catch (e) { return {}; }
}

// Egy lecke bejegyzése ellenőrizve: { n, s, d } (n: a lecke tartalmi lapjainak száma, s: a megnyitott lapok kulcsai,
// d: a teljesítés napja). null, ha nincs, vagy ha bármi nem stimmel: más lecke, közben frissült lecke (más kivonat),
// más lapszám, olyan kulcs, ami nem a lecke mostani lapja (pl. „madeup”, „rule:99”), hibás forma. A d csak akkor
// érvényes, ha a lecke minden lapja megvan.
function seenEntry(id, all = readSeenAll()) {
  const meta = validId(id) ? courseMeta(id) : null;
  const laps = meta ? lapIdsOf(id) : null;
  if (!laps || !own(all, id)) return null;
  const e = all[id];
  if (!isPlain(e) || (e.h ?? null) !== (meta.h ?? null)) return null;
  if (e.n !== laps.length || !Array.isArray(e.s) || e.s.length > laps.length) return null;
  if (!e.s.every(x => typeof x === 'string' && laps.includes(x))) return null;
  const s = [...new Set(e.s)];
  const d = dateOf(e.d);
  return { n: laps.length, s, d: d && laps.every(x => s.includes(x)) ? d : null };
}

function writeSeenAll(all, id, entry) {
  const out = {};
  Object.keys(all).forEach(k => {
    if (k === id) return;
    const e = seenEntry(k, all);
    if (e) out[k] = { h: courseMeta(k).h ?? null, n: e.n, s: e.s, ...(e.d ? { d: e.d } : {}) };
  });
  out[id] = entry;
  try { localStorage.setItem(slotKey(SEEN_KEY), JSON.stringify(out)); } catch (e) { /* privát mód: a haladás most nem marad meg */ }
}

// Az olvasó hívja minden megjelenített tartalmi lapnál (a gyors kérdésnél csak a válasz után). A lap a lecke mostani
// lapjainak egyike kell legyen (index laps); required: az olvasó tartalmi lapjainak kulcsai (az Ellenőrizd magad
// nélkül), ha meg van adva, ugyanazok kell legyenek, mint az indexé. Vissza: { seen, total, done, date, now } (now: most
// lett teljes), vagy null, ha a hívás nem érvényes (ilyenkor nem ír).
function noteLapSeen(key, lapId, required) {
  const id = lessonId(key);
  const meta = id ? courseMeta(id) : null;
  const laps = meta ? lapIdsOf(id) : null;
  if (!laps || typeof lapId !== 'string' || !laps.includes(lapId)) return null;
  if (required !== undefined && !sameLaps(required, laps)) return null;
  const all = readSeenAll();
  const prev = seenEntry(id, all); // csak érvényes (a lecke mostani lapjaiból álló) bejegyzés
  // a teljesített lecke teljesített marad (amíg a lecke kivonata és lapjai ugyanazok)
  if (prev?.d) return { seen: prev.n, total: prev.n, done: true, date: prev.d, now: false };
  const s = prev ? [...prev.s] : [];
  if (!s.includes(lapId)) s.push(lapId);
  const date = laps.every(x => s.includes(x)) ? todayKey() : null;
  writeSeenAll(all, id, { h: meta.h ?? null, n: laps.length, s, ...(date ? { d: date } : {}) });
  return { seen: s.length, total: laps.length, done: !!date, date, now: !!date };
}

// Az első még meg nem nyitott tartalmi lap kulcsa a lecke sorrendjében (a „Tananyag folytatása” ide visz); csak érvényes
// lapkövetésből (a hibás bejegyzés olyan, mintha nem lenne). null, ha mind megvan, vagy ha a lecke lapjai nem ismertek,
// illetve a megadott required nem a lecke mostani lapjai.
function firstUnseenLap(key, required) {
  const id = lessonId(key);
  const laps = id ? lapIdsOf(id) : null;
  if (!laps || (required !== undefined && !sameLaps(required, laps))) return null;
  const e = seenEntry(id);
  if (e?.d) return null;
  const seen = new Set(e ? e.s : []);
  return laps.find(x => !seen.has(x)) ?? null;
}

/* ── Az állapot ─────────────────────────────────────────── */

const jaStats = () => appData.japanese?.globalStats || null;

// Egy kör eredménye ellenőrizve (a courseRounds bejegyzése); null, ha nincs vagy hibás
function roundOf(gs, id, kind) {
  const all = gs && isPlain(gs.courseRounds) && own(gs.courseRounds, id) ? gs.courseRounds[id] : null;
  const r = isPlain(all) && own(all, kind) ? all[kind] : null;
  if (!isPlain(r)) return null;
  return { best: pctOf(r.best), last: pctOf(r.last), t: dateOf(r.t), passed: dateOf(r.passed), m: dateOf(r.m), n: Number.isInteger(r.n) && r.n > 0 ? r.n : 0 };
}

// Az elsajátító kör napja: a mentett (ha későbbi, mint az első sikeres), vagy a legutóbbi körből igazolt
function masteryDay(r) {
  if (!r || !r.passed) return null;
  if (r.m && r.m > r.passed) return r.m;
  return r.t && r.last !== null && r.last >= COURSE_MASTER && r.t > r.passed ? r.t : null;
}

// A tananyag teljesítésének napja a japán statisztikában (csak a lapkövetés írja); null, ha nincs vagy hibás
function courseContentDay(key, gs = jaStats()) {
  const id = lessonId(key);
  return id && gs && isPlain(gs.courseContent) && own(gs.courseContent, id) ? dateOf(gs.courseContent[id]) : null;
}

// A lecke állapota. opts.gs: a japán statisztika (alapból az appé); opts.seenAll: a lapkövetés egyszer beolvasva (listákhoz)
function lessonStatus(key, opts = {}) {
  const id = lessonId(key);
  if (!id) return null;
  const gs = opts.gs !== undefined ? opts.gs : jaStats();
  const seen = seenEntry(id, opts.seenAll || readSeenAll());
  const contentDate = courseContentDay(id, gs) || seen?.d || null;
  const check = roundOf(gs, id, 'check');
  const m = masteryDay(check);
  const content = {
    done: !!contentDate, date: contentDate,
    seen: contentDate ? (seen ? seen.n : null) : (seen ? seen.s.length : null),
    total: seen ? seen.n : null
  };
  const checkDone = !!check?.passed;
  const mastered = content.done && checkDone && !!m;
  const today = todayKey();
  const extra = kind => { const r = roundOf(gs, id, kind); return r ? { best: r.best, done: !!r.passed } : null; };
  return {
    id, key: courseKey(id),
    content,
    check: { done: checkDone, date: check?.passed || null, best: check?.best ?? null, last: check?.last ?? null, n: check?.n || 0 },
    masteryRound: m,
    mastered,
    masteredOn: mastered ? [contentDate, m].sort().pop() : null,
    // ma írható-e az elsajátító kör (az első sikeres ellenőrzésnél későbbi nap)
    masterToday: checkDone && !m && today > check.passed,
    extra: { listen: extra('listen'), read: extra('read') }
  };
}

// Sok lecke állapota egyszerre (a lapkövetés egyszer olvasódik be)
function lessonStatuses(keys, opts = {}) {
  const seenAll = readSeenAll();
  return keys.map(k => lessonStatus(k, { ...opts, seenAll }));
}

// A következő lecke a könyv sorrendjében (előkészítő, Dekiru 1–48, kiegészítők); null az utolsó után
function nextLessonKey(key) {
  const keys = courseKeys();
  const i = keys.indexOf(courseKey(key));
  return i >= 0 && i < keys.length - 1 ? keys[i + 1] : null;
}

// A következő lépés (mindenhol ugyanaz a szabály):
//   content: a tananyag hiányzik · check: az ellenőrzés hiányzik · master: ma jöhet az elsajátító kör ·
//   next: a következő lecke (elsajátítva, vagy az elsajátító kör csak holnaptól jöhet) · done: az utolsó lecke is megvan
function lessonNextStep(st) {
  if (!st) return null;
  if (!st.content.done) {
    return { kind: 'content', label: st.content.total ? `Tananyag folytatása · ${st.content.seen} / ${st.content.total} lap` : 'A tananyag elolvasása' };
  }
  if (!st.check.done) return { kind: 'check', label: 'Ellenőrző kör' };
  if (!st.mastered && st.masterToday) return { kind: 'master', label: 'Ellenőrző kör az elsajátításhoz' };
  const next = nextLessonKey(st.key);
  return next === null ? { kind: 'done', label: '' } : { kind: 'next', key: next, label: `Következő lecke: ${courseLabel(next)}` };
}

/* ── A lecke állapota: a közös blokk és a lista sora ───── */

// A Lecke-zárás (a lecke szavainak zárása) tájékoztató sora: a lesson-test.js adja (így ez a modul nem függ tőle);
// a függvény a lecke kulcsából { text, lesson } vagy null
let _wordsLine = null;
function registerLessonWordsLine(fn) { _wordsLine = typeof fn === 'function' ? fn : null; }

const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';

// A három állapot sorai: { name, done, sub }
function statusRows(st) {
  const c = st.content;
  const content = c.done ? `Végigolvastad · ${fmtDay(c.date)}`
    : c.seen ? `${c.seen} / ${c.total} lap · minden lap és minden gyors kérdés kell`
      : 'Minden lap és minden gyors kérdés kell';
  const k = st.check;
  const check = k.done ? `Megvan · legjobb köröd ${k.best}%`
    : k.n ? `Legjobb köröd ${k.best ?? 0}% · ${COURSE_PASS}% kell`
      : `Egy teljes ellenőrző kör, ${COURSE_PASS}%-tól megvan`;
  const master = st.mastered ? `Megvan · ${fmtDay(st.masteredOn)}`
    : st.masteryRound ? 'Az elsajátító kör megvan, már csak a tananyag hiányzik'
      : k.done ? `${st.masterToday ? 'Ma' : 'Holnaptól'} jöhet egy legalább ${COURSE_MASTER}%-os ellenőrző kör`
        : `Az ellenőrzés után egy későbbi napon egy legalább ${COURSE_MASTER}%-os kör`;
  return [
    { name: 'Tananyag', done: c.done, sub: content },
    { name: 'Ellenőrzés', done: k.done, sub: check },
    { name: 'Elsajátítva', done: st.mastered, sub: master }
  ];
}

// A blokk. opts.heading: a cím eleme ('h2' a kör végén, 'h4' az olvasóban); opts.go: { onclick, label } a blokk saját
// gombja (az olvasóban a Tananyag folytatása); opts.extra: a kiegészítő körök [{ name, onclick, best, done }];
// opts.words: false, ha a Lecke-zárás sora nem kell (a tanulási út köre után)
function lessonStatusHtml(st, opts = {}) {
  if (!st) return '';
  const h = opts.heading === 'h4' ? 'h4' : 'h2';
  const rows = statusRows(st).map(r => `
      <li class="ls-row${r.done ? ' is-done' : ''}">
        <span class="ls-mark" aria-hidden="true">${r.done ? CHECK : ''}</span>
        <span class="ls-text"><b>${r.name}</b><span>${escHtml(r.sub)}</span></span>
      </li>`).join('');
  const extra = (opts.extra || []).map(x => `<button type="button" class="ls-extra-btn${x.done ? ' is-done' : ''}" onclick="${x.onclick}">${escHtml(x.name)} <span>${x.best === null || x.best === undefined ? 'még nincs' : `${x.done ? CHECK : ''}${x.best}%`}</span></button>`).join('');
  const words = opts.words !== false && _wordsLine ? _wordsLine(st.key) : null;
  return `
    <section class="ls-block${st.mastered ? ' is-mastered' : ''}" aria-label="A lecke állapota">
      <${h} class="ls-title">A lecke állapota</${h}>
      <ul class="ls-list">${rows}
      </ul>
      ${opts.go ? `<button type="button" class="ls-go" onclick="${opts.go.onclick}">${escHtml(opts.go.label)}${CHEVRON}</button>` : ''}
      ${extra ? `<div class="ls-extra"><p class="ls-extra-label">Kiegészítő gyakorlás · nem kötelező</p><div class="ls-extra-row">${extra}</div></div>` : ''}
      ${words ? `<button type="button" class="ls-words" onclick="closeGrammar();openLessonTests(${Number(words.lesson)})"><span>${String(words.text).split(' · ').map(x => `<span>${escHtml(x)}</span>`).join('<span class="sr-only"> · </span>')}</span>${CHEVRON}</button>` : ''}
    </section>`;
}

// Egy sor a leckék listájához (a legfontosabb állapot); null, ha még semmi nincs
function lessonStatusLine(st) {
  if (!st) return null;
  if (st.mastered) return `Elsajátítva · ${fmtDay(st.masteredOn)}`;
  if (st.check.done) return st.content.done ? `Ellenőrizve · az elsajátításhoz még egy ${COURSE_MASTER}%-os kör` : 'Ellenőrizve · a tananyag még hiányzik';
  if (st.content.done) return 'Tananyag megvan · jöhet az ellenőrző kör';
  if (st.content.seen) return `${st.content.seen} / ${st.content.total} lap`;
  return null;
}

export {
  COURSE_MASTER, COURSE_PASS, SEEN_KEY as COURSE_SEEN_KEY, courseContentDay, firstUnseenLap, lapIdsOf as courseLapIdsOf, lessonId as courseLessonId, lessonNextStep, lessonStatus, lessonStatusHtml,
  lessonStatusLine, lessonStatuses, nextLessonKey, noteLapSeen, readSeenAll as readCourseSeen, registerLessonWordsLine, seenEntry as courseSeenEntry
};
