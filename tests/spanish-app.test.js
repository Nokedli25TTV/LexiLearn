// A bekapcsolt spanyol nyelv a futó appban: választható, minden képernyője működik a letöltött tananyaggal, a haladása, a konzisztenciája, a napi feladatai és a mentése külön él a többi nyelvétől.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { WORDS, bootSpanish, coreKeys, copy, esKeys, esStats, esWord, modeNow, until, used, wait } from './harness/spanish.js';

const DAY = '2026-09-29'; // a teszt mai napja
const days = (...keys) => Object.fromEntries(keys.map(k => [k, true]));
let api, win, es, doc, dump;
const $ = id => doc.getElementById(id);
const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  ({ api, win, es } = await bootSpanish({ cloud: false }));
  doc = win.document;
  dump = () => win.localforage.__dump();
}, 60000);

describe('választás és képernyők', () => {
  it('a nyelvválasztó harmadik sora, a saját zászlójával és területével', async () => {
    api.openLangSheet();
    const rows = [...doc.querySelectorAll('#lang-sheet-list .nav-lang')];
    expect(rows.map(b => text(b.querySelector('.nav-lang-name')))).toEqual(['Angol', 'Japán', 'Spanyol']);
    expect(rows[2].querySelector('use').getAttribute('href')).toBe('#flag-es');
    expect(doc.querySelector('symbol#flag-es')).not.toBeNull();
    api.chooseLang('spanish');
    expect(await modeNow()).toBe('spanish');
    expect($('lang-pick').getAttribute('aria-label')).toBe('Nyelv: Spanyol. Nyelv választása');
    expect($('area-pick').dataset.area).toBe('spanish');
    expect(await until(() => api.contentState() === 'ready', 3000)).toBe(true);
    expect(es.words.map(w => w.id)).toEqual(WORDS.map(w => w.id));
  });

  it('minden képernyő hiba nélkül megnyílik a spanyol szavakkal', () => {
    const errors = vi.spyOn(console, 'error');
    for (const screen of ['home', 'dashboard', 'modules', 'stats', 'profile', 'week', 'goal']) expect(() => win.showScreen(screen), screen).not.toThrow();
    win.showScreen('home');
    expect(text($('home-actions'))).toMatch(/^Új szavak tanulása \d+ szó · kb\. \d+ perc · Spanyol 1\. lecke/);
    expect($('home-goal').hidden).toBe(false);
    win.showScreen('dashboard');
    expect(doc.querySelectorAll('#word-list .word-row')).toHaveLength(120); // az első lap a 144-ből
    const names = [...doc.querySelectorAll('#word-list .word-src')].map(text);
    expect(names.slice(0, 4)).toEqual(['el abogado', 'la abuela', 'el abuelo', 'el acento']); // betűrend a névelő és a ¿ jel nélkül
    expect(names.indexOf('¿cómo se dice…?')).toBeGreaterThan(20);
    expect(doc.querySelector('#word-list .word-src').getAttribute('lang')).toBe('es');
    expect([...doc.querySelectorAll('#dock-settings [aria-labelledby="dock-dir-label"] button')].map(text)).toEqual(['Spanyol → magyar', 'Magyar → spanyol']);
    // A mondatnézet a szó saját példáját mutatja, benne a szót kiemelve
    win.switchViewTab('sentences');
    const card = [...doc.querySelectorAll('#sentence-list .sent-card')].find(c => text(c.querySelector('.sent-word')) === 'adiós');
    expect(text(card.querySelector('.sent-count'))).toBe('1 mondat');
    expect(text(card.querySelector('.sent-text [lang="es"] .hl-main')).toLowerCase()).toBe('adiós');
    win.switchViewTab('words');
    // Csak az a négy gyakorlástípus látszik, amelyikhez van tananyag, és mind elindul
    const types = api.practiceTypesFor('spanish').map(t => t.value);
    expect(types).toEqual(['classic', 'hardcore', 'flashcard3d', 'listening']);
    for (const type of types) {
      es.selectedIds = new Set(es.words.slice(0, 5).map(w => w.id));
      es.practiceOptions.type = type;
      win.startPractice();
      expect([es.practice.type, es.practice.roundWords.length], type).toEqual([type, 5]);
      expect($('screen-practice').classList.contains('active'), type).toBe(true);
      es.practice = null;
    }
    es.selectedIds = new Set();
    win.startReviewSession(); // nincs esedékes kártya
    win.showScreen('home');
    expect(errors).not.toHaveBeenCalled();
    // Más nyelven a napi cél és a gombok visszajönnek
    api.setMode('english');
    win.showScreen('home');
    expect($('home-goal').hidden).toBe(false);
    api.setMode('spanish');
  });

  it('szót még nem lehet felvenni vagy importálni, és ezt érthetően kiírja', () => {
    const before = es.words.length;
    win.openAddModal();
    expect(text($('toast'))).toBe('A spanyol szótár még készül: ide most nem lehet új szót felvenni.');
    win.openImportModal();
    expect(text($('toast'))).toBe('A spanyol szótár még készül: ide most nem lehet importálni.');
    expect([$('add-modal'), $('import-modal')].some(m => m.classList.contains('open'))).toBe(false);
    expect(es.words).toHaveLength(before);
  });

  it('a megnyitott, de nem használt nyelvnek csak beállítása van, haladás-kulcsa nincs; a következő megnyitás itt folytatja', async () => {
    await api.saveState();
    await wait(30);
    expect(esKeys(win)).toEqual(['lexi_es_settings', 'lexi_preview_spanish'].filter(k => k.includes('_es_')));
    expect(dump().lexi_es_settings.open).toBe(true);
    // A közös beállítás a saját csoportja utolsó módját tárolja: egy régi verzió nem kap ismeretlen módot
    expect(dump().lexi_settings.lastMode).toBe('english');
    expect(dump().lexi_settings.lastArea).toEqual({ english: 'english', japanese: 'japanese' });
    api.setMode('japanese');
    await api.saveSettings();
    expect([dump().lexi_es_settings.open, dump().lexi_settings.lastMode]).toEqual([false, 'japanese']);
  });
});

