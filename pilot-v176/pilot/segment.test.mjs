// A kana nézet tagolásának regressziós tesztjei (pilot, scratchpad). Futtatás: node --test segment.test.mjs
// A V13.176.0-ban ezek kerülnek a tests/reading-text.test.js-be és a tests/reading-data.test.js-be.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseNote, kanjiView } from './lib.mjs';
import { kanaSplits, kanaText, spaced } from './qa.mjs';

const DIR = fileURLToPath(new URL('.', import.meta.url));
const units = s => s.split(/\s+/).filter(Boolean).map(tok => { const m = tok.match(/^(.*)\{(.+)\}$/); return m ? [m[1], m[2]] : tok; });
const texts = readdirSync(DIR + 'notes').filter(f => f.endsWith('.txt')).sort().map(f => parseNote(readFileSync(DIR + 'notes/' + f, 'utf8')));
const byId = Object.fromEntries(texts.map(t => [t.id, t]));
const para = (id, c, p) => byId[id].chapters.find(x => x.id === c).paras.find(x => x.id === p).w;
const allParas = texts.flatMap(t => t.chapters.flatMap(c => c.paras.map(p => ({ where: `${t.id}/${c.id}/${p.id}`, w: p.w }))));

/* 1. Kivételes és alapesetek: pontos eredmény */
test('わたしは: a témajelölő は a szóhoz tapad', () => {
  assert.equal(spaced(units('わたし は がくせい です 。')), 'わたしは がくせいです。');
});
test('がっこうに: a に a szóhoz tapad', () => {
  assert.equal(spaced(units('あした がっこう に 行[い]きます{いく} 。')), 'あした がっこうに いきます。');
});
test('はは は: három azonos kana helyett a partikula külön áll', () => {
  assert.equal(spaced(units('はは は 、 やさしい 人[ひと] です 。')), 'はは は、やさしい ひとです。');
  assert.ok(spaced(para('n4-yama-no-ue-no-mise', 'c3', 'p3')).startsWith('「はは は、この てがみを ずっと おくりたかったんです。'));
});
test('ほん や: a 本屋 olvasat helyett a partikula külön áll', () => {
  assert.equal(spaced(units('ほん や ノート を かいました{かう} 。')), 'ほん や ノートを かいました。');
  assert.equal(spaced(para('n4-yama-no-ue-no-mise', 'c2', 'p1')), 'みせの なかは おもったより あかるくて、ふるい ほん や てがみが たくさん ありました。');
});
test('nincs fölösleges bontás: いままでは egyben marad', () => {
  assert.equal(spaced(units('今[いま] まで は 、 しずか でした 。')), 'いままでは、しずかでした。');
});
test('a hat szövegben pontosan két egyértelműsítés van (a ks tartalma)', () => {
  const ks = {};
  for (const t of texts) for (const c of t.chapters) for (const p of c.paras) {
    const s = kanaSplits(p.w).map(x => x.i);
    if (s.length) (ks[t.id] ||= {})[`${c.id}/${p.id}`] = s;
  }
  assert.deepEqual(ks, { 'n4-yama-no-ue-no-mise': { 'c2/p1': [10], 'c3/p3': [2] } });
});
test('a ks nélkül nincs egyértelműsítés (az olvasó a listából dolgozik)', () => {
  assert.ok(kanaText(para('n4-yama-no-ue-no-mise', 'c3', 'p3')).startsWith('「ははは、'));
});

/* 2. Az adat nem változik, a kandzsi nézet szóköz nélküli */
test('a tagolás nem módosítja a szóegységeket', () => {
  for (const { where, w } of allParas) {
    const before = JSON.stringify(w);
    spaced(w);
    assert.equal(JSON.stringify(w), before, where);
  }
});
test('a kandzsi nézetben nincs szóköz, és betűre egyezik a forrással', () => {
  for (const { where, w } of allParas) {
    const kj = kanjiView(w.map(u => (Array.isArray(u) ? u[0] : u)).join(''));
    assert.ok(!/\s/.test(kj), where);
  }
});
test('a kana nézet a szóközök nélkül betűre egyezik a forrás kana alakjával', () => {
  for (const { where, w } of allParas) assert.equal(spaced(w).replace(/ /g, ''), kanaText(w).replace(/ /g, ''), where);
});

/* 3. Írásjelek és idézőjelek */
test('a záró 」 után nincs szóköz, a következő mondatrész rögtön jön', () => {
  assert.equal(spaced(para('n5-ame-no-hi', 'c1', 'p3')), '「かさが ないの？」マリアさんが ききました。こどもは ちいさい こえで「はい。」と いいました。');
});
test('két egymást követő idézet között nincs szóköz', () => {
  // a tomo c1/p5 korábbi szövege; a lektorálás után a pilotban már nem szerepel, ezért itt rögzítve
  assert.equal(spaced(units('「 はい 、 アンナ です 。 」 「 わたし は ゆい です 。 わたし も ここ で 食[た]べます{たべる} 。 」')), '「はい、アンナです。」「わたしは ゆいです。わたしも ここで たべます。」');
});
test('idézet, と, majd új mondat beszélővel; a 〜ても után a いい külön mondatrész', () => {
  assert.equal(spaced(para('n5-atarashii-tomodachi', 'c1', 'p5')), '「はい、そうです。アンナです。」と こたえました。となりの がくせいは「わたしは ゆいです。いっしょに たべても いいですか。」と ききました。');
});
test('idézet után a と a záró jelhez tapad, utána szóköz', () => {
  assert.equal(spaced(units('「 はい 。 」 と いいました{いう} 。')), '「はい。」と いいました。');
});
test('a teljes anyagban: írásjel és idézőjel mellett sosem áll szóköz', () => {
  for (const { where, w } of allParas) {
    const s = spaced(w);
    assert.ok(!/ [「『」』、。？！]|[「『」』、。？！] /.test(s), `${where}: ${s}`);
    assert.ok(!/^ | $|  /.test(s), `${where}: ${s}`);
  }
});
test('szám és számláló: a partikula hozzátapad', () => {
  assert.equal(spaced(para('n5-pan-no-mise', 'c1', 'p2')), 'みせは あさ しちじから よる しちじまでです。やすみは すいようびです。');
});
