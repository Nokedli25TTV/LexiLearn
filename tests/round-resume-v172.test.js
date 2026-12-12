// V13.172: a félbehagyott kör folytatása a hat új modulban (Mondat-Mester, Hallás & Kiejtés, Nyelvtani minták, Szabad
// fordítás, Alap igék, Nyelvtan gyakorlás) és a közös kezelő (core/round-runs.js) határesetei.
// Modulonként ugyanaz a forgatókönyv:
// - a kör állása minden válasz után az eszközre kerül; Kilépéskor értesítő, a modul képernyőjén Félbehagyott kör;
// - Folytatom: ugyanaz a kör (ugyanazok a kérdések, ugyanabban a sorrendben), a következő megválaszolatlan kérdésnél;
//   a megválaszoltak nem számolódnak el újra (napi napló), a befejezés egy teljes kör;
// - Elvetem és új kör: a kör egyszer kerül a körök közé, félbehagyva;
// - háttérbe tétel és bezárás: mentődik, induláskor megmarad, a modul kezdőlapján a háttérbe tétel nem törli;
// - lejárt, sérült, más változatú és hamisított mentés: nem omlik össze, nem folytatható;
// - Hibásak újra: a javító kör is folytatható, és nem keveredik az eredeti körrel.
// A közös kezelő egy próbamodullal: betöltés (siker, hiba, dupla kattintás, közben máshová lépés), a tár írási hibája
// (memóriabeli mentés), a modul hibája mentés közben, nem folytatható modul.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const DAY = 24 * 60 * 60 * 1000;
let api, win, doc, ja;
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const toast = () => text(doc.getElementById('toast'));
const screen = () => doc.body.dataset.screen;
const stored = key => JSON.parse(win.localStorage.getItem(`lexi_round_${key}`) || 'null');
const store = (key, run) => win.localStorage.setItem(`lexi_round_${key}`, JSON.stringify(run));
const daily = () => ja.globalStats.daily?.[api.todayKey()]?.a || 0;
const tick = () => new Promise(r => setTimeout(r, 0));
const setHidden = v => Object.defineProperty(doc, 'hidden', { configurable: true, get: () => v });
const hide = () => { setHidden(true); doc.dispatchEvent(new win.Event('visibilitychange')); };
const show = () => { setHidden(false); doc.dispatchEvent(new win.Event('visibilitychange')); delete doc.hidden; };

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  ja = win.appData.japanese;
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});
  api.setMode('japanese');
}, 30000);

// az Alap igék összerakója: az ige, az idő, a polaritás és a kérdő forma (rossz válasz: a polaritás a fordítottja)
function masuMatrix(ok) {
  const c = api.masuQuizState().cur;
  const exp = c.task.expected;
  api.masuPickVerb(exp.verb);
  api.masuPickCell(exp.tense, ok ? exp.polarity : exp.polarity === 'Affirmative' ? 'Negative' : 'Affirmative');
  if (!!api.masuQuizState().cur.question !== !!exp.question) api.toggleMasuQuestion();
  api.masuCheckTask();
}

