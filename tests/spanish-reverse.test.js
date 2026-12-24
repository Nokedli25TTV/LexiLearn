// Magyar → spanyol fordított kártyák: naponta legfeljebb 8 új, két eszközön együtt is; a japán és az angol napi 5-je, kártyái és
// tára változatlan (két eszközön: reverse-two-devices.test.js). A kártya csak a már stabil (legalább 7 napos közű), megtanult szóé, és legkorábban másnap jön.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootSpanish, copy, coreDocs, coreKeys, device, loadFrom, openSpanish, until, wait } from './harness/spanish.js';

const TODAY = '2026-09-29', TOMORROW = '2026-09-30';
const user = { uid: 'u1', email: 'teszt@example.com' };
let api, win, f, es, ja, en, doc;
const $ = id => doc.getElementById(id);
const text = el => el.textContent.replace(/\s+/g, ' ').trim();
const reversed = words => words.filter(w => w.stats.srsRev).map(w => w.id).sort();
const stable = (w, s) => Object.assign(w.stats, { streak: 5, totalCorrect: 6, learnedAt: '2026-08-20', srs: { due: '2026-10-20', s, d: 5, last: '2026-09-20', reps: 3, lapses: 0 } });
const reset = () => [es, ja, en].forEach(d => {
  d.words.forEach(w => { w.stats = { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }; });
  delete d.globalStats.reverseSeeded;
  d.practice = null;
});

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  ({ api, win, f, es } = await bootSpanish());
  ({ japanese: ja, english: en } = win.appData);
  doc = win.document;
  expect(await openSpanish(api)).toBe(true);
}, 60000);
beforeEach(() => { reset(); api.setMode('spanish'); });

describe('a napi keret', () => {
  it('spanyolul naponta legfeljebb 8 új, a legstabilabb szavaké; a maradék másnap', () => {
    es.words.slice(0, 20).forEach((w, i) => stable(w, 40 - i));
    win.seedSrsAll('spanish');
    expect(reversed(es.words)).toEqual(es.words.slice(0, 8).map(w => w.id).sort());
    expect(es.globalStats.reverseSeeded).toEqual({ day: TODAY, n: 8 });
    // Újabb betöltés, szinkron vagy ismétlés ma már nem ad többet
    win.seedSrsAll('spanish');
    win.startReviewSession();
    expect(reversed(es.words)).toHaveLength(8);
    expect(api.getDueCards(es.words)).toEqual([]); // ma még egyik sem esedékes
    expect(api.getDueCards(es.words, TOMORROW).filter(c => c.rev)).toHaveLength(8);
    // Mintha ez tegnap történt volna: ma újabb nyolc jön, a tegnapiak maradnak
    es.words.filter(w => w.stats.srsRev).forEach(w => { Object.assign(w.stats.srsRev, { due: TODAY, last: '2026-09-28' }); });
    es.globalStats.reverseSeeded.day = '2026-09-28';
    win.seedSrsAll('spanish');
    expect(reversed(es.words)).toEqual(es.words.slice(0, 16).map(w => w.id).sort());
    expect(api.getDueCards(es.words)).toHaveLength(8);
  });

  it('a tanulás alatti és a hét napnál rövidebb közű szó nem kap', () => {
    stable(es.words[0], 40);
    stable(es.words[1], 3);
    Object.assign(es.words[2].stats, { introducedAt: '2026-09-20', totalCorrect: 4, streak: 4 });
    win.seedSrsAll('spanish');
    expect(reversed(es.words)).toEqual([es.words[0].id]);
  });

  it('japánul és angolul marad a napi 5, külön számolva; a kandzsi és a radikál nem kap', () => {
    [es, ja, en, win.appData.kanji, win.appData.radicals].forEach(d => d.words.slice(0, 20).forEach((w, i) => stable(w, 40 - i)));
    win.seedSrsAll();
    expect([es, ja, en, win.appData.kanji, win.appData.radicals].map(d => reversed(d.words).length)).toEqual([8, 5, 5, 0, 0]);
    expect([es, ja, en].map(d => d.globalStats.reverseSeeded.n)).toEqual([8, 5, 5]);
    // HB-01: a keret japánul és angolul is két eszközön együtt érvényes. A szinkronból érkezett ráadásból a legstabilabb öt szóé marad,
    // a már értékelt és a korábbi napokon kiosztott kártyákhoz nem nyúl
    const own = reversed(ja.words), rated = { due: '2026-10-20', s: 9, d: 5, last: '2026-09-25', reps: 2, lapses: 0 }, older = { due: '2026-09-28', s: 0, d: 0, last: '2026-09-27', reps: 0, lapses: 0 };
    ja.words.slice(5, 12).forEach(w => { w.stats.srsRev = copy(ja.words[0].stats.srsRev); });
    ja.words[12].stats.srsRev = rated;
    ja.words[13].stats.srsRev = older;
    win.seedSrsAll('core');
    expect(reversed(ja.words)).toEqual([...own, ja.words[12].id, ja.words[13].id].sort());
    expect([ja.words[12].stats.srsRev, ja.words[13].stats.srsRev]).toEqual([rated, older]);
    [win.appData.kanji, win.appData.radicals].forEach(d => d.words.slice(0, 20).forEach(w => { w.stats = { streak: 0, totalCorrect: 0, totalWrong: 0, lastAttempt: null }; }));
  });
});

