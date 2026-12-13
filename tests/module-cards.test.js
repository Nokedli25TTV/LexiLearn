// V13.154: a modulok kártyái a NihonCore Modulok oldalának mintájára. V13.174: a kártyák a Modulok képernyőn (az alsó
// sáv saját menüpontja), négy témacsoportban: Nyelvtan és mondatok (Nyelvtan, Nyelvtani minták, Mondat-Mester, Szabad
// fordítás), Szavak és alakok (Alap igék, Ragozás, Számlálók, Dátum és idő), Hallás (Hallás & Kiejtés), Számonkérés
// (Dolgozatok, Lecke-zárások); mindegyiken a kandzsi ikon (emoji nélkül) saját csempeszínnel, a kategória, a cím, a
// leírás, a haladás és a nyíl. A modulok alképernyői alatt a Modulok pont világít, a vissza gombjuk a Modulok
// képernyőre visz. A Statisztika Dekiru-fülén a Lecke-zárások sor marad.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const EMOJI = /\p{Extended_Pictographic}/u;

it('Modulok képernyő: csoportok, kártyák, színek, sorrend, visszaút a Modulok képernyőre', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  api.setMode('japanese');
  api.showScreen('modules');
  expect(doc.body.dataset.screen).toBe('modules');
  expect(doc.getElementById('screen-modules').classList.contains('active')).toBe(true);
  expect(text(doc.querySelector('#screen-modules .page-title'))).toBe('Modulok');
  const mods = doc.getElementById('modules-body');
  expect(text(mods.querySelector('.mods-intro'))).toBe('11 modul, témák szerint. Mindegyikben te választod a módot, a szűrőket és a kör hosszát.');

  // A négy témacsoport: a címük h2, a szakasz ezzel van megnevezve, mindegyikben egy kártyarács
  const groups = [...mods.querySelectorAll('section.mods-group')];
  expect(groups.map(g => text(g.querySelector('h2.mods-group-title')))).toEqual(['Nyelvtan és mondatok', 'Szavak és alakok', 'Hallás', 'Számonkérés']);
  groups.forEach(g => {
    const h = g.querySelector('h2.mods-group-title');
    expect(g.getAttribute('aria-labelledby')).toBe(h.id);
    expect(g.querySelectorAll(':scope > .module-list').length).toBe(1);
  });
  expect(groups.map(g => [...g.querySelectorAll('.module-title')].map(text))).toEqual([
    ['Nyelvtan', 'Nyelvtani minták', 'Mondat-Mester', 'Szabad fordítás'],
    ['Alap igék', 'Ragozás', 'Számlálók', 'Dátum és idő'],
    ['Hallás & Kiejtés'],
    ['Dolgozatok', 'Lecke-zárások']
  ]);
  expect(api.moduleGroups().map(g => g.id)).toEqual(['grammar', 'forms', 'listening', 'check']);

  const cards = [...mods.querySelectorAll('.module-list .module-card')];
  const pick = sel => cards.map(c => text(c.querySelector(sel)));
  expect(pick('.module-title')).toEqual(['Nyelvtan', 'Nyelvtani minták', 'Mondat-Mester', 'Szabad fordítás', 'Alap igék', 'Ragozás', 'Számlálók', 'Dátum és idő', 'Hallás & Kiejtés', 'Dolgozatok', 'Lecke-zárások']);
  expect(pick('.module-icon')).toEqual(['文', '型', '句', '作', '動', '活', '数', '時', '聴', '験', '試']);
  expect(cards.map(c => c.querySelector('.module-icon').className)).toEqual(['module-icon is-green', 'module-icon is-olive', 'module-icon is-teal', 'module-icon is-slate', 'module-icon is-brown', 'module-icon is-coral', 'module-icon is-blue', 'module-icon is-violet', 'module-icon is-rose', 'module-icon is-indigo', 'module-icon is-amber']);
  expect(pick('.module-phase')).toEqual(['Mondatszintű nyelvtan', 'Mintázatok', 'Mondatépítés', 'Magyarról japánra', 'Masu-alak', 'Igeragozás', 'Számolás', 'Naptár és óra', 'Hallás', 'Időre is', 'Számonkérés']);
  expect(cards.map(c => c.getAttribute('onclick'))).toEqual(['openGrammarScreen()', 'openPatternsScreen()', 'openSentenceScreen()', 'openProductionScreen()', 'openMasuScreen()', 'openConjScreen()', 'openCounterScreen()', 'openDatetimeScreen()', 'openListeningScreen()', 'openExamScreen()', 'openLessonTests()']);
  cards.forEach(c => {
    expect(c.tagName).toBe('BUTTON');
    expect(c.querySelector('.module-icon').getAttribute('aria-hidden')).toBe('true');
    expect(c.querySelector('.module-chev').getAttribute('aria-hidden')).toBe('true');
    expect(text(c.querySelector('.module-desc')).length).toBeGreaterThan(20);
    expect(text(c.querySelector('.module-meta')).length).toBeGreaterThan(5);
    expect(text(c)).not.toMatch(EMOJI);
    expect(text(c)).not.toMatch(/—|!/);
  });
  expect(text(mods)).not.toMatch(/—|!/);
  expect(text(cards[0].querySelector('.module-meta'))).toBe('N3: 0 / 17 elolvasva · Leckék: 0 / 57 elsajátítva'); // V13.173
  expect(text(cards[1].querySelector('.module-meta'))).toBe('JLPT N5–N3 · 283 minta');
  expect(text(cards[3].querySelector('.module-meta'))).toBe('JLPT N5–N3 · 1692 mondat');
  expect(text(cards[4].querySelector('.module-meta'))).toBe('JLPT N5 · 8 ige');
  expect(text(cards[8].querySelector('.module-meta'))).toBe('134 hanganyag · 1065 mondat');
  expect(text(cards[9].querySelector('.module-meta'))).toBe('14 dolgozat · 30–90 perc');
  expect(text(cards[10].querySelector('.module-meta'))).toMatch(/^\d+ (lezárva · \d+ zárható most|\/ \d+ lecke lezárva)$/);

  // A modulok alképernyői alatt a Modulok pont világít; a vissza gomb „Modulok”, és a Modulok képernyőre visz
  const nav = () => doc.querySelector('.bottom-nav [data-screen="modules"]');
  expect(nav().classList.contains('active')).toBe(true);
  expect(nav().getAttribute('aria-current')).toBe('page');
  expect(doc.querySelector('.bottom-nav [data-screen="dashboard"]').classList.contains('active')).toBe(false);
  [
    ['openGrammarScreen', 'grammarScreenBack', 'grammar'],
    ['openPatternsScreen', 'patternsScreenBack', 'patterns'],
    ['openSentenceScreen', 'sentenceScreenBack', 'sentence'],
    ['openMasuScreen', 'masuScreenBack', 'masu'],
    ['openConjScreen', 'conjScreenBack', 'conj'],
    ['openCounterScreen', 'counterScreenBack', 'counter'],
    ['openDatetimeScreen', 'datetimeScreenBack', 'datetime'],
    ['openProductionScreen', 'productionScreenBack', 'production'],
    ['openListeningScreen', 'listeningScreenBack', 'listening'],
    ['openExamScreen', 'examScreenBack', 'exam'],
    ['openLessonTests', 'lessonTestsBack', 'lessons']
  ].forEach(([open, close, screen]) => {
    api[open]();
    expect(doc.body.dataset.screen).toBe(screen);
    expect(nav().classList.contains('active')).toBe(true);
    const btn = doc.querySelector(`#screen-${screen} .goal-back[onclick="${close}()"]`);
    expect(btn.getAttribute('aria-label')).toBe('Vissza: Modulok');
    expect(text(btn)).toBe('Modulok');
    api[close]();
    expect(doc.body.dataset.screen).toBe('modules');
    expect(nav().classList.contains('active')).toBe(true);
    expect(mods.querySelectorAll('.module-card').length).toBe(11);
  });

  // A Statisztika Dekiru-fülén a Lecke-zárások sor marad
  api.renderDekiruLessonStats();
  const statsEntry = doc.querySelector('#dekiru-tests-slot .lesson-test-btn');
  expect(statsEntry.classList.contains('module-card')).toBe(false);
});