// A modulok leírása: megnyitás, indítás, válasz (jó, ha van egyszerű módja; különben Nem tudom), Tovább, Kilépés
const gs = () => ja.globalStats;
const MODULES = [
  {
    key: 'sentence', name: 'Mondat-Mester', place: 'a Mondat-Mester oldalán', home: 'sentence', quiz: 'sentence-quiz', bar: '#screen-sentence',
    open: async () => { api.openSentenceScreen(); await api.loadSentences(); await tick(); api.setSentenceCount(5); },
    start: () => api.startSentenceRound(), st: () => api.sentenceQuizState(), list: s => s.items, ids: s => s.items.map(x => x.id),
    wrong: () => api.sentenceDontKnow(), right: null, next: () => api.sentenceNext(), quit: () => api.quitSentenceQuiz(),
    done: () => api.sentenceQuizDone(), retry: () => api.sentenceRetryWrong(), rounds: () => gs().sentences?.rounds || []
  },
  {
    key: 'listening', name: 'Hallás & Kiejtés', place: 'a Hallás & Kiejtés oldalán', home: 'listening', quiz: 'listening-quiz', bar: '#screen-listening',
    open: async () => { api.openListeningScreen(); api.setListeningMode('recognition'); api.setListeningCount('5'); },
    start: () => api.startListeningRound(), st: () => api.listeningQuizState(), list: s => s.cards,
    ids: s => s.cards.map(c => [c.item.id, (c.options || []).map(o => o.lesson.id), !!c.again]),
    wrong: () => api.listeningDontKnow(),
    right: () => { const c = api.listeningQuizState().cur; api.listeningPick(c.card.options.findIndex(o => o.lesson.id === c.item.id)); },
    next: () => api.listeningNext(), quit: () => api.quitListeningQuiz(), done: () => api.listeningQuizDone(), retry: () => api.listeningRetryWrong(),
    rounds: () => gs().listening?.rounds || []
  },
  {
    key: 'patterns', name: 'Nyelvtani minták', place: 'a Nyelvtani minták oldalán', home: 'patterns', quiz: 'patterns-quiz', bar: '#screen-patterns',
    open: async () => { api.openPatternsScreen(); await api.loadPatterns(); await tick(); api.setPatternsMode('recognition'); api.setPatternsCategories('all'); api.setPatternsCount('5'); },
    start: () => api.startPatternsRound(), st: () => api.patternsQuizState(), list: s => s.cards,
    ids: s => s.cards.map(c => [c.pattern.id, c.example?.jp ?? null, (c.options || []).map(o => o?.id ?? o)]),
    wrong: () => api.patternsDontKnow(), right: null, next: () => api.patternsNext(), quit: () => api.quitPatternsQuiz(),
    done: () => api.patternsQuizDone(), retry: () => api.patternsRetryWrong(), rounds: () => gs().patterns?.rounds || []
  },
  {
    key: 'production', name: 'Szabad fordítás', place: 'a Szabad fordítás oldalán', home: 'production', quiz: 'production-quiz', bar: '#screen-production',
    open: async () => { api.openProductionScreen(); await api.loadProduction(); await tick(); api.setProductionCount('3'); },
    start: () => api.startProductionRound(), st: () => api.productionQuizState(), list: s => s.cards, ids: s => s.cards.map(c => c.id),
    wrong: () => api.productionDontKnow(), right: null, next: () => api.productionNext(), quit: () => api.quitProductionQuiz(),
    done: () => api.productionQuizDone(), retry: () => api.productionRetryWrong(), rounds: () => gs().production?.rounds || []
  },
  {
    key: 'masu', name: 'Alap igék', place: 'az Alap igék oldalán', home: 'masu', quiz: 'masu-quiz', bar: '#screen-masu',
    // az összerakó (a Hibásak újra csak itt van); a gyorskör külön teszt
    open: async () => { api.openMasuScreen(); api.setMasuMode('matrix'); api.setMasuCount('5'); },
    start: () => api.startMasuRound(), st: () => api.masuQuizState(), list: s => s.items, ids: s => JSON.parse(JSON.stringify(s.items)),
    wrong: () => masuMatrix(false), right: () => masuMatrix(true),
    next: () => api.masuNext(), quit: () => api.quitMasuQuiz(), done: () => api.masuQuizDone(), retry: () => api.masuRetryWrong(),
    rounds: () => gs().masu?.rounds || []
  },
  {
    key: 'grammar', name: 'Nyelvtan gyakorlás', place: 'a Nyelvtan oldalán', home: 'grammar', quiz: 'grammar-quiz', bar: '#gs-body',
    open: async () => { api.showScreen('grammar'); },
    start: () => { api.showScreen('grammar'); return api.practiceGrammarUnit('n3-ido'); },
    st: () => api.grammarQuizState(), list: s => s.items, ids: s => s.items.map(it => [it.key, it.i, it.ex, it.options.map(o => [o.key, o.i, !!o.ok])]),
    wrong: () => { const it = api.grammarQuizState().cur.it; api.grammarQuizPick(it.options.findIndex(o => !o.ok)); },
    right: () => { const it = api.grammarQuizState().cur.it; api.grammarQuizPick(it.options.findIndex(o => o.ok)); },
    next: () => api.grammarQuizNext(), quit: () => api.quitGrammarQuiz(), done: () => api.grammarQuizDone(), retry: () => api.grammarQuizRetry(),
    rounds: () => gs().grammarPractice?.rounds || []
  }
];

