// V13.148: a leckék adatai (course/<id>.json, a NihonCore tananyaga) és az indexük (course_index.js).
// Az index a leckékből generált (tools/build-course.mjs): ha egy lecke változik, az indexnek is követnie kell,
// különben az app a régi kivonattal kérné le. A furigana LexiLearn-jelölésű (漢字[かな]), a hullámvonal ～.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { indexSource, readLessons } from '../tools/build-course.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lessons = readLessons(path.join(ROOT, 'course')).map(x => x.lesson);
const ctx = { window: {}, console: { log() {} } };
vm.createContext(ctx);
for (const f of ['dekiru.js', 'dekiru2.js', 'course_index.js']) vm.runInContext(readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const get = name => vm.runInContext(`typeof ${name} !== 'undefined' ? ${name} : null`, ctx);
const INDEX = get('COURSE_INDEX');
const JA = /[぀-ヿ㐀-鿿]/;

// Minden szöveg egy leckében (útvonallal)
function strings(o, p = '', out = []) {
  if (typeof o === 'string') out.push([p, o]);
  else if (Array.isArray(o)) o.forEach((x, i) => strings(x, `${p}[${i}]`, out));
  else if (o && typeof o === 'object') Object.entries(o).forEach(([k, x]) => strings(x, `${p}.${k}`, out));
  return out;
}

describe('leckék (course/*.json)', () => {
  it('57 lecke: előkészítő, a Dekiru 48 leckéje sorban, 8 kiegészítő; a Dekiru-leckék léteznek', () => {
    expect(lessons.map(l => l.id)).toEqual(['l0', ...Array.from({ length: 48 }, (_, i) => `l${i + 1}`), ...Array.from({ length: 8 }, (_, i) => `k${i + 1}`)]);
    expect(lessons.map(l => l.no)).toEqual(Array.from({ length: 57 }, (_, i) => i));
    const book2 = new Set((get('DEKIRU_2_WORDS') || []).flatMap(w => w.lesson));
    lessons.filter(l => /^l[1-9]/.test(l.id)).forEach(l => {
      expect(l.book).toBe(l.no <= 24 ? 'Dekiru 1' : 'Dekiru 2');
      expect(l.no <= 24 ? get(`DEKIRU_L${l.no}`) : book2.has(l.no)).toBeTruthy();
    });
  });

  it('minden leckének van címe, bevezetője, párbeszéde, pontjai, kérdései; az előkészítő kivételével olvasmánya', () => {
    const bad = [];
    lessons.forEach(l => {
      const need = (ok, what) => { if (!ok) bad.push(`${l.id}: ${what}`); };
      need(l.title && l.lead && l.cando?.length && l.intro?.length, 'fejléc');
      need(l.dialogue?.lines?.length && l.dialogue.lines.every(x => x.who && JA.test(x.jp) && x.romaji && x.hu), 'párbeszéd');
      need(l.points?.length >= 3, 'pontok');
      l.points.forEach((p, i) => need(p.title && p.sub && p.pattern && p.body && p.examples?.length &&
        p.examples.every(e => JA.test(e.jp) && e.romaji && e.hu), `${i + 1}. pont`));
      need(l.quiz?.length >= 10, 'kérdések');
      l.quiz.forEach((q, i) => need(q.q && q.a && q.why && q.wrong?.length === 3 && new Set([q.a, ...q.wrong]).size === 4 &&
        (q.point === undefined || (q.point >= 1 && q.point <= l.points.length)), `${i + 1}. kérdés`));
      if (l.id !== 'l0') {
        need(l.reading?.text?.length && l.reading.questions?.length >= 3 &&
          l.reading.questions.every(q => q.q && q.a && q.wrong?.length === 3 && new Set([q.a, ...q.wrong]).size === 4), 'olvasmány');
      }
    });
    expect(bad).toEqual([]);
  });

  it('a jelölés: furigana 漢字[かな], ～ hullámvonal, a szövegben csak <b> és <i>', () => {
    const all = lessons.flatMap(l => strings(l, l.id));
    expect(all.filter(([, s]) => /\{[^|{}]+\|[^|{}]+\}/.test(s) || s.includes('〜')).map(([p]) => p)).toEqual([]);
    expect(all.filter(([, s]) => /<(?!\/?[bi]>)/.test(s)).map(([p]) => p)).toEqual([]);
    // a [ csak furiganát nyit (a magyar szövegben szögletes zárójel lehet: „[hogy]”)
    const odd = all.filter(([, s]) => /[㐀-鿿々]\[(?![ぁ-ゖー]+\])/.test(s));
    expect(odd.map(([p]) => p)).toEqual([]);
  });
});

describe('a leckék indexe (course_index.js)', () => {
  it('friss: a tools/build-course.mjs ugyanezt írná', () => {
    expect(readFileSync(path.join(ROOT, 'course_index.js'), 'utf8')).toBe(indexSource(readLessons(path.join(ROOT, 'course'))));
  });

  it('leckénként a kivonat, és a pontok a gyakorláshoz (minta, név, példák)', () => {
    expect(INDEX).toHaveLength(57);
    INDEX.forEach((m, i) => {
      expect(m.id).toBe(lessons[i].id);
      expect(m.h).toMatch(/^[0-9a-f]{10}$/);
      expect(m.points).toHaveLength(lessons[i].points.length);
      m.points.forEach(p => {
        expect(p.pattern && p.name).toBeTruthy();
        expect(p.ex.every(e => e.length === 2 && JA.test(e[0]) && e[1])).toBe(true);
      });
    });
    expect(INDEX.filter(m => m.own).map(m => m.id)).toEqual(['l0']);
    expect(new Set(INDEX.map(m => m.h)).size).toBe(57);
  });
});
