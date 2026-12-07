// V13.134: a Nyelvtan képernyő és az N3 témakörök az olvasóban. A Gyakorlás fülön japán módban mindig ott a
// „Nyelvtan” sor; a képernyőn N3 / Dekiru választó, a sorok az olvasót nyitják. Az N3 témakör címe, címkéje,
// furiganája, a témakörök közti lépés, és a Befejezés után az elolvasott jelölés (a japán statisztikában,
// a képernyő és a belépő sor is frissül). A Dekiru lecke Befejezése szintén elolvasottnak jelöl.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

it('Nyelvtan képernyő: N3 témakörök és Dekiru leckék, furiganás olvasó, elolvasva jelölés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('dashboard');

  // A belépő sor a Gyakorlás fülön (lecke kiválasztása nélkül is), a Lecke-zárások előtt
  const slot = doc.getElementById('lesson-tools-slot');
  const entry = slot.querySelector('.grammar-entry-btn');
  expect(entry).not.toBeNull();
  expect(entry.getAttribute('onclick')).toBe('openGrammarScreen()');
  expect(entry.textContent.replace(/\s+/g, ' ')).toContain('Elolvasva · N3: 0 / 17 · Dekiru: 0 / 48');
  expect(entry.nextElementSibling.textContent).toContain('Ragozás'); // V13.145
  expect(entry.nextElementSibling.nextElementSibling.textContent).toContain('Lecke-zárások');

  // A képernyő: alapból az N3 fül, a témakörök sorai a szerkezetek számával
  api.openGrammarScreen();
  expect(doc.body.dataset.screen).toBe('grammar');
  expect(doc.querySelector('.bottom-nav [data-screen="dashboard"]').classList.contains('active')).toBe(true);
  const tabs = () => [...doc.querySelectorAll('#gs-tabs [role="tab"]')].map(b => [b.textContent, b.getAttribute('aria-selected')]);
  expect(tabs()).toEqual([['N3', 'true'], ['Dekiru', 'false']]);
  expect(doc.getElementById('gs-sub').textContent.replace(/\s+/g, ' ')).toContain('0 / 17 témakör elolvasva');
  const rows = () => [...doc.querySelectorAll('#gs-body .gs-row')];
  expect(rows()).toHaveLength(17);
  expect(rows()[0].getAttribute('onclick')).toBe("openGrammar('n3-ido')");
  expect(rows()[0].querySelector('.lt-main b').textContent).toBe('Idő és alkalom');
  expect(rows()[0].textContent).toContain('10 szerkezet');
  expect(rows()[0].textContent).toContain('～最中に'); // a listában furigana nélkül

  // Az olvasó egy N3 témakörrel: cím, címke, furigana a mintában és a példában
  api.openGrammar('n3-ido');
  const modal = doc.getElementById('grammar-modal');
  const body = doc.getElementById('grammar-body');
  const step = () => body.querySelector('.gr-step');
  expect(modal.classList.contains('open')).toBe(true);
  expect(doc.getElementById('grammar-title').textContent).toBe('Idő és alkalom');
  expect(body.querySelector('.gr-kicker').textContent).toBe('Nyelvtan · N3 · 1. témakör');
  expect(doc.getElementById('gr-count').textContent).toBe('1 / 10');
  expect(step().classList.contains('has-ruby')).toBe(true);
  expect(step().querySelector('.gr-pattern rt').textContent).toBe('さいちゅう');
  expect(step().querySelector('.gr-ja ruby').textContent).toBe('会議かいぎ');
  const speak = step().querySelector('.gr-speak');
  expect(speak.getAttribute('onclick')).toBe("speakGrammar('n3-ido', 0, 0)");
  expect(speak.getAttribute('aria-label')).toBe('Felolvasás: 会議の 最中に 電話が 鳴りました。');
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  expect(() => api.speakGrammar('n3-ido', 0, 0)).not.toThrow();

  // Tartalom: a témakörök közti lépés; az utolsó lépés alatt a következő témakör a címével
  const nav = [...body.querySelectorAll('#gr-toc .gr-nav-btn')].map(b => [b.textContent.trim(), b.getAttribute('onclick')]);
  expect(nav).toEqual([['2. témakör', "openGrammar('n3-valtozas')"]]);
  api.grammarGo(9);
  expect(doc.getElementById('gr-next').textContent).toBe('Befejezés');
  expect(body.querySelector('.gr-next-lesson').textContent.trim()).toBe('2. témakör: Változás és folyamat');

  // Befejezés: bezár, elolvasottnak jelöl (a japán statisztikában), a lista és a belépő sor frissül
  api.grammarStep(1);
  expect(modal.classList.contains('open')).toBe(false);
  expect(win.appData.japanese.globalStats.grammarRead).toEqual({ 'n3-ido': today });
  expect(rows()[0].classList.contains('is-read')).toBe(true);
  expect(rows()[0].textContent).toContain('Elolvasva');
  expect(rows()[1].classList.contains('is-read')).toBe(false);
  expect(doc.getElementById('gs-sub').textContent.replace(/\s+/g, ' ')).toContain('1 / 17 témakör elolvasva');
  expect(slot.querySelector('.grammar-entry-btn').textContent).toContain('Elolvasva · N3: 1 / 17 · Dekiru: 0 / 48');

  // A középső témakörnél előző és következő is van
  api.openGrammar('n3-valtozas');
  expect([...body.querySelectorAll('#gr-toc .gr-nav-btn')].map(b => b.textContent.trim())).toEqual(['1. témakör', '3. témakör']);
  api.closeGrammar();

  // Dekiru fül: könyvenként a 48 lecke; a választás mentődik
  api.setGrammarTab('dekiru');
  expect(win.appData.japanese.practiceOptions.grammarTab).toBe('dekiru');
  expect(tabs()).toEqual([['N3', 'false'], ['Dekiru', 'true']]);
  expect([...doc.querySelectorAll('#gs-body .detail-title')].map(h => h.textContent)).toEqual(['Dekiru 1', 'Dekiru 2']);
  expect(rows()).toHaveLength(48);
  expect(rows()[3].getAttribute('onclick')).toBe('openGrammar(4)');
  expect(rows()[3].querySelector('.lt-num').textContent).toBe('4');

  // A Dekiru lecke Befejezése is elolvasottnak jelöl
  api.openGrammar(4);
  api.grammarGo(6);
  api.grammarStep(1);
  expect(win.appData.japanese.globalStats.grammarRead['4']).toBe(today);
  expect(rows()[3].classList.contains('is-read')).toBe(true);
  expect(doc.getElementById('gs-sub').textContent.replace(/\s+/g, ' ')).toContain('1 / 48 lecke elolvasva');

  // Ismeretlen témakör nem nyílik meg
  api.openGrammar('n3-nincs');
  expect(modal.classList.contains('open')).toBe(false);

  // Angol módban nincs nyelvtan: a képernyő egy mondatot mutat, a Gyakorlás fülön nincs belépő
  api.setMode('english');
  expect(doc.getElementById('gs-tabs').hidden).toBe(true);
  expect(doc.getElementById('gs-body').textContent).toContain('a japán módhoz tartozik');
  api.grammarScreenBack();
  expect(doc.body.dataset.screen).toBe('dashboard');
  expect(slot.querySelector('.grammar-entry-btn')).toBeNull();
});
