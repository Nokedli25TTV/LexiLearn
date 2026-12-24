// A spanyol szókártyák tartalmi kapuja (docs/SPANYOL-SPECIFIKACIO.md, 15. pont): a forrás hibátlan, a kész fájl friss, az ellenőrző
// tényleg megfogja a hibákat, és minden szó végigmegy a válaszellenőrzésen.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { INDEX_FILE, REVIEW_FILE, VERBS_FILE, WORDS_FILE, buildData, buildVerbs, checkWords, indexSource, readSource, verbsText, withTable, wordsText } from '../tools/build-es.mjs';
import { spanishIpa } from '../tools/es-ipa.mjs';
import { checkMeaning, checkSpanish, knownMeanings, spanishLexicon } from '../js/core/answer.js';

const source = readSource();
const { words, others } = JSON.parse(readFileSync(WORDS_FILE, 'utf8'));
const lexicon = spanishLexicon(words, others);

describe('a forrás és a kész fájl', () => {
  it('az ellenőrző nem talál hibát, és a kész fájlok frissek (különben: node tools/build-es.mjs)', () => {
    expect(checkWords(source)).toEqual([]);
    const data = buildData(source), verbs = buildVerbs(source);
    expect(readFileSync(WORDS_FILE, 'utf8')).toBe(wordsText(data));
    expect(readFileSync(VERBS_FILE, 'utf8')).toBe(verbsText(verbs));
    expect(readFileSync(INDEX_FILE, 'utf8')).toBe(indexSource(data, verbs));
    const review = readFileSync(REVIEW_FILE, 'utf8');
    expect(review).toBe(withTable(review, data));
  });

  it('az appba csak a szókártyával bíró igék kerülnek, a kártya jelentésével; a többes szám az -ar igéknél a 13. leckétől', () => {
    const { verbs } = JSON.parse(readFileSync(VERBS_FILE, 'utf8'));
    expect(verbs.map(v => `${v.inf} ${v.lesson}${v.pluralFrom ? ` (${v.pluralFrom})` : ''}`)).toEqual(['llamarse 1 (13)', 'ser 1', 'tener 7', 'hablar 9 (13)', 'trabajar 9 (13)', 'estudiar 9 (13)', 'llevar 10 (13)']);
    verbs.forEach(v => expect(words.find(w => w.id === v.id), v.inf).toMatchObject({ en: v.inf, hu: v.hu, pos: 'v' }));
  });

  it('144 szó, 12 lecke, leckénként 12; minden szó lektorálatlan, teljes adattal', () => {
    expect(words).toHaveLength(144);
    for (let lesson = 1; lesson <= 12; lesson++) expect(words.filter(w => w.lesson === lesson), `${lesson}. lecke`).toHaveLength(12);
    words.forEach(w => {
      expect(w, w.id).toMatchObject({ review: 'unreviewed', diff: 'A1', id: expect.stringMatching(/^es_/), base: expect.any(String), hu: expect.any(String), ipa: expect.stringMatching(/^\/.+\/$/), ex: { es: expect.any(String), hu: expect.any(String) } });
      if (w.pos === 'n') expect(['m', 'f'], w.id).toContain(w.g);
    });
  });
});

