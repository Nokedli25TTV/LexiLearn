// LexiLearn – app/accounts.js
// V13.178: fiókváltás ugyanazon az eszközön. Be- és kijelentkezéskor az app a fiók saját tárára vált (js/core/profile.js):
// a mostani haladást elmenti a saját helyére, feljegyzi az új tárat, és újratölti az oldalt. Egyik fiók adatát sem törli
// és nem írja a másikéba. A bejelentkezés nélkül szerzett haladás csak kérdés és igenlő válasz után kerül egy fiókhoz.
import { DATA_GROUPS, WORD_MODES } from '../core/modes.js';
import { setSharedPart, storeId, stores, withLock } from '../core/local-store.js';
import { stableStringify } from '../core/merge.js';
import { progressOf } from '../core/progress.js';
import { accountSlot, appLoaded, currentSlot, guestSlot, readProfiles, writeProfiles } from '../core/profile.js';
import { isGroupOpen, openExtraGroups, saveState, worthSaving } from '../core/storage.js';
import { showToast } from '../ui/toast.js';
import { askGuestProgress, dropGuestQuestion } from './auth-ui.js';

const KEY = DATA_GROUPS.core.keys;
const openGroupNames = () => Object.keys(DATA_GROUPS).filter(isGroupOpen);
const LOCK = 'lexi-profiles';
const SAVE_WAIT_MS = 3000;
const NOTICE_KEY = 'lexi_notice'; // sessionStorage: üzenet az újratöltés utánra
const page = { reload: () => location.reload() }; // a tesztek cserélik

/* ── Van-e haladás a nyitott tárban ──────────────────────── */
// Minden nyelv haladása, a rejtetté is: a kérdésre adott válasz az egészre vonatkozik
function ownProgress() {
  const { words, stats, lists, days } = progressOf(WORD_MODES);
  // Ujjlenyomat: ugyanarra a haladásra ugyanattól a fióktól nem kérdezünk kétszer
  const text = stableStringify([words, stats, lists]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return { any: words.length + stats.length + lists.length > 0, words: words.length, days, stamp: `${text.length}-${h.toString(36)}` };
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
// A gazda csak a közös csoportot egyeztethette a felhővel: a többi nyelvből itt most kezdődik (vagy a bejelentkezés visszajelzése előtt
// kezdődött) minden, tehát külön szerzett haladás, az első szinkron ezt is összeadja a másik eszközével
async function markExtraGroups() {
  for (const name of openGroupNames().filter(n => n !== 'core')) {
    const store = stores[name];
    if (store.cloudMarks().words) continue;
    store.markFresh();
    if (await worthSaving(name) && !(await store.saveLocal('words', 'stats'))) throw new Error('A mentés nem sikerült');
  }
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
  // egy másik ablakban azóta kezdett nyelv is; ha most nem olvasható be, zárva marad: nem szinkronizál, és nem ír
  await openExtraGroups(await readProfiles().catch(() => null)).catch(err => console.warn('[LexiLearn] Betöltési hiba:', err));
  await Promise.all(openGroupNames().map(name => stores[name].refreshLocal()));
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
      const stored = await readProfiles();
      const rec = { accounts: [], declined: {}, ...(stored || await firstRecord(user, restored)) };
      if (!stored && rec.owner) await markExtraGroups();
      if (!user) return finish({ ...rec, active: guestSlot(rec) });
      const { uid } = user;
      rec.labels = { ...rec.labels, [uid]: user.email || user.displayName || '' };
      const known = rec.owner === uid || rec.accounts.includes(uid);
      const inGuest = currentSlot() === guestSlot(rec);
      // A régi kulcsoknak nincs gazdája, és a fióknak még nincs tára: a haladás helyben a fiókhoz rendelhető
      if (inGuest && !currentSlot() && !rec.owner && !known && (answer === true || !progress.any)) {
        for (const name of openGroupNames()) {
          const store = stores[name];
          store.markFresh(); // a fiók itt még nem találkozott a felhőjével: az első szinkron összeadja a számlálókat
          await store.claimGuestFlags(); // és a vendégként adott csillagokat, zászlókat megtartja
          // Egy megnyitott, de még üres nyelvnek nem készül tára: a következő megnyitás is új fiókénak látja (core/storage.js)
          if (!(await worthSaving(name))) continue;
          if (!(await store.saveLocal('words', 'stats'))) throw new Error('A mentés nem sikerült');
        }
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
