// LexiLearn – ui/module-card.js (V13.154, V13.155)
// A modulok kártyája a NihonCore Modulok oldalának mintájára: balra a modul kandzsija színes
// csempén (zöld vagy korall; emoji nélkül), jobbra a kategória kis nagybetűkkel, a cím, két sorban a leírás és
// alatta a haladás. V13.155: a kártyák a Modulok fülön állnak (features/modules-screen.js).
import { escHtml } from '../core/util.js';

// cls: a modul saját osztálya (a tesztek és a stílus ezzel keresik); tone: 'green' | 'coral'
function moduleCardHtml({ cls = '', onclick, icon, tone = 'green', phase, title, desc, meta = '' }) {
  return `
    <button type="button" class="module-card${cls ? ` ${cls}` : ''}" onclick="${onclick}">
      <span class="module-icon is-${tone === 'coral' ? 'coral' : 'green'}" lang="ja" aria-hidden="true">${escHtml(icon)}</span>
      <span class="module-phase">${escHtml(phase)}</span>
      <span class="module-title">${escHtml(title)}</span>
      <span class="module-desc">${escHtml(desc)}</span>
      ${meta ? `<span class="module-meta">${escHtml(meta)}</span>` : ''}
    </button>`;
}

// A kártyák rácsa (üres listánál semmi)
function moduleListHtml(cards) {
  const body = cards.filter(Boolean).join('');
  return body.trim() ? `<div class="module-list">${body}</div>` : '';
}

export { moduleCardHtml, moduleListHtml };
