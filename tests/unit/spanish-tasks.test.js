// A spanyol gyakorlómodulok köreinek összeállítása (js/spanish/tasks.js) és a szó pontosságú hibajelzés (js/spanish/check.js)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkExact } from '../../js/spanish/check.js';
import { conjugate, describe as about, formIndex } from '../../js/spanish/conjugate.js';
import { conjItem, conjItems, conjOptions, orderDiff, pickItems, scopeTest, taskOptions } from '../../js/spanish/tasks.js';

const VERBS = JSON.parse(readFileSync(path.join(import.meta.dirname, '../../es/verbs.json'), 'utf8')).verbs;
const verb = inf => VERBS.find(v => v.inf === inf);
const twelve = new Set(Array.from({ length: 12 }, (_, i) => i + 1));
const scope = (name, started = [1]) => scopeTest(name, { started: new Set(started), lessons: twelve });
const ids = list => list.map(x => x.id);

describe('miből kérdez', () => {
  it('elkezdett leckék, egy hét, mind', () => {
    expect([[1], [2], [1, 2]].map(scope('started'))).toEqual([true, false, false]);
    expect([[1, 2], [9]].map(scope('started', [1, 2, 9]))).toEqual([true, true]);
    expect([[1], [6], [7], [1, 9], [13]].map(scope('1'))).toEqual([true, true, false, false, false]);
    expect([[1], [7], [1, 9], [13]].map(scope('2'))).toEqual([false, true, true, false]);
    expect([[1], [12], [13], [1, 13]].map(scope('all'))).toEqual([true, true, false, false]);
  });

  it('ragozás: csak a tanult igék tanult igeidői és személyei, a vosotros kérésre', () => {
    expect(ids(conjItems(VERBS, scope('started')))).toEqual(['llamarse|pres|1s', 'llamarse|pres|2s', 'llamarse|pres|3s', 'ser|pres|1s', 'ser|pres|2s', 'ser|pres|3s', 'ser|pres|1p', 'ser|pres|3p']);
    expect(ids(conjItems(VERBS, scope('started'), true)).filter(id => id.endsWith('2p'))).toEqual(['ser|pres|2p']);
    // A hablar többes száma a 13. leckétől jön: ma egyik szűkítésben sincs
    expect(ids(conjItems(VERBS, scope('all'))).filter(id => id.startsWith('hablar'))).toEqual(['hablar|pres|1s', 'hablar|pres|2s', 'hablar|pres|3s']);
    expect(conjItems(VERBS, scope('2')).map(x => x.verb.inf)).not.toContain('ser');
  });

  it('mentett azonosítóból csak létező alak lesz', () => {
    expect(conjItem('ser|pres|1s', VERBS)).toMatchObject({ id: 'ser|pres|1s', tense: 'pres', person: '1s' });
    expect(['ir|pres|1s', 'ser|cond|1s', 'ser|imp|1s', 'ser|pres|9s', 'ser', '', null, 'ser|toString|1s'].map(id => conjItem(id, VERBS))).toEqual(Array(8).fill(null));
  });
});

describe('sorrend', () => {
  const items = ['ujA', 'ujB', 'regi', 'friss', 'rontott', 'regenRontott', 'maTobb'].map(id => ({ id }));
  const stats = {
    regi: { c: 1, w: 0, s: 1, t: '2026-09-01' }, friss: { c: 1, w: 0, s: 1, t: '2026-09-28' }, maTobb: { c: 5, w: 0, s: 5, t: '2026-09-28' },
    rontott: { c: 4, w: 1, s: 0, t: '2026-09-28' }, regenRontott: { c: 0, w: 1, s: 0, t: '2026-09-10' }
  };
  const pick = n => ids(pickItems(items, x => stats[x.id], n)).sort();
  it('előbb a legutóbb rontottak, aztán az újak, végül a régebben látottak; azonos napon a bizonytalanabb', () => {
    expect(pick(1)).toEqual(['regenRontott']);
    expect(pick(2)).toEqual(['regenRontott', 'rontott']);
    expect(pick(4)).toEqual(['regenRontott', 'rontott', 'ujA', 'ujB']);
    expect(pick(5)).toContain('regi');
    expect(pick(6)).toContain('friss');
    expect(pick(20)).toHaveLength(7);
  });
  it('a kapott lista nem változik', () => {
    const before = ids(items);
    pickItems(items, () => null, 3);
    expect(ids(items)).toEqual(before);
  });
});

