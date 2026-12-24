// LexiLearn – tanulási állapot és ismétlési sor átlátható kezelése.
import { fmtDay, fmtDayLong, fmtDuration, fmtNum, lastNDays, todayKey } from '../core/dates.js';
import { hasText } from '../core/merge.js';
import { langOfMode, modeInfo } from '../core/modes.js';
import { appData, currentMode, srcLang, state, unitOf } from '../core/state.js';
import { saveSettings, saveWords } from '../core/storage.js';
import { escHtml, jsArg } from '../core/util.js';
import { LEVELS, TARGETS, introducedDate, isLearnedWord, isLearningWord, isMatureWord, isPracticeLearned, isStartedWord, srsInterval } from '../goal/jlpt.js';
import { getDailyGoal } from '../habit/goal.js';
import { renderHome } from '../habit/home.js';
import { daysBetween, seedMissing, seedPracticeBacklog, shiftKey } from '../srs/schedule.js';
import { activityLevel, buildDailyIndex } from '../stats/model.js';

const modal = () => document.getElementById('learning-inspector-modal');
const lessonText = w => {
  const lessons = (Array.isArray(w.lesson) ? w.lesson : [w.lesson])
    .map(Number).filter(n => Number.isFinite(n) && n >= 1).sort((a, b) => a - b);
  const course = langOfMode(currentMode) === 'japanese' ? 'Dekiru' : modeInfo(currentMode).lessonName;
  return lessons.length ? `${course} ${lessons.join(', ')}. lecke` : 'Saját szó';
};
const sourceText = w => w.stats?.learnedAt
  ? `Napi tanulás · ${fmtDay(w.stats.learnedAt)}`
  : w.stats?.practiceLearnedAt ? `Gyakorlás · ${fmtDay(w.stats.practiceLearnedAt)}`
  : isPracticeLearned(w) ? 'Gyakorlásban legalább 5× helyes (régi szabály)'
  : w.stats?.introducedAt ? `Tanulás alatt · ${fmtDay(w.stats.introducedAt)} óta` : 'Még nem tanult';

function showInspector(title, subtitle, html) {
  const host = modal();
  if (!host) return;
  const titleEl = document.getElementById('learning-inspector-title');
  const subEl = document.getElementById('learning-inspector-sub');
  const body = document.getElementById('learning-inspector-body');
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = subtitle;
  if (body) body.innerHTML = html;
  host.classList.add('open');
}

function wordIdentity(w, mode = currentMode) {
  const detail = mode === 'japanese' && w.romaji ? `${w.hu} · ${w.romaji}` : w.hu;
  return `<span class="inspect-word"><b${srcLang()}>${escHtml(w.en)}</b><small>${escHtml(detail)}</small></span>`;
}

function reviewWhen(w, today) {
  const due = w.stats.srs.due;
  const delta = daysBetween(today, due);
  if (delta < 0) return `${Math.abs(delta)} napja esedékes`;
  if (delta === 0) return 'Ma esedékes';
  if (delta === 1) return 'Holnap esedékes';
  return `${fmtDay(due)} esedékes`;
}

function reviewRow(w, today) {
  return `<li class="inspect-row">
    <div class="inspect-row-main">
      ${wordIdentity(w)}
      <span class="inspect-meta">${escHtml(lessonText(w))} · ${escHtml(reviewWhen(w, today))}</span>
      <span class="inspect-reason">Azért van itt, mert ${introducedDate(w) ? 'a napi tanulásban elkezdted' : 'a gyakorlásban megtanultad'}.</span>
    </div>
    <div class="inspect-actions">
      <button class="btn btn-outline btn-sm" onclick="postponeReviewWord(${jsArg(w.id)}, 1)">Holnapra</button>
      <button class="btn btn-outline btn-sm" onclick="postponeReviewWord(${jsArg(w.id)}, 7)">+7 nap</button>
      <button class="btn btn-ghost btn-sm" onclick="suspendReviewWord(${jsArg(w.id)})">Eltávolítás</button>
    </div>
  </li>`;
}

function suspendedRow(w) {
  return `<li class="inspect-row is-muted">
    <div class="inspect-row-main">${wordIdentity(w)}<span class="inspect-meta">${escHtml(lessonText(w))} · szüneteltetve</span></div>
    <button class="btn btn-outline btn-sm" onclick="restoreReviewWord(${jsArg(w.id)})">Visszaállítás</button>
  </li>`;
}

