// V13.174: az alsó sáv és a Modulok képernyő. A sáv: Kezdőlap, Gyakorlás, Modulok, Statisztika; a Profil nincs benne
// (a fejléc fiókgombjáról nyílik). A Modulok menüpont csak japán szókincs módban látszik, mert a modulok ott működnek;
// angol, kandzsi, radikál és kana területen három menüpont van, és a lencse is háromra igazodik. Az alképernyők
// alatt a szülő menüpont világít (a modulok képernyői alatt a Modulok). Más területen a Modulok képernyő és a modulok
// képernyői helyett a Kezdőlap nyílik, a területváltás a Modulokról is a Kezdőlapra visz. A Profilon egyik menüpont sem
// aktív, a lencse eltűnik.
import { describe, expect, it, beforeAll } from 'vitest';
import { bootApp } from './harness/boot.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

describe('alsó sáv és Modulok képernyő', () => {
  let api, win, doc, nav;
  const screen = () => doc.body.dataset.screen;
  const visible = () => [...nav.querySelectorAll('.nav-item')].filter(b => !b.hidden).map(b => b.dataset.screen);
  const active = () => [...nav.querySelectorAll('.nav-item.active')].map(b => b.dataset.screen);
  const current = () => [...nav.querySelectorAll('.nav-item[aria-current="page"]')].map(b => b.dataset.screen);
  const lens = () => [nav.style.getPropertyValue('--nav-n'), nav.style.getPropertyValue('--nav-i'), nav.classList.contains('no-lens')];

  beforeAll(async () => {
    ({ api, win } = await bootApp());
    doc = win.document;
    for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
    nav = doc.getElementById('bottom-nav');
  });

  it('a menüpontok: Profil nincs, a Modulok gomb a japán szókincs saját menüpontja', () => {
    const items = [...nav.querySelectorAll('.nav-item')];
    expect(items.map(b => [b.dataset.screen, b.textContent.replace(/\s+/g, ' ').trim()])).toEqual([
      ['home', 'Kezdőlap'], ['dashboard', 'Gyakorlás'], ['modules', 'Modulok'], ['stats', 'Statisztika']
    ]);
    expect(nav.querySelector('[data-screen="profile"]')).toBeNull();
    items.forEach(b => expect(b.tagName).toBe('BUTTON'));
    expect(items[2].getAttribute('onclick')).toBe('openModules()');
    expect(items[2].querySelector('svg').getAttribute('aria-hidden')).toBe('true');
    expect(typeof win.openModules).toBe('function');
  });

  it('területenként: japán szókincsnél négy menüpont, máshol három, a lencse ehhez igazodik', () => {
    api.setMode('english');
    api.showScreen('home');
    expect(visible()).toEqual(['home', 'dashboard', 'stats']);
    expect(lens()).toEqual(['3', '0', false]);
    api.showScreen('stats');
    expect(active()).toEqual(['stats']);
    expect(lens()).toEqual(['3', '2', false]);
    for (const mode of ['kanji', 'radicals', 'kana']) {
      api.setMode(mode);
      expect(visible()).toEqual(['home', 'dashboard', 'stats']);
      expect(lens()).toEqual(['3', '2', false]);
    }
    // Japán szókincsre váltva a Modulok megjelenik, a Statisztika a negyedik helyre kerül (a lencse is)
    api.setMode('japanese');
    expect(visible()).toEqual(['home', 'dashboard', 'modules', 'stats']);
    expect(screen()).toBe('stats');
    expect(active()).toEqual(['stats']);
    expect(lens()).toEqual(['4', '3', false]);
    api.showScreen('home');
    expect(lens()).toEqual(['4', '0', false]);
    api.showScreen('dashboard');
    expect(lens()).toEqual(['4', '1', false]);
    api.openModules();
    expect(screen()).toBe('modules');
    expect(active()).toEqual(['modules']);
    expect(current()).toEqual(['modules']);
    expect(lens()).toEqual(['4', '2', false]);
  });

  it('az alképernyők alatt a szülő menüpont világít', () => {
    api.setMode('japanese');
    const parents = [
      ['grammar', 'modules'], ['patterns', 'modules'], ['sentence', 'modules'], ['production', 'modules'],
      ['masu', 'modules'], ['conj', 'modules'], ['counter', 'modules'], ['datetime', 'modules'],
      ['listening', 'modules'], ['exam', 'modules'], ['lessons', 'modules'],
      ['goal', 'stats'], ['week', 'stats'], ['path', 'home']
    ];
    for (const [key, parent] of parents) {
      api.showScreen(key);
      expect(screen()).toBe(key);
      expect(active()).toEqual([parent]);
      expect(current()).toEqual([parent]);
      expect(nav.classList.contains('no-lens')).toBe(false);
    }
    expect([...api.MODULE_SCREENS].sort()).toEqual(['conj', 'counter', 'datetime', 'esgrammar', 'esmodule', 'exam', 'grammar', 'lessons', 'listening', 'masu', 'modules', 'patterns', 'production', 'sentence']);
    // A kanák kiválasztása a Gyakorlás alatt marad (Kana módban)
    api.setMode('kana');
    api.showScreen('kanasel');
    expect(active()).toEqual(['dashboard']);
    api.setMode('japanese');
  });

  it('a Profilon egyik menüpont sem aktív, a lencse eltűnik; visszalépve újra megjelenik', () => {
    api.setMode('japanese');
    api.showScreen('profile');
    expect(screen()).toBe('profile');
    expect(active()).toEqual([]);
    expect(current()).toEqual([]);
    expect(nav.classList.contains('no-lens')).toBe(true);
    api.showScreen('stats');
    expect(active()).toEqual(['stats']);
    expect(nav.classList.contains('no-lens')).toBe(false);
  });

  it('más területen a Modulok és a modulok képernyői helyett a Kezdőlap nyílik', () => {
    api.setMode('english');
    for (const key of ['modules', 'grammar', 'conj', 'exam', 'lessons']) {
      api.showScreen('stats');
      api.showScreen(key);
      expect(screen()).toBe('home');
      expect(doc.getElementById('screen-home').classList.contains('active')).toBe(true);
    }
    api.openModules();
    expect(screen()).toBe('home');
    expect(active()).toEqual(['home']);
    // A Modulok képernyőn nem marad régi kártya, egy mondat mondja, hol vannak a modulok
    expect(doc.querySelectorAll('#modules-body .module-card')).toHaveLength(0);
    expect(doc.getElementById('modules-body').textContent).toContain('A modulok a japán szókincshez tartoznak.');
    expect(api.moduleGroups()).toEqual([]);
    api.setMode('kanji');
    api.openModules();
    expect(screen()).toBe('home');
  });

  it('területváltás a Modulokon vagy egy modul képernyőjén a Kezdőlapra visz; a japán szókincs újra a kártyákat mutatja', () => {
    api.setMode('japanese');
    api.openModules();
    expect(doc.querySelectorAll('#modules-body .module-card')).toHaveLength(11);
    api.setMode('kana');
    expect(screen()).toBe('home');
    expect(visible()).toEqual(['home', 'dashboard', 'stats']);
    api.setMode('japanese');
    api.openConjScreen();
    expect(screen()).toBe('conj');
    api.setMode('english');
    expect(screen()).toBe('home');
    // A fejléc területválasztója (openArea) is a Kezdőlapot nyitja (V13.166), a Modulok a japán szókincsnél visszajön
    api.openArea('japanese');
    expect(screen()).toBe('home');
    expect(visible()).toEqual(['home', 'dashboard', 'modules', 'stats']);
    api.openModules();
    expect(screen()).toBe('modules');
    expect(doc.querySelectorAll('#modules-body .module-card')).toHaveLength(11);
  });

  it('egy modul köréből kilépve a modul képernyője, onnan vissza a Modulok', () => {
    api.setMode('japanese');
    api.openConjScreen();
    expect(api.startConjRound()).toBe(true);
    expect(screen()).toBe('conjquiz');
    api.quitConjQuiz();
    expect(screen()).toBe('conj');
    expect(active()).toEqual(['modules']);
    api.conjScreenBack();
    expect(screen()).toBe('modules');
    expect(active()).toEqual(['modules']);
  });
});
