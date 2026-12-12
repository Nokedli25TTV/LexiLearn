// V13.172: a tanulási útról indított kör folytatása (core/round-runs.js + path/session.js).
// - A mentés a lépést és a beszámítást is őrzi (path: { stepId, used }). Kilépéskor: „Mentve. A kört a Tanulási úton
//   folytathatod.”; a sáv a Tanulási út képernyőjén (Tanulási út · <lépés címe>) és a modul képernyőjén is látszik.
// - Folytatáskor a lépés munkamenete visszaáll (új munkamenet és új kör nem indul), a kör végén a lépés egyszer kap
//   eredményt, a Vissza az útra visz. A modul körei közé is egyszer kerül.
// - A Hibásak újra (beszámított munkamenet) folytatva sem számít a lépéshez; a kész lépés nem lesz újra kész nélküli,
//   a legjobb eredménye nem csökken.
// - Ha a lépés már nincs meg, vagy más modulé, a kör sima modulkörként folytatható (a lépéshez nem nyúl).
// - Új kör indítása ugyanabban a modulban (az útról is) lezárja a félbehagyottat.
// - A Mondat-Mester (betöltendő adat) és a lecke köre (az olvasás lépés) is folytatható az útról.
import { beforeAll, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

let api, win, doc, ja;
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const toast = () => text(doc.getElementById('toast'));
const screen = () => doc.body.dataset.screen;
const stored = key => JSON.parse(win.localStorage.getItem(`lexi_round_${key}`) || 'null');
const store = (key, run) => win.localStorage.setItem(`lexi_round_${key}`, JSON.stringify(run));
const pathBar = () => doc.querySelector('#path-body .rr-resume');
const steps = () => ja.globalStats.path.steps;
const copy = v => JSON.parse(JSON.stringify(v ?? null));

const C = () => api.conjQuizState();
const conjRounds = () => ja.globalStats.conjugation?.rounds || [];
const conjRight = () => api.conjPick(C().cur.options.indexOf(api.conjugateFor(C().cur.q)));
const conjEnd = () => doc.querySelector('#cq-body .gq-end');

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  ja = win.appData.japanese;
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  api.setMode('japanese');
  ja.globalStats.path = { level: 'kana', steps: {} };
  api.showScreen('path');
}, 30000);

