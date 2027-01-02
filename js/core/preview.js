// LexiLearn – core/preview.js
// Fejlesztés alatt álló nyelv: amíg nincs kész, a tanulók elől rejtve van (core/modes.js: LANG_INFO, preview). Rejtve nem választható,
// nem jelenik meg egyetlen képernyőn sem, és módváltással sem nyitható meg. A már elmentett haladását a tároló ettől még kezeli
// (fiókváltás, szinkron, mentésfájl), hogy a kapcsoló kikapcsolásával semmi se vesszen el.
//
// Ugyanígy rejthető egy fejlesztés alatt álló rész is, amely nem külön nyelv (PARTS): most az N3 próbavizsga (exam/n3.js).
//
// Kapcsoló, ezen az eszközön: az app címe után ?spanyol=be, illetve ?spanyol=ki (az N3-nál ?n3=be, ?n3=ki). A megnyitáskor dől el, és a
// következő megnyitásig nem változik. A paraméter a címből eltűnik, hogy egy továbbküldött vagy elmentett cím ne kapcsolja újra.
import { LANG_INFO, langOfMode } from './modes.js';

const flagOf = lang => `lexi_preview_${lang}`;
const LANGS = Object.keys(LANG_INFO);
const PARTS = ['n3']; // a kapcsolójuk neve ugyanez
const SWITCHES = [...LANGS.map(lang => [lang, LANG_INFO[lang].preview]), ...PARTS.map(part => [part, part])].filter(([, name]) => name);

function readAddress() {
  const url = new URL(location.href);
  const asked = SWITCHES.filter(([, name]) => ['be', 'ki'].includes(url.searchParams.get(name)));
  if (!asked.length) return;
  asked.forEach(([id, name]) => {
    if (url.searchParams.get(name) === 'be') localStorage.setItem(flagOf(id), '1'); else localStorage.removeItem(flagOf(id));
    url.searchParams.delete(name);
  });
  history.replaceState(history.state, '', url);
}
try { readAddress(); } catch (e) { /* nincs cím vagy localStorage: minden rejtve marad */ }

const switchedOn = id => { try { return localStorage.getItem(flagOf(id)) === '1'; } catch (e) { return false; } };
const SHOWN_LANGS = LANGS.filter(lang => !LANG_INFO[lang].preview || switchedOn(lang));
const isShownLang = lang => SHOWN_LANGS.includes(lang);
const isShownMode = mode => isShownLang(langOfMode(mode));
const SHOWN_PARTS = PARTS.filter(switchedOn);
const isShownPart = part => SHOWN_PARTS.includes(part);

export { SHOWN_LANGS, isShownLang, isShownMode, isShownPart };
