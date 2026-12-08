// V13.160: a Szabad fordítás motorja (js/production/engine.js), a NihonCore Szabad fordítás moduljának 1:1 átvétele,
// a Nyelvtani minták (mondat/patterns.json) és a Mondat-Mester (mondat/sentences.json) adatán. A készlet (1692 mondat,
// szintenként és forrásonként, a betöltés előtti számlálás is), a Mondat-Mester mondatainak kanája (a NihonCore
// romaji-átírójával: ATM → ええてぃいえむ), a kör (ismétlés nélkül, kevés mondatnál véletlen ismétléssel), a beírt
// válasz (kana, romaji kiejtés szerinti partikulával, katakana, kandzsis írás), a szavakra bontás, a szavankénti
// párosítás (a helyén, máshol, elírás, nem illik, hiányzik), az ötfokú ítélet a küszöbeivel és a pontok.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PATTERN_INDEX, PATTERNS_URL } from '../../js/patterns/data.js';
import { SENTENCE_LEVELS, SENTENCES_URL } from '../../js/sentence/data.js';
import {
  PROD_PTS, PROD_VERDICT_ORDER, PROD_VERDICTS, prodAcceptGain, prodAlignTokens, prodCharDiff, prodMatchScript, prodCountFor, prodDiagnose, prodDontKnowDiag,
  prodFromRomaji, prodIsCorrect, prodIsKanaDominant, prodIsPureKana, prodLevDist, prodNorm, prodPickRound, prodPool, prodPoolCounts,
  prodSentenceKana, prodStripFurigana, prodTokenize, prodUserKana
} from '../../js/production/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PATTERNS = JSON.parse(readFileSync(path.join(ROOT, PATTERNS_URL), 'utf8'));
const SENTENCES = JSON.parse(readFileSync(path.join(ROOT, SENTENCES_URL), 'utf8'));
const ALL_ON = { jlpt: { N5: true, N4: true, N3: true }, sources: { grammar: true, sentences: true } };
const POOL = prodPool(PATTERNS, SENTENCES, ALL_ON);
const card = id => POOL.find(c => c.id === id);
const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const states = d => d.tokenDiff.map(t => [t.user, t.state, ...(t.target ? [t.target] : [])]);

