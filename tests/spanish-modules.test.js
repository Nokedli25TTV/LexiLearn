// A spanyol gyakorlómodulok az appban (js/spanish/modules.js, practice.js, progress.js): a nyelvtan letöltése, a modulok oldala, a
// körök, a haladás, a félbehagyott kör. A szavak állapotát és a többi nyelv adatait egyik sem érinti.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootSpanish, copy, coreKeys, until, wait } from './harness/spanish.js';

const TODAY = '2026-09-29';
let api, win, es, doc, course, answer, calls, state;
const $ = id => doc.getElementById(id);
const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
const screen = () => doc.body.dataset.screen;
const all = (sel, root = doc) => [...root.querySelectorAll(sel)];
const R = () => state();
const item = () => R().items[R().idx];
const setOptions = o => { es.practiceOptions.modules = { scope: 'started', size: 10, input: 'choice', vosotros: false, ...o }; };
const type = value => { $('esq-input').value = value; win.esQuizSubmit(); };
// A futó kérdés megválaszolása jól vagy rosszul, a kérdés fajtája szerint
function reply(ok = true) {
  const c = R().cur, { task } = c.item, right = task ? task.a[0] : api.conjugateEs(c.item);
  if (c.mode === 'choice') win.esQuizPick(c.options.findIndex(o => (o === right) === ok));
  else if (c.mode === 'type') type(ok ? right : 'xyz');
  else {
    const words = right.replace(/[.,¿?¡!]/g, '').toLowerCase().split(' ');
    const left = c.tiles.map((t, i) => [t.toLowerCase(), i]);
    const order = [];
    while (words.length) { const at = left.findIndex(([t]) => `${words.join(' ')} `.startsWith(`${t} `)); const [[t, i]] = left.splice(at, 1); order.push(i); words.splice(0, t.split(' ').length); }
    (ok ? order : order.slice(1)).forEach(i => win.esQuizMove(i));
    win.esQuizBuildCheck();
  }
}
const next = () => win.esQuizNext();
const playAll = (ok = () => true) => { for (let i = 0; R() && !R().ended && i < 60; i++) { reply(ok(R().idx)); next(); } };
const taskIds = () => R().items.map(x => x.id);

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  ({ api, win, es } = await bootSpanish({ cloud: false }));
  doc = win.document;
  course = await import('../js/spanish/lessons.js');
  ({ esQuizState: state } = await import('../js/spanish/practice.js'));
  const { conjugate } = await import('../js/spanish/conjugate.js');
  api.conjugateEs = x => conjugate(x.verb, x.tense, x.person).form;
  const real = globalThis.fetch;
  calls = [];
  answer = null;
  globalThis.fetch = async (url, ...rest) => {
    if (!String(url).startsWith('es/')) return real(url, ...rest);
    calls.push(String(url));
    return (answer && answer(String(url))) || real(url, ...rest);
  };
}, 60000);

