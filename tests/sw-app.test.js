// V13.178: a service worker regisztráló modulja (js/app/sw.js). Az oldal magától soha nem tölt újra:
//  - első átvételkor (előző vezérlő nélkül) nincs újratöltés és nincs értesítő;
//  - korábbi vezérlő cseréjekor az app megkérdezi az új verzióját: azonos verziónál semmi, eltérőnél (vagy válasz
//    nélkül) értesítő, de csak az alsó sáv fő képernyőin, és előtérbe kerüléskor újra;
//  - a Frissítés gomb előbb ment (pagehide mentők, majd a teljes állapot megvárva, időkorláttal), utána pontosan egyszer tölt újra.
// A valódi böngészős megfelelője: tools/browser-check.mjs, „sw” szakasz.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE_V = /js\/main\.js\?v=([^"]+)"/.exec(readFileSync(path.join(ROOT, 'index.html'), 'utf8'))[1];
const wait = ms => new Promise(r => setTimeout(r, ms));

// Hamis service worker: a GET_VERSION kérdésre a megadott verzióval válaszol (undefined: nem válaszol)
const worker = version => ({
  postMessage(msg, ports) { if (msg?.type === 'GET_VERSION' && version !== undefined) ports[0].postMessage({ type: 'VERSION', version }); }
});
const container = controller => {
  const listeners = [];
  return {
    controller,
    addEventListener: (type, fn) => { if (type === 'controllerchange') listeners.push(fn); },
    register: () => Promise.resolve({ scope: './', waiting: null }),
    swap(next) { this.controller = next; listeners.forEach(fn => fn()); }
  };
};