describe('saját tár', () => {
  it('a spanyol mentés a többi nyelv kulcsait betűre változatlanul hagyja, és fordítva', async () => {
    api.setMode('japanese');
    await api.saveState();
    await wait(30);
    api.setMode('spanish'); // az elhagyott nyelv ilyenkor még egyszer mentődik
    await wait(30);
    const core = coreKeys(win);
    es.words.push(esWord('la casa', 3), esWord('el perro', 1));
    Object.assign(es.globalStats, esStats());
    await win.saveWords();
    await win.saveStats();
    await win.savePlaylists();
    expect(Object.fromEntries(Object.entries(coreKeys(win)).filter(([k]) => k !== 'lexi_settings'))).toEqual(Object.fromEntries(Object.entries(core).filter(([k]) => k !== 'lexi_settings')));
    expect(Object.keys(dump().lexi_es_words)).toEqual(['spanish']);
    expect(dump().lexi_es_words.spanish).toHaveLength(WORDS.length + 2);
    expect(used(dump().lexi_es_words.spanish).map(w => w.en)).toEqual(['la casa', 'el perro']);
    const own = JSON.stringify([dump().lexi_es_words, dump().lexi_es_stats]);
    api.setMode('japanese');
    await wait(30);
    const left = JSON.stringify([dump().lexi_es_words, dump().lexi_es_stats]);
    win.appData.japanese.words[0].stats.totalCorrect++;
    await win.saveWords();
    await win.saveStats();
    expect(JSON.stringify([dump().lexi_es_words, dump().lexi_es_stats])).toBe(left);
    expect(left.length).toBeGreaterThanOrEqual(own.length);
  });

  it('a spanyolról elváltva a még mentetlen spanyol haladás is a tárba kerül', async () => {
    api.setMode('spanish');
    const saved = () => dump().lexi_es_words.spanish.find(w => w.en === 'la casa').stats.totalCorrect;
    const casa = es.words.find(w => w.en === 'la casa');
    casa.stats.totalCorrect = 42; // mentés nélkül
    api.setMode('kanji');
    expect(await until(() => saved() === 42, 2000)).toBe(true);
    api.setMode('spanish');
    casa.stats.totalCorrect = 43;
    api.openArea('english');
    expect(await until(() => saved() === 43, 2000)).toBe(true);
  });

  it('egy másik ablak spanyol mentése összefésülődik, a japánhoz nem nyúl', async () => {
    await api.stores.spanish.saveLocal('words');
    const theirs = copy(dump().lexi_es_words);
    theirs.spanish.push(esWord('el gato', 2));
    await win.localforage.setItem('lexi_es_words', theirs);
    await win.localforage.setItem('lexi_es_rev', { ...dump().lexi_es_rev, words: 'masik-ablak' });
    expect(await api.stores.core.refreshLocal()).toBe(false);
    expect(await api.stores.spanish.refreshLocal()).toBe(true);
    expect(used(es.words).map(w => w.en)).toEqual(['la casa', 'el perro', 'el gato']);
    expect(es.words).toHaveLength(WORDS.length + 3);
  });
});

