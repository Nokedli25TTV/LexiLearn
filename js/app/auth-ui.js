// LexiLearn – app/auth-ui.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { closeModal, showToast } from '../ui/toast.js';

/* V13.174: a fejléc fiókgombjának felirata (képernyőolvasónak) a bejelentkezést és a
   szinkron állapotát is kimondja. Az állapot csak az ismert értékek egyike lehet. */
const ACCOUNT_BASE = 'Profil és beállítások';
const SYNC_LABELS = {
  pending: 'mentésre vár',
  syncing: 'szinkronizál',
  synced:  'szinkronizálva',
  error:   'hiba a szinkronizálás során'
};
let _signedIn = null; // null: még nem tudjuk (a Firebase nem jelzett), true/false: a jelzett állapot
let _syncStatus = '';

function accountLabel(signedIn, status) {
  if (signedIn === null || signedIn === undefined) return ACCOUNT_BASE;
  if (!signedIn) return ACCOUNT_BASE + ', nincs bejelentkezve';
  const sync = Object.prototype.hasOwnProperty.call(SYNC_LABELS, status) ? SYNC_LABELS[status] : '';
  return ACCOUNT_BASE + ', bejelentkezve' + (sync ? ', ' + sync : '');
}

function updateAccountLabel() {
  const btn = document.getElementById('account-btn');
  if (btn) btn.setAttribute('aria-label', accountLabel(_signedIn, _syncStatus));
}

/* ══════════════════════════════════════════════════════
   V12: FIREBASE AUTH UI VEZÉRLŐ
══════════════════════════════════════════════════════ */
// V13: a bejelentkezés a Profil képernyőn, modál nélkül történik
async function googleSignIn() {
  if (!window.LexiFirebase) { showToast('Firebase nincs betöltve'); return; }
  const errBox = document.getElementById('auth-error');
  if (errBox) errBox.style.display = 'none';
  if (!window.LexiFirebase.isConfigured()) {
    const warn = document.getElementById('auth-no-config-warning');
    if (warn) warn.style.display = '';
    return;
  }
  try {
    await window.LexiFirebase.signInGoogle();
    showToast('Sikeresen bejelentkeztél');
  } catch (err) {
    const errBox = document.getElementById('auth-error');
    if (errBox) {
      errBox.style.display = '';
      errBox.textContent = 'Hiba: ' + (err.message || err);
    }
  }
}

async function signOutCloud() {
  if (!window.LexiFirebase) return;
  showToast('Kijelentkezés…');
  await window.LexiFirebase.signOut();
  showToast('Kijelentkeztél');
}

async function manualCloudSync() {
  if (!window.LexiFirebase) return;
  showToast('Szinkronizálás...');
  // Egy teljes kör: a felhő betöltése, összefésülés, a saját változások feltöltése (V13.178: hiba esetén hamis)
  try {
    if (await window.LexiFirebase.forcePull() === false) throw new Error('A szinkron nem sikerült');
    showToast('Szinkronizálva');
  } catch (err) {
    showToast('Sync sikertelen');
  }
}

/* ── V13.178: a bejelentkezés nélküli haladás sorsa ──────── */
// Bejelentkezéskor, ha az eszközön van fiókhoz nem kötött haladás. Igaz: a fiókhoz kerül; hamis: külön marad; null: a
// kérdés tárgytalan lett (közben más lépett be vagy ki, és új kérdés jött, vagy az oldal újratöltődik).
let _guestAnswer = null;
const dropGuestQuestion = () => { if (_guestAnswer) _guestAnswer(null); };
function askGuestProgress(user, { words, days }) {
  dropGuestQuestion();
  const modal = document.getElementById('guest-modal');
  if (!modal) return Promise.resolve(false);
  const parts = [words && `${words} szó vagy jel`, days && `${days} tanulási nap`].filter(Boolean).join(', ');
  document.getElementById('guest-text').textContent = `Ezen az eszközön van olyan haladás, amelyet bejelentkezés nélkül szereztek${parts ? ` (${parts})` : ''}. Hozzáadjuk ehhez a fiókhoz: ${user.email || user.displayName || 'a most bejelentkezett fiók'}?`;
  const yes = document.getElementById('guest-yes'), no = document.getElementById('guest-no');
  const back = document.activeElement;
  modal.classList.add('open');
  modal.removeAttribute('inert');
  modal.setAttribute('aria-hidden', 'false');
  no.focus();
  return new Promise(resolve => {
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === no ? yes : no).focus(); }
    };
    const finish = answer => {
      _guestAnswer = null;
      yes.onclick = no.onclick = null;
      modal.removeEventListener('keydown', onKey);
      closeModal('guest-modal');
      modal.setAttribute('inert', '');
      modal.setAttribute('aria-hidden', 'true');
      if (back && back.isConnected) back.focus?.();
      resolve(answer);
    };
    _guestAnswer = finish;
    modal.addEventListener('keydown', onKey);
    yes.onclick = () => finish(true);
    no.onclick = () => finish(false);
  });
}

