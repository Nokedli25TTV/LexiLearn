// A spanyol nyelv fejlesztés alatt áll: kikapcsolva a tanuló semmit sem vehet észre belőle. Se felirat, se választható nyelv, se
// kulcs a tárban, se dokumentum a felhőben, se mező a mentésfájlban, bármerre jár az appban.
import { expect, it, vi } from 'vitest';
import { bootSpanish, esDocs, esKeys, modeNow } from './harness/spanish.js';

const CORE_MODES = ['english', 'japanese', 'kanji', 'radicals', 'kana', 'reading'];

it('kikapcsolt spanyollal nincs nyoma sem a felületen, sem a tárban, sem a felhőben, sem a mentésben', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const { api, win, f } = await bootSpanish({ on: false });
  const doc = win.document, statuses = [];
  win.addEventListener('lexi:syncStatus', e => statuses.push(e.detail));
  expect(api.SHOWN_LANGS).toEqual(['english', 'japanese']);
  expect([api.isShownLang('spanish'), api.isShownMode('spanish'), api.isShownMode('kana'), api.isShownMode('nincs')]).toEqual([false, false, true, false]);
  expect(api.isGroupOpen('spanish')).toBe(false);

  // Bejelentkezés, minden terület minden képernyője, a nyelvválasztó és a heti lap
  await globalThis.__fakeAuth.emit({ uid: 'u1', email: 'teszt@example.com' });
  const seen = [];
  const look = where => { const text = `${doc.body.textContent} ${[...doc.querySelectorAll('[aria-label],[title]')].map(e => `${e.getAttribute('aria-label')} ${e.title}`).join(' ')}`; if (/spanyol|spanish|español/i.test(text)) seen.push(where); };
  for (const mode of CORE_MODES) {
    win.setMode(mode);
    for (const screen of ['home', 'dashboard', 'modules', 'stats', 'profile', 'week']) { win.showScreen(screen); look(`${mode}/${screen}`); }
  }
  win.setMode('japanese');
  api.showWeekScreen(0);
  look('heti lap');
  expect(doc.querySelectorAll('[aria-labelledby="wk-modes-title"] .wk-row')).toHaveLength(4);
  api.openLangSheet();
  look('nyelvválasztó');
  expect(doc.querySelectorAll('#lang-sheet-list .nav-lang')).toHaveLength(2);
  expect(seen).toEqual([]);

  // Kézzel hívva sem nyílik meg
  const screens = () => [...doc.querySelectorAll('.screen, #bottom-nav, #lang-sheet')].map(e => e.outerHTML).join('');
  const before = [await modeNow(), screens()];
  api.chooseLang('spanish');
  win.setMode('spanish');
  api.openArea('spanish');
  expect(await modeNow()).toBe(before[0]);
  expect(screens() === before[1]).toBe(true);
  expect(warn.mock.calls.some(c => String(c[0]).includes('Rejtett mód'))).toBe(true);

  // Mentés, szinkron, mentésfájl
  Object.assign(win.appData.japanese.words[0].stats, { totalCorrect: 3, streak: 3, lastAttempt: 1790000000000 });
  await api.saveState();
  expect(await win.LexiFirebase.forcePush()).toBe(true);
  expect(esKeys(win)).toEqual([]);
  expect(esDocs(f)).toEqual([]);
  expect(statuses.length).toBeGreaterThan(0);
  expect(statuses.every(s => Object.keys(s.groups).join() === 'core')).toBe(true);
  const files = [], RealBlob = globalThis.Blob, { createObjectURL, revokeObjectURL } = URL;
  globalThis.Blob = function (parts) { files.push(parts.join('')); };
  URL.createObjectURL = () => 'blob:proba'; URL.revokeObjectURL = () => {};
  vi.spyOn(win.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  await api.exportData();
  globalThis.Blob = RealBlob; Object.assign(URL, { createObjectURL, revokeObjectURL });
  expect(files[0]).not.toMatch(/spanish|spanyol/i);
  expect(Object.keys(JSON.parse(files[0]))).toEqual(['_format', 'words', 'stats', 'playlists', 'settings']);
  expect(Object.keys(JSON.parse(files[0]).words).filter(k => !k.startsWith('_'))).toEqual(['english', 'japanese', 'kanji', 'radicals']);
}, 60000);