describe.each(MODULES)('$name', m => {
  const ended = () => !!doc.getElementById(`screen-${m.quiz}`)?.classList.contains('is-end');
  const bar = () => doc.querySelector(`${m.bar} .rr-resume`);
  const answer = ok => (ok && m.right ? m.right() : m.wrong());
  const finishAll = () => { for (let i = 0; i < 60 && !ended(); i++) { answer(true); m.next(); } };
  async function begin() {
    await m.open();
    expect(m.start()).toBe(true);
    expect(screen()).toBe(m.quiz.replace('-', ''));
  }

  it('Kilépés: mentés minden válasz után, értesítő, Félbehagyott kör a modul képernyőjén', async () => {
    await begin();
    const r0 = m.rounds().length;
    const a0 = daily();
    const total = m.list(m.st()).length;
    answer(true);
    expect(stored(m.key).where).toEqual({ done: 1, total });
    m.next();
    answer(false); // megválaszolva, a Tovább még nincs megnyomva
    expect(stored(m.key).where).toEqual({ done: 2, total });
    expect(stored(m.key).entry.total).toBe(2);
    expect(daily()).toBe(a0 + 2);
    m.quit();
    expect(screen()).toBe(m.home);
    expect(toast()).toBe(`Mentve. A kört ${m.place} folytathatod.`);
    expect(m.rounds()).toHaveLength(r0);
    expect(stored(m.key).resume).not.toBeNull();
    expect(text(bar())).toContain(`2 / ${total} kérdés`);
    expect(bar().querySelector('.ex-resume-go').getAttribute('onclick')).toBe(`resumeRound('${m.key}')`);
  });

  it('Folytatom: ugyanaz a kör a következő kérdésnél, a megválaszoltak nem számolódnak újra, a befejezés egyszer számít', async () => {
    const r0 = m.rounds().length;
    const a0 = daily();
    const saved = stored(m.key);
    const out = await api.resumeRound(m.key);
    expect(out).toBe(true);
    expect(screen()).toBe(m.quiz.replace('-', ''));
    expect(m.st().idx).toBe(2);
    expect(m.st().answers).toHaveLength(2);
    expect(m.list(m.st())).toHaveLength(saved.where.total);
    expect(daily()).toBe(a0);
    const ids = m.ids(m.st());
    // a mentés még a folytatás után is ugyanaz a kör (egy újabb Kilépés és Folytatom után is ugyanazok a kérdések)
    m.quit();
    expect(await api.resumeRound(m.key)).toBe(true);
    expect(m.ids(m.st())).toEqual(ids);
    expect(m.st().idx).toBe(2);
    finishAll();
    expect(ended()).toBe(true);
    expect(m.rounds()).toHaveLength(r0 + 1);
    expect(m.rounds().at(-1).partial).toBeUndefined();
    expect(m.rounds().at(-1).total).toBe(saved.where.total);
    expect(stored(m.key)).toBeNull();
    expect(daily()).toBe(a0 + saved.where.total - 2);
  });

  it('Hibásak újra: a javító kör is folytatható, és nem keveredik az eredeti körrel', async () => {
    // a kör vége után (minden hibás, ha lehet): a javító kör
    m.done();
    await begin();
    for (let i = 0; i < 60 && !ended(); i++) { m.wrong(); m.next(); }
    const r0 = m.rounds().length;
    const orig = JSON.parse(JSON.stringify(m.rounds().at(-1)));
    m.retry();
    expect(ended()).toBe(false);
    const n = m.list(m.st()).length;
    const ids = m.ids(m.st());
    m.wrong();
    m.quit();
    expect(stored(m.key).where).toEqual({ done: 1, total: n });
    expect(await api.resumeRound(m.key)).toBe(true);
    expect(m.ids(m.st())).toEqual(ids);
    finishAll();
    expect(ended()).toBe(true);
    expect(m.rounds().slice(0, r0).at(-1)).toEqual(orig); // az eredeti kör sora változatlan
    expect(m.rounds().length - r0).toBeLessThanOrEqual(1);
    expect(m.rounds().slice(r0).every(e => !e.partial)).toBe(true);
    expect(stored(m.key)).toBeNull();
    m.done();
  });

  it('Elvetem és új kör: egyszer, félbehagyva kerül a körök közé; válasz nélkül nincs mentés', async () => {
    await begin();
    answer(true);
    m.quit();
    let r0 = m.rounds().length;
    api.discardRound(m.key);
    expect(toast()).toBe('A kört elvetetted. Az eddigi válaszaid mentve maradnak.');
    expect(m.rounds()).toHaveLength(r0 + 1);
    expect(m.rounds().at(-1)).toMatchObject({ total: 1, partial: true });
    expect(stored(m.key)).toBeNull();
    expect(bar()).toBeNull();

    await begin();
    answer(false);
    m.quit();
    r0 = m.rounds().length;
    await begin(); // új kör: a félbehagyott lezárul
    expect(m.rounds()).toHaveLength(r0 + 1);
    expect(m.rounds().at(-1)).toMatchObject({ total: 1, partial: true });
    expect(stored(m.key)).toBeNull();
    m.quit();
    expect(stored(m.key)).toBeNull();
    expect(m.rounds()).toHaveLength(r0 + 1);
  });

  it('háttér és bezárás: mentődik, induláskor megmarad, a kezdőlapon a háttérbe tétel nem törli', async () => {
    await begin();
    answer(true);
    m.next();
    hide();
    expect(stored(m.key).where.done).toBe(1);
    show();
    win.dispatchEvent(new win.Event('pagehide'));
    expect(stored(m.key).where.done).toBe(1);
    const ids = m.ids(m.st());
    // az app memóriája elvész (mintha bezárult volna): a kezdőlapra, Kilépés nélkül
    m.done();
    api.settleRounds();
    await m.open();
    expect(bar()).not.toBeNull();
    hide(); show();
    win.dispatchEvent(new win.Event('pagehide'));
    expect(stored(m.key)?.where.done).toBe(1);
    expect(await api.resumeRound(m.key)).toBe(true);
    expect(m.ids(m.st())).toEqual(ids);
    expect(m.st().idx).toBe(1);
    m.quit();
    api.discardRound(m.key);
  });

  it('lejárt, sérült, más változatú és hamisított mentés: nem omlik össze, nem folytatható', async () => {
    await begin();
    answer(true);
    m.quit();
    const base = stored(m.key);
    // lejárt: nem látszik, induláskor félbehagyva a körök közé
    store(m.key, { ...base, savedAt: Date.now() - 8 * DAY });
    await m.open();
    expect(bar()).toBeNull();
    let r0 = m.rounds().length;
    api.settleRounds();
    expect(m.rounds()).toHaveLength(r0 + 1);
    expect(m.rounds().at(-1)).toMatchObject({ total: 1, partial: true });
    expect(stored(m.key)).toBeNull();
    // sérült JSON és más változat: törlődik, a képernyő rendben
    win.localStorage.setItem(`lexi_round_${m.key}`, '{"v":1,');
    await m.open();
    expect(bar()).toBeNull();
    expect(win.localStorage.getItem(`lexi_round_${m.key}`)).toBeNull();
    store(m.key, { ...base, v: 2 });
    await m.open();
    expect(bar()).toBeNull();
    expect(stored(m.key)).toBeNull();
    // hamisított index, válaszlista és kérdés: a kör nem folytatható (a részeredmény egyszer a körök közé)
    for (const bad of [
      r => { r.resume.idx = 0; },
      r => { r.resume.idx = 999; },
      r => { r.resume.answers = 'x'; },
      r => { r.resume.answers = [...r.resume.answers, ...r.resume.answers]; },
      r => { const l = ['items', 'ids', 'cards'].find(k => Array.isArray(r.resume[k])); if (l) r.resume[l] = r.resume[l].map(() => 'nincs-ilyen'); else r.resume = { x: 1 }; }
    ]) {
      const run = JSON.parse(JSON.stringify(base));
      bad(run);
      store(m.key, run);
      await m.open();
      r0 = m.rounds().length;
      const a0 = daily();
      expect(await api.resumeRound(m.key)).toBe(false);
      expect(toast()).toBe('Ez a kör már nem folytatható.');
      expect(stored(m.key)).toBeNull();
      expect(m.rounds()).toHaveLength(r0 + 1);
      expect(m.rounds().at(-1)).toMatchObject({ total: 1, partial: true });
      expect(daily()).toBe(a0);
      expect(screen()).toBe(m.home);
    }
  });
});

