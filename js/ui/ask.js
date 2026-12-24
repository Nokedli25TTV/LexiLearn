// LexiLearn – ui/ask.js
// Eldöntendő kérdés egy párbeszédablakban: a fókusz a két gomb között marad, az Esc és a biztonságos válasz a „nem”.
import { closeModal } from './toast.js';

/**
 * @param id az ablak azonosítója; a gombjai: <előtag>-yes és <előtag>-no
 * @returns {{ answer: Promise<boolean|null>, cancel: () => void } | null} cancel: a kérdés tárgytalan lett, a válasz null
 */
function askInModal(id, prefix) {
  const modal = document.getElementById(id);
  if (!modal) return null;
  const yes = document.getElementById(`${prefix}-yes`), no = document.getElementById(`${prefix}-no`);
  const back = document.activeElement;
  modal.classList.add('open');
  modal.removeAttribute('inert');
  modal.setAttribute('aria-hidden', 'false');
  no.focus();
  let cancel;
  const answer = new Promise(resolve => {
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === no ? yes : no).focus(); }
    };
    const finish = value => {
      yes.onclick = no.onclick = null;
      modal.removeEventListener('keydown', onKey);
      closeModal(id);
      modal.setAttribute('inert', '');
      modal.setAttribute('aria-hidden', 'true');
      if (back && back.isConnected) back.focus?.();
      resolve(value);
    };
    cancel = () => finish(null);
    modal.addEventListener('keydown', onKey);
    yes.onclick = () => finish(true);
    no.onclick = () => finish(false);
  });
  return { answer, cancel };
}

export { askInModal };
