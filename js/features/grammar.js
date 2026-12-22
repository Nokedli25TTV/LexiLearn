// LexiLearn – features/grammar.js (V13.35, lapozó olvasó: V13.62, N3 témakörök: V13.134, leckék: V13.148)
// Nyelvtan japán módban. Két gyűjtemény egy olvasóban: az N3 témakörei (grammar_n3.js, GRAMMAR_N3, kulcs:
// 'n3-' + a témakör azonosítója) és a leckék (V13.148: a NihonCore tananyaga, course.js; kulcs: a Dekiru
// leckéinél a szám, az előkészítő és a kiegészítő leckéknél 'l0', 'k1' … 'k8').
// A Gyakorlás fülön, ha egy Dekiru-lecke van kiválasztva, egy sor nyitja a leckét; a Nyelvtan képernyő
// (grammar-screen.js) mindkét gyűjteményt listázza. Az olvasó teljes képernyős, lapokra bontott: fent töltődő
// csík a lapszámmal és a Tartalom gomb (a lapok listája, ugrás, előző / következő egység), középen egy lap,
// alul Vissza és Következő a hüvelykujj alatt. Az N3-nál egy lap egy szerkezet (minta, név, magyarázat,
// példák felolvasással, buktató); a leckénél a lapokat a course-reader.js adja (áttekintés, párbeszéd,
// szabály, példák, gyors kérdés …), a lecke a megnyitáskor töltődik be, és a legutóbbi lapján folytatódik.
// V13.134: a Befejezés elolvasottnak jelöli az egységet (japán globalStats.grammarRead: kulcs → nap).
// V13.173: ez csak az N3 témakörökre áll. A leckénél a tananyag teljesítését a lapkövetés igazolja (lesson-status.js):
// minden tartalmi lap legalább egyszer, és minden gyors kérdésre válasz; a Befejezés és a kör indítása már nem jelöl.
// A régi grammarRead dátumok megmaradnak (a gyakorlás „elolvasottak” köre használja), de nem számítanak teljesítésnek.
import { slotKey } from '../core/profile.js';
import { GRAMMAR_N3 } from '../core/data.js';
import { todayKey } from '../core/dates.js';
import { currentMode, state } from '../core/state.js';
import { saveStats } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { discardRound, resumeRound } from '../core/round-runs.js';
import { updateQuestProgress } from './quests.js';
import { speakWord } from '../practice/tts.js';
import { findPattern, patternForms } from './grammar-match.js';
import { courseId, courseKey, courseKeys, courseLabel, courseMeta, loadCourseLesson, loadedCourseLesson, prefetchCourse } from './course.js';
import { buildCourseLaps, courseQuickPick, lapBlocked, setCourseContext, stopDialogue } from './course-reader.js';
import { romajiOn, romajiToggleHtml } from './course-text.js';
import { runCourseRound, setCourseQuizResume } from './course-quiz.js';
import { moduleCardHtml } from '../ui/module-card.js';
import { showToast } from '../ui/toast.js';
import { courseContentDay, firstUnseenLap, lessonStatuses, noteLapSeen } from './lesson-status.js';

const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
const CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const LIST = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

/* ── Egységek: lecke (szám vagy 'l0', 'k1') vagy N3 témakör ('n3-…') ── */

const N3_PREFIX = 'n3-';
const isN3 = key => typeof key === 'string' && key.startsWith(N3_PREFIX);
const normKey = key => (isN3(key) ? key : courseKey(key));
const n3Index = key => GRAMMAR_N3.findIndex(t => N3_PREFIX + t.id === key);
const grammarOf = key => {
  if (isN3(key)) return GRAMMAR_N3[n3Index(key)] || null;
  return courseMeta(key);
};
const hasGrammar = key => currentMode === 'japanese' && !!grammarOf(normKey(key))?.points?.length;
// A leckék a könyv sorrendjében: előkészítő, Dekiru 1–48, kiegészítők
const grammarLessons = () => courseKeys();
const grammarN3Topics = () => GRAMMAR_N3.filter(t => t.points?.length).map(t => N3_PREFIX + t.id);
// Az onclick-be írt argumentum: a lecke száma, a többi idézőjelben (az azonosító csak betű, szám és kötőjel)
const keyArg = key => (typeof key === 'number' ? key : `'${key}'`);
// Rövid név a navigációhoz és a listához: „4. lecke”, „2. kiegészítő lecke”, „2. témakör”
const unitLabel = key => (isN3(key) ? `${n3Index(key) + 1}. témakör` : courseLabel(key));

