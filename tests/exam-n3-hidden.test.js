// LL-036: amíg az N3 próbavizsga fejlesztés alatt áll, a tanuló nem találkozik vele: kapcsoló nélkül nincs a listában, a kártyán, a
// Statisztikában, közvetlenül sem nyitható meg, és a kérdésbankja sem töltődik le.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('kapcsoló nélkül az N3 próbavizsga sehol nem látszik', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const asked = [];
  const real = globalThis.fetch;
  globalThis.fetch = (u, ...a) => { asked.push(String(u)); return real(u, ...a); };
  api.setMode('japanese');
  api.openExamScreen();
  expect(doc.querySelectorAll('#ex-body .ex-row')).toHaveLength(14);
  expect(text(doc.getElementById('ex-body'))).not.toContain('N3');
  expect(text(doc.getElementById('ex-sub'))).toContain('JLPT N5–N4');
  expect(api.openExam('n3')).toBe(false);
  expect(doc.querySelectorAll('#ex-body .ex-row')).toHaveLength(14);
  expect(api.startExam()).toBe(false);
  const card = doc.createElement('div');
  card.innerHTML = api.examEntryHtml();
  expect(text(card)).toContain('14 dolgozat · 30–90 perc');
  expect(api.pathStepById('n3')).toBeFalsy();
  expect(asked.filter(u => u.includes('n3/'))).toEqual([]);
}, 60000);
