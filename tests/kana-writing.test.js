// V13.140: kana írás a teljes appal. A Gyakorlás fülön az Írás harmadik kérdésfajta (az összevont hangokat
// kihagyja); a körben a romaji alatt a rajzfelület: hibátlanul megrajzolva helyes, Nem tudommal hibás,
// körvonalon átrajzolva csak gyakorlás. A Kezdőlap táblájának egy jelére koppintva a kana lapja nyílik
// (vonássorrend, kiejtés, állapot), innen indul a jel sorának írása, ami a Kezdőlapra tér vissza.
import { expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STROKES = JSON.parse(readFileSync(path.join(ROOT, 'kanjivg', 'kana.json'), 'utf8'));
const wait = ms => new Promise(r => setTimeout(r, ms));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Kana írás: beállítás, kör rajzolással, összesítés, statisztika, a kana lapja és a sor írása', async () => {
  const { api, win } = await bootApp();
  globalThis.fetch = vi.fn(async url => ({ ok: true, json: async () => JSON.parse(readFileSync(path.join(ROOT, String(url)), 'utf8')) }));
  const doc = win.document;
  const ja = win.appData.japanese;
  const studyBefore = JSON.stringify(ja.globalStats.studyDays || {});

  // Gyakorlás fül: az Írás kapcsoló; csak írással az összevont hangok kimaradnak a kérdések közül
  api.setMode('kana');
  api.showScreen('dashboard');
  const toggles = () => [...doc.querySelectorAll('#kana-practice .kana-dir')];
  expect(toggles().map(t => text(t))).toEqual(['Olvasás かな → romaji', 'Felismerés romaji → かな', 'Párosítás かな ↔ romaji', 'Írás romaji → rajzolva']);
  api.toggleKanaDir('write');
  api.toggleKanaDir('read');
  expect(ja.practiceOptions.kana.dirs).toEqual(['write']);
  expect(text(doc.querySelector('#kana-practice'))).toContain('Ujjal rajzolod meg a jelet');
  api.toggleKanaGroup('h', 'yoon');
  expect(text(doc.querySelector('#kana-practice'))).toContain('az írás kihagyja');
  expect(text(doc.querySelector('#kana-practice .kana-count'))).toContain('46 elérhető'); // a 36 összevont nem
  api.toggleKanaGroup('h', 'basic');
  expect(text(doc.querySelector('#kana-practice .kana-start'))).toBe('Az összevont hangokat az írás kihagyja');
  api.toggleKanaGroup('h', 'yoon');
  api.toggleKanaGroup('h', 'basic');
  api.setKanaOpts({ count: 5, order: 'random' });

  // A kör: öt írás-kérdés; a kártyán a romaji, a jel nem
  expect(api.startKanaRound()).toBe(true);
  expect(doc.body.dataset.screen).toBe('kanaquiz');
  const Q = () => api.kanaQuizState();
  expect(Q().items).toHaveLength(5);
  expect(Q().items.every(q => q.dir === 'write')).toBe(true);
  await wait(20);
  const cur = () => Q().cur.k;
  const draw = ch => STROKES[ch].map(s => api.submitStroke(api.pathToPolyline(s[0])));
  expect(text(doc.querySelector('.kq-card .kq-kind'))).toBe('Hiragana · írás');
  expect(text(doc.querySelector('.kq-card .kq-prompt'))).toBe(cur().romaji);
  expect(text(doc.querySelector('.kq-card'))).not.toContain(cur().char);
  expect(doc.getElementById('wr-status').textContent).toBe(`Rajzold meg vonásonként · ${STROKES[cur().char].length} vonás`);
  expect(text(doc.getElementById('kq-feedback'))).toBe(''); // V13.178: a sorozat a válasz előtt nem látszik

  // 1. hibátlanul: helyes, magától továbblép
  const first = cur().char;
  expect(draw(first).every(v => v === 'ok')).toBe(true);
  expect(doc.getElementById('wr-status').textContent).toBe('Hibátlan.');
  expect(text(doc.getElementById('kq-feedback'))).toBe('Helyes 1 egymás után helyes');
  expect(api.itemStats(first)).toMatchObject({ s: 1, c: 1, w: 0 });
  await wait(1200);
  expect(Q().idx).toBe(1);
  await wait(20);

  // 2. Nem tudom: a vonások kirajzolódnak, hibás, Tovább gomb
  const second = cur().char;
  api.writingReveal();
  expect(doc.querySelectorAll('#wr-done path')).toHaveLength(STROKES[second].length);
  expect(text(doc.getElementById('kq-feedback'))).toContain(`Helyesen: ${second}`);
  expect(doc.getElementById('kq-next').hidden).toBe(false);
  expect(api.levelOf(second)).toBe('bad');
  api.kanaNext();
  await wait(20);

  // 3. körvonalon átrajzolva: gyakorlás, a haladásba nem számít
  const third = cur().char;
  api.writingToggleOutline();
  draw(third);
  expect(text(doc.getElementById('kq-feedback'))).toBe('Átrajzolva: gyakorlás, nem számít bele');
  expect(api.itemStats(third)).toBeNull();
  api.kanaNext();
  await wait(20);

  // 4. a körvonal megmaradt (ennél a jelnél is látszott), Nem tudom: hibás; 5. körvonal nélkül, hibátlanul
  expect(doc.getElementById('wr-outline').hasAttribute('hidden')).toBe(false);
  api.writingToggleOutline();
  api.writingReveal();
  api.kanaNext();
  await wait(20);
  expect(doc.getElementById('wr-outline').hasAttribute('hidden')).toBe(true);
  draw(cur().char);
  await wait(1200);

  // Vége: 4 pontozott válasz, 1 átrajzolva; a két hibás a Nem ült listában, írásként
  const end = doc.querySelector('#kq-body .kana-end');
  expect(end).not.toBeNull();
  expect(text(end.querySelector('.re-subtitle'))).toBe('Hiragana · írás · 4 kérdés · 1 átrajzolva');
  expect(text(end.querySelector('.re-score'))).toContain('50%');
  expect([...end.querySelectorAll('.re-errors .re-err-kind')].map(e => e.textContent)).toEqual(['írás', 'írás']);
  const kana = ja.globalStats.kana;
  expect(kana.rounds[0]).toMatchObject({ total: 4, correct: 2, dirs: ['write'] });
  expect(kana.totals['h-write']).toMatchObject({ c: 2, w: 2 });

  // Hibásak újra: két írás-kérdés; kilépés a Gyakorlás fülre
  api.kanaRetryWrong();
  expect(Q().items.map(q => q.dir)).toEqual(['write', 'write']);
  api.quitKanaQuiz();
  expect(doc.body.dataset.screen).toBe('dashboard');

  // Statisztika: a pontosság kérdésfajtánként az írást is mutatja
  api.showScreen('stats');
  expect(text(doc.getElementById('kana-stats'))).toContain('Hiragana · írás');

  // A Kezdőlap táblája: egy jelre koppintva a kana lapja, a vonássorrend megrajzolódik
  api.showScreen('home');
  const modal = doc.getElementById('kana-info-modal');
  const cell = doc.querySelector('#kana-home .kt-cell[aria-label^="く"]');
  expect(cell.getAttribute('onclick')).toBe("openKanaInfo('く')"); // a jsdom az inline kezelőt nem futtatja
  api.openKanaInfo('く');
  expect(modal.classList.contains('open')).toBe(true);
  expect(text(doc.getElementById('kana-info-char'))).toBe('く');
  expect(text(modal.querySelector('.wi-sub'))).toBe('ku · Hiragana · Alapjelek');
  await wait(20);
  const figs = modal.querySelectorAll('.ks');
  expect(figs).toHaveLength(1);
  expect(figs[0].classList.contains('is-ready')).toBe(true);
  expect(figs[0].querySelectorAll('.ks-ink path')).toHaveLength(1);
  expect(text(figs[0].querySelector('.ks-count'))).toBe('1 vonás');
  expect(text(modal.querySelector('.kinfo-write'))).toBe('Írás gyakorlása · か き く け こ');

  // A sor írása: öt írás-kérdés a か sorból, a kör beállításai érintetlenek, a végén vissza a Kezdőlapra
  const optsBefore = JSON.stringify(ja.practiceOptions.kana);
  api.writeKanaRow('く');
  expect(modal.classList.contains('open')).toBe(false);
  expect(doc.body.dataset.screen).toBe('kanaquiz');
  expect(Q().items.map(q => q.ch).sort().join('')).toBe([...'かきくけこ'].sort().join(''));
  expect(Q().items.every(q => q.dir === 'write')).toBe(true);
  expect(JSON.stringify(ja.practiceOptions.kana)).toBe(optsBefore);
  api.quitKanaQuiz();
  expect(doc.body.dataset.screen).toBe('home');

  // Összevont hang: a két jel külön ábrán, magyarázattal, írás gomb nélkül; Escape bezárja
  api.openKanaInfo('きゃ');
  await wait(20);
  expect(modal.querySelectorAll('.ks.is-ready')).toHaveLength(2);
  expect(text(modal.querySelector('.kinfo-note'))).toContain('egy kis ゃ');
  expect(modal.querySelector('.kinfo-write')).toBeNull();
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }));
  expect(modal.classList.contains('open')).toBe(false);

  // A konzisztencia érintetlen
  expect(JSON.stringify(ja.globalStats.studyDays || {})).toBe(studyBefore);
});
