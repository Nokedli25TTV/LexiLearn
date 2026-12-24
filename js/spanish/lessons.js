// LexiLearn – spanish/lessons.js
// A spanyol nyelvtan, igék és leckefeladatok letöltése (es/grammar.json, es/verbs.json, es/lessons/). A szavak után, a háttérben jönnek,
// így a szótanulás nem vár rájuk; utána a service worker tárolja őket, és kapcsolat nélkül is megvannak.
import { isStartedWord } from '../goal/jlpt.js';
import { appData } from '../core/state.js';
import { SPANISH_GRAMMAR, SPANISH_LESSONS, SPANISH_VERBS } from './index.js';

const isList = (list, fields) => Array.isArray(list) && list.length > 0 && list.every(x => x && typeof x === 'object' && fields.every(f => x[f]));
const PARTS = [
  { ...SPANISH_GRAMMAR, ok: d => isList(d?.points, ['id', 'title', 'text', 'ex', 'trap']) && !!d.twins },
  { ...SPANISH_VERBS, ok: d => isList(d?.verbs, ['inf', 'lesson']) },
  ...SPANISH_LESSONS.map(l => ({ file: `es/lessons/${l.id}.json`, hash: l.hash, ok: d => d?.id === l.id && isList(d.tasks, ['id', 't', 'a', 'why']) }))
];

const _parts = new Map(); // fájl → tartalom; ami egyszer megjött, azt az újrapróbálás nem kéri újra
let _course = null, _pending = null, _failed = false;

async function loadPart({ file, hash, ok }) {
  if (_parts.has(file)) return;
  const r = await fetch(`${file}?v=${hash}`);
  if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
  const d = await r.json();
  if (!ok(d)) throw new Error(`${file}: hibás tananyag`);
  _parts.set(file, d);
}

// Igaz, ha minden megvan. A változásról (letöltődött, nem sikerült) a „lexi:es-course” esemény szól a képernyőknek
function loadSpanishCourse() {
  if (_course) return Promise.resolve(true);
  if (_pending) return _pending;
  _failed = false;
  _pending = Promise.allSettled(PARTS.map(loadPart)).then(results => {
    const bad = results.find(r => r.status === 'rejected');
    _pending = null;
    _failed = !!bad;
    if (bad) console.warn('[LexiLearn] Spanyol nyelvtan:', bad.reason);
    else _course = build();
    document.dispatchEvent(new CustomEvent('lexi:es-course'));
    return !bad;
  });
  return _pending;
}

function build() {
  const [grammar, { verbs }, ...lessons] = PARTS.map(p => _parts.get(p.file));
  const tasks = new Map(lessons.flatMap(l => l.tasks.map(t => [t.id, { ...t, lesson: l.no, week: l.week }])));
  return { points: grammar.points, twins: grammar.twins, verbs, lessons, tasks };
}

const spanishCourse = () => _course;
const courseState = () => (_course ? 'ready' : _failed ? 'failed' : 'loading');

// Az elkezdett leckék: amelyiknek már van tanult szava; az első lecke az elejétől
function startedLessons() {
  const started = new Set([1]);
  appData.spanish.words.forEach(w => { if (Number.isInteger(w.lesson) && isStartedWord(w)) started.add(w.lesson); });
  return started;
}

export { courseState, loadSpanishCourse, spanishCourse, startedLessons };
