// Olvasmányok 2.0 (docs/OLVASMANYOK-2.md, 6. pont): az új formátumú („@format 2”) szövegek ellenőrzője
// (tools/reading-lib.mjs). A próbaszövegen (tests/fixtures/reading-2) minden szabályt egy-egy beültetett hiba bizonyít,
// hogy az ellenőrzés tényleg jelez; a régi formátumra semmi nem változik (a kivonatok: tests/reading-data.test.js).
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ALL_WORDS, COURSE, GRAMMAR, LEVEL_WORDS, N3_MIN, PHRASES, REVIEWS, TOPICS, checkText, derivable, extraJson, fitsLemma, parseExtra, parseNote, plainCard, rubyList, textJson } from '../tools/reading-lib.mjs';
import { indexEntry, readSources } from '../tools/build-reading.mjs';
import { ADJ_FORMS, VERB_FORMS, classify, conjBase, conjugate } from '../js/conj/engine.js';
import { kanaView, surf } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('tests/fixtures/reading-2/1-n5-minta.txt'), EXTRA = read('tests/fixtures/reading-2/extra/1-n5-minta.txt');

// Az ellenőrzés teljes hibalistája egy (hibásra írt) forrásból
function problems(src = SRC, extra = EXTRA) {
  const t = textJson(parseNote(src));
  const errors = [...checkText(t).errors];
  try { errors.push(...extraJson(t, parseExtra(extra)).errors); } catch (e) { errors.push(e.message); }
  return errors;
}
const swap = (text, from, to) => { expect(text.includes(from), `nincs a forrásban: ${from}`).toBe(true); return text.replace(from, to); };

describe('a próbaszöveg', () => {
  it('hibátlan; az új mezők a JSON-ban és az indexben', () => {
    expect(problems()).toEqual([]);
    const [{ t, text }] = readSources(path.join(ROOT, 'tests/fixtures/reading-2'));
    expect(t).toMatchObject({ format: 2, topic: 'food', origin: 'own', review: 'none', type: 'article', names: ['ミラ'] });
    expect(t.vocab.words['みず']).toEqual({ hu: 'víz' }); // lecke nélküli kártya: jelentés van, lecke nincs
    expect(t.vocab.words['がくせい']).toMatchObject({ l: 1 });
    expect(t.questions.c1.every(q => q.a.length === 3 && q.why.includes('「'))).toBe(true);
    expect(indexEntry(t, text)).toMatchObject({ topic: 'food', review: 'none', words: 86 });
  });

  it('a hat lektorált szöveg a régi formátumú: egyik új mező sincs bennük; a tizenkét új mind új formátumú', () => {
    const all = readSources(), six = all.filter(x => !('review' in x.t));
    expect(all.filter(x => !six.includes(x)).map(x => [x.t.format, x.t.review])).toEqual(Array(12).fill([2, 'none']));
    expect(six.map(x => x.t.id)).toEqual(['n5-ame-no-hi', 'n5-pan-no-mise', 'n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru', 'n4-yama-no-ue-no-mise']);
    for (const { t, text } of six) {
      for (const k of ['format', 'topic', 'origin', 'review', 'names']) expect(t, `${t.id} ${k}`).not.toHaveProperty(k);
      expect(t.vocab).not.toHaveProperty('linked');
      expect(Object.values(t.questions).flat().some(q => 'why' in q)).toBe(false);
      expect(Object.keys(indexEntry(t, text))).not.toContain('review');
    }
  });

  it('a témakörök és a lektoráltság készlete', () => {
    expect(Object.keys(TOPICS)).toEqual(['daily', 'work', 'travel', 'food', 'society']);
    expect(REVIEWS).toEqual(['none', 'native']);
  });
});

