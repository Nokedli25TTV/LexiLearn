// V13.176: az olvasmányok adatai. A forrás a reading-src/*.txt (a pilot jóváhagyott jegyzetei), ebből a
// tools/build-reading.mjs írja a reading/<id>.json-t és a reading_index.js-t. Itt ellenőrizzük, hogy:
//  - minden szöveg átmegy a szint-ellenőrzésen (kandzsi, olvasat, szókincs a leckékből, nem tanított jelentés, a
//    szómagyarázatok aránya), és a generált fájlok frissek (a forrás változása után a buildet futtatni kell);
//  - az ellenőrzés tényleg jelzi a pilotban kipróbált 13 hibát, és nem jelzi a 3 helyes esetet (mutációs próba);
//  - a hat jóváhagyott szöveg betűre az, amit a felhasználó 2026-12-16-án véglegesnek fogadott el.
// V13.177: a kiegészítő réteg (reading-src/extra/*.txt: jelentésválasztás, nyelvtani megjegyzések, kérdések) a JSON
// végére három kulcsot ír; ezek nélkül a JSON betűre a jóváhagyott. Itt ellenőrizzük a réteg jóváhagyott tartalmát
// (17 jelentésválasztás 18 előfordulásra, 7 megjegyzés, 27 kérdés), hogy minden koppintható szónak van jelentése, és
// hogy az ellenőrzés jelzi a réteg hibáit (mutációs próba).
// Olvasmányok 2.0 (2026-12-24): a könyvtár tizenkét új, lektorálatlan szöveggel bővült (három N5, három N4, hat N3). A hat
// lektorált szöveg rögzített értékei változatlanok (SIX); a teljes könyvtár külön sorban áll (library), az új szövegek saját
// próbái: tests/reading-n5-new.test.js, tests/reading-n4-new.test.js és tests/reading-n3-new.test.js.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { COURSE, checkText, extraJson, lessonSenses, parseExtra, textJson, parseNote, UNTAUGHT_SENSES, SENSE_EXCEPTIONS, vocabLevel } from '../tools/reading-lib.mjs';
import { INDEX_FILE, indexSource, jsonText, questionHash, readSources } from '../tools/build-reading.mjs';
import { FUNC, isWord, kanaView, kanjiView, surf } from '../js/reading/text.js';
import { senseList } from '../tools/reading-senses.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const sha = text => createHash('sha256').update(text).digest('hex');
const library = readSources();
// A hat lektorált szöveg: az itteni rögzített értékek rájuk vonatkoznak
const SIX = ['n5-ame-no-hi', 'n5-pan-no-mise', 'n5-atarashii-tomodachi', 'n4-densha-no-tegami', 'n4-toshokan-yoru', 'n4-yama-no-ue-no-mise'];
const TWELVE = ['n5-watashi-no-ichinichi', 'n5-nihon-no-konbini', 'n5-shuumatsu-umi-e', 'n4-hajimete-no-arubaito', 'n4-nihon-no-shokuji', 'n4-ryokou-no-shippai', 'n3-nihon-no-hatarakikata', 'n3-sns-to-wakamono', 'n3-machi-no-mirai', 'n3-kankouchi-no-henka', 'n3-ai-to-watashitachi', 'n3-chiisana-ketsudan'];
// Az index szintenként, azon belül a forrás sorszáma szerint áll: minden szinten elöl a lektoráltak
const ORDER = [...SIX.slice(0, 3), ...TWELVE.slice(0, 3), ...SIX.slice(3), ...TWELVE.slice(3)];
const items = library.filter(x => SIX.includes(x.t.id));
const ctx = {}; vm.createContext(ctx);
vm.runInContext(readFileSync(INDEX_FILE, 'utf8') + '\nthis.READING_INDEX = READING_INDEX;', ctx);
const INDEX = ctx.READING_INDEX;

