// LexiLearn – app/dev-panel.js
// Fejlesztői panel: a Profil verziószámára öt gyors koppintással nyílik. Benne a képernyő-diagnosztika kapcsolója és a
// fejlesztői központ. A rejtett koppintás csak elrejt, nem véd: a központ adatait a Firestore szabálya adja ki, és csak a
// Console-ban felvett fióknak (firestore.rules, dev/registry). Az app a választ mutatja meg, jogosultságról nem dönt.
// A központ kódja külön (admin/), az app csak engedélyezett fióknál tölti be, elszigetelt keretben (sandbox): a tanulói
// adatokhoz a böngésző sem engedi hozzá. Az adat csak a memóriában van, a bezárás és a fiókváltás eldobja.
import { addOverlay, closeNav, navOverlay, openNav } from '../ui/nav.js';
import { showToast } from '../ui/toast.js';
import { isViewportDebug, toggleViewportDebug } from '../ui/viewport-fix.js';

// Mappacím, nem index.html: a helyi kiszolgáló (npm run serve) azt átirányítaná, és a lap nem találná a fájljait
const PAGE = 'admin/', FORMAT = 'lexilearn_kozpont_1';
const PARTS = ['settings', 'projects', 'roadmap', 'tasks', 'worklog', 'releases', 'tests', 'history'];
const MAX_BYTES = 900000; // a Firestore egy dokumentuma legfeljebb 1 MB
const devEnv = { waitMs: 15000 }; // a tesztek innen cserélik

const STATES = {
  out: 'A központhoz fejlesztői jogosultságú fiók kell. Előbb jelentkezz be a Profil tetején.',
  in: 'Megnyitáskor a Firebase ellenőrzi, hogy a fiókodnak van-e fejlesztői jogosultsága.',
  check: 'A jogosultság ellenőrzése folyamatban.',
  denied: 'Ennek a fióknak nincs fejlesztői jogosultsága.',
  offline: 'Az ellenőrzés nem sikerült. Internetkapcsolat kell hozzá. Próbáld újra.',
  empty: 'A jogosultság rendben van, de még nincs feltöltött adat.',
  broken: 'A feltöltött adat hibás. Töltsd fel újra az adatfájlt.'
};

const el = id => document.getElementById(id);
let _turn = 0;       // minden nyitás, zárás és fiókváltás lépteti: a közben megérkező régi válasz már nem számít
let _pack = null;    // a megnyitott központ adata
let _frame = null, _frameTimer = null;

const user = () => window.LexiFirebase?.getCurrentUser?.() || null;
const refused = err => err?.code === 'permission-denied' || err?.code === 'unauthenticated';
const withLimit = work => {
  let timer;
  return Promise.race([work, new Promise((ok, fail) => { timer = setTimeout(() => fail(new Error('Időtúllépés')), devEnv.waitMs); })]).finally(() => clearTimeout(timer));
};

// Az adatfájl (npm run admin:data) ellenőrzése; hibásnál null
function parsePack(text) {
  try {
    const x = JSON.parse(text);
    return x?._format === FORMAT && !Number.isNaN(Date.parse(x.at)) && PARTS.every(k => x.data?.[k] && typeof x.data[k] === 'object') ? x : null;
  } catch (e) { return null; }
}

function paint(state = user() ? 'in' : 'out') {
  const text = el('dev-text');
  if (!text) return;
  text.textContent = STATES[state];
  el('dev-diag').setAttribute('aria-checked', String(isViewportDebug()));
  el('dev-login').hidden = state !== 'out';
  el('dev-open').hidden = ['out', 'empty', 'broken'].includes(state);
  el('dev-open').disabled = state === 'check';
  el('dev-upload').hidden = !['empty', 'broken'].includes(state);
}

/* ── A panel ── */
function openDevPanel() {
  addOverlay('dev', { host: 'dev-sheet', first: '#dev-diag', sheet: true, onOpen: () => paint(), onClose: () => { _turn++; focusVersion(); } });
  addOverlay('center', { host: 'dev-center', first: '.area-back', onOpen: mountCenter, onClose: () => { _turn++; dropCenter(); focusVersion(); } });
  openNav('dev');
}
const closeDevPanel = () => closeNav('dev');
// Nincs látható nyitó gomb: a fókusz a verziószámhoz kerül vissza
function focusVersion() {
  const ver = el('pf-version');
  if (ver) { ver.tabIndex = -1; ver.focus({ preventScroll: true }); }
}
function toggleDevDiag() { el('dev-diag').setAttribute('aria-checked', String(toggleViewportDebug())); }
function goToSignIn() {
  closeDevPanel();
  const block = el('auth-login-block');
  block?.scrollIntoView?.({ block: 'center' });
  block?.querySelector('button')?.focus({ preventScroll: true });
}

