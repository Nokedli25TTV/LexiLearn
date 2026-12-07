// V13.153: a dátum és idő gyakorló motorja (js/datetime/engine.js) a NihonCore Dátum & Idő moduljának adatán. Az
// adat (10 kategória, 289 elem, egyedi olvasatok), a rendhagyó elemek hibás „szabályos” alakja (よんがつ, いちにち,
// いちふん, れいわいちねん, az adatból にじゅっさい), az elfogadott olvasatok (a második helyes olvasat, gépelésnél az
// adat romajija), a választós mód csapdái, az Építés részei és lehetőségei, a szabály mondata, a hiba felismerése
// (rendhagyó olvasat, másik hónap, másik kategória, hiányzó kis っ, hosszú hang, elírás), és minden elemre: négy
// különböző lehetőség, van magyarázat, a LexiLearn tipográfiájával.
import { describe, expect, it } from 'vitest';
import { DT_CATEGORIES, DT_ITEMS } from '../../js/datetime/data.js';
import { dtAccepted, dtArticleOf, dtBuildOptions, dtBuildParts, dtBuildable, dtDiagnose, dtExplain, dtItem, dtItemsIn, dtMatch, dtNaive, dtNumKana, dtOptions } from '../../js/datetime/engine.js';

const I = dtItem;
const seeded = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