// Furigana: 漢字[かんじ] → <ruby>; a listában csak a kandzsi, a felolvasásban csak a kana marad
const RUBY = /([㐀-鿿々〆ヶ]+)\[([ぁ-ゖー]+)\]/g;
const rubyHtml = t => escHtml(t).replace(RUBY, '<ruby>$1<rt>$2</rt></ruby>');
const plainText = t => String(t).replace(RUBY, '$1');
const kanaText = t => String(t).replace(RUBY, '$2');

// Tördelés: a magyar toldalék (-ba, -tól) nem válik el a kötőjelétől (nem törő kötőjel, U+2011);
// a magyar szövegbe ágyazott japán szó sem törik ketté; a minta darabjai egyben maradnak, csak a ／,
// a ・ és a szóköz után törhet (utánuk nulla szélességű szóköz)
const huText = t => escHtml(t)
  .replace(/(^|[\s(„぀-ヿ])-(?=\p{L})/gu, '$1‑') // a „な-melléknév” sem törik a kötőjelnél
  .replace(/[぀-ヿ㐀-鿿～]+/g, m => `<span class="gr-nb" lang="ja">${m}</span>`);
const jaPattern = t => String(t).split(/([／・ ]+)/)
  .map(part => (/^[／・ ]+$/.test(part) ? `${escHtml(part)}​` : part ? `<span class="gr-nb">${rubyHtml(part)}</span>` : ''))
  .join('');
// A példamondat a szóközök mentén törik: a tagok (お客さんが) egyben maradnak, a ruby mellett sem válnak szét
const jaSentence = t => String(t).split(/( +)/)
  .map(part => (/^ +$/.test(part) ? part : part ? `<span class="gr-nb">${rubyHtml(part)}</span>` : ''))
  .join('');

/* ── Elolvasva (a japán mód statisztikájával szinkronizál) ── */

const readMap = () => (currentMode === 'japanese' && state.globalStats?.grammarRead) || {};
const grammarReadOn = key => readMap()[String(normKey(key))] || null;
function markGrammarRead(key) {
  if (currentMode !== 'japanese' || !state.globalStats) return;
  state.globalStats.grammarRead = { ...(state.globalStats.grammarRead || {}), [String(key)]: todayKey() };
  saveStats();
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('lexi:grammar-read', { detail: { key } }));
}

// Egy egység befejezése: az N3 témakör elolvasott lesz. V13.173: a leckénél semmit nem jelöl (a tananyagot a
// lapkövetés igazolja: courseContentDone)
function completeGrammarUnit(key) {
  key = normKey(key);
  if (isN3(key)) markGrammarRead(key);
}

// V13.173: a lecke tananyaga teljesítve (a lapkövetés szerint). A nap a japán statisztikába kerül (courseContent, ezt
// csak a lapkövetés írja); a régi elolvasva dátum csak akkor íródik, ha még nincs (a meglévőt nem írja felül). now: most
// lett teljes (a napi feladat és a visszajelzés csak ekkor); különben csak pótlás (pl. a felhőből jött régebbi statisztika
// után az eszközön megmaradt teljesítés).
function courseContentDone(key, date, now) {
  if (currentMode !== 'japanese' || !state.globalStats || !courseMeta(key)) return;
  const gs = state.globalStats;
  const plain = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  if (!courseContentDay(key, gs)) {
    gs.courseContent = { ...plain(gs.courseContent), [courseId(key)]: date };
    if (!grammarReadOn(key)) gs.grammarRead = { ...plain(gs.grammarRead), [String(key)]: date };
    saveStats();
    if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('lexi:grammar-read', { detail: { key } }));
  }
  if (now) {
    updateQuestProgress('grammarDone', { lesson: key });
    showToast(`Tananyag teljesítve: ${unitLabel(key)}`);
  }
}