describe('beültetett hibák a szövegben', () => {
  it.each([
    ['ismeretlen témakör', '@topic food', '@topic etel', /témakör: etel/],
    ['hiányzó témakör', '@topic food\n', '', /témakör: undefined/],
    ['eredet nélkül', '@origin own\n', '', /eredet/],
    ['átvétel licenc nélkül', '@origin own', '@origin Aozora', /eredet/],
    ['ismeretlen lektoráltság', '@review none', '@review kész', /lektoráltság: kész/],
    ['rossz szótári alak: a „megy” helyett „jön”', '行[い]きました{いく}', '行[い]きました{くる}', /ragozott alak nem illik.*→くる/],
    ['rossz szótári alak: az „iszik” helyett „eszik”', 'のみます{のむ}', 'のみます{たべる}', /ragozott alak nem illik.*→たべる/],
    ['túl rövid szöveg', /\np6: [^]*$/, '\n', /hossz: 66 szó \(N5: 80–130\)/],
    ['fölösleges név', '@name ミラ', '@name トム = Tom (férfinév)\n@name ミラ', /fölösleges szómagyarázat vagy név.*トム/],
    ['fölösleges szómagyarázat', '@gloss 今', '@gloss 山 = hegy\n@gloss 今', /fölösleges szómagyarázat vagy név.*山/],
    ['üres név', '= Mira (női név)', '= ', /szómagyarázat: ミラ/],
    ['gondolatjel a fordításban', 'Mira diák.', 'Mira – diák.', /gondolatjel/],
    ['felkiáltójel a fordításban', 'Mira diák.', 'Mira diák!', /felkiáltójel/],
    ['lecke nélküli, több szót takaró kártya (そば: tészta, illetve mellett)', 'つめたい です', 'そば です', /a szint leckéiben nincs.*そば/],
    ['lecke nélküli N3-as szó', 'つめたい です', 'げんしょう です', /a szint leckéiben nincs.*げんしょう/],
    ['kártya nélküli szó szómagyarázat nélkül', 'つめたい です', 'おかね です', /a szint leckéiben nincs.*おかね/],
    ['N4-es leckeszó N5-ös szövegben', '@gloss あたためる = megmelegít\n', '', /a szint leckéiben nincs.*あたためる/],
    ['a 今 szómagyarázat nélkül (a kártyája nappali)', '@gloss 今 = most\n', '', /nem tanított jelentés.*いま/],
    ['szint fölötti kandzsi', 'つめたい です', '冷[つめ]たい です', /szint feletti kandzsi: 冷/],
    ['téves olvasat', '学校[がっこう]', '学校[がくせい]', /nem levezethető olvasat: 学校\[がくせい\]/]
  ])('%s', (_, from, to, want) => {
    const src = from instanceof RegExp ? SRC.replace(from, to) : swap(SRC, from, to);
    expect(src).not.toBe(SRC);
    expect(problems(src).join('\n')).toMatch(want);
  });

  it('ugyanaz a hiba a régi formátumban nem jelez: a megjelent szövegek szabálya nem változott', () => {
    const v1 = SRC.replace(/@(format|topic|origin|review) .*\n/g, '').replace('@name ', '@gloss ');
    expect(checkText(textJson(parseNote(v1.replace('のみます{のむ}', 'のみます{たべる}')))).errors.join('\n')).not.toMatch(/ragozott alak/);
    // a lecke nélküli szó viszont a régi formátumban továbbra is hiba
    expect(checkText(textJson(parseNote(v1))).errors.join('\n')).toMatch(/a szint leckéiben nincs.*みず/);
  });
});

