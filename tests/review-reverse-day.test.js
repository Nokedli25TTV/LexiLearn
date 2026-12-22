// V13.178: a fordított kártya legkorábban a szó eredeti (japán → magyar) értékelése utáni napon jön: ugyanaznap se új
// kártyaként, se egy már meglévő, ma esedékes fordított kártyával nem kerül vissza a szó. Az eredeti ütemezése változatlan.
import { expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const TODAY = '2026-09-29', TOMORROW = '2026-09-30', FAR = '2027-06-01';
const wait = ms => new Promise(r => setTimeout(r, ms));

it('aznap értékelt szó fordítottja csak másnap esedékes: új és meglévő kártyával, újraindítás után és futó sorban is', async () => {
  const { api, win } = await bootApp();
  await wait(50);
  api.setMode('japanese');
  const ja = win.appData.japanese;
  ja.globalStats.reviewStyle = 'self';
  ja.globalStats.reverseSeeded = undefined;
  const [fresh, has, onlyRev] = ja.words;
  const srs = (due, more) => ({ due, s: 15, d: 5, last: '2026-09-14', reps: 3, lapses: 0, ...more });
  ja.words.forEach(w => { delete w.stats.srs; delete w.stats.srsRev; });
  fresh.stats = { learnedAt: '2026-08-01', srs: srs(TODAY) };                       // még nincs fordított kártyája
  has.stats = { learnedAt: '2026-08-01', srs: srs(TODAY), srsRev: srs('2026-09-20') }; // régóta esedékes fordított
  onlyRev.stats = { learnedAt: '2026-08-01', srs: srs(FAR), srsRev: srs(TODAY) };     // az eredeti nem esedékes: ma jöhet
  const answer = async rating => { win.flipReviewCard(); win.rateReview(rating); await wait(300); };

  win.startReviewSession();
  const queue = [...ja.practice.queue];
  expect(queue.sort()).toEqual([fresh.id, has.id, `r:${onlyRev.id}`].sort());
  expect(fresh.stats.srsRev).toMatchObject({ due: TOMORROW, reps: 0 }); // az új fordított kártya holnaptól

  while (ja.practice.queue[0] === `r:${onlyRev.id}`) await answer(3);
  await answer(3);
  await answer(3);
  await answer(3);
  expect(ja.practice.queue).toEqual([]);
  // Az eredeti ütemezés a megszokott: 15 napos stabilitás, 15 nap után Jó
  const plain = { id: 'x', stats: { srs: srs(TODAY) } };
  api.rateWord(plain, 3, TODAY);
  expect(fresh.stats.srs).toEqual(plain.stats.srs);
  expect(has.stats.srs).toEqual(plain.stats.srs);

  // Ma már semmi, holnap mindkettő; a számok egyeznek a sorral
  expect(api.getDueCards(ja.words, TODAY)).toEqual([]);
  expect(api.dueForecast(ja.words, TODAY)).toMatchObject({ due: 0, tomorrow: 2 });
  expect(api.computeForecast(ja.words, TODAY).slice(0, 2).map(x => x.n)).toEqual([0, 2]);
  api.seedSrsAll(); // az app következő indítása
  expect(api.getDueCards(ja.words, TODAY)).toEqual([]);
  expect(api.getDueCards(ja.words, TOMORROW).map(c => [c.word.id, c.rev]).sort()).toEqual([[fresh.id, true], [has.id, true]].sort());
  expect(has.stats.srsRev).toEqual(srs('2026-09-20')); // a meglévő fordított kártya állapota érintetlen

  // Egy már elindított sorban is kimarad, ha közben (másik ablakban, másik eszközön) ma értékelték az eredetit
  has.stats.srs = srs(FAR);
  onlyRev.stats = { learnedAt: '2026-08-01', srs: srs('2026-09-10') };
  win.startReviewSession();
  expect(ja.practice.queue).toEqual([onlyRev.id, `r:${has.id}`]);
  has.stats.srs = srs(FAR, { last: TODAY });
  await answer(3);
  expect(ja.practice.queue).toEqual([]);
  expect(ja.practice.batchIds).toEqual([onlyRev.id]);
  expect(has.stats.srsRev).toEqual(srs('2026-09-20'));
  vi.useRealTimers();
});
