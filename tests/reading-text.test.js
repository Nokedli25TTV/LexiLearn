// V13.176: az olvasmányok kana nézetének tagolása (js/reading/text.js) a pilot 16 regressziós esetével.
// A kana nézet szóközzel választja el a mondatrészeket: a partikula a szóhoz tapad, írásjel és idézőjel mellett
// nincs szóköz. Ahol a tapadás más szót adna (はは は ≠ ははは, ほん や ≠ ほんや), a build egyértelműsítő
// szóközt tesz (az index ks mezője); az olvasó ebből dolgozik, és az adatot nem módosítja.
import { describe, expect, it } from 'vitest';
import { kanaSplits, parseNote } from '../tools/reading-lib.mjs';
import { readSources } from '../tools/build-reading.mjs';
import { kanaText, kanjiView, lengthLabel, surf } from '../js/reading/text.js';

const units = s => s.split(/\s+/).filter(Boolean).map(tok => { const m = tok.match(/^(.*)\{(.+)\}$/); return m ? [m[1], m[2]] : tok; });
const spaced = w => kanaText(w, new Set(kanaSplits(w).map(x => x.i)));
const texts = readSources().map(x => x.t);
const byId = Object.fromEntries(texts.map(t => [t.id, t]));
const para = (id, c, p) => byId[id].chapters.find(x => x.id === c).paras.find(x => x.id === p).w;
const allParas = texts.flatMap(t => t.chapters.flatMap(c => c.paras.map(p => ({ where: `${t.id}/${c.id}/${p.id}`, w: p.w }))));

describe('kana nézet: kivételes és alapesetek', () => {
  it('わたしは: a témajelölő は a szóhoz tapad', () => {
    expect(spaced(units('わたし は がくせい です 。'))).toBe('わたしは がくせいです。');
  });
  it('がっこうに: a に a szóhoz tapad', () => {
    expect(spaced(units('あした がっこう に 行[い]きます{いく} 。'))).toBe('あした がっこうに いきます。');
  });
  it('はは は: három azonos kana helyett a partikula külön áll', () => {
    expect(spaced(units('はは は 、 やさしい 人[ひと] です 。'))).toBe('はは は、やさしい ひとです。');
    expect(spaced(para('n4-yama-no-ue-no-mise', 'c3', 'p3')).startsWith('「はは は、この てがみを ずっと おくりたかったんです。')).toBe(true);
  });
  it('ほん や: a 本屋 olvasat helyett a partikula külön áll', () => {
    expect(spaced(units('ほん や ノート を かいました{かう} 。'))).toBe('ほん や ノートを かいました。');
    expect(spaced(para('n4-yama-no-ue-no-mise', 'c2', 'p1'))).toBe('みせの なかは おもったより あかるくて、ふるい ほん や てがみが たくさん ありました。');
  });
  it('nincs fölösleges bontás: いままでは egyben marad', () => {
    expect(spaced(units('今[いま] まで は 、 しずか でした 。'))).toBe('いままでは、しずかでした。');
  });
  it('a hat lektorált szövegben pontosan két egyértelműsítés van (a ks tartalma)', () => {
    const ks = {};
    for (const t of texts.filter(x => x.format !== 2)) for (const c of t.chapters) for (const p of c.paras) {
      const s = kanaSplits(p.w).map(x => x.i);
      if (s.length) (ks[t.id] ||= {})[`${c.id}/${p.id}`] = s;
    }
    expect(ks).toEqual({ 'n4-yama-no-ue-no-mise': { 'c2/p1': [10], 'c3/p3': [2] } });
  });
  it('a ks nélkül nincs egyértelműsítés (az olvasó a listából dolgozik)', () => {
    expect(kanaText(para('n4-yama-no-ue-no-mise', 'c3', 'p3')).startsWith('「ははは、')).toBe(true);
  });
});

