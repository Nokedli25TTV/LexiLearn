// LexiLearn – features/course-reader.js (V13.148, körök: V13.149)
// Egy lecke lapjai a nyelvtani olvasóban (grammar.js adja a keretet: fent csík és Tartalom, alul Vissza és
// Következő). A NihonCore leckéjének menete: Áttekintés (cím, mire leszel képes, miről szól), Párbeszéd
// (soronként és végig meghallgatható, „Csak japánul”), a párbeszéd megjegyzései, nyelvtani pontonként két lap
// (a szabály: minta, magyarázat, táblák, „Jó tudni”; a példák: példamondatok, „Gyakori hiba”, „Figyelj”) és egy
// gyors kérdés, végül Hasznos kifejezések, Szavak a leckéhez, Jó tudni Japánról és A lecke egy pillantásra.
// V13.149: az utolsó lap az „Ellenőrizd magad”: a lecke körei (course-quiz.js) és a szerkezetek gyakorlása.
// V13.173: a lap tetején a lecke állapota (lesson-status.js); a körök két csoportban: a lecke ellenőrzése (az ellenőrző
// kör) és a kiegészítő gyakorlás (hallás utáni kör, olvasás, szerkezetek gyakorlása), ami egyik állapothoz sem kötelező.
// A gyors kérdésre válaszolni kell a továbblépéshez; a válasz a japán napi naplóba kerül. A romaji a
// példák, a párbeszéd és a szavak alatt egy kapcsolóval jelenik meg (alapból rejtve, mint az ismétlésben).
import { todayKey } from '../core/dates.js';
import { roundResumeHtml } from '../core/round-runs.js';
import { state } from '../core/state.js';
import { saveSettings } from '../core/storage.js';
import { escHtml } from '../core/util.js';
import { logActivity } from '../habit/goal.js';
import { setTtsOnEnd, speakWord } from '../practice/tts.js';
import { courseKey, courseLabel, courseMeta } from './course.js';
import { COURSE_ROUND_NAMES, readingOf, roundKinds, roundStat } from './course-quiz.js';
import { hasJa, ja, plain, rich, say, shuffle } from './course-text.js';
import { firstUnseenLap, lessonStatus, lessonStatusHtml } from './lesson-status.js';

const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
const PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5z"/></svg>';
const STOP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>';

/* ── Beállítások: „csak japánul” (a japán gyakorlás beállításai közt, az eszközön; a romaji: course-text.js) ── */

const dialogueJpOnly = () => !!state.practiceOptions?.courseDlgJp;
function setOpt(patch) {
  state.practiceOptions = { ...(state.practiceOptions || {}), ...patch };
  saveSettings();
}

/* ── Gyors kérdés ───────────────────────────────────────── */

// A pont kérdése: a lecke saját kérdései közül egy, amelyik a ponthoz tartozik; ha nincs ilyen, a pont egyik
// példamondatából (mit jelent?), a rossz válaszok előbb ugyanannak a pontnak, aztán a lecke többi példájából
function quickFor(lesson, pi, allExamples) {
  const own = lesson.quiz.filter(q => q.point === pi + 1);
  if (own.length) return own[Math.floor(Math.random() * own.length)];
  if (lesson.ownOnly) return null;
  for (const ex of shuffle(lesson.points[pi].examples)) {
    const pool = [...shuffle(lesson.points[pi].examples.filter(e => e !== ex)), ...shuffle(allExamples.filter(x => x.pi !== pi).map(x => x.ex))];
    const wrong = [];
    pool.forEach(e => { if (wrong.length < 3 && e.hu !== ex.hu && !wrong.includes(e.hu)) wrong.push(e.hu); });
    if (wrong.length === 3) return { q: 'Mit jelent ez a mondat?', jp: ex.jp, a: ex.hu, wrong, why: `Így olvasod: ${ex.romaji}` };
  }
  return null;
}

/* ── A lapok ────────────────────────────────────────────── */

