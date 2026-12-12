// V13.172: a leckék félbehagyott köre (features/course-quiz.js, core/round-runs.js 'lesson').
// - Mindhárom fajta (ellenőrző, hallás utáni, olvasás) folytatható: a mentés a lecke azonosítóját, a lecke adatának
//   változatát (hash), a kör fajtáját és a kártyákat őrzi, a kártyákat sorszámként a lecke anyagába (a kérdések szövege
//   nincs a mentésben). A folytatás ugyanazt a kört állítja vissza ugyanazokkal a kérdésekkel és lehetőség-sorrenddel,
//   a következő megválaszolatlan kérdésnél; a megválaszoltak nem számolódnak el újra (napi napló).
// - A lecke azonosítója és a kör fajtája együtt azonosítja a mentést: más lecke, más fajta, frissült lecke, ismeretlen
//   lecke, hamis válaszlista vagy sorszám esetén a kör nem folytatható (és semmi nem kerül a statisztikába).
// - A courseRounds a kör végén egyszer frissül; a Hibáim újra köre nem keveredik az eredeti körrel, és nem számít
//   eredménynek; az Elvetem a courseRounds-hoz nem nyúl.
// - A Folytatom sáv a lecke olvasójának Ellenőrizd magad lapján (csak a lecke saját köre) és a Nyelvtan Leckék fülén.
// - A tanulási út 131 lecke-lépése: mindegyik lecke és fajta létezik, a párok különbözők, és mindegyik köre mentés után
//   ugyanígy folytatható.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

let api, win, doc, ja;
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const toast = () => text(doc.getElementById('toast'));
const screen = () => doc.body.dataset.screen;
const stored = () => JSON.parse(win.localStorage.getItem('lexi_round_lesson') || 'null');
const store = run => win.localStorage.setItem('lexi_round_lesson', JSON.stringify(run));
const R = () => api.courseQuizState();
const right = () => R().cards[R().idx].options.indexOf(R().cards[R().idx].q.a);
const pick = ok => api.courseQuizPick(ok ? right() : (right() + 1) % R().cards[R().idx].options.length);
const daily = () => ja.globalStats.daily?.[api.todayKey()]?.a || 0;
const rounds = id => JSON.parse(JSON.stringify(ja.globalStats.courseRounds?.[id] || null));
const view = () => R().cards.map(c => ({ q: JSON.parse(JSON.stringify(c.q)), options: [...c.options] }));
const JA = /[぀-ヿ一-鿿]/;
const slotBar = () => doc.querySelector('#gr-slot .rr-resume');
const tick = () => new Promise(r => setTimeout(r, 0));
let clockOffset = 0;

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  ja = win.appData.japanese;
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  api.setMode('japanese');
  api.setGrammarTab('dekiru');
}, 30000);

// a lecke egy köre az olvasóból, néhány válasszal (a Tovább a válaszok között)
async function startFromReader(no, kind, oks) {
  api.showScreen('grammar');
  await api.openGrammar(no, 'rounds');
  expect(api.startCourseRound(no, kind)).toBe(true);
  oks.forEach((ok, i) => { pick(ok); if (i < oks.length - 1) api.courseQuizNext(); });
}

