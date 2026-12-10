// V13.170: a félbehagyott gyakorlókör mentése és folytatása (js/practice/resume.js).
// - Kilépéskor nincs megerősítő kérdés: a megválaszolt kérdések hatása a szavakra azonnal mentődik (korábban csak a
//   memóriában maradt, újratöltés után elveszett), a kör állása az eszközre kerül, és a Gyakorlásban folytatható.
// - A folytatás a következő megválaszolatlan kérdésnél indul; a befejezés egy teljes kör az előzményekben.
// - Elvetem, új kör ugyanabban a módban, vagy 7 nap után: a kör „félbehagyva” kerül az előzmények közé, egyszer.
// - Háttérbe tételkor és bezáráskor is ment; a Tanulásra és az Ismétlésre nem vonatkozik.
import { beforeAll, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const KEY = 'lexi_practice_run_japanese';
const DAY = 24 * 60 * 60 * 1000;

let api, win, ja, doc;
const run = () => JSON.parse(win.localStorage.getItem(KEY) || 'null');
const toast = () => doc.getElementById('toast')?.textContent || '';
const slot = () => doc.getElementById('practice-resume');
const screen = () => doc.body.dataset.screen;
const word = () => ja.words.find(w => w.id === ja.practice.roundWords[ja.practice.currentIdx]);
const correctOf = w => (api.practiceDir() === 'en-hu' ? w.hu : w.en);
const dontKnow = () => api.checkAnswer(null, null, correctOf(word()));
const savedWords = () => win.localforage.__dump().lexi_words.japanese;

function start(n = 4, type = 'classic') {
  api.showScreen('dashboard');
  ja.selectedIds = new Set(ja.words.slice(0, n).map(w => w.id));
  ja.practiceOptions = { ...ja.practiceOptions, type, count: n, order: 'az' };
  api.startPractice();
  expect(screen()).toBe('practice');
}

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  api.setMode('japanese');
  ja = win.appData.japanese;
}, 30000);