function openReviewQueue() {
  const today = todayKey();
  const active = state.words.filter(w => w.stats?.srs && hasText(w))
    .sort((a, b) => a.stats.srs.due.localeCompare(b.stats.srs.due) || String(a.id).localeCompare(String(b.id)));
  const suspended = state.words.filter(w => w.stats?.srsSuspended && hasText(w))
    .sort((a, b) => String(a.en).localeCompare(String(b.en), 'hu'));
  const due = active.filter(w => w.stats.srs.due <= today).length;
  const activeHtml = active.length
    ? `<ul class="inspect-list">${active.map(w => reviewRow(w, today)).join('')}</ul>`
    : '<p class="inspect-empty">Nincs aktív ismétlőkártya.</p>';
  const suspendedHtml = suspended.length
    ? `<details class="inspect-suspended"><summary>Szüneteltetett kártyák (${fmtNum(suspended.length)})</summary><ul class="inspect-list">${suspended.map(suspendedRow).join('')}</ul></details>`
    : '';
  const reverse = state.words.filter(w => w.stats?.srsRev).length; // V13.31: a fordított kártyák külön ütemezéssel
  showInspector('Ismétlési sor', `${due} ma esedékes · ${active.length} aktív kártya${reverse ? ` · ${reverse} fordított` : ''}`, activeHtml + suspendedHtml);
}

function afterReviewChange(message) {
  saveWords();
  renderHome();
  if (document.body.dataset.screen === 'stats' && window.renderStats) window.renderStats();
  openReviewQueue();
  if (window.showToast) window.showToast(message);
}

function postponeReviewWord(id, days) {
  const w = state.words.find(word => word.id === id);
  if (!w?.stats?.srs) return;
  w.stats.srs.due = shiftKey(todayKey(), days);
  afterReviewChange(days === 1 ? 'A kártya holnapra halasztva.' : 'A kártya egy héttel elhalasztva.');
}

function suspendReviewWord(id) {
  const w = state.words.find(word => word.id === id);
  if (!w?.stats?.srs) return;
  delete w.stats.srs;
  w.stats.srsSuspended = true;
  afterReviewChange('A kártya kikerült az ismétlési sorból.');
}

function restoreReviewWord(id) {
  const w = state.words.find(word => word.id === id);
  if (!w?.stats?.srsSuspended) return;
  delete w.stats.srsSuspended;
  if (!seedMissing([w])) seedPracticeBacklog([w]); // V13.27: a gyakorlásból megtanult szó kártyája is visszajöhet
  afterReviewChange('Az ismétlőkártya visszaállítva.');
}

const INSPECTORS = {
  learned: ['JLPT-haladásba számító megtanult szavak', w => LEVELS.includes(w.diff) && isLearnedWord(w)],
  learnedAll: ['Megtanult', w => isLearnedWord(w)], // V13.24: Radikál-útvonal (a radikálok nem JLPT-szintűek)
  dailyJlpt: ['JLPT-haladás: ismétléssel megtanult', w => LEVELS.includes(w.diff) && !!w.stats?.learnedAt],
  practiceJlpt: ['JLPT-haladás: gyakorlásban megtanult', w => LEVELS.includes(w.diff) && !w.stats?.learnedAt && isPracticeLearned(w)],
  reviewJlpt: ['JLPT-haladás: aktív ismétlés', w => LEVELS.includes(w.diff) && !!w.stats?.srs],
  matureJlpt: ['JLPT-haladás: rögzült', w => LEVELS.includes(w.diff) && isMatureWord(w)],
  daily: ['Ismétléssel megtanult', w => !!w.stats?.learnedAt],
  practice: ['Gyakorlásban megtanult', w => !w.stats?.learnedAt && isPracticeLearned(w)],
  review: ['Aktív ismétlőkártyák', w => !!w.stats?.srs],
  learning: ['Tanulás alatt', w => isLearningWord(w)], // V13.27: elkezdve, még nem megtanult
  fresh: ['Ismerkedés', w => isStartedWord(w) && srsInterval(w) < 7],
  practicing: ['Gyakorlás alatt', w => isStartedWord(w) && srsInterval(w) >= 7 && srsInterval(w) < 21],
  mature: ['Rögzült szavak', w => isMatureWord(w)],
  notStarted: ['Még nem tanult', w => !isStartedWord(w)],
  // V13.20: a még nem megtanult szavak az 5 egymás utáni helyes felé (Statisztika: Úton a megtanuláshoz)
  ...Object.fromEntries([1, 2, 3, 4].map(n => [`streak${n}`, [`${n}/5 egymás után helyes`,
    w => !isLearnedWord(w) && Math.min(w.stats?.streak || 0, 4) === n]]))
};

