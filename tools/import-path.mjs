// LexiLearn – tools/import-path.mjs (V13.163)
// A tanulási út: a NihonCore kezdőlapjának útja (NIHONCORE_PATH: 296 lépés, NIHONCORE_PATH_UNITS: 53 fejezet), 1:1-ben.
//
//   node tools/import-path.mjs <NihonCore js/data/core.js>
//
// Egyszeri átvétel; ez írja a GENERÁLT js/path/data.js-t. A lépés sorrendje, azonosítója, jele, címe, leírása és a
// fejezetek változatlanok; a NihonCore oldal-címe (href) és előre beállított köre (preset) helyén a LexiLearn modulja
// és annak a beállításai állnak:
//   · lecke (pages/lesson.html?id=l1[&round=read|listen]) → { module: 'lesson', lesson: 'l1', round: check | read | listen }
//   · kana (set.script) → { module: 'kana', preset: { script: 'h' | 'k' } }
//   · Nyelvtani minták (grammar: patterns?, set.mode) → { module: 'patterns', preset: { patterns?, mode } } (minták nélkül a saját szűrőkkel)
//   · Mondat-Mester (practice: level, mode, particlesOnly, particlesAny, idRanges, ids) → module: 'sentence', ugyanezekkel
//   · Ragozó (conjugation: only.forms, only.themes, set.mode) és Melléknév (adjectives) → module: 'conj', preset:
//     { forms, themes, input }; az alakok a LexiLearn nevein (masen_deshita → masendeshita, potential → pot …), a
//     melléknévé a típussal (i_present_negative → iadj:polneg, na_noun_modifier → naadj:mod), a témák változatlanok
//     (a melléknévnél iadj és naadj); recognition → choice, mastery → type. A csoport-szűrő (godan, ichidan, irregular)
//     minden lépésben mind a három volt, ezért elmarad.
//   · Dátum & Idő (only.categories, set.mode) → { module: 'datetime', preset: { cats, input: 'choice' } }
//   · Alap igék (category) → { module: 'masu', preset: { category } }; Számlálók (counters) → module: 'counter'
//   · Hallás (set.mode) → { module: 'listening', preset: { mode } }; Szabad fordítás → { module: 'production' }
//   · dolgozat (pages/exam.html?id=t04) → { module: 'exam', exam: 't04', optional: true }
// A tipográfia a LexiLearné: a gondolatjel helyén kettőspont, „…” idézőjel, felkiáltójel nélkül (a hat címnél és két
// leírásnál, ahol a NihonCore felkiáltójelet tett, a FIX tábla adja a szöveget). Az átvétel ellenőrzi, hogy minden
// lecke, minta, mondat, számláló, kategória, ige-csoport és alak létezik a LexiLearnben, és hogy a lecke köre elérhető.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'path', 'data.js');

