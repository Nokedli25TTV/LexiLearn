// LexiLearn – reading/store.js (V13.176, V13.177, V13.178)
// Az olvasmányok haladása és beállításai.
//  - Haladás: a japán mód statisztikájában (globalStats.reading), így a felhővel szinkronizál, de a konzisztenciát,
//    a napi penzumot és a naplót nem érinti (a Kana mintájára, a terv 3. döntési pontja).
//    { v: 1, texts: { <id>: { s: 'progress' | 'done', c, p, t, d?, n? } }, last }
//    s: állapot, c / p: az utolsó olvasott fejezet és bekezdés, t: az utolsó olvasás napja, d: az első befejezés napja,
//    n: hányszor olvasta végig, last: az utoljára megnyitott szöveg.
//  - V13.177: a szövegértési kérdések eredménye a szöveg rekordjában, fejezetenként:
//    q: { <fejezet>: { l: { k, n, d, h }, b: { k, n, d, h }, a: { k, n } } }
//    l: a legutóbbi befejezett próbálkozás, b: a legjobb, a: minden befejezett próbálkozás összesen (k helyes,
//    n megválaszolt kérdés; a legutóbbitól és a legjobbtól független). d: a nap, h: a kérdéssor kivonata (az index
//    qh mezője). Ha a kérdéssor megváltozik, a régi l és b nem számít (de nem törlődik); az a összesítés marad.
//    A félbehagyott próbálkozás nem számít; az Újra új próbálkozást kezd. V13.178: a félbehagyott próbálkozás állása
//    az eszközön marad (attempts.js, külön kulcson, 7 napig), ide csak a befejezett próbálkozás kerül, egyszer.
//  - Beállítások: a japán mód gyakorlási beállításai közt (practiceOptions.reading), az eszközön:
//    { script: 'kanji' | 'kana', tr: a fordítás mindenhol látszik, level: 'all' | 'N5' | 'N4' | 'N3',
//      tip: a szóra koppintás tippjét már bezárta (V13.177),
//      iq: a szövegbeli kérdések a szövegben állnak (V13.178; alapból igen, csak a false kapcsolja ki),
//      mark: az ismeretlen szavak jelölve (Olvasmányok 2.0; alapból nem, csak a true kapcsolja be) }.
// A mentett adatot olvasáskor mindig ellenőrizzük (a felhasználó szabálya): ismeretlen szöveg nem jelenik meg, de
// nem is törlődik (egy későbbi változat ismerheti); ismeretlen fejezetnél a szöveg eleje, ismeretlen bekezdésnél a
// fejezet eleje jön; a befejezett szöveg befejezett marad. Íráskor a rekord ismeretlen mezői megmaradnak (V13.177).
import { todayKey } from '../core/dates.js';
import { appData } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { READING_INDEX } from '../core/data.js';

const SCRIPTS = ['kanji', 'kana'];
const LEVELS = ['all', 'N5', 'N4', 'N3'];
const DEFAULT_OPTS = { script: 'kanji', tr: false, level: 'all', tip: false, iq: true, mark: false };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const textMeta = id => READING_INDEX.find(t => t.id === id) || null;

/* ── Beállítások ─────────────────────────────────────────── */
function readingOpts() {
  const o = appData.japanese.practiceOptions?.reading;
  const src = o && typeof o === 'object' ? o : {};
  return {
    script: SCRIPTS.includes(src.script) ? src.script : DEFAULT_OPTS.script,
    tr: src.tr === true,
    level: LEVELS.includes(src.level) ? src.level : DEFAULT_OPTS.level,
    tip: src.tip === true,
    iq: src.iq !== false,
    mark: src.mark === true
  };
}
function setReadingOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.reading = { ...readingOpts(), ...patch };
  saveSettings();
}

