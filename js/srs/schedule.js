// LexiLearn – srs/schedule.js
// V13.5: ismétlésütemezés szavakra. A kártya állapota a szó stats-ában él:
//   word.stats.srs = { due: 'YYYY-MM-DD', s: stabilitás, d: nehézség, last: 'YYYY-MM-DD', reps, lapses }
// A stats-szal együtt mentődik és szinkronizálódik (helyi tár + felhő), külön kezelés nélkül.
import { addDays, dateKey, keyToDate, todayKey } from '../core/dates.js';
import { hasText } from '../core/merge.js';
import { isLearnedWord, isPracticeLearned } from '../goal/jlpt.js';
import { AGAIN, W, intervalFor, previewAll, retrievability } from './fsrs.js';

const REVIEW_BATCH_SIZE = 20;       // egy alkalom legfeljebb ennyi kártya (5-15 perces alkalmak)
const SEED_SPREAD_MAX_DAYS = 21;    // a már tanult szavak beosztása legfeljebb 3 hétre
const SEED_MIN_PER_DAY = 15;
const PRACTICE_BACKLOG_PER_DAY = 5; // a régi, csak gyakorlásból megtanult szavak napi adagja (módonként)
const REVERSE_MIN_INTERVAL = 7;     // V13.31: fordított kártya csak a már stabil szóhoz (az eredeti köze legalább ennyi nap)
const REVERSE_PER_DAY = 5;          // ... és módonként naponta legfeljebb ennyi új

const round4 = x => Math.round(x * 10000) / 10000;
const daysBetween = (fromKey, toKey) => Math.round((keyToDate(toKey) - keyToDate(fromKey)) / 86400000);
const shiftKey = (key, n) => dateKey(addDays(keyToDate(key), n));

// V13.31: a fordított (magyar → japán / angol) kártya a stats.srsRev mezőben él, saját ütemezéssel
const fieldOf = rev => (rev ? 'srsRev' : 'srs');
function srsOf(word, rev = false) { return (word.stats && word.stats[fieldOf(rev)]) || null; }
// Új kártya: még nem értékelted (a fordított kártya első megjelenéséig nincs stabilitása)
const isFresh = card => !card || !(card.s > 0);
// V13.178: mikor esedékes valójában. A fordított kártya nem jön ugyanaznap, amikor az eredetit értékelted: ha az ma
// megtörtént, vagy ma még hátravan, a fordított legkorábban holnapi. A tárolt due nem változik (null: nincs kártya).
function cardDue(word, rev = false, today = todayKey()) {
  const s = srsOf(word, rev);
  if (!s || !hasText(word)) return null; // amelyik szót ez a verzió még nem ismeri, az nem kérdezhető
  const fwd = rev && s.due <= today ? srsOf(word) : null;
  return fwd && (fwd.last === today || fwd.due <= today) ? shiftKey(today, 1) : s.due;
}
function isDue(word, today = todayKey(), rev = false) { const due = cardDue(word, rev, today); return !!due && due <= today; }

// Esedékes szavak: a legrégebben esedékes elöl, azon belül a leginkább felejtett
function getDueWords(words, today = todayKey()) {
  const r = w => { const s = srsOf(w); return retrievability(daysBetween(s.last, today), s.s); };
  return words.filter(w => isDue(w, today))
    .sort((a, b) => a.stats.srs.due.localeCompare(b.stats.srs.due) || (r(a) - r(b)) || String(a.id).localeCompare(String(b.id)));
}

// Minden esedékes kártya (eredeti és fordított): a korábban esedékes elöl, azonos napon az eredeti előbb
function getDueCards(words, today = todayKey()) {
  const fwd = getDueWords(words, today).map(word => ({ word, rev: false }));
  const rev = words.filter(w => isDue(w, today, true))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))
    .map(word => ({ word, rev: true }));
  return [...fwd, ...rev].sort((x, y) => srsOf(x.word, x.rev).due.localeCompare(srsOf(y.word, y.rev).due));
}

// Előrejelzés a Kezdőlapra: ma esedékes, holnap, és a következő 7 nap (holnaptól); kártyákban számolva
function dueForecast(words, today = todayKey()) {
  const tomorrow = shiftKey(today, 1), weekEnd = shiftKey(today, 7);
  let due = 0, tomorrowCount = 0, week = 0;
  words.forEach(w => [false, true].forEach(rev => {
    const d = cardDue(w, rev, today);
    if (!d) return;
    if (d <= today) due++;
    else if (d <= weekEnd) { week++; if (d === tomorrow) tomorrowCount++; }
  }));
  return { due, tomorrow: tomorrowCount, week };
}

// A négy értékelés következménye (a gombok alatti "ma / 2 n / 4 n / 9 n")
function previewWord(word, today = todayKey(), rev = false) {
  const s = srsOf(word, rev);
  return isFresh(s) ? previewAll(null, 0) : previewAll({ s: s.s, d: s.d }, daysBetween(s.last, today));
}

