// A spanyol ragozómotor a kézzel írt, átnézett alaklistához mérve (es-src/verb-forms.txt), és a pontos válaszellenőrzés.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PERSONS, TENSES, conjugate, describe as about, explain, formIndex, gerund, participle, personsOf, regularized, stressed } from '../../js/spanish/conjugate.js';
import { checkExact, dropPronoun } from '../../js/spanish/check.js';

const src = file => readFileSync(path.join(import.meta.dirname, '../../es-src', file), 'utf8');
const VERBS = JSON.parse(src('verbs.json'));
const verb = inf => VERBS.find(v => v.inf === inf);
const forms = (inf, tense) => personsOf(tense).map(p => conjugate(verb(inf), tense, p).form);
const LIST = new Map();
let current;
src('verb-forms.txt').split('\n').filter(l => l && !l.startsWith('#')).forEach(line => {
  const head = line.match(/^\[(.+)\]$/);
  if (head) LIST.set(head[1], current = {});
  else { const [key, value] = line.split(': '); current[key] = value.split(', '); }
});

describe('az átnézett alaklista', () => {
  it('minden ige szerepel benne, teljes sorokkal', () => {
    expect([...LIST.keys()]).toEqual(VERBS.map(v => v.inf));
    expect(new Set(VERBS.map(v => v.inf)).size).toBe(VERBS.length);
    LIST.forEach(l => expect(Object.entries(l).map(([k, v]) => `${k}${v.length}`)).toEqual(['pres6', 'indef6', 'imperf6', 'part1', 'ger1', 'imp4']));
  });
  it.each(VERBS.map(v => [v.inf, v]))('%s: a motor minden alakja egyezik a listával', (inf, v) => {
    const l = LIST.get(inf);
    ['pres', 'indef', 'imperf', 'imp'].forEach(tense => expect(personsOf(tense).map(p => conjugate(v, tense, p).form), tense).toEqual(l[tense]));
    expect([participle(v), gerund(v)]).toEqual([l.part[0], l.ger[0]]);
  });
});

describe('összetett igeidők', () => {
  it('közelmúlt, közeljövő, éppen most', () => {
    expect(forms('hablar', 'perf')).toEqual(['he hablado', 'has hablado', 'ha hablado', 'hemos hablado', 'habéis hablado', 'han hablado']);
    expect(forms('comer', 'ira')).toEqual(['voy a comer', 'vas a comer', 'va a comer', 'vamos a comer', 'vais a comer', 'van a comer']);
    expect(forms('dormir', 'ger')).toEqual(['estoy durmiendo', 'estás durmiendo', 'está durmiendo', 'estamos durmiendo', 'estáis durmiendo', 'están durmiendo']);
    expect(['hacer', 'ver', 'escribir', 'poner', 'volver', 'decir', 'abrir'].map(i => participle(verb(i)))).toEqual(['hecho', 'visto', 'escrito', 'puesto', 'vuelto', 'dicho', 'abierto']);
  });
  it('visszaható igénél a névmás mindkét helye jó', () => {
    expect(conjugate(verb('levantarse'), 'perf', '1s').form).toBe('me he levantado');
    expect(conjugate(verb('ducharse'), 'ira', '1s')).toMatchObject({ form: 'voy a ducharme', alt: ['me voy a duchar'] });
    expect(conjugate(verb('ducharse'), 'ger', '2s')).toMatchObject({ form: 'te estás duchando', alt: ['estás duchándote'] });
    expect(conjugate(verb('vestirse'), 'ger', '3s').alt).toEqual(['está vistiéndose']);
  });
  it('a hangsúly jelölése, ha a szó névmással hosszabb lesz', () => {
    expect(['levanta', 'sienta', 'acuesta', 'duchando', 'yendo', 'pon', 'di', 've'].map(stressed)).toEqual(['levánta', 'siénta', 'acuésta', 'duchándo', 'yéndo', 'pon', 'di', 've']);
  });
  it('ismeretlen igeidő vagy személy: nincs alak', () => {
    expect([conjugate(verb('ser'), 'cond', '1s'), conjugate(verb('ser'), 'imp', '1s'), conjugate(verb('ser'), 'pres', '4s')]).toEqual([null, null, null]);
  });
});