describe('beültetett hibák a kiegészítő rétegben', () => {
  it.each([
    ['hiányzó szókártya-hozzárendelés', '@card みず = 水 | víz\n', '', /szókártya-hozzárendelés nélkül \(@card\): みず/],
    ['a kártya mást jelent', '@card みず = 水 | víz', '@card みず = 水 | tűz', /a szókártya mást jelent: みず.*„víz”.*„tűz”/],
    ['kétszer hozzárendelt szó', '@card みず = 水 | víz', '@card みず = 水 | víz\n@card みず = 水 | víz', /ismétlődő @card vagy @other: みず/],
    ['fölösleges hozzárendelés', '@card みず = 水 | víz', '@card みず = 水 | víz\n@card やま = 山 | hegy', /fölösleges @card.*やま/],
    ['eldöntetlen ütközés: a 今 kanáján a nappali kártyája áll', '@other いま = 今 | nappali\n', '', /kanáján kártya áll.*nappali.*いま/],
    ['a más szó kártyája tévesen sajátnak jelölve', '@other いま = 今 | nappali', '@card いま = 今 | most', /a szókártya mást jelent: いま.*nappali.*„most”/],
    ['a más szó jelentése nem az, ami a kártyán áll', '@other いま = 今 | nappali', '@other いま = 今 | konyha', /@other: a kártyán nem ez áll: いま/],
    ['fölösleges @other', '@other いま = 今 | nappali', '@other いま = 今 | nappali\n@other みず = 水 | víz', /ismétlődő|fölösleges @other: みず/],
    ['több jelentésű szó választás nélkül', '@sense * のむ 6\n', '', /több jelentésű szó jelentésválasztás nélkül: のむ/],
    ['a pontosítás az „itt:” szóval kezdődik (a szólap is kiírja)', '@sense * のむ 6\n', '@sense * のむ 6 | itt: vizet iszik\n', /a szólap írja az „Itt:” szót: \* のむ/],
    ['kérdés magyarázat nélkül', '= Ez áll a szövegben: 「八時[はちじ]です」.\n', '', /Hány óra van\? magyarázat nélkül/],
    ['a magyarázat nem idézi a szöveget', '= Ez áll a szövegben: 「八時[はちじ]です」.', '= Mert a szöveg ezt mondja.', /nem idézi a szöveget/],
    ['a magyarázat olyat idéz, ami nincs a bekezdésben', '「八時[はちじ]です」', '「九時[くじ]です」', /idézete nincs a megadott bekezdésben: 「九時です」/],
    ['a kérdés rossz bekezdésre mutat', '? c1/p5 |', '? c1/p4 |', /idézete nincs a megadott bekezdésben/],
    ['gondolatjel a magyarázatban', '= Ez áll a szövegben:', '= Nyolc óra – ez áll a szövegben:', /gondolatjel/],
    ['túl kevés kérdés', /\n\? c1\/p5[^]*$/, '\n', /2 kérdése van \(3–6\)/]
  ])('%s', (_, from, to, want) => {
    const extra = from instanceof RegExp ? EXTRA.replace(from, to) : swap(EXTRA, from, to);
    expect(extra).not.toBe(EXTRA);
    expect(problems(SRC, extra).join('\n')).toMatch(want);
  });

  it('a régi formátumban az új sorok hibát adnak, nem maradnak észrevétlenül', () => {
    const old = textJson(parseNote(read('reading-src/2-n5-pan.txt'))), extra = read('reading-src/extra/2-n5-pan.txt');
    expect(extraJson(old, parseExtra(extra)).errors).toEqual([]);
    expect(extraJson(old, parseExtra(extra + '\n@card パン = パン | kenyér\n')).errors.join()).toMatch(/csak az új formátumban/);
    expect(extraJson(old, parseExtra(extra + '= magyarázat\n')).errors.join()).toMatch(/csak az új formátumban/);
  });
});

describe('a lecke nélküli szó kártyája', () => {
  it('N5 és N4 igen, N3 nem, leckés szó és több szót takaró kártya nem', () => {
    expect(plainCard('みず')).toMatchObject({ hu: 'víz', jlpt: 'N5' });
    expect(plainCard('おべんとう')).toMatchObject({ jlpt: 'N4' });
    for (const k of ['げんしょう', 'がくせい', 'そば', 'おかね', 'いま']) expect(plainCard(k), k).toBe(null);
  });
});

