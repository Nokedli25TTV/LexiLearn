// V13.161: az Alap igék adata és motorja (js/masu/data.js, js/masu/engine.js), a NihonCore „Alap igék (Masu forma)”
// moduljából. Az adat (8 ige három kategóriában, a toldalékok, a bemutató mondatai, a Gyorskör 10 kártyája), az alak
// (tő + toldalék + か, a részek külön), a szűrők és a lehetséges alakok (64), a feladat magyar mondata és jelzése, az
// Összerakó köre (ismétlés nélkül, ha elfogy, újrakeverve), az ellenőrzés mezőnként, a Gyorskör négy lehetősége és a
// pontjai (10, gyors válasznál 15).
import { describe, expect, it } from 'vitest';
import {
  MASU_CATEGORIES, MASU_DRILL_CARDS, MASU_DRILL_LIMIT_MS, MASU_EXPLANATION, MASU_POLARITIES, MASU_PROMPTS, MASU_SENTENCES, MASU_SUFFIXES,
  MASU_TENSES, MASU_VERB_ORDER, MASU_VERBS
} from '../../js/masu/data.js';
import {
  MASU_COMBO_TOTAL, masuCategoryOn, masuCheck, masuContext, masuDefaultFilters, masuDictForm, masuDrillOptions, masuDrillPoints, masuForm,
  masuExample, masuMatrixTasks, masuPool, masuPrompt, masuStateKey
} from '../../js/masu/engine.js';

const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const ALL_STATES = masuPool(masuDefaultFilters());

describe('Alap igék: adat', () => {
  it('8 ige három kategóriában, a NihonCore sorrendjében', () => {
    expect(MASU_CATEGORIES.map(c => [c.id, c.name, c.verbs])).toEqual([
      ['existence', 'Létezés', ['arimasu', 'imasu']],
      ['consumption', 'Fogyasztás', ['tabemasu', 'nomimasu', 'kaimasu']],
      ['movement', 'Mozgás', ['ikimasu', 'kimasu', 'kaerimasu']]
    ]);
    expect(MASU_VERB_ORDER).toEqual(['arimasu', 'imasu', 'tabemasu', 'nomimasu', 'kaimasu', 'ikimasu', 'kimasu', 'kaerimasu']);
    MASU_VERB_ORDER.forEach(v => {
      expect(MASU_CATEGORIES.find(c => c.id === MASU_VERBS[v].cat).verbs).toContain(v);
      expect(MASU_SENTENCES[v].before).toMatch(/[ぁ-んァ-ヶ一-龯]/);
      expect(MASU_PROMPTS[v].forms).toHaveLength(4);
      if (MASU_PROMPTS[v].ask) expect(MASU_PROMPTS[v].ask).toHaveLength(4);
    });
    expect(Object.keys(MASU_SUFFIXES)).toHaveLength(4);
    expect(MASU_SUFFIXES['Past_Negative']).toEqual({ roman: 'masen deshita', jp: 'ませんでした' });
    expect(MASU_DRILL_CARDS).toHaveLength(10);
    expect(MASU_DRILL_LIMIT_MS).toBe(5000);
    MASU_DRILL_CARDS.forEach(c => {
      expect(MASU_VERBS[c.verb]).toBeTruthy();
      expect(MASU_TENSES).toContain(c.tense);
      expect(MASU_POLARITIES).toContain(c.polarity);
      // a NihonCore felirata egyezik a kártya alakjával
      expect(c.tag).toBe(`${c.tense === 'Past' ? 'Múlt' : 'Most'} + ${c.question ? 'Kérdő' : c.polarity === 'Negative' ? 'Tagadó' : 'Állító'}`);
    });
  });

  it('a magyar szövegekben nincs emoji, gondolatjel és felkiáltójel', () => {
    const texts = [
      MASU_EXPLANATION.hu, ...MASU_CATEGORIES.flatMap(c => [c.name, c.hint]), ...Object.values(MASU_SENTENCES).flatMap(s => [...s.hu.s, ...s.hu.q]),
      ...Object.values(MASU_PROMPTS).flatMap(p => [...p.forms, ...(p.ask || []), ...p.subjects]), ...MASU_DRILL_CARDS.map(c => c.tag),
      ...Object.values(MASU_VERBS).map(v => v.meaning)
    ];
    texts.forEach(t => expect(t).not.toMatch(/—|→|!|\p{Extended_Pictographic}/u));
  });
});

