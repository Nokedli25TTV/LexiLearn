// V13.163: a tanulási út minden lépése elindítja a körét (a lépés beállításaival): a modul köre a saját képernyőjén,
// a lecke magyarázata az olvasót nyitja. Ha egy lépés köre üres lenne (nincs hozzá kérdés), itt kiderül. V13.164: a
// dolgozat-lépés a dolgozat lobbiját nyitja (a Dolgozatok képernyőn, az adott dolgozattal).
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

it('Tanulási út: minden lépés elindítja a körét (a lecke magyarázata az olvasót)', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  api.setMode('japanese');
  api.setPathLevel('zero');
  const bad = [];
  for (const step of api.pathStepsReady()) {
    api.showScreen('path');
    const ok = await api.startPathStep(step.id);
    const reader = !!doc.querySelector('.gr-reader.open');
    const want = step.module === 'lesson' && step.round === 'check' ? 'reader' : step.module === 'exam' ? 'exam' : api.PATH_QUIZ_SCREEN[step.module];
    const got = reader ? 'reader' : doc.body.dataset.screen;
    if (ok !== true || got !== want) bad.push(`${step.id}: ${ok} ${got}`);
    if (step.module === 'exam' && doc.getElementById('ex-title').textContent !== step.title) bad.push(`${step.id}: ${doc.getElementById('ex-title').textContent}`);
    if (reader) api.closeGrammar();
    if (step.module === 'kana') api.setMode('japanese');
  }
  expect(bad).toEqual([]);
}, 90000); // V13.166: mind a 296 lépés köre egy tesztben; lassabb gépen, párhuzamos futásban a 30 mp-es alap kevés