describe('Alap igék gyorskör: időkorlát, lejárt kártya, pontok', () => {
  const st = () => api.masuQuizState();
  const pick = ok => api.masuDrillPick(st().cur.options.findIndex(o => !!o.correct === ok));
  it('a lejárt kártya és a pontok a folytatás után is ugyanazok; a korlát a mentésből', async () => {
    api.openMasuScreen();
    api.setMasuMode('drill');
    api.setMasuTime('10');
    expect(api.startMasuRound()).toBe(true);
    pick(true); api.masuNext();
    api.masuTimeUp(); // a kártya ideje lejárt
    expect(st().answers.map(a => [a.ok, !!a.timedOut])).toEqual([[true, false], [false, true]]);
    const score = st().score;
    const items = JSON.parse(JSON.stringify(st().items));
    api.quitMasuQuiz();
    expect(stored('masu').resume).toMatchObject({ mode: 'drill', limit: 10000 });
    expect(text(doc.querySelector('#screen-masu .rr-resume'))).toContain('Gyorskör · 2 / ');
    api.setMasuTime('5'); // a beállítás változása nem hat a félbehagyott körre
    expect(api.resumeRound('masu')).toBe(true);
    expect(st().limit).toBe(10000);
    expect(st().score).toBe(score);
    expect(JSON.parse(JSON.stringify(st().items))).toEqual(items);
    expect(st().answers.map(a => [a.ok, !!a.timedOut])).toEqual([[true, false], [false, true]]);
    api.quitMasuQuiz();
    // hamis korlát és pontszám: nem folytatható, illetve a pont a válaszokból számolódik
    const run = stored('masu');
    store('masu', { ...run, resume: { ...run.resume, limit: 1234 } });
    expect(api.resumeRound('masu')).toBe(false);
    expect(toast()).toBe('Ez a kör már nem folytatható.');
    expect(api.startMasuRound()).toBe(true);
    pick(true);
    const good = stored('masu');
    api.quitMasuQuiz();
    store('masu', { ...good, resume: { ...good.resume, answers: good.resume.answers.map(a => ({ ...a, points: 9999 })) } });
    expect(api.resumeRound('masu')).toBe(true);
    expect(st().score).toBeLessThan(100);
    api.quitMasuQuiz();
    api.discardRound('masu');
  });
});