describe('a három körfajta', () => {
  it('ellenőrző kör: mentés válaszonként, Kilépés, a sáv az olvasóban és a Leckék fülön, Folytatom, befejezés egyszer', async () => {
    const a0 = daily();
    const before = rounds('l4');
    await startFromReader(4, 'check', [false, true, true]); // a harmadik megválaszolva, a Tovább még nincs megnyomva
    const cards = view();
    // a kör állása már a válaszok közben az eszközön (sorszámok, nincs benne a kérdések szövege)
    const run = stored();
    expect(run.resume).toMatchObject({ lesson: 'l4', kind: 'check', idx: 3, retry: false, origin: 'grammar' });
    expect(run.resume.h).toBe(api.courseMeta(4).h);
    expect(run.resume.cards).toHaveLength(10);
    expect(JSON.stringify(run.resume.cards)).not.toMatch(JA);
    expect(run.where).toEqual({ done: 3, total: 10 });
    expect(run.title).toBe('4. lecke · Ellenőrzés');
    expect(run.entry).toMatchObject({ lesson: 'l4', kind: 'check', total: 3, correct: 2 });
    expect(daily()).toBe(a0 + 3);

    api.quitCourseQuiz();
    expect(toast()).toBe('Mentve. A kört a lecke Ellenőrizd magad lapján és a Nyelvtan oldalán folytathatod.');
    expect(screen()).toBe('grammar');
    expect(rounds('l4')).toEqual(before); // a félbehagyott kör nem eredmény
    await tick();
    // vissza az olvasóba, az Ellenőrizd magad lapra: a lecke saját köre
    expect(api.isGrammarOpen()).toBe(true);
    expect(text(slotBar())).toContain('Félbehagyott kör');
    expect(text(slotBar())).toContain('4. lecke · Ellenőrzés · 3 / 10 kérdés');
    expect(slotBar().querySelector('.ex-resume-go').getAttribute('onclick')).toBe('resumeLessonRound()');
    // más lecke olvasójában nem látszik
    await api.openGrammar(5, 'rounds');
    expect(slotBar()).toBeNull();
    // a Nyelvtan Leckék fülén is
    api.closeGrammar();
    api.showScreen('grammar');
    expect(text(doc.querySelector('#gs-body .rr-resume'))).toContain('4. lecke · Ellenőrzés · 3 / 10 kérdés');

    // Folytatom az olvasóból: az olvasó bezárul, ugyanaz a kör a 4. kérdésnél
    await api.openGrammar(4, 'rounds');
    const res = api.resumeLessonRound();
    expect(api.isGrammarOpen()).toBe(false);
    expect(await res).toBe(true);
    expect(screen()).toBe('coursequiz');
    expect(R().idx).toBe(3);
    expect(view()).toEqual(cards); // ugyanazok a kérdések, ugyanabban a sorrendben, ugyanazokkal a lehetőségekkel
    expect(R().answers.map(a => a.ok)).toEqual([false, true, true]);
    expect(doc.getElementById('lq-count').textContent).toBe('4 / 10');
    expect(doc.querySelectorAll('#lq-body .gq-opt')).toHaveLength(R().cards[3].options.length);
    expect(daily()).toBe(a0 + 3); // a megválaszoltak nem számolódnak el újra

    while (R().idx < R().cards.length) { pick(true); api.courseQuizNext(); }
    expect(doc.getElementById('screen-course-quiz').classList.contains('is-end')).toBe(true);
    expect(text(doc.querySelector('#lq-body .goal-count'))).toBe('9 / 10 · 90%');
    expect(rounds('l4').check).toMatchObject({ n: (before?.check?.n || 0) + 1, last: 90 });
    expect(stored()).toBeNull();
    expect(daily()).toBe(a0 + 10);
  });

  it('Hibáim újra: külön mentés (retry), nem keveredik az eredeti körrel, és nem számít eredménynek', async () => {
    const n = rounds('l4').check.n;
    api.courseQuizRetry(); // az előző kör egy hibája
    expect(R().retry).toBe(true);
    expect(R().cards).toHaveLength(1);
    pick(false); // megválaszolva, a Tovább még nincs megnyomva
    expect(stored().resume).toMatchObject({ lesson: 'l4', kind: 'check', retry: true, base: { passed: true }, idx: 1 });
    expect(stored().title).toBe('4. lecke · Ellenőrzés · Hibáim újra');
    api.quitCourseQuiz();
    await tick();
    expect(text(slotBar())).toContain('Hibáim újra · a kör vége, az összegzés vár');
    expect(await api.resumeLessonRound()).toBe(true);
    // a kör vége: a Hibáim újra összesítője, a courseRounds nem változik
    expect(R().retry).toBe(true);
    expect(text(doc.querySelector('#lq-body .re-title'))).toBe('Még 1 kérdés nem megy');
    expect(rounds('l4').check.n).toBe(n);
    expect(stored()).toBeNull();
    api.courseQuizBack();
    await tick();
    api.closeGrammar();
  });

  it('hallás utáni kör: a példamondatok és a lejátszás adata visszaáll; Folytatom a Leckék fülről', async () => {
    const lesson = api.loadedCourseLesson(4);
    expect(api.roundKinds(lesson)).toContain('listen');
    const before = rounds('l4')?.listen || null;
    await startFromReader(4, 'listen', [true, false]);
    const cards = view();
    expect(cards.every(c => c.q.listen && c.q.ex && JA.test(c.q.ex.jp))).toBe(true);
    api.quitCourseQuiz();
    await tick();
    api.closeGrammar();
    api.showScreen('grammar');
    const go = doc.querySelector('#gs-body .rr-resume .ex-resume-go');
    expect(go.getAttribute('onclick')).toBe("resumeRound('lesson')");
    expect(await api.resumeRound('lesson')).toBe(true);
    expect(R().kind).toBe('listen');
    expect(R().idx).toBe(2);
    expect(view()).toEqual(cards);
    // a lejátszás adata a lecke saját példamondata (nem a mentésből jövő szöveg)
    const own = [...lesson.points.flatMap(p => p.examples), ...(lesson.phrases || [])];
    R().cards.forEach(c => expect(own).toContain(c.q.ex));
    expect(doc.querySelector('#lq-body .lq-listen-text, #lq-listen-text')).not.toBeNull();
    while (R().idx < R().cards.length) { pick(true); api.courseQuizNext(); }
    expect(rounds('l4').listen).toMatchObject({ n: (before?.n || 0) + 1, last: 90 });
    api.courseQuizBack();
    await tick();
    api.closeGrammar();
  });

  it('olvasás: a szöveg és a kérdés kapcsolata megmarad', async () => {
    const lesson = api.loadedCourseLesson(4);
    const set = api.readingOf(lesson);
    expect(set).not.toBeNull();
    await startFromReader(4, 'read', [true]);
    const cards = view();
    expect(stored().resume.cards.map(c => c.t)).toEqual(cards.map(() => 'read'));
    api.quitCourseQuiz();
    await tick();
    expect(await api.resumeLessonRound()).toBe(true);
    expect(R().kind).toBe('read');
    expect(R().idx).toBe(1);
    expect(view()).toEqual(cards);
    R().cards.forEach((c, i) => expect(c.q).toMatchObject({ ...set.questions[c.q.no], read: true }) && expect(c.q.no).toBe(cards[i].q.no));
    expect(doc.querySelector('#lq-body .lq-passage')).not.toBeNull();
    expect(text(doc.querySelector('#lq-body .lq-passage-text'))).toContain(set.text[0].jp.replace(/\s+/g, ' ').slice(0, 2));
    while (R().idx < R().cards.length) { pick(true); api.courseQuizNext(); }
    expect(rounds('l4').read.n).toBeGreaterThanOrEqual(1);
    expect(rounds('l4').read.last).toBe(100);
    api.courseQuizBack();
    await tick();
    api.closeGrammar();
  });
});

