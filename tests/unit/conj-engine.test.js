// V13.145: a ragozás-gyakorló motorja (js/conj/engine.js). Csoportonként az ismert alakok, a kivételek (いく,
// ある, いらっしゃる, する, くる, いい), az állapotigék korlátozott alakjai, a kandzsis alak, a szabály
// magyarázata és a csapdák; végül a valódi szótár minden ragozható szaván: minden alak kana, és van magyarázat.
// V13.150: műveltető-szenvedő alak (rövid alakkal), tő + toldalék, az Építés lehetőségei, a hiba felismerése,
// a jelenkénti eltérés, és az alapigék (conj/verbs.js) mind ragozhatók.
// V13.151: a melléknevek udvarias alakjai és változataik, a típuskérdés, az Építés a melléknevekre (az いい két
// töve), a melléknév-hibák felismerése, és az alapmelléknevek (conj/adjectives.js) mind ragozhatók.
// V13.178: a かわいい いい-re végződik, de szabályos (かわいくない); a kivétel csak az いい-ből képzett szavaké.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ADJ_FORMS, VERB_FORMS, accepted, allowedForms, buildOptions, buildable, charDiff, classify, conjBase, conjugate, diagnose, distractors, explain, split, withKanji } from '../../js/conj/engine.js';
import { CORE_ADJECTIVES } from '../../js/conj/adjectives.js';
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
        if (f === 'type') { // a típuskérdés válasza a típus neve, a csapda a másik típus
          if (out !== (cls === 'iadj' ? 'i-melléknév' : 'na-melléknév') || distractors(kana, cls, f).length !== 1 || !explain(kana, cls, f)) bad.push(`${kana} típus ${out}`);
          continue;
        }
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
    expect(buildable('たかい', 'iadj', 'type')).toBe(false); // V13.151: a melléknevek építhetők, a típuskérdés nem
    const b = buildOptions('のむ', 'u', 'nai', () => 0.5);
    expect(b.stems.map(x => `${x.col}:${x.kana}`)).toEqual(['a:のま', 'i:のみ', 'u:のむ', 'e:のめ', 'o:のも']);
    expect(b.stem).toBe('a');
    expect(b.suffix).toBe('ない');
    expect(b.suffixes).toHaveLength(5);
    expect(new Set(b.suffixes).size).toBe(5);
    expect(b.suffixes).toContain('ない');
    const r = buildOptions('たべる', 'ru', 'vol');
    expect(r.stems).toEqual([{ col: 'ru', kana: 'たべ', label: 'tő' }]);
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

