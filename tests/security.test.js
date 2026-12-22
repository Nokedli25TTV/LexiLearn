// V13.178: biztonsági próbák, amelyekhez nem kell böngésző (a többi: tools/security-check.mjs, tools/rules-check.mjs).
// A leírás és a leletek: docs/BIZTONSAG.md
import { beforeAll, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { checkMeaning } from '../js/core/answer.js';
import { readBackup } from '../js/core/backup.js';
import { mergeStats, patchInPlace } from '../js/core/merge.js';
import { escHtml, jsStr } from '../js/core/util.js';

describe('szöveg az inline onclick-ben (jsStr)', () => {
  it.each(["don't", '"idéz"', '\\', "\\'", "');alert(1);('", '</button><img src=x onerror=alert(1)>', '&#39;);alert(1);(&#39;', '&amp;', '${1}`', '犬・いぬ', ''])('%s: a kezelő pontosan ezt a szöveget kapja, és más nem fut le', text => {
    const host = document.createElement('div');
    host.innerHTML = `<button onclick="got(${jsStr(text)}, 1)">x</button>`;
    expect(host.querySelectorAll('*')).toHaveLength(1);
    const calls = [];
    new Function('got', 'alert', host.firstChild.getAttribute('onclick'))((...a) => calls.push(a), () => calls.push('idegen kód'));
    expect(calls).toEqual([[text, 1]]);
  });
  it('a sortörés szóköz lesz, nem szintaktikai hiba', () => { expect(jsStr('a\nb\u2028c')).toBe("'a b c'"); });
  it('az escHtml nem enged ki az attribútumból', () => { expect(escHtml('"><b a=\'1\'>&')).not.toMatch(/[<>"]/); });
});

describe('prototípus-szennyezés az összefésülésnél (másik ablak, felhő)', () => {
  const poison = JSON.parse('{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"x":{"__proto__":{"polluted":1}}}');
  const clean = () => { const bad = 'polluted' in {}; delete Object.prototype.polluted; return !bad; };
  it('helyben frissítve sem kerül semmi az Object.prototype-ra', () => {
    const target = { x: { y: 1 }, régi: 1 };
    patchInPlace(target, poison);
    expect(clean()).toBe(true);
    expect(Object.keys(target).sort()).toEqual(['constructor', 'x']);
  });
  it('összefésülve sem', () => {
    const base = { globalStats: { totals: { a: 1 } } }, theirs = { globalStats: { ...poison, totals: JSON.parse('{"a":2,"__proto__":{"polluted":1}}') } };
    const out = mergeStats(base, { globalStats: { totals: { a: 1 }, z: 1 } }, theirs);
    patchInPlace({ globalStats: { totals: {} } }, out);
    expect(clean()).toBe(true);
    expect(Object.getPrototypeOf(out.globalStats)).toBe(Object.prototype);
  });
});

describe('lefagyasztó szöveg a gépelős válasznál', () => {
  it.each([['zárójelek', '('.repeat(1e5)], ['szögletes zárójelek', '['.repeat(1e5)], ['szóközök', `a${' '.repeat(1e5)}b`], ['sok jelentés', Array.from({ length: 20000 }, (_, i) => `ab${i}`).join(',')]])('%s: válaszként és jelentésként is gyors', (name, text) => {
    const t = performance.now();
    checkMeaning(text, 'alma'); checkMeaning('alma', text); checkMeaning(text, text);
    expect(performance.now() - t).toBeLessThan(2000);
  });
  it('a szokásos válaszokat nem érinti', () => {
    expect(checkMeaning('kutya', 'kutya (állat), eb').ok).toBe(true);
    expect(checkMeaning('eb', 'kutya (állat), eb').ok).toBe(true);
    expect(checkMeaning('macska', 'kutya (állat), eb').ok).toBe(false);
  });
});

describe('a teljes beépített anyag mentése', () => {
  let app;
  beforeAll(async () => { app = await bootApp(); }, 30000);
  it('betöltéskor egyetlen szó, lista vagy statisztika sem változik', () => {
    const words = {}, stats = {}, playlists = {};
    ['english', 'japanese', 'kanji', 'radicals'].forEach(m => { const d = app.win.appData[m]; words[m] = d.words; playlists[m] = d.playlists; stats[m] = { globalStats: d.globalStats, dailyQuests: d.dailyQuests }; });
    const src = JSON.parse(JSON.stringify({ words, stats, playlists }));
    const r = readBackup(JSON.stringify({ _format: 'lexilearn_v10_5', ...src }));
    expect(r.dropped).toBe(0);
    ['english', 'japanese', 'kanji', 'radicals'].forEach(m => {
      expect(r.data.words[m].filter((w, i) => JSON.stringify(sort(w)) !== JSON.stringify(sort(src.words[m][i]))).slice(0, 3)).toEqual([]);
    });
    expect(r.data.playlists).toEqual(src.playlists);
    expect(r.data.stats).toEqual(src.stats);
  });
  const sort = v => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v);
});