describe('konzisztencia és napi feladatok (D5)', () => {
  it('a spanyol visszaállítás a sajátjából fogy, és csak a spanyol napot pótolja; a japáné ugyanígy', () => {
    const { japanese: ja, english: en } = win.appData;
    for (const d of [es, ja, en]) { d.globalStats.studyDays = days('2026-09-26', '2026-09-27'); delete d.globalStats.restoredDays; delete d.globalStats.streakRestores; }
    api.setMode('spanish');
    win.showScreen('home');
    expect(text($('streak-restore'))).toContain('1 visszaállításod van.');
    win.restoreStreak();
    expect(es.globalStats.restoredDays).toEqual(days('2026-09-28'));
    expect([ja.globalStats.restoredDays, en.globalStats.restoredDays]).toEqual([undefined, undefined]);
    expect([api.restoresLeft(), es.globalStats.streakRestores]).toEqual([0, 0]);
    // Ha elfogyott, a spanyol nem ígér Dekiru-leckét
    delete es.globalStats.restoredDays;
    api.renderHome();
    expect(text($('streak-restore'))).toMatch(/de most nincs\.$/);

    api.setMode('japanese');
    expect(api.restoresLeft()).toBe(1); // a spanyolé nem ezt fogyasztotta
    win.restoreStreak();
    expect([ja, en].map(d => d.globalStats.restoredDays)).toEqual([days('2026-09-28'), days('2026-09-28')]);
    expect(es.globalStats.restoredDays).toBeUndefined();
    expect(api.restoresLeft()).toBe(0);
    ja.globalStats.studyDays = days('2026-09-26', '2026-09-27');
    delete ja.globalStats.restoredDays;
    api.renderHome();
    expect(text($('streak-restore'))).toContain('Egy Dekiru-lecke lezárásáért kapsz egyet.');
  });

  it('a spanyol napi feladat csak a spanyol tanulásra számít', () => {
    const { japanese: ja, kanji } = win.appData;
    const quest = params => ({ id: 'q0', type: 'LearnWords', target: 10, progress: 0, label: 'Gyakorolj 10 szót', params, completed: false });
    es.dailyQuests = { date: DAY, list: [quest({})] };
    ja.dailyQuests = { date: DAY, list: [quest({})] };
    kanji.dailyQuests = { date: DAY, list: [quest({ mode: 'spanish' })] }; // ilyen nincs; ha lenne, a spanyol tanulás akkor sem írhat a kandzsi statisztikájába
    api.setMode('spanish');
    api.updateQuestProgress('wordAnswered', { word: es.words[0], isCorrect: true });
    expect([es, ja, kanji].map(d => d.dailyQuests.list[0].progress)).toEqual([1, 0, 0]);
  });

  it('a heti lapon a spanyol is külön sor', () => {
    win.showScreen('week');
    const rows = [...doc.querySelectorAll('[aria-labelledby="wk-modes-title"] .wk-row-name')].map(text);
    expect([...rows].sort()).toEqual(['Angol', 'Japán', 'Kandzsi', 'Radikálok', 'Spanyol'].sort());
  });
});