describe('ragozás: V13.151 (a NihonCore Melléknév moduljából)', () => {
  it('udvarias alakok, a na-melléknév főnév előtt, a változatok', () => {
    const all = (kana, cls) => allowedForms(kana, cls).filter(f => f !== 'type').map(f => conjugate(kana, cls, f));
    expect(all('たかい', 'iadj')).toEqual(['たかくない', 'たかかった', 'たかくなかった', 'たかくて', 'たかいです', 'たかくないです', 'たかかったです', 'たかくなかったです']);
    expect(all('しずか', 'naadj')).toEqual(['しずかじゃない', 'しずかだった', 'しずかじゃなかった', 'しずかで', 'しずかです', 'しずかではありません', 'しずかでした', 'しずかではありませんでした', 'しずかな']);
    // az いい töve よ, de a jelen udvarias alak いいです
    expect(['pol', 'polneg', 'polpast'].map(f => conjugate('いい', 'iadj', f))).toEqual(['いいです', 'よくないです', 'よかったです']);
    expect(conjugate('かっこいい', 'iadj', 'polpastneg')).toBe('かっこよくなかったです');
    // főnév előtt csak a na-melléknév kap な-t
    expect(allowedForms('たかい', 'iadj')).not.toContain('mod');
    expect(conjugate('たかい', 'iadj', 'mod')).toBeNull();
    expect(accepted('しずか', 'naadj', 'polneg')).toEqual(['しずかではありません', 'しずかじゃありません', 'しずかじゃないです', 'しずかではないです']);
    expect(accepted('しずか', 'naadj', 'polpastneg')).toContain('しずかじゃなかったです');
    expect(accepted('たかい', 'iadj', 'polneg')).toEqual(['たかくないです', 'たかくありません']);
    expect(accepted('いい', 'iadj', 'polpastneg')).toEqual(['よくなかったです', 'よくありませんでした']);
    expect(explain('しずか', 'naadj', 'polneg')).toContain('じゃありません');
    expect(explain('しずか', 'naadj', 'mod')).toContain('しずかな + főnév');
    expect(explain('たかい', 'iadj', 'pol')).toContain('たかいです');
    expect(withKanji('静か', 'しずか', 'しずかではありません')).toBe('静かではありません');
    // a csapdák: a másik típus szabálya, ugyanannak a csoportnak a többi alakja; a változat nem csapda
    expect(distractors('たかい', 'iadj', 'polpast')).toContain('たかいでした');
    expect(distractors('きれい', 'naadj', 'polneg')).toEqual(expect.arrayContaining(['きれいくないです', 'きれくないです']));
    expect(distractors('きれい', 'naadj', 'polneg')).not.toContain('きれいじゃありません');
    expect(distractors('しずか', 'naadj', 'mod')).toEqual(expect.arrayContaining(['しずか', 'しずかの']));
    expect(distractors('たかい', 'iadj', 'polneg').every(d => !/^たか(くない|かった|くなかった|くて)$/.test(d))).toBe(true); // udvarias kérdésre nincs egyszerű alak
  });

  it('a típuskérdés: i- vagy na-melléknév?', () => {
    expect(conjugate('きれい', 'naadj', 'type')).toBe('na-melléknév');
    expect(accepted('おおきい', 'iadj', 'type')).toEqual(['i-melléknév']);
    expect(distractors('きれい', 'naadj', 'type')).toEqual(['i-melléknév']);
    expect(explain('きれい', 'naadj', 'type')).toContain('bár い-re végződik');
    expect(explain('たかい', 'iadj', 'type')).toContain('たかくない');
    expect(split('きれい', 'naadj', 'type')).toBeNull();
    expect(buildable('きれい', 'naadj', 'type')).toBe(false);
    expect(diagnose('きれい', 'naadj', 'type', 'i-melléknév')).toBeNull();
  });

  it('Építés: egy tő (az いい-nél kettő), a csapda a másik típus toldaléka', () => {
    expect(split('たかい', 'iadj', 'pol')).toEqual({ stem: 'たか', suffix: 'いです' });
    expect(split('いい', 'iadj', 'pol')).toEqual({ stem: 'い', suffix: 'いです' });
    expect(split('しずか', 'naadj', 'mod')).toEqual({ stem: 'しずか', suffix: 'な' });
    const b = buildOptions('たかい', 'iadj', 'polneg', () => 0.5);
    expect(b.stems).toEqual([{ col: 'adj', kana: 'たか', label: 'tő' }]);
    expect(b.suffixes).toHaveLength(5);
    expect(b.suffixes).toEqual(expect.arrayContaining(['くないです', 'ではありません']));
    expect(b.suffixes.filter(x => ['くない', 'かった'].includes(x))).toEqual([]); // ugyanabból a csoportból
    const ii = buildOptions('いい', 'iadj', 'past', () => 0.5);
    expect(ii.stems.map(x => `${x.col}:${x.kana}`)).toEqual(['i:い', 'yo:よ']);
    expect(ii.stem).toBe('yo');
    expect(buildOptions('いい', 'iadj', 'pol', () => 0.5).stem).toBe('i');
    const na = buildOptions('しずか', 'naadj', 'mod', () => 0.5);
    expect(na.stems).toEqual([{ col: 'na', kana: 'しずか', label: 'tő' }]);
    expect(na.suffixes).toEqual(expect.arrayContaining(['な', 'の']));
    expect(na.note).toContain('na-melléknév');
  });

  it('a melléknév-hibák felismerése', () => {
    const t = (kana, cls, form, given) => diagnose(kana, cls, form, given)?.title;
    expect(t('いい', 'iadj', 'polneg', 'いくないです')).toBe('いい-kivétel');
    expect(t('かっこいい', 'iadj', 'past', 'かっこいかった')).toBe('いい-kivétel');
    expect(t('しずか', 'naadj', 'mod', 'しずか')).toBe('Hiányzó な');
    expect(t('しずか', 'naadj', 'mod', 'しずかの')).toBe('Hiányzó な');
    expect(t('たかい', 'iadj', 'pol', 'たかい')).toBe('Hiányzó です');
    expect(t('たかい', 'iadj', 'polneg', 'たかくない')).toBe('Hiányzó です');
    expect(t('たかい', 'iadj', 'polpast', 'たかいでした')).toBe('Melléknév-tévesztés');
    expect(t('たかい', 'iadj', 'polneg', 'たかいじゃないです')).toBe('Melléknév-tévesztés');
    expect(t('しずか', 'naadj', 'polneg', 'しずかくないです')).toBe('Melléknév-tévesztés');
    expect(t('きれい', 'naadj', 'polpast', 'きれかったです')).toBe('Melléknév-tévesztés');
    expect(t('しずか', 'naadj', 'polneg', 'しずかでした')).toBe('Másik alak');
    expect(t('たかい', 'iadj', 'polpast', 'たかかったでした')).toBe('Rossz toldalék');
    expect(diagnose('しずか', 'naadj', 'polneg', 'しずかじゃありません')).toBeNull(); // elfogadott változat
  });

  it('az alapmelléknevek: 109 i- és 40 na-melléknév, minden alakjuk kana, van magyarázat és csapda', () => {
    expect(CORE_ADJECTIVES).toHaveLength(149);
    expect(CORE_ADJECTIVES.filter(a => a.cls === 'iadj')).toHaveLength(109);
    const bad = [];
    for (const a of CORE_ADJECTIVES) {
      if (!['iadj', 'naadj'].includes(a.cls) || (a.cls === 'iadj' && !a.kana.endsWith('い'))) bad.push(`${a.kana} osztály ${a.cls}`);
      if (!a.hu || !a.ex?.jp || !a.ex?.hu || !/^N[1-5]$/.test(a.level)) bad.push(`${a.kana} adat`);
      for (const f of allowedForms(a.kana, a.cls)) {
        if (f === 'type') continue;
        const out = conjugate(a.kana, a.cls, f);
        if (!out || !/^[ぁ-ゖー]+$/.test(out) || !explain(a.kana, a.cls, f) || distractors(a.kana, a.cls, f).length < 3 || !buildable(a.kana, a.cls, f)) bad.push(`${a.kana} ${f} ${out}`);
      }
    }
    expect(bad).toEqual([]);
    expect(conjugate('きもちいい', 'iadj', 'neg')).toBe('きもちよくない');
  });
});