describe('Szabad fordítás: a készlet', () => {
  it('1692 mondat: a minták 1065 példája és a Mondat-Mester 627 mondata, a NihonCore sémájában', () => {
    expect(POOL).toHaveLength(1692);
    expect(POOL.filter(c => c.source === 'grammar')).toHaveLength(1065);
    expect(POOL.filter(c => c.source === 'sentences')).toHaveLength(627);
    expect(new Set(POOL.map(c => c.id)).size).toBe(1692);
    expect(card('grm_tara_0')).toEqual({
      id: 'grm_tara_0', kana: 'あめがふったら、うちにいます。', romaji: 'ame ga futtara, uchi ni imasu.', hu: 'Ha esik, otthon maradok.',
      jp: '雨[あめ]が降[ふ]ったら、家[うち]にいます。', source: 'grammar', jlpt: 'N4',
      pattern: { id: 'tara', label: '〜たら', summary: 'Általános feltétel: „ha …, (akkor) …”.' }
    });
    expect(card('sm_s_n5_001')).toEqual({
      id: 'sm_s_n5_001', kana: 'わたしはすしをたべます', romaji: 'watashi wa sushi wo tabemasu', hu: 'Én sushit eszem.', jp: '私は寿司を食べます',
      source: 'sentences', jlpt: 'N5', pattern: null
    });
    // minden mondatnak van magyarja és tiszta kanája (latin betű nélkül)
    POOL.forEach(c => {
      expect(c.hu.length).toBeGreaterThan(1);
      expect(c.kana).not.toMatch(/[a-z]/i);
      expect(prodNorm(c.kana).length).toBeGreaterThan(1);
    });
  });

  it('szint és forrás szerint; a betöltés előtti számlálás a készlettel egyezik', () => {
    const counts = prodPoolCounts(PATTERN_INDEX, SENTENCE_LEVELS);
    expect(counts).toEqual({ grammar: { N5: 327, N4: 530, N3: 208 }, sentences: { N5: 224, N4: 301, N3: 102 } });
    const cases = [
      [{ N5: true }, { grammar: true, sentences: true }, 551],
      [{ N4: true }, { grammar: true, sentences: true }, 831],
      [{ N3: true }, { grammar: true, sentences: true }, 310],
      [{ N5: true, N4: true, N3: true }, { grammar: true }, 1065],
      [{ N5: true, N4: true, N3: true }, { sentences: true }, 627],
      [{ N4: true, N3: true }, { sentences: true }, 403]
    ];
    cases.forEach(([jlpt, sources, n]) => {
      const pool = prodPool(PATTERNS, SENTENCES, { jlpt, sources });
      expect(pool).toHaveLength(n);
      expect(prodCountFor(counts, { jlpt, sources })).toBe(n);
      expect(pool.every(c => jlpt[c.jlpt] && sources[c.source])).toBe(true);
    });
    expect(prodPool(PATTERNS, SENTENCES, { jlpt: {}, sources: { grammar: true } })).toEqual([]);
  });

  it('a Mondat-Mester kanája szavanként: a kanás szó és a partikula marad, a többi az olvasata vagy a romajiból', () => {
    const s = id => SENTENCES.find(x => x.id === id);
    expect(prodSentenceKana(s('s_n5_001'))).toBe('わたしはすしをたべます');
    // a NihonCore átírója: ti → てぃ (ATM, Tシャツ), di → でぃ (3D)
    expect(prodSentenceKana(s('s_n5_092'))).toBe('ええてぃいえむはどこですか');
    expect(prodSentenceKana(s('s_n5_097'))).toBe('そのてぃいしゃつはちいさいです');
    expect(prodSentenceKana(s('s_n4_cnd_005'))).toBe('すりいでぃいぷりんたあがやすければかいます');
    // a saját olvasat (kana) elsőbb a romajinál
    const withKana = SENTENCES.filter(x => x.tokens.some(t => t.kana));
    expect(withKana).toHaveLength(4);
    withKana.forEach(x => x.tokens.filter(t => t.kana).forEach(t => expect(prodSentenceKana(x)).toContain(t.kana)));
    expect(prodIsPureKana('ですか')).toBe(true);
    expect(prodIsPureKana('ゴドー')).toBe(true);
    expect(prodIsPureKana('食べます')).toBe(false);
    expect(prodIsPureKana('')).toBe(false);
  });

  it('a kör: megkeverve, ismétlés nélkül; kevés mondatnál a maradék véletlen ismétlés', () => {
    const pool = POOL.slice(0, 5);
    const five = prodPickRound(pool, 5, seeded(3));
    expect(new Set(five.map(c => c.id)).size).toBe(5);
    expect(five.map(c => c.id).sort()).toEqual(pool.map(c => c.id).sort());
    const eight = prodPickRound(pool, 8, seeded(5));
    expect(eight).toHaveLength(8);
    expect(new Set(eight.slice(0, 5).map(c => c.id)).size).toBe(5);
    expect(eight.every(c => pool.includes(c))).toBe(true);
    expect(prodPickRound([], 6)).toEqual([]);
    expect(prodPickRound(POOL, 6, seeded(9))).toHaveLength(6);
  });
});