function openWordInspector(kind, mode = currentMode) {
  const [title, predicate] = INSPECTORS[kind] || INSPECTORS.daily;
  const selectedMode = appData[mode] ? mode : currentMode;
  // V13.19: a gyakorlásból megtanultak a legfrissebb elöl (a dátumukkal), a többi betűrendben
  const byRecent = kind === 'practice' || kind === 'practiceJlpt';
  const isStreak = kind.startsWith('streak');
  const recency = w => (isStreak ? String(w.stats?.lastAttempt || 0).padStart(15, '0') : w.stats?.practiceLearnedAt || '');
  const words = appData[selectedMode].words.filter(w => hasText(w) && predicate(w)).sort((a, b) =>
    (byRecent || isStreak ? recency(b).localeCompare(recency(a)) : 0) || String(a.en).localeCompare(String(b.en), 'hu'));
  const shown = words.slice(0, 500);
  const rows = shown.map(w => {
    const attempts = (w.stats?.totalCorrect || 0) + (w.stats?.totalWrong || 0);
    const accuracy = attempts ? `${Math.round((w.stats.totalCorrect || 0) / attempts * 100)}%` : 'nincs kvízadat';
    const interval = srsInterval(w);
    return `<li class="inspect-row inspect-word-row">
      <div class="inspect-row-main">${wordIdentity(w, selectedMode)}
        <span class="inspect-meta">${escHtml(lessonText(w))} · ${escHtml(sourceText(w))}</span>
      </div>
      <span class="inspect-side">${isStreak ? `${Math.min(w.stats?.streak || 0, 4)}/5 · ${accuracy}` : interval ? `${interval} napos köz` : accuracy}</span>
    </li>`;
  }).join('');
  const more = words.length > shown.length ? `<p class="inspect-limit">Az első ${shown.length} szó látható.</p>` : '';
  // V13.32: egy koppintással a Gyakorlás fülre, a lista minden szava kijelölve (ne kelljen egyesével kikeresni)
  _inspected = { mode: selectedMode, ids: words.map(w => w.id) };
  const practice = words.length
    ? `<div class="inspector-actions"><button class="inspector-practice" onclick="practiceInspected()">Gyakorlás ezekkel · ${fmtNum(words.length)} ${unitOf(selectedMode)}</button></div>`
    : '';
  showInspector(title, `${fmtNum(words.length)} ${unitOf(selectedMode)}`,
    words.length ? `<ul class="inspect-list">${rows}</ul>${more}${practice}` : '<p class="inspect-empty">Ebben a csoportban még nincs szó.</p>');
}

let _inspected = null;
// A legutóbb megnyitott szólista szavai kijelölve a Gyakorlás fülön; a típust és a kérdésszámot a dokkban választod
function practiceInspected() {
  if (!_inspected || !_inspected.ids.length) return;
  const { mode, ids } = _inspected;
  if (mode !== currentMode && window.setMode) window.setMode(mode);
  state.selectedIds = new Set(ids);
  saveSettings();
  if (window.closeModal) window.closeModal('learning-inspector-modal');
  else modal()?.classList.remove('open');
  if (window.showScreen) window.showScreen('dashboard');
  if (window.showToast) window.showToast(`${fmtNum(ids.length)} ${unitOf(mode)} kijelölve. Válassz típust, és indíthatod.`);
}

function dailyDetailRow(key, entry) {
  const answers = (entry?.a || 0) + (entry?.k || 0) + (entry?.g || 0);
  return `<li class="inspect-row inspect-day-row">
    <div class="inspect-row-main"><b>${escHtml(fmtDayLong(key))}</b><span class="inspect-meta">${escHtml(answers)} válasz · ${escHtml(entry?.n || 0)} új szó</span></div>
    <span class="inspect-side">${fmtDuration(entry?.s || 0)}</span>
  </li>`;
}

