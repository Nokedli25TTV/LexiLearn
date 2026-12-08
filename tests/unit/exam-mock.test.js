// V13.165: a próbavizsgák (N5, N4) összeállítása és részei. A próbavizsga két, külön mért részből áll (nyelvtan és
// olvasás, hallás): a kérdések a részük szerint jönnek egymás után, és mindegyik a saját részének idejével fut. Hang
// nélkül a hallás rész kimarad, és a helyére nem kerül más kérdés (a kis teszteknél és a nagy dolgozatoknál viszont
// olvasós kérdés kerül a helyére). A kitöltés időkerete a benne lévő részekből adódik.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildExam, examById, examCount, examIsMock, examKindName, examMinutes, examPartMinutes, examParts, examPlanSummary, examRunMinutes, examRunParts
} from '../../js/exam/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const readJson = p => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const lessons = new Map();
const lesson = id => { if (!lessons.has(id)) { try { lessons.set(id, readJson(`course/${id}.json`)); } catch (e) { lessons.set(id, null); } } return lessons.get(id); };
const ctx = { lesson, sentences: readJson('mondat/sentences.json'), patterns: readJson('mondat/patterns.json') };
const seeded = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const countBy = (items, key) => items.reduce((m, it) => { m[key(it)] = (m[key(it)] || 0) + 1; return m; }, {});

const MOCKS = {
  n5: { total: 50, noAudio: 36, parts: [['Nyelvtan és olvasás', 40, 36], ['Hallás', 30, 14]], plan: { gram: 14, part: 10, write: 0, read: 12, listen: 14 } },
  n4: { total: 60, noAudio: 44, parts: [['Nyelvtan és olvasás', 55, 44], ['Hallás', 35, 16]], plan: { gram: 18, part: 10, write: 0, read: 16, listen: 16 } }
};

describe('Próbavizsgák: a terv és a részek', () => {
  it('N5 70 perc (40 + 30), N4 90 perc (55 + 35); hang nélkül csak az első rész marad', () => {
    for (const [id, m] of Object.entries(MOCKS)) {
      const ex = examById(id);
      expect(examIsMock(ex)).toBe(true);
      expect(examKindName(ex)).toBe('Próbavizsga');
      expect(examParts(ex).map(pt => [pt.title, pt.minutes])).toEqual(m.parts.map(([t, min]) => [t, min]));
      expect(examParts(ex, { audio: false }).map(pt => pt.title)).toEqual(['Nyelvtan és olvasás']);
      expect(examMinutes(ex)).toBe(m.parts[0][1] + m.parts[1][1]);
      expect(examMinutes(ex, { audio: false })).toBe(m.parts[0][1]);
      expect(examPartMinutes(ex, 0)).toBe(m.parts[0][1]);
      expect(examPartMinutes(ex, 1)).toBe(m.parts[1][1]);
      // a lobbi ígérete: hang nélkül a hallás kimarad, és nem kerül a helyére más kérdés
      expect(examPlanSummary(ex)).toEqual(m.plan);
      expect(examPlanSummary(ex, { audio: false })).toEqual({ ...m.plan, listen: 0 });
      expect(examCount(ex)).toBe(m.total);
      expect(examCount(ex, { audio: false })).toBe(m.noAudio);
    }
    // a részek nélküli dolgozatoknál egy rész van, a dolgozat teljes idejével
    expect(examPartMinutes(examById('t04'), 0)).toBe(30);
    expect(examPartMinutes(examById('d12'), 0)).toBe(60);
    expect(examParts(examById('t04'))).toEqual([]);
  });

  it('az összeállítás: a részek sorban, a hallás külön részben; hang nélkül hallás és pótlás nélkül', () => {
    for (const [id, m] of Object.entries(MOCKS)) {
      const ex = examById(id);
      for (let s = 1; s <= 6; s++) {
        const items = buildExam(ex, ctx, { rnd: seeded(s * 31 + id.charCodeAt(1)) });
        const where = `${id} #${s}`;
        expect(items, where).toHaveLength(m.total);
        // előbb az 1. rész (nyelvtan, partikulák, olvasás), utána a 2. (csak hallás)
        const parts = items.map(it => it.part);
        expect(parts.every((p, i) => i === 0 || p >= parts[i - 1]), where).toBe(true);
        expect(items.filter(it => it.part === 0).every(it => ['gram', 'part', 'read'].includes(it.sec)), where).toBe(true);
        expect(items.filter(it => it.part === 1).every(it => it.sec === 'listen' && it.kind === 'listen'), where).toBe(true);
        expect(countBy(items, it => it.sec), where).toEqual(Object.fromEntries(Object.entries(m.plan).filter(([, v]) => v)));
        // a mondatértés (rövid mondatok) az olvasás részhez tartozik; beírós feladat nincs
        expect(items.filter(it => it.kind === 'read').every(it => it.sec === 'read'), where).toBe(true);
        expect(items.some(it => it.type === 'typed'), where).toBe(false);
        expect(examRunParts(ex, items)).toEqual(m.parts.map(([title, minutes, count], i) => ({ i, title, minutes, count })));
        expect(examRunMinutes(ex, items)).toBe(m.parts[0][1] + m.parts[1][1]);

        const quiet = buildExam(ex, ctx, { audio: false, rnd: seeded(s * 17 + id.charCodeAt(1)) });
        expect(quiet, where).toHaveLength(m.noAudio);
        expect(quiet.some(it => it.sec === 'listen' || it.kind === 'listen' || it.part !== 0), where).toBe(false);
        expect(countBy(quiet, it => it.sec), where).toEqual(Object.fromEntries(Object.entries(m.plan).filter(([k, v]) => v && k !== 'listen')));
        expect(examRunParts(ex, quiet)).toEqual([{ i: 0, title: 'Nyelvtan és olvasás', minutes: m.parts[0][1], count: m.noAudio }]);
        expect(examRunMinutes(ex, quiet)).toBe(m.parts[0][1]);
      }
    }
  });

  it('a kis teszt hang nélkül pótolja a hallást (nem próbavizsga), és egy része van', () => {
    const t04 = examById('t04');
    const items = buildExam(t04, ctx, { audio: false, rnd: seeded(5) });
    expect(items).toHaveLength(30);
    expect(items.every(it => it.part === 0)).toBe(true);
    expect(examRunParts(t04, items)).toEqual([{ i: 0, title: '', minutes: 30, count: 30 }]);
    expect(examRunMinutes(t04, items)).toBe(30);
  });
});
