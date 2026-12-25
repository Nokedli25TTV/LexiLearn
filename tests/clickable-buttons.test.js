// V13.168: a kattintható elemek egységes gombos megjelenítése.
// - Művelet csak valódi <button> (vagy summary, input) lehet: nincs onclick-es div/span/p, és nincs href="#" link.
//   Két tudatos kivétel: a rejtett verzió-koppintás (pf-version, 5 koppintásra a fejlesztői panel) és a szólista sötét
//   háttere (lib-scrim, mellette bezáró gomb van).
// - A logó gomb, a frissítési értesítő Frissítés gombja kattintható (a toast maga pointer-events: none).
// - A párbeszéd "Csak japánul" módjában soronként Fordítás gomb; a sorra koppintás is működik.
// - A korábban szövegnek látszó gombok keretet és halvány hátteret kapnak, nem globális szabállyal.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { courseReady } from './harness/course.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const listJs = dir => readdirSync(path.join(ROOT, dir)).flatMap(name => {
  const rel = `${dir}/${name}`;
  return statSync(path.join(ROOT, rel)).isDirectory() ? listJs(rel) : name.endsWith('.js') ? [rel] : [];
});
const SOURCES = ['index.html', ...listJs('js')].map(f => [f, read(f)]);
const CSS = read('style.css');

// A korábban szövegnek látszó műveletek (V13.168 felmérés): mindnek keretes, halvány hátterű alapszabály kell
const SOFT = ['.goal-back', '.wi-back', '.link-btn', '.review-queue-link', '.miss-more', '.gr-nav-btn', '.btn-quiet', '.dont-know',
  '.es-key', '.lq-show', '.menu-link', '.tool-btn', '.btn-ghost', '.kq-dunno', '.cr-peek', '.card-link', '.pf-item', '.jl-track-open',
  '.mat-legend li > button', '.viz-table summary', '.inspect-suspended summary'];

// Az adott szelektor (egyedüli szelektorként álló) szabályainak törzse
function rulesFor(sel) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(CSS))) {
    const sels = m[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map(s => s.trim());
    if (sels.includes(sel)) out.push(m[2]);
  }
  return out;
}