const romajiLine = r => (r ? `<span class="cr-romaji">${escHtml(r)}</span>` : '');
const sayBtn = (ref, text) => `<button type="button" class="gr-speak" onclick="courseSay('${ref}')" aria-label="Felolvasás: ${escHtml(plain(text))}">${SPEAKER}</button>`;
const exRow = (ref, e, extra = '', tail = '') => `
  <li class="gr-ex">
    ${sayBtn(ref, e.jp)}
    <span class="gr-ex-text">${extra}<span class="gr-ja" lang="ja">${ja(e.jp)}</span>${romajiLine(e.romaji)}<span class="gr-hu">${escHtml(e.hu)}</span>${e.note ? `<span class="cr-note">${rich(e.note)}</span>` : ''}${tail}</span>
  </li>`;
// V13.168: a párbeszéd sorának fordítása "Csak japánul" módban valódi gombbal is előhívható (billentyűzettel is)
const peekBtn = i => `<button type="button" class="cr-peek" onclick="courseLinePeek(${i})" aria-expanded="false">Fordítás</button>`;
const tableHtml = t => `
  <figure class="cr-table">
    ${t.caption ? `<figcaption class="cr-table-cap">${rich(t.caption)}</figcaption>` : ''}
    <div class="cr-table-wrap" tabindex="0"><table>
      ${t.head ? `<thead><tr>${t.head.map(h => `<th scope="col">${rich(h)}</th>`).join('')}</tr></thead>` : ''}
      <tbody>${t.rows.map(r => `<tr>${r.map((c, k) => (k === 0 ? `<th scope="row">${rich(c)}</th>` : `<td>${rich(c)}</td>`)).join('')}</tr>`).join('')}</tbody>
    </table></div>
  </figure>`;
const pointHead = (p, i) => `
  <div class="cr-point-head">
    <span class="cr-point-no">${i + 1}</span>
    <div class="cr-point-titles"><h3 class="gr-pattern" lang="ja">${ja(p.title)}</h3><p class="gr-name">${ja(p.sub)}</p></div>
  </div>
  <p class="cr-formula">${ja(p.pattern)}</p>`;

function overviewHtml(lesson) {
  const meta = courseMeta(lesson.id);
  const eyebrow = meta.kicker || `${lesson.book} · ${courseLabel(lesson.id)}`;
  return `
    <article class="gr-step cr-lap cr-overview">
      <p class="cr-eyebrow"><span class="cr-badge" lang="ja">${escHtml(String(meta.badge || lesson.no))}</span>${escHtml(eyebrow)}</p>
      <h3 class="cr-title">${escHtml(lesson.title)}</h3>
      <p class="cr-lead">${escHtml(lesson.lead)}</p>
      ${lesson.cando?.length ? `<section class="cr-sec"><h4 class="wi-label">A lecke végére</h4><ul class="cr-list cr-cando">${lesson.cando.map(c => `<li>${escHtml(c)}</li>`).join('')}</ul></section>` : ''}
      ${lesson.intro?.length ? `<section class="cr-sec"><h4 class="wi-label">Miről szól ez a lecke?</h4>${lesson.intro.map(t => `<p class="cr-body">${rich(t)}</p>`).join('')}</section>` : ''}
    </article>`;
}

function dialogueHtml(lesson) {
  const d = lesson.dialogue;
  const jpOnly = dialogueJpOnly();
  return `
    <article class="gr-step cr-lap cr-dialogue${jpOnly ? ' is-jp-only' : ''}" id="cr-dialogue">
      <h3 class="cr-h">${escHtml(d.title || 'Párbeszéd')}</h3>
      ${d.scene ? `<p class="cr-scene">${rich(d.scene)}</p>` : ''}
      <div class="cr-tools">
        <button type="button" class="cr-pill cr-dlg-play" id="cr-dlg-play" onclick="courseDialoguePlay()" aria-pressed="false">${PLAY}<span>Lejátszás végig</span></button>
        <button type="button" class="cr-pill cr-dlg-jp" onclick="courseDialogueJp()" aria-pressed="${jpOnly}"><span class="cr-dot" aria-hidden="true"></span>Csak japánul</button>
      </div>
      <p class="cr-hint" id="cr-dlg-hint">${jpOnly ? 'Koppints a Fordítás gombra vagy magára a sorra, ha kell a jelentés.' : ''}</p>
      <ul class="gr-examples cr-lines">${d.lines.map((l, i) => exRow(`d.${i}`, l, `<span class="cr-who">${escHtml(l.who)}</span>`, peekBtn(i))).join('')}</ul>
    </article>`;
}

