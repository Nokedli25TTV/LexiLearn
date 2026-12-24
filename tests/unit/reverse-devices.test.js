// HB-01: fordított (magyar → idegen nyelvű) kártyák két eszközön, a valódi ütemező és összefésülő modulokkal, naponként lépkedve.
//   - egy már értékelt kártyát soha nem ír felül egy még nem értékelt példány;
//   - két értékeletlen példányból a korábban kiosztott marad;
//   - a napi keret (japán, angol 5; spanyol 8) két eszközön együtt is a keret, akkor is, ha napokkal később találkoznak;
//   - az eredeti kártyák, a számlálók, a napi napló és az értékelések változatlanok.
// Mindhárom nyelv külön fut, a saját keretével. A teljes appal és a felhővel: tests/reverse-two-devices.test.js.
import { beforeEach, describe, expect, it } from 'vitest';
import { mergeIntoAppData, mergeWordStats } from '../../js/core/merge.js';
import { modeInfo } from '../../js/core/modes.js';
import { REVERSE_PER_DAY, getDueCards, rateWord, seedReverseCards, shiftKey, trimReverseCards } from '../../js/srs/schedule.js';

const copy = v => JSON.parse(JSON.stringify(v));
const DAY1 = '2026-09-28', day = n => shiftKey(DAY1, n - 1);
const LANGS = [['japanese', 5], ['english', 5], ['spanish', 8]];
const rated = c => c.reps > 0;

it('a napi keretek változatlanok: japán és angol 5, spanyol 8; más módnak nincs fordított kártyája', () => {
  expect(LANGS.map(([l]) => modeInfo(l).reversePerDay ?? REVERSE_PER_DAY)).toEqual([5, 5, 8]);
  expect(['japanese', 'english', 'spanish', 'kanji', 'radicals'].map(m => modeInfo(m).reverse)).toEqual([true, true, true, false, false]);
});

/* ── Két példány ütközése ────────────────────────────────── */
describe('ugyanannak a szónak két fordított kártyája', () => {
  const fresh = last => ({ due: shiftKey(last, 1), s: 0, d: 0, last, reps: 0, lapses: 0 });
  const done = (last, reps) => ({ due: shiftKey(last, 9), s: 9.1, d: 5.2, last, reps, lapses: 0 });
  const stats = (srsRev, more) => ({ streak: 6, totalCorrect: 8, totalWrong: 1, lastAttempt: 1000, learnedAt: '2026-08-01', srs: done('2026-09-20', 4), ...more, ...(srsRev ? { srsRev } : {}) });
  // Minden út, amelyen két példány találkozhat: közös alappal (a kártya előtti vagy valamelyik oldali), alap nélkül, két külön
  // haladásként (vendég és fiók), összefésülve író és vakon író (a kiadott verziójú) eszköztől, a helyit előnyben részesítve
  const both = (x, y) => [undefined, stats(), stats(x), stats(y)].flatMap(b =>
    [{}, { trusted: false }, { keepLocal: true }, { disjoint: true }].flatMap(o => [mergeWordStats(b, stats(x), stats(y), o), mergeWordStats(b, stats(y), stats(x), o)]));

  it('az értékelt marad az értékeletlen helyett, bármelyik oldalon van, bármilyen régi és bármi volt a közös alap', () => {
    [['2026-09-29', 1], ['2026-09-28', 2], ['2026-06-01', 7]].forEach(([last, reps]) => {
      const mine = done(last, reps);
      ['2026-05-01', '2026-09-28', '2026-09-29', '2026-12-31'].forEach(d => both(mine, fresh(d)).forEach(m => expect(m.srsRev).toEqual(mine)));
    });
  });
  it('két értékeletlenből a korábban kiosztott marad, mindkét irányból ugyanaz', () => {
    const early = fresh('2026-09-27'), late = fresh('2026-09-29');
    [undefined, stats()].forEach(b => [{}, { trusted: false }, { keepLocal: true }, { disjoint: true }].forEach(o => {
      expect(mergeWordStats(b, stats(early), stats(late), o).srsRev).toEqual(early);
      expect(mergeWordStats(b, stats(late), stats(early), o).srsRev).toEqual(early);
    }));
    // Egy vakon író, régi verziójú eszköz a már egyeztetett példány helyére sem tehet későbbit
    expect(mergeWordStats(stats(early), stats(early), stats(late), { trusted: false }).srsRev).toEqual(early);
    // Ugyanazon a napon, de a kiadott verzió még aznapi esedékességgel osztott: mindkét eszközön ugyanaz marad
    const live = { ...late, due: '2026-09-29' };
    const [x, y] = [mergeWordStats(stats(), stats(late), stats(live)), mergeWordStats(stats(), stats(live), stats(late))];
    expect(x.srsRev).toEqual(y.srsRev);
  });
  it('két értékeltből továbbra is a frissebb; a kártya csak az egyik oldalon: megmarad', () => {
    const older = done('2026-09-20', 5), newer = done('2026-09-25', 2);
    expect(mergeWordStats(stats(), stats(older), stats(newer)).srsRev).toEqual(newer);
    expect(mergeWordStats(stats(), stats(newer), stats(older)).srsRev).toEqual(newer);
    expect(mergeWordStats(stats(), stats(older, { totalCorrect: 9 }), stats(null, { totalCorrect: 10 })).srsRev).toEqual(older);
  });
  it('az eredeti kártyára a szabály nem vonatkozik, és a szó többi adata ugyanaz marad', () => {
    const b = stats(), l = stats(done('2026-09-25', 1), { totalCorrect: 10, lastAttempt: 3000, srs: done('2026-09-25', 5) }), r = stats(fresh('2026-09-29'), { totalWrong: 3, lastAttempt: 2000 });
    expect(mergeWordStats(b, l, r)).toEqual({ ...l, totalWrong: 3 });
    expect(mergeWordStats(b, r, l)).toEqual({ ...l, totalWrong: 3 });
    // Az eredeti kártyánál a szokásos sorrend dönt: a később érintett
    const seeded = { due: '2026-10-01', s: 3, d: 5, last: '2026-09-29', reps: 0, lapses: 0 };
    expect(mergeWordStats(b, { ...b, srs: seeded }, { ...b, srs: done('2026-09-25', 5) }).srs).toEqual(seeded);
  });
});

