// V13.178: négy hiba a dolgozatoknál, amelyet az N3 próbavizsga előkészítése közben találtunk.
//   1. Dolgozatonként külön mentés: egy másik dolgozat indítása, befejezése vagy eldobása a félbehagyottat nem érinti.
//      Korábban egyetlen mentés volt (lexi_exam_run), és az új dolgozat szó nélkül felülírta.
//   2. A Folytatom megvárja a dolgozat olvasott szövegeit. Korábban betöltés közben is indult, és a kérdés a szövege
//      nélkül jelent meg.
//   3. A kitöltések időrendben látszanak akkor is, ha a tárban nem úgy állnak (két eszköz összefésülése után). Korábban
//      a lista „utoljára” dátuma, az utolsó öt sor, a fejlődés és az eredmény összehasonlítása is téves lehetett.
//   4. Gyakorló módban az utolsó kérdés magyarázatánál kilépve (vagy a lapot bezárva) az eredmény nem vész el. Korábban a
//      teljesen megválaszolt dolgozat nem volt folytatható, és a kitöltések közé sem került be.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = p => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const tick = () => new Promise(r => setTimeout(r, 0));
const MIN = 60000;
const DAY = 86400000;
const OLD_KEY = 'lexi_exam_run'; // a V13.177-ig egyetlen mentés kulcsa
const keyOf = id => `${OLD_KEY}_${id}`;

let api, win, doc, body, realFetch, release = () => {};
const R = () => api.examQuizState();
const screen = () => doc.body.dataset.screen;
const count = () => text(doc.getElementById('exq-count'));
const card = () => body.querySelector('.ex-resume');
const sub = () => text(body.querySelector('.ex-resume-sub'));
const go = () => body.querySelector('.ex-resume-go');
const stored = id => JSON.parse(localStorage.getItem(keyOf(id)) || 'null');
const store = (id, st) => localStorage.setItem(keyOf(id), JSON.stringify(st));
const storedKeys = () => Object.keys(Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => [localStorage.key(i), 1]))).filter(k => k.startsWith(OLD_KEY)).sort();
const load = async id => { await api.loadExamData(api.examById(id)); await tick(); };
const start = (id, answers) => {
  api.openExam(id);
  expect(api.startExam()).toBe(true);
  for (let n = 0; n < answers; n++) api.examDontKnow();
};

// Egy valódi kérdéssor a lemezről, az első n kérdés megválaszolva: ami az app újraindítása után a tárban van
const ctx = { lesson: id => { try { return readJson(`course/${id}.json`); } catch (e) { return null; } }, sentences: readJson('mondat/sentences.json'), patterns: readJson('mondat/patterns.json') };
function paused(id, answered) {
  const items = api.buildExam(api.examById(id), ctx, { audio: true });
  const n = typeof answered === 'function' ? answered(items) : answered;
  return {
    exam: id, savedTs: Date.now(), examMode: true, score: 0, inBreak: false, elapsedMs: MIN, leftMs: 20 * MIN, items,
    results: items.slice(0, n).map((it, i) => ({ key: it.key, sec: it.sec, lesson: it.lesson, kind: it.kind, correct: false, errorCode: 'dont_know', given: '', answer: api.examAnswerText(it), i }))
  };
}
const atPassage = items => items.findIndex(it => it.kind === 'passage');
const afterPassages = items => items.findLastIndex(it => it.kind === 'passage') + 1;
const noPassages = st => ({ ...st, items: st.items.filter(it => it.kind !== 'passage') });

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  body = doc.getElementById('ex-body');
  realFetch = globalThis.fetch;
  api._getTTSAudio().play = () => new Promise(() => {});
  api.setMode('japanese');
}, 60000);

// a leckék letöltése visszatartva (lassú kapcsolat), illetve hibával (nincs kapcsolat)
const slowNetwork = () => {
  const gate = new Promise(r => { release = r; });
  globalThis.fetch = async (...a) => { await gate; return realFetch(...a); };
};
const noNetwork = () => { globalThis.fetch = async u => { if (String(u).startsWith('course/')) throw new Error('offline'); return realFetch(u); }; };
afterEach(() => { release(); globalThis.fetch = realFetch; });

beforeEach(() => {
  if (R() && !R().done) api.quitExamQuiz();
  storedKeys().forEach(k => localStorage.removeItem(k));
  win.appData.japanese.globalStats.exams = [];
});