function dialogueNotesHtml(lesson) {
  return `
    <article class="gr-step cr-lap">
      <h3 class="cr-h">A párbeszédből</h3>
      <p class="cr-scene">Amit érdemes megjegyezni.</p>
      <ul class="cr-list cr-notes-list">${lesson.dialogue.notes.map(n => `<li>${rich(n)}</li>`).join('')}</ul>
    </article>`;
}

function ruleHtml(p, i) {
  return `
    <article class="gr-step cr-lap cr-rule has-ruby">
      ${pointHead(p, i)}
      <p class="gr-text cr-body">${rich(p.body)}</p>
      ${(p.more || []).map(m => `<p class="cr-body">${rich(m)}</p>`).join('')}
      ${(p.tables || []).map(tableHtml).join('')}
      ${p.notes?.length ? `<section class="wi-sec cr-good"><h4 class="wi-label">Jó tudni</h4><ul class="cr-list">${p.notes.map(n => `<li>${rich(n)}</li>`).join('')}</ul></section>` : ''}
    </article>`;
}

function examplesHtml(p, i) {
  return `
    <article class="gr-step cr-lap cr-examples has-ruby">
      ${pointHead(p, i)}
      <section class="gr-sec"><h4 class="wi-label">Példák</h4><ul class="gr-examples">${p.examples.map((e, j) => exRow(`e.${i}.${j}`, e)).join('')}</ul></section>
      ${p.mistakes?.length ? `
      <section class="gr-sec cr-mistakes"><h4 class="wi-label">Gyakori hiba</h4>
        ${p.mistakes.map(m => `
          <div class="cr-mistake">
            <p class="cr-mis is-bad" lang="ja"><span class="cr-mis-mark" aria-label="Hibás">✕</span><span>${ja(m.bad)}</span></p>
            <p class="cr-mis is-good" lang="ja"><span class="cr-mis-mark" aria-label="Helyes">✓</span><span>${ja(m.good)}</span></p>
            <p class="cr-mis-why">${rich(m.why)}</p>
          </div>`).join('')}
      </section>` : ''}
      ${p.tip ? `<section class="wi-sec is-watch"><h4 class="wi-label">Figyelj</h4><p class="wi-text">${rich(p.tip)}</p></section>` : ''}
    </article>`;
}

function quickHtml(lap, lesson) {
  const { q, options, pick } = lap.quick;
  const answered = pick !== null;
  const right = options.indexOf(q.a);
  const cls = i => (!answered ? '' : i === right ? ' is-correct' : i === pick ? ' is-wrong' : ' is-dim');
  const ok = answered && pick === right;
  return `
    <article class="gr-step cr-lap cr-quick has-ruby">
      <p class="cr-quick-of"><span lang="ja">${ja(lesson.points[lap.point].title)}</span></p>
      <p class="cr-quick-ask">${rich(q.q)}</p>
      ${q.jp ? `<p class="cr-quick-ja" lang="ja">${ja(q.jp)}</p>` : ''}
      <div class="gq-options cr-quick-opts" role="group" aria-label="Lehetőségek">
        ${options.map((o, i) => `<button type="button" class="gq-opt${hasJa(o) ? ' is-ja' : ''}${cls(i)}"${hasJa(o) ? ' lang="ja"' : ''} data-i="${i}" onclick="courseQuickPick(${i})"${answered ? ' disabled' : ''}>${ja(o)}</button>`).join('')}
      </div>
      ${answered ? `
      <div class="cr-quick-fb ${ok ? 'is-ok' : 'is-miss'}" aria-live="polite">
        <p class="cr-quick-fb-title">${ok ? 'Így van' : pick === -1 ? 'Ez a helyes válasz' : 'Nézzük meg együtt'}</p>
        <p class="cr-quick-why">${rich(q.why)}</p>
      </div>` : '<button type="button" class="dont-know cr-dont-know" onclick="courseQuickPick(-1)">Nem tudom</button>'}
    </article>`;
}