// V13.173: a megjelenített lap a lapkövetésbe (az Ellenőrizd magad nem tartozik a tananyaghoz; a gyors kérdés csak a
// válasz után számít)
function noteCourseLap(lap) {
  if (!lap || isN3(_unit) || lap.kind === 'rounds' || (lap.kind === 'quick' && lap.quick.pick === null)) return;
  const res = noteLapSeen(_unit, lap.id, _required);
  if (res?.done) courseContentDone(_unit, res.date, res.now);
}


// V13.141: hány szerkezete gyakorolható (a minta megvan legalább egy példájában), egységenként tárolva.
// Az előkészítő lecke (az írásról és a kiejtésről) nem gyakorolható így.
const _practicable = new Map();
function practicableInUnit(key) {
  key = normKey(key);
  if (!_practicable.has(key)) {
    const g = grammarOf(key);
    _practicable.set(key, g?.own ? 0 : (g?.points || []).filter(p => { const f = patternForms(p.pattern); return (p.ex || []).some(([ja]) => findPattern(ja, f)); }).length);
  }
  return _practicable.get(key);
}

// Összesítés a belépő sorhoz és a Nyelvtan képernyő fejlécéhez (dekiru: a leckék gyűjteménye)
// V13.173: a leckéknél a lecke állapota számít (lesson-status.js): elsajátítva, ellenőrizve, tananyag teljesítve; a régi
// elolvasva dátum (grammarRead) a leckéknél nem számít teljesítésnek. Az N3 témaköröknél marad az elolvasva.
function grammarSummary() {
  const n3 = grammarN3Topics();
  const dekiru = grammarLessons();
  const points = keys => keys.reduce((n, k) => n + grammarOf(k).points.length, 0);
  const st = lessonStatuses(dekiru).filter(Boolean);
  return {
    n3: { units: n3.length, read: n3.filter(k => grammarReadOn(k)).length, points: points(n3) },
    dekiru: {
      units: dekiru.length, points: points(dekiru),
      mastered: st.filter(x => x.mastered).length, checked: st.filter(x => x.check.done).length, content: st.filter(x => x.content.done).length
    }
  };
}

// Gyakorlás fül: a kiválasztott Dekiru-lecke anyaga (a Lecke-zárás sora fölött)
function grammarRowHtml(lesson) {
  const key = normKey(lesson);
  if (key === null || !hasGrammar(key)) return '';
  const g = grammarOf(key);
  return `
    <button class="lesson-hard-btn lesson-grammar-btn" onclick="openGrammar(${keyArg(key)})">
      <span class="lesson-hard-main">${escHtml(unitLabel(key))}: ${escHtml(g.title)}</span>
      <span class="lesson-hard-sub">Nyelvtan és párbeszéd · ${g.points.length} szerkezet</span>
      ${CHEVRON}
    </button>`;
}

// Gyakorlás fül: a Nyelvtan képernyő belépője (japán módban mindig)
function grammarEntryHtml() {
  if (currentMode !== 'japanese') return '';
  const s = grammarSummary();
  // V13.173: „N3: 1 / 17 elolvasva · Leckék: 2 / 57 elsajátítva”
  const sub = `${s.n3.units ? `N3: ${s.n3.read} / ${s.n3.units} elolvasva · ` : ''}Leckék: ${s.dekiru.mastered} / ${s.dekiru.units} elsajátítva`;
  // V13.154: modulkártya (a NihonCore Modulok oldalának mintájára)
  return moduleCardHtml({
    cls: 'grammar-entry-btn', onclick: 'openGrammarScreen()', icon: '文', tone: 'green', phase: 'Mondatszintű nyelvtan', title: 'Nyelvtan',
    desc: 'A Dekiru leckéi és az N3 témakörei, gyakorló körrel.', meta: sub
  });
}

/* ── A teljes képernyős olvasó ──────────────────────────── */

