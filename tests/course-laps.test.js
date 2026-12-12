// V13.173 javítás: a lecke tartalmi lapjainak kulcsai (js/features/course-laps.js) az index laps mezőjében
// (course_index.js, tools/build-course.mjs generálja). Ez a lapkövetés mércéje (lesson-status.js): csak ezek a kulcsok
// érvényesek. Mind az 57 leckén ugyanaz kell legyen, mint amit az olvasó ténylegesen kirak (buildCourseLaps, az
// Ellenőrizd magad nélkül), a gyors kérdés véletlen kiválasztásától függetlenül.
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lessonFile = id => JSON.parse(readFileSync(path.join(ROOT, 'course', `${id}.json`), 'utf8'));
const LAP_ID = /^[a-z]+(?:-[a-z]+)?(?::\d{1,2})?$/;

let api;
beforeAll(async () => { ({ api } = await bootApp()); }, 30000);

describe('a lecke lapjai az indexben', () => {
  it('mind az 57 leckénél az index lapjai = a lecke adatából számolt lapok = az olvasó tartalmi lapjai', () => {
    const keys = api.courseKeys();
    expect(keys).toHaveLength(57);
    const bad = [];
    for (const key of keys) {
      const meta = api.courseMeta(key);
      const lesson = lessonFile(meta.id);
      const laps = meta.laps;
      if (!Array.isArray(laps) || !laps.length) { bad.push(`${meta.id}: nincs laps`); continue; }
      if (!laps.every(x => LAP_ID.test(x)) || new Set(laps).size !== laps.length) bad.push(`${meta.id}: hibás vagy ismétlődő kulcs`);
      if (laps[0] !== 'overview' || laps[laps.length - 1] !== 'glance' || laps.includes('rounds')) bad.push(`${meta.id}: eleje, vége`);
      if (JSON.stringify(api.courseLapIds(lesson)) !== JSON.stringify(laps)) bad.push(`${meta.id}: course-laps ≠ index`);
      // az olvasó lapjai (a gyors kérdés kiválasztása véletlen: többször is ugyanaz a lapsor)
      for (let i = 0; i < 3; i++) {
        const built = api.buildCourseLaps(lesson);
        if (JSON.stringify(built.required) !== JSON.stringify(laps)) { bad.push(`${meta.id}: olvasó ≠ index`); break; }
        if (built.laps[built.laps.length - 1].id !== 'rounds') bad.push(`${meta.id}: az utolsó lap nem az Ellenőrizd magad`);
      }
      // minden szerkezetnek szabály- és példalapja van
      lesson.points.forEach((p, i) => { if (!laps.includes(`rule:${i}`) || !laps.includes(`examples:${i}`)) bad.push(`${meta.id}: ${i}. szerkezet`); });
    }
    expect(bad).toEqual([]);
  });

  it('a gyors kérdés léte: a lecke saját kérdése, különben egy példa legalább három másik jelentéssel', () => {
    // Az előkészítő lecke csak saját kérdéses: a 3. szerkezetéhez nincs saját kérdés, így gyors kérdés sincs
    const l0 = lessonFile('l0');
    expect(l0.ownOnly).toBe(true);
    expect(l0.quiz.some(q => q.point === 3)).toBe(false);
    expect(api.courseQuickExists(l0, 2)).toBe(false);
    expect(api.courseMeta('l0').laps).not.toContain('quick:2');
    expect(api.courseMeta('l0').laps).toContain('rule:2');
    // Saját kérdés nélkül: kell legalább három másik jelentés a lecke példáiból
    const tiny = {
      quiz: [], points: [
        { examples: [{ jp: 'あ', hu: 'a' }, { jp: 'い', hu: 'b' }] },
        { examples: [{ jp: 'う', hu: 'a' }] }
      ]
    };
    expect(api.courseQuickExists(tiny, 0)).toBe(false); // csak egy másik jelentés van (b)
    tiny.points[1].examples.push({ jp: 'え', hu: 'c' }, { jp: 'お', hu: 'd' });
    expect(api.courseQuickExists(tiny, 0)).toBe(true);
    expect(api.courseLapIds(tiny)).toEqual(['overview', 'rule:0', 'examples:0', 'quick:0', 'rule:1', 'examples:1', 'quick:1', 'glance']);
  });
});