describe('a folytatás megvárja az olvasott szöveget', () => {
  it('betöltés közben a Folytatom nem indul; utána a kérdés a szövegével együtt jelenik meg', async () => {
    store('t08', paused('t08', atPassage));
    slowNetwork();
    api.openExam('t08');
    expect(sub()).toMatch(/^\d+ \/ 30 kérdés megvan · 20:00 van hátra \(vizsga-mód\)$/);
    expect(go().disabled).toBe(true);
    expect(text(go())).toBe('Betöltés');
    // közvetlenül hívva sem indul el, és a mentés sértetlen
    const before = localStorage.getItem(keyOf('t08'));
    expect(api.resumeExam()).toBe(false);
    expect(screen()).toBe('exam');
    expect(localStorage.getItem(keyOf('t08'))).toBe(before);

    release();
    await load('t08');
    expect(go().disabled).toBe(false);
    expect(text(go())).toBe('Folytatom');
    expect(go().getAttribute('onclick')).toBe('resumeExam()');
    expect(api.resumeExam()).toBe(true);
    expect(screen()).toBe('examquiz');
    expect(R().items[R().idx].kind).toBe('passage');
    expect(doc.querySelectorAll('#exq-body .lq-passage-text p').length).toBeGreaterThan(0);
    expect(text(doc.querySelector('#exq-body .lq-passage .wi-label'))).toBe('Olvasd el a szöveget');
  });

  it('ha a betöltés nem sikerül, a mentés megmarad, és az Újra után folytatható', async () => {
    store('t20', paused('t20', atPassage));
    noNetwork();
    api.openExam('t20');
    await api.loadExamData(api.examById('t20')).catch(() => {});
    await tick();
    expect(go().disabled).toBe(true);
    expect(text(go())).toBe('Folytatom');
    expect(text(body.querySelector('.kana-start .lt-note'))).toBe('A kérdésekhez szükséges leckék most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra. A félbehagyott dolgozatod megmarad.');
    expect(api.resumeExam()).toBe(false);
    expect(stored('t20').results.length).toBeGreaterThan(0);
    // a hálózat visszatér
    globalThis.fetch = realFetch;
    expect(body.querySelector('.ex-retry-load').getAttribute('onclick')).toBe('examReload()');
    api.examReload();
    await load('t20');
    expect(go().disabled).toBe(false);
    expect(api.resumeExam()).toBe(true);
    expect(screen()).toBe('examquiz');
    expect(doc.querySelector('#exq-body .lq-passage')).not.toBeNull();
  });

  it('a már megválaszolt kérdések szövegét is megvárja: az eredményhez és a Hibáim újra körhöz kell', async () => {
    store('t28', paused('t28', afterPassages));
    slowNetwork();
    api.openExam('t28');
    expect(go().disabled).toBe(true);
    release();
    await load('t28');
    expect(api.resumeExam()).toBe(true);
    expect(R().items[R().idx].kind).toBe('listen');
    while (!R().done) api.examDontKnow();
    expect(text(doc.querySelector('#exq-body .lq-trans summary'))).toBe('Az olvasott szöveg fordítása');
    api.examRetry();
    while (R().items[R().idx].kind !== 'passage') { api.examDontKnow(); api.examNext(); }
    expect(doc.querySelectorAll('#exq-body .lq-passage-text p').length).toBeGreaterThan(0);
  });

  it('ha a dolgozatban nincs szöveges kérdés, betöltés közben és hiba után is folytatható', async () => {
    store('t32', noPassages(paused('t32', 5)));
    noNetwork();
    api.openExam('t32');
    expect(go().disabled).toBe(false);
    await api.loadExamData(api.examById('t32')).catch(() => {});
    await tick();
    expect(go().disabled).toBe(false);
    expect(text(body.querySelector('.kana-start .lt-note'))).toBe('A kérdésekhez szükséges leckék most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
    expect(api.resumeExam()).toBe(true);
    expect(screen()).toBe('examquiz');
    expect(R().idx).toBe(5);
  });
});

describe('gyakorló módban az utolsó kérdés után', () => {
  // a dolgozat minden kérdése megválaszolva, az utolsó magyarázata látszik (a gombon: Eredmény)
  const answerAll = async id => {
    await load(id);
    api.openExam(id);
    if (body.querySelector('[onclick="toggleExamSetting(\'examMode\')"]').getAttribute('aria-checked') === 'true') api.toggleExamSetting('examMode');
    expect(api.startExam()).toBe(true);
    const n = R().items.length;
    for (let i = 0; i < n; i++) { api.examDontKnow(); if (i < n - 1) api.examNext(); }
    expect(text(doc.querySelector('#exq-next button'))).toBe('Eredmény');
    return n;
  };
  const attempts = () => win.appData.japanese.globalStats.exams;
  afterEach(() => { api.openExam('t04'); if (body.querySelector('[onclick="toggleExamSetting(\'examMode\')"]').getAttribute('aria-checked') === 'false') api.toggleExamSetting('examMode'); });

  it('kilépve a lobbiban az eredmény vár, és az Eredmény gomb egyszer rögzíti a kitöltést', async () => {
    const n = await answerAll('t04');
    api.quitExamQuiz();
    expect(sub()).toBe(`${n} / ${n} kérdés megvan, az eredmény vár · gyakorló mód`);
    expect(text(go())).toBe('Eredmény');
    expect(go().disabled).toBe(false);
    expect(attempts()).toEqual([]);

    expect(api.resumeExam()).toBe(true);
    expect(R().done).toBe(true);
    expect(attempts()).toHaveLength(1);
    expect(attempts()[0]).toMatchObject({ exam: 't04', total: n, correct: 0, examMode: false, timeUp: false });
    expect(text(doc.querySelector('#exq-body .goal-count'))).toBe(`0 / ${n} · 0%`);
    // a félbehagyott lezárult, és a kitöltés nem számolódik kétszer
    expect(storedKeys()).toEqual([]);
    api.examAgain();
    expect(card()).toBeNull();
    expect(api.resumeExam()).toBe(false);
    expect(attempts()).toHaveLength(1);
  });

  it('a lapot bezárva is megvan, az Eldobom kitöltés nélkül törli', async () => {
    const n = await answerAll('t04');
    const saved = localStorage.getItem(keyOf('t04')); // kilépés nélkül: az utolsó válasz után mentett állapot
    api.quitExamQuiz();
    localStorage.setItem(keyOf('t04'), saved);
    api.renderExamScreen();
    expect(sub()).toMatch(new RegExp(`^${n} / ${n} kérdés megvan, az eredmény vár`));
    // másik dolgozat indítása ezt sem törli
    await load('t08');
    start('t08', 0);
    api.quitExamQuiz();
    expect(storedKeys()).toEqual([keyOf('t04'), keyOf('t08')]);
    api.openExam('t04');
    api.discardExamRun();
    expect(card()).toBeNull();
    expect(storedKeys()).toEqual([keyOf('t08')]);
    expect(attempts()).toEqual([]);
  });
});

describe('dolgozatonként külön mentés', () => {
  it('másik dolgozat indítása, befejezése és eldobása után a félbehagyott megmarad, és ugyanott folytatható', async () => {
    await load('t04');
    await load('t08');
    start('t04', 2);
    const items04 = R().items.map(it => it.key);
    api.quitExamQuiz();

    // a másik dolgozat lobbijában nem látszik, és az indítása nem törli
    api.openExam('t08');
    expect(card()).toBeNull();
    start('t08', 1);
    expect(stored('t04').results).toHaveLength(2);
    api.quitExamQuiz();
    expect(sub()).toBe('1 / 30 kérdés megvan · 30:00 van hátra (vizsga-mód)');
    api.openExam('t04');
    expect(sub()).toBe('2 / 30 kérdés megvan · 30:00 van hátra (vizsga-mód)');
    expect(storedKeys()).toEqual([keyOf('t04'), keyOf('t08')]);

    // a másik befejezése csak a sajátját törli
    api.openExam('t08');
    api.resumeExam();
    for (let n = 1; n < 30; n++) api.examDontKnow();
    expect(R().done).toBe(true);
    expect(win.appData.japanese.globalStats.exams.map(a => a.exam)).toEqual(['t08']);
    expect(storedKeys()).toEqual([keyOf('t04')]);

    // a másik eldobása is
    start('t08', 1);
    api.quitExamQuiz();
    api.discardExamRun();
    expect(card()).toBeNull();
    expect(storedKeys()).toEqual([keyOf('t04')]);

    // a félbehagyott ugyanott folytatódik, ugyanazokkal a kérdésekkel
    api.openExam('t04');
    expect(api.resumeExam()).toBe(true);
    expect(R().items.map(it => it.key)).toEqual(items04);
    expect(count()).toBe('3 / 30');
    api.quitExamQuiz();

    // az Új kitöltés ugyanazt a dolgozatot kezdi elölről: ez a saját félbehagyottját lezárja
    expect(api.startExam()).toBe(true);
    expect(count()).toBe('1 / 30');
    expect(stored('t04').results).toHaveLength(0);
  });

  it('a 7 napnál régebbi mentés nem folytatható, és a következő induláskor törlődik; a frissebb marad', async () => {
    await load('t04');
    store('d12', { ...paused('d12', 3), savedTs: Date.now() - 7 * DAY - 1000 });
    store('t16', { ...paused('t16', 3), savedTs: Date.now() - 6 * DAY });
    api.openExam('d12');
    expect(card()).toBeNull();
    api.openExam('t16');
    expect(card()).not.toBeNull();
    start('t04', 1);
    expect(storedKeys()).toEqual([keyOf('t04'), keyOf('t16')]);
  });

  it('a frissítés előtti egyetlen mentés (lexi_exam_run) a saját dolgozatánál folytatható, és egy másik sem írja felül', async () => {
    await load('t04');
    await load('t08');
    start('t04', 2);
    api.quitExamQuiz();
    const toOld = () => { localStorage.setItem(OLD_KEY, localStorage.getItem(keyOf('t04'))); localStorage.removeItem(keyOf('t04')); };
    toOld();
    start('t08', 1);
    api.quitExamQuiz();
    expect(sub()).toMatch(/^1 \/ 30/);
    api.openExam('t04');
    expect(sub()).toMatch(/^2 \/ 30/);
    // az első mentéstől a saját helyén van tovább
    api.resumeExam();
    api.examDontKnow();
    expect(stored('t04').results).toHaveLength(3);
    expect(localStorage.getItem(OLD_KEY)).toBeNull();
    api.quitExamQuiz();
    // ha egy régi verziójú ablak közben frissebbet mentett, az a folytatható
    localStorage.setItem(OLD_KEY, JSON.stringify({ ...stored('t04'), savedTs: Date.now() + 5000, results: stored('t04').results.slice(0, 1) }));
    api.renderExamScreen();
    expect(sub()).toMatch(/^1 \/ 30/);
    // az Eldobom mindkét helyről törli
    api.discardExamRun();
    expect(card()).toBeNull();
    expect(storedKeys()).toEqual([keyOf('t08')]);
  });

  it('a vendég haladás átvételekor minden félbehagyott dolgozat átkerül a fiókhoz; ami ott már van, az marad', () => {
    localStorage.setItem(`${keyOf('n5')}@guest`, 'vendég n5');
    localStorage.setItem(`${keyOf('t04')}@guest`, 'vendég t04');
    localStorage.setItem(`${OLD_KEY}@guest`, 'vendég régi');
    localStorage.setItem(`${keyOf('t04')}@u.egy`, 'fiók t04');
    localStorage.setItem(`${keyOf('t08')}@u.masik`, 'másik fiók');
    api.moveRuns('guest', 'u.egy');
    expect(Object.fromEntries(storedKeys().map(k => [k, localStorage.getItem(k)]))).toEqual({
      [`${keyOf('n5')}@u.egy`]: 'vendég n5', [`${keyOf('t04')}@u.egy`]: 'fiók t04', [`${OLD_KEY}@u.egy`]: 'vendég régi', [`${keyOf('t08')}@u.masik`]: 'másik fiók'
    });
  });
});

describe('a kitöltések időrendben', () => {
  const at = (id, daysAgo, correct) => ({
    id, ts: Date.now() - daysAgo * DAY, exam: 't04', kind: 'quick', examMode: true, timeUp: false, durationMs: MIN, limitMs: 30 * MIN,
    total: 30, correct, sections: { gram: [correct, 30] }, lessons: { l1: [correct, 30] }, opts: {}, wrong: []
  });
  // két eszköz összefésülése után a helyiek elöl vannak, a másik eszköz kitöltései utánuk
  const mixed = () => [at('elso', 5, 10), at('harmadik', 1, 27), at('masodik', 3, 15)];

  it('a lista „utoljára” dátuma, a korábbi eredmények sorrendje és a változás az idő szerint', () => {
    win.appData.japanese.globalStats.exams = mixed();
    api.openExamScreen();
    expect(text(body.querySelector('.ex-row .ex-row-sub'))).toBe('30 kérdés · 3 kitöltés · utoljára 2026. 09. 28.');
    api.openExam('t04');
    expect([...body.querySelectorAll('.ex-att')].map(r => `${text(r.querySelector('.ex-att-date'))} ${text(r.querySelector('.ex-att-score'))}`))
      .toEqual(['2026. 09. 28. 27 / 30 · 90%', '2026. 09. 26. 15 / 30 · 50%', '2026. 09. 24. 10 / 30 · 33%']);
    expect(text(body.querySelector('.ex-att-list + .cj-note'))).toBe('Az első kitöltés óta +57 százalékpont.');
    // a tárolt (szinkronizált) lista sorrendjéhez a megjelenítés nem nyúl
    expect(win.appData.japanese.globalStats.exams.map(a => a.id)).toEqual(['elso', 'harmadik', 'masodik']);
  });

  it('az eredmény az időben utolsó korábbi kitöltéshez mér, akkor is, ha a másik eszköz órája siet', async () => {
    await load('t04');
    const finishOne = () => {
      start('t04', 30);
      return text(doc.querySelector('#exq-body .ex-note'));
    };
    win.appData.japanese.globalStats.exams = mixed();
    expect(finishOne()).toContain('Az előző kitöltésed 90% volt.');
    win.appData.japanese.globalStats.exams = [at('siet', -1, 18)];
    expect(finishOne()).toContain('Az előző kitöltésed 60% volt.');
  });
});