describe('service worker: regisztráló modul (js/app/sw.js)', () => {
  let app, T, doc, toast;
  const log = [];
  beforeAll(async () => {
    app = await bootApp();
    T = app.api._swTest;
    doc = app.win.document;
    toast = doc.getElementById('toast');
    // a lap verziója a main.js ?v= paraméteréből jön (a harness a szkripteket nem teszi a lapra)
    const s = doc.createElement('script');
    s.type = 'module';
    s.setAttribute('src', `js/main.js?v=${PAGE_V}`);
    doc.head.appendChild(s);
    app.win.addEventListener('pagehide', e => log.push(`pagehide:${e.isTrusted ? 'valódi' : 'mentés'}`));
  }, 30000);

  beforeEach(() => {
    T.hideUpdateToast();
    Object.assign(T.state, { controller: null, pending: false, owed: false, reloading: false });
    Object.assign(T.env, {
      reload: () => log.push('reload'),
      save: () => { log.push('save:kezd'); return wait(30).then(() => log.push('save:kész')); },
      toastMs: 250, armMs: 40, versionTimeout: 80, flushCap: 150
    });
    log.length = 0;
    app.api.showScreen('home');
  });

  const shown = () => toast.classList.contains('show') && toast.classList.contains('toast-update') && !!toast.querySelector('button.toast-action');
  const reloads = () => log.filter(x => x === 'reload').length;

  it('a lap verziója a main.js ?v= paramétere', () => {
    expect(T.pageVersion()).toBe(PAGE_V);
  });

  it('első átvétel (előző vezérlő nélkül): nincs újratöltés és nincs értesítő', async () => {
    const c = container(null);
    T.state.controller = null;
    c.controller = worker('9.9.9');
    expect(await T.handleControllerChange(c)).toBe('first');
    await wait(60);
    expect(reloads()).toBe(0);
    expect(shown()).toBe(false);
    expect(T.state.pending).toBe(false);
  });

  it('korábbi vezérlő cseréje azonos verzióra (a kiadás utáni első megnyitás): semmi', async () => {
    const c = container(worker(undefined));
    T.state.controller = c.controller;
    c.controller = worker(PAGE_V);
    expect(await T.handleControllerChange(c)).toBe('same');
    expect(shown()).toBe(false);
    expect(reloads()).toBe(0);
  });

  it('eltérő verzió: értesítő a fő képernyőn, a gomb a beúszás után kattintható, újratöltés magától nincs', async () => {
    const c = container(worker(undefined));
    T.state.controller = c.controller;
    c.controller = worker('99.0');
    expect(await T.handleControllerChange(c)).toBe('update');
    expect(shown()).toBe(true);
    const btn = toast.querySelector('button.toast-action');
    expect(btn.textContent).toBe('Frissítés');
    expect(toast.textContent).toContain('Új verzió érhető el.');
    expect(btn.disabled).toBe(true);
    await wait(T.env.armMs + 30);
    expect(btn.disabled).toBe(false);
    await wait(T.env.toastMs);
    expect(toast.classList.contains('show')).toBe(false);
    expect(toast.classList.contains('toast-update')).toBe(false);
    expect(btn.disabled).toBe(true);
    expect(reloads()).toBe(0);
    expect(log).toEqual([]);
  });

  it('a verziókérdésre nem jön válasz: értesítő (a felhasználó dönt)', async () => {
    const c = container(worker(undefined));
    T.state.controller = c.controller;
    c.controller = worker(undefined);
    expect(await T.handleControllerChange(c)).toBe('update');
    expect(shown()).toBe(true);
    expect(reloads()).toBe(0);
  });

  it('a nyugalmi képernyők: az alsó sáv fő képernyői; kör, olvasás és a modulok képernyői nem', () => {
    expect([...T.CALM_SCREENS]).toEqual(['home', 'dashboard', 'modules', 'stats', 'profile']);
    for (const busy of ['reader', 'practice', 'roundend', 'coursequiz', 'kanaquiz', 'examquiz', 'sentencequiz', 'conj', 'exam']) {
      expect(T.CALM_SCREENS.has(busy)).toBe(false);
    }
  });

  it('kör vagy olvasás közben nincs értesítő; fő képernyőre érve megjelenik, előtérbe kerüléskor újra', async () => {
    T.initServiceWorker(container(null)); // a képernyőváltás és a láthatóság figyelése (egyszer)
    doc.body.dataset.screen = 'practice';
    await wait(0);
    const c = container(worker(undefined));
    T.state.controller = c.controller;
    c.controller = worker('99.0');
    expect(await T.handleControllerChange(c)).toBe('update');
    expect(shown()).toBe(false);
    doc.body.dataset.screen = 'reader';
    await wait(0);
    expect(shown()).toBe(false);
    app.api.showScreen('home');
    await wait(0);
    expect(shown()).toBe(true);
    // elrejtve: képernyőváltásra nem jön újra, előtérbe kerüléskor igen
    T.hideUpdateToast();
    app.api.showScreen('stats');
    await wait(0);
    expect(shown()).toBe(false);
    doc.dispatchEvent(new app.win.Event('visibilitychange'));
    expect(shown()).toBe(true);
    // háttérben (rejtett oldal) nem jelenik meg
    T.hideUpdateToast();
    Object.defineProperty(doc, 'visibilityState', { configurable: true, get: () => 'hidden' });
    try {
      doc.dispatchEvent(new app.win.Event('visibilitychange'));
      expect(shown()).toBe(false);
    } finally { delete doc.visibilityState; }
    expect(doc.visibilityState).toBe('visible');
    expect(reloads()).toBe(0);
  });

  it('Frissítés: előbb a pagehide mentők, aztán a teljes mentés megvárva, végül pontosan egy újratöltés', async () => {
    const sent = [];
    app.api.showUpdateToast({ waiting: { postMessage: m => { sent.push(m); log.push('SKIP_WAITING'); } } });
    const first = app.api.activateNewSW({ preventDefault: () => {} });
    const second = app.api.activateNewSW({ preventDefault: () => {} }); // dupla kattintás
    expect(sent).toEqual([{ type: 'SKIP_WAITING' }]); // a várakozó service worker azonnal (szinkron) üzenetet kap, a második kattintás semmit nem tesz
    expect(toast.classList.contains('show')).toBe(false);
    await Promise.all([first, second]);
    expect(log.filter(x => x !== 'SKIP_WAITING')).toEqual(['pagehide:mentés', 'save:kezd', 'save:kész', 'reload']);
    expect(reloads()).toBe(1);
    expect(T.maybeShowUpdate()).toBe(false); // újratöltés közben nincs értesítő
  });

  it('a mentés nem fejeződik be: az időkorlát után egy újratöltés; hibás mentés után is egy', async () => {
    T.env.save = () => { log.push('save:kezd'); return new Promise(() => {}); };
    const t0 = performance.now(); // a harness a Date-et rögzíti
    await T.applyUpdate();
    expect(log).toEqual(['pagehide:mentés', 'save:kezd', 'reload']);
    expect(performance.now() - t0).toBeGreaterThanOrEqual(T.env.flushCap - 20);
    T.state.reloading = false;
    log.length = 0;
    T.env.save = () => { log.push('save:kezd'); return Promise.reject(new Error('tele a tároló')); };
    await T.applyUpdate();
    expect(log).toEqual(['pagehide:mentés', 'save:kezd', 'reload']);
  });

  it('a verziókérdés válasz nélkül az időkorlát után null, válasszal a verzió', async () => {
    expect(await T.askVersion(worker(undefined), 30)).toBeNull();
    expect(await T.askVersion(worker('13.500'), 500)).toBe('13.500');
    expect(await T.askVersion(null, 30)).toBeNull();
  });
});
