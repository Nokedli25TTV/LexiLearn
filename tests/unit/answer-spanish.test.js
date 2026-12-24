// Spanyol 2. fázis: a magyar → spanyol irány ellenőrzése. A sorok a docs/SPANYOL-SPECIFIKACIO.md 7. pontjának táblázatát követik,
// mindegyikhez legalább öt példával. A hibás és a jelzéssel elfogadott válasz szövege is itt van rögzítve.
import { describe, expect, it } from 'vitest';
import { checkMeaning, checkSpanish, knownMeanings, spanishForms, spanishLexicon, spanishVerdict } from '../../js/core/answer.js';

const noun = (en, pl, hu, more = {}) => ({ id: en, en, pos: 'n', pl, hu, ...more });
const W = {
  habitacion: noun('la habitación', 'las habitaciones', 'szoba'),
  medico: noun('el médico', 'los médicos', 'orvos', { fem: 'la médica' }),
  profesor: noun('el profesor', 'los profesores', 'tanár', { fem: 'la profesora' }),
  ordenador: noun('el ordenador', 'los ordenadores', 'számítógép', { alt: [{ w: 'la computadora', where: 'Latin-Amerika' }, { w: 'el computador', where: 'Latin-Amerika' }] }),
  movil: noun('el móvil', 'los móviles', 'mobiltelefon', { alt: [{ w: 'el celular', where: 'Latin-Amerika' }] }),
  gafas: noun('las gafas', '', 'szemüveg', { alt: [{ w: 'los lentes', where: 'Latin-Amerika' }, { w: 'los anteojos', where: 'Latin-Amerika' }] }),
  coche: noun('el coche', 'los coches', 'autó', { alt: [{ w: 'el carro', where: 'Latin-Amerika' }] }),
  ano: noun('el año', 'los años', 'év'),
  nina: noun('la niña', 'las niñas', 'kislány'),
  manana: noun('la mañana', 'las mañanas', 'reggel'),
  papa: noun('el papá', 'los papás', 'apu'),
  padre: noun('el padre', 'los padres', 'apa'),
  casa: noun('la casa', 'las casas', 'ház'),
  hermana: noun('la hermana', 'las hermanas', 'lánytestvér'),
  hermano: noun('el hermano', 'los hermanos', 'fiútestvér'),
  perro: noun('el perro', 'los perros', 'kutya'),
  sol: noun('el sol', 'los soles', 'nap'),
  alto: { id: 'alto', en: 'alto', pos: 'adj', fem: 'alta', pl: 'altos', hu: 'magas' },
  joven: { id: 'joven', en: 'joven', pos: 'adj', pl: 'jóvenes', hu: 'fiatal' },
  espanol: { id: 'espanol', en: 'español', pos: 'adj', fem: 'española', pl: 'españoles', hu: 'spanyol' },
  trabajar: { id: 'trabajar', en: 'trabajar', pos: 'v', hu: 'dolgozik' },
  llamarse: { id: 'llamarse', en: 'llamarse', pos: 'v', hu: 'hívják' },
  ser: { id: 'ser', en: 'ser', pos: 'v', forms: ['soy', 'eres', 'es', 'somos', 'sois', 'son'], hu: 'van, valamilyen' },
  si: { id: 'si', en: 'sí', pos: 'adv', hu: 'igen' },
  adios: { id: 'adios', en: 'adiós', pos: 'phr', hu: 'viszontlátásra' },
  porfavor: { id: 'porfavor', en: 'por favor', pos: 'phr', hu: 'kérem' },
  gusto: { id: 'gusto', en: 'mucho gusto', pos: 'phr', hu: 'örülök, hogy megismerhetem', alt: [{ w: 'encantado' }, { w: 'encantada' }] },
  quetal: { id: 'quetal', en: '¿Qué tal?', pos: 'phr', hu: 'hogy vagy?' },
  cuarentaydos: { id: '42', en: 'cuarenta y dos', pos: 'num', hu: 'negyvenkettő' }
};
const OTHERS = { ano: 'végbélnyílás', pero: 'de', papa: 'burgonya (Latin-Amerikában), pápa', cosa: 'dolog', caso: 'eset', si: 'ha', mucha: 'sok (nőnemben)', hablo: 'beszélek', cana: 'ősz hajszál', el: 'a, az' };
const LEX = spanishLexicon(Object.values(W), OTHERS);
const check = (input, word) => checkSpanish(input, W[word], LEX);
const line = r => spanishVerdict(r).map(p => p.text + (p.form ? ` ${p.form}${p.end}` : '')).join(' ');
const says = (input, word) => line(check(input, word));
const each = (rows, fn) => rows.forEach(([input, word, ...rest]) => fn(input, word, ...rest));

