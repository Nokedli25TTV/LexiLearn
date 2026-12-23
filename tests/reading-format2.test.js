// Olvasmányok 2.0 (docs/OLVASMANYOK-2.md, 6. pont): az új formátumú („@format 2”) szövegek ellenőrzője
// (tools/reading-lib.mjs). A próbaszövegen (tests/fixtures/reading-2) minden szabályt egy-egy beültetett hiba bizonyít,
// hogy az ellenőrzés tényleg jelez; a régi formátumra semmi nem változik (a kivonatok: tests/reading-data.test.js).
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { REVIEWS, TOPICS, checkText, extraJson, fitsLemma, parseExtra, parseNote, plainCard, textJson } from '../tools/reading-lib.mjs';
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

  it('a megjelent hat szöveg a régi formátumú: egyik új mező sincs bennük', () => {
    for (const { t, text } of readSources()) {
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
    // A motor a かわいい szót az いい mintájára ragozza (かわよくない), pedig a helyes alak かわいくない: ez a ragozómotor
    // ismert, külön javítandó hibája, itt nem mérce. A する lehetőség-alakja (できる) saját kártya, saját szótári alakkal.
    expect(missed.filter(x => !x.includes('→かわいい (') && x !== 'できる→する (pot)')).toEqual([]);
    for (const s of ['かわいくない', 'かわいかった', 'かわいくて']) expect(fitsLemma(s, 'かわいい'), s).toBe(true);
  });

  it('a meglévő szövegek minden alakpárját elfogadja, és az idegen szótári alakot kiszűri', () => {
    const pairs = new Map();
    for (const d of ['reading-src', 'tests/fixtures/reading-v178']) for (const f of readdirSync(path.join(ROOT, d)).filter(x => x.endsWith('.txt'))) {
      for (const c of parseNote(read(`${d}/${f}`)).chapters) for (const p of c.paras) for (const u of p.w) if (Array.isArray(u) && u[1] !== '#') pairs.set(kanaView(surf(u)), u[1]);
    }
    expect(pairs.size).toBeGreaterThan(80);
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
