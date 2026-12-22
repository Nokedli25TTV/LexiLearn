// V13.171: a modulok félbehagyott köre (js/core/round-runs.js).
// - Kana: a válaszok válaszonként a lemezre kerülnek (korábban az app bezárásakor elvesztek).
// - Kilépéskor a kör állása az eszközre kerül (lexi_round_<modul>). A Kana, a Ragozás, a Számlálók és a Dátum és idő
//   köre a modul képernyőjéről folytatható (Félbehagyott kör · Folytatom / Elvetem), a következő megválaszolatlan
//   kérdésnél; a befejezés egy teljes kör.
// - A kör egyszer kerül a körök közé: befejezéskor teljesként; Elvetem, új kör ugyanabban a modulban, 7 nap után, vagy
//   ha nem folytatható és az app újraindult: „félbehagyva” (partial: true).
// - V13.172: a tanulási útról indított kör és a többi modul köre is folytatható (a részletek: round-resume-v172.test.js
//   és path-resume.test.js); a nem folytatható kör (resume nélküli mentés) a közös kezelő tesztjében.
import { beforeAll, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const DAY = 24 * 60 * 60 * 1000;
let api, win, doc, ja;
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const toast = () => text(doc.getElementById('toast'));
const screen = () => doc.body.dataset.screen;
const stored = key => JSON.parse(win.localStorage.getItem(`lexi_round_${key}`) || 'null');
const store = (key, run) => win.localStorage.setItem(`lexi_round_${key}`, JSON.stringify(run));
// V13.178: a mentés előtt az ablak megnézi, írt-e másik ablak a tárba, ezért pár mikrolépéssel később ér be (időzítő nélkül).
// A közben bezárt lapot a gyorsmentés védi (js/core/local-store.js, tools/browser-check.mjs 3b3).
const saved = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };
const disk = () => win.localforage.__dump().lexi_stats.japanese.globalStats;
const bar = id => doc.querySelector(`#${id} .rr-resume`);
const hide = () => {
  Object.defineProperty(doc, 'hidden', { configurable: true, get: () => true });
  doc.dispatchEvent(new win.Event('visibilitychange'));
  delete doc.hidden;
};

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  ja = win.appData.japanese;
}, 30000);

