// LexiLearn – reading/attempts.js (V13.178)
// A szövegértés félbehagyott próbálkozása az eszközön (a V13.178 terv G pontja, 4.3).
//  - Fejezetenként egy mentés: kérdésenként a válaszok sorrendje és az eddigi választás. Minden válasz után íródik,
//    a localStorage egyetlen kulcsán (KEY), 7 napig. A felhőbe nem kerül (nem része az appData-nak), és amíg nincs
//    kész, az eredményekbe sem számít: a legutóbbi, a legjobb és az összesítés (store.js recordQuiz) továbbra is csak
//    a befejezett próbálkozásból íródik, egyszer (a felhasználó 1. feltétele).
//  - Olvasáskor minden mezőt ellenőrzünk (a felhasználó szabálya), és ha bármelyik hibás, a mentés törlődik:
//    ismert szöveg és fejezet, egyező kérdéssor-kivonat, a kérdésszámmal egyező hosszak, kérdésenként érvényes
//    válaszsorrend, üres vagy érvényes választás, 7 napon belüli (és nem jövőbeli) időpont. A befejezett állás sem
//    érvényes mentés: az már eredmény, kétszer nem számíthat.
//  - Befejezéskor és az Újra gombra törlődik. Ha a tár nem írható (megtelt, tiltott), az állás az app futása alatt a
//    memóriában marad.
// Formátum: { "<szöveg>/<fejezet>": { v: 1, h: a kérdéssor kivonata, o: [[2, 0, 1], …], p: [0, null, …], t: ms } }
import { slotKey } from '../core/profile.js';
import { textMeta } from './store.js';

const KEY = 'lexi_reading_attempts_v1';
const VERSION = 1;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const _mem = new Map(); // a tárba nem írható mentések: '<szöveg>/<fejezet>' → mentés

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const keyOf = (id, c) => `${id}/${c}`;

// A fejezet a szövegek indexében, ha van kérdése
function chapterOf(key) {
  const i = typeof key === 'string' ? key.lastIndexOf('/') : -1;
  if (i < 1) return null;
  const ch = textMeta(key.slice(0, i))?.ch.find(x => x.id === key.slice(i + 1));
  return ch && Number.isInteger(ch.q) && ch.q > 0 ? ch : null;
}

// Az index alapján ellenőrizhető mezők (a szöveg betöltése nélkül): változat, ismert szöveg és fejezet, kivonat,
// hosszak, időpont
function basicValid(key, e, now) {
  const ch = chapterOf(key);
  return isObj(e) && e.v === VERSION && !!ch && e.h === ch.qh && Array.isArray(e.o) && Array.isArray(e.p)
    && e.o.length === ch.q && e.p.length === ch.q && Number.isFinite(e.t) && e.t <= now && now - e.t <= MAX_AGE_MS;
}

// Kérdésenként a válaszok sorrendje: a 0 … n-1 számok egy permutációja (n a kérdés válaszainak száma)
const isOrder = (o, n) => Array.isArray(o) && o.length === n && o.every(Number.isInteger) && [...o].sort((a, b) => a - b).every((v, i) => v === i);
const isPick = (p, n) => p === null || (Number.isInteger(p) && p >= 0 && p < n);

// A betöltött szöveggel ellenőrizhető mezők is (a válaszok száma kérdésenként), és legyen megválaszolatlan kérdés
function fullValid(t, c, e, now) {
  const list = t.questions?.[c] || [];
  return basicValid(keyOf(t.id, c), e, now) && list.length === e.o.length
    && e.o.every((o, i) => isOrder(o, list[i].a.length)) && e.p.every((p, i) => isPick(p, list[i].a.length))
    && e.p.some(p => p === null);
}

function readAll() {
  let s = null;
  try { s = localStorage.getItem(slotKey(KEY)); } catch (e) { return {}; } // a tár nem olvasható: csak a memória
  if (s == null) return {};
  try { const o = JSON.parse(s); if (isObj(o)) return o; } catch (e) { /* sérült JSON */ }
  try { localStorage.removeItem(slotKey(KEY)); } catch (e) { /* a tár nem írható */ }
  return {};
}
function writeAll(all) {
  try {
    if (Object.keys(all).length) localStorage.setItem(slotKey(KEY), JSON.stringify(all));
    else localStorage.removeItem(slotKey(KEY));
    return true;
  } catch (e) { return false; }
}

// A hibás, lejárt vagy ismeretlen fejezethez tartozó mentések törlése; igaz, ha változott valami
function prune(all, now) {
  let changed = false;
  for (const k of Object.keys(all)) if (!basicValid(k, all[k], now)) { delete all[k]; changed = true; }
  for (const [k, e] of _mem) if (!basicValid(k, e, now)) _mem.delete(k);
  return changed;
}

// A fejezet érvényes félbehagyott próbálkozása: { order, picked }, vagy null (a hibás mentés törlődik)
function loadAttempt(t, c) {
  const now = Date.now(), k = keyOf(t?.id, c);
  const all = readAll();
  let changed = prune(all, now);
  // a memóriában csak akkor van, ha a tár nem volt írható: az az újabb állás
  const e = _mem.has(k) ? _mem.get(k) : Object.prototype.hasOwnProperty.call(all, k) ? all[k] : undefined;
  let out = null;
  if (e !== undefined) {
    if (fullValid(t, c, e, now)) out = { order: e.o.map(o => o.slice()), picked: e.p.slice() };
    else { delete all[k]; _mem.delete(k); changed = true; }
  }
  if (changed) writeAll(all);
  return out;
}

// A futó próbálkozás állása (minden válasz után, amíg van megválaszolatlan kérdés)
function saveAttempt(t, c, order, picked) {
  const ch = chapterOf(keyOf(t?.id, c));
  if (!ch) return;
  const now = Date.now(), k = keyOf(t.id, c);
  const all = readAll();
  prune(all, now);
  const e = { v: VERSION, h: ch.qh, o: order.map(o => o.slice()), p: picked.slice(), t: now };
  all[k] = e;
  if (writeAll(all)) { _mem.delete(k); return; }
  // megtelt vagy tiltott tár: az állás a memóriában (a tárban maradt régi állás ne jöjjön vissza)
  _mem.set(k, e);
  try { const rest = readAll(); if (k in rest) { delete rest[k]; writeAll(rest); } } catch (err) { /* a tár nem írható */ }
}

// A befejezett vagy újrakezdett próbálkozás mentése törlődik
function clearAttempt(id, c) {
  const k = keyOf(id, c);
  _mem.delete(k);
  const all = readAll();
  if (Object.prototype.hasOwnProperty.call(all, k)) { delete all[k]; writeAll(all); }
}

export { KEY as ATTEMPTS_KEY, MAX_AGE_MS as ATTEMPT_MAX_AGE_MS, clearAttempt, loadAttempt, saveAttempt };
