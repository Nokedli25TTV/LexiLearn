// LexiLearn – features/course.js (V13.148)
// A leckék (a NihonCore tananyaga): az előkészítő lecke (l0), a Dekiru 48 leckéje (l1–l48) és a nyolc
// kiegészítő lecke (k1–k8). Az indexet (course_index.js, COURSE_INDEX) az app indításkor betölti: a listákhoz
// és a nyelvtan gyakorláshoz elég. A teljes lecke (bevezető, párbeszéd, szabályok, példák, kérdések, kifejezések,
// szavak, kultúra, olvasmány) igény szerint töltődik a course/<id>.json-ból; az URL-ben a lecke kivonata (h)
// van, így egy javított lecke új címen jön, a service worker a régit eldobja.
// Kulcs: a Dekiru leckéi számmal (6), az előkészítő és a kiegészítő leckék azonosítóval ('l0', 'k1').
import { COURSE_INDEX } from '../core/data.js';

const byId = new Map(COURSE_INDEX.map(l => [l.id, l]));

// 6 → 'l6'; 'l0', 'k1' marad
const courseId = key => (typeof key === 'number' ? `l${key}` : String(key));
// Az app kulcsa: 'l6' / '6' / 6 → 6; 'l0' és 'k1' szövegként; ismeretlen → null
function courseKey(key) {
  if (typeof key === 'number') return Number.isInteger(key) && byId.has(`l${key}`) ? key : null;
  const s = String(key ?? '');
  if (/^\d+$/.test(s)) return courseKey(Number(s));
  if (/^l[1-9]\d*$/.test(s)) return courseKey(Number(s.slice(1)));
  return byId.has(s) ? s : null;
}
const courseMeta = key => { const k = courseKey(key); return k === null ? null : byId.get(courseId(k)) || null; };
// Minden lecke a könyv sorrendjében (előkészítő, Dekiru 1–48, kiegészítők)
const courseKeys = () => COURSE_INDEX.map(l => courseKey(l.id));

// Rövid név a navigációhoz: „6. lecke”, „Előkészítő lecke”, „2. kiegészítő lecke”
function courseLabel(key) {
  const k = courseKey(key);
  if (typeof k === 'number') return `${k}. lecke`;
  if (k === 'l0') return 'Előkészítő lecke';
  if (k && k.startsWith('k')) return `${k.slice(1)}. kiegészítő lecke`;
  return '';
}

/* ── A teljes lecke betöltése ───────────────────────────── */

const _loaded = new Map();
const _pending = new Map();
const lessonUrl = meta => `course/${meta.id}.json?v=${meta.h}`;

function loadCourseLesson(key) {
  const meta = courseMeta(key);
  if (!meta) return Promise.reject(new Error('Nincs ilyen lecke'));
  if (_loaded.has(meta.id)) return Promise.resolve(_loaded.get(meta.id));
  if (_pending.has(meta.id)) return _pending.get(meta.id);
  const p = fetch(lessonUrl(meta))
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(lesson => { _loaded.set(meta.id, lesson); _pending.delete(meta.id); return lesson; })
    .catch(e => { _pending.delete(meta.id); throw e; });
  _pending.set(meta.id, p);
  return p;
}
const loadedCourseLesson = key => { const meta = courseMeta(key); return (meta && _loaded.get(meta.id)) || null; };

// Offline használathoz: az első lecke megnyitása vagy a Nyelvtan képernyő Leckék füle után minden lecke letöltődik a
// háttérben (a service worker eltárolja), egyszerre csak néhány; offline nem indul el (V13.167: pontosított leírás)
let _prefetched = false;
function prefetchCourse() {
  if (_prefetched || typeof fetch !== 'function' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  _prefetched = true;
  const queue = COURSE_INDEX.map(m => courseKey(m.id));
  const next = () => { const k = queue.shift(); if (k !== undefined) loadCourseLesson(k).catch(() => {}).finally(next); };
  const start = () => { for (let i = 0; i < 3; i++) next(); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(start, { timeout: 4000 }); else setTimeout(start, 1500);
}

export { courseId, courseKey, courseKeys, courseLabel, courseMeta, loadCourseLesson, loadedCourseLesson, prefetchCourse };
