// LexiLearn – practice/lesson-test-run.js (V13.175)
// A Lecke-zárás tartós folyamata, DOM nélkül.
// - A zárás 10 szavas részkörökben halad. Az első felmérés minden szót egyszer kérdez, induláskor összekevert,
//   utána rögzített sorrendben. Az 1–2 szavas maradék az utolsó részkörhöz kerül (legfeljebb 12 szavas részkör).
// - A felmérés után csak a hibás szavak jönnek vissza, legfeljebb 10-esével. A helyes szó nem kerül vissza,
//   a kijavított szó egyszer számít.
// - A lecke akkor zárul le, ha a helyes válaszok száma eléri az összes szó 90%-át, felfelé kerekítve
//   (60 → 54, 70 → 63, 75 → 68, 80 → 72). Egész számokkal számolunk, lebegőpontos kerekítés nélkül.
// - Az állapot a japán statisztikában van (globalStats.lessonTestRuns, leckénként egy), minden válasz után mentődik
//   és szinkronizál. A félbehagyott kör helyi mentése (resume.js) csak a részkörön belüli helyet adja hozzá.
// - A tárolt adatot minden olvasáskor ellenőrizzük: a hibás folyamat nem létezik, a megváltozott szólistájú
//   nem folytatható (újraindítható).
// - Az eredmények (globalStats.lessonTests) szerkezete a régi: a felmérés vége egy próbálkozás, a javítás ezt
//   frissíti, a legjobb eredmény soha nem csökken.

const RUN_VERSION = 1;
const PASS_PCT = 90;
const CHUNK_SIZE = 10;
const MERGE_MAX = 2;
const HISTORY_MAX = 12;
const MAX_WORDS = 1000;
const MAX_ID_LEN = 300;

// Kérdésfajták: a gyakorlómotor meglévő típusai, szavanként más iránnyal
const KINDS = {
  meaning: { type: 'classic',   direction: 'en-hu', label: 'jelentés' },
  reverse: { type: 'classic',   direction: 'hu-en', label: 'magyarból' },
  typed:   { type: 'hardcore',  direction: 'hu-en', label: 'gépelés' },
  listen:  { type: 'listening', direction: 'en-hu', label: 'hallás' }
};
const ROTATION = ['meaning', 'reverse', 'typed', 'listen'];

const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const isPlain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const isId = id => typeof id === 'string' && id.length > 0 && id.length <= MAX_ID_LEN;
const isTime = t => typeof t === 'number' && Number.isFinite(t) && t > 0;

// A toldalék (~さい) és a több alakú szó (なに/なん) gépelve és hallásból nem kérdezhető egyértelműen
const isAffix = w => /^[~〜]|[~〜]$/.test(w.en);
const hasVariants = w => /[/／]/.test(w.en);

function kindFor(word, wanted) {
  if (wanted === 'typed' && (isAffix(word) || hasVariants(word))) return 'reverse';
  if (wanted === 'listen' && (isAffix(word) || hasVariants(word))) return 'meaning';
  return wanted;
}

// Ennyi helyes válasz kell a lezáráshoz: az összes szó 90%-a, felfelé kerekítve
function lessonTestNeed(total) {
  const n = Number.isInteger(total) && total > 0 ? total : 0;
  return Math.floor((n * PASS_PCT + 99) / 100);
}

// Lefelé kerekített százalék, így 90% csak a küszöbtől látszik
const floorPct = (right, total) => (total > 0 ? Math.floor(right * 100 / total) : 0);

// A részkörök mérete: 10-esével; az 1–2 szavas maradék az utolsó részkörhöz kerül, a 3–9 szavas külön részkör
function chunkSizes(total) {
  if (!Number.isInteger(total) || total <= 0) return [];
  const full = Math.floor(total / CHUNK_SIZE);
  const rest = total % CHUNK_SIZE;
  const sizes = Array(full).fill(CHUNK_SIZE);
  if (rest > 0 && rest <= MERGE_MAX && full > 0) sizes[full - 1] += rest;
  else if (rest > 0) sizes.push(rest);
  return sizes;
}

function chunksOf(ids) {
  const out = [];
  let at = 0;
  chunkSizes(ids.length).forEach(n => { out.push(ids.slice(at, at + n)); at += n; });
  return out;
}