let _returnFocus = null;
let _unit = null;
let _step = 0;     // a lap sorszáma (az N3-nál a szerkezeté)
let _laps = [];    // [{ kind, main, no, glyph, name, sub, kicker?, romaji?, point?, html() }]
let _mains = 0;    // a fő lapok száma (a számlálóhoz: „3 / 12”)
let _required = []; // V13.173: a lecke tartalmi lapjainak kulcsai (a lapkövetéshez)
let _state = 'ready'; // 'loading' | 'error' | 'ready' (a lecke betöltése)
let _openToken = 0;
let _tocOpen = false;
const modal = () => document.getElementById('grammar-modal');
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function stepHtml(key, i) {
  const p = grammarOf(key).points[i];
  const examples = (p.ex || []).map(([ja, hu], j) => `
    <li class="gr-ex">
      <button type="button" class="gr-speak" onclick="speakGrammar(${keyArg(key)}, ${i}, ${j})" aria-label="Felolvasás: ${escHtml(plainText(ja))}">${SPEAKER}</button>
      <span class="gr-ex-text"><span class="gr-ja" lang="ja">${jaSentence(ja)}</span><span class="gr-hu">${huText(hu)}</span></span>
    </li>`).join('');
  return `
    <article class="gr-step${isN3(key) ? ' has-ruby' : ''}" data-step="${i}">
      <h3 class="gr-pattern" lang="ja">${jaPattern(p.pattern)}</h3>
      <p class="gr-name">${huText(p.name)}</p>
      <p class="gr-text">${huText(p.text)}</p>
      ${examples ? `<section class="gr-sec"><h4 class="wi-label">Példák</h4><ul class="gr-examples">${examples}</ul></section>` : ''}
      ${p.watch ? `<section class="wi-sec is-watch"><h4 class="wi-label">Figyelj</h4><p class="wi-text">${huText(p.watch)}</p></section>` : ''}
    </article>`;
}

// Az N3 témakör lapjai: szerkezetenként egy
function n3Laps(key) {
  return grammarOf(key).points.map((p, i) => ({
    kind: 'point', main: true, no: i + 1, point: i, glyph: String(i + 1),
    name: `<span lang="ja">${jaPattern(p.pattern)}</span>`, sub: huText(p.name), html: () => stepHtml(key, i)
  }));
}

function neighbours(key) {
  const all = isN3(key) ? grammarN3Topics() : grammarLessons();
  const i = all.indexOf(key);
  return { prev: i > 0 ? all[i - 1] : null, next: i >= 0 && i < all.length - 1 ? all[i + 1] : null };
}

function tocHtml(key) {
  const { prev, next } = neighbours(key);
  const jaGlyph = g => /[぀-ヿ㐀-鿿]/.test(g);
  return `
    <div class="gr-toc" id="gr-toc" role="dialog" aria-label="Tartalom" hidden>
      <div class="gr-toc-list">
        ${_laps.map((l, n) => (!l.main ? '' : `
          <button type="button" class="gr-toc-item" data-step="${n}" onclick="grammarGo(${n})">
            <span class="gr-toc-num"${jaGlyph(l.glyph) ? ' lang="ja"' : ''}>${escHtml(l.glyph)}</span>
            <span class="gr-toc-text"><span class="gr-toc-pattern">${l.name}</span>${l.sub ? `<span class="gr-toc-name">${l.sub}</span>` : ''}</span>
          </button>`)).join('')}
      </div>
      <nav class="gr-nav" aria-label="${isN3(key) ? 'Témakörök' : 'Leckék'}">
        ${prev !== null ? `<button type="button" class="gr-nav-btn" onclick="openGrammar(${keyArg(prev)})">${BACK}${unitLabel(prev)}</button>` : '<span></span>'}
        ${next !== null ? `<button type="button" class="gr-nav-btn is-next" onclick="openGrammar(${keyArg(next)})">${unitLabel(next)}${CHEVRON}</button>` : ''}
      </nav>
    </div>`;
}

