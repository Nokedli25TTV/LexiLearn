// A spanyol tananyag letöltése (js/spanish/words.js, core/storage.js openContent): csak a spanyol megnyitása tölti le, a hiba nem
// visz el semmit és újrapróbálható, és amelyik szónak még nincs szövege, az a haladásával együtt megmarad, de sehol sem látszik.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { WORDS, bootSpanish, esStats, esWord, until, used, wait } from './harness/spanish.js';

let api, win, es, doc, calls, answer, courseState;
const $ = id => doc.getElementById(id);
const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
const stub = (id, en, ok, more) => ({ id, en, source: 'data_js', bookmarked: false, lessonFocus: false, stats: { ...esWord('x', ok).stats, ...more } });
const RUN_KEY = 'lexi_practice_run_spanish';
const card = { due: '2026-09-28', s: 5, d: 5, last: '2026-09-20', reps: 3, lapses: 2 };

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  // Egy másik eszköz haladása, ahogy a felhőből a szöveg nélküli szavak a tárba kerültek: egy ismert szó, és egy frissebb verzióé
  ({ api, win, es } = await bootSpanish({ cloud: false, before: async w => {
    await w.localforage.setItem('lexi_es_words', { spanish: [
      stub('es_mesa', 'la mesa', 5, { learnedAt: '2026-09-20', srs: { ...card } }),
      stub('es_holnapi', 'holnapi', 6, { learnedAt: '2026-09-20', totalWrong: 7, srs: { ...card } })
    ] });
    localStorage.setItem(RUN_KEY, JSON.stringify({ v: 1, mode: 'spanish', savedAt: Date.now(), sessionMs: 5000, p: {
      type: 'classic', roundWords: ['es_hola', 'es_mesa'], currentIdx: 1, roundNumber: 1, errorList: [], roundCorrect: 1, roundWrong: 0, sessionCorrect: 1, sessionWrong: 0, uniqueCount: 2, direction: 'en-hu' } }));
    await w.localforage.setItem('lexi_es_stats', { spanish: { globalStats: esStats(), dailyQuests: null } });
  } }));
  doc = win.document;
  ({ courseState } = await import('../js/spanish/lessons.js'));
  const real = globalThis.fetch;
  calls = [];
  answer = null; // null: a lemezről
  globalThis.fetch = async (url, ...rest) => {
    if (!String(url).startsWith('es/')) return real(url, ...rest);
    calls.push(String(url));
    return answer ? answer() : real(url, ...rest);
  };
}, 60000);

