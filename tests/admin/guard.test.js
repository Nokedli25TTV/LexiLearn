// A kiadási őr: minden commit igazolást kér, és a spanyol, a fejlesztői eszköz és a külön döntésre váró fájl nem mehet ki
import { describe, it, expect } from 'vitest';
import { evaluateGuard } from '../../tools/release-guard.mjs';
import { readData } from '../../tools/admin-git.mjs';

const real = readData();
const T = (id, project, commits, o = {}) => ({ id, project, status: 'kesz', release: 'kiadhato', commits, ...o });
const data = {
  projects: real.projects,
  tasks: [T('LL-001', 'japan', ['aaaaaaa']), T('LL-002', 'spanyol', ['bbbbbbb'], { release: 'kizart' }), T('LL-003', 'kozos', ['ccccccc', 'ddddddd']), T('LL-004', 'japan', ['ppppppp'], { status: 'felretett', release: 'kulon-dontes' }), T('LL-005', 'eszkoz', [], { release: 'kizart' })],
  releases: { holds: [{ id: 'pilot-v178', title: 'pilot', task: 'LL-004', paths: ['^pilot-v178/'] }] }
};
const C = (sha, o = {}) => ({ sha, subject: `${sha} tárgya`, message: '', files: ['js/app/main.js'], ...o });
const release = { allow: ['japan', 'kozos'], ported: { eeeeeee: 'ccccccc' }, own: ['9999999'] };
const run = ({ commits = [C('aaaaaaa')], files = ['index.html', 'js/app/main.js', 'reading/n5-a.json'], words = {}, d = data, r = release } = {}) =>
  evaluateGuard({ commits, files, grep: w => (w.includes('spanyol') ? words.spanyol || [] : words.eszkoz || []), release: r, data: d });
const kinds = r => r.problems.map(p => `${p.kind} ${p.item}`);

describe('1. réteg: nyilvántartás', () => {
  it('engedélyezett projekt, átvezetett commit és a kiadás saját commitja átmegy', () => {
    const r = run({ commits: [C('aaaaaaa'), C('eeeeeee'), C('9999999'), C('8888888', { message: 'x\n\nFeladat: LL-001' })] });
    expect(r).toMatchObject({ ok: true, commits: 4 });
  });
  it('spanyol commit akkor is megakad, ha a fájljaiban nincs spanyol szó', () => {
    expect(kinds(run({ commits: [C('aaaaaaa'), C('bbbbbbb')] }))).toEqual(['tiltott-projekt bbbbbbb']);
  });
  it('jelöletlen, kézzel átvett commit megakad', () => {
    expect(kinds(run({ commits: [C('abc1234')] }))).toEqual(['feladat-nelkul abc1234']);
    expect(kinds(run({ commits: [C('abc1234', { message: 'x\n\nFeladat: LL-999' })] }))).toEqual(['feladat-nelkul abc1234']);
  });
  it('japán és spanyol feladathoz egyszerre tartozó commit megakad', () => {
    expect(kinds(run({ commits: [C('aaaaaaa', { message: 'x\n\nFeladat: LL-002' })] }))).toEqual(['tiltott-projekt aaaaaaa']);
  });
  it('le nem zárt feladat commitja megakad, akkor is, ha japán', () => {
    const d = { ...data, tasks: data.tasks.map(t => (t.id === 'LL-001' ? { ...t, status: 'teszteles' } : t)) };
    expect(kinds(run({ d }))).toEqual(['befejezetlen aaaaaaa']);
    expect(run({ d, commits: [C('aaaaaaa', { files: ['docs/HB.md'] })] }).ok).toBe(true);
  });
  it('félretett munka commitja csak akkor maradhat az előzményben, ha mást nem módosított', () => {
    expect(run({ commits: [C('ppppppp', { files: ['pilot-v178/a.txt'] })] }).ok).toBe(true);
    expect(kinds(run({ commits: [C('ppppppp', { files: ['pilot-v178/a.txt', 'js/app/main.js'] })] }))).toEqual(['zarolt-commit ppppppp']);
  });
});

