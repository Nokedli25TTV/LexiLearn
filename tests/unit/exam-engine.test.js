// V13.164: a dolgozatok adata és motorja (js/exam/data.js, js/exam/engine.js), a NihonCore dolgozataiból
// (tools/import-exams.mjs). Az adat: 8 kis teszt, 4 nagy dolgozat, 2 próbavizsga (a V13.165-től látszanak), a
// tanulási út lépéseivel egyező azonosítókkal. A motor: az ismétlés leckéi, a terv szerinti kérdésszám (hanggal és
// hang nélkül), a kérdések a LexiLearn adatából (minden dolgozatnál a teljes kérdésszám, érvényes válaszlehetőségekkel,
// ismétlődés nélkül, kb. 80% a saját leckékből), a beírt válasz ellenőrzése (kana, romaji, kanji, változat, kiejtés
// szerinti partikula), a mondat-puzzle, a romaji kijelzés, az összesítés és a kitöltések tára.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EXAMS } from '../../js/exam/data.js';
import {
  EXAM_HIDDEN, EXAM_LESSON_ORDER, EXAM_MAX_ATTEMPTS, EXAM_PLAN, EXAM_SECTIONS, buildExam, examAttemptsInOrder, examById, examCheckPuzzle, examCheckTyped, examCount,
  examInputKana, examMinutes, examOptionRomaji, examPlanSummary, examPushAttempt, examReviewLessons, examRomaji, examsShown, examTally,
  examTrendText, examWeakLessons
} from '../../js/exam/engine.js';
import { PATH_STEPS } from '../../js/path/data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const readJson = p => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const lessons = new Map();
const lesson = id => { if (!lessons.has(id)) { try { lessons.set(id, readJson(`course/${id}.json`)); } catch (e) { lessons.set(id, null); } } return lessons.get(id); };
const ctx = { lesson, sentences: readJson('mondat/sentences.json'), patterns: readJson('mondat/patterns.json') };
// ismételhető véletlen (mulberry32)
const seeded = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