function readerHtml(key) {
  const g = grammarOf(key);
  const title = isN3(key) ? g.title : `${unitLabel(key)} · ${g.title}`; // N3-nál a „N3 · 2. témakör” a címkében áll
  return `
    <header class="gr-top">
      <button type="button" class="gr-icon-btn gr-close" onclick="closeGrammar()" aria-label="Bezárás">${CLOSE}</button>
      <div class="gr-progress">
        <div class="gr-track" role="progressbar" aria-label="Haladás a ${isN3(key) ? 'témakörben' : 'leckében'}" aria-valuemin="1" aria-valuemax="${Math.max(1, _mains)}" aria-valuenow="1">
          <div class="gr-fill" id="gr-fill"></div>
        </div>
        <div class="gr-caption">
          <h2 class="gr-title" id="grammar-title">${escHtml(title)}</h2>
          <span class="gr-count" id="gr-count" aria-live="polite">${_mains ? `1 / ${_mains}` : ''}</span>
        </div>
      </div>
      <button type="button" class="gr-toc-btn" id="gr-toc-btn" onclick="toggleGrammarToc()" aria-expanded="false" aria-controls="gr-toc"${_laps.length ? '' : ' disabled'}>${LIST}<span>Tartalom</span></button>
    </header>
    ${tocHtml(key)}
    <div class="gr-stage" id="gr-stage">
      <div class="gr-kicker-row"><div class="gr-kicker" id="gr-kicker">${isN3(key) ? escHtml(`Nyelvtan · N3 · ${unitLabel(key)}`) : ''}</div><span id="gr-kicker-tool"></span></div>
      <div class="gr-slot" id="gr-slot"></div>
      <div class="gr-after" id="gr-after"></div>
    </div>
    <footer class="gr-bottom">
      <button type="button" class="gr-prev" id="gr-prev" onclick="grammarStep(-1)">Vissza</button>
      <button type="button" class="gr-next" id="gr-next" onclick="grammarStep(1)">Következő</button>
    </footer>`;
}

// A betöltés alatt és hiba esetén a lap helyén egy üzenet, a lapozás tiltva
function statusHtml(key) {
  if (_state === 'loading') return '<article class="gr-step cr-status" aria-busy="true"><p class="cr-status-text">A lecke betöltése…</p></article>';
  return `
    <article class="gr-step cr-status">
      <p class="cr-status-text">A lecke most nem töltődött be. Nézd meg, van-e internet, és próbáld újra.</p>
      <button type="button" class="gr-practice-btn" onclick="openGrammar(${keyArg(key)})">Újra</button>
    </article>`;
}