function phrasesHtml(lesson) {
  return `
    <article class="gr-step cr-lap has-ruby">
      <h3 class="cr-h">Hasznos kifejezések</h3>
      <p class="cr-scene">Kész fordulatok: ezeket egyben érdemes megtanulni, ahogy vannak.</p>
      <ul class="gr-examples">${lesson.phrases.map((e, i) => exRow(`p.${i}`, e)).join('')}</ul>
    </article>`;
}

function wordsHtml(lesson) {
  return `
    <article class="gr-step cr-lap cr-words has-ruby">
      <h3 class="cr-h">Szavak a leckéhez</h3>
      <p class="cr-scene">Koppints egy szóra, és meghallgatod.</p>
      ${lesson.words.map((g, gi) => `
        <section class="gr-sec">
          <h4 class="wi-label">${ja(g.title)}</h4>
          ${g.note ? `<p class="cr-note">${rich(g.note)}</p>` : ''}
          <div class="cr-word-grid">
            ${g.items.map((w, wi) => `
              <button type="button" class="cr-word" onclick="courseSay('w.${gi}.${wi}')">
                <span class="cr-word-ja" lang="ja">${ja(w.jp)}</span>${romajiLine(w.romaji)}<span class="cr-word-hu">${escHtml(w.hu)}</span>
              </button>`).join('')}
          </div>
        </section>`).join('')}
    </article>`;
}

function cultureHtml(lesson) {
  return `
    <article class="gr-step cr-lap">
      <h3 class="cr-h">Jó tudni Japánról</h3>
      ${lesson.culture.map(c => `<section class="gr-sec"><h4 class="cr-h4">${ja(c.title)}</h4><p class="cr-body">${rich(c.text)}</p></section>`).join('')}
    </article>`;
}

function glanceHtml(lesson, laps) {
  const lapOf = i => laps.findIndex(l => l.kind === 'rule' && l.point === i);
  return `
    <article class="gr-step cr-lap has-ruby">
      <h3 class="cr-h">A lecke egy pillantásra</h3>
      <ul class="cr-glance">
        ${lesson.points.map((p, i) => `
          <li><button type="button" class="cr-glance-row" onclick="grammarGo(${lapOf(i)})">
            <span class="cr-glance-pattern" lang="ja">${ja(p.pattern)}</span><span class="cr-glance-sub">${ja(p.sub)}</span>
          </button></li>`).join('')}
      </ul>
    </article>`;
}

const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const svg = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ROUND_ICON = {
  check: svg('<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>'),
  listen: svg('<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>'),
  read: svg('<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>'),
  practice: svg('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>')
};