describe('az ellenőrző megfogja a hibát', () => {
  const broken = change => {
    const copy = structuredClone(source);
    const word = id => copy.weeks.flatMap(w => w.words).find(w => w.id === id);
    change(word, copy);
    return checkWords(copy).join('\n');
  };
  it.each([
    ['a névelő és a nem nem illik össze', w => { w('es_mesa').g = 'm'; }, /es_mesa: a névelő/],
    ['rossz többes szám', w => { w('es_nariz').pl = 'las narizes'; }, /es_nariz: a többes szám/],
    ['hiányzó nőnemű alak', w => { delete w('es_alto').fem; }, /es_alto: a nőnemű alak: alta/],
    ['rossz igealak', w => { w('es_hablar').forms[1] = 'hables'; }, /es_hablar: a ragozómotor alakjai: hablo, hablas,/],
    ['hiányzó ragozási adat', (w, c) => { c.verbs = c.verbs.filter(v => v.inf !== 'llevar'); }, /es_llevar: az ige ragozási adata hiányzik/],
    ['rossz rendhagyó jelölés', w => { delete w('es_tener').irregular; }, /es_tener: a rendhagyó jelölés/],
    ['két szó ugyanazzal a jelentéssel', w => { w('es_silla').hu = 'asztal'; }, /es_silla: ugyanaz a jelentés/],
    ['a példamondatban későbbi szó', w => { w('es_hola').ex[0] = 'Hola, tengo una hermana.'; }, /es_hola: a példamondatban még nem tanult szó: „hermana” \(7\. lecke\)/],
    ['a példamondatban ismeretlen szó', w => { w('es_hola').ex[0] = 'Hola, soy el gato.'; }, /es_hola: a példamondatban még nem tanult szó: „gato”/],
    ['az -ar ige többes száma a 13. lecke előtt', w => { w('es_hablar').ex[0] = 'Hablan español.'; }, /„hablan” \(13\. lecke\)/],
    ['a példamondatból kimarad a szó', w => { w('es_libro').ex[0] = 'Es una mesa.'; }, /es_libro: a példamondatban nem szerepel a szó/],
    ['felbontott ékezet (NFD)', w => { w('es_adios').en = 'adio\u0301s'; }, /es_adios: nem NFC/],
    ['gondolatjel a szövegben', w => { w('es_ano').note = 'Év – életkor.'; }, /es_ano: gondolatjel/],
    ['ismeretlen terület', w => { w('es_ordenador').alt[0].where = 'Peru'; }, /es_ordenador: ismeretlen terület/],
    ['hiányzó használati megjegyzés', w => { delete w('es_bien').note; }, /es_bien: a kifejezéshez/],
    ['11 szavas lecke', (w, c) => { c.weeks[0].words.shift(); }, /1\. lecke: 11 szó 12 helyett/],
    ['tanult alak a hasonló szavak közt', (w, c) => { c.small.similar.libro = 'könyv'; }, /„libro” tanult alak/]
  ])('%s', (name, change, message) => { expect(broken(change)).toMatch(message); });
});

describe('minden szó a válaszellenőrzésen', () => {
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  it('a kártyán álló alak pontos; más tanult szó csak akkor jó, ha a kártya elfogadott változata', () => {
    const swaps = [];
    words.forEach(w => {
      expect(checkSpanish(w.en, w, lexicon), w.en).toMatchObject({ ok: true, exact: true });
      words.forEach(v => { if (v !== w && checkSpanish(v.en, w, lexicon).ok) swaps.push([w.en, v.en].join(' = ')); });
    });
    expect(swaps).toEqual(['adiós = hasta luego', 'mucho gusto = encantado', 'encantado = mucho gusto', 'hasta luego = adiós']);
  });

  it('ékezet nélkül minden szó elfogadott, kivéve ahol másik szó lesz belőle (si, ano)', () => {
    const refused = words.filter(w => !checkSpanish(plain(w.en), w, lexicon).ok).map(w => w.en);
    expect(refused).toEqual(['sí', 'el año']);
  });

  it('a nőnemű pár jó, kivéve ahol magyarul mást jelent', () => {
    const refused = words.filter(w => w.fem && !checkSpanish(w.fem, w, lexicon).ok).map(w => w.en);
    expect(refused).toEqual(['el señor', 'el sobrino', 'el novio', 'el niño']);
    expect(refused).toEqual(words.filter(w => w.femHu).map(w => w.en));
  });

  it('a hasonló és a funkciószavak egyike sem megy át elírásként', () => {
    Object.keys(others).forEach(o => words.forEach(w => expect(checkSpanish(o, w, lexicon).ok, `${w.en} ← ${o}`).toBe(false)));
  });

  it('magyar válasznál más szó jelentése nem megy át elírásként', () => {
    const known = knownMeanings(words);
    words.forEach(w => words.forEach(v => {
      if (v === w) return;
      w.hu.split(/,\s*(?![^(]*\))/).forEach(part => {
        const r = checkMeaning(part, v.hu, 'hu', known);
        if (r.ok) expect(r.exact, `${v.en} ← ${part}`).toBe(true); // betűre azonos csak a zárójeles megkülönböztetésnél: van, barát, jó napot
      });
    }));
  });
});

describe('a kiejtés szabályai (spanyolországi minta)', () => {
  it.each([['habitación', '/a.bi.taˈθjon/'], ['ciudad', '/θjuˈdad/'], ['llamarse', '/ʝaˈmaɾ.se/'], ['guitarra', '/ɡiˈta.ra/'], ['policía', '/po.liˈθi.a/'], ['año', '/ˈa.ɲo/'],
    ['mujer', '/muˈxeɾ/'], ['ocho', '/ˈo.tʃo/'], ['inglés', '/inˈɡles/'], ['león', '/leˈon/'], ['cuaderno', '/kwaˈdeɾ.no/'], ['¿cómo se dice…?', '/ˈko.mo se ˈdi.θe/'], ['seis', '/seis/']])('%s → %s', (word, ipa) => {
    expect(spanishIpa(word)).toBe(ipa);
  });
});
