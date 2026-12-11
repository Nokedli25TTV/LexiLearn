// LexiLearn – core/round-runs.js (V13.171)
// A modulok félbehagyott köre (a Gyakorlás köréé a practice/resume.js, a dolgozaté az exam/practice.js).
// - A válaszok hatása (a jelek, alakok, kifejezések haladása, a napi napló) már válaszonként mentődik. Ez a kör
//   állását és részeredményét őrzi az eszközön (localStorage, modulonként egy, 7 napig): a Kilépés gombra, és ha a
//   kör közben az app háttérbe kerül vagy bezárul.
// - Folytatható kör (Kana, Ragozás, Számlálók, Dátum és idő; a tanulási útról indított nem): a modul képernyőjén
//   Félbehagyott kör, Folytatom / Elvetem. A folytatás a következő megválaszolatlan kérdésnél indul.
// - A kör egyszer kerül a modul körei közé: befejezéskor teljes körként, vagy ha végleg félbemarad (Elvetem, új kör
//   indul ugyanabban a modulban, 7 nap után lejár, vagy nem folytatható és az app újraindult) „félbehagyva”
//   (partial: true), az addigi eredménnyel.
//
// A modul a registerRoundModule-lal jelentkezik:
//   screen: a kör képernyője (showScreen kulcsa; háttérbe tételkor csak az ott futó kör mentődik)
//   snapshot(): a futó kör állása, vagy null (nincs megválaszolt kérdés, vagy a kör már véget ért):
//     { entry, where: { done, total }, title?, resume? }; entry: a körök közé kerülő sor (date, total, correct, ms…),
//     resume: a folytatás adatai (sima adat; null vagy hiányzik: a kör nem folytatható)
//   commit(entry): a félbehagyott kör a modul körei közé (és ment)
//   resume(data): a kör folytatása; hamis, ha már nem lehet (pl. a kérdései eltűntek)
//   render(): a modul képernyője (Elvetem után)
//   place: hol folytatható (a Kilépés értesítőjében: „Mentve. A kört a Gyakorlásban folytathatod.”)
import { showToast } from '../ui/toast.js';
import { savedWhen } from './dates.js';
import { escHtml } from './util.js';

const PREFIX = 'lexi_round_';
const VERSION = 1;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const _mods = new Map();

function registerRoundModule(key, def) { _mods.set(key, def); }

function clearRound(key) {
  try { localStorage.removeItem(PREFIX + key); } catch (e) { /* privát mód */ }
}

// A mentett kör, ellenőrizve (a hibás vagy más változatú törlődik)
function readRound(key) {
  let run = null;
  try { run = JSON.parse(localStorage.getItem(PREFIX + key) || 'null'); } catch (e) { clearRound(key); return null; }
  if (!run) return null;
  const e = run.entry;
  const valid = run.v === VERSION && run.key === key && Number.isFinite(run.savedAt) && e && typeof e === 'object'
    && Number.isInteger(e.total) && e.total > 0 && run.where && Number.isFinite(run.where.done) && Number.isFinite(run.where.total);
  if (!valid) { clearRound(key); return null; }
  return run;
}

// A futó kör állása az eszközre. Igaz, ha van mit menteni (különben a mentett állás is törlődik).
function storeRound(key) {
  const def = _mods.get(key);
  const snap = def && def.snapshot();
  if (!snap) { clearRound(key); return false; }
  const run = { v: VERSION, key, savedAt: Date.now(), entry: snap.entry, where: snap.where, title: snap.title || '', resume: snap.resume || null };
  try { localStorage.setItem(PREFIX + key, JSON.stringify(run)); return true; } catch (e) { return false; }
}

// A végleg félbemaradt kör a modul körei közé
function commitRun(run) {
  const def = _mods.get(run.key);
  if (def) def.commit({ ...run.entry, partial: true });
}

const expired = run => Date.now() - run.savedAt > MAX_AGE_MS;

// Új kör indul a modulban (vagy a mentett kör véget ér): a félbehagyott lezárul
function closeRound(key) {
  const run = readRound(key);
  if (run) commitRun(run);
  clearRound(key);
}

// A folytatható félbehagyott kör (csak olvas: a statisztikához nem nyúl, így a képernyők rajzolásakor is biztonságos)
function pausedRound(key) {
  const run = readRound(key);
  return run && run.resume && !expired(run) ? run : null;
}

// Kilépéskor: a kör állása az eszközre, és az értesítő, hol folytatható; ha nem folytatható (a tanulási útról indult,
// vagy a modulnak nincs folytatása), rögtön a körök közé kerül félbehagyva. Igaz, ha folytatható.
function leaveRound(key) {
  storeRound(key);
  if (!pausedRound(key)) { closeRound(key); return false; }
  const place = _mods.get(key)?.place;
  if (place) showToast(`Mentve. A kört ${place} folytathatod.`);
  return true;
}

// Induláskor (az adatok betöltése után): ami nem folytatható (a bezárt app köre), vagy lejárt, a körök közé kerül
function settleRounds() {
  for (const key of _mods.keys()) {
    const run = readRound(key);
    if (run && (!run.resume || expired(run))) closeRound(key);
  }
}

function resumeRound(key) {
  const def = _mods.get(key);
  const run = pausedRound(key);
  let ok = false;
  try { ok = !!(def && run && def.resume(run.resume)); } catch (e) { ok = false; } // a mentés nem várt alakja
  if (!ok) {
    closeRound(key);
    def?.render?.();
    showToast('Ez a kör már nem folytatható.');
    return false;
  }
  return true;
}

function discardRound(key) {
  closeRound(key);
  _mods.get(key)?.render?.();
  showToast('A kört elvetetted. Az eddigi válaszaid mentve maradnak.');
}

// A modul képernyőjének teteje: Félbehagyott kör, Folytatom / Elvetem
function roundResumeHtml(key) {
  const run = pausedRound(key);
  if (!run) return '';
  const { done, total } = run.where;
  const where = done >= total ? 'a kör vége, az összegzés vár' : `${done} / ${total} kérdés`;
  const id = `rr-title-${key}`;
  return `
    <section class="ex-resume rr-resume" aria-labelledby="${id}">
      <div class="ex-resume-text">
        <p class="ex-resume-title" id="${id}">Félbehagyott kör</p>
        <p class="ex-resume-sub">${run.title ? `${escHtml(run.title)} · ` : ''}${where} · <span class="ex-nw">mentve ${savedWhen(run.savedAt)}</span></p>
      </div>
      <div class="ex-resume-actions">
        <button type="button" class="btn-quiet ex-resume-go" onclick="resumeRound('${key}')">Folytatom</button>
        <button type="button" class="btn-quiet" onclick="discardRound('${key}')">Elvetem</button>
      </div>
    </section>`;
}

// Háttérbe tételkor és bezáráskor a kör képernyőjén futó kör állása
function autoSaveRounds() {
  const screen = typeof document !== 'undefined' && document.body && document.body.dataset.screen;
  for (const [key, def] of _mods) if (def.screen === screen) storeRound(key);
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoSaveRounds(); });
  window.addEventListener('pagehide', autoSaveRounds);
}

export {
  autoSaveRounds, clearRound, closeRound, discardRound, leaveRound, pausedRound, readRound, registerRoundModule, resumeRound,
  roundResumeHtml, settleRounds, storeRound
};