describe('Szabad fordítás: írás és átírás', () => {
  it('a NihonCore romaji-átírója (Hepburn, gépelős és idegen szótagok, kis っ, szóhatár)', () => {
    expect(prodFromRomaji('watashi wa sushi wo tabemasu')).toBe('わたしわすしをたべます');
    expect(prodFromRomaji('kitte')).toBe('きって');
    expect(prodFromRomaji('sawatcha')).toBe('さわっちゃ');
    expect(prodFromRomaji("kin'youbi")).toBe('きんようび');
    expect(prodFromRomaji('konnichiwa')).toBe('こんにちわ');
    expect(prodFromRomaji('sinbun tukue huku zisyo')).toBe('しんぶんつくえふくじしょ');
    expect(prodFromRomaji('tii shatsu, dizunii, fairu, wein')).toBe('てぃいしゃつでぃずにいふぁいるうぇいん');
    expect(prodFromRomaji('Tokyo!?')).toBe('ときょ');
    expect(prodFromRomaji('')).toBe('');
  });

  it('kana vagy romaji: a többség dönt; romajinál a kiejtés szerinti írás a helyes jelre igazodik', () => {
    expect(prodIsKanaDominant('わたしは')).toBe(true);
    expect(prodIsKanaDominant('watashi は')).toBe(false);
    expect(prodIsKanaDominant('わたし wa')).toBe(true);
    expect(prodIsKanaDominant('watashi')).toBe(false);
    const s1 = card('sm_s_n5_001');
    expect(prodUserKana('watashi wa sushi o tabemasu', s1)).toBe('わたしはすしをたべます');
    expect(prodUserKana('わたしわすしを たべます', s1)).toBe('わたしわすしを たべます'); // a kanás beírás marad
    expect(prodNorm(' ワタシハ、スシヲ。タベマス ')).toBe('わたしはすしをたべます');
    expect(prodNorm('コーヒー')).toBe('こーひー');
    expect(prodStripFurigana('雨[あめ]が降[ふ]ったら')).toBe('雨が降ったら');
  });

  it('szavakra bontás a partikulák után (többjelű előbb, a mondat elején nem bont)', () => {
    expect(prodTokenize('わたしはすしをたべます')).toEqual(['わたしは', 'すしを', 'たべます']);
    expect(prodTokenize('あめでもいきます')).toEqual(['あめでも', 'いきます']); // でも egyben, nem で + も
    // egyszerű bontás, mint a NihonCore-ban: a か is partikula, így az おおさか után vág
    expect(prodTokenize('とうきょうからおおさかまでいきます')).toEqual(['とうきょうから', 'おおさか', 'まで', 'いきます']);
    expect(prodTokenize('はは')).toEqual(['はは']);
    expect(prodTokenize('')).toEqual([]);
  });

  it('a távolság és a jelenkénti eltérés', () => {
    expect(prodLevDist('たべます', 'たべます')).toBe(0);
    expect(prodLevDist('たべま', 'たべます')).toBe(1);
    expect(prodLevDist('', 'あい')).toBe(2);
    expect(prodCharDiff('のみます', 'たべます')).toEqual([
      { type: 'ins', char: 'た' }, { type: 'ins', char: 'べ' }, { type: 'del', char: 'の' }, { type: 'del', char: 'み' },
      { type: 'eq', char: 'ま' }, { type: 'eq', char: 'す' }
    ]);
    expect(prodCharDiff('たべま', 'たべます').map(o => o.type)).toEqual(['eq', 'eq', 'eq', 'ins']);
  });

  it('szavankénti párosítás: a helyén, máshol, elírás, nem illik; a párosítatlan helyesek hiányoznak', () => {
    const a = prodAlignTokens(['すしを', 'わたしは', 'たべま', 'りんご'], ['わたしは', 'すしを', 'たべます']);
    expect(a.tokenDiff.map(t => [t.user, t.state])).toEqual([['すしを', 'misplaced'], ['わたしは', 'misplaced'], ['たべま', 'typo'], ['りんご', 'wrong']]);
    expect(a.tokenDiff[2].target).toBe('たべます');
    expect(a.missingTokens).toEqual([]);
    expect(a.extraTokens).toEqual(['りんご']);
    const b = prodAlignTokens(['わたしは'], ['わたしは', 'すしを', 'たべます']);
    expect(b.missingTokens).toEqual(['すしを', 'たべます']);
  });

  it('szavanként is a katakana a hiraganának számít; az elírásnál a cél az eredeti írás', () => {
    expect(prodAlignTokens(['てれびを', 'みます'], ['テレビを', 'みます']).tokenDiff.map(t => t.state)).toEqual(['correct', 'correct']);
    expect(prodAlignTokens(['みます', 'テレビを'], ['てれびを', 'みます']).tokenDiff.map(t => t.state)).toEqual(['misplaced', 'misplaced']);
    const typo = prodAlignTokens(['てれべを'], ['テレビを']).tokenDiff[0];
    expect(typo).toMatchObject({ user: 'てれべを', state: 'typo', target: 'テレビを' });
    expect(typo.charDiff.filter(op => op.type !== 'eq').map(op => `${op.type}:${op.char}`)).toEqual(['ins:び', 'del:べ']);
    // romajival a katakanás szó hiraganát ad: a bontás előtt a minta írását kapja, így nem törik a に-nél
    expect(prodMatchScript('あしたてにすをしません', 'あしたテニスをしませんか')).toBe('あしたテニスをしません');
    expect(prodMatchScript('こーひーをのみます', 'あさコーヒーをのみます')).toBe('コーヒーをのみます');
    expect(prodMatchScript('ワタシハ', 'わたしは')).toBe('ワタシハ'); // a te katakanád marad
    const d = prodDiagnose(card('grm_masenka_1'), 'ashita tenisu o shimasen'); // あしたテニスをしませんか。
    expect(d.tokenDiff.map(t => [t.user, t.state, t.target])).toEqual([['あしたテニスを', 'correct', undefined], ['しません', 'typo', 'しませんか']]);
    expect(d.missingTokens).toEqual([]);
    expect(d.userKana).toBe('あしたてにすをしません'); // maga a beírás nem változik
  });
});