// Szavanként a kérdésfajta: körben váltakozva, a megadott kezdéssel; a hallás kikapcsolható
function assignKinds(words, listen, offset = 0) {
  const rotation = listen ? ROTATION : ROTATION.filter(k => k !== 'listen');
  const start = Number.isInteger(offset) && offset >= 0 ? offset : 0;
  return Object.fromEntries(words.map((w, i) => [w.id, kindFor(w, rotation[(start + i) % rotation.length])]));
}

// Új folyamat a lecke (már összekevert) szavaiból. Az azonosító az indítás ideje és egy véletlen rész: az újraindított
// zárás akkor is új azonosítót kap, ha ugyanabban a pillanatban indul.
function createRun(lesson, words, { listen = true, offset = 0, now = Date.now(), nonce = Math.random().toString(36).slice(2, 8) } = {}) {
  return {
    v: RUN_VERSION, id: `lt${Number(lesson)}-${now.toString(36)}-${String(nonce).replace(/[^a-z0-9]/gi, '').slice(0, 8)}`, lesson: Number(lesson),
    ids: words.map(w => w.id), kinds: assignKinds(words, !!listen, offset), listen: !!listen,
    right: [], wrong: [], firstRight: null, firstAt: null, fixRounds: 0, started: now, updated: now
  };
}

// A tárolt folyamat ellenőrzése. Eredmény: { status: 'ok', run } (folytatható), { status: 'changed', run }
// (a lecke szólistája azóta megváltozott, nem folytatható), vagy null (hibás vagy más leckéé).
function checkRun(raw, lesson, lessonIds) {
  if (!isPlain(raw) || raw.v !== RUN_VERSION) return null;
  if (!Number.isInteger(raw.lesson) || raw.lesson < 1 || raw.lesson !== Number(lesson)) return null;
  if (typeof raw.id !== 'string' || !raw.id || raw.id.length > 64) return null;
  const { ids, right, wrong, kinds } = raw;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_WORDS || !ids.every(isId)) return null;
  const all = new Set(ids);
  if (all.size !== ids.length) return null;
  if (!Array.isArray(right) || !Array.isArray(wrong)) return null;
  const seen = new Set();
  for (const id of [...right, ...wrong]) {
    if (!all.has(id) || seen.has(id)) return null;
    seen.add(id);
  }
  if (!isPlain(kinds) || !ids.every(id => own(kinds, id) && typeof kinds[id] === 'string' && own(KINDS, kinds[id]))) return null;
  if (typeof raw.listen !== 'boolean') return null;
  if (!raw.listen && ids.some(id => kinds[id] === 'listen')) return null;
  const assessed = seen.size === ids.length;
  if (raw.firstRight === null || raw.firstRight === undefined) {
    if (assessed) return null; // a felmérés vége mindig rögzíti az első eredményt
  } else if (!Number.isInteger(raw.firstRight) || raw.firstRight < 0 || raw.firstRight > right.length || !assessed) {
    return null;
  }
  if (raw.firstAt !== null && raw.firstAt !== undefined && !isTime(raw.firstAt)) return null;
  if (!Number.isInteger(raw.fixRounds) || raw.fixRounds < 0) return null;
  if (!isTime(raw.started) || !isTime(raw.updated)) return null;
  const current = new Set(Array.isArray(lessonIds) ? lessonIds : []);
  const same = current.size === all.size && ids.every(id => current.has(id));
  return { status: same ? 'ok' : 'changed', run: raw };
}

// A folyamat állása: fázis (felmérés, javítás, kész), részkörök, a lezáráshoz hiányzó helyes válaszok
function runProgress(run) {
  const total = run.ids.length;
  const right = run.right.length;
  const wrong = run.wrong.length;
  const asked = right + wrong;
  const need = lessonTestNeed(total);
  const askedSet = new Set([...run.right, ...run.wrong]);
  const chunks = chunksOf(run.ids);
  const assessing = asked < total;
  const open = chunks.findIndex(c => c.some(id => !askedSet.has(id)));
  return {
    total, right, wrong, asked, left: total - asked, need, missing: Math.max(0, need - right),
    pct: floorPct(right, total),
    firstRight: Number.isInteger(run.firstRight) ? run.firstRight : null,
    firstPct: Number.isInteger(run.firstRight) ? floorPct(run.firstRight, total) : null,
    phase: assessing ? 'assess' : right >= need ? 'pass' : 'fix',
    chunks: chunks.length,
    chunk: assessing ? open + 1 : chunks.length,
    chunksDone: chunks.filter(c => c.every(id => askedSet.has(id))).length,
    fixRounds: run.fixRounds, listen: run.listen
  };
}