describe('a közös kezelő (próbamodullal)', () => {
  let state;
  let loads;
  const fake = (extra = {}) => ({
    screen: 'fakequiz', place: 'a próbán',
    snapshot: () => (state ? { entry: { date: '2026-09-29', total: state.n, correct: state.n }, where: { done: state.n, total: 5 }, title: 'Próba', resume: { n: state.n } } : null),
    commit: e => { state && (state.committed = state.committed || []); committed.push(e); },
    resume: d => { if (!Number.isInteger(d?.n)) return false; state = { n: d.n }; doc.body.dataset.screen = 'fakequiz'; return true; },
    render: () => {},
    current: () => state?.cur,
    ...extra
  });
  let committed = [];
  const reset = () => { state = null; committed = []; api.clearRound('fake'); doc.body.dataset.screen = 'dashboard'; };

  it('betöltés: siker, hiba (a mentés marad), dupla kattintás, közben máshová lépés', async () => {
    let fail = false;
    let release;
    api.registerRoundModule('fake', fake({ load: () => { loads++; return new Promise((res, rej) => { release = () => (fail ? rej(new Error('offline')) : res()); }); } }));
    reset();
    loads = 0;
    state = { n: 2 };
    expect(api.leaveRound('fake')).toBe(true);
    expect(toast()).toBe('Mentve. A kört a próbán folytathatod.');
    state = null;
    // hiba: a mentés megmarad
    fail = true;
    let p = api.resumeRound('fake');
    expect(api.resumeRound('fake')).toBe(false); // dupla kattintás: a második nem indít újabb betöltést
    expect(loads).toBe(1);
    release();
    expect(await p).toBe(false);
    expect(toast()).toBe('A kör adatai most nem töltődtek be. Próbáld újra később.');
    expect(api.pausedRound('fake')).not.toBeNull();
    // közben máshová lépett: a kör nem indul el, a mentés marad
    fail = false;
    p = api.resumeRound('fake');
    doc.body.dataset.screen = 'stats';
    release();
    expect(await p).toBe(false);
    expect(state).toBeNull();
    expect(api.pausedRound('fake')).not.toBeNull();
    // siker
    doc.body.dataset.screen = 'dashboard';
    p = api.resumeRound('fake');
    release();
    expect(await p).toBe(true);
    expect(state).toEqual({ n: 2 });
    expect(committed).toEqual([]);
    reset();
  });

  it('a tár nem írható: az állás a memóriában marad, a gyakorlás nem törik el', async () => {
    api.registerRoundModule('fake', fake());
    reset();
    const ls = win.localStorage;
    // a tár írása hibát dob (jsdom Storage: a prototípuson; a teszt saját tára: a példányon)
    const own = Object.prototype.hasOwnProperty.call(ls, 'setItem');
    const spy = own ? null : vi.spyOn(Object.getPrototypeOf(ls), 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    const set0 = ls.setItem;
    if (own) ls.setItem = () => { throw new Error('QuotaExceededError'); };
    try {
      state = { n: 3 };
      expect(api.storeRound('fake')).toBe(true);
      expect(ls.getItem('lexi_round_fake')).toBeNull();
      expect(api.pausedRound('fake')).toMatchObject({ where: { done: 3 }, resume: { n: 3 } });
      expect(api.leaveRound('fake')).toBe(true);
      state = null;
      expect(api.resumeRound('fake')).toBe(true);
      expect(state).toEqual({ n: 3 });
    } finally {
      if (own) ls.setItem = set0;
      else spy.mockRestore();
    }
    reset();
    expect(api.pausedRound('fake')).toBeNull();
  });

  it('a modul hibája mentés közben nem írja felül az utolsó jó állást; a nem folytatható kör rögtön a körök közé kerül', () => {
    let boom = false;
    api.registerRoundModule('fake', fake({ snapshot: () => { if (boom) throw new Error('hiba'); return state ? { entry: { total: state.n }, where: { done: state.n, total: 5 }, resume: { n: state.n } } : null; } }));
    reset();
    state = { n: 1 };
    api.storeRound('fake');
    state = { n: 2 };
    boom = true;
    expect(api.storeRound('fake')).toBe(false);
    expect(stored('fake').resume).toEqual({ n: 1 });
    boom = false;
    // nem folytatható (resume nélkül): Kilépéskor rögtön félbehagyva
    api.registerRoundModule('fake', fake({ snapshot: () => ({ entry: { total: 2 }, where: { done: 2, total: 5 }, resume: null }) }));
    expect(api.leaveRound('fake')).toBe(false);
    expect(committed).toEqual([{ total: 2, partial: true }]);
    expect(stored('fake')).toBeNull();
    reset();
  });

  it('a háttérben töltött idő a futó kérdésnél kiesik, a már megválaszoltnál nem', () => {
    api.registerRoundModule('fake', fake());
    reset();
    doc.body.dataset.screen = 'fakequiz';
    const t0 = performance.now() - 10000;
    state = { n: 1, cur: { done: false, t0 } };
    api.shiftRounds(5000);
    expect(state.cur.t0).toBe(t0 + 5000);
    // a kérdés kezdete nem kerülhet a mostnál későbbre
    api.shiftRounds(60000);
    expect(state.cur.t0).toBeLessThanOrEqual(performance.now());
    expect(state.cur.t0).toBeGreaterThan(t0 + 5000);
    state.cur = { done: true, t0: 100 };
    api.shiftRounds(5000);
    expect(state.cur.t0).toBe(100);
    // nem a kör képernyőjén: nem változik
    state.cur = { done: false, t0: 100 };
    doc.body.dataset.screen = 'dashboard';
    api.shiftRounds(5000);
    expect(state.cur.t0).toBe(100);
    reset();
  });

  it('a mentés mezőinek ellenőrzése: kulcs, összes, helyes, folytatás, lépés', () => {
    api.registerRoundModule('fake', fake());
    reset();
    const good = { v: 1, key: 'fake', savedAt: Date.now(), entry: { total: 2, correct: 1 }, where: { done: 2, total: 5 }, title: '', resume: { n: 2 } };
    for (const bad of [{ key: 'kana' }, { entry: { total: 0 } }, { entry: { total: 2, correct: 3 } }, { entry: { total: 2, correct: 1.5 } }, { entry: [] }, { resume: [1] }, { savedAt: 'x' }, { where: { done: 'a', total: 5 } }]) {
      store('fake', { ...good, ...bad });
      expect(api.readRound('fake')).toBeNull();
      expect(stored('fake')).toBeNull();
    }
    store('fake', { ...good, path: { stepId: 5 } });
    expect(api.readRound('fake').path).toBeNull();
    store('fake', { ...good, path: { stepId: 'l1-read', used: 'igen' } });
    expect(api.readRound('fake').path).toEqual({ stepId: 'l1-read', used: false });
    reset();
  });
});