describe('Ragozás lépés (l5-masu)', () => {
  const TITLE = 'A ます-alak négy formája';

  it('Kilépés: mentés a lépéssel, a sáv a Tanulási úton és a Ragozás oldalán', async () => {
    expect(await api.startPathStep('l5-masu')).toBe(true);
    expect(screen()).toBe('conjquiz');
    expect(api.pathSession()).toMatchObject({ stepId: 'l5-masu', module: 'conj', used: false });
    conjRight(); api.conjNext();
    api.conjDontKnow(); // megválaszolva, a Tovább még nincs megnyomva
    const r0 = conjRounds().length;
    api.quitConjQuiz();
    expect(screen()).toBe('path');
    expect(toast()).toBe('Mentve. A kört a Tanulási úton folytathatod.');
    expect(api.pathSession()).toBeNull();
    expect(stored('conj')).toMatchObject({ path: { stepId: 'l5-masu', used: false }, entry: { total: 2, correct: 1 }, resume: { idx: 2 } });
    expect(steps()['l5-masu']).toBeUndefined();
    expect(conjRounds()).toHaveLength(r0);
    const total = stored('conj').where.total;
    expect(text(pathBar())).toContain(`Félbehagyott kör Tanulási út · ${TITLE} · 2 / ${total} kérdés`);
    expect(pathBar().querySelector('.ex-resume-go').getAttribute('onclick')).toBe("resumeRound('conj')");
    api.showScreen('conj');
    expect(text(doc.querySelector('#cj-body .rr-resume'))).toContain(`Tanulási út · ${TITLE}`);
    api.showScreen('path');
  });

  it('Folytatom: a lépés munkamenete visszaáll, a kör végén a lépés és a modul egyszer kap eredményt', () => {
    const r0 = conjRounds().length;
    const ids = stored('conj').resume.ids;
    expect(api.resumeRound('conj')).toBe(true);
    expect(screen()).toBe('conjquiz');
    expect(api.pathSession()).toMatchObject({ stepId: 'l5-masu', module: 'conj', used: false });
    expect(C().items.map(q => q.id)).toEqual(ids);
    expect(C().idx).toBe(2);
    while (!conjEnd()) { conjRight(); api.conjNext(); }
    const total = C().items.length;
    expect(text(doc.querySelector('#cq-body .path-end-title'))).toBe(TITLE);
    expect(steps()['l5-masu']).toMatchObject({ done: true });
    expect(steps()['l5-masu'].best).toBeCloseTo((total - 1) / total, 5);
    expect(conjRounds()).toHaveLength(r0 + 1);
    expect(conjRounds().at(-1)).toMatchObject({ total, correct: total - 1 });
    expect(conjRounds().at(-1).partial).toBeUndefined();
    expect(stored('conj')).toBeNull();
    expect(api.pathSession().used).toBe(true);
  });

  it('Hibásak újra a lépés munkamenetében: félbehagyva, folytatva sem számít a lépéshez', () => {
    const before = copy(steps()['l5-masu']);
    api.conjRetryWrong();
    expect(api.pathSession()).toMatchObject({ stepId: 'l5-masu', used: true });
    api.conjDontKnow();
    api.quitConjQuiz();
    expect(stored('conj').path).toEqual({ stepId: 'l5-masu', used: true });
    expect(api.resumeRound('conj')).toBe(true);
    expect(api.pathSession()).toMatchObject({ stepId: 'l5-masu', used: true });
    while (!conjEnd()) { api.conjDontKnow(); api.conjNext(); }
    expect(steps()['l5-masu']).toEqual(before);
    api.conjQuizDone();
    expect(screen()).toBe('path');
  });

  it('a kész lépés gyenge, folytatott körrel sem lesz újra kész nélküli, a legjobb eredmény marad', async () => {
    const before = copy(steps()['l5-masu']);
    const r0 = conjRounds().length;
    expect(await api.startPathStep('l5-masu')).toBe(true);
    api.conjDontKnow(); api.conjNext();
    api.conjDontKnow();
    api.quitConjQuiz();
    expect(api.resumeRound('conj')).toBe(true);
    while (!conjEnd()) { api.conjDontKnow(); api.conjNext(); }
    expect(steps()['l5-masu'].done).toBe(true);
    expect(steps()['l5-masu'].best).toBe(before.best);
    expect(conjRounds()).toHaveLength(r0 + 1);
    expect(text(doc.querySelector('#cq-body .path-end-sub'))).toMatch(/^Most 0%\./);
    const back = [...doc.querySelectorAll('#cq-body button')].find(b => b.getAttribute('onclick') === 'conjQuizDone()');
    expect(text(back)).toBe('Vissza');
    api.conjQuizDone();
    expect(screen()).toBe('path');
  });

  it('új kör a lépésről lezárja a félbehagyottat (egyszer, félbehagyva)', async () => {
    expect(await api.startPathStep('l5-masu')).toBe(true);
    api.conjDontKnow();
    api.quitConjQuiz();
    const r0 = conjRounds().length;
    expect(await api.startPathStep('l5-masu')).toBe(true);
    expect(stored('conj')).toBeNull();
    expect(conjRounds()).toHaveLength(r0 + 1);
    expect(conjRounds().at(-1)).toMatchObject({ total: 1, partial: true });
    api.quitConjQuiz(); // válasz nélkül
    expect(stored('conj')).toBeNull();
  });

  it('ha a lépés már nincs meg, vagy más modulé, a kör sima modulkörként folytatható', async () => {
    for (const stepId of ['nincs-ilyen-lepes', 'first-sentences', '<b>x</b>']) {
      expect(await api.startPathStep('l5-masu')).toBe(true);
      api.conjDontKnow();
      api.quitConjQuiz();
      const run = stored('conj');
      store('conj', { ...run, path: { stepId, used: false } });
      api.showScreen('path');
      expect(pathBar()).toBeNull();
      api.showScreen('conj');
      const bar = doc.querySelector('#cj-body .rr-resume');
      expect(text(bar)).not.toContain('Tanulási út');
      const before = copy(steps());
      expect(api.resumeRound('conj')).toBe(true);
      expect(api.pathSession()).toBeNull();
      while (!conjEnd()) { api.conjDontKnow(); api.conjNext(); }
      expect(doc.querySelector('#cq-body .path-end')).toBeNull();
      expect(copy(steps())).toEqual(before);
      api.conjQuizDone();
      expect(screen()).toBe('conj');
      api.showScreen('path');
    }
  });
});