describe('a nyelvtan letöltése', () => {
  it('a szavak után, a háttérben jön; a hibája a szavakat nem érinti, és a Modulok megmondja', async () => {
    answer = url => (url.includes('lessons/es007') ? Promise.reject(new TypeError('Failed to fetch')) : null);
    api.setMode('spanish');
    win.showScreen('modules');
    expect(text($('modules-body'))).toBe('A spanyol nyelvtan betöltése. Az első megnyitáskor letöltődik erre az eszközre.');
    expect(await until(() => course.courseState() === 'failed', 3000)).toBe(true);
    expect(calls[0]).toContain('es/words.json');
    expect(api.contentState()).toBe('ready');
    expect(api.getNewWordPool().length).toBeGreaterThan(0);
    expect(text($('modules-body'))).toBe('A spanyol nyelvtan első letöltéséhez kapcsolat kell. Utána kapcsolat nélkül is gyakorolhatsz.Újra');
    win.openEsModule('conj');
    expect(text($('em-body'))).toContain('első letöltéséhez kapcsolat kell');
  });

  it('hibás vagy idegen fájl nem épül be', async () => {
    const lesson = { id: 'es007', tasks: [{ id: 'x', t: 'mean', a: ['x'], why: 'x' }] };
    const bad = {
      'nem JSON': { ok: true, status: 200, json: async () => { throw new SyntaxError('x'); } },
      'HTTP-hiba': { ok: false, status: 503, json: async () => lesson },
      'más lecke': { ok: true, status: 200, json: async () => ({ ...lesson, id: 'es008' }) },
      'feladat nélkül': { ok: true, status: 200, json: async () => ({ ...lesson, tasks: [] }) },
      'hiányos feladat': { ok: true, status: 200, json: async () => ({ ...lesson, tasks: [{ id: 'x', t: 'mean' }] }) },
      'null': { ok: true, status: 200, json: async () => null }
    };
    for (const [name, response] of Object.entries(bad)) {
      answer = url => (url.includes('lessons/es007') ? response : null);
      const n = calls.length;
      win.dispatchEvent(new Event('online'));
      expect(course.courseState(), name).toBe('loading');
      expect(await until(() => course.courseState() !== 'loading', 3000)).toBe(true);
      expect([course.courseState(), course.spanishCourse(), calls.length - n], name).toEqual(['failed', null, 1]);
    }
  });

  it('a kapcsolat visszatértekor magától folytatja, és csak azt kéri le, ami hiányzik', async () => {
    answer = null;
    const n = calls.length;
    win.dispatchEvent(new Event('online'));
    expect(await until(() => course.courseState() === 'ready', 3000)).toBe(true);
    expect(calls.slice(n).map(u => u.split('?')[0])).toEqual(['es/lessons/es007.json']);
    expect(text($('em-body'))).toContain('Kör indítása'); // a nyitott oldal magától megtelt
    const { points, verbs, tasks, lessons } = course.spanishCourse();
    expect([points.length, verbs.length, tasks.size, lessons.length]).toEqual([12, 7, 139, 12]);
  });
});

describe('a Modulok képernyő', () => {
  it('spanyolul is van menüpontja, a saját négy moduljával; a hibajavítás csak ha van mit javítani', () => {
    win.showScreen('modules');
    expect(screen()).toBe('modules');
    expect($('bottom-nav').querySelector('[data-screen="modules"]').hidden).toBe(false);
    expect(all('#modules-body .module-title').map(text)).toEqual(['Nyelvtani szerkezetek', 'Mondatépítés', 'Hiányos mondatok', 'Igeragozás']);
    expect(all('#modules-body .module-icon').every(el => el.lang === 'es')).toBe(true);
    expect(text(doc.querySelector('.es-grammar-card .module-meta'))).toBe('12 szerkezet');
  });

  it('a japán modulok spanyolul, a spanyolok japánul nem nyílnak meg', () => {
    for (const key of ['conj', 'grammar', 'sentence', 'exam']) { win.showScreen(key); expect(screen(), key).toBe('home'); }
    api.setMode('japanese');
    for (const key of ['esmodule', 'esgrammar', 'esquiz']) { win.showScreen(key); expect(screen(), key).toBe('home'); }
    win.showScreen('modules');
    expect(all('#modules-body .module-title').map(text)).toHaveLength(11);
    expect(all('#modules-body .module-icon').every(el => el.lang === 'ja')).toBe(true);
    expect(win.startEsModule('conj')).toBe(false);
    api.setMode('spanish');
    expect(screen()).toBe('modules'); // mindkettőnek van Modulok képernyője
    expect(all('#modules-body .module-title')).toHaveLength(4);
    api.setMode('english');
    expect(screen()).toBe('home');
    expect($('bottom-nav').querySelector('[data-screen="modules"]').hidden).toBe(true);
    api.setMode('spanish');
  });
});