// A jóváhagyott szövegek (a pilot FROZEN.sha256 listája, LF sorvéggel). 2026-12-22: a tomo, a tegami és a tosho kivonata
// a 今 (most) és a 日 (nap) szómagyarázatával; a bekezdések, a fordítás és a kérdések változatlanok (lásd MEANING_FIX).
const APPROVED = {
  'reading-src/1-n5-ame.txt': 'e9aeb2354839fdccf48b44ff34ece6980aa0b2229a7ba8030207149ec4b24593',
  'reading-src/2-n5-pan.txt': '37d0a6bbc0387efe9c9dac612e5060a2c99431829aca35639193693997db9379',
  'reading-src/3-n5-tomo.txt': '1ccdb8c8aace0e92fe90389e4dbcde85099afa7e63def169e0b50044d2c5536f',
  'reading-src/4-n4-tegami.txt': 'df0eb51a36d3b2e87c972ee8b51ecfa9da9008a8bf9e4b9d8a87249ee44c661c',
  'reading-src/5-n4-tosho.txt': 'cfd84ef7671a33e7335969b4c9e997bd5bcd95f7b659d91e9cd8302e34078598',
  'reading-src/6-n4-yama.txt': '9bb46183eb23a52737ad9d6c3bcec123c9f7625a74b2debc7d1f14cfe51fc48b',
  'reading/n4-densha-no-tegami.json': 'fb0411596e4ddf793f43c95eb6460195d17d9febc963193dc810456ae6d9521f',
  'reading/n4-toshokan-yoru.json': 'd6068c3591e2857c92a080da522bd188f476de16a1c06d230894e92e11aa329e',
  'reading/n4-yama-no-ue-no-mise.json': '3de4e47b196a6e790af7a0fc0281f1a61d2aca7ad0bd3f695c81436000b5afe4',
  'reading/n5-ame-no-hi.json': 'c7e5556783e509c24210885afbe2093c8ba33e6e7a541f5d00f6ed0567e1d7d1',
  'reading/n5-atarashii-tomodachi.json': 'af5dc888f0929a336af6d881763d1fc657575851ff7556a29c805e73b5c8466b',
  'reading/n5-pan-no-mise.json': '8753cf4441777aad9d7da0cf705f8c922af6f4866cdf21436bb05d09e37b4f92'
};
// V13.177: a kiegészítő réteg jóváhagyott tartalma (a felhasználó 2026-12-16-án véglegesnek fogadta el; LF sorvéggel)
const APPROVED_EXTRA = {
  'reading-src/extra/1-n5-ame.txt': '5010c517a25d4a951aa349aaa5910e0757061dc8b447c5e7feb812ca1060ec47',
  'reading-src/extra/2-n5-pan.txt': 'a59f7167d462e52daa531b6ae41d2d7b8203d4724ce21edaf8d349d19c2d16b8',
  'reading-src/extra/3-n5-tomo.txt': '94bb440766a97040a82a4a57051218ff177de215a4aa9a4a6e3ff0b9767dd00c',
  'reading-src/extra/4-n4-tegami.txt': '16a69abdaa77ad5eff805815db4b0bb3564b0d96ec7b0e097149d13e4e73b236',
  'reading-src/extra/5-n4-tosho.txt': '3f56deb636abd9b15f15785a22b38e026cf01d11d2a6de981ba97b24e370f7c6',
  'reading-src/extra/6-n4-yama.txt': '931369a4ae9d44a2e2f566f31a18c23c49a1b3aa064b07cd83dbd8814abb17bb'
};
// V13.178 (a felhasználó feltétele, 2026-12-17): a hat szöveg teljes JSON-ja (a kiegészítő réteggel), a szöveg kivonata
// (h) és a fejezetek kérdéssorának kivonata (qh) a V13.177-es; a build bővítése ezeket nem érintheti. 2026-12-22: a három
// javított szövegnél (MEANING_FIX) a JSON és a h új, a qh változatlan, így a mentett kérdéseredmények érvényesek maradnak.
const APPROVED_V177 = {
  'reading/n4-densha-no-tegami.json': 'ebcc6daeb29da98f97512f5b3713cc84c95e1f080aaee4a12245b6fd081da171',
  'reading/n4-toshokan-yoru.json': 'f0f879ba7582cee0f44c24b4690dbc2efb0d18473b25ccf413a7d6dfad09db40',
  'reading/n4-yama-no-ue-no-mise.json': 'e44c6f70889360b70f5b764c8e6695fcef5466343c06ab9468472bd247624e06',
  'reading/n5-ame-no-hi.json': '3c8ade297d0bf2f0aa6a09010c3f3d2e1e257f49f7425de3be8aac57fe06c591',
  'reading/n5-atarashii-tomodachi.json': '5e5187890631ee55e85cd8a575154bdd1f8958f734d6097c269374b575b0d989',
  'reading/n5-pan-no-mise.json': '5d2e94525ec3880e06d8304de33f1b97501b0c1891d6bf3531917c5d91572ae6'
};
const APPROVED_INDEX_V177 = {
  'n5-ame-no-hi': { h: 'c22eb1a70a', qh: ['cffe29a15f'] },
  'n5-pan-no-mise': { h: 'e20c697df3', qh: ['1ecb9320f9'] },
  'n5-atarashii-tomodachi': { h: '8c898a510b', qh: ['31c1cb3df6', 'f3c66dcbd3'] },
  'n4-densha-no-tegami': { h: '2b605f7c9c', qh: ['bd51057a3c'] },
  'n4-toshokan-yoru': { h: '42452b4b97', qh: ['4aa1944982'] },
  'n4-yama-no-ue-no-mise': { h: '3c8759c528', qh: ['29e113c508', '8b9ac67982', 'c942aca500'] }
};
// 2026-12-22: öt helyen a szólap más szó jelentését mutatta (居間 nappali, 火 tűz), mert a szókincsben ezen a kanán csak az
// van. A javítás szómagyarázat; a bekezdések és a fordítás kivonata a javítás előtti (V13.177).
const MEANING_FIX = {
  'n5-atarashii-tomodachi': { chapters: '97b430cbbf57ff105fbcf046cf012301e16f05a5b9904bcda8cabadf1a93b0ab', at: [['c1/p1', '今', 'most'], ['c2/p1', '日', 'nap (naptári nap)']] },
  'n4-densha-no-tegami': { chapters: '4b37f420fdbc8f6bd334fccd12afe178a59b9c5903e779dde38a9374e1ecc70d', at: [['c1/p9', '日', 'nap (naptári nap)']] },
  'n4-toshokan-yoru': { chapters: '1c28c633da3696ee22736a73a4607d0de8122c162a26d9d12a338f4207c4d823', at: [['c1/p2', '今', 'most'], ['c1/p6', '今', 'most']] }
};
const EXTRA_KEYS = ['vocab', 'notes', 'questions'];
const stripExtra = text => { const t = JSON.parse(text); for (const k of EXTRA_KEYS) delete t[k]; return jsonText(t); };