describe('ragozás: az いい kivétele és a かわいい (V13.178)', () => {
  const FORMS = ['neg', 'past', 'pastneg', 'te', 'pol', 'polneg', 'polpast', 'polpastneg'];
  const all = kana => FORMS.map(f => conjugate(kana, 'iadj', f));

  it('a かわいい szabályos, az いい, a かっこいい és az きもちいい a よい tövéből ragozódik', () => {
    expect(all('かわいい')).toEqual(['かわいくない', 'かわいかった', 'かわいくなかった', 'かわいくて', 'かわいいです', 'かわいくないです', 'かわいかったです', 'かわいくなかったです']);
    expect(all('いい')).toEqual(['よくない', 'よかった', 'よくなかった', 'よくて', 'いいです', 'よくないです', 'よかったです', 'よくなかったです']);
    for (const head of ['かっこ', 'きもち']) expect(all(`${head}いい`)).toEqual(all('いい').map(x => head + x));
    expect(accepted('かわいい', 'iadj', 'polneg')).toEqual(['かわいくないです', 'かわいくありません']);
    expect(withKanji('可愛い', 'かわいい', conjugate('かわいい', 'iadj', 'neg'))).toBe('可愛くない');
  });

  it('a szótár és az alapmelléknevek minden いい végű szaváról kézi döntés van', () => {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext(readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../word_notes.js'), 'utf8') + '\nthis.W = WORD_NOTES;', ctx);
    const words = Object.entries(ctx.W).map(([entry, n]) => [conjBase(entry)?.base, n.pos]).filter(([k, pos]) => k && classify(k, pos) === 'iadj').map(([k]) => k);
    const ii = [...new Set([...words, ...CORE_ADJECTIVES.filter(a => a.cls === 'iadj').map(a => a.kana)])].filter(k => k.endsWith('いい'));
    // új szónál: いい-ből képzett (よくない), vagy szabályos, mint a かわいい (ekkor a motor isIi függvényét is bővíteni kell)
    expect(Object.fromEntries(ii.sort().map(k => [k, conjugate(k, 'iadj', 'neg')]))).toEqual({ いい: 'よくない', かっこいい: 'かっこよくない', かわいい: 'かわいくない', きもちいい: 'きもちよくない' });
  });

  it('a magyarázat, az Építés és a tő a かわいい szónál a szabályos i-melléknévé', () => {
    for (const f of FORMS) expect(explain('かわいい', 'iadj', f), f).not.toMatch(/よ/);
    expect(explain('かわいい', 'iadj', 'type')).toContain('かわいくない, かわいかった');
    expect(explain('かっこいい', 'iadj', 'neg')).toContain('Az いい töve よ');
    expect(split('かわいい', 'iadj', 'neg')).toEqual({ stem: 'かわい', suffix: 'くない' });
    for (const f of FORMS) {
      const b = buildOptions('かわいい', 'iadj', f, () => 0.5);
      expect(b.stems, f).toEqual([{ col: 'adj', kana: 'かわい', label: 'tő' }]);
      expect([b.stem, b.note]).toEqual(['adj', 'i-melléknév: az い elmarad']);
      expect(b.stems[0].kana + b.suffix).toBe(conjugate('かわいい', 'iadj', f));
    }
    expect(buildOptions('かっこいい', 'iadj', 'neg', () => 0.5).stems.map(x => x.kana)).toEqual(['かっこい', 'かっこよ']);
  });

  it('a helyes alak nem csapda; a かわよくない hibás válasz, a かわいくない nem kap hibajelzést', () => {
    for (const f of FORMS) {
      const d = distractors('かわいい', 'iadj', f), ok = accepted('かわいい', 'iadj', f);
      expect(d.filter(x => ok.includes(x)), f).toEqual([]);
      expect(d.length).toBeGreaterThanOrEqual(3);
      expect(diagnose('かわいい', 'iadj', f, ok[0])).toBeNull();
    }
    expect(diagnose('かわいい', 'iadj', 'neg', 'かわよくない')).toEqual({ title: 'Rossz tő', text: 'A toldalék jó (くない), a tő viszont かわい, nem かわよ.' });
    expect(distractors('かっこいい', 'iadj', 'neg')).toContain('かっこいくない');
  });
});
