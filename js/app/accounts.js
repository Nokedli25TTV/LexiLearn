// LexiLearn – app/accounts.js
// V13.178: fiókváltás ugyanazon az eszközön. Be- és kijelentkezéskor az app a fiók saját tárára vált (js/core/profile.js):
// a mostani haladást elmenti a saját helyére, feljegyzi az új tárat, és újratölti az oldalt. Egyik fiók adatát sem törli
// és nem írja a másikéba. A bejelentkezés nélkül szerzett haladás csak kérdés és igenlő válasz után kerül egy fiókhoz.
import { DATA_GROUPS } from '../core/modes.js';
import { appData } from '../core/state.js';
import { claimGuestFlags, markFresh, refreshLocal, saveLocal, setSharedPart, storeId, withLock } from '../core/local-store.js';
import { isBlankWord, isBuiltIn, stableStringify } from '../core/merge.js';
import { accountSlot, appLoaded, currentSlot, guestSlot, readProfiles, writeProfiles } from '../core/profile.js';
import { saveState } from '../core/storage.js';
import { showToast } from '../ui/toast.js';
import { askGuestProgress, dropGuestQuestion } from './auth-ui.js';

const { modes: MODES, keys: KEY } = DATA_GROUPS.core;
const LOCK = 'lexi-profiles';
const SAVE_WAIT_MS = 3000;
const NOTICE_KEY = 'lexi_notice'; // sessionStorage: üzenet az újratöltés utánra
const page = { reload: () => location.reload() }; // a tesztek cserélik

/* ── Van-e haladás a nyitott tárban ──────────────────────── */
const ACTIVITY = ['studyDays', 'daily', 'sessionHistory', 'grammarRead', 'courseContent', 'reading'];
const filled = v => !!v && typeof v === 'object' && Object.keys(v).length > 0;

