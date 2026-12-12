// V13.172.1: Romaji gomb a lecke köreinek kártyáján (a tanulási út Olvasás és Hallás lépése is ezt a kört indítja).
// Ugyanaz a kapcsoló és beállítás (practiceOptions.courseRomaji), mint az olvasóban: alapból rejtve, bekapcsolva
// megmarad (a következő kártyán, új körben, az olvasóban), az eszközön tárolva. A romaji a lecke saját adatából jön
// (példamondat, kifejezés, párbeszéd, szó); a gomb csak ott látszik, ahol van mit mutatni. A kör eredményét nem
// befolyásolja.
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lessonFile = id => JSON.parse(readFileSync(path.join(ROOT, 'course', `${id}.json`), 'utf8'));
const wait = ms => new Promise(r => setTimeout(r, ms));
const HAS_JA = /[぀-ヿ㐀-鿿]/;

// a lecke saját romajija, a lecke fájljából (a kódtól függetlenül összerakva)
function romajiOf(lesson) {
  const m = new Map();
  const add = x => { if (x?.jp && x.romaji && !m.has(x.jp)) m.set(x.jp, x.romaji); };
  lesson.points.forEach(p => p.examples.forEach(add));
  (lesson.phrases || []).forEach(add);
  (lesson.dialogue?.lines || []).forEach(add);
  (lesson.words || []).forEach(g => g.items.forEach(add));
  return m;
}
// mit kell mutatnia a kártyának
function expected(m, c) {
  const jp = c.q.jp ? m.get(c.q.jp) || '' : '';
  const heard = c.q.listen ? c.q.ex.romaji : '';
  const jaOpts = c.options.filter(o => HAS_JA.test(o));
  const opts = jaOpts.length && jaOpts.every(o => m.has(o)) ? c.options.map(o => (HAS_JA.test(o) ? m.get(o) : '')) : null;
  return { jp, heard, opts, any: !!(jp || heard || opts) };
}

let api, win, doc;
const body = () => doc.getElementById('lq-body');
const screenEl = () => doc.getElementById('screen-course-quiz');
const R = () => api.courseQuizState();
const cur = () => R().cards[R().idx];
const right = () => cur().options.indexOf(cur().q.a);
const btn = () => body().querySelector('.lq-head .cr-romaji-btn');
const opt = () => win.appData.japanese.practiceOptions?.courseRomaji;
const saved = () => win.localforage.__dump().lexi_settings?.japanese?.practiceOptions?.courseRomaji;
const text = el => (el ? el.textContent.trim() : null);

// a látható kártya romajija a várt-e
function checkCard(m) {
  const e = expected(m, cur());
  expect(!!btn()).toBe(e.any);
  expect(text(body().querySelector('.lq-ask + .lq-ja .lq-romaji'))).toBe(e.jp || null);
  const opts = [...body().querySelectorAll('.gq-opt')].map(b => text(b.querySelector('.lq-romaji')));
  expect(opts).toEqual(e.opts ? e.opts.map(r => r || null) : [null, null, null, null]);
  expect(text(doc.querySelector('#lq-listen-text .lq-romaji'))).toBe(e.heard || null);
  return e;
}

beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  api.setMode('japanese');
  api.showScreen('grammar');
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  await api.openGrammar(4, 'rounds');
});