describe('lehetőségek', () => {
  it('ragozásnál a jó alak egyszer, mellé legfeljebb három különböző rossz; vosotros csak kérésre', () => {
    conjItems(VERBS, scope('all'), true).forEach(item => {
      const right = conjugate(item.verb, item.tense, item.person).form;
      const plain = conjOptions(item);
      expect(plain.filter(o => o === right), item.id).toHaveLength(1);
      expect(plain).toHaveLength(4);
      expect(new Set(plain).size).toBe(4);
      if (item.person !== '2p') expect(plain).not.toContain(conjugate(item.verb, item.tense, '2p').form);
    });
  });
  it('a rendhagyó alak mellett ott a szabályos hibája', () => {
    const at = (inf, person) => conjOptions({ verb: verb(inf), tense: 'pres', person });
    expect(at('tener', '1s')).toEqual(expect.arrayContaining(['tengo', 'teno']));
    // A szabályos igénél az egyes szám másik két személye mindig köztük van: a többes szám még nem tananyag
    expect(at('hablar', '1s')).toEqual(expect.arrayContaining(['hablo', 'hablas', 'habla']));
  });
  it('feladatnál az első jó válasz és a megadott rosszak', () => {
    expect(taskOptions({ a: ['soy', 'yo soy'], d: ['eres', 'es'] }).sort()).toEqual(['eres', 'es', 'soy']);
  });
});

describe('mondatépítés: mi a baj', () => {
  it('kimaradt, fölösleges, vagy csak a sorrend', () => {
    expect(orderDiff('se cómo llama usted', ['¿Cómo se llama usted?'])).toEqual({ missing: [], extra: [] });
    expect(orderDiff('cómo te llama usted', ['¿Cómo se llama usted?'])).toEqual({ missing: ['se'], extra: ['te'] });
    expect(orderDiff('soy Luis', ['Yo me llamo Luis.', 'Yo soy Luis.'])).toEqual({ missing: ['yo'], extra: [] });
  });
});

describe('hibajelzés: egyetlen eltérő szó', () => {
  const index = formIndex(VERBS);
  const known = form => (index.has(form) ? index.get(form).map(about).join('; ') : form === 'como' ? 'mint, ahogy' : '');
  it('a mondatban is megnevezi a beírt másik alakot', () => {
    expect(checkExact('Mi padre trabajo en Alemania.', ['Mi padre trabaja en Alemania.'], known)).toMatchObject({ ok: false, kind: 'other', other: 'trabajo', about: 'trabajar, jelen idő, yo' });
    expect(checkExact('eres', ['soy'], known)).toMatchObject({ ok: false, kind: 'other', other: 'eres', about: 'ser, jelen idő, tú' });
  });
  it('ismeretlen szónál, két eltérésnél vagy más szószámnál nem találgat', () => {
    ['Mi padre xyz en Alemania.', 'Mi madre trabajo en Alemania.', 'Mi padre en Alemania.', ''].forEach(given =>
      expect(checkExact(given, ['Mi padre trabaja en Alemania.'], known), given).toMatchObject({ ok: false, kind: 'wrong' }));
  });
  it('a hiányzó ékezet szabálya változatlan', () => {
    expect(checkExact('¿Como se llama?', ['¿Cómo se llama?'], known)).toMatchObject({ ok: false, kind: 'other', other: 'como', about: 'mint, ahogy' });
    expect(checkExact('Es de Sevílla', ['Es de Sevilla.'], known)).toMatchObject({ ok: true, kind: 'accent' });
  });
});