describe('egy modul oldala', () => {
  beforeEach(() => { es.practiceOptions.modules = undefined; });
  it('alapból az elkezdett leckékből kérdez, gépelve; a beállítás megmarad', () => {
    win.openEsModule('cloze');
    expect(all('#em-body [aria-checked="true"]').map(text)).toEqual(['Elkezdett leckék', 'Gépelés', '10']);
    const n = Number(text(doc.querySelector('#em-body .cta-main')).match(/(\d+) kérdés/)[1]);
    expect(n).toBe([...course.spanishCourse().tasks.values()].filter(t => t.lesson === 1 && ['cloze', 'fix'].includes(t.t)).length);
    win.setEsScope('2');
    win.setEsSize(20);
    win.setEsInput('choice');
    expect(all('#em-body [aria-checked="true"]').map(text)).toEqual(['2. hét', 'Választás', '20']);
    win.openEsModule('conj');
    expect(all('#em-body [role="radio"][aria-checked="true"]').map(text)).toEqual(['2. hét', 'Választás', '20']);
    expect(es.practiceOptions).toMatchObject({ type: 'classic', modules: { scope: '2', size: 20, input: 'choice', vosotros: false } });
  });

  it('egy tanult szó elkezdi a leckéjét; hibás beállításnál az alapérték él', () => {
    const w = es.words.find(x => x.lesson === 9), before = copy(w.stats);
    w.stats.introducedAt = TODAY;
    es.practiceOptions.modules = { scope: '99', size: 1000, input: 'x', vosotros: 'igen' };
    win.openEsModule('conj');
    expect(all('#em-body [aria-checked="true"]').map(text)).toEqual(['Elkezdett leckék', 'Gépelés', '10']);
    es.practiceOptions.modules = { size: 20 };
    win.startEsModule('conj');
    expect(taskIds().filter(id => id.startsWith('hablar'))).toHaveLength(3);
    expect(taskIds().some(id => id.startsWith('tener'))).toBe(false); // a 7. lecke nincs elkezdve
    win.quitEsQuiz();
    w.stats = before;
  });

  it('a nyelvtani elem szűrője csak a választható elemeket kínálja, és a másik modulban nem él tovább', () => {
    win.openEsModule('order');
    expect(all('#em-filter option').map(o => o.value)).toEqual(['', ...course.spanishCourse().points.filter(p => [...course.spanishCourse().tasks.values()].some(t => t.lesson === 1 && t.t === 'order' && t.g[0] === p.id)).map(p => p.id)]);
    win.setEsScope('all');
    win.setEsFilter('birtokos');
    expect(text(doc.querySelector('#em-body .cta-main'))).toBe('Kör indítása · 3 kérdés');
    win.startEsModule();
    expect(R().items.every(x => x.task.t === 'order' && x.task.g[0] === 'birtokos')).toBe(true);
    win.esQuizDone();
    win.setEsScope('1'); // a birtokos a 2. heti: a szűrő nem maradhat rajta
    expect($('em-filter').value).toBe('');
    win.setEsFilter('ser');
    win.openEsModule('cloze');
    expect($('em-filter').value).toBe('');
  });
});

