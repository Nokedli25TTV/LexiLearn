// LexiLearn – exam/score-view.js (LL-037)
// A területekre bontott dolgozat (N3) eredményének közös darabjai: az eredménylap, a lobbi és a Statisztika ugyanezt mutatja. A számok az
// exam/score.js-ből jönnek, itt csak a megjelenítésük van. Ami nem mért, az mindenhol felirat, nem szám és nem üres sáv; a becslés mellett
// mindenhol ott áll, hogy nem hivatalos JLPT-pontszám.
import { readableExams } from '../core/backup.js';
import { GRAMMAR_N3 } from '../core/data.js';
import { appData } from '../core/state.js';
import { escHtml, jsArg } from '../core/util.js';
import { ja } from '../features/course-text.js';
import { N3_PREFIX } from '../features/grammar.js';
import { kanjiView } from '../reading/text.js';
import { deltaChip } from '../stats/view.js';
import { EXAM_PASS, examAttemptsInOrder, examSecName } from './engine.js';
import { loadedBank } from './bank-load.js';
import { EXAM_AREA_MIN, READY_LEVELS, examChange, examMisses, examReadiness, examScore, examWeakSources } from './score.js';

const MIN = EXAM_AREA_MIN * 100;
const PASS = EXAM_PASS * 100;
const ROWS = 6; // ennyi kitöltés a táblázatban, és ennyi szó vagy szerkezet a lenyitás előtt
const pad = n => String(n).padStart(2, '0');
const day = ts => { const d = new Date(ts); return `${d.getFullYear()}. ${pad(d.getMonth() + 1)}. ${pad(d.getDate())}.`; };
const dayCell = ts => day(ts).replace(/^(\d+\.) (.+)$/, '$1 <span>$2</span>'); // keskeny táblázatban az évszám után törhet
const clock = ms => { const s = Math.max(0, Math.round((ms || 0) / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
const ESTIMATE = 'Ez becslés, nem hivatalos JLPT-pontszám.';

// Minden dolgozat kitöltései, időrendben, a kiíráshoz ellenőrizve: a tárból vagy a felhőből hibás érték is jöhet
export const examAttempts = () => examAttemptsInOrder(readableExams(appData.japanese?.globalStats?.exams));

const chip = (d, label) => `${deltaChip(d, Math.abs(d))}<span class="sr-only"> ${label}</span>`;
// miért nem mért egy terület
const whyNot = (ex, a) => (a.read ? `A párbeszédeket olvastad, nem hallgattad: ${a.read[0]} / ${a.read[1]} jó válasz, de ez nem hallásértés.`
  : a.title === 'Hallás' && !ex.voice ? `${a.need} kérdés kimaradt, mert a hanganyag még készül.` : `${a.need} kérdés kimaradt.`);

// A három terület: név, százalék és arány, sáv a 40%-os minimum vonalával, alatta a részek. change: examChange(), a változás jelvényéhez
export function areasHtml(ex, att, change = null) {
  const s = examScore(ex, att);
  const rows = s.areas.map((a, i) => {
    if (!a.measured) {
      return `
        <li class="ex-area is-none"><span class="ex-area-name">${escHtml(a.title)}</span><span class="ex-area-val">nem mért</span><span class="ex-area-note">${whyNot(ex, a)}</span></li>`;
    }
    const secs = ex.areas[i].secs;
    const parts = secs.length > 1 ? secs.map(sec => `${escHtml(examSecName(ex, sec))} ${att.sections[sec][0]} / ${att.sections[sec][1]}`).join(' · ') : '';
    const note = [a.ok ? '' : `<b>${MIN}% alatt</b>`, parts].filter(Boolean).join(' · ');
    const d = change?.areas[i] ?? null;
    return `
        <li class="ex-area${a.ok ? '' : ' is-low'}"><span class="ex-area-name">${escHtml(a.title)}</span><span class="ex-area-val">${d === null ? '' : chip(d, 'százalékpont az előzőhöz képest')}<span>${a.correct} / ${a.total}</span><b>${a.pct}%</b></span>
          <span class="perf-track ex-area-track" aria-hidden="true"><span class="perf-fill" style="transform: scaleX(${a.correct / a.total})"></span></span>${note ? `<span class="ex-area-note">${note}</span>` : ''}</li>`;
  }).join('');
  return `<ul class="ex-areas">${rows}</ul>
      <p class="ex-area-key">A sávon a vonal a területenként szükséges ${MIN}%.</p>`;
}

// A szabály egy mondatban: indulás előtt a lobbiban, utána az eredménylapon
export const AREA_RULE = `A próbavizsgához itt összesen ${PASS}% kell, és minden területen legalább ${MIN}%`;

// Az eredménylap mondata: mit mond és mit nem mond ez a kitöltés
export function areaVerdict(ex, att) {
  const s = examScore(ex, att);
  if (!s.full) {
    const missing = s.areas.filter(a => !a.measured).map(a => lower(a.title)).join(', ');
    return `Ez nem teljes vizsga, mert nem mért terület: ${missing}. Ebből nem lehet megmondani, hogy a teljes vizsga sikerülne-e.`;
  }
  if (s.passed) return `${AREA_RULE}: megvan.`;
  const low = s.areas.filter(a => !a.ok).map(a => `${lower(a.title)} (${a.pct}%)`).join(', ');
  return `${AREA_RULE}. ${s.pct < PASS ? `Az összesített eredmény ${s.pct}%.` : 'Az összesített eredmény elég lenne.'}${low ? ` A minimum alatt: ${low}.` : ''}`;
}

/* ── Korábbi kitöltések egymás mellett ────────────────────── */

// Az utolsó kitöltések táblázata, a legfrissebb felül; az utolsó sor a legutóbbi változása. mine: a dolgozat kitöltései, időrendben
export function compareHtml(ex, mine) {
  const last = mine.at(-1);
  const change = examChange(ex, mine, last);
  const cell = a => (!a.measured ? '<td class="is-none">nem mért</td>' : a.ok ? `<td>${a.pct}%</td>` : `<td class="is-low">${a.pct}%<small>${MIN}% alatt</small></td>`);
  const rows = mine.slice(-ROWS).reverse().map(att => {
    const s = examScore(ex, att);
    return `
          <tr><th scope="row">${dayCell(att.ts)}<small>${att.examMode ? 'vizsga' : 'gyakorló'} · ${clock(att.durationMs)}${att.timeUp ? ' · lejárt' : ''}</small></th>${s.areas.map(cell).join('')}<td class="ex-cmp-all${s.passed ? ' is-ok' : ''}"><b>${s.pct === null ? '–' : `${s.pct}%`}</b>${s.passed ? '<span class="sr-only"> megvan</span>' : ''}<small>${s.correct} / ${s.total}</small></td></tr>`;
  }).join('');
  const d = v => `<td>${v === null ? '<span aria-hidden="true">–</span><span class="sr-only">nem mérhető össze</span>' : chip(v, 'százalékpont')}</td>`;
  return `
      <table class="ex-cmp">
        <caption class="sr-only">Az utolsó kitöltések területenként</caption>
        <thead><tr><th scope="col">Kitöltés</th>${ex.areas.map(a => `<th scope="col">${escHtml(a.short)}</th>`).join('')}<th scope="col">Összes</th></tr></thead>
        <tbody>${rows}</tbody>
        ${change ? `<tfoot><tr><th scope="row">Változás<small>előző ${last.examMode ? 'vizsga' : 'gyakorló'} óta</small></th>${change.areas.map(d).join('')}${d(change.total)}</tr></tfoot>` : ''}
      </table>`;
}

/* ── Felkészültség ────────────────────────────────────────── */

const LEVELS = [['practice', 'Még gyakorolni kell'], ['near', 'Közel vagy'], ['ready', 'Felkészült']];
const next = level => READY_LEVELS[level === 'practice' ? 0 : 1];

export function readinessHtml(ex, attempts) {
  const r = examReadiness(ex, attempts);
  if (!r.level) {
    return `<p class="pf-text">Még nincs becslés. Ehhez legalább egy teljes, vizsga-módú kitöltés kell, amelyben mind a három terület mért.${ex.voice ? '' : ' A hallás hanganyaga még készül, ezért ilyen kitöltés egyelőre nem lehetséges.'}</p>
      <p class="pf-text ex-ready-src">Amit majd itt látsz, az is becslés lesz, nem hivatalos JLPT-pontszám.</p>`;
  }
  const [, all, each] = next(r.level);
  const low = r.areas.filter(a => a.pct < each).map(a => lower(a.title)).join(', ');
  return `
      <ol class="ex-ready" aria-label="Becsült felkészültség">${LEVELS.map(([id, name]) => `<li${id === r.level ? ' class="is-on" aria-current="true"' : ''}>${name}</li>`).join('')}</ol>
      <p class="pf-text">Összesen <b>${r.pct}%</b>: ${r.areas.map(a => `${lower(a.title)} ${a.pct}%`).join(', ')}.${r.level === 'ready' ? '' : ` A következő fokozathoz összesen ${all}% kell, és minden területen ${each}%${low ? ` (ez alatt: ${low})` : ''}.`}</p>
      <p class="pf-text ex-ready-src">${ESTIMATE} ${r.used.length > 1 ? `Az utolsó ${r.used.length} teljes, vizsga-módú kitöltésedből készült` : 'Egyetlen teljes, vizsga-módú kitöltésből készült, ezért bizonytalan'} (${r.used.map(a => day(a.ts)).join(', ')}). A kérdéssor egyelőre mindig ugyanaz, ezért az ismételt kitöltésnél az is számít, mire emlékszel.</p>`;
}

/* ── Gyenge szavak és szerkezetek ─────────────────────────── */

const wordRow = ({ src, n }) => {
  const w = appData.japanese.words.find(x => x.en === src);
  return w && { n, open: `openWordInfo(${jsArg(w.id)})`, main: escHtml(w.kanji || w.en), kana: w.kanji ? escHtml(w.en) : '', hu: escHtml(w.hu) };
};
const grammarRow = ({ src, n }) => {
  const [id] = src.split(':', 1);
  const points = GRAMMAR_N3.find(t => t.id === id)?.points || [];
  const step = points.findIndex(p => `${id}:${kanjiView(p.pattern)}` === src);
  return step < 0 ? null : { n, open: `openGrammar(${jsArg(N3_PREFIX + id)}, ${step})`, main: ja(points[step].pattern), kana: '', hu: escHtml(points[step].name) };
};
const weakItem = r => `<li><button type="button" class="ex-weak-item" onclick="${r.open}"><span class="ex-weak-ja" lang="ja">${r.main}${r.kana ? ` <small>${r.kana}</small>` : ''}</span><span class="ex-weak-hu">${r.hu}</span>${r.n > 1 ? `<span class="ex-weak-n" aria-label="${r.n} kitöltésben hibás">${r.n}×</span>` : ''}</button></li>`;
const weakGroup = (name, one, rows) => (!rows.length ? '' : `
      <h3 class="ex-weak-h">${name} <span>${rows.length}</span></h3>
      <ul class="lt-list">${rows.slice(0, ROWS).map(weakItem).join('')}</ul>${rows.length > ROWS ? `
      <details class="ex-weak-more"><summary>További ${rows.length - ROWS} ${one}</summary><ul class="lt-list">${rows.slice(ROWS).map(weakItem).join('')}</ul></details>` : ''}`);

// attempts: a dolgozat kitöltései (az utolsó három számít), vagy egyetlen kitöltés a listában. A betöltetlen bank nélkül egy mondat
export function weakHtml(ex, attempts) {
  const misses = examMisses(ex, attempts);
  if (!misses.ids.length) return '<p class="pf-text">Nincs hibás válasz.</p>';
  if (!loadedBank()) return '<p class="pf-text">A lista a vizsga kérdéseinek letöltése után látszik.</p>';
  const all = examWeakSources(loadedBank(), misses);
  const words = all.filter(x => x.type === 'word').map(wordRow).filter(Boolean);
  const points = all.filter(x => x.type === 'grammar').map(grammarRow).filter(Boolean);
  if (!words.length && !points.length) return '<p class="pf-text">A szavak és a nyelvtani szerkezetek kérdései között nincs hibás.</p>';
  const many = misses.of > 1;
  return `<p class="pf-text">${many ? `Az utolsó ${misses.of} kitöltés` : 'A kitöltés'} hibás válaszai szerint. Koppintásra megnyílik a magyarázat.${many && [...words, ...points].some(r => r.n > 1) ? ' A szám azt mutatja, hány kitöltésben volt hibás.' : ''}</p>${weakGroup('Szavak', 'szó', words)}${weakGroup('Nyelvtani szerkezetek', 'szerkezet', points)}`;
}
