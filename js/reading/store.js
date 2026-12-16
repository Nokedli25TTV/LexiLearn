// LexiLearn – reading/store.js (V13.176)
// Az olvasmányok haladása és beállításai.
//  - Haladás: a japán mód statisztikájában (globalStats.reading), így a felhővel szinkronizál, de a konzisztenciát,
//    a napi penzumot és a naplót nem érinti (a Kana mintájára, a terv 3. döntési pontja).
//    { v: 1, texts: { <id>: { s: 'progress' | 'done', c, p, t, d?, n? } }, last }
//    s: állapot, c / p: az utolsó olvasott fejezet és bekezdés, t: az utolsó olvasás napja, d: az első befejezés napja,
//    n: hányszor olvasta végig, last: az utoljára megnyitott szöveg.
//  - Beállítások: a japán mód gyakorlási beállításai közt (practiceOptions.reading), az eszközön:
//    { script: 'kanji' | 'kana', tr: a fordítás mindenhol látszik, level: 'all' | 'N5' | 'N4' }.
// A mentett adatot olvasáskor mindig ellenőrizzük (a felhasználó szabálya): ismeretlen szöveg nem jelenik meg, de
// nem is törlődik (egy későbbi változat ismerheti); ismeretlen fejezetnél a szöveg eleje, ismeretlen bekezdésnél a
// fejezet eleje jön; a befejezett szöveg befejezett marad.
import { todayKey } from '../core/dates.js';
import { appData } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { READING_INDEX } from '../core/data.js';

const SCRIPTS = ['kanji', 'kana'];
const LEVELS = ['all', 'N5', 'N4'];
const DEFAULT_OPTS = { script: 'kanji', tr: false, level: 'all' };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const textMeta = id => READING_INDEX.find(t => t.id === id) || null;

/* ── Beállítások ─────────────────────────────────────────── */
function readingOpts() {
  const o = appData.japanese.practiceOptions?.reading;
  const src = o && typeof o === 'object' ? o : {};
  return {
    script: SCRIPTS.includes(src.script) ? src.script : DEFAULT_OPTS.script,
    tr: src.tr === true,
    level: LEVELS.includes(src.level) ? src.level : DEFAULT_OPTS.level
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
  d.texts[id] = next;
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
  d.texts[id] = next;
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

// Összesítés a Statisztikához és a könyvtárhoz (csak az ismert szövegek)
function readingSummary() {
  const levels = { N5: { done: 0, total: 0 }, N4: { done: 0, total: 0 } };
  let done = 0, progress = 0, words = 0;
  const recent = [];
  for (const m of READING_INDEX) {
    if (levels[m.jlpt]) levels[m.jlpt].total++;
    const st = textState(m.id);
    if (!st) continue;
    if (st.s === 'done') { done++; words += m.words; if (levels[m.jlpt]) levels[m.jlpt].done++; } else progress++;
    recent.push({ id: m.id, st });
  }
  recent.sort((a, b) => String(b.st.t || '').localeCompare(String(a.st.t || '')));
  return { total: READING_INDEX.length, done, progress, words, levels, recent };
}

export { DEFAULT_OPTS, LEVELS, SCRIPTS, isDone, markDone, readingData, readingOpts, readingSummary, resumeTarget, savePosition, setReadingOpts, textMeta, textState, validPos };
