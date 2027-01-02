// LL-036: a kérdésbankos dolgozat (N3 próbavizsga) számításai (js/exam/bank.js, js/exam/n3.js): a bank kivonata, a 102 kérdés összeállítása
// típusonként a terv szerint, ismétlődés nélkül, 200 véletlen válogatással; hiányos bankból nem készül vizsga; a részek, az idő, és a
// részen belüli lépkedés segédfüggvényei. A bank a valódi (n3/bank.json), a próbahibák a másolatába kerülnek.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { bankGaps, bankPlanSummary, buildBankExam, examCleanDraft, examPartOverview, examPartRange } from '../../js/exam/bank.js';
import { examById, examCount, examIsShown, examMinutes, examParts, examRunMinutes, examRunParts, examsShown, examTally } from '../../js/exam/engine.js';
import { BANK_KINDS, EXAM_N3, N3_BANK_HASH, N3_BANK_URL } from '../../js/exam/n3.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = readFileSync(path.join(ROOT, N3_BANK_URL), 'utf8');
const BANK = JSON.parse(RAW);
const copy = () => JSON.parse(RAW);
// ismételhető véletlen (mulberry32)
const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const byId = new Map(BANK.items.map(q => [q.id, q]));

describe('a leírás', () => {
  it('a bank címében a fájl kivonata áll, és minden feladattípus le van írva', () => {
    expect(createHash('sha1').update(RAW).digest('hex').slice(0, 10)).toBe(N3_BANK_HASH);
    expect(EXAM_N3.tasks.map(t => t.type)).toEqual(Object.keys(BANK_KINDS));
    expect(EXAM_N3.tasks.reduce((s, t) => s + t.n, 0)).toBe(102);
  });
  it('rejtett: kapcsoló nélkül nincs a listában, és a mentett eredmények közé sem kerül', () => {
    expect(examById('n3')).toBe(EXAM_N3);
    expect(EXAM_N3).toMatchObject({ hidden: true, record: false, voice: false });
    expect(examIsShown(EXAM_N3)).toBe(false);
    expect(examsShown()).toHaveLength(14);
  });
  it('a három rész 30, 70 és 40 perc; a hallás nélkül 74 kérdés és 100 perc', () => {
    expect(examParts(EXAM_N3).map(p => [p.title, p.minutes])).toEqual([['Szókincs', 30], ['Nyelvtan és olvasás', 70], ['Hallás', 40]]);
    expect([examCount(EXAM_N3, { audio: true }), examMinutes(EXAM_N3, { audio: true })]).toEqual([102, 140]);
    expect([examCount(EXAM_N3, { audio: false }), examMinutes(EXAM_N3, { audio: false })]).toEqual([74, 100]);
    expect(bankPlanSummary(EXAM_N3)).toEqual({ vocab: 35, gram: 23, read: 16, listen: 28 });
  });
});

describe('az összeállítás', () => {
  it('200 véletlen vizsga mindegyike teljes, a feladatok a vizsga sorrendjében, ismétlődés nélkül', () => {
    const plan = EXAM_N3.tasks.flatMap(t => Array(t.n).fill(t.type));
    for (let s = 0; s < 200; s++) {
      const { items, sources } = buildBankExam(EXAM_N3, BANK, { rnd: seeded(s) });
      expect(items.map(it => it.kind)).toEqual(plan);
      expect(new Set(items.map(it => it.key)).size).toBe(102);
      const targets = items.map(it => byId.get(it.key).src).filter(Boolean);
      expect(new Set(targets).size).toBe(targets.length);
      // egy szöveg kérdései egymás után, a saját sorrendjükben
      const runs = items.map(it => it.source).filter((x, i, a) => x && x !== a[i - 1]);
      expect(new Set(runs).size).toBe(runs.length);
      runs.forEach(id => { const ks = items.filter(it => it.source === id).map(it => it.key); expect(ks).toEqual([...ks].sort()); });
      expect(Object.keys(sources).sort()).toEqual([...runs].sort());
    }
  });
  it('a kérdés alakja a többi dolgozatéval egyezik, a válaszok keverve, és mentés után is ugyanaz', () => {
    const { items } = buildBankExam(EXAM_N3, BANK, { rnd: seeded(7) });
    const places = new Set();
    items.forEach(it => {
      const q = byId.get(it.key);
      expect(it).toMatchObject({ type: 'choice', answer: q.a, lesson: '' });
      expect([...it.options].sort()).toEqual([q.a, ...q.wrong].sort());
      expect(new Set(it.options).size).toBe(it.options.length);
      expect(it.prompt).toBeTruthy();
      expect(it.why).toBeTruthy();
      expect(it.notes.map(n => n[0])).toEqual(q.wrong);
      expect(it.notes.every(n => n[1])).toBe(true);
      places.add(it.options.indexOf(it.answer));
    });
    expect(places.size).toBe(4); // a jó válasz nem mindig ugyanott
    expect(JSON.parse(JSON.stringify(items))).toEqual(items);
    expect(items.filter(it => it.pieces).every(it => it.kind === 'grammar_order' && it.pieces.length === 4 && it.pieces.includes(it.answer))).toBe(true);
    expect(items.filter(it => it.gap).map(it => it.gap)).toEqual([1, 2, 3, 4, 5]);
    expect(examRunParts(EXAM_N3, items).map(p => [p.title, p.count])).toEqual([['Szókincs', 35], ['Nyelvtan és olvasás', 39], ['Hallás', 28]]);
    expect(examRunMinutes(EXAM_N3, items)).toBe(140);
    const all = examTally(items.map(it => ({ sec: it.sec, lesson: it.lesson, correct: true })));
    expect(all).toMatchObject({ total: 102, correct: 102, lessons: {} });
  });
  it('a hallás nélkül a másik két rész teljes, és nincs benne hanganyag', () => {
    const { items, sources } = buildBankExam(EXAM_N3, BANK, { audio: false, rnd: seeded(3) });
    expect(items).toHaveLength(74);
    expect(items.some(it => it.sec === 'listen')).toBe(false);
    expect(Object.keys(sources).every(id => !id.startsWith('n3-l'))).toBe(true);
  });
  it('a bankot nem módosítja', () => {
    buildBankExam(EXAM_N3, BANK, { rnd: seeded(1) });
    expect(JSON.stringify(BANK)).toBe(JSON.stringify(copy()));
  });
});

