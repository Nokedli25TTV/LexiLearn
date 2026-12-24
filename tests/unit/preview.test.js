// A fejlesztés alatt álló nyelvek kapcsolója (js/core/preview.js): a címben megadott érték a készüléken megmarad, és eltűnik a címből.
import { beforeEach, expect, it, vi } from 'vitest';

const KEY = 'lexi_preview_spanish';
const open = async url => { vi.resetModules(); history.replaceState(null, '', url); return import('../../js/core/preview.js'); };
const asked = async url => { const m = await open(url); return [m.isShownLang('spanish'), localStorage.getItem(KEY), location.search]; };
beforeEach(() => localStorage.removeItem(KEY));

it('alapállapotban rejtett: a nyelvek és a módok a régiek', async () => {
  const m = await open('/');
  expect(m.SHOWN_LANGS).toEqual(['english', 'japanese']);
  expect(['spanish', 'nincs', undefined].map(m.isShownLang)).toEqual([false, false, false]);
  expect(['english', 'japanese', 'kanji', 'radicals', 'kana', 'reading'].every(m.isShownMode)).toBe(true);
  expect(['spanish', 'nincs'].map(m.isShownMode)).toEqual([false, false]);
  expect(localStorage.getItem(KEY)).toBeNull();
});

it('?spanyol=be megmutatja, ?spanyol=ki elrejti; a többi paraméter a címben marad, más érték nem számít', async () => {
  expect(await asked('/?spanyol=be&x=1')).toEqual([true, '1', '?x=1']);
  expect(await asked('/')).toEqual([true, '1', '']);
  const m = await open('/');
  expect(m.SHOWN_LANGS).toEqual(['english', 'japanese', 'spanish']);
  expect(m.isShownMode('spanish')).toBe(true);
  expect(await asked('/?spanyol=igen')).toEqual([true, '1', '?spanyol=igen']);
  expect(await asked('/?spanyol=ki')).toEqual([false, null, '']);
  expect(await asked('/?spanyol=igen')).toEqual([false, null, '?spanyol=igen']);
});
