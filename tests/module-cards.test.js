// V13.154: a Gyakorlás fül moduljai kártyákon, a NihonCore Modulok oldalának mintájára. Japán módban a szűrők
// alatt a „Modulok” szakasz: Nyelvtan, Ragozás, Számlálók, Dátum és idő, Lecke-zárások; mindegyiken a kandzsi
// ikon (emoji nélkül), a kategória, a cím, a leírás és a haladás. A szakasz a szólista számlálója fölött áll; egy
// kiválasztott lecke sorai fölötte maradnak; a Statisztika Dekiru-fülén a Lecke-zárások sor marad. Angol módban
// nincs szakasz.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const EMOJI = /\p{Extended_Pictographic}/u;

it('Modulok: kártyák a Gyakorlás fülön, ikon, kategória, cím, leírás, haladás, sorrend', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  api.setMode('japanese');
  api.showScreen('dashboard');
  const slot = doc.getElementById('lesson-tools-slot');
  expect(slot.hidden).toBe(false);
  // a szakasz a szólista számlálója fölött
  expect(slot.nextElementSibling.querySelector('#word-count-label')).not.toBeNull();
  const list = slot.querySelector('.module-list');
  expect(text(list.querySelector('.module-list-title'))).toBe('Modulok');
  const cards = [...list.querySelectorAll('.module-card')];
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
  expect(text(cards[0].querySelector('.module-meta'))).toBe('Elolvasva · N3: 0 / 17 · Leckék: 0 / 57');
  expect(text(cards[4].querySelector('.module-meta'))).toMatch(/^\d+ (lezárva · \d+ zárható most|\/ \d+ lecke lezárva)$/);

  // egy lecke kiválasztva: a lecke sorai a Modulok fölött
  api.setLessonFilter('4');
  expect(slot.firstElementChild.classList.contains('lesson-grammar-btn')).toBe(true);
  expect(slot.lastElementChild.classList.contains('module-list')).toBe(true);
  expect(slot.querySelectorAll('.module-card')).toHaveLength(5);
  api.setLessonFilter('all');

  // a Statisztika Dekiru-fülén a Lecke-zárások sor marad
  api.renderDekiruLessonStats();
  const statsEntry = doc.querySelector('#dekiru-tests-slot .lesson-test-btn');
  expect(statsEntry.classList.contains('module-card')).toBe(false);

  // angol módban nincs szakasz
  api.setMode('english');
  expect(slot.hidden).toBe(true);
  expect(doc.querySelector('.module-list')).toBeNull();
});
