// LexiLearn – features/modules-screen.js (V13.155)
// A Modulok fül (alsó menü, a NihonCore Modulok oldalának helye): japán módban a modulok kártyái egy oszlopban
// (széles kijelzőn kettőben): Nyelvtan, Ragozás, Számlálók, Dátum és idő, Lecke-zárások. A modulok alképernyői
// innen nyílnak, és ide térnek vissza; a Gyakorlás fülön így újra csak a szólista van (a kiválasztott lecke
// nyelvtana és zárása ott marad, a szűrőhöz tartozik). Más módban egy mondat a japán módról.
import { conjEntryHtml } from '../conj/practice.js';
import { currentMode } from '../core/state.js';
import { counterEntryHtml } from '../counter/practice.js';
import { datetimeEntryHtml } from '../datetime/practice.js';
import { lessonTestsCardHtml } from '../practice/lesson-test.js';
import { moduleListHtml } from '../ui/module-card.js';
import { grammarEntryHtml } from './grammar.js';

function modulesCards() {
  return [grammarEntryHtml(), conjEntryHtml(), counterEntryHtml(), datetimeEntryHtml(), lessonTestsCardHtml()].filter(Boolean);
}

function renderModulesScreen() {
  const body = document.getElementById('mod-body');
  const sub = document.getElementById('mod-sub');
  if (!body) return;
  if (currentMode !== 'japanese') {
    if (sub) sub.innerHTML = '';
    body.innerHTML = '<p class="lt-note">A modulok a japán módhoz tartoznak. Válts japán módra a fejlécben.</p>';
    return;
  }
  const cards = modulesCards();
  if (sub) sub.innerHTML = `<span><b>${cards.length}</b> modul</span><span>szabad gyakorlás</span>`;
  body.innerHTML = `
    <p class="pf-text mod-intro">Minden modul külön is megnyitható: te választod a módot, a szűrőket és a kör hosszát.</p>
    ${moduleListHtml(cards)}`;
}

export { renderModulesScreen };