describe('kana nézet: az adat nem változik, a kandzsi nézet szóköz nélküli', () => {
  it('a tagolás nem módosítja a szóegységeket', () => {
    for (const { where, w } of allParas) {
      const before = JSON.stringify(w);
      spaced(w);
      expect(JSON.stringify(w), where).toBe(before);
    }
  });
  it('a kandzsi nézetben nincs szóköz', () => {
    for (const { where, w } of allParas) expect(/\s/.test(kanjiView(w.map(surf).join(''))), where).toBe(false);
  });
  it('a kana nézet a szóközök nélkül betűre egyezik a forrás kana alakjával', () => {
    for (const { where, w } of allParas) expect(spaced(w).replace(/ /g, ''), where).toBe(kanaText(w).replace(/ /g, ''));
  });
});

describe('kana nézet: írásjelek és idézőjelek', () => {
  it('a záró 」 után nincs szóköz, a következő mondatrész rögtön jön', () => {
    expect(spaced(para('n5-ame-no-hi', 'c1', 'p3'))).toBe('「かさが ないの？」マリアさんが ききました。こどもは ちいさい こえで「はい。」と いいました。');
  });
  it('két egymást követő idézet között nincs szóköz', () => {
    expect(spaced(units('「 はい 、 アンナ です 。 」 「 わたし は ゆい です 。 わたし も ここ で 食[た]べます{たべる} 。 」')))
      .toBe('「はい、アンナです。」「わたしは ゆいです。わたしも ここで たべます。」');
  });
  it('idézet, と, majd új mondat beszélővel; a 〜ても után a いい külön mondatrész', () => {
    expect(spaced(para('n5-atarashii-tomodachi', 'c1', 'p5')))
      .toBe('「はい、そうです。アンナです。」と こたえました。となりの がくせいは「わたしは ゆいです。いっしょに たべても いいですか。」と ききました。');
  });
  it('idézet után a と a záró jelhez tapad, utána szóköz', () => {
    expect(spaced(units('「 はい 。 」 と いいました{いう} 。'))).toBe('「はい。」と いいました。');
  });
  it('a teljes anyagban: írásjel és idézőjel mellett sosem áll szóköz', () => {
    for (const { where, w } of allParas) {
      const s = spaced(w);
      expect(/ [「『」』、。？！]|[「『」』、。？！] /.test(s), `${where}: ${s}`).toBe(false);
      expect(/^ | $| {2}/.test(s), `${where}: ${s}`).toBe(false);
    }
  });
  it('szám és számláló: a partikula hozzátapad', () => {
    expect(spaced(para('n5-pan-no-mise', 'c1', 'p2'))).toBe('みせは あさ しちじから よる しちじまでです。やすみは すいようびです。');
  });
});

describe('segédfüggvények', () => {
  it('a terjedelem címkéje: legfeljebb 120 szó Rövid, 300-ig Közepes, fölötte Hosszú', () => {
    expect([1, 120, 121, 300, 301].map(lengthLabel)).toEqual(['Rövid', 'Rövid', 'Közepes', 'Közepes', 'Hosszú']);
  });
  it('a jegyzet-formátum: fejléc, szómagyarázat, fejezet címmel, bekezdés szótári alakkal, fordítás', () => {
    const t = parseNote('@id x\n@type story\n@jlpt N5\n@title 雨[あめ]\n@titleHu Eső\n@lead L\n@gloss かさ = esernyő\n// megjegyzés\n# c1 | 雨[あめ] | Eső\np1: 雨[あめ] が ふっていました{ふる} 。\n= Esett\n= az eső.\n');
    expect(t.id).toBe('x');
    expect(t.gloss).toEqual({ かさ: 'esernyő' });
    expect(t.chapters[0]).toMatchObject({ id: 'c1', title: '雨[あめ]', titleHu: 'Eső' });
    expect(t.chapters[0].paras[0]).toEqual({ id: 'p1', w: ['雨[あめ]', 'が', ['ふっていました', 'ふる'], '。'], hu: 'Esett az eső.' });
    expect(() => parseNote('@id x\n# c1\nvalami\n')).toThrow(/Értelmezhetetlen/);
  });
});