describe('2. és 3. réteg: útvonal és szöveg', () => {
  it('a külön döntésre váró fájl megállítja a kiadást', () => {
    expect(kinds(run({ files: ['index.html', 'pilot-v178/src/7-n5-nikki.txt'] }))).toEqual(['zarolt-fajl pilot-v178/src/7-n5-nikki.txt']);
  });
  it('spanyol és központi fájl megáll, a hasonló nevű japán nem', () => {
    const bad = ['es/words.json', 'es-src/grammar.json', 'js/spanish/words.js', 'docs/SPANYOL-AUDIT.md', 'tools/es-ipa.mjs', 'tools/build-es.mjs', 'tests/spanish-app.test.js', 'tests/unit/answer-spanish.test.js', 'tests/harness/spanish.js', 'admin/index.html', 'admin/data/tasks.json', 'tools/admin-serve.mjs', 'tools/release-guard.mjs', 'tests/admin/guard.test.js', 'docs/FEJLESZTOI-KOZPONT.md'];
    expect(run({ files: bad }).problems.map(p => p.item).sort()).toEqual([...bad].sort());
    expect(run({ files: ['js/app/accounts.js', 'tests/reading-area.test.js', 'tools/build-reading.mjs', 'docs/OLVASMANYOK-2.md', 'course/l01.json'] }).ok).toBe(true);
  });
  it('közös fájlba átcsúszott spanyol szöveg megáll', () => {
    expect(kinds(run({ words: { spanyol: ['js/core/modes.js'] } }))).toEqual(['tiltott-szoveg js/core/modes.js']);
  });
  it('ha a spanyol egy kiadásban engedélyezett, csak a többi tiltás marad', () => {
    const r = run({ commits: [C('bbbbbbb')], files: ['es/words.json', 'admin/index.html'], words: { spanyol: ['js/core/modes.js'] }, r: { ...release, allow: ['japan', 'kozos', 'spanyol'] } });
    expect(kinds(r)).toEqual(['tiltott-fajl admin/index.html']);
  });
});

