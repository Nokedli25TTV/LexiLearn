// LexiLearn – features/modules-screen.js (V13.174)
// A Modulok képernyő: az alsó sáv saját menüpontja (Kezdőlap, Gyakorlás, Modulok, Statisztika). Csak japán szókincs
// módban látszik, mert a modulok ott működnek; más területen a menüpont rejtve, a képernyő helyett a Kezdőlap nyílik
// (ui/screens.js). A kártyákat a modulok maguk adják (xxxEntryHtml, ui/module-card.js), itt csak témacsoportokba
// rendeződnek: Nyelvtan és mondatok, Szavak és alakok, Hallás, Számonkérés. A modulok vissza gombja és a körből
// kilépés ide tér vissza (openModules). V13.155–V13.173 között ugyanezek a kártyák a Gyakorlás fül Modulok nézetében
// álltak, egy listában.
// A spanyolnak saját csoportjai vannak (spanish/modules.js); a kártyái a nyelvtan letöltése után jelennek meg.
import { conjEntryHtml } from '../conj/practice.js';
import { byLang, modeInfo } from '../core/modes.js';
import { currentMode } from '../core/state.js';
import { escHtml } from '../core/util.js';
import { counterEntryHtml } from '../counter/practice.js';
import { datetimeEntryHtml } from '../datetime/practice.js';
import { examEntryHtml } from '../exam/practice.js';
import { listeningEntryHtml } from '../listening/practice.js';
import { masuEntryHtml } from '../masu/practice.js';
import { patternsEntryHtml } from '../patterns/practice.js';
import { lessonTestsCardHtml } from '../practice/lesson-test.js';
import { productionEntryHtml } from '../production/practice.js';
import { sentenceEntryHtml } from '../sentence/practice.js';
import { courseNoteHtml, esModuleCard } from '../spanish/modules.js';
import { moduleListHtml } from '../ui/module-card.js';
import { grammarEntryHtml } from './grammar.js';

// A témacsoportok sorrendben; egy csoporton belül a kártyák sorrendje is rögzített
const MODULE_GROUPS = [
  { id: 'grammar', name: 'Nyelvtan és mondatok', cards: () => [grammarEntryHtml(), patternsEntryHtml(), sentenceEntryHtml(), productionEntryHtml()] },
  { id: 'forms', name: 'Szavak és alakok', cards: () => [masuEntryHtml(), conjEntryHtml(), counterEntryHtml(), datetimeEntryHtml()] },
  { id: 'listening', name: 'Hallás', cards: () => [listeningEntryHtml()] },
  { id: 'check', name: 'Számonkérés', cards: () => [examEntryHtml(), lessonTestsCardHtml()] }
];

const SPANISH_GROUPS = [
  { id: 'grammar', name: 'Nyelvtan és mondatok', cards: () => ['grammar', 'order', 'cloze'].map(esModuleCard) },
  { id: 'forms', name: 'Szavak és alakok', cards: () => [esModuleCard('conj')] },
  { id: 'errors', name: 'Javítás', cards: () => [esModuleCard('errors')] }
];

const hasModules = () => !!modeInfo(currentMode)?.modules;

// A csoportok a kártyáikkal (üres kártya és üres csoport nélkül)
function moduleGroups() {
  if (!hasModules()) return [];
  return byLang(currentMode, { english: [], japanese: MODULE_GROUPS, spanish: SPANISH_GROUPS })
    .map(g => ({ id: g.id, name: g.name, cards: g.cards().filter(c => typeof c === 'string' && c.trim()) }))
    .filter(g => g.cards.length);
}

function renderModulesScreen() {
  const body = typeof document !== 'undefined' ? document.getElementById('modules-body') : null;
  if (!body) return;
  const groups = moduleGroups();
  const note = currentMode === 'spanish' ? courseNoteHtml() : '';
  if (note) { body.innerHTML = note; return; }
  if (!groups.length) {
    body.innerHTML = '<p class="mods-intro">A modulok a japán szókincshez tartoznak. Válts japán szókincsre a fejlécben.</p>';
    return;
  }
  const n = groups.reduce((s, g) => s + g.cards.length, 0);
  body.innerHTML = `
    <p class="mods-intro">${n} modul, témák szerint. Mindegyikben te választod a módot, a szűrőket és a kör hosszát.</p>
    ${groups.map(g => `
    <section class="mods-group" aria-labelledby="mods-${g.id}">
      <h2 class="mods-group-title" id="mods-${g.id}">${escHtml(g.name)}</h2>
      ${moduleListHtml(g.cards)}
    </section>`).join('')}`;
}

if (typeof document !== 'undefined') {
  document.addEventListener('lexi:es-course', () => { if (document.body.dataset.screen === 'modules') renderModulesScreen(); });
}

export { MODULE_GROUPS, moduleGroups, renderModulesScreen };