describe('letöltés', () => {
  it('a többi nyelven tanuló semmit sem tölt le', async () => {
    api.setMode('japanese');
    for (const screen of ['home', 'dashboard', 'stats', 'profile']) win.showScreen(screen);
    await wait(50);
    expect(calls).toEqual([]);
    expect(api.contentState()).toBe('ready'); // a japán az app része
  });

  it('kapcsolat nélkül az első megnyitás megmondja, mi kell hozzá; a képernyők addig is működnek, a haladás megmarad', async () => {
    const errors = vi.spyOn(console, 'error');
    answer = () => Promise.reject(new TypeError('Failed to fetch'));
    api.setMode('spanish');
    win.showScreen('home');
    expect(text($('home-actions'))).toContain('A spanyol tananyag betöltése Az első megnyitáskor letöltődik erre az eszközre.');
    expect(await until(() => api.contentState() === 'failed', 2000)).toBe(true);
    expect(text($('home-actions'))).toContain('A spanyol tananyag első letöltéséhez kapcsolat kell. Utána kapcsolat nélkül is tanulhatsz. Újra');
    expect($('home-goal').hidden).toBe(true);
    win.showScreen('dashboard');
    expect(text($('word-list'))).toBe('A spanyol tananyag első letöltéséhez kapcsolat kell. Utána kapcsolat nélkül is tanulhatsz. Újra');
    for (const screen of ['stats', 'profile', 'week', 'goal', 'modules', 'home']) expect(() => win.showScreen(screen), screen).not.toThrow();
    // A szöveg nélküli szavak sehol sem kérdezhetők és nem látszanak
    expect(api.getDueCards(es.words)).toEqual([]);
    expect(api.getNewWordPool()).toEqual([]);
    expect([api.getLeeches(), api.hardestWords(), api.getBookmarkedWords()]).toEqual([[], [], []]);
    expect(used(es.words).map(w => [w.id, w.stats.totalCorrect])).toEqual([['es_mesa', 5], ['es_holnapi', 6]]);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('a félbehagyott kör a tananyag nélkül sem vész el', () => {
    const saved = localStorage.getItem(RUN_KEY);
    expect(saved).not.toBeNull();
    expect(api.practiceResumeHtml()).toBe('');
    win.showScreen('dashboard');
    win.showScreen('home');
    expect(localStorage.getItem(RUN_KEY)).toBe(saved);
    expect(es.globalStats.totalSessions).toBe(1);
  });

  it.each([
    ['HTTP-hiba', () => ({ ok: false, status: 503, json: async () => ({}) })],
    ['nem JSON', () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('x'); } })],
    ['üres lista', () => ({ ok: true, status: 200, json: async () => ({ words: [] }) })],
    ['hiányos szó', () => ({ ok: true, status: 200, json: async () => ({ words: [{ id: 'es_x', en: 'x' }] }) })]
  ])('%s: nem épül be semmi, és újra próbálható', async (_, reply) => {
    const before = JSON.stringify(es.words), n = calls.length;
    answer = reply;
    win.retryContent();
    expect(api.contentState()).toBe('loading');
    expect(await until(() => api.contentState() === 'failed', 2000)).toBe(true);
    expect(calls.length).toBe(n + 1);
    expect(JSON.stringify(es.words)).toBe(before);
  });

  it('a kapcsolat visszatértekor magától letöltődik, beépül, és a haladás a szövegéhez kerül', async () => {
    answer = null;
    win.showScreen('home');
    win.dispatchEvent(new Event('online'));
    expect(await until(() => api.contentState() === 'ready', 2000)).toBe(true);
    expect(calls.filter(u => u.startsWith('es/words')).at(-1)).toMatch(/^es\/words\.json\?v=[0-9a-f]{10}$/);
    await wait(20);
    expect(es.words.filter(w => w.hu).map(w => w.id)).toEqual(WORDS.map(w => w.id));
    expect(es.words.find(w => w.id === 'es_mesa')).toMatchObject({ hu: 'asztal', g: 'f', stats: { totalCorrect: 5, learnedAt: '2026-09-20' } });
    expect(text($('home-actions'))).toContain('Új szavak tanulása');
    // A frissebb verzió szava megvan, de nem látszik
    expect(es.words.at(-1)).toMatchObject({ id: 'es_holnapi', stats: { totalCorrect: 6 } });
    expect(api.getDueCards(es.words).map(c => (c.word || c).id)).toEqual(['es_mesa']);
    expect(api.hardestWords()).toEqual([]);
    // A félbehagyott kör folytatható
    expect(api.loadPracticeRun().p.roundWords).toEqual(['es_hola', 'es_mesa']);
    win.showScreen('dashboard');
    win.resumePracticeRun();
    expect(es.practice.roundWords[es.practice.currentIdx]).toBe('es_mesa');
    expect(text(doc.querySelector('.q-word'))).toBe('la mesa');
    es.practice = null;
  });

  it('újranyitáskor nem töltődik le még egyszer', async () => {
    expect(await until(() => courseState() === 'ready', 2000)).toBe(true);
    const n = calls.length;
    api.setMode('english');
    api.setMode('spanish');
    win.dispatchEvent(new Event('online'));
    await wait(30);
    expect(calls.length).toBe(n);
    expect(new Set(calls.slice(-15)).size).toBe(15); // a szavak, a nyelvtan, az igék és a tizenkét lecke
  });
});