// V13.149: Ellenőrizd magad: a lecke körei (ellenőrző, hallás utáni, olvasás) az eddigi legjobb eredménnyel,
// és a szerkezetek gyakorlása (a nyelvtan gyakorlás köre a lecke szerkezeteiből). V13.173: fölöttük a lecke állapota;
// ha a tananyag hiányzik, egy gomb az első meg nem nyitott lapra visz
function roundsHtml(lesson, practice) {
  const key = courseKey(lesson.id);
  const arg = typeof key === 'number' ? key : `'${key}'`;
  const reading = readingOf(lesson);
  const subs = {
    check: lesson.ownOnly ? '10 kérdés a lecke anyagából' : '10 kérdés: szabályok és a példamondatok fordítása',
    listen: '10 példamondat hallás után: mit jelent?',
    read: reading ? `${reading.title ? `<span lang="ja">${ja(reading.title)}</span> · ` : ''}${reading.questions.length} kérdés a szövegről` : ''
  };
  const stateOf = kind => {
    const st = roundStat(lesson.id, kind);
    if (!st) return CHEVRON;
    return `<span class="cr-round-state${st.passed ? ' is-done' : ''}">${st.passed ? CHECK : ''}${st.best}%</span>`;
  };
  const row = (onclick, icon, name, sub, end) => `
    <li><button type="button" class="cr-round" onclick="${onclick}">
      <span class="cr-round-icon">${icon}</span>
      <span class="cr-round-text"><b>${name}</b><span>${sub}</span></span>
      ${end}
    </button></li>`;
  const st = lessonStatus(lesson.id);
  const laps = _ctx?.laps || [];
  const unseen = st && !st.content.done ? firstUnseenLap(lesson.id, laps.filter(l => l.kind !== 'rounds').map(l => l.id)) : null;
  const at = unseen ? laps.findIndex(l => l.id === unseen) : -1;
  const go = at >= 0 ? { onclick: `grammarGo(${at})`, label: st.content.seen ? `Tananyag folytatása · ${st.content.seen} / ${st.content.total} lap` : 'A tananyag elolvasása' } : null;
  const extra = [
    ...roundKinds(lesson).filter(k => k !== 'check').map(k => row(`startCourseRound(${arg}, '${k}')`, ROUND_ICON[k], COURSE_ROUND_NAMES[k], subs[k], stateOf(k))),
    practice ? row(`practiceGrammarUnit(${arg})`, ROUND_ICON.practice, 'Szerkezetek gyakorlása', `${practice} szerkezet a példamondatokban: jelentés és kiegészítés`, CHEVRON) : ''
  ].join('');
  return `
    <article class="gr-step cr-lap cr-rounds has-ruby">
      <h3 class="cr-h">Ellenőrizd magad</h3>
      ${lessonStatusHtml(st, { heading: 'h4', go })}
      <p class="cr-scene">Minden kör más kérdéseket hoz; 60%-tól megvan. A válaszok a napi naplóba kerülnek.</p>
      ${roundResumeHtml('lesson', { only: run => run.resume?.lesson === lesson.id, go: 'resumeLessonRound()', drop: 'discardLessonRound()', idSuffix: '-reader' })}
      <h4 class="cr-round-group">A lecke ellenőrzése</h4>
      <ul class="cr-round-list">
        ${row(`startCourseRound(${arg}, 'check')`, ROUND_ICON.check, COURSE_ROUND_NAMES.check, subs.check, stateOf('check'))}
      </ul>
      ${extra ? `
      <h4 class="cr-round-group">Kiegészítő gyakorlás · nem kötelező</h4>
      <ul class="cr-round-list">${extra}
      </ul>` : ''}
    </article>`;
}

