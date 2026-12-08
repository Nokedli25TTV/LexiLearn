// V13.165: a Statisztika „Dolgozatok” füle (japán módban), a NihonCore statisztika Dolgozatok lapjából. Kitöltés nélkül
// üres állapot (A dolgozatokhoz); kitöltésekkel a mutatók (kitöltés, megírt dolgozat a 14-ből, sikeres, átlag), az
// átismétlendő leckék (a dolgozatok legutóbbi kitöltéseiből, a leggyengébb elöl), dolgozatonként a legjobb, a legutóbbi,
// a változás, az utolsó kitöltések vonala (pontonként súgóval), a legutóbbi kitöltés részenként, a kitöltések és a
// Megírom újra, végül a még meg nem írt dolgozatok. Más módban a fül nem látszik.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const words = el => [...el.children].map(text).join(' ');
const DAY = 86400000;

it('Statisztika: a Dolgozatok fül (üres állapot, mutatók, gyenge leckék, dolgozatonként vonal és részek, a hátralévők)', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const host = () => doc.getElementById('exam-stats');
  const tabBtn = () => doc.getElementById('exams-tab-btn');
  const panel = () => doc.getElementById('stats-exams-tab');

  api.setMode('japanese');
  api.showScreen('stats');
  expect(tabBtn().style.display).toBe('');
  expect(text(tabBtn())).toBe('Dolgozatok');
  expect(panel().hidden).toBe(true);

  // Kitöltés nélkül: üres állapot, a dolgozatokhoz visz
  ja.globalStats.exams = [];
  api.switchStatsTab('exams');
  expect(panel().hidden).toBe(false);
  expect(tabBtn().getAttribute('aria-selected')).toBe('true');
  expect(doc.getElementById('stats-topics-tab').hidden).toBe(true);
  expect(text(host().querySelector('.exs-empty-title'))).toBe('Még nem írtál dolgozatot.');
  expect(text(host().querySelector('.exs-empty .viz-empty'))).toBe('Négy leckénként egy kis teszt, tizenkét leckénként egy nagy dolgozat, a két könyv végén egy-egy próbavizsga vár: itt látod majd, hogyan sikerültek, és mennyit fejlődtél.');
  expect(host().querySelector('.exs-go').getAttribute('onclick')).toBe('openExamScreen()');

  // Kitöltésekkel: a kis teszt háromszor (50, 70, 80%), az N5 próbavizsga egyszer (40%)
  const t0 = new Date(2026, 10, 2, 10).getTime();
  const att = (exam, kind, i, correct, total, extra) => ({
    id: `e${i}`, ts: t0 + i * DAY, exam, kind, examMode: true, timeUp: false, durationMs: (20 + i) * 60000, limitMs: 30 * 60000, total, correct,
    sections: { gram: [Math.round(correct / 3), Math.round(total / 3)] }, lessons: {}, opts: { romaji: true, hu: true, audio: true }, wrong: [], ...extra
  });
  ja.globalStats.exams = [
    att('t04', 'quick', 0, 15, 30, { lessons: { l1: [1, 4], l2: [2, 4] } }),
    att('n5', 'mock', 3, 20, 50, { examMode: false, limitMs: 0, lessons: { l1: [1, 2], l6: [2, 2] }, sections: { gram: [5, 14], part: [5, 10], read: [6, 12], listen: [4, 14] } }),
    att('t04', 'quick', 1, 21, 30, { timeUp: true }),
    att('t04', 'quick', 2, 24, 30, { lessons: { l1: [1, 4], l2: [4, 4], l3: [1, 2], l4: [0, 1] }, sections: { gram: [10, 11], part: [6, 7], write: [4, 5], read: [2, 4], listen: [2, 3] } })
  ];
  api.renderStats();
  expect(panel().hidden).toBe(false); // a fül nyitva marad, és frissül
  expect([...host().querySelectorAll('.exs-kpis .kpi')].map(words)).toEqual([
    'Kitöltés 4 összesen', 'Megírt dolgozat 2/ 14 legalább egyszer', 'Sikeres 1 60%-tól, legalább egyszer', 'Átlagos eredmény 60% az összes kitöltésből'
  ]);

  // Átismétlendő leckék: a legutóbbi kitöltésekből összesítve, legalább két kérdés, 60% alatt, a leggyengébb elöl
  const weak = [...host().querySelectorAll('.exs-weak .ex-lesson')];
  expect(weak.map(b => b.getAttribute('onclick'))).toEqual(["openExamLesson('l1')", "openExamLesson('l3')"]);
  expect(weak.map(b => text(b.querySelector('.ex-lesson-val')))).toEqual(['2 / 6', '1 / 2']);
  expect(text(weak[0].querySelector('.ex-lesson-name'))).toBe(api.examLessonName('l1'));

  // Dolgozatonként, a dolgozatok sorrendjében
  const cards = [...host().querySelectorAll('.exs-card')];
  expect(cards.map(c => c.dataset.exam)).toEqual(['t04', 'n5']);
  const [t04, n5] = cards;
  expect(text(t04.querySelector('.viz-title'))).toBe('1. teszt: 1–4. lecke');
  expect(text(t04.querySelector('.viz-note'))).toBe('3 kitöltés · legjobb 80% · legutóbb 80% · az első óta +30 százalékpont');
  expect(text(t04.querySelector('.exs-best'))).toBe('80%');
  expect(t04.querySelector('.exs-best').classList.contains('is-ok')).toBe(true);
  const svg = t04.querySelector('svg.exs-trend');
  expect(svg.getAttribute('aria-label')).toBe('Az utolsó 3 kitöltés eredménye: 50%, 70%, 80%');
  expect(svg.querySelectorAll('.viz-dot')).toHaveLength(3);
  expect([...svg.querySelectorAll('.viz-ref-label, .viz-value-label')].map(text)).toEqual(['60%', '80%']);
  // a súgó: a legközelebbi kitöltés
  const tip = doc.getElementById('viz-tip');
  svg.querySelector('.viz-hit').dispatchEvent(new win.MouseEvent('pointermove', { clientX: 40, clientY: 50, bubbles: true }));
  expect(tip.hidden).toBe(false);
  expect([...tip.children].map(text)).toEqual(['50%', '2026. 11. 02.', '15 / 30 · vizsga-mód']);
  svg.querySelector('.viz-hit').dispatchEvent(new win.MouseEvent('pointerleave', { bubbles: true }));
  expect(tip.hidden).toBe(true);
  expect([...t04.querySelectorAll('.perf-row .perf-name')].map(text)).toEqual(['Nyelvtan és mondatértés', 'Partikulák és mondatépítés', 'Ragozás és beírás', 'Olvasásértés', 'Hallás']);
  expect([...t04.querySelectorAll('.perf-row .perf-pct')].map(text)).toEqual(['10 / 11', '6 / 7', '4 / 5', '2 / 4', '2 / 3']);
  expect([...t04.querySelectorAll('.ex-att')].map(words)).toEqual([
    '2026. 11. 04. vizsga 22:00 24 / 30 · 80%', '2026. 11. 03. vizsga 21:00 · lejárt 21 / 30 · 70%', '2026. 11. 02. vizsga 20:00 15 / 30 · 50%'
  ]);
  expect(t04.querySelector('.exs-again').getAttribute('onclick')).toBe("openExam('t04')");
  // egy kitöltésnél még nincs vonal
  expect(n5.classList.contains('is-big')).toBe(true);
  expect(text(n5.querySelector('.viz-note'))).toBe('1 kitöltés · legjobb 40% · legutóbb 40%');
  expect(n5.querySelector('svg')).toBeNull();
  expect(text(n5.querySelector('.exs-one'))).toBe('Egy kitöltésed van: a fejlődés vonala a második után rajzolódik ki.');
  expect([...n5.querySelectorAll('.perf-row .perf-pct')].map(text)).toEqual(['5 / 14', '5 / 10', '6 / 12', '4 / 14']);
  expect([...n5.querySelectorAll('.ex-att')].map(words)).toEqual(['2026. 11. 05. gyakorló 23:00 20 / 50 · 40%']);

  // A még meg nem írt dolgozatok: a lobbijukra visznek
  const todo = [...host().querySelectorAll('.exs-todo-link')];
  expect(todo).toHaveLength(12);
  expect(todo.map(b => b.getAttribute('onclick'))).toEqual(['t08', 'd12', 't16', 't20', 'd24', 't28', 't32', 'd36', 't40', 't44', 'd48', 'n4'].map(id => `openExam('${id}')`));
  expect(words(todo.at(-1))).toBe('模 N4 próbavizsga');
  expect(text(host())).not.toMatch(/—|!/);

  // Más módban a fül nem látszik, és a nyitott fülről a témakörökre vált
  api.setMode('english');
  api.showScreen('stats');
  expect(tabBtn().style.display).toBe('none');
  expect(panel().hidden).toBe(true);
  expect(doc.getElementById('stats-topics-tab').hidden).toBe(false);
  api.setMode('japanese');
  api.showScreen('stats');
  expect(tabBtn().style.display).toBe('');
});
