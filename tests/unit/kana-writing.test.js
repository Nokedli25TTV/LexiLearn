// V13.140: a kana írás adatai és a vonásillesztő a kanákon. A kanjivg/kana.json (tools/build-kana-strokes.mjs)
// minden kanát tartalmaz a szokásos vonásszámmal; a kandzsikra hangolt illesztő a kanák görbe vonásain is
// pontos: a szabályos és a kissé elcsúszott vonás jó, a következő vonás sosem fogadható el a mostani helyett.
// Kivétel csak a félzöngés-jel (゜) kis köre: kör alakú, nincs iránya, ezért bármerre rajzolva jó.
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KANA, isWritable, kanaOf, rowOf } from '../../js/kana/data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DATA = JSON.parse(readFileSync(path.join(ROOT, 'kanjivg', 'kana.json'), 'utf8'));
let Wr, Store;

beforeAll(async () => {
  window.LEXI_DATA = { kanjiData: [] };
  Wr = await import('../../js/practice/writing.js');
  await import('../../js/kana/views.js'); // az app sorrendje: a store a views felől töltődik (körkörös import)
  Store = await import('../../js/kana/store.js');
});

// A tankönyvi vonásszámok (a zöngés +2, a félzöngés +1)
const COUNTS =
  'あ3い2う2え2お3か3き4く1け3こ2さ3し1す2せ3そ1た4ち2つ1て1と2な4に3ぬ2ね2の1は3ひ1ふ4へ1ほ4ま3み2む3め2も3や3ゆ2よ2ら2り2る1れ2ろ1わ2を3ん1' +
  'ア2イ2ウ3エ3オ3カ2キ3ク2ケ3コ2サ3シ3ス2セ2ソ2タ3チ3ツ3テ3ト2ナ2ニ2ヌ2ネ4ノ1ハ2ヒ2フ1ヘ1ホ4マ2ミ3ム2メ2モ3ヤ2ユ2ヨ3ラ2リ2ル2レ1ロ3ワ2ヲ3ン2' +
  'ゃ3ゅ2ょ2ャ2ュ2ョ3';

describe('kana írás: adatok', () => {
  it('minden kana jele benne van (142 egyjegyű és a 6 kis ゃゅょ), licenccel, számozott vonásokkal', () => {
    const chars = [...new Set(KANA.flatMap(k => [...k.char]))];
    expect(chars).toHaveLength(148);
    expect(Object.keys(DATA).filter(k => k !== '_license').sort()).toEqual(chars.sort());
    expect(DATA._license).toContain('CC BY-SA 3.0');
    for (const ch of chars) {
      DATA[ch].forEach(([d, x, y]) => {
        expect(d).toMatch(/^M/);
        expect(typeof x).toBe('number');
        expect(typeof y).toBe('number');
      });
    }
  });

  it('a vonásszámok a tankönyviek, a zöngés jel +2, a félzöngés +1 vonás', () => {
    for (const [, ch, n] of COUNTS.matchAll(/(\D)(\d)/g)) expect([ch, DATA[ch].length]).toEqual([ch, Number(n)]);
    KANA.filter(k => k.group === 'dakuon' || k.group === 'handakuon').forEach(k => {
      const base = k.char.normalize('NFD')[0];
      expect(DATA[k.char].length).toBe(DATA[base].length + (k.group === 'dakuon' ? 2 : 1));
    });
  });

  it('írni az egyjegyű kanákat lehet, írásonként 71-et; a sor a táblázat sora', () => {
    expect(KANA.filter(k => isWritable(k.char))).toHaveLength(142);
    expect(isWritable('きゃ')).toBe(false);
    expect(isWritable('ヲ')).toBe(true);
    expect(rowOf('く').map(k => k.char).join('')).toBe('かきくけこ');
    expect(rowOf('ゆ').map(k => k.char).join('')).toBe('やゆよ');
    expect(rowOf('ン').map(k => k.char).join('')).toBe('ン'); // az ン saját sor, nem az あ sor folytatása
    expect(rowOf('ぴ').map(k => k.char).join('')).toBe('ぱぴぷぺぽ');
    expect(rowOf('x')).toEqual([]);
  });
});

describe('kana írás: a vonásillesztő a kanákon', () => {
  const isHandakutenCircle = (ch, i) => kanaOf(ch)?.group === 'handakuon' && i === DATA[ch].length - 1;

  it('a pontos és az elcsúszott vonás mindig jó, a következő vonás sosem; fordítva csak a ゜ köre jó', () => {
    let strokes = 0, reversedTested = 0;
    const exactRejected = [], shiftedRejected = [], nextAccepted = [], reversedAccepted = [];
    for (const [ch, raw] of Object.entries(DATA)) {
      if (ch === '_license') continue;
      const prepared = raw.map(s => Wr.prepareStroke(s[0]));
      const polys = raw.map(s => Wr.pathToPolyline(s[0]));
      polys.forEach((p, i) => {
        strokes++;
        if (Wr.judgeStroke(p, prepared, i) !== 'ok') exactRejected.push(`${ch}${i + 1}`);
        if (Wr.judgeStroke(p.map(([x, y]) => [x + 4, y - 3]), prepared, i) !== 'ok') shiftedRejected.push(`${ch}${i + 1}`);
        if (i + 1 < polys.length && Wr.judgeStroke(polys[i + 1], prepared, i) === 'ok') nextAccepted.push(`${ch}${i + 1}`);
        if (prepared[i].len >= 20) {
          reversedTested++;
          if (Wr.judgeStroke([...p].reverse(), prepared, i) === 'ok' && !isHandakutenCircle(ch, i)) reversedAccepted.push(`${ch}${i + 1}`);
        }
      });
    }
    expect(strokes).toBe(433);
    expect(reversedTested).toBeGreaterThan(300);
    expect({ exactRejected, shiftedRejected, nextAccepted, reversedAccepted })
      .toEqual({ exactRejected: [], shiftedRejected: [], nextAccepted: [], reversedAccepted: [] });
  });

  it('a hosszú, görbe vonás fordítva rajzolva irányhiba (あ 3. vonása)', () => {
    const prepared = DATA['あ'].map(s => Wr.prepareStroke(s[0]));
    const third = Wr.pathToPolyline(DATA['あ'][2][0]).reverse();
    expect(Wr.judgeStroke(third, prepared, 2)).toBe('direction');
  });
});

describe('kana írás: a kör kérdései', () => {
  it('az írás csak az egyjegyű kanákat kérdezi, a többi kérdésfajta az összevontakat is', () => {
    const opts = { sel: ['か', 'き', 'きゃ'], dirs: ['read', 'write'], order: 'random', count: 20 };
    const pool = Store.questionPool(opts);
    expect(pool).toHaveLength(5);
    expect(pool.filter(q => q.dir === 'write').map(q => q.ch)).toEqual(['か', 'き']);
    const only = Store.questionPool({ ...opts, sel: ['きゃ', 'しゅ'], dirs: ['write'] });
    expect(only).toEqual([]);
    expect(Store.buildQuestions({ ...opts, dirs: ['write'] }, () => 0.5)).toHaveLength(2);
  });
});
