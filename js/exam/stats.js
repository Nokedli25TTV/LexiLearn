// LexiLearn – exam/stats.js (V13.165)
// A Statisztika „Dolgozatok” füle japán módban, a NihonCore statisztika Dolgozatok lapjából:
//   · Mutatók: a kitöltések száma, a megírt dolgozatok (a 14-ből), a sikeresek (legalább egyszer 60%-tól), az átlag.
//   · Ezeket érdemes átismételni: dolgozatonként a legutóbbi kitöltés leckénkénti eredményéből a gyenge leckék
//     (legalább két kérdés, 60% alatt, a leggyengébb elöl, legfeljebb nyolc); a leckére koppintva megnyílik.
//   · Dolgozatonként (a megírtak, a dolgozatok sorrendjében): a legjobb, a legutóbbi és a változás az első óta;
//     az utolsó 12 kitöltés vonala (a 60%-os határral, pontonként súgóval), a legutóbbi kitöltés részenként, az
//     utolsó hat kitöltés, Megírom újra.
//   · LL-037, az N3 kártyája: területenként, a becsült felkészültséggel és a kitöltések összehasonlító táblázatával. A mutatókba, a vonalba és
//     a legjobb eredménybe csak a teljes kitöltés számít (exam/score.js). A rejtett dolgozat kitöltései sehol nem jelennek meg.
//   · A még meg nem írt dolgozatok (a lobbijukra visznek). Kitöltés nélkül: üres állapot, A dolgozatokhoz.
// Az adat a japán globalStats.exams (a dolgozatok kitöltései), ugyanaz, amit a dolgozat eredménye és lobbija mutat.
import { escHtml, jsStr } from '../core/util.js';
import { hideVizTip, showVizTip } from '../stats/view.js';
import { EXAM_PASS, EXAM_SECTIONS, EXAM_SEC_ORDER, examLessonName, examPct, examsShown } from './engine.js';
import { examBest, examChange, examHasAreas, examScore } from './score.js';
import { areasHtml, compareHtml, examAttempts, readinessHtml } from './score-view.js';