describe('nyelvtani magyarázat', () => {
  it('minden elem oldala megnyílik: szabály, táblázat, példák, tipikus hiba, léptetés', () => {
    const { points } = course.spanishCourse();
    win.openEsModule('grammar');
    expect(all('.es-point')).toHaveLength(points.length);
    points.forEach((p, i) => {
      win.openEsGrammar(p.id);
      expect(screen()).toBe('esgrammar');
      expect(text($('eg-title'))).toBe(p.title);
      expect(text($('eg-sub'))).toBe(`${p.lesson}. lecke · ${p.level} · lektorálatlan`);
      expect(all('#eg-body .cr-table')).toHaveLength(p.table || p.verb ? 1 : 0);
      expect(all('#eg-body .gr-ex')).toHaveLength(p.ex.length);
      expect(text(doc.querySelector('#eg-body .is-watch'))).toContain(p.trap[0]);
      expect($('eg-body').textContent).not.toMatch(/[{}]|undefined|null|NaN/);
      expect(all('.es-steps button')).toHaveLength(i && i < points.length - 1 ? 2 : 1);
    });
    win.openEsGrammar('ar-ige');
    expect(all('#eg-body tbody tr').map(text)).toEqual(['yotrabajo', 'tútrabajas', 'él, ella, ustedtrabaja', 'nosotrostrabajamos', 'vosotrostrabajáis', 'ellos, ustedestrabajan']);
    expect(doc.querySelector('#eg-body tr.es-rare th').textContent).toBe('vosotros');
  });

  it('a gyakorlása az elem minden feladattípusából kérdez, és a magyarázathoz tér vissza', () => {
    setOptions({});
    win.openEsGrammar('ser');
    win.startEsPoint();
    expect(R().items.every(x => x.task.g[0] === 'ser')).toBe(true);
    expect(new Set(R().items.map(x => x.task.t)).size).toBeGreaterThan(2);
    win.quitEsQuiz();
    expect(screen()).toBe('esgrammar');
    expect(text($('eg-title'))).toBe('Ser, jelen idő');
  });
});