describe('szűk kivétel egy kiadásra', () => {
  // LL-006: zárolt feladat; a kivétel a panelt, a központ egy fájlját és egy szót enged
  const d = { ...data, tasks: [...data.tasks, T('LL-006', 'kozos', ['fffffff'], { release: 'kulon-dontes' })], releases: { holds: [...data.releases.holds, { id: 'belepes', title: 'belépés', task: 'LL-006', paths: ['^js/app/dev-panel\\.js$'] }] } };
  const exceptions = { files: ['admin/js/dom.js', 'js/app/dev-panel.js', 'index.html'], words: ['fejlesztői központ'], holds: ['belepes'], reason: 'próba' };
  const files = ['index.html', 'admin/js/dom.js', 'js/app/dev-panel.js'], commits = [C('fffffff', { files: ['js/app/dev-panel.js', 'js/main.js', 'admin/js/dom.js'] })];
  const go = (o = {}) => evaluateGuard({ commits, files, grep: w => (w.includes('fejlesztői központ') ? ['index.html'] : []), release: { ...release, exceptions }, data: d, ...o });
  const withEx = change => ({ release: { ...release, exceptions: { ...exceptions, ...change } } });

  it('a megnevezett fájlok és a feloldott zárolás feladata átmegy, a feladat késznek számít', () => {
    expect(go()).toMatchObject({ ok: true, problems: [], tasks: ['LL-006'] });
  });
  it('kivétel nélkül, vagyis minden más kiadásban, ugyanez megáll', () => {
    expect(kinds(go({ release }))).toEqual(['zarolt-commit fffffff', 'tiltott-fajl admin/js/dom.js', 'zarolt-fajl js/app/dev-panel.js', 'tiltott-szoveg index.html']);
  });
  it('a meg nem nevezett központi fájl megáll, akkor is, ha ugyanabban a mappában van', () => {
    expect(kinds(go({ files: [...files, 'admin/js/uj.js', 'tools/admin-sync.mjs', 'tests/admin/guard.test.js', 'docs/FEJLESZTOI-KOZPONT.md'] }))).toEqual(['admin/js/uj.js', 'tools/admin-sync.mjs', 'tests/admin/guard.test.js', 'docs/FEJLESZTOI-KOZPONT.md'].map(f => `tiltott-fajl ${f}`));
  });
  it('a nyilvántartás adata, az eszközök és az admin tesztek név szerint sem engedhetők ki', () => {
    const bad = ['admin/data/tasks.json', 'admin/data/github.json', 'admin/export/lexilearn-kozpont.html', 'admin/js/adat.json', 'tools/release-guard.mjs', 'tests/admin/guard.test.js'];
    const r = go({ files: [...files, ...bad], ...withEx({ files: [...exceptions.files, ...bad] }) });
    expect(r.problems.filter(p => p.kind === 'tiltott-fajl').map(p => p.item)).toEqual(bad);
  });
  it('a spanyolra és a pilotra nem hat: sem a fájljukra, sem a szövegükre, sem a commitjukra', () => {
    const r = go({ commits: [...commits, C('bbbbbbb'), C('ppppppp')], files: [...files, 'es/words.json', 'pilot-v178/a.txt'], ...withEx({ files: [...exceptions.files, 'es/words.json', 'pilot-v178/a.txt'], words: ['fejlesztői központ', 'spanyol'] }),
      grep: w => (w.some(x => ['spanyol', 'fejlesztői központ'].includes(x)) ? ['index.html'] : []) });
    expect(kinds(r)).toEqual(['tiltott-projekt bbbbbbb', 'zarolt-commit ppppppp', 'tiltott-fajl es/words.json', 'zarolt-fajl pilot-v178/a.txt', 'tiltott-szoveg index.html', 'folosleges-kivetel es/words.json', 'folosleges-kivetel pilot-v178/a.txt']);
  });
  it('a nyilvántartásra mutató hivatkozás a megnevezett fájlban is megáll', () => {
    expect(kinds(go({ grep: w => (w.includes('admin/data') ? ['index.html'] : []), ...withEx({ words: ['fejlesztői központ', 'admin/data'] }) }))).toEqual(['tiltott-szoveg index.html', 'folosleges-kivetel index.html']);
    expect(kinds(go({ grep: w => (w.includes('fejlesztői központ') ? ['index.html', 'js/main.js'] : []) }))).toEqual(['tiltott-szoveg js/main.js']);
  });
  it('a le nem zárt feladat a feloldott zárolással sem mehet ki', () => {
    expect(kinds(go({ data: { ...d, tasks: d.tasks.map(t => (t.id === 'LL-006' ? { ...t, status: 'folyamatban' } : t)) } }))).toEqual(['befejezetlen fffffff']);
  });
  it('a fölösleges kivétel hiba, mappa és minta nem ad kivételt', () => {
    expect(kinds(go(withEx({ files: [...exceptions.files, 'js/main.js'] })))).toEqual(['folosleges-kivetel js/main.js']);
    expect(kinds(go(withEx({ files: ['admin/', 'admin/js/.*', 'js/app/dev-panel.js', 'index.html'] })))).toEqual(['tiltott-fajl admin/js/dom.js', 'folosleges-kivetel admin/', 'folosleges-kivetel admin/js/.*']);
  });
});

it('késznek azt a feladatot veszi, amelynek minden app-commitja a jelöltben van', () => {
  expect(run({ commits: [C('aaaaaaa'), C('eeeeeee')] }).tasks).toEqual(['LL-001']);
  expect(run({ commits: [C('aaaaaaa'), C('eeeeeee'), C('ddddddd')] }).tasks).toEqual(['LL-001', 'LL-003']);
  expect(run({ commits: [C('aaaaaaa'), C('eeeeeee')], d: { ...data, docsOnly: new Set(['ddddddd']) } }).tasks).toEqual(['LL-001', 'LL-003']);
});
