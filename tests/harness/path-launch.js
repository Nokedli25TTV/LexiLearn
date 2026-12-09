// A tanulási út indítási tesztje (V13.163 óta): minden lépés elindítja a körét. A modul köre a saját képernyőjén fut, a
// lecke magyarázata az olvasót nyitja, a dolgozat-lépés (V13.164) a dolgozat lobbiját az adott dolgozattal. Ha egy lépés
// köre üres lenne (nincs hozzá kérdés), itt kiderül.
// V13.167: a 296 lépés négy részben, a könyvek szerint (tests/path-launch-1…4.test.js), és lépésenként külön tesztben.
// A részek külön fájlban párhuzamosan futnak, a hibás lépés azonosítója a teszt nevében látszik. Az ellenőrzések
// ugyanazok, mint az egyben futó tesztben voltak. Hogy minden lépés pontosan egy részbe kerül-e, azt a
// tests/path-launch.test.js nézi.
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { PATH_UNITS } from '../../js/path/data.js';
import { pathStepsReady } from '../../js/path/engine.js';
import { bootApp } from './boot.js';

// Egy rész: a fejezetek az első és az utolsó fejezet között (a PATH_UNITS sorrendjében, a határokat is beleértve)
export const PATH_LAUNCH_PARTS = [
  { title: 'Előkészítő és Dekiru 1, 1–12. lecke', from: 'u-kana', to: 'u-l12' },
  { title: 'Dekiru 1, 13–24. lecke és összefoglaló gyakorlás', from: 'u-l13', to: 'u-next' },
  { title: 'Kiegészítő N5 és Dekiru 2, 25–36. lecke', from: 'u-k-n5', to: 'u-l36' },
  { title: 'Dekiru 2, 37–48. lecke, kiegészítő N4 és záró gyakorlás', from: 'u-l37', to: 'u-end' }
];

// A rész lépései a tanulási út sorrendjében (csak a megjeleníthető lépések, mint az appban)
export function pathLaunchSteps(part) {
  const ids = PATH_UNITS.map(u => u.id);
  const from = ids.indexOf(part.from);
  const to = ids.indexOf(part.to);
  if (from < 0 || to < from) throw new Error(`Hibás fejezethatár: ${part.from}–${part.to}`);
  const inPart = new Set(PATH_UNITS.slice(from, to + 1).flatMap(u => u.steps));
  return pathStepsReady().filter(s => inPart.has(s.id));
}

export function definePathLaunchTests(index) {
  const part = PATH_LAUNCH_PARTS[index];
  const steps = pathLaunchSteps(part);

  describe(`Tanulási út, ${index + 1}. rész (${part.title}): minden lépés elindítja a körét`, () => {
    let api;
    let doc;

    beforeAll(async () => {
      const boot = await bootApp();
      api = boot.api;
      doc = boot.win.document;
      api.setMode('japanese');
      api.setPathLevel('zero');
    }, 30000);

    // A lépés után vissza a kiinduló állapotba: az olvasó bezárul, a Kana módból vissza a japánra. Egy elbukott lépés
    // így sem viszi tovább a hibát a következőre.
    afterEach(() => {
      if (doc.querySelector('.gr-reader.open')) api.closeGrammar();
      if (doc.body.classList.contains('mode-kana')) api.setMode('japanese');
    });

    it('a rész nem üres', () => {
      expect(steps.length).toBeGreaterThan(0);
    });

    for (const step of steps) it(`${step.id} (${step.module}): ${step.title}`, async () => {
      api.showScreen('path');
      const ok = await api.startPathStep(step.id);
      const reader = !!doc.querySelector('.gr-reader.open');
      const want = step.module === 'lesson' && step.round === 'check' ? 'reader' : step.module === 'exam' ? 'exam' : api.PATH_QUIZ_SCREEN[step.module];
      const got = reader ? 'reader' : doc.body.dataset.screen;
      expect({ ok, screen: got }).toEqual({ ok: true, screen: want });
      if (step.module === 'exam') expect(doc.getElementById('ex-title').textContent).toBe(step.title);
    });
  });
}
