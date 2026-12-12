// LexiLearn – path/session.js (V13.163, V13.172)
// A tanulási út tára és a lépés munkamenete. A tár a japán globalStats.path-ban (a statisztikával szinkronizál):
//   { level: null | 'zero' | 'kana', steps: { lépés-azonosító: { best (0–1), done, t (az utolsó kör napja) } } }
// A lecke-lépések állapota nem ide kerül: az a lecke köreinek eredményéből jön (globalStats.courseRounds).
// A munkamenet: a lépésről indított kör (path/view.js startPathStep). Egy indításból egy kör számít (a „Hibásak újra”
// és a további körök nem); amíg a kör képernyőjén vagy, a munkamenet él, és a kör vége a lépés eredményét mutatja, a
// Vissza az útra visz, az Új kör ugyanazt a lépést indítja újra. Más képernyőre lépve a munkamenet véget ér (showScreen
// szól: pathOnScreen). A modulok a kör végén a pathRoundEnd-et hívják.
// V13.172: a félbehagyott kör (core/round-runs.js) a mentésben őrzi a lépést és azt, hogy a munkamenet köre beszámított-e
// már (used); a folytatás előtt a munkamenet visszaáll (resumePathSession), új munkamenet nem indul, így a kör vége
// egyszer számít a lépéshez, a Hibásak újra köre nem.
import { todayKey } from '../core/dates.js';
import { registerRoundPath } from '../core/round-runs.js';
import { appData } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { PATH_PASS, PATH_QUIZ_SCREEN, pathLessonStep, pathRecordInto, pathStepById, pathView } from './engine.js';

let _session = null; // { stepId, module, used }
let _last = null; // az utoljára indított lépés (az Új kör ezt indítja újra)

function pathStore() {
  const gs = appData.japanese.globalStats;
  if (!gs.path || typeof gs.path !== 'object') gs.path = { level: null, steps: {} };
  if (!gs.path.steps || typeof gs.path.steps !== 'object') gs.path.steps = {};
  return gs.path;
}
const pathCourseRounds = () => appData.japanese.globalStats?.courseRounds || {};
const currentPathView = () => pathView(appData.japanese.globalStats?.path, pathCourseRounds());

function beginPathSession(step) {
  _session = { stepId: step.id, module: step.module, used: false };
  _last = step.id;
}
function endPathSession() { _session = null; }
// V13.172: a félbehagyott kör folytatása: a lépés munkamenete a mentésből (ha a lépés még megvan, és ehhez a modulhoz
// tartozik); a lecke-lépésnél a lépést a kör végén a lecke és a kör fajtája adja
function resumePathSession(path, module) {
  const step = path && typeof path.stepId === 'string' ? pathStepById(path.stepId) : null;
  if (!step || step.module !== module) return false;
  _session = { stepId: step.id, module, used: path.used === true };
  _last = step.id;
  return true;
}
const pathSession = () => _session;
const pathLastStepId = () => _last;
// fut-e lépés-munkamenet ennél a modulnál
const pathActive = module => !!_session && _session.module === module;
// a képernyőváltás: a modul kör-képernyőjén kívül a munkamenet véget ér
function pathOnScreen(key) {
  if (_session && key !== PATH_QUIZ_SCREEN[_session.module]) _session = null;
}

// a félbehagyott kör mentésébe: a lépés és a beszámítás (csak ha a kör ennek a modulnak a munkamenetében fut)
const pathSnapshot = module => (pathActive(module) ? { stepId: _session.stepId, used: !!_session.used } : null);
registerRoundPath({
  snapshot: pathSnapshot,
  restore: resumePathSession,
  end: endPathSession,
  label: (path, module) => { const step = pathStepById(path.stepId); return step && step.module === module ? step.title : null; }
});

const pct100 = p => Math.round(p * 100);

// A kör vége: ha a kör a lépésről indult (és ez az első köre), a lépés eredménye (a lecke-lépésnél a lecke köre már a
// statisztikában van; wasDone: kész volt-e előtte). Vissza: { active, html } (active: a kör a lépés munkamenetében fut)
function pathRoundEnd(module, correct, total, { retry = false, lesson = null, round = null, wasDone = null } = {}) {
  if (!pathActive(module)) return { active: false, html: '' };
  if (_session.used || retry || !total) return { active: true, html: '' };
  _session.used = true;
  const pct = correct / total;
  let step;
  let before;
  if (module === 'lesson') {
    step = pathLessonStep(lesson, round);
    before = !!wasDone;
  } else {
    step = pathStepById(_session.stepId);
    if (step) { before = pathRecordInto(pathStore(), step.id, pct, todayKey()).wasDone; saveStats(); }
  }
  if (!step) return { active: true, html: '' };
  return { active: true, html: pathEndHtml(step, pct, before, currentPathView()) };
}

// A lépés eredménye a kör összesítőjén (a NihonCore szövegeivel)
function pathEndHtml(step, pct, wasDone, view) {
  const passed = pct >= PATH_PASS;
  const p = pct100(pct);
  const next = view.next && view.next.step.id !== step.id ? view.next.step : null;
  // a lépés címe külön sorban (a címekben már lehet kettőspont), alatta az állapot a NihonCore szövegével
  const sub = passed ? `${wasDone ? 'Újra megvan' : 'Lépés kész'}, ${p}%-os kör. ${next ? 'Mehet a következő lépés.' : 'Az út minden lépése megvan.'}`
    : `Most ${p}%. A lépéshez ${pct100(PATH_PASS)}% kell, egy újabb körrel meglesz.`;
  return `
      <section class="path-end${passed ? ' is-ok' : ''}" aria-label="Tanulási út">
        <span class="path-glyph" lang="ja" aria-hidden="true">${escHtml(step.glyph)}</span>
        <div class="path-end-text">
          <p class="path-end-kicker">Tanulási út · ${view.doneCount} / ${view.total} lépés kész</p>
          <p class="path-end-title">${escHtml(step.title)}</p>
          <p class="path-end-sub">${escHtml(sub)}</p>
        </div>
        ${passed && next ? `<button type="button" class="path-end-go" onclick="startPathStep('${escHtml(next.id)}')"><span>Következő lépés</span> <small>${escHtml(next.title)}</small></button>` : ''}
      </section>`;
}

export {
  beginPathSession, currentPathView, endPathSession, pathActive, pathCourseRounds, pathEndHtml, pathLastStepId, pathOnScreen, pathRoundEnd, pathSession, pathSnapshot,
  pathStore, resumePathSession
};
