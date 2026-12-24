// V13.178: a betöltött mentésfájl ellenőrzése (js/core/backup.js). Ami nem LexiLearn-mentés, az nem használható; a hibás
// részek kimaradnak; az ép mentés viszont betűre ugyanaz marad.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LIMITS, backupLangs, readBackup } from '../../js/core/backup.js';

const card = { due: '2026-09-29', s: 5, d: 5, last: '2026-09-14', reps: 3, lapses: 1 };
const word = (id, more) => ({ id, en: 'inu', hu: 'kutya', romaji: 'inu', tags: ['állat'], diff: 'N5', lesson: ['3', 4], bookmarked: true, stats: { streak: 2, totalCorrect: 5, totalWrong: 1, lastAttempt: 100, learnedAt: '2026-09-01', srs: card, srsRev: card }, ...more });
const file = more => ({
  _format: 'lexilearn_v10_5',
  words: { japanese: [word('a'), word('b')] },
  stats: { japanese: { globalStats: { totalSessions: 2, sessionHistory: [{ date: '2026. 09. 01. 10:00:00', correct: 3, wrong: 1, rounds: 1, duration: 60 }], studyDays: { '2026-09-01': true }, daily: { '2026-09-01': { a: 5, c: 4 } }, grammarRead: { 'l1:て-alak': true } }, dailyQuests: { date: '2026-09-01', list: [{ id: 'q1', type: 'solve', target: 5, progress: 1, title: 'Feladat' }] } } },
  playlists: { japanese: [{ id: 'p1', name: 'Saját', wordIds: ['a'] }] },
  settings: { lastMode: 'japanese', theme: 'dark', uiVersion: 13, japanese: { direction: 'hu-en', filters: { diff: ['N5'], lesson: 'all', search: '' }, selectedIds: ['a'], practiceOptions: { type: 'classic', count: 10 } } },
  ...more
});
const read = o => readBackup(typeof o === 'string' ? o : JSON.stringify(o));

describe('ép mentés', () => {
  it('változatlanul jön vissza', () => {
    const src = file(), r = read(src);
    const { _format, ...data } = src;
    expect(r).toEqual({ format: 'split', data, account: '', dropped: 0 });
  });
  it('a visszaállító lap fájlja és a régi, egy objektumos mentés is jó', () => {
    const { words, stats, playlists, settings } = file();
    const rec = read({ _format: 'lexilearn_recovery', _account: 'x', lexi_words: words, lexi_stats: stats, lexi_playlists: playlists, lexi_settings: settings });
    expect(rec).toMatchObject({ format: 'split', account: 'x', data: { words, stats, playlists, settings } });
    const old = { lastMode: 'japanese', japanese: { words: words.japanese, playlists: playlists.japanese, ...stats.japanese, direction: 'hu-en' } };
    for (const f of [old, { _format: 'lexilearn_recovery', localStorage_v5: old }]) {
      const r = read(f);
      expect(r.format).toBe('monolith');
      expect(r.data.lastMode).toBe('japanese');
      expect(r.data.japanese).toMatchObject({ words: words.japanese, playlists: playlists.japanese, ...stats.japanese, direction: 'hu-en' });
    }
  });
});

describe('nem használható fájl: null, semmit sem szabad írni', () => {
  const bad = {
    'nem JSON': 'LexiLearn', üres: '', null: 'null', szám: '5', lista: '[]', 'üres objektum': '{}', 'idegen JSON': { name: 'valami', items: [1] },
    'csak a jelölés': { _format: 'lexilearn_v10_5' }, 'csak statisztika': file({ words: undefined }), 'szavak nélkül': file({ words: { japanese: [] } }),
    'a szavak szövegként': file({ words: { japanese: 'abc' } }), 'egy mód szavai hibásak': file({ words: { japanese: [word('a')], english: 'x' } }),
    'a statisztika szövegként': file({ stats: 'y' }), 'visszaállító fájl adat nélkül': { _format: 'lexilearn_recovery', lexi_words: null }, 'csupa hibás szó': file({ words: { japanese: [null, 5, {}] } })
  };
  it.each(Object.entries(bad))('%s', (name, f) => { expect(read(f)).toBeNull(); });
  it('a határnál nagyobb fájl', () => { expect(readBackup(' '.repeat(LIMITS.file + 1))).toBeNull(); });
});