describe('hiányos vagy hibás bank', () => {
  it('egyetlen hiányzó kérdés, szöveg vagy hanganyag is jelez, és nem készül vizsga', () => {
    expect(bankGaps(EXAM_N3, BANK)).toEqual([]);
    const less = copy(); less.items = less.items.filter(q => q.id !== 'n3-kr-001');
    const noText = copy(); noText.texts = noText.texts.filter(t => t.id !== 'n3-rl-001');
    const noAudio = copy(); noAudio.audio = noAudio.audio.slice(1);
    const noWrong = copy(); delete noWrong.items.find(q => q.id === 'n3-gf-001').wrong;
    expect(bankGaps(EXAM_N3, less)).toEqual([{ type: 'kanji_read', need: 8, have: 7 }]);
    expect(bankGaps(EXAM_N3, noText)).toEqual([{ type: 'read_long', need: 4, have: 0 }]);
    expect(bankGaps(EXAM_N3, noAudio)).toHaveLength(1);
    expect(bankGaps(EXAM_N3, noAudio, { audio: false })).toEqual([]);
    expect(bankGaps(EXAM_N3, noWrong)).toEqual([{ type: 'grammar_form', need: 13, have: 12 }]);
    [less, noText, noAudio, noWrong, {}, null, { items: 'x' }].forEach(b => expect(buildBankExam(EXAM_N3, b)).toBeNull());
  });
  it('bővebb bankból is ugyanannyi kérdés készül, ismétlődő célszó nélkül', () => {
    const more = copy();
    // ugyanaz a célszó két típusban: egy vizsgába csak az egyik kerülhet
    more.items.push({ ...more.items.find(q => q.id === 'n3-kr-001'), id: 'n3-kr-901', src: 'たいよう' }, { ...more.items.find(q => q.id === 'n3-kr-002'), id: 'n3-kr-902', src: 'ujszo' });
    for (let s = 0; s < 40; s++) {
      const { items } = buildBankExam(EXAM_N3, more, { rnd: seeded(s) });
      expect(items).toHaveLength(102);
      expect(items.some(it => it.key === 'n3-kr-901')).toBe(false); // a たいよう az írásmódnál kötelező: ott épp hat kérdés van
    }
  });
});

describe('lépkedés egy részen belül', () => {
  const { items } = buildBankExam(EXAM_N3, BANK, { rnd: seeded(5) });
  it('a rész határai bármelyik kérdéséből', () => {
    expect([0, 20, 34].map(i => examPartRange(items, i))).toEqual(Array(3).fill([0, 35]));
    expect([35, 73].map(i => examPartRange(items, i))).toEqual(Array(2).fill([35, 74]));
    expect(examPartRange(items, 101)).toEqual([74, 102]);
  });
  it('a mentett válaszokból csak a részhez tartozó, létező lehetőség marad', () => {
    expect(examCleanDraft(items, { 0: 1, 3: 9, 4: '2', 5: -1, 34: 3, 35: 0, x: 1 }, 0, 35)).toEqual({ 0: 1, 34: 3 });
    [null, undefined, 'x', [], 5].forEach(d => expect(examCleanDraft(items, d, 0, 35)).toEqual({}));
  });
  it('az áttekintés feladattípusonként, a részen belüli sorszámmal', () => {
    const o = examPartOverview(items, { 35: 0 }, 35, 74);
    expect(o.map(g => [g.name, g.list.length])).toEqual([['Nyelvtani alak', 13], ['Mondat összeállítása', 5], ['Szöveg hiányokkal', 5], ['Rövid szöveg', 4], ['Közepes szöveg', 6], ['Hosszú szöveg', 4], ['Tájékoztató', 2]]);
    expect(o[0].list[0]).toEqual({ i: 35, no: 1, done: true });
    expect(o.at(-1).list.at(-1)).toEqual({ i: 73, no: 39, done: false });
  });
});