describe('Kana kör', () => {
  const K = () => api.kanaQuizState();
  const rounds = () => ja.globalStats.kana?.rounds || [];
  const answered = totals => Object.values(totals || {}).reduce((n, t) => n + t.c + t.w, 0);
  const pick = ok => { const c = K().cur; api.kanaPick(c.options.findIndex(o => (o === c.k) === ok)); };
  const SEL = ['あ', 'い', 'う', 'え', 'お'];
  function start() {
    api.setMode('kana');
    api.showScreen('dashboard');
    expect(api.startKanaRound({ sel: SEL, dirs: ['read'], input: 'choice', count: 5, order: 'random' })).toBe(true);
    expect(screen()).toBe('kanaquiz');
  }

  it('a válaszok válaszonként a lemezre kerülnek; Kilépéskor a kör a Gyakorlásból folytatható', async () => {
    start();
    const r0 = rounds().length;
    const n0 = answered(ja.globalStats.kana?.totals);
    pick(false);
    await saved();
    expect(answered(disk().kana.totals)).toBe(n0 + 1); // az első válasz után már a lemezen
    api.kanaNext();
    pick(true); api.kanaNext();
    pick(true); // a harmadik megválaszolva, a Tovább még nincs megnyomva
    await saved();
    expect(answered(disk().kana.totals)).toBe(n0 + 3);
    const chars = K().items.map(q => q.ch);
    api.quitKanaQuiz();
    expect(screen()).toBe('dashboard');
    expect(toast()).toBe('Mentve. A kört a Gyakorlásban folytathatod.');
    expect(rounds()).toHaveLength(r0); // még nincs a körök között
    const run = stored('kana');
    expect(run).toMatchObject({ v: 1, key: 'kana', entry: { total: 3, correct: 2, dirs: ['read'], input: 'choice' }, where: { done: 3, total: 5 }, title: '' });
    expect(run.resume).toMatchObject({ idx: 3, input: 'choice', back: 'dashboard', row: null });
    expect(run.resume.items.map(q => q.ch)).toEqual(chars);
    expect(run.resume.answers.map(a => a.ok)).toEqual([false, true, true]);
    const sec = bar('kana-practice');
    expect(text(sec)).toBe('Félbehagyott kör 3 / 5 kérdés · mentve ma 10:00 Folytatom Elvetem');
    const btns = [...sec.querySelectorAll('button')];
    expect(btns.map(b => [b.type, b.getAttribute('onclick')])).toEqual([['button', "resumeRound('kana')"], ['button', "discardRound('kana')"]]);
  });

  it('Folytatom: a következő megválaszolatlan kérdésnél indul, a befejezés egy teljes kör', () => {
    const r0 = rounds().length;
    const chars = stored('kana').resume.items.map(q => q.ch);
    expect(api.resumeRound('kana')).toBe(true);
    expect(screen()).toBe('kanaquiz');
    expect(K().items.map(q => q.ch)).toEqual(chars);
    expect(K().idx).toBe(3);
    expect(K().answers).toHaveLength(3);
    expect(text(doc.getElementById('kq-count'))).toBe('4 / 5');
    pick(true); api.kanaNext();
    pick(true); api.kanaNext();
    expect(text(doc.querySelector('#kq-body .kana-end .re-score'))).toContain('80%');
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 5, correct: 4 });
    expect(rounds().at(-1).partial).toBeUndefined();
    expect(stored('kana')).toBeNull();
    api.kanaQuizDone();
    expect(bar('kana-practice')).toBeNull();
  });

  it('a kör végén (a Tovább előtt) kilépve az összegzés vár; Folytatom után a kör egyszer kerül a körök közé', () => {
    start();
    const r0 = rounds().length;
    for (let i = 0; i < 4; i++) { pick(true); api.kanaNext(); }
    pick(true);
    api.quitKanaQuiz();
    expect(rounds()).toHaveLength(r0);
    expect(text(bar('kana-practice'))).toContain('a kör vége, az összegzés vár');
    api.resumeRound('kana');
    expect(doc.querySelector('#kq-body .kana-end')).not.toBeNull();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 5, correct: 5 });
    api.kanaQuizDone();
    expect(rounds()).toHaveLength(r0 + 1);
  });

  it('Elvetem: félbehagyva a körök közé, a Statisztikában jelölve', async () => {
    start();
    const r0 = rounds().length;
    pick(true); api.kanaNext();
    api.quitKanaQuiz();
    api.discardRound('kana');
    expect(toast()).toBe('A kört elvetetted. Az eddigi válaszaid mentve maradnak.');
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 1, correct: 1, partial: true });
    await saved();
    expect(disk().kana.rounds.at(-1)).toMatchObject({ total: 1, partial: true });
    expect(stored('kana')).toBeNull();
    expect(bar('kana-practice')).toBeNull();
    api.showScreen('stats');
    expect(text(doc.querySelector('#kana-stats [aria-labelledby="ks-rounds"] .perf-row'))).toMatch(/^szept\. 29\.1 kérdés · félbehagyva · /);
  });

  it('új kör indításakor a félbehagyott lezárul (egyszer); válasz nélküli kilépés nem ment semmit', () => {
    start();
    const r0 = rounds().length;
    pick(false);
    api.quitKanaQuiz();
    expect(stored('kana')).not.toBeNull();
    start();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 1, correct: 0, partial: true });
    expect(stored('kana')).toBeNull();
    api.quitKanaQuiz();
    expect(stored('kana')).toBeNull();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(bar('kana-practice')).toBeNull();
  });

  it('háttérbe tételkor és bezáráskor ment; újraindulás után folytatható', () => {
    start();
    pick(true);
    hide();
    expect(stored('kana').where).toEqual({ done: 1, total: 5 });
    api.kanaNext();
    pick(false); api.kanaNext();
    win.dispatchEvent(new win.Event('pagehide'));
    expect(stored('kana').where).toEqual({ done: 2, total: 5 });
    // „újraindulás”: a folytatható kör megmarad, a Gyakorlás tetején
    const r0 = rounds().length;
    api.settleRounds();
    expect(rounds()).toHaveLength(r0);
    api.showScreen('dashboard');
    expect(text(bar('kana-practice'))).toContain('2 / 5 kérdés');
    api.resumeRound('kana');
    expect(K().idx).toBe(2);
    expect(K().answers.map(a => a.ok)).toEqual([true, false]);
    api.quitKanaQuiz();
    api.discardRound('kana');
    expect(rounds().at(-1)).toMatchObject({ total: 2, correct: 1, partial: true });
  });

  it('más képernyőn a háttérbe tétel nem ír felül semmit', () => {
    start();
    pick(true);
    api.quitKanaQuiz();
    const before = win.localStorage.getItem('lexi_round_kana');
    api.showScreen('stats');
    hide();
    win.dispatchEvent(new win.Event('pagehide'));
    expect(win.localStorage.getItem('lexi_round_kana')).toBe(before);
    api.discardRound('kana');
  });

  it('7 nap után lejár: nincs Folytatom, induláskor félbehagyva a körök közé', () => {
    start();
    pick(true);
    api.quitKanaQuiz();
    const run = stored('kana');
    store('kana', { ...run, savedAt: Date.now() - 7 * DAY + 60000 });
    api.showScreen('dashboard');
    expect(bar('kana-practice')).not.toBeNull(); // még a 7 napon belül
    store('kana', { ...run, savedAt: Date.now() - 7 * DAY - 60000 });
    api.showScreen('dashboard');
    expect(bar('kana-practice')).toBeNull();
    const r0 = rounds().length;
    api.settleRounds();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 1, partial: true });
    expect(stored('kana')).toBeNull();
    api.settleRounds();
    expect(rounds()).toHaveLength(r0 + 1);
  });

  it('a lejárt vagy hibás kör nem folytatható: értesítő, és félbehagyva a körök közé', () => {
    start();
    pick(true);
    api.quitKanaQuiz();
    const run = stored('kana');
    const r0 = rounds().length;
    store('kana', { ...run, savedAt: Date.now() - 8 * DAY });
    expect(api.resumeRound('kana')).toBe(false);
    expect(toast()).toBe('Ez a kör már nem folytatható.');
    expect(screen()).toBe('dashboard');
    expect(rounds()).toHaveLength(r0 + 1);
    // ismeretlen jel a kérdések között
    store('kana', { ...run, resume: { ...run.resume, items: [{ ch: 'X', dir: 'read' }, ...run.resume.items.slice(1)] } });
    expect(bar('kana-practice')).toBeNull(); // még a régi rajz
    api.showScreen('dashboard');
    expect(bar('kana-practice')).not.toBeNull();
    expect(api.resumeRound('kana')).toBe(false);
    expect(toast()).toBe('Ez a kör már nem folytatható.');
    expect(rounds()).toHaveLength(r0 + 2);
    expect(stored('kana')).toBeNull();
    expect(bar('kana-practice')).toBeNull();
  });

  it('a sérült vagy más változatú mentés törlődik, a körök közé nem kerül', () => {
    const r0 = rounds().length;
    win.localStorage.setItem('lexi_round_kana', '{nem json');
    api.showScreen('dashboard');
    expect(bar('kana-practice')).toBeNull();
    expect(win.localStorage.getItem('lexi_round_kana')).toBeNull();
    store('kana', { v: 0, key: 'kana', savedAt: Date.now(), entry: { total: 2, correct: 1 }, where: { done: 2, total: 5 }, resume: { items: [] } });
    api.settleRounds();
    expect(win.localStorage.getItem('lexi_round_kana')).toBeNull();
    store('kana', { v: 1, key: 'kana', savedAt: Date.now(), entry: { total: 0, correct: 0 }, where: { done: 0, total: 5 }, resume: { items: [] } });
    api.settleRounds();
    expect(win.localStorage.getItem('lexi_round_kana')).toBeNull();
    expect(rounds()).toHaveLength(r0);
  });

  it('párosítás: a tábla válaszai a lemezre kerülnek; a folytatás ugyanazokkal a táblákkal', async () => {
    api.setMode('kana');
    api.showScreen('dashboard');
    const sel = [...'あいうえおかきくけこ'];
    expect(api.startKanaRound({ sel, dirs: ['match'], input: 'choice', count: 10, order: 'random' })).toBe(true);
    expect(K().items).toHaveLength(2);
    const items = JSON.parse(JSON.stringify(K().items));
    const boards = K().items.map(q => q.board);
    const n0 = answered(ja.globalStats.kana.totals);
    const r0 = rounds().length;
    const solve = () => K().cur.left.map(k => k.char).forEach(ch => {
      api.kanaMatchPick('k', K().cur.left.findIndex(k => k.char === ch));
      api.kanaMatchPick('r', K().cur.right.findIndex(k => k.char === ch));
    });
    solve();
    expect(K().cur.done).toBe(true);
    await saved();
    expect(answered(disk().kana.totals)).toBe(n0 + 5); // a tábla öt válasza a lemezen
    api.kanaNext();
    api.quitKanaQuiz();
    expect(stored('kana').where).toEqual({ done: 5, total: 10 });
    expect(text(bar('kana-practice'))).toContain('5 / 10 kérdés');
    api.resumeRound('kana');
    expect(K().items.map(q => q.board)).toEqual(boards);
    expect(K().items).toEqual(items);
    expect(K().idx).toBe(1);
    expect(text(doc.getElementById('kq-count'))).toBe('6–10 / 10');
    solve();
    api.kanaNext();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 10, correct: 10, dirs: ['match'] });
    api.kanaQuizDone();
  });

  it('a sor írása: a sávon a címe, a folytatás után a Vissza a Kezdőlapra, az Új kör ugyanazt a sort kérdezi', () => {
    api.setMode('kana');
    const row = ['か', 'き', 'く', 'け', 'こ'].map(ch => ({ ch, dir: 'write' }));
    store('kana', {
      v: 1, key: 'kana', savedAt: Date.now(), entry: { date: '2026-09-29', total: 1, correct: 1, ms: 900, dirs: ['write'], input: 'choice' },
      where: { done: 1, total: 5 }, title: 'A か sor írása',
      resume: { items: row, input: 'choice', back: 'home', row: 'か', idx: 1, answers: [{ ch: 'か', dir: 'write', ok: true, ms: 900, given: null }], mastered: [], traced: [] }
    });
    api.showScreen('dashboard');
    expect(text(bar('kana-practice'))).toBe('Félbehagyott kör A か sor írása · 1 / 5 kérdés · mentve ma 10:00 Folytatom Elvetem');
    api.resumeRound('kana');
    expect(screen()).toBe('kanaquiz');
    expect(K()).toMatchObject({ row: 'か', back: 'home', idx: 1 });
    expect(K().cur.write).toBe(true);
    expect(K().cur.k.char).toBe('き');
    expect(text(doc.querySelector('#kq-body .kq-kind'))).toBe('Hiragana · írás');
    expect(typeof K().again).toBe('function');
    api.quitKanaQuiz(); // a rajzolós kérdés még nincs kész: az állás marad
    expect(screen()).toBe('home');
    expect(stored('kana')).toMatchObject({ title: 'A か sor írása', where: { done: 1, total: 5 }, resume: { row: 'か', back: 'home' } });
    const r0 = rounds().length;
    api.discardRound('kana');
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 1, correct: 1, dirs: ['write'], partial: true });
  });

  it('V13.172: a tanulási útról indított kör is folytatható: Kilépéskor a Tanulási útról, Elvetem után félbehagyva', async () => {
    const r0 = rounds().length;
    expect(await api.startPathStep('kana-hira')).toBe(true);
    expect(screen()).toBe('kanaquiz');
    pick(true); api.kanaNext();
    pick(false);
    doc.getElementById('toast').textContent = '';
    api.quitKanaQuiz();
    expect(screen()).toBe('path');
    expect(toast()).toBe('Mentve. A kört a Tanulási úton folytathatod.');
    expect(rounds()).toHaveLength(r0);
    expect(stored('kana')).toMatchObject({ entry: { total: 2, correct: 1 }, path: { stepId: 'kana-hira', used: false } });
    expect(stored('kana').resume).not.toBeNull();
    expect(text(bar('path-body'))).toContain('Tanulási út · ');
    api.discardRound('kana');
    expect(bar('path-body')).toBeNull();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 2, correct: 1, partial: true });
    expect(stored('kana')).toBeNull();
    // bezáráskor: az állás (a lépéssel) az eszközre kerül, és újraindulás után is folytatható
    expect(await api.startPathStep('kana-hira')).toBe(true);
    pick(true);
    win.dispatchEvent(new win.Event('pagehide'));
    expect(stored('kana')).toMatchObject({ entry: { total: 1 }, path: { stepId: 'kana-hira', used: false } });
    api.setMode('japanese');
    api.showScreen('path');
    api.settleRounds();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(bar('path-body')).not.toBeNull();
    api.discardRound('kana');
    expect(rounds()).toHaveLength(r0 + 2);
    expect(stored('kana')).toBeNull();
  });
});