function rateWord(word, rating, today = todayKey(), rev = false) {
  const prev = srsOf(word, rev);
  const p = previewWord(word, today, rev)[rating];
  const from = rev && prev ? (isFresh(prev) ? prev.last : prev.from) : null; // a fordított kártya kiosztásának napja (trimReverseCards)
  word.stats[fieldOf(rev)] = {
    due: shiftKey(today, p.days), s: round4(p.s), d: round4(p.d), last: today,
    reps: (prev ? prev.reps || 0 : 0) + 1,
    lapses: (prev ? prev.lapses || 0 : 0) + (!isFresh(prev) && rating === AGAIN ? 1 : 0),
    ...(from ? { from } : {})
  };
  return word.stats[fieldOf(rev)];
}

// A kártya saját ismétlési köze (napban), a megtartási arány friss / rögzült bontásához
function cardInterval(word, rev = false) {
  const s = srsOf(word, rev);
  return isFresh(s) ? 0 : intervalFor(s.s);
}

/* ── V13.31: fordított kártyák (magyar → japán / angol) ──
   Csak a már stabil szó kap: ha az eredeti kártya köze legalább REVERSE_MIN_INTERVAL nap. Módonként naponta
   legfeljebb REVERSE_PER_DAY új (vagy amennyit a mód előír: modes.js, reversePerDay), a legstabilabbal kezdve, hogy ne torlódjon az
   Ismétlés. A napi számláló a
   globalStats-ban van, így két eszközön sem jön kétszer annyi. V13.178: holnaptól esedékes, hogy az aznap értékelt
   szó ne jöjjön vissza még aznap a másik irányban. Melyik mód kap ilyet, azt a hívó dönti el. */
const byStability = (a, b) => ((b.stats.srs?.s || 0) - (a.stats.srs?.s || 0)) || String(a.id).localeCompare(String(b.id));
function seedReverseCards(words, gs, today = todayKey(), perDay = REVERSE_PER_DAY) {
  if (!gs) return 0;
  const already = gs.reverseSeeded && gs.reverseSeeded.day === today ? gs.reverseSeeded.n : 0;
  const room = perDay - already;
  if (room <= 0) return 0;
  const ready = words.filter(w => w.stats && w.stats.srs && !w.stats.srsRev && !w.stats.srsRevSuspended
      && isLearnedWord(w) && hasText(w) && intervalFor(w.stats.srs.s) >= REVERSE_MIN_INTERVAL)
    .sort(byStability)
    .slice(0, room);
  ready.forEach(w => { w.stats.srsRev = { due: shiftKey(today, 1), s: 0, d: 0, last: today, reps: 0, lapses: 0 }; });
  if (ready.length) gs.reverseSeeded = { day: today, n: already + ready.length };
  return ready.length;
}

// Két eszköz a szinkron előtt más-más szavakhoz is kioszthatja a napi adagot, és az összefésülés mindkettőét megtartja. A ráadás
// lekerül, és egy későbbi napon újra sorra kerülhet: kiosztási naponként a keret erejéig marad új kártya, a legstabilabb szavaké,
// így mindkét eszköz ugyanazokat hagyja meg, akkor is, ha csak napok múlva találkoznak. Az értékelt kártya a saját kiosztási napja
// keretét fogyasztja (from), de sosem kerül le; ha a napja nem ismert, nem számít bele. Haladás így nem vész el: a levett kártyákat
// a tanuló még egyszer sem értékelte.
function trimReverseCards(words, perDay = REVERSE_PER_DAY) {
  const days = new Map();
  words.forEach(w => {
    const card = w.stats?.srsRev, given = card && (isFresh(card) ? card.last : card.from);
    if (!given) return;
    if (!days.has(given)) days.set(given, { room: perDay, fresh: [] });
    if (isFresh(card)) days.get(given).fresh.push(w); else days.get(given).room--;
  });
  const extra = [...days.values()].flatMap(({ room, fresh }) => fresh.sort(byStability).slice(Math.max(0, room)));
  extra.forEach(w => { delete w.stats.srsRev; });
  return extra.length;
}

// V13.97: ismétlőkártyája csak megtanult szónak van. A napi tanulás "Tudom" gombja csak elkezdi a szót
// (Tanulás alatt), kártyát az ötödik egymás utáni gyakorlótalálat ad. A korábban a "Tudom"-mal kapott
// kártyát a még meg nem tanult szóról betöltéskor (és szinkron után) levesszük; a kézi szüneteltetés marad.
function dropLearningCards(words) {
  let dropped = 0;
  words.forEach(w => {
    const s = w.stats;
    if (!s || isLearnedWord(w)) return;
    if (s.srs || s.srsRev) dropped++;
    delete s.srs;
    delete s.srsRev;
    delete s.reviewPasses;
  });
  return dropped;
}

// V13.27: a gyakorlásban most megtanult szó első értékelése a kör végén (Nehéz / Jó / Könnyű).
// A kártya már Jó értékeléssel létrejött, ez csak felülírja, mintha most értékelnéd először.
function rescheduleNewCard(word, rating, today = todayKey()) {
  if (word.stats) delete word.stats.srs;
  return rateWord(word, rating, today);
}

// Egy teljesen új kártya értékeléseinek következménye (a kör végi gombok alatt)
function newCardPreview() {
  return previewAll(null, 0);
}

