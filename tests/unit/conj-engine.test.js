// V13.145: a ragozás-gyakorló motorja (js/conj/engine.js). Csoportonként az ismert alakok, a kivételek (いく,
// ある, いらっしゃる, する, くる, いい), az állapotigék korlátozott alakjai, a kandzsis alak, a szabály
// magyarázata és a csapdák; végül a valódi szótár minden ragozható szaván: minden alak kana, és van magyarázat.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ADJ_FORMS, VERB_FORMS, accepted, allowedForms, classify, conjBase, conjugate, distractors, explain, withKanji } from '../../js/conj/engine.js';

const U = 'u-ige (1. csoport)';
const RU = 'ru-ige (2. csoport)';
const SURU = 'rendhagyó ige (3. csoport), する-ige';
const forms = (kana, pos, keys) => { const c = classify(kana, pos); return keys.map(f => conjugate(kana, c, f)); };

describe('ragozás: a motor', () => {
  it('u-ige: a て / た hangváltozásai és a sorok', () => {
    expect(forms('かく', U, ['masu', 'te', 'ta', 'nai', 'vol', 'pot', 'ba', 'pass', 'caus', 'imp'])).toEqual(['かきます', 'かいて', 'かいた', 'かかない', 'かこう', 'かける', 'かけば', 'かかれる', 'かかせる', 'かけ']);
    expect(forms('およぐ', U, ['te', 'ta'])).toEqual(['およいで', 'およいだ']);
    expect(forms('のむ', U, ['te', 'ta'])).toEqual(['のんで', 'のんだ']);
    expect(forms('あそぶ', U, ['te'])).toEqual(['あそんで']);
    expect(forms('しぬ', U, ['te'])).toEqual(['しんで']);
    expect(forms('はなす', U, ['te', 'nai'])).toEqual(['はなして', 'はなさない']);
    expect(forms('まつ', U, ['te', 'nai'])).toEqual(['まって', 'またない']);
    expect(forms('かう', U, ['te', 'nai', 'nakatta'])).toEqual(['かって', 'かわない', 'かわなかった']);
    expect(forms('かえる', U, ['te', 'masu'])).toEqual(['かえって', 'かえります']);
  });

  it('kivételek: いく, ある, いらっしゃる', () => {
    expect(forms('いく', 'u-ige (1. csoport), mint az いく', ['te', 'ta', 'nai'])).toEqual(['いって', 'いった', 'いかない']);
    expect(classify('でていく', U)).toBe('iku');
    expect(forms('ある', U, ['nai', 'nakatta', 'te'])).toEqual(['ない', 'なかった', 'あって']);
    expect(allowedForms('ある', classify('ある', U))).not.toContain('pot');
    const honor = 'u-ige (1. csoport), rendhagyó ます-alakkal';
    expect(forms('いらっしゃる', honor, ['masu', 'te', 'imp'])).toEqual(['いらっしゃいます', 'いらっしゃって', 'いらっしゃい']);
    expect(allowedForms('いらっしゃる', classify('いらっしゃる', honor))).not.toContain('tai');
    expect(classify('きる', 'ru-ige (felvesz) / u-ige (vág)')).toBeNull();
  });

  it('ru-ige, する, くる', () => {
    expect(forms('たべる', RU, ['masu', 'te', 'nai', 'vol', 'pot', 'ba', 'pass', 'caus', 'imp'])).toEqual(['たべます', 'たべて', 'たべない', 'たべよう', 'たべられる', 'たべれば', 'たべられる', 'たべさせる', 'たべろ']);
    expect(forms('べんきょうする', SURU, ['masu', 'te', 'nai', 'pot', 'ba', 'pass', 'caus'])).toEqual(['べんきょうします', 'べんきょうして', 'べんきょうしない', 'べんきょうできる', 'べんきょうすれば', 'べんきょうされる', 'べんきょうさせる']);
    expect(forms('くる', 'rendhagyó ige (3. csoport)', ['masu', 'te', 'nai', 'vol', 'pot', 'ba', 'imp'])).toEqual(['きます', 'きて', 'こない', 'こよう', 'こられる', 'くれば', 'こい']);
    expect(allowedForms('できる', classify('できる', RU))).not.toContain('pot');
  });

  it('melléknevek: い, いい, な; a ではない is jó', () => {
    expect(forms('たかい', 'i-melléknév', ['neg', 'past', 'pastneg', 'te'])).toEqual(['たかくない', 'たかかった', 'たかくなかった', 'たかくて']);
    expect(forms('かっこいい', 'i-melléknév', ['neg', 'past'])).toEqual(['かっこよくない', 'かっこよかった']);
    expect(forms('しずか', 'na-melléknév', ['neg', 'past', 'pastneg', 'te'])).toEqual(['しずかじゃない', 'しずかだった', 'しずかじゃなかった', 'しずかで']);
    expect(accepted('しずか', 'naadj', 'neg')).toEqual(['しずかじゃない', 'しずかではない']);
  });

  it('kandzsis alak, magyarázat, csapdák', () => {
    expect(withKanji('食べる', 'たべる', 'たべて')).toBe('食べて');
    expect(withKanji('羨む', 'うらやむ', 'うらやんで')).toBe('羨んで');
    expect(withKanji('勉強する', 'べんきょうする', 'べんきょうして')).toBe('勉強して');
    expect(withKanji('来る', 'くる', 'こない')).toBeNull(); // a tő hangja változik
    expect(withKanji('蛙', 'かえる', 'かえって')).toBeNull(); // nincs okurigana
    expect(explain('かく', 'u', 'te')).toBe('u-ige: く → いて.');
    expect(explain('だす', 'u', 'mashita')).toBe('u-ige: す → し (i-sor), utána ました.');
    expect(explain('かう', 'u', 'nai')).toContain('わ');
    const d = distractors('かく', 'u', 'te');
    expect(d).not.toContain('かいて');
    expect(d).toEqual(expect.arrayContaining(['かって', 'かきて']));
    expect(distractors('たべる', 'ru', 'te')).toContain('たべって');
  });

  it('a bejegyzésből a ragozandó tő', () => {
    expect(conjBase('(めがねを)はずす')).toEqual({ base: 'はずす', context: 'めがねを' });
    expect(conjBase('きちょう(な)')).toEqual({ base: 'きちょう', context: '' });
    expect(conjBase('いい/よい')).toEqual({ base: 'いい', context: '' });
    expect(conjBase('～すぎる')).toBeNull();
    expect(conjBase('ハンサム')).toEqual({ base: 'ハンサム', context: '' });
  });

  it('a szótár minden ragozható szava: minden alak kana, van magyarázat és legalább három csapda', () => {
    const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
    const ctx = { window: {} };
    vm.createContext(ctx);
    vm.runInContext(readFileSync(path.join(ROOT, 'word_notes.js'), 'utf8'), ctx, { filename: 'word_notes.js' });
    const NOTES = vm.runInContext('WORD_NOTES', ctx);
    const bad = [];
    let n = 0;
    for (const [entry, note] of Object.entries(NOTES)) {
      const b = conjBase(entry);
      const kana = b?.base;
      const cls = b && classify(kana, note.pos);
      if (!cls) continue;
      n++;
      for (const f of allowedForms(kana, cls)) {
        const out = conjugate(kana, cls, f);
        if (!out || !/^[ぁ-ゖァ-ヶー]+$/.test(out) || !explain(kana, cls, f) || distractors(kana, cls, f).length < 3) bad.push(`${kana} ${f} ${out}`);
        if (!(VERB_FORMS[f] || ADJ_FORMS[f])) bad.push(`${kana} ismeretlen alak ${f}`);
      }
    }
    expect(n).toBeGreaterThan(1000);
    expect(bad).toEqual([]);
  });
});