/* ── Haladás ─────────────────────────────────────────────── */
// Mindig frissen olvassuk: a felhő szinkron a globalStats objektumot lecseréli
function readingData() {
  const gs = appData.japanese.globalStats;
  const d = gs.reading;
  if (!d || typeof d !== 'object' || Array.isArray(d)) gs.reading = { v: 1, texts: {}, last: null };
  else if (!d.texts || typeof d.texts !== 'object' || Array.isArray(d.texts)) d.texts = {};
  return gs.reading;
}

// A szöveg mentett rekordja, ha objektum (íráskor az ismeretlen mezők, például a q, megmaradnak)
function rawRecord(id) {
  const r = appData.japanese.globalStats.reading?.texts?.[id];
  return r && typeof r === 'object' && !Array.isArray(r) ? r : null;
}

// Egy pozíció a szöveg ismert fejezetei és bekezdései közé igazítva
function validPos(meta, c, p) {
  const ch = meta.ch.find(x => x.id === c);
  if (!ch) return { c: meta.ch[0].id, p: meta.ch[0].paras[0] };
  return { c: ch.id, p: ch.paras.includes(p) ? p : ch.paras[0] };
}

// Egy szöveg ellenőrzött állapota; null, ha nincs ilyen szöveg vagy még nem nyitotta meg
function textState(id) {
  const meta = textMeta(id);
  const raw = appData.japanese.globalStats.reading?.texts?.[id];
  if (!meta || !raw || typeof raw !== 'object') return null;
  const s = raw.s === 'done' ? 'done' : 'progress';
  const pos = validPos(meta, raw.c, raw.p);
  const out = { s, ...pos, t: DAY.test(raw.t) ? raw.t : null };
  if (DAY.test(raw.d)) out.d = raw.d;
  out.n = Number.isInteger(raw.n) && raw.n > 0 ? raw.n : s === 'done' ? 1 : 0;
  return out;
}
const isDone = id => textState(id)?.s === 'done';

// Az olvasási pozíció mentése (fejezetváltás, görgetés, a lap elhagyása); a befejezett szöveg befejezett marad
function savePosition(id, c, p) {
  const meta = textMeta(id);
  if (!meta) return null;
  const d = readingData();
  const prev = textState(id);
  const pos = validPos(meta, c, p);
  const next = { ...(prev || { s: 'progress', n: 0 }), ...pos, t: todayKey() };
  if (prev && next.c === prev.c && next.p === prev.p && prev.t === next.t && d.last === id) return next;
  d.texts[id] = { ...rawRecord(id), ...next };
  d.last = id;
  saveStats();
  return next;
}

function markDone(id) {
  const meta = textMeta(id);
  if (!meta) return null;
  const d = readingData();
  const prev = textState(id) || validPos(meta, null, null);
  const today = todayKey();
  const next = { ...prev, s: 'done', t: today, d: prev.d || today, n: (prev.n || 0) + 1 };
  d.texts[id] = { ...rawRecord(id), ...next };
  d.last = id;
  saveStats();
  return next;
}

// A Folytatás célja: az utoljára megnyitott, még be nem fejezett szöveg; ha az kész, a legutóbb olvasott félbehagyott
function resumeTarget() {
  const d = appData.japanese.globalStats.reading;
  const last = typeof d?.last === 'string' ? d.last : null;
  if (last && textState(last)?.s === 'progress') return last;
  const open = READING_INDEX.map(m => ({ id: m.id, st: textState(m.id) })).filter(x => x.st?.s === 'progress');
  open.sort((a, b) => String(b.st.t || '').localeCompare(String(a.st.t || '')));
  return open[0]?.id || null;
}

/* ── Szövegértés (V13.177) ───────────────────────────────── */
const isCount = v => Number.isInteger(v) && v >= 0;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
// A legutóbbi és a legjobb eredmény csak a fejezet mostani kérdéssorához számít (kérdésszám és kivonat)
const validResult = (r, ch) => isObj(r) && isCount(r.k) && r.n === ch.q && r.k <= r.n && r.h === ch.qh && DAY.test(r.d);
const validTotal = a => isObj(a) && isCount(a.k) && isCount(a.n) && a.k <= a.n;
const quizChapter = (id, c) => { const ch = textMeta(id)?.ch.find(x => x.id === c); return ch && isCount(ch.q) && ch.q > 0 ? ch : null; };

