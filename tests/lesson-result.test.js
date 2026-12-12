// V13.173: a lecke körének eredményoldala és az olvasó utolsó lapja a lecke állapotával.
// - A cím: „Még egy kör, és megvan” (60% alatt), „Ellenőrzés teljesítve”, „Lecke elsajátítva” (ha ez a kör tette
//   elsajátítottá); a hallás utáni kör és az olvasás a saját címét tartja, és kiegészítő gyakorlásnak számít.
// - Egy fő gomb: Hibáim újra, Új kör, vagy a következő lépés (Tananyag folytatása, Ellenőrző kör, Ellenőrző kör az
//   elsajátításhoz, Következő lecke). A csendes gombok közt a következő lépés (ha nem az a fő), az Új kör és a Vissza.
// - A „A lecke állapota” blokk: Tananyag, Ellenőrzés, Elsajátítva; alatta a kiegészítő körök (nem kötelező), és a
//   Dekiru-leckéknél a Lecke-zárás tájékoztató sora.
// - Az olvasó Ellenőrizd magad lapja: fent a blokk (ha a tananyag hiányzik, gomb az első meg nem nyitott lapra), alatta a
//   körök két csoportban: A lecke ellenőrzése, Kiegészítő gyakorlás.
// - Az elsajátító kör az első sikeres ellenőrzésnél későbbi napon: ugyanazon a napon a következő lépés a következő lecke.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { courseReady, finishReader } from './harness/course.js';
import { FIXED_NOW } from './harness/env.js';

const DAY = 24 * 60 * 60 * 1000;
let api, win, doc, ja;
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const R = () => api.courseQuizState();
const right = () => R().cards[R().idx].options.indexOf(R().cards[R().idx].q.a);
const lq = () => doc.getElementById('lq-body');
const slot = () => doc.getElementById('gr-slot');
// a kör végigjátszása: az első `wrong` kérdés hibás, a többi helyes
const play = (wrong = 0) => {
  for (let i = 0; R() && R().idx < R().cards.length; i++) {
    api.courseQuizPick(i < wrong ? (right() + 1) % R().cards[R().idx].options.length : right());
    api.courseQuizNext();
  }
};
const title = () => text(lq().querySelector('.re-title'));
const note = () => text(lq().querySelector('.lq-end-note'));
const primary = () => lq().querySelectorAll('.re-actions .cta-learn');
const quiet = () => [...lq().querySelectorAll('.re-actions .btn-quiet')].map(b => [text(b), b.getAttribute('onclick')]);
const rowsOf = root => [...root.querySelectorAll('.ls-block .ls-row')].map(r => [text(r.querySelector('b')), r.classList.contains('is-done'), text(r.querySelector('.ls-text > span'))]);

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  ja = win.appData.japanese;
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  vi.setSystemTime(new Date(FIXED_NOW));
  api.setMode('japanese');
  api.showScreen('grammar');
}, 30000);