describe('Szabad fordítás: az ítélet', () => {
  const omou = card('grm_to_omou_0'); // あしたはあめがふるとおもいます。
  const s1 = card('sm_s_n5_001'); // わたしはすしをたべます

  it('Tökéletes: romajival (kiejtés szerinti partikulával vagy wo-val), kanával, katakanával, kandzsival', () => {
    ['ashita wa ame ga furu to omoimasu.', 'あしたは、あめがふるとおもいます', '明日は雨が降ると思います'].forEach(r => expect(prodDiagnose(omou, r).verdict).toBe('perfect'));
    ['watashi wa sushi o tabemasu', 'watashi wa sushi wo tabemasu.', 'watasi wa susi o tabemasu', 'ワタシハスシヲタベマス', '私は寿司を食べます'].forEach(r => expect(prodDiagnose(s1, r).verdict).toBe('perfect'));
    expect(prodDiagnose(s1, 'watashi wa sushi o tabemasu')).toMatchObject({ verdict: 'perfect', userKana: 'わたしはすしをたべます', tokensCorrect: 1, tokensTotal: 1, charLevDist: 0 });
  });

  it('Majdnem, Közel jó, Még gyakorold, Nézzük meg együtt: a szavak aránya és a jelek eltérése szerint', () => {
    const close = prodDiagnose(omou, 'ashita wa ame ga furu to omoimas');
    expect(close).toMatchObject({ verdict: 'close', tokensCorrect: 4, tokensTotal: 5 });
    expect(states(close)).toEqual([['あしたは', 'correct'], ['あめが', 'correct'], ['ふると', 'correct'], ['おも', 'correct'], ['いま', 'typo', 'います']]);
    expect(close.charRate).toBeLessThanOrEqual(0.15);
    const near = prodDiagnose(s1, 'watashi wa sushi o nomimasu');
    expect(near).toMatchObject({ verdict: 'near', tokensCorrect: 2, tokensTotal: 3, missingTokens: [] });
    expect(states(near)).toEqual([['わたしは', 'correct'], ['すしを', 'correct'], ['のみます', 'typo', 'たべます']]);
    const far = prodDiagnose(omou, 'kyou wa ame ga futta to omoimasu');
    expect(far).toMatchObject({ verdict: 'far', tokensCorrect: 3, tokensTotal: 5, missingTokens: ['あしたは', 'ふると'] });
    const wrong = prodDiagnose(omou, 'ashita ame furu omoimasu');
    expect(wrong.verdict).toBe('wrong');
    expect(wrong.missingTokens).toEqual(['あしたは', 'あめが', 'ふると', 'おも']);
    // a kanás beírás nem igazodik: a kiejtés szerinti わ hiba
    expect(prodDiagnose(s1, 'わたしわすしをたべます').verdict).toBe('wrong');
    // a közelebbi írással vet össze: kandzsis szóhoz a kandzsis mondat
    const jp = prodDiagnose(s1, 'tabemasu');
    expect(jp.verdict).toBe('wrong');
    expect(jp.missingTokens).toEqual(['私は', '寿司を']);
    expect(prodDiagnose(s1, '   ')).toEqual({ verdict: 'wrong', empty: true });
  });

  it('Nem tudom, a pontok, a helyes ítéletek és az elfogadás', () => {
    expect(prodDontKnowDiag(s1)).toMatchObject({ verdict: 'wrong', empty: true, tokensTotal: 3, missingTokens: ['わたしは', 'すしを', 'たべます'], tokenDiff: [] });
    expect(PROD_VERDICT_ORDER).toEqual(['perfect', 'close', 'near', 'far', 'wrong']);
    expect(PROD_PTS).toEqual({ perfect: 16, close: 12, near: 8, far: 4, wrong: 0 });
    expect(PROD_VERDICT_ORDER.map(v => PROD_VERDICTS[v].title)).toEqual(['Tökéletes', 'Majdnem', 'Közel jó', 'Még gyakorold', 'Nézzük meg együtt']);
    Object.values(PROD_VERDICTS).forEach(v => {
      expect(`${v.title} ${v.sub}`).not.toMatch(/[!—]|\p{Extended_Pictographic}/u);
    });
    expect(PROD_VERDICT_ORDER.filter(prodIsCorrect)).toEqual(['perfect', 'close']);
    expect([0, 4, 8].map(prodAcceptGain)).toEqual([8, 4, 0]);
  });
});
