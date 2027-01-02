// LexiLearn – core/backup.js
// V13.178: egy betöltött mentésfájl ellenőrzése és tisztítása, mielőtt bármi felülíródna. Tiszta függvények, DOM és tárolás
// nélkül: az app (features/import-export.js) és a visszaállító lap (recover.html) is ezt használja. Csak a módok leírását
// importálja, az app többi részét nem.
//   - ami nem LexiLearn-mentés (más JSON, üres vagy sérült), azt elutasítja: a meglévő haladás a helyén marad;
//   - csak a várt szerkezet és típus marad: a hibás szó, lista vagy érték kimarad, a többi betöltődik;
//   - __proto__, constructor és prototype nevű mező nem jut tovább;
//   - a szövegek hossza korlátozott, a haladás szövegeiből (dátumok, azonosítók) a HTML-jelek kimaradnak.
// A kiírás a képernyőkön ettől függetlenül is mindig védett (core/util.js: escHtml, jsArg, jsStr); ez a második vonal.
//   - a közös csoporton kívüli nyelvek (spanyol) a fájlban a többi mód mellett állnak, és külön kerülnek ki belőle (extra);
//     egy korábbi verzió az ilyen módot kihagyja, és a többit betölti.
import { DATA_GROUPS, LANG_INFO, WORD_MODES, langOfMode } from './modes.js';