describe('műveletek valódi gombokkal', () => {
  it('nincs onclick-es div, span, p vagy más nem gomb elem (a két tudatos kivételen kívül)', () => {
    const found = [];
    for (const [f, src] of SOURCES) {
      for (const m of src.matchAll(/<(div|span|p|li|td|tr|img|section|article|i|em|strong|small|h[1-6]|label)\b[^>]*\bonclick=/g)) {
        const tag = m[0];
        if (/id="pf-version"/.test(tag) || /id="lib-scrim"/.test(tag)) continue;
        found.push(`${f}: ${tag.slice(0, 80)}`);
      }
    }
    expect(found).toEqual([]);
  });

  it('nincs href="#" vagy javascript: link, ami valójában műveletet indít', () => {
    const found = SOURCES.flatMap(([f, src]) => [...src.matchAll(/<a\b[^>]*href="(#|javascript:)[^"]*"[^>]*>/g)].map(m => `${f}: ${m[0]}`));
    expect(found).toEqual([]);
  });

  it('a kivételek megmaradtak, de nem gombnak álcázva', () => {
    const html = read('index.html');
    expect(html).toMatch(/<p class="pf-version" id="pf-version" onclick="tapVersion\(\)">/);
    expect(html).toMatch(/<div class="scrim" id="lib-scrim" hidden onclick="closeLibraryOverlays\(\)">/);
  });

  it('a külső hivatkozások valódi linkek maradnak', () => {
    const html = read('index.html');
    const ext = [...html.matchAll(/<a href="https:[^"]+" target="_blank" rel="noopener">/g)];
    expect(ext.length).toBeGreaterThanOrEqual(6);
  });
});

describe('az alkalmazásban', () => {
  // A bootApp fájlonként egyszer futhat (az adatfájlok globális konstansokat hoznak létre)
  let app;
  beforeAll(async () => { app = await bootApp(); }, 30000);

  it('a logó gomb, a Kezdőlapra visz', () => {
    const { api, win } = app;
    const logo = win.document.querySelector('.app-header .logo');
    expect(logo.tagName).toBe('BUTTON');
    expect(logo.getAttribute('type')).toBe('button');
    expect(logo.getAttribute('aria-label')).toBe('LexiLearn, vissza a Kezdőlapra');
    // A jsdom-ban az inline onclick nem éri el az app függvényeit: a kezelőt és a hatását külön nézzük
    expect(logo.getAttribute('onclick')).toBe("showScreen('home')");
    api.showScreen('stats');
    api.showScreen('home');
    expect(win.document.body.dataset.screen).toBe('home');
  });

  it('a frissítési értesítőben gomb van, és a várakozó service workert aktiválja', async () => {
    const { api, win } = app;
    const sent = [];
    // V13.178: a Frissítés előbb ment, aztán pontosan egyszer tölt újra (a jsdom nem tud újratölteni: a tesztben számoljuk)
    const env = api._swTest.env;
    const saved = { reload: env.reload, save: env.save };
    let reloads = 0, saves = 0;
    env.reload = () => { reloads++; };
    env.save = () => { saves++; return Promise.resolve(); };
    api.showUpdateToast({ waiting: { postMessage: m => sent.push(m) } });
    const toast = win.document.getElementById('toast');
    expect(toast.classList.contains('show')).toBe(true);
    expect(toast.querySelector('a')).toBeNull();
    const btn = toast.querySelector('button.toast-action');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.textContent).toBe('Frissítés');
    expect(btn.getAttribute('onclick')).toBe('activateNewSW(event)');
    let prevented = false;
    const done = api.activateNewSW({ preventDefault: () => { prevented = true; } });
    expect(prevented).toBe(true);
    expect(sent).toEqual([{ type: 'SKIP_WAITING' }]);
    await done;
    expect([saves, reloads]).toEqual([1, 1]);
    Object.assign(env, saved);
    api._swTest.state.reloading = false;
  });

  it('párbeszéd: Csak japánul módban soronként Fordítás gomb, aria-expanded követi, a sorra koppintás is működik', async () => {
    const { api, win } = app;
    const doc = win.document;
    api.setMode('japanese');
    api.openGrammar(4);
    await courseReady(api);
    api.grammarStep(1);
    const dlg = doc.getElementById('cr-dialogue');
    const lines = () => [...dlg.querySelectorAll('.cr-lines .gr-ex')];
    const peek = i => lines()[i].querySelector('.cr-peek');
    expect(lines()).toHaveLength(11);
    expect(lines().every(li => li.querySelector('button.cr-peek[type="button"]'))).toBe(true);
    expect(peek(0).getAttribute('onclick')).toBe('courseLinePeek(0)');
    expect(peek(0).getAttribute('aria-expanded')).toBe('false');
    // A sor szövege nem kattintható span többé
    expect(dlg.querySelector('.gr-ex-text[onclick]')).toBeNull();

    // Kikapcsolt módban a gomb nem vált (a fordítás amúgy is látszik)
    api.courseLinePeek(1);
    expect(lines()[1].classList.contains('is-peek')).toBe(false);

    api.courseDialogueJp();
    expect(dlg.classList.contains('is-jp-only')).toBe(true);
    expect(doc.getElementById('cr-dlg-hint').textContent).toBe('Koppints a Fordítás gombra vagy magára a sorra, ha kell a jelentés.');
    expect(peek(2).getAttribute('onclick')).toBe('courseLinePeek(2)');
    api.courseLinePeek(2);
    expect(lines()[2].classList.contains('is-peek')).toBe(true);
    expect(peek(2).getAttribute('aria-expanded')).toBe('true');
    api.courseLinePeek(2);
    expect(lines()[2].classList.contains('is-peek')).toBe(false);
    expect(peek(2).getAttribute('aria-expanded')).toBe('false');
    // A gombra kattintás nem vált duplán: a sor kezelője a gombon belüli kattintást kihagyja
    // (a gomb saját onclick-je nélkül kattintva semmi nem változik)
    peek(2).removeAttribute('onclick');
    peek(2).click();
    expect(lines()[2].classList.contains('is-peek')).toBe(false);

    // A sorra koppintás (a japán szövegre) továbbra is mutatja
    lines()[3].querySelector('.gr-ja').click();
    expect(lines()[3].classList.contains('is-peek')).toBe(true);
    expect(peek(3).getAttribute('aria-expanded')).toBe('true');

    // A mód kikapcsolása mindent visszaállít
    api.courseDialogueJp();
    expect(dlg.querySelectorAll('.is-peek')).toHaveLength(0);
    expect(lines().every(li => li.querySelector('.cr-peek').getAttribute('aria-expanded') === 'false')).toBe(true);
    api.closeGrammar();
  });
});

describe('egységes gombkeret a stíluslapban', () => {
  it('a tokenek a :root-ban vannak, a téma színeiből keverve', () => {
    const root = /:root \{([\s\S]*?)\n\}/.exec(CSS)[1];
    expect(root).toMatch(/--soft-bg: color-mix\(in oklch, var\(--text\) 4%, transparent\);/);
    expect(root).toMatch(/--soft-line: var\(--border\);/);
    expect(root).toMatch(/--soft-hover: color-mix\(in oklch, var\(--primary\) 9%, transparent\);/);
    expect(root).toMatch(/--soft-press: color-mix\(in oklch, var\(--primary\) 18%, transparent\);/);
  });

  it.each(SOFT)('%s: keret és halvány háttér, nincs aláhúzás', sel => {
    const bodies = rulesFor(sel).join('\n');
    expect(bodies, `${sel} szabálya`).toMatch(/border: 1px solid var\(--soft-line\)/);
    expect(bodies).toMatch(/background: var\(--soft-bg\)/);
    expect(bodies).not.toMatch(/text-decoration: underline/);
    // A hoverre sem kerül aláhúzás
    expect(CSS).not.toMatch(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:hover[^{]*\\{[^}]*text-decoration: underline`));
  });

  it('a 44 px-es érintési méret (a sorközi Fordítás és a kvízek Nem tudom gombja 40 px)', () => {
    for (const sel of ['.goal-back', '.wi-back', '.link-btn', '.review-queue-link', '.miss-more', '.gr-nav-btn', '.dont-know', '.es-key', '.lq-show',
      '.menu-link', '.tool-btn', '.jl-track-open', '.mat-legend li > button', '.viz-table summary', '.inspect-suspended summary', 'button.logo']) {
      expect(rulesFor(sel).join('\n'), sel).toMatch(/min-height: 44px/);
    }
    expect(rulesFor('.btn-quiet').join('\n')).toMatch(/min-height: 48px/);
    expect(rulesFor('.card-link').join('\n')).toMatch(/min-height: 48px/);
    expect(rulesFor('.pf-item').join('\n')).toMatch(/min-height: 54px/);
    expect(rulesFor('.cr-peek').join('\n')).toMatch(/min-height: 40px/);
    expect(rulesFor('.pt-all').join('\n')).toMatch(/min-height: 44px/);
  });

  it('a közös állapotok csak a felsorolt osztályokra hatnak (nincs globális gombszabály)', () => {
    const block = CSS.slice(CSS.indexOf('V13.168: EGYSÉGES GOMBÁLLAPOTOK')).replace(/^[\s\S]*?\*\//, '').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(block.length).toBeGreaterThan(500);
    // Minden szelektor osztályhoz kötött: nincs csupasz button, a vagy summary szabály
    const sels = [...block.matchAll(/([^{}]+)\{/g)].flatMap(m => m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*/g, '').split(','))
      .map(s => s.trim()).filter(Boolean);
    for (const s of sels) expect(s, s).toMatch(/\.[a-z]/);
    expect(block).toMatch(/@media \(hover: hover\)/);
    expect(block).toMatch(/:active:not\(:disabled\) \{\s*background-color: var\(--soft-press\);\s*transform: scale\(0\.97\);/);
    expect(block).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    // A kiemelt dolgozat-gombok saját hover színe marad
    expect(block).toMatch(/\.btn-quiet:not\(\.exs-go, \.exs-again, \.ex-resume-go\)/);
    // A display beállítás nem írja felül a hidden attribútumot
    expect(block).toMatch(/\.dont-know, \.es-key, \.lq-show, \.menu-link,\s*\.tool-btn, \.card-link, \.pf-item, \.jl-track-open\)\[hidden\] \{ display: none; \}/);
  });

  it('a meglévő 3 px-es fókuszkeret a gombokon, a lenyílókon külön is', () => {
    expect(CSS).toMatch(/:where\(button, \[role="button"\], a\):focus-visible \{\s*outline: 3px solid var\(--primary-h\);/);
    expect(CSS).toMatch(/\.viz-table summary:focus-visible, \.inspect-suspended summary:focus-visible \{ outline: 3px solid var\(--primary-h\); outline-offset: 2px; \}/);
  });

  it('a Frissítés gomb csak a látható toaston fogja el a koppintást', () => {
    expect(CSS).toMatch(/\.toast \{[^}]*pointer-events: none;/);
    expect(CSS).toMatch(/\.toast\.show \.toast-action \{ pointer-events: auto; \}/);
    expect(CSS).not.toMatch(/(^|\n)\.toast-action \{[^}]*pointer-events: auto/);
  });

  it('a korábbi elválasztó vonalas sorok helyett keretes sorok', () => {
    expect(CSS).not.toMatch(/\.card-link:last-child \{ border-bottom: none; \}/);
    expect(CSS).not.toMatch(/\.pf-item:last-child \{ border-bottom: none; \}/);
    expect(rulesFor('.card-links').join('\n')).toMatch(/display: grid; gap: 8px;/);
    expect(rulesFor('.pf-list').join('\n')).toMatch(/gap: 8px;/);
  });
});
