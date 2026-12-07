// V13.141: a nyelvtani gyakorlás keresője (js/features/grammar-match.js). A szerkezet mintáját megtalálja a
// saját példamondatában (ragozott alakban, furigana mögött is), hogy ott kihagyható vagy kiemelhető legyen.
// Az N3 minden szerkezete gyakorolható, a Dekiruból a mondatba nem illeszthető alapszerkezetek (A は B です,
// igecsoportok, て-alak) maradnak ki. V13.147: a több részes minta részei sorrendben, köztük szabad hellyel
// (～を ～ます, ～から ～まで); a jellemző rész a kulcs, az általános végződés magában nem találat.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { findPattern, patternForms, readingText, sentenceHtml } from '../../js/features/grammar-match.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['course_index.js', 'grammar_n3.js']) vm.runInContext(readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const DEKIRU = vm.runInContext('COURSE_INDEX', ctx).filter(l => !l.own); // V13.148: a leckék (az előkészítő nélkül)
const N3 = vm.runInContext('GRAMMAR_N3', ctx);
const practicable = p => { const f = patternForms(p.pattern); return p.ex.some(([ja]) => findPattern(ja, f)); };

describe('nyelvtani gyakorlás: a minta a példamondatban', () => {
  it('az N3 minden szerkezete gyakorolható, összesen legalább 330', () => {
    const n3Missing = N3.flatMap(t => t.points.filter(p => !practicable(p)).map(p => `${t.id}: ${p.pattern}`));
    expect(n3Missing).toEqual([]);
    const dekiru = DEKIRU.flatMap(g => g.points);
    const total = N3.reduce((n, t) => n + t.points.length, 0) + dekiru.filter(practicable).length;
    expect(total).toBeGreaterThanOrEqual(330);
  });

  it('ragozott alak, furigana, szóköz: a kihagyott rész a mondat jelein', () => {
    const at = (pattern, ja) => findPattern(ja, patternForms(pattern))?.text;
    expect(at('～最中[さいちゅう]に', '会議[かいぎ]の 最中[さいちゅう]に 電話[でんわ]が 鳴[な]りました。')).toBe('最中に');
    expect(at('～込[こ]む', '子供[こども]が プールに 飛[と]び込[こ]んだ。')).toBe('込ん');
    expect(at('～て しまいます', 'しゅくだいを ぜんぶ やって しまいました。')).toBe('て しまい');
    expect(at('～おそれがある', '台風[たいふう]が 上陸[じょうりく]する 恐[おそ]れが あります。')).toBe('恐れが あり'); // a kanás olvasaton át
    expect(at('～ものだから／～もので', '道[みち]が 混[こ]んで いた ものですから、 遅[おく]れて しまいました。')).toBe('ものですから');
    expect(at('～ふりをする', '彼[かれ]は 聞[き]こえない ふりを した。')).toBe('ふりを し');
    expect(at('～ので', 'ここに いる ので、 よんで ください。')).toBe('ので');
    expect(at('～最中[さいちゅう]に', 'きょうは あめです。')).toBeUndefined();
  });

  it('a helyőrzős alapszerkezet nem gyakorolható, a több részes mintában a jellemző rész az első', () => {
    expect(patternForms('A は B です')).toEqual([]);
    expect(patternForms('I. ・ II. ・ III. igecsoport')).toEqual([]);
    expect(patternForms('もう ～ません')[0]).toBe('もうません');
    expect(findPattern('もう おかねが ありません。', patternForms('もう ～ません')).text).toBe('もう');
  });

  it('a mondat HTML-je: üres hely, kiemelés, furigana; a felolvasás a kanát mondja', () => {
    const ja = '会議[かいぎ]の 最中[さいちゅう]に 電話[でんわ]が 鳴[な]りました。';
    const hit = findPattern(ja, patternForms('～最中[さいちゅう]に'));
    const blank = sentenceHtml(ja, hit, 'blank');
    expect(blank).toContain('class="gq-blank"');
    expect(blank).not.toContain('最中');
    expect(blank).toContain('<ruby>会議<rt>かいぎ</rt></ruby>');
    expect(sentenceHtml(ja, hit, 'mark')).toContain('<mark class="gq-mark"><ruby>最中<rt>さいちゅう</rt></ruby>に</mark>');
    expect(sentenceHtml(ja, hit, 'reveal')).toContain('gq-mark is-reveal');
    expect(readingText(ja)).toBe('かいぎの さいちゅうに でんわが なりました。');
  });

  it('V13.147: több részes minta sorozatként; kulcs a jellemző rész, a ます / ですか nem', () => {
    const hit = findPattern('なにを のみますか。', patternForms('～を ～ます'));
    expect(hit.segs.map(s => [s.text, s.key])).toEqual([['を', true], ['ます', false]]);
    expect(hit.text).toBe('を');
    const blank = sentenceHtml('なにを のみますか。', hit, 'blank');
    expect(blank.match(/gq-blank/g)).toHaveLength(1);
    expect(blank).toContain('のみますか');
    expect(sentenceHtml('なにを のみますか。', hit, 'mark').match(/<mark/g)).toHaveLength(2);
    // a partikula a hozzá tartozó szóé (でんしゃで: a második で), ragozott ます (ました) is jó
    const de = findPattern('でんしゃで がっこうへ いきました。', patternForms('～で ～ます'));
    expect(de.segs.map(s => s.text)).toEqual(['で', 'ました']);
    expect(sentenceHtml('でんしゃで がっこうへ いきました。', de, 'blank')).toMatch(/^でんしゃ<span class="gq-blank"/);
    // mindkét rész kulcs: két üres hely
    const kara = findPattern('えきから がっこうまで ごふんです。', patternForms('～から ～まで'));
    expect(kara.segs.map(s => [s.text, s.key])).toEqual([['から', true], ['まで', true]]);
    expect(sentenceHtml('えきから がっこうまで ごふんです。', kara, 'blank').match(/gq-blank/g)).toHaveLength(2);
    // ismétlődő partikula; a mondatvégi か (いますか。) nem egy beágyazott kérdés tagja
    expect(findPattern('にくも さかなも すきです。', patternForms('～も ～も')).segs.map(s => s.text)).toEqual(['も', 'も']);
    expect(findPattern('ほんとうか うそか わかりません。', patternForms('～か ～か'))).not.toBeNull();
    expect(findPattern('なんじに はじまるか しって いますか。', patternForms('～か ～か'))).toBeNull();
  });

  it('V13.147: az általános végződés magában nem találat egy jellemzőbb mintához', () => {
    expect(findPattern('はい、そうです。', patternForms('～ですか'))).toBeNull(); // a válasz です-je nem kérdés
    expect(findPattern('りょうりの ほんです。', patternForms('なんの／どこの ～ですか'))).toBeNull();
    expect(findPattern('あさ パンと たまごを たべます。', patternForms('～を ～ます')).form).toBe('を…ます');
    expect(findPattern('あした がっこうへ いきます。', patternForms('～ます／～ません／～ました／～ませんでした')).text).toBe('ます');
  });
});
