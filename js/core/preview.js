// LexiLearn – core/preview.js
// Fejlesztés alatt álló nyelv: amíg nincs kész, a tanulók elől rejtve van (core/modes.js: LANG_INFO, preview). Rejtve nem választható,
// nem jelenik meg egyetlen képernyőn sem, és módváltással sem nyitható meg. A már elmentett haladását a tároló ettől még kezeli
// (fiókváltás, szinkron, mentésfájl), hogy a kapcsoló kikapcsolásával semmi se vesszen el.
//
// Kapcsoló, ezen az eszközön: az app címe után ?spanyol=be, illetve ?spanyol=ki. A megnyitáskor dől el, és a következő megnyitásig
// nem változik. A paraméter a címből eltűnik, hogy egy továbbküldött vagy elmentett cím ne kapcsolja újra.
import { LANG_INFO, langOfMode } from './modes.js';

const flagOf = lang => `lexi_preview_${lang}`;
const LANGS = Object.keys(LANG_INFO);

function readAddress() {
  const url = new URL(location.href);
  const asked = LANGS.map(lang => [lang, LANG_INFO[lang].preview]).filter(([, name]) => name && ['be', 'ki'].includes(url.searchParams.get(name)));
  if (!asked.length) return;
  asked.forEach(([lang, name]) => {
    if (url.searchParams.get(name) === 'be') localStorage.setItem(flagOf(lang), '1'); else localStorage.removeItem(flagOf(lang));
    url.searchParams.delete(name);
  });
  history.replaceState(history.state, '', url);
}
try { readAddress(); } catch (e) { /* nincs cím vagy localStorage: minden rejtve marad */ }

const switchedOn = lang => { try { return localStorage.getItem(flagOf(lang)) === '1'; } catch (e) { return false; } };
const SHOWN_LANGS = LANGS.filter(lang => !LANG_INFO[lang].preview || switchedOn(lang));
const isShownLang = lang => SHOWN_LANGS.includes(lang);
const isShownMode = mode => isShownLang(langOfMode(mode));

export { SHOWN_LANGS, isShownLang, isShownMode };