// Szabad gyakorlásban (kvíz, gépelős, mondat) elrontott, kártyával rendelkező szó legkésőbb
// holnap visszajön. Kártyát a gyakorlás csak az ötödik egymás utáni találatnál hoz létre: így
// egy véletlenül kiválasztott, későbbi lecke nehéz szava nem kerül be az ismétlésbe.
function practiceLapse(word, today = todayKey()) {
  const tomorrow = shiftKey(today, 1);
  const s = srsOf(word);
  if (!s) return s;
  if (s.due > tomorrow) {
    s.due = tomorrow;
  }
  return word.stats.srs;
}

/* ── Már megtanult szavak beosztása (az SRS bevezetésekor, és ha szinkronból ütemezés nélküli szó jön) ──
   A meglévő eredményekből becsül stabilitást és nehézséget:
   - megtanult, még nem kvízelt: mint egy friss Jó értékelés
   - az utolsó válasz hibás volt (sorozat 0): 1 nap
   - egymás utáni helyes válaszok: minden további kb. 1,9-szeres köz, a pontossággal súlyozva
   Ami így már esedékes lenne, azt a leginkább felejtettel kezdve napi adagokra osztja (legfeljebb 3 hét).
   V13.97: a csak elkezdett (Tanulás alatt) szó nem kap kártyát. */
function hasHistory(w) {
  return !!(w.stats?.learnedAt || w.stats?.introducedAt) && isLearnedWord(w) && !w.stats.srsSuspended;
}

function estimateCard(w, today) {
  const st = w.stats;
  const tc = st.totalCorrect || 0, tw = st.totalWrong || 0, total = tc + tw;
  const acc = total ? tc / total : 1;
  const lastKey = st.lastAttempt ? dateKey(new Date(st.lastAttempt)) : (st.learnedAt || st.introducedAt || today);
  let s;
  if (total === 0) s = W[2];
  else if (!(st.streak > 0)) s = 1;
  else s = Math.min(120, Math.max(1, 2.5 * Math.pow(1.9, st.streak - 1) * (0.5 + acc / 2)));
  const d = total < 3 ? 5 : Math.min(10, Math.max(1, 5 + (0.85 - acc) * 12));
  const last = lastKey > today ? today : lastKey;
  return { s: round4(s), d: round4(d), last, due: shiftKey(last, intervalFor(s)), reps: total > 0 ? 1 : 0, lapses: 0 };
}

function seedMissing(words, today = todayKey()) {
  const fresh = words.filter(w => w.stats && !w.stats.srs && hasHistory(w));
  if (!fresh.length) return 0;
  const cards = fresh.map(w => ({ w, c: estimateCard(w, today) }));
  const overdue = cards.filter(x => x.c.due <= today)
    .sort((a, b) => retrievability(daysBetween(a.c.last, today), a.c.s) - retrievability(daysBetween(b.c.last, today), b.c.s));
  const perDay = Math.max(SEED_MIN_PER_DAY, Math.ceil(overdue.length / SEED_SPREAD_MAX_DAYS));
  overdue.forEach((x, i) => { x.c.due = shiftKey(today, Math.floor(i / perDay)); });
  cards.forEach(x => { x.w.stats.srs = x.c; });
  return cards.length;
}

// V13.27: a V13.27 előtt csak gyakorlásból megtanult szavaknak nincs kártyájuk, így sosem jöttek vissza.
// Módonként legfeljebb napi 5-tel, a leginkább felejtettel kezdve kerülnek be, hogy ne torlódjon az ismétlési sor.
function seedPracticeBacklog(words, today = todayKey()) {
  const waiting = words.filter(w => w.stats && !w.stats.srs && !w.stats.srsSuspended && !w.stats.learnedAt && !w.stats.introducedAt && isPracticeLearned(w));
  const cards = waiting.map(w => ({ w, c: estimateCard(w, today) }))
    .sort((a, b) => retrievability(daysBetween(a.c.last, today), a.c.s) - retrievability(daysBetween(b.c.last, today), b.c.s));
  cards.forEach((x, i) => {
    x.c.due = shiftKey(today, Math.floor(i / PRACTICE_BACKLOG_PER_DAY));
    x.w.stats.srs = x.c;
  });
  return cards.length;
}

// "ma", "1 n", "12 n", "3 hó", "1,5 év"
function fmtInterval(days) {
  if (days <= 0) return 'ma';
  if (days < 30) return `${days} n`;
  if (days < 365) return `${Math.round(days / 30)} hó`;
  return `${(Math.round(days / 36.5) / 10).toLocaleString('hu-HU')} év`;
}

export { PRACTICE_BACKLOG_PER_DAY, REVERSE_MIN_INTERVAL, REVERSE_PER_DAY, REVIEW_BATCH_SIZE, cardDue, cardInterval, daysBetween, dropLearningCards, dueForecast, fmtInterval, getDueCards, getDueWords, hasHistory, isDue, newCardPreview, practiceLapse, seedReverseCards,
  previewWord, rateWord, rescheduleNewCard, seedMissing, seedPracticeBacklog, shiftKey, srsOf, trimReverseCards };
