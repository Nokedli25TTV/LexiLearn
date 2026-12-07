// V13.154: a modulok kártyái a NihonCore Modulok oldalának mintájára. V13.155: a kártyák saját fülön, az alsó
// menü „Modulok” pontja alatt (a Gyakorlás és a Statisztika között): Nyelvtan, Ragozás, Számlálók, Dátum és idő,
// Lecke-zárások; mindegyiken a kandzsi ikon (emoji nélkül), a kategória, a cím, a leírás és a haladás. A
// Gyakorlás fülön újra a szólista áll felül (a kiválasztott lecke sorai maradnak); a modulok alképernyői a
// Modulok fülre térnek vissza; a Statisztika Dekiru-fülén a Lecke-zárások sor marad. Angol módban egy mondat.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const EMOJI = /\p{Extended_Pictographic}/u;

it('Modulok fül: alsó menü, kártyák, sorrend, visszaút, a Gyakorlás fül szólistája felül', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  api.setMode('japanese');

  // Az alsó menü öt pontja, a Modulok a Gyakorlás után
  const navItems = [...doc.querySelectorAll('.bottom-nav .nav-item')];
  expect(navItems.map(b => b.dataset.screen)).toEqual(['home', 'dashboard', 'modules', 'stats', 'profile']);
  expect(text(navItems[2])).toBe('Modulok');
  expect(navItems[2].getAttribute('onclick')).toBe("showScreen('modules')");

  api.showScreen('modules');
  expect(doc.body.dataset.screen).toBe('modules');
  expect(navItems[2].classList.contains('active')).toBe(true);
  expect(text(doc.querySelector('#screen-modules .page-title'))).toBe('Modulok');
  expect([...doc.querySelectorAll('#mod-sub span')].map(text)).toEqual(['5 modul', 'szabad gyakorlás']);

  const cards = [...doc.querySelectorAll('#mod-body .module-list .module-card')];
  const pick = sel => cards.map(c => text(c.querySelector(sel)));
  expect(pick('.module-title')).toEqual(['Nyelvtan', 'Ragozás', 'Számlálók', 'Dátum és idő', 'Lecke-zárások']);
  expect(pick('.module-icon')).toEqual(['文', '活', '数', '時', '試']);
  expect(pick('.module-phase')).toEqual(['Mondatszintű nyelvtan', 'Igeragozás', 'Számolás', 'Naptár és óra', 'Számonkérés']);
  expect(cards.map(c => c.getAttribute('onclick'))).toEqual(['openGrammarScreen()', 'openConjScreen()', 'openCounterScreen()', 'openDatetimeScreen()', 'openLessonTests()']);
  cards.forEach(c => {
    expect(c.tagName).toBe('BUTTON');
    expect(c.querySelector('.module-icon').getAttribute('aria-hidden')).toBe('true');
    expect(c.querySelector('.module-icon').className).toMatch(/is-(green|coral)/);
    expect(text(c.querySelector('.module-desc')).length).toBeGreaterThan(20);
    expect(text(c.querySelector('.module-meta')).length).toBeGreaterThan(5);
    expect(text(c)).not.toMatch(EMOJI);
    expect(text(c)).not.toMatch(/—|!/);
  });
  expect(text(doc.getElementById('screen-modules'))).not.toMatch(/—|!/);
  expect(text(cards[0].querySelector('.module-meta'))).toBe('Elolvasva · N3: 0 / 17 · Leckék: 0 / 57');
  expect(text(cards[4].querySelector('.module-meta'))).toMatch(/^\d+ (lezárva · \d+ zárható most|\/ \d+ lecke lezárva)$/);

  // Egy modul alképernyője alatt a Modulok pont világít, a vissza gomb a Modulok fülre visz
  const back = [
    ['openGrammarScreen', 'grammarScreenBack', 'grammar'],
    ['openConjScreen', 'conjScreenBack', 'conj'],
    ['openCounterScreen', 'counterScreenBack', 'counter'],
    ['openDatetimeScreen', 'datetimeScreenBack', 'datetime'],
    ['openLessonTests', 'lessonTestsBack', 'lessons']
  ];
  back.forEach(([open, close, screen]) => {
    api[open]();
    expect(doc.body.dataset.screen).toBe(screen);
    expect(navItems[2].classList.contains('active')).toBe(true);
    const btn = doc.querySelector(`#screen-${screen} .goal-back[onclick="${close}()"]`);
    expect(btn.getAttribute('aria-label')).toBe('Vissza: Modulok');
    expect(text(btn)).toBe('Modulok');
    api[close]();
    expect(doc.body.dataset.screen).toBe('modules');
  });

  // A Gyakorlás fülön a modulok nincsenek: lecke nélkül a szólista számlálója az első, a lecke sorai alatta
  api.showScreen('dashboard');
  const slot = doc.getElementById('lesson-tools-slot');
  expect(doc.querySelector('#screen-dashboard .module-card')).toBeNull();
  expect(slot.hidden).toBe(true);
  expect(slot.previousElementSibling.querySelector('#word-count-label')).not.toBeNull();
  api.setLessonFilter('4');
  expect(slot.hidden).toBe(false);
  expect(slot.firstElementChild.classList.contains('lesson-grammar-btn')).toBe(true);
  expect(slot.querySelector('.module-card')).toBeNull();
  api.setLessonFilter('all');

  // A Statisztika Dekiru-fülén a Lecke-zárások sor marad
  api.renderDekiruLessonStats();
  const statsEntry = doc.querySelector('#dekiru-tests-slot .lesson-test-btn');
  expect(statsEntry.classList.contains('module-card')).toBe(false);

  // Angol módban a Modulok fül egy mondatot mutat, kártya nélkül
  api.showScreen('modules');
  api.setMode('english');
  expect(doc.querySelector('#mod-body .module-card')).toBeNull();
  expect(text(doc.getElementById('mod-body'))).toBe('A modulok a japán módhoz tartoznak. Válts japán módra a fejlécben.');
  expect(text(doc.getElementById('mod-sub'))).toBe('');
});