describe('a táblázat sorai', () => {
  it('pontos: jó; kis- és nagybetű, írásjel, ¿ és ¡ nem számít', () => {
    each([['la habitación', 'habitacion'], ['La Habitación', 'habitacion'], ['  la   habitación. ', 'habitacion'], ['¡Adiós!', 'adios'], ['Qué tal', 'quetal'],
      ['¿qué tal?', 'quetal'], ['TRABAJAR', 'trabajar'], ['cuarenta y dos', 'cuarentaydos'], ['la habitación', 'habitacion']], (i, w) => {
      expect(check(i, w), i).toMatchObject({ ok: true, exact: true });
      expect(says(i, w), i).toBe('Helyes.');
    });
  });

  it('hiányzó vagy rossz helyre tett ékezet, az így kapott alak nem létezik: jó, a helyes alak kiemelve', () => {
    each([['la habitacion', 'habitacion', 'Elfogadva. Ékezettel: la habitación.'], ['adios', 'adios', 'Elfogadva. Ékezettel: adiós.'], ['el medico', 'medico', 'Elfogadva. Ékezettel: el médico.'],
      ['el movil', 'movil', 'Elfogadva. Ékezettel: el móvil.'], ['que tal', 'quetal', 'Elfogadva. Ékezettel: ¿Qué tal?'], ['la habitacíon', 'habitacion', 'Elfogadva. A helyes ékezettel: la habitación.'],
      ['jóven', 'joven', 'Elfogadva. Ékezet nélkül: joven.'], ['el perró', 'perro', 'Elfogadva. Ékezet nélkül: el perro.']], (i, w, msg) => {
      expect(check(i, w), i).toMatchObject({ ok: true, exact: false });
      expect(says(i, w), i).toBe(msg);
    });
  });

  it('hiányzó ékezet, de másik létező alak: rossz, és megmondja, mit jelent a beírt alak', () => {
    const past = { id: 'hablo', en: 'habló', pos: 'form', hu: 'ő beszélt' }; // a ragozó alakjai a következő fázisban így kerülnek a listába
    const number = { id: 'numero', en: 'el número', pos: 'n', pl: 'los números', hu: 'szám' };
    const mother = noun('la mamá', 'las mamás', 'anyu');
    const lex = spanishLexicon([...Object.values(W), past, number, mother], { ...OTHERS, mama: 'mell', tu: 'te (birtokos)' });
    [['hablo', past, 'beszélek'], ['el papa', W.papa, 'burgonya (Latin-Amerikában), pápa'], ['papa', W.papa, 'burgonya (Latin-Amerikában), pápa'], ['si', W.si, 'ha'], ['la mama', mother, 'mell']].forEach(([i, w, hu]) => {
      const r = checkSpanish(i, w, lex);
      expect(r, i).toMatchObject({ ok: false, kind: 'other' });
      expect(line(r), i).toMatch(/^Ékezet nélkül másik szó: /);
      expect(line(r), i).toContain(`Jelentése: ${hu}.`);
    });
    expect(checkSpanish('el numero', number, lex).ok).toBe(true); // ez az alak nincs a listában
  });

  it('n az ñ helyett: jó, jelzéssel; ha másik szó lesz belőle, rossz', () => {
    each([['la nina', 'nina', 'la niña'], ['la manana', 'manana', 'la mañana'], ['espanol', 'espanol', 'español'], ['nina', 'nina', 'la niña'], ['Espanol', 'espanol', 'español']], (i, w, form) => {
      const r = check(i, w);
      expect(r, i).toMatchObject({ ok: true, exact: false });
      expect(says(i, w), i).toMatch(/^Elfogadva\. .*ñ betűvel: /i);
      expect(says(i, w), i).toContain(form);
    });
    each([['el ano', 'ano'], ['ano', 'ano'], ['EL ANO', 'ano'], ['un ano', 'ano'], ['el ano.', 'ano']], (i, w) => {
      expect(check(i, w), i).toMatchObject({ ok: false, kind: 'other' });
      expect(says(i, w), i).toBe('Ñ nélkül másik szó: ano. Jelentése: végbélnyílás.');
    });
  });

  it('hiányzó névelő: jó, jelzéssel; a határozatlan névelő is, ha a neme jó', () => {
    each([['habitación', 'habitacion', 'la habitación'], ['médico', 'medico', 'el médico'], ['ordenador', 'ordenador', 'el ordenador'], ['gafas', 'gafas', 'las gafas'], ['año', 'ano', 'el año']],
      (i, w, form) => { expect(check(i, w), i).toMatchObject({ ok: true, exact: false }); expect(says(i, w), i).toBe(`Elfogadva. Névelővel: ${form}.`); });
    expect(says('habitacion', 'habitacion')).toBe('Elfogadva. Névelővel és ékezettel: la habitación.');
    expect(says('nina', 'nina')).toBe('Elfogadva. Névelővel és ñ betűvel: la niña.');
    expect(says('una habitación', 'habitacion')).toBe('Elfogadva. Határozott névelővel: la habitación.');
  });

  it('rossz névelő: rossz, és megmondja a jót', () => {
    each([['el habitación', 'habitacion', 'la'], ['la año', 'ano', 'el'], ['los gafas', 'gafas', 'las'], ['un casa', 'casa', 'la'], ['las habitación', 'habitacion', 'la'], ['el habitacion', 'habitacion', 'la'], ['la perro', 'perro', 'el']],
      (i, w, art) => { expect(check(i, w), i).toMatchObject({ ok: false, kind: 'article' }); expect(says(i, w), i).toBe(`A szó jó, a névelője ${art}.`); });
    expect(says('el computadora', 'ordenador')).toBe('A szó jó, a névelője la.');
    expect(says('la profesor', 'profesor')).toBe('A szó jó, a névelője el.');
    expect(says('el profesora', 'profesor')).toBe('A szó jó, a névelője la.');
  });

  it('egybetűs elírás, a beírt szó nem létezik: jó, jelzéssel; kétbetűs vagy hárombetűs szónál már nem', () => {
    each([['la habitasión', 'habitacion', 'la habitación'], ['el ordenadro', 'ordenador', 'el ordenador'], ['trabjar', 'trabajar', 'trabajar'], ['por fabor', 'porfavor', 'por favor'], ['porfavor', 'porfavor', 'por favor'], ['el cotche', 'coche', 'el coche'], ['muco gusto', 'gusto', 'mucho gusto'], ['habitasion', 'habitacion', 'la habitación']],
      (i, w, form) => { expect(check(i, w), i).toMatchObject({ ok: true, exact: false, kind: 'typo' }); expect(says(i, w), i).toBe(`Elírás, elfogadva. Helyesen: ${form}.`); });
    each([['la habitazon', 'habitacion'], ['el sal', 'sol'], ['ordendro', 'ordenador'], ['la mesa', 'habitacion'], ['se', 'ser']], (i, w) => expect(check(i, w).ok, i).toBe(false));
    expect(says('el sal', 'sol')).toBe('Nem ez volt.');
  });

  it('egybetűs eltérés, de másik ismert szó: rossz, a beírt szó jelentésével', () => {
    each([['pero', 'perro', 'de'], ['la cosa', 'casa', 'dolog'], ['caso', 'casa', 'eset'], ['el hermano', 'hermana', 'fiútestvér'], ['hermana', 'hermano', 'lánytestvér'], ['mucha gusto', 'gusto', 'sok (nőnemben)']],
      (i, w, hu) => { expect(check(i, w), i).toMatchObject({ ok: false, kind: 'other' }); expect(says(i, w), i).toContain(`. Jelentése: ${hu}.`); });
    expect(says('el padre', 'perro')).toBe('Másik szó: padre. Jelentése: apa.');
    expect(says('ordenador', 'perro')).toBe('Másik szó: ordenador. Jelentése: számítógép.');
  });

  it('regionális változat: jó, és megmondja, hol mondják így', () => {
    each([['la computadora', 'ordenador', 'el ordenador'], ['computadora', 'ordenador', 'el ordenador'], ['el celular', 'movil', 'el móvil'], ['los lentes', 'gafas', 'las gafas'], ['el carro', 'coche', 'el coche'], ['el computador', 'ordenador', 'el ordenador']],
      (i, w, form) => { expect(check(i, w), i).toMatchObject({ ok: true, exact: false, how: 'region' }); expect(says(i, w), i).toContain(`Latin-Amerikában így mondják. Spanyolországban: ${form}.`); });
  });
});