describe('a kör', () => {
  let words, core;
  beforeEach(() => {
    clearAll();
    words = JSON.stringify(es.words);
    core = JSON.stringify(coreKeys(win));
  });
  const clearAll = () => { ['conj', 'grammar', 'tasks', 'daily'].forEach(k => { delete es.globalStats[k]; }); es.globalStats.studyDays = {}; localStorage.clear(); };
  const untouched = () => { expect(JSON.stringify(es.words)).toBe(words); expect(JSON.stringify(coreKeys(win))).toBe(core); };

  it.each(['grammar', 'order', 'cloze'])('%s: minden kérdés megválaszolható, a haladás feladatonként és elemenként mentődik', mod => {
    setOptions({ scope: 'all', size: 20 });
    win.startEsModule(mod);
    const items = R().items;
    expect(items).toHaveLength(20);
    playAll();
    expect(text(doc.querySelector('#esq-body .re-title'))).toBe('Hibátlan kör');
    expect(text(doc.querySelector('#esq-body .re-kpis'))).toContain('Helyes20');
    const { tasks, grammar } = es.globalStats;
    expect(Object.keys(tasks.items).sort()).toEqual(items.map(x => x.id).sort());
    Object.values(tasks.items).forEach(s => expect(s).toEqual({ c: 1, w: 0, s: 1, t: TODAY }));
    expect(Object.values(tasks.totals).reduce((n, s) => n + s.c, 0)).toBe(20);
    expect(Object.values(grammar.items).reduce((n, s) => n + s.c, 0)).toBe(20);
    expect(Object.keys(grammar.items).every(id => items.some(x => x.task.g[0] === id))).toBe(true);
    // A napi napló és a konzisztencia számít, a szavak és a többi nyelv nem változik
    expect(es.globalStats.studyDays).toEqual({ [TODAY]: true });
    expect(es.globalStats.daily[TODAY]).toMatchObject({ a: 20, c: 20 });
    untouched();
    win.esQuizDone();
    expect(screen()).toBe('esmodule');
  });

  it('gépelve: a hiányzó ékezet jó, jelzéssel; a másik létező alak rossz, megnevezve; az üres válasz nem válasz', () => {
    setOptions({ scope: 'all', input: 'type' });
    const play = id => { api.startSpanishRound({ mod: 'cloze', title: 'x', items: [api.itemOf(id)], input: 'type' }); };
    play('es001-06'); // Yo ___ Luis: választós marad
    expect(R().cur.mode).toBe('choice');
    play('es001-05'); // Nosotros ___ Marta y José.
    type('  ');
    expect(R().cur.done).toBe(false);
    type('son');
    expect(text($('esq-feedback'))).toContain('Helyesen: somos Ez egy másik alak: son (ser, jelen idő, ellos, ustedes).');
    expect(text($('esq-sentence'))).toBe('Nosotros somos Marta y José.');
    play('ser|pres|1s');
    type('Yo soy');
    expect(text($('esq-feedback'))).toBe('Helyes');
    play('es001-13'); // Me llama Tom.
    expect($('esq-input').value).toBe('Me llama Tom.');
    type('yo me llamo tom');
    expect(text($('esq-feedback'))).toContain('Helyes Így is jó: Me llamo Tom.');
    expect($('esq-input').disabled).toBe(true);
    play('es001-13');
    win.esQuizDontKnow();
    expect(text($('esq-feedback'))).toContain('Helyesen: Me llamo Tom.');
    expect(es.globalStats.tasks.items['es001-13']).toEqual({ c: 1, w: 1, s: 0, t: TODAY });
    untouched();
  });

  it('mondatépítés: a csempék oda-vissza járnak, a hiba megnevezi, mi maradt ki', () => {
    setOptions({ scope: 'all' });
    api.startSpanishRound({ mod: 'order', title: 'x', items: [api.itemOf('es001-09')], input: 'type' });
    const c = R().cur, at = w => c.tiles.indexOf(w);
    expect($('esq-check').disabled).toBe(true);
    win.esQuizBuildCheck();
    expect(c.done).toBe(false);
    ['cómo', 'te', 'llama', 'usted'].forEach(w => win.esQuizMove(at(w)));
    expect(all('#esq-answer .es-piece').map(text)).toEqual(['cómo', 'te', 'llama', 'usted']);
    win.esQuizMove(at('te'));
    win.esQuizMove(at('te'));
    expect(all('#esq-answer .es-piece').map(text)).toEqual(['cómo', 'llama', 'usted', 'te']);
    win.esQuizBuildCheck();
    expect(text($('esq-feedback'))).toContain('Helyesen: ¿Cómo se llama usted? Kimaradt: se. Fölösleges: te. Így is jó: ¿Usted cómo se llama?');
    win.esQuizMove(at('se'));
    expect(all('#esq-answer .es-piece')).toHaveLength(4); // válasz után már nem változik
    untouched();
  });

  it('ragozás: választva és gépelve; hibánál a szabály, három jó után begyakorolt', () => {
    setOptions({ scope: 'all', size: 20 });
    win.startEsModule('conj');
    expect(R().items.every(x => x.person !== '2p')).toBe(true);
    expect(R().items.length).toBe(20);
    reply(false);
    expect(text($('esq-feedback'))).toMatch(/^Helyesen: .+\.$/);
    const id = item().id;
    expect(es.globalStats.conj.items[id]).toMatchObject({ c: 0, w: 1, s: 0 });
    expect(es.globalStats.conj.totals).toEqual({ pres: { c: 0, w: 1 } });
    expect(es.globalStats.tasks).toBeUndefined();
    for (let i = 0; i < 3; i++) {
      api.startSpanishRound({ mod: 'conj', title: 'Igeragozás', items: [api.itemOf('ser|pres|2s')], input: 'type' });
      expect(['tú']).toContain(text(doc.querySelector('.cq-target b')));
      type('eres');
    }
    expect(text($('esq-feedback'))).toBe('Helyes · begyakorolt');
    next();
    expect(text(doc.querySelector('#esq-body .re-learned'))).toContain('ser → eres');
    setOptions({ scope: 'all', size: 20, vosotros: true });
    win.startEsModule('conj');
    expect(taskIds()).toContain('ser|pres|2p');
    untouched();
  });

  it('a rontott feladat a Hibáim közé kerül, és két egymás utáni jó válasz után kikerül', () => {
    setOptions({ scope: 'all' });
    const one = (ok, mod = 'grammar') => { api.startSpanishRound({ mod, title: 'x', items: [api.itemOf('es001-06')], input: 'choice' }); reply(ok); next(); };
    one(false);
    win.esQuizDone();
    win.showScreen('modules');
    expect(text(doc.querySelector('.es-errors-card .module-meta'))).toBe('1 feladat vár javításra');
    win.openEsModule('errors');
    expect(text(doc.querySelector('#em-body .cta-main'))).toBe('Kör indítása · 1 kérdés');
    one(true, 'errors');
    win.openEsModule('errors');
    win.startEsModule('errors');
    expect(taskIds()).toEqual(['es001-06']);
    playAll();
    win.openEsModule('errors');
    expect(text(doc.querySelector('#em-body .cta-main'))).toBe('Nincs javításra váró feladat');
    expect(doc.querySelector('#em-body .cta-learn').disabled).toBe(true);
    win.showScreen('modules');
    expect(doc.querySelector('.es-errors-card')).toBeNull();
  });

  it('a kör végén: a hibák magyarázattal, Hibásak újra csak azokkal, Új kör ugyanabból a modulból', () => {
    setOptions({ scope: '1', size: 10 });
    win.startEsModule('cloze');
    const wrong = taskIds().slice(0, 2);
    playAll(i => i > 1);
    expect(text(doc.querySelector('#esq-body .re-title'))).toBe('Kör vége');
    expect(all('#esq-body .re-errors .re-err')).toHaveLength(2);
    win.esQuizRetryWrong();
    expect(taskIds().sort()).toEqual([...wrong].sort());
    playAll();
    win.esQuizAgain();
    expect(R().mod).toBe('cloze');
    expect(R().items).toHaveLength(10);
    win.quitEsQuiz();
  });
});