// A lecke lapjai. Minden lap: { kind, id, main (a Tartalomban külön sor), no (a fő lap sorszáma), glyph, name, sub,
// kicker, romaji (van-e rajta romaji), point?, quick?, html() }
// V13.173: az id a lap állandó kulcsa a lapkövetéshez ('overview', 'dialogue', 'rule:2', 'examples:2', 'quick:2' …):
// nem a lap sorszáma, így egy új lap a leckében nem tolja el a többit
// opts.practice: a lecke gyakorolható szerkezeteinek száma (a grammar.js számolja)
function buildCourseLaps(lesson, opts = {}) {
  const laps = [];
  let no = 0;
  const add = (lap, main) => {
    if (main) no++;
    laps.push({ main, no, ...lap });
  };
  add({ kind: 'overview', id: 'overview', glyph: '概', name: 'Áttekintés', sub: 'miről szól a lecke', kicker: 'Áttekintés', html: () => overviewHtml(lesson) }, true);
  if (lesson.dialogue?.lines?.length) {
    add({ kind: 'dialogue', id: 'dialogue', glyph: '話', name: 'Párbeszéd', sub: escHtml(lesson.dialogue.title || ''), kicker: 'Párbeszéd', romaji: true, html: () => dialogueHtml(lesson) }, true);
    if (lesson.dialogue.notes?.length) add({ kind: 'dialogue-notes', id: 'dialogue-notes', kicker: 'Párbeszéd · megjegyzések', html: () => dialogueNotesHtml(lesson) }, false);
  }
  const allExamples = lesson.points.flatMap((p, pi) => p.examples.map(ex => ({ ex, pi })));
  lesson.points.forEach((p, i) => {
    add({ kind: 'rule', id: `rule:${i}`, point: i, glyph: String(i + 1), name: `<span lang="ja">${ja(p.title)}</span>`, sub: ja(p.sub), kicker: `${i + 1}. szerkezet · Szabály`, html: () => ruleHtml(p, i) }, true);
    add({ kind: 'examples', id: `examples:${i}`, point: i, kicker: `${i + 1}. szerkezet · Példák`, romaji: true, html: () => examplesHtml(p, i) }, false);
    const q = quickFor(lesson, i, allExamples);
    if (q) {
      const lap = { kind: 'quick', id: `quick:${i}`, point: i, kicker: 'Gyors kérdés', quick: { q, options: shuffle([q.a, ...q.wrong]), pick: null } };
      lap.html = () => quickHtml(lap, lesson);
      add(lap, false);
    }
  });
  if (lesson.phrases?.length) add({ kind: 'phrases', id: 'phrases', glyph: '句', name: 'Hasznos kifejezések', sub: `${lesson.phrases.length} fordulat`, kicker: 'Kifejezések', romaji: true, html: () => phrasesHtml(lesson) }, true);
  if (lesson.words?.length) add({ kind: 'words', id: 'words', glyph: '語', name: 'Szavak a leckéhez', sub: `${lesson.words.reduce((n, g) => n + g.items.length, 0)} szó`, kicker: 'Szavak', romaji: true, html: () => wordsHtml(lesson) }, true);
  if (lesson.culture?.length) add({ kind: 'culture', id: 'culture', glyph: '文', name: 'Jó tudni Japánról', sub: `${lesson.culture.length} tudnivaló`, kicker: 'Kultúra', html: () => cultureHtml(lesson) }, true);
  add({ kind: 'glance', id: 'glance', glyph: '要', name: 'A lecke egy pillantásra', sub: 'összefoglaló', kicker: 'Összefoglaló', html: () => glanceHtml(lesson, laps) }, true);
  add({ kind: 'rounds', id: 'rounds', glyph: '試', name: 'Ellenőrizd magad', sub: roundKinds(lesson).map(k => COURSE_ROUND_NAMES[k].toLowerCase()).join(', '), kicker: 'Ellenőrzés', html: () => roundsHtml(lesson, opts.practice || 0) }, true);
  // V13.173: a tananyag lapjai (a lapkövetéshez): minden lap az Ellenőrizd magad nélkül
  return { laps, mains: no, required: laps.filter(l => l.kind !== 'rounds').map(l => l.id) };
}

/* ── A futó olvasó állapota (grammar.js állítja be) ──────── */

let _ctx = null; // { lesson, laps, current: () => lap, rerender: () => void }
function setCourseContext(ctx) { stopDialogue(); _ctx = ctx; }

// A lap a gyors kérdés miatt nem léphető tovább
const lapBlocked = lap => !!(lap && lap.kind === 'quick' && lap.quick.pick === null);

function courseQuickPick(i) {
  const lap = _ctx?.current();
  if (!lap || lap.kind !== 'quick' || lap.quick.pick !== null) return;
  i = Number(i);
  if (i !== -1 && !lap.quick.options[i]) return;
  lap.quick.pick = i;
  const ok = i === lap.quick.options.indexOf(lap.quick.q.a);
  if (!state.globalStats.studyDays) state.globalStats.studyDays = {};
  state.globalStats.studyDays[todayKey()] = true;
  logActivity({ correct: ok }); // a japán napi napló (ez menti a statisztikát is)
  _ctx.rerender();
  setTimeout(() => document.getElementById('gr-next')?.focus({ preventScroll: true }), 30);
}

// Felolvasás: 'd.3' párbeszéd, 'e.1.2' példa, 'p.0' kifejezés, 'w.0.4' szó
function courseText(ref) {
  const l = _ctx?.lesson;
  if (!l) return '';
  const [k, a, b] = String(ref).split('.');
  const x = k === 'd' ? l.dialogue?.lines?.[a] : k === 'e' ? l.points?.[a]?.examples?.[b] : k === 'p' ? l.phrases?.[a] : k === 'w' ? l.words?.[a]?.items?.[b] : null;
  return x ? say(x.say || x.jp) : '';
}
function courseSay(ref) {
  stopDialogue();
  const t = courseText(ref);
  if (t) speakWord(t, false);
}