describe('Mondat-Mester lépés (first-sentences): betöltendő adat', () => {
  const S = () => api.sentenceQuizState();
  it('Kilépés, Folytatom a Tanulási útról, a lépés egyszer kap eredményt', async () => {
    expect(await api.startPathStep('first-sentences')).toBe(true);
    expect(screen()).toBe('sentencequiz');
    api.sentenceDontKnow(); api.sentenceNext();
    api.sentenceDontKnow();
    const ids = S().items.map(s => s.id);
    api.quitSentenceQuiz();
    expect(screen()).toBe('path');
    expect(toast()).toBe('Mentve. A kört a Tanulási úton folytathatod.');
    expect(stored('sentence')).toMatchObject({ path: { stepId: 'first-sentences', used: false }, resume: { idx: 2 } });
    expect(text(pathBar())).toContain('Tanulási út · Első mondatok · 2 / ');
    const out = api.resumeRound('sentence');
    expect(await out).toBe(true);
    expect(screen()).toBe('sentencequiz');
    expect(api.pathSession()).toMatchObject({ stepId: 'first-sentences', module: 'sentence', used: false });
    expect(S().items.map(s => s.id)).toEqual(ids);
    expect(S().idx).toBe(2);
    while (S().idx < S().items.length) { api.sentenceDontKnow(); api.sentenceNext(); }
    expect(steps()['first-sentences']).toMatchObject({ best: 0 });
    expect(stored('sentence')).toBeNull();
    expect(text(doc.querySelector('#screen-sentence-quiz .path-end-title, .path-end-title'))).toBe('Első mondatok');
    api.sentenceQuizDone();
    expect(screen()).toBe('path');
  });
});

describe('lecke-lépés (l1-read)', () => {
  const R = () => api.courseQuizState();
  it('Kilépés az útra, Folytatom a Tanulási útról, a lépés kész, a Vissza az útra visz', async () => {
    const before = copy(ja.globalStats.courseRounds?.l1?.read);
    expect(await api.startPathStep('l1-read')).toBe(true);
    expect(screen()).toBe('coursequiz');
    const right = () => R().cards[R().idx].options.indexOf(R().cards[R().idx].q.a);
    api.courseQuizPick(right());
    const cards = R().cards.map(c => [c.q.no, [...c.options]]);
    api.quitCourseQuiz();
    expect(screen()).toBe('path');
    expect(toast()).toBe('Mentve. A kört a Tanulási úton folytathatod.');
    expect(doc.querySelector('.gr-reader.open')).toBeNull();
    expect(stored('lesson')).toMatchObject({ path: { stepId: 'l1-read', used: false }, resume: { lesson: 'l1', kind: 'read', idx: 1, origin: 'path' } });
    expect(text(pathBar())).toContain('Tanulási út · Olvasás: Én és Ken · 1 / ');
    expect(copy(ja.globalStats.courseRounds?.l1?.read)).toEqual(before);
    expect(await api.resumeRound('lesson')).toBe(true);
    expect(screen()).toBe('coursequiz');
    expect(api.pathSession()).toMatchObject({ stepId: 'l1-read', module: 'lesson', used: false });
    expect(R().cards.map(c => [c.q.no, [...c.options]])).toEqual(cards);
    while (R().idx < R().cards.length) { api.courseQuizPick(right()); api.courseQuizNext(); }
    const end = doc.querySelector('#lq-body .path-end');
    expect(text(end.querySelector('.path-end-title'))).toBe('Olvasás: Én és Ken');
    expect(ja.globalStats.courseRounds.l1.read).toMatchObject({ n: (before?.n || 0) + 1, best: 100 });
    const back = [...doc.querySelectorAll('#lq-body button')].find(b => b.getAttribute('onclick') === 'courseQuizBack()');
    expect(text(back)).toBe('Vissza az útra');
    api.courseQuizBack();
    expect(screen()).toBe('path');
    expect(doc.querySelector('.gr-reader.open')).toBeNull();
    expect(stored('lesson')).toBeNull();
  });
});
