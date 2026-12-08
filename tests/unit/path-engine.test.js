// V13.163: a tanulási út adata és motorja (js/path/data.js, js/path/engine.js), a NihonCore útjából
// (tools/import-path.mjs). Az adat: 296 lépés 53 fejezetben, egyedi azonosítókkal, a NihonCore sorrendjében; a
// szövegek a LexiLearn tipográfiájával; a lépések a LexiLearn adatára mutatnak (leckék, minták, mondatok), és minden
// minta- és mondat-lépésből van kör. A motor: a kezdőpont (nulláról, vagy a kanát már olvasva: a „zero” lépések
// átugorva, amíg nincsenek kész), a következő lépés, a haladás, a lecke-lépés a lecke köreiből, a nem kötelező lépés,
// az alapból nyitott fejezetek és a kör rögzítése (60%, a legjobb eredmény megmarad).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PATH_STEPS, PATH_UNITS } from '../../js/path/data.js';
import {
  PATH_HIDDEN_STEPS, PATH_LEVELS, PATH_PASS, PATH_QUIZ_SCREEN, PATH_READY_MODULES, pathLessonStep, pathOpenUnits, pathRecordInto, pathStepById, pathStepState,
  pathStepsReady, pathView
} from '../../js/path/engine.js';
import { PATTERN_MODES } from '../../js/patterns/engine.js';
import { PATTERNS_URL } from '../../js/patterns/data.js';
import { SENTENCES_URL } from '../../js/sentence/data.js';
import { DIMS, filterSentences } from '../../js/sentence/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = f => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));
const SENTENCES = json(SENTENCES_URL);
const PATTERNS = json(PATTERNS_URL);
const allOn = values => Object.fromEntries(Object.keys(values).map(k => [k, true]));
const BAD = /—|!|"|\.\.\.|\p{Extended_Pictographic}/u;
const READY = pathStepsReady();
const EXAMS = ['t04', 't08', 'd12', 't16', 't20', 'd24', 'n5', 't28', 't32', 'd36', 't40', 't44', 'd48', 'n4'];
// V13.164: a dolgozatok lépései megjelennek, a próbavizsgáké (n5, n4) a V13.165-től
const SHOWN_EXAMS = EXAMS.filter(id => !['n5', 'n4'].includes(id));