/* ── Fejlesztői központ ── */
async function openDevCenter() {
  if (!user()) { paint(window.LexiFirebase ? 'out' : 'offline'); return; }
  const turn = ++_turn;
  paint('check');
  let record;
  try { record = await withLimit(window.LexiFirebase.readDev()); } catch (err) {
    if (turn === _turn) paint(refused(err) ? 'denied' : 'offline');
    return;
  }
  if (turn !== _turn) return;
  const pack = record && parsePack(record.json);
  if (!pack) { paint(record ? 'broken' : 'empty'); return; }
  _pack = pack;
  openNav('center');
}
const closeDevCenter = () => closeNav('center');

const when = iso => new Date(iso).toLocaleString('hu-HU', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
function mountCenter() {
  dropFrame();
  el('dev-center-at').textContent = `Adatok: ${when(_pack.at)}`;
  _frame = document.createElement('iframe');
  _frame.title = 'Fejlesztői központ';
  _frame.setAttribute('sandbox', 'allow-scripts'); // allow-same-origin nélkül: a keret nem látja az app tárait
  _frame.src = `${PAGE}?tema=${document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'}`;
  window.addEventListener('message', onMessage);
  _frameTimer = setTimeout(() => showToast('A központ nem töltődött be. Zárd be, és próbáld újra.'), devEnv.waitMs);
  el('dev-center-body').replaceChildren(_frame);
}
function dropFrame() {
  clearTimeout(_frameTimer);
  window.removeEventListener('message', onMessage);
  _frame?.remove();
  _frame = null;
}
function dropCenter() {
  dropFrame();
  _pack = null;
}
// A keret eredete az elszigetelés miatt „null”, ezért nem az eredet, hanem maga az ablak azonosítja
function onMessage(e) {
  if (!_frame || e.source !== _frame.contentWindow) return;
  if (e.data?.tipus === 'kozpont:kesz' && _pack) {
    clearTimeout(_frameTimer);
    _frame.contentWindow.postMessage({ tipus: 'kozpont:adat', data: _pack.data, snapshot: _pack.snapshot || null }, '*');
  }
  if (e.data?.tipus === 'kozpont:bezar') closeDevCenter();
}

/* ── Az adatok frissítése: a helyben elkészített fájl feltöltése. A jogot itt is a Firestore szabálya adja ── */
async function uploadDevData(event) {
  const input = event.target, file = input.files?.[0];
  if (!file) return;
  const turn = ++_turn, text = await file.text().catch(() => '');
  input.value = '';
  const pack = parsePack(text);
  if (!pack) { showToast('Ez nem a fejlesztői központ adatfájlja'); return; }
  if (new Blob([text]).size > MAX_BYTES) { showToast('Az adatfájl túl nagy a feltöltéshez'); return; }
  try { await withLimit(window.LexiFirebase.writeDev({ at: pack.at, json: text })); } catch (err) {
    showToast(refused(err) ? 'Ennek a fióknak nincs fejlesztői jogosultsága' : 'A feltöltés nem sikerült. Internetkapcsolat kell hozzá.');
    return;
  }
  showToast('A központ adatai frissültek');
  if (turn !== _turn) return; // közben bezárták, vagy más fiók lépett be
  _pack = pack;
  if (navOverlay() === 'center') mountCenter(); else openNav('center');
}

// Kijelentkezéskor és fiókváltáskor a központ bezárul, az adata eldobva
if (typeof window !== 'undefined') {
  for (const type of ['lexi:authChanging', 'lexi:authChanged']) window.addEventListener(type, () => {
    _turn++;
    if (navOverlay() === 'center') closeDevCenter();
    if (navOverlay() === 'dev') paint();
  });
}

const _devTest = { env: devEnv, parsePack, state: () => ({ pack: _pack, frame: _frame }) };
export { _devTest, closeDevCenter, closeDevPanel, goToSignIn, openDevCenter, openDevPanel, toggleDevDiag, uploadDevData };
