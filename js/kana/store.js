// LexiLearn – kana/store.js (V13.139)
// A kana gyakorló állapota. A haladás a japán mód statisztikájában él (globalStats.kana), így a felhővel
// szinkronizál, de a konzisztenciát, a napi naplót és a szavak adatait nem érinti (a felhasználó döntése).
// A beállítások (kiválasztott kanák, kérdésfajták, válaszadás, sorrend, kérdésszám) a japán mód gyakorlási
// beállításai közt (practiceOptions.kana), eszközönként mentődnek.
// V13.140: harmadik kérdésfajta az írás (romaji → a jel megrajzolása vonásonként), csak az egyjegyű kanákra.
// Egy kana 3 egymás utáni helyes válasz után megtanult (bármelyik kérdésfajtában); fokozatok: új,
// gyakorolandó (az utolsó válasz rossz), megerősítendő (1), jól megy (2), megtanult (3+).
import { todayKey } from '../core/dates.js';
import { appData } from '../core/state.js';
import { saveSettings, saveStats } from '../core/storage.js';
import { KANA, isWritable, kanaIn, kanaOf } from './data.js';

const MASTER_STREAK = 3;
const HISTORY = 12;      // kanánként a legutóbbi válaszok (1 helyes, 0 rossz)
const ROUNDS_KEPT = 40;  // a legutóbbi körök
const LEVELS = [
  { key: 'mastered', name: 'Megtanult' },
  { key: 'good', name: 'Jól megy' },
  { key: 'confirm', name: 'Megerősítendő' },
  { key: 'bad', name: 'Gyakorolandó' },
  { key: 'new', name: 'Új' }
];
const DIRS = { read: 'olvasás', rec: 'felismerés', write: 'írás' };
const DEFAULT_OPTS = { sel: null, dirs: ['read'], input: 'choice', order: 'smart', count: 20, table: 'h', selTable: 'h' };
const COUNT_MIN = 5;
const COUNT_MAX = 100;

/* ── Haladás ─────────────────────────────────────────────── */

// Mindig frissen olvassuk: a felhő szinkron a globalStats objektumot lecseréli
function kanaData() {
  const gs = appData.japanese.globalStats;
  if (!gs.kana) gs.kana = { items: {}, rounds: [], totals: {} };
  return gs.kana;
}
const itemStats = ch => (appData.japanese.globalStats.kana?.items || {})[ch] || null;

function levelOf(ch) {
  const s = itemStats(ch);
  if (!s || !(s.c + s.w)) return 'new';
  if (s.s >= MASTER_STREAK) return 'mastered';
  if (s.s === 2) return 'good';
  if (s.s === 1) return 'confirm';
  return 'bad';
}
const isMastered = ch => levelOf(ch) === 'mastered';

function levelCounts(list = KANA) {
  const out = Object.fromEntries(LEVELS.map(l => [l.key, 0]));
  list.forEach(k => { out[levelOf(k.char)]++; });
  return out;
}

// Egy válasz rögzítése: egymás utáni helyesek, összesítés írásonként és kérdésfajtánként
function recordKanaAnswer(ch, dir, ok, ms = 0) {
  const k = kanaOf(ch);
  if (!k) return null;
  const d = kanaData();
  const prev = d.items[ch] || { s: 0, c: 0, w: 0, h: '' };
  const next = {
    s: ok ? (prev.s || 0) + 1 : 0, c: (prev.c || 0) + (ok ? 1 : 0), w: (prev.w || 0) + (ok ? 0 : 1),
    t: todayKey(), h: `${prev.h || ''}${ok ? 1 : 0}`.slice(-HISTORY)
  };
  d.items[ch] = next;
  const key = `${k.script}-${dir}`;
  const tot = d.totals[key] || { c: 0, w: 0, ms: 0 };
  d.totals[key] = { c: tot.c + (ok ? 1 : 0), w: tot.w + (ok ? 0 : 1), ms: tot.ms + Math.max(0, Math.round(ms)) };
  return { justMastered: ok && next.s === MASTER_STREAK };
}

function saveKanaRound(round) {
  const d = kanaData();
  d.rounds = [...(d.rounds || []), { date: todayKey(), ...round }].slice(-ROUNDS_KEPT);
  saveStats();
}

/* ── Beállítások ─────────────────────────────────────────── */

