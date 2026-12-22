// LexiLearn – core/round-runs.js (V13.171, V13.172)
// A modulok félbehagyott köre (a Gyakorlás köréé a practice/resume.js, a dolgozaté az exam/practice.js).
// - A válaszok hatása (a jelek, alakok, kifejezések haladása, a napi napló) már válaszonként mentődik. Ez a kör
//   állását és részeredményét őrzi az eszközön (localStorage, modulonként egy, 7 napig): V13.172 óta minden válasz
//   után, a Kilépés gombra, és ha a kör közben az app háttérbe kerül vagy bezárul. Ha a tár nem írható (megtelt,
//   tiltott), az állás az app futása alatt a memóriában marad: a gyakorlás nem törik el, csak az újraindítást nem éli túl.
// - Folytatható kör (V13.171: Kana, Ragozás, Számlálók, Dátum és idő; V13.172: Mondat-Mester, Hallás & Kiejtés,
//   Nyelvtani minták, Szabad fordítás, Alap igék, Nyelvtan gyakorlás és a leckék körei): a modul képernyőjén
//   Félbehagyott kör, Folytatom / Elvetem. A folytatás ugyanazt a kört állítja vissza a következő megválaszolatlan
//   kérdésnél; a már megválaszoltak nem jönnek újra, és nem számolódnak el újra.
// - V13.172: a tanulási útról indított kör is folytatható. A mentés őrzi a lépést és azt, hogy a munkamenet köre
//   beszámított-e már (path: { stepId, used }); a folytatás előtt a lépés munkamenete visszaáll (path/session.js
//   registerRoundPath-ja), így a kör vége egyszer számít a lépéshez, a Vissza az útra visz. A Tanulási út
//   képernyőjén is látszik (pausedRounds).
// - A kör egyszer kerül a modul körei közé: befejezéskor teljes körként, vagy ha végleg félbemarad (Elvetem, új kör
//   indul ugyanabban a modulban, 7 nap után lejár, vagy nem folytatható és az app újraindult) „félbehagyva”
//   (partial: true), az addigi eredménnyel.
// - A mentés formátuma (VERSION 1) a V13.171-ével azonos; a V13.172 mezője (path) elhagyható. Más változatú, sérült
//   vagy hiányos mentés olvasáskor törlődik (a körök közé nem kerül, az app nem omlik össze); a modul saját adatát
//   (kérdések, index, válaszok) a modul resume-ja ellenőrzi, és ha nem egyezik, a kör nem folytatható.
//
// A modul a registerRoundModule-lal jelentkezik:
//   screen: a kör képernyője (showScreen kulcsa; háttérbe tételkor csak az ott futó kör mentődik)
//   snapshot(): a futó kör állása, vagy null (nincs megválaszolt kérdés, vagy a kör már véget ért):
//     { entry, where: { done, total }, title?, resume? }; entry: a körök közé kerülő sor (date, total, correct, ms…),
//     resume: a folytatás adatai (sima adat; null vagy hiányzik: a kör nem folytatható)
//   commit(entry): a félbehagyott kör a modul körei közé (és ment)
//   resume(data): a kör folytatása (szinkron); hamis, ha már nem lehet (pl. a kérdései eltűntek)
//   load(data)?: V13.172: a folytatáshoz kellő adat betöltése (Promise; pl. a Mondat-Mester mondatai). Ha nem sikerül,
//     a mentés megmarad; ha közben máshová lépett a felhasználó, a kör nem indul el
//   prepare(data)?: V13.172: a folytatás előtti lépés (a Kana köre kana módban fut: a módváltás a munkamenet
//     visszaállítása előtt)
//   current()?: V13.172: a futó kérdés állása ({ done, t0 }); háttérben töltött idő nem számít a válasz idejébe
//   render(): a modul képernyője (Elvetem után)
//   place: hol folytatható (a Kilépés értesítőjében: „Mentve. A kört a Gyakorlásban folytathatod.”)
import { slotKey } from './profile.js';
import { showToast } from '../ui/toast.js';
import { savedWhen } from './dates.js';
import { escHtml } from './util.js';

const PREFIX = 'lexi_round_';
const VERSION = 1;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const PATH_PLACE = 'a Tanulási úton';

const _mods = new Map();
const _mem = new Map(); // a tárba nem írható kör állása (JSON), az app futása alatt
const _busy = new Set(); // a betöltés alatt álló folytatások (dupla kattintás ellen)
let _path = null; // a tanulási út kapcsolata (path/session.js): { snapshot(key), restore(path, key), end(), label(path) }

function registerRoundModule(key, def) { _mods.set(key, def); }
function registerRoundPath(hooks) { _path = hooks; }

