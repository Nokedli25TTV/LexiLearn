// V13.158: a Hallás & Kiejtés motorja (js/listening/engine.js) a NihonCore hanganyagain (js/listening/data.js) és
// a Mondatok mód mondatain (mondat/listening.json). Az adat (134 hanganyag nyolc kategóriában, a minimális párok,
// a tempók, a hibák szövege a LexiLearn tipográfiájával, 1065 mondat, a kivonat), a tempó (Mondatoknál mindig
// természetes, lassan 0,6× / 0,75×, adaptív lassítás), a kör (ismétlés nélkül, súlyozva), a négy lehetőség (a pár
// másik tagja mindig köztük), a választás felismerése, a romaji → kana, a kiejtés szerinti írás, a mora-bontás és
// a diktálás kiértékelése.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AUDIO_CATEGORIES, AUDIO_ERRORS, AUDIO_LESSONS, PRO_COUNT, PRO_HASH, PRO_LEVELS, PRO_URL, AUDIO_TIERS } from '../../js/listening/data.js';
import {
  choiceOptions, classifyDictation, classifyMoraOps, diagnoseChoice, errorText, lessonById, lessonWeight, moraDiff, nextPenalty,
  normalizeKana, pickQueue, playSpeed, pointsFor, repairSpoken, romajiToKana, toMorae
} from '../../js/listening/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = readFileSync(path.join(ROOT, PRO_URL), 'utf8');
const PRO = JSON.parse(RAW);
// determinisztikus „véletlen” a sorrendhez
const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