function openStatsBreakdown(kind) {
  const idx = buildDailyIndex(), goal = getDailyGoal();
  const config = kind === 'focus'
    ? { title: 'Fókuszált idő napi bontásban', days: 14, filter: e => (e?.s || 0) > 0 }
    : kind === 'consistency'
      ? { title: 'Konzisztencia napi bontásban', days: 30, filter: e => activityLevel(e, goal) > 0 }
      : { title: 'Aktív napok az elmúlt 30 napban', days: 30, filter: e => activityLevel(e, goal) > 0 };
  const days = lastNDays(config.days).reverse();
  const shown = days.filter(key => config.filter(idx[key]));
  const totalFocus = shown.reduce((sum, key) => sum + (idx[key]?.s || 0), 0);
  const subtitle = kind === 'focus' ? `${fmtDuration(totalFocus)} összesen az aktív napokon` : `${shown.length} aktív nap`;
  showInspector(config.title, subtitle, shown.length
    ? `<ul class="inspect-list">${shown.map(key => dailyDetailRow(key, idx[key])).join('')}</ul>`
    : '<p class="inspect-empty">Ebben az időszakban még nincs rögzített aktivitás.</p>');
}

function openStatsExplanation(mode = currentMode) {
  const selectedMode = langOfMode(mode) === 'japanese' ? mode : 'japanese'; // a JLPT-haladás magyarázata: más nyelvnél is a japáné
  const words = appData[selectedMode].words;
  const inScope = words.filter(w => LEVELS.includes(w.diff));
  const daily = inScope.filter(w => !!w.stats?.learnedAt);
  const practice = inScope.filter(w => !w.stats?.learnedAt && isPracticeLearned(w));
  const learned = inScope.filter(isLearnedWord);
  const learning = inScope.filter(isLearningWord);
  const review = inScope.filter(w => !!w.stats?.srs);
  const suspended = inScope.filter(w => !!w.stats?.srsSuspended);
  const mature = inScope.filter(isMatureWord);
  const target = TARGETS[selectedMode === 'kanji' ? 'kanji' : 'words'].N3;
  const unit = selectedMode === 'kanji' ? 'kandzsi' : 'szó';
  const row = (label, value, note, kind) => `<button class="calc-row"${kind ? ` onclick="openWordInspector('${kind}', '${selectedMode}')"` : ''}>
    <span><b>${escHtml(label)}</b><small>${escHtml(note)}</small></span><strong>${fmtNum(value)}</strong>
  </button>`;
  showInspector('Hogyan számoljuk a haladást?', `JLPT N5–N3 · ${selectedMode === 'kanji' ? 'kandzsi' : 'szókincs'}`, `
    <div class="calc-equation"><b>${fmtNum(daily.length)}</b> ismétléssel <span>+</span> <b>${fmtNum(practice.length)}</b> gyakorlásban <span>=</span> <strong>${fmtNum(learned.length)} / ${fmtNum(target)}</strong></div>
    <p class="inspect-explain">A napi tanulás „Tudom” gombja csak elkezdi a szót (Tanulás alatt), ismétlésre még nem kerül. Egy ${unit} akkor számít megtanultnak, ha a klasszikus, gépelős, mondat-kiegészítő és hallás gyakorlatokban ötször egymás után helyesen válaszoltál rá (egy hiba újraindítja a számolást); ekkor kerül az ismétlésbe. A V13.97 előtt két sikeres ismétléssel megtanultak megmaradnak. Ugyanaz a ${unit} csak egyszer számít.</p>
    <div class="calc-list">
      ${row('Ismétléssel megtanult', daily.length, 'V13.97 előtt, két sikeres ismétléssel', 'dailyJlpt')}
      ${row('Gyakorlásban megtanult', practice.length, '5 helyes válasz egymás után', 'practiceJlpt')}
      ${row('JLPT-haladás összesen', learned.length, `A cél ${fmtNum(target)} ${unit}`, 'learned')}
      ${row('Tanulás alatt', learning.length, 'Elkezdve, még nem számít bele és nincs ismétlésben', 'learning')}
      ${row('Aktív ismétlés', review.length, 'Van SRS-időpontja', 'reviewJlpt')}
      ${row('Szüneteltetett ismétlés', suspended.length, 'Megtanult, de nincs a sorban')}
      ${row('Rögzült', mature.length, 'Legalább 21 napos ismétlési köz', 'matureJlpt')}
    </div>`);
}

export { practiceInspected, openReviewQueue, openStatsBreakdown, openStatsExplanation, openWordInspector, postponeReviewWord, restoreReviewWord, suspendReviewWord };