describe('a lecke állapota a kör végén és az olvasóban', () => {
  it('első nap: az olvasó lapja, gyenge kör, ellenőrzés, a tananyag folytatása, a következő lecke', async () => {
    const today = api.todayKey();

    // Az olvasó Ellenőrizd magad lapja: a blokk (semmi nincs meg), gomb a tananyag elejére, a körök két csoportban
    await api.openGrammar(4, 'rounds');
    const block = slot().querySelector('.ls-block');
    expect(block).not.toBeNull();
    expect(block.querySelector('h4.ls-title').textContent).toBe('A lecke állapota');
    expect(rowsOf(slot())).toEqual([
      ['Tananyag', false, 'Minden lap és minden gyors kérdés kell'],
      ['Ellenőrzés', false, 'Egy teljes ellenőrző kör, 60%-tól megvan'],
      ['Elsajátítva', false, 'Az ellenőrzés után egy későbbi napon egy legalább 80%-os kör']
    ]);
    const go = block.querySelector('.ls-go');
    expect(text(go)).toBe('A tananyag elolvasása');
    expect(go.getAttribute('onclick')).toBe('grammarGo(0)');
    expect([...slot().querySelectorAll('.cr-round-group')].map(h => h.textContent)).toEqual(['A lecke ellenőrzése', 'Kiegészítő gyakorlás · nem kötelező']);
    expect([...slot().querySelectorAll('.cr-round')].map(b => b.getAttribute('onclick'))).toEqual([
      "startCourseRound(4, 'check')", "startCourseRound(4, 'listen')", "startCourseRound(4, 'read')", 'practiceGrammarUnit(4)'
    ]);
    expect(slot().querySelector('.cr-round-group + .cr-round-list').querySelectorAll('.cr-round')).toHaveLength(1);
    // A Lecke-zárás tájékoztató sora (a Dekiru-leckéknél, ha a leckének vannak szavai); a lecke állapotához nem kell
    const rd = api.lessonReadiness(4);
    expect(rd.total).toBeGreaterThan(0);
    expect(rd.ready).toBe(false);
    const words = block.querySelector('.ls-words');
    expect(text(words)).toBe(`A lecke szavai: ${rd.learned} / ${rd.total} megtanult · Lecke-zárás: még nem zárható`);
    expect(words.getAttribute('onclick')).toBe('closeGrammar();openLessonTests(4)');
    // lezárt leckénél a zárás eredménye; az előkészítő leckénél nincs ilyen sor
    ja.globalStats.lessonTests = { 4: { best: 95, pct: 95, date: today } };
    await api.openGrammar(4, 'rounds');
    expect(text(slot().querySelector('.ls-words'))).toContain('Lecke-zárás: lezárva, 95%');
    delete ja.globalStats.lessonTests;
    await api.openGrammar('l0', 'rounds');
    expect(slot().querySelector('.ls-block')).not.toBeNull();
    expect(slot().querySelector('.ls-words')).toBeNull();
    expect(slot().querySelectorAll('.cr-round-group')).toHaveLength(1); // az előkészítő leckének csak ellenőrző köre van
    await api.openGrammar(4, 'rounds');

    // Gyenge kör (50%): még egy kör kell; a fő gomb a Hibáim újra
    expect(api.startCourseRound(4, 'check')).toBe(true);
    play(5);
    expect(title()).toBe('Még egy kör, és megvan');
    expect(primary()).toHaveLength(1);
    expect(text(primary()[0])).toBe('Hibáim újra · 5 kérdés');
    expect(quiet().map(q => q[0])).toEqual(['Új kör', 'Vissza a leckéhez']);
    expect(rowsOf(lq())[1]).toEqual(['Ellenőrzés', false, 'Legjobb köröd 50% · 60% kell']);
    expect(lq().querySelector('.ls-block h2.ls-title')).not.toBeNull();

    // Teljes kör: Ellenőrzés teljesítve; a tananyag még hiányzik, ez a következő lépés (a fő gomb)
    api.courseQuizAgain();
    play(0);
    expect(title()).toBe('Ellenőrzés teljesítve');
    expect(note()).toBe('Az elsajátításhoz a tananyag minden lapja is kell.');
    expect(primary()).toHaveLength(1);
    expect(text(primary()[0])).toBe('A tananyag elolvasása');
    expect(primary()[0].getAttribute('onclick')).toBe('courseQuizContent()');
    expect(quiet()).toEqual([['Új kör', 'courseQuizAgain()'], ['Vissza a leckéhez', 'courseQuizBack()']]);
    expect(rowsOf(lq())).toEqual([
      ['Tananyag', false, 'Minden lap és minden gyors kérdés kell'],
      ['Ellenőrzés', true, 'Megvan · legjobb köröd 100%'],
      ['Elsajátítva', false, 'Holnaptól jöhet egy legalább 80%-os ellenőrző kör']
    ]);
    // a kiegészítő körök a blokkban, eredmény nélkül
    expect([...lq().querySelectorAll('.ls-extra-btn')].map(b => [text(b), b.getAttribute('onclick')])).toEqual([
      ['Hallás utáni kör még nincs', "courseQuizGo('listen')"], ['Olvasás még nincs', "courseQuizGo('read')"]
    ]);
    expect(text(lq().querySelector('.ls-extra-label'))).toBe('Kiegészítő gyakorlás · nem kötelező');
    expect(ja.globalStats.courseRounds.l4.check).toEqual({ best: 100, last: 100, n: 2, t: today, passed: today });

    // A tananyag folytatása: az olvasó az első meg nem nyitott lapon; végiglapozva a tananyag teljesített
    api.courseQuizContent();
    expect(doc.body.dataset.screen).toBe('grammar');
    expect((await courseReady(api)).state).toBe('ready');
    expect(api.grammarStepIndex()).toBe(0);
    expect(finishReader(api)).toBe(true);
    expect(api.lessonStatus(4).content.done).toBe(true);

    // Az olvasó lapja: a tananyag és az ellenőrzés megvan, gomb nincs; az elsajátító kör holnaptól
    await api.openGrammar(4, 'rounds');
    expect(slot().querySelector('.ls-go')).toBeNull();
    expect(rowsOf(slot()).map(r => r[1])).toEqual([true, true, false]);
    expect(rowsOf(slot())[0][2]).toMatch(/^Végigolvastad · /);

    // Ugyanazon a napon egy újabb teljes kör nem elsajátító: a következő lépés a következő lecke
    expect(api.startCourseRound(4, 'check')).toBe(true);
    play(0);
    expect(title()).toBe('Ellenőrzés teljesítve');
    expect(note()).toBe('Holnaptól jöhet egy legalább 80%-os ellenőrző kör az elsajátításhoz.');
    expect(text(primary()[0])).toBe('Következő lecke: 5. lecke');
    expect(primary()[0].getAttribute('onclick')).toBe('courseQuizNextLesson()');
    expect(quiet().map(q => q[0])).toEqual(['Új kör', 'Vissza a leckéhez']);
    expect(ja.globalStats.courseRounds.l4.check.m).toBeUndefined();

    // A kiegészítő kör (hallás utáni): a saját címe, a megjegyzés szerint nem kötelező; az ellenőrzés nem változik
    api.courseQuizGo('listen');
    play(0);
    expect(title()).toBe('Megvan a hallás utáni kör');
    expect(note()).toBe('Ez kiegészítő gyakorlás, a lecke állapotához nem kötelező.');
    expect(lq().querySelector('.ls-extra-btn.is-done').textContent).toContain('100%');
    expect(api.lessonStatus(4).mastered).toBe(false);
    api.courseQuizBack();
    api.closeGrammar();
  });

  it('másnap: az elsajátító kör (80%), a Lecke elsajátítva, a hibák után a következő lecke', async () => {
    vi.setSystemTime(new Date(FIXED_NOW + DAY));
    const tomorrow = api.todayKey();
    await api.openGrammar(4, 'rounds');
    expect(rowsOf(slot())[2]).toEqual(['Elsajátítva', false, 'Ma jöhet egy legalább 80%-os ellenőrző kör']);

    // 80%-os kör: ez tette elsajátítottá; a hibák miatt a fő gomb a Hibáim újra, a következő lecke csendes gomb
    expect(api.startCourseRound(4, 'check')).toBe(true);
    play(2);
    expect(title()).toBe('Lecke elsajátítva');
    expect(note()).toBe('Amit elrontottál, most rögtön átveheted újra, vagy mehetsz tovább.');
    expect(text(primary()[0])).toBe('Hibáim újra · 2 kérdés');
    expect(quiet()).toEqual([
      ['Következő lecke: 5. lecke', 'courseQuizNextLesson()'], ['Új kör', 'courseQuizAgain()'], ['Vissza a leckéhez', 'courseQuizBack()']
    ]);
    const block = lq().querySelector('.ls-block');
    expect(block.classList.contains('is-mastered')).toBe(true);
    expect(rowsOf(lq()).map(r => r[1])).toEqual([true, true, true]);
    expect(ja.globalStats.courseRounds.l4.check.m).toBe(tomorrow);
    expect(api.lessonStatus(4)).toMatchObject({ mastered: true, masteryRound: tomorrow });

    // Hibáim újra: a következő lecke a fő gomb; a cím a javításé (nem újra „elsajátítva”)
    api.courseQuizRetry();
    play(0);
    expect(title()).toBe('Kijavítottad a hibáidat');
    expect(text(primary()[0])).toBe('Következő lecke: 5. lecke');

    // Egy újabb, már elsajátított leckén írt kör címe „Ellenőrzés teljesítve”, a megjegyzés a lecke elsajátítva
    api.courseQuizAgain();
    play(0);
    expect(title()).toBe('Ellenőrzés teljesítve');
    expect(note()).toBe('A lecke elsajátítva.');

    // Következő lecke: az olvasó az 5. leckével nyílik
    api.courseQuizNextLesson();
    expect(doc.body.dataset.screen).toBe('grammar');
    expect((await courseReady(api)).state).toBe('ready');
    expect(api.isGrammarOpen()).toBe(true);
    expect(doc.getElementById('grammar-title').textContent.length).toBeGreaterThan(0);
    expect(api.grammarReaderState().laps.length).toBeGreaterThan(0);
    api.closeGrammar();

    // A gyengébb kör után sem vész el (monoton)
    api.showScreen('grammar');
    await api.openGrammar(4, 'rounds');
    expect(api.startCourseRound(4, 'check')).toBe(true);
    play(10);
    expect(title()).toBe('Még egy kör, és megvan');
    expect(lq().querySelector('.ls-block').classList.contains('is-mastered')).toBe(true);
    api.courseQuizBack();
    api.closeGrammar();
  });
});
