// V13.139: a kana gyakorló adatai (js/kana/data.js). Írásonként 107 jel (alapjelek 46, zöngés 20,
// félzöngés 5, összevont 36), egyedi jelek, a katakana a hiragana párja, a gépelt romaji tűrő
// ellenőrzése, és a rossz válaszok jelöltjei (saját maga és az azonos hangzású nem lehet köztük).
import { describe, expect, it } from 'vitest';
import { GROUPS, KANA, distractorPool, isAccepted, kanaIn, kanaOf, normRomaji } from '../../js/kana/data.js';

describe('kana adatok', () => {
  it('írásonként 107 jel, csoportonként a szokásos számmal, mind egyedi', () => {
    for (const s of ['h', 'k']) {
      expect(kanaIn(s)).toHaveLength(107);
      expect(GROUPS.map(g => kanaIn(s, g.key).length)).toEqual([46, 20, 5, 36]);
    }
    expect(new Set(KANA.map(k => k.char)).size).toBe(214);
    expect(KANA.every(k => k.romaji && k.accept.length && k.accept.every(a => /^[a-z]+$/.test(a)))).toBe(true);
  });

  it('a katakana a hiragana párja, ugyanazzal a romajival és hellyel', () => {
    const h = kanaIn('h');
    const k = kanaIn('k');
    expect(k.map(x => x.romaji)).toEqual(h.map(x => x.romaji));
    expect(['ア', 'シ', 'ヲ', 'ン', 'ヂ', 'キャ', 'ピョ'].every(c => kanaOf(c)?.script === 'k')).toBe(true);
    expect(kanaOf('ツ').romaji).toBe('tsu');
    expect(kanaOf('ヴ')).toBeNull(); // nincs a 107 között
  });

  it('gépelés: Hepburn, kunrei és a zárójeles változat is jó, a kis- és nagybetű, szóköz nem számít', () => {
    expect(isAccepted(kanaOf('し'), 'shi')).toBe(true);
    expect(isAccepted(kanaOf('し'), 'SI ')).toBe(true);
    expect(isAccepted(kanaOf('ぢ'), 'di')).toBe(true);
    expect(isAccepted(kanaOf('ぢ'), 'ji')).toBe(true);
    expect(isAccepted(kanaOf('ヅ'), 'du')).toBe(true);
    expect(isAccepted(kanaOf('を'), 'o')).toBe(true);
    expect(isAccepted(kanaOf('ん'), 'nn')).toBe(true);
    expect(isAccepted(kanaOf('ちゃ'), 'tya')).toBe(true);
    expect(isAccepted(kanaOf('か'), 'ga')).toBe(false);
    expect(isAccepted(kanaOf('つ'), 'su')).toBe(false);
    expect(normRomaji(" Kyō-'to ")).toBe('kyoto');
  });

  it('a rossz válaszok jelöltjei: ugyanabból az írásból, se maga, se az azonos hangzású; a hasonló alak elöl', () => {
    for (const k of KANA) {
      const pool = distractorPool(k);
      expect(pool.length).toBeGreaterThanOrEqual(3);
      expect(pool.every(x => x.script === k.script && x.char !== k.char && x.sound !== k.sound)).toBe(true);
    }
    expect(distractorPool(kanaOf('じ')).some(x => x.char === 'ぢ')).toBe(false);
    expect(distractorPool(kanaOf('お')).some(x => x.char === 'を')).toBe(false);
    expect(distractorPool(kanaOf('シ'))[0].char).toBe('ツ');
    expect(distractorPool(kanaOf('ソ')).slice(0, 2).map(x => x.char).sort()).toEqual(['リ', 'ン']);
    expect(distractorPool(kanaOf('が'))[0].char).toBe('か'); // a zöngétlen pár
  });
});
