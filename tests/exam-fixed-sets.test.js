// LL-036: a meglévő 14 dolgozat kérdéssora rögzített véletlennel. Az N3 próbavizsga a közös motorba kerül (js/exam/), és a
// bevezetése a többi dolgozaton semmit sem változtathat: ugyanaz a véletlen ugyanazokat a kérdéseket adja, ugyanabban a sorrendben,
// ugyanazokkal a válaszokkal és magyarázatokkal, hanggal és hang nélkül is. A rögzített kép az N3 kódja előtt készült.
// Ha egy lecke, mondat vagy minta szándékosan változik, a kép is változik: UPDATE_GOLDEN=1 npx vitest run tests/exam-fixed-sets.test.js
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { EXAMS } from '../js/exam/data.js';
import { buildExam, examCount, examMinutes, examPlanSummary, examReviewLessons, examRunParts } from '../js/exam/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GOLDEN = path.join(ROOT, 'tests/golden/exam-sets.json');
const readJson = p => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const lessons = new Map();
const lesson = id => { if (!lessons.has(id)) { try { lessons.set(id, readJson(`course/${id}.json`)); } catch (e) { lessons.set(id, null); } } return lessons.get(id); };
const ctx = { lesson, sentences: readJson('mondat/sentences.json'), patterns: readJson('mondat/patterns.json') };
const seeded = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 24);

const sets = {};
for (const ex of EXAMS) {
  for (const audio of [true, false]) {
    const name = `${ex.id} ${audio ? 'hanggal' : 'hang nélkül'}`;
    const runs = [1, 2, 3].map(seed => buildExam(ex, ctx, { audio, rnd: seeded(seed * 97 + ex.id.charCodeAt(1)) }));
    sets[name] = {
      keys: runs[0].map(it => it.key).join(' '), // olvasható nyom: melyik kérdés változott meg
      runs: runs.map(hash), // minden mező: kérdés, válaszok sorrendje, magyarázat, rész
      lobby: hash([examCount(ex, { audio }), examMinutes(ex, { audio }), examPlanSummary(ex, { audio }), examRunParts(ex, runs[0]), examReviewLessons(ex)])
    };
  }
}

it('a 14 meglévő dolgozat rögzített véletlennel ugyanazt a kérdéssort adja, hanggal és hang nélkül', () => {
  expect(EXAMS).toHaveLength(14);
  expect(Object.keys(sets)).toHaveLength(28);
  if (process.env.UPDATE_GOLDEN) writeFileSync(GOLDEN, `${JSON.stringify(sets, null, 1)}\n`);
  const golden = JSON.parse(readFileSync(GOLDEN, 'utf8'));
  expect(Object.keys(sets)).toEqual(Object.keys(golden));
  for (const [name, set] of Object.entries(sets)) expect(set, name).toEqual(golden[name]);
});
