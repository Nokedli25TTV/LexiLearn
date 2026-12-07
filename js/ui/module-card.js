// LexiLearn – ui/module-card.js (V13.154)
// A Gyakorlás fül moduljainak kártyája a NihonCore Modulok oldalának mintájára: balra a modul kandzsija színes
// csempén (zöld vagy korall; emoji nélkül), jobbra a kategória kis nagybetűkkel, a cím, két sorban a leírás és
// alatta a haladás. A kártyák a Modulok szakaszban állnak (moduleListHtml).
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

// A Modulok szakasz: cím és a kártyák (üres listánál semmi)
function moduleListHtml(cards) {
  const body = cards.filter(Boolean).join('');
  return body.trim() ? `
    <section class="module-list" aria-labelledby="module-list-title">
      <h2 class="module-list-title" id="module-list-title">Modulok</h2>
      ${body}
    </section>` : '';
}

export { moduleCardHtml, moduleListHtml };
