// V13.144: a kvízek válaszgombjai (Gyakorlás, Lecke-zárás, ismétlés). A japán lehetőség lang="ja"-t kap
// (helyes betűkép és nagyobb betű), az egyetlen írásjegy (kandzsi, radikál) még nagyobbat; a magyar és
// az angol lehetőség marad sima gomb. Az attribútumok fix szövegek: a lehetőség szövege nem kerül beléjük.
import { describe, expect, it } from 'vitest';
import { optionAttrs } from '../../js/core/util.js';

describe('válaszgomb attribútumai', () => {
  it('magyar, angol, szám: sima gomb', () => {
    expect(optionAttrs('egyetemista, főiskolás')).toBe('class="opt-btn"');
    expect(optionAttrs('university student')).toBe('class="opt-btn"');
    expect(optionAttrs('12')).toBe('class="opt-btn"');
    expect(optionAttrs('')).toBe('class="opt-btn"');
    expect(optionAttrs(undefined)).toBe('class="opt-btn"');
  });

  it('kana, kandzsi, vegyes: lang="ja"; egy írásjegy: opt-char is', () => {
    expect(optionAttrs('しゅみ')).toBe('class="opt-btn" lang="ja"');
    expect(optionAttrs('スピーチコンテスト')).toBe('class="opt-btn" lang="ja"');
    expect(optionAttrs('お名前')).toBe('class="opt-btn" lang="ja"');
    expect(optionAttrs('ＣＤ・ディスク')).toBe('class="opt-btn" lang="ja"');
    expect(optionAttrs('一')).toBe('class="opt-btn opt-char" lang="ja"');
    expect(optionAttrs('徴')).toBe('class="opt-btn opt-char" lang="ja"');
    expect(optionAttrs('の')).toBe('class="opt-btn opt-char" lang="ja"');
  });

  it('a szöveg nem szivárog az attribútumba', () => {
    expect(optionAttrs('"><script>x</script>や')).toBe('class="opt-btn" lang="ja"');
  });
});