describe('Hallás & Kiejtés: az adat', () => {
  it('134 hanganyag nyolc kategóriában, egyedi szöveggel; a minimális párok kölcsönösek', () => {
    expect(AUDIO_LESSONS).toHaveLength(134);
    const count = id => AUDIO_LESSONS.filter(l => l.category === id).length;
    expect(AUDIO_CATEGORIES.map(c => [c.name, count(c.id)])).toEqual([
      ['Dátum', 17], ['Időpont', 18], ['Ige', 23], ['Melléknév', 20], ['Minimális pár', 26], ['Szám', 13], ['Hét napja', 7], ['Kifejezés', 10]
    ]);
    expect(new Set(AUDIO_LESSONS.map(l => l.id)).size).toBe(134);
    expect(new Set(AUDIO_LESSONS.map(l => l.text)).size).toBe(134);
    const pairs = AUDIO_LESSONS.filter(l => l.pairWith);
    expect(pairs).toHaveLength(26);
    pairs.forEach(l => expect(lessonById(l.pairWith).pairWith).toBe(l.id));
    AUDIO_LESSONS.forEach(l => {
      expect(l.text).toMatch(/^[ぁ-ゖァ-ヶー]+$/);
      expect(l.romaji).toMatch(/^[a-z ]+$/);
      expect(l.hu.length).toBeGreaterThan(0);
      l.traps.forEach(t => expect(['long_vowel', 'sokuon', 'mora']).toContain(t));
    });
    // a LexiLearn tipográfiája: gondolatjel és egyenes idézőjel nélkül
    expect(AUDIO_LESSONS.filter(l => /—|"/.test(l.hu))).toEqual([]);
    expect(lessonById('au_p_nitte').hu).toBe('(ní-tte, halláscsapda)');
  });

  it('a tempók és a hibák szövege (HTML és gondolatjel nélkül, **…** kiemeléssel)', () => {
    expect(AUDIO_TIERS.map(t => [t.name, t.sub, t.speed])).toEqual([
      ['Kezdő', 'lassú audio (0,75×)', 0.75], ['Haladó', 'közel természetes (0,9×)', 0.9], ['Profi', 'természetes tempó (1,0×)', 1]
    ]);
    expect(Object.keys(AUDIO_ERRORS)).toEqual(['long_vowel', 'sokuon', 'mora', 'wrong_choice']);
    Object.values(AUDIO_ERRORS).forEach(e => expect(e.title + e.message).not.toMatch(/[<>—]/));
    expect(AUDIO_ERRORS.long_vowel.message).toBe('Nem hallottad meg a **hosszú magánhangzót**. A japánban a hanghossz jelentéskülönbséget okoz: {correct} ≠ {chosen}.');
    expect(AUDIO_ERRORS.mora.message).toBe('Egy mora elcsúszott. A japán ritmus mora-alapú; minden mora azonos hosszú: {correct}.');
    expect(errorText('sokuon', { correct: 'きって', chosen: 'きて' })).toEqual({
      title: 'Kis っ (促音)', message: 'Lemaradt a kis っ (sokuon). Figyelj a rövid szünetre a hang előtt: きって ≠ きて.'
    });
    expect(errorText('wrong_choice', { correct: 'とおか', romaji: 'tooka', meaning: 'tizedike (10.)' }).message).toBe('Nem ezt hallottad. A helyes: とおか (tooka): tizedike (10.).');
    expect(errorText('ismeretlen').title).toBe('Hibás felismerés');
    // a mondat saját írásjele után nincs még egy pont
    expect(errorText('wrong_choice', { correct: 'x', romaji: 'y', meaning: 'Ha esik, otthon maradok.' }).message).toBe('Nem ezt hallottad. A helyes: x (y): Ha esik, otthon maradok.');
    expect(errorText('wrong_choice', { correct: 'x', romaji: 'y', meaning: 'Mi az az „onigiri”?' }).message).toBe('Nem ezt hallottad. A helyes: x (y): Mi az az „onigiri”?');
  });

  it('a Mondatok mód: 1065 kanás példamondat a nyelvtani mintákból, a kivonat a fájlé', () => {
    expect(PRO).toHaveLength(PRO_COUNT);
    expect(PRO_COUNT).toBe(1065);
    expect(PRO_LEVELS).toEqual({ N4: 530, N3: 208, N5: 327 });
    expect(createHash('sha1').update(RAW).digest('hex').slice(0, 10)).toBe(PRO_HASH);
    expect(new Set(PRO.map(s => s.id)).size).toBe(PRO.length);
    PRO.forEach(s => {
      expect(s.text).toMatch(/^[ぁ-ゖァ-ヶー、。？！「」]+$/);
      expect(s.romaji.length).toBeGreaterThan(0);
      expect(['N5', 'N4', 'N3']).toContain(s.jlpt);
      expect(s.hu).not.toMatch(/"/);
    });
    expect(PRO.find(s => s.id === 'tara_0')).toEqual({ id: 'tara_0', text: 'あめがふったら、うちにいます。', romaji: 'ame ga futtara, uchi ni imasu.', hu: 'Ha esik, otthon maradok.', jlpt: 'N4', label: '〜たら' });
    // minden mondat a saját romajijával hibátlan diktálás (a partikulák kiejtés szerint, írásjelek nélkül)
    expect(PRO.filter(s => !classifyDictation(s.romaji, s.text).match).map(s => s.id)).toEqual([]);
    // és minden hanganyag is
    expect(AUDIO_LESSONS.filter(l => !classifyDictation(l.romaji, l.text).match).map(l => l.id)).toEqual([]);
  });
});

describe('Hallás & Kiejtés: tempó és kör', () => {
  it('a lejátszás tempója: a választott tempó, lassan 0,6×; Mondatoknál 1,0× és 0,75×; adaptív lassítás', () => {
    expect(playSpeed({ tier: 'beginner' })).toBe(0.75);
    expect(playSpeed({ tier: 'intermediate' })).toBe(0.9);
    expect(playSpeed({ tier: 'advanced' })).toBe(1);
    expect(playSpeed({ tier: 'advanced', slow: true })).toBe(0.6);
    expect(playSpeed({ pro: true, tier: 'beginner' })).toBe(1);
    expect(playSpeed({ pro: true, slow: true })).toBe(0.75);
    expect(playSpeed({ tier: 'intermediate', penalty: 0.2 })).toBeCloseTo(0.7);
    expect(playSpeed({ tier: 'beginner', penalty: 0.3 })).toBe(0.55);
    expect(playSpeed({ slow: true, penalty: 0.3 })).toBe(0.6);
    expect(nextPenalty(0, false)).toBeCloseTo(0.1);
    expect(nextPenalty(0.3, false)).toBeCloseTo(0.3);
    expect(nextPenalty(0.1, true)).toBeCloseTo(0.05);
    expect(nextPenalty(0, true)).toBe(0);
    expect([pointsFor('recognition', 1), pointsFor('dictation', 3), pointsFor('pro', 4), pointsFor('recognition', 5)]).toEqual([10, 12, 10, 8]);
  });

  it('a kör: körön belül ismétlés nélkül; adaptív súly a hangcsapdák hibáiból', () => {
    const q = pickQueue(AUDIO_LESSONS, 30, { rnd: seeded() });
    expect(q).toHaveLength(30);
    expect(new Set(q.map(l => l.id)).size).toBe(30);
    // a készletnél hosszabb kör: minden menet a teljes készlet egy keverése
    const wrap = pickQueue([1, 2, 3], 7, { rnd: seeded() });
    expect(wrap).toHaveLength(7);
    expect([wrap.slice(0, 3), wrap.slice(3, 6)].map(p => [...p].sort())).toEqual([[1, 2, 3], [1, 2, 3]]);
    expect(pickQueue([], 5)).toEqual([]);
    expect(lessonWeight(lessonById('au_d1'), { long_vowel: 6 })).toBe(1);
    expect(lessonWeight(lessonById('au_d14'), { long_vowel: 6, sokuon: 3 })).toBe(4);
    expect(lessonWeight(lessonById('au_d14'), { long_vowel: 60 })).toBe(3);
    // erős súly mellett a csapdás hanganyagok jönnek előbb
    const weights = AUDIO_LESSONS.map(l => lessonWeight(l, { sokuon: 6 }));
    const trapped = pickQueue(AUDIO_LESSONS, 10, { weights, rnd: seeded(3) }).filter(l => l.traps.includes('sokuon')).length;
    expect(trapped).toBeGreaterThan(2);
    expect(new Set(pickQueue(AUDIO_LESSONS, 134, { weights, rnd: seeded() }).map(l => l.id)).size).toBe(134);
  });

  it('négy lehetőség: a minimális pár másik tagja mindig köztük, aztán az azonos kategória', () => {
    for (let i = 0; i < 20; i++) {
      const rnd = seeded(i + 1);
      const l = AUDIO_LESSONS[(i * 37) % AUDIO_LESSONS.length];
      const opts = choiceOptions(l, { rnd });
      expect(opts).toHaveLength(4);
      expect(opts.filter(o => o.correct).map(o => o.lesson)).toEqual([l]);
      expect(new Set(opts.map(o => o.lesson.id)).size).toBe(4);
      if (l.pairWith) expect(opts.map(o => o.lesson.id)).toContain(l.pairWith);
      // minden kategóriában legalább négy hanganyag van: a lehetőségek mind azonos kategóriájúak
      expect(opts.every(o => o.lesson.category === l.category)).toBe(true);
    }
    const biiru = lessonById('au_p_biiru');
    expect(choiceOptions(biiru, { rnd: seeded() }).map(o => o.lesson.id)).toContain('au_p_biru');
  });

  it('a választás felismerése: a pár másik tagja közös csapdával a csapda, különben hibás felismerés', () => {
    const biiru = lessonById('au_p_biiru');
    expect(diagnoseChoice(biiru, biiru)).toMatchObject({ match: true, code: null });
    expect(diagnoseChoice(biiru, lessonById('au_p_biru'))).toMatchObject({ match: false, code: 'long_vowel' });
    expect(diagnoseChoice(lessonById('au_p_kitte'), lessonById('au_p_kite')).code).toBe('sokuon');
    expect(diagnoseChoice(lessonById('au_p_asahi'), lessonById('au_p_asa')).code).toBe('mora');
    expect(diagnoseChoice(biiru, lessonById('au_p_yuki')).code).toBe('wrong_choice');
    expect(diagnoseChoice(lessonById('au_d10'), lessonById('au_d8')).code).toBe('wrong_choice');
    expect(diagnoseChoice(biiru, null)).toMatchObject({ match: false, code: 'wrong_choice' });
  });
});

describe('Hallás & Kiejtés: diktálás', () => {
  it('romaji → kana: Hepburn és gépelős változatok, kis っ, szóvégi ん, hosszújel, aposztróf', () => {
    expect(romajiToKana('tooka')).toBe('とおか');
    expect(romajiToKana('kitte')).toBe('きって');
    expect(romajiToKana('matcha')).toBe('まっちゃ');
    expect(romajiToKana('shinbun')).toBe('しんぶん');
    expect(romajiToKana('hon ya')).toBe('ほんや');
    expect(romajiToKana("kin'youbi")).toBe('きんようび');
    expect(romajiToKana('kinyoubi')).toBe('きにょうび');
    expect(romajiToKana('Tōkyō')).toBe('とおきょお');
    expect(romajiToKana('sya tyu zi')).toBe('しゃちゅじ');
    expect(romajiToKana('zyuu')).toBe('じゅう');
    expect(romajiToKana('ame ga futtara, uchi ni imasu.')).toBe('あめがふったらうちにいます');
    expect(normalizeKana('ビール')).toBe('びいる');
    expect(normalizeKana('コーヒー')).toBe('こおひい');
    expect(toMorae('きょうしつ')).toEqual(['きょ', 'う', 'し', 'つ']);
    expect(toMorae('きって')).toEqual(['き', 'っ', 'て']);
  });

  it('a kiejtés szerinti írás nem hiba (wa, o, e, zu; ん + magánhangzó), más eltérés megmarad', () => {
    expect(repairSpoken('わたしわ', 'わたしは')).toBe('わたしは');
    expect(repairSpoken('みずお', 'みずを')).toBe('みずを');
    expect(repairSpoken('にほんえ', 'にほんへ')).toBe('にほんへ');
    expect(repairSpoken('きにょうび', 'きんようび')).toBe('きんようび');
    expect(repairSpoken('きねん', 'きんえん')).toBe('きんえん');
    // csak ebben az irányban: a わ helyén は nem jó
    expect(repairSpoken('は', 'わ')).toBe('は');
    expect(repairSpoken('とか', 'とおか')).toBe('とか');
  });

  it('a mora-bontás és a csapda: kis っ > hosszú magánhangzó > mora; sok eltérés: másik szó', () => {
    const ops = moraDiff(toMorae('とか'), toMorae('とおか'));
    expect(ops.map(o => o.type)).toEqual(['eq', 'del', 'eq']);
    expect(classifyMoraOps(ops)).toBe('long_vowel');
    expect(classifyMoraOps(moraDiff(toMorae('きて'), toMorae('きって')))).toBe('sokuon');
    expect(classifyMoraOps(moraDiff(toMorae('ここか'), toMorae('ここのか')))).toBe('mora');
    expect(classifyMoraOps(moraDiff(toMorae('さかな'), toMorae('とおか')))).toBe('wrong_choice');
    expect(classifyMoraOps([])).toBe('wrong_choice');
  });

  it('a diktálás kiértékelése: romaji és kana, írásjelek és partikulák kiejtés szerint', () => {
    expect(classifyDictation('tooka', 'とおか')).toMatchObject({ match: true, kana: 'とおか' });
    expect(classifyDictation('toka', 'とおか')).toMatchObject({ match: false, code: 'long_vowel', kana: 'とか' });
    expect(classifyDictation('mika', 'みっか')).toMatchObject({ match: false, code: 'sokuon' });
    expect(classifyDictation('kokoka', 'ここのか')).toMatchObject({ match: false, code: 'mora' });
    expect(classifyDictation('biiru', 'ビール').match).toBe(true);
    expect(classifyDictation('bīru', 'ビール').match).toBe(true);
    expect(classifyDictation('watashi wa gakusei desu', 'わたしはがくせいです。').match).toBe(true);
    expect(classifyDictation('mizu o nomitai', 'みずをのみたい。').match).toBe(true);
    expect(classifyDictation('nihon e ikitai desu', 'にほんへいきたいです。').match).toBe(true);
    // V13.158: kanával is beírható (a katakana és a hosszújel is)
    expect(classifyDictation('とおか', 'とおか').match).toBe(true);
    expect(classifyDictation('トーカ', 'とおか').match).toBe(true);
    expect(classifyDictation('', 'とおか')).toMatchObject({ match: false, code: 'wrong_choice', kana: '', ops: [] });
    expect(classifyDictation('sakana', 'とおか').code).toBe('wrong_choice');
    const r = classifyDictation('toka', 'とおか');
    expect(r.ops.map(o => [o.type, o.user, o.ans])).toEqual([['eq', 'と', 'と'], ['del', null, 'お'], ['eq', 'か', 'か']]);
  });
});
