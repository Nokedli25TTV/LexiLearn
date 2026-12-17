// V13.177: az olvasó Megjelölöm gombja a japán szókártya lecke-fókusz jelölése (w.lessonFocus), ugyanaz az állapot,
// amelyet a gyakorlókártya zászlója és a Szókincs leckénkénti fókusz listái használnak. A teljes út: olvasó → jelölés →
// mentés → Szókincs fókusz lista → gyakorlókártya zászlója → levétel a gyakorlásban → az olvasóban is levéve → újra
// jelölve → újratöltés után is jelölve. A több leckéhez tartozó kártya mindegyik listába, a lecke nélküli a Lecke
// nélkül listába kerül.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('a Megjelölöm a japán fókusz listát használja: Szókincs, gyakorlás, újratöltés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const $ = id => doc.getElementById(id);
  const ja = () => win.appData.japanese;
  const flag = () => doc.querySelector('#rd-word-body .rd-flag');
  const toReading = () => { api.openAreaPicker(); api.chooseArea('reading'); };
  const toVocabulary = () => { api.openAreaPicker(); api.chooseArea('japanese'); };
  ja().words.forEach(w => { w.lessonFocus = false; w.bookmarked = false; });

  // 1. Olvasó: 雨 (あめ, 8. lecke) megjelölve
  api.setMode('japanese');
  toReading();
  await api.openReading('n5-ame-no-hi');
  api.openReadingWord('c1/p1', 4);
  expect(flag().getAttribute('aria-pressed')).toBe('false');
  api.toggleReadingWordFocus();
  const ame = ja().words.find(w => w.en === 'あめ');
  expect(ame.lessonFocus).toBe(true);
  expect(ame.bookmarked).toBe(false); // a csillagos Fókusz Listába nem kerül
  expect(flag().getAttribute('aria-pressed')).toBe('true');
  // a mentés a japán szavak közé kerül (lexi_words), mint a gyakorlás zászlójánál
  await wait(30);
  expect(win.localforage.__dump().lexi_words.japanese.find(w => w.id === ame.id).lessonFocus).toBe(true);
  api.closeReadingWord();
  api.readingBack();

  // 2. Szókincs: a lecke fókusz listája, a szűrő csak a jelölt szót mutatja
  toVocabulary();
  expect(api.getLessonFocusGroups().map(g => [g.id, g.label, g.count])).toEqual([['__lesson:8', 'Dekiru 8. lecke', 1]]);
  api.showScreen('dashboard');
  api.setListFilter('__lesson:8');
  expect([...doc.querySelectorAll('#word-list .word-row')].map(r => r.dataset.id)).toEqual([ame.id]);
  expect(text($('filter-pills'))).toContain('Dekiru 8. lecke · fókusz');
  expect(doc.querySelector(`.word-row[data-id="${ame.id}"] .word-flag`).classList.contains('is-on')).toBe(true);
  api.setListFilter('all');

  // 3. Gyakorlás: a kártya zászlója be van kapcsolva; levéve a gyakorlásban
  const other = ja().words.find(w => Array.isArray(w.lesson) && w.lesson.length === 1 && String(w.lesson[0]) === '3');
  ja().practice = {
    type: 'classic', roundNumber: 1, roundWords: [ame.id, other.id], currentIdx: 0,
    errorList: [], roundCorrect: 0, roundWrong: 0, sessionCorrect: 0, sessionWrong: 0,
    roundStartTime: Date.now(), sessionStartTime: Date.now(), currentSentenceObj: null
  };
  api.showScreen('practice');
  api.showQuestion();
  const btn = $(`lesson-focus-btn-${ame.id}`);
  expect(btn.classList.contains('is-on')).toBe(true);
  expect(btn.getAttribute('aria-pressed')).toBe('true');
  expect(btn.getAttribute('title')).toBe('Eltávolítás a lecke fókusz listájából (Dekiru 8. lecke)');
  api.toggleLessonFocus(ame.id);
  expect(ame.lessonFocus).toBe(false);
  expect(api.getLessonFocusGroups()).toEqual([]);
  api.showScreen('home');

  // 4. Vissza az olvasóba: ott is levéve; újra megjelölve
  toReading();
  await api.openReading('n5-ame-no-hi');
  api.openReadingWord('c1/p1', 4);
  expect(flag().getAttribute('aria-pressed')).toBe('false');
  expect(text($('rd-flag-note'))).toBe('A megjelölt szó a Dekiru 8. lecke fókusz listájába kerül (Szókincs, gyakorlás).');
  api.toggleReadingWordFocus();
  expect(ame.lessonFocus).toBe(true);

  // 5. A több leckéhez tartozó kártya (できる: 16. és 21. lecke) mindkét listába; a lecke nélküli (ありがとう) a Lecke nélkül listába
  api.readingBack();
  await api.openReading('n5-pan-no-mise');
  const pan = await api.loadReadingText('n5-pan-no-mise');
  api.openReadingWord('c1/p1', pan.chapters[0].paras[0].w.findIndex(u => api.lemmaOf(u) === 'できる'));
  api.toggleReadingWordFocus();
  api.readingBack();
  await api.openReading('n5-ame-no-hi');
  const ame5 = (await api.loadReadingText('n5-ame-no-hi')).chapters[0].paras[4].w;
  api.openReadingWord('c1/p5', ame5.findIndex(u => api.lemmaOf(u) === 'ありがとう'));
  api.toggleReadingWordFocus();
  api.closeReadingWord();
  api.readingBack();
  toVocabulary();
  expect(api.getLessonFocusGroups().map(g => [g.id, g.label, g.count])).toEqual([
    ['__lesson:8', 'Dekiru 8. lecke', 1], ['__lesson:16', 'Dekiru 16. lecke', 1], ['__lesson:21', 'Dekiru 21. lecke', 1], ['__lesson:', 'Lecke nélkül', 1]
  ]);

  // 6. Újratöltés: a mentett állapotból is jelölve, az olvasó is így mutatja
  await wait(30);
  toReading();
  await wait(30);
  await api.loadState();
  expect(doc.body.classList.contains('mode-reading')).toBe(true);
  const reloaded = ja().words.find(w => w.en === 'あめ');
  expect(reloaded.lessonFocus).toBe(true);
  expect(ja().words.filter(w => w.lessonFocus).map(w => w.en).sort()).toEqual(['あめ', 'ありがとう', 'できる'].sort());
  await api.openReading('n5-ame-no-hi');
  api.openReadingWord('c1/p1', 4);
  expect(flag().getAttribute('aria-pressed')).toBe('true');
  expect(text($('rd-flag-note'))).toBe('Megjelölve: a Dekiru 8. lecke fókusz listáján van (Szókincs, gyakorlás).');
  api.closeReadingWord();
});
