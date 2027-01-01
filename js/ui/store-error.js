// LexiLearn – ui/store-error.js
// HB-04: az indulás őre. Ha a mentett haladás nem olvasható be, az app nem indul el: teljes képernyős üzenet mondja meg, mi
// történt, hogy semmi sem veszett el, és mit lehet tenni. Alatta az app többi része nem érhető el (inert), így nem is menthet.
// Ha a betöltés csak lassú, egy másik szöveg jön, ami magától eltűnik, amint a haladás megérkezett.
// Az okok: core/store-check.js (StoreError.reason); a 'start' minden más hiba az indulás közben, a 'slow' a hosszú várakozás.
const LOST = 'A haladásod most nem tölthető be';
const TEXT = {
  library: { title: LOST, why: 'Az app egyik fájlja nem töltődött le, e nélkül a mentett adataid nem nyithatók meg. Ellenőrizd az internetkapcsolatot, és próbáld újra.' },
  database: { title: LOST, why: 'A böngésző nem tudta megnyitni az app tárhelyét ezen az eszközön. Zárd be a LexiLearn többi ablakát, és próbáld újra. Ha így sem megy, indítsd újra a böngészőt.' },
  read: { title: LOST, why: 'Az ezen az eszközön tárolt adataidat nem sikerült beolvasni. Próbáld újra, és ha így sem megy, indítsd újra a böngészőt.', data: true },
  start: { title: 'Az app most nem tudott elindulni', why: 'Indulás közben hiba történt. Próbáld újra.', data: true },
  slow: { title: 'A haladásod betöltése a szokásosnál tovább tart', why: 'Várj még egy kicsit: az app magától megnyílik, amint kész. Ha percek múlva sem történik semmi, próbáld újra.' }
};
const SAFE = 'Az app nem törölt és nem írt felül semmit. Azért nem indult el, hogy a mentett haladásod biztosan megmaradjon.';
const KEEP = 'A böngésző adatait ne töröld: azzal az ezen az eszközön tárolt haladás is elveszne.';

const page = { reload: () => location.reload(), slowMs: 10000 }; // a tesztek cserélik

let panel = null;
let covered = [];

function showStoreError(reason) {
  const { title, why, data } = TEXT[reason] || TEXT.start;
  hideStoreError();
  panel = document.createElement('div');
  panel.id = 'store-error';
  panel.className = 'store-error';
  panel.setAttribute('role', 'alertdialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'store-error-title');
  panel.setAttribute('aria-describedby', 'store-error-text');
  panel.innerHTML = `
    <div class="se-inner">
      <p class="se-brand" aria-hidden="true">LexiLearn</p>
      <div class="se-text">
        <h1 id="store-error-title">${title}</h1>
        <div id="store-error-text"><p>${why}</p>${reason === 'slow' ? '' : `<p class="se-safe">${SAFE}</p><p>${KEEP}</p>`}</div>
      </div>
      <div class="se-actions">
        <button type="button" class="se-retry">Újrapróbálom</button>
        ${data ? '<a class="btn-quiet" href="recover.html">Mentett adatok ellenőrzése</a>' : ''}
      </div>
    </div>`;
  covered = [...document.body.children].filter(x => !/^(SCRIPT|STYLE)$/.test(x.tagName) && !x.hasAttribute('inert'));
  covered.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('nav-locked');
  document.body.append(panel);
  const retry = panel.querySelector('.se-retry');
  retry.addEventListener('click', () => page.reload());
  retry.focus({ preventScroll: true });
}

function hideStoreError() {
  if (!panel) return;
  panel.remove();
  covered.forEach(x => x.removeAttribute('inert'));
  document.body.classList.remove('nav-locked');
  panel = null;
  covered = [];
}

// Az indulás (js/main.js): igaz, ha az app a mentett haladással elindult
async function guardStart(load) {
  const timer = setTimeout(() => showStoreError('slow'), page.slowMs);
  try { await load(); } catch (err) {
    console.error('[LexiLearn] Az app nem indult el:', err, err?.cause || '');
    clearTimeout(timer);
    showStoreError(err?.reason || 'start');
    return false;
  }
  clearTimeout(timer);
  hideStoreError();
  return true;
}

export { guardStart, page as _storeErrorPage };
