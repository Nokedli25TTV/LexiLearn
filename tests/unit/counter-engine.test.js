// V13.152: a számlálók gyakorló motorja (js/counter/engine.js) a NihonCore Számláló moduljának adatán. Az olvasatok
// és a hangváltozások, az elfogadott változatok (じっぽん, ななにん) és a további számláló (ペン: 本 vagy つ), az
// írott alak, a naiv szabályos alak, a választós mód csapdái (a tárgy egyetlen elfogadott olvasata sem csapda), a
// hiba felismerése (hangváltozás, zöngésülés, japán számnév, よ-alak, hiányzó kis っ és p-hang, 3階 / 3回, másik
// számláló, másik szám, elírás), és minden tárgy minden számára: négy különböző lehetőség, és van magyarázat.
// Hibajavítás (BUG-001, BUG-002): a válasz értelmezése a használt számlálóval (interpretAnswer, attemptedCounter),
// és a felismerés a használt számlálóhoz mérve (diagnose target-tel); nélküle a működés a korábbi.
import { describe, expect, it } from 'vitest';
import { CATEGORIES, COUNTERS, ITEMS } from '../../js/counter/data.js';
import { NUMS, accepted, acceptedFor, attemptedCounter, counterMistake, counterOk, diagnose, explainChange, interpretAnswer, irregular, itemsOf, naive, options, reading, written } from '../../js/counter/engine.js';

const item = id => ITEMS.find(i => i.id === id);
const seq = vals => { let i = 0; return () => vals[i++ % vals.length]; };

describe('számlálók: az adat', () => {
  it('12 számláló, 5 kategória, 102 tárgy; minden számlálónak van tárgya és kategóriája', () => {
    expect(COUNTERS).toHaveLength(12);
    expect(CATEGORIES).toHaveLength(5);
    expect(ITEMS).toHaveLength(102);
    const inCats = CATEGORIES.flatMap(k => k.counters);
    expect([...inCats].sort()).toEqual(COUNTERS.map(c => c.id).sort());
    COUNTERS.forEach(c => {
      expect(itemsOf(c.id).length).toBeGreaterThan(0);
      expect(NUMS.every(n => /^[ぁ-ゖー]+$/.test(reading(c.id, n)))).toBe(true);
      expect(c.desc).not.toMatch(/—/);
    });
    expect(new Set(ITEMS.map(i => i.id)).size).toBe(ITEMS.length);
    expect(ITEMS.every(i => counterOk(i, i.primary) && (i.alt || []).every(a => COUNTERS.some(c => c.id === a)))).toBe(true);
  });
});