const screenNow = () => (typeof document !== 'undefined' && document.body ? document.body.dataset.screen : '');
const notify = () => { if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('lexi:rounds')); };

function clearRound(key) {
  _mem.delete(key);
  try { localStorage.removeItem(slotKey(PREFIX + key)); } catch (e) { /* privát mód */ }
}

function rawRound(key) {
  try {
    const s = localStorage.getItem(slotKey(PREFIX + key));
    if (s != null) return s;
  } catch (e) { /* a tár nem olvasható */ }
  return _mem.has(key) ? _mem.get(key) : null;
}

// A mentett kör, ellenőrizve (a hibás vagy más változatú törlődik)
function readRound(key) {
  let run = null;
  try { run = JSON.parse(rawRound(key) || 'null'); } catch (e) { clearRound(key); return null; }
  if (!run) return null;
  const e = run.entry;
  const valid = run.v === VERSION && run.key === key && Number.isFinite(run.savedAt) && e && typeof e === 'object' && !Array.isArray(e)
    && Number.isInteger(e.total) && e.total > 0 && (e.correct === undefined || (Number.isInteger(e.correct) && e.correct >= 0 && e.correct <= e.total))
    && run.where && Number.isFinite(run.where.done) && Number.isFinite(run.where.total)
    && (run.resume == null || (typeof run.resume === 'object' && !Array.isArray(run.resume)));
  if (!valid) { clearRound(key); return null; }
  // a lépés hivatkozása csak jól formált azonosítóval él (különben a kör sima modulkörként folytatható)
  const p = run.path;
  run.path = p && typeof p === 'object' && typeof p.stepId === 'string' && p.stepId && p.stepId.length <= 80 ? { stepId: p.stepId, used: p.used === true } : null;
  return run;
}

// A futó kör állása az eszközre. Igaz, ha van mit menteni (különben a mentett állás is törlődik; keep: marad, így a
// háttérbe tétel nem törli a félbehagyott kört, ha éppen nem fut kör, pl. a modul kezdőlapján a Folytatom sáv látszik)
function storeRound(key, keep = false) {
  const def = _mods.get(key);
  let snap = null;
  try { snap = def && def.snapshot(); } catch (e) { return false; } // a modul hibája ne írja felül az utolsó jó állást
  if (!snap) { if (!keep) clearRound(key); return false; }
  let path = null;
  try { path = _path ? _path.snapshot(key) : null; } catch (e) { path = null; }
  const run = { v: VERSION, key, savedAt: Date.now(), entry: snap.entry, where: snap.where, title: snap.title || '', resume: snap.resume || null, ...(path ? { path } : {}) };
  const json = JSON.stringify(run);
  try {
    localStorage.setItem(slotKey(PREFIX + key), json);
    _mem.delete(key);
  } catch (e) {
    // megtelt vagy tiltott tár: a régi (elavult) állás ne maradjon ott, az új a memóriában
    try { localStorage.removeItem(slotKey(PREFIX + key)); } catch (e2) { /* a tár nem írható */ }
    _mem.set(key, json);
  }
  return true;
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
  clearRound(key);
  if (run) commitRun(run);
}

// A folytatható félbehagyott kör (csak olvas: a statisztikához nem nyúl, így a képernyők rajzolásakor is biztonságos)
function pausedRound(key) {
  const run = readRound(key);
  return run && run.resume && !expired(run) ? run : null;
}
// V13.172: a folytatható körök (a Tanulási út képernyőjének sávjaihoz)
const pausedRounds = () => [..._mods.keys()].map(pausedRound).filter(Boolean);
// a kör lépésének címe, ha a lépés még megvan (különben a kör sima modulkör)
function pathLabel(run) {
  if (!run?.path || !_path) return null;
  try { return _path.label(run.path, run.key) || null; } catch (e) { return null; }
}