describe('kilépés a gyakorlókörből', () => {
  it('nincs megerősítő kérdés, a szavak adatai mentődnek, a kör a Gyakorlásban folytatható', async () => {
    let asked = 0;
    win.confirm = () => { asked++; return false; };
    const hist = ja.globalStats.sessionHistory.length;
    start(4);
    const ids = ja.practice.roundWords.slice();
    dontKnow(); api.manualNextQuestion();
    dontKnow(); api.manualNextQuestion();
    dontKnow(); // a harmadik megválaszolva, a Tovább még nincs megnyomva
    api.confirmQuit();
    expect(asked).toBe(0);
    expect(screen()).toBe('dashboard');
    expect(toast()).toContain('Mentve. A kört a Gyakorlásban folytathatod.');
    await wait(0);
    const saved = savedWords();
    ids.slice(0, 3).forEach(id => expect(saved.find(w => w.id === id).stats.totalWrong).toBe(1));
    expect(saved.find(w => w.id === ids[3]).stats.totalWrong).toBe(0);
    const r = run();
    expect(r).toMatchObject({ v: 1, mode: 'japanese', p: { type: 'classic', currentIdx: 3, roundNumber: 1, sessionWrong: 3, sessionCorrect: 0 } });
    expect(r.p.roundWords).toEqual(ids);
    expect(r.p.errorList).toEqual(ids.slice(0, 3));
    expect(ja.globalStats.sessionHistory.length).toBe(hist); // még nincs az előzményekben
    const sec = slot().querySelector('.pr-resume');
    expect(sec.textContent).toContain('Félbehagyott kör');
    expect(sec.textContent).toContain('Klasszikus · 3 / 4 szó · 1. kör');
    expect(sec.textContent).toContain('mentve ma 10:00');
    expect(sec.querySelector('.ex-resume-go').getAttribute('onclick')).toBe('resumePracticeRun()');
    expect([...sec.querySelectorAll('button')].map(b => b.textContent.trim())).toEqual(['Folytatom', 'Elvetem']);
    expect([...sec.querySelectorAll('button')].every(b => b.type === 'button')).toBe(true);
  });

  it('a folytatás a következő megválaszolatlan kérdésnél indul, a befejezés egy teljes kör', async () => {
    const hist = ja.globalStats.sessionHistory.length;
    const ids = run().p.roundWords;
    api.resumePracticeRun();
    expect(screen()).toBe('practice');
    expect({ idx: ja.practice.currentIdx, words: ja.practice.roundWords, err: ja.practice.errorList.length, wrong: ja.practice.sessionWrong })
      .toEqual({ idx: 3, words: ids, err: 3, wrong: 3 });
    expect(doc.getElementById('prog-label').textContent).toBe('3 / 4');
    api.checkAnswer(null, correctOf(word()), correctOf(word()));
    await wait(1100);
    expect(screen()).toBe('roundend');
    expect(doc.getElementById('re-correct').textContent).toBe('1');
    expect(doc.getElementById('re-wrong').textContent).toBe('3');
    api.finishSession();
    expect(run()).toBeNull();
    const h = ja.globalStats.sessionHistory;
    expect(h.length).toBe(hist + 1);
    expect(h[h.length - 1]).toMatchObject({ correct: 1, wrong: 3, rounds: 1 });
    expect(h[h.length - 1].partial).toBeUndefined();
    api.showScreen('dashboard');
    expect(slot().textContent.trim()).toBe('');
  });

  it('válasz nélkül nincs mit menteni: nincs folytatható kör és nincs Mentve értesítés', () => {
    start(3);
    doc.getElementById('toast').textContent = '';
    api.confirmQuit();
    expect(screen()).toBe('dashboard');
    expect(run()).toBeNull();
    expect(toast()).not.toContain('Mentve');
    expect(slot().textContent.trim()).toBe('');
  });

  it('Elvetem: a kör félbehagyva kerül az előzmények közé, az eredménye megmarad', () => {
    const gs = ja.globalStats;
    const before = { hist: gs.sessionHistory.length, wrong: gs.totalWrong, sessions: gs.totalSessions };
    start(3);
    dontKnow(); api.manualNextQuestion();
    api.confirmQuit();
    expect(run().p.currentIdx).toBe(1);
    api.discardPracticeRun();
    expect(run()).toBeNull();
    expect(toast()).toContain('A kört elvetetted. Az eddigi válaszaid mentve maradnak.');
    expect(slot().textContent.trim()).toBe('');
    expect(gs.sessionHistory.length).toBe(before.hist + 1);
    expect(gs.sessionHistory[gs.sessionHistory.length - 1]).toMatchObject({ correct: 0, wrong: 1, rounds: 1, partial: true });
    expect(gs.totalWrong).toBe(before.wrong + 1);
    expect(gs.totalSessions).toBe(before.sessions + 1);
    api.showScreen('stats');
    expect(doc.getElementById('history-list').textContent).toContain('1 kör · félbehagyva');
  });

  it('új kör indítása ugyanabban a módban lezárja a félbehagyottat (egyszer kerül az előzményekbe)', () => {
    const gs = ja.globalStats;
    const hist = gs.sessionHistory.length;
    start(3);
    dontKnow(); api.manualNextQuestion();
    api.confirmQuit();
    expect(run()).not.toBeNull();
    start(2);
    expect(run()).toBeNull();
    expect(gs.sessionHistory.length).toBe(hist + 1);
    expect(gs.sessionHistory[gs.sessionHistory.length - 1].partial).toBe(true);
    api.confirmQuit(); // válasz nélkül: nem kerül újra semmi az előzményekbe
    expect(gs.sessionHistory.length).toBe(hist + 1);
  });

  it('háttérbe tételkor és bezáráskor is ment', async () => {
    start(3);
    const id = ja.practice.roundWords[0];
    dontKnow();
    Object.defineProperty(doc, 'hidden', { configurable: true, get: () => true });
    doc.dispatchEvent(new win.Event('visibilitychange'));
    delete doc.hidden;
    expect(run().p.currentIdx).toBe(1);
    await wait(0);
    expect(savedWords().find(w => w.id === id).stats.totalWrong).toBeGreaterThan(0);
    api.manualNextQuestion();
    dontKnow();
    win.dispatchEvent(new win.Event('pagehide'));
    expect(run().p.currentIdx).toBe(2);
    expect(screen()).toBe('practice'); // a kör megy tovább, csak mentettünk
  });

  it('a kör végén mentve az összegzés jön vissza, és a kör vége nem könyvelődik újra', async () => {
    api.confirmQuit();
    start(2);
    dontKnow(); api.manualNextQuestion();
    // időalapú küldetés: ha a kör vége újra könyvelődne, a gyakorlási idő duplán számítana
    const timeQuest = { id: 'pt-resume', type: 'PracticeTime', target: 100000, progress: 0, completed: false, params: {}, desc: 'Gyakorolj' };
    ja.dailyQuests.list.push(timeQuest);
    ja.practice.roundStartTime -= 90000;
    dontKnow(); api.manualNextQuestion();
    expect(screen()).toBe('roundend');
    expect(ja.practice._roundEndLogged).toBe(true);
    expect(timeQuest.progress).toBe(90);
    const quests = JSON.stringify(ja.dailyQuests);
    win.dispatchEvent(new win.Event('pagehide'));
    expect(run().p).toMatchObject({ currentIdx: 2, _roundEndLogged: true });
    api.showScreen('dashboard');
    expect(slot().textContent).toContain('1. kör vége, az összegzés vár');
    api.resumePracticeRun();
    expect(screen()).toBe('roundend');
    expect(JSON.stringify(ja.dailyQuests)).toBe(quests);
    expect(timeQuest.progress).toBe(90);
    expect(doc.getElementById('re-next-label').textContent).toContain('Következő kör · 2 szó');
    ja.dailyQuests.list.splice(ja.dailyQuests.list.indexOf(timeQuest), 1);
    api.startNextRound();
    expect(ja.practice).toMatchObject({ roundNumber: 2, currentIdx: 0, answeredAt: -1, _roundEndLogged: false });
    api.finishSession();
    expect(run()).toBeNull();
  });

  it('a Tanulás kilépése nem hoz létre folytatható kört', () => {
    api.showScreen('home');
    api.startLearnSession();
    if (ja.practice?.type === 'learn') {
      api.confirmQuit();
      expect(run()).toBeNull();
    }
    expect(slot().textContent.trim()).toBe('');
  });
});

