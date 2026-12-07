// V13.152 hibajavítás: a tárgy további (elfogadott) számlálója. A ペン (toll) számlálója főleg 本, de つ-val is jó
// (3 toll: さんぼん vagy みっつ). BUG-001: a válasz a ténylegesen használt számláló haladásába kerül (hon|3 vagy
// tsu|3, egymástól függetlenül), a súgós helyes válasz nem növeli a sorozatot, a hibás válasz a használt számláló
// sorozatát nullázza. BUG-002: a visszajelzés (a helyes alak, a felismert hiba, a szabály, a számláló leírása) a
// használt számlálóhoz igazodik: つ-val いちつ → Helyesen: みっつ, a つ szabályával; つ-val さんまい → a 枚 alakja,
// nem a つ-é. Az elsődleges számlálóval a működés változatlan. Mindhárom válaszadásban (választós, két lépés,
// gépelés), a kör végén is.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { ITEMS } from '../js/counter/data.js';
import { explainChange } from '../js/counter/engine.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const PEN = ITEMS.find(i => i.id === 'pen');
const PENCIL = ITEMS.find(i => i.id === 'enpitsu');
const q = (item, n, cid = item.primary) => ({ cid, n, id: `${cid}|${n}`, item });

let api, doc, ja;
beforeAll(async () => {
  const boot = await bootApp();
  api = boot.api;
  doc = boot.win.document;
  ja = boot.win.appData.japanese;
  api.setMode('japanese');
});
// minden eset tiszta haladással indul
beforeEach(() => {
  if (api.counterQuizState()) api.quitCounterQuiz();
  ja.globalStats.counters = { items: {}, totals: {}, rounds: [] };
});

const S = id => ja.globalStats.counters?.items?.[id];
const st = () => api.counterQuizState();
const fb = () => text(doc.getElementById('cnq-feedback'));
const diag = () => text(doc.querySelector('#cnq-feedback .cj-diag'));
const rule = () => text(doc.querySelector('#cnq-feedback .gq-fb-watch'));
const vnote = () => text(doc.querySelector('#cnq-feedback .cj-vnote'));
const type = v => { doc.getElementById('cnq-input').value = v; api.counterSubmitTyped({ preventDefault() {} }); };
// két lépés: a számláló, aztán az olvasat
const two = (cid, v) => { api.counterChoose(st().cur.pills.indexOf(cid)); type(v); };
const start = (mode, items) => api.runCounterItems(items, mode, ['tsu', 'mai', 'hon']);