// Auth állapot változás (firebase-sync.js → custom event)
// V13: a fejlécben csak az avatar + szinkron pötty látszik, a fiók részletei a Profilban vannak
window.addEventListener('lexi:authChanged', (e) => {
  const { user } = e.detail || {};
  const loginBlock     = document.getElementById('auth-login-block');
  const userBlock      = document.getElementById('auth-user-block');
  const avatar         = document.getElementById('user-avatar');
  const avatarFallback = document.getElementById('user-avatar-fallback');
  const profileAvatar  = document.getElementById('profile-avatar');
  const syncDot        = document.getElementById('sync-status');
  const hasPhoto       = !!(user && user.photoURL);

  // Új bejelentkezési állapot: a korábbi szinkron állapot nem érvényes (a szinkron ezután jelez újra)
  _signedIn = !!user;
  _syncStatus = '';
  updateAccountLabel();

  if (loginBlock) loginBlock.style.display = user ? 'none' : '';
  if (userBlock)  userBlock.style.display  = user ? '' : 'none';
  const savedHint = document.getElementById('auth-saved-hint');
  if (savedHint) savedHint.hidden = !!user || !(e.detail && e.detail.saved); // V13.178
  if (syncDot)    syncDot.style.display    = user ? '' : 'none';

  if (avatar) {
    avatar.style.display = hasPhoto ? '' : 'none';
    if (hasPhoto) avatar.src = user.photoURL;
  }
  if (avatarFallback) avatarFallback.style.display = hasPhoto ? 'none' : '';
  if (profileAvatar) {
    profileAvatar.style.display = hasPhoto ? '' : 'none';
    if (hasPhoto) profileAvatar.src = user.photoURL;
  }

  if (user) {
    const nameEl  = document.getElementById('user-menu-name');
    const emailEl = document.getElementById('user-menu-email');
    if (nameEl)  nameEl.textContent  = user.displayName || 'Felhasználó';
    if (emailEl) emailEl.textContent = user.email || '';
  }
});

// Sync státusz indikátor (V13: kis színes pötty a fejléc avatarján)
window.addEventListener('lexi:syncStatus', (e) => {
  const status = e.detail && e.detail.status;
  // Csak bejelentkezve számít, és csak ismert állapot kerülhet a feliratba
  _syncStatus = _signedIn === true && Object.prototype.hasOwnProperty.call(SYNC_LABELS, status) ? status : '';
  updateAccountLabel();
  const el = document.getElementById('sync-status');
  if (!el) return;
  const CLASSES = { pending: 'sync-pending', syncing: 'sync-syncing', synced: 'sync-synced', error: 'sync-error' };
  el.className = 'sync-status ' + (CLASSES[status] || '');
  el.title = ({
    idle:    'Készen áll',
    pending: 'Mentésre vár...',
    syncing: 'Szinkronizál...',
    synced:  'Szinkronizálva: ' + new Date().toLocaleTimeString('hu-HU'),
    error:   'Hiba a szinkronizálás során'
  })[status] || '';

  const syncInfo = document.getElementById('user-menu-sync-info');
  if (syncInfo && status === 'synced') {
    syncInfo.textContent = 'Utoljára szinkronizálva: ' + new Date().toLocaleString('hu-HU');
  }
});

export { accountLabel, askGuestProgress, dropGuestQuestion, googleSignIn, manualCloudSync, signOutCloud };
