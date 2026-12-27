// A valódi nyilvántartás hibátlan, és az ellenőrző a szándékosan elrontott adatot megfogja
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { checkData, checkCommits } from '../../tools/admin-check.mjs';
import { ROOT, readData } from '../../tools/admin-git.mjs';
import { parseLog } from '../../tools/admin-sync.mjs';

const fileExists = f => existsSync(ROOT + f);
const broken = change => { const d = structuredClone(readData()); change(d, id => d.tasks.find(t => t.id === id)); return checkData(d, { fileExists }).join('\n'); };

it('a nyilvántartás hibátlan', () => { expect(checkData(readData(), { fileExists })).toEqual([]); });

describe('a felhasználó kérései a valódi adatokon', () => {
  const d = readData();
  it('minden feladatnak van azonosítója, állapota, projektje és kiadási besorolása, a késznek részfeladata és tesztje is', () => {
    for (const t of d.tasks) { expect(t).toMatchObject({ id: expect.any(String), status: expect.any(String), project: expect.any(String), release: expect.any(String) }); if (t.status === 'kesz') { expect(t.subtasks.length, t.id).toBeGreaterThan(0); expect(t.tests.length, t.id).toBeGreaterThan(0); } }
  });
  it('minden spanyol feladat kizárt, és a spanyol nem kiadható', () => {
    expect(d.projects.find(p => p.id === 'spanyol').releasable).toBe(false);
    expect(d.tasks.filter(t => t.project === 'spanyol').every(t => t.release === 'kizart')).toBe(true);
  });
  it('a pilot külön döntésre vár, és egyetlen kiadás sem engedi ki', () => {
    expect(d.releases.holds.find(h => h.id === 'pilot-v178')).toMatchObject({ task: 'LL-001', paths: ['^pilot-v178/'] });
    expect(d.tasks.find(t => t.id === 'LL-001')).toMatchObject({ status: 'felretett', release: 'kulon-dontes' });
    for (const r of d.releases.releases) expect(r.exceptions?.holds || [], r.id).not.toContain('pilot-v178');
  });
});

describe('az elrontott adat megakad', () => {
  const cases = {
    'kétszer kiadott azonosító': [d => { d.tasks[1].id = d.tasks[0].id; }, 'kétszer szerepel'],
    'hibás azonosító': [(d, t) => { t('LL-045').id = 'X-1'; }, 'hibás azonosító'],
    'ismeretlen állapot': [(d, t) => { t('LL-045').status = 'majdnem'; }, 'ismeretlen status'],
    'kiadhatónak jelölt spanyol': [(d, t) => { t('LL-029').release = 'kiadhato'; }, 'nem adható ki'],
    'zárolás nélküli pilot': [d => { d.releases.holds = []; }, 'a zárolt fájlok listája eltér'],
    'kiadhatóvá tett pilot': [(d, t) => { t('LL-001').release = 'kiadhato'; }, 'a zárolt fájlok listája eltér'],
    'kész teszt nélkül': [(d, t) => { t('LL-003').tests = []; }, 'nincs teszteredménye'],
    'kész nyitott részfeladattal': [(d, t) => { t('LL-003').subtasks[0].done = false; }, 'nyitott részfeladata'],
    'kész lezárási nap nélkül': [(d, t) => { t('LL-003').closed = null; }, 'nincs lezárási napja'],
    'sikertelen CI-re hivatkozó kész feladat': [(d, t) => { d.tests.find(x => x.commit === t('LL-003').tests[0].commit).result = 'bukott'; }, 'nincs sikeres CI-eredmény'],
    'megszakított CI': [(d, t) => { d.tests.find(x => x.commit === t('LL-003').tests[0].commit).result = 'megszakitva'; }, 'nincs sikeres CI-eredmény'],
    'kész, a függősége nem': [(d, t) => { t('LL-003').dependsOn = ['LL-045']; }, 'a függősége nem'],
    'körbe érő függőség': [(d, t) => { t('LL-043').dependsOn = ['LL-045']; }, 'körbe érő függőség'],
    'blokkolt ok nélkül': [(d, t) => { delete t('HB-02').blocker; }, 'ok kell'],
    'hiányzó leírás': [(d, t) => { t('LL-010').docs = ['docs/NINCS.md']; }, 'nincs ilyen fájl'],
    'napló ismeretlen feladatról': [d => { d.worklog[0].task = 'LL-999'; }, 'ismeretlen feladat'],
    'kész, napló nélkül': [d => { d.worklog = d.worklog.filter(w => w.task !== 'LL-003'); }, 'nincs róla napló'],
    'spanyol az engedélyezettek között': [d => { d.releases.releases[0].allow.push('spanyol'); }, 'nem kiadható projekt'],
    'elindított kiadás jóváhagyás nélkül': [d => { d.releases.releases[0].approval = null; d.releases.releases[0].started = '2026-12-25'; }, 'jóváhagyás nélkül'],
    'mappára adott kivétel': [d => { d.releases.releases.at(-1).exceptions = { files: ['admin/js'], reason: 'x' }; }, 'nem pontos fájlnév'],
    'mintával adott kivétel': [d => { d.releases.releases.at(-1).exceptions = { files: ['admin/js/.*'], reason: 'x' }; }, 'nem pontos fájlnév'],
    'a nyilvántartásra adott kivétel': [d => { d.releases.releases.at(-1).exceptions = { files: ['admin/data/tasks.json'], reason: 'x' }; }, 'nem adható kivétel'],
    'spanyol szóra adott kivétel': [d => { d.releases.releases.at(-1).exceptions = { files: ['index.html'], words: ['spanyol'], reason: 'x' }; }, 'szóra nem adható'],
    'ismeretlen zárolásra adott kivétel': [d => { d.releases.releases.at(-1).exceptions = { files: ['index.html'], holds: ['nincs-ilyen'], reason: 'x' }; }, 'ismeretlen zárolás'],
    'kivétel ok nélkül': [d => { d.releases.releases.at(-1).exceptions = { files: ['index.html'] }; }, 'fájlnevek és ok kell'],
    'élesítés az első commit előtt': [d => { d.history[5].first = '2027-01-01T00:00:00Z'; }, 'az első commit nem lehet későbbi'],
    'negatív aktivitás': [d => { d.activity[0].commits = -1; }, 'nap és pozitív darabszám'],
    'kétszer szereplő nap': [d => { d.activity.push(d.activity[0]); }, 'kétszer szerepel'],
    'e-mail-cím': [(d, t) => { t('LL-003').why = 'írj a valaki@pelda.hu címre'; }, 'e-mail-cím'],
    'kulcs': [d => { d.worklog[0].summary.push('ghp_' + 'a'.repeat(36)); }, 'kulcsnak látszó']
  };
  for (const [name, [change, text]] of Object.entries(cases)) it(name, () => { expect(broken(change)).toContain(text); });
});