describe('a mentett kör ellenőrzése', () => {
  const now = () => Date.now();
  const put = (p, extra = {}) => win.localStorage.setItem(KEY, JSON.stringify({ v: 1, mode: 'japanese', savedAt: now(), sessionMs: 60000, roundMs: 30000, p, ...extra }));
  const base = (over = {}) => ({ type: 'classic', roundNumber: 1, roundWords: ja.words.slice(0, 4).map(w => w.id), currentIdx: 2,
    errorList: [], roundCorrect: 2, roundWrong: 0, sessionCorrect: 2, sessionWrong: 0, ...over });

  it('a Mai szavak ismétlése és a lecke-zárás neve, a haladás', () => {
    put(base({ type: 'quickQuiz', uniqueCount: 3, roundCorrect: 1 }));
    expect(api.practiceResumeHtml()).toContain('Mai szavak ismétlése · 1 / 3 szó');
    put(base({ lessonTest: 5, mix: {} }));
    expect(api.practiceResumeHtml()).toContain('5. lecke zárása · 2 / 4 szó · 1. kör');
    put(base(), { savedAt: now() - DAY });
    expect(api.practiceResumeHtml()).toContain('mentve tegnap 10:00');
  });

  it('a már nem létező szavak kimaradnak, a pozíció a megmaradtak között marad', () => {
    const ids = ja.words.slice(0, 3).map(w => w.id);
    put(base({ roundWords: [ids[0], 'nincs_ilyen', ids[1], ids[2]], currentIdx: 3, errorList: ['nincs_ilyen', ids[0]] }));
    const r = api.loadPracticeRun();
    expect(r.p.roundWords).toEqual(ids);
    expect(r.p.currentIdx).toBe(2);
    expect(r.p.errorList).toEqual([ids[0]]);
  });

  it('a hibás vagy más módú mentés eldobódik', () => {
    win.localStorage.setItem(KEY, '{nem json');
    expect(api.loadPracticeRun()).toBeNull();
    put(base(), { mode: 'english' });
    expect(api.loadPracticeRun()).toBeNull();
    expect(run()).toBeNull();
    put(base(), { v: 99 });
    expect(api.loadPracticeRun()).toBeNull();
  });

  it('7 nap után lejár: félbehagyva, a dátuma szerinti helyre kerül az előzményekben', () => {
    const gs = ja.globalStats;
    const hist = gs.sessionHistory.length;
    const savedAt = now() - 8 * DAY;
    put(base({ sessionCorrect: 2, sessionWrong: 1 }), { savedAt });
    api.showScreen('dashboard');
    expect(slot().textContent.trim()).toBe('');
    expect(run()).toBeNull();
    expect(gs.sessionHistory.length).toBe(hist + 1);
    const entry = gs.sessionHistory.find(h => h.partial && h.correct === 2 && h.wrong === 1);
    expect(entry).toMatchObject({ duration: 60, rounds: 1 });
    const at = gs.sessionHistory.indexOf(entry);
    gs.sessionHistory.slice(at + 1).forEach(h => expect(api.parseHuDateTime(h.date)).toBeGreaterThanOrEqual(savedAt));
    const day = new Date(savedAt);
    expect(gs.studyDays[`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`]).toBe(true);
  });

  it('a 3D kártya félbehagyott köre nem kerül kvízelőzménybe', () => {
    const hist = ja.globalStats.sessionHistory.length;
    put(base({ type: 'flashcard3d', sessionCorrect: 0, sessionWrong: 0 }));
    api.discardPracticeRun();
    expect(ja.globalStats.sessionHistory.length).toBe(hist);
  });

  it('a magyar dátum szöveg időbélyeggé alakul', () => {
    expect(api.parseHuDateTime('2026. 09. 29. 10:00:00')).toBe(new Date(2026, 8, 29, 10, 0, 0).getTime());
    expect(api.parseHuDateTime('2026. 9. 29. 9:05:07')).toBe(new Date(2026, 8, 29, 9, 5, 7).getTime());
    expect(Number.isNaN(api.parseHuDateTime('valami'))).toBe(true);
  });
});

