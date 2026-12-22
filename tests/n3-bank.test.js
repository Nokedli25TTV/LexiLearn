// @vitest-environment node
// V13.178: az N3 próbavizsga kérdésbankja (n3/bank.json; docs/N3-PROBAVIZSGA.md, V2). Itt ellenőrizzük, hogy:
//  - minden kérdés átmegy a gépi ellenőrzőn (tools/check-n3.mjs), és a fájl kötött alakú (egy kérdés egy sor);
//  - az A adag (szókincs) egy teljes vizsgarészhez elég: típusonként a kellő darab, minden célszó más;
//  - minden kérdésnek van sora az átnézési jegyzőkönyvben (docs/N3-ATNEZES-A.md), a mostani szövegéről, és a kulcs
//    nélküli újramegoldás válasza a kulcs: módosított kérdés új átnézés nélkül nem maradhat a bankban;
//  - az ellenőrző tényleg jelez: szándékosan elrontott kérdések, egyenként (mutációs próba);
//  - a feladatlap nem árulja el a kulcsot, és a parancs hibánál 1-es kóddal lép ki.
import { afterAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANK_FILE, TYPES, bankText, checkBank, fingerprint, loadBank, optionsOf, sheet, sheetOptions } from '../tools/check-n3.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bank = loadBank();
const byId = new Map(bank.items.map(q => [q.id, q]));

describe('a kérdésbank', () => {
  it('minden kérdés átmegy a gépi ellenőrzőn', () => {
    expect(checkBank(bank).errors).toEqual([]);
  });

  it('a fájl kötött alakú: egy kérdés egy sor', () => {
    expect(readFileSync(BANK_FILE, 'utf8')).toBe(bankText(bank));
  });

  it('A adag: típusonként a vizsga darabszáma (8, 6, 11, 5, 5), és 35 különböző célszó', () => {
    const { counts } = checkBank(bank);
    expect(counts).toEqual({ kanji_read: 8, orthography: 6, context: 11, paraphrase: 5, usage: 5 });
    for (const [t, { n }] of Object.entries(TYPES)) expect(counts[t], t).toBe(n);
    expect(new Set(bank.items.map(q => q.src)).size).toBe(35);
  });

  it('minden kérdés állapota lektoralatlan, amíg anyanyelvi lektor nem látta', () => {
    expect(bank.items.filter(q => q.status !== 'lektoralatlan').map(q => q.id)).toEqual([]);
  });
});

describe('az átnézési jegyzőkönyv (docs/N3-ATNEZES-A.md)', () => {
  const rows = readFileSync(path.join(ROOT, 'docs', 'N3-ATNEZES-A.md'), 'utf8').split('\n')
    .map(l => l.match(/^\| (n3-[a-z]{2}-\d{3}) \| `([0-9a-f]{8})` \| (.+?) \|/)).filter(Boolean)
    .map(([, id, print, answer]) => ({ id, print, answer }));

  it('minden kérdésnek pontosan egy sora van', () => {
    expect(rows.map(r => r.id).sort()).toEqual([...byId.keys()].sort());
  });

  it('a sor a kérdés mostani szövegéről szól, és az újramegoldás válasza a kulcs', () => {
    expect(rows.map(r => `${r.id} ${r.print} ${r.answer}`)).toEqual(rows.map(r => `${r.id} ${fingerprint(byId.get(r.id))} ${byId.get(r.id).a}`));
  });

  it('az ujjlenyomat a kérdés, a kulcs és a rossz válaszok bármely változására más lesz, a magyarázatéra nem', () => {
    const q = bank.items[0], print = fingerprint(q);
    expect(fingerprint({ ...q, jp: q.jp.replace('。', '？') })).not.toBe(print);
    expect(fingerprint({ ...q, a: 'びょうどー' })).not.toBe(print);
    expect(fingerprint({ ...q, wrong: [...q.wrong].reverse() })).not.toBe(print);
    expect(fingerprint({ ...q, hu: 'Más fordítás.' })).toBe(print);
  });
});