function kanaOpts() {
  const po = appData.japanese.practiceOptions || {};
  const o = { ...DEFAULT_OPTS, ...(po.kana || {}) };
  if (!Array.isArray(o.sel)) o.sel = kanaIn('h', 'basic').map(k => k.char); // kezdésnek a hiragana alapjelek
  o.sel = o.sel.filter(ch => kanaOf(ch));
  if (!Array.isArray(o.dirs) || !o.dirs.some(x => DIRS[x])) o.dirs = ['read'];
  return o;
}
function setKanaOpts(patch) {
  const po = appData.japanese.practiceOptions || (appData.japanese.practiceOptions = {});
  po.kana = { ...kanaOpts(), ...patch };
  saveSettings();
  return po.kana;
}
const selectedSet = () => new Set(kanaOpts().sel);

// Egy csoport (írás × csoport) kijelöltsége: 'all' | 'some' | 'none'
function groupState(script, group, sel = selectedSet()) {
  const list = kanaIn(script, group);
  const n = list.filter(k => sel.has(k.char)).length;
  return { n, total: list.length, state: n === 0 ? 'none' : n === list.length ? 'all' : 'some' };
}

// Kijelölés váltása: a megadott kanák mind be, vagy (ha mind kijelölt) mind ki
function toggleChars(chars) {
  const sel = selectedSet();
  const allOn = chars.every(ch => sel.has(ch));
  chars.forEach(ch => (allOn ? sel.delete(ch) : sel.add(ch)));
  // a kanák rendje a táblázaté marad
  setKanaOpts({ sel: KANA.filter(k => sel.has(k.char)).map(k => k.char) });
  return !allOn;
}
function setSelection(chars) {
  const set = new Set(chars);
  setKanaOpts({ sel: KANA.filter(k => set.has(k.char)).map(k => k.char) });
}

/* ── A kör kérdései ──────────────────────────────────────── */

const DAY = 86400000;
// Okos sorrend: a rosszul menő és az új kanák előre, a megtanultak közül a régen látottak
function needScore(ch, now = Date.now()) {
  const s = itemStats(ch);
  const lvl = levelOf(ch);
  if (lvl === 'bad') return 5;
  if (lvl === 'confirm') return 4;
  if (lvl === 'new') return 3;
  if (lvl === 'good') return 2;
  const days = s?.t ? Math.max(0, (now - new Date(`${s.t}T12:00:00`).getTime()) / DAY) : 30;
  return Math.min(1.8, 0.4 + days * 0.1);
}

// A lehetséges kérdések: minden kiválasztott kana minden bekapcsolt kérdésfajtával (írás csak az egyjegyűekre)
const questionPool = (opts = kanaOpts()) =>
  opts.sel.flatMap(ch => opts.dirs.filter(dir => dir !== 'write' || isWritable(ch)).map(dir => ({ ch, dir })));

// Kérdések a lehetségesekből, a kért számig; ugyanaz a kana ne jöjjön kétszer egymás után
function buildQuestions(opts = kanaOpts(), rnd = Math.random) {
  const items = questionPool(opts);
  const count = Math.min(items.length, Math.max(1, opts.count || 20));
  let picked;
  if (opts.order === 'smart') {
    picked = items.map(q => ({ q, score: needScore(q.ch) + rnd() * 0.9 })).sort((a, b) => b.score - a.score).slice(0, count).map(x => x.q);
  } else {
    picked = shuffleWith(items, rnd).slice(0, count);
  }
  return spread(shuffleWith(picked, rnd));
}
function shuffleWith(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Ugyanaz a kana ne kerüljön közvetlenül egymás után (ha lehet)
function spread(list) {
  const out = list.slice();
  for (let i = 1; i < out.length; i++) {
    if (out[i].ch !== out[i - 1].ch) continue;
    const j = out.findIndex((q, idx) => idx > i && q.ch !== out[i - 1].ch && (idx + 1 >= out.length || out[idx + 1]?.ch !== out[i].ch));
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A legtöbbet hibázott kanák (legalább egy hiba), a hibaarány szerint
function hardestKana(limit = 10) {
  const items = appData.japanese.globalStats.kana?.items || {};
  return Object.entries(items)
    .filter(([ch, s]) => kanaOf(ch) && s.w > 0)
    .map(([ch, s]) => ({ ch, w: s.w, c: s.c, ratio: s.w / (s.c + s.w) }))
    .sort((a, b) => b.ratio - a.ratio || b.w - a.w)
    .slice(0, limit);
}

export {
  COUNT_MAX, COUNT_MIN, DIRS, LEVELS, MASTER_STREAK, buildQuestions, groupState, hardestKana, isMastered, itemStats, kanaData,
  kanaOpts, levelCounts, levelOf, needScore, questionPool, recordKanaAnswer, saveKanaRound, selectedSet, setKanaOpts, setSelection,
  shuffleWith, toggleChars
};