/* ── Párbeszéd: végig lejátszás, csak japánul ───────────── */

const _dlg = { token: 0, playing: false, timer: 0 };
function dlgUi(on) {
  const btn = document.getElementById('cr-dlg-play');
  if (btn) {
    btn.setAttribute('aria-pressed', String(on));
    btn.innerHTML = `${on ? STOP : PLAY}<span>${on ? 'Leállítás' : 'Lejátszás végig'}</span>`;
  }
  if (!on) document.querySelectorAll('#cr-dialogue .gr-ex.is-current').forEach(li => li.classList.remove('is-current'));
}
function stopDialogue() {
  const was = _dlg.playing;
  _dlg.token++;
  _dlg.playing = false;
  clearTimeout(_dlg.timer);
  if (was) { setTtsOnEnd(null); dlgUi(false); }
}
function courseDialoguePlay() {
  const lines = _ctx?.lesson?.dialogue?.lines || [];
  if (_dlg.playing) { stopDialogue(); speakWord('', false); return; }
  if (!lines.length) return;
  const my = ++_dlg.token;
  _dlg.playing = true;
  dlgUi(true);
  const step = k => {
    if (my !== _dlg.token) return;
    const items = [...document.querySelectorAll('#cr-dialogue .gr-ex')];
    items.forEach(li => li.classList.remove('is-current'));
    if (k >= lines.length || !items[k]) { stopDialogue(); return; }
    items[k].classList.add('is-current');
    items[k].scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    let moved = false;
    const next = wait => {
      if (moved || my !== _dlg.token) return;
      moved = true;
      clearTimeout(_dlg.timer);
      _dlg.timer = setTimeout(() => step(k + 1), wait);
    };
    const text = say(lines[k].jp);
    _dlg.timer = setTimeout(() => next(0), 2600 + text.length * 320); // ha a hang vége nem jelez
    setTtsOnEnd(() => next(450));
    speakWord(text, false);
  };
  step(0);
}
function courseDialogueJp() {
  const on = !dialogueJpOnly();
  setOpt({ courseDlgJp: on });
  const sec = document.getElementById('cr-dialogue');
  if (!sec) return;
  sec.classList.toggle('is-jp-only', on);
  sec.querySelectorAll('.is-peek').forEach(li => li.classList.remove('is-peek'));
  sec.querySelectorAll('.cr-peek').forEach(b => b.setAttribute('aria-expanded', 'false'));
  sec.querySelector('.cr-dlg-jp')?.setAttribute('aria-pressed', String(on));
  const hint = document.getElementById('cr-dlg-hint');
  if (hint) hint.textContent = on ? 'Koppints a Fordítás gombra vagy magára a sorra, ha kell a jelentés.' : '';
}
function courseLinePeek(i) {
  const sec = document.getElementById('cr-dialogue');
  if (!sec?.classList.contains('is-jp-only')) return;
  const li = sec.querySelectorAll('.gr-ex')[Number(i)];
  if (!li) return;
  const on = li.classList.toggle('is-peek');
  li.querySelector('.cr-peek')?.setAttribute('aria-expanded', String(on));
}
// A sorra koppintás (Csak japánul módban) továbbra is mutatja a fordítást; billentyűzettel a Fordítás gomb érhető el
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const text = e.target.closest?.('#cr-dialogue.is-jp-only .cr-lines .gr-ex-text');
    if (!text || e.target.closest('button, a')) return;
    const li = text.closest('.gr-ex');
    const i = [...li.parentElement.children].indexOf(li);
    if (i >= 0) courseLinePeek(i);
  });
}

export {
  buildCourseLaps, courseDialogueJp, courseDialoguePlay, courseLinePeek, courseQuickPick, courseSay, courseText, lapBlocked, setCourseContext, stopDialogue
};
