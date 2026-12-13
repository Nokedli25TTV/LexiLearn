// V13.174: a fejléc fiókgombja és a Profil csoportjai. A Profil már csak a fiókgombról nyílik: a gomb felirata
// (képernyőolvasónak) a bejelentkezést és a szinkron állapotát is kimondja, a Profil képernyőn aria-current="page"
// és kiemelt keret jelzi az aktív helyet, az érintési felülete 44 px (a látható kör marad 38 px). A Profil tartalma
// változatlan, csak csoportokba rendezve: felül a Fiók és szinkron, alatta a Beállítások (Tanulás, Megjelenés és
// hang, Emlékeztető, Adatok, Névjegy). Kana módban az egész Tanulás csoport rejtve van.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, beforeAll } from 'vitest';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wait = ms => new Promise(r => setTimeout(r, ms));

describe('fiókgomb és Profil csoportok', () => {
  let api, win, doc, btn;
  const label = () => btn.getAttribute('aria-label');
  const auth = user => win.dispatchEvent(new win.CustomEvent('lexi:authChanged', { detail: { user } }));
  const sync = status => win.dispatchEvent(new win.CustomEvent('lexi:syncStatus', { detail: { status } }));
  const norm = el => el.textContent.replace(/\s+/g, ' ').trim();

  beforeAll(async () => {
    ({ api, win } = await bootApp());
    doc = win.document;
    for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
    btn = doc.getElementById('account-btn');
  });

  it('a felirat a bejelentkezést és a szinkron állapotát mondja ki, ismeretlen állapotot nem vesz át', () => {
    expect(api.accountLabel(null, '')).toBe('Profil és beállítások');
    expect(api.accountLabel(false, 'synced')).toBe('Profil és beállítások, nincs bejelentkezve');
    expect(api.accountLabel(true, '')).toBe('Profil és beállítások, bejelentkezve');
    expect(api.accountLabel(true, 'pending')).toBe('Profil és beállítások, bejelentkezve, mentésre vár');
    expect(api.accountLabel(true, 'syncing')).toBe('Profil és beállítások, bejelentkezve, szinkronizál');
    expect(api.accountLabel(true, 'synced')).toBe('Profil és beállítások, bejelentkezve, szinkronizálva');
    expect(api.accountLabel(true, 'error')).toBe('Profil és beállítások, bejelentkezve, hiba a szinkronizálás során');
    expect(api.accountLabel(true, 'toString')).toBe('Profil és beállítások, bejelentkezve');
    expect(api.accountLabel(true, '__proto__')).toBe('Profil és beállítások, bejelentkezve');
    expect(api.accountLabel(true, undefined)).toBe('Profil és beállítások, bejelentkezve');

    // A gomb a Firebase jelzéséig az alapfeliratot viseli, és a Profilra visz
    expect(btn.tagName).toBe('BUTTON');
    expect(label()).toBe('Profil és beállítások');
    expect(btn.getAttribute('onclick')).toBe("showScreen('profile')");
  });

  it('a gomb felirata követi a bejelentkezést és a szinkron eseményeit', () => {
    auth(null);
    expect(label()).toBe('Profil és beállítások, nincs bejelentkezve');
    sync('synced'); // kijelentkezve a szinkron állapot nem számít
    expect(label()).toBe('Profil és beállítások, nincs bejelentkezve');

    auth({ displayName: 'Teszt', email: 'teszt@example.com', photoURL: '' });
    expect(label()).toBe('Profil és beállítások, bejelentkezve');
    sync('pending');
    expect(label()).toBe('Profil és beállítások, bejelentkezve, mentésre vár');
    sync('syncing');
    expect(label()).toBe('Profil és beállítások, bejelentkezve, szinkronizál');
    sync('synced');
    expect(label()).toBe('Profil és beállítások, bejelentkezve, szinkronizálva');
    expect(doc.getElementById('sync-status').className).toBe('sync-status sync-synced');
    sync('error');
    expect(label()).toBe('Profil és beállítások, bejelentkezve, hiba a szinkronizálás során');
    sync('valami-más');
    expect(label()).toBe('Profil és beállítások, bejelentkezve');
    // Hiányzó részlet sem dob hibát
    expect(() => win.dispatchEvent(new win.CustomEvent('lexi:syncStatus'))).not.toThrow();
    expect(label()).toBe('Profil és beállítások, bejelentkezve');

    // Kijelentkezés után a régi szinkron állapot nem marad meg
    sync('synced');
    auth(null);
    expect(label()).toBe('Profil és beállítások, nincs bejelentkezve');
    auth({ displayName: 'Teszt', email: 'teszt@example.com' });
    expect(label()).toBe('Profil és beállítások, bejelentkezve');
    auth(null);
  });

  it('a Profil képernyőn a gomb az aktív hely (aria-current, kiemelt keret), máshol nem', () => {
    api.setMode('japanese');
    for (const key of ['home', 'dashboard', 'modules', 'stats', 'grammar', 'path']) {
      api.showScreen(key);
      expect(btn.classList.contains('is-active')).toBe(false);
      expect(btn.hasAttribute('aria-current')).toBe(false);
    }
    api.showScreen('profile');
    expect(doc.body.dataset.screen).toBe('profile');
    expect(btn.classList.contains('is-active')).toBe(true);
    expect(btn.getAttribute('aria-current')).toBe('page');
    // Az alsó sávban ilyenkor semmi sem aktív
    expect(doc.querySelectorAll('#bottom-nav .nav-item.active, #bottom-nav [aria-current]').length).toBe(0);
    api.showScreen('home');
    expect(btn.classList.contains('is-active')).toBe(false);
    expect(btn.hasAttribute('aria-current')).toBe(false);
  });

  it('a stílus: 44 px-es érintési felület a 38 px-es kör körül, kiemelt keret a Profilon', () => {
    const css = readFileSync(path.join(ROOT, 'style.css'), 'utf8');
    expect(css).toMatch(/\.account-btn \{[^}]*width: 38px;[^}]*height: 38px;/);
    // border-box: a 38 px-ből 2-2 px a keret, a 34 px-es belső dobozhoz képest 5-5 px kifelé: 44 px
    expect(css).toMatch(/\.account-btn::after \{[^}]*position: absolute;[^}]*inset: -5px;/);
    expect(css).toMatch(/\.account-btn\.is-active \{[^}]*border-color: var\(--primary\);/);
  });

  it('a Profil csoportjai: felül a Fiók és szinkron, alatta a Beállítások öt csoportja', () => {
    const profile = doc.querySelector('#screen-profile .profile');
    expect(norm(profile.querySelector('h1'))).toBe('Profil');

    // A legfelső szint: cím, fiók kártya, Beállítások
    const top = [...profile.children].map(el => el.className || el.tagName);
    expect(top).toEqual(['page-title', 'pf-group', 'pf-settings']);
    const account = profile.children[1];
    expect(account.getAttribute('aria-labelledby')).toBe('pf-account-title');
    expect(account.querySelector('h2').id).toBe('pf-account-title');
    expect(norm(account.querySelector('h2'))).toBe('Fiók és szinkron');
    expect(account.querySelector('#auth-login-block')).not.toBeNull();
    expect(account.querySelector('#auth-user-block')).not.toBeNull();

    const settings = profile.querySelector('.pf-settings');
    expect(settings.getAttribute('aria-labelledby')).toBe('pf-settings-title');
    expect(norm(settings.querySelector(':scope > h2'))).toBe('Beállítások');

    const groups = [...settings.querySelectorAll(':scope > .pf-group')];
    expect(groups.map(g => norm(g.querySelector(':scope > h3')))).toEqual(['Tanulás', 'Megjelenés és hang', 'Emlékeztető', 'Adatok', 'Névjegy']);
    groups.forEach(g => {
      const h3 = g.querySelector(':scope > h3');
      expect(h3.classList.contains('pf-group-title')).toBe(true);
      expect(g.getAttribute('aria-labelledby')).toBe(h3.id);
      expect(g.tagName).toBe('SECTION');
    });

    // Mi melyik csoportba került (a tartalom és az azonosítók változatlanok)
    const sub = g => [...g.querySelectorAll(':scope > .pf-section > h4')].map(h => h.id);
    expect(sub(groups[0])).toEqual(['pf-goal-title', 'pf-review-title', 'pf-rstyle-title']);
    expect(sub(groups[1])).toEqual(['pf-look-title', 'pf-sound-title']);
    expect(sub(groups[2])).toEqual([]);
    expect(groups[2].querySelector('h3').id).toBe('pf-reminder-title');
    expect(sub(groups[3])).toEqual(['pf-words-title', 'pf-backup-title']);
    expect(sub(groups[4])).toEqual(['pf-sources-title']);
    const inGroup = (i, sel) => expect(groups[i].querySelector(sel)).not.toBeNull();
    ['#goal-segmented', '#review-segmented', '#review-style-segmented'].forEach(sel => inGroup(0, sel));
    ['#theme-switch', '#mix-audio-switch', '#mix-audio-text', '#mix-audio-unsupported'].forEach(sel => inGroup(1, sel));
    ['#reminder-time'].forEach(sel => inGroup(2, sel));
    ['#file-import', '#storage-info'].forEach(sel => inGroup(3, sel));
    ['#pf-version'].forEach(sel => inGroup(4, sel));
    expect(groups[3].querySelectorAll('.pf-item').length).toBe(2);

    // A címszintek sorrendben: h1, h2, h3, h4 (nincs ugrás)
    const levels = [...profile.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(h => Number(h.tagName[1]));
    levels.forEach((lv, i) => { if (i) expect(lv - levels[i - 1]).toBeLessThanOrEqual(1); });
    expect(Math.max(...levels)).toBe(4);
    expect(profile.querySelectorAll('[id]').length).toBe(new Set([...profile.querySelectorAll('[id]')].map(e => e.id)).size);
  });

  it('a szavas beállítások egy csoportban: Kana módban az egész Tanulás csoport rejtve', () => {
    const marked = [...doc.querySelectorAll('[data-word-setting]')];
    expect(marked.length).toBe(1);
    expect(norm(marked[0].querySelector('h3'))).toBe('Tanulás');

    api.setMode('kana');
    api.showScreen('profile');
    expect(marked[0].hidden).toBe(true);
    const shown = [...doc.querySelectorAll('.pf-settings > .pf-group')].filter(g => !g.hidden).map(g => norm(g.querySelector('h3')));
    expect(shown).toEqual(['Megjelenés és hang', 'Emlékeztető', 'Adatok', 'Névjegy']);

    api.setMode('japanese');
    api.showScreen('profile');
    expect(marked[0].hidden).toBe(false);
    expect(doc.getElementById('pf-goal-mode').textContent).toBe('Japán');
    api.showScreen('home');
  });
});
