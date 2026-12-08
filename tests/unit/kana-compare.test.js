// V13.162: a Kana mód a NihonCore kana trénerével összevetve. A NihonCore készlete (írásonként 104 jel, a ぢゃ sor
// nélkül) mind megvan ugyanazzal az olvasattal; a NihonCore elfogadott átírásai mind jók; az összetéveszthető
// csoportjai a rossz válaszok első öt jelöltje között vannak (a választós kérdés ebből az ötből húz); a
// párosítás táblái legfeljebb öt jelből állnak, kiegyenlítve, egy táblán nincs két azonos hangzású jel.
import { describe, expect, it } from 'vitest';
import '../../js/kana/views.js'; // az app sorrendje: a nézet előbb (a store a storage-on át körbe hivatkozik rá)
import { KANA, distractorPool, isAccepted, kanaIn, kanaOf, kanaReaderOf } from '../../js/kana/data.js';
import { DIRS, KANA_MATCH_SIZE, buildQuestions, kanaMatchBoards, kanaQuestionWeight, kanaWithBoards } from '../../js/kana/store.js';

// A NihonCore js/data/kana.js sorai (hiragana, romaji, további átírások), a tábla rendjében
const NC_ROWS = [
  'あa いi うu えe おo', 'かka きki くku けke こko', 'さsa しshi/si すsu せse そso', 'たta ちchi/ti つtsu/tu てte とto',
  'なna にni ぬnu ねne のno', 'はha ひhi ふfu/hu へhe ほho', 'まma みmi むmu めme もmo', 'やya ゆyu よyo',
  'らra りri るru れre ろro', 'わwa をwo/o', 'んn/nn',
  'がga ぎgi ぐgu げge ごgo', 'ざza じji/zi ずzu ぜze ぞzo', 'だda ぢji/di/dji づzu/du/dzu でde どdo', 'ばba びbi ぶbu べbe ぼbo',
  'ぱpa ぴpi ぷpu ぺpe ぽpo',
  'きゃkya きゅkyu きょkyo', 'しゃsha/sya しゅshu/syu しょsho/syo', 'ちゃcha/tya/cya ちゅchu/tyu/cyu ちょcho/tyo/cyo',
  'にゃnya にゅnyu にょnyo', 'ひゃhya ひゅhyu ひょhyo', 'みゃmya みゅmyu みょmyo', 'りゃrya りゅryu りょryo',
  'ぎゃgya ぎゅgyu ぎょgyo', 'じゃja/jya/zya じゅju/jyu/zyu じょjo/jyo/zyo', 'びゃbya びゅbyu びょbyo', 'ぴゃpya ぴゅpyu ぴょpyo'
].flatMap(r => r.split(' ').map(cell => {
  const [, kana, ro] = cell.match(/^([^a-z]+)(.+)$/);
  return { kana, ro: ro.split('/') };
}));
const toKata = s => [...s].map(c => String.fromCharCode(c.charCodeAt(0) + 0x60)).join('');
const NC_CONFUSABLE = [
  'さきち', 'はほま', 'ぬめね', 'われね', 'るろら', 'あお', 'いり', 'こにた', 'くへ', 'しつ', 'うら', 'けは', 'すむ',
  'シツ', 'ソンリ', 'クタケ', 'ウワフ', 'コユヨ', 'スヌ', 'チテ', 'ナメ', 'アマ', 'ノメソ', 'ヲヨ', 'ルレ'
];
const sounds = b => b.map(ch => kanaOf(ch).sound);