const PASS100 = EXAM_PASS * 100;
const pad = n => String(n).padStart(2, '0');
const day = ts => { const d = new Date(ts); return `${d.getFullYear()}. ${pad(d.getMonth() + 1)}. ${pad(d.getDate())}.`; };
const dayShort = ts => { const d = new Date(ts); return `${pad(d.getMonth() + 1)}. ${pad(d.getDate())}.`; };
const clock = ms => { const s = Math.max(0, Math.round((ms || 0) / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

// Az utolsó 12 kitöltés vonala: 0–100%, a 60%-os határ; az x a kitöltés sorszáma (nem az idő). mine: a kitöltések a százalékukkal (pct)
function trendSvg(mine, W) {
  const pts = mine.slice(-12);
  const H = 150;
  const m = { l: 40, r: 44, t: 12, b: 26 };
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  const x = i => m.l + (pts.length > 1 ? pw * i / (pts.length - 1) : pw / 2);
  const y = v => m.t + ph * (1 - v / 100);
  const grid = [0, 100].map(v => `
      <line class="viz-grid" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/>
      <text class="viz-axis-label" x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')
    + `<line class="viz-ref" x1="${m.l}" x2="${W - m.r}" y1="${y(PASS100)}" y2="${y(PASS100)}"/>
      <text class="viz-ref-label" x="${m.l - 8}" y="${y(PASS100) + 4}" text-anchor="end">${PASS100}%</text>`;
  const d = pts.map((a, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(a.pct).toFixed(1)}`).join(' ');
  const dots = pts.map((a, i) => `<circle class="viz-dot" cx="${x(i).toFixed(1)}" cy="${y(a.pct).toFixed(1)}" r="4"/>`).join('');
  const last = pts.length - 1;
  const first = pts[0];
  const lastA = pts[last];
  return `
    <svg class="exs-trend" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escHtml(`Az utolsó ${pts.length} kitöltés eredménye: ${pts.map(a => a.pct).join('%, ')}%`)}">
      ${grid}
      <path class="viz-line" d="${d}"/>${dots}
      <text class="viz-value-label" x="${x(last) + 9}" y="${y(lastA.pct) + 4}">${lastA.pct}%</text>
      <text class="viz-axis-label" x="${x(0)}" y="${H - 6}" text-anchor="start">${dayShort(first.ts)}</text>
      <text class="viz-axis-label" x="${x(last)}" y="${H - 6}" text-anchor="end">${dayShort(lastA.ts)}</text>
      <line class="viz-crosshair" x1="0" x2="0" y1="${m.t}" y2="${m.t + ph}" visibility="hidden"/>
      <rect class="viz-hit" x="${m.l - 10}" y="${m.t}" width="${pw + 20}" height="${ph}"/>
    </svg>`;
}
// a súgó: a legközelebbi kitöltés eredménye, napja és módja
function bindTrend(svg, mine, W) {
  const pts = mine.slice(-12);
  const m = { l: 40, r: 44 };
  const pw = W - m.l - m.r;
  const cross = svg.querySelector('.viz-crosshair');
  const hit = svg.querySelector('.viz-hit');
  if (!cross || !hit) return;
  const onMove = e => {
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / (r.width || W));
    const i = pts.length > 1 ? Math.max(0, Math.min(pts.length - 1, Math.round((px - m.l) / pw * (pts.length - 1)))) : 0;
    const a = pts[i];
    const cx = m.l + (pts.length > 1 ? pw * i / (pts.length - 1) : pw / 2);
    cross.setAttribute('x1', cx);
    cross.setAttribute('x2', cx);
    cross.setAttribute('visibility', 'visible');
    showVizTip(e.clientX, e.clientY, [`${a.pct}%`, day(a.ts), `${a.correct} / ${a.total} · ${a.examMode ? 'vizsga-mód' : 'gyakorló mód'}${a.timeUp ? ' · lejárt' : ''}`]);
  };
  const onLeave = () => { cross.setAttribute('visibility', 'hidden'); hideVizTip(); };
  hit.addEventListener('pointermove', onMove);
  hit.addEventListener('pointerdown', onMove);
  hit.addEventListener('pointerleave', onLeave);
}

const secRow = (name, v) => {
  const q = examPct(v[0], v[1]);
  return `
          <div class="perf-row ex-bar${q >= PASS100 ? ' is-ok' : ''}">
            <span class="perf-name"><span>${name}</span></span>
            <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${v[1] ? v[0] / v[1] : 0})"></span></span>
            <span class="perf-pct">${v[0]} / ${v[1]}</span>
          </div>`;
};

// A területekre bontott dolgozat kártyája. mine: a kitöltései, full: közülük a teljesek; a vonal és a legjobb csak az utóbbiakból készül
function areaCard(d, mine, full, W) {
  const { best, passed } = examBest(d, mine);
  const last = mine.at(-1);
  return `
      <section class="viz-card exs-card is-big" data-exam="${escHtml(d.id)}" aria-labelledby="exs-t-${escHtml(d.id)}">
        <header class="exs-head">
          <span class="ex-glyph" lang="ja" aria-hidden="true">${escHtml(d.glyph)}</span>
          <div class="exs-titles">
            <h3 class="viz-title" id="exs-t-${escHtml(d.id)}">${escHtml(d.title)}</h3>
            <p class="viz-note">${mine.length} kitöltés · ${full.length ? `${full.length} teljes vizsga, a legjobb ${best}%` : 'teljes vizsga még nincs köztük'}</p>
          </div>
          <span class="exs-best${passed ? ' is-ok' : ''}" aria-label="${full.length ? `Legjobb teljes vizsga: ${best}%` : 'Teljes vizsga még nincs'}">${full.length ? `${best}%` : '–'}</span>
        </header>
        ${full.length >= 2 ? `<div class="exs-chart">${trendSvg(full, W)}</div>` : ''}
        <h4 class="detail-title">A legutóbbi kitöltés területenként</h4>
        ${areasHtml(d, last, examChange(d, mine, last))}
        <h4 class="detail-title">Becsült felkészültség</h4>
        ${readinessHtml(d, mine)}
        <h4 class="detail-title">Kitöltések</h4>
        ${compareHtml(d, mine)}
        <button type="button" class="btn-quiet exs-again" onclick="openExam('${d.id}')">A próbavizsga lapja</button>
      </section>`;
}

function renderExamStats() {
  const host = document.getElementById('exam-stats');
  if (!host) return;
  const defs = examsShown();
  const shown = new Map(defs.map(d => [d.id, d]));
  const atts = examAttempts().filter(a => shown.has(a.exam)).map(a => ({ ...a, pct: examScore(shown.get(a.exam), a).pct }));
  if (!atts.length) {
    host.innerHTML = `
      <div class="exs-empty">
        <span class="ex-glyph is-lg" lang="ja" aria-hidden="true">試</span>
        <p class="exs-empty-title">Még nem írtál dolgozatot.</p>
        <p class="viz-empty">Négy leckénként egy kis teszt, tizenkét leckénként egy nagy dolgozat, a két könyv végén egy-egy próbavizsga vár: itt látod majd, hogyan sikerültek, és mennyit fejlődtél.</p>
        <button type="button" class="btn-quiet exs-go" onclick="openExamScreen()">A dolgozatokhoz</button>
      </div>`;
    return;
  }
  const byExam = {};
  atts.forEach(a => { (byExam[a.exam] = byExam[a.exam] || []).push(a); });
  const written = defs.filter(d => byExam[d.id]);
  const isFull = a => examScore(shown.get(a.exam), a).full;
  const whole = atts.filter(isFull);
  const avg = whole.length ? Math.round(whole.reduce((s, a) => s + a.pct, 0) / whole.length) : null;
  const passed = written.filter(d => examBest(d, byExam[d.id]).passed).length;

  // gyenge leckék: dolgozatonként a legutóbbi kitöltés leckénkénti eredményéből
  const agg = {};
  Object.keys(byExam).forEach(id => {
    const last = byExam[id][byExam[id].length - 1];
    Object.entries(last.lessons || {}).forEach(([l, v]) => { const t = agg[l] = agg[l] || [0, 0]; t[0] += v[0]; t[1] += v[1]; });
  });
  const weak = Object.keys(agg).filter(l => agg[l][1] >= 2 && agg[l][0] / agg[l][1] * 100 < PASS100)
    .sort((a, b) => agg[a][0] / agg[a][1] - agg[b][0] / agg[b][1]).slice(0, 8);

  const W = Math.max(260, Math.min(720, (host.clientWidth || 0) - 34));
  const cards = written.map(d => {
    const mine = byExam[d.id];
    const first = mine[0];
    const last = mine[mine.length - 1];
    if (examHasAreas(d)) return areaCard(d, mine, mine.filter(isFull), W);
    const { best, passed: ok } = examBest(d, mine);
    const diff = last.pct - first.pct;
    const secs = EXAM_SEC_ORDER.filter(s => last.sections?.[s]).map(s => secRow(EXAM_SECTIONS[s], last.sections[s])).join('');
    const rows = mine.slice(-6).reverse().map(a => `
            <li class="ex-att">
              <span class="ex-att-date">${day(a.ts)}</span>
              <span class="ex-att-mode">${a.examMode ? 'vizsga' : 'gyakorló'}</span>
              <span class="ex-att-time">${clock(a.durationMs)}${a.timeUp ? ' · lejárt' : ''}</span>
              <strong class="ex-att-score${examScore(d, a).passed ? ' is-ok' : ''}">${a.correct} / ${a.total} · ${a.pct}%</strong>
            </li>`).join('');
    return `
      <section class="viz-card exs-card${d.kind === 'quick' ? '' : ' is-big'}" data-exam="${escHtml(d.id)}" aria-labelledby="exs-t-${escHtml(d.id)}">
        <header class="exs-head">
          <span class="ex-glyph" lang="ja" aria-hidden="true">${escHtml(d.glyph)}</span>
          <div class="exs-titles">
            <h3 class="viz-title" id="exs-t-${escHtml(d.id)}">${escHtml(d.title)}</h3>
            <p class="viz-note">${mine.length} kitöltés · legjobb ${best}% · legutóbb ${last.pct}%${mine.length > 1 ? ` · az első óta ${diff > 0 ? '+' : ''}${diff} százalékpont` : ''}</p>
          </div>
          <span class="exs-best${ok ? ' is-ok' : ''}" aria-label="Legjobb: ${best}%">${best}%</span>
        </header>
        ${mine.length >= 2 ? `<div class="exs-chart">${trendSvg(mine, W)}</div>` : '<p class="viz-empty exs-one">Egy kitöltésed van: a fejlődés vonala a második után rajzolódik ki.</p>'}
        <h4 class="detail-title">A legutóbbi kitöltés részenként</h4>
        ${secs}
        <h4 class="detail-title">Kitöltések</h4>
        <ul class="ex-att-list">${rows}</ul>
        <button type="button" class="btn-quiet exs-again" onclick="openExam('${d.id}')">Megírom újra</button>
      </section>`;
  }).join('');
  const todo = defs.filter(d => !byExam[d.id]);

  host.innerHTML = `
    <div class="kpi-strip exs-kpis">
      <div class="kpi"><span class="kpi-label">Kitöltés</span><span class="kpi-value">${atts.length}</span><span class="kpi-sub">összesen</span></div>
      <div class="kpi"><span class="kpi-label">Megírt dolgozat</span><span class="kpi-value">${written.length}<span class="kpi-unit">/ ${defs.length}</span></span><span class="kpi-sub">legalább egyszer</span></div>
      <div class="kpi"><span class="kpi-label">Sikeres</span><span class="kpi-value">${passed}</span><span class="kpi-sub">${written.some(examHasAreas) ? 'legalább egyszer' : `${PASS100}%-tól, legalább egyszer`}</span></div>
      <div class="kpi"><span class="kpi-label">Átlagos eredmény</span><span class="kpi-value">${avg === null ? '–' : `${avg}%`}</span><span class="kpi-sub">${whole.length === atts.length ? 'az összes kitöltésből' : avg === null ? 'teljes kitöltés még nincs' : 'a teljes kitöltésekből'}</span></div>
    </div>
    ${weak.length ? `
    <section class="viz-card exs-weak" aria-labelledby="exs-weak-title">
      <header class="viz-head">
        <h3 class="viz-title" id="exs-weak-title">Ezeket érdemes átismételni</h3>
        <p class="viz-note">A dolgozatok legutóbbi kitöltései szerint ezekben a leckékben volt a legtöbb hiba. A leckére koppintva megnyílik.</p>
      </header>
      <div class="ex-lesson-grid">
        ${weak.map(l => `<button type="button" class="ex-lesson is-weak" onclick="openExamLesson(${jsStr(l)})" aria-label="${escHtml(`${examLessonName(l)}: ${agg[l][0]} / ${agg[l][1]}, megnyitás`)}"><span class="ex-lesson-name">${escHtml(examLessonName(l))}</span><span class="ex-lesson-val">${agg[l][0]} / ${agg[l][1]}</span></button>`).join('')}
      </div>
    </section>` : ''}
    ${cards}
    ${todo.length ? `
    <section class="viz-card exs-todo" aria-labelledby="exs-todo-title">
      <header class="viz-head"><h3 class="viz-title" id="exs-todo-title">Még meg nem írt dolgozatok</h3></header>
      <div class="exs-todo-list">
        ${todo.map(d => `<button type="button" class="exs-todo-link" onclick="openExam('${d.id}')"><span class="ex-glyph" lang="ja" aria-hidden="true">${escHtml(d.glyph)}</span><span>${escHtml(d.title)}</span></button>`).join('')}
      </div>
    </section>` : ''}`;
  host.querySelectorAll('.exs-card').forEach(card => {
    const svg = card.querySelector('svg.exs-trend');
    if (svg) bindTrend(svg, byExam[card.dataset.exam].filter(isFull), W);
  });
}

export { renderExamStats };