describe('olvasmányok: a szövegek', () => {
  it('a könyvtár: szintenként elöl a lektorált, utána az új szövegek; a források, a JSON-ok és az index ugyanaz a tizennyolc', () => {
    expect(library.map(x => x.t.id)).toEqual(ORDER);
    expect(INDEX.map(m => m.id)).toEqual(ORDER);
    expect(readdirSync(path.join(ROOT, 'reading')).filter(f => f.endsWith('.json')).sort()).toEqual(ORDER.map(id => `${id}.json`).sort());
    const files = dir => readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.txt')).sort();
    expect(files('reading-src')).toHaveLength(18);
    expect(files('reading-src/extra')).toEqual(files('reading-src'));
  });

  it('a lektoráltság: a hat régi szövegen nincs jelölés, a tizenkét új mind lektorálatlan (review: none)', () => {
    expect(INDEX.filter(m => 'review' in m).map(m => [m.id, m.review])).toEqual(TWELVE.map(id => [id, 'none']));
    expect(library.filter(x => 'review' in x.t).map(x => [x.t.id, x.t.review])).toEqual(TWELVE.map(id => [id, 'none']));
  });

  it('a hat lektorált szöveg: három N5 és három N4, mindhárom műfajjal; az azonosítók egyediek', () => {
    expect(items.map(x => x.t.id)).toEqual(SIX);
    expect(items.map(x => x.t.jlpt)).toEqual(['N5', 'N5', 'N5', 'N4', 'N4', 'N4']);
    expect(new Set(items.map(x => x.t.type))).toEqual(new Set(['story', 'news', 'serial']));
  });

  it('minden szöveg átmegy az ellenőrzésen (kandzsi, olvasat, szókincs, jelentés, szómagyarázat-arány)', () => {
    expect(Object.fromEntries(library.map(x => [x.t.id, x.check.errors]))).toEqual(Object.fromEntries(library.map(x => [x.t.id, []])));
  });

  it('a jóváhagyott hat szöveg forrása betűre változatlan, a JSON-ja a kiegészítő réteg nélkül szintén', () => {
    const files = Object.keys(APPROVED);
    expect(files).toHaveLength(12);
    expect(Object.fromEntries(files.map(f => [f, sha(f.endsWith('.json') ? stripExtra(read(f)) : read(f))]))).toEqual(APPROVED);
    // a réteg a JSON végén áll, a szöveg kulcsai előtte a régi sorrendben
    for (const { t } of items) expect(Object.keys(t).slice(-3), t.id).toEqual(EXTRA_KEYS);
  });

  it('V13.178: a hat szöveg teljes JSON-ja, szövegkivonata és kérdéskivonatai a rögzítettek', () => {
    const old = Object.keys(APPROVED_V177);
    expect(Object.fromEntries(old.map(f => [f, sha(read(f))]))).toEqual(APPROVED_V177);
    for (const [id, v] of Object.entries(APPROVED_INDEX_V177)) {
      const e = INDEX.find(x => x.id === id);
      expect({ h: e.h, qh: e.ch.map(c => c.qh) }, id).toEqual(v);
    }
  });

  it('a 今 és a 日 mind az öt helyen a helyes jelentést kapja, a szöveg és a fordítás változatlan', () => {
    const found = [];
    for (const { t } of items) {
      for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
        const s = surf(u);
        if (['今', '日'].includes(kanjiView(s))) found.push([t.id, `${c.id}/${p.id}`, kanjiView(s), t.gloss?.[kanjiView(s)]]);
      }
      expect(Object.keys(t.vocab.words).filter(k => k === 'いま' || k === 'ひ'), t.id).toEqual([]);
    }
    expect(found).toEqual(Object.entries(MEANING_FIX).flatMap(([id, v]) => v.at.map(a => [id, ...a])));
    for (const [id, v] of Object.entries(MEANING_FIX)) expect(sha(JSON.stringify(items.find(x => x.t.id === id).t.chapters)), id).toBe(v.chapters);
  });

  it('a kiegészítő réteg forrása a jóváhagyott (V13.177)', () => {
    const files = Object.keys(APPROVED_EXTRA);
    expect(files).toHaveLength(6);
    expect(Object.fromEntries(files.map(f => [f, sha(read(f))]))).toEqual(APPROVED_EXTRA);
  });

  it('a reading/<id>.json a forrásból generált, és friss', () => {
    for (const { t, text } of library) expect(read(`reading/${t.id}.json`), t.id).toBe(text);
  });

  it('a reading_index.js friss (tools/build-reading.mjs), a kivonat a JSON-é', () => {
    expect(read('reading_index.js')).toBe(indexSource(library));
    for (const { t, text } of library) {
      const e = INDEX.find(x => x.id === t.id);
      expect(e.h).toBe(createHash('sha1').update(text).digest('hex').slice(0, 10));
      expect(e.ch.map(c => c.id)).toEqual(t.chapters.map(c => c.id));
      expect(e.ch.map(c => c.paras)).toEqual(t.chapters.map(c => c.paras.map(p => p.id)));
      // V13.177: fejezetenként a kérdések száma és a kérdéssor kivonata
      expect(e.ch.map(c => [c.q, c.qh])).toEqual(t.chapters.map(c => [t.questions[c.id].length, questionHash(t.questions[c.id])]));
    }
  });

  it('az index: a hat szövegben a kana nézet egyértelműsítése csak a yama két bekezdésében', () => {
    expect(Object.fromEntries(INDEX.filter(e => e.ks && SIX.includes(e.id)).map(e => [e.id, e.ks]))).toEqual({ 'n4-yama-no-ue-no-mise': { 'c2/p1': [10], 'c3/p3': [2] } });
  });

  it('a folytatásos szövegnek és a naplónak több fejezete van, címmel; a többi egy fejezet', () => {
    for (const { t } of library) {
      if (['serial', 'diary'].includes(t.type)) {
        expect(t.chapters.length, t.id).toBeGreaterThan(1);
        expect(t.chapters.every(c => c.title && c.titleHu), t.id).toBe(true);
      } else expect(t.chapters.length, t.id).toBe(1);
    }
  });

  it('a magyar szövegekben nincs gondolatjel és felkiáltójel', () => {
    for (const { t } of library) {
      const hu = [t.titleHu, t.lead, ...t.chapters.flatMap(c => [c.titleHu || '', ...c.paras.map(p => p.hu)]), ...Object.values(t.gloss || {})];
      expect(hu.filter(s => /[—!]/.test(s)), t.id).toEqual([]);
    }
  });
});