describe('a ragozott alak és a szótári alak egyezése', () => {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(read('word_notes.js') + '\nthis.W = WORD_NOTES;', ctx);
  const words = Object.entries(ctx.W).map(([entry, n]) => ({ kana: conjBase(entry)?.base, pos: n.pos }))
    .filter(w => w.kana).map(w => ({ ...w, cls: classify(w.kana, w.pos) })).filter(w => w.cls);

  it('a ragozómotor minden alakját elfogadja a saját szótári alakjával', () => {
    const missed = [];
    let n = 0;
    for (const w of words) for (const form of Object.keys({ ...VERB_FORMS, ...ADJ_FORMS })) {
      if (form === 'type') continue;
      const s = conjugate(w.kana, w.cls, form);
      if (!s || /[^ぁ-ゖァ-ヺー]/.test(s)) continue;
      n++;
      if (!fitsLemma(s, w.kana)) missed.push(`${s}→${w.kana} (${form})`);
    }
    expect(n).toBeGreaterThan(3000);
    // A する lehetőség-alakja (できる) saját kártya, saját szótári alakkal.
    expect(missed.filter(x => x !== 'できる→する (pot)')).toEqual([]);
    for (const s of ['かわいくない', 'かわいかった', 'かわいくて']) expect(fitsLemma(s, 'かわいい'), s).toBe(true);
  });

  it('a meglévő szövegek minden alakpárját elfogadja, és az idegen szótári alakot kiszűri', () => {
    const pairs = new Map();
    for (const d of ['reading-src', 'tests/fixtures/reading-v178']) for (const f of readdirSync(path.join(ROOT, d)).filter(x => x.endsWith('.txt'))) {
      const t = textJson(parseNote(read(`${d}/${f}`)));
      // az N3 nyelvtani elemeinek (@phrase) saját alaklistája van (PHRASES), a szótári alakjuk nem ragozási tő
      for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) if (Array.isArray(u) && u[1] !== '#' && !t.phrases?.includes(u[1])) pairs.set(kanaView(surf(u)), u[1]);
    }
    expect(pairs.size).toBeGreaterThan(200);
    expect([...pairs].filter(([k, l]) => !fitsLemma(k, l))).toEqual([]);
    const lemmas = [...new Set(pairs.values())];
    let wrong = 0;
    const passed = [];
    for (const [k, l] of pairs) for (const o of lemmas) if (o !== l) { wrong++; if (fitsLemma(k, o)) passed.push(`${k}→${o}`); }
    // ami átmegy, az azonos alakú ige (いって: 行く, 言う, 要る); ezeket a kézi átnézés és a @card dönti el
    expect(wrong).toBeGreaterThan(5000);
    expect(passed.length / wrong).toBeLessThan(0.002);
  });
});

