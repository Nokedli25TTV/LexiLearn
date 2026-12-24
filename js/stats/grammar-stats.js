// LexiLearn – stats/grammar-stats.js (V13.146)
// A japán Statisztika „Nyelvtan és ragozás” kártyája: a nyelvtan gyakorlás és a ragozás gyakorló eredményei.
// Nyelvtan: N3 és Leckék (V13.148, korábban Dekiru) soronként (begyakorolt / gyakorolható szerkezet, a sáv a begyakorolt arány,
// alatta a pontosság), a legtöbbet rontott szerkezetek. Ragozás: a begyakorolt alakok, csoportonként a
// pontosság, a legtöbbet rontott ragozások. Mindkét listából „Gyakorlás ezekkel” kör indul, ami a
// Statisztikába tér vissza. Spanyolul a tartalmát a spanish/stats.js adja; más módban a kártya rejtve.
import { currentMode } from '../core/state.js';
import { modeInfo } from '../core/modes.js';
import { escHtml } from '../core/util.js';
import { conjStatsSummary, practiceConjIds } from '../conj/practice.js';
import { grammarStatsSummary, practiceGrammarIds } from '../features/grammar-practice.js';
import { grammarTextHtml, patternHtml } from '../features/grammar.js';
import { spanishGrammarStats } from '../spanish/stats.js';
import { setText, vizEmpty } from './view.js';

let _grammarIds = [];
let _conjIds = [];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function perfRow(name, sub, ratio, right) {
  return `
    <div class="perf-row">
      <span class="perf-name">${name}<small>${sub}</small></span>
      <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${ratio})"></span></span>
      <span class="perf-pct">${right}</span>
    </div>`;
}

function grammarHtml(g) {
  if (!g.answers) return `<p class="lt-note">Még nincs nyelvtani válasz. A Nyelvtan képernyőn vagy egy lecke végén indíthatsz kört.</p>`;
  const row = (label, x) => perfRow(label, `${x.mastered} / ${x.total} begyakorolt`, x.total ? x.mastered / x.total : 0, `${pct(x.mastered, x.total)}%`);
  const c = g.n3.c + g.dekiru.c;
  _grammarIds = g.hardest.map(h => h.id);
  const hard = g.hardest.length ? `
    <h3 class="detail-title gst-sub">Legtöbbet rontott szerkezetek</h3>
    <ol class="hw-list">${g.hardest.map(h => `
      <li class="hw-row">
        <span class="hw-main"><b lang="ja">${patternHtml(h.p.pattern)}</b><span>${grammarTextHtml(h.p.name)}</span></span>
        <span class="hw-side"><b>${h.w}</b> hiba · ${pct(h.c, h.c + h.w)}%</span>
      </li>`).join('')}
    </ol>
    <button type="button" class="hw-practice" onclick="practiceHardestGrammar()">Gyakorlás ezekkel · ${g.hardest.length} szerkezet</button>` : '';
  return `<p class="gst-line">Pontosság: <b>${pct(c, g.answers)}%</b> · ${g.answers} válasz</p>${row('N3', g.n3)}${row('Leckék', g.dekiru)}${hard}`;
}

function conjHtml(c) {
  if (!c.answers) return `<p class="lt-note">Még nincs ragozási válasz. A Gyakorlás fülön a Ragozás sorából indíthatsz kört.</p>`;
  _conjIds = c.hardest.map(h => h.id);
  const rows = c.groups.map(g => perfRow(escHtml(g.name), `${g.c + g.w} válasz`, (g.c / (g.c + g.w)) || 0, `${pct(g.c, g.c + g.w)}%`)).join('');
  const hard = c.hardest.length ? `
    <h3 class="detail-title gst-sub">Legtöbbet rontott ragozások</h3>
    <ol class="hw-list">${c.hardest.map(h => `
      <li class="hw-row">
        <span class="hw-main"><b lang="ja">${escHtml(h.base)} → ${escHtml(h.right)}</b><span>${escHtml(h.label)}</span></span>
        <span class="hw-side"><b>${h.w}</b> hiba · ${pct(h.c, h.c + h.w)}%</span>
      </li>`).join('')}
    </ol>
    <button type="button" class="hw-practice" onclick="practiceHardestConj()">Gyakorlás ezekkel · ${c.hardest.length} alak</button>` : '';
  return `<p class="gst-line"><b>${c.mastered}</b> alak begyakorolt (3 egymás után helyes)</p>${rows}${hard}`;
}

function renderGrammarStatsCard() {
  const card = document.getElementById('grammar-stats-card');
  const host = document.getElementById('grammar-stats');
  if (!card || !host) return;
  card.hidden = !modeInfo(currentMode)?.modules;
  if (card.hidden) return;
  if (currentMode === 'spanish') {
    const es = spanishGrammarStats();
    setText('viz-gram-note', es.note || '');
    host.innerHTML = es.empty ? vizEmpty(es.empty) : es.html;
    return;
  }
  const g = grammarStatsSummary();
  const c = conjStatsSummary();
  if (!g.answers && !c.answers) {
    setText('viz-gram-note', '');
    host.innerHTML = vizEmpty('Még nincs nyelvtani vagy ragozási válasz. A Gyakorlás fülön a Nyelvtan és a Ragozás sorából indíthatsz kört.');
    return;
  }
  setText('viz-gram-note', 'A gyakorlás eredményei; begyakorolt: 3 egymás utáni helyes válasz.');
  host.innerHTML = `
    <div class="gst-grid">
      <section class="gst-col" aria-labelledby="gst-grammar"><h3 class="gst-title" id="gst-grammar">Nyelvtan</h3>${grammarHtml(g)}</section>
      <section class="gst-col" aria-labelledby="gst-conj"><h3 class="gst-title" id="gst-conj">Ragozás</h3>${conjHtml(c)}</section>
    </div>`;
}

function practiceHardestGrammar() { practiceGrammarIds(_grammarIds); }
function practiceHardestConj() { practiceConjIds(_conjIds); }

if (typeof document !== 'undefined') {
  document.addEventListener('lexi:es-course', () => { if (document.body.dataset.screen === 'stats' && currentMode === 'spanish') renderGrammarStatsCard(); });
}

export { practiceHardestConj, practiceHardestGrammar, renderGrammarStatsCard };