describe('Ragozás, Számlálók, Dátum és idő', () => {
  it('Ragozás: Kilépés, folytatás a képernyő tetejéről, befejezés', () => {
    api.setMode('japanese');
    api.showScreen('conj');
    api.setConjInput('choice');
    const st = () => api.conjQuizState();
    const rounds = () => ja.globalStats.conjugation?.rounds || [];
    const r0 = rounds().length;
    expect(api.startConjRound()).toBe(true);
    const total = st().items.length;
    api.conjDontKnow(); api.conjNext();
    const c = st().cur;
    api.conjPick(c.options.indexOf(api.conjugateFor(c.q))); // megválaszolva, a Tovább nincs megnyomva
    const ids = st().items.map(q => q.id);
    api.quitConjQuiz();
    expect(screen()).toBe('conj');
    expect(toast()).toBe('Mentve. A kört a Ragozás oldalán folytathatod.');
    expect(rounds()).toHaveLength(r0);
    expect(stored('conj')).toMatchObject({ entry: { total: 2, correct: 1 }, where: { done: 2, total }, resume: { idx: 2, input: 'choice' } });
    expect(stored('conj').resume.ids).toEqual(ids);
    expect(text(bar('cj-body'))).toBe(`Félbehagyott kör 2 / ${total} kérdés · mentve ma 10:00 Folytatom Elvetem`);
    expect(api.resumeRound('conj')).toBe(true);
    expect(screen()).toBe('conjquiz');
    expect(st().items.map(q => q.id)).toEqual(ids);
    expect(st().idx).toBe(2);
    expect(st().answers.map(a => a.ok)).toEqual([false, true]);
    expect(text(doc.getElementById('cq-count'))).toBe(`3 / ${total}`);
    for (let i = 2; i < total; i++) { api.conjDontKnow(); api.conjNext(); }
    expect(doc.querySelector('#cq-body .gq-end')).not.toBeNull();
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total, correct: 1 });
    expect(rounds().at(-1).partial).toBeUndefined();
    expect(stored('conj')).toBeNull();
    api.conjQuizDone();
    expect(bar('cj-body')).toBeNull();
  });

  it('Ragozás: ha a kör egy alakja már nincs meg, nem folytatható', () => {
    const rounds = () => ja.globalStats.conjugation.rounds;
    const r0 = rounds().length;
    api.startConjRound();
    api.conjDontKnow();
    api.quitConjQuiz();
    const run = stored('conj');
    store('conj', { ...run, resume: { ...run.resume, ids: ['nincs-ilyen|te', ...run.resume.ids.slice(1)] } });
    expect(api.resumeRound('conj')).toBe(false);
    expect(toast()).toBe('Ez a kör már nem folytatható.');
    expect(screen()).toBe('conj');
    expect(rounds()).toHaveLength(r0 + 1);
    // a sérült válasz-bejegyzés sem dob hibát
    api.startConjRound();
    api.conjDontKnow();
    api.quitConjQuiz();
    const run2 = stored('conj');
    store('conj', { ...run2, resume: { ...run2.resume, answers: [null] } });
    expect(api.resumeRound('conj')).toBe(false);
    expect(toast()).toBe('Ez a kör már nem folytatható.');
    expect(rounds()).toHaveLength(r0 + 2);
    expect(rounds().at(-1)).toMatchObject({ total: 1, correct: 0, partial: true });
    expect(bar('cj-body')).toBeNull();
    // új kör indításakor a félbehagyott lezárul
    api.startConjRound();
    api.conjDontKnow(); api.conjNext();
    api.conjDontKnow();
    api.quitConjQuiz();
    expect(rounds()).toHaveLength(r0 + 2);
    api.startConjRound();
    expect(rounds()).toHaveLength(r0 + 3);
    expect(rounds().at(-1)).toMatchObject({ total: 2, correct: 0, partial: true });
    expect(stored('conj')).toBeNull();
    api.quitConjQuiz();
  });

  it('Számlálók: Kilépés, folytatás, Elvetem', () => {
    api.showScreen('counter');
    const st = () => api.counterQuizState();
    const rounds = () => ja.globalStats.counters?.rounds || [];
    const r0 = rounds().length;
    expect(api.startCounterRound()).toBe(true);
    const total = st().items.length;
    const qs = st().items.map(q => [q.cid, q.n, q.item.id]);
    api.counterDontKnow(); api.counterNext();
    api.quitCounterQuiz();
    expect(screen()).toBe('counter');
    expect(toast()).toBe('Mentve. A kört a Számlálók oldalán folytathatod.');
    expect(text(bar('cn-body'))).toContain(`1 / ${total} kérdés`);
    expect(api.resumeRound('counter')).toBe(true);
    expect(screen()).toBe('counterquiz');
    expect(st().items.map(q => [q.cid, q.n, q.item.id])).toEqual(qs);
    expect(st().idx).toBe(1);
    expect(text(doc.getElementById('cnq-count'))).toBe(`2 / ${total}`);
    api.counterDontKnow(); api.counterNext();
    api.quitCounterQuiz();
    expect(text(bar('cn-body'))).toContain(`2 / ${total} kérdés`);
    api.discardRound('counter');
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total: 2, correct: 0, partial: true });
    expect(bar('cn-body')).toBeNull();
    // új kör indításakor a félbehagyott lezárul
    api.startCounterRound();
    api.counterDontKnow();
    api.quitCounterQuiz();
    expect(rounds()).toHaveLength(r0 + 1);
    api.startCounterRound();
    expect(rounds()).toHaveLength(r0 + 2);
    expect(rounds().at(-1)).toMatchObject({ total: 1, partial: true });
    api.quitCounterQuiz();
  });

  it('Dátum és idő: Kilépés, folytatás, befejezés', () => {
    api.showScreen('datetime');
    api.setDatetimeInput('choice');
    const st = () => api.datetimeQuizState();
    const rounds = () => ja.globalStats.datetime?.rounds || [];
    const r0 = rounds().length;
    expect(api.startDatetimeRound()).toBe(true);
    const total = st().items.length;
    const ids = st().items.map(q => q.id);
    api.datetimeDontKnow(); api.datetimeNext();
    api.quitDatetimeQuiz();
    expect(toast()).toBe('Mentve. A kört a Dátum és idő oldalán folytathatod.');
    expect(text(bar('dt-body'))).toContain(`1 / ${total} kérdés`);
    expect(api.resumeRound('datetime')).toBe(true);
    expect(st().items.map(q => q.id)).toEqual(ids);
    expect(st().idx).toBe(1);
    for (let i = 1; i < total; i++) { api.datetimeDontKnow(); api.datetimeNext(); }
    expect(rounds()).toHaveLength(r0 + 1);
    expect(rounds().at(-1)).toMatchObject({ total, correct: 0 });
    expect(rounds().at(-1).partial).toBeUndefined();
    expect(stored('datetime')).toBeNull();
  });
});

