// V13.176: az Olvasmányok terület a teljes appban. A japán nyelv területe (a fejlécben „Olvasás”); a Kezdőlap a
// könyvtár (Folytatás, szint szerinti szűrő, lista), az olvasó alképernyő (Kandzsi és Kana nézet, rejtett fordítás,
// szómagyarázat, fejezetek, Elolvastam), a Statisztika az olvasás haladása. A Gyakorlás és a Modulok nem látszik.
// A haladás a japán mód statisztikájában él (globalStats.reading), a konzisztenciát és a naplót nem érinti; a mentett
// adatot (pozíció, szöveg-, fejezet- és bekezdés-azonosító, beállítások, mentett mód) olvasáskor ellenőrizzük.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Olvasmányok: könyvtár, olvasó, nézetek, fordítás, fejezetek, Elolvastam, statisztika, ellenőrzött mentés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const $ = id => doc.getElementById(id);
  const ja = () => win.appData.japanese;
  const today = api.todayKey();
  const studyBefore = JSON.stringify(ja().globalStats.studyDays || {});
  const dailyBefore = JSON.stringify(ja().globalStats.daily || {});
  const historyBefore = (ja().globalStats.sessionHistory || []).length;
  const wordsBefore = JSON.stringify(api._buildSaveObjects().words);

  // A terület: japán nyelv, a fejlécben „Olvasás”, a body jelzése, alul csak a Kezdőlap és a Statisztika
  api.setMode('japanese');
  api.openAreaPicker();
  expect([...doc.querySelectorAll('#area-list .area-card')].map(c => c.dataset.area)).toContain('reading');
  api.chooseArea('reading');
  expect(api._buildSaveObjects().settings.lastMode).toBe('reading');
  expect(doc.body.classList.contains('mode-reading')).toBe(true);
  expect(doc.body.classList.contains('mode-kana')).toBe(false);
  expect(text($('area-pick').querySelector('.nav-pick-label'))).toBe('Olvasás');
  expect(doc.body.dataset.screen).toBe('home');
  const navShown = () => [...doc.querySelectorAll('#bottom-nav .nav-item')].filter(b => !b.hidden).map(b => b.dataset.screen);
  expect(navShown()).toEqual(['home', 'stats']);
  api.showScreen('dashboard');
  expect(doc.body.dataset.screen).toBe('home'); // a Gyakorlás itt nincs
  api.showScreen('modules');
  expect(doc.body.dataset.screen).toBe('home');
  expect($('practice-resume')?.innerHTML || '').toBe('');

  // Offline, még le nem töltött szöveg: üzenet és vissza gomb, nincs mentett haladás
  const realFetch = globalThis.fetch;
  globalThis.fetch = () => Promise.reject(new Error('offline'));
  await api.openReading('n5-pan-no-mise');
  expect(doc.body.dataset.screen).toBe('reader');
  expect(text(doc.querySelector('#reader-root .rd-error'))).toContain('még nincs letöltve');
  expect(ja().globalStats.reading?.texts?.['n5-pan-no-mise']).toBeUndefined();
  api.readingBack();
  expect(doc.body.dataset.screen).toBe('home');
  globalThis.fetch = realFetch;

  // Könyvtár: tizennyolc szöveg (a hat lektorált és a tizenkét új), szintenként elöl a lektoráltak; az első olvasatlan a CTA;
  // szint szerinti szűrés, ismeretlen szint nem kerül be. A Lektorálatlan pontosan a tizenkét új szövegen áll.
  const rows = () => [...doc.querySelectorAll('#reading-home .rd-row')];
  const reviewed = ['n5-ame-no-hi', 'n5-pan-no-mise', 'n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru', 'n4-yama-no-ue-no-mise'];
  const unreviewed = ['n5-watashi-no-ichinichi', 'n5-nihon-no-konbini', 'n5-shuumatsu-umi-e', 'n4-hajimete-no-arubaito', 'n4-nihon-no-shokuji', 'n4-ryokou-no-shippai', 'n3-nihon-no-hatarakikata', 'n3-sns-to-wakamono', 'n3-machi-no-mirai', 'n3-kankouchi-no-henka', 'n3-ai-to-watashitachi', 'n3-chiisana-ketsudan'];
  expect(rows().map(r => r.dataset.text)).toEqual([...reviewed.slice(0, 3), ...unreviewed.slice(0, 3), ...reviewed.slice(3), ...unreviewed.slice(3)]);
  expect(rows().filter(r => text(r).includes('Lektorálatlan')).map(r => r.dataset.text)).toEqual(unreviewed);
  expect([...doc.querySelectorAll('#reading-home .rd-group-title')].map(text)).toEqual(['N5 6 szöveg', 'N4 6 szöveg', 'N3 6 szöveg']);
  expect(text(rows()[0])).toContain('雨の日');
  expect(text(rows()[0])).toContain('Esős nap');
  expect(text(rows()[0])).toContain('Történet · kb. 3 perc'); // Olvasmányok 2.0: a szint a csoport címében, a hossz időben
  expect(rows().every(r => text(r.querySelector('.rd-status')) === 'Új')).toBe(true);
  expect(text(doc.querySelector('#reading-home .rd-cta'))).toContain('Olvasás');
  expect(text(doc.querySelector('#reading-home .rd-cta'))).toContain('Esős nap');
  api.setReadingLevel('N4');
  expect(rows()).toHaveLength(6);
  expect(ja().practiceOptions.reading.level).toBe('N4');
  api.setReadingLevel('N9');
  expect(ja().practiceOptions.reading.level).toBe('N4');
  api.setReadingLevel('all');

  // Olvasó: alapból Kandzsi nézet, a fordítás rejtve; a pozíció az első bekezdés
  await api.openReading('n4-yama-no-ue-no-mise');
  expect(doc.body.dataset.screen).toBe('reader');
  expect(text(doc.querySelector('.rd-title'))).toBe('山の上の小さな店');
  expect(text(doc.querySelector('.rd-chapter'))).toContain('1. fejezet / 3');
  const tr = (c, p) => $(`rd-tr-${c}-${p}`);
  expect(tr('c1', 'p1').hidden).toBe(true);
  expect(doc.querySelectorAll('#reader-root .rd-tr-btn').length).toBe(doc.querySelectorAll('#reader-root .rd-para').length);
  expect(ja().globalStats.reading.texts['n4-yama-no-ue-no-mise']).toMatchObject({ s: 'progress', c: 'c1', p: 'p1', t: today });
  expect(ja().globalStats.reading.last).toBe('n4-yama-no-ue-no-mise');

  // Fordítás bekezdésenként, majd mindenhol (ekkor nincs külön gomb)
  api.toggleReadingPara('c1/p1');
  expect(tr('c1', 'p1').hidden).toBe(false);
  expect(text(doc.querySelector('#rd-c1-p1 .rd-tr-btn'))).toBe('Fordítás elrejtése');
  expect(tr('c1', 'p2').hidden).toBe(true);
  api.toggleReadingTr();
  expect([...doc.querySelectorAll('#reader-root .rd-tr')].every(x => !x.hidden)).toBe(true);
  expect(doc.querySelectorAll('#reader-root .rd-tr-btn')).toHaveLength(0);
  expect(ja().practiceOptions.reading.tr).toBe(true);
  api.toggleReadingTr();

  // Következő fejezet: a pozíció mentődik; Kana nézet a build egyértelműsítéseivel, a kandzsi nézetben nincs szóköz
  api.readingChapter(1);
  expect(text(doc.querySelector('.rd-chapter'))).toContain('2. fejezet / 3');
  expect(ja().globalStats.reading.texts['n4-yama-no-ue-no-mise']).toMatchObject({ c: 'c2', p: 'p1' });
  expect(/\s/.test(doc.querySelector('#rd-c2-p1 .rd-ja').textContent)).toBe(false);
  api.setReadingScript('kana');
  expect(ja().practiceOptions.reading.script).toBe('kana');
  expect(doc.querySelector('#rd-c2-p1 .rd-ja').textContent).toBe('みせの なかは おもったより あかるくて、ふるい ほん や てがみが たくさん ありました。');
  expect(doc.querySelector('#rd-c2-p1 .rd-ja').innerHTML).toContain('<wbr>');
  expect(text(doc.querySelector('.rd-title'))).toBe('やまのうえのちいさなみせ');
  // a fejezet szómagyarázata a nézet alakjában (a おく a pilot óta itt magyarázott)
  const gloss = () => [...doc.querySelectorAll('#reader-root .rd-gloss dt')].map(x => x.textContent);
  expect(gloss()).toContain('おく');
  expect(doc.querySelectorAll('#reader-root .rd-gl').length).toBeGreaterThan(0);
  api.setReadingScript('romaji'); // ismeretlen nézet nem kerül be
  expect(ja().practiceOptions.reading.script).toBe('kana');
  api.setReadingScript('kanji');

  // Vissza: a könyvtárban Folytatás a félbehagyott szövegre, az állapota „2 / 3 fejezet”
  api.readingBack();
  expect(doc.body.dataset.screen).toBe('home');
  expect(text(doc.querySelector('#reading-home .rd-cta'))).toContain('Folytatás');
  expect(text(doc.querySelector('#reading-home .rd-cta'))).toContain('Kis bolt a hegy tetején · 2. fejezet');
  expect(text(doc.querySelector('[data-text="n4-yama-no-ue-no-mise"] .rd-status'))).toBe('2 / 3 fejezet');

  // Újranyitva ott folytatódik; az utolsó fejezeten Elolvastam (és nincs Következő)
  await api.openReading('n4-yama-no-ue-no-mise');
  expect(text(doc.querySelector('.rd-chapter'))).toContain('2. fejezet / 3');
  api.readingChapter(1);
  api.readingChapter(1); // túl az utolsón: nem történik semmi
  expect(text(doc.querySelector('.rd-chapter'))).toContain('3. fejezet / 3');
  expect(doc.querySelector('#reader-root .rd-next')).toBeNull();
  expect(text(doc.querySelector('#reader-root .rd-done'))).toContain('Elolvastam');
  api.finishReading();
  expect(doc.body.dataset.screen).toBe('home');
  expect(ja().globalStats.reading.texts['n4-yama-no-ue-no-mise']).toMatchObject({ s: 'done', d: today, n: 1, t: today });
  expect(text(doc.querySelector('[data-text="n4-yama-no-ue-no-mise"] .rd-status'))).toBe('Elolvasva');
  // a befejezett szöveg újranyitva az elejéről indul, és befejezett marad
  await api.openReading('n4-yama-no-ue-no-mise');
  expect(text(doc.querySelector('.rd-chapter'))).toContain('1. fejezet / 3');
  expect(ja().globalStats.reading.texts['n4-yama-no-ue-no-mise'].s).toBe('done');
  api.readingBack();

  // Statisztika: KPI-k, szintenként, legutóbb olvasott
  api.showScreen('stats');
  const kpis = [...doc.querySelectorAll('#reading-stats .kpi')].map(k => [text(k.querySelector('.kpi-label')), text(k.querySelector('.kpi-value'))]);
  expect(kpis).toEqual([['Elolvasva', '1/ 18'], ['Folyamatban', '0'], ['Elolvasott szavak', '334']]);
  expect(text(doc.querySelector('#reading-stats'))).toContain('0 / 6 szöveg elolvasva');
  expect(text(doc.querySelector('#reading-stats'))).toContain('1 / 6 szöveg elolvasva');
  expect(text(doc.querySelector('#reading-stats .rd-list'))).toContain('Kis bolt a hegy tetején');

  // A Profil szavas beállításai rejtve
  api.showScreen('profile');
  expect([...doc.querySelectorAll('[data-word-setting]')].every(s => s.hidden)).toBe(true);
  api.showScreen('home');

  // Ellenőrzött mentett adat: hibás állapot, ismeretlen fejezet / bekezdés / nap, ismeretlen szöveg, hibás last
  const stored = {
    v: 1,
    texts: {
      'n5-ame-no-hi': { s: 'furcsa', c: 'c9', p: 'p99', t: 'tegnap', n: -3 },
      'n4-yama-no-ue-no-mise': { s: 'progress', c: 'c2', p: 'p99', t: '2026-09-01' },
      'n4-jovobeli-szoveg': { s: 'done', c: 'c1', p: 'p1', t: '2026-09-02' }
    },
    last: 42
  };
  // a felhő szinkron a globalStats objektumot cseréli: az új objektumból olvasunk
  win.appData.japanese.globalStats = { ...ja().globalStats, reading: stored };
  expect(api.textState('n5-ame-no-hi')).toEqual({ s: 'progress', c: 'c1', p: 'p1', t: null, n: 0 });
  expect(api.textState('n4-yama-no-ue-no-mise')).toMatchObject({ s: 'progress', c: 'c2', p: 'p1' });
  expect(api.textState('n4-jovobeli-szoveg')).toBeNull();
  expect(api.resumeTarget()).toBe('n4-yama-no-ue-no-mise'); // a legutóbb olvasott félbehagyott
  api.renderReadingHome();
  expect(rows()).toHaveLength(18);
  expect(text(doc.querySelector('#reading-home .rd-cta'))).toContain('Kis bolt a hegy tetején');
  await api.openReading('n5-ame-no-hi');
  expect(doc.querySelector('#rd-c1-p1')).not.toBeNull();
  expect(ja().globalStats.reading.texts['n4-jovobeli-szoveg']).toBeDefined(); // ismeretlen szöveg nem törlődik
  expect(ja().globalStats.reading.texts['n5-ame-no-hi']).toMatchObject({ s: 'progress', c: 'c1', p: 'p1', t: today });
  api.readingBack();
  await api.openReading('nincs-ilyen');
  expect(doc.body.dataset.screen).toBe('home');
  // hibás beállítások: az alapértelmezés (Kandzsi, fordítás rejtve, Mind; V13.178: a szövegbeli kérdések a szövegben,
  // azokat csak a false kapcsolja ki; az ismeretlen szavak jelölését csak a true kapcsolja be)
  win.appData.japanese.practiceOptions.reading = { script: 'hiragana', tr: 'igen', level: 7, tip: 'igen', iq: 'nem', mark: 'igen' };
  expect(api.readingOpts()).toEqual({ script: 'kanji', tr: false, level: 'all', tip: false, iq: true, mark: false });
  win.appData.japanese.practiceOptions.reading = { iq: 0 };
  expect(api.readingOpts().iq).toBe(true);
  win.appData.japanese.practiceOptions.reading = { iq: false };
  expect(api.readingOpts().iq).toBe(false);
  win.appData.japanese.globalStats.reading = 'sérült';
  expect(api.readingSummary()).toMatchObject({ total: 18, done: 0, progress: 0 });
  api.renderReadingHome();
  expect(rows()).toHaveLength(18);

  // A konzisztencia, a napi napló és a szavak érintetlenek
  expect(JSON.stringify(ja().globalStats.studyDays || {})).toBe(studyBefore);
  expect(JSON.stringify(ja().globalStats.daily || {})).toBe(dailyBefore);
  expect((ja().globalStats.sessionHistory || []).length).toBe(historyBefore);
  expect(JSON.stringify(api._buildSaveObjects().words)).toBe(wordsBefore);

  // Más területre váltva az olvasóból a Kezdőlap jön; az olvasó más módban nem nyílik meg
  await api.openReading('n5-ame-no-hi');
  api.openAreaPicker(); api.chooseArea('kanji');
  expect(doc.body.dataset.screen).toBe('home');
  expect(doc.body.classList.contains('mode-reading')).toBe(false);
  api.showScreen('reader');
  expect(doc.body.dataset.screen).toBe('home');

  // Mentett mód: az Olvasmányok visszajön, ismeretlen érték helyett angol
  await wait(30);
  const settings = () => win.localforage.__dump().lexi_settings;
  await win.localforage.setItem('lexi_settings', { ...settings(), lastMode: 'reading', lastArea: { english: 'english', japanese: 'reading' } });
  await api.loadState();
  expect(api._buildSaveObjects().settings.lastMode).toBe('reading');
  expect(doc.body.classList.contains('mode-reading')).toBe(true);
  expect(text($('area-pick').querySelector('.nav-pick-label'))).toBe('Olvasás');
  await win.localforage.setItem('lexi_settings', { ...settings(), lastMode: 'semmi', lastArea: { english: 'english', japanese: 'japanese' } });
  await api.loadState();
  expect(api._buildSaveObjects().settings.lastMode).toBe('english');
  expect(doc.body.classList.contains('mode-reading')).toBe(false);
});