describe('olvasmányok: a kiegészítő réteg (V13.177)', () => {
  const byId = Object.fromEntries(items.map(x => [x.t.id, x.t]));
  // A koppintható szavak: minden tartalmi szó (a FUNC, a szám és számláló kivételével), a szómagyarázatosak is
  const tappable = t => t.chapters.flatMap(c => c.paras.flatMap(p => p.w.filter(isWord).map(u => {
    const s = surf(u), lemma = Array.isArray(u) ? u[1] : kanaView(s);
    return { where: `${c.id}/${p.id}`, s, lemma, gloss: t.gloss?.[kanjiView(s)] || t.gloss?.[lemma] || null };
  }).filter(x => x.lemma !== '#' && !FUNC.has(x.lemma))));

  it('514 koppintható szó, mindegyiknek van jelentése (szókincs, jelentésválasztás vagy szómagyarázat)', () => {
    const all = items.flatMap(({ t }) => tappable(t).map(x => ({ ...x, t })));
    expect(all).toHaveLength(514);
    const missing = all.filter(({ t, where, lemma, gloss }) => !gloss && !(t.vocab.senses[where]?.[lemma] || t.vocab.senses['*']?.[lemma] || t.vocab.words[lemma]));
    expect(missing.map(x => `${x.t.id} ${x.where} ${x.lemma}`)).toEqual([]);
    // a szókincs lecke-száma a szint leckéi közé esik, a jelentés nem üres
    for (const { t } of items) for (const [lemma, v] of Object.entries(t.vocab.words)) {
      expect(v.hu, lemma).toBeTruthy();
      expect(v.l, lemma).toBeLessThanOrEqual(t.jlpt === 'N5' ? 24 : 48);
    }
  });

  it('a jelentésválasztás a jóváhagyott 17 sor, 18 előfordulás; a többi több jelentésű szó nincs a szövegekben', () => {
    const lines = items.flatMap(({ t }) => Object.entries(t.vocab.senses).flatMap(([where, o]) => Object.entries(o).map(([lemma, v]) => `${t.id.split('-')[1]} ${where} ${lemma} ${v.l}${v.here ? ' | ' + v.here : ''}`)));
    expect(lines).toEqual([
      'ame c1/p2 いる 3', 'ame c1/p4 あげる 13',
      'pan c1/p1 できる 21 | megnyílik (az új bolt)', 'pan c1/p5 あげる 13',
      'atarashii c1/p2 いる 3', 'atarashii c2/p2 かう 6', 'atarashii c2/p3 かわ 8', 'atarashii c2/p3 のむ 6', 'atarashii c2/p5 かわ 8', 'atarashii c2/p7 できる 21 | lett egy barátja (barátra talált)',
      'densha c1/p3 はる 21', 'densha c1/p5 つく 19',
      'toshokan c1/p1 あく 20 | nyitva tart', 'toshokan c1/p2 あく 20 | nyitva van', 'toshokan c1/p4 あく 20 | nyitva van', 'toshokan c1/p4 できる 16',
      'yama c1/p6 つく 19'
    ]);
    const multi = items.flatMap(({ t }) => tappable(t).filter(x => !x.gloss && lessonSenses(x.lemma).length > 1));
    expect(multi).toHaveLength(18);
    expect([...new Set(multi.map(x => x.lemma))].sort()).toEqual(['あく', 'あげる', 'いる', 'かう', 'かわ', 'つく', 'できる', 'のむ', 'はる']);
    // a választott jelentés a lecke szólistájáé
    expect(byId['n5-pan-no-mise'].vocab.senses['c1/p1'].できる).toEqual({ l: 21, hu: 'elkészül, felépül, megépül', here: 'megnyílik (az új bolt)' });
    expect(byId['n4-toshokan-yoru'].vocab.senses['c1/p4'].できる).toEqual({ l: 16, hu: 'tud, képes vmire' });
  });

  it('hét nyelvtani megjegyzés; a hivatkozások és a leckepéldák a leckékéi', () => {
    const notes = items.flatMap(({ t }) => Object.entries(t.notes).flatMap(([where, list]) => list.map(n => ({ id: t.id, where, ...n }))));
    expect(notes.map(n => `${n.id} ${n.where} ${n.title}`)).toEqual([
      'n5-ame-no-hi c1/p3 Válasz tagadó kérdésre: はい／いいえ',
      'n5-ame-no-hi c1/p4 もう + mennyiség: még egy',
      'n5-atarashii-tomodachi c2/p5 や: nyitott felsorolás',
      'n5-atarashii-tomodachi c2/p7 友[とも]だちが できる: barátra talál',
      'n4-toshokan-yoru c1/p3 ～そうです: hallomás',
      'n4-toshokan-yoru c1/p7 ～てほしいです: szeretném, ha más megtenné',
      'n4-yama-no-ue-no-mise c2/p8 ～そうです: hallomás'
    ]);
    for (const n of notes) {
      expect(n.refs.length, n.where).toBeGreaterThan(0);
      for (const r of n.refs) {
        if (r.role === 'szo') { expect(lessonSenses(r.word).some(o => o.l === Number(r.unit.slice(1))), r.word).toBe(true); continue; }
        expect(COURSE.get(r.unit).points[r.point].pattern, `${n.where} ${r.unit}`).toBe(r.title);
      }
      for (const e of n.ex || []) if (e.src) expect(COURSE.get(e.src.unit).points[e.src.point].ex[e.src.i]).toEqual([e.ja, e.hu]);
    }
    // a 4. pontosítás: a tagadó kérdés példái baráti és udvarias párban; a 6.: a に a végrehajtót jelöli
    const ame = byId['n5-ame-no-hi'].notes['c1/p3'][0];
    expect(ame.refs.map(r => `${r.role} ${r.unit} ${r.point}`)).toEqual(['szerkezet l12 0', 'kapcsolodo l4 7']);
    expect(ame.ex.map(e => e.ja)).toEqual(['「かさが ないの？」「うん、ないよ。」', '「かさが ないの？」「ううん、あるよ。」', '「かさが ないんですか。」「はい、ないんです。」', '「かさが ないんですか。」「いいえ、あります。」']);
    const hoshii = byId['n4-toshokan-yoru'].notes['c1/p7'][0].text;
    expect(hoshii).toContain('a に a kívánt cselekvés végrehajtóját jelöli');
    expect(hoshii).not.toMatch(/akitől/);
  });

  it('27 kérdés, fejezetenként legalább kettő, a bekezdések sorrendjében; három válasz, az első a helyes', () => {
    const per = Object.fromEntries(items.map(({ t }) => [t.id, Object.fromEntries(Object.entries(t.questions).map(([c, l]) => [c, l.length]))]));
    expect(per).toEqual({
      'n5-ame-no-hi': { c1: 3 }, 'n5-pan-no-mise': { c1: 4 }, 'n5-atarashii-tomodachi': { c1: 3, c2: 2 },
      'n4-densha-no-tegami': { c1: 5 }, 'n4-toshokan-yoru': { c1: 4 }, 'n4-yama-no-ue-no-mise': { c1: 2, c2: 2, c3: 2 }
    });
    const all = items.flatMap(({ t }) => Object.entries(t.questions).flatMap(([c, l]) => l.map(q => ({ t, c, ...q }))));
    expect(all).toHaveLength(27);
    for (const q of all) {
      expect(q.a, q.q).toHaveLength(3);
      expect(new Set(q.a).size).toBe(3);
      const paras = q.t.chapters.find(c => c.id === q.c).paras.map(p => p.id);
      expect(paras).toContain(q.p);
      if (q.to) expect(paras.indexOf(q.to)).toBeGreaterThan(paras.indexOf(q.p));
      expect([q.q, ...q.a].filter(s => /[—!]/.test(s))).toEqual([]);
    }
    // a több bekezdésre támaszkodó kérdések (a válasz a második bekezdésben teljes)
    expect(all.filter(q => q.to).map(q => `${q.t.id} ${q.c}/${q.p}-${q.to}`)).toEqual([
      'n5-atarashii-tomodachi c1/p4-p5', 'n4-densha-no-tegami c1/p6-p8', 'n4-yama-no-ue-no-mise c2/p5-p6', 'n4-yama-no-ue-no-mise c3/p2-p3'
    ]);
  });
});