describe('a mentés ellenőrzése', () => {
  let base;
  beforeAll(async () => {
    await startFromReader(6, 'check', [true, false]);
    api.quitCourseQuiz();
    await tick();
    api.closeGrammar();
    base = stored();
  });
  const tamper = fn => { const run = JSON.parse(JSON.stringify(base)); fn(run); store(run); };
  const cases = [
    ['másik lecke', r => { r.resume.lesson = 'l7'; }],
    ['másik körfajta', r => { r.resume.kind = 'read'; }],
    ['nem létező körfajta', r => { r.resume.kind = 'exam'; }],
    ['közben frissült lecke (más hash)', r => { r.resume.h = 'x'; }],
    ['ismeretlen lecke', r => { r.resume.lesson = 'l999'; }],
    ['nem szöveg leckeazonosító', r => { r.resume.lesson = 6; }],
    ['a válaszlista hossza nem egyezik az indexszel', r => { r.resume.idx = 1; }],
    ['túl nagy index', r => { r.resume.idx = 99; }],
    ['hamis válasz (ok nem egyezik a választással)', r => { r.resume.answers[0].ok = !r.resume.answers[0].ok; }],
    ['nem létező választás', r => { r.resume.answers[1].pick = 7; }],
    ['negatív idő', r => { r.resume.answers[0].ms = -5; }],
    ['a lecke kérdésein túli sorszám', r => { const c = r.resume.cards.find(x => x.t === 'own'); c.i = 9999; }],
    ['a példamondatokon túli sorszám', r => { const c = r.resume.cards.find(x => x.t === 'gen'); c.e = 9999; }],
    ['a lehetőségek nem permutáció', r => { r.resume.cards[0].opts = [0, 0, 1, 2]; }],
    ['ismeretlen kártyafajta', r => { r.resume.cards[0].t = 'zzz'; }],
    ['üres kártyalista', r => { r.resume.cards = []; }],
    ['a kártyák nem tömb', r => { r.resume.cards = { 0: 1 }; }]
  ];
  it.each(cases)('%s: a kör nem folytatható, a statisztika nem változik', async (_, fn) => {
    tamper(fn);
    const a0 = daily();
    const r6 = rounds('l6');
    const r7 = rounds('l7');
    api.showScreen('grammar');
    const out = await api.resumeRound('lesson');
    expect(out).toBe(false);
    expect(toast()).toBe('Ez a kör már nem folytatható.');
    expect(stored()).toBeNull();
    expect(screen()).toBe('grammar');
    expect(daily()).toBe(a0);
    expect(rounds('l6')).toEqual(r6);
    expect(rounds('l7')).toEqual(r7);
  });
  it('az ép mentés folytatható (az ellenőrzés nem túl szigorú)', async () => {
    tamper(() => {});
    api.showScreen('grammar');
    expect(await api.resumeRound('lesson')).toBe(true);
    expect(R().lesson.id).toBe('l6');
    expect(R().idx).toBe(2);
    api.quitCourseQuiz();
    await tick();
    api.closeGrammar();
  });
  it('sérült JSON, más változat, lejárt mentés: nem omlik össze, nem folytatható', async () => {
    win.localStorage.setItem('lexi_round_lesson', '{nem json');
    expect(api.pausedRound('lesson')).toBeNull();
    expect(win.localStorage.getItem('lexi_round_lesson')).toBeNull();
    store({ ...base, v: 99 });
    expect(api.pausedRound('lesson')).toBeNull();
    expect(stored()).toBeNull();
    store({ ...base, savedAt: Date.now() - 8 * 24 * 60 * 60 * 1000 });
    api.showScreen('grammar');
    expect(doc.querySelector('#gs-body .rr-resume')).toBeNull();
    const r6 = rounds('l6');
    api.settleRounds(); // induláskor: a lejárt kör lezárul (a lecke félbehagyott köre nem kerül a courseRounds-ba)
    expect(stored()).toBeNull();
    expect(rounds('l6')).toEqual(r6);
  });
});

