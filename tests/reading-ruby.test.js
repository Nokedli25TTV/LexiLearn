// Olvasmányok 2.0, integráció: az olvasó kiegészítései az új szövegeken, a teljes appban.
//  - állandó furigana: az N3-as szövegben pontosan a ruby lista részei fölött, kandzsi nézetben; az olvasat nélkül a
//    szöveg betűre a kandzsi nézet; a kana nézetben, az N5-ös, N4-es és a hat első szövegben nincs;
//  - válaszmagyarázat: válasz előtt nincs a lapon, jó és rossz válasz után is megjelenik, a japán idézet furiganával; a hat
//    első szövegnél nincs, üres hely sincs; minden szöveg escHtml-en megy át;
//  - az N3 nyelvtanra mutató hivatkozás a témakört írja ki; az ismertető műfajneve „Ismertető”.
import { beforeAll, describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';
import { readSources } from '../tools/build-reading.mjs';
import { fixedRuby, jaPart, rubyText } from '../js/reading/ja-html.js';
import { RUBY, kanaText, kanaView, kanjiText, kanjiView, surf } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// A tizenkét új szöveg: a könyvtár kilenc N4-es és N3-as, meg a három, még be nem kötött N5-ös
const items = [...readSources(path.join(ROOT, 'olvasmanyok-2/src')), ...readSources().filter(x => x.t.format === 2)];
const n3 = items.filter(x => x.t.jlpt === 'N3').map(x => x.t);
const wait = ms => new Promise(r => setTimeout(r, ms));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
// Az elem szövege olvasatok nélkül
const plain = el => { const c = el.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent.replace(/\s/g, ''); };
const rubies = el => [...el.querySelectorAll('ruby')].map(r => { const y = r.querySelector('rt').textContent; return `${r.textContent.slice(0, -y.length)}[${y}]`; });

describe('ja-html.js', () => {
  it('fixedRuby: csak a listában álló rész kap olvasatot; kana nézetben a kana, lista nélkül a kandzsi', () => {
    const set = new Set(['上司[じょうし]']);
    expect(fixedRuby('上司[じょうし]と会社[かいしゃ]', 'kanji', set)).toBe('<ruby>上司<rt>じょうし</rt></ruby>と会社');
    expect(fixedRuby('上司[じょうし]と会社[かいしゃ]', 'kana', set)).toBe('じょうしとかいしゃ');
    for (const none of [null, undefined, new Set()]) expect(fixedRuby('上司[じょうし]', 'kanji', none)).toBe('上司');
    // más olvasattal álló azonos kandzsi nem kap furiganát
    expect(fixedRuby('一日[いちにち]と一日[ついたち]', 'kanji', new Set(['一日[ついたち]']))).toBe('一日と<ruby>一日<rt>ついたち</rt></ruby>');
  });

  it('beültetett HTML egyik függvényen sem jut át', () => {
    const evil = '<img src=x onerror=alert(1)>上司[じょうし]"&';
    const safe = '&lt;img src=x onerror=alert(1)&gt;';
    for (const out of [fixedRuby(evil, 'kanji', new Set(['上司[じょうし]'])), fixedRuby(evil, 'kanji', null), fixedRuby(evil, 'kana', null), rubyText(evil, 'kanji'), rubyText(evil, 'kana'), jaPart(evil, 'kanji'), jaPart(evil, 'kana')]) {
      expect(out).toContain(safe);
      expect(out).not.toContain('<img');
      expect(out).not.toMatch(/"&$/);
    }
  });
});

describe('az olvasóban', () => {
  let api, win, $;
  beforeAll(async () => {
    ({ api, win } = await bootApp({ readingFixtures: 'olvasmanyok-2/src' }));
    $ = s => document.querySelector(s);
    for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  }, 30000);
  const eachChapter = async (t, fn) => {
    win.setMode('reading'); await win.openReading(t.id);
    while ($('.rd-prev')) api.readingChapter(-1);
    for (let k = 0; k < t.chapters.length; k++) { if (k) api.readingChapter(1); fn(t.chapters[k]); }
  };

  it('állandó furigana mind a hat N3-as szövegben: minden listás rész fölött, máshol sehol; a szöveg alatta változatlan', async () => {
    let count = 0;
    for (const t of n3) {
      const list = new Set(t.ruby), seen = new Set();
      await eachChapter(t, c => {
        win.setReadingScript('kanji');
        expect($('.rd-body').classList.contains('has-ruby')).toBe(true);
        for (const p of c.paras) {
          const el = $(`#rd-${c.id}-${p.id} .rd-ja`), where = `${t.id} ${c.id}/${p.id}`;
          const want = [p.sp || '', ...p.w.map(surf)].flatMap(s => [...s.matchAll(RUBY)].map(m => m[0])).filter(m => list.has(m));
          expect(rubies(el), where).toEqual(want);
          expect(plain(el), where).toBe((p.sp ? `${kanjiView(p.sp)}：` : '') + kanjiText(p.w));
          want.forEach(m => seen.add(m)); count += want.length;
        }
        win.setReadingScript('kana');
        expect($('.rd-body').classList.contains('has-ruby')).toBe(false);
        for (const p of c.paras) {
          const el = $(`#rd-${c.id}-${p.id} .rd-ja`);
          expect(el.querySelector('ruby'), `${t.id} ${c.id}/${p.id} kana`).toBeNull();
          expect(plain(el)).toBe((p.sp ? `${kanaView(p.sp)}：` : '') + kanaText(p.w, new Set()).replace(/ /g, ''));
        }
        win.setReadingScript('kanji');
      });
      expect([...seen].sort(), t.id).toEqual([...list].sort());
    }
    expect(count).toBe(96); // a hat szövegben összesen
  });

  it('az N5-ös, az N4-es és a hat első szövegben nincs furigana', async () => {
    const rest = [...items.filter(x => x.t.jlpt !== 'N3').map(x => x.t), ...await Promise.all(win.LEXI_DATA.readingIndex.slice(0, 6).map(m => api.loadReadingText(m.id)))];
    expect(rest.length).toBe(12);
    for (const t of rest) await eachChapter(t, c => {
      win.setReadingScript('kanji');
      expect(document.querySelectorAll('.rd-ja ruby, .has-ruby').length, `${t.id} ${c.id}`).toBe(0);
    });
  });

  it('válaszmagyarázat: minden új kérdésnél, csak válasz után, jó és rossz válasznál is, a nézet szerinti japánnal', async () => {
    let n = 0;
    for (const { t } of items) await eachChapter(t, c => {
      win.setReadingScript('kanji');
      api.restartReadingQuiz();
      t.questions[c.id].forEach((q, i) => {
        const where = `${t.id} ${c.id}/${i + 1}`, box = () => $(`#rd-q-${i}`);
        expect(box().querySelector('.rd-q-why'), where).toBeNull();
        api.answerReadingQuiz(i, i % 3); // jó és rossz válasz is
        const why = box().querySelector('.rd-q-why');
        expect(plain(why), where).toBe(kanjiView(q.why).replace(/\s/g, ''));
        expect(rubies(why).length, where).toBe([...q.why.matchAll(RUBY)].length);
        expect(box().querySelector('.rd-q-fb').nextElementSibling).toBe(why);
        n++;
      });
      win.setReadingScript('kana');
      t.questions[c.id].forEach((q, i) => {
        const why = $(`#rd-q-${i} .rd-q-why`);
        expect(plain(why)).toBe(kanaView(q.why).replace(/\s/g, ''));
        expect(why.querySelector('ruby')).toBeNull();
      });
      win.setReadingScript('kanji');
    });
    expect(n).toBe(64);
  });

  it('a hat első szöveg kérdéseinél nincs magyarázat, és üres hely sincs', async () => {
    for (const m of win.LEXI_DATA.readingIndex.slice(0, 6)) {
      const t = await api.loadReadingText(m.id);
      await eachChapter(t, c => {
        t.questions[c.id].forEach((q, i) => api.answerReadingQuiz(i, 0));
        expect(document.querySelectorAll('.rd-q-fb').length, m.id).toBe(t.questions[c.id].length);
        expect(document.querySelectorAll('.rd-q-why').length, m.id).toBe(0);
        expect($('#rd-q-0 .rd-q-fb').nextElementSibling.className).toContain('rd-q-ref');
      });
    }
  });

  it('a magyarázat, az állandó furigana és a beszélő neve nem visz át HTML-t', async () => {
    const id = n3.find(t => t.cast).id, t = await api.loadReadingText(id), q = t.questions.c1[0], p = t.chapters[0].paras[1];
    const keep = [q.why, p.sp, p.w[0]];
    q.why = '<img src=x onerror="window.__x=1">「<b>上司[じょうし]</b>」'; p.sp = '<i id="bad">佐藤[さとう]</i>'; p.w[0] = '<u class="bad">上司[じょうし]</u>';
    await eachChapter(t, () => { api.restartReadingQuiz(); api.answerReadingQuiz(0, 0); });
    expect(document.querySelectorAll('#reader-root img, #reader-root #bad, #reader-root .bad').length).toBe(0);
    expect(text($('#rd-q-0 .rd-q-why'))).toContain('<img src=x onerror="window.__x=1">');
    expect(text($(`#rd-c1-${p.id} .rd-sp`))).toContain('<i id="bad">');
    [q.why, p.sp, p.w[0]] = keep;
  });

  it('nyelvtani hivatkozás: az N3 témaköre névvel, a lecke a számával; üres zárójel sehol', async () => {
    let n3refs = 0;
    for (const { t } of items) await eachChapter(t, c => {
      for (const p of c.paras) {
        if (!t.notes?.[`${c.id}/${p.id}`]) continue;
        api.toggleReadingPanel('n', `${c.id}/${p.id}`);
        for (const li of document.querySelectorAll(`#rd-notes-${c.id}-${p.id} .rd-note-refs li`)) {
          const s = text(li);
          expect(s, `${t.id} ${c.id}/${p.id}`).toMatch(/\((\d+\. (kiegészítő )?lecke|Előkészítő lecke|N3 nyelvtan, [^()]+)( szólistája)?\)$/);
          if (s.includes('N3 nyelvtan')) n3refs++;
        }
        api.toggleReadingPanel('n', `${c.id}/${p.id}`);
      }
    });
    expect(n3refs).toBe(items.flatMap(x => Object.values(x.t.notes).flat().flatMap(n => n.refs)).filter(r => String(r.unit).startsWith('n3-')).length);
    expect(n3refs).toBeGreaterThan(12);
  });

  it('az ismertető műfajneve „Ismertető” a könyvtárban és az olvasó fejlécében; üres műfajhely sehol', async () => {
    win.setMode('reading'); win.showScreen('home');
    const meta = id => text($(`[data-text="${id}"] small`));
    for (const { t } of items) expect(meta(t.id), t.id).not.toMatch(/· (·|$)/);
    const art = items.find(x => x.t.type === 'article').t;
    expect(meta(art.id)).toContain('Ismertető');
    await win.openReading(art.id);
    expect(text($('.rd-title-hu'))).toContain('Ismertető');
  });
});