describe('Dolgozatok: az adat', () => {
  it('14 dolgozat a NihonCore-ból, a tanulási út lépéseivel', () => {
    expect(EXAMS.map(e => e.id)).toEqual(['t04', 't08', 'd12', 't16', 't20', 'd24', 't28', 't32', 'd36', 't40', 't44', 'd48', 'n5', 'n4']);
    expect(EXAMS.filter(e => e.kind === 'quick')).toHaveLength(8);
    expect(EXAMS.filter(e => e.kind === 'big')).toHaveLength(4);
    expect(EXAMS.filter(e => e.kind === 'mock')).toHaveLength(2);
    const pathExams = PATH_STEPS.filter(s => s.module === 'exam').map(s => s.exam);
    expect([...pathExams].sort()).toEqual(EXAMS.map(e => e.id).sort());
    EXAMS.forEach(e => {
      expect(e.lessons.every(id => lesson(id))).toBe(true);
      expect(`${e.title} ${e.desc}`).not.toMatch(/—|!|"/);
      expect(e.glyph).toBe(e.kind === 'quick' ? '試' : e.kind === 'big' ? '験' : '模');
      expect(e.lessons).toHaveLength(e.kind === 'quick' ? 4 : e.kind === 'big' ? 12 : 28);
    });
    expect(examById('t04')).toMatchObject({ title: '1. teszt: 1–4. lecke', lessons: ['l1', 'l2', 'l3', 'l4'] });
    expect(examById('n5')).toMatchObject({ level: 'N5', plan: { quiz: 10, listen: 14 }, parts: [{ minutes: 40 }, { minutes: 30, secs: ['listen'] }] });
    expect(examById('nincs')).toBeNull();
    // a próbavizsgák a V13.165-től látszanak: nincs rejtett dolgozat
    expect([...EXAM_HIDDEN]).toEqual([]);
    expect(examsShown().map(e => e.id)).toEqual(['t04', 't08', 'd12', 't16', 't20', 'd24', 't28', 't32', 'd36', 't40', 't44', 'd48', 'n5', 'n4']);
  });

  it('az ismétlés leckéi: a tanulási úton a dolgozat első leckéje előttiek, az előkészítő és a saját leckék nélkül', () => {
    expect(EXAM_LESSON_ORDER[0]).toBe('l0');
    expect(EXAM_LESSON_ORDER).toContain('l48');
    expect(examReviewLessons(examById('t04'))).toEqual([]);
    expect(examReviewLessons(examById('d12'))).toEqual([]);
    expect(examReviewLessons(examById('t08'))).toEqual(EXAM_LESSON_ORDER.slice(1, EXAM_LESSON_ORDER.indexOf('l5')));
    expect(examReviewLessons(examById('t08'))).toEqual(expect.arrayContaining(['l1', 'l2', 'l3', 'l4']));
    const d48 = examReviewLessons(examById('d48'));
    expect(d48).toContain('l36');
    expect(d48).not.toContain('l37');
    expect(d48).not.toContain('l0');
  });
});

describe('Dolgozatok: a terv és az összeállítás', () => {
  it('a terv: kis teszt 30, nagy dolgozat 60 kérdés; hang nélkül a hallás helyén olvasós kérdés', () => {
    expect(Object.values(EXAM_PLAN.quick).reduce((a, b) => a + b, 0)).toBe(30);
    expect(Object.values(EXAM_PLAN.big).reduce((a, b) => a + b, 0)).toBe(60);
    const t04 = examById('t04');
    expect(examPlanSummary(t04)).toEqual({ gram: 11, part: 7, write: 5, read: 4, listen: 3 });
    expect(examPlanSummary(t04, { audio: false })).toEqual({ gram: 14, part: 7, write: 5, read: 4, listen: 0 });
    expect(examPlanSummary(t04, { passages: false })).toEqual({ gram: 15, part: 7, write: 5, read: 0, listen: 3 });
    expect(examCount(t04)).toBe(30);
    expect(examCount(examById('d12'))).toBe(60);
    expect(examCount(examById('d12'), { audio: false })).toBe(60);
    expect(examMinutes(t04)).toBe(30);
    expect(examMinutes(examById('d24'))).toBe(60);
    expect(examMinutes(examById('n5'))).toBe(70);
    expect(examMinutes(examById('n5'), { audio: false })).toBe(40);
  });

  it('minden dolgozat a teljes kérdésszámot adja a LexiLearn adatából, érvényes elemekkel', () => {
    for (const ex of examsShown()) {
      for (const audio of [true, false]) {
        const items = buildExam(ex, ctx, { audio, rnd: seeded(ex.id.charCodeAt(1) * 7 + (audio ? 1 : 2)) });
        const where = `${ex.id} ${audio ? 'hanggal' : 'hang nélkül'}`;
        expect(items.length, where).toBe(examCount(ex, { audio }));
        expect(new Set(items.map(it => it.key)).size, where).toBe(items.length);
        // a részek sorrendje: nyelvtan, partikulák, beírás, olvasás, hallás
        const secs = items.map(it => Object.keys(EXAM_SECTIONS).indexOf(it.sec));
        expect(secs.every((s, i) => s >= 0 && (i === 0 || s >= secs[i - 1])), where).toBe(true);
        if (!audio) expect(items.some(it => it.sec === 'listen'), where).toBe(false);
        items.forEach(it => {
          expect(it.prompt, where).toBeTruthy();
          // a saját kérdésszövegek (a lecke kvízéé és az olvasmányé a lecke adatából jön)
          if (!['quiz', 'passage'].includes(it.kind)) expect(it.prompt).not.toMatch(/!|—/);
          if (it.type === 'choice') {
            expect(it.options.length, `${where} ${it.key}`).toBeGreaterThanOrEqual(3);
            expect(it.options).toContain(it.answer);
            expect(new Set(it.options).size).toBe(it.options.length);
          } else if (it.type === 'typed') {
            expect(it.answerKana, `${where} ${it.key}`).toBeTruthy();
            expect(examCheckTyped(it, it.answerKana).ok, `${where} ${it.key}`).toBe(true);
          } else {
            expect(it.tokens.length).toBeGreaterThanOrEqual(4);
            expect(examCheckPuzzle(it, it.tokens.map((_, i) => i))).toBe(true);
          }
          // az elemek egyszerű adatok: mentés és folytatás után is használhatók
          expect(JSON.parse(JSON.stringify(it))).toEqual(it);
        });
        // az olvasásértés kérdései a szövegük szerint együtt
        const reads = items.filter(it => it.kind === 'passage').map(it => it.lesson);
        reads.forEach((l, i) => { if (i > 0 && l !== reads[i - 1]) expect(reads.slice(i).includes(reads[i - 1])).toBe(false); });
      }
    }
  });

  it('a kérdések kb. 80%-a a dolgozat saját leckéiből, a többi a korábbiakból', () => {
    for (const id of ['t08', 't16', 'd24', 'd48']) {
      const ex = examById(id);
      const items = buildExam(ex, ctx, { rnd: seeded(42) });
      const tagged = items.filter(it => it.lesson);
      const own = tagged.filter(it => ex.lessons.includes(it.lesson)).length;
      const rev = tagged.filter(it => examReviewLessons(ex).includes(it.lesson)).length;
      expect(own + rev).toBe(tagged.length);
      expect(own / tagged.length, id).toBeGreaterThan(0.65);
      expect(rev, id).toBeGreaterThan(0);
    }
    // az első teszt csak a saját leckéiből
    const t04 = buildExam(examById('t04'), ctx, { rnd: seeded(1) });
    expect(t04.filter(it => it.lesson).every(it => ['l1', 'l2', 'l3', 'l4'].includes(it.lesson))).toBe(true);
  });

  it('a kérdéstípusok: minden típus előjön, a ragozás a tanult alakokból', () => {
    const d24 = buildExam(examById('d24'), ctx, { rnd: seeded(7) });
    const kinds = new Set(d24.map(it => it.kind));
    ['quiz', 'read', 'listen', 'pattern', 'cloze', 'particle', 'puzzle', 'conj', 'passage'].forEach(k => expect(kinds.has(k), k).toBe(true));
    const conj = d24.filter(it => it.kind === 'conj');
    expect(conj).toHaveLength(6);
    conj.forEach(it => {
      expect(it.word.kana).toBeTruthy();
      expect(it.formName).toBeTruthy();
      expect(it.why).toBeTruthy();
      expect(it.prompt).toMatch(/^Ragozd (az igét|a melléknevet)\.$/);
    });
    const pat = d24.find(it => it.kind === 'pattern');
    expect(pat.cloze).toHaveLength(2);
    expect(pat.fill).toBeTruthy();
    const par = d24.find(it => it.kind === 'particle');
    expect(par.tokens[par.blank].jp).toBe(par.answer);
    expect(par.why).toMatch(new RegExp(`^${par.answer}: `));
    const listen = d24.find(it => it.kind === 'listen');
    expect(listen.say).not.toMatch(/\[|\s/);
  });
});

describe('Dolgozatok: a válasz', () => {
  it('a beírt válasz: kana, romaji, kanjis alak, változat; a hibás nem', () => {
    const conj = { type: 'typed', answerKana: 'たべて', answerAlts: ['たべて', '食べて'], answerShow: 'たべて' };
    expect(examCheckTyped(conj, 'たべて').ok).toBe(true);
    expect(examCheckTyped(conj, 'tabete').ok).toBe(true);
    expect(examCheckTyped(conj, ' Tabete ').ok).toBe(true);
    expect(examCheckTyped(conj, '食べて').ok).toBe(true);
    expect(examCheckTyped(conj, 'タベテ').ok).toBe(true);
    expect(examCheckTyped(conj, 'tabeta').ok).toBe(false);
    expect(examCheckTyped(conj, '').ok).toBe(false);
    expect(examCheckTyped(conj, 'tabete').shown).toBe('たべて');
    const neg = { type: 'typed', answerKana: 'しずかではありません', answerAlts: ['しずかではありません', 'しずかじゃありません'] };
    expect(examCheckTyped(neg, 'shizuka dewa arimasen').ok).toBe(true);
    expect(examCheckTyped(neg, 'shizuka ja arimasen').ok).toBe(true);
    // a kiejtés szerint írt partikula is jó (wa, e, o)
    const cloze = { type: 'typed', answerKana: 'は', answerAlts: [] };
    expect(examCheckTyped(cloze, 'wa').ok).toBe(true);
    expect(examCheckTyped({ type: 'typed', answerKana: 'へ' }, 'e').ok).toBe(true);
    expect(examInputKana('nihongo')).toBe('にほんご');
    expect(examInputKana('日本')).toBe('日本');
  });

  it('a romaji a kijelzéshez és a lehetőségek alatt', () => {
    expect(examRomaji('たべて')).toBe('tabete');
    expect(examRomaji('がっこう')).toBe('gakkou');
    expect(examRomaji('きょう')).toBe('kyou');
    expect(examRomaji('ちょっと')).toBe('chotto');
    expect(examRomaji('コーヒー')).toBe('koohii');
    expect(examRomaji('は')).toBe('ha');
    expect(examRomaji('は', { particle: true })).toBe('wa');
    expect(examRomaji('を', { particle: true })).toBe('o');
    expect(examOptionRomaji({ kind: 'particle' }, 'を')).toBe('wo');
    expect(examOptionRomaji({ kind: 'quiz' }, 'います')).toBe('imasu');
    expect(examOptionRomaji({ kind: 'quiz' }, '学生です')).toBe('');
    expect(examOptionRomaji({ kind: 'read' }, 'Diák vagyok.')).toBe('');
  });
});

describe('Dolgozatok: az eredmény és a kitöltések', () => {
  it('összesítés részenként és leckénként, a gyenge leckék, a változás', () => {
    const r = (sec, lessonId, correct) => ({ sec, lesson: lessonId, correct });
    const t = examTally([r('gram', 'l1', true), r('gram', 'l1', false), r('gram', 'l2', false), r('gram', 'l2', false), r('write', '', true), r('read', 'l2', true)]);
    expect(t).toEqual({ total: 6, correct: 3, sections: { gram: [1, 4], write: [1, 1], read: [1, 1] }, lessons: { l1: [1, 2], l2: [1, 3] } });
    expect(examWeakLessons({ l2: [1, 3], l1: [1, 2], l3: [0, 1], l4: [2, 2] })).toEqual(['l1', 'l2']);
    const att = (c, t2) => ({ correct: c, total: t2 });
    expect(examTrendText([att(15, 30)])).toBe('');
    expect(examTrendText([att(15, 30), att(24, 30)])).toBe('Az első kitöltés óta +30 százalékpont.');
    expect(examTrendText([att(24, 30), att(15, 30)])).toBe('Az első kitöltésed 80% volt, a legutóbbi 50%.');
    expect(examTrendText([att(15, 30), att(15, 30)])).toBe('Az első és a legutóbbi kitöltésed egyformán 50%.');
  });

  it('a kitöltések tára legfeljebb 200 elemű, a legrégebbiek esnek ki', () => {
    expect(EXAM_MAX_ATTEMPTS).toBe(200);
    let list = null;
    for (let i = 0; i < 205; i++) list = examPushAttempt(list, { id: i });
    expect(list).toHaveLength(200);
    expect(list[0].id).toBe(5);
    expect(list.at(-1).id).toBe(204);
    const before = [{ id: 'a' }];
    expect(examPushAttempt(before, { id: 'b' })).toEqual([{ id: 'a' }, { id: 'b' }]);
    expect(before).toHaveLength(1);
  });

  // V13.178: két eszköz összefésülése után a másik eszköz (akár régebbi) kitöltései a helyiek után állnak
  it('rendezetlen listából is a legrégebbiek esnek ki, az új akkor is bekerül, ha az eszköz órája késik; a sorrend és az eredeti lista marad', () => {
    const list = [{ id: 'dec1', ts: 50 }, { id: 'dec2', ts: 60 }, { id: 'okt1', ts: 10 }, { id: 'okt2', ts: 20 }];
    const ids = l => l.map(a => a.id);
    expect(ids(examPushAttempt(list, { id: 'uj', ts: 70 }, 4))).toEqual(['dec1', 'dec2', 'okt2', 'uj']);
    expect(ids(examPushAttempt(list, { id: 'uj', ts: 70 }, 3))).toEqual(['dec1', 'dec2', 'uj']);
    expect(ids(examPushAttempt(list, { id: 'uj', ts: 1 }, 4))).toEqual(['dec1', 'dec2', 'okt2', 'uj']);
    expect(ids(examPushAttempt(list, { id: 'uj', ts: 70 }, 5))).toEqual(['dec1', 'dec2', 'okt1', 'okt2', 'uj']);
    expect(ids(list)).toEqual(['dec1', 'dec2', 'okt1', 'okt2']);
  });

  it('a kitöltések időrendben, a hibás elemek nélkül; az eredeti lista nem változik', () => {
    const list = [{ exam: 't04', total: 30, ts: 3 }, null, { exam: 'n5', total: 50, ts: 1 }, { exam: 't04', ts: 2 }, { exam: 't08', total: 30 }];
    expect(examAttemptsInOrder(list).map(a => [a.exam, a.ts])).toEqual([['t08', undefined], ['n5', 1], ['t04', 3]]);
    expect(list.map(a => a?.ts)).toEqual([3, undefined, 1, 2, undefined]);
    expect(examAttemptsInOrder(undefined)).toEqual([]);
    expect(examAttemptsInOrder({})).toEqual([]);
  });
});
