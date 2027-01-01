// @vitest-environment node
// V13.178: az N3 próbavizsga kérdésbankja (n3/bank.json; docs/N3-PROBAVIZSGA.md, V2). Itt ellenőrizzük, hogy:
//  - minden kérdés átmegy a gépi ellenőrzőn (tools/check-n3.mjs), és a fájl kötött alakú (egy kérdés egy sor);
//  - az A adag (szókincs), a B adag (nyelvtan), a C adag (olvasás) és a D adag (hallás) egy-egy teljes vizsgarészhez
//    elég: típusonként a kellő darab, minden célszó, célszerkezet, szöveg és hanganyag más;
//  - minden kérdésnek van sora az adagja átnézési jegyzőkönyvében (docs/N3-ATNEZES-A.md, -B.md, -C.md, -D.md), a mostani
//    szövegéről, és a kulcs nélküli újramegoldás válasza a kulcs: módosított kérdés új átnézés nélkül nem maradhat a bankban;
//  - az ellenőrző tényleg jelez: szándékosan elrontott kérdések, egyenként (mutációs próba);
//  - a feladatlap nem árulja el a kulcsot, és a parancs hibánál 1-es kóddal lép ki.
import { afterAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANK_FILE, FOCUS, REPLY_ASK, SLOTS, TYPES, bankText, checkBank, fingerprint, loadBank, optionsOf, sentencesOf, sheet, sheetOptions } from '../tools/check-n3.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bank = loadBank();
const byId = new Map(bank.items.map(q => [q.id, q]));
const isGrammar = q => !!TYPES[q.type].grammar;
const isReading = q => q.type.startsWith('read_');
const isListening = q => q.type.startsWith('listen_');
const isWord = q => !isGrammar(q) && !isReading(q) && !isListening(q);

describe('a kérdésbank', () => {
  it('minden kérdés átmegy a gépi ellenőrzőn', () => {
    expect(checkBank(bank).errors).toEqual([]);
  });

  it('a fájl kötött alakú: egy kérdés egy sor', () => {
    expect(readFileSync(BANK_FILE, 'utf8')).toBe(bankText(bank));
  });

  it('típusonként a vizsga darabszáma: A adag 8, 6, 11, 5, 5, B adag 13, 5, 5, C adag 4, 6, 4, 2, D adag 6, 6, 3, 4, 9', () => {
    const { counts } = checkBank(bank);
    expect(counts).toEqual({ kanji_read: 8, orthography: 6, context: 11, paraphrase: 5, usage: 5, grammar_form: 13, grammar_order: 5, grammar_text: 5, read_short: 4, read_medium: 6, read_long: 4, read_info: 2, listen_task: 6, listen_point: 6, listen_gist: 3, listen_say: 4, listen_reply: 9 });
    expect(bank.items).toHaveLength(102);
    for (const [t, { n }] of Object.entries(TYPES)) expect(counts[t], t).toBe(n);
  });

  it('35 különböző célszó és 23 különböző célszerkezet', () => {
    expect(new Set(bank.items.filter(isWord).map(q => q.src)).size).toBe(35);
    expect(new Set(bank.items.filter(isGrammar).map(q => q.src)).size).toBe(23);
  });

  it('a szövegek és a kérdéseik: B adag egy szöveg öt hiánnyal, C adag nyolc szöveg 4 × 1, 2 × 3, 4 és 2 kérdéssel', () => {
    const own = id => bank.items.filter(q => q.text === id).map(q => q.id);
    const TEXTS = { 'n3-gt-001': 5, 'n3-rs-001': 1, 'n3-rs-002': 1, 'n3-rs-003': 1, 'n3-rs-004': 1, 'n3-rm-001': 3, 'n3-rm-002': 3, 'n3-rl-001': 4, 'n3-ri-001': 2 };
    expect(bank.texts.map(t => t.id)).toEqual(Object.keys(TEXTS));
    for (const [id, n] of Object.entries(TEXTS)) expect(own(id)).toEqual([...Array(n).keys()].map(i => `${id}-${i + 1}`));
  });

  it('C adag: minden kérdésnél meg van jelölve, mire kérdez, és hol a bizonyíték a szövegben', () => {
    const reading = bank.items.filter(isReading);
    expect(reading).toHaveLength(16);
    expect(new Set(reading.map(q => q.focus))).toEqual(new Set(FOCUS));
    for (const q of reading) {
      const { text } = bank.texts.find(t => t.id === q.text);
      expect(q.from.map(n => typeof (text[n - 1].jp || text[n - 1].rows)), q.id).not.toContain('undefined');
    }
  });

  it('D adag: 28 hanganyag, mindegyikhez egy kérdés; az első három típusnál négy, az utolsó kettőnél három válasz', () => {
    const listening = bank.items.filter(isListening);
    expect(listening.map(q => q.audio)).toEqual(bank.audio.map(t => t.id));
    expect(new Set(bank.audio.map(t => t.id)).size).toBe(28);
    const options = Object.fromEntries(listening.map(q => [q.type, []]));
    for (const q of listening) { options[q.type].push(optionsOf(q).length); expect(q.whyNot, q.id).toHaveLength(q.wrong.length); }
    expect(Object.entries(options).map(([type, n]) => [type, [...new Set(n)]])).toEqual([['listen_task', [4]], ['listen_point', [4]], ['listen_gist', [4]], ['listen_say', [3]], ['listen_reply', [3]]]);
  });

  it('D adag: minden elhangzó sornak beszélője, japán szövege és fordítása van, és a bizonyíték létező sorra mutat', () => {
    for (const t of bank.audio) {
      for (const l of t.lines || []) { expect(['f', 'm'], t.id).toContain(l.who); expect(l.jp, t.id).toMatch(/[。？]$/); expect(l.hu, t.id).toBeTruthy(); }
      expect(!!t.scene, t.id).toBe(!!t.sceneHu);
    }
    for (const q of bank.items.filter(q => isListening(q) && q.from)) for (const n of q.from) expect(bank.audio.find(t => t.id === q.audio).lines[n - 1], q.id).toBeTruthy();
  });

  it('D adag: a férfi és a női hang aránya kiegyenlített, a rövid feladatokban mindig a másik beszélő válaszol', () => {
    const reply = bank.items.filter(q => q.type === 'listen_reply');
    for (const q of reply) expect(bank.audio.find(t => t.id === q.audio).lines[0].who, q.id).not.toBe(q.voice);
    for (const list of [reply, bank.items.filter(q => q.type === 'listen_say')]) {
      const women = list.filter(q => q.voice === 'f').length;
      expect(Math.abs(list.length - 2 * women)).toBeLessThanOrEqual(1);
    }
  });

  it('minden kérdés állapota lektoralatlan, amíg anyanyelvi lektor nem látta', () => {
    expect(bank.items.filter(q => q.status !== 'lektoralatlan').map(q => q.id)).toEqual([]);
  });
});

