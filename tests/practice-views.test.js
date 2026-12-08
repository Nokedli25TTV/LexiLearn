// V13.155: a Gyakorlás fül két nézete (a felhasználó terve szerint, új alsó menüpont nélkül). Japán módban felül a
// Szavak | Modulok választó, alapból Szavak. A Szavak nézet sorrendje: a lecke kártyája (választó gomb a lecke-szűrő
// menüjével, a megtanult szavak sávja), a kiválasztott lecke sorai, az Ismétlés és az Új szavak indítósora (a
// Kezdőlap adataiból), majd a keresés, a szűrők és a szólista; modulkártya nincs előtte. A nézetváltás nem
// veszíti el a leckét, a keresést és a kijelölést, és nem indít semmit. Angol módban nincs választó és lecke kártya.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Gyakorlás: Szavak | Modulok választó, lecke kártya, indítósorok, állapotmegőrzés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  api.setMode('japanese');
  api.showScreen('dashboard');
  const seg = doc.getElementById('practice-views');
  const words = doc.getElementById('practice-words');
  const mods = doc.getElementById('practice-modules');
  const tabs = () => [...seg.querySelectorAll('[role="tab"]')].map(b => [text(b), b.getAttribute('aria-selected'), b.classList.contains('active')]);

  // Az alsó menü a négy fő fül; alapból a Szavak nézet, modulkártya nélkül
  expect([...doc.querySelectorAll('.bottom-nav .nav-item')].map(b => b.dataset.screen)).toEqual(['home', 'dashboard', 'stats', 'profile']);
  expect(seg.hidden).toBe(false);
  expect(tabs()).toEqual([['Szavak', 'true', true], ['Modulok', 'false', false]]);
  expect([words.hidden, mods.hidden]).toEqual([false, true]);
  expect(doc.querySelector('#screen-dashboard .module-card')).toBeNull();

  // A Szavak nézet sorrendje: lecke, a lecke sorai, indítósorok, keresés és szűrők, a lista eszközsorai, a lista
  expect([...words.children].map(c => c.id || c.className).slice(0, 6))
    .toEqual(['practice-lesson', 'lesson-tools-slot', 'practice-actions', 'lib-filters', 'list-toolbar', 'list-toolbar list-toolbar-2']);

  // Lecke kártya: lecke nélkül minden lecke, a választó a lecke-szűrő menüjét a gomb alá nyitja
  const pickBtn = () => doc.getElementById('pl-pick');
  expect(text(pickBtn().querySelector('b'))).toBe('Minden lecke');
  expect(pickBtn().getAttribute('onclick')).toBe("toggleFilterMenu('lesson', '#pl-pick')");
  const lessonWords = ja.words.filter(w => api.wordLessons(w).length > 0);
  const count = () => text(pickBtn().querySelector('.pl-count'));
  expect(count()).toBe(`${lessonWords.filter(api.isLearnedWord).length} / ${lessonWords.length}`);
  expect(text(pickBtn().querySelector('small'))).toBe('Válassz leckét a szűréshez');
  expect(pickBtn().getAttribute('aria-label')).toBe(`Lecke: Minden lecke. ${lessonWords.filter(api.isLearnedWord).length} / ${lessonWords.length} megtanult a leckék szavaiból. Lecke választása`);
  expect(pickBtn().querySelector('.lesson-progress').getAttribute('aria-hidden')).toBe('true');
  api.toggleFilterMenu('lesson', '#pl-pick');
  const menu = doc.getElementById('filter-menu');
  expect(menu.hidden).toBe(false);
  expect(menu.querySelectorAll('.menu-opt[data-lesson]').length).toBeGreaterThan(10);
  api.closeFilterMenu();
  expect(menu.hidden).toBe(true);

  // Egy lecke: „Dekiru 1 · 15. lecke”, alatta a címe, a sáv a lecke szavaira; a lecke sorai alatta
  api.setLessonFilter('15');
  expect(text(pickBtn().querySelector('b'))).toBe('Dekiru 1 · 15. lecke');
  const title15 = api.COURSE_INDEX.find(l => l.id === 'l15').title;
  expect(title15).toBe('Találkozunk?');
  expect(text(pickBtn().querySelector('small'))).toBe(title15);
  const l15 = ja.words.filter(w => api.wordLessons(w).includes('15'));
  expect(count()).toBe(`${l15.filter(api.isLearnedWord).length} / ${l15.length}`);
  expect(pickBtn().getAttribute('aria-label')).toBe(`Lecke: Dekiru 1 · 15. lecke, Találkozunk?. ${l15.filter(api.isLearnedWord).length} / ${l15.length} megtanult a lecke szavaiból. Lecke választása`);
  expect(doc.getElementById('lesson-tools-slot').hidden).toBe(false);
  expect(text(doc.getElementById('lesson-tools-slot'))).toContain('15. lecke zárása');
  api.setLessonFilter('30');
  expect(text(pickBtn().querySelector('b'))).toBe('Dekiru 2 · 30. lecke');

  // Indítósorok: a Kezdőlap adataiból (esedékes ismétlés, a következő új adag)
  const plan = api.todayPlan();
  const rows = [...doc.querySelectorAll('#practice-actions .pa-row')];
  const expected = [];
  if (plan.due > 0) expected.push(['startReviewSession()', `Ismétlés ${plan.batch} kártya · kb. ${plan.reviewMins} perc`]);
  if (!plan.goalReached && plan.nextBatch > 0) expected.push(['startLearnSession()', `Új szavak ${plan.nextBatch} szó · kb. ${plan.learnMins} perc`]);
  expect(rows.map(r => [r.getAttribute('onclick'), text(r)])).toEqual(expected);
  // Egy esedékes kártyával az Ismétlés sor kerül előre, a Kezdőlap fő gombjának szövegével
  const dueWord = l15[1];
  const srsBefore = dueWord.stats.srs;
  dueWord.stats.srs = { due: '2000-01-01', s: 2, d: 5, last: '1999-12-30', reps: 2, lapses: 0 };
  api.renderPracticePanel();
  const plan2 = api.todayPlan();
  expect(plan2.due).toBeGreaterThan(0);
  const first = doc.querySelector('#practice-actions .pa-row');
  expect(first.classList.contains('is-review')).toBe(true);
  expect(first.getAttribute('onclick')).toBe('startReviewSession()');
  expect(text(first)).toBe(`Ismétlés ${plan2.batch} kártya · kb. ${plan2.reviewMins} perc`);
  dueWord.stats.srs = srsBefore;
  api.renderPracticePanel();

  // Nézetváltás: a lecke, a keresés és a kijelölés megmarad, semmi nem indul el
  api.setLessonFilter('15');
  const search = doc.getElementById('search-input');
  search.value = 'a';
  api.applyFilters();
  const listCount = text(doc.getElementById('word-count-label'));
  ja.selectedIds.clear();
  ja.selectedIds.add(l15[0].id);
  const screenBefore = doc.body.dataset.screen;
  api.setPracticeView('modules');
  expect(tabs()).toEqual([['Szavak', 'false', false], ['Modulok', 'true', true]]);
  expect([words.hidden, mods.hidden]).toEqual([true, false]);
  expect(doc.getElementById('screen-dashboard').classList.contains('is-modules')).toBe(true);
  expect(mods.querySelectorAll('.module-card')).toHaveLength(11); // V13.158: + Hallás & Kiejtés; V13.159: + Nyelvtani minták; V13.160: + Szabad fordítás; V13.161: + Alap igék; V13.164: + Dolgozatok
  expect(doc.body.dataset.screen).toBe(screenBefore);
  api.setPracticeView('words');
  expect([words.hidden, mods.hidden]).toEqual([false, true]);
  expect(doc.getElementById('screen-dashboard').classList.contains('is-modules')).toBe(false);
  expect(api.selectedLessons()).toEqual(['15']);
  expect(search.value).toBe('a');
  expect(text(doc.getElementById('word-count-label'))).toBe(listCount);
  expect([...ja.selectedIds]).toEqual([l15[0].id]);
  expect(mods.innerHTML).toBe('');

  // A nézet a munkamenetben megmarad: a Kezdőlapról visszajövet is ugyanaz
  api.setPracticeView('modules');
  api.showScreen('home');
  api.showScreen('dashboard');
  expect(mods.hidden).toBe(false);

  // Angol módban nincs választó és lecke kártya, csak a Szavak nézet (az indítósorok maradnak)
  api.setMode('english');
  expect(seg.hidden).toBe(true);
  expect([words.hidden, mods.hidden]).toEqual([false, true]);
  expect(doc.getElementById('practice-lesson').innerHTML).toBe('');
  expect(doc.querySelector('#screen-dashboard .module-card')).toBeNull();
  api.setMode('japanese');
  expect(seg.hidden).toBe(false);
  expect(mods.hidden).toBe(false);
});