describe('mentésfájl', () => {
  const files = [];
  const exportFile = async () => {
    const RealBlob = globalThis.Blob, { createObjectURL, revokeObjectURL } = URL;
    globalThis.Blob = function (parts) { files.push(parts.join('')); };
    URL.createObjectURL = () => 'blob:proba'; URL.revokeObjectURL = () => {};
    const click = vi.spyOn(win.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await api.exportData();
    globalThis.Blob = RealBlob; Object.assign(URL, { createObjectURL, revokeObjectURL }); click.mockRestore();
    return files.at(-1);
  };
  const importFile = async (content, answer) => {
    api.importData({ target: { files: [new File([content], 'mentes.json')], value: '' } });
    if (answer) {
      expect(await until(() => $('restore-modal').classList.contains('open'), 3000)).toBe(true);
      const said = text($('restore-text'));
      $(`restore-${answer}`).click();
      await wait(120);
      return said;
    }
    await wait(200);
    expect($('restore-modal').classList.contains('open')).toBe(false);
    return text($('toast'));
  };

  it('a spanyol a többi mód mellé kerül; nélküle a fájl ugyanaz, mint eddig', async () => {
    await api.saveState();
    const file = JSON.parse(await exportFile());
    expect(Object.keys(file)).toEqual(['_format', 'words', 'stats', 'playlists', 'settings']);
    for (const part of ['words', 'stats', 'playlists', 'settings']) expect(Object.keys(file[part]), part).toContain('spanish');
    expect('open' in file.settings).toBe(false);
    // A spanyol nélkül: pontosan a négy régi kulcs tartalma
    const { lexi_words, lexi_stats, lexi_playlists, lexi_settings } = dump();
    const strip = ({ _cloud, _fresh, _adopted, _guest, ...rest }) => rest;
    ['words', 'stats', 'playlists', 'settings'].forEach(part => delete file[part].spanish);
    expect(JSON.stringify(file)).toBe(JSON.stringify({ _format: 'lexilearn_v10_5', words: strip(lexi_words), stats: strip(lexi_stats), playlists: strip(lexi_playlists), settings: lexi_settings }));
  });

  it('visszatöltés előtt kiírja, mely nyelvek vannak a fájlban; a Mégse semmit sem ír', async () => {
    const full = files[0], before = JSON.stringify(dump());
    const said = await importFile(full, 'no');
    expect(said).toBe('Ezeknek a nyelveknek a haladása van benne: angol, japán és spanyol. A visszatöltés az ezen az eszközön lévő haladásukat lecseréli.');
    expect(text($('toast'))).toBe('A visszatöltés elmaradt. A haladásod nem változott.');
    expect(JSON.stringify(dump())).toBe(before);
  });

  it('igen válasz után a spanyol is a saját kulcsaiba kerül', async () => {
    const file = JSON.parse(files[0]);
    file.words.spanish[0].stats.totalCorrect = 77;
    await importFile(JSON.stringify(file), 'yes');
    expect(await until(() => dump().lexi_es_words.spanish[0].stats.totalCorrect === 77, 3000)).toBe(true);
    expect(Object.keys(dump().lexi_words).filter(k => !k.startsWith('_'))).toEqual(['english', 'japanese', 'kanji', 'radicals']);
    expect(dump().lexi_es_settings.open).toBe(false);
    expect('spanish' in dump().lexi_settings).toBe(false);
  });

  it('egy régi, spanyol nélküli mentés a meglévő spanyol haladást nem bántja, és ezt előre megmondja', async () => {
    const old = JSON.parse(files[0]);
    ['words', 'stats', 'playlists', 'settings'].forEach(part => delete old[part].spanish);
    const own = JSON.stringify([dump().lexi_es_words, dump().lexi_es_stats, dump().lexi_es_playlists]);
    const said = await importFile(JSON.stringify(old), 'yes');
    expect(said).toBe('Ezeknek a nyelveknek a haladása van benne: angol és japán. A visszatöltés az ezen az eszközön lévő haladásukat lecseréli. A spanyol haladásod nincs a fájlban, ezért változatlan marad.');
    await wait(100);
    expect(JSON.stringify([dump().lexi_es_words, dump().lexi_es_stats, dump().lexi_es_playlists])).toBe(own);
  });

  it('hibás spanyol részű fájl egésze használhatatlan: semmi sem változik', async () => {
    const bad = JSON.parse(files[0]);
    bad.words.spanish = 'abc';
    const before = JSON.stringify(dump());
    expect(await importFile(JSON.stringify(bad), null)).toBe('Ez nem érvényes mentésfájl. A haladásod nem változott.');
    expect(JSON.stringify(dump())).toBe(before);
  });
});