describe('Alap igék: alak', () => {
  it('tő + toldalék + か, a részek külön', () => {
    expect(masuForm({ verb: 'tabemasu', tense: 'Past', polarity: 'Negative', question: true })).toEqual({
      roman: 'tabemasen deshita ka', jp: '食べませんでしたか',
      parts: { stem: { roman: 'tabe', jp: '食べ' }, suffix: { roman: 'masen deshita', jp: 'ませんでした' }, question: { roman: ' ka', jp: 'か' } }
    });
    expect(masuForm({ verb: 'kimasu', tense: 'Non-past', polarity: 'Negative', question: false })).toMatchObject({ roman: 'kimasen', jp: '来ません', parts: { question: null } });
    expect(masuForm({ verb: 'arimasu', tense: 'Past', polarity: 'Affirmative', question: false }).jp).toBe('ありました');
    expect(masuForm({ verb: 'nincs', tense: 'Past', polarity: 'Affirmative' })).toBeNull();
    expect(masuForm({ verb: 'imasu', tense: 'Future', polarity: 'Affirmative' })).toBeNull();
    expect(MASU_VERB_ORDER.map(masuDictForm)).toEqual(['あります', 'います', '食べます', '飲みます', '買います', '行きます', '来ます', '帰ります']);
  });

  it('mind a 64 alak különböző', () => {
    expect(MASU_COMBO_TOTAL).toBe(64);
    expect(ALL_STATES).toHaveLength(64);
    expect(new Set(ALL_STATES.map(s => masuForm(s).jp)).size).toBe(64);
    expect(new Set(ALL_STATES.map(masuStateKey)).size).toBe(64);
  });
});

describe('Alap igék: a bemutató példamondata', () => {
  it('a magyar fordítás is az alakot követi: mind a 64 alak', () => {
    MASU_VERB_ORDER.forEach(verb => {
      const hus = new Set();
      ALL_STATES.filter(s => s.verb === verb).forEach(st => {
        const ex = masuExample(st);
        hus.add(ex.hu);
        expect(ex.jp).toBe(ex.before + masuForm(st).jp + (st.question ? '？' : '。'));
        expect(ex.hu).toMatch(st.question ? /\?$/ : /\.$/); // kérdés kérdőjellel, kijelentés ponttal
        expect(/\b(nem|nincs)\b/i.test(ex.hu)).toBe(st.polarity === 'Negative'); // tagadásban nem vagy nincs, állításban egyik sem
        expect(ex.hu).not.toMatch(/\(|\)/); // nincs zárójeles alapjelentés
      });
      expect(hus.size).toBe(8); // nyolc alak, nyolc különböző magyar mondat
    });
  });

  it('jelen és múlt, állító és tagadó, kijelentő és kérdő', () => {
    const ex = (verb, tense, polarity, question) => { const e = masuExample({ verb, tense, polarity, question }); return [e.jp, e.hu]; };
    expect(ex('tabemasu', 'Non-past', 'Affirmative', false)).toEqual(['おいしい寿司を食べます。', 'Finom sushit eszem.']);
    expect(ex('tabemasu', 'Non-past', 'Negative', false)).toEqual(['おいしい寿司を食べません。', 'Nem eszem finom sushit.']);
    expect(ex('tabemasu', 'Past', 'Affirmative', false)).toEqual(['おいしい寿司を食べました。', 'Finom sushit ettem.']);
    expect(ex('tabemasu', 'Past', 'Negative', false)).toEqual(['おいしい寿司を食べませんでした。', 'Nem ettem finom sushit.']);
    expect(ex('tabemasu', 'Non-past', 'Affirmative', true)).toEqual(['おいしい寿司を食べますか？', 'Finom sushit eszel?']);
    expect(ex('tabemasu', 'Non-past', 'Negative', true)).toEqual(['おいしい寿司を食べませんか？', 'Nem eszel finom sushit?']);
    expect(ex('tabemasu', 'Past', 'Affirmative', true)).toEqual(['おいしい寿司を食べましたか？', 'Finom sushit ettél?']);
    expect(ex('tabemasu', 'Past', 'Negative', true)).toEqual(['おいしい寿司を食べませんでしたか？', 'Nem ettél finom sushit?']);
    expect(ex('arimasu', 'Non-past', 'Affirmative', false)).toEqual(['机の上に本があります。', 'Az asztalon van egy könyv.']);
    expect(ex('arimasu', 'Non-past', 'Negative', false)).toEqual(['机の上に本がありません。', 'Az asztalon nincs könyv.']);
    expect(ex('arimasu', 'Past', 'Affirmative', true)).toEqual(['机の上に本がありましたか？', 'Volt egy könyv az asztalon?']);
    expect(ex('imasu', 'Past', 'Negative', true)).toEqual(['公園に犬がいませんでしたか？', 'Nem volt kutya a parkban?']);
    expect(ex('nomimasu', 'Past', 'Negative', false)).toEqual(['毎朝、抹茶を飲みませんでした。', 'Reggelente nem ittam matchát.']);
    expect(ex('kaimasu', 'Non-past', 'Negative', true)).toEqual(['東京でお土産を買いませんか？', 'Tokióban nem veszel szuvenírt?']);
    expect(ex('kimasu', 'Non-past', 'Affirmative', true)).toEqual(['友達のボティさんが来ますか？', 'Eljön a barátom, Boti?']);
    expect(ex('kaerimasu', 'Past', 'Negative', false)).toEqual(['夜、ホテルへ帰りませんでした。', 'Este nem mentem vissza a hotelbe.']);
  });

  it('a 行きます mondatában múltban 昨日 (tegnap) áll a 明日 (holnap) helyett', () => {
    const ex = (tense, polarity, question) => { const e = masuExample({ verb: 'ikimasu', tense, polarity, question }); return [e.jp, e.hu]; };
    expect(ex('Non-past', 'Affirmative', false)).toEqual(['明日、日本へ行きます。', 'Holnap Japánba megyek.']);
    expect(ex('Non-past', 'Negative', true)).toEqual(['明日、日本へ行きませんか？', 'Holnap nem mész Japánba?']);
    expect(ex('Past', 'Affirmative', false)).toEqual(['昨日、日本へ行きました。', 'Tegnap Japánba mentem.']);
    expect(ex('Past', 'Negative', true)).toEqual(['昨日、日本へ行きませんでしたか？', 'Tegnap nem mentél Japánba?']);
    // a többi igénél nincs múlt idejű változat
    MASU_VERB_ORDER.filter(v => v !== 'ikimasu').forEach(v => expect(MASU_SENTENCES[v].beforePast).toBeUndefined());
    expect(masuExample({ verb: 'nincs', tense: 'Past', polarity: 'Negative', question: false })).toBeNull();
  });
});

