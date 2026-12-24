// A spanyol nyelvtani magyarázatok és leckefeladatok tartalmi kapuja (tools/es-lessons.mjs): a forrás hibátlan, az ellenőrző tényleg
// megfogja a hibákat, és minden feladat megoldható a válaszellenőrzéssel. A kész fájlok frissességét a spanish-words.test.js nézi.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GRAMMAR_FILE, buildLessons, checkLessons, lessonFile, readSource } from '../tools/build-es.mjs';
import { TASK_KINDS, solutionsOf } from '../tools/es-lessons.mjs';
import { SPANISH_GRAMMAR, SPANISH_LESSONS } from '../js/spanish/index.js';
import { checkExact } from '../js/spanish/check.js';

const source = readSource();
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const grammar = read(GRAMMAR_FILE);
const lessons = SPANISH_LESSONS.map(l => read(lessonFile(l.id)));
const tasks = lessons.flatMap(l => l.tasks);

describe('a forrás és a kész fájlok', () => {
  it('az ellenőrző nem talál hibát', () => { expect(checkLessons(source)).toEqual([]); });

  it('12 lecke, 12 nyelvtani elem, 139 feladat; az index minden leckét ismer', () => {
    expect(grammar.points).toHaveLength(SPANISH_GRAMMAR.count);
    expect(grammar.points.map(p => `${p.lesson} ${p.id}`)).toEqual(['1 nevmas', '1 ser', '1 me-llamo', '2 ser-de', '3 nem-szam', '3 foglalkozas', '5 tengo-anos', '7 tener', '8 birtokos', '8 kerdoszavak', '9 melleknev', '9 ar-ige']);
    expect(SPANISH_LESSONS.map(l => l.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    lessons.forEach((l, i) => expect(l).toMatchObject({ id: SPANISH_LESSONS[i].id, no: i + 1, week: i < 6 ? 1 : 2, review: 'unreviewed', title: SPANISH_LESSONS[i].title }));
    SPANISH_LESSONS.forEach((l, i) => expect(l.tasks).toBe(lessons[i].tasks.length));
    expect(tasks).toHaveLength(139);
    expect(grammar.points.every(p => p.review === 'unreviewed')).toBe(true);
    expect(readdirSync(path.dirname(lessonFile('x'))).sort()).toEqual(SPANISH_LESSONS.map(l => `${l.id}.json`)); // árva fájl nincs
  });

  it('a két hét minden modulhoz ad legalább két tízkérdéses kört, és a tanterv leckéi szerint halad', () => {
    const count = (week, ...kinds) => lessons.filter(l => l.week === week).flatMap(l => l.tasks).filter(t => kinds.includes(t.t)).length;
    [1, 2].forEach(week => expect([count(week, 'mean', 'choice'), count(week, 'order'), count(week, 'cloze', 'fix')].map(n => n >= 14)).toEqual([true, true, true]));
    const plan = readFileSync(path.join(import.meta.dirname, '../docs/SPANYOL-TANTERV.md'), 'utf8');
    lessons.forEach(l => expect(plan, l.title).toContain(`| ${l.no} | **${l.title}**<br>${l.titleHu} |`));
  });

  it('a feladatazonosítók állandók: a haladás ezekhez kötődik', () => {
    // Új feladat a lecke végére kerül; meglévő azonosító feladata nem cserélhető ki másikra
    expect(lessons.map(l => l.tasks.map(t => t.id.slice(6)).join())).toEqual(lessons.map(l => l.tasks.map((_, i) => String(i + 1).padStart(2, '0')).join()));
    expect(Object.fromEntries(['es001-04', 'es005-04', 'es008-15', 'es012-10'].map(id => [id, tasks.find(t => t.id === id).a[0]]))).toEqual({ 'es001-04': 'te', 'es005-04': 'Tengo', 'es008-15': '¿Cuál es tu apellido?', 'es012-10': 'Nuestro jefe trabaja en la oficina.' });
  });

  it('a szócsempék: írásjel nélkül, csak a név nagybetűs, és kirakható belőlük minden jó sorrend', () => {
    const tiles = id => tasks.find(t => t.id === id).tiles;
    expect(tiles('es001-10')).toEqual(['ellos', 'son', 'Pablo', 'y', 'Eva', 'es']);
    expect(tiles('es002-08')).toEqual(['Carlos', 'es', 'de', 'España', 'español']);
    expect(tasks.filter(t => t.t === 'order').every(t => t.tiles.every(x => /^[\p{L}]+$/u.test(x)))).toBe(true);
    expect(tasks.some(t => 'extra' in t || 'odd' in t)).toBe(false);
  });
});

describe('minden feladat megoldható', () => {
  const plain = s => s.normalize('NFD').replace(/(?<!n)[\u0300-\u036f]/g, '').normalize('NFC');
  it.each(tasks.filter(t => ['choice', 'cloze', 'fix'].includes(t.t)).map(t => [t.id, t]))('%s: a jó válasz jó, a rossz lehetőség rossz', (id, t) => {
    t.a.forEach(a => expect(checkExact(a.toUpperCase(), t.a), a).toMatchObject({ ok: true, kind: 'exact' }));
    t.d.forEach(d => expect(checkExact(d, t.a).ok && checkExact(d, t.a).kind === 'exact', d).toBe(false));
    if (t.t === 'fix') expect(checkExact(t.q, t.a).kind, t.q).not.toBe('exact');
    expect(checkExact(plain(t.a[0]), t.a).ok).toBe(true); // jegyzék nélkül az ékezet hiánya elfogadott
  });
  it('a rossz lehetőség ékezet nélkül sem a jó válasz', () => {
    tasks.filter(t => t.d && t.t !== 'mean').forEach(t => t.d.forEach(d => t.a.forEach(a => expect(plain(d.toLowerCase()), t.id).not.toBe(plain(a.toLowerCase())))));
  });
});

describe('az ellenőrző megfogja a hibát', () => {
  const broken = change => {
    const copy = structuredClone(source);
    const all = copy.lessonWeeks.flatMap(w => w.lessons);
    change(id => all.flatMap(l => l.tasks).find(t => t.id === id), id => copy.grammar.points.find(p => p.id === id), copy, all);
    return checkLessons(copy).join('\n');
  };
  it.each([
    ['későbbi szó a feladatban', t => { t('es001-06').q = 'Yo ___ Luis, el médico.'; }, /es001-06: még nem tanult szó: „el” \(3\. lecke\)/],
    ['ismeretlen szó a rossz lehetőségek közt', t => { t('es003-05').d[0] = 'gato'; }, /es003-05: még nem tanult szó: „gato” \(ismeretlen\)/],
    ['az -ar ige többes száma a 13. lecke előtt', t => { t('es012-05').d[0] = 'trabajan'; }, /es012-05: .*„trabajan” \(13\. lecke\)/],
    ['a névelő és a főnév nem illik össze', t => { t('es003-05').a[0] = 'el'; t('es003-05').d[0] = 'la'; }, /es003-05: „el clase” nem illik össze/],
    ['a birtokos névmás és a főnév nem illik össze', t => { t('es008-08').a[0] = 'Nuestro'; t('es008-08').d[0] = 'Nuestra'; }, /es008-08: „nuestro familia” nem illik össze/],
    ['az alany és az ige nem illik össze', t => { t('es001-06').a[0] = 'es'; t('es001-06').d[1] = 'soy'; }, /es001-06: „yo es” nem illik össze/],
    ['hiányzó magyarázat', t => { t('es002-03').why = ''; }, /es002-03: hiányzik a magyarázat/],
    ['későbbi nyelvtani elem', t => { t('es002-03').g = ['tener']; }, /es002-03: későbbi nyelvtani elem: tener/],
    ['ismétlődő azonosító', t => { t('es002-03').id = 'es002-04'; }, /es002-04: ismétlődő azonosító/],
    ['jó válasz a rosszak közt', t => { t('es002-03').d[0] = 'Dónde'; }, /es002-03: ismétlődő válasz/],
    ['kirakhatatlan másik sorrend', t => { t('es001-10').a[1] = 'Ellas son Eva y Pablo.'; }, /es001-10: a másik jó sorrend nem rakható ki/],
    ['a fölösleges csempe a mondatban is szerepel', t => { t('es001-10').extra = ['son']; }, /es001-10: a fölösleges csempe a mondatban is szerepel/],
    ['a hibás mondat jó', t => { t('es001-12').q = 'Yo soy Carmen.'; }, /es001-12: a hibás mondat a válaszok közt/],
    ['hiányzó ¿', t => { t('es001-04').q = 'Cómo ___ llamas?'; }, /es001-04: a spanyol kérdés eleje is/],
    ['felismerhető hosszú jó válasz', t => { t('es001-02').a = ['Ön, akit most látok először, Elena?']; }, /es001-02: a jó válasz a hosszáról felismerhető/],
    ['gondolatjel', t => { t('es001-02').why = 'Az usted – ön.'; }, /es001-02: gondolatjel/],
    ['HTML a szövegben', t => { t('es001-02').why = 'Az <b>usted</b>: ön.'; }, /es001-02: tiltott jel/],
    ['páratlan kapcsos zárójel', t => { t('es001-02').why = 'Az {usted: ön.'; }, /es001-02: páratlan kapcsos zárójel/],
    ['későbbi szó a nyelvtani példában', (t, p) => { p('ser').ex[0][0] = 'Soy Elena, la médica.'; }, /ser: még nem tanult szó: „la” \(3\. lecke\)/],
    ['hiányzó tipikus hiba', (t, p) => { delete p('ser').trap; p('ser').trap = []; }, /ser: hiányzó rész/],
    ['kevés feladat egy elemhez', (t, p, c, all) => { all.forEach(l => l.tasks.forEach(x => { if (l.no > 5) x.g = x.g.map(g => (g === 'tengo-anos' ? 'tener' : g)); })); all[4].tasks.splice(2, 4); }, /tengo-anos: \d feladat, legalább 6 kell/],
    ['a lecke új nyelvtana eltér', (t, p, c, all) => { all[1].grammar = []; }, /2\. lecke: a lecke új nyelvtana: ser-de/]
  ])('%s', (name, change, message) => { expect(broken(change)).toMatch(message); });

  it('minden feladattípusnak van neve, és a jó mondatok a kérdésből kiszámolhatók', () => {
    expect([...new Set(tasks.map(t => t.t))].every(t => TASK_KINDS[t])).toBe(true);
    expect(solutionsOf(tasks.find(t => t.id === 'es001-03'))).toEqual(['Hola, me llamo Ana.']);
    expect(buildLessons(source).lessons).toEqual(lessons);
  });
});
