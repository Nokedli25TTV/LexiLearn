// LL-036: amíg az N3 próbavizsga fejlesztés alatt áll, a tanuló nem találkozik vele: kapcsoló nélkül nincs a listában, a kártyán, a
// Statisztikában, közvetlenül sem nyitható meg, és a kérdésbankja sem töltődik le. LL-037: ha egy másik eszközről mégis van N3-as kitöltése,
// az sehol nem látszik, és egyik összesítésbe sem számít bele, de a mentésben megmarad.
import { beforeAll, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

let api, win, doc;
beforeAll(async () => { ({ api, win } = await bootApp()); doc = win.document; }, 60000);

it('kapcsoló nélkül az N3 próbavizsga sehol nem látszik', () => {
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
});

it('a máshonnan érkezett N3-as kitöltés sem látszik, és nem rontja vagy javítja a mutatókat', () => {
  const words = el => [...el.children].map(text).join(' ');
  const n3 = (id, more) => ({ id, ts: 1000, exam: 'n3', kind: 'mock', examMode: true, total: 102, correct: 102, durationMs: 1, limitMs: 1, sections: { vocab: [35, 35], gram: [23, 23], read: [16, 16], listen: [28, 28] }, heard: true, lessons: {}, wrong: [], ...more });
  const t04 = { id: 't', ts: 2000, exam: 't04', kind: 'quick', examMode: true, total: 30, correct: 21, durationMs: 1, limitMs: 1, sections: { gram: [21, 30] }, lessons: {}, wrong: [] };
  const gs = win.appData.japanese.globalStats;
  const show = () => { api.showScreen('stats'); api.switchStatsTab('exams'); return doc.getElementById('exam-stats'); };
  gs.exams = [n3('a'), t04, n3('b', { ts: 3000 })];
  const stats = show();
  expect([...stats.querySelectorAll('.exs-kpis .kpi')].map(words)).toEqual(['Kitöltés 1 összesen', 'Megírt dolgozat 1/ 14 legalább egyszer', 'Sikeres 1 60%-tól, legalább egyszer', 'Átlagos eredmény 70% az összes kitöltésből']);
  expect(stats.querySelector('[data-exam="n3"]')).toBeNull();
  expect(text(stats)).not.toMatch(/N3|terület/);
  expect(api.examEntryHtml()).toContain('1 kitöltés · legjobb 70%');
  gs.exams = [n3('a')]; // csak N3: a tanuló szempontjából nincs kitöltés
  expect(show().querySelector('.exs-empty')).not.toBeNull();
  expect(api.examEntryHtml()).toContain('14 dolgozat');
  expect(gs.exams).toHaveLength(1);
});