describe('olvasmányok: a szint szabályai', () => {
  it('a szó szintje az első tanítási helyéé: az N4 címkés, de a Dekiru 1-ben tanított szó N5', () => {
    expect(vocabLevel('いっしょに')).toMatchObject({ lv: 1 });
    expect(vocabLevel('こたえる')).toMatchObject({ lv: 1 });
    expect(vocabLevel('ひっこす')).toMatchObject({ lv: 2 });
    expect(vocabLevel('みず')).toBeFalsy();
  });

  it('a nem tanított jelentések listája: いつか, なくなる, おく, いま, ひ; kivétel jelenleg nincs', () => {
    expect(Object.keys(UNTAUGHT_SENSES).sort()).toEqual(['いつか', 'いま', 'おく', 'なくなる', 'ひ']);
    expect(SENSE_EXCEPTIONS).toEqual({});
  });

  it('a szűrőlista: az öt szó szómagyarázattal kikerült belőle', () => {
    const list = senseList();
    expect(list.filter(l => l.startsWith('c')).length).toBeGreaterThan(300);
    for (const w of ['いつか', 'なくなる', 'おく', 'いま', 'ひ']) expect(list.some(l => l.includes(`→${w}  ::`)), w).toBe(false);
  });
});

describe('olvasmányok: az ellenőrzés jelzi a hibákat (mutációs próba)', () => {
  const base = () => JSON.parse(read('reading/n5-ame-no-hi.json'));
  const yama = () => JSON.parse(read('reading/n4-yama-no-ue-no-mise.json'));
  const errorCases = {
    'elírt olvasat (電車[でんさ])': t => { t.chapters[0].paras[0].w[14] = '電車[でんさ]'; },
    'szint feletti kandzsi (駅 N4 egy N5 szövegben)': t => { t.chapters[0].paras[0].w[10] = '駅[えき]'; },
    'zárójel nélküli kandzsi (雨)': t => { t.chapters[0].paras[0].w[4] = '雨'; },
    'katakana a zárójelben (雨[アメ])': t => { t.chapters[0].paras[0].w[4] = '雨[アメ]'; },
    'ismeretlen szó, szómagyarázat nélkül': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ぴよぴよ'); },
    'szint feletti szó (ひっこす, először a 26. leckében)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ひっこす'); },
    'N5 címkés, de csak a Dekiru 2-ben (さる, 38. lecke)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'さる'); },
    'N5 címkés, de leckéhez nincs rendelve (みず)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'みず'); },
    'ismétlődő bekezdés-azonosító': t => { t.chapters[0].paras[1].id = 'p1'; },
    'hiányzó fordítás': t => { t.chapters[0].paras[2].hu = ''; },
    'rossz műfaj': t => { t.type = 'poem'; },
    'túl sok szómagyarázat': t => { t.gloss = { ...t.gloss, かさ: 'esernyő', えき: 'állomás', あさ: 'reggel', まど: 'ablak' }; },
    'nem tanított jelentés szómagyarázat nélkül (おく, yama)': () => { const t = yama(); delete t.gloss['おく']; return t; },
    '今 szómagyarázat nélkül (a szólap: nappali)': () => { const t = JSON.parse(read('reading/n4-toshokan-yoru.json')); delete t.gloss['今']; return t; },
    '日 szómagyarázat nélkül (a szólap: tűz)': () => { const t = JSON.parse(read('reading/n4-densha-no-tegami.json')); delete t.gloss['日']; return t; }
  };
  for (const [name, fn] of Object.entries(errorCases)) {
    it(`jelzi: ${name}`, () => {
      let t = base(); t = fn(t) || t;
      expect(checkText(t).errors.length).toBeGreaterThan(0);
    });
  }
  const fineCases = {
    'いっしょに (N4 címke, 5. lecke) N5 szövegben': t => { t.chapters[0].paras[0].w.splice(2, 1, 'いっしょに'); },
    'こたえる (N4 címke, 22. lecke) N5 szövegben': t => { t.chapters[0].paras[0].w.splice(2, 1, ['こたえました', 'こたえる']); },
    'ありがとう (leckére hivatkozó kivétel)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ありがとう'); }
  };
  for (const [name, fn] of Object.entries(fineCases)) {
    it(`nem jelzi: ${name}`, () => {
      const t = base(); fn(t);
      expect(checkText(t).errors).toEqual([]);
    });
  }
});

