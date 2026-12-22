// V13.163: a tanulási út (a NihonCore útja). A Kezdőlapon japán módban az Aktuális lecke alatt: első alkalommal a
// „Honnan indulsz?” kérdés, utána a következő lépés egy koppintással, alatta a haladás és az út. Az út képernyője a
// Kezdőlap alatt: a következő lépés, a haladás, a fejezetek (alapból a mostani és az utána következő kettő nyitva),
// fejezetenként a lépések állapota, alul a kezdőpont. A lépés a modul körét a lépés beállításaival indítja (a saját
// beállítások érintetlenek); a kör végén a lépés eredménye (60%-tól kész, a legjobb eredmény marad), az Új kör
// ugyanazt a lépést indítja, a Vissza az útra visz. Egy indításból egy kör számít. A lecke-lépés a lecke köreiből jön
// (az olvasóból indított kör is számít). A kana-lépés a Kana módban fut, utána vissza a japánba.
import { expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const BAD = /—|!|\p{Extended_Pictographic}/u;

it('Tanulási út: kezdőpont, Kezdőlap, az út képernyője, lépés indítása, eredmény, lecke-lépés, kana-lépés, mentés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('home');

  // Kezdőlap: Honnan indulsz? (az Aktuális lecke alatt)
  const host = doc.getElementById('home-path');
  expect(host.hidden).toBe(false);
  expect(host.previousElementSibling.id).toBe('home-current-lesson');
  expect(text(host.querySelector('.path-onboard-title'))).toBe('Honnan indulsz?');
  expect(text(host.querySelector('.path-onboard-sub'))).toBe('Ehhez igazítjuk az első lépéseket. Később bármikor átállíthatod.');
  const opts = [...host.querySelectorAll('.path-onboard-opt')];
  expect(opts.map(b => [b.getAttribute('onclick'), text(b.querySelector('b')), text(b.querySelector('.path-onboard-text > span'))])).toEqual([
    ["setPathLevel('zero')", 'Nulláról kezdem', 'Még nem olvasom a hiraganát és a katakanát.'],
    ["setPathLevel('kana')", 'A kanát már olvasom', 'Jöhet a nyelvtan: mondatok, igék, partikulák.']
  ]);
  expect(text(host)).not.toMatch(BAD);
  expect(ja.globalStats.path).toBeUndefined();

  // A kanát már olvasom: az első lépés az 1. lecke magyarázata; a kezdőpont a statisztikával mentődik
  api.setPathLevel('kana');
  expect(ja.globalStats.path).toEqual({ level: 'kana', steps: {} });
  expect(api._buildSaveObjects().stats.japanese.globalStats.path.level).toBe('kana');
  const card = () => host.querySelector('.path-card');
  expect(card().getAttribute('onclick')).toBe("startPathStep('l1-lesson')");
  expect(text(card().querySelector('.path-glyph'))).toBe('読');
  expect(text(card().querySelector('.path-card-kicker'))).toBe('Tanulási út');
  expect(text(card().querySelector('.path-card-title'))).toBe('Magyarázat: です, は, の');
  expect(text(card().querySelector('.path-card-meta'))).toBe('Lecke · 1. lépés');
  const map = host.querySelector('.path-card-map');
  expect(map.getAttribute('onclick')).toBe('openPathScreen()');
  expect(text(map)).toBe('0 / 279 lépés kész Az út');
  expect(map.querySelector('.lesson-progress').getAttribute('aria-valuemax')).toBe('279');

  // Más módban nincs kártya; az út képernyője japán módba vált
  api.setMode('english');
  expect(host.hidden).toBe(true);
  api.openPathScreen();
  expect(doc.body.dataset.screen).toBe('path');
  expect(doc.querySelector('.bottom-nav [data-screen="home"]').classList.contains('active')).toBe(true);
  expect(doc.getElementById('area-pick').dataset.area).toBe('japanese'); // V13.166: a fejléc területválasztója

  // Az út képernyője: haladás, a következő lépés, a fejezetek (a mostani és az utána következő kettő nyitva)
  const body = doc.getElementById('path-body');
  expect(text(doc.getElementById('path-sub'))).toBe('0 / 279 lépés kész');
  expect(text(body.querySelector('.path-card-kicker'))).toBe('Első lépés');
  expect(body.querySelector('.path-card-map')).toBeNull();
  const units = () => [...body.querySelectorAll('.path-unit')];
  const unit = id => body.querySelector(`.path-unit[data-unit="${id}"]`);
  const openIds = () => units().filter(u => u.classList.contains('is-open')).map(u => u.dataset.unit);
  expect(units()).toHaveLength(api.pathView({ level: 'kana' }, {}).units.length);
  expect(openIds()).toEqual(['u-l1', 'u-l2', 'u-l3']);
  expect(unit('u-l1').classList.contains('is-current')).toBe(true);
  const head = u => u.querySelector('.path-unit-head');
  expect(head(unit('u-l1')).getAttribute('aria-expanded')).toBe('true');
  expect(head(unit('u-kana')).getAttribute('aria-expanded')).toBe('false');
  expect(unit('u-kana').querySelector('.path-steps').hidden).toBe(true);
  expect([text(head(unit('u-l1')).querySelector('.path-unit-kicker')), text(head(unit('u-l1')).querySelector('.path-unit-title')), text(head(unit('u-l1')).querySelector('.path-unit-count'))])
    .toEqual(['Dekiru 1 · 1. lecke', 'Bemutatkozás', '0 / 5']);
  const rows = u => [...u.querySelectorAll('.path-step')];
  const row = id => body.querySelector(`.path-step-btn[onclick="startPathStep('${id}')"]`)?.closest('.path-step');
  expect(rows(unit('u-l1')).map(r => text(r.querySelector('.path-step-title')))).toEqual(['Magyarázat: です, は, の', 'Az 1. lecke mintái', 'Első mondatok', 'Hány éves?', 'Olvasás: Én és Ken']);
  expect(row('l1-lesson').className).toBe('path-step is-next');
  expect(row('l1-lesson').querySelector('.path-step-btn').getAttribute('aria-current')).toBe('step');
  expect(text(row('l1-lesson').querySelector('.path-step-meta'))).toBe('Lecke · Következő lépés · 60% kell');
  expect(text(row('l1-patterns').querySelector('.path-step-meta'))).toBe('Nyelvtani minták · 60% kell');
  expect(text(row('l1-read').querySelector('.path-step-meta'))).toBe('Lecke · Olvasás · 60% kell');
  // Az írás fejezete koppintásra nyílik: a lépései átugorva
  api.togglePathUnit('u-kana');
  expect(openIds()).toEqual(['u-kana', 'u-l1', 'u-l2', 'u-l3']);
  expect(rows(unit('u-kana')).map(r => [r.className, text(r.querySelector('.path-step-meta'))])).toEqual([
    ['path-step is-skipped', 'Lecke · Átugorva: már olvasod a kanát'],
    ['path-step is-skipped', 'Kana · Átugorva: már olvasod a kanát'],
    ['path-step is-skipped', 'Kana · Átugorva: már olvasod a kanát']
  ]);
  expect(text(head(unit('u-kana')).querySelector('.path-unit-count'))).toBe('0 / 0');
  api.togglePathUnit('u-kana');
  expect(openIds()).toEqual(['u-l1', 'u-l2', 'u-l3']);
  // Minden fejezet kinyitása, vissza
  const allBtn = () => body.querySelector('.path-foot .btn-quiet');
  expect(text(allBtn())).toBe('Minden fejezet kinyitása');
  api.togglePathUnitsAll();
  expect(openIds()).toHaveLength(units().length);
  expect(text(allBtn())).toBe('Vissza a rövid nézethez');
  api.togglePathUnitsAll();
  expect(openIds()).toEqual(['u-l1', 'u-l2', 'u-l3']);
  expect(text(body.querySelector('.path-level'))).toBe('Kezdőpont: A kanát már olvasom Nulláról kezdem');
  expect(body.querySelector('.path-level .link-btn').getAttribute('onclick')).toBe("setPathLevel('zero')");
  expect(text(body)).not.toMatch(BAD);

  // Minta-lépés: a lépés mintái felismerésben, a saját beállítások érintetlenek
  const savedOpts = JSON.stringify(ja.practiceOptions || {});
  await api.startPathStep('l1-patterns');
  expect(doc.body.dataset.screen).toBe('patternsquiz');
  let R = api.patternsQuizState();
  const stepPatterns = api.pathStepById('l1-patterns').preset.patterns;
  expect(R.mode).toBe('recognition');
  expect(R.cards.length).toBeGreaterThan(0);
  expect(R.cards.every(c => stepPatterns.includes(c.pattern.id))).toBe(true);
  // mind jó: a lépés kész
  R.cards.forEach(c => { api.patternsPick(c.options.findIndex(o => o.correct)); api.patternsNext(); });
  const quizBody = doc.getElementById('ptq-body');
  let end = quizBody.querySelector('.path-end');
  expect(end.className).toBe('path-end is-ok');
  expect(end.previousElementSibling.classList.contains('re-head')).toBe(true);
  expect(text(end.querySelector('.path-glyph'))).toBe('型');
  expect(text(end.querySelector('.path-end-kicker'))).toBe('Tanulási út · 1 / 279 lépés kész');
  expect(text(end.querySelector('.path-end-title'))).toBe('Az 1. lecke mintái');
  expect(text(end.querySelector('.path-end-sub'))).toBe('Lépés kész, 100%-os kör. Mehet a következő lépés.');
  // a következő lépés még a magyarázat (az út sorrendjében az első, ami nincs kész)
  expect(end.querySelector('.path-end-go').getAttribute('onclick')).toBe("startPathStep('l1-lesson')");
  expect(text(end.querySelector('.path-end-go'))).toBe('Következő lépés Magyarázat: です, は, の');
  expect(ja.globalStats.path.steps['l1-patterns']).toEqual({ best: 1, done: true, t: today });
  // V13.178: a mentés előtt az ablak megnézi a tár jelét, ezért pár lépéssel később ér a tárba
  await vi.waitFor(async () => expect((await win.localforage.getItem('lexi_stats')).japanese.globalStats.path.steps['l1-patterns'].done).toBe(true));
  const newRound = () => [...quizBody.querySelectorAll('button')].find(b => text(b) === 'Új kör');
  expect(newRound().getAttribute('onclick')).toBe('pathStepAgain()');
  expect(text(quizBody)).not.toMatch(BAD);
  expect(JSON.stringify(ja.practiceOptions || {})).toBe(savedOpts);

  // Új kör: ugyanaz a lépés; mind rossz: a lépés kész marad, a legjobb eredmény is
  await api.pathStepAgain();
  expect(doc.body.dataset.screen).toBe('patternsquiz');
  R = api.patternsQuizState();
  R.cards.forEach(c => { api.patternsPick(c.options.findIndex(o => !o.correct)); api.patternsNext(); });
  end = quizBody.querySelector('.path-end');
  expect(end.className).toBe('path-end');
  expect(text(end.querySelector('.path-end-sub'))).toBe('Most 0%. A lépéshez 60% kell, egy újabb körrel meglesz.');
  expect(end.querySelector('.path-end-go')).toBeNull();
  expect(ja.globalStats.path.steps['l1-patterns']).toEqual({ best: 1, done: true, t: today });
  // a Hibásak újra már nem számít a lépésbe (egy indításból egy kör)
  api.patternsRetryWrong();
  R = api.patternsQuizState();
  R.cards.forEach(c => { api.patternsPick(c.options.findIndex(o => o.correct)); api.patternsNext(); });
  expect(quizBody.querySelector('.path-end')).toBeNull();
  expect(newRound().getAttribute('onclick')).toBe('pathStepAgain()');
  // Vissza: az útra; a lépés kész, pipával és a legjobb eredménnyel
  api.patternsQuizDone();
  expect(doc.body.dataset.screen).toBe('path');
  expect(api.pathSession()).toBeNull();
  expect(row('l1-patterns').className).toBe('path-step is-done');
  expect(row('l1-patterns').querySelector('.path-glyph-check')).not.toBeNull();
  expect(text(row('l1-patterns').querySelector('.path-step-meta'))).toBe('Nyelvtani minták · Kész · legjobb köröd 100%');
  expect(text(doc.getElementById('path-sub'))).toBe('1 / 279 lépés kész');
  expect(text(head(unit('u-l1')).querySelector('.path-unit-count'))).toBe('1 / 5');

  // Más képernyőre lépve a munkamenet véget ér: a modul saját köre nem számít a lépésbe
  await api.startPathStep('first-sentences');
  expect(doc.body.dataset.screen).toBe('sentencequiz');
  expect(api.pathSession()).toMatchObject({ stepId: 'first-sentences', module: 'sentence', used: false });
  api.quitSentenceQuiz();
  expect(doc.body.dataset.screen).toBe('path');
  expect(api.pathSession()).toBeNull();
  expect(ja.globalStats.path.steps['first-sentences']).toBeUndefined();
  await api.startPathStep('first-sentences');
  api.showScreen('home');
  expect(api.pathSession()).toBeNull();

  // Lecke-lépés: az olvasás köre az útról; a lecke összesítőjén a lépés, a Vissza az útra visz
  api.showScreen('path');
  await api.startPathStep('l1-read');
  expect(doc.body.dataset.screen).toBe('coursequiz');
  const C = api.courseQuizState();
  expect(C.kind).toBe('read');
  while (C.idx < C.cards.length) { const c = C.cards[C.idx]; api.courseQuizPick(c.options.indexOf(c.q.a)); api.courseQuizNext(); }
  const lq = doc.getElementById('lq-body');
  end = lq.querySelector('.path-end');
  expect(end.className).toBe('path-end is-ok');
  expect(text(end.querySelector('.path-end-title'))).toBe('Olvasás: Én és Ken');
  expect(text(end.querySelector('.path-end-kicker'))).toBe('Tanulási út · 2 / 279 lépés kész');
  expect(ja.globalStats.courseRounds.l1.read).toMatchObject({ best: 100, passed: today });
  expect(ja.globalStats.path.steps['l1-read']).toBeUndefined(); // a lecke-lépés a lecke köréből jön
  const backBtn = [...lq.querySelectorAll('button')].find(b => b.getAttribute('onclick') === 'courseQuizBack()');
  expect(text(backBtn)).toBe('Vissza az útra');
  api.courseQuizBack();
  expect(doc.body.dataset.screen).toBe('path');
  expect(doc.querySelector('.gr-reader.open')).toBeNull();
  expect(row('l1-read').className).toBe('path-step is-done');

  // A magyarázat lépése az olvasót nyitja az út fölött; az olvasó végén az ellenőrző kör a lépésé
  await api.startPathStep('l1-lesson');
  expect(doc.querySelector('.gr-reader.open')).not.toBeNull();
  expect(doc.body.dataset.screen).toBe('path');
  expect(api.pathSession()).toMatchObject({ stepId: 'l1-lesson', module: 'lesson' });
  api.startCourseRound(api.courseKey('l1'), 'check');
  expect(doc.body.dataset.screen).toBe('coursequiz');
  const K = api.courseQuizState();
  while (K.idx < K.cards.length) { const c = K.cards[K.idx]; api.courseQuizPick(K.idx === 0 ? -1 : c.options.indexOf(c.q.a)); api.courseQuizNext(); }
  end = lq.querySelector('.path-end');
  expect(text(end.querySelector('.path-end-title'))).toBe('Magyarázat: です, は, の');
  expect(text(end.querySelector('.path-end-sub'))).toMatch(/^Lépés kész, \d+%-os kör\. Mehet a következő lépés\.$/);
  expect(end.querySelector('.path-end-go').getAttribute('onclick')).toBe("startPathStep('first-sentences')");
  api.quitCourseQuiz();
  expect(doc.body.dataset.screen).toBe('path');
  expect(text(doc.getElementById('path-sub'))).toBe('3 / 279 lépés kész');

  // Az olvasóból indított lecke-kör is számít (az út nélkül): a 2. lecke magyarázata kész az úton
  api.showScreen('grammar');
  await api.openGrammar(api.courseKey('l2'), 'rounds');
  api.startCourseRound(api.courseKey('l2'), 'check');
  const L = api.courseQuizState();
  while (L.idx < L.cards.length) { const c = L.cards[L.idx]; api.courseQuizPick(c.options.indexOf(c.q.a)); api.courseQuizNext(); }
  expect(lq.querySelector('.path-end')).toBeNull();
  expect(text([...lq.querySelectorAll('button')].find(b => b.getAttribute('onclick') === 'courseQuizBack()'))).toBe('Vissza a leckéhez');
  api.courseQuizBack();
  api.closeGrammar();
  api.showScreen('path');
  expect(openIds()).toEqual(['u-l1', 'u-l2', 'u-l3']); // a következő lépés (Első mondatok) még az 1. leckében
  expect(row('l2-lesson').className).toBe('path-step is-done');
  expect(text(doc.getElementById('path-sub'))).toBe('4 / 279 lépés kész');

  // Kana-lépés (nulláról): a Kana módban fut a 46 hiraganán, olvasás választósan; a végén vissza a japán módba
  api.setPathLevel('zero');
  expect(text(doc.getElementById('path-sub'))).toBe('4 / 282 lépés kész');
  expect(text(body.querySelector('.path-card-title'))).toBe('Magyarázat: írás és kiejtés');
  const kanaSaved = JSON.stringify(ja.practiceOptions?.kana || null);
  await api.startPathStep('kana-hira');
  expect(doc.body.dataset.screen).toBe('kanaquiz');
  expect(doc.getElementById('area-pick').dataset.area).toBe('kana');
  const Q = api.kanaQuizState();
  expect(Q.items.every(it => it.dir === 'read' && /^[ぁ-ん]$/.test(it.ch))).toBe(true);
  expect(Q.items.length).toBeGreaterThan(0);
  while (Q.idx < Q.items.length) { const c = Q.cur; api.kanaPick(c.options.findIndex(o => o === c.k)); api.kanaNext(); }
  end = doc.querySelector('#kq-body .path-end');
  expect(end.className).toBe('path-end is-ok');
  expect(text(end.querySelector('.path-end-title'))).toBe('Hiragana');
  expect(ja.globalStats.path.steps['kana-hira']).toMatchObject({ best: 1, done: true });
  expect(JSON.stringify(ja.practiceOptions?.kana || null)).toBe(kanaSaved);
  api.kanaQuizDone();
  expect(doc.body.dataset.screen).toBe('path');
  expect(doc.getElementById('area-pick').dataset.area).toBe('japanese');
  expect(text(doc.getElementById('path-sub'))).toBe('5 / 282 lépés kész');

  // Kezdőlap: a következő lépés és a haladás
  api.showScreen('home');
  expect(text(card().querySelector('.path-card-title'))).toBe('Magyarázat: írás és kiejtés');
  expect(text(card().querySelector('.path-card-meta'))).toBe('Lecke · 1. lépés');
  expect(text(host.querySelector('.path-card-map-text'))).toBe('5 / 282 lépés kész Az út');
});