/* ── Két eszköz, több napon át ───────────────────────────── */
describe.each(LANGS)('két eszköz: %s, napi %i', (lang, perDay) => {
  const N = 80;
  let cloud, given;
  const rnd = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const words = d => d[lang].words;
  const cards = d => words(d).filter(w => w.stats.srsRev);
  const word = i => ({
    id: `w${String(i).padStart(3, '0')}`, en: `w${i}`, hu: `j${i}`, tags: [], source: 'data_js',
    stats: { streak: 6, totalCorrect: 8, totalWrong: 0, lastAttempt: 1, learnedAt: '2026-08-01', srs: { due: '2027-06-01', s: 200 - i, d: 5, last: '2026-09-01', reps: 4, lapses: 0 } }
  });
  const start = () => ({ [lang]: { words: Array.from({ length: N }, (_, i) => word(i)), globalStats: { practiceStreakRule: true }, dailyQuests: { date: '', list: [] }, playlists: [] } });
  const snap = d => ({ words: { [lang]: copy(words(d)) }, stats: { [lang]: { globalStats: copy(d[lang].globalStats), dailyQuests: copy(d[lang].dailyQuests) } }, playlists: { [lang]: [] } });
  const device = () => ({ d: start(), base: copy(cloud), born: new Map() }); // born: melyik szó kártyáját melyik napon osztotta ki

  // Ami az appban a betöltéskor és minden szinkron után fut (core/storage.js, seedGroup)
  const give = (x, t) => {
    seedReverseCards(words(x.d), x.d[lang].globalStats, t, modeInfo(lang).reversePerDay);
    trimReverseCards(words(x.d), modeInfo(lang).reversePerDay);
  };
  const best = (l, r) => (!l || !r ? l || r : rated(l) !== rated(r) ? (rated(l) ? l : r) : null);
  const sync = (x, t) => {
    const before = new Map(words(x.d).map(w => [w.id, copy(w.stats.srsRev || null)])), theirs = new Map(cloud.words[lang].map(w => [w.id, w.stats.srsRev || null]));
    const forward = words(x.d).map(w => copy(w.stats.srs)), other = cloud.words[lang].map(w => w.stats.srs);
    mergeIntoAppData(x.d, copy(cloud), x.base, { langs: [lang], trusted: true });
    give(x, t);
    words(x.d).forEach((w, i) => {
      // Az értékelt kártya sosem lesz újra új, és sosem tűnik el
      const [l, r] = [before.get(w.id), theirs.get(w.id)], keep = best(l, r);
      if (keep && rated(keep)) expect(w.stats.srsRev, w.id).toEqual(keep);
      if (l && r && rated(l) && rated(r)) expect([l, r]).toContainEqual(w.stats.srsRev);
      expect([forward[i], other[i]]).toContainEqual(w.stats.srs); // az eredeti kártyához nem nyúl
    });
    cloud = snap(x.d);
    x.base = copy(cloud);
  };
  const review = (x, t, pick = () => true) => getDueCards(words(x.d), t).filter(pick).forEach(c => {
    if (c.rev && !rated(c.word.stats.srsRev)) given.set(c.word.id, c.word.stats.srsRev.last);
    rateWord(c.word, 3, t, c.rev);
    if (c.rev) { const v = x.d[lang].globalStats; v.answers = (v.answers || 0) + 1; }
  });
  // Naponta hány új kártya jutott a tanulónak: az értékeletlenek a kiosztásuk napján, az értékeltek azon, amelyiken kiosztották
  const perDays = d => cards(d).reduce((m, w) => { const t = rated(w.stats.srsRev) ? given.get(w.id) : w.stats.srsRev.last; m[t] = (m[t] || 0) + 1; return m; }, {});
  const most = d => Math.max(...Object.values(perDays(d)));
  // Más eredeti kártyák lettek a legstabilabbak: ez az eszköz más szavaknak ad fordított kártyát
  const others = (x, from, t) => words(x.d).slice(from, from + 30).forEach((w, i) => { Object.assign(w.stats.srs, { s: 400 - i, last: t, reps: 5 }); });

  beforeEach(() => { cloud = snap(start()); given = new Map(); });

  it.each([2, 3, 5, 8, 15, 30])('%i napig álló eszköz visszatér: a másikon értékelt kártyákból egy sem indul újra', k => {
    const a = device(), b = device();
    for (let i = 1; i <= k; i++) { give(a, day(i)); sync(a, day(i)); review(a, day(i)); sync(a, day(i)); }
    const before = copy(cloud), done = before.words[lang].filter(w => w.stats.srsRev?.reps);
    expect(done.length).toBeGreaterThanOrEqual(perDay);
    give(b, day(k + 1)); // a megnyitáskor, a szinkron előtt: ugyanazokat a szavakat választja
    expect(cards(b.d)).toHaveLength(perDay);
    sync(b, day(k + 1));
    done.forEach(w => expect(cloud.words[lang].find(x => x.id === w.id).stats).toEqual(w.stats));
    sync(a, day(k + 1));
    expect(snap(a.d)).toEqual(snap(b.d));
    expect(most(a.d)).toBe(perDay);
  });

  it('másnap nyitó másik eszköz: a tegnapi, még értékeletlen kártyák nem csúsznak, és nem torlódik a harmadik nap', () => {
    const a = device(), b = device();
    give(a, day(1)); sync(a, day(1));
    const first = cards(a.d).map(w => [w.id, w.stats.srsRev]);
    give(b, day(2)); sync(b, day(2)); sync(a, day(2));
    expect(cards(b.d).filter(w => first.some(([id]) => id === w.id)).map(w => [w.id, w.stats.srsRev])).toEqual(first);
    for (let i = 2; i <= 6; i++) expect(getDueCards(words(b.d), day(i)).filter(c => c.word.stats.srsRev.last === day(i - 1)).length).toBeLessThanOrEqual(perDay);
    give(a, day(3));
    expect(getDueCards(words(a.d), day(3)).length).toBeLessThanOrEqual(2 * perDay); // két nap adagja, és nem több
    expect(most(a.d)).toBe(perDay);
  });

  it('ugyanazon a napon más szavaknak osztottak: együtt is csak egy adag, mindkét eszközön ugyanaz', () => {
    const a = device(), b = device();
    others(b, 30, day(1));
    give(a, day(1)); give(b, day(1));
    expect(cards(a.d).filter(w => cards(b.d).some(v => v.id === w.id))).toEqual([]);
    sync(a, day(1)); sync(b, day(1)); sync(a, day(1));
    expect(cards(a.d)).toHaveLength(perDay);
    expect(a.d[lang].globalStats.reverseSeeded).toEqual({ day: day(1), n: perDay });
    expect(snap(a.d)).toEqual(snap(b.d));
    give(a, day(1)); // egy újabb megnyitás ma már nem ad többet
    expect(cards(a.d)).toHaveLength(perDay);
  });

  it('két napig kapcsolat nélkül használt eszköz: napok múlva találkozva is naponta egy adag, a már értékeltek sértetlenek', () => {
    const a = device(), b = device();
    others(b, 30, day(1));
    // A közben mindennap használt eszköz értékeli is a kártyáit; a másik kapcsolat nélkül csak megnyílik
    for (let i = 1; i <= 3; i++) { give(a, day(i)); review(a, day(i)); sync(a, day(i)); give(b, day(i)); }
    const done = copy(cards(a.d).filter(w => rated(w.stats.srsRev)));
    expect(done).toHaveLength(2 * perDay);
    expect(cards(b.d)).toHaveLength(3 * perDay);
    sync(b, day(3)); sync(a, day(3));
    done.forEach(w => expect(words(b.d).find(x => x.id === w.id).stats.srsRev).toEqual(w.stats.srsRev));
    expect(perDays(b.d)).toEqual({ [day(1)]: perDay, [day(2)]: perDay, [day(3)]: perDay });
    expect(snap(a.d)).toEqual(snap(b.d));
  });

  it('ha kapcsolat nélkül mindkét eszköz értékelte is a maga adagját, egyik értékelés sem vész el', () => {
    const a = device(), b = device();
    others(b, 30, day(1));
    give(a, day(1)); give(b, day(1));
    review(a, day(2)); review(b, day(2));
    const mine = copy(cards(a.d)), theirs = copy(cards(b.d));
    sync(a, day(2)); sync(b, day(2)); sync(a, day(2));
    [...mine, ...theirs].forEach(w => expect(words(a.d).find(x => x.id === w.id).stats.srsRev).toEqual(w.stats.srsRev));
    expect(snap(a.d)).toEqual(snap(b.d));
  });

  it('véletlen használat hat héten át, kihagyott és kapcsolat nélküli napokkal: egy adag naponta, egyetlen értékelés sem vész el', () => {
    for (let seed = 1; seed <= 12; seed++) {
      cloud = snap(start());
      given = new Map();
      const r = rnd(seed * 7919), a = device(), b = device();
      for (let i = 1; i <= 42; i++) {
        [a, b].forEach(x => {
          if (r() < 0.35) return; // ma nem nyílt meg
          give(x, day(i));
          const online = r() < 0.6;
          if (online && r() < 0.8) sync(x, day(i));
          // Egyszerre csak az egyik eszközön értékel (kapcsolat nélkül értékelni mindkettőn: a fenti, külön eset)
          if (x === a) review(x, day(i), () => r() < 0.7);
          if (r() < 0.5) { const w = words(x.d)[Math.floor(r() * N)]; Object.assign(w.stats.srs, { s: 20 + Math.floor(r() * 400), last: day(i), reps: w.stats.srs.reps + 1 }); }
          if (online) sync(x, day(i));
        });
        if (i % 7 === 0) {
          sync(a, day(i)); sync(b, day(i)); sync(a, day(i));
          expect(snap(a.d)).toEqual(snap(b.d));
          expect(most(a.d), `${seed}. menet, ${i}. nap`).toBeLessThanOrEqual(perDay);
        }
      }
      expect(cards(a.d).filter(w => rated(w.stats.srsRev)).length).toBeGreaterThan(2 * perDay);
    }
  });
});
