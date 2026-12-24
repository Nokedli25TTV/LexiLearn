// V13.178: a módok központi leírása (js/core/modes.js) a futó appban: az ismeretlen mód nem visz át sehova és nem lesz japán; a
// leírás egyezik a valódi szavakkal; a módonkénti kiegészítő táblák (irányfeliratok, napi cél, gyakorlástípusok) teljesek.
import { expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

it('ismeretlen mód a futó appban, és a leírás egyezése a szavakkal és a táblákkal', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const mode = () => api._buildSaveObjects().settings.lastMode;
  const area = () => doc.getElementById('area-pick').dataset.area;

  // Ismeretlen mód: a mostani marad, minden képernyőelem és mentett beállítás változatlan
  win.setMode('kanji');
  const before = [doc.body.innerHTML, JSON.stringify(api._buildSaveObjects().settings)];
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const unknown = ['german', '', undefined, null, 'toString'];
  for (const m of unknown) {
    expect(() => win.setMode(m), String(m)).not.toThrow();
    expect(mode()).toBe('kanji');
    expect(area()).toBe('kanji');
  }
  expect([doc.body.innerHTML, JSON.stringify(api._buildSaveObjects().settings)]).toEqual(before);
  expect(warn.mock.calls.filter(c => String(c[0]).includes('Ismeretlen mód'))).toHaveLength(unknown.length);
  // A fejlesztés alatt álló nyelv kikapcsolva ugyanígy nem nyitható meg (tests/spanish-hidden.test.js)
  expect(() => { win.setMode('spanish'); win.openArea?.('spanish'); win.chooseLang?.('spanish'); }).not.toThrow();
  expect([doc.body.innerHTML, JSON.stringify(api._buildSaveObjects().settings)]).toEqual(before);
  expect(warn.mock.calls.filter(c => String(c[0]).includes('Rejtett mód')).length).toBeGreaterThan(0);
  warn.mockRestore();
  expect(api.langOf('german')).toBeNull();
  expect(api.langOf('kana')).toBe('japanese');
  expect(api.unitOf('kanji')).toBe('kanji');

  // Minden módnak van állapota, és csak azoknak
  expect(Object.keys(win.appData)).toEqual(api.ALL_MODES);

  // A beépített szavak azonosítója a leírás előtagjával kezdődik, a szintjük a nyelv szintjei közül való
  for (const m of api.WORD_MODES.filter(x => x !== 'spanish')) { // a spanyol szavak a következő fázisban jönnek
    const builtIn = win.appData[m].words.filter(w => w.source === 'data_js' || w.source === 'dekiru');
    expect(builtIn.length, m).toBeGreaterThan(100);
    const prefix = api.modeInfo(m).idPrefix + '_';
    expect(builtIn.filter(w => !w.id.startsWith(prefix)).map(w => w.id), m).toEqual([]);
    const levels = [...api.langInfoOf(m).levels, '–']; // '–': JLPT-n kívüli radikál
    expect(builtIn.filter(w => !levels.includes(w.diff)).map(w => w.diff), m).toEqual([]);
  }
  for (const { levels } of Object.values(api.LANG_INFO)) expect(levels.map(api.diffOrder).every(n => n > 0)).toBe(true);

  // Módonkénti táblák más modulokban: minden szavas mód benne van
  for (const m of api.WORD_MODES) {
    expect(api.DIRECTION_LABELS[m], m).toHaveLength(2);
    expect(api.DEFAULT_DAILY_GOAL[m], m).toBeGreaterThan(0);
    expect(api.practiceTypesFor(m).length, m).toBeGreaterThan(2);
  }
  for (const t of api.PRACTICE_TYPES) for (const m of t.modes || []) expect(api.WORD_MODES, t.value).toContain(m);
});
