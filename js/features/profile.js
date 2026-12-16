// LexiLearn – features/profile.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { currentMode, MODE_LABELS, state, unitOf } from '../core/state.js';
import { renderStorageInfo, saveStats } from '../core/storage.js';
import { REVIEW_BATCH_OPTIONS, REVIEW_STYLES, getDailyGoal, getReviewBatch, getReviewStyle } from '../habit/goal.js';
import { canMixWithMusic, isMixWithMusic, setMixWithMusic } from '../practice/tts.js';
import { renderReminder } from './reminder.js';
import { toggleViewportDebug } from '../ui/viewport-fix.js';
import { showToast } from '../ui/toast.js';

/* ── PROFIL ───────────────────────────────────────────── */
function renderProfile() {
  const goal = getDailyGoal();
  document.querySelectorAll('#goal-segmented [data-goal]').forEach(btn => {
    const isActive = Number(btn.dataset.goal) === goal;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });
  // V13.139: a napi cél és az ismétlés beállításai a szavas módokhoz tartoznak, Kana módban rejtve
  // V13.176: az Olvasmányok területen is rejtve
  document.querySelectorAll('[data-word-setting]').forEach(sec => { sec.hidden = currentMode === 'kana' || currentMode === 'reading'; });
  const modeLbl = document.getElementById('pf-goal-mode');
  if (modeLbl) modeLbl.textContent = MODE_LABELS[currentMode];
  renderReviewStyle();
  const batch = getReviewBatch();
  document.querySelectorAll('#review-segmented [data-batch]').forEach(btn => {
    const isActive = Number(btn.dataset.batch) === batch;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });
  const reviewLbl = document.getElementById('pf-review-mode');
  if (reviewLbl) reviewLbl.textContent = MODE_LABELS[currentMode];
  const sw = document.getElementById('theme-switch');
  if (sw) sw.setAttribute('aria-checked', document.documentElement.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
  renderMixAudio();
  renderReminder();
  const ver = document.getElementById('pf-version');
  if (ver) ver.textContent = `LexiLearn ${APP_VERSION}`;
  renderStorageInfo();
}

// V13.22: a futó verzió (a main.js ?v= paraméteréből, így nincs külön léptetendő hely)
const APP_VERSION = (() => {
  const main = document.querySelector('script[src*="js/main.js"]');
  const v = main && new URL(main.getAttribute('src'), location.href).searchParams.get('v');
  return v ? `v${v}` : 'fejlesztői változat';
})();

// Ötször egymás után a verziószámra koppintva: a képernyő-diagnosztika be/ki (hibakereséshez)
let _versionTaps = 0, _versionTapTimer = null;
function tapVersion() {
  _versionTaps++;
  clearTimeout(_versionTapTimer);
  _versionTapTimer = setTimeout(() => { _versionTaps = 0; }, 1500);
  if (_versionTaps < 5) return;
  _versionTaps = 0;
  showToast(toggleViewportDebug() ? 'Képernyő-diagnosztika bekapcsolva' : 'Képernyő-diagnosztika kikapcsolva');
}

// V13.18: egy ismétlési alkalom mérete (módonként, szinkronizált)
function setReviewBatch(n) {
  if (!REVIEW_BATCH_OPTIONS.includes(n)) return;
  state.globalStats.reviewBatch = n;
  saveStats();
  renderProfile();
  showToast(`Ismétlés (${MODE_LABELS[currentMode]}): egyszerre legfeljebb ${n} kártya`);
}

// V13.31: az ismétlés módja (módonként, szinkronizált)
const REVIEW_STYLE_TEXT = {
  type: 'Be kell írnod a jelentést. Az ékezet, a kis elírás és az írásjel nem számít, több jelentésből egy is elég. Ha mégis hibának venné, az „Elírás volt, tudtam” gombbal javíthatod.',
  choice: 'Négy lehetőség közül választasz. Gyorsabb, de a felismerés könnyebb, mint a felidézés.',
  self: 'Megnézed a jelentést, és te döntöd el, mennyire ment (Újra / Nehéz / Jó / Könnyű).',
  mixed: 'Kártyánként váltakozik a gépelés, a választás és az önértékelés.'
};
const REVIEW_STYLE_LABEL = { type: 'gépelés', choice: 'választós', self: 'önértékelés', mixed: 'vegyes' };
function renderReviewStyle() {
  const style = getReviewStyle();
  document.querySelectorAll('#review-style-segmented [data-style]').forEach(btn => {
    const isActive = btn.dataset.style === style;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });
  const mode = document.getElementById('pf-rstyle-mode');
  if (mode) mode.textContent = MODE_LABELS[currentMode];
  const text = document.getElementById('pf-rstyle-text');
  if (text) text.textContent = REVIEW_STYLE_TEXT[style];
}
function setReviewStyle(style) {
  if (!REVIEW_STYLES.includes(style)) return;
  state.globalStats.reviewStyle = style;
  saveStats();
  renderReviewStyle();
  showToast(`Ismétlés (${MODE_LABELS[currentMode]}): ${REVIEW_STYLE_LABEL[style]}`);
}

// V13.18: Zene mellett kapcsoló (csak ahol a böngésző ismeri az Audio Session API-t)
function renderMixAudio() {
  const sw = document.getElementById('mix-audio-switch');
  const note = document.getElementById('mix-audio-unsupported');
  const supported = canMixWithMusic();
  if (sw) {
    sw.hidden = !supported;
    sw.setAttribute('aria-checked', supported && isMixWithMusic() ? 'true' : 'false');
  }
  if (note) note.hidden = supported;
  const text = document.getElementById('mix-audio-text');
  if (text) text.hidden = !supported;
}

function toggleMixAudio() {
  setMixWithMusic(!isMixWithMusic());
  renderMixAudio();
  showToast(isMixWithMusic() ? 'A kiejtés mostantól a zene mellett szól' : 'A kiejtés megállítja a zenét, a némító kapcsoló nem hat rá');
}

function setDailyGoal(n) {
  state.globalStats.dailyGoal = n;
  saveStats();
  renderProfile();
  showToast(`Napi cél (${MODE_LABELS[currentMode]}): ${n} új ${unitOf()}`);
}

export { APP_VERSION, renderMixAudio, renderProfile, setDailyGoal, setReviewBatch, setReviewStyle, tapVersion, toggleMixAudio };