describe('Tanulási út: az adat', () => {
  it('296 lépés 53 fejezetben; minden lépés pontosan egy fejezetben, az út sorrendjében', () => {
    expect(PATH_STEPS).toHaveLength(296);
    expect(PATH_UNITS).toHaveLength(53);
    expect(new Set(PATH_STEPS.map(s => s.id)).size).toBe(296);
    expect(new Set(PATH_UNITS.map(u => u.id)).size).toBe(53);
    expect(PATH_UNITS.flatMap(u => u.steps)).toEqual(PATH_STEPS.map(s => s.id));
    PATH_UNITS.forEach(u => expect(u.steps.length).toBeGreaterThan(0));
    expect(PATH_UNITS[0]).toEqual({ id: 'u-kana', kicker: 'Előkészítő', title: 'Az írás', sub: 'Kiejtés, hiragana és katakana', steps: ['l0-lesson', 'kana-hira', 'kana-kata'] });
    expect(PATH_UNITS[1].steps).toEqual(['l1-lesson', 'l1-patterns', 'first-sentences', 'l1-age', 'l1-read']);
    expect(PATH_UNITS.at(-1)).toMatchObject({ id: 'u-end', kicker: 'A Dekiru 2 után', title: 'Záró gyakorlás' });
  });

  it('a modulok, a kezdő lépések és a nem kötelező dolgozatok', () => {
    const count = {};
    PATH_STEPS.forEach(s => { count[s.module] = (count[s.module] || 0) + 1; });
    expect(count).toEqual({ lesson: 131, kana: 2, patterns: 58, sentence: 58, conj: 22, datetime: 4, masu: 3, counter: 1, listening: 2, production: 1, exam: 14 });
    expect(PATH_STEPS.filter(s => s.level === 'zero').map(s => s.id)).toEqual(['l0-lesson', 'kana-hira', 'kana-kata']);
    expect(PATH_STEPS.filter(s => s.optional).map(s => s.id)).toEqual(EXAMS);
    PATH_STEPS.filter(s => s.module === 'exam').forEach(s => { expect(s.optional).toBe(true); expect(s.exam).toBe(s.id); });
    // a dolgozatok a V13.164-től jelennek meg (a próbavizsgák a V13.165-től)
    expect(PATH_READY_MODULES.has('exam')).toBe(true);
    expect([...PATH_HIDDEN_STEPS]).toEqual(['n5', 'n4']);
    expect(READY).toHaveLength(294);
    expect(READY.filter(s => s.module === 'exam').map(s => s.id)).toEqual(SHOWN_EXAMS);
    expect(Object.keys(PATH_QUIZ_SCREEN).sort()).toEqual([...PATH_READY_MODULES].sort());
    expect(pathStepById('kana-hira')).toMatchObject({ module: 'kana', preset: { script: 'h' }, glyph: 'あ', title: 'Hiragana' });
    expect(pathStepById('nincs')).toBeNull();
    expect(pathLessonStep('l1', 'read').id).toBe('l1-read');
    expect(pathLessonStep('l1', 'listen')).toBeNull();
  });

  it('a szövegek a LexiLearn tipográfiájával (gondolatjel, felkiáltójel, egyenes idézőjel és emoji nélkül)', () => {
    PATH_STEPS.forEach(s => {
      expect(s.glyph).toMatch(/^[ぁ-んァ-ヶ一-龯々]$/u);
      expect(s.title).not.toMatch(BAD);
      expect(s.desc).not.toMatch(BAD);
      expect(s.title.trim()).toBe(s.title);
    });
    PATH_UNITS.forEach(u => [u.kicker, u.title, u.sub].forEach(t => expect(t).not.toMatch(BAD)));
    expect(pathStepById('l10-compare').title).toBe('Melyik? Hasonlítsd össze');
    expect(pathStepById('l46-let').title).toBe('Hadd csináljam');
  });

  it('a lecke-lépések a LexiLearn leckéire mutatnak (az olvasás körénél van olvasmány)', () => {
    const lessons = PATH_STEPS.filter(s => s.module === 'lesson');
    expect(new Set(lessons.map(s => s.round))).toEqual(new Set(['check', 'read', 'listen']));
    lessons.forEach(s => {
      const file = `course/${s.lesson}.json`;
      expect(existsSync(path.join(ROOT, file)), file).toBe(true);
      if (s.round === 'read') {
        const l = json(file);
        expect(l.reading?.text?.length, s.id).toBeGreaterThan(0);
        expect(l.reading.questions.length, s.id).toBeGreaterThanOrEqual(3);
      }
    });
    // leckénként és körönként legfeljebb egy lépés (a kör eredménye ennek a lépésnek számít)
    const keys = lessons.map(s => `${s.lesson}/${s.round}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('minden minta-lépés létező mintákra mutat, és a módja a modulé', () => {
    const ids = new Set(PATTERNS.map(p => p.id));
    const steps = PATH_STEPS.filter(s => s.module === 'patterns');
    steps.forEach(s => {
      expect(PATTERN_MODES[s.preset.mode], s.id).toBeTruthy();
      (s.preset.patterns || []).forEach(id => expect(ids.has(id), `${s.id}: ${id}`).toBe(true));
    });
    // a két összefoglaló lépés a saját szűrőkkel fut (csak a mód kötött)
    expect(steps.filter(s => !s.preset.patterns).map(s => s.id)).toEqual(['patterns', 'final-cloze']);
  });

  it('minden mondat-lépésből van kör (a lépés szűrőjével, minden funkció, idő és stílus mellett)', () => {
    const all = { fn: allOn(DIMS.fn.values), tense: allOn(DIMS.tense.values), reg: allOn(DIMS.reg.values) };
    const ids = new Set(SENTENCES.map(s => s.id));
    PATH_STEPS.filter(s => s.module === 'sentence').forEach(s => {
      const p = s.preset;
      (p.ids || []).forEach(id => expect(ids.has(id), `${s.id}: ${id}`).toBe(true));
      const pool = filterSentences(SENTENCES, { level: p.level, mode: p.mode, step: p, ...all });
      expect(pool.length, s.id).toBeGreaterThan(0);
      if (p.ids) expect(pool.every(x => p.ids.includes(x.id)), s.id).toBe(true);
    });
  });
});

describe('Tanulási út: a motor', () => {
  const store = (level, steps = {}) => ({ level, steps });

  it('kezdőpont nélkül, és nulláról: minden kötelező lépés számít, az első a magyarázat', () => {
    for (const st of [undefined, store('zero')]) {
      const v = pathView(st, {});
      expect(v.level).toBe(st ? 'zero' : null);
      expect(v.total).toBe(282);
      expect(v.doneCount).toBe(0);
      expect(v.next.step.id).toBe('l0-lesson');
      expect(v.nextNo).toBe(1);
      expect(v.rows.some(r => r.skipped)).toBe(false);
      expect(v.units).toHaveLength(PATH_UNITS.filter(u => u.steps.some(id => pathStepById(id).module !== 'exam')).length);
      expect(v.units[0]).toMatchObject({ total: 3, done: 0, hasNext: true });
    }
    expect(Object.keys(PATH_LEVELS)).toEqual(['zero', 'kana']);
  });

  it('a kanát már olvasva: az írás lépései átugorva (a kész kana-lépés viszont számít)', () => {
    let v = pathView(store('kana'), {});
    expect(v.total).toBe(279);
    expect(v.next.step.id).toBe('l1-lesson');
    expect(v.nextNo).toBe(1);
    expect(v.rows.filter(r => r.skipped).map(r => r.step.id)).toEqual(['l0-lesson', 'kana-hira', 'kana-kata']);
    expect(v.units[0]).toMatchObject({ total: 0, done: 0, hasNext: false });
    v = pathView(store('kana', { 'kana-hira': { best: 0.9, done: true, t: '2026-09-27' } }), {});
    expect(v.total).toBe(280);
    expect(v.doneCount).toBe(1);
    expect(v.rows.find(r => r.step.id === 'kana-hira')).toMatchObject({ done: true, best: 0.9, skipped: false });
  });

  it('a lecke-lépés a lecke köreiből jön (bárhonnan indult a kör); a következő az első kész nélküli lépés', () => {
    const rounds = { l1: { check: { best: 80, passed: true }, read: { best: 50, passed: false } } };
    const v = pathView(store('kana', { 'l1-patterns': { best: 0.75, done: true, t: '2026-09-27' } }), rounds);
    const row = id => v.rows.find(r => r.step.id === id);
    expect(row('l1-lesson')).toMatchObject({ done: true, best: 0.8 });
    expect(row('l1-read')).toMatchObject({ done: false, best: 0.5 });
    expect(row('l1-patterns')).toMatchObject({ done: true, best: 0.75 });
    expect(v.next.step.id).toBe('first-sentences');
    expect(v.nextNo).toBe(3);
    expect(v.doneCount).toBe(2);
    expect(v.units[1]).toMatchObject({ total: 5, done: 2, hasNext: true });
    expect(pathStepState(pathStepById('l2-lesson'), null, null)).toEqual({ done: false, best: null });
  });

  it('a nem kötelező lépés nem állítja meg az utat, és nem számít bele a haladásba', () => {
    const ready = new Set([...PATH_READY_MODULES, 'exam']);
    const v = pathView(store('zero'), {}, ready);
    expect(v.rows).toHaveLength(294);
    expect(v.total).toBe(282);
    expect(v.rows.filter(r => r.optional).map(r => r.step.id)).toEqual(SHOWN_EXAMS);
    // minden kötelező kész: a dolgozat nem következő lépés, az út kész
    const done = Object.fromEntries(PATH_STEPS.filter(s => s.module !== 'lesson').map(s => [s.id, { best: 1, done: true }]));
    const rounds = {};
    PATH_STEPS.filter(s => s.module === 'lesson').forEach(s => { (rounds[s.lesson] ||= {})[s.round] = { best: 100, passed: true }; });
    delete done.t04;
    const fin = pathView(store('zero', done), rounds, ready);
    expect(fin.next).toBeNull();
    expect(fin.nextNo).toBe(0);
    expect(fin.doneCount).toBe(282);
    expect(fin.rows.find(r => r.step.id === 't04')).toMatchObject({ done: false, optional: true });
    // kész úton az utolsó fejezet van nyitva
    expect([...pathOpenUnits(fin)]).toEqual(['u-end']);
  });

  it('alapból nyitott fejezetek: ahol tartasz, és az utána következő kettő', () => {
    expect([...pathOpenUnits(pathView(store('zero'), {}))]).toEqual(['u-kana', 'u-l1', 'u-l2']);
    expect([...pathOpenUnits(pathView(store('kana'), {}))]).toEqual(['u-l1', 'u-l2', 'u-l3']);
    expect([...pathOpenUnits(pathView(store('kana'), {}), 0)]).toEqual(['u-l1']);
  });

  it('a kör rögzítése: 60%-tól kész, a legjobb eredmény marad, a kész lépés kész marad', () => {
    expect(PATH_PASS).toBe(0.6);
    const s = { level: 'zero' };
    expect(pathRecordInto(s, 'l1-patterns', 0.5, '2026-09-25')).toEqual({ wasDone: false, done: false, passed: false, best: 0.5 });
    expect(s.steps['l1-patterns']).toEqual({ best: 0.5, done: false, t: '2026-09-25' });
    expect(pathRecordInto(s, 'l1-patterns', 0.6, '2026-09-26')).toEqual({ wasDone: false, done: true, passed: true, best: 0.6 });
    expect(pathRecordInto(s, 'l1-patterns', 0.25, '2026-09-27')).toEqual({ wasDone: true, done: true, passed: false, best: 0.6 });
    expect(s.steps['l1-patterns']).toEqual({ best: 0.6, done: true, t: '2026-09-27' });
    expect(pathRecordInto(s, 'l1-patterns', 1, '2026-09-27')).toEqual({ wasDone: true, done: true, passed: true, best: 1 });
  });
});