describe('hibás részek', () => {
  it('a hibás szó kimarad, és meg is számolja; a hiányzó statisztika pótlódik', () => {
    const r = read(file({ words: { japanese: [word('a'), null, 5, {}, { id: 'x', en: 'x' }, { id: 7, en: 'y', hu: 9, stats: 'z', tags: 'w' }] } }));
    expect(r.dropped).toBe(3);
    expect(r.data.words.japanese.map(w => w.id)).toEqual(['a', 'x', '7']);
    expect(r.data.words.japanese[1]).toMatchObject({ hu: '', tags: [], stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null } });
  });
  it('a rossz típusú számok, dátumok és kártyák nem jutnak tovább', () => {
    const w = read(file({ words: { japanese: [word('a', { diff: '"><b>', stats: { streak: '<b>', totalCorrect: '4', totalWrong: -2, lastAttempt: 'x', learnedAt: '<img>', srs: { ...card, s: 'x' }, srsRev: { ...card, due: '"' } } })] } })).data.words.japanese[0];
    expect(w.diff).toBe('');
    expect(w.stats).toEqual({ streak: 0, totalCorrect: 4, totalWrong: 0, lastAttempt: null });
    const g = read(file({ stats: { japanese: { globalStats: { totalSessions: '<b>', sessionHistory: 'x', studyDays: [1], daily: { '<b>': { a: 1 }, '2026-09-01': { a: '<b>' } } }, dailyQuests: { date: 5 } } } })).data.stats.japanese;
    expect(g).toEqual({ globalStats: { sessionHistory: [], studyDays: {}, daily: { '2026-09-01': { a: 0 } } }, dailyQuests: { date: '', list: [] } });
  });
  it('a szövegek hossza korlátos', () => {
    const w = read(file({ words: { japanese: [word('a', { hu: 'x'.repeat(1e5) })] } })).data.words.japanese[0];
    expect(w.hu).toHaveLength(LIMITS.text);
  });
  it('a __proto__, constructor és prototype mező sehol sem jut tovább', () => {
    const p = '"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"prototype":{"polluted":1},';
    const text = JSON.stringify(file()).replace(/\{(?=")/g, `{${p}`);
    const r = read(text), bad = [];
    const visit = (v, at) => { if (!v || typeof v !== 'object') return; Object.keys(v).forEach(k => { if (['__proto__', 'constructor', 'prototype', 'polluted'].includes(k)) bad.push(`${at}.${k}`); visit(v[k], `${at}.${k}`); }); if (!Array.isArray(v) && Object.getPrototypeOf(v) !== Object.prototype) bad.push(`${at}: idegen prototípus`); };
    visit(r.data, 'data');
    expect(bad).toEqual([]);
    expect({}.polluted).toBeUndefined();
    const { _format, ...data } = file();
    expect(r.data).toEqual(data);
  });
});

// V13.178, spanyol: a közös csoporton kívüli nyelv a fájlban a többi mód mellett áll, és külön (extra) kerül ki belőle
describe('a külön tárú nyelv (spanyol)', () => {
  const es = word('es1', { en: 'la casa', hu: 'ház', romaji: undefined, diff: 'A1' });
  const parts = { words: [es], stats: { globalStats: { totalSessions: 1, sessionHistory: [], studyDays: { '2026-09-28': true } }, dailyQuests: { date: '', list: [] } }, playlists: [], settings: { direction: 'hu-en', filters: { search: '' }, selectedIds: [], practiceOptions: { type: 'classic' } } };
  const withEs = (more = {}) => { const f = file(); Object.entries({ ...parts, ...more }).forEach(([k, v]) => { if (v !== undefined) f[k].spanish = v; }); return f; };
  const clean = JSON.parse(JSON.stringify(parts));

  it('külön kerül ki, a többi mód része ugyanaz, mint nélküle', () => {
    const r = read(withEs()), { extra, ...rest } = r;
    expect(rest).toEqual(read(file()));
    expect(extra).toEqual({ spanish: { words: { spanish: clean.words }, stats: { spanish: clean.stats }, playlists: { spanish: [] }, settings: { spanish: clean.settings } } });
    expect(backupLangs(r)).toEqual(['japán', 'spanyol']);
    expect(backupLangs(read(file()))).toEqual(['japán']);
  });
  it('a visszaállító lap fájljából is, a saját kulcsaiból', () => {
    const { words, stats, playlists, settings } = file();
    const core = { _format: 'lexilearn_recovery', lexi_words: words, lexi_stats: stats, lexi_playlists: playlists, lexi_settings: settings };
    const r = read({ ...core, lexi_es_words: { spanish: [es] }, lexi_es_stats: { spanish: parts.stats }, lexi_es_playlists: null, lexi_es_settings: { open: true, spanish: parts.settings } });
    expect(r.extra).toEqual({ spanish: { words: { spanish: clean.words }, stats: { spanish: clean.stats }, settings: { spanish: clean.settings } } });
    expect(read(core).extra).toBeUndefined();
    expect(read({ ...core, lexi_es_words: null, lexi_es_stats: null }).extra).toBeUndefined();
  });
  it('ami szerepel, de használhatatlan, attól az egész fájl az', () => {
    for (const bad of [{ words: 'abc' }, { stats: 'x' }, { stats: [] }, { playlists: 5 }]) expect(read(withEs(bad)), JSON.stringify(bad)).toBeNull();
    // Csak beállítás haladás nélkül: nem számít spanyol résznek
    expect(read(withEs({ words: undefined, stats: undefined, playlists: undefined })).extra).toBeUndefined();
  });
  it('a hibás spanyol szavak kimaradnak és beleszámítanak a kihagyottakba; a beállítás a közösbe nem kerül át', () => {
    const r = read(withEs({ words: [es, null, { en: 'x' }] }));
    expect([r.dropped, r.extra.spanish.words.spanish.length]).toEqual([2, 1]);
    expect('spanish' in r.data.settings).toBe(false);
  });
  it('a spanyol szó saját mezői: a tananyag mind a 144 szava betűre ugyanaz marad, a rossz alakú mező kimarad', () => {
    const all = JSON.parse(readFileSync(path.join(import.meta.dirname, '../../es/words.json'), 'utf8')).words
      .map(w => ({ ...w, tags: [], source: 'data_js', bookmarked: false, stats: { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null } }));
    const back = read(withEs({ words: all }));
    expect([back.dropped, back.extra.spanish.words.spanish]).toEqual([0, all]);
    const ok = { ex: { es: 'Hola.', hu: 'Szia.' }, forms: ['soy', 'eres'], alt: [{ w: 'la compu', where: 'amerikai' }, { w: 'x' }], ipa: 'ˈo.la', g: 'f' };
    const broken = { ex: { es: 5, hu: 'x' }, forms: 'soy', alt: [{ w: 'x', where: {} }], ipa: ['x'], g: { toString: 1 }, note: 7, verb: null };
    const [kept, dropped] = read(withEs({ words: [{ ...es, ...ok }, { ...es, id: 'es2', ...broken }] })).extra.spanish.words.spanish;
    expect(kept).toMatchObject(ok);
    expect(Object.keys(broken).filter(k => k in dropped)).toEqual([]);
    expect([dropped.en, dropped.hu, dropped.stats.totalCorrect]).toEqual(['la casa', 'ház', 5]);
  });
  it('a gyakorlómodulok haladása visszajön; a hibás alakú része kimarad, a többi megmarad', () => {
    const ok = { items: { 'ser|pres|1s': { c: 3, w: 1, s: 2, t: '2026-09-28' }, uj: { c: 1 } }, totals: { pres: { c: 3, w: 1 } } };
    const stats = more => ({ ...parts.stats, globalStats: { ...parts.stats.globalStats, ...more } });
    const back = more => read(withEs({ stats: stats(more) })).extra.spanish.stats.spanish.globalStats;
    expect(back({ conj: ok, grammar: ok, tasks: ok })).toMatchObject({ conj: ok, grammar: ok, tasks: ok });
    const g = back({
      conj: [1], grammar: { items: 'x', totals: { pres: 5 } },
      tasks: { items: { a: { c: '9', w: -1, s: 2, t: 'ma' }, b: null, c: { c: 2, w: 0, s: 2, t: '2026-09-28' } } }
    });
    expect('conj' in g).toBe(false);
    expect(g.grammar).toEqual({ items: {}, totals: {} });
    expect(g.tasks).toEqual({ items: { a: { s: 2 }, c: { c: 2, w: 0, s: 2, t: '2026-09-28' } }, totals: {} });
  });
  it('csak spanyolt tartalmazó fájl nem használható: a többi nyelv haladása nem veszhet el miatta', () => {
    const f = withEs();
    ['words', 'stats', 'playlists', 'settings'].forEach(k => { delete f[k].japanese; });
    expect(read(f)).toBeNull();
  });
});