describe('Elvetem, új kör, háttér, újranyitás', () => {
  it('Elvetem az olvasóból: a mentés törlődik, a válaszok a naplóban maradnak, a courseRounds nem változik', async () => {
    const r8 = rounds('l8');
    const a0 = daily();
    await startFromReader(8, 'check', [true, true]);
    api.quitCourseQuiz();
    await tick();
    expect(slotBar()).not.toBeNull();
    api.discardLessonRound();
    expect(toast()).toBe('A kört elvetetted. Az eddigi válaszaid mentve maradnak.');
    expect(stored()).toBeNull();
    expect(slotBar()).toBeNull(); // a lap újrarajzolódott
    expect(api.isGrammarOpen()).toBe(true);
    expect(rounds('l8')).toEqual(r8);
    expect(daily()).toBe(a0 + 2);
    api.closeGrammar();
  });

  it('új kör (bármelyik leckében) lezárja a félbehagyottat', async () => {
    await startFromReader(8, 'check', [true]);
    api.quitCourseQuiz();
    await tick();
    expect(stored().resume.lesson).toBe('l8');
    api.closeGrammar();
    await startFromReader(9, 'check', []);
    expect(stored()).toBeNull();
    expect(R().lesson.id).toBe('l9');
    expect(R().idx).toBe(0);
    api.quitCourseQuiz(); // válasz nélkül: nincs mit menteni
    expect(stored()).toBeNull();
    await tick();
    api.closeGrammar();
  });

  it('háttérbe tétel: a kör állása mentődik, a háttérben töltött idő nem számít a válaszidőbe', async () => {
    const realNow = performance.now.bind(performance);
    vi.spyOn(performance, 'now').mockImplementation(() => realNow() + clockOffset);
    await startFromReader(9, 'check', [true]);
    api.courseQuizNext();
    const t0 = R().cur.t0;
    Object.defineProperty(doc, 'hidden', { configurable: true, get: () => true });
    doc.dispatchEvent(new win.Event('visibilitychange'));
    expect(stored().where).toEqual({ done: 1, total: 10 });
    clockOffset += 60000; // egy perc a háttérben (a modulok órája: performance.now)
    Object.defineProperty(doc, 'hidden', { configurable: true, get: () => false });
    doc.dispatchEvent(new win.Event('visibilitychange'));
    delete doc.hidden;
    expect(R().cur.t0 - t0).toBeGreaterThanOrEqual(60000); // a háttérben töltött perc (és a köztes pár ezredmásodperc)
    expect(R().cur.t0 - t0).toBeLessThan(61000);
    pick(true);
    expect(R().answers[1].ms).toBeGreaterThanOrEqual(0);
    expect(R().answers[1].ms).toBeLessThan(60000);
  });

  it('bezárás és újranyitás: a pagehide menti a kört, induláskor megmarad, és folytatható', async () => {
    win.dispatchEvent(new win.Event('pagehide'));
    expect(stored().resume).toMatchObject({ lesson: 'l9', idx: 2 });
    const cards = view();
    api.courseQuizBack(); // az app memóriája elvész (mintha bezárult volna)
    await tick();
    api.closeGrammar();
    api.settleRounds();
    expect(stored().resume.idx).toBe(2);
    api.showScreen('grammar');
    expect(doc.querySelector('#gs-body .rr-resume')).not.toBeNull();
    expect(await api.resumeRound('lesson')).toBe(true);
    expect(view()).toEqual(cards);
    expect(R().idx).toBe(2);
    // a kezdőlapon (nem fut kör) a háttérbe tétel nem törli a mentést
    api.quitCourseQuiz();
    await tick();
    api.closeGrammar();
    api.showScreen('grammar');
    win.dispatchEvent(new win.Event('pagehide'));
    expect(stored().resume.idx).toBe(2);
    api.discardRound('lesson');
  });
});

