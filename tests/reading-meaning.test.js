// 2026-12-22: a 今 (most) és a 日 (nap) lapja a régi olvasmányokban, a teljes appban. A szókincsben az いま és az ひ
// kanán csak a 居間 (nappali) és a 火 (tűz) áll, a szólap öt helyen ezek jelentését mutatta; azóta szómagyarázat.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('a 今 és a 日 lapja a szövegbeli jelentést mutatja (most, nap), nem a 居間 és a 火 szóét', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  api.setMode('japanese');
  api.openAreaPicker();
  api.chooseArea('reading');
  const seen = [];
  for (const id of ['n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru']) {
    const t = await api.loadReadingText(id);
    await api.openReading(id);
    for (const c of t.chapters) {
      if (c !== t.chapters[0]) api.readingChapter(1);
      for (const p of c.paras) p.w.forEach((w, i) => {
        if (w !== '今[いま]' && w !== '日[ひ]') return;
        api.openReadingWord(`${c.id}/${p.id}`, i);
        expect(doc.getElementById('rd-word-modal').classList.contains('open'), `${id} ${c.id}/${p.id}`).toBe(true);
        const at = sel => text(doc.querySelector(`#rd-word-body ${sel}`));
        seen.push([id, `${c.id}/${p.id}`, text(doc.getElementById('rd-word-title')), at('.wi-meaning'), at('.wi-chip')]);
        expect(doc.querySelector('#rd-word-body .rd-flag')).toBeNull(); // a másik szó kártyája nem jelölhető meg innen
        api.closeReadingWord();
      });
    }
  }
  expect(seen).toEqual([
    ['n5-atarashii-tomodachi', 'c1/p1', '今', 'most', 'Szómagyarázat'],
    ['n5-atarashii-tomodachi', 'c2/p1', '日', 'nap (naptári nap)', 'Szómagyarázat'],
    ['n4-densha-no-tegami', 'c1/p9', '日', 'nap (naptári nap)', 'Szómagyarázat'],
    ['n4-toshokan-yoru', 'c1/p2', '今', 'most', 'Szómagyarázat'],
    ['n4-toshokan-yoru', 'c1/p6', '今', 'most', 'Szómagyarázat']
  ]);
});