describe('félbehagyott kör', () => {
  it('kilépés után a modul oldalán folytatható, ugyanazokkal a kérdésekkel; a megválaszoltak nem számolódnak újra', async () => {
    localStorage.clear();
    delete es.globalStats.tasks;
    setOptions({ scope: 'all', size: 10 });
    win.startEsModule('order');
    const ids = taskIds();
    reply(true); next(); reply(false);
    win.quitEsQuiz();
    expect(screen()).toBe('esmodule');
    expect(text($('toast'))).toContain('Mentve. A kört a Mondatépítés oldalán folytathatod.');
    expect(text(doc.querySelector('#em-body .rr-resume'))).toContain('2 / 10 kérdés');
    expect(Object.keys(es.globalStats.tasks.items)).toHaveLength(2);
    // Másik modul oldalán nem látszik
    win.openEsModule('cloze');
    expect(doc.querySelector('#em-body .rr-resume')).toBeNull();
    win.openEsModule('order');
    expect(await win.resumeRound('es-order')).toBe(true);
    expect([R().idx, taskIds()]).toEqual([2, ids]);
    playAll();
    expect(text(doc.querySelector('#esq-body .re-kpis'))).toContain('Helyes9');
    expect(Object.values(es.globalStats.tasks.items).reduce((n, s) => n + s.c + s.w, 0)).toBe(10);
    win.esQuizDone();
    expect(doc.querySelector('#em-body .rr-resume')).toBeNull();
  });

  it('elvetve eltűnik; ha a tananyagból kikerült egy kérdése, nem folytatható; más nyelven sem', async () => {
    win.startEsModule('conj');
    reply(true); next();
    win.quitEsQuiz();
    win.discardRound('es-conj');
    expect(doc.querySelector('#em-body .rr-resume')).toBeNull();
    win.startEsModule('conj');
    reply(true); next();
    win.quitEsQuiz();
    const key = Object.keys(localStorage).find(k => k.startsWith('lexi_round_es-conj')) || 'lexi_round_es-conj';
    const run = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({ ...run, resume: { ...run.resume, ids: ['ir|pres|1s', ...run.resume.ids.slice(1)] } }));
    expect(await win.resumeRound('es-conj')).toBe(false);
    expect(screen()).toBe('esmodule');
    localStorage.setItem(key, JSON.stringify(run));
    api.setMode('japanese');
    expect(await win.resumeRound('es-conj')).toBe(false);
    api.setMode('spanish');
  });

  it('nyelvet váltva a kör véget ér, a válaszai megvannak', async () => {
    delete es.globalStats.conj;
    win.showScreen('modules');
    win.startEsModule('conj');
    reply(true);
    api.setMode('japanese');
    expect(screen()).toBe('home');
    expect(Object.keys(es.globalStats.conj.items)).toHaveLength(1);
    await wait(20);
    api.setMode('spanish');
    win.openEsModule('conj');
    expect(text(doc.querySelector('#em-body .rr-resume'))).toContain('1 / ');
  });
});