// Egy lap kirajzolása: a csík, a számláló, a tartalom és a gombok (dir: honnan jöttünk, az áttűnés irányához)
function renderStep(dir = 0) {
  const g = grammarOf(_unit);
  if (!g) return;
  const slot = document.getElementById('gr-slot');
  const prev = document.getElementById('gr-prev');
  const nextBtn = document.getElementById('gr-next');
  if (_state !== 'ready') {
    if (slot) slot.innerHTML = statusHtml(_unit);
    if (prev) prev.disabled = true;
    if (nextBtn) nextBtn.disabled = true;
    return;
  }
  const lap = _laps[_step];
  const last = _step === _laps.length - 1;
  if (slot) {
    slot.innerHTML = lap.html();
    const step = slot.firstElementChild;
    if (dir && step && !reduceMotion()) step.classList.add(dir > 0 ? 'enter-next' : 'enter-prev');
  }
  const fill = document.getElementById('gr-fill');
  if (fill) fill.style.transform = `scaleX(${(_step + 1) / _laps.length})`;
  const track = fill && fill.parentElement;
  if (track) track.setAttribute('aria-valuenow', String(lap.no));
  const count = document.getElementById('gr-count');
  if (count) count.textContent = `${lap.no} / ${_mains}`;
  if (prev) prev.disabled = _step === 0;
  if (nextBtn) {
    nextBtn.textContent = last ? 'Befejezés' : 'Következő';
    nextBtn.disabled = lapBlocked(lap);
  }
  if (!isN3(_unit)) {
    const kicker = document.getElementById('gr-kicker');
    if (kicker) kicker.textContent = lap.kicker || '';
    const tool = document.getElementById('gr-kicker-tool');
    if (tool) tool.innerHTML = lap.romaji ? romajiToggleHtml() : '';
    savePos(_unit, _step);
    noteCourseLap(lap);
  }
  // Az utolsó lap alatt egy csendes továbblépés a következő egységre
  // V13.141: és a lecke / témakör gyakorlása (a szerkezetek példamondataiból)
  const after = document.getElementById('gr-after');
  if (after) {
    const { next } = neighbours(_unit);
    const label = next === null ? '' : isN3(next) ? `${unitLabel(next)}: ${escHtml(grammarOf(next).title)}` : `${unitLabel(next)}: ${escHtml(grammarOf(next).title)}`;
    const n = isN3(_unit) ? practicableInUnit(_unit) : 0; // a leckénél az „Ellenőrizd magad” lapon
    after.innerHTML = last
      ? `${n ? `<button type="button" class="gr-practice-btn" onclick="practiceGrammarUnit(${keyArg(_unit)})">Gyakorold · ${n} kérdés</button>` : ''}${next !== null ? `<button type="button" class="gr-nav-btn gr-next-lesson" onclick="openGrammar(${keyArg(next)})">${label}${CHEVRON}</button>` : ''}`
      : '';
  }
  document.querySelectorAll('#gr-toc .gr-toc-item').forEach(b => {
    const on = _laps[Number(b.dataset.step)]?.no === lap.no;
    b.classList.toggle('is-current', on);
    if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const stage = document.getElementById('gr-stage');
  if (stage && dir) stage.scrollTop = 0;
}

/* ── Hol tartottál: leckénként az utolsó lap (eszközön marad) ── */

const POS_KEY = 'lexi_course_pos_v1';
function readPos() { try { return JSON.parse(localStorage.getItem(slotKey(POS_KEY)) || '{}') || {}; } catch (e) { return {}; } }
function savePos(key, step) {
  try { localStorage.setItem(slotKey(POS_KEY), JSON.stringify({ ...readPos(), [courseId(key)]: step })); } catch (e) { /* privát mód */ }
}

// A lecke lapjai a betöltés után; a lap: a kért szerkezet szabálya, különben ahol abbahagytad
function showCourse(key, lesson, point) {
  const built = buildCourseLaps(lesson, { practice: practicableInUnit(key) });
  _laps = built.laps;
  _mains = built.mains;
  _required = built.required;
  _state = 'ready';
  const unseen = point === 'unseen' ? firstUnseenLap(key, _required) : null;
  if (point === 'rounds') {
    _step = Math.max(0, _laps.findIndex(l => l.kind === 'rounds'));
  } else if (unseen) {
    _step = Math.max(0, _laps.findIndex(l => l.id === unseen)); // V13.173: a Tananyag folytatása
  } else if (point === 'unseen') {
    const saved = Number(readPos()[courseId(key)]) || 0;
    _step = saved > 0 && saved < _laps.length - 1 ? saved : 0;
  } else if (point !== undefined && point !== null) {
    const at = _laps.findIndex(l => l.kind === 'rule' && l.point === Number(point));
    _step = Math.max(0, at);
  } else {
    const saved = Number(readPos()[courseId(key)]) || 0;
    _step = saved > 0 && saved < _laps.length - 1 ? saved : 0;
  }
  setCourseContext({ lesson, laps: _laps, current: () => _laps[_step], rerender: () => { if (_unit === key) renderStep(0); } });
  document.getElementById('grammar-body').innerHTML = readerHtml(key);
  renderStep(0);
}

// Megnyitás: N3-nál a step a szerkezet sorszáma; leckénél a szerkezeté (a szabály lapja), 'rounds' az „Ellenőrizd
// magad” lap (V13.149), 'unseen' az első még meg nem nyitott tartalmi lap (V13.173), vagy ha nincs megadva, a legutóbbi lap. A lecke betöltése aszinkron: a visszatérési érték
// egy Promise, ami a kirajzolás után teljesül.
function openGrammar(key, step) {
  key = normKey(key);
  const host = modal();
  const body = document.getElementById('grammar-body');
  if (!host || !body || key === null || !hasGrammar(key)) return Promise.resolve(false);
  const wasOpen = host.classList.contains('open');
  if (!wasOpen) _returnFocus = document.activeElement;
  stopDialogue();
  _unit = key;
  _tocOpen = false;
  host.classList.remove('toc-open');
  host.classList.toggle('show-romaji', romajiOn());
  const token = ++_openToken;
  let done;
  if (isN3(key)) {
    _laps = n3Laps(key);
    _mains = _laps.length;
    _state = 'ready';
    _step = Math.max(0, Math.min(Number(step) || 0, _laps.length - 1));
    setCourseContext(null);
    body.innerHTML = readerHtml(key);
    renderStep(0);
    done = Promise.resolve(true);
  } else {
    const lesson = loadedCourseLesson(key);
    if (lesson) {
      showCourse(key, lesson, step);
      done = Promise.resolve(true);
    } else {
      _laps = [];
      _mains = 0;
      _state = 'loading';
      setCourseContext(null);
      body.innerHTML = readerHtml(key);
      renderStep(0);
      done = loadCourseLesson(key).then(l => {
        if (token !== _openToken || !isGrammarOpen()) return false;
        showCourse(key, l, step);
        return true;
      }, () => {
        if (token !== _openToken || !isGrammarOpen()) return false;
        _state = 'error';
        renderStep(0);
        return false;
      });
    }
    prefetchCourse();
  }
  if (!wasOpen) {
    host.classList.add('open');
    host.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('gr-lock');
  }
  setTimeout(() => (wasOpen ? document.getElementById('gr-next') : host.querySelector('.gr-close'))?.focus({ preventScroll: true }), 30);
  return done;
}

function closeGrammar() {
  const host = modal();
  if (!host || !host.classList.contains('open')) return;
  stopDialogue();
  _openToken++;
  host.classList.remove('open', 'toc-open');
  host.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('gr-lock');
  _unit = null;
  _tocOpen = false;
  if (_returnFocus && document.contains(_returnFocus)) {
    try { _returnFocus.focus({ preventScroll: true }); } catch (e) { /* régi böngésző */ }
  }
  _returnFocus = null;
}

// Lapozás: az utolsó lap után a Befejezés bezárja az olvasót (az N3 témakört elolvasottnak jelöli; a leckénél a tananyagot
// a lapkövetés igazolja, V13.173); a megválaszolatlan gyors kérdésről nem lehet továbblépni
function grammarStep(delta) {
  if (!isGrammarOpen() || _state !== 'ready' || !_laps.length) return;
  if (delta > 0 && lapBlocked(_laps[_step])) return;
  const target = _step + delta;
  if (target >= _laps.length) {
    const key = _unit;
    closeGrammar();
    completeGrammarUnit(key);
    return;
  }
  if (target < 0) return;
  stopDialogue();
  _step = target;
  renderStep(delta);
}

function grammarGo(i) {
  if (_state !== 'ready' || !_laps.length) return;
  const target = Math.max(0, Math.min(Number(i) || 0, _laps.length - 1));
  const dir = Math.sign(target - _step);
  stopDialogue();
  _step = target;
  toggleGrammarToc(false);
  renderStep(dir || 1);
  document.getElementById('gr-next')?.focus({ preventScroll: true });
}

function toggleGrammarToc(force) {
  const toc = document.getElementById('gr-toc');
  const btn = document.getElementById('gr-toc-btn');
  if (!toc) return;
  _tocOpen = typeof force === 'boolean' ? force : !_tocOpen;
  toc.hidden = !_tocOpen;
  if (btn) btn.setAttribute('aria-expanded', _tocOpen ? 'true' : 'false');
  modal()?.classList.toggle('toc-open', _tocOpen);
  if (_tocOpen) toc.querySelector('.gr-toc-item.is-current')?.focus({ preventScroll: true });
}

// Az N3 példák felolvasása: a furigana olvasata (a nyíl a ragozási példákban szünet)
function speakGrammar(key, i, j) {
  const ex = grammarOf(normKey(key))?.points?.[i]?.ex?.[j];
  if (ex) speakWord(kanaText(ex[0]).replace(/[→・]/g, '、').replace(/…/g, ''), false);
}

// V13.149: a lecke egy köre az „Ellenőrizd magad” lapról: az olvasó bezárul; a kör végén a „Vissza a leckéhez” ugyanide
// hoz vissza. V13.173: a kör indítása már nem jelöli elolvasottnak a leckét (a tananyagot a lapkövetés igazolja)
function startCourseRound(key, kind) {
  key = normKey(key);
  const lesson = key !== null && !isN3(key) ? loadedCourseLesson(key) : null;
  if (!lesson) return false;
  const origin = document.body?.dataset.screen || 'grammar';
  if (isGrammarOpen()) closeGrammar();
  return runCourseRound(lesson, kind, origin);
}
setCourseQuizResume((key, step = 'rounds') => openGrammar(key, step)); // V13.173: a lap is megadható ('unseen', null)

// V13.172: a lecke félbehagyott köre az olvasó Ellenőrizd magad lapjáról: Folytatom (az olvasó bezárul, a kör ott
// folytatódik, ahol abbamaradt) és Elvetem (a lap újrarajzolódik)
function resumeLessonRound() {
  if (isGrammarOpen()) closeGrammar();
  return resumeRound('lesson');
}
function discardLessonRound() {
  discardRound('lesson');
  if (isGrammarOpen()) renderStep();
}

const isGrammarOpen = () => !!modal()?.classList.contains('open');
const openGrammarLesson = () => _unit;
const grammarStepIndex = () => _step;
const grammarReaderState = () => ({ unit: _unit, step: _step, laps: _laps, mains: _mains, state: _state });
// Húzás és nyílbillentyű az utolsó lapon nem zár be (arra a Befejezés gomb való), a gyors kérdésről nem lép tovább
const cantAdvance = () => _state !== 'ready' || !_laps.length || _step >= _laps.length - 1 || lapBlocked(_laps[_step]);

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    // a már kezelt billentyű (pl. a lecke körének Escape-je, ami épp ezt az olvasót nyitotta meg) nem zár be
    if (!isGrammarOpen() || e.defaultPrevented) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (_tocOpen) { toggleGrammarToc(false); document.getElementById('gr-toc-btn')?.focus({ preventScroll: true }); } else closeGrammar();
      return;
    }
    if (_tocOpen || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowRight' && !cantAdvance()) { e.preventDefault(); grammarStep(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); grammarStep(-1); }
    // A gyors kérdés: 1–4 a lehetőségek
    if (/^[1-4]$/.test(e.key) && _laps[_step]?.kind === 'quick' && lapBlocked(_laps[_step])) { e.preventDefault(); courseQuickPick(Number(e.key) - 1); }
  });
  // A nyitott Tartalom a mellé koppintásra bezárul
  document.addEventListener('click', e => {
    if (!_tocOpen || !isGrammarOpen() || !e.target.closest) return;
    if (!e.target.closest('#gr-toc, #gr-toc-btn')) toggleGrammarToc(false);
  });
  // Vízszintes húzás a tartalmon: balra a következő, jobbra az előző lap (a széles táblázat görgetése nem lapoz)
  let _touch = null;
  document.addEventListener('touchstart', e => {
    if (!isGrammarOpen() || _tocOpen || !e.target.closest || !e.target.closest('#gr-stage') || e.target.closest('.cr-table-wrap')) { _touch = null; return; }
    const t = e.touches[0];
    _touch = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!_touch || !isGrammarOpen()) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - _touch.x;
    const dy = t.clientY - _touch.y;
    _touch = null;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6 && !(dx < 0 && cantAdvance())) grammarStep(dx < 0 ? 1 : -1);
  }, { passive: true });
}

export {
  N3_PREFIX, closeGrammar, completeGrammarUnit, discardLessonRound, grammarEntryHtml, grammarGo, grammarLessons, grammarN3Topics, grammarOf, grammarReadOn, grammarReaderState, grammarRowHtml,
  grammarStep, grammarStepIndex, grammarSummary, hasGrammar, isGrammarOpen, markGrammarRead, normKey as grammarKey, openGrammar, openGrammarLesson, jaPattern as patternHtml,
  plainText, practicableInUnit, resumeLessonRound, rubyHtml as grammarTextHtml, speakGrammar, startCourseRound, toggleGrammarToc, unitLabel as grammarUnitLabel
};
