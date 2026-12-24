// V13.178: a Kana és az Olvasmányok területnek nincs saját szótára. Régen a Profil „Új szó hozzáadása” és importáló gombja itt is
// sikert írt ki, pedig a szó nem mentődött. Most az app megmondja, hova kell váltani, és semmit nem vesz fel.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const WORD_MODES = ['english', 'japanese', 'kanji', 'radicals'];

const open = (doc, id) => doc.getElementById(id).classList.contains('open');
const toast = doc => doc.getElementById('toast').textContent;

it('új szó és importálás: szótár nélküli területen nincs siker, szavas módban változatlanul működik', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const counts = () => WORD_MODES.map(m => win.appData[m].words.length);
  const fill = (en, hu, syn) => { for (const [id, v] of [['add-en', en], ['add-hu', hu], ['add-syn', syn]]) doc.getElementById(id).value = v; };
  const before = counts();

  for (const [mode, name] of [['kana', 'Kana'], ['reading', 'Olvasmányok'], ['radicals', 'radikál']]) {
    win.setMode(mode);
    win.openAddModal();
    expect(open(doc, 'add-modal'), mode).toBe(false);
    expect(toast(doc), mode).toContain(name);
    expect(toast(doc), mode).toMatch(/válts/i);
    doc.getElementById('toast').textContent = '';
    win.openImportModal();
    expect(open(doc, 'import-modal'), mode).toBe(false);
    expect(toast(doc), mode).toContain(name);

    // Ha az ablak egy szavas módból maradt nyitva: ekkor sincs hamis siker, és a beírt szöveg megmarad
    fill('てすとご', 'tesztszó', 'tesutogo');
    win.doAddWord();
    expect(toast(doc), mode).not.toMatch(/hozzáadva/);
    expect(doc.getElementById('add-en').value, mode).toBe('てすとご');
    doc.getElementById('import-textarea').value = 'てすとご,tesztszó,tesutogo';
    win.doImport();
    expect(toast(doc), mode).not.toMatch(/importálva/);
    expect(counts(), mode).toEqual(before);
  }

  // Szavas módban ugyanúgy felveszi, mint eddig
  win.setMode('japanese');
  win.openAddModal();
  expect(open(doc, 'add-modal')).toBe(true);
  fill('てすとご', 'tesztszó', 'tesutogo');
  win.doAddWord();
  expect(toast(doc)).toBe('Sikeresen hozzáadva: てすとご');
  expect(open(doc, 'add-modal')).toBe(false);
  win.openImportModal();
  expect(open(doc, 'import-modal')).toBe(true);
  doc.getElementById('import-textarea').value = 'てすとに,tesztszó 2,tesutoni';
  win.doImport();
  expect(toast(doc)).toBe('1 elem importálva');
  expect(win.appData.japanese.words.slice(-2).map(w => w.en)).toEqual(['てすとご', 'てすとに']);
});