const { modes: MODES, keys: KEY } = DATA_GROUPS.core;
const EXTRA_GROUPS = Object.entries(DATA_GROUPS).filter(([name]) => name !== 'core');
const LIMITS = { file: 40 * 1024 * 1024, words: 50000, list: 20000, name: 300, text: 3000, rows: 20000, depth: 12, exams: 200, misses: 200 }; // exams: core/merge.js, MAX_EXAM_ATTEMPTS
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = LIMITS.text) => (typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
const plain = s => s.slice(0, LIMITS.text).replace(/[<>"]/g, '');
const isNum = v => typeof v === 'number' && Number.isFinite(v);

// Mély másolat. text: mi legyen egy szöveggel; ha undefined-ot ad, a mező kimarad
function copy(v, text, depth = 0) {
  if (typeof v === 'string') return text(v);
  if (v === null || typeof v === 'boolean' || isNum(v)) return v;
  if (typeof v !== 'object' || depth > LIMITS.depth) return undefined;
  if (Array.isArray(v)) return v.map(x => copy(x, text, depth + 1)).filter(x => x !== undefined);
  const out = {};
  Object.keys(v).forEach(k => {
    if (UNSAFE_KEYS.has(k)) return;
    const x = copy(v[k], text, depth + 1);
    if (x !== undefined) out[plain(k)] = x;
  });
  return out;
}

/* ── Szavak ──────────────────────────────────────────────── */
const COUNTS = ['streak', 'totalCorrect', 'totalWrong'];
const DATES = ['learnedAt', 'practiceLearnedAt', 'introducedAt'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CARD_NUMBERS = ['s', 'd', 'reps', 'lapses'];
const validCard = c => isObj(c) && DAY.test(c.due) && isNum(c.s) && (c.last === undefined || c.last === null || DAY.test(c.last)) && CARD_NUMBERS.every(k => c[k] === undefined || isNum(c[k]));

function cleanWordStats(raw) {
  const s = isObj(raw) ? copy(raw, plain) : {};
  COUNTS.forEach(k => { s[k] = Math.max(0, Number(s[k]) || 0); });
  s.lastAttempt = isNum(s.lastAttempt) ? s.lastAttempt : null;
  DATES.forEach(k => { if (s[k] && !DAY.test(s[k])) delete s[k]; });
  ['srs', 'srsRev'].forEach(k => { if (s[k] && !validCard(s[k])) delete s[k]; });
  return s;
}

const TEXTS = ['hu', 'romaji', 'onyomi', 'kunyomi', 'syn', 'sentence', 'kanji'];
const FLAGS = ['bookmarked', 'lessonFocus'];
// A spanyol szó mezői: a szövegek szövegek, a példa, az alakok és a más szavak a várt alakban; ami nem ilyen, kimarad
const ES_TEXTS = ['base', 'pos', 'g', 'pl', 'fem', 'femHu', 'ipa', 'verb', 'rection', 'note', 'review'];
const isText = x => typeof x === 'string';
const ES_SHAPES = {
  ex: x => isObj(x) && isText(x.es) && isText(x.hu),
  forms: x => Array.isArray(x) && x.every(isText),
  alt: x => Array.isArray(x) && x.every(a => isObj(a) && isText(a.w) && (a.where === undefined || isText(a.where)))
};
function cleanWord(raw) {
  if (!isObj(raw)) return null;
  const id = str(raw.id, LIMITS.name), en = str(raw.en, LIMITS.name);
  if (!id || !en.trim()) return null;
  const { stats, ...rest } = raw;
  const w = { ...copy(rest, s => s.slice(0, LIMITS.text)), id, en, hu: str(raw.hu) };
  TEXTS.forEach(k => { if (k in w) w[k] = str(raw[k]); });
  FLAGS.forEach(k => { if (k in w) w[k] = w[k] === true; });
  ES_TEXTS.forEach(k => { if (k in w && !isText(w[k])) delete w[k]; });
  Object.entries(ES_SHAPES).forEach(([k, ok]) => { if (k in w && !ok(w[k])) delete w[k]; });
  w.tags = (Array.isArray(raw.tags) ? raw.tags : []).filter(t => typeof t === 'string').map(t => t.slice(0, LIMITS.name));
  if ('diff' in w) w.diff = /^[\p{L}\p{N}–-]{0,12}$/u.test(str(raw.diff)) ? str(raw.diff) : '';
  if ((w.lesson ?? null) !== null && !['string', 'number'].includes(typeof w.lesson) && !(Array.isArray(w.lesson) && w.lesson.every(x => ['string', 'number'].includes(typeof x)))) delete w.lesson;
  w.stats = cleanWordStats(stats);
  return w;
}

/* ── Statisztika, listák, beállítások ────────────────────── */
const GLOBAL_COUNTS = ['totalSessions', 'totalCorrect', 'totalWrong', 'recordStreak', 'dailyGoal', 'reviewBatch', 'streakRestores'];
const LISTS = ['sessionHistory'];
const DAILY = ['a', 'c', 'k', 'g', 's', 'r', 'rp', 'n'];
const HISTORY = ['rounds', 'correct', 'wrong', 'duration', 'total'];
const onlyNumbers = (o, keys) => keys.forEach(k => { if (k in o && !isNum(o[k])) o[k] = Number(o[k]) || 0; });

// A spanyol modulok haladása: { items: { azonosító: { c, w, s, t } }, totals: { fajta: { c, w } } } (spanish/progress.js)
const MODULE_STATS = ['conj', 'grammar', 'tasks'];
function cleanModuleStats(d) {
  ['items', 'totals'].forEach(part => {
    if (!isObj(d[part])) { d[part] = {}; return; }
    Object.keys(d[part]).forEach(id => {
      const s = d[part][id];
      if (!isObj(s)) { delete d[part][id]; return; }
      ['c', 'w', 's'].forEach(k => { if (k in s && !(isNum(s[k]) && s[k] >= 0)) delete s[k]; });
      if ('t' in s && !(typeof s.t === 'string' && DAY.test(s.t))) delete s.t;
    });
  });
}

// Dolgozatok kitöltései (exam/practice.js): a számok számok, a részek és leckék [jó, összes] párok, a hibák azonosítók (a kérdésbankosnál)
// vagy { k, s, l, c } sorok. Az ép kitöltés betűre ugyanaz marad: különben a szinkron egy másik kitöltésnek nézné, és kétszer szerepelne.
// Ami nem számolható (nincs dolgozata vagy pontszáma), az kimarad; a hibás mező a kitöltésből esik ki
const isCount = n => Number.isInteger(n) && n >= 0;
const isPair = v => Array.isArray(v) && v.length === 2 && v.every(isCount) && v[0] <= v[1];
const isId = v => typeof v === 'string' && v.length <= LIMITS.name;
const isMiss = v => isId(v) || (isObj(v) && Object.values(v).every(x => x === null || isId(x)));
const EXAM_TYPES = [[['id', 'kind'], isId], [['ts', 'durationMs', 'limitMs'], n => isNum(n) && n >= 0], [['examMode', 'timeUp', 'heard'], v => typeof v === 'boolean'], [['opts'], isObj]];
function cleanExams(raw) {
  const list = (Array.isArray(raw) ? raw : []).filter(a => isObj(a) && isId(a.exam) && a.exam && isPair([a.correct, a.total]) && a.total > 0);
  list.forEach(a => {
    EXAM_TYPES.forEach(([keys, ok]) => keys.forEach(k => { if (k in a && !ok(a[k])) delete a[k]; }));
    ['sections', 'lessons'].forEach(k => { if (k in a) a[k] = isObj(a[k]) ? Object.fromEntries(Object.entries(a[k]).filter(([, v]) => isPair(v))) : {}; });
    ['wrong', 'late'].forEach(k => { if (k in a) a[k] = (Array.isArray(a[k]) ? a[k] : []).filter(isMiss).slice(0, LIMITS.misses); });
  });
  const ts = a => a.ts || 0;
  return list.length > LIMITS.exams ? list.sort((a, b) => ts(a) - ts(b)).slice(-LIMITS.exams) : list;
}

// Ugyanez a kiíráshoz: a tárból vagy a felhőből jövő lista ellenőrzött másolata (a tárolt adat nem változik)
export const readableExams = raw => cleanExams(copy(Array.isArray(raw) ? raw : [], plain));

function cleanGlobalStats(raw) {
  const g = copy(raw, plain);
  GLOBAL_COUNTS.forEach(k => { if (k in g && !isNum(g[k])) delete g[k]; });
  LISTS.forEach(k => { g[k] = (Array.isArray(g[k]) ? g[k] : []).filter(isObj).slice(-LIMITS.list); });
  g.sessionHistory.forEach(h => { onlyNumbers(h, HISTORY); h.date = str(h.date); });
  g.studyDays = isObj(g.studyDays) ? g.studyDays : {};
  if ('exams' in g) g.exams = cleanExams(g.exams);
  if ('daily' in g) {
    if (!isObj(g.daily)) delete g.daily;
    else Object.keys(g.daily).forEach(k => { if (DAY.test(k) && isObj(g.daily[k])) onlyNumbers(g.daily[k], DAILY); else delete g.daily[k]; });
  }
  MODULE_STATS.forEach(k => { if (k in g) { if (isObj(g[k])) cleanModuleStats(g[k]); else delete g[k]; } });
  return g;
}

function cleanQuests(raw) {
  if (!isObj(raw) || typeof raw.date !== 'string' || !Array.isArray(raw.list)) return { date: '', list: [] };
  const q = copy(raw, plain);
  q.list = q.list.filter(x => isObj(x) && typeof x.id === 'string' && isNum(x.target) && (x.progress === undefined || isNum(x.progress)));
  return q;
}

const cleanWords = list => list.slice(0, LIMITS.words).map(cleanWord).filter(Boolean);
const cleanLists = list => (Array.isArray(list) ? list : []).slice(0, LIMITS.list).filter(p => isObj(p) && ['string', 'number'].includes(typeof p.id) && typeof p.name === 'string' && Array.isArray(p.wordIds))
  .map(p => ({ ...copy(p, s => s.slice(0, LIMITS.text)), wordIds: p.wordIds.filter(x => typeof x === 'string') }));
const cleanStats = s => ({ globalStats: cleanGlobalStats(isObj(s.globalStats) ? s.globalStats : {}), dailyQuests: cleanQuests(s.dailyQuests) });

function cleanModeSettings(raw) {
  const o = copy(raw, plain), f = o.filters;
  if (!isObj(f)) delete o.filters;
  else {
    ['diff', 'tags'].forEach(k => { if (k in f && !Array.isArray(f[k])) delete f[k]; });
    if ('lesson' in f && typeof f.lesson !== 'string' && !Array.isArray(f.lesson)) delete f.lesson;
    if ('search' in f && typeof f.search !== 'string') delete f.search;
  }
  if (!Array.isArray(o.selectedIds)) delete o.selectedIds; else o.selectedIds = (raw.selectedIds || []).filter(x => typeof x === 'string');
  if (!isObj(o.practiceOptions)) delete o.practiceOptions;
  if ('direction' in o && !['en-hu', 'hu-en'].includes(o.direction)) delete o.direction;
  return o;
}
function cleanSettings(raw) {
  if (!isObj(raw)) return null;
  const out = copy(Object.fromEntries(Object.entries(raw).filter(([k]) => !WORD_MODES.includes(k) && k !== '__proto__')), plain);
  MODES.forEach(m => { if (isObj(raw[m])) out[m] = cleanModeSettings(raw[m]); });
  return out;
}

/* ── A teljes mentés ─────────────────────────────────────── */
// Módonként tisztít; null, ha nincs benne semmi, vagy ha egy meglévő mód adata nem a várt alakú
const byMode = (src, ok, clean, of = MODES) => {
  if (!isObj(src)) return null;
  const modes = of.filter(m => Object.hasOwn(src, m) && src[m] !== null);
  if (!modes.length || !modes.every(m => ok(src[m]))) return null;
  return Object.fromEntries(modes.map(m => [m, clean(src[m])]));
};
const countWords = lists => Object.values(lists || {}).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);

// { words, stats, playlists, settings } vagy null. Ami a mentésben szerepel, de használhatatlan, attól az egész hibás:
// különben a felhasználó azt hinné, hogy a teljes haladása visszajött.
function cleanSplit({ words, stats, playlists, settings }) {
  const given = v => v !== undefined && v !== null;
  const w = byMode(words, Array.isArray, cleanWords), s = byMode(stats, isObj, cleanStats);
  if (!w || !countWords(w) || (given(stats) && !s)) return null;
  const out = {};
  if (w) out.words = w;
  if (s) out.stats = s;
  if (given(playlists)) out.playlists = byMode(playlists, Array.isArray, cleanLists) || {};
  const set = cleanSettings(settings);
  if (set) out.settings = set;
  return out;
}

// A közös csoporton kívüli nyelvek: { spanish: { words, stats, playlists, settings } }, csak ami a fájlban van. null, ha
// valamelyik szerepel, de használhatatlan (a cleanSplit szabálya szerint ettől az egész hibás).
const PARTS = [['words', Array.isArray, cleanWords], ['stats', isObj, cleanStats], ['playlists', Array.isArray, cleanLists]];
function cleanExtra(sourceOf) {
  const extra = {};
  for (const [name, { modes, keys }] of EXTRA_GROUPS) {
    const src = sourceOf(keys), out = {};
    for (const [part, ok, clean] of PARTS) {
      const raw = src[part];
      if (!isObj(raw) || !modes.some(m => Object.hasOwn(raw, m) && raw[m] !== null)) continue;
      out[part] = byMode(raw, ok, clean, modes);
      if (!out[part]) return null;
    }
    if (!Object.keys(out).length) continue;
    const settings = isObj(src.settings) ? modes.filter(m => Object.hasOwn(src.settings, m) && isObj(src.settings[m])) : [];
    if (settings.length) out.settings = Object.fromEntries(settings.map(m => [m, cleanModeSettings(src.settings[m])]));
    extra[name] = out;
  }
  return extra;
}

// A régi, egy objektumos formátum (V10 előtt): módonként { words, playlists, globalStats, dailyQuests, … }
function cleanMonolith(raw) {
  if (!isObj(raw)) return null;
  const out = {};
  MODES.forEach(m => {
    const d = Object.hasOwn(raw, m) ? raw[m] : null;
    if (!isObj(d) || !Array.isArray(d.words)) return;
    out[m] = { ...cleanModeSettings({ direction: d.direction, filters: d.filters, selectedIds: d.selectedIds }), words: cleanWords(d.words), playlists: cleanLists(d.playlists), ...cleanStats(d) };
  });
  if (!Object.values(out).some(d => d.words.length)) return null;
  ['lastMode', 'theme'].forEach(k => { if (typeof raw[k] === 'string') out[k] = plain(raw[k]); });
  return out;
}

/**
 * @param text a fájl tartalma
 * @returns {{ format: 'split'|'monolith', data: object, account: string, dropped: number, extra?: object } | null} dropped: a kimaradt,
 *   hibás szavak száma; extra: a közös csoporton kívüli nyelvek, ha van ilyen; null: nem használható mentés, semmit sem szabad írni
 */
function readBackup(text) {
  if (typeof text !== 'string' || text.length > LIMITS.file) return null;
  let raw;
  try { raw = JSON.parse(text); } catch (e) { return null; }
  if (!isObj(raw)) return null;
  const account = str(raw._account, LIMITS.name);
  const pick = (lists, ok) => (isObj(lists) ? Object.fromEntries(Object.entries(lists).filter(([k]) => ok(k))) : {});
  const split = (src, extraOf) => {
    const data = cleanSplit(src), extra = data && cleanExtra(extraOf);
    if (!extra) return null;
    const others = EXTRA_GROUPS.flatMap(([, { modes }]) => modes);
    let dropped = countWords(pick(src.words, m => !others.includes(m))) - countWords(data.words);
    EXTRA_GROUPS.forEach(([name, { modes, keys }]) => { if (extra[name]?.words) dropped += countWords(pick(extraOf(keys).words, m => modes.includes(m))) - countWords(extra[name].words); });
    return { format: 'split', data, account, dropped, ...(Object.keys(extra).length ? { extra } : {}) };
  };
  const old = src => { const data = cleanMonolith(src); const lists = o => Object.fromEntries(MODES.map(m => [m, o[m]?.words])); return data && { format: 'monolith', data, account, dropped: countWords(lists(src)) - countWords(lists(data)) }; };
  if (raw._format === 'lexilearn_v10_5') return split(raw, () => raw);
  if (raw._format === 'lexilearn_recovery') {
    if (raw[KEY.words] && raw[KEY.stats]) return split({ words: raw[KEY.words], stats: raw[KEY.stats], playlists: raw[KEY.playlists], settings: raw[KEY.settings] },
      keys => ({ words: raw[keys.words], stats: raw[keys.stats], playlists: raw[keys.playlists], settings: raw[keys.settings] }));
    return old(raw.lexilearn_v5 || raw.localStorage_v5);
  }
  return old(raw);
}

// Mely nyelvek haladása van a mentésben („angol”, „japán”, a nyelvválasztó sorrendjében)
function backupLangs({ data, extra = {} }) {
  const has = m => [data, ...Object.values(extra)].some(d => d.words?.[m]?.length || d[m]?.words?.length || d.stats?.[m]);
  const langs = new Set(WORD_MODES.filter(has).map(langOfMode));
  return Object.keys(LANG_INFO).filter(lang => langs.has(lang)).map(lang => LANG_INFO[lang].adjective);
}

export { LIMITS, backupLangs, readBackup };