describe('olvasmányok: a kiegészítő réteg ellenőrzése jelzi a hibákat (V13.177, mutációs próba)', () => {
  const src = name => readFileSync(path.join(ROOT, 'reading-src', name), 'utf8');
  const baseText = name => textJson(parseNote(src(name)));
  const extra = name => parseExtra(src(`extra/${name}`));
  const run = (name, fn) => { const t = baseText(name); const x = extra(name); return extraJson(t, fn(x, t) || x).errors; };
  it('a változatlan réteg hibátlan (a könyvtár mind a tizennyolc szövege)', () => {
    const files = readdirSync(path.join(ROOT, 'reading-src/extra'));
    expect(files).toHaveLength(18);
    for (const f of files) expect(run(f, () => {}), f).toEqual([]);
  });
  const ame = '1-n5-ame.txt', tomo = '3-n5-tomo.txt', tosho = '5-n4-tosho.txt';
  const errorCases = {
    'más szöveg azonosítója': [ame, x => { x.text = 'n5-pan-no-mise'; }],
    'több jelentésű szó jelentésválasztás nélkül (いる)': [ame, x => { x.senses.splice(0, 1); }],
    'a lecke nem tanítja a választott jelentést (いる, 4. lecke)': [ame, x => { x.senses[0].l = 4; }],
    'a választott jelentés a szint felett van (かわ: bőr, 48. lecke, N5 szövegben)': [tomo, x => { x.senses.find(s => s.lemma === 'かわ').l = 48; }],
    'fölösleges jelentésválasztás (a szó nincs a bekezdésben)': [ame, x => { x.senses.push({ where: 'c1/p1', lemma: 'できる', l: 16 }); }],
    'ismeretlen bekezdés a jelentésválasztásban': [ame, x => { x.senses[0].where = 'c1/p99'; }],
    'felkiáltójel a pontosításban': [tosho, x => { x.senses[0].here = 'nyitva tart!'; }],
    'megjegyzés ismeretlen bekezdéshez': [ame, x => { x.notes[0].where = 'c2/p1'; }],
    'a hivatkozott pont címe más': [ame, x => { x.notes[0].refs[0].title = 'Udvarias stílus'; }],
    'ismeretlen lecke a hivatkozásban': [ame, x => { x.notes[0].refs[0].unit = 'l99'; }],
    'a szó nincs a hivatkozott lecke szólistájában (できる, 20. lecke)': [tomo, x => { x.notes[1].refs[0].unit = 'l20'; }],
    'a leckepélda szövege eltér a leckétől': [ame, x => { x.notes[1].ex[0].hu = 'Kérsz még egy kávét?'; }],
    'saját példa szint feletti szóval (ひっこす)': [ame, x => { x.notes[0].ex[0].w.splice(1, 1, 'ひっこす'); }],
    'saját példa zárójel nélküli kandzsival': [ame, x => { x.notes[0].ex[0].w.splice(1, 1, '雨'); }],
    'gondolatjel a megjegyzés szövegében': [ame, x => { x.notes[0].text += ' — így'; }],
    'zárójel nélküli kandzsi a megjegyzés szövegében': [ame, x => { x.notes[1].text = x.notes[1].text.replace('食[た]べました', '食べました'); }],
    'hibás furigana a megjegyzés szövegében': [ame, x => { x.notes[1].text = x.notes[1].text.replace('一本[いっぽん]', '一本[いちほ]'); }],
    'kérdés helyes válasz nélkül': [ame, x => { x.questions[0].right = []; }],
    'kérdés két helyes válasszal': [ame, x => { x.questions[0].right.push('A peronon.'); }],
    'kérdés egy rossz válasszal': [ame, x => { x.questions[0].wrong.pop(); }],
    'ismétlődő válasz': [ame, x => { x.questions[0].wrong[0] = x.questions[0].right[0]; }],
    'kérdés ismeretlen bekezdéshez': [ame, x => { x.questions[0].p = 'p9'; }],
    'fordított bekezdés-tartomány': [tomo, x => { const q = x.questions.find(y => y.to); q.to = 'p3'; }],
    'a kérdések nem a bekezdések sorrendjében': [ame, x => { x.questions.reverse(); }],
    'fejezet kettőnél kevesebb kérdéssel': [tomo, x => { x.questions = x.questions.filter(q => !(q.c === 'c2' && q.p === 'p6')); }],
    'kérdőjel nélküli kérdés': [ame, x => { x.questions[0].q = 'Hol várta Maria a vonatot'; }],
    'felkiáltójel a válaszban': [ame, x => { x.questions[0].wrong[0] = 'A buszmegállóban!'; }]
  };
  for (const [name, [file, fn]] of Object.entries(errorCases)) {
    it(`jelzi: ${name}`, () => { expect(run(file, fn).length).toBeGreaterThan(0); });
  }
  it('a formátum hibás sora hibát dob', () => {
    expect(() => parseExtra('@text n5-ame-no-hi\nvalami más')).toThrow(/Értelmezhetetlen/);
  });
  const fineCases = {
    'az egész szövegre szóló jelentésválasztás (*)': [ame, x => { x.senses = x.senses.map(s => ({ ...s, where: '*' })); }],
    'egy jelentésű szó pontosítással': [ame, x => { x.senses.push({ where: 'c1/p1', lemma: 'あめ', l: 8, here: 'esik az eső' }); }],
    'megjegyzés nélküli szöveg': [ame, x => { x.notes = []; }]
  };
  for (const [name, [file, fn]] of Object.entries(fineCases)) {
    it(`nem jelzi: ${name}`, () => { expect(run(file, fn)).toEqual([]); });
  }
});
