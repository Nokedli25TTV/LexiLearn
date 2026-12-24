// LexiLearn – ui/module-card.js (V13.154, V13.155, V13.174)
// A modulok kártyája a NihonCore Modulok oldalának mintájára: balra a modul kandzsija színes
// csempén (emoji nélkül), jobbra a kategória kis nagybetűkkel, a cím, két sorban a leírás, alatta a haladás, a
// szélén nyíl. V13.174: a kártyák a Modulok képernyőn állnak, témacsoportokban (features/modules-screen.js); modulonként
// saját csempeszín, hogy sok modul mellett is megkülönböztethetők legyenek.
import { escHtml } from '../core/util.js';

const TONES = ['green', 'coral', 'blue', 'violet', 'amber', 'teal', 'rose', 'olive', 'slate', 'brown', 'indigo'];
const CHEVRON = '<svg class="module-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';

// cls: a modul saját osztálya (a tesztek és a stílus ezzel keresik); tone: green | coral | blue | violet | amber | teal
// | rose | olive | slate | brown | indigo (V13.157: a teal a Mondat-Mesteré; V13.158: a rose a Hallás & Kiejtésé; V13.159: az
// olive a Nyelvtani mintáké; V13.160: a slate a Szabad fordításé; V13.161: a brown az Alap igéké; V13.164: az indigo a
// Dolgozatoké)
// lang: a csempe jelének nyelve
function moduleCardHtml({ cls = '', onclick, icon, tone = 'green', phase, title, desc, meta = '', lang = 'ja' }) {
  return `
    <button type="button" class="module-card${cls ? ` ${cls}` : ''}" onclick="${onclick}">
      <span class="module-icon is-${TONES.includes(tone) ? tone : 'green'}" lang="${lang}" aria-hidden="true">${escHtml(icon)}</span>
      <span class="module-phase">${escHtml(phase)}</span>
      <span class="module-title">${escHtml(title)}</span>
      <span class="module-desc">${escHtml(desc)}</span>
      ${meta ? `<span class="module-meta">${escHtml(meta)}</span>` : ''}
      ${CHEVRON}
    </button>`;
}

// A kártyák rácsa (üres listánál semmi)
function moduleListHtml(cards) {
  const body = cards.filter(Boolean).join('');
  return body.trim() ? `<div class="module-list">${body}</div>` : '';
}

export { moduleCardHtml, moduleListHtml };