describe('a tanulási út 131 lecke-lépése', () => {
  const steps = () => api.PATH_STEPS.filter(s => s.module === 'lesson');
  it('a lecke és a körfajta létezik, a párok különbözők', async () => {
    const all = steps();
    expect(all).toHaveLength(131);
    expect(new Set(all.map(s => `${s.lesson}|${s.round}`)).size).toBe(131);
    const ids = api.COURSE_INDEX.map(l => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of all) {
      expect(api.courseMeta(s.lesson)?.id).toBe(s.lesson);
      const lesson = await api.loadCourseLesson(api.courseKey(s.lesson));
      expect(lesson.id).toBe(s.lesson);
      expect(api.roundKinds(lesson)).toContain(s.round);
    }
  }, 60000);

  it('mindegyik kör mentés után ugyanazokkal a kérdésekkel folytatható, és csak a saját leckéje és fajtája alatt', async () => {
    api.showScreen('grammar');
    const all = steps();
    for (const [n, s] of all.entries()) {
      const lesson = api.loadedCourseLesson(api.courseKey(s.lesson));
      expect(api.runCourseRound(lesson, s.round, 'grammar')).toBe(true);
      pick(n % 2 === 0);
      const cards = view();
      const run = stored();
      expect(run.resume).toMatchObject({ lesson: s.lesson, kind: s.round, idx: 1 });
      expect(await api.resumeRound('lesson')).toBe(true);
      expect(R().lesson.id).toBe(s.lesson);
      expect(R().kind).toBe(s.round);
      expect(view()).toEqual(cards);
      // ugyanez a mentés a következő lépés leckéjével (ha más lecke) nem tölthető be
      const other = all[(n + 1) % all.length];
      if (other.lesson !== s.lesson) {
        store({ ...run, resume: { ...run.resume, lesson: other.lesson } });
        expect(await api.resumeRound('lesson')).toBe(false);
        expect(stored()).toBeNull();
      }
    }
  }, 120000);
});
