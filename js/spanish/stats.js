// LexiLearn – spanish/stats.js
// A Statisztika „Nyelvtan és ragozás” kártyája spanyolul (a kártyát a stats/grammar-stats.js tartja, a japáné ott van): a begyakorolt
// szerkezetek és alakok, a pontosság feladattípusonként és igeidőnként, a leggyengébb három, és belőlük „Gyakorlás ezekkel” kör.
import { appData } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { TENSES, conjugate, personName } from './conjugate.js';
import { spanishCourse } from './lessons.js';
import { courseNoteHtml, practiceEsForms, practiceEsPoints } from './modules.js';
import { itemStat, masteryOf, totalOf } from './progress.js';
import { TASK_KINDS, conjItem } from './tasks.js';

const WEAKEST = 3;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
let _weak = { points: [], forms: [] };

// A tananyag elemei a haladásukkal; amit ez a verzió nem ismer (egy frissebb eszköz haladása), az kimarad
function summary(area, find) {
  const items = Object.keys(appData.spanish.globalStats[area]?.items || {}).map(id => ({ id, x: find(id), s: itemStat(area, id) })).filter(e => e.x && e.s);
  const rate = e => e.s.w / (e.s.c + e.s.w);
  return {
    mastered: items.filter(e => masteryOf(e.s) === 'mastered').length,
    weakest: items.filter(e => e.s.w > 0 && masteryOf(e.s) !== 'mastered').sort((a, b) => rate(b) - rate(a) || b.s.w - a.s.w || (a.id < b.id ? -1 : 1)).slice(0, WEAKEST)
  };
}
const rowsOf = (area, kinds) => kinds.map(([key, name]) => ({ name, ...totalOf(area, key) })).filter(r => r.c + r.w);
const answersIn = rows => rows.reduce((n, r) => n + r.c + r.w, 0);

const perfRow = (name, sub, ratio) => `
    <div class="perf-row">
      <span class="perf-name">${escHtml(name)}<small>${sub}</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${ratio})"></span></span>
      <span class="perf-pct">${Math.round(ratio * 100)}%</span>
    </div>`;
const kindRows = rows => rows.map(r => perfRow(r.name, `${r.c + r.w} válasz`, r.c / (r.c + r.w))).join('');
const weakHtml = (title, list, label, button) => (list.length ? `
    <h3 class="detail-title gst-sub">${title}</h3>
    <ol class="hw-list">${list.map(e => `
      <li class="hw-row">
        <span class="hw-main">${label(e.x)}</span>
        <span class="hw-side"><b>${e.s.w}</b> hiba · ${pct(e.s.c, e.s.c + e.s.w)}%</span>
      </li>`).join('')}
    </ol>
    <button type="button" class="hw-practice" onclick="${button.fn}()">Gyakorlás ezekkel · ${list.length} ${button.unit}</button>` : '');

function grammarCol(points) {
  const { mastered, weakest } = summary('grammar', id => points.find(p => p.id === id));
  const rows = rowsOf('tasks', Object.entries(TASK_KINDS)), answers = answersIn(rows);
  _weak.points = weakest.map(e => e.id);
  if (!answers) return '<p class="lt-note">Még nincs válasz. A Modulok Nyelvtan és mondatok részéből indíthatsz kört.</p>';
  return `<p class="gst-line">Pontosság: <b>${pct(rows.reduce((n, r) => n + r.c, 0), answers)}%</b> · ${answers} válasz</p>
    ${perfRow('Szerkezetek', `${mastered} / ${points.length} begyakorolt`, mastered / points.length)}${kindRows(rows)}
    ${weakHtml('Leggyengébb szerkezetek', weakest, p => `<b>${escHtml(p.title)}</b><span lang="es">${escHtml(p.pattern)}</span>`, { fn: 'practiceWeakEsPoints', unit: 'szerkezet' })}`;
}
function conjCol(verbs) {
  const { mastered, weakest } = summary('conj', id => conjItem(id, verbs));
  const rows = rowsOf('conj', Object.entries(TENSES).map(([key, t]) => [key, t.name]));
  _weak.forms = weakest.map(e => e.id);
  if (!rows.length) return '<p class="lt-note">Még nincs válasz. A Modulok Igeragozás kártyájáról indíthatsz kört.</p>';
  return `<p class="gst-line"><b>${mastered}</b> alak begyakorolt (3 egymás után helyes)</p>${kindRows(rows)}
    ${weakHtml('Leggyengébb alakok', weakest, x => `<b lang="es">${escHtml(x.verb.inf)} → ${escHtml(conjugate(x.verb, x.tense, x.person).form)}</b><span>${escHtml(TENSES[x.tense].name)}, <span lang="es">${escHtml(personName(x.tense, x.person))}</span></span>`, { fn: 'practiceWeakEsForms', unit: 'alak' })}`;
}

// { note, html }: a kártya alcíme és tartalma; note nélkül üzenet (nincs még válasz, vagy a nyelvtan még nem töltődött le)
function spanishGrammarStats() {
  _weak = { points: [], forms: [] };
  const course = spanishCourse();
  if (!course) return { html: courseNoteHtml() };
  if (!answersIn(rowsOf('tasks', Object.entries(TASK_KINDS))) && !answersIn(rowsOf('conj', Object.entries(TENSES)))) return { empty: 'Még nincs nyelvtani vagy ragozási válasz. A Modulok menüben indíthatsz kört.' };
  return {
    note: 'A gyakorlás eredményei; begyakorolt: 3 egymás utáni helyes válasz.',
    html: `
    <div class="gst-grid es-stats">
      <section class="gst-col" aria-labelledby="gst-grammar"><h3 class="gst-title" id="gst-grammar">Nyelvtan</h3>${grammarCol(course.points)}</section>
      <section class="gst-col" aria-labelledby="gst-conj"><h3 class="gst-title" id="gst-conj">Igeragozás</h3>${conjCol(course.verbs)}</section>
    </div>`
  };
}

const practiceWeakEsPoints = () => practiceEsPoints(_weak.points);
const practiceWeakEsForms = () => practiceEsForms(_weak.forms);

export { practiceWeakEsForms, practiceWeakEsPoints, spanishGrammarStats };
