// V13.134: az N3 nyelvtan adatfájlja (grammar_n3.js). Témakörönként a Dekiruban nem szereplő N3
// szerkezetek: minden pontnak van mintája, neve, magyarázata és furiganás japán példája; a minták és a
// példák minden kandzsija olvasatot kap (漢字[かんじ]), a magyarázatban a japán rész kanával áll.
// Egy szerkezet sem ismétli a Dekiru leckéinek mintáit (kivéve, ahol az N3 egy másik jelentést tanít).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['course_index.js', 'grammar_n3.js']) vm.runInContext(readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const N3 = vm.runInContext('GRAMMAR_N3', ctx);
const DEKIRU = vm.runInContext('COURSE_INDEX', ctx).filter(l => !l.own); // V13.148: a leckék (az előkészítő nélkül)
const points = N3.flatMap(t => (t.points || []).map((p, i) => [`${t.id}/${i + 1}`, p]));

const RUBY = /([㐀-鿿々〆ヶ]+)\[([^\]]*)\]/g;
const KANJI = /[㐀-鿿々〆ヶ]/;
const JAPANESE = /[぀-ヿ㐀-鿿]/;
const EMOJI = /\p{Extended_Pictographic}/u;
const FIELDS = ['pattern', 'name', 'text', 'ex', 'watch'];
// Ugyanaz a forma, de az N3 a Dekiru leckéjétől eltérő jelentést tanít (ok a cél mellett; ok és eszköz a „függően”
// mellett; cél a „pedig” mellett)
const SAME_FORM_OTHER_MEANING = ['ために', 'によって', 'のに'];
// V13.148: a leckék (a NihonCore tananyaga) néhány N3 szerkezetet is tanítanak (a kiegészítő leckék és pár
// Dekiru-lecke bővebb változata); ezek mindkét helyen maradnak, az N3 témakör a saját összefüggésében mutatja
const ALSO_IN_LESSONS = ['ばあいは', 'って', 'とか', 'というのは', 'それでも'];

// A minta formái összevetéshez: olvasat helyett kana, szóköz, ～ és zárójel nélkül, a ／ mentén szétszedve
const forms = pattern => pattern.replace(RUBY, '$2').split('／').map(s => s.replace(/[\s～()（）]/g, '')).filter(Boolean);

describe('N3 nyelvtan (grammar_n3.js)', () => {
  it('témakörök egyedi azonosítóval és címmel, mindegyikben szerkezetek', () => {
    expect(N3.length).toBeGreaterThanOrEqual(3);
    expect(new Set(N3.map(t => t.id)).size).toBe(N3.length);
    N3.forEach(t => {
      expect(t.id).toMatch(/^[a-z]+$/);
      expect(typeof t.title).toBe('string');
      expect(t.points.length).toBeGreaterThanOrEqual(5);
    });
  });

  it('minden pontnak van mintája, neve, magyarázata és legalább két japán példája', () => {
    const bad = points.filter(([, p]) => Object.keys(p).some(f => !FIELDS.includes(f)) ||
      !p.pattern || !p.name || !p.text || !Array.isArray(p.ex) || p.ex.length < 2 ||
      p.ex.some(e => !Array.isArray(e) || e.length !== 2 || !JAPANESE.test(e[0]) || !e[1].trim() || JAPANESE.test(e[1])));
    expect(bad.map(([k]) => k)).toEqual([]);
  });

  it('rövid marad: minta ≤ 40, név ≤ 50, magyarázat ≤ 260, buktató ≤ 160 karakter', () => {
    const long = points.filter(([, p]) => p.pattern.length > 40 || p.name.length > 50 || p.text.length > 260 || (p.watch || '').length > 160);
    expect(long.map(([k, p]) => `${k}: ${p.text.length}/${(p.watch || '').length}`)).toEqual([]);
  });

  it('nincs emoji és gondolatjel, a mondatok ponttal zárulnak', () => {
    const texts = points.flatMap(([k, p]) => [p.name, p.text, p.watch || '', ...p.ex.flat()].map(t => [k, t]));
    expect(texts.filter(([, t]) => EMOJI.test(t) || /[—–]|--/.test(t)).map(([k]) => k)).toEqual([]);
    expect(points.filter(([, p]) => !/[.:)]$/.test(p.text) || (p.watch && !/[.:)]$/.test(p.watch))).map(([k]) => k)).toEqual([]);
    expect(points.filter(([, p]) => p.ex.some(([ja, hu]) => !/[。！？」]$/.test(ja) || !/[.!?”]$/.test(hu))).map(([k]) => k)).toEqual([]);
  });

  it('a minták és a példák minden kandzsija furiganát kap, az olvasat hiragana', () => {
    const bad = points.flatMap(([k, p]) => [p.pattern, ...p.ex.map(e => e[0])].map(t => [k, t]))
      .filter(([, t]) => KANJI.test(t.replace(RUBY, '')) || [...t.matchAll(RUBY)].some(m => !/^[ぁ-ゖー]+$/.test(m[2])) || /\[|\]/.test(t.replace(RUBY, '')));
    expect(bad.map(([k, t]) => `${k}: ${t}`)).toEqual([]);
  });

  // V13.137: a kana közvetlenül után álló latin betű elírás (ながra, でie); a magyar toldalék kötőjellel kapcsolódik
  it('nincs kana és latin betű egybeírva', () => {
    const bad = points.flatMap(([k, p]) => [p.pattern, p.name, p.text, p.watch || '', ...p.ex.flat()].map(t => [k, t]))
      .filter(([, t]) => /[぀-ヿ][A-Za-zÀ-ž]|[A-Za-zÀ-ž][぀-ヿ]/.test(t));
    expect(bad.map(([k, t]) => `${k}: ${t}`)).toEqual([]);
  });

  it('a magyar szövegben nincs kandzsi és furigana: a japán rész kanával áll', () => {
    const bad = points.filter(([, p]) => [p.name, p.text, p.watch || ''].some(t => KANJI.test(t) || /\[|\]/.test(t)));
    expect(bad.map(([k]) => k)).toEqual([]);
  });

  it('egy szerkezet sem szerepel kétszer, és nem ismétli a leckék mintáit', () => {
    const n3Forms = points.flatMap(([k, p]) => forms(p.pattern).map(f => [k, f]));
    const seen = new Map();
    const dupes = n3Forms.filter(([k, f]) => (seen.has(f) && seen.get(f) !== k) || (seen.set(f, k), false));
    expect(dupes).toEqual([]);
    const dekiru = new Set(DEKIRU.flatMap(g => g.points.flatMap(p => forms(p.pattern))));
    const overlap = n3Forms.filter(([, f]) => dekiru.has(f) && !SAME_FORM_OTHER_MEANING.includes(f) && !ALSO_IN_LESSONS.includes(f));
    expect(overlap).toEqual([]);
  });
});