describe('Alap igék (V13.172: folytatható)', () => {
  const ms = () => ja.globalStats.masu || { rounds: [] };
  const right = () => api.masuQuizState().cur.options.findIndex(o => o.correct);
  const drill = () => api.runMasuItems('drill', api.MASU_DRILL_CARDS.slice(0, 4), { verbs: {}, time: 0 });

  it('Kilépéskor folytatható (Félbehagyott kör a képernyő tetején); Elvetem után félbehagyva a körök közé', async () => {
    api.setMode('japanese');
    api.showScreen('masu');
    drill();
    const r0 = ms().rounds.length;
    api.masuDrillPick(right());
    doc.getElementById('toast').textContent = '';
    api.quitMasuQuiz();
    expect(screen()).toBe('masu');
    expect(toast()).toBe('Mentve. A kört az Alap igék oldalán folytathatod.');
    expect(ms().rounds).toHaveLength(r0);
    expect(stored('masu')).toMatchObject({ entry: { mode: 'drill', total: 1, correct: 1 }, where: { done: 1, total: 4 } });
    expect(text(doc.querySelector('#screen-masu .rr-resume'))).toContain('Gyorskör · 1 / 4 kérdés');
    api.discardRound('masu');
    expect(ms().rounds).toHaveLength(r0 + 1);
    expect(ms().rounds.at(-1)).toMatchObject({ mode: 'drill', total: 1, correct: 1, partial: true });
    await saved();
    expect(disk().masu.rounds.at(-1)).toMatchObject({ total: 1, partial: true });
    expect(stored('masu')).toBeNull();
    expect(doc.querySelector('#screen-masu .rr-resume')).toBeNull();
  });

  it('bezáráskor az állása az eszközre kerül; újraindulás után folytatható, nem kerül a körök közé', () => {
    drill();
    const r0 = ms().rounds.length;
    api.masuDrillPick(right()); api.masuNext();
    api.masuDrillPick((right() + 1) % 4);
    win.dispatchEvent(new win.Event('pagehide'));
    expect(stored('masu')).toMatchObject({ entry: { mode: 'drill', total: 2, correct: 1 }, where: { done: 2, total: 4 } });
    expect(ms().rounds).toHaveLength(r0);
    api.showScreen('masu'); // „újraindulás”
    api.settleRounds();
    expect(ms().rounds).toHaveLength(r0);
    expect(doc.querySelector('#screen-masu .rr-resume')).not.toBeNull();
    api.discardRound('masu');
    expect(ms().rounds).toHaveLength(r0 + 1);
    expect(ms().rounds.at(-1)).toMatchObject({ mode: 'drill', total: 2, correct: 1, partial: true });
    expect(stored('masu')).toBeNull();
  });

  it('a befejezett kör nem marad az eszközön', () => {
    drill();
    const r0 = ms().rounds.length;
    for (let i = 0; i < 4; i++) {
      api.masuDrillPick(right());
      win.dispatchEvent(new win.Event('pagehide'));
      api.masuNext();
    }
    expect(stored('masu')).toBeNull();
    expect(ms().rounds).toHaveLength(r0 + 1);
    expect(ms().rounds.at(-1)).toMatchObject({ total: 4, correct: 4 });
    expect(ms().rounds.at(-1).partial).toBeUndefined();
  });
});