describe('magyarázat és alakjegyzék', () => {
  it('minden alaknak van magyarázata, a felület szövegszabályai szerint', () => {
    VERBS.forEach(v => Object.keys(TENSES).forEach(t => personsOf(t).forEach(p => {
      const why = explain(v, t, p);
      expect(why, `${v.inf} ${t} ${p}`).toMatch(/^\p{Lu}.*\.$/u);
      expect(why).not.toMatch(/[–—!]|undefined|null|\s{2}/);
    })));
    expect(explain(verb('trabajar'), 'pres', '1s')).toBe('Szabályos -ar végű ige: a tő (trabaj-) és a rag (-o).');
    expect(explain(verb('tener'), 'pres', '1s')).toBe('Csak a yo-alak rendhagyó, ezt külön kell megtanulni.');
    expect(explain(verb('tener'), 'pres', '2s')).toContain('Tőhangváltás (e → ie): tien- + -es.');
    expect(explain(verb('llamarse'), 'pres', '1s')).toContain('A visszaható névmás (me) az ige előtt áll.');
    expect(explain(verb('llegar'), 'indef', '1s')).toContain('ezért változik az írás');
  });
  it('a szabályossá tett alak a tipikus tanulói hiba', () => {
    expect([regularized(verb('tener'), 'pres', '1s'), regularized(verb('pedir'), 'indef', '3s')]).toEqual(['teno', 'pedió']);
  });
  it('egy alakról megmondja, melyik igéé, igeidőé és személyé', () => {
    const index = formIndex(VERBS);
    expect(index.get('habló').map(about)).toEqual(['hablar, lezárt múlt, él, ella, usted']);
    expect(index.get('me siento').map(x => x.inf)).toEqual(['sentarse', 'sentirse']);
    expect(index.get('fui').map(x => x.inf)).toEqual(['ser', 'ir']);
    PERSONS.forEach(p => expect(index.has(conjugate(verb('ser'), 'pres', p).form)).toBe(true));
  });
});

describe('pontos válaszellenőrzés', () => {
  const index = formIndex(VERBS);
  const known = form => (index.has(form) ? about(index.get(form)[0]) : { como: 'mint, ahogy', el: 'a, az', tu: 'a te …d', ano: 'végbélnyílás' }[form] || '');
  const check = (input, ...answers) => checkExact(input, answers, known);

  it.each([['trabajo', 'trabajo'], ['  Trabajo. ', 'trabajo'], ['¿Cómo?', 'cómo'], ['me llamo', 'me llamo'], ['TENGO', 'tengo'], ['me voy a duchar', 'voy a ducharme', 'me voy a duchar']])('pontos: %s', (input, ...answers) => {
    expect(check(input, ...answers)).toMatchObject({ ok: true, kind: 'exact' });
  });
  it.each([['hablabamos', 'hablábamos'], ['teneis', 'tenéis'], ['habeis hablado', 'habéis hablado'], ['estas duchandote', 'te estás duchando', 'estás duchándote'], ['senor', 'señor']])('hiányzó ékezet, nem létező alak: %s jó, jelzéssel', (input, ...answers) => {
    expect(check(input, ...answers)).toMatchObject({ ok: true, kind: 'accent', form: answers.at(-1) });
  });
  it.each([['hablo', 'habló', 'hablar, jelen idő, yo'], ['hable', 'hablé', 'hablar, felszólítás, usted'], ['el', 'él', 'a, az'], ['como', 'cómo', 'comer, jelen idő, yo'], ['tu', 'tú', 'a te …d'], ['ano', 'año', 'végbélnyílás']])('hiányzó ékezettel másik létező alak: %s rossz', (input, answer, meaning) => {
    expect(check(input, answer)).toMatchObject({ ok: false, kind: 'other', other: input, about: meaning });
  });
  it.each([['trabjo', 'trabajo'], ['teno', 'tengo'], ['', 'tengo'], ['tengoo', 'tengo'], ['xyz', 'es']])('elírás és nem létező alak: %s rossz', (input, answer) => {
    expect(check(input, answer)).toMatchObject({ ok: false, kind: 'wrong', form: answer });
  });
  it('másik személy vagy igeidő: rossz, és megmondja, mi az', () => {
    expect(check('trabajas', 'trabajo')).toMatchObject({ ok: false, kind: 'other', about: 'trabajar, jelen idő, tú' });
  });
  it('a kérdezett személy névmása elhagyható vagy beírható', () => {
    expect([dropPronoun('yo hablo', '1s'), dropPronoun('Ella habla', '3s'), dropPronoun('tú hablo', '1s'), dropPronoun('yo', '1s')]).toEqual(['hablo', 'habla', 'tú hablo', 'yo']);
  });
});