// Kilépéskor: a kör állása az eszközre, és az értesítő, hol folytatható; ha nem folytatható (a modulnak nincs
// folytatása), rögtön a körök közé kerül félbehagyva. Igaz, ha folytatható.
function leaveRound(key) {
  storeRound(key);
  const run = pausedRound(key);
  if (!run) { closeRound(key); return false; }
  const place = pathLabel(run) ? PATH_PLACE : _mods.get(key)?.place;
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

function cannotResume(key) {
  closeRound(key);
  _mods.get(key)?.render?.();
  notify();
  showToast('Ez a kör már nem folytatható.');
  return false;
}

// A folytatás (az adat már betöltve): a lépés munkamenete, majd a modul köre
function applyResume(key) {
  const def = _mods.get(key);
  const run = pausedRound(key);
  if (!def || !run) return false;
  let linked = false;
  let ok = false;
  try {
    if (def.prepare) def.prepare(run.resume);
    linked = !!(run.path && _path && _path.restore(run.path, key));
    ok = !!def.resume(run.resume);
  } catch (e) { ok = false; } // a mentés nem várt alakja
  if (!ok) {
    if (linked) _path.end();
    return cannotResume(key);
  }
  return true;
}

// Folytatom. Igaz (vagy Promise<igaz>), ha a kör folytatódik.
function resumeRound(key) {
  const def = _mods.get(key);
  const run = pausedRound(key);
  if (!def || !run) return cannotResume(key);
  if (_busy.has(key)) return false;
  let loading = null;
  try { loading = def.load ? def.load(run.resume) : null; } catch (e) { return cannotResume(key); }
  if (!loading || typeof loading.then !== 'function') return applyResume(key);
  _busy.add(key);
  const from = screenNow();
  return loading.then(() => true, () => false).then(loaded => {
    _busy.delete(key);
    if (!loaded) { showToast('A kör adatai most nem töltődtek be. Próbáld újra később.'); return false; }
    if (screenNow() !== from) return false; // betöltés közben máshová lépett: a mentés megmarad
    return applyResume(key);
  });
}

function discardRound(key) {
  closeRound(key);
  _mods.get(key)?.render?.();
  notify();
  showToast('A kört elvetetted. Az eddigi válaszaid mentve maradnak.');
}

// A modul képernyőjének teteje: Félbehagyott kör, Folytatom / Elvetem. opts.only(run): csak az ilyen kör (pl. a
// lecke olvasójában a lecke köre); opts.go / opts.drop: a gombok saját művelete (onclick)
function roundResumeHtml(key, opts = {}) {
  const run = pausedRound(key);
  if (!run || (opts.only && !opts.only(run))) return '';
  const { done, total } = run.where;
  const where = done >= total ? 'a kör vége, az összegzés vár' : `${done} / ${total} kérdés`;
  const step = pathLabel(run);
  const title = step ? `Tanulási út · ${step}` : run.title;
  const id = `rr-title-${key}${opts.idSuffix || ''}`;
  return `
    <section class="ex-resume rr-resume" aria-labelledby="${id}" data-round="${escHtml(key)}">
      <div class="ex-resume-text">
        <p class="ex-resume-title" id="${id}">Félbehagyott kör</p>
        <p class="ex-resume-sub">${title ? `${escHtml(title)} · ` : ''}${where} · <span class="ex-nw">mentve ${savedWhen(run.savedAt)}</span></p>
      </div>
      <div class="ex-resume-actions">
        <button type="button" class="btn-quiet ex-resume-go" onclick="${opts.go || `resumeRound('${key}')`}">Folytatom</button>
        <button type="button" class="btn-quiet" onclick="${opts.drop || `discardRound('${key}')`}">Elvetem</button>
      </div>
    </section>`;
}

// V13.172: a sorozat (a végén álló helyes válaszok) és a leghosszabb sorozat a válaszokból (a folytatásnál nem a
// mentett számokban bízunk)
function streakOf(oks) {
  let streak = 0;
  let best = 0;
  for (const ok of oks) { streak = ok ? streak + 1 : 0; best = Math.max(best, streak); }
  return { streak, best };
}
// a mentett szám: egész, 0 és max között; különben null
const intIn = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);

// Háttérbe tételkor és bezáráskor a kör képernyőjén futó kör állása (ha nem fut kör, a mentett marad: a befejezett kör
// mentését a modul a kör végén törli)
function autoSaveRounds() {
  const screen = screenNow();
  for (const [key, def] of _mods) if (def.screen === screen) storeRound(key, true);
}
// V13.172: a háttérben töltött idő nem számít a futó kérdés válaszidejébe. Ugyanazzal az órával mér, mint a modulok
// (performance.now); a kérdés kezdete nem kerülhet a mostnál későbbre (a válaszidő nem lehet negatív)
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function shiftRounds(ms) {
  const screen = screenNow();
  if (!(ms > 0)) return;
  const t = clock();
  for (const [, def] of _mods) {
    if (def.screen !== screen || !def.current) continue;
    const c = def.current();
    if (c && !c.done && Number.isFinite(c.t0)) c.t0 = Math.min(c.t0 + ms, t);
  }
}
let _hiddenAt = null;
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { _hiddenAt = clock(); autoSaveRounds(); return; }
    if (_hiddenAt !== null) { shiftRounds(clock() - _hiddenAt); _hiddenAt = null; }
  });
  window.addEventListener('pagehide', autoSaveRounds);
}

export {
  autoSaveRounds, clearRound, closeRound, discardRound, leaveRound, pausedRound, pausedRounds, readRound, registerRoundModule,
  intIn, registerRoundPath, resumeRound, roundResumeHtml, settleRounds, shiftRounds, storeRound, streakOf
};