// Egy fejezet ellenőrzött eredményei: { l?, b?, a? }; null, ha a fejezetnek nincs kérdése
function quizState(id, c) {
  const ch = quizChapter(id, c);
  if (!ch) return null;
  const raw = rawRecord(id)?.q?.[c];
  const out = {};
  if (!isObj(raw)) return out;
  if (validResult(raw.l, ch)) out.l = { k: raw.l.k, n: raw.l.n, d: raw.l.d };
  if (validResult(raw.b, ch)) out.b = { k: raw.b.k, n: raw.b.n, d: raw.b.d };
  if (validTotal(raw.a)) out.a = { k: raw.a.k, n: raw.a.n };
  return out;
}

// Egy befejezett próbálkozás (k helyes a fejezet minden kérdéséből): legutóbbi, legjobb, összesítés
function recordQuiz(id, c, k) {
  const ch = quizChapter(id, c);
  if (!ch || !isCount(k) || k > ch.q) return null;
  const d = readingData();
  const rec = rawRecord(id) || { s: 'progress', ...validPos(textMeta(id), c, null), t: todayKey(), n: 0 };
  const qAll = isObj(rec.q) ? rec.q : {};
  const prev = isObj(qAll[c]) ? qAll[c] : {};
  const l = { k, n: ch.q, d: todayKey(), h: ch.qh };
  const b = validResult(prev.b, ch) && prev.b.k >= k ? prev.b : l;
  const a = validTotal(prev.a) ? { k: prev.a.k + k, n: prev.a.n + ch.q } : { k, n: ch.q };
  d.texts[id] = { ...rec, q: { ...qAll, [c]: { ...prev, l, b, a } } };
  saveStats();
  return quizState(id, c);
}

// A szöveg legutóbbi eredménye a könyvtárhoz: csak ha minden kérdéses fejezetének van érvényes legutóbbi eredménye
function quizLatest(id) {
  const meta = textMeta(id);
  const chs = meta ? meta.ch.filter(ch => isCount(ch.q) && ch.q > 0) : [];
  if (!chs.length) return null;
  let k = 0, n = 0;
  for (const ch of chs) { const l = quizState(id, ch.id)?.l; if (!l) return null; k += l.k; n += l.n; }
  return { k, n };
}

// Összesítés a Statisztikához és a könyvtárhoz (csak az ismert szövegek)
function readingSummary() {
  const levels = Object.fromEntries(LEVELS.filter(l => l !== 'all').map(l => [l, { done: 0, total: 0 }]));
  let done = 0, progress = 0, words = 0;
  const recent = [];
  const quiz = { k: 0, n: 0 }; // V13.177: minden befejezett próbálkozás összesen
  for (const m of READING_INDEX) {
    if (levels[m.jlpt]) levels[m.jlpt].total++;
    const st = textState(m.id);
    if (!st) continue;
    if (st.s === 'done') { done++; words += m.words; if (levels[m.jlpt]) levels[m.jlpt].done++; } else progress++;
    recent.push({ id: m.id, st });
    for (const ch of m.ch) { const a = quizState(m.id, ch.id)?.a; if (a) { quiz.k += a.k; quiz.n += a.n; } }
  }
  recent.sort((a, b) => String(b.st.t || '').localeCompare(String(a.st.t || '')));
  return { total: READING_INDEX.length, done, progress, words, levels, recent, quiz };
}

export {
  DEFAULT_OPTS, LEVELS, SCRIPTS, isDone, markDone, quizLatest, quizState, readingData, readingOpts, readingSummary, recordQuiz, resumeTarget, savePosition,
  setReadingOpts, textMeta, textState, validPos
};