const [coreSrc] = process.argv.slice(2);
if (!coreSrc) {
  console.error('Használat: node tools/import-path.mjs <NihonCore js/data/core.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(coreSrc, 'utf8')}\nthis.P = NIHONCORE_PATH; this.U = NIHONCORE_PATH_UNITS;`, ctx);

/* ── Szöveg ─────────────────────────────────────────────── */

const FIX = {
  'l10-compare': { title: 'Melyik? Hasonlítsd össze' },
  'l17-rules': { title: 'Tilos: 〜てはいけません' },
  'k1-links': { title: 'Kösd össze a két mondatot' },
  'l26-lesson': { desc: 'Ha…; csináljuk; azt tervezem; határidő.' },
  'l43-lesson': { desc: 'Menj, ne menj; hogy…, nehogy…; igyekszem; pontosan úgy.' },
  'l43-command': { title: 'Csináld, ne csináld' },
  'l44-read': { title: 'Olvasás: Csökkentsük a szemetet' },
  'l46-let': { title: 'Hadd csináljam' }
};
const text = s => String(s ?? '')
  .replace(/\s+—\s+/g, ': ')
  .replace(/„([^”"„]*)"/g, '„$1”')
  .replace(/"([^"]*)"/g, '„$1”')
  .replace(/\.\.\./g, '…');
function clean(where, s) {
  const out = text(s);
  if (/[—!"]/.test(out)) throw new Error(`${where}: gondolatjel, felkiáltójel vagy egyenes idézőjel maradt: ${out}`);
  return out;
}

/* ── A LexiLearn adatai az ellenőrzéshez ─────────────────── */

const readJson = p => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const lessonFile = id => { try { return readJson(`course/${id}.json`); } catch (e) { return null; } };
const patterns = new Map(readJson('mondat/patterns.json').map(p => [p.id, p]));
const sentences = new Map(readJson('mondat/sentences.json').map(s => [s.id, s]));
const grab = (file, re) => [...readFileSync(path.join(ROOT, file), 'utf8').matchAll(re)].map(m => m[1]);
const COUNTER_IDS = new Set(grab('js/counter/data.js', /^ {2}\{"id":"([a-z]+)"/gm));
const DT_CATS = new Set(grab('js/datetime/data.js', /\{"id":"([a-z0-9]+)","name"/g));
const MASU_CATS = new Set(grab('js/masu/data.js', /\{ id: '([a-z]+)', name:/g));
const THEMES = new Set(grab('js/conj/practice.js', /\{ key: '([a-z]+)', name:/g));
const VERB_FORMS = new Set(grab('js/conj/engine.js', /^ {2}([a-z]+): \{ label: .*group: '(?:polite|te|plain|tai|vol|pot|ba|pass|imp|caus|causpass)'/gm));
const ADJ_FORMS = new Set(grab('js/conj/engine.js', /^ {2}([a-z]+): \{ label: .*group: '(?:adj|adjpol|adjtype)'/gm));
const LISTEN_MODES = new Set(['recognition', 'dictation', 'pro']);
const PATTERN_MODES = new Set(['recognition', 'cloze', 'translate']);
const SENTENCE_MODES = new Set(['particles', 'puzzle']);
for (const [name, set] of Object.entries({ COUNTER_IDS, DT_CATS, MASU_CATS, THEMES, VERB_FORMS, ADJ_FORMS })) {
  if (set.size < 3) throw new Error(`Nem olvasható a LexiLearn adata: ${name}`);
}

/* ── Leképezés ──────────────────────────────────────────── */

const VERB_FORM = {
  masu: 'masu', masen: 'masen', mashita: 'mashita', masen_deshita: 'masendeshita', te: 'te', nai: 'nai', ta: 'ta',
  volitional: 'vol', potential: 'pot', passive: 'pass', causative: 'caus', causative_passive: 'causpass'
};
const ADJ_FORM = {
  i_present_affirmative: 'iadj:pol', i_present_negative: 'iadj:polneg', i_past_affirmative: 'iadj:polpast', i_past_negative: 'iadj:polpastneg',
  na_noun_modifier: 'naadj:mod', na_present_affirmative: 'naadj:pol', na_present_negative: 'naadj:polneg',
  na_past_affirmative: 'naadj:polpast', na_past_negative: 'naadj:polpastneg'
};
const INPUT = { recognition: 'choice', mastery: 'type' };
const SCRIPT = { hiragana: 'h', katakana: 'k' };
const ALL_GROUPS = ['godan', 'ichidan', 'irregular'];

const query = href => new URLSearchParams(String(href).split('?')[1] || '');
const fail = (s, msg) => { throw new Error(`${s.id}: ${msg}`); };
const need = (s, ok, msg) => { if (!ok) fail(s, msg); };
const only = (keys, obj) => { const extra = Object.keys(obj || {}).filter(k => !keys.includes(k)); return extra; };

function canListen(lesson) {
  const n = lesson.points.reduce((sum, p) => sum + p.examples.length, 0) + (lesson.phrases || []).length;
  return !lesson.ownOnly && n >= 8;
}
const hasReading = lesson => !!(lesson.reading?.text?.length && lesson.reading.questions?.length >= 3);

function convert(s) {
  const out = { id: s.id, glyph: s.glyph, title: clean(`${s.id}.title`, FIX[s.id]?.title ?? s.title), desc: clean(`${s.id}.desc`, FIX[s.id]?.desc ?? s.desc) };
  const p = s.preset || {};
  const set = p.set || {};
  const on = p.only || {};
  switch (s.module) {
    case 'lesson': {
      const q = query(s.href);
      const id = q.get('id');
      const round = s.mode || 'check';
      need(s, ['check', 'read', 'listen'].includes(round) && (q.get('round') || 'check') === round, `ismeretlen kör: ${round}`);
      const lesson = lessonFile(id);
      need(s, lesson, `nincs ilyen lecke: ${id}`);
      if (round === 'listen') need(s, canListen(lesson), 'a leckének nincs hallás utáni köre');
      if (round === 'read') need(s, hasReading(lesson), 'a leckének nincs olvasmánya');
      Object.assign(out, { module: 'lesson', lesson: id, round });
      break;
    }
    case 'kana':
      need(s, SCRIPT[set.script] && !only(['set'], p).length, 'ismeretlen írás');
      Object.assign(out, { module: 'kana', preset: { script: SCRIPT[set.script] } });
      break;
    case 'grammar':
      // a felsorolt minták nélküli lépés (az összefoglaló minták) a felhasználó saját szint- és kategória-szűrőivel fut
      need(s, (!p.patterns || (Array.isArray(p.patterns) && p.patterns.length)) && PATTERN_MODES.has(set.mode) && !only(['patterns', 'set'], p).length, 'hibás minta-lépés');
      (p.patterns || []).forEach(id => need(s, patterns.has(id), `nincs ilyen minta: ${id}`));
      Object.assign(out, { module: 'patterns', preset: p.patterns ? { patterns: [...p.patterns], mode: set.mode } : { mode: set.mode } });
      break;
    case 'practice': {
      need(s, ['N5', 'N4', 'N3'].includes(p.level) && SENTENCE_MODES.has(p.mode), 'hibás szint vagy mód');
      need(s, !only(['level', 'mode', 'particlesOnly', 'particlesAny', 'idRanges', 'ids'], p).length, 'ismeretlen beállítás');
      (p.ids || []).forEach(id => need(s, sentences.has(id), `nincs ilyen mondat: ${id}`));
      const preset = { level: p.level, mode: p.mode };
      ['particlesOnly', 'particlesAny', 'idRanges', 'ids'].forEach(k => { if (p[k]) preset[k] = JSON.parse(JSON.stringify(p[k])); });
      Object.assign(out, { module: 'sentence', preset });
      break;
    }
    case 'conjugation':
    case 'adjectives': {
      need(s, !only(['only', 'set'], p).length && !only(['forms', 'themes', 'groups'], on).length, 'ismeretlen beállítás');
      need(s, !on.groups || ALL_GROUPS.every(g => on.groups.includes(g)), 'a csoport-szűrő nem mind a három');
      const adj = s.module === 'adjectives';
      const forms = on.forms.map(f => (adj ? ADJ_FORM[f] : VERB_FORM[f]) || fail(s, `ismeretlen alak: ${f}`));
      forms.forEach(f => need(s, adj ? ADJ_FORMS.has(f.split(':')[1]) : VERB_FORMS.has(f), `a LexiLearnben nincs ilyen alak: ${f}`));
      const themes = adj ? ['iadj', 'naadj'] : [...on.themes];
      themes.forEach(t => need(s, THEMES.has(t), `nincs ilyen téma: ${t}`));
      need(s, INPUT[set.mode], `ismeretlen mód: ${set.mode}`);
      Object.assign(out, { module: 'conj', preset: { forms, themes, input: INPUT[set.mode] } });
      break;
    }
    case 'datetime':
      need(s, !only(['only', 'set'], p).length && set.mode === 'recognition', 'hibás dátum-lépés');
      on.categories.forEach(c => need(s, DT_CATS.has(c), `nincs ilyen kategória: ${c}`));
      Object.assign(out, { module: 'datetime', preset: { cats: [...on.categories], input: 'choice' } });
      break;
    case 'arimasu-imasu':
      need(s, MASU_CATS.has(p.category), `nincs ilyen ige-csoport: ${p.category}`);
      Object.assign(out, { module: 'masu', preset: { category: p.category } });
      break;
    case 'counter':
      p.counters.forEach(c => need(s, COUNTER_IDS.has(c), `nincs ilyen számláló: ${c}`));
      Object.assign(out, { module: 'counter', preset: { counters: [...p.counters] } });
      break;
    case 'listening':
      need(s, LISTEN_MODES.has(set.mode) && !only(['set'], p).length, 'hibás hallás-lépés');
      Object.assign(out, { module: 'listening', preset: { mode: set.mode } });
      break;
    case 'production':
      need(s, !s.preset, 'a Szabad fordításnak nem volt beállítása');
      out.module = 'production';
      break;
    case 'exam': {
      const id = query(s.href).get('id');
      need(s, id === s.id && s.optional, 'a dolgozat-lépés azonosítója vagy kötelezősége eltér');
      Object.assign(out, { module: 'exam', exam: id });
      break;
    }
    default:
      fail(s, `ismeretlen modul: ${s.module}`);
  }
  if (s.level) { need(s, s.level === 'zero', `ismeretlen szint: ${s.level}`); out.level = 'zero'; }
  if (s.optional) out.optional = true;
  return out;
}

const steps = ctx.P.map(convert);
const ids = new Set(steps.map(s => s.id));
if (ids.size !== steps.length) throw new Error('Ismétlődő lépés-azonosító');
const units = ctx.U.map(u => ({
  id: u.id, kicker: clean(`${u.id}.kicker`, u.kicker), title: clean(`${u.id}.title`, u.title), sub: clean(`${u.id}.sub`, u.sub), steps: [...u.steps]
}));
const inUnits = units.flatMap(u => u.steps);
if (inUnits.length !== steps.length || new Set(inUnits).size !== steps.length || inUnits.some(id => !ids.has(id))) {
  throw new Error('A fejezetek nem pontosan egyszer tartalmaznak minden lépést');
}
// a fejezetek sorrendje a lépésekét követi
if (inUnits.some((id, i) => id !== steps[i].id)) throw new Error('A fejezetek sorrendje eltér a lépésekétől');

/* ── Kiírás ─────────────────────────────────────────────── */

const json = v => JSON.stringify(v);
const stepLine = s => `  ${json(s)}`;
const byModule = steps.reduce((m, s) => ({ ...m, [s.module]: (m[s.module] || 0) + 1 }), {});
const out = `// LexiLearn – path/data.js (V13.163) · GENERÁLT FÁJL: node tools/import-path.mjs <NihonCore js/data/core.js>
// A tanulási út a NihonCore-ból: ${steps.length} lépés ${units.length} fejezetben (a sorrend, az azonosítók és a szövegek
// 1:1-ben, a LexiLearn tipográfiájával). Egy lépés: { id, glyph, title, desc, module, … }:
//   lesson: { lesson, round: check | read | listen } (a lecke köre; a lépés kész, ha a kör a statisztikában megvan)
//   kana · patterns · sentence · conj · datetime · masu · counter · listening · production: { preset? } (a modul köre
//     ezekkel a beállításokkal indul; a felhasználó saját beállításait nem írja át)
//   exam: { exam, optional: true } (a dolgozatok; nem kötelező lépés)
//   level: 'zero' — csak a nulláról indulónak kötelező (aki a kanát már olvassa, annál átugorva)
// Modulonként: ${Object.entries(byModule).map(([k, n]) => `${k} ${n}`).join(', ')}.
// Egy fejezet: { id, kicker, title, sub, steps: [lépés-azonosítók] }.

export const PATH_STEPS = [
${steps.map(stepLine).join(',\n')}
];

export const PATH_UNITS = [
${units.map(u => `  ${json(u)}`).join(',\n')}
];
`;
writeFileSync(OUT, out);
console.log(`${path.relative(ROOT, OUT)}: ${steps.length} lépés, ${units.length} fejezet (${Object.entries(byModule).map(([k, n]) => `${k} ${n}`).join(', ')})`);