describe('commitok', () => {
  const d = { settings: { trailersFrom: 'aaaaaaa' }, tasks: [{ id: 'LL-001', status: 'kesz', release: 'kiadhato', commits: ['aaaaaaa'], tests: [{ source: 'ci', commit: 'aaaaaaa' }] }] };
  const c = (sha, message = '', docsOnly = false) => ({ sha, subject: sha, message, docsOnly }), yes = () => true;
  it('a kezdőpont után minden commitnak kell Feladat: sor, létező feladattal', () => {
    expect(checkCommits(d, [c('aaaaaaa'), c('bbbbbbb', 'x\n\nFeladat: LL-001')], yes)).toEqual([]);
    expect(checkCommits(d, [c('aaaaaaa'), c('bbbbbbb', 'x')], yes).join()).toContain('nincs „Feladat:” sora');
    expect(checkCommits(d, [c('aaaaaaa'), c('bbbbbbb', 'x\n\nFeladat: LL-777')], yes).join()).toContain('ismeretlen feladatra');
    expect(checkCommits(d, [c('0000000'), c('aaaaaaa')], yes).join()).toContain('nincs feladata');
  });
  it('a besorolásnak és a CI-eredménynek a commitokhoz kell illenie', () => {
    expect(checkCommits(d, [c('aaaaaaa', '', true)], yes).join()).toContain('csak leírást érintenek');
    expect(checkCommits(d, [c('aaaaaaa')], () => false).join()).toContain('nem tartalmazza ezt');
  });
});

it('a CI naplójából a sikeres, a sikertelen és a kihagyott tesztek számát olvassa ki', () => {
  expect(parseLog('\x1b[2m      Tests \x1b[22m \x1b[1m\x1b[31m2 failed\x1b[39m\x1b[22m | \x1b[32m2108 passed\x1b[39m | 1 skipped (2111)\nBöngészős ellenőrzés: 215/216 rendben\nAz app saját offline működése: 74/74 ellenőrzés rendben')).toEqual({ vitest: [2108, 2, 1], browser: [215, 1, 0], offline: [74, 0, 0] });
  expect(parseLog('      Tests  2110 passed (2110)\nBiztonsági ellenőrzés: 43/43 rendben\nFirestore-szabályok: 27/27 rendben')).toEqual({ vitest: [2110, 0, 0], security: [43, 0, 0], rules: [27, 0, 0] });
});