describe('az ellenőrző elkapja a hibát', () => {
  // Egy kérdés módosítva, a többi érintetlen
  const broken = (id, change) => {
    const copy = structuredClone(bank);
    const i = copy.items.findIndex(q => q.id === id);
    const q = copy.items[i];
    copy.items[i] = change(q) || q;
    return checkBank(copy).errors;
  };
  const set = patch => q => ({ ...q, ...patch });
  const jp = (from, to) => q => { if (!q.jp.includes(from)) throw new Error(`nincs ilyen rész: ${from}`); q.jp = q.jp.replace(from, to); };

  const CASES = [
    // alak
    ['hiányzó mező', 'n3-kr-001', q => { delete q.whyNot; }, /a mezők sora nem/],
    ['ismeretlen mező', 'n3-kr-001', q => { q.megjegyzes = 'x'; }, /a mezők sora nem/],
    ['ismeretlen feladattípus', 'n3-kr-001', set({ type: 'grammar_form' }), /ismeretlen feladattípus: grammar_form/],
    ['két rossz válasz', 'n3-kr-001', q => { q.wrong.pop(); }, /pontosan három elem kell: wrong/],
    ['két indoklás', 'n3-kr-001', q => { q.whyNot.pop(); }, /pontosan három elem kell: whyNot/],
    ['üres fordítás', 'n3-kr-001', set({ hu: '' }), /üres vagy hibás szöveg \(hu\)/],
    ['szóköz a válasz végén', 'n3-kr-001', set({ a: 'びょうどう ' }), /üres vagy hibás szöveg \(a\)/],
    ['felbontott ékezet (a másolt が két jelből áll)', 'n3-kr-006', set({ a: 'うたか\u3099って' }), /üres vagy hibás szöveg \(a\)/],
    // azonosító, állapot, célszó, szint
    ['ismétlődő azonosító', 'n3-kr-002', set({ id: 'n3-kr-001' }), /n3-kr-001: ismétlődő azonosító/],
    ['más típus betűjele', 'n3-kr-001', set({ id: 'n3-or-009' }), /az azonosító nem n3-kr-000 alakú/],
    ['ismeretlen állapot', 'n3-kr-001', set({ status: 'kesz' }), /ismeretlen állapot: kesz/],
    ['nem létező célszó', 'n3-ct-009', set({ src: 'ぐっすりん' }), /a célszó nincs a szókincsben/],
    ['hamis szint', 'n3-ct-009', set({ level: 'N4' }), /a célszó szintje nem N4/],
    ['N5-ös szint', 'n3-ct-009', set({ level: 'N5' }), /csak N3 vagy N4 lehet/],
    ['a célszó más szó', 'n3-ct-009', set({ src: 'ぎっしり' }), /a jó válasz nem a célszó/],
    ['ugyanaz a célszó kétszer egy típusban', 'n3-ct-009', set({ src: 'きつい' }), /már szerepel \(n3-ct-007\)/],
    // válaszok és mondatok
    ['a jó válasz a rosszak közt is ott van', 'n3-ct-009', q => { q.wrong[0] = q.a; }, /ismétlődő válasz/],
    ['kétszer ugyanaz az indoklás', 'n3-ct-009', q => { q.whyNot[1] = q.whyNot[0]; }, /ismétlődő indoklás/],
    ['ugyanaz a mondat két kérdésben', 'n3-pa-001', q => { q.jp = '駅で{偶然}、高校のときの友だちに会った。'; }, /ismétlődő mondat \(n3-kr-005\)/],
    ['túl rövid mondat', 'n3-kr-005', set({ jp: '{偶然}友だちに会った。' }), /a mondat hossza 10 jel, 15–35 kell/],
    ['túl hosszú mondat', 'n3-kr-005', q => { q.jp = '駅で' + q.jp.repeat(2).replace(/^(.*?。).*$/, '$1').replace('。', 'ので、うれしくて、いっしょに近くの店でコーヒーを飲んだ。'); }, /a mondat hossza \d+ jel, 15–35 kell/],
    ['mondatvég nélkül', 'n3-kr-005', jp('。', ''), /nem 。 vagy ？ jellel zárul/],
    // kandzsi és furigana
    ['N3 fölötti kandzsi furigana nélkül', 'n3-us-001', q => { q.wrong[0] = q.wrong[0].replace('[れいぞうこ]', ''); }, /N3 fölötti kandzsi furigana nélkül: 蔵/],
    ['fölösleges furigana', 'n3-kr-005', jp('友だち', '友[とも]だち'), /fölösleges furigana \(N5–N3 kandzsi\): 友\[とも\]/],
    ['rossz furigana', 'n3-us-001', q => { q.wrong[0] = q.wrong[0].replace('れいぞうこ', 'れいぞうき'); }, /a furigana nem vezethető le: 冷蔵庫\[れいぞうき\]/],
    ['rossz furigana a magyarázatban', 'n3-ct-009', q => { q.why = q.why.replace('ねむ', 'ねみ'); }, /a furigana nem vezethető le: 眠\[ねみ\]/],
    ['furigana kandzsi nélkül', 'n3-pa-004', jp('退屈[たいくつ]', '退屈た[いくつ]'), /hibás furigana-jelölés/],
    // magyar szöveg
    ['felkiáltójel', 'n3-kr-005', set({ hu: 'Véletlenül összefutottunk!' }), /gondolatjel, felkiáltójel vagy emodzsi/],
    ['gondolatjel az indoklásban', 'n3-kr-005', q => { q.whyNot[1] += ' — nem ごう.'; }, /gondolatjel, felkiáltójel vagy emodzsi/],
    ['nem záruló magyar mondat', 'n3-kr-005', q => { q.why = q.why.slice(0, -1); }, /nem mondatvéggel zárul/],
    ['japán szó a fordításban', 'n3-kr-005', set({ hu: 'Az állomáson 偶然 összefutottunk.' }), /tisztán magyar mondat legyen/],
    // olvasat
    ['két aláhúzott rész', 'n3-kr-005', jp('友だち', '{友}だち'), /pontosan egy aláhúzott rész kell/],
    ['nincs aláhúzott rész', 'n3-kr-005', jp('{偶然}', '偶然'), /pontosan egy aláhúzott rész kell/],
    ['kanás aláhúzott szó', 'n3-kr-005', jp('{偶然}', '{ぐうぜん}'), /kandzsival álljon, furigana nélkül/],
    ['kandzsis válasz', 'n3-kr-005', q => { q.wrong[0] = '偶せん'; }, /a válasz csak kana lehet/],
    ['a válasz végződése elárulja a kulcsot', 'n3-kr-006', q => { q.wrong[0] = 'うかがい'; }, /a válasz végződése nem az aláhúzott szóé \(って\)/],
    ['hibás kulcs', 'n3-kr-005', q => { [q.a, q.wrong[0]] = [q.wrong[0], q.a]; }, /az aláhúzott szó nem a célszó: 偶然 ぐうせん/],
    ['nem levezethető olvasat', 'n3-kr-005', set({ a: 'ぐうもん' }), /az olvasat nem vezethető le a kandzsikból/],
    ['a rossz válasz is a szó olvasata (避ける: よける, さける)', 'n3-kr-005',
      set({ jp: '台風が近いので、海の近くへ行くのを{避けて}いる。', a: 'さけて', wrong: ['よけて', 'かけて', 'あけて'], src: 'さける' }), /a szó elfogadott olvasata: よけて/],
    // írásmód
    ['kandzsis aláhúzott szó', 'n3-or-003', jp('{かんどう}', '{感どう}'), /csak kanával állhat/],
    ['kanás válasz', 'n3-or-003', q => { q.wrong[0] = 'かんどう'; }, /a válasz kandzsis alak legyen/],
    ['a válaszok végződése eltér', 'n3-or-006', q => { q.wrong[0] = '軽くて'; }, /a válaszok végződése nem egyforma/],
    ['a kulcs másképp olvasandó', 'n3-or-003', q => { [q.a, q.wrong[1]] = ['関心', q.a]; }, /a jó írásmód olvasata nem az aláhúzott szó/],
    ['a kulcs nem a célszó írásmódja', 'n3-or-003', q => { [q.a, q.wrong[0]] = [q.wrong[0], q.a]; }, /az aláhúzott szó nem a célszó: かんどう 感働/],
    ['a kandzsiadatban nem szereplő írásjegy', 'n3-or-005', q => { q.wrong[2] = '輔まえて'; }, /a kandzsi nincs a kandzsiadatban: 輔/],
    // hiányzó szó
    ['nincs hiány', 'n3-ct-009', jp('（　　）', ''), /pontosan egy hiány kell/],
    ['félszéles zárójel', 'n3-ct-009', jp('（　　）', '(　　)'), /pontosan egy hiány kell/],
    ['két hiány', 'n3-ct-009', jp('。', '（　　）。'), /pontosan egy hiány kell/],
    ['a válasz a mondatban is ott van', 'n3-ct-002', q => { q.wrong[0] = '旅行'; }, /a válasz a mondatban is szerepel: 旅行/],
    // rokon jelentés
    ['a válasz maga a célszó', 'n3-pa-003', q => { q.wrong[0] = '余りすぎて'; }, /a válasz magát a célszót tartalmazza/],
    ['más szó van aláhúzva', 'n3-pa-001', jp('{突然}止まった', '突然{止まった}'), /az aláhúzott rész nem a célszó/],
    // szóhasználat
    ['ragozott kérdezett szó', 'n3-us-001', set({ jp: '冷めた' }), /nem a célszó szótári alakja/],
    ['egy mondatból hiányzik a szó', 'n3-us-005', q => { q.wrong[2] = q.wrong[2].replace('満員', '全員'); }, /a szó nem pontosan egyszer szerepel/],
    // egyik kérdés elárulja a másikat
    ['az olvasat furiganában látszik', 'n3-pa-001', set({ jp: '{突然}、だれの意見も平等[びょうどう]に聞くことになった。' }), /n3-kr-001: a megoldása \(びょうどう\) látszik itt: n3-pa-001/],
    ['az olvasat kanával látszik', 'n3-us-003', q => { q.wrong[0] = 'このりんごは{x}'.replace('{x}', 'ぐうぜん、外国の出身で、とてもおいしい。'); }, /n3-kr-005: a megoldása \(ぐうぜん\) látszik itt: n3-us-003/],
    ['az írásmód látszik', 'n3-ct-010', jp('外が', '太陽が見えなくなり、外が'), /n3-or-001: a megoldása \(太陽\) látszik itt: n3-ct-010/],
    ['a szótári alak írásmódja látszik', 'n3-us-004', q => { q.a = q.a.replace('仕事のこと', '転ぶこと'); }, /n3-or-006: a megoldása \(転んで\) látszik itt: n3-us-004/]
  ];
  it.each(CASES)('%s', (_name, id, change, message) => {
    expect(broken(id, change).join('\n')).toMatch(message);
  });

  it('túl sok N4-es célszó: öt kérdésből egy lehet, kettő nem', () => {
    const n4 = (id, src, a) => copy => Object.assign(copy.items.find(q => q.id === id), { src, a, level: 'N4' });
    const one = structuredClone(bank), two = structuredClone(bank);
    // やっと és ねっしん a szókincsben N4-es
    n4('n3-pa-001', 'やっと', '急に')(one);
    n4('n3-pa-001', 'やっと', '急に')(two); n4('n3-pa-004', 'ねっしん', 'つまらなかった')(two);
    expect(checkBank(one).errors.join('\n')).not.toMatch(/túl sok N4-es/);
    expect(checkBank(two).errors.join('\n')).toMatch(/túl sok N4-es célszó \(paraphrase\): 2 \/ 5/);
  });

  it('szöveg, hanganyag és más felső szintű alak hiba, amíg nincs rá szabály', () => {
    expect(checkBank({ ...bank, texts: [{ id: 'n3-rs-001' }] }).errors).toEqual(['bank: szöveghez és hanganyaghoz még nincs ellenőrző szabály']);
    expect(checkBank({ items: bank.items }).errors).toEqual(['bank: a felső szint három lista: items, texts, audio']);
    expect(checkBank({ ...bank, items: [null] }).errors).toEqual(['1. kérdés: nem kérdés']);
  });
});