describe('Romaji a lecke köreiben', () => {
  const l4 = lessonFile('l4');
  const m4 = romajiOf(l4);

  it('Ellenőrző kör: alapból rejtve; a gomb a romajis kártyán; a romaji a lecke saját adatából', () => {
    expect(opt()).toBeFalsy();
    expect(api.startCourseRound(4, 'check')).toBe(true);
    let withButton = 0;
    for (let i = 0; i < 10; i++) {
      expect(screenEl().classList.contains('show-romaji')).toBe(false);
      const e = checkCard(m4);
      if (e.any) { withButton++; expect(btn().getAttribute('aria-pressed')).toBe('false'); }
      if (cur().q.gen && cur().q.jp) expect(e.jp).toBe([...l4.points.flatMap(p => p.examples), ...(l4.phrases || [])].find(x => x.jp === cur().q.jp).romaji);
      if (cur().q.gen && !cur().q.jp) expect(e.opts.every(Boolean)).toBe(true); // magyar → japán: mind a négy lehetőség alatt
      api.courseQuizPick(right());
      api.courseQuizNext();
    }
    expect(withButton).toBeGreaterThanOrEqual(4); // a példamondatból készült kérdések
    expect(win.appData.japanese.globalStats.courseRounds.l4.check.last).toBe(100);
  });

  it('a kapcsoló: bekapcsolva megmarad a kártyák közt, új körben és az olvasóban; az eredményt nem befolyásolja', async () => {
    api.startCourseRound(4, 'check');
    while (!btn()) { api.courseQuizPick(right()); api.courseQuizNext(); }
    win.toggleCourseRomaji();
    expect(opt()).toBe(true);
    expect(screenEl().classList.contains('show-romaji')).toBe(true);
    expect(btn().getAttribute('aria-pressed')).toBe('true');
    for (let i = 0; i < 50 && saved() !== true; i++) await wait(10);
    expect(saved()).toBe(true); // az eszközön (a beállítások közt)
    const n = R().answers.length;
    api.courseQuizPick(right());
    expect(R().answers).toHaveLength(n + 1);
    expect(R().answers.at(-1).ok).toBe(true);
    api.courseQuizNext();
    while (R().idx < R().cards.length && !btn()) { api.courseQuizPick(right()); api.courseQuizNext(); }
    if (R().idx < R().cards.length) expect(btn().getAttribute('aria-pressed')).toBe('true');
    api.quitCourseQuiz();

    // az olvasóban is bekapcsolva; ott kikapcsolva a következő körben is ki
    await api.openGrammar(4, 0); // az 1. szerkezet szabálya, utána a példái (romajis lap)
    win.grammarStep(1);
    expect(api.grammarReaderState().laps[api.grammarStepIndex()].kind).toBe('examples');
    expect(doc.getElementById('grammar-modal').classList.contains('show-romaji')).toBe(true);
    expect(doc.querySelector('#grammar-modal .cr-romaji-btn').getAttribute('aria-pressed')).toBe('true');
    win.toggleCourseRomaji();
    expect(opt()).toBe(false);
    expect(doc.getElementById('grammar-modal').classList.contains('show-romaji')).toBe(false);
    api.startCourseRound(4, 'check');
    expect(screenEl().classList.contains('show-romaji')).toBe(false);
    while (!btn()) { api.courseQuizPick(right()); api.courseQuizNext(); }
    expect(btn().getAttribute('aria-pressed')).toBe('false');
    api.quitCourseQuiz();
  });

  it('Hallás utáni kör: a romaji a leírt mondat alatt, a mondattal együtt rejtve', () => {
    expect(api.startCourseRound(4, 'listen')).toBe(true);
    for (let i = 0; i < 3; i++) {
      const e = checkCard(m4);
      expect(e.heard).toBe(cur().q.ex.romaji);
      expect(doc.getElementById('lq-listen-text').hidden).toBe(true);
      api.courseQuizShowText();
      expect(doc.getElementById('lq-listen-text').hidden).toBe(false);
      api.courseQuizPick(right());
      api.courseQuizNext();
    }
    api.quitCourseQuiz();
  });

  it('Olvasás: nincs Romaji gomb (az olvasmánynak és a kérdéseinek nincs saját romajija)', () => {
    expect(api.startCourseRound(4, 'read')).toBe(true);
    for (let i = 0; i < R().cards.length; i++) {
      expect(body().querySelector('.cr-romaji-btn')).toBeNull();
      expect(body().querySelector('.lq-romaji')).toBeNull();
      api.courseQuizPick(right());
      api.courseQuizNext();
    }
  });

  it('Hibáim újra: a visszahozott kártyákon ugyanúgy', () => {
    api.startCourseRound(4, 'check');
    for (let i = 0; i < 10; i++) { api.courseQuizPick((right() + 1) % 4); api.courseQuizNext(); }
    api.courseQuizRetry();
    expect(R().retry).toBe(true);
    for (let i = 0; i < 10; i++) {
      checkCard(m4);
      api.courseQuizPick(right());
      api.courseQuizNext();
    }
  });

  it('az előkészítő lecke (csak saját kérdések): a gomb csak ott, ahol a lecke adatában megvan a romaji', async () => {
    const m0 = romajiOf(lessonFile('l0'));
    api.courseQuizBack();
    await api.openGrammar('l0', 'rounds');
    expect(api.startCourseRound('l0', 'check')).toBe(true);
    for (let i = 0; i < 10; i++) {
      checkCard(m0);
      api.courseQuizPick(right());
      api.courseQuizNext();
    }
  });
});