function ownProgress() {
  const words = [], stats = [], lists = [];
  MODES.forEach(lang => {
    const d = appData[lang], gs = d.globalStats || {};
    d.words.forEach(w => { if (!isBuiltIn(w) || !isBlankWord(w)) words.push([lang, w.id, w.stats, !!w.bookmarked, !!w.lessonFocus]); });
    ACTIVITY.forEach(k => { if (filled(gs[k])) stats.push([lang, k, gs[k]]); });
    (d.playlists || []).forEach(p => { if (p.source !== 'data_js') lists.push([lang, p]); });
  });
  const days = new Set(MODES.flatMap(lang => Object.keys(appData[lang].globalStats?.studyDays || {})));
  // Ujjlenyomat: ugyanarra a haladásra ugyanattól a fióktól nem kérdezünk kétszer
  const text = stableStringify([words, stats, lists]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return { any: words.length + stats.length + lists.length > 0, words: words.length, days: days.size, stamp: `${text.length}-${h.toString(36)}` };
}

/* ── A nyilvántartás első kitöltése ──────────────────────── */
// A régi kulcsok gazdája: akivel az eszköz utoljára szinkronizált. Ha ilyen nincs, de a lap megnyitásakor már be volt
// jelentkezve valaki (nem most lépett be), a haladás az övé: a korábbi verzió is az ő nevében mentette.
async function firstRecord(user, restored) {
  const [base, meta] = await Promise.all([localforage.getItem(KEY.syncBase), localforage.getItem(KEY.syncMeta)]);
  const owner = base?.uid || meta?.cloudV2Uid || (user && restored ? user.uid : null);
  // Valaki már szinkronizált itt, de nem tudni, ki: ami eddig összegyűlt, az a fiókjában is meglehet, nem adódhat hozzá újra
  if (!owner && meta?.lastSyncAt) await setSharedPart({ words: await localforage.getItem(KEY.words), stats: await localforage.getItem(KEY.stats) }, '');
  return { active: '', owner, accounts: [], declined: {} };
}

/* ── Váltás ──────────────────────────────────────────────── */
let channel = null;
function listen() {
  if (channel || typeof window.BroadcastChannel !== 'function') return;
  channel = new window.BroadcastChannel('lexi-profiles');
  channel.unref?.(); // Node (tesztek)
  // Egy másik ablak váltott: ez az ablak is elmenti a sajátját, és az új tárral nyílik meg
  channel.onmessage = async () => { const rec = await readProfiles().catch(() => null); if (rec && rec.active !== currentSlot()) { await saveFirst(); page.reload(); } };
}

const saveFirst = () => Promise.race([saveState().catch(() => {}), new Promise(ok => setTimeout(ok, SAVE_WAIT_MS))]);

// Feljegyzi az új állapotot. Igaz, ha ez az ablak maradhat (a tára nem változott); váltáskor újratölt.
async function apply(rec, user) {
  const moving = rec.active !== currentSlot();
  if (moving) await saveFirst(); // ami még folyamatban van, a pagehide gyorsmentése viszi tovább, a régi tár nevén
  await writeProfiles(rec);
  const saved = await readProfiles();
  if (saved?.active !== rec.active) throw new Error('A fiókváltás feljegyzése nem sikerült');
  if (!moving) return true;
  if (!user) try { sessionStorage.setItem(NOTICE_KEY, 'Kijelentkeztél. A haladásod a fiókodnál megmarad.'); } catch (e) { /* csak az üzenet marad el */ }
  try { channel?.postMessage('switched'); } catch (e) { /* lezárt csatorna */ }
  page.reload();
  return false;
}

let turn = 0;
/**
 * A bejelentkezési állapothoz tartozó tár nyitva van-e ebben az ablakban. Ha nem, vált (újratöltés).
 * restored: a lap megnyitásakor már ez volt az állapot (nem most lépett be).
 * @returns {Promise<{ stay: boolean, saved: boolean }>} stay: csak ekkor szabad a fiókkal szinkronizálni; saved: van-e
 *   elmentett fiók ezen az eszközön
 */
async function settleAccount(user, { restored = false } = {}) {
  const mine = ++turn;
  const no = { stay: false, saved: false };
  dropGuestQuestion(); // egy korábbi belépés kérdése már nem érvényes
  await appLoaded;
  listen();
  await refreshLocal();
  if (mine !== turn) return no;
  const load = async () => (await readProfiles()) || firstRecord(user, restored);
  const finish = async rec => ({ stay: await apply(rec, user), saved: !!rec.owner || rec.accounts.length > 0 });
  try {
    const first = await load();
    let answer = null;
    const progress = user && currentSlot() === guestSlot(first) ? ownProgress() : { any: false };
    if (progress.any && first.declined?.[user.uid] !== progress.stamp) {
      answer = await askGuestProgress(user, progress);
      if (mine !== turn || answer === null) return no; // közben más jelentkezett be vagy ki
    }
    return await withLock(LOCK, async () => {
      if (mine !== turn) return no;
      const rec = { accounts: [], declined: {}, ...(await load()) };
      if (!user) return finish({ ...rec, active: guestSlot(rec) });
      const { uid } = user;
      rec.labels = { ...rec.labels, [uid]: user.email || user.displayName || '' };
      const known = rec.owner === uid || rec.accounts.includes(uid);
      const inGuest = currentSlot() === guestSlot(rec);
      // A régi kulcsoknak nincs gazdája, és a fióknak még nincs tára: a haladás helyben a fiókhoz rendelhető
      if (inGuest && !currentSlot() && !rec.owner && !known && (answer === true || !progress.any)) {
        markFresh(); // a fiók itt még nem találkozott a felhőjével: az első szinkron összeadja a számlálókat
        await claimGuestFlags(); // és a vendégként adott csillagokat, zászlókat megtartja
        if (!(await saveLocal('words', 'stats'))) throw new Error('A mentés nem sikerült');
        return finish({ ...rec, active: '', owner: uid });
      }
      const next = { ...rec, active: accountSlot(rec, uid), accounts: known ? rec.accounts : [...rec.accounts, uid] };
      if (inGuest && answer === true) {
        const id = storeId();
        Object.assign(next, { adopt: { from: guestSlot(rec), to: next.active, id }, guest: 'guest.' + id });
      }
      if (inGuest && answer === false) next.declined = { ...rec.declined, [uid]: progress.stamp };
      return finish(next);
    });
  } catch (err) {
    console.error('[LexiLearn] Fiókváltás:', err);
    showToast('A fiókváltás nem sikerült. Töltsd újra az oldalt.');
    return no; // szinkron nélkül: inkább nem töltünk fel semmit, mint hogy rossz fiókhoz kerüljön
  }
}

// Az újratöltés előtt hagyott üzenet
appLoaded.then(() => {
  try {
    const text = sessionStorage.getItem(NOTICE_KEY);
    if (!text) return;
    sessionStorage.removeItem(NOTICE_KEY);
    showToast(text);
  } catch (e) { /* nincs sessionStorage */ }
});

export { ownProgress, settleAccount, page as _accountsPage };