describe('a feladatlap és a parancs', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'n3-bank-'));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'tools', 'check-n3.mjs'), ...args], { encoding: 'utf8' });

  it('a feladatlapon minden válasz ott van, a kulcs nincs megjelölve és nem mindig ugyanott áll', () => {
    const text = sheet(bank.items);
    const places = new Set();
    for (const q of bank.items) {
      expect([...sheetOptions(q)].sort()).toEqual([...optionsOf(q)].sort());
      places.add(sheetOptions(q).indexOf(q.a));
      expect(text).not.toContain(q.hu);
      expect(text).not.toContain(q.why);
    }
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
  });

  it('hibátlan banknál 0, hibásnál 1 a kilépési kód, és a hiba olvasható', () => {
    const ok = run();
    expect([ok.status, ok.stderr]).toEqual([0, '']);
    expect(ok.stdout).toContain('hiba: 0');
    const file = path.join(tmp, 'bank.json');
    writeFileSync(file, bankText({ ...bank, items: [{ ...bank.items[0], hu: 'Hiba!' }] }));
    const bad = run(file);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('HIBA  n3-kr-001: gondolatjel, felkiáltójel vagy emodzsi: Hiba!');
    expect(run('--feladatlap').stdout.trim()).toBe(sheet(bank.items));
  });
});
