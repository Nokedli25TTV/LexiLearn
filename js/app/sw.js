// LexiLearn – app/sw.js
// (V13.3: az egykori app.js-ből bontva)
// V13.178 (service worker javítás): az oldal magától soha nem tölt újra.
//  - Első telepítés: a service worker átveszi az oldalt (clients.claim), de semmi nem történik. Korábban itt az app
//    1,5 s körül újratöltött, és ami addig történt (egy koppintás, egy megnyitott képernyő), elveszett.
//  - Frissítés: ha egy korábbi vezérlőt egy új vált fel, az app megkérdezi a verzióját. Azonos verziónál (a kiadás utáni
//    első megnyitás: a lap már az új) nincs teendő; eltérőnél értesítő jelenik meg, de csak az alsó sáv fő képernyőin.
//  - Frissítés gomb: előbb ment (a meglévő pagehide mentők, majd a teljes állapot megvárva), utána pontosan egyszer tölt újra.
//    Aki nem kattint, a következő megnyitáskor kapja az új verziót.
// A modulok verzióhű betöltése (import map) és az import mapet nem ismerő böngészők védőhálója az index.html-ben van.
import { saveState } from '../core/storage.js';

// Az értesítő csak az alsó sáv fő képernyőin jelenik meg. Kör, olvasás és a modulok indító képernyői alatt vár, hogy a
// gombja ne fogjon el egy válaszra, szóra vagy indításra szánt koppintást.
const CALM_SCREENS = new Set(['home', 'dashboard', 'modules', 'stats', 'profile']);

// Az újratöltés, a mentés és az időzítések. A tesztek (tests/sw-app.test.js, tests/clickable-buttons.test.js) innen cserélik.
const swEnv = {
  reload: () => window.location.reload(),
  save: () => saveState(),
  toastMs: 8000,       // ennyi ideig látszik az értesítő
  armMs: 320,          // a beúszás (0,28 s) alatt a gomb még nem kattintható (az alsó sáv fölött úszik be)
  versionTimeout: 3000, // ennyit vár az új vezérlő verziójára
  flushCap: 1500       // a Frissítés előtti mentés legfeljebb ennyi ideig tart
};

const upd = { controller: null, pending: false, owed: false, reloading: false, reg: null, hideTimer: null, armTimer: null };

// A lap verziója a main.js ?v= paraméteréből (ugyanígy mutatja a Profil)
function pageVersion() {
  if (typeof document === 'undefined') return null;
  const main = document.querySelector('script[src*="js/main.js"]');
  return (main && new URL(main.getAttribute('src'), location.href).searchParams.get('v')) || null;
}

// Az új vezérlő verziója (sw.js: GET_VERSION). Válasz nélkül null: ilyenkor az értesítő megjelenik (a felhasználó dönt).
function askVersion(worker, timeout = swEnv.versionTimeout) {
  return new Promise(resolve => {
    if (!worker || typeof MessageChannel !== 'function') { resolve(null); return; }
    const ch = new MessageChannel();
    const timer = setTimeout(() => { ch.port1.close(); resolve(null); }, timeout);
    ch.port1.onmessage = e => {
      clearTimeout(timer);
      ch.port1.close();
      resolve(e.data && e.data.type === 'VERSION' && e.data.version ? String(e.data.version) : null);
    };
    try { worker.postMessage({ type: 'GET_VERSION' }, [ch.port2]); } catch (err) { clearTimeout(timer); resolve(null); }
  });
}

// A vezérlő cseréje. Előző vezérlő nélkül ez az első telepítés: nincs újratöltés és nincs értesítő.
async function handleControllerChange(container) {
  const prev = upd.controller;
  upd.controller = container.controller;
  if (!prev || !upd.controller) return 'first';
  const theirs = await askVersion(upd.controller);
  const mine = pageVersion();
  if (theirs && mine && theirs === mine) return 'same';
  upd.pending = true;
  upd.owed = true;
  maybeShowUpdate();
  return 'update';
}

// Az értesítő akkor jelenik meg, ha frissítés vár, még nem mutattuk (vagy az app azóta előtérbe került),
// az oldal látható, és a felhasználó az alsó sáv egyik fő képernyőjén van
function maybeShowUpdate() {
  if (!upd.pending || !upd.owed || upd.reloading || typeof document === 'undefined') return false;
  if (document.visibilityState === 'hidden') return false;
  if (!CALM_SCREENS.has(document.body?.dataset.screen)) return false;
  upd.owed = false;
  showUpdateToast(upd.reg);
  return true;
}

