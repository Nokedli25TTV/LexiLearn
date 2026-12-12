// V13.173: a lecke állapota (lesson-status.js) a mentett adatokból: Tananyag teljesítve (csak a lapkövetés igazolja: a
// courseContent napja vagy az eszközön a teljes lapkövetés; a régi grammarRead nem), Ellenőrzés teljesítve (check.passed),
// Lecke elsajátítva (tananyag + ellenőrzés + egy legalább 80%-os ellenőrző kör az első sikeresnél későbbi napon). A hibás,
// sérült vagy idegen adat hiányzónak számít; a lapkövetés más leckét, más kivonatot vagy hibás lapkulcsot nem fogad el.
// A következő lépés szabálya, és az ellenőrző kör mentésében az elsajátító kör napja (m).
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { FIXED_NOW } from './harness/env.js';

const SEEN = 'lexi_course_seen_v1';
const seenRaw = () => JSON.parse(localStorage.getItem(SEEN) || '{}');
const putSeen = o => localStorage.setItem(SEEN, typeof o === 'string' ? o : JSON.stringify(o));

describe('a lecke állapota', () => {
  let app;
  beforeAll(async () => { app = await bootApp(); }, 30000);
  // minden teszt tiszta lapról: a japán mód, a mai nap, üres lapkövetés és lecke-eredmények
  beforeEach(() => {
    vi.setSystemTime(new Date(FIXED_NOW));
    app.api.setMode('japanese');
    const gs = app.win.appData.japanese.globalStats;
    delete gs.courseRounds; delete gs.courseContent; delete gs.grammarRead;
    localStorage.removeItem(SEEN);
  });

  it('állapot a mentett adatokból: tananyag, ellenőrzés, elsajátítás, sérült adat, következő lépés', () => {
    const { api, win } = app;
    const gs = win.appData.japanese.globalStats;
    const today = api.todayKey(); // 2026-09-29
    const h4 = api.courseMeta(4).h;

    // Üres: semmi nincs meg; a következő lépés a tananyag
    let st = api.lessonStatus(4);
    expect(st.id).toBe('l4');
    expect(st.key).toBe(4);
    expect(st.content).toEqual({ done: false, date: null, seen: null, total: null });
    expect(st.check.done).toBe(false);
    expect(st.mastered).toBe(false);
    expect(st.masteredOn).toBeNull();
    expect(st.masterToday).toBe(false);
    expect(api.lessonNextStep(st)).toEqual({ kind: 'content', label: 'A tananyag elolvasása' });
    expect(api.lessonStatus('l4').id).toBe('l4');
    expect(api.lessonStatus('k1').key).toBe('k1');
    expect(api.lessonStatus('l99')).toBeNull();
    expect(api.lessonStatus('__proto__')).toBeNull();
    expect(api.lessonStatus(null)).toBeNull();

    // A régi elolvasva dátum megmarad, de nem tananyag-teljesítés
    gs.grammarRead = { 4: '2026-09-01' };
    expect(api.lessonStatus(4).content.done).toBe(false);
    expect(api.grammarReadOn(4)).toBe('2026-09-01');

    // A teljesítés napja a statisztikában (csak érvényes dátum)
    for (const bad of [42, '2026-9-1', ['2026-09-01'], { d: '2026-09-01' }, '', null]) {
      gs.courseContent = { l4: bad };
      expect(api.lessonStatus(4).content.done).toBe(false);
    }
    gs.courseContent = 'nem objektum';
    expect(api.lessonStatus(4).content.done).toBe(false);
    gs.courseContent = { l4: '2026-09-20' };
    expect(api.lessonStatus(4).content).toMatchObject({ done: true, date: '2026-09-20' });
    expect(api.courseContentDay(4)).toBe('2026-09-20');
    expect(api.lessonNextStep(api.lessonStatus(4))).toEqual({ kind: 'check', label: 'Ellenőrző kör' });

    // Ellenőrzés: a passed napja; a hibás bejegyzés hiányzik
    gs.courseRounds = { l4: { check: { best: 'sok', last: 70, n: 1, t: 'tegnap', passed: 12 } } };
    expect(api.lessonStatus(4).check).toMatchObject({ done: false, best: null, last: 70 });
    gs.courseRounds = { l4: { check: { best: 70, last: 70, n: 1, t: today, passed: today } } };
    st = api.lessonStatus(4);
    expect(st.check).toEqual({ done: true, date: today, best: 70, last: 70, n: 1 });
    expect(st.masteryRound).toBeNull();
    expect(st.masterToday).toBe(false); // ugyanaznap: az elsajátító kör holnaptól
    expect(api.lessonNextStep(st)).toEqual({ kind: 'next', key: 5, label: 'Következő lecke: 5. lecke' });

    // Későbbi nap: ma jöhet az elsajátító kör
    gs.courseRounds = { l4: { check: { best: 70, last: 70, n: 1, t: '2026-09-20', passed: '2026-09-20' } } };
    st = api.lessonStatus(4);
    expect(st.masterToday).toBe(true);
    expect(api.lessonNextStep(st)).toEqual({ kind: 'master', label: 'Ellenőrző kör az elsajátításhoz' });

    // Az elsajátító kör: a mentett m (ha későbbi, mint a passed); a hibás vagy korábbi m nem számít
    gs.courseRounds = { l4: { check: { best: 90, last: 60, n: 3, t: '2026-09-25', passed: '2026-09-20', m: '2026-09-22' } } };
    st = api.lessonStatus(4);
    expect(st.masteryRound).toBe('2026-09-22');
    expect(st.mastered).toBe(true);
    expect(st.masteredOn).toBe('2026-09-22'); // a tananyag (09-20) és az elsajátító kör (09-22) közül a későbbi
    expect(api.lessonNextStep(st)).toEqual({ kind: 'next', key: 5, label: 'Következő lecke: 5. lecke' });
    gs.courseRounds.l4.check.m = '2026-09-20'; // nem későbbi nap
    expect(api.lessonStatus(4).mastered).toBe(false);
    gs.courseRounds.l4.check.m = 'holnap';
    expect(api.lessonStatus(4).mastered).toBe(false);

    // A régi bejegyzés: a legutóbbi kör igazolja, ha legalább 80% és későbbi napon volt
    gs.courseRounds = { l4: { check: { best: 85, last: 85, n: 2, t: '2026-09-24', passed: '2026-09-20' } } };
    expect(api.lessonStatus(4).masteryRound).toBe('2026-09-24');
    gs.courseRounds = { l4: { check: { best: 85, last: 85, n: 2, t: '2026-09-20', passed: '2026-09-20' } } };
    expect(api.lessonStatus(4).masteryRound).toBeNull(); // ugyanaznap
    gs.courseRounds = { l4: { check: { best: 85, last: 79, n: 2, t: '2026-09-24', passed: '2026-09-20' } } };
    expect(api.lessonStatus(4).masteryRound).toBeNull(); // a legutóbbi 80% alatt (a legjobb nem számít)

    // Az elsajátításhoz a tananyag is kell (az ellenőrzés és az elsajátító kör megvan)
    gs.courseRounds = { l4: { check: { best: 90, last: 90, n: 2, t: '2026-09-25', passed: '2026-09-20', m: '2026-09-25' } } };
    delete gs.courseContent.l4;
    st = api.lessonStatus(4);
    expect(st.check.done).toBe(true);
    expect(st.masteryRound).toBe('2026-09-25');
    expect(st.mastered).toBe(false);
    expect(api.lessonNextStep(st).kind).toBe('content');

    // A kiegészítő körök eredménye (nem feltétel)
    gs.courseRounds.l4.listen = { best: 70, last: 70, n: 1, t: today, passed: today };
    gs.courseRounds.l4.read = { best: 40, last: 40, n: 1, t: today, passed: null };
    expect(api.lessonStatus(4).extra).toEqual({ listen: { best: 70, done: true }, read: { best: 40, done: false } });

    // Lapkövetés az eszközön: részleges haladás, teljesítés, ellenőrzés
    putSeen({ l4: { h: h4, n: 31, s: ['overview', 'dialogue', 'rule:0'] } });
    expect(api.lessonStatus(4).content).toEqual({ done: false, date: null, seen: 3, total: 31 });
    expect(api.lessonNextStep(api.lessonStatus(4)).label).toBe('Tananyag folytatása · 3 / 31 lap');
    // a lecke valódi lapjai (az index laps mezője; V13.173 javítás: más kulcs nem érvényes, ld. lesson-seen-validation)
    const full = api.courseMeta(4).laps;
    expect(full).toHaveLength(31);
    putSeen({ l4: { h: h4, n: 31, s: full, d: '2026-09-21' } });
    expect(api.lessonStatus(4).content).toEqual({ done: true, date: '2026-09-21', seen: 31, total: 31 });
    expect(api.lessonStatus(4).mastered).toBe(true);
    // a teljes nap csak teljes lapkövetéssel érvényes
    putSeen({ l4: { h: h4, n: 31, s: full.slice(0, 30), d: '2026-09-21' } });
    expect(api.lessonStatus(4).content.done).toBe(false);
    // más kivonat (közben frissült lecke), hibás forma: nem fogadja el
    const bads = [
      { l4: { h: 'regi', n: 31, s: full, d: '2026-09-21' } },
      { l4: { h: h4, n: 31, s: 'overview', d: '2026-09-21' } },
      { l4: { h: h4, n: 0, s: [] } },
      { l4: { h: h4, n: 999, s: [] } },
      { l4: { h: h4, n: 2, s: ['overview', 'dialogue', 'words'] } },
      { l4: { h: h4, n: 31, s: ['<img>', 'overview'] } },
      { l4: { h: h4, n: 31, s: [7] } },
      { l4: ['overview'] },
      { 4: { h: h4, n: 31, s: full, d: '2026-09-21' } },
      { l99: { h: h4, n: 31, s: full, d: '2026-09-21' } },
      []
    ];
    bads.forEach(o => {
      putSeen(o);
      expect(api.lessonStatus(4).content.done).toBe(false);
      expect(api.courseSeenEntry('l4')).toBeNull();
    });
    putSeen('{nem json');
    expect(api.lessonStatus(4).content.done).toBe(false);
    expect(api.readCourseSeen()).toEqual({});

    // Lista: sok lecke egyszerre
    const many = api.lessonStatuses(['l0', 1, 4, 'k8']);
    expect(many.map(s => s.id)).toEqual(['l0', 'l1', 'l4', 'k8']);

    // A következő lecke a könyv sorrendjében; az utolsó után nincs
    expect(api.nextLessonKey('l0')).toBe(1);
    expect(api.nextLessonKey(48)).toBe('k1');
    expect(api.nextLessonKey('k8')).toBeNull();
    gs.courseContent = { k8: today };
    gs.courseRounds = { k8: { check: { best: 90, last: 90, n: 2, t: '2026-09-25', passed: '2026-09-20', m: '2026-09-25' } } };
    expect(api.lessonNextStep(api.lessonStatus('k8'))).toEqual({ kind: 'done', label: '' });
  });

  it('lapkövetés: érvényes hívás, teljesítés egyszer, a többi lecke hibás bejegyzésének takarítása', () => {
    const { api } = app;
    // V13.173 javítás: a lecke valódi lapjai (az index laps mezője); kitalált lapsor nem fogadható el
    const req = api.courseMeta(4).laps;
    const n = req.length;

    // Érvénytelen hívás: nem ír semmit
    expect(api.noteLapSeen(4, 'rule:99', req)).toBeNull(); // nem a lecke tartalmi lapja
    expect(api.noteLapSeen(4, 'rounds', req)).toBeNull();
    expect(api.noteLapSeen('l99', 'overview', req)).toBeNull();
    expect(api.noteLapSeen(4, 'overview', [])).toBeNull();
    expect(api.noteLapSeen(4, 'overview', ['overview', 'dialogue', 'rule:0', 'examples:0', 'quick:0', 'glance'])).toBeNull(); // nem a lecke lapjai
    expect(api.noteLapSeen(4, '<b>', ['<b>'])).toBeNull();
    expect(localStorage.getItem(SEEN)).toBeNull();

    // Részleges haladás, majd teljesítés (now egyszer)
    expect(api.noteLapSeen(4, 'overview', req)).toEqual({ seen: 1, total: n, done: false, date: null, now: false });
    expect(api.noteLapSeen(4, 'overview', req).seen).toBe(1); // ugyanaz a lap kétszer egynek számít
    req.slice(1, -1).forEach(id => api.noteLapSeen(4, id, req));
    expect(api.firstUnseenLap(4, req)).toBe('glance');
    const done = api.noteLapSeen(4, 'glance', req);
    expect(done).toEqual({ seen: n, total: n, done: true, date: api.todayKey(), now: true });
    expect(api.noteLapSeen(4, 'overview', req)).toMatchObject({ done: true, now: false });
    expect(api.firstUnseenLap(4, req)).toBeNull();
    expect(seenRaw().l4).toEqual({ h: api.courseMeta(4).h, n, s: req, d: api.todayKey() });

    // A tár takarítása: a többi lecke hibás bejegyzése az írásnál kimarad, az érvényes megmarad
    const n6 = api.courseMeta(6).laps.length;
    const raw = seenRaw();
    raw.l5 = { h: 'regi', n: api.courseMeta(5).laps.length, s: ['overview'] };
    raw.l6 = { h: api.courseMeta(6).h, n: n6, s: ['overview'] };
    raw.l7 = { h: api.courseMeta(7).h, n: api.courseMeta(7).laps.length, s: ['madeup'] }; // nem létező lapkulcs
    raw.zzz = { h: null, n: 1, s: ['overview'] };
    putSeen(raw);
    api.noteLapSeen(1, 'overview', api.courseMeta(1).laps);
    expect(Object.keys(seenRaw()).sort()).toEqual(['l1', 'l4', 'l6']);
    expect(seenRaw().l6).toEqual({ h: api.courseMeta(6).h, n: n6, s: ['overview'] });
  });

  it('az ellenőrző kör mentése: az elsajátító kör napja csak későbbi napon, legalább 80%-kal, teljes körből', async () => {
    const { api, win } = app;
    win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
    const gs = win.appData.japanese.globalStats;
    const lesson = await api.loadCourseLesson(4);
    const R = () => api.courseQuizState();
    const right = () => R().cards[R().idx].options.indexOf(R().cards[R().idx].q.a);
    // egy teljes kör: az első `wrong` kérdés rossz, a többi jó
    const round = wrong => {
      expect(api.runCourseRound(lesson, 'check', 'grammar')).toBe(true);
      for (let i = 0; i < 10; i++) { api.courseQuizPick(i < wrong ? (right() + 1) % 4 : right()); api.courseQuizNext(); }
    };
    const check = () => gs.courseRounds.l4.check;

    // 1. nap: 100% → az ellenőrzés megvan, de az elsajátító kör nem (ugyanaznap)
    round(0);
    expect(check()).toEqual({ best: 100, last: 100, n: 1, t: '2026-09-29', passed: '2026-09-29' });
    round(0);
    expect(check().m).toBeUndefined();

    // 2. nap: 70% → nincs; Hibáim újra 100% → nem kör, nem számít
    vi.setSystemTime(new Date('2026-09-30T10:00:00'));
    round(3);
    expect(check()).toMatchObject({ last: 70, n: 3, t: '2026-09-30', passed: '2026-09-29' });
    expect(check().m).toBeUndefined();
    api.courseQuizRetry();
    for (let i = 0; i < 3; i++) { api.courseQuizPick(right()); api.courseQuizNext(); }
    expect(check().n).toBe(3);
    expect(check().m).toBeUndefined();

    // 80% → az elsajátító kör napja
    round(2);
    expect(check()).toMatchObject({ last: 80, n: 4, passed: '2026-09-29', m: '2026-09-30' });

    // Később egy gyengébb kör nem veszi el
    vi.setSystemTime(new Date('2026-10-02T10:00:00'));
    round(9);
    expect(check()).toMatchObject({ best: 100, last: 10, n: 5, m: '2026-09-30', passed: '2026-09-29' });

    // A régi bejegyzés (m nélkül, de a legutóbbi körből igazolható) megőrzi a napot a következő körnél
    gs.courseRounds = { ...gs.courseRounds, l4: { check: { best: 90, last: 90, n: 2, t: '2026-09-25', passed: '2026-09-20' } } };
    round(9);
    expect(check()).toMatchObject({ last: 10, n: 3, m: '2026-09-25' });

    // A hallás utáni körnél nincs m
    expect(api.runCourseRound(lesson, 'listen', 'grammar')).toBe(true);
    for (let i = 0; i < R().cards.length; i++) { api.courseQuizPick(right()); api.courseQuizNext(); }
    expect('m' in gs.courseRounds.l4.listen).toBe(false);
  });
});
