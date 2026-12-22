// LexiLearn – core/profile.js
// V13.178: melyik fiók haladása van nyitva ezen az eszközön. Minden fióknak saját tára van, így két felhasználó haladása
// nem keveredhet: ami a lapon látszik és amit a lap ment, mindig egyetlen tárhoz tartozik.
//
// Egy tár neve: '' (a régi, utótag nélküli kulcsok: lexi_words, …), 'guest' (bejelentkezés nélkül) vagy 'u.<uid>'. A kulcs
// neve ebből: lexi_words, lexi_words@guest, lexi_words@u.<uid>. A régi kulcsok azé a fióké, amelyikkel az eszköz a
// frissítéskor szinkronizált; ha nem volt ilyen, a bejelentkezés nélküli haladásé.
//
// A nyilvántartás (lexi_profiles): { active: a nyitott tár, owner: a régi kulcsok gazdája vagy null, accounts: a többi fiók,
// declined: { uid: melyik bejelentkezés nélküli haladást nem kérte }, adopt: { from, to, id } egy átvétel, amíg be nem fejeződik,
// guest: a vendég tár neve az első átvétel után, spent: a már átvett vendég tárak, labels: { uid: e-mail-cím } a visszaállító
// lap felirataihoz }
//
// Egy ablak tára a betöltéstől az újratöltésig nem változik. Fiókváltáskor (js/app/accounts.js) az oldal újratöltődik, így
// semmilyen, a memóriában maradt haladás nem juthat át a másik fiókhoz.
const RECORD_KEY = 'lexi_profiles';
const GUEST = 'guest';

let slot = '';
const slotKeyOf = (name, of) => (of ? `${name}@${of}` : name);
const slotKey = name => slotKeyOf(name, slot);
const currentSlot = () => slot;
const accountSlot = (rec, uid) => (rec.owner === uid ? '' : 'u.' + uid);
// Átvétel után a vendég tár új nevet kap (guest.<azonosító>): egy lemaradt ablak régi vendég állapota így nem kerülhet vissza
const guestSlot = rec => rec.guest || (rec.owner ? GUEST : '');
const isGuestSlot = of => of === GUEST || of.startsWith(GUEST + '.');

const readProfiles = async () => (await localforage.getItem(RECORD_KEY)) || null;
const writeProfiles = rec => localforage.setItem(RECORD_KEY, rec);

// A betöltés első lépése (loadState): innentől minden kulcs a nyitott táré
async function openProfile() {
  const rec = await readProfiles();
  slot = rec?.active || '';
  return rec;
}

// A betöltés végéig a fiókváltás és a szinkron vár: addig a memóriában még nem a nyitott tár tartalma van
let markLoaded;
const appLoaded = new Promise(ok => { markLoaded = ok; });

/* ── A localStorage személyes kulcsai (félbehagyott körök, olvasás helye) ── */
const PERSONAL = /^lexi_(exam_run|exam_run_.+|reading_attempts_v1|course_pos_v1|course_seen_v1|round_.+|practice_run_.+)$/;

// Átvételkor: ami a célban még nincs, átkerül; a forrásban semmi sem marad
function moveRuns(from, to) {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.forEach(k => {
      const at = k.indexOf('@'), name = at < 0 ? k : k.slice(0, at);
      if ((at < 0 ? '' : k.slice(at + 1)) !== from || !PERSONAL.test(name)) return;
      const target = slotKeyOf(name, to);
      if (localStorage.getItem(target) === null) localStorage.setItem(target, localStorage.getItem(k));
      localStorage.removeItem(k);
    });
  } catch (e) { /* nincs localStorage */ }
}

export { GUEST, accountSlot, appLoaded, currentSlot, guestSlot, isGuestSlot, markLoaded, moveRuns, openProfile, readProfiles, slotKey, slotKeyOf, writeProfiles };
