// V13.134: a Nyelvtan képernyő és az N3 témakörök az olvasóban. A Gyakorlás Modulok nézetében (V13.155) japán módban mindig ott a
// „Nyelvtan” sor; a képernyőn N3 / Leckék választó (V13.148), a sorok az olvasót nyitják. Az N3 témakör címe, címkéje,
// furiganája, a témakörök közti lépés, és a Befejezés után az elolvasott jelölés (a japán statisztikában,
// a képernyő és a belépő sor is frissül). A lecke Befejezése szintén elolvasottnak jelöl. V13.148: a Leckék
// fülön az előkészítő lecke, a Dekiru két könyve és a kiegészítő leckék (a NihonCore tananyaga).
// V13.173: a leckéknél a lecke állapota számít: a belépő kártyán és a fejlécben az elsajátított leckék száma, a sorban a
// legfontosabb állapot (a végiglapozott lecke „Tananyag megvan”, pipát csak az elsajátított kap).
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { courseReady, finishReader } from './harness/course.js';

it('Nyelvtan képernyő: N3 témakörök és leckék, furiganás olvasó, elolvasva jelölés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('dashboard');
  api.setPracticeView('modules');

  // A belépő kártya a Gyakorlás Modulok nézetében (V13.155), az első, a Lecke-zárások előtt
  const modBody = doc.getElementById('practice-modules');
  const entry = modBody.querySelector('.grammar-entry-btn');
  expect(entry.parentElement.firstElementChild).toBe(entry);
  expect(entry).not.toBeNull();
  expect(entry.getAttribute('onclick')).toBe('openGrammarScreen()');
  expect(entry.textContent.replace(/\s+/g, ' ')).toContain('N3: 0 / 17 elolvasva · Leckék: 0 / 57 elsajátítva');
  // utána a Nyelvtani minták (V13.159), a Mondat-Mester (V13.157), az Alap igék (V13.161), a Ragozás (V13.145), a Számlálók (V13.152), a Dátum és idő (V13.153), a Szabad fordítás (V13.160), a Hallás & Kiejtés (V13.158), a Lecke-zárások
  const after = [];
  for (let el = entry.nextElementSibling; el; el = el.nextElementSibling) after.push(el.querySelector('.module-title').textContent);
  expect(after).toEqual(['Nyelvtani minták', 'Mondat-Mester', 'Alap igék', 'Ragozás', 'Számlálók', 'Dátum és idő', 'Szabad fordítás', 'Hallás & Kiejtés', 'Dolgozatok', 'Lecke-zárások']);

  // A képernyő: alapból az N3 fül, a témakörök sorai a szerkezetek számával
  api.openGrammarScreen();
  expect(doc.body.dataset.screen).toBe('grammar');
  expect(doc.querySelector('.bottom-nav [data-screen="dashboard"]').classList.contains('active')).toBe(true);
  const tabs = () => [...doc.querySelectorAll('#gs-tabs [role="tab"]')].map(b => [b.textContent, b.getAttribute('aria-selected')]);
  expect(tabs()).toEqual([['N3', 'true'], ['Leckék', 'false']]);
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
  api.renderPracticeViews(); // a Modulok nézet a Gyakorlás megnyitásakor rajzol újra
  expect(modBody.querySelector('.grammar-entry-btn').textContent).toContain('N3: 1 / 17 elolvasva · Leckék: 0 / 57 elsajátítva');

  // A középső témakörnél előző és következő is van
  api.openGrammar('n3-valtozas');
  expect([...body.querySelectorAll('#gr-toc .gr-nav-btn')].map(b => b.textContent.trim())).toEqual(['1. témakör', '3. témakör']);
  api.closeGrammar();

  // Leckék fül: előkészítő, a Dekiru két könyve, kiegészítők (57 lecke); a választás mentődik
  api.setGrammarTab('dekiru');
  expect(win.appData.japanese.practiceOptions.grammarTab).toBe('dekiru');
  expect(tabs()).toEqual([['N3', 'false'], ['Leckék', 'true']]);
  expect([...doc.querySelectorAll('#gs-body .detail-title')].map(h => h.textContent)).toEqual(['Előkészítő', 'Dekiru 1', 'Dekiru 2', 'Kiegészítő leckék']);
  expect(rows()).toHaveLength(57);
  expect(rows()[0].getAttribute('onclick')).toBe("openGrammar('l0')");
  expect(rows()[0].querySelector('.lt-num').textContent).toBe('あ');
  expect(rows()[0].textContent).toContain('Az írás és a kiejtés');
  expect(rows()[4].getAttribute('onclick')).toBe('openGrammar(4)');
  expect(rows()[4].querySelector('.lt-num').textContent).toBe('4');
  expect(rows()[4].textContent).toContain('8 szerkezet');
  expect(rows()[49].getAttribute('onclick')).toBe("openGrammar('k1')");
  expect(rows()[49].querySelector('.lt-num').textContent).toBe('K1');

  const subParts = () => [...doc.querySelectorAll('#gs-sub > span')].map(x => x.textContent);
  // A lecke végiglapozása (minden lap, minden gyors kérdés) teljesíti a tananyagot, és elolvasottnak is jelöl.
  // V13.173: a sorban „Tananyag megvan”, pipa nélkül; a fejlécben az elsajátított és az ellenőrzött leckék
  expect(subParts()).toEqual(['0 / 57 lecke elsajátítva', '0 ellenőrizve', '402 szerkezet']);
  api.openGrammar(4);
  expect((await courseReady(api)).state).toBe('ready');
  expect(finishReader(api)).toBe(true);
  expect(win.appData.japanese.globalStats.grammarRead['4']).toBe(today);
  expect(win.appData.japanese.globalStats.courseContent.l4).toBe(today);
  expect(rows()[4].classList.contains('is-read')).toBe(false);
  expect(rows()[4].classList.contains('is-mastered')).toBe(false);
  expect(rows()[4].textContent).toContain('Tananyag megvan · jöhet az ellenőrző kör');
  expect(rows()[4].querySelector('.lt-num').textContent).toBe('4');
  expect(subParts()).toEqual(['0 / 57 lecke elsajátítva', '0 ellenőrizve', '402 szerkezet']);

  // Ismeretlen témakör nem nyílik meg
  api.openGrammar('n3-nincs');
  expect(modal.classList.contains('open')).toBe(false);

  // Angol módban nincs nyelvtan: a képernyő egy mondatot mutat, a Gyakorlás fülön nincs Modulok nézet
  api.setMode('english');
  expect(doc.getElementById('gs-tabs').hidden).toBe(true);
  expect(doc.getElementById('gs-body').textContent).toContain('a japán módhoz tartozik');
  api.grammarScreenBack();
  expect(doc.body.dataset.screen).toBe('dashboard');
  expect(modBody.querySelector('.grammar-entry-btn')).toBeNull();
  expect(doc.getElementById('practice-views').hidden).toBe(true);
  expect(doc.getElementById('practice-words').hidden).toBe(false);
});