describe('ugyanannak a szónak más alakja', () => {
  it('nőnemű pár, melléknév nőnemű alakja, rokon értelmű szó: jó', () => {
    each([['la médica', 'medico', 'el médico'], ['la profesora', 'profesor', 'el profesor'], ['alta', 'alto', 'alto'], ['española', 'espanol', 'español']],
      (i, w, form) => { expect(check(i, w), i).toMatchObject({ ok: true, how: 'fem' }); expect(says(i, w), i).toBe(`Helyes, ez a nőnemű alak. A kártyán: ${form}.`); });
    expect(says('encantado', 'gusto')).toBe('Ez is jó. A kártyán: mucho gusto.');
    expect(says('espanola', 'espanol')).toBe('Elfogadva. Ñ betűvel: española. Ez a nőnemű alak, a kártyán: español.');
    expect(check('el médico, la médica', 'medico').ok).toBe(true); // mindkettőt beírta
    expect(check('la habitación / el habitación', 'habitacion').ok).toBe(false); // nem lehet két névelőt próbálni
  });
  it('többes szám és ragozott alak: rossz, a szótári alakkal', () => {
    each([['las habitaciones', 'habitacion', 'la habitación'], ['habitaciones', 'habitacion', 'la habitación'], ['altos', 'alto', 'alto'], ['altas', 'alto', 'alto'], ['jóvenes', 'joven', 'joven'], ['las médicas', 'medico', 'el médico'], ['los perros', 'perro', 'el perro']],
      (i, w, form) => { expect(check(i, w), i).toMatchObject({ ok: false, kind: 'plural' }); expect(says(i, w), i).toBe(`Ez a többes szám. Egyes számban: ${form}.`); });
    each([['soy', 'ser', 'ser'], ['trabajas', 'trabajar', 'trabajar'], ['trabaja', 'trabajar', 'trabajar'], ['llamarte', 'llamarse', 'llamarse'], ['es', 'ser', 'ser']],
      (i, w, form) => { expect(check(i, w), i).toMatchObject({ ok: false, kind: 'conjugated' }); expect(says(i, w), i).toBe(`Ez ragozott alak. A szótári alak: ${form}.`); });
  });
  it('üres, értelmetlen és túl hosszú válasz: rossz, hiba nélkül', () => {
    ['', '   ', '¿?', 'la', 'xyz', 'la la la', 'a'.repeat(50000), null, undefined].forEach(i => expect(check(i, 'habitacion').ok, String(i).slice(0, 10)).toBe(false));
    expect(checkSpanish('casa', { en: 'la casa', pos: 'n' }).ok).toBe(true); // szójegyzék nélkül is
  });
});