describe('számlálók: a motor', () => {
  it('olvasatok és hangváltozások', () => {
    expect(NUMS.map(n => reading('hon', n))).toEqual(['いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん', 'ろっぽん', 'ななほん', 'はっぽん', 'きゅうほん', 'じゅっぽん']);
    expect(NUMS.map(n => reading('tsu', n))).toEqual(['ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ', 'とお']);
    expect([reading('nin', 1), reading('nin', 2), reading('nin', 4)]).toEqual(['ひとり', 'ふたり', 'よにん']);
    expect([reading('kai_floor', 3), reading('kai_times', 3), reading('soku', 3), reading('hai', 3)]).toEqual(['さんがい', 'さんかい', 'さんぞく', 'さんばい']);
    expect(NUMS.filter(n => irregular('mai', n))).toEqual([]);
    expect(NUMS.filter(n => irregular('hon', n))).toEqual([1, 3, 6, 8, 10]);
    expect(irregular('kai_times', 3)).toBe(false);
  });

  it('elfogadott változatok és a további számláló', () => {
    expect(accepted('hon', 10)).toEqual(['じゅっぽん', 'じっぽん']);
    expect(accepted('nin', 7)).toEqual(['しちにん', 'ななにん']);
    expect(accepted('mai', 10)).toEqual(['じゅうまい']);
    const pen = item('pen');
    expect(pen.primary).toBe('hon');
    expect([...acceptedFor(pen, 3)]).toEqual([['さんぼん', 'hon'], ['みっつ', 'tsu']]);
    expect(counterOk(pen, 'tsu')).toBe(true);
    expect(counterOk(pen, 'mai')).toBe(false);
  });

  it('írott alak és a naiv szabályos alak', () => {
    expect([written('hon', 3), written('nin', 1), written('tsu', 3), written('tsu', 10)]).toEqual(['3本', '1人', '三つ', '十']);
    expect([naive('hon', 1), naive('hon', 3), naive('nin', 4), naive('tsu', 1), naive('nin', 1)]).toEqual(['いちほん', 'さんほん', 'よんにん', 'いちつ', 'いちにん']);
    expect(naive('mai', 3)).toBeNull(); // szabályos: nincs naiv csapda
  });

  it('a hangváltozás magyarázata', () => {
    expect(explainChange('hon', 1)).toBe('1本: a szám vége kis っ lesz, és a h-ból p (いっぽん, nem いちほん).');
    expect(explainChange('satsu', 8)).toBe('8冊: a szám vége kis っ lesz, a számláló hangja megkettőződik (はっさつ, nem はちさつ).');
    expect(explainChange('hon', 3)).toBe('3本: zöngésül, a h-ból b lesz (さんぼん).');
    expect(explainChange('kai_floor', 3)).toContain('A 3回 (alkalom) viszont さんかい.');
    expect(explainChange('nin', 2)).toContain('ひとり, ふたり');
    expect(explainChange('tsu', 3)).toContain('三つ: みっつ');
    expect(explainChange('nin', 4)).toBe('4人: a 4 itt よ, nem よん (よにん).');
    expect(explainChange('mai', 3)).toBe('3枚: szabályos, a szám és a számláló egyszerűen egymás után (さんまい).');
  });

  it('választós mód: a helyes olvasat és három csapda (a naiv alak, másik szám, másik számláló)', () => {
    const pencil = item('enpitsu');
    const opts = options(pencil, 3, seq([0.1, 0.5, 0.9, 0.3, 0.7]));
    expect(opts).toHaveLength(4);
    expect(opts).toContain('さんぼん');
    expect(opts).toContain('さんほん'); // a naiv alak
    expect(opts).not.toContain('みっつ'); // a ceruza つ-val is jó: nem csapda
    // a つ-s tárgynál a naiv alak (につ), a つ másik száma, és a 枚 (vagy a 本)
    const apple = item('ringo');
    const a = options(apple, 2, seq([0.2, 0.6]));
    expect(a).toContain('ふたつ');
    expect(a).toContain('につ');
    expect(a.filter(o => ['にまい', 'にほん'].includes(o))).toHaveLength(1);
  });

  it('a hiba felismerése', () => {
    const pencil = item('enpitsu');
    expect(diagnose(pencil, 3, 'さんぼん')).toBeNull();
    expect(diagnose(pencil, 3, 'みっつ')).toBeNull(); // elfogadott további számláló
    expect(diagnose(pencil, 1, 'いちほん').title).toBe('Hangváltozás');
    expect(diagnose(pencil, 3, 'さんほん').title).toBe('Zöngésülés');
    expect(diagnose(pencil, 1, 'いぽん').title).toBe('Hiányzó kis っ');
    expect(diagnose(pencil, 1, 'いっほん').title).toBe('Hiányzó p-hang');
    expect(diagnose(pencil, 3, 'さんまい')).toEqual({ title: 'Másik számláló', text: 'Ez a 枚 számlálóval mondott alak. A ceruza számlálója 本: hosszú, vékony tárgyak.' });
    expect(diagnose(pencil, 3, 'よんほん')).toEqual({ title: 'Másik szám', text: 'Ez a 4 olvasata (4本). A 3: さんぼん.' });
    expect(diagnose(pencil, 5, 'いっぽん').text).toBe('Ez az 1 olvasata (1本). Az 5: ごほん.');
    expect(diagnose(pencil, 6, 'ろくぽん').title).toBe('Majdnem');
    expect(diagnose(pencil, 3, 'xyz')).toBeNull();
    const person = ITEMS.find(i => i.primary === 'nin');
    expect(diagnose(person, 1, 'いちにん').title).toBe('Japán számnév');
    expect(diagnose(person, 4, 'よんにん').title).toBe('よ-alak');
    const floor = ITEMS.find(i => i.primary === 'kai_floor');
    const times = ITEMS.find(i => i.primary === 'kai_times');
    expect(diagnose(floor, 3, 'さんかい').title).toBe('Zöngésülés');
    expect(diagnose(times, 3, 'さんがい').title).toBe('Nincs zöngésülés');
  });

  it('két lépés: a rossz számláló', () => {
    expect(counterMistake(item('enpitsu'), 'mai')).toEqual({ title: 'Rossz számláló', text: 'A ceruza számlálója 本, nem 枚. 本: hosszú, vékony tárgyak.' });
    expect(counterMistake(item('enpitsu'), 'tsu')).toBeNull();
    expect(counterMistake(item('ringo'), 'ko').text).toMatch(/^Az alma számlálója つ, nem 個\./);
  });

  it('minden tárgy minden számára: négy különböző lehetőség, egy elfogadott, és van magyarázat', () => {
    ITEMS.forEach(it => NUMS.forEach(n => {
      const opts = options(it, n);
      expect(new Set(opts).size).toBe(4);
      expect(opts.filter(o => acceptedFor(it, n).has(o))).toEqual([reading(it.primary, n)]);
      expect(explainChange(it.primary, n)).toBeTruthy();
      opts.filter(o => o !== reading(it.primary, n)).forEach(o => expect(diagnose(it, n, o)).not.toBeNull());
    }));
  });

  it('a válasz értelmezése: a használt számláló (BUG-001, BUG-002)', () => {
    const pen = item('pen');
    // két lépés: a választott számláló, ha illik a tárgyhoz; az olvasatnak az övének kell lennie
    expect(interpretAnswer(pen, 3, 'みっつ', { chosen: 'tsu' })).toEqual({ cid: 'tsu', ok: true, right: 'みっつ', target: 'tsu', wrongCounter: null });
    expect(interpretAnswer(pen, 3, 'いちつ', { chosen: 'tsu' })).toEqual({ cid: 'tsu', ok: false, right: 'みっつ', target: 'tsu', wrongCounter: null });
    expect(interpretAnswer(pen, 3, 'さんぼん', { chosen: 'hon' })).toEqual({ cid: 'hon', ok: true, right: 'さんぼん', target: 'hon', wrongCounter: null });
    expect(interpretAnswer(pen, 3, 'さんぼん', { chosen: 'tsu' })).toMatchObject({ cid: 'tsu', ok: false, right: 'みっつ' });
    expect(interpretAnswer(pen, 3, 'さんまい', { chosen: 'mai' })).toEqual({ cid: 'hon', ok: false, right: 'さんぼん', target: null, wrongCounter: 'mai' });
    // gépelés, választós: a beírt alakból
    expect(interpretAnswer(pen, 3, 'さんぼん')).toEqual({ cid: 'hon', ok: true, right: 'さんぼん', target: null, wrongCounter: null });
    expect(interpretAnswer(pen, 3, 'みっつ')).toEqual({ cid: 'tsu', ok: true, right: 'みっつ', target: 'tsu', wrongCounter: null });
    expect(interpretAnswer(pen, 10, 'じっぽん')).toMatchObject({ cid: 'hon', ok: true, right: 'じゅっぽん' });
    expect(interpretAnswer(pen, 3, '')).toMatchObject({ cid: 'hon', ok: false });
    // a választósnál csak a lehetőségek közti számlálók jönnek szóba
    expect(interpretAnswer(pen, 3, 'みっつ', { among: ['hon'] })).toMatchObject({ cid: 'hon', ok: false });
  });

  it('a hibás válasz melyik számlálóval készült', () => {
    const pen = item('pen');
    expect(['さんほん', 'いちほん', 'にほん', 'さんまい', 'さんぼ', 'xyz', ''].map(g => attemptedCounter(pen, 3, g))).toEqual(['hon', 'hon', 'hon', 'hon', 'hon', 'hon', 'hon']);
    expect(['さんつ', 'ひとつ', 'いちつ', 'みつ'].map(g => attemptedCounter(pen, 3, g))).toEqual(['tsu', 'tsu', 'tsu', 'tsu']);
    expect(attemptedCounter(item('enpitsu'), 3, 'みっつ', ['hon'])).toBe('hon');
    expect(attemptedCounter(item('ringo'), 3, 'さんぼん')).toBe('tsu'); // további számláló nélkül mindig az elsődleges
  });

  it('a felismerés a használt számlálóhoz mérve; nélküle változatlan', () => {
    const pen = item('pen');
    expect(diagnose(pen, 3, 'いちつ', 'tsu')).toBeNull();
    expect(diagnose(pen, 3, 'みっつ', 'tsu')).toBeNull();
    expect(diagnose(pen, 3, 'さんつ', 'tsu')).toEqual({ title: 'Japán számnév', text: explainChange('tsu', 3) });
    expect(diagnose(pen, 3, 'みつ', 'tsu')).toEqual({ title: 'Hiányzó kis っ', text: explainChange('tsu', 3) });
    expect(diagnose(pen, 3, 'ひとつ', 'tsu')).toEqual({ title: 'Másik szám', text: 'Ez az 1 olvasata (一つ). A 3: みっつ.' });
    expect(diagnose(pen, 3, 'さんまい', 'tsu')).toEqual({ title: 'Másik számláló', text: 'Ez a 枚 számlálóval mondott alak. A つ számlálóval: みっつ.' });
    // a választott és a beírt számláló eltér (mindkettő jó lenne a tárgyhoz)
    expect(diagnose(pen, 3, 'みっつ', 'hon')).toEqual({ title: 'Másik számláló', text: 'Ez a つ számlálóval mondott alak. A 本 számlálóval: さんぼん.' });
    expect(diagnose(pen, 3, 'さんぼん', 'tsu')).toEqual({ title: 'Másik számláló', text: 'Ez a 本 számlálóval mondott alak. A つ számlálóval: みっつ.' });
    // az elsődleges számlálóval mérve a szöveg a korábbi
    expect(diagnose(pen, 3, 'さんまい', 'hon')).toEqual(diagnose(pen, 3, 'さんまい'));
    expect(diagnose(pen, 3, 'さんまい').text).toBe('Ez a 枚 számlálóval mondott alak. A toll számlálója 本: hosszú, vékony tárgyak.');
    expect(diagnose(pen, 3, 'みっつ')).toBeNull(); // választás nélkül a további számláló olvasata jó
    // minden tárgy minden további számlálójával: a helyes olvasat nem hiba, a naiv alak a változás fajtájával
    ITEMS.filter(it => it.alt).forEach(it => it.alt.forEach(cid => NUMS.forEach(n => {
      expect(diagnose(it, n, reading(cid, n), cid)).toBeNull();
      const nv = naive(cid, n);
      if (nv) expect(diagnose(it, n, nv, cid)).toMatchObject({ text: explainChange(cid, n) });
      expect(interpretAnswer(it, n, reading(cid, n))).toMatchObject({ cid, ok: true });
    })));
  });
});
