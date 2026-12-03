// LexiLearn – ui/romaji-peek.js
// V13.142: a japán szó romajija nincs kiírva a kártyára, a szem gombbal lehet megnézni (mint a Gyakorlásban),
// hogy a kanát olvasd, ne a romajit. Az ismétlő (V13.142) és a tanuló kártya (V13.143) előoldalán.
// Kártyánként rejtve indul; a gomb nem fordítja meg a kártyát (data-no-swipe), és nem veszi el a fókuszt
// a beviteli mezőtől (gépelés közben a billentyűzet nyitva marad). Az ütemezést nem befolyásolja.
import { escHtml } from '../core/util.js';

const eyeIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

function romajiPeekHtml(romaji) {
  return `<button type="button" class="romaji-peek" data-no-swipe onclick="toggleRomajiPeek(this)" aria-pressed="false" aria-label="Romaji felfedése" title="Romaji felfedése">
              ${eyeIcon}<span class="romaji-peek-text" lang="ja-Latn" hidden>${escHtml(romaji)}</span>
            </button>`;
}

function toggleRomajiPeek(btn) {
  if (!btn || !btn.classList || !btn.classList.contains('romaji-peek')) return;
  const on = btn.getAttribute('aria-pressed') !== 'true';
  btn.setAttribute('aria-pressed', String(on));
  btn.classList.toggle('is-on', on);
  btn.querySelector('.romaji-peek-text').hidden = !on;
  const label = on ? 'Romaji elrejtése' : 'Romaji felfedése';
  btn.setAttribute('aria-label', label);
  btn.title = label;
}

// A kártya kirajzolása után: a gomb lenyomása ne vegye el a fókuszt (a mező fókuszban marad)
function mountRomajiPeek(root) {
  if (!root) return;
  root.querySelectorAll('.romaji-peek').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
}

export { mountRomajiPeek, romajiPeekHtml, toggleRomajiPeek };