describe('a kártya', () => {
  it('másnap jön: elöl a magyar jelentés, beírt spanyol válasz; az értékelés csak a fordított kártyát ütemezi', () => {
    const w = es.words.find(x => x.en === 'la mesa');
    stable(w, 40);
    win.seedSrsAll('spanish');
    expect(w.stats.srsRev).toEqual({ due: TOMORROW, s: 0, d: 0, last: TODAY, reps: 0, lapses: 0 });
    Object.assign(w.stats.srsRev, { due: TODAY, last: '2026-09-28' }); // mintha tegnap készült volna
    const forward = copy(w.stats.srs);
    es.globalStats.reviewStyle = 'type';
    win.startReviewSession();
    expect(text(doc.querySelector('.review-card .learn-front'))).toBe('Magyar → spanyolasztal');
    expect(doc.querySelectorAll('.es-key')).toHaveLength(7);
    $('review-input').value = 'la mesa';
    win.submitReviewAnswer();
    expect(text($('review-verdict'))).toBe('Helyes.');
    win.rateReview(3);
    expect(w.stats.srsRev).toMatchObject({ reps: 1, last: TODAY, due: '2026-10-02' });
    expect(w.stats.srs).toEqual(forward);
  });

  it('amelyik nap az eredetit értékelted, a fordítottja holnapra marad', () => {
    const w = es.words.find(x => x.en === 'la mesa');
    stable(w, 40);
    w.stats.srsRev = { due: TODAY, s: 0, d: 0, last: '2026-09-28', reps: 0, lapses: 0 };
    expect(api.getDueCards(es.words)).toHaveLength(1);
    w.stats.srs.last = TODAY;
    expect(api.getDueCards(es.words)).toEqual([]);
    expect(api.cardDue(w, true)).toBe(TOMORROW);
  });
});

describe('két eszköz', () => {
  it('ha a szinkron előtt mindkettő kiosztotta a maga nyolcát, összefésülve is nyolc marad, mindkét helyen ugyanaz', async () => {
    const mine = es.words.slice(0, 8), theirs = es.words.slice(12, 20).map(w => w.id);
    es.words.slice(0, 20).forEach(w => stable(w, 3)); // egyik szó sem elég stabil: a közös kiindulásnál nincs fordított kártya
    await win.saveWords('spanish');
    await win.saveStats('spanish');
    await globalThis.__fakeAuth.emit(user);
    await wait(80);
    expect(await win.LexiFirebase.forcePush()).toBe(true);
    const phone = device(api, f), snap = await loadFrom(phone);
    expect(reversed(snap.words.spanish)).toEqual([]);

    // Kapcsolat nélkül itt nyolc szót ismételtünk, a telefonon másik nyolcat, és mindkettő kiosztotta a mai adagot
    const reviewed = s => ({ due: '2026-11-01', s, d: 5, last: TODAY, reps: 4, lapses: 0 });
    f.net.offline = true;
    mine.forEach((w, i) => { w.stats.srs = reviewed(40 - 2 * i); });
    win.seedSrsAll('spanish');
    expect(reversed(es.words)).toEqual(mine.map(w => w.id).sort());
    f.net.offline = false;
    theirs.forEach((id, i) => {
      const w = snap.words.spanish.find(x => x.id === id);
      Object.assign(w.stats, { srs: reviewed(39 - 2 * i), srsRev: { due: TOMORROW, s: 0, d: 0, last: TODAY, reps: 0, lapses: 0 } });
    });
    snap.stats.spanish.globalStats.reverseSeeded = { day: TODAY, n: 8 };
    await phone.save({ ...snap, updatedAt: Date.now() + 5000 });
    win.dispatchEvent(new Event('online'));

    // A tizenhatból a nyolc legstabilabb marad: itt is, a felhőben is
    const best = [...mine.slice(0, 4).map(w => w.id), ...theirs.slice(0, 4)].sort();
    expect(await until(async () => reversed(es.words).join() === best.join() && reversed((await loadFrom(device(api, f))).words.spanish).join() === best.join())).toBe(true);
    expect(es.globalStats.reverseSeeded).toEqual({ day: TODAY, n: 8 });
    // Az eredeti kártyák ismétlése mindkét oldalról megmaradt
    expect(es.words.filter(w => w.stats.srs?.last === TODAY).map(w => w.id).sort()).toEqual([...mine.map(w => w.id), ...theirs].sort());
    await win.LexiFirebase.forcePull();
    expect(reversed(es.words)).toEqual(best);
  });

  it('a spanyol kártyák kiosztása a japán és angol tárhoz és dokumentumokhoz nem nyúl', async () => {
    await win.saveWords('core');
    await win.LexiFirebase.forcePush();
    const keys = coreKeys(win), docs = coreDocs(f);
    es.words.slice(0, 20).forEach((w, i) => stable(w, 40 - i));
    win.seedSrsAll('spanish');
    await win.saveStats('spanish');
    expect(await win.LexiFirebase.forcePush()).toBe(true);
    expect(reversed(es.words)).toHaveLength(8);
    expect(coreKeys(win)).toEqual(keys);
    expect(coreDocs(f)).toEqual(docs);
  });
});
