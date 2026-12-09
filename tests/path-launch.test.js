// V13.163: a tanulási út minden lépése elindítja a körét (a modul köre a saját képernyőjén, a lecke magyarázata az olvasót
// nyitja; V13.164: a dolgozat-lépés a dolgozat lobbiját az adott dolgozattal).
// V13.167: maguk az indítások négy részben, lépésenként külön tesztben futnak (tests/path-launch-1…4.test.js, a közös rész:
// tests/harness/path-launch.js). Ez a fájl azt nézi, hogy a részek együtt minden lépést lefednek, mindegyiket pontosan
// egyszer: egy új lépés vagy fejezet így nem maradhat ki az indítási tesztből.
import { expect, it } from 'vitest';
import { PATH_STEPS, PATH_UNITS } from '../js/path/data.js';
import { pathStepsReady } from '../js/path/engine.js';
import { PATH_LAUNCH_PARTS, pathLaunchSteps } from './harness/path-launch.js';

it('a négy rész együtt a tanulási út minden lépését lefedi, mindegyiket pontosan egyszer', () => {
  const ids = PATH_LAUNCH_PARTS.flatMap(part => pathLaunchSteps(part).map(s => s.id));
  expect(ids.length).toBe(pathStepsReady().length);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toEqual(pathStepsReady().map(s => s.id));
  expect(pathStepsReady().length).toBe(PATH_STEPS.length);
});

it('a részek fejezethatárai sorban, hézag és átfedés nélkül követik egymást', () => {
  const at = id => PATH_UNITS.findIndex(u => u.id === id);
  expect(at(PATH_LAUNCH_PARTS[0].from)).toBe(0);
  expect(at(PATH_LAUNCH_PARTS.at(-1).to)).toBe(PATH_UNITS.length - 1);
  PATH_LAUNCH_PARTS.forEach((part, i) => {
    expect(at(part.from)).toBeGreaterThanOrEqual(0);
    expect(at(part.to)).toBeGreaterThanOrEqual(at(part.from));
    if (i) expect(at(part.from)).toBe(at(PATH_LAUNCH_PARTS[i - 1].to) + 1);
  });
});

it('a fejezetek pontosan a tanulási út lépéseit tartalmazzák, ugyanabban a sorrendben', () => {
  expect(PATH_UNITS.flatMap(u => u.steps)).toEqual(PATH_STEPS.map(s => s.id));
});