describe('szójegyzék', () => {
  it('a szavak minden alakja benne van, a jelentéssel; a kézi jegyzék a szavakat nem írja felül', () => {
    expect(spanishForms(W.medico).map(f => f.form)).toEqual(['médico', 'médicos', 'médica', 'médicas']);
    expect(spanishForms(W.alto).map(f => f.form)).toEqual(['alto', 'altos', 'alta', 'altas']);
    expect(spanishForms(W.ser).map(f => f.form)).toEqual(['ser', 'soy', 'eres', 'es', 'somos', 'sois', 'son']);
    expect(LEX.get('hermano')).toBe('fiútestvér');
    expect(spanishLexicon([W.casa], { casa: 'más' }).get('casa')).toBe('ház');
  });
  it('NFD-ben beírt (külön ékezetjeles) válasz ugyanaz, mint az NFC', () => {
    expect(check('la habitación'.normalize('NFD'), 'habitacion')).toMatchObject({ ok: true, exact: true });
    expect(check('el año'.normalize('NFD'), 'ano')).toMatchObject({ ok: true, exact: true });
  });
});

describe('a nőnemű pár', () => {
  const same = { id: 'estudiante', en: 'el estudiante', pos: 'n', pl: 'los estudiantes', fem: 'la estudiante', hu: 'diák' };
  const senor = { id: 'senor', en: 'el señor', pos: 'n', pl: 'los señores', fem: 'la señora', femHu: 'hölgy', hu: 'úr' };
  const lex = spanishLexicon([same, senor]);

  it('ha a két alak csak a névelőben tér el, a la is jó', () => {
    expect(checkSpanish('la estudiante', same, lex)).toMatchObject({ ok: true, how: 'fem' });
    expect(line(checkSpanish('la estudiante', same, lex))).toBe('Helyes, ez a nőnemű alak. A kártyán: el estudiante.');
    expect(checkSpanish('una estudiante', same, lex)).toMatchObject({ ok: true, how: 'fem' });
    expect(checkSpanish('los estudiante', same, lex)).toMatchObject({ ok: false, kind: 'article' });
  });

  it('ha a nőnemű alak magyarul mást jelent (femHu), másik szónak számít', () => {
    expect(line(checkSpanish('la señora', senor, lex))).toBe('Másik szó: señora. Jelentése: hölgy.');
    expect(line(checkSpanish('las señoras', senor, lex))).toBe('Másik szó: señoras. Jelentése: hölgy (többes szám).');
    expect(checkSpanish('el senor', senor, lex)).toMatchObject({ ok: true, kind: 'spelling' });
  });
});

it('magyar válasz: egy másik tanult szó jelentése nem elírás, a valódi elírás igen', () => {
  const known = knownMeanings([{ hu: 'anya, édesanya' }, { hu: 'apa, édesapa' }, { hu: 'tizenegy' }, { hu: 'tizennégy' }]);
  expect(checkMeaning('édesanya', 'apa, édesapa', 'hu', known).ok).toBe(false);
  expect(checkMeaning('tizenegy', 'tizennégy', 'hu', known).ok).toBe(false);
  expect(checkMeaning('tizennégyy', 'tizennégy', 'hu', known)).toEqual({ ok: true, exact: false });
  expect(checkMeaning('apa', 'apa, édesapa', 'hu', known)).toEqual({ ok: true, exact: true });
  // jegyzék nélkül (japán, angol) minden a régi
  expect(checkMeaning('édesanya', 'apa, édesapa')).toEqual({ ok: true, exact: false });
});

it('a spanyolról magyarra irány a meglévő ellenőrzővel megy', () => {
  expect(checkMeaning('szoba', 'szoba, helyiség').ok).toBe(true);
  expect(checkMeaning('lanytestver', 'lánytestvér').ok).toBe(true);
});