describe('BUG-001: a haladás a ténylegesen használt számlálóé', () => {
  it('gépelés: さんぼん → hon|3, みっつ → tsu|3, egymástól függetlenül; súgóval nem nő a sorozat', () => {
    const today = api.todayKey();
    const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
    start('type', [q(PEN, 3), q(PEN, 3), q(PEN, 3)]);
    type('sanbon');
    expect(st().answers[0].ok).toBe(true);
    expect(S('hon|3')).toMatchObject({ s: 1, c: 1, w: 0 });
    expect(S('tsu|3')).toBeUndefined();
    api.counterNext();
    type('mittsu');
    expect(st().answers[1].ok).toBe(true);
    expect(S('tsu|3')).toMatchObject({ s: 1, c: 1, w: 0 });
    expect(S('hon|3')).toMatchObject({ s: 1, c: 1, w: 0 }); // változatlan
    api.counterNext();
    // súgóval: helyes, de a sorozat nem nő (a つ-é sem)
    api.counterHint();
    type('みっつ');
    expect(st().answers[2]).toMatchObject({ ok: true, hinted: true });
    expect(S('tsu|3')).toMatchObject({ s: 1, c: 2, w: 0 });
    expect(S('hon|3')).toMatchObject({ s: 1, c: 1, w: 0 });
    expect(ja.globalStats.counters.totals).toEqual({ hon: { c: 1, w: 0 }, tsu: { c: 2, w: 0 } });
    // a napló és a tanult nap megmarad
    const daily = ja.globalStats.daily[today];
    expect(daily.a - (daily0.a || 0)).toBe(3);
    expect(daily.c - (daily0.c || 0)).toBe(3);
    expect(ja.globalStats.studyDays[today]).toBe(true);
  });

  it('két lépés: a választott és elfogadott számláló haladása; a hibás válasz annak sorozatát nullázza', () => {
    ja.globalStats.counters = { items: { 'hon|3': { s: 2, c: 2, w: 0 }, 'tsu|3': { s: 2, c: 2, w: 0 } }, totals: {}, rounds: [] };
    start('two', [q(PEN, 3), q(PEN, 3), q(PEN, 3)]);
    two('tsu', 'mittsu');
    expect(st().answers[0].ok).toBe(true);
    expect(S('tsu|3')).toMatchObject({ s: 3, c: 3, w: 0 }); // begyakorolt
    expect(S('hon|3')).toMatchObject({ s: 2, c: 2, w: 0 });
    expect(fb()).toContain('begyakorolt');
    api.counterNext();
    two('tsu', 'ichitsu');
    expect(st().answers[1].ok).toBe(false);
    expect(S('tsu|3')).toMatchObject({ s: 0, c: 3, w: 1 }); // a つ sorozata nullázódik
    expect(S('hon|3')).toMatchObject({ s: 2, c: 2, w: 0 }); // a 本-é nem
    api.counterNext();
    two('hon', 'sanbon');
    expect(S('hon|3')).toMatchObject({ s: 3, c: 3, w: 0 });
    expect(S('tsu|3')).toMatchObject({ s: 0, c: 3, w: 1 });
    api.counterNext();
    // a kör vége: a begyakoroltak és a hibák a használt számlálóval, számlálónként
    const end = doc.querySelector('#cnq-body .gq-end');
    expect([...end.querySelectorAll('.re-learned-list .re-err-word')].map(text)).toEqual(['三つ → みっつ', '3本 → さんぼん']);
    expect(text(end.querySelector('.re-errors .re-err-word'))).toBe('ペン 3 → みっつtoll · 三つ');
    expect([...end.querySelectorAll('.cj-breakdown .perf-name')].map(text)).toEqual(['つ tsu1 / 2 helyes', '本 hon1 / 1 helyes']);
  });

  it('két lépés, rossz számláló (枚): a kérdés számlálója (本) hibás, a 枚 haladása érintetlen', () => {
    ja.globalStats.counters = { items: { 'hon|3': { s: 2, c: 2, w: 0 } }, totals: {}, rounds: [] };
    start('two', [q(PEN, 3)]);
    two('mai', 'sanmai');
    expect(st().answers[0].ok).toBe(false);
    expect(S('hon|3')).toMatchObject({ s: 0, c: 2, w: 1 });
    expect(S('mai|3')).toBeUndefined();
    expect(S('tsu|3')).toBeUndefined();
  });

  it('választós: csak az elsődleges olvasata szerepel, ezért az ő haladása', () => {
    start('choice', [q(PEN, 3), q(PEN, 3)]);
    expect(st().cur.options).toContain('さんぼん');
    expect(st().cur.options).not.toContain('みっつ');
    api.counterPick(st().cur.options.indexOf('さんぼん'));
    expect(S('hon|3')).toMatchObject({ s: 1, c: 1, w: 0 });
    api.counterNext();
    api.counterPick(st().cur.options.findIndex(o => o !== 'さんぼん'));
    expect(S('hon|3')).toMatchObject({ s: 0, c: 1, w: 1 });
    expect(S('tsu|3')).toBeUndefined();
    expect(doc.querySelector('#cnq-body .cq-opt.is-correct').textContent).toBe('さんぼん');
    expect(fb()).toContain('Helyesen: さんぼん 3本');
  });
});

