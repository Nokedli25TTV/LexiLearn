// LexiLearn – path/view.js (V13.163, V13.172)
// A tanulási út felülete (a NihonCore kezdőlapjának útja, a LexiLearn zöldjével):
//   · a Kezdőlap kártyája (japán módban, az Aktuális lecke alatt): első alkalommal a „Honnan indulsz?” kérdés (nulláról
//     vagy a kanát már olvasva), utána a következő lépés egy koppintással indul, alatta a haladás és az út képernyője;
//     ha az út kész, a szabad gyakorlás;
//   · az út képernyője (#screen-path, a Kezdőlap alatt): a következő lépés, a haladás, a fejezetek (alapból nyitva az
//     a fejezet, ahol tartasz, és az utána következő kettő; a többi egy sor, koppintásra nyílik), fejezetenként a lépések
//     állapottal (kész a legjobb eredménnyel, következő, átugorva, nem kötelező, a 60%-os feltétel), alul a kezdőpont;
//   · a lépés indítása (startPathStep): a lecke-lépésnél az olvasó (a magyarázat, a végén az ellenőrző kör) vagy a
//     lecke köre (olvasás, hallás utáni kör); a többinél a modul köre a lépés beállításaival, a saját beállításaid
//     átírása nélkül. A kör végén a lépés eredménye (path/session.js). V13.164: a dolgozat-lépés a dolgozat lobbiját
//     nyitja (exam/practice.js); az eredménye akárhonnan indult, a lépéshez számít.
//   · V13.172: az útról indított félbehagyott körök az út képernyőjének tetején (Félbehagyott kör · Tanulási út · a
//     lépés címe, Folytatom / Elvetem; core/round-runs.js). A folytatás a lépés munkamenetében fut tovább.
//   · V13.173: a lecke ellenőrző lépésének sorában a lecke állapota is (Elsajátítva, illetve Tananyag megvan); ha a
//     tananyag megvan, de az ellenőrzés még nem, a lépés az olvasó Ellenőrizd magad lapján nyílik. A lépés kész-szabálya
//     nem változik (az ellenőrző kör 60%-tól).
import { pausedRounds, roundResumeHtml } from '../core/round-runs.js';
import { currentMode } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { courseKey, loadCourseLesson } from '../features/course.js';
import { runCourseRound } from '../features/course-quiz.js';
import { openGrammar } from '../features/grammar.js';
import { lessonStatus } from '../features/lesson-status.js';
import { loadPatterns, startPatternsRound } from '../patterns/practice.js';
import { loadSentences, startSentenceRound } from '../sentence/practice.js';
import { startConjRound } from '../conj/practice.js';
import { startDatetimeRound } from '../datetime/practice.js';
import { startCounterRound } from '../counter/practice.js';
import { startMasuRound } from '../masu/practice.js';
import { loadProSentences, startListeningRound } from '../listening/practice.js';
import { loadProduction, startProductionRound } from '../production/practice.js';
import { startKanaRound } from '../kana/quiz.js';
import { openExam } from '../exam/practice.js';
import { kanaIn } from '../kana/data.js';
import { MASU_CATEGORIES, MASU_VERB_ORDER } from '../masu/data.js';
import { masuDefaultFilters } from '../masu/engine.js';
import { setMode, showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { PATH_LEVELS, PATH_PASS, pathOpenUnits, pathStepById } from './engine.js';
import { beginPathSession, currentPathView, endPathSession, pathLastStepId, pathStore } from './session.js';

const CHEV = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const CHEV_DOWN = '<svg class="path-unit-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const ROUND_NAME = { check: 'Lecke', read: 'Lecke · Olvasás', listen: 'Lecke · Hallás utáni kör' };
const MODULE_NAME = {
  kana: 'Kana', patterns: 'Nyelvtani minták', sentence: 'Mondat-Mester', conj: 'Ragozás', datetime: 'Dátum és idő', masu: 'Alap igék',
  counter: 'Számlálók', listening: 'Hallás & Kiejtés', production: 'Szabad fordítás', exam: 'Dolgozat'
};
const moduleName = step => (step.module === 'lesson' ? ROUND_NAME[step.round] : MODULE_NAME[step.module]) || '';
const pct = v => `${Math.round(v * 100)}%`;
const isJa = () => currentMode === 'japanese';

/* ── Kezdőpont ─────────────────────────────────────────────── */

function setPathLevel(level) {
  if (!PATH_LEVELS[level]) return;
  pathStore().level = level;
  saveStats();
  _unitsOpen = null; // a nyitott fejezetek a kezdőponthoz igazodnak
  renderPathAll();
}

function onboardHtml() {
  const opt = (level, glyph, title, sub) => `
      <button type="button" class="path-onboard-opt" onclick="setPathLevel('${level}')">
        <span class="path-glyph" lang="ja" aria-hidden="true">${glyph}</span>
        <span class="path-onboard-text"><b>${title}</b> <span>${sub}</span></span>
        ${CHEV}
      </button>`;
  return `
    <section class="path-home path-onboard" aria-labelledby="path-onboard-title">
      <p class="path-card-kicker">Tanulási út</p>
      <h2 class="path-onboard-title" id="path-onboard-title">Honnan indulsz?</h2>
      <p class="path-onboard-sub">Ehhez igazítjuk az első lépéseket. Később bármikor átállíthatod.</p>
      ${opt('zero', 'あ', 'Nulláról kezdem', 'Még nem olvasom a hiraganát és a katakanát.')}
      ${opt('kana', '文', 'A kanát már olvasom', 'Jöhet a nyelvtan: mondatok, igék, partikulák.')}
    </section>`;
}

// A következő lépés kártyája (a Kezdőlapon az út képernyőjére vivő sorral)
function continueHtml(v, { home = false } = {}) {
  if (!v.level) return onboardHtml();
  const progress = `<span class="lesson-progress" style="--p:${v.total ? v.doneCount / v.total : 0}" role="progressbar" aria-label="A tanulási út haladása" aria-valuemin="0" aria-valuemax="${v.total}" aria-valuenow="${v.doneCount}"><i></i></span>`;
  const mapRow = home ? `
      <button type="button" class="path-card-map" onclick="openPathScreen()">
        ${progress}
        <span class="path-card-map-text">${v.doneCount} / ${v.total} lépés kész <b>Az út</b></span>
        ${CHEV}
      </button>` : '';
  if (!v.next) {
    return `
    <section class="path-home is-finished" aria-label="Tanulási út">
      <button type="button" class="path-card" onclick="openPracticeModules()">
        <span class="path-glyph is-lg" lang="ja" aria-hidden="true">祝</span>
        <span class="path-card-kicker">Tanulási út</span>
        <span class="path-card-title">Végigértél az úton</span>
        <span class="path-card-desc">Innen a szabad gyakorlás és a statisztika vakfoltjai visznek tovább.</span>
        ${CHEV}
      </button>${mapRow}
    </section>`;
  }
  const s = v.next.step;
  const started = v.doneCount > 0 || v.next.best !== null;
  return `
    <section class="path-home" aria-label="Tanulási út">
      <button type="button" class="path-card" onclick="startPathStep('${escHtml(s.id)}')">
        <span class="path-glyph is-lg" lang="ja" aria-hidden="true">${escHtml(s.glyph)}</span>
        <span class="path-card-kicker">${home ? 'Tanulási út' : started ? 'Következő lépés' : 'Első lépés'}</span>
        <span class="path-card-title">${escHtml(s.title)}</span>
        <span class="path-card-desc">${escHtml(s.desc)}</span>
        <span class="path-card-meta">${escHtml(moduleName(s))} · ${v.nextNo}. lépés${v.next.best !== null ? ` · legjobb köröd ${pct(v.next.best)}` : ''}</span>
        ${CHEV}
      </button>${mapRow}
    </section>`;
}

/* ── A Kezdőlap kártyája ───────────────────────────────────── */

function renderPathHome() {
  const host = document.getElementById('home-path');
  if (!host) return;
  host.hidden = !isJa();
  host.innerHTML = isJa() ? continueHtml(currentPathView(), { home: true }) : '';
}

/* ── Az út képernyője ──────────────────────────────────────── */

// V13.172: az útról indított, folytatható körök (a lépés még megvan, és ugyanahhoz a modulhoz tartozik)
function pathResumesHtml() {
  return pausedRounds().filter(run => {
    const step = run.path && pathStepById(run.path.stepId);
    return step && step.module === run.key;
  }).map(run => roundResumeHtml(run.key, { idSuffix: '-path' })).join('');
}

let _unitsOpen = null; // a kézzel nyitott / csukott fejezetek (Set); null: az alapállás

function stepRowHtml(r, v) {
  const s = r.step;
  const isNext = !!v.next && v.next.step.id === s.id;
  const state = r.done ? 'is-done' : isNext ? 'is-next' : r.skipped ? 'is-skipped' : r.optional ? 'is-optional' : '';
  const meta = [moduleName(s)];
  if (r.done) meta.push(r.best !== null ? `Kész · legjobb köröd ${pct(r.best)}` : 'Kész');
  else if (isNext) meta.push('Következő lépés');
  else if (r.skipped) meta.push('Átugorva: már olvasod a kanát');
  else if (r.optional) meta.push('Nem kötelező');
  // V13.173: a lecke állapota az ellenőrző lépésnél
  const st = s.module === 'lesson' && s.round === 'check' ? lessonStatus(s.lesson) : null;
  if (st?.mastered) meta.push('Elsajátítva');
  else if (st && !r.done && st.content.done) meta.push('Tananyag megvan');
  if (!r.done && r.best !== null) meta.push(`legjobb köröd ${pct(r.best)}`);
  else if (!r.done && !r.skipped && !r.optional) meta.push(`${Math.round(PATH_PASS * 100)}% kell`);
  return `
        <li class="path-step${state ? ` ${state}` : ''}">
          <button type="button" class="path-step-btn" onclick="startPathStep('${escHtml(s.id)}')"${isNext ? ' aria-current="step"' : ''}>
            <span class="path-glyph" lang="ja" aria-hidden="true">${escHtml(s.glyph)}${r.done ? `<i class="path-glyph-check">${CHECK}</i>` : ''}</span>
            <span class="path-step-title">${escHtml(s.title)}</span>
            <span class="path-step-desc">${escHtml(s.desc)}</span>
            <span class="path-step-meta">${escHtml(meta.join(' · '))}</span>
          </button>
        </li>`;
}

function unitHtml(u, v, open) {
  const id = u.unit.id;
  const done = u.total > 0 && u.done === u.total;
  return `
    <section class="path-unit${open ? ' is-open' : ''}${done ? ' is-done' : ''}${u.hasNext ? ' is-current' : ''}" data-unit="${escHtml(id)}">
      <button type="button" class="path-unit-head" aria-expanded="${open}" aria-controls="pu-${escHtml(id)}" onclick="togglePathUnit('${escHtml(id)}')">
        <span class="path-unit-kicker">${escHtml(u.unit.kicker)}</span>
        <span class="path-unit-title">${escHtml(u.unit.title)}</span>
        <span class="path-unit-sub">${escHtml(u.unit.sub)}</span>
        <span class="path-unit-count${done ? ' is-done' : ''}">${done ? CHECK : ''}${u.done} / ${u.total}</span>
        ${CHEV_DOWN}
      </button>
      <ol class="path-steps" id="pu-${escHtml(id)}"${open ? '' : ' hidden'}>${open ? u.rows.map(r => stepRowHtml(r, v)).join('') : ''}
      </ol>
    </section>`;
}

function renderPathScreen() {
  const body = document.getElementById('path-body');
  if (!body) return;
  const v = currentPathView();
  const sub = document.getElementById('path-sub');
  if (sub) sub.textContent = v.level ? `${v.doneCount} / ${v.total} lépés kész` : 'A Dekiru leckéi sorrendjében, JLPT N5–N4';
  if (!v.level) { body.innerHTML = pathResumesHtml() + continueHtml(v); return; }
  const open = _unitsOpen || pathOpenUnits(v);
  const allOpen = v.units.every(u => open.has(u.unit.id));
  const other = v.level === 'zero' ? 'kana' : 'zero';
  body.innerHTML = `
    <div class="path-progress" aria-hidden="true"><span class="lesson-progress" style="--p:${v.total ? v.doneCount / v.total : 0}"><i></i></span></div>
    ${pathResumesHtml()}
    ${continueHtml(v)}
    <div class="path-units">${v.units.map(u => unitHtml(u, v, open.has(u.unit.id))).join('')}
    </div>
    <div class="path-foot">
      <button type="button" class="btn-quiet" onclick="togglePathUnitsAll()">${allOpen ? 'Vissza a rövid nézethez' : 'Minden fejezet kinyitása'}</button>
      <p class="path-level">Kezdőpont: <b>${escHtml(PATH_LEVELS[v.level])}</b>
        <button type="button" class="link-btn" onclick="setPathLevel('${other}')">${other === 'kana' ? 'A kanát már olvasom' : 'Nulláról kezdem'}</button></p>
    </div>`;
}

function togglePathUnit(id) {
  const v = currentPathView();
  const open = new Set(_unitsOpen || pathOpenUnits(v));
  if (open.has(id)) open.delete(id); else open.add(id);
  _unitsOpen = open;
  renderPathScreen();
  document.querySelector(`.path-unit[data-unit="${CSS.escape(id)}"] .path-unit-head`)?.focus({ preventScroll: true });
}
function togglePathUnitsAll() {
  const v = currentPathView();
  const open = _unitsOpen || pathOpenUnits(v);
  _unitsOpen = v.units.every(u => open.has(u.unit.id)) ? null : new Set(v.units.map(u => u.unit.id));
  renderPathScreen();
}

function openPathScreen() {
  if (!isJa()) setMode('japanese');
  showScreen('path');
}
function renderPathAll() {
  renderPathHome();
  if (document.body?.dataset.screen === 'path') renderPathScreen();
}

/* ── A lépés indítása ──────────────────────────────────────── */

const loadFail = () => showToast('Nem sikerült betölteni. Próbáld újra.');

// A modul köre a lépés beállításaival (a felhasználó mentett beállításai érintetlenek)
const LAUNCH = {
  lesson(step) {
    const key = courseKey(step.lesson);
    if (key === null) return false;
    if (step.round === 'check') {
      // V13.173: ha a tananyag megvan, de az ellenőrzés még nem, egyből az Ellenőrizd magad lapra
      const st = lessonStatus(key);
      return openGrammar(key, st && st.content.done && !st.check.done ? 'rounds' : undefined);
    }
    return loadCourseLesson(key).then(lesson => runCourseRound(lesson, step.round, 'path'), () => { loadFail(); return false; });
  },
  kana(step) {
    if (currentMode !== 'kana') setMode('kana');
    beginPathSession(step); // a módváltás a képernyőt is válthatja: a munkamenet utána kezdődik
    return startKanaRound({ sel: kanaIn(step.preset.script, 'basic').map(k => k.char), dirs: ['read'], input: 'choice' });
  },
  patterns(step) {
    const p = step.preset;
    return loadPatterns().then(() => startPatternsRound({ mode: p.mode, srs: false, adaptive: false, ...(p.patterns ? { only: p.patterns } : {}) }), () => { loadFail(); return false; });
  },
  sentence(step) {
    const p = step.preset;
    return loadSentences().then(() => startSentenceRound({ level: p.level, mode: p.mode, step: p, ...(p.ids ? { count: 10 } : {}) }), () => { loadFail(); return false; });
  },
  conj: step => startConjRound({ scope: 'core', themes: step.preset.themes, input: step.preset.input, forms: step.preset.forms }),
  datetime: step => startDatetimeRound({ cats: step.preset.cats, input: step.preset.input }),
  counter: step => startCounterRound({ counters: step.preset.counters }),
  masu(step) {
    const cat = MASU_CATEGORIES.find(c => c.id === step.preset.category);
    if (!cat) return false;
    const def = masuDefaultFilters(); // az idő, a polaritás és a kérdő alak az alapállásban (a NihonCore lépése is így)
    return startMasuRound({ mode: 'matrix', verbs: Object.fromEntries(MASU_VERB_ORDER.map(v => [v, cat.verbs.includes(v)])), tense: def.tense, polarity: def.polarity, question: def.question });
  },
  listening(step) {
    const mode = step.preset.mode;
    const go = () => startListeningRound({ mode });
    return mode === 'pro' ? loadProSentences().then(go, () => { loadFail(); return false; }) : go();
  },
  production: () => loadProduction().then(() => startProductionRound(), () => { loadFail(); return false; }),
  // V13.164: a dolgozat a lobbijában indul (a beállításaival); az eredménye akárhonnan nyílt, a lépéshez számít
  exam: step => openExam(step.exam, 'path')
};

// A lépés indítása (a térképről, a Kezdőlapról, a kör végéről). A munkamenet a kör előtt kezdődik, így a kör vége a
// lépés eredményét mutatja; ha a kör nem indul el, véget ér
function startPathStep(id) {
  const step = pathStepById(id);
  const launch = step && LAUNCH[step.module];
  if (!launch) return false;
  if (step.module !== 'kana') {
    if (!isJa()) setMode('japanese'); // a kana kör végéről: vissza a japán módba
    if (step.module !== 'exam') beginPathSession(step);
  }
  const res = launch(step);
  const settle = ok => { if (!ok) endPathSession(); return !!ok; };
  return res && typeof res.then === 'function' ? res.then(settle) : settle(res);
}
// Új kör a kör végén: ugyanaz a lépés
function pathStepAgain() {
  const id = pathLastStepId();
  return id ? startPathStep(id) : false;
}

// V13.172: Elvetem vagy a nem folytatható kör után az út képernyője újrarajzolódik
if (typeof document !== 'undefined') {
  document.addEventListener('lexi:rounds', () => { if (document.body?.dataset.screen === 'path') renderPathScreen(); });
}

export { openPathScreen, pathStepAgain, renderPathAll, renderPathHome, renderPathScreen, setPathLevel, startPathStep, togglePathUnit, togglePathUnitsAll };
