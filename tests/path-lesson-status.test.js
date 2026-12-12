// V13.173: a lecke állapota a tanulási úton.
// - Az ellenőrző lépés (a lecke magyarázata) sorában: „Tananyag megvan”, ha a tananyag teljesített, de a lépés még nincs
//   kész; „Elsajátítva”, ha a lecke elsajátított. A régi elolvasva dátum (grammarRead) nem számít tananyagnak.
// - Ha a tananyag megvan, de az ellenőrzés még nem, a lépés az olvasó Ellenőrizd magad lapján nyílik; különben ott,
//   ahol a lecke olvasását abbahagytad.
// - A lépés kész-szabálya nem változik (az ellenőrző kör 60%-tól), a haladás számai sem.
// - Az útról indított kör végén az út Következő lépése az egyetlen továbbvivő gomb: a blokkban nincs kiegészítő kör és
//   Lecke-zárás sor, és nincs a lecke saját következő lépése.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { courseReady } from './harness/course.js';
import { FIXED_NOW } from './harness/env.js';

const DAY = 24 * 60 * 60 * 1000;
let api, win, doc, ja;
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const body = () => doc.getElementById('path-body');
const row = id => body().querySelector(`.path-step-btn[onclick="startPathStep('${id}')"]`)?.closest('.path-step');
const meta = id => text(row(id)?.querySelector('.path-step-meta'));
const sub = () => text(doc.getElementById('path-sub'));
const lq = () => doc.getElementById('lq-body');
const R = () => api.courseQuizState();
const play = (wrong = 0) => {
  for (let i = 0; R() && R().idx < R().cards.length; i++) {
    const c = R().cards[R().idx];
    const ok = c.options.indexOf(c.q.a);
    api.courseQuizPick(i < wrong ? (ok + 1) % c.options.length : ok);
    api.courseQuizNext();
  }
};
const lapKind = () => api.grammarReaderState().laps[api.grammarStepIndex()].kind;

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  ja = win.appData.japanese;
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  vi.setSystemTime(new Date(FIXED_NOW));
  api.setMode('japanese');
  ja.globalStats.path = { level: 'kana', steps: {} };
  api.showScreen('path');
}, 30000);

describe('a lecke állapota a tanulási úton', () => {
  it('a lépés sora, a megnyitás helye, az útról indított kör vége, másnap az elsajátítás', async () => {
    const today = api.todayKey();
    expect(sub()).toBe('0 / 279 lépés kész');
    expect(meta('l1-lesson')).toBe('Lecke · Következő lépés · 60% kell');

    // A régi elolvasva dátum nem tananyag: a sor és a haladás nem változik
    ja.globalStats.grammarRead = { 1: '2026-01-05' };
    api.renderPathScreen();
    expect(meta('l1-lesson')).toBe('Lecke · Következő lépés · 60% kell');

    // Tananyag nélkül a lépés nem az Ellenőrizd magad lapon nyílik
    expect(await api.startPathStep('l1-lesson')).not.toBe(false);
    expect((await courseReady(api)).state).toBe('ready');
    expect(lapKind()).not.toBe('rounds');
    api.closeGrammar();

    // A tananyag teljesítve (a szinkronizált nap): a sorban „Tananyag megvan”, a haladás ugyanaz
    ja.globalStats.courseContent = { l1: today };
    api.renderPathScreen();
    expect(meta('l1-lesson')).toBe('Lecke · Következő lépés · Tananyag megvan · 60% kell');
    expect(sub()).toBe('0 / 279 lépés kész');
    expect(row('l1-lesson').className).toBe('path-step is-next');

    // A lépés az olvasó Ellenőrizd magad lapján nyílik; az ellenőrző kör a lépésé
    await api.startPathStep('l1-lesson');
    expect((await courseReady(api)).state).toBe('ready');
    expect(lapKind()).toBe('rounds');
    expect(api.pathSession()).toMatchObject({ stepId: 'l1-lesson', module: 'lesson' });
    expect(api.startCourseRound(api.courseKey('l1'), 'check')).toBe(true);
    play(0);
    expect(text(lq().querySelector('.re-title'))).toBe('Ellenőrzés teljesítve');
    // az út Következő lépése az egyetlen továbbvivő; a fő gomb a Vissza az útra
    expect(lq().querySelector('.path-end-go').getAttribute('onclick')).toMatch(/^startPathStep\('/);
    const cta = lq().querySelectorAll('.re-actions .cta-learn');
    expect(cta).toHaveLength(1);
    expect([text(cta[0]), cta[0].getAttribute('onclick')]).toEqual(['Vissza az útra', 'courseQuizBack()']);
    const clicks = [...lq().querySelectorAll('button')].map(b => b.getAttribute('onclick'));
    expect(clicks.filter(c => /courseQuizContent|courseQuizNextLesson|courseQuizGo|openLessonTests/.test(c))).toEqual([]);
    expect([...lq().querySelectorAll('.re-actions .btn-quiet')].map(text)).toEqual(['Új kör']);
    // a blokk ott van, a kiegészítő körök és a Lecke-zárás sora nélkül
    const block = lq().querySelector('.ls-block');
    expect([...block.querySelectorAll('.ls-row')].map(r => r.classList.contains('is-done'))).toEqual([true, true, false]);
    expect(block.querySelector('.ls-extra')).toBeNull();
    expect(block.querySelector('.ls-words')).toBeNull();
    api.courseQuizBack();
    expect(doc.body.dataset.screen).toBe('path');
    expect(sub()).toBe('1 / 279 lépés kész');
    expect(meta('l1-lesson')).toBe('Lecke · Kész · legjobb köröd 100%');
    expect(row('l1-lesson').className).toBe('path-step is-done');

    // Kész lépés: a lépés nem az Ellenőrizd magad lapon nyílik, hanem a megszokott helyen (az utolsó lapról az elején)
    await api.startPathStep('l1-lesson');
    expect((await courseReady(api)).state).toBe('ready');
    expect(lapKind()).not.toBe('rounds');
    api.closeGrammar();

    // Másnap egy 80%-os ellenőrző kör az útról: a lecke elsajátítva, a lépés és a haladás nem változik
    vi.setSystemTime(new Date(FIXED_NOW + DAY));
    api.renderPathScreen();
    await api.startPathStep('l1-lesson');
    expect((await courseReady(api)).state).toBe('ready');
    expect(api.startCourseRound(api.courseKey('l1'), 'check')).toBe(true);
    play(2);
    expect(text(lq().querySelector('.re-title'))).toBe('Lecke elsajátítva');
    expect(lq().querySelector('.ls-block').classList.contains('is-mastered')).toBe(true);
    api.courseQuizBack();
    expect(sub()).toBe('1 / 279 lépés kész');
    expect(meta('l1-lesson')).toBe('Lecke · Kész · legjobb köröd 100% · Elsajátítva');
    expect(api.lessonStatus('l1')).toMatchObject({ mastered: true, masteryRound: api.todayKey() });

    // Az ellenőrzés megvan, a tananyag nincs (a 2. lecke az olvasóból): a sorban csak a kész lépés, nincs „Tananyag megvan”
    ja.globalStats.courseRounds.l2 = { check: { best: 90, last: 90, n: 1, t: today, passed: today } };
    api.renderPathScreen();
    expect(meta('l2-lesson')).toBe('Lecke · Kész · legjobb köröd 90%');
    expect(sub()).toBe('2 / 279 lépés kész');
  });
});