describe('BUG-002: a visszajelzés a ténylegesen használt számlálóé', () => {
  it('A: つ-val みっつ: helyes, a つ is jó', () => {
    start('two', [q(PEN, 3)]);
    two('tsu', 'mittsu');
    expect(st().answers[0].ok).toBe(true);
    expect(fb()).toContain('Helyes みっつ 三つ');
    expect(text(doc.querySelector('#cnq-feedback .cj-alt'))).toBe('A つ is jó. A toll számlálója főleg 本: さんぼん');
    expect(S('tsu|3')).toMatchObject({ c: 1 });
  });

  it('B: つ-val いちつ: Helyesen みっつ, a つ szabálya és leírása, a 本 nem kerül elő', () => {
    start('two', [q(PEN, 3)]);
    two('tsu', 'ichitsu');
    expect(st().answers[0]).toMatchObject({ ok: false, right: 'みっつ' });
    expect(fb()).toContain('Helyesen: みっつ 三つ');
    expect(text(doc.querySelector('#cnq-feedback .cj-yours'))).toBe('Te いちつ');
    expect(rule()).toBe(explainChange('tsu', 3));
    expect(vnote()).toMatch(/^つ \(tsu\): Általános számláló/);
    expect(fb()).not.toMatch(/本|さんぼん/);
    expect(doc.querySelector('#cnq-body .cn-pill.is-wrong')).toBeNull(); // a számláló jó volt
    // a hiba felismerése a つ szabályaival
    start('two', [q(PEN, 3), q(PEN, 3), q(PEN, 3)]);
    two('tsu', 'santsu');
    expect(diag()).toBe(`Japán számnév. ${explainChange('tsu', 3)}`);
    expect(rule()).toBe(''); // a szabály már a felismert hibában
    api.counterNext();
    two('tsu', 'mitsu');
    expect(diag()).toBe(`Hiányzó kis っ. ${explainChange('tsu', 3)}`);
    api.counterNext();
    two('tsu', 'hitotsu');
    expect(diag()).toBe('Másik szám. Ez az 1 olvasata (一つ). A 3: みっつ.');
  });

  it('B, gépelés: a beírt alakból felismert つ (いちつ, ひとつ) a つ szerint', () => {
    start('type', [q(PEN, 3), q(PEN, 3)]);
    type('ichitsu');
    expect(fb()).toContain('Helyesen: みっつ 三つ');
    expect(rule()).toBe(explainChange('tsu', 3));
    expect(S('tsu|3')).toMatchObject({ s: 0, w: 1 });
    expect(S('hon|3')).toBeUndefined();
    api.counterNext();
    type('hitotsu');
    expect(diag()).toBe('Másik szám. Ez az 1 olvasata (一つ). A 3: みっつ.');
    // a 本 alakjára hasonlító hiba a 本 szerint (változatlan)
    start('type', [q(PEN, 3)]);
    type('sanhon');
    expect(fb()).toContain('Helyesen: さんぼん 3本');
    expect(diag()).toBe(`Zöngésülés. ${explainChange('hon', 3)}`);
    expect(vnote()).toMatch(/^本 \(hon\): /);
  });

  it('C: 本-val さんぼん: változatlanul helyes', () => {
    start('two', [q(PEN, 3)]);
    two('hon', 'sanbon');
    expect(st().answers[0].ok).toBe(true);
    expect(fb()).toContain('Helyes さんぼん 3本');
    expect(doc.querySelector('#cnq-feedback .cj-alt')).toBeNull();
    expect(S('hon|3')).toMatchObject({ s: 1, c: 1 });
  });

  it('D: つ-val さんまい: a 枚 alakja, nem a つ-é', () => {
    start('two', [q(PEN, 3)]);
    two('tsu', 'sanmai');
    expect(st().answers[0].ok).toBe(false);
    expect(diag()).toBe('Másik számláló. Ez a 枚 számlálóval mondott alak. A つ számlálóval: みっつ.');
    expect(fb()).toContain('Helyesen: みっつ 三つ');
    expect(S('tsu|3')).toMatchObject({ w: 1 });
  });

  it('két lépés, a választott és a beírt számláló eltér: 本-val みっつ hibás, és a felismerés megmondja', () => {
    start('two', [q(PEN, 3)]);
    two('hon', 'mittsu');
    expect(st().answers[0].ok).toBe(false);
    expect(diag()).toBe('Másik számláló. Ez a つ számlálóval mondott alak. A 本 számlálóval: さんぼん.');
    expect(fb()).toContain('Helyesen: さんぼん 3本');
    expect(S('hon|3')).toMatchObject({ w: 1 });
    expect(S('tsu|3')).toBeUndefined();
  });

  it('az elsődleges számláló változatlan: rossz számláló, másik számláló, hangváltozás', () => {
    start('two', [q(PENCIL, 3), q(PENCIL, 3)]);
    two('mai', 'sanmai');
    expect(diag()).toBe('Rossz számláló. A ceruza számlálója 本, nem 枚. 本: hosszú, vékony tárgyak.');
    expect(fb()).toContain('Helyesen: さんぼん 3本');
    api.counterNext();
    two('hon', 'sanmai');
    expect(diag()).toBe('Másik számláló. Ez a 枚 számlálóval mondott alak. A ceruza számlálója 本: hosszú, vékony tárgyak.');
    start('type', [q(PENCIL, 1)]);
    type('ichihon');
    expect(diag()).toBe(`Hangváltozás. ${explainChange('hon', 1)}`);
    expect(fb()).toContain('Helyesen: いっぽん 1本');
  });

  it('a felolvasás a használt számláló olvasata', () => {
    start('two', [q(PEN, 3)]);
    two('tsu', 'ichitsu');
    expect(doc.querySelector('#cnq-feedback .kq-speak').getAttribute('aria-label')).toBe('Felolvasás: みっつ');
  });
});
