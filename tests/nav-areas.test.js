// V13.166: kétlépcsős navigáció a fejlécben (az öt módgomb helyett). Balra a nyelv (alsó panel: Angol, Japán),
// jobbra a tanulási terület (külön oldal: japánul Szókincs, Kandzsi, Radikál, Kana, V13.176-tól Olvasmányok; angolul csak Szókincs).
// A választás a terület kezdőoldalát nyitja (alsó menüben a Kezdőlap); ugyanaz a terület vagy nyelv csak bezár.
// A vissza gomb, az Escape és a háttér is bezár, az alatta lévő oldal érintetlen marad. Nyelvenként az utolsó
// terület megmarad (lexi_settings.lastArea), újratöltés után is; a tanulási adatokhoz a váltás nem nyúl.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('nyelv és tanulási terület: fejléc, panel, oldal, váltás, visszalépés, megőrzés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  const $ = id => doc.getElementById(id);
  const label = id => text($(id).querySelector('.nav-pick-label'));
  const mode = () => api._buildSaveObjects().settings.lastMode; // a currentMode élő kötés, az api csak másolat
  const navActive = () => doc.querySelector('.bottom-nav .nav-item.active')?.dataset.screen;
  const handlersOk = root => [...root.querySelectorAll('[onclick]')].every(el =>
    [...el.getAttribute('onclick').matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)].every(m => typeof win[m[2]] === 'function'));

  // A régi módgombok eltűntek; a fejléc két választója az angol Szókincset mutatja
  expect(doc.querySelectorAll('.mode-btn, .mode-switcher')).toHaveLength(0);
  expect(mode()).toBe('english');
  expect(label('lang-pick')).toBe('Angol');
  expect($('lang-pick').querySelector('use').getAttribute('href')).toBe('#flag-gb');
  expect($('lang-pick').getAttribute('aria-label')).toBe('Nyelv: Angol. Nyelv választása');
  expect(label('area-pick')).toBe('Szókincs');
  expect($('area-pick').dataset.area).toBe('english');
  expect($('area-pick').getAttribute('aria-label')).toBe('Tanulási terület: Szókincs. Terület választása');

  // A tanulási adatok a váltások alatt érintetlenek maradnak
  const saved = api._buildSaveObjects();
  const wordsBefore = JSON.stringify(saved.words);
  const statsBefore = JSON.stringify(Object.fromEntries(Object.entries(saved.stats).map(([k, v]) => [k, v.globalStats])));

  // Nyelv választása: alsó panel, az aktív nyelv kiemelve, a háttér inert, előzmény-bejegyzés
  api.openLangSheet();
  expect($('lang-sheet').classList.contains('open')).toBe(true);
  expect(api.navOverlay()).toBe('lang');
  expect($('lang-pick').getAttribute('aria-expanded')).toBe('true');
  expect(win.history.state).toEqual({ lexiNav: 'lang' });
  expect(text($('lang-sheet-title'))).toBe('Nyelv választása');
  const langs = [...doc.querySelectorAll('#lang-sheet-list .nav-lang')];
  expect(langs.map(b => text(b.querySelector('.nav-lang-name')))).toEqual(['Angol', 'Japán']);
  expect(langs.map(b => text(b.querySelector('.nav-lang-desc')))).toEqual(['Angol nyelv tanulása', 'Japán nyelv tanulása']);
  expect(langs[0].classList.contains('is-active')).toBe(true);
  expect(langs[0].getAttribute('aria-current')).toBe('true');
  expect(langs[0].querySelector('.nav-radio').classList.contains('is-on')).toBe(true);
  expect(langs[1].hasAttribute('aria-current')).toBe(false);
  expect(doc.activeElement).toBe(langs[0]);
  expect($('app-header').hasAttribute('inert')).toBe(true);
  expect($('bottom-nav').hasAttribute('inert')).toBe(true);
  expect($('toast').hasAttribute('inert')).toBe(false);
  expect(handlersOk($('lang-sheet'))).toBe(true);

  // Ugyanaz a nyelv: csak bezárul
  api.chooseLang('english');
  expect($('lang-sheet').classList.contains('open')).toBe(false);
  expect(mode()).toBe('english');
  expect($('app-header').hasAttribute('inert')).toBe(false);
  expect(doc.activeElement).toBe($('lang-pick'));

  // Japán: a japán Kezdőlap (Szókincs), az alsó menüben a Kezdőlap
  api.showScreen('profile');
  api.openLangSheet();
  api.chooseLang('japanese');
  expect(mode()).toBe('japanese');
  expect(doc.body.dataset.screen).toBe('home');
  expect(navActive()).toBe('home');
  expect($('lang-sheet').classList.contains('open')).toBe(false);
  expect(label('lang-pick')).toBe('Japán');
  expect($('lang-pick').querySelector('use').getAttribute('href')).toBe('#flag-jp');
  expect(label('area-pick')).toBe('Szókincs');
  expect($('screen-home').classList.contains('nav-enter')).toBe(true);
  expect(api._buildSaveObjects().settings.lastMode).toBe('japanese');

  // Tanulási területek: külön oldal a Statisztikáról nyitva; a négy japán terület, a Szókincs aktív
  api.showScreen('stats');
  api.switchStatsTab('words');
  const statsNode = doc.querySelector('#screen-stats .kpi-strip');
  expect(statsNode).not.toBeNull();
  api.openAreaPicker();
  expect($('area-page').classList.contains('open')).toBe(true);
  expect(api.navOverlay()).toBe('area');
  expect($('area-pick').getAttribute('aria-expanded')).toBe('true');
  expect(text($('area-page-title'))).toBe('Tanulási területek');
  expect(text(doc.querySelector('.area-lead'))).toBe('Válaszd ki, mivel szeretnél foglalkozni.');
  let cards = [...doc.querySelectorAll('#area-list .area-card')];
  expect(cards.map(c => c.dataset.area)).toEqual(['japanese', 'kanji', 'radicals', 'kana', 'reading']);
  expect(cards.map(c => text(c.querySelector('.area-name')))).toEqual(['Szókincs', 'Kandzsi', 'Radikál', 'Kana', 'Olvasmányok']);
  expect(cards.map(c => text(c.querySelector('.area-desc')))).toEqual(['Szavak, ismétlés, FSRS', 'Írásjegyek és olvasatok', 'Írásjegyek alkotóelemei', 'Hiragana és katakana', 'Történetek és hírek']);
  expect(cards.map(c => text(c.querySelector('.area-glyph')))).toEqual(['あ', '漢', '部', 'かな', '本']);
  expect(cards[0].classList.contains('is-active')).toBe(true);
  expect(cards[0].getAttribute('aria-current')).toBe('true');
  expect(text(cards[0].querySelector('.area-badge'))).toBe('Aktív');
  expect(cards.slice(1).every(c => !c.querySelector('.area-badge') && c.querySelector('.area-chev'))).toBe(true);
  expect(doc.activeElement).toBe(cards[0]);
  expect(handlersOk($('area-page'))).toBe(true);
  // az előző panel vissza-lépése aszinkron: az oldal bejegyzése utána kerül fel
  for (let i = 0; i < 50 && win.history.state?.lexiNav !== 'area'; i++) await wait(10);
  expect(win.history.state).toEqual({ lexiNav: 'area' });

  // Vissza: ugyanaz az oldal, ugyanazzal a füllel, újrarajzolás nélkül
  api.closeAreaPicker();
  expect($('area-page').classList.contains('open')).toBe(false);
  expect(doc.body.dataset.screen).toBe('stats');
  expect($('stats-words-tab').hidden).toBe(false);
  expect(doc.querySelector('#screen-stats .kpi-strip')).toBe(statsNode);
  expect(doc.activeElement).toBe($('area-pick'));
  expect(mode()).toBe('japanese');

  // Ugyanaz a terület: csak bezárul, nincs fölösleges újratöltés
  api.openAreaPicker();
  api.chooseArea('japanese');
  expect($('area-page').classList.contains('open')).toBe(false);
  expect(doc.body.dataset.screen).toBe('stats');
  expect(doc.querySelector('#screen-stats .kpi-strip')).toBe(statsNode);

  // Escape és a vissza gomb (előzmény) is bezár
  api.openAreaPicker();
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(api.navOverlay()).toBe(null);
  await wait(30);
  api.openAreaPicker();
  win.history.back();
  for (let i = 0; i < 50 && api.navOverlay(); i++) await wait(10);
  expect(api.navOverlay()).toBe(null);
  expect($('area-page').classList.contains('open')).toBe(false);
  expect(doc.body.dataset.screen).toBe('stats');
  api.openLangSheet();
  $('lang-sheet').dispatchEvent(new win.MouseEvent('click', { bubbles: true })); // a sötétített háttér
  expect(api.navOverlay()).toBe(null);
  await wait(30);

  // Mind az öt terület megnyitható: a kezdőoldala, a fejlécben a neve (V13.176: az Olvasmányoké rövid), az alsó menüben a Kezdőlap
  for (const [area, name, glyph] of [['kanji', 'Kandzsi', '漢'], ['radicals', 'Radikál', '部'], ['kana', 'Kana', 'かな'], ['reading', 'Olvasás', '本'], ['japanese', 'Szókincs', null]]) {
    api.showScreen('dashboard');
    api.openAreaPicker();
    api.chooseArea(area);
    expect(mode()).toBe(area);
    expect(doc.body.dataset.screen).toBe('home');
    expect(navActive()).toBe('home');
    expect($('area-page').classList.contains('open')).toBe(false);
    expect(label('area-pick')).toBe(name);
    expect($('area-pick').dataset.area).toBe(area);
    if (glyph) expect(text($('area-pick').querySelector('.nav-pick-glyph'))).toBe(glyph);
    else expect($('area-pick').querySelector('.nav-pick-ico svg')).not.toBeNull();
    expect(doc.body.classList.contains('mode-kana')).toBe(area === 'kana');
    expect(doc.body.classList.contains('mode-reading')).toBe(area === 'reading');
    expect(api.lastArea.japanese).toBe(area);
    expect(label('lang-pick')).toBe('Japán');
  }
  expect(doc.body.classList.contains('mode-kana')).toBe(false); // Kana után a szavas Kezdőlap tér vissza
  await wait(30);

  // Nyelvenként az utolsó terület: japánul Kandzsi, angolra és vissza
  api.openAreaPicker(); api.chooseArea('kanji');
  await wait(30);
  api.openLangSheet(); api.chooseLang('english');
  expect(mode()).toBe('english');
  expect(label('area-pick')).toBe('Szókincs');
  expect(api.lastArea).toEqual({ english: 'english', japanese: 'kanji' });
  await wait(30);
  api.openAreaPicker();
  cards = [...doc.querySelectorAll('#area-list .area-card')];
  expect(cards.map(c => c.dataset.area)).toEqual(['english']); // angolul csak a Szókincs
  expect(text(cards[0].querySelector('.area-glyph'))).toBe('Aa');
  expect(cards[0].classList.contains('is-active')).toBe(true);
  api.closeAreaPicker();
  await wait(30);
  api.openLangSheet(); api.chooseLang('japanese');
  expect(mode()).toBe('kanji');
  expect(label('area-pick')).toBe('Kandzsi');
  expect(api._buildSaveObjects().settings).toMatchObject({ lastMode: 'kanji', lastArea: { english: 'english', japanese: 'kanji' } });

  // Újratöltés: a mentett nyelv, terület és a nyelvenkénti utolsó terület visszajön
  await wait(30);
  api.openAreaPicker(); api.chooseArea('radicals');
  await wait(30);
  for (let i = 0; i < 50 && win.localforage.__dump().lexi_settings?.lastMode !== 'radicals'; i++) await wait(10);
  expect(win.localforage.__dump().lexi_settings).toMatchObject({ lastMode: 'radicals', lastArea: { english: 'english', japanese: 'radicals' } });
  api.setMode('english');
  api.lastArea.japanese = 'japanese';
  for (let i = 0; i < 50 && win.localforage.__dump().lexi_settings?.lastMode !== 'english'; i++) await wait(10);
  await win.localforage.setItem('lexi_settings', { ...win.localforage.__dump().lexi_settings, lastMode: 'radicals', lastArea: { english: 'english', japanese: 'radicals' } });
  await api.loadState();
  expect(mode()).toBe('radicals');
  expect(label('lang-pick')).toBe('Japán');
  expect(label('area-pick')).toBe('Radikál');
  expect(api.lastArea).toEqual({ english: 'english', japanese: 'radicals' });
  // Érvénytelen mentett terület nem kerül át (a nyelv saját területei közül való lehet)
  api._applyParsedData(null, null, null, { lastArea: { english: 'kana', japanese: 'english' } });
  expect(api.lastArea).toEqual({ english: 'english', japanese: 'radicals' });

  // A tanulási adatok (szavak, statisztika) a váltásoktól nem változtak
  const after = api._buildSaveObjects();
  expect(JSON.stringify(after.words)).toBe(wordsBefore);
  // minden meglévő statisztika-érték változatlan (a Radikál kezdőoldala az első megjelenítéskor, mint eddig is,
  // létrehozza a saját alapértelmezett célját: új kulcs, meglévőt nem ír felül)
  const statsAfter = Object.fromEntries(Object.entries(after.stats).map(([k, v]) => [k, v.globalStats]));
  const before = JSON.parse(statsBefore);
  for (const m of Object.keys(before)) for (const k of Object.keys(before[m])) expect([m, k, JSON.stringify(statsAfter[m][k])]).toEqual([m, k, JSON.stringify(before[m][k])]);
  expect(Object.keys(statsAfter.radicals).filter(k => !(k in before.radicals))).toEqual(['radicalGoal']);
});