/* N3 (harmadik adag): a szabályok önmagukban. A valódi N3-as szövegekbe ültetett hibák: tests/reading-n3-new.test.js. */
describe('N3-as szabályok', () => {
  const asN3 = src => swap(swap(src, '@jlpt N5', '@jlpt N3'), '@id n5-', '@id n3-');

  it('N3-as szöveg csak az új formátumban, a szintjével kezdődő azonosítóval, elég hosszan és elég N3-as szóval', () => {
    const errs = problems(asN3(SRC));
    expect(errs.some(e => /hossz: \d+ szó \(N3: 200–350\)/.test(e))).toBe(true);
    expect(errs.some(e => new RegExp(`kevés az N3-as szó: \\d+ \\(legalább ${N3_MIN.words}\\)`).test(e))).toBe(true);
    expect(errs.some(e => /az N3 nyelvtanra .* legalább 2 megjegyzés/.test(e))).toBe(true);
    expect(LEVEL_WORDS).toEqual({ N5: [80, 130], N4: [130, 220], N3: [200, 350] });
    expect(problems(swap(SRC, '@id n5-', '@id n3-')).join('\n')).toMatch(/az azonosító eleje nem a szint/);
    expect(problems(swap(asN3(SRC), '@format 2\n', '')).join('\n')).toMatch(/N3-as szöveg csak az új formátumban/);
  });

  it('az N5-ös és N4-es szövegben nincs nyelvtani elem (@phrase), és nem hivatkozhat az N3 nyelvtanra', () => {
    expect(problems(swap(SRC, '@gloss 今', '@phrase まま = úgy, ahogy van\n@gloss 今')).join('\n')).toMatch(/nyelvtani elem \(@phrase\) csak N3-as szövegben: まま/);
    const note = '\n== c1/p1 | próba\ntext: Próba.\nref: szerkezet n3-valtozas 0 | ～につれて\n';
    expect(problems(SRC, EXTRA + note).join('\n')).toMatch(/az N3 nyelvtanra csak N3-as szöveg hivatkozhat: n3-valtozas/);
  });

  it('a nyelvtani elemek listája zárt: mindegyik mögött valódi nyelvtani pont áll, és egyiknek sincs szókártyája', () => {
    const cards = new Set(ALL_WORDS.flatMap(w => w.kana.split('/')));
    for (const [k, { src }] of Object.entries(PHRASES)) {
      expect(cards.has(k), k).toBe(false);
      for (const [unit, point] of src) expect((COURSE.get(unit) || GRAMMAR.get(unit))?.points[point], `${k}: ${unit} ${point}`).toBeTruthy();
    }
    expect(problems(swap(asN3(SRC), '@gloss 今', '@phrase みせ = üzlet\n@gloss 今')).join('\n')).toMatch(/ismeretlen nyelvtani elem \(PHRASES\): みせ/);
    expect(problems(swap(asN3(SRC), '@gloss 今', '@phrase みせ = üzlet\n@gloss 今')).join('\n')).toMatch(/szókártyája van, szóként kell számolni: みせ/);
  });

  it('az N2-es és N1-es kandzsik okurigana előtti olvasata: csak ha a szövegbeli folytatás is illik', () => {
    // Az adatban ezeknél a teljes szótári alak áll (減: へる, 短: みじかい, 預: あずける)
    for (const [k, r, next] of [['減', 'へ', 'る'], ['減', 'へ', 'ら'], ['短', 'みじか', 'く'], ['預', 'あず', 'か'], ['預', 'あず', 'け']]) expect(derivable(k, r, next), `${k}[${r}]${next}`).toBe(true);
    for (const [k, r, next] of [['減', 'へ', 'く'], ['減', 'へ', ''], ['短', 'みじ', 'か'], ['預', 'あ', 'ず']]) expect(derivable(k, r, next), `${k}[${r}]${next}`).toBe(false);
    // Az alsóbb szintű kandzsiknál semmi nem lazult: a folytatás nem számít
    expect(derivable('食', 'たべ', 'る')).toBe(false);
  });

  it('állandó furigana csak N3-ban: a szint fölötti kandzsi és minden tulajdonnév, egyszer', () => {
    const note = jlpt => parseNote(['@id n3-proba', '@format 2', '@type article', `@jlpt ${jlpt}`, '@title 見本[みほん]', '@titleHu Minta', '@lead Minta.',
      '@name 森 = Mori (családnév)', '# c1', 'p1: 森[もり] さん は 影響[えいきょう] を 見[み]る{みる} 。 影響[えいきょう] です 。', '= Mori a hatást nézi.'].join('\n'));
    expect(rubyList(note('N3'))).toEqual(['森[もり]', '影響[えいきょう]']);
    expect(textJson(note('N3')).ruby).toEqual(['森[もり]', '影響[えいきょう]']);
    expect(rubyList(note('N4'))).toEqual([]);
    expect(textJson(note('N4'))).not.toHaveProperty('ruby');
  });

  it('lecke nélküli N3-as kártya csak N3-as szövegben számít tanított szónak', () => {
    expect(plainCard('まんいん')).toBe(null);
    expect(plainCard('まんいん', 3)).toMatchObject({ jlpt: 'N3' });
    expect(plainCard('げんしょう', 3)).toBe(null); // két szót takaró kártya (減少, 現象): ott sem
  });
});