describe('az átnézési jegyzőkönyvek (docs/N3-ATNEZES-A.md, -B.md, -C.md, -D.md)', () => {
  const rowsOf = file => readFileSync(path.join(ROOT, 'docs', file), 'utf8').split('\n')
    .map(l => l.match(/^\| (n3-[a-z]{2}-\d{3}(?:-\d)?) \| `([0-9a-f]{8})` \| (.+?) \|/)).filter(Boolean)
    .map(([, id, print, answer]) => ({ id, print, answer }));

  it.each([
    ['N3-ATNEZES-A.md', isWord],
    ['N3-ATNEZES-B.md', isGrammar],
    ['N3-ATNEZES-C.md', isReading],
    ['N3-ATNEZES-D.md', isListening]
  ])('%s: az adag minden kérdésének pontosan egy sora van, a mostani szövegéről, és az újramegoldás válasza a kulcs', (file, mine) => {
    const rows = rowsOf(file);
    expect(rows.map(r => r.id).sort()).toEqual(bank.items.filter(mine).map(q => q.id).sort());
    expect(rows.map(r => `${r.id} ${r.print} ${r.answer}`)).toEqual(rows.map(r => `${r.id} ${fingerprint(byId.get(r.id), bank.texts, bank.audio)} ${byId.get(r.id).a}`));
  });

  it('az ujjlenyomat a kérdés, a kulcs és a rossz válaszok bármely változására más lesz, a magyarázatéra nem', () => {
    const q = bank.items[0], print = fingerprint(q);
    expect(fingerprint({ ...q, jp: q.jp.replace('。', '？') })).not.toBe(print);
    expect(fingerprint({ ...q, a: 'びょうどー' })).not.toBe(print);
    expect(fingerprint({ ...q, wrong: [...q.wrong].reverse() })).not.toBe(print);
    expect(fingerprint({ ...q, hu: 'Más fordítás.' })).toBe(print);
  });

  it('a sorrend és a szöveg változására is más lesz az ujjlenyomat, a szöveg fordításáéra nem', () => {
    const o = byId.get('n3-go-001'), t = byId.get('n3-gt-001-2');
    const texts = change => { const copy = structuredClone(bank.texts); change(copy[0]); return copy; };
    const print = fingerprint(t, bank.texts);
    expect(fingerprint({ ...o, order: [...o.order].reverse() })).not.toBe(fingerprint(o));
    expect(fingerprint(t, texts(x => { x.title = '道'; }))).not.toBe(print);
    expect(fingerprint(t, texts(x => { x.text.at(-1).jp = x.text.at(-1).jp.replace('からです', 'のです'); }))).not.toBe(print);
    expect(fingerprint(t, texts(x => { x.text[0].hu = 'Más fordítás.'; }))).toBe(print);
  });

  it('az olvasásnál a kérdés és a táblázat változására is más, a fordításéra és a bizonyítékéra nem', () => {
    const q = byId.get('n3-ri-001-1'), print = fingerprint(q, bank.texts);
    const texts = change => { const copy = structuredClone(bank.texts); change(copy.find(t => t.id === q.text).text.find(p => p.rows)); return copy; };
    expect(fingerprint({ ...q, q: q.q.replace('土曜日', '日曜日') }, bank.texts)).not.toBe(print);
    expect(fingerprint(q, texts(p => { p.rows[2][3] = '5,000円'; }))).not.toBe(print);
    expect(fingerprint(q, texts(p => { p.huRows[2][3] = '5000 jen'; }))).toBe(print);
    expect(fingerprint({ ...q, hu: 'Más fordítás.', from: [4] }, bank.texts)).toBe(print);
  });

  it('a hallásnál a helyzet, a megszólalás, a beszélő és a válasz hangja is számít, a fordítás és a bizonyíték nem', () => {
    const q = byId.get('n3-lt-001-1'), print = fingerprint(q, bank.texts, bank.audio);
    const audio = change => { const copy = structuredClone(bank.audio); change(copy.find(t => t.id === q.audio)); return copy; };
    const other = change => fingerprint(q, bank.texts, audio(change));
    expect(other(t => { t.scene = t.scene.replace('部屋', '家'); })).not.toBe(print);
    expect(other(t => { t.lines[6].jp = t.lines[6].jp.replace('車', '駅'); })).not.toBe(print);
    expect(other(t => { t.lines[6].who = 'm'; })).not.toBe(print);
    expect(other(t => { t.lines[6].hu = 'Más fordítás.'; t.sceneHu = 'Más helyzet.'; })).toBe(print);
    expect(fingerprint({ ...q, hu: 'Más fordítás.', from: [7] }, bank.texts, bank.audio)).toBe(print);
    const r = byId.get('n3-lr-001-1');
    expect(fingerprint({ ...r, voice: 'm' }, bank.texts, bank.audio)).not.toBe(fingerprint(r, bank.texts, bank.audio));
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
    ['ismeretlen feladattípus', 'n3-kr-001', set({ type: 'listen_song' }), /ismeretlen feladattípus: listen_song/],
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
    ['a szótári alak írásmódja látszik', 'n3-us-004', q => { q.a = q.a.replace('仕事のこと', '転ぶこと'); }, /n3-or-006: a megoldása \(転んで\) látszik itt: n3-us-004/],
    ['az olvasat a nyelvtani részben látszik', 'n3-gf-012', jp('に高校', 'に、ぐうぜん高校'), /n3-kr-005: a megoldása \(ぐうぜん\) látszik itt: n3-gf-012/],
    // nyelvtan: a célszerkezet
    ['nem létező célszerkezet', 'n3-gf-001', set({ src: 'ido:～たびごとに' }), /a célszerkezet nincs a grammar_n3\.js-ben/],
    ['a célszerkezet más témakörben', 'n3-gf-001', set({ src: 'wake:～たびに' }), /a célszerkezet nincs a grammar_n3\.js-ben/],
    ['hibás nyelvtani kulcs', 'n3-gf-001', q => { [q.a, q.wrong[0]] = [q.wrong[0], q.a]; }, /a célszerkezet nincs a kitöltött mondatban: ido:～たびに/],
    ['hibás kulcs a szövegben', 'n3-gt-001-4', q => { [q.a, q.wrong[0]] = [q.wrong[0], q.a]; }, /a célszerkezet nincs a kitöltött mondatban: wake:～わけではない/],
    ['N4-es célszerkezet', 'n3-gf-001', set({ level: 'N4' }), /a célszerkezet szintje csak N3 lehet: N4/],
    ['ugyanaz a célszerkezet két nyelvtani típusban', 'n3-go-004', q => { Object.assign(q, { src: 'ido:～たびに' }); }, /ugyanez a célszerkezet már szerepel \(n3-gf-001\)/],
    // nyelvtan: a hiányzó alak
    ['nincs hiány a nyelvtani mondatban', 'n3-gf-001', jp('（　　）', ''), /pontosan egy hiány kell/],
    ['a párbeszéd második fele nincs lezárva', 'n3-gf-002', jp('んだ。」', 'んだ。'), /a párbeszéd alakja/],
    ['a párbeszédben nincs megjelölve a beszélő', 'n3-gf-002', jp(' B「', ' 「'), /a párbeszéd alakja/],
    ['túl hosszú párbeszéd', 'n3-gf-002', jp('大事な', 'どうしても出なければならない大事な'), /a mondat hossza \d+ jel, 20–50 kell/],
    // nyelvtan: mondat-összeállítás
    ['három hely', 'n3-go-001', jp(' ＿＿ ＿＿ ★ ＿＿ ', ' ＿＿ ★ ＿＿ '), /pontosan négy hely kell, a harmadik a ★/],
    ['a ★ a második helyen', 'n3-go-001', jp(' ＿＿ ＿＿ ★ ＿＿ ', ' ＿＿ ★ ＿＿ ＿＿ '), /pontosan négy hely kell, a harmadik a ★/],
    ['két ★', 'n3-go-001', jp('。', '★。'), /pontosan négy hely kell, a harmadik a ★/],
    ['három darab a sorrendben', 'n3-go-001', q => { q.order.pop(); }, /pontosan négy darab kell: order/],
    ['a sorrend darabja nem válasz', 'n3-go-001', q => { q.order[0] = '名字を'; }, /a sorrend négy darabja nem a négy válasz/],
    ['a kulcs nem a ★ helyére kerül', 'n3-go-001', q => { [q.order[1], q.order[2]] = [q.order[2], q.order[1]]; }, /a ★ helyén a sorrend szerint nem a kulcs áll: 間違えられる \/ ことほど/],
    ['két mondat egy feladatban', 'n3-go-001', jp('私にとって、', '困った。'), /a feladat egyetlen mondat legyen/],
    ['a sorrend mezője hiányzik', 'n3-go-001', q => { delete q.order; }, /a mezők sora nem/],
    // nyelvtan: a szöveg kérdése
    ['nem létező szöveg', 'n3-gt-001-1', set({ text: 'n3-gt-009' }), /nincs ilyen szöveg: n3-gt-009/],
    ['hiányszám nélküli azonosító', 'n3-gt-001-1', set({ id: 'n3-gt-001' }), /az azonosító nem n3-gt-000-1 alakú/],
    ['hatodik hiány', 'n3-gt-001-5', set({ id: 'n3-gt-001-6' }), /a szövegnek 5 kérdése legyen/],
    // olvasás: a kérdés
    ['az olvasás mezője hiányzik', 'n3-rm-001-1', q => { delete q.from; }, /a mezők sora nem/],
    ['nem létező olvasmány', 'n3-rs-001-1', set({ text: 'n3-rs-009' }), /nincs ilyen szöveg: n3-rs-009/],
    ['más szöveg azonosítója', 'n3-rs-001-1', set({ text: 'n3-rs-002' }), /az azonosító nem a szövegé: n3-rs-002/],
    ['második kérdés a rövid szöveghez', 'n3-rs-001-1', set({ id: 'n3-rs-001-2' }), /az azonosító nem n3-rs-000-1 alakú/],
    ['N4-es olvasás', 'n3-rs-001-1', set({ level: 'N4' }), /az olvasás szintje csak N3 lehet: N4/],
    ['ismeretlen kérdésfajta', 'n3-rs-001-1', set({ focus: 'reszlet' }), /ismeretlen kérdésfajta \(focus\): reszlet/],
    ['a kérdés nem kérdés', 'n3-rs-001-1', q => { q.q = q.q.replace('か。', '。'); }, /a kérdés vége か。 legyen/],
    ['aláhúzás a kérdésben', 'n3-rs-001-1', q => { q.q = `{${q.q[0]}}${q.q.slice(1)}`; }, /a kérdésben nem állhat aláhúzás/],
    ['N3 fölötti kandzsi a kérdésben', 'n3-rm-001-3', q => { q.q = q.q.replace('[ぶんしょう]', ''); }, /N3 fölötti kandzsi furigana nélkül: 章/],
    ['mondatvég a válaszban', 'n3-rs-001-1', q => { q.wrong[0] += '。'; }, /a válasz mondatvég nélkül álljon/],
    ['a jó válasz feltűnően hosszú', 'n3-rm-002-1', q => { q.a = '毎日たくさん水をやりすぎていたということ'; }, /a jó válasz hossza \(\d+ jel\) elárulja/],
    ['a jó válasz feltűnően rövid', 'n3-rs-002-1', q => { q.a = '休みを先に決める'; }, /a jó válasz hossza \(8 jel\) elárulja/],
    ['a jó válasz a szöveg mondata', 'n3-rl-001-4', q => { q.a = '今では、その心配はほとんどない'; q.wrong = q.wrong.map(w => w.slice(0, 16)); }, /a jó válasz szó szerint áll a szövegben/],
    ['a bizonyíték nem lista', 'n3-rs-001-1', set({ from: 4 }), /lista kell: from/],
    ['nincs bizonyíték', 'n3-rs-001-1', set({ from: [] }), /a bizonyíték \(from\) a szöveg elemeinek növekvő sorszáma, 1–8/],
    ['a bizonyíték a szövegen kívül', 'n3-rs-001-1', set({ from: [4, 9] }), /a bizonyíték \(from\)/],
    ['a bizonyíték fordított sorrendben', 'n3-rs-001-1', set({ from: [6, 4] }), /a bizonyíték \(from\)/],
    ['egy feltétel a tájékoztatónál', 'n3-ri-001-1', set({ from: [4] }), /legalább két bizonyíték kell/],
    ['a kérdezett rész nincs aláhúzva', 'n3-rm-002-1', q => { q.q = q.q.replace('それ', 'これ'); }, /a kérdezett rész nincs aláhúzva a szövegben: これ/],
    ['az aláhúzott részre nincs kérdés', 'n3-rm-002-1', q => { q.q = '花に悪かったのは、何か。'; }, /n3-rm-002: az aláhúzott részre pontosan egy kérdés kell: それ/],
    ['hiányzó kérdésfajta', 'n3-rm-002-1', set({ focus: 'detail' }), /n3-rm-002: hiányzó kérdésfajta: reference/],
    ['az írásmód az olvasás válaszában látszik', 'n3-rs-003-1', q => { q.wrong[1] = '太陽が東の空にあるので、雲[くも]がないから'; }, /n3-or-001: a megoldása \(太陽\) látszik itt: n3-rs-003-1/],
    // hallás: a kérdés
    ['a hallás mezője hiányzik', 'n3-lt-001-1', q => { delete q.from; }, /a mezők sora nem/],
    ['hang a leírt válaszokhoz', 'n3-lp-001-1', q => { q.voice = 'n'; }, /a mezők sora nem/],
    ['nem létező hanganyag', 'n3-lt-001-1', set({ audio: 'n3-lt-009' }), /nincs ilyen hanganyag: n3-lt-009/],
    ['más hanganyag azonosítója', 'n3-lt-001-1', set({ audio: 'n3-lt-002' }), /az azonosító nem a hanganyagé: n3-lt-002/],
    ['második kérdés egy hanganyaghoz', 'n3-lt-001-1', set({ id: 'n3-lt-001-2' }), /az azonosító nem n3-lt-000-1 alakú/],
    ['N4-es hallás', 'n3-lt-001-1', set({ level: 'N4' }), /a hallás szintje csak N3 lehet: N4/],
    ['a hallás kérdése nem kérdés', 'n3-lp-001-1', q => { q.q = q.q.replace('か。', '。'); }, /a kérdés vége か。 legyen/],
    ['három válasz ott, ahol négy kell', 'n3-lg-001-1', q => { q.wrong.pop(); }, /pontosan három elem kell: wrong/],
    ['négy válasz ott, ahol három kell', 'n3-ls-001-1', q => { q.wrong.push('すみません、これ、食べました。'); }, /pontosan két elem kell: wrong/],
    ['három indoklás két rossz válaszhoz', 'n3-lr-001-1', q => { q.whyNot.push('Ez sem jó.'); }, /pontosan két elem kell: whyNot/],
    ['ismétlődő válasz a három között', 'n3-lr-001-1', q => { q.wrong[0] = q.a; }, /ismétlődő válasz/],
    ['ismeretlen hang a válaszokhoz', 'n3-lr-001-1', set({ voice: 'n' }), /a válaszok hangja f vagy m: n/],
    ['szereplő hangja a narrátor helyett', 'n3-lg-001-1', set({ voice: 'f' }), /a válaszok hangja n: f/],
    ['a válasz ugyanazon a hangon szól', 'n3-lr-001-1', set({ voice: 'm' }), /n3-lr-001: a válasz a másik beszélő hangján szóljon/],
    ['az azonnali válasznak saját kérdése van', 'n3-lr-001-1', set({ q: '男の人に何と言いますか。' }), /az azonnali válasz kérdése kötött/],
    ['a helyzet kérdése más alakú', 'n3-ls-001-1', set({ q: 'このあと何をしますか。' }), /a helyzet kérdése 何と言いますか。 végű/],
    ['mondatvég a leírt válaszban', 'n3-lt-001-1', q => { q.wrong[0] += '。'; }, /a válasz mondatvég nélkül álljon/],
    ['a kimondott válasz nincs lezárva', 'n3-ls-001-1', q => { q.a = q.a.slice(0, -1); }, /a válasz nem 。 vagy ？ jellel zárul/],
    ['idézőjel a kimondott válaszban', 'n3-lr-001-1', q => { q.wrong[0] = '「手」なら、もう洗ったよ。'; }, /felolvasva nem egyértelmű jel/],
    ['latin betű a válaszban', 'n3-lt-001-1', q => { q.wrong[1] = 'DVDを見る'; }, /felolvasva nem egyértelmű jel/],
    ['a hallás jó válasza feltűnően hosszú', 'n3-lt-001-1', q => { q.a = '車の中に置いたままのカーテンを取りに行く'; }, /a jó válasz hossza \(\d+ jel\) elárulja/],
    ['a hallás jó válasza feltűnően rövid', 'n3-lr-003-1', q => { q.a = 'うん。'; }, /a jó válasz hossza \(3 jel\) elárulja/],
    ['a jó válasz szó szerint elhangzik', 'n3-lp-002-1', set({ a: '川が見えるのが本当にうれしく' }), /a jó válasz szó szerint elhangzik/],
    ['szűkszavú indoklás', 'n3-lr-002-1', set({ why: 'Ez a helyes válasz.' }), /az indoklás túl rövid: 19 jel, legalább 80 kell/],
    ['az indoklás nem idéz', 'n3-lt-005-1', q => { q.why = q.why.replace(/[「」]/g, ''); }, /az indoklás idézzen a hanganyagból/],
    ['az indoklás olyat idéz, ami nem hangzik el', 'n3-lt-005-1', q => { q.why = q.why.replace('たまごだけ', 'パンだけ'); }, /az idézet nem hangzik el: パンだけお願い/],
    ['a cáfolat olyat idéz, ami nem hangzik el', 'n3-lt-005-1', q => { q.whyNot[0] = q.whyNot[0].replace('肉は', '魚は'); }, /az idézet nem hangzik el: 魚はいいよ/],
    ['a hallásnál nincs bizonyíték', 'n3-lt-001-1', set({ from: [] }), /a bizonyíték \(from\) a megszólalások növekvő sorszáma, 1–9/],
    ['a bizonyíték a hanganyagon kívül', 'n3-lt-001-1', set({ from: [7, 10] }), /a bizonyíték \(from\)/],
    ['N3 fölötti kandzsi a hallás válaszában', 'n3-lt-001-1', q => { q.wrong[1] = '床をふく'; }, /N3 fölötti kandzsi furigana nélkül: 床/],
    ['az olvasat a hallás válaszában látszik', 'n3-lp-001-1', q => { q.wrong[0] = 'ぐうぜん、自転車に乗れない日があったから'; }, /n3-kr-005: a megoldása \(ぐうぜん\) látszik itt: n3-lp-001-1/]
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

  // A szöveg módosítva, a kérdések érintetlenek
  const T = 'n3-gt-001';
  const TEXT_CASES = [
    ['hiányzó mező', t => { delete t.titleHu; }, /a szöveg mezőinek sora nem/],
    ['ismeretlen mező egy mondatban', t => { t.text[0].ro = 'x'; }, /egy mondat mezői/],
    ['a bekezdés jele nem true', t => { t.text[2].par = 1; }, /egy mondat mezői/],
    ['üres szöveg', t => { t.text = []; }, /a szöveg üres/],
    ['felcserélt hiányok', t => { t.text = [...t.text].reverse(); }, /a hiányok sorban, egyszer-egyszer kellenek/],
    ['kétszer ugyanaz a hiány', t => { t.text[0].jp = `（１）${t.text[0].jp}`; }, /a hiányok sorban, egyszer-egyszer kellenek/],
    ['számozatlan hiány', t => { t.text[0].jp = `（　　）${t.text[0].jp}`; }, /a hiányok sorban, egyszer-egyszer kellenek/],
    ['túl rövid szöveg', t => { t.text = t.text.filter(p => /[１-５]/.test(p.jp)); }, /a szöveg hossza \d+ jel, 300–400 kell/],
    ['túl hosszú szöveg', t => { t.text[0].jp = t.text[0].jp.replace('。', 'が、それでも道に迷うことがよくありました。'); }, /a szöveg hossza \d+ jel, 300–400 kell/],
    ['N3 fölötti kandzsi furigana nélkül', t => { t.text = t.text.map(p => ({ ...p, jp: p.jp.replace('[れきし]', '') })); }, /N3 fölötti kandzsi furigana nélkül: 歴/],
    ['rossz furigana', t => { t.text = t.text.map(p => ({ ...p, jp: p.jp.replace('れきし', 'れくし') })); }, /a furigana nem vezethető le: 歴史\[れくし\]/],
    ['mondatvég nélkül', t => { t.text[0].jp = t.text[0].jp.slice(0, -1); }, /nem 。 vagy ？ jellel zárul/],
    ['felkiáltójel a fordításban', t => { t.text[0].hu = 'Eltévedtem!'; }, /gondolatjel, felkiáltójel vagy emodzsi/],
    ['japán szó a fordításban', t => { t.text[0].hu = 'A 地図 hasznos.'; }, /tisztán magyar mondat legyen/],
    ['szómagyarázat szabály nélkül', t => { t.words = ['道']; }, /a szómagyarázatnak \(words\) még nincs ellenőrző szabálya/],
    ['másfajta szöveg', t => { t.id = 'n3-xx-001'; }, /ilyen szöveghez még nincs ellenőrző szabály/]
  ];
  it.each(TEXT_CASES)('a szövegben: %s', (_name, change, message) => {
    const copy = structuredClone(bank);
    change(copy.texts[0]);
    expect(checkBank(copy).errors.join('\n')).toMatch(message);
  });

  // Az olvasás szövegei; rows: a tájékoztató táblázata
  const table = change => t => { change(t.text.find(p => p.rows), t); };
  const READ_CASES = [
    ['mondatvég nélküli sor az esszében', 'n3-rm-001', t => { t.text[4].jp = t.text[4].jp.slice(0, -1); }, /nem 。 vagy ？ jellel zárul/],
    ['a címzés után nem kezdődik új sor', 'n3-rs-001', t => { delete t.text[1].par; }, /nem 。 vagy ？ jellel zárul: 山本さん/],
    ['a rövid szöveg túl rövid', 'n3-rs-002', t => { t.text[5].jp = '元気だ。'; }, /a szöveg hossza \d+ jel, 150–200 kell/],
    ['a közepes szöveg túl hosszú', 'n3-rm-002', t => { t.text[0].jp = t.text[0].jp.repeat(3); }, /a szöveg hossza \d+ jel, 300–400 kell/],
    ['a hosszú szöveg túl rövid', 'n3-rl-001', t => { t.text[2].jp = '初めの日だ。'; t.text[11].jp = '課長[かちょう]に聞いた。'; }, /a szöveg hossza \d+ jel, 500–600 kell/],
    ['a furigana a toldalékkal együtt', 'n3-rm-001', t => { t.text[4].jp = t.text[4].jp.replace('捨[す]て', '捨[すて]'); }, /a furigana nem vezethető le: 捨\[すて\]/],
    ['tő szerinti furigana toldalék nélkül', 'n3-rm-001', t => { t.text[4].jp = t.text[4].jp.replace('捨[す]て', '捨[す]、て'); }, /a furigana nem vezethető le: 捨\[す\]/],
    ['táblázat az esszében', 'n3-rm-001', (t, b) => { t.text.push(b.texts.at(-1).text.find(p => p.rows)); }, /ebben a szövegben nem lehet táblázat/],
    ['tájékoztató táblázat nélkül', 'n3-ri-001', t => { t.text = t.text.filter(p => !p.rows); }, /a tájékoztatóban táblázat is kell/],
    ['hiányzó cella', 'n3-ri-001', table(p => { p.rows[2].pop(); }), /a táblázat \(rows, huRows\)/],
    ['üres cella', 'n3-ri-001', table(p => { p.rows[2][3] = ''; }), /a táblázat \(rows, huRows\)/],
    ['a fordított táblázatból hiányzik egy sor', 'n3-ri-001', table(p => { p.huRows.pop(); }), /a táblázat \(rows, huRows\)/],
    ['a táblázat után nem kezdődik új sor', 'n3-ri-001', t => { delete t.text[4].par; }, /a táblázat után új sor kell/],
    ['gondolatjel a fordított táblázatban', 'n3-ri-001', table(p => { p.huRows[1][1] = '10:00 — 13:00'; }), /a fordított táblázat tisztán magyar legyen/],
    ['japán szó a fordított táblázatban', 'n3-ri-001', table(p => { p.huRows[1][3] = '1000円'; }), /a fordított táblázat tisztán magyar legyen/],
    ['N3 fölötti kandzsi a táblázatban', 'n3-ri-001', table(p => { p.rows[1][0] = 'パンの焼き方'; }), /N3 fölötti kandzsi furigana nélkül: 焼/],
    ['az olvasat a táblázatban látszik', 'n3-ri-001', table(p => { p.rows[1][0] = 'ぐうぜんのパン'; }), /n3-kr-005: a megoldása \(ぐうぜん\) látszik itt: n3-ri-001-1/]
  ];
  it.each(READ_CASES)('az olvasás szövegében: %s', (_name, id, change, message) => {
    const copy = structuredClone(bank);
    change(copy.texts.find(t => t.id === id), copy);
    expect(checkBank(copy).errors.join('\n')).toMatch(message);
  });

  it('az olvasás jó válasza nem lehet rendszeresen a leghosszabb', () => {
    const copy = structuredClone(bank);
    for (const q of copy.items.filter(q => q.type === 'read_medium' || q.type === 'read_long')) q.wrong = q.wrong.map(w => (w.length > 18 ? w.slice(3) : w));
    expect(checkBank(copy).errors.join('\n')).toMatch(/bank: az olvasás kérdéseiben túl gyakran a jó válasz a leghosszabb: \d+ \/ 16/);
  });

  // A hanganyag módosítva, a kérdése érintetlen
  const line = (i, patch) => t => { Object.assign(t.lines[i], typeof patch === 'function' ? patch(t.lines[i]) : patch); };
  const AUDIO_CASES = [
    ['ismeretlen fajta', 'n3-lt-001', t => { t.id = 'n3-lx-001'; }, /n3-lx-001: ilyen hanganyaghoz még nincs ellenőrző szabály/],
    ['hiányzó helyzet', 'n3-lt-001', t => { delete t.scene; }, /a hanganyag mezőinek sora nem id, scene, sceneHu, lines/],
    ['üres helyzet', 'n3-lt-001', t => { t.scene = ' '; }, /üres helyzetleírás/],
    ['helyzet az azonnali válasznál', 'n3-lr-001', t => { t.scene = '会社で話しています。'; }, /a hanganyag mezőinek sora nem id, lines/],
    ['hiányzó fordítás', 'n3-lt-001', t => { delete t.lines[2].hu; }, /egy megszólalás mezői: who, jp, hu/],
    ['üres japán sor', 'n3-lt-001', line(2, { jp: '' }), /egy megszólalás mezői: who, jp, hu/],
    ['hiányzó beszélő', 'n3-lt-001', t => { t.lines[2] = { jp: t.lines[2].jp, hu: t.lines[2].hu }; }, /egy megszólalás mezői: who, jp, hu/],
    ['ismeretlen beszélő', 'n3-lt-001', line(2, { who: 'x' }), /a beszélő f vagy m/],
    ['kétszer egymás után ugyanaz a beszélő', 'n3-lt-001', line(1, { who: 'f' }), /a két beszélő felváltva szólal meg/],
    ['öt megszólalás', 'n3-lp-002', t => { t.lines = t.lines.slice(0, 5); }, /5 megszólalás, 6–10 kell/],
    ['tizenegy megszólalás', 'n3-lp-001', t => { t.lines.push({ who: 'f', jp: 'そうなんだ。', hu: 'Értem.' }); }, /11 megszólalás, 6–10 kell/],
    ['a párbeszéd túl rövid', 'n3-lt-006', line(2, { jp: 'いらないよ。' }), /a hanganyag hossza \d+ jel, 200–360 kell/],
    ['a párbeszéd túl hosszú', 'n3-lt-004', line(6, l => ({ jp: l.jp.repeat(2) })), /a hanganyag hossza \d+ jel, 200–360 kell/],
    ['négy mondat a monológban', 'n3-lg-002', t => { t.lines = t.lines.slice(0, 3); }, /4 mondat, 5–8 kell/],
    ['az azonnali válasz mondata túl hosszú', 'n3-lr-001', line(0, l => ({ jp: l.jp.repeat(3) })), /a hanganyag hossza \d+ jel, 8–40 kell/],
    ['a helyzet túl rövid', 'n3-ls-001', t => { t.scene = '店です。'; }, /a helyzet hossza 4 jel, 15–60 kell/],
    ['mondatvég nélküli sor', 'n3-lt-001', line(0, l => ({ jp: l.jp.slice(0, -1) })), /nem 。 vagy ？ jellel zárul/],
    ['zárójel a felolvasott sorban', 'n3-lt-001', line(0, l => ({ jp: `（笑）${l.jp}` })), /felolvasva nem egyértelmű jel/],
    ['N3 fölötti kandzsi a sorban', 'n3-lt-001', line(0, l => ({ jp: l.jp.replace('[にもつ]', '') })), /N3 fölötti kandzsi furigana nélkül: 荷/],
    ['rossz furigana a sorban', 'n3-lt-001', line(0, l => ({ jp: l.jp.replace('にもつ', 'にもち') })), /a furigana nem vezethető le: 荷物\[にもち\]/],
    ['fölösleges furigana a sorban', 'n3-lt-001', line(1, l => ({ jp: l.jp.replace('箱', '箱[はこ]') })), /fölösleges furigana \(N5–N3 kandzsi\): 箱/],
    ['felkiáltójel a fordításban', 'n3-lt-001', line(0, { hu: 'Köszönöm!' }), /gondolatjel, felkiáltójel vagy emodzsi/],
    ['japán szó a fordításban', 'n3-lt-001', line(0, { hu: 'Köszönöm a 荷物 miatt.' }), /tisztán magyar mondat legyen/],
    ['japán szó a helyzet fordításában', 'n3-lt-001', t => { t.sceneHu = 'Egy 部屋 a helyszín.'; }, /tisztán magyar mondat legyen/],
    ['az olvasat a hanganyagban elhangzik', 'n3-lt-001', line(8, { jp: 'ごめんね。ぐうぜん、ここにあった。' }), /n3-kr-005: a megoldása \(ぐうぜん\) látszik itt: n3-lt-001-1/],
    ['az írásmód a helyzet leírásában látszik', 'n3-lg-001', t => { t.scene = 'テレビで、女の人が太陽について話しています。'; }, /n3-or-001: a megoldása \(太陽\) látszik itt: n3-lg-001-1/]
  ];
  it.each(AUDIO_CASES)('a hanganyagban: %s', (_name, id, change, message) => {
    const copy = structuredClone(bank);
    change(copy.audio.find(t => t.id === id));
    expect(checkBank(copy).errors.join('\n')).toMatch(message);
  });

  it('a hallás jó válasza nem lehet rendszeresen a leghosszabb', () => {
    const copy = structuredClone(bank);
    for (const q of copy.items.filter(isListening)) if (q.wrong.every(w => w.length > 6)) q.wrong = q.wrong.map((w, i) => w.slice(i + 2));
    expect(checkBank(copy).errors.join('\n')).toMatch(/bank: a hallás kérdéseiben túl gyakran a jó válasz a leghosszabb: \d+ \/ 28/);
  });

  it('hanganyag kérdés nélkül, kérdés hanganyag nélkül, ismétlődő hanganyag és megszólalás', () => {
    const errors = change => { const copy = structuredClone(bank); change(copy); return checkBank(copy).errors.join('\n'); };
    expect(errors(b => { b.items = b.items.filter(q => q.audio !== 'n3-lt-001'); })).toMatch(/n3-lt-001: a hanganyagnak pontosan egy kérdése legyen: nincs/);
    expect(errors(b => { b.audio = b.audio.slice(1); })).toMatch(/n3-lt-001-1: nincs ilyen hanganyag: n3-lt-001/);
    expect(errors(b => { b.audio.push(b.audio[0]); })).toMatch(/n3-lt-001: ismétlődő azonosító/);
    expect(errors(b => { b.audio[1].lines[0].jp = b.audio[0].lines[0].jp; })).toMatch(/n3-lt-002: ismétlődő megszólalás \(n3-lt-001\)/);
  });

  it('szöveg kérdés nélkül, kérdés szöveg nélkül, ismétlődő szöveg', () => {
    const errors = change => { const copy = structuredClone(bank); change(copy); return checkBank(copy).errors.join('\n'); };
    expect(errors(b => { b.items = b.items.filter(q => q.text !== T || q.id.endsWith('1')); })).toMatch(/n3-gt-001: a szövegnek 5 kérdése legyen/);
    expect(errors(b => { b.texts = []; })).toMatch(/n3-gt-001-1: nincs ilyen szöveg: n3-gt-001/);
    expect(errors(b => { b.texts.push(b.texts[0]); })).toMatch(/n3-gt-001: ismétlődő azonosító/);
  });

  it('hibás felső szintű alak', () => {
    expect(checkBank({ ...bank, audio: [...bank.audio, null] }).errors).toEqual(['29. hanganyag: ilyen hanganyaghoz még nincs ellenőrző szabály']);
    expect(checkBank({ items: bank.items }).errors).toEqual(['bank: a felső szint három lista: items, texts, audio']);
    expect(checkBank({ ...bank, items: [null], texts: [], audio: [] }).errors).toEqual(['1. kérdés: nem kérdés']);
  });
});

describe('a feladatlap és a parancs', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'n3-bank-'));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'tools', 'check-n3.mjs'), ...args], { encoding: 'utf8' });

  it('a feladatlapon minden válasz ott van, a kulcs nincs megjelölve és nem mindig ugyanott áll', () => {
    const text = sheet(bank);
    const places = new Set();
    for (const q of bank.items) {
      expect([...sheetOptions(q)].sort()).toEqual([...optionsOf(q)].sort());
      places.add(sheetOptions(q).indexOf(q.a));
      if (q.hu && q.q !== REPLY_ASK) expect(text).not.toContain(q.hu);
      expect(text).not.toContain(q.why);
      if (q.order) for (const s of sentencesOf(q)) expect(text).not.toContain(s);
    }
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
    const three = bank.items.filter(q => q.wrong.length === 2).map(q => sheetOptions(q).indexOf(q.a));
    expect([...new Set(three)].sort()).toEqual([0, 1, 2]);
  });

  it('a feladatlapon a hanganyag a vizsga sorrendjében áll, fordítás nélkül; ahol a kérdés is csak elhangzik, ott a végén', () => {
    const text = sheet(bank);
    const part = id => text.slice(text.indexOf(`${id}\n`)).split('\n\n')[0];
    for (const t of bank.audio) for (const l of t.lines || []) { expect(text).toContain(l.jp); expect(text).not.toContain(l.hu); }
    expect(part('n3-lt-001-1').split(byId.get('n3-lt-001-1').q)).toHaveLength(3); // a párbeszéd előtt és után is
    expect(part('n3-lg-001-1').split(byId.get('n3-lg-001-1').q)).toHaveLength(2);
    expect(part('n3-lg-001-1').indexOf('男の人は')).toBe(-1);
    expect(part('n3-lr-001-1')).toContain('男：');
  });

  it('a feladatlapon a szöveg egyszer áll, az első kérdése előtt, a mondat-összeállításban négy hely van', () => {
    const text = sheet(bank);
    const { title, text: [first] } = bank.texts[0];
    expect(text.split(first.jp)).toHaveLength(2);
    expect(text.indexOf(`n3-gt-001  ${title}`)).toBeLessThan(text.indexOf('n3-gt-001-1  （１）'));
    expect(text.split(SLOTS)).toHaveLength(6);
  });

  it('a feladatlapon az olvasás kérdése, az aláhúzás és a táblázat is olvasható', () => {
    const text = sheet(bank);
    for (const q of bank.items.filter(isReading)) expect(text).toContain(`${q.id}  ${q.q}`);
    expect(text).toContain('私は【答えられなかった】。');
    expect(text).toContain('\n紙で作る花 | 6月6日（日）10:00～11:30 | 小学生以上 | 500円\n');
    expect(text).not.toMatch(/[{}]/);
  });

  it('hibátlan banknál 0, hibásnál 1 a kilépési kód, és a hiba olvasható', () => {
    const ok = run();
    expect([ok.status, ok.stderr]).toEqual([0, '']);
    expect(ok.stdout).toContain('hiba: 0');
    const file = path.join(tmp, 'bank.json');
    writeFileSync(file, bankText({ ...bank, items: [{ ...bank.items[0], hu: 'Hiba!' }], texts: [], audio: [] }));
    const bad = run(file);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('HIBA  n3-kr-001: gondolatjel, felkiáltójel vagy emodzsi: Hiba!');
    expect(run('--feladatlap').stdout.trim()).toBe(sheet(bank));
  });
});