describe('mentés és szinkron', () => {
  it('a haladás a spanyol helyi kulcsaiba kerül, a többi nyelvébe nem', async () => {
    ['conj', 'grammar', 'tasks'].forEach(k => { delete es.globalStats[k]; });
    await api.saveState();
    const core = JSON.stringify(coreKeys(win));
    setOptions({ scope: 'all', size: 10 });
    win.startEsModule('cloze');
    playAll();
    win.esQuizDone();
    win.startEsModule('conj');
    playAll();
    win.esQuizDone();
    await win.saveStats();
    await wait(30);
    const saved = win.localforage.__dump().lexi_es_stats.spanish.globalStats;
    expect([saved.conj, saved.grammar, saved.tasks]).toEqual(copy([es.globalStats.conj, es.globalStats.grammar, es.globalStats.tasks]));
    expect(Object.keys(saved.tasks.items)).toHaveLength(10);
    expect(JSON.stringify(coreKeys(win))).toBe(core);
  });

  it('két eszköz jó és rossz válaszai összeadódnak, a sorozat a későbbié; másodszorra semmi sem számolódik kétszer', () => {
    const app = gs => ({ spanish: { words: [], playlists: [], globalStats: gs, dailyQuests: { date: '', list: [] } } });
    const base = { conj: { items: { 'ser|pres|1s': { c: 1, w: 0, s: 1, t: '2026-09-27' } }, totals: { pres: { c: 1, w: 0 } } } };
    const here = { conj: { items: { 'ser|pres|1s': { c: 3, w: 0, s: 3, t: '2026-09-28' }, 'ser|pres|2s': { c: 1, w: 0, s: 1, t: '2026-09-28' } }, totals: { pres: { c: 4, w: 0 } } } };
    const there = { conj: { items: { 'ser|pres|1s': { c: 1, w: 1, s: 0, t: '2026-09-29' } }, totals: { pres: { c: 1, w: 1 } } }, tasks: { items: { 'es001-01': { c: 0, w: 1, s: 0, t: '2026-09-29' } }, totals: { mean: { c: 0, w: 1 } } } };
    const cloudOf = gs => ({ words: { spanish: [] }, playlists: { spanish: [] }, stats: { spanish: { globalStats: gs, dailyQuests: { date: '', list: [] } } } });
    const mine = app(copy(here));
    api.mergeIntoAppData(mine, cloudOf(copy(there)), cloudOf(copy(base)), { langs: ['spanish'] });
    const sum = { conj: { items: { 'ser|pres|1s': { c: 3, w: 1, s: 0, t: '2026-09-29' }, 'ser|pres|2s': { c: 1, w: 0, s: 1, t: '2026-09-28' } }, totals: { pres: { c: 4, w: 1 } } }, tasks: there.tasks };
    expect(mine.spanish.globalStats).toMatchObject(sum);
    api.mergeIntoAppData(mine, cloudOf(copy(mine.spanish.globalStats)), cloudOf(copy(mine.spanish.globalStats)), { langs: ['spanish'] });
    expect(mine.spanish.globalStats).toMatchObject(sum);
  });
});
