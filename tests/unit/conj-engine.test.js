// V13.145: a ragozás-gyakorló motorja (js/conj/engine.js). Csoportonként az ismert alakok, a kivételek (いく,
// ある, いらっしゃる, する, くる, いい), az állapotigék korlátozott alakjai, a kandzsis alak, a szabály
// magyarázata és a csapdák; végül a valódi szótár minden ragozható szaván: minden alak kana, és van magyarázat.
// V13.150: műveltető-szenvedő alak (rövid alakkal), tő + toldalék, az Építés lehetőségei, a hiba felismerése,
// a jelenkénti eltérés, és az alapigék (conj/verbs.js) mind ragozhatók.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ADJ_FORMS, VERB_FORMS, accepted, allowedForms, buildOptions, buildable, charDiff, classify, conjBase, conjugate, diagnose, distractors, explain, split, withKanji } from '../../js/conj/engine.js';
import { CORE_VERBS } from '../../js/conj/verbs.js';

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

describe('ragozás: V13.150 (a NihonCore Ragozójából)', () => {
  it('műveltető-szenvedő: a teljes alak, az u-igénél a rövid is jó (a す-re végződőknél nincs)', () => {
    expect(conjugate('まつ', 'u', 'causpass')).toBe('またせられる');
    expect(accepted('まつ', 'u', 'causpass')).toEqual(['またせられる', 'またされる']);
    expect(accepted('いく', 'iku', 'causpass')).toEqual(['いかせられる', 'いかされる']);
    expect(accepted('はなす', 'u', 'causpass')).toEqual(['はなさせられる']);
    expect(accepted('たべる', 'ru', 'causpass')).toEqual(['たべさせられる']);
    expect(conjugate('する', 'suru', 'causpass')).toBe('させられる');
    expect(conjugate('べんきょうする', 'suru', 'causpass')).toBe('べんきょうさせられる');
    expect(conjugate('くる', 'kuru', 'causpass')).toBe('こさせられる');
    expect(allowedForms('ある', 'u')).not.toContain('causpass');
    expect(explain('まつ', 'u', 'causpass')).toContain('またされる');
    // a rövid alak nem lehet rossz lehetőség
    expect(distractors('まつ', 'u', 'causpass')).not.toContain('またされる');
    expect(distractors('まつ', 'u', 'causpass')).toContain('またさせられる');
  });

  it('tő + toldalék; építhető alakok; az Építés lehetőségei', () => {
    expect(split('のむ', 'u', 'masu')).toEqual({ stem: 'のみ', suffix: 'ます', col: 'i' });
    expect(split('かう', 'u', 'nai')).toEqual({ stem: 'かわ', suffix: 'ない', col: 'a' });
    expect(split('のむ', 'u', 'te')).toEqual({ stem: 'の', suffix: 'んで' });
    expect(split('いく', 'iku', 'ta')).toEqual({ stem: 'い', suffix: 'った' });
    expect(split('たべる', 'ru', 'pot')).toEqual({ stem: 'たべ', suffix: 'られる' });
    expect(split('いい', 'iadj', 'neg')).toEqual({ stem: 'よ', suffix: 'くない' });
    expect(split('する', 'suru', 'masu')).toBeNull();
    expect(split('ある', 'u', 'nai')).toBeNull();
    expect(buildable('のむ', 'u', 'nai')).toBe(true);
    expect(buildable('のむ', 'u', 'te')).toBe(false);
    expect(buildable('のむ', 'u', 'imp')).toBe(false);
    expect(buildable('する', 'suru', 'masu')).toBe(false);
    expect(buildable('たかい', 'iadj', 'neg')).toBe(false);
    const b = buildOptions('のむ', 'u', 'nai', () => 0.5);
    expect(b.stems.map(x => `${x.col}:${x.kana}`)).toEqual(['a:のま', 'i:のみ', 'u:のむ', 'e:のめ', 'o:のも']);
    expect(b.stem).toBe('a');
    expect(b.suffix).toBe('ない');
    expect(b.suffixes).toHaveLength(5);
    expect(new Set(b.suffixes).size).toBe(5);
    expect(b.suffixes).toContain('ない');
    const r = buildOptions('たべる', 'ru', 'vol');
    expect(r.stems).toEqual([{ col: 'ru', kana: 'たべ' }]);
    expect(r.suffixes).toContain('よう');
  });

  it('a hiba felismerése', () => {
    const t = (kana, cls, form, given, opts) => diagnose(kana, cls, form, given, opts)?.title || null;
    expect(t('のむ', 'u', 'nai', 'のまない')).toBeNull(); // helyes
    expect(t('まつ', 'u', 'causpass', 'またされる')).toBeNull(); // a rövid alak is helyes
    expect(t('のむ', 'u', 'nai', 'のみます')).toBe('Másik alak');
    expect(t('かえる', 'u', 'nai', 'かえない', { pseudo: true })).toBe('Ál-ru-ige');
    expect(t('かえる', 'u', 'nai', 'かえない')).toBe('Csoport-tévesztés');
    expect(t('たべる', 'ru', 'nai', 'たべらない')).toBe('Csoport-tévesztés');
    expect(t('たかい', 'iadj', 'neg', 'たかいじゃない')).toBe('Melléknév-tévesztés');
    expect(t('いく', 'iku', 'te', 'いいて')).toBe('Rendhagyó て-alak');
    expect(t('まつ', 'u', 'te', 'まて')).toBe('Hiányzó kis っ');
    expect(t('のむ', 'u', 'te', 'のんて')).toBe('Hiányzó zöngésítés');
    expect(t('のむ', 'u', 'nai', 'のめない')).toBe('Rossz sor');
    expect(t('のむ', 'u', 'nai', 'のまなく')).toBe('Rossz toldalék');
    expect(t('のむ', 'u', 'masu', 'のみまし')).toBe('Rossz toldalék');
    expect(t('たべる', 'ru', 'masu', 'たべるます')).toBe('Rossz toldalék'); // a る megmaradt
    expect(t('する', 'suru', 'masu', 'しまう')).toBe('Majdnem');
    expect(t('のむ', 'u', 'masu', 'ぜんぜんちがう')).toBeNull();
    expect(diagnose('のむ', 'u', 'nai', 'のめない').text).toBe('Ehhez az alakhoz az a-sor kell (のま), nem az e-sor (のめ).');
  });

  it('jelenkénti eltérés', () => {
    const d = charDiff('のんて', 'のんで');
    expect(d.given.map(x => x.ok)).toEqual([true, true, false]);
    expect(d.right.map(x => x.ok)).toEqual([true, true, false]);
    const m = charDiff('まて', 'まって');
    expect(m.given.every(x => x.ok)).toBe(true);
    expect(m.right.map(x => x.ok)).toEqual([true, false, true]);
  });

  it('az alapigék: 168 ige, mind ragozható, minden alakjuk kana, van magyarázat és csapda', () => {
    expect(CORE_VERBS).toHaveLength(168);
    const bad = [];
    for (const v of CORE_VERBS) {
      if (!['u', 'iku', 'honor', 'ru', 'suru', 'kuru'].includes(v.cls)) bad.push(`${v.kana} osztály ${v.cls}`);
      if (!v.hu || !v.ex?.jp || !v.ex?.hu || !['N5', 'N4'].includes(v.level)) bad.push(`${v.kana} adat`);
      if (v.pseudo && !(v.cls === 'u' && v.kana.endsWith('る'))) bad.push(`${v.kana} ál-ru-ige`);
      for (const f of allowedForms(v.kana, v.cls)) {
        const out = conjugate(v.kana, v.cls, f);
        if (!out || !/^[ぁ-ゖー]+$/.test(out) || !explain(v.kana, v.cls, f) || distractors(v.kana, v.cls, f).length < 3) bad.push(`${v.kana} ${f} ${out}`);
      }
    }
    expect(bad).toEqual([]);
    // a NihonCore kivételei
    const by = id => CORE_VERBS.find(v => v.id === id);
    expect(conjugate('いく', by('iku').cls, 'te')).toBe('いって');
    expect(conjugate('くださる', by('kudasaru').cls, 'masu')).toBe('くださいます');
    expect(conjugate('かえる', by('kaeru_g').cls, 'nai')).toBe('かえらない');
    expect(conjugate('かえる', by('kaeru_change').cls, 'nai')).toBe('かえない');
    expect(conjugate('いる', by('iru_need').cls, 'masu')).toBe('いります');
  });
});