describe('egy kérdésre egy válasz számít', () => {
  // A „Nem tudom” gomb a válasz után is kattintható maradt: a második koppintás még egy hibát könyvelt
  // ugyanarra a szóra (a helyes válasz utáni koppintás is). A már megválaszolt kérdés nem könyvelődik újra.
  const wrongOf = id => ja.words.find(w => w.id === id).stats.totalWrong;

  it('klasszikus kör: a dupla Nem tudom egy hiba, a helyes válasz utáni Nem tudom semmi', () => {
    start(2);
    const [a, b] = ja.practice.roundWords;
    const wa = wrongOf(a), wb = wrongOf(b);
    dontKnow(); dontKnow();
    expect(ja.practice).toMatchObject({ roundWrong: 1, sessionWrong: 1, errorList: [a] });
    expect(wrongOf(a)).toBe(wa + 1);
    api.manualNextQuestion();
    const right = correctOf(word());
    api.checkAnswer(null, right, right);
    dontKnow();
    expect(ja.practice).toMatchObject({ roundCorrect: 1, roundWrong: 1, errorList: [a] });
    expect(wrongOf(b)).toBe(wb);
    api.confirmQuit(); api.discardPracticeRun();
  });

  it('hardcore és mondat-kiegészítés: a dupla Nem tudom egy hiba', () => {
    start(2, 'hardcore');
    const id = ja.practice.roundWords[0];
    const w0 = wrongOf(id);
    api.revealHardcoreAnswer(id); api.revealHardcoreAnswer(id);
    expect(ja.practice.roundWrong).toBe(1);
    expect(wrongOf(id)).toBe(w0 + 1);
    api.confirmQuit(); api.discardPracticeRun();

    start(2, 'sentenceFill');
    expect(ja.practice.type).toBe('sentenceFill');
    const sid = ja.practice.roundWords[0];
    const s0 = wrongOf(sid);
    api.checkSentenceAnswer(null, null); api.checkSentenceAnswer(null, null);
    expect(ja.practice.roundWrong).toBe(1);
    expect(wrongOf(sid)).toBe(s0 + 1);
    api.confirmQuit(); api.discardPracticeRun();
  });
});