describe('Kana: a NihonCore kana trénere a LexiLearnben', () => {
  it('a NihonCore minden jele megvan, ugyanazzal az olvasattal, és minden átírása elfogadott', () => {
    expect(NC_ROWS).toHaveLength(104);
    for (const { kana, ro } of NC_ROWS) {
      for (const ch of [kana, toKata(kana)]) {
        const k = kanaOf(ch);
        expect(k, ch).not.toBeNull();
        expect(k.romaji.replace(/\s*\(.*\)$/, '')).toBe(ro[0]);
        ro.forEach(r => expect(isAccepted(k, r), `${ch} ${r}`).toBe(true));
      }
    }
    // a LexiLearnben több van: a ぢゃ sor (3 jel írásonként)
    expect(kanaIn('h')).toHaveLength(107);
    expect(['ぢゃ', 'ヂュ', 'ぢょ'].every(ch => kanaOf(ch))).toBe(true);
    // a zöngés párok nem cserélhetők fel gépelve
    expect(isAccepted(kanaOf('じ'), 'dji')).toBe(false);
    expect(isAccepted(kanaOf('ず'), 'dzu')).toBe(false);
  });

  it('a NihonCore összetéveszthető csoportjai a rossz válaszok első öt jelöltje között', () => {
    for (const g of NC_CONFUSABLE) {
      for (const a of g) {
        const pool = distractorPool(kanaOf(a)).map(x => x.char);
        for (const b of g) if (b !== a) expect(pool.indexOf(b), `${a} → ${b}`).toBeGreaterThanOrEqual(0);
        for (const b of g) if (b !== a) expect(pool.indexOf(b), `${a} → ${b}`).toBeLessThan(5);
      }
    }
    // a saját csoportjaink maradnak elöl
    expect(distractorPool(kanaOf('ソ')).slice(0, 2).map(x => x.char).sort()).toEqual(['リ', 'ン']);
    expect(distractorPool(kanaOf('ソ')).slice(2, 4).map(x => x.char).sort()).toEqual(['ノ', 'メ']);
    expect(distractorPool(kanaOf('く'))[0].char).toBe('へ');
    expect(distractorPool(kanaOf('ヨ')).slice(0, 3).map(x => x.char).sort()).toEqual(['ユ', 'ヲ', 'コ'].sort());
  });

  it('melyik jel olvasata a beírt romaji: ugyanabban az írásban, a kunrei is', () => {
    expect(kanaReaderOf('h', 'tsu').char).toBe('つ');
    expect(kanaReaderOf('k', 'TU ').char).toBe('ツ');
    expect(kanaReaderOf('h', 'sya').char).toBe('しゃ');
    expect(kanaReaderOf('h', 'ji').char).toBe('じ'); // az első a táblában
    expect(kanaReaderOf('h', 'xyz')).toBeNull();
    expect(kanaReaderOf('k', '')).toBeNull();
  });

  it('párosítás: kiegyenlített táblák, legfeljebb öt jel, egy táblán nincs két azonos hangzású', () => {
    expect(DIRS.match).toBe('párosítás');
    expect(KANA_MATCH_SIZE).toBe(5);
    const hira = kanaIn('h', 'basic').map(k => k.char);
    const sizes = n => kanaMatchBoards(hira.slice(0, n)).boards.map(b => b.length);
    expect(sizes(5)).toEqual([5]);
    expect(sizes(6)).toEqual([3, 3]);
    expect(sizes(7)).toEqual([4, 3]);
    expect(sizes(11)).toEqual([4, 4, 3]);
    expect(sizes(20)).toEqual([5, 5, 5, 5]);
    expect(kanaMatchBoards(['あ'])).toEqual({ boards: [], singles: ['あ'] });
    expect(kanaMatchBoards(['あ', 'ア'])).toEqual({ boards: [], singles: ['あ', 'ア'] });
    expect(kanaMatchBoards([])).toEqual({ boards: [], singles: [] });
    // ami egyedül maradna: csere (お a második táblán, a を az elsőre kerül, egy jele átmegy) vagy új tábla
    const swap = kanaMatchBoards(['か', 'き', 'く', 'け', 'こ', 'さ', 'し', 'す', 'お', 'を']);
    expect(swap.boards.map(b => b.length)).toEqual([5, 5]);
    expect(swap.singles).toEqual([]);
    swap.boards.forEach(b => expect(new Set(sounds(b)).size).toBe(b.length));
    const split = kanaMatchBoards(['お', 'あ', 'い', 'を']);
    expect(split.boards.map(b => b.length)).toEqual([2, 2]);
    expect(split.singles).toEqual([]);
    expect(kanaMatchBoards(['お', 'を', 'あ'])).toEqual({ boards: [['お', 'あ']], singles: ['を'] }); // három jelből nem megy
    // az azonos hangzásúak külön táblára kerülnek
    const same = kanaMatchBoards(['じ', 'ぢ', 'ず', 'づ', 'お', 'を']);
    expect(same.singles).toEqual([]);
    same.boards.forEach(b => expect(new Set(sounds(b)).size).toBe(b.length));
    // mindkét írás minden jele: minden jel pontosan egyszer, a táblákon egyedi hangzással
    const all = KANA.map(k => k.char);
    const { boards, singles } = kanaMatchBoards(all);
    expect([...boards.flat(), ...singles].sort()).toEqual([...all].sort());
    expect(singles).toEqual([]);
    boards.forEach(b => {
      expect(b.length).toBeGreaterThanOrEqual(2);
      expect(b.length).toBeLessThanOrEqual(5);
      expect(new Set(sounds(b)).size).toBe(b.length);
    });
    // véletlen részhalmazok, véletlen sorrendben (rögzített maggal): minden jel egyszer, a táblák szabályosak; a
    // hiragana alapjelekből (csak az お és a を azonos hangzású) négy jeltől nincs pár nélküli
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const sample = (arr, n) => arr.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).slice(0, n).map(p => p[1]);
    const basic = kanaIn('h', 'basic').map(k => k.char);
    for (let t = 0; t < 300; t++) {
      const from = t % 2 ? basic : all;
      const pickN = 2 + Math.floor(rnd() * 29);
      const chars = sample(from, pickN);
      const res = kanaMatchBoards(chars);
      expect([...res.boards.flat(), ...res.singles].sort()).toEqual([...chars].sort());
      res.boards.forEach(b => {
        expect(b.length).toBeGreaterThanOrEqual(2);
        expect(b.length).toBeLessThanOrEqual(5);
        expect(new Set(sounds(b)).size).toBe(b.length);
      });
      expect(res.boards.length).toBeLessThanOrEqual(Math.ceil(chars.length / 5) + res.singles.length + 1);
      if (from === basic && chars.length >= 4) expect(res.singles, chars.join('')).toEqual([]);
    }
  });

  it('a kör kérdései: a párosításból táblák lesznek, a pár nélküli jel olvasás vagy felismerés', () => {
    const rnd = (() => { let x = 7; return () => (x = (x * 9301 + 49297) % 233280) / 233280; })();
    const hira = kanaIn('h', 'basic').map(k => k.char);
    // csak párosítás, 20 kérdés: 4 tábla, összesen 20 kérdés súllyal
    const onlyMatch = buildQuestions({ sel: hira, dirs: ['match'], input: 'choice', order: 'random', count: 20 }, rnd);
    expect(onlyMatch).toHaveLength(4);
    expect(onlyMatch.every(q => q.dir === 'match' && q.board.length === 5 && q.ch === q.board.join(''))).toBe(true);
    expect(onlyMatch.reduce((n, q) => n + kanaQuestionWeight(q), 0)).toBe(20);
    expect(new Set(onlyMatch.flatMap(q => q.board)).size).toBe(20);
    // vegyesen: az olvasás-kérdések megmaradnak, a súlyok összege a kérdésszám
    const mixed = buildQuestions({ sel: hira, dirs: ['read', 'match'], input: 'choice', order: 'smart', count: 12 }, rnd);
    expect(mixed.reduce((n, q) => n + kanaQuestionWeight(q), 0)).toBe(12);
    expect(mixed.filter(q => q.dir === 'read').every(q => kanaQuestionWeight(q) === 1 && !q.board)).toBe(true);
    // pár nélkül: olvasás, ha az már szerepel, felismerés
    expect(kanaWithBoards([{ ch: 'あ', dir: 'match' }], rnd)).toEqual([{ ch: 'あ', dir: 'read' }]);
    expect(kanaWithBoards([{ ch: 'あ', dir: 'read' }, { ch: 'あ', dir: 'match' }], rnd).map(q => q.dir).sort()).toEqual(['read', 'rec']);
    // párosítás nélkül a régi viselkedés: a lista változatlan rendben (ugyanaz a jel nem kerül egymás mellé)
    expect(kanaWithBoards([{ ch: 'か', dir: 'read' }, { ch: 'き', dir: 'rec' }])).toEqual([{ ch: 'か', dir: 'read' }, { ch: 'き', dir: 'rec' }]);
  });
});