// A következő kör szavai: felmérésben az első nyitott részkör még nem kérdezett szavai (rögzített sorrendben),
// javításban a hibás szavak közül az első legfeljebb 10
function nextRoundIds(run) {
  const asked = new Set([...run.right, ...run.wrong]);
  if (asked.size < run.ids.length) {
    const chunk = chunksOf(run.ids).find(c => c.some(id => !asked.has(id))) || [];
    return chunk.filter(id => !asked.has(id));
  }
  if (run.right.length >= lessonTestNeed(run.ids.length)) return [];
  return run.wrong.slice(0, CHUNK_SIZE);
}

// Egy válasz a folyamatba. Felmérésben a szó egyszer számít; javításban a hibás szó helyes válasszal a helyesek
// közé kerül, újabb hibával a hibás lista végére (a következő javítókör a még nem próbáltakkal kezd). A helyes szó
// nem változik. Eredmény: { changed, assessed (most lett kész a felmérés), passed (elérte a küszöböt) }.
function answerRun(run, id, ok, now = Date.now()) {
  const none = { changed: false, assessed: false, passed: false };
  if (!run || !run.ids.includes(id)) return none;
  const inRight = run.right.includes(id);
  const inWrong = run.wrong.includes(id);
  const assessing = run.right.length + run.wrong.length < run.ids.length;
  if (assessing) {
    if (inRight || inWrong) return none;
    (ok ? run.right : run.wrong).push(id);
  } else {
    if (!inWrong) return none;
    run.wrong.splice(run.wrong.indexOf(id), 1);
    (ok ? run.right : run.wrong).push(id);
  }
  run.updated = now;
  const complete = run.right.length + run.wrong.length === run.ids.length;
  const assessed = assessing && complete;
  if (assessed) { run.firstRight = run.right.length; run.firstAt = now; }
  return { changed: true, assessed, passed: complete && run.right.length >= lessonTestNeed(run.ids.length) };
}

/* ── Eredmények (globalStats.lessonTests) ───────────────── */

const bestOf = r => (r && typeof r.best === 'number' && Number.isFinite(r.best) ? r.best : 0);
const missedOf = run => run.wrong.map(id => ({ id, kind: run.kinds[id] || null }));

// Az első felmérés vége: egy próbálkozás az eredmények közé. A régi eredmény, az előzmények és a legjobb megmaradnak.
// A V13.124 előtti bejegyzésnek nincs előzménye: az egyetlen ismert próbálkozás lesz az első eleme.
function recordAssessment(tests, run, date) {
  const key = String(run.lesson);
  const prev = isPlain(tests[key]) ? tests[key] : null;
  const total = run.ids.length;
  const pct = floorPct(run.right.length, total);
  const history = prev ? (Array.isArray(prev.history) ? prev.history : [{ date: prev.date, pct: prev.pct, total: prev.total }]) : [];
  const attempts = prev ? (Number.isInteger(prev.attempts) && prev.attempts > 0 ? prev.attempts : 1) : 0;
  tests[key] = {
    date, pct, total, best: Math.max(pct, bestOf(prev)), attempts: attempts + 1,
    history: [...history, { date, pct, total, listen: run.listen, first: pct }].slice(-HISTORY_MAX),
    missed: missedOf(run), run: run.id
  };
  return tests[key];
}

// Javítás közben a folyamat próbálkozása frissül: a százalék, a dátum és a még hibás szavak. A legjobb nem csökken.
function updateAttempt(tests, run, date) {
  const r = tests[String(run.lesson)];
  if (!isPlain(r) || r.run !== run.id) return null;
  const pct = floorPct(run.right.length, run.ids.length);
  r.pct = pct;
  r.date = date;
  r.best = Math.max(pct, bestOf(r));
  r.missed = missedOf(run);
  const last = Array.isArray(r.history) ? r.history[r.history.length - 1] : null;
  if (isPlain(last) && last.first !== undefined) { last.pct = pct; last.date = date; }
  return r;
}

export {
  CHUNK_SIZE, HISTORY_MAX, KINDS, PASS_PCT, ROTATION, answerRun, assignKinds, bestOf, checkRun, chunkSizes, chunksOf,
  createRun, floorPct, kindFor, lessonTestNeed, nextRoundIds, recordAssessment, runProgress, updateAttempt
};