describe('dátum és idő: az adat', () => {
  it('10 kategória, 289 elem; egyedi azonosítók és olvasatok; a NihonCore alapbeállítása', () => {
    expect(DT_CATEGORIES.map(c => c.id)).toEqual(['months', 'days', 'weekdays', 'times', 'hours24', 'minutes', 'years', 'relative', 'ages', 'durations']);
    expect(DT_CATEGORIES.map(c => dtItemsIn(c.id).length)).toEqual([12, 31, 7, 24, 21, 35, 37, 60, 14, 48]);
    expect(DT_ITEMS).toHaveLength(289);
    expect(DT_CATEGORIES.filter(c => c.on).map(c => c.id)).toEqual(['months', 'days', 'weekdays', 'times']);
    expect(new Set(DT_ITEMS.map(i => i.id)).size).toBe(289);
    const acc = DT_ITEMS.flatMap(dtAccepted);
    expect(new Set(acc).size).toBe(acc.length); // egy olvasat egyetlen elemé
    DT_ITEMS.forEach(i => {
      expect(i.kana).toMatch(/^[ぁ-ゖー]+$/);
      expect(i.romaji).toMatch(/^[a-z' ]+$/);
      expect(DT_CATEGORIES.some(c => c.id === i.cat)).toBe(true);
    });
    // a tipográfia a LexiLearné
    [...DT_CATEGORIES.map(c => c.hint), ...DT_ITEMS.map(i => i.hu)].forEach(t => expect(t).not.toMatch(/—|!|\.\.\./));
    expect(I('d1')).toMatchObject({ kanji: '1日', kana: 'ついたち', irregular: true, change: 'native' });
    expect(I('durh7').alt).toEqual({ kana: 'ななじかん', romaji: 'nanajikan' });
  });
});

describe('dátum és idő: olvasatok és a hibás „szabályos” alak', () => {
  it('a szám hangváltozás nélkül (1–99)', () => {
    expect([1, 4, 7, 9, 10, 14, 20, 24, 99].map(dtNumKana)).toEqual(['いち', 'よん', 'なな', 'きゅう', 'じゅう', 'じゅうよん', 'にじゅう', 'にじゅうよん', 'きゅうじゅうきゅう']);
    expect(dtNumKana(0)).toBeNull();
    expect(dtNumKana(100)).toBeNull();
  });

  it('a rendhagyó elemeknél; a szabályosnál és a második helyes olvasatúnál nincs', () => {
    const nv = id => dtNaive(I(id));
    expect(['m4', 'm7', 'm9', 'd1', 'd20', 'd24', 't4h', 't9', 'h24', 'min1', 'min3', 'min10'].map(nv))
      .toEqual(['よんがつ', 'なながつ', 'きゅうがつ', 'いちにち', 'にじゅうにち', 'にじゅうよんにち', 'よんじはん', 'きゅうじ', 'にじゅうよんじ', 'いちふん', 'さんふん', 'じゅうふん']);
    expect(['y_reiwa1', 'y_heisei1', 'y2024', 'age20', 'age1', 'durw1'].map(nv)).toEqual(['れいわいちねん', 'へいせいいちねん', 'にせんにじゅうよんねん', 'にじゅっさい', 'いちさい', 'いちしゅうかん']);
    expect(['m5', 'd11', 'wd_fri', 't5', 'min5', 'y2000', 'rel13', 'age2', 'durh7'].map(nv)).toEqual(Array(9).fill(null));
    DT_ITEMS.forEach(i => { const n = dtNaive(i); if (n) expect(dtAccepted(i)).not.toContain(n); });
  });

  it('elfogadott olvasat: a kana, a második helyes olvasat, gépelésnél az adat romajija (kinyoubi, nisen nen)', () => {
    expect(dtAccepted(I('durh7'))).toEqual(['しちじかん', 'ななじかん']);
    expect(dtMatch(I('durh7'), 'ななじかん')).toBe('ななじかん');
    expect(dtMatch(I('m4'), 'しがつ')).toBe('しがつ');
    expect(dtMatch(I('m4'), 'よんがつ', 'yongatsu')).toBeNull();
    expect(dtMatch(I('wd_fri'), 'きにょうび', 'kinyoubi')).toBe('きんようび'); // a romaji kanája きにょうび lenne
    expect(dtMatch(I('y2000'), 'にせんねん', 'Nisen Nen')).toBe('にせんねん');
    expect(dtMatch(I('dury7'), '', 'shichinenkan')).toBe('しちねんかん');
    expect(dtMatch(I('m4'), '')).toBeNull();
    expect(dtMatch(null, 'しがつ')).toBeNull();
  });

  it('a névelő a szám kiejtése szerint', () => {
    expect(['1月', '5時', '4月', '1900年', '11日', '令和元年', '50分', '10日'].map(dtArticleOf)).toEqual(['az', 'az', 'a', 'az', 'a', 'a', 'az', 'a']);
  });
});

describe('dátum és idő: választós és Építés', () => {
  it('a választós mód: a helyes olvasat, elöl a hibás „szabályos” alak, aztán a kategória más olvasatai', () => {
    const o = dtOptions(I('m4'), seeded());
    expect(o).toHaveLength(4);
    expect(o).toContain('しがつ');
    expect(o).toContain('よんがつ');
    expect(o.every(x => x.endsWith('がつ'))).toBe(true);
    // a második helyes olvasat nem csapda; az időtartamnál az azonos számlálójúak
    const d = dtOptions(I('durh7'), seeded());
    expect(d).toContain('しちじかん');
    expect(d).not.toContain('ななじかん');
    expect(d.every(x => x.endsWith('じかん'))).toBe(true);
    // relatív: előbb az azonos tövű (一時間半前), aztán az azonos toldalékúak (後); toldalék nélkül egymás közt
    const r = dtOptions(I('rel50'), seeded());
    expect(r).toContain('いちじかんはんまえ');
    expect(r.filter(x => x !== 'いちじかんはんまえ').every(x => x.endsWith('ご'))).toBe(true);
    expect(dtOptions(I('rel5'), seeded()).every(x => x.endsWith('ごろ'))).toBe(true);
  });

  it('Építés: a számrész és az egység; a nem építhetők', () => {
    expect(dtBuildParts(I('m4'))).toEqual({ a: 'し', b: 'がつ' });
    expect(dtBuildParts(I('min1'))).toEqual({ a: 'いっ', b: 'ぷん' });
    expect(dtBuildParts(I('min5'))).toEqual({ a: 'ご', b: 'ふん' });
    expect(dtBuildParts(I('wd_mon'))).toEqual({ a: 'げつ', b: 'ようび' });
    expect(dtBuildParts(I('age8'))).toEqual({ a: 'はっ', b: 'さい' });
    expect(dtBuildParts(I('durm8'))).toEqual({ a: 'はち', b: 'かげつ' });
    ['d1', 'd20', 'age20', 'y2000', 'y_reiwa1', 'rel1', 'rel13', 't4h', 'h_am6'].forEach(id => expect(dtBuildable(I(id))).toBe(false));
    expect(dtBuildOptions(I('d1'))).toBeNull();
    const counts = Object.fromEntries(DT_CATEGORIES.map(c => [c.id, dtItemsIn(c.id).filter(dtBuildable).length]));
    expect(counts).toEqual({ months: 12, days: 18, weekdays: 7, times: 12, hours24: 12, minutes: 35, years: 0, relative: 0, ages: 13, durations: 48 });
  });

  it('Építés lehetőségei: öt számrész (köztük a hibás alaké), négy egység; mindegyik különböző', () => {
    const m = dtBuildOptions(I('min1'), seeded());
    expect(m.a + m.b).toBe('いっぷん');
    expect(m.parts).toHaveLength(5);
    expect(m.parts).toContain('いっ');
    expect(m.parts).toContain('いち'); // いちふん számrésze
    expect(m.units).toHaveLength(4);
    expect(m.units).toContain('ぷん');
    expect(m.units).toContain('ふん');
    const h = dtBuildOptions(I('h19'), seeded());
    expect(h.parts).toContain('じゅうく');
    expect(h.parts).toContain('じゅうきゅう');
    DT_ITEMS.filter(dtBuildable).forEach(i => {
      const b = dtBuildOptions(i, seeded());
      expect(b.a + b.b).toBe(i.kana);
      expect(new Set(b.parts).size).toBe(b.parts.length);
      expect(b.parts.length).toBeGreaterThanOrEqual(3);
      expect(new Set(b.units).size).toBe(4);
      expect(b.parts).toContain(b.a);
      expect(b.units).toContain(b.b);
    });
  });
});

describe('dátum és idő: szabály és felismerés', () => {
  it('a szabály mondata', () => {
    expect(dtExplain(I('m4'))).toBe('4月: a 4月, a 7月 és a 9月 rendhagyó (し, しち, く): しがつ (nem よんがつ).');
    expect(dtExplain(I('d1'))).toBe('1日: az 1–10., a 14., a 20. és a 24. nap japán eredetű számnévvel: ついたち (nem いちにち).');
    expect(dtExplain(I('wd_fri'))).toBe('金曜日: 金 (arany) és 曜日 (ようび): きんようび.');
    expect(dtExplain(I('min3'))).toBe('3分: a ふ-ból ぷ lesz: さんぷん (nem さんふん).');
    expect(dtExplain(I('y_reiwa1'))).toBe('令和元年: a korszak első éve 元年 (がんねん): れいわがんねん (nem れいわいちねん).');
    expect(dtExplain(I('durh7'))).toBe('7時間: a 7 itt しち: しちじかん (a ななじかん is jó).');
    expect(dtExplain(I('rel1'))).toBe('～前 (まえ): ennyivel előtte, ezelőtt.');
    expect(dtExplain(I('rel13'))).toBe('今日: きょう, ma.');
    expect(dtExplain(I('rel60'))).toBe('午後: ごご, délután.'); // egy szó, nem „～後”
    expect(dtExplain(I('h_pm3'))).toMatch(/^午後3時: 午前 \(ごぜん\): délelőtt, 午後 \(ごご\): délután/);
  });

  it('a hibás válasz felismerése', () => {
    const d = (id, g) => dtDiagnose(I(id), g);
    expect(d('m4', 'よんがつ').title).toBe('Rendhagyó olvasat');
    expect(d('d14', 'じゅうよんにち').title).toBe('Rendhagyó olvasat');
    expect(d('m4', 'ごがつ')).toEqual({ title: 'Másik hónap', text: 'Ez az 5月 (május) olvasata. A 4月: しがつ.' });
    expect(d('y2000', 'にせんいちねん')).toEqual({ title: 'Másik év', text: 'Ez a 2001年 (2001) olvasata. A 2000年: にせんねん.' });
    expect(d('y_reiwa1', 'へいせいがんねん').text).toBe('Ez a 平成元年 (Heisei 1, 1989) olvasata. A 令和元年: れいわがんねん.'); // nincs zárójel a zárójelben
    expect(d('m4', 'よっか')).toEqual({ title: 'Másik kategória', text: 'Ez a 4日 (negyedike) olvasata, egy másik kategóriából (Napok). A 4月: しがつ.' });
    expect(d('min1', 'いぷん').title).toBe('Hiányzó kis っ');
    expect(d('t10', 'じゅじ').title).toBe('Hiányzó hosszú hang');
    expect(d('m4', 'しかつ').title).toBe('Majdnem');
    // a második helyes olvasat nem hiba; üres vagy idegen válasznál nincs felismerés
    expect(d('durh7', 'ななじかん')).toBeNull();
    expect(d('m4', 'しがつ')).toBeNull();
    expect(d('m4', '')).toBeNull();
    expect(d('m4', 'abc')).toBeNull();
  });

  it('minden elem: négy különböző lehetőség, van magyarázat, a naiv alak felismerése', () => {
    DT_ITEMS.forEach(i => {
      const o = dtOptions(i);
      expect(new Set(o).size).toBe(4);
      expect(o).toContain(i.kana);
      expect(o.filter(x => dtAccepted(i).includes(x))).toEqual([i.kana]);
      const ex = dtExplain(i);
      expect(ex.length).toBeGreaterThan(5);
      expect(ex).not.toMatch(/—|!|\.\.\.|undefined/);
      const n = dtNaive(i);
      if (n) expect(dtDiagnose(i, n).title).toBe('Rendhagyó olvasat');
    });
  });
});