describe('Alap igék: szűrők', () => {
  it('a NihonCore sorrendje, és a szűrők szerint szűkül', () => {
    expect(ALL_STATES.slice(0, 3)).toEqual([
      { verb: 'arimasu', tense: 'Non-past', polarity: 'Affirmative', question: false },
      { verb: 'arimasu', tense: 'Non-past', polarity: 'Affirmative', question: true },
      { verb: 'arimasu', tense: 'Non-past', polarity: 'Negative', question: false }
    ]);
    const f = masuDefaultFilters();
    f.tense['Non-past'] = false;
    f.question.false = false;
    expect(masuPool(f)).toHaveLength(16);
    f.verbs = { tabemasu: true };
    expect(masuPool(f).map(s => masuForm(s).jp)).toEqual(['食べましたか', '食べませんでしたか']);
    expect(masuPool({ ...f, polarity: {} })).toEqual([]);
  });

  it('a kategória be van kapcsolva, ha legalább egy igéje be', () => {
    expect(masuCategoryOn('existence', { imasu: true })).toBe(true);
    expect(masuCategoryOn('movement', { imasu: true })).toBe(false);
    expect(masuCategoryOn('nincs', { imasu: true })).toBe(false);
  });
});

describe('Alap igék: feladat', () => {
  it('a magyar mondat: kijelentés egyes szám első, kérdés második személyben', () => {
    const s = (verb, tense, polarity, question) => ({ verb, tense, polarity, question });
    expect(masuPrompt(s('tabemasu', 'Non-past', 'Affirmative', false), 0)).toBe('Eszem sushit.');
    expect(masuPrompt(s('tabemasu', 'Past', 'Negative', true), 1)).toBe('Nem ettél rizst?');
    expect(masuPrompt(s('ikimasu', 'Non-past', 'Affirmative', true), 3)).toBe('Mész Tokióba?');
    expect(masuPrompt(s('kaerimasu', 'Past', 'Negative', false), 0)).toBe('Nem mentem vissza a hotelbe.');
    expect(masuPrompt(s('kimasu', 'Past', 'Affirmative', true), 0)).toBe('A barátom jött?');
    expect(masuPrompt(s('arimasu', 'Non-past', 'Negative', false), 0)).toBe('Nincs ott egy könyv.');
    expect(masuPrompt(s('imasu', 'Past', 'Affirmative', true), 9)).toBe('Volt ott egy gyerek?'); // az index körbeér (7 alany: 9 → 2)
    ALL_STATES.forEach(st => {
      const p = masuPrompt(st, 2);
      expect(p).toMatch(st.question ? /^[A-ZÁÉÍÓÖŐÚÜŰ].*\?$/ : /^[A-ZÁÉÍÓÖŐÚÜŰ].*\.$/);
      expect(p).not.toMatch(/undefined|—|!/);
    });
  });

  it('a jelzés: élettelen vagy élő, fogyasztás, mozgás, az idő, a polaritás és a forma', () => {
    expect(masuContext({ verb: 'arimasu', tense: 'Past', polarity: 'Negative', question: false })).toBe('élettelen · múlt · tagadó · kijelentő');
    expect(masuContext({ verb: 'imasu', tense: 'Non-past', polarity: 'Affirmative', question: true })).toBe('élő · jelen · állító · kérdő');
    expect(masuContext({ verb: 'nomimasu', tense: 'Past', polarity: 'Affirmative', question: false })).toBe('fogyasztás · múlt · állító · kijelentő');
    expect(masuContext({ verb: 'kimasu', tense: 'Non-past', polarity: 'Negative', question: true })).toBe('mozgás · jelen · tagadó · kérdő');
  });

  it('az Összerakó köre: ismétlés nélkül, ha elfogy, újrakeverve', () => {
    const tasks = masuMatrixTasks(ALL_STATES, 16, seeded(3));
    expect(tasks).toHaveLength(16);
    expect(new Set(tasks.map(t => masuStateKey(t.expected))).size).toBe(16);
    tasks.forEach(t => {
      expect(t.prompt).toBe(masuPrompt(t.expected, t.subjectIdx));
      expect(t.context).toBe(masuContext(t.expected));
      expect(t.subjectIdx).toBeLessThan(MASU_PROMPTS[t.expected.verb].subjects.length);
    });
    const small = masuPool({ ...masuDefaultFilters(), verbs: { imasu: true }, tense: { Past: true }, polarity: { Negative: true } });
    expect(small).toHaveLength(2);
    const five = masuMatrixTasks(small, 5, seeded(9));
    expect(five).toHaveLength(5);
    // az első kettő a két alak, a második kettő újra a kettő
    expect(new Set(five.slice(0, 2).map(t => masuStateKey(t.expected))).size).toBe(2);
    expect(new Set(five.slice(2, 4).map(t => masuStateKey(t.expected))).size).toBe(2);
    expect(masuMatrixTasks([], 5)).toEqual([]);
    expect(masuMatrixTasks(small, 0)).toEqual([]);
  });

  it('az ellenőrzés mezőnként', () => {
    const exp = { verb: 'kaimasu', tense: 'Past', polarity: 'Affirmative', question: true };
    expect(masuCheck(exp, { ...exp })).toEqual({ fields: { verb: true, tense: true, polarity: true, question: true }, ok: true });
    expect(masuCheck(exp, { verb: 'tabemasu', tense: 'Past', polarity: 'Negative', question: false })).toEqual({ fields: { verb: false, tense: true, polarity: false, question: false }, ok: false });
    expect(masuCheck({ ...exp, question: false }, { ...exp, question: undefined }).ok).toBe(true);
  });
});

describe('Alap igék: Gyorskör', () => {
  it('a helyes alak és három zavaró: másik idő, másik polaritás, a kérdő ki vagy be', () => {
    const card = MASU_DRILL_CARDS[1]; // tabemasu, most, kérdő
    const opts = masuDrillOptions(card, seeded(5));
    expect(opts).toHaveLength(4);
    expect(opts.filter(o => o.correct).map(o => o.jp)).toEqual(['食べますか']);
    expect(opts.map(o => o.jp).sort()).toEqual(['食べましたか', '食べますか', '食べませんか', '食べます'].sort());
    MASU_DRILL_CARDS.forEach(c => {
      const o = masuDrillOptions(c);
      expect(new Set(o.map(x => x.jp)).size).toBe(4);
      expect(o.filter(x => x.correct)).toHaveLength(1);
    });
  });

  it('a pont: helyes 10, 1,5 másodpercen belül 15, hibás 0', () => {
    expect(masuDrillPoints(true, 1499)).toBe(15);
    expect(masuDrillPoints(true, 1500)).toBe(10);
    expect(masuDrillPoints(false, 200)).toBe(0);
  });
});
