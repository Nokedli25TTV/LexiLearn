// V13.173: a lecke tananyagának teljesítése az olvasóban. Csak a lapkövetés igazolja (lexi_course_seen_v1): minden
// tartalmi lap legalább egyszer (bármilyen sorrendben), és minden gyors kérdésre válasz; az Ellenőrizd magad lap nem
// számít. A teljesítés napja a japán statisztikába kerül (courseContent), a napi „Olvasd végig” feladat ekkor teljesül;
// a régi elolvasva dátum (grammarRead) megmarad, csak hiányzó helyre íródik. A Befejezés és a kör indítása már nem jelöl.
// A haladás az olvasó újranyitása után is megvan, a Tananyag folytatása az első meg nem nyitott lapra visz; a sérült vagy
// idegen bejegyzés nem számít. Az N3 témakörök nem változnak (a Befejezés elolvasottnak jelöl).
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { FIXED_NOW } from './harness/env.js';
import { courseReady, finishReader } from './harness/course.js';

const SEEN = 'lexi_course_seen_v1';
const seenRaw = () => JSON.parse(localStorage.getItem(SEEN) || '{}');

describe('a tananyag teljesítése az olvasóban', () => {
  let app;
  beforeAll(async () => { app = await bootApp(); }, 30000);
  beforeEach(() => {
    vi.setSystemTime(new Date(FIXED_NOW));
    const { api, win } = app;
    api.closeGrammar();
    api.setMode('japanese');
    api.showScreen('grammar');
    const gs = win.appData.japanese.globalStats;
    delete gs.courseRounds; delete gs.courseContent; delete gs.grammarRead;
    localStorage.removeItem(SEEN);
    win.document.getElementById('toast').textContent = '';
  });
  const R = () => app.api.grammarReaderState();
  const lap = () => R().laps[R().step];
  // egy lapra ugrik (a Tartalommal, mint a felhasználó), és ha gyors kérdés, kérésre válaszol
  const go = (i, answer = true) => {
    app.api.grammarGo(i);
    if (answer && lap().kind === 'quick' && lap().quick.pick === null) app.api.courseQuickPick(0);
  };

  it('végiglapozva: a tananyag az utolsó tartalmi lapnál teljesül, a napi feladat és a régi dátum', async () => {
    const { api, win } = app;
    const doc = win.document;
    const ja = win.appData.japanese;
    const today = api.todayKey();
    api.renderDailyQuests();
    expect(Array.isArray(ja.dailyQuests?.list)).toBe(true);
    ja.dailyQuests.list[0] = { id: 'q0', type: 'GrammarRead', target: 1, progress: 0, completed: false, label: 'Olvasd végig az 1. leckét', params: { lesson: 1 } };

    await api.openGrammar(1);
    expect((await courseReady(api)).state).toBe('ready');
    const required = R().laps.filter(l => l.kind !== 'rounds').map(l => l.id);
    expect(required.length).toBe(R().laps.length - 1);
    expect(new Set(required).size).toBe(required.length); // a lapkulcsok egyediek
    expect(required).toContain('quick:0');
    // a lapok sorban; az utolsó tartalmi lap előtt még nincs kész
    for (let i = 0; i < required.length - 1; i++) {
      go(i);
      expect(api.lessonStatus(1).content.done).toBe(false);
    }
    expect(api.lessonStatus(1).content).toMatchObject({ seen: required.length - 1, total: required.length });
    expect(ja.dailyQuests.list[0].completed).toBe(false);
    go(required.length - 1);
    expect(api.lessonStatus(1).content).toEqual({ done: true, date: today, seen: required.length, total: required.length });
    expect(ja.globalStats.courseContent).toEqual({ l1: today });
    expect(ja.globalStats.grammarRead).toEqual({ 1: today }); // hiányzott, ezért íródik
    expect(ja.dailyQuests.list[0].completed).toBe(true);
    expect(doc.getElementById('toast').textContent).toBe('Tananyag teljesítve: 1. lecke');
    expect(seenRaw().l1).toEqual({ h: api.courseMeta(1).h, n: required.length, s: required, d: today });
    // az Ellenőrizd magad lap nem kell, a Befejezés bezár
    api.grammarStep(1);
    expect(lap().kind).toBe('rounds');
    api.grammarStep(1);
    expect(api.isGrammarOpen()).toBe(false);

    // A régi elolvasva dátum megmarad (a 4. lecke a régi kódból „elolvasott”, de a tananyaga nem teljesített)
    ja.globalStats.grammarRead['4'] = '2026-01-05';
    expect(api.lessonStatus(4).content.done).toBe(false);
    await api.openGrammar(4);
    await courseReady(api);
    expect(finishReader(api)).toBe(true);
    expect(ja.globalStats.courseContent.l4).toBe(today);
    expect(ja.globalStats.grammarRead['4']).toBe('2026-01-05');
  });

  it('a Tartalomból ugrálva is számít, de a gyors kérdés csak válasz után; újranyitás, folytatás', async () => {
    const { api } = app;
    await api.openGrammar(2);
    await courseReady(api);
    const laps = R().laps;
    const quick = laps.map((l, i) => (l.kind === 'quick' ? i : -1)).filter(i => i >= 0);
    expect(quick.length).toBeGreaterThan(0);
    // fordított sorrendben minden lap, a gyors kérdésekre válasz nélkül
    for (let i = laps.length - 1; i >= 0; i--) go(i, false);
    let st = api.lessonStatus(2);
    expect(st.content.done).toBe(false);
    expect(st.content.seen).toBe(laps.length - 1 - quick.length);
    // az első meg nem nyitott lap: az első gyors kérdés
    expect(api.firstUnseenLap(2, laps.filter(l => l.kind !== 'rounds').map(l => l.id))).toBe(laps[quick[0]].id);

    // Újranyitás: a haladás megmaradt; a Tananyag folytatása az első gyors kérdésre visz
    api.closeGrammar();
    await api.openGrammar(2, 'unseen');
    expect(R().step).toBe(quick[0]);
    expect(lap().kind).toBe('quick');
    quick.forEach((i, n) => {
      go(i);
      expect(api.lessonStatus(2).content.done).toBe(n === quick.length - 1);
    });
    st = api.lessonStatus(2);
    expect(st.content.seen).toBe(st.content.total);
    // teljes leckénél az 'unseen' a mentett lapon nyit (nincs meg nem nyitott)
    api.grammarGo(3);
    api.closeGrammar();
    await api.openGrammar(2, 'unseen');
    expect(R().step).toBe(3);
  });

  it('a kör indítása és a Befejezés nem teljesít; pótlás a felhő után; sérült és idegen bejegyzés; N3', async () => {
    const { api, win } = app;
    const doc = win.document;
    const ja = win.appData.japanese;
    win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };

    // Néhány lap után az Ellenőrizd magad lapról kör: nem teljesít, nem jelöl olvasottnak
    await api.openGrammar(3);
    await courseReady(api);
    go(1); go(2);
    await api.openGrammar(3, 'rounds');
    expect(api.startCourseRound(3, 'check')).toBe(true);
    expect(api.lessonStatus(3).content).toMatchObject({ done: false, seen: 3 }); // a megnyitott lap (0) is számít
    expect(ja.globalStats.grammarRead).toBeUndefined();
    expect(ja.globalStats.courseContent).toBeUndefined();
    api.quitCourseQuiz();
    // Befejezés a Tartalomból az utolsó lapra ugorva: nem teljesít
    await api.openGrammar(3, 'rounds');
    api.grammarStep(1);
    expect(api.isGrammarOpen()).toBe(false);
    expect(api.lessonStatus(3).content.done).toBe(false);

    // Pótlás: az eszközön teljes a lapkövetés, de a felhőből jött statisztikában nincs courseContent
    await api.openGrammar(1);
    await courseReady(api);
    expect(finishReader(api)).toBe(true);
    const day = seenRaw().l1.d;
    vi.setSystemTime(new Date('2026-10-03T10:00:00'));
    delete ja.globalStats.courseContent;
    ja.dailyQuests.list[0] = { id: 'q0', type: 'GrammarRead', target: 1, progress: 0, completed: false, label: 'Olvasd végig az 1. leckét', params: { lesson: 1 } };
    doc.getElementById('toast').textContent = '';
    await api.openGrammar(1);
    expect(ja.globalStats.courseContent).toEqual({ l1: day }); // az eredeti nap, nem a mai
    expect(ja.dailyQuests.list[0].completed).toBe(false); // nem új teljesítés: se feladat, se visszajelzés
    expect(doc.getElementById('toast').textContent).toBe('');
    api.closeGrammar();

    // Sérült tár: nem dől el, az első lap után tiszta bejegyzés lesz belőle
    localStorage.setItem(SEEN, '{sérült');
    await api.openGrammar(5);
    await courseReady(api);
    expect(seenRaw()).toEqual({ l5: { h: api.courseMeta(5).h, n: R().laps.length - 1, s: [R().laps[R().step].id] } });
    api.closeGrammar();

    // Más kivonat (közben frissült lecke): a régi teljesítés nem számít, újrakezdődik
    const all = Array.from({ length: 30 }, (_, i) => `rule:${i}`);
    localStorage.setItem(SEEN, JSON.stringify({ l6: { h: 'regi-kivonat', n: 30, s: all, d: '2026-09-01' } }));
    expect(api.lessonStatus(6).content.done).toBe(false);
    await api.openGrammar(6, 0); // az 1. szerkezet szabálya
    await courseReady(api);
    expect(seenRaw().l6).toEqual({ h: api.courseMeta(6).h, n: R().laps.length - 1, s: ['rule:0'] });
    api.closeGrammar();

    // N3 témakör: a Befejezés elolvasottnak jelöl, lapkövetés nincs
    const n3 = api.grammarN3Topics()[0];
    await api.openGrammar(n3);
    for (let i = 0; i < 100 && api.isGrammarOpen(); i++) api.grammarStep(1);
    expect(api.grammarReadOn(n3)).toBe(api.todayKey());
    expect(Object.keys(seenRaw()).some(k => k.startsWith('n3'))).toBe(false);
  });
});
