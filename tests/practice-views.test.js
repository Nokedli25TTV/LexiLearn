// V13.155: a Gyakorlás fül teteje. V13.174: a modulok az alsó sáv saját képernyőjén (Modulok), a Gyakorlás csak a
// szavaké, nézetválasztó nélkül. A sorrend: a lecke kártyája (választó gomb a lecke-szűrő menüjével, a megtanult szavak
// sávja), a kiválasztott lecke sorai, az Ismétlés és az Új szavak indítósora (a Kezdőlap adataiból), majd a keresés, a
// szűrők és a szólista; modulkártya nincs a Gyakorlásban. A Modulok képernyőre és vissza lépés nem veszíti el a
// leckét, a keresést és a kijelölést, és nem indít semmit. Angol módban nincs lecke kártya és Modulok menüpont.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Gyakorlás: csak a szavak, lecke kártya, indítósorok, állapotmegőrzés a Modulok képernyő mellett', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  api.setMode('japanese');
  api.showScreen('dashboard');
  const visibleNav = () => [...doc.querySelectorAll('.bottom-nav .nav-item')].filter(b => !b.hidden).map(b => b.dataset.screen);

  // Az alsó menü (V13.174): Kezdőlap, Gyakorlás, Modulok, Statisztika; a Gyakorlásban nincs nézetválasztó és modulkártya
  expect([...doc.querySelectorAll('.bottom-nav .nav-item')].map(b => b.dataset.screen)).toEqual(['home', 'dashboard', 'modules', 'stats']);
  expect(visibleNav()).toEqual(['home', 'dashboard', 'modules', 'stats']);
  expect(doc.getElementById('practice-views')).toBeNull();
  expect(doc.getElementById('practice-modules')).toBeNull();
  expect(doc.querySelector('#screen-dashboard [role="tablist"][aria-label="Gyakorlás nézete"]')).toBeNull();
  expect(doc.querySelector('#screen-dashboard .module-card')).toBeNull();

  // A sorrend: cím, félbehagyott kör, lecke, a lecke sorai, indítósorok, keresés és szűrők, a lista eszközsorai
  expect([...doc.getElementById('lib-main').children].map(c => c.id || c.className).slice(0, 8))
    .toEqual(['lib-head', 'practice-resume', 'practice-lesson', 'lesson-tools-slot', 'practice-actions', 'lib-filters', 'list-toolbar', 'list-toolbar list-toolbar-2']);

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

  // A Modulok képernyőre és vissza: a lecke, a keresés és a kijelölés megmarad, semmi nem indul el
  api.setLessonFilter('15');
  const search = doc.getElementById('search-input');
  search.value = 'a';
  api.applyFilters();
  const listCount = text(doc.getElementById('word-count-label'));
  ja.selectedIds.clear();
  ja.selectedIds.add(l15[0].id);
  api.openModules();
  expect(doc.body.dataset.screen).toBe('modules');
  expect(doc.querySelectorAll('#modules-body .module-card')).toHaveLength(11);
  expect(doc.querySelector('#screen-dashboard .module-card')).toBeNull();
  api.showScreen('dashboard');
  expect(doc.body.dataset.screen).toBe('dashboard');
  expect(doc.querySelector('.bottom-nav [data-screen="dashboard"]').classList.contains('active')).toBe(true);
  expect(api.selectedLessons()).toEqual(['15']);
  expect(search.value).toBe('a');
  expect(text(doc.getElementById('word-count-label'))).toBe(listCount);
  expect([...ja.selectedIds]).toEqual([l15[0].id]);
  expect(doc.querySelector('#screen-dashboard .module-card')).toBeNull();

  // Angol módban nincs lecke kártya és Modulok menüpont (az indítósorok maradnak); a lencse három menüpontra igazodik
  const nav = doc.getElementById('bottom-nav');
  api.setMode('english');
  expect(visibleNav()).toEqual(['home', 'dashboard', 'stats']);
  expect(nav.style.getPropertyValue('--nav-n')).toBe('3');
  expect(nav.style.getPropertyValue('--nav-i')).toBe('1');
  expect(doc.getElementById('practice-lesson').innerHTML).toBe('');
  expect(doc.querySelector('#screen-dashboard .module-card')).toBeNull();
  api.setMode('japanese');
  expect(visibleNav()).toEqual(['home', 'dashboard', 'modules', 'stats']);
  expect(nav.style.getPropertyValue('--nav-n')).toBe('4');
  expect(nav.style.getPropertyValue('--nav-i')).toBe('1');
});
