// LexiLearn – path/engine.js (V13.163)
// A tanulási út számításai (tiszta: nincs DOM, nincs mentés; a nevek path… előtaggal, mert a tesztkörnyezet minden
// modul exportját egy helyre gyűjti). A NihonCore NihonCorePath-jének logikája:
//   · a lépés kész, ha egy innen indított teljes kör legalább 60%-os (PATH_PASS); a legjobb eredmény is megmarad;
//   · a lecke-lépés (magyarázat, hallás utáni kör, olvasás) a lecke körének eredményéből jön (courseRounds), bárhonnan
//     indult a kör: ugyanaz a 60%, amit a lecke összesítője is mutat;
//   · a „zero” szintű lépés (írás és kiejtés, hiragana, katakana) annál, aki a kanát már olvassa, átugorva, amíg
//     nincs kész;
//   · a nem kötelező lépés (dolgozat) nem állítja meg az utat, és nem számít bele a haladásba;
//   · a következő lépés az első kötelező, nem átugrott és még nem kész lépés.
// V13.164: a dolgozatok (exam) lépései is megjelennek, a próbavizsgáké (n5, n4) a V13.165-től (PATH_HIDDEN_STEPS).
import { PATH_STEPS, PATH_UNITS } from './data.js';

export const PATH_PASS = 0.6;
export const PATH_LEVELS = { zero: 'Nulláról kezdem', kana: 'A kanát már olvasom' };
export const PATH_READY_MODULES = new Set(['lesson', 'kana', 'patterns', 'sentence', 'conj', 'datetime', 'masu', 'counter', 'listening', 'production', 'exam']);
export const PATH_HIDDEN_STEPS = new Set(['n5', 'n4']);
// a modul körének képernyője (a lépés köre ott fut; ezen kívül a lépés munkamenete véget ér)
export const PATH_QUIZ_SCREEN = {
  lesson: 'coursequiz', kana: 'kanaquiz', patterns: 'patternsquiz', sentence: 'sentencequiz', conj: 'conjquiz', datetime: 'datetimequiz',
  masu: 'masuquiz', counter: 'counterquiz', listening: 'listeningquiz', production: 'productionquiz',
  exam: 'examquiz' // V13.164: a dolgozat a lobbijából indul, és nem a lépés munkamenetében fut (az eredménye akárhonnan számít)
};

const BY_ID = new Map(PATH_STEPS.map(s => [s.id, s]));
export const pathStepById = id => BY_ID.get(id) || null;
export const pathStepsReady = (ready = PATH_READY_MODULES) => PATH_STEPS.filter(s => ready.has(s.module) && !PATH_HIDDEN_STEPS.has(s.id));
// a lecke egy körének lépése (lecke-azonosító és körfajta szerint)
export const pathLessonStep = (lessonId, round) => PATH_STEPS.find(s => s.module === 'lesson' && s.lesson === lessonId && s.round === round) || null;

// A lépés állapota: { done, best } (best: 0–1, vagy null, ha még nem volt köre)
export function pathStepState(step, store, courseRounds) {
  if (step.module === 'lesson') {
    const r = courseRounds?.[step.lesson]?.[step.round];
    return { done: !!r?.passed, best: typeof r?.best === 'number' ? r.best / 100 : null };
  }
  const r = store?.steps?.[step.id];
  return { done: !!r?.done, best: typeof r?.best === 'number' ? r.best : null };
}

// Az út állapota: a lépések sorai, a következő lépés és a sorszáma, a haladás, a fejezetek (csak a megjeleníthető
// lépésekkel; az üres fejezet elmarad)
export function pathView(store, courseRounds, ready = PATH_READY_MODULES) {
  const level = store?.level === 'zero' || store?.level === 'kana' ? store.level : null;
  const rows = pathStepsReady(ready).map((step, index) => {
    const st = pathStepState(step, store, courseRounds);
    return { step, index, done: st.done, best: st.best, skipped: step.level === 'zero' && level === 'kana' && !st.done, optional: !!step.optional };
  });
  const counted = rows.filter(r => !r.skipped && !r.optional);
  const next = counted.find(r => !r.done) || null;
  const byStep = new Map(rows.map(r => [r.step.id, r]));
  const units = PATH_UNITS.map(unit => {
    const list = unit.steps.map(id => byStep.get(id)).filter(Boolean);
    const req = list.filter(r => !r.skipped && !r.optional);
    return { unit, rows: list, total: req.length, done: req.filter(r => r.done).length, hasNext: !!next && list.includes(next) };
  }).filter(u => u.rows.length);
  return {
    level, rows, next, units,
    nextNo: next ? counted.indexOf(next) + 1 : 0,
    total: counted.length,
    doneCount: counted.filter(r => r.done).length
  };
}

// Alapból nyitott fejezetek: ahol tartasz, és az utána következő kettő (a NihonCore térképe szerint); ha kész az út,
// az utolsó
export function pathOpenUnits(view, ahead = 2) {
  const at = view.units.findIndex(u => u.hasNext);
  if (at < 0) return new Set(view.units.length ? [view.units[view.units.length - 1].unit.id] : []);
  return new Set(view.units.slice(at, at + 1 + ahead).map(u => u.unit.id));
}

// Egy befejezett kör a lépés tárában: a legjobb eredmény marad, a kész lépés kész marad
export function pathRecordInto(store, stepId, pct, day) {
  store.steps = store.steps || {};
  const prev = store.steps[stepId] || {};
  const wasDone = !!prev.done;
  const best = Math.max(typeof prev.best === 'number' ? prev.best : 0, pct);
  store.steps[stepId] = { best, done: wasDone || pct >= PATH_PASS, t: day };
  return { wasDone, done: store.steps[stepId].done, passed: pct >= PATH_PASS, best };
}