function showUpdateToast(reg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  // V13.168: valódi gomb (nem link); a toast pointer-events: none, a gombot a CSS külön kattinthatóvá teszi
  toast.innerHTML = 'Új verzió érhető el. <button type="button" class="toast-action" onclick="activateNewSW(event)">Frissítés</button>';
  const btn = toast.querySelector('.toast-action');
  btn.disabled = true;
  clearTimeout(upd.armTimer);
  upd.armTimer = setTimeout(() => { btn.disabled = false; }, swEnv.armMs);
  // V13.178: az alsó sáv fölött (style.css: .toast.toast-update.show), 8 másodpercig
  toast.classList.add('toast-update', 'show');
  window._pendingSWReg = reg;
  clearTimeout(upd.hideTimer);
  upd.hideTimer = setTimeout(hideUpdateToast, swEnv.toastMs);
}

function hideUpdateToast() {
  clearTimeout(upd.hideTimer);
  clearTimeout(upd.armTimer);
  if (typeof document === 'undefined') return;
  const toast = document.getElementById('toast');
  if (!toast) return;
  const btn = toast.querySelector('.toast-action');
  if (btn) { btn.disabled = true; toast.classList.remove('show'); } // ha közben más értesítő jött, azt nem rejtjük el
  toast.classList.remove('toast-update');
}

function activateNewSW(e) {
  e?.preventDefault?.();
  if (upd.reloading) return Promise.resolve(); // dupla kattintás: a második nem tesz semmit
  const reg = window._pendingSWReg;
  if (reg && reg.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
  }
  return applyUpdate();
}

// Frissítés: 1. a meglévő mentők (olvasási pozíció, körök, gyakorlás, vizsgakör) a pagehide eseményre mentenek;
// 2. a teljes állapot mentése megvárva (legfeljebb 1,5 s); 3. pontosan egy újratöltés (dupla kattintásra is egy)
async function applyUpdate() {
  if (upd.reloading) return;
  upd.reloading = true;
  hideUpdateToast();
  try {
    const Ev = typeof PageTransitionEvent === 'function' ? PageTransitionEvent : Event;
    window.dispatchEvent(new Ev('pagehide', { persisted: false }));
  } catch (err) { console.warn('[LexiLearn] Mentés a frissítés előtt:', err); }
  let capTimer;
  await Promise.race([
    Promise.resolve().then(() => swEnv.save()).catch(err => console.warn('[LexiLearn] Mentés a frissítés előtt:', err)),
    new Promise(resolve => { capTimer = setTimeout(resolve, swEnv.flushCap); })
  ]);
  clearTimeout(capTimer);
  swEnv.reload();
}

/* ══════════════════════════════════════════════════════
   SERVICE WORKER REGISZTRÁCIÓ (PWA) + FRISSÍTÉSI ÉRTESÍTŐ
══════════════════════════════════════════════════════ */
function initServiceWorker(container) {
  upd.controller = container.controller;
  container.addEventListener('controllerchange', () => { handleControllerChange(container); });
  const register = () => container.register('./sw.js').then(reg => {
    upd.reg = reg;
    console.log('[LexiLearn] Service Worker regisztrálva:', reg.scope);
  }).catch(err => console.warn('[LexiLearn] Service Worker hiba:', err));
  if (document.readyState === 'complete') register(); else window.addEventListener('load', register);
  // Előtérbe kerüléskor a még függő frissítés értesítője újra megjelenik
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && upd.pending) { upd.owed = true; maybeShowUpdate(); }
  });
  // Képernyőváltáskor (body data-screen): ha a felhasználó egy kör vagy olvasás után fő képernyőre ér, ott jelenik meg
  if (typeof MutationObserver === 'function' && document.body) {
    new MutationObserver(() => { maybeShowUpdate(); }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  }
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined') {
  initServiceWorker(navigator.serviceWorker);
}

// Tesztekhez: a belső állapot és lépések (tests/sw-app.test.js)
const _swTest = { env: swEnv, state: upd, CALM_SCREENS, askVersion, handleControllerChange, maybeShowUpdate, hideUpdateToast, applyUpdate, pageVersion, initServiceWorker };

export { activateNewSW, showUpdateToast, _swTest };
