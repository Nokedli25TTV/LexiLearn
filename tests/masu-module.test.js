// V13.161: Alap igék a NihonCore „Alap igék (Masu forma)” moduljából. A Gyakorlás Modulok nézetében a Mondat-Mester
// után, a Ragozás előtt (動, barna csempe). A képernyőn a magyarázat, a bemutató (ige, idő, polaritás, kérdő alak; élő
// alak és példamondat, felolvasás), a mód (Összerakó vagy Gyorskör), az Összerakónál kategóriák, igék, alakok (idő,
// polaritás, forma; mindegyikből legalább egy) és a kör hossza (1, 5, 10, 16), a Gyorskörnél az időkorlát (5 mp, 10 mp,
// nincs), alul a haladás. Összerakó: ige, cella a 2 × 2-es rácsban, kérdő kapcsoló, Ellenőrzés; visszajelzés mezőnként,
// a helyes alak, felolvasás. Gyorskör: négy alak, pont és sorozat, időkorlát, billentyűk (1–4). A válaszok a napi
// naplóba kerülnek; a kör végén a mutatók, a gyakorolandók, hibásak újra; kilépéskor a megkezdett kör mentődik.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const perfRow = r => [text(r.querySelector('.perf-name > span')), text(r.querySelector('.perf-name small')), text(r.querySelector('.perf-pct'))];
const kpis = el => [...el.querySelectorAll('.re-kpis .kpi')].map(k => [text(k.querySelector('dt')), text(k.querySelector('dd'))]);
const errRows = el => [...el.querySelectorAll('.re-errors .re-err')].map(r => [text(r.querySelector('.re-err-word > span')), text(r.querySelector('.re-err-kind')), text(r.querySelector('.re-err-meaning'))]);
const tick = () => new Promise(r => setTimeout(r, 0));
const BAD = /—|!|\p{Extended_Pictographic}/u;

it('Alap igék: kártya, magyarázat, bemutató, beállítások, Összerakó, Gyorskör, napló, eredmény, mentés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  const key = k => doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true }));
  api.setMode('japanese');
  api.showScreen('modules');

  // A kártya a Modulok nézetben, a Mondat-Mester után, a Ragozás előtt
  const entry = () => doc.querySelector('#modules-body .masu-entry-btn');
  expect(entry().getAttribute('onclick')).toBe('openMasuScreen()');
  // V13.174: a Szavak és alakok csoport első kártyája, utána a Ragozás
  expect(entry().closest('.mods-group').getAttribute('aria-labelledby')).toBe('mods-forms');
  expect(entry().previousElementSibling).toBeNull();
  expect(entry().nextElementSibling.classList.contains('conj-entry-btn')).toBe(true);
  expect(text(entry().querySelector('.module-icon'))).toBe('動');
  expect(entry().querySelector('.module-icon').className).toBe('module-icon is-brown');
  expect(text(entry().querySelector('.module-phase'))).toBe('Masu-alak');
  expect(text(entry().querySelector('.module-title'))).toBe('Alap igék');
  expect(text(entry().querySelector('.module-desc'))).toBe('Létezés, étkezés, vásárlás és mozgás udvarias masu-alakban.');
  expect(text(entry().querySelector('.module-meta'))).toBe('JLPT N5 · 8 ige');

  // A képernyő: magyarázat, bemutató, mód, szűrők, kör hossza; haladás még nincs
  api.openMasuScreen();
  expect(doc.body.dataset.screen).toBe('masu');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  const body = doc.getElementById('mv-body');
  const sub = () => [...doc.getElementById('mv-sub').children].map(text).join(' ');
  const titles = () => [...body.querySelectorAll('.pf-title')].map(text);
  const cta = () => body.querySelector('.kana-start .cta-learn');
  expect(sub()).toBe('8 / 8 ige 64 / 64 alak');
  expect(titles()).toEqual(['Magyarázat', 'Próbáld ki', 'Gyakorlás', 'Kategóriák', 'Igék', 'Alakok', 'Kör hossza']);
  const exp = body.querySelector('[aria-labelledby="mv-exp"] .pf-text');
  expect([...exp.querySelectorAll('b')].map(text)).toEqual(['ます (masu)', 'idő', 'polaritás', 'か']);
  expect([...exp.querySelectorAll('i')].map(text)).toEqual(['tabe-', 'iki-', 'ari-']);
  expect(text(body.querySelector('.mv-explain-jp'))).toBe('動詞の「ます形」は丁寧な表現です。時制（現在・過去）と肯定／否定で4つの形があります。');
  expect(text(cta())).toBe('Kör indítása · 5 feladat');
  expect(body.querySelector('#mv-prog')).toBeNull();
  expect(text(body)).not.toMatch(BAD);

  // A bemutató: alapból あります; az ige, az idő, a polaritás és a kérdő alak élőben váltja az alakot és a mondatot
  const demo = () => doc.getElementById('mv-demo-box');
  const demoOut = () => [text(demo().querySelector('.mv-form')), text(demo().querySelector('.mv-form .mv-suffix')), text(demo().querySelector('.mv-form-ro')), text(demo().querySelector('.mv-example')), text(demo().querySelector('.mv-example-hu'))];
  expect(demoOut()).toEqual(['あります', 'ます', 'arimasu', '机の上に本があります。', 'Az asztalon van egy könyv.']);
  expect([...demo().querySelectorAll('.mv-cat')].map(text)).toEqual(['Létezés', 'Fogyasztás', 'Mozgás']);
  expect([...demo().querySelectorAll('[role="radio"].chip')].map(text)).toEqual(['あります élettelen', 'います élő', '食べます eszik', '飲みます iszik', '買います vesz', '行きます megy', '来ます jön', '帰ります hazatér']);
  expect([...demo().querySelectorAll('.segmented [role="radio"]')].map(b => [text(b), b.getAttribute('aria-checked')])).toEqual([['Most', 'true'], ['Régen', 'false'], ['Állítás', 'true'], ['Tagadás', 'false']]);
  const focusAt = k => demo().querySelector(`[data-k="${k}"]`).focus();
  const live = doc.getElementById('mv-demo-out');
  expect(live.getAttribute('aria-live')).toBe('polite');
  expect(live.nextElementSibling.id).toBe('mv-demo-ctl'); // felül az eredmény, alatta a kapcsolók
  focusAt('dv-tabemasu');
  api.setMasuDemoVerb('tabemasu');
  expect(doc.getElementById('mv-demo-out')).toBe(live); // az élő régió megmarad, csak a tartalma cserélődik
  expect(doc.activeElement.dataset.k).toBe('dv-tabemasu'); // a fókusz az újrarajzolás után is a gombon
  expect(demo().querySelector('[data-k="dv-tabemasu"]').getAttribute('aria-checked')).toBe('true');
  api.setMasuDemoTense('Past');
  api.setMasuDemoPolarity('Negative');
  focusAt('dq');
  api.toggleMasuDemoQuestion();
  expect(doc.activeElement.dataset.k).toBe('dq');
  expect(demo().querySelector('[data-k="dq"]').getAttribute('aria-checked')).toBe('true');
  expect(demoOut()).toEqual(['食べませんでしたか', 'ませんでした', 'tabemasen deshita ka', 'おいしい寿司を食べませんでしたか？', 'Nem ettél finom sushit?']);
  expect(text(demo().querySelector('.mv-form .mv-qmark'))).toBe('か');
  api.setMasuDemoVerb('nincs'); api.setMasuDemoTense('Future'); // ismeretlen érték: nem változik
  expect(text(demo().querySelector('.mv-form'))).toBe('食べませんでしたか');
  // A magyar fordítás is a kiválasztott alakban: idő, polaritás és kérdő alak szerint
  const pair = () => [text(demo().querySelector('.mv-example')), text(demo().querySelector('.mv-example-hu'))];
  api.toggleMasuDemoQuestion(); // kijelentő
  expect(pair()).toEqual(['おいしい寿司を食べませんでした。', 'Nem ettem finom sushit.']);
  api.setMasuDemoPolarity('Affirmative');
  expect(pair()).toEqual(['おいしい寿司を食べました。', 'Finom sushit ettem.']);
  api.setMasuDemoTense('Non-past');
  expect(pair()).toEqual(['おいしい寿司を食べます。', 'Finom sushit eszem.']);
  api.setMasuDemoPolarity('Negative');
  expect(pair()).toEqual(['おいしい寿司を食べません。', 'Nem eszem finom sushit.']);
  api.toggleMasuDemoQuestion(); // kérdő
  expect(pair()).toEqual(['おいしい寿司を食べませんか？', 'Nem eszel finom sushit?']);
  api.setMasuDemoPolarity('Affirmative');
  expect(pair()).toEqual(['おいしい寿司を食べますか？', 'Finom sushit eszel?']);
  api.setMasuDemoTense('Past');
  expect(pair()).toEqual(['おいしい寿司を食べましたか？', 'Finom sushit ettél?']);
  api.setMasuDemoVerb('ikimasu'); // múltban 昨日 (tegnap) a 明日 (holnap) helyett
  expect(pair()).toEqual(['昨日、日本へ行きましたか？', 'Tegnap Japánba mentél?']);
  api.setMasuDemoTense('Non-past'); api.setMasuDemoPolarity('Negative'); api.toggleMasuDemoQuestion();
  expect(pair()).toEqual(['明日、日本へ行きません。', 'Holnap nem megyek Japánba.']);
  api.setMasuDemoVerb('tabemasu'); api.setMasuDemoTense('Past'); api.toggleMasuDemoQuestion();
  expect(text(demo().querySelector('.mv-form'))).toBe('食べませんでしたか');
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});
  api.masuDemoSpeak();
  await tick();
  expect(decodeURIComponent(audio.src)).toContain('q=食べませんでしたか');
  expect(ja.practiceOptions?.masu).toBeUndefined(); // a bemutató nem beállítás

  // Szűrők: a kategória az igéit kapcsolja; mindegyik csoportból legalább egy marad
  const chips = id => [...body.querySelectorAll(`[aria-labelledby="${id}"] .chip`)].map(c => [text(c), c.getAttribute('aria-pressed')]);
  expect(chips('mv-cats')).toEqual([['Létezés 2 / 2', 'true'], ['Fogyasztás 3 / 3', 'true'], ['Mozgás 3 / 3', 'true']]);
  expect(chips('mv-forms')).toEqual([['Most (jelen)', 'true'], ['Régen (múlt)', 'true'], ['Állító', 'true'], ['Tagadó', 'true'], ['Kijelentő', 'true'], ['Kérdő', 'true']]);
  api.toggleMasuCategory('existence');
  expect(sub()).toBe('6 / 8 ige 48 / 64 alak');
  expect(chips('mv-cats')[0]).toEqual(['Létezés 0 / 2', 'false']);
  expect(chips('mv-verbs').slice(0, 3)).toEqual([['あります élettelen', 'false'], ['います élő', 'false'], ['食べます eszik', 'true']]);
  api.toggleMasuVerb('imasu');
  expect(chips('mv-cats')[0]).toEqual(['Létezés 1 / 2', 'true']);
  api.toggleMasuCategory('existence'); // van bekapcsolt igéje: mind kikapcsol
  expect(chips('mv-cats')[0]).toEqual(['Létezés 0 / 2', 'false']);
  api.toggleMasuCategory('consumption'); api.toggleMasuCategory('movement');
  expect(text(doc.getElementById('toast'))).toBe('Kategóriák: legalább egy maradjon bekapcsolva.');
  expect(sub()).toBe('3 / 8 ige 24 / 64 alak');
  ['ikimasu', 'kimasu'].forEach(api.toggleMasuVerb);
  api.toggleMasuVerb('kaerimasu');
  expect(text(doc.getElementById('toast'))).toBe('Igék: legalább egy maradjon bekapcsolva.');
  expect(sub()).toBe('1 / 8 ige 8 / 64 alak');
  api.toggleMasuFilter('tense', 'Non-past');
  api.toggleMasuFilter('tense', 'Past');
  expect(text(doc.getElementById('toast'))).toBe('Idő: legalább egy maradjon bekapcsolva.');
  api.toggleMasuFilter('question', 'false');
  api.toggleMasuFilter('question', 'true');
  expect(text(doc.getElementById('toast'))).toBe('Forma: legalább egy maradjon bekapcsolva.');
  api.toggleMasuFilter('polarity', 'Negative');
  api.toggleMasuFilter('mood', 'x'); // ismeretlen: nem változik
  expect(sub()).toBe('1 / 8 ige 1 / 64 alak');
  expect(text(body.querySelector('[aria-labelledby="mv-forms"] .cj-note'))).toBe('Lehetséges alakok: 1 / 64. Mindegyik csoportból legalább egy marad.');
  api.setMasuCount(16); api.setMasuCount(7);
  expect(text(body.querySelector('[aria-labelledby="mv-count"] .segmented .active'))).toBe('16');
  expect(ja.practiceOptions.masu).toEqual({
    mode: 'matrix', count: 16, time: 5,
    verbs: { arimasu: false, imasu: false, tabemasu: false, nomimasu: false, kaimasu: false, ikimasu: false, kimasu: false, kaerimasu: true },
    tense: { 'Non-past': false, Past: true }, polarity: { Affirmative: true, Negative: false }, question: { false: false, true: true }
  });

  // Egy alakból 16 feladat: ugyanaz az alak, és csak a bekapcsolt ige gombja
  expect(api.startMasuRound()).toBe(true);
  expect(doc.body.dataset.screen).toBe('masuquiz');
  let st = api.masuQuizState();
  expect(st.items).toHaveLength(16);
  expect(new Set(st.items.map(t => api.masuStateKey(t.expected)))).toEqual(new Set(['kaerimasu|Past|Affirmative|q']));
  const qb = doc.getElementById('msq-body');
  expect([...qb.querySelectorAll('.mv-verb')].map(b => b.dataset.verb)).toEqual(['kaerimasu']);
  expect([...qb.querySelectorAll('.mv-cat')].map(text)).toEqual(['Mozgás']);
  api.quitMasuQuiz();
  expect(doc.body.dataset.screen).toBe('masu');
  expect(ja.globalStats.masu?.rounds || []).toHaveLength(0); // válasz nélkül nincs mentett kör

  // Vissza mindenre
  ['arimasu', 'imasu', 'tabemasu', 'nomimasu', 'kaimasu', 'ikimasu', 'kimasu'].forEach(api.toggleMasuVerb);
  api.toggleMasuFilter('tense', 'Non-past'); api.toggleMasuFilter('polarity', 'Negative'); api.toggleMasuFilter('question', 'false');
  api.setMasuCount(5);
  expect(sub()).toBe('8 / 8 ige 64 / 64 alak');
  expect(api.startMasuRound()).toBe(true);
  st = api.masuQuizState();
  expect(st.items).toHaveLength(5);
  expect(new Set(st.items.map(t => api.masuStateKey(t.expected))).size).toBe(5);
  api.quitMasuQuiz();

  // Az Összerakó: három kijelölt feladat
  const task = (verb, tense, polarity, question, subjectIdx = 0) => {
    const expected = { verb, tense, polarity, question };
    return { expected, subjectIdx, prompt: api.masuPrompt(expected, subjectIdx), context: api.masuContext(expected) };
  };
  const t1 = task('tabemasu', 'Past', 'Negative', true);
  const t2 = task('arimasu', 'Non-past', 'Affirmative', false);
  const t3 = task('kimasu', 'Past', 'Affirmative', false);
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  api.runMasuItems('matrix', [t1, t2, t3], { verbs: api.masuDefaultFilters().verbs });
  expect(doc.body.dataset.screen).toBe('masuquiz');
  expect(text(doc.getElementById('msq-count'))).toBe('1 / 3');
  const card = () => qb.querySelector('.mv-card');
  expect(text(card().querySelector('.kq-kind'))).toBe('Összerakó · Fogyasztás');
  expect(text(card().querySelector('.mv-prompt'))).toBe('Nem ettél sushit?');
  expect(text(card().querySelector('.mv-context'))).toBe('fogyasztás · múlt · tagadó · kérdő');
  expect([...qb.querySelectorAll('.mv-step-label')].map(text)).toEqual(['1. Melyik ige?', '2. Idő és polaritás']);
  expect([...qb.querySelectorAll('.mv-verb')].map(text)).toEqual(['あります élettelen', 'います élő', '食べます eszik', '飲みます iszik', '買います vesz', '行きます megy', '来ます jön', '帰ります hazatér']);
  expect([...qb.querySelectorAll('.mv-matrix > span')].map(text)).toEqual(['', 'Most', 'Régen', 'Állítás', 'Tagadás']);
  expect([...qb.querySelectorAll('.mv-cell')].map(b => [text(b), b.getAttribute('aria-label')])).toEqual([
    ['ます masu', 'Most, állítás: ます'], ['ました mashita', 'Régen, állítás: ました'],
    ['ません masen', 'Most, tagadás: ません'], ['ませんでした masen deshita', 'Régen, tagadás: ませんでした']
  ]);
  const check = () => doc.getElementById('msq-check');
  const preview = () => text(doc.getElementById('msq-preview'));
  expect(check().disabled).toBe(true);
  expect(preview()).toBe('Válassz igét és alakot.');
  api.masuCheckTask(); // még nincs választás: semmi
  expect(api.masuQuizState().answers).toHaveLength(0);
  api.masuPickVerb('tabemasu');
  expect(check().disabled).toBe(true);
  expect(qb.querySelector('.mv-verb[data-verb="tabemasu"]').getAttribute('aria-pressed')).toBe('true');
  api.masuPickCell('Past', 'Negative');
  expect(check().disabled).toBe(false);
  expect(preview()).toBe('Az alak 食べませんでした tabemasen deshita');
  api.toggleMasuQuestion();
  expect(doc.getElementById('msq-q').getAttribute('aria-checked')).toBe('true');
  expect(preview()).toBe('Az alak 食べませんでしたか tabemasen deshita ka');
  key('Enter'); // Enter a kártyán még nem lép tovább (az Ellenőrzés gomb)
  expect(api.masuQuizState().answers).toHaveLength(0);
  api.masuCheckTask();
  const fb = () => doc.getElementById('msq-feedback');
  const fields = () => [...fb().querySelectorAll('.mv-field')].map(r => [r.className.replace('mv-field ', ''), text(r.querySelector('.mv-field-name')), text(r.querySelector('.mv-field-val'))]);
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Tökéletes +10 pont');
  expect(fields()).toEqual([['is-ok', 'Ige', 'Tabemasu'], ['is-ok', 'Idő', 'Régen'], ['is-ok', 'Polaritás', 'Tagadás'], ['is-ok', 'Forma', 'Kérdő']]);
  expect(text(fb().querySelector('.mv-answer'))).toBe('Helyes alak 食べませんでしたか tabemasen deshita ka');
  expect(doc.getElementById('msq-checkbar').hidden).toBe(true);
  expect(doc.getElementById('msq-next').hidden).toBe(false);
  expect(text(doc.getElementById('msq-next'))).toBe('Tovább');
  expect(qb.querySelector('.mv-verb[data-verb="tabemasu"]').className).toContain('is-correct');
  expect([...qb.querySelectorAll('.mv-verb, .mv-cell')].every(b => b.disabled)).toBe(true);
  api.masuPickVerb('imasu'); // lezárva
  expect(api.masuQuizState().cur.verb).toBe('tabemasu');
  expect(ja.globalStats.daily[today]).toMatchObject({ a: daily0.a + 1, c: daily0.c + 1 });
  expect(ja.globalStats.studyDays[today]).toBe(true);
  const ms = ja.globalStats.masu;
  expect(ms.totals.matrix).toEqual({ c: 1, w: 0 });
  expect(ms.verbs.tabemasu).toEqual({ c: 1, w: 0 });
  api.masuSpeak();
  await tick();
  expect(decodeURIComponent(audio.src)).toContain('q=食べませんでしたか');
  expect(text(qb)).not.toMatch(BAD);
  key('Enter');

  // 2. Hibás: más ige, más idő, kérdő; mezőnként a te választásod és a helyes
  expect(text(doc.getElementById('msq-count'))).toBe('2 / 3');
  expect(text(card().querySelector('.mv-prompt'))).toBe('Van ott egy könyv.');
  expect(text(card().querySelector('.kq-kind'))).toBe('Összerakó · Létezés');
  api.masuPickVerb('imasu'); api.masuPickCell('Past', 'Affirmative'); api.toggleMasuQuestion();
  api.masuCheckTask();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Volt hiba, itt vannak a részletek');
  expect(fields()).toEqual([
    ['is-bad', 'Ige', 'te: Imasu, helyes: Arimasu'], ['is-bad', 'Idő', 'te: Régen, helyes: Most'],
    ['is-ok', 'Polaritás', 'Állítás'], ['is-bad', 'Forma', 'te: Kérdő, helyes: Kijelentő']
  ]);
  expect(text(fb().querySelector('.mv-answer'))).toBe('Helyes alak あります arimasu');
  expect(qb.querySelector('.mv-verb[data-verb="imasu"]').className).toContain('is-wrong');
  expect(qb.querySelector('.mv-verb[data-verb="arimasu"]').className).toContain('is-correct');
  expect(qb.querySelector('.mv-cell[data-t="Past"][data-p="Affirmative"]').className).toContain('is-wrong');
  expect(qb.querySelector('.mv-cell[data-t="Non-past"][data-p="Affirmative"]').className).toContain('is-correct');
  expect(doc.getElementById('msq-q').className).toContain('is-wrong');
  expect(ms.fields).toEqual({ verb: 1, tense: 1, question: 1 });
  expect(ms.verbs.arimasu).toEqual({ c: 0, w: 1 });
  api.masuNext();

  // 3. Helyes; az utolsó után Eredmények
  expect(text(doc.getElementById('msq-next'))).toBe('Eredmények');
  expect(text(card().querySelector('.mv-prompt'))).toBe('A barátom jött.');
  api.masuPickVerb('kimasu'); api.masuPickCell('Past', 'Affirmative');
  api.masuCheckTask();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Tökéletes +10 pont');
  api.masuNext();

  // A kör vége
  const quiz = doc.getElementById('screen-masu-quiz');
  expect(quiz.classList.contains('is-end')).toBe(true);
  expect(text(qb.querySelector('.re-title'))).toBe('Kör vége');
  expect(text(qb.querySelector('.re-subtitle'))).toMatch(/^Összerakó · 3 feladat · \d+ mp$/);
  expect(text(qb.querySelector('.goal-count'))).toBe('67% helyes');
  expect(text(qb.querySelector('.mv-blurb'))).toBe('Szép munka. Nézd át a hibás feladatokat, és próbáld újra.');
  expect(kpis(qb)).toEqual([['Helyes', '2'], ['Hibás', '1'], ['Pont', '20'], ['Legjobb sorozat', '1']]);
  expect(text(qb.querySelector('.re-errors .detail-title'))).toBe('Gyakorold még · 1');
  expect(errRows(qb)).toEqual([['あります', 'Hibás: ige, idő, forma', 'Van ott egy könyv.']]);
  expect([...qb.querySelectorAll('.re-actions button')].map(text)).toEqual(['Hibásak újra · 1 feladat', 'Új kör', 'Vissza']);
  expect(text(qb)).not.toMatch(BAD);
  expect(ms.rounds.at(-1)).toMatchObject({ date: today, mode: 'matrix', total: 3, correct: 2, score: 20 });
  expect(ms.totals.matrix).toEqual({ c: 2, w: 1 });
  expect(ms.best.matrix).toBe(1);
  expect(ja.globalStats.daily[today]).toMatchObject({ a: daily0.a + 3, c: daily0.c + 2 });
  const rounds0 = ms.rounds.length;

  // Hibásak újra: ugyanaz a feladat; kilépés válasz nélkül nem ment kört
  api.masuRetryWrong();
  expect(quiz.classList.contains('is-end')).toBe(false);
  expect(api.masuQuizState().items).toEqual([t2]);
  api.quitMasuQuiz();
  expect(doc.body.dataset.screen).toBe('masu');
  expect(ms.rounds).toHaveLength(rounds0);

  // Gyorskör: 1–4 billentyűvel, gyors helyes válasz 15 pont; lejárt idő
  api.setMasuMode('drill');
  expect(titles()).toEqual(['Magyarázat', 'Próbáld ki', 'Gyakorlás', 'Időkorlát', 'Haladás']);
  expect(text(body.querySelector('[aria-labelledby="mv-time"] .cj-note'))).toBe('10 kártya, kártyánként 5 másodperc. Válaszd ki a helyes alakot, mielőtt lejár az idő. A gyors helyes válasz (1,5 másodpercen belül) 5 ponttal többet ér.');
  expect(text(cta())).toBe('Gyorskör indítása · 10 kártya');
  const cards = api.MASU_DRILL_CARDS;
  const dstats = () => [...qb.querySelector('.md-stats').children].map(text).join(' ');
  api.runMasuItems('drill', [cards[1], cards[3]], { verbs: {}, time: 5 });
  expect(dstats()).toBe('Pont 0 Sorozat 0');
  expect(text(qb.querySelector('.md-card .kq-kind'))).toBe('Gyorskör · Fogyasztás');
  expect(text(qb.querySelector('.md-verb'))).toBe('食べます');
  expect(text(qb.querySelector('.md-meaning'))).toBe('tabemasu · eszik');
  expect(text(qb.querySelector('.md-tag'))).toBe('Most + Kérdő');
  expect(qb.querySelector('.md-timer')).toBeTruthy();
  const opts = () => [...qb.querySelectorAll('.md-opt')];
  expect(opts().map(b => text(b.querySelector('span'))).sort()).toEqual(['食べましたか', '食べます', '食べますか', '食べませんか'].sort());
  const right = api.masuQuizState().cur.options.findIndex(o => o.correct);
  key(String(right + 1));
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyes válasz +15 pont');
  expect(fb().querySelector('.mv-answer')).toBeNull();
  expect(dstats()).toBe('Pont 15 Sorozat 1');
  expect(opts()[right].className).toContain('is-correct');
  expect(opts().every(b => b.disabled)).toBe(true);
  key('1'); // már megválaszolva
  expect(api.masuQuizState().answers).toHaveLength(1);
  key('Enter');
  expect(text(qb.querySelector('.md-tag'))).toBe('Múlt + Tagadó');
  api.masuTimeUp();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Lejárt az idő');
  expect(text(fb().querySelector('.mv-answer'))).toBe('Helyes alak ありませんでした arimasen deshita');
  expect(opts().filter(b => b.className.includes('is-correct'))).toHaveLength(1);
  expect(opts().filter(b => b.className.includes('is-wrong'))).toHaveLength(0);
  expect(dstats()).toBe('Pont 15 Sorozat 0');
  expect(ms.totals.drill).toEqual({ c: 1, w: 1 });
  api.masuNext();
  expect(text(qb.querySelector('.re-title'))).toBe('Gyorskör vége');
  expect(text(qb.querySelector('.re-subtitle'))).toMatch(/^Gyorskör · 2 kártya · \d+ mp$/);
  expect(qb.querySelector('.mv-blurb')).toBeNull();
  const k = kpis(qb);
  expect(k.map(([a]) => a)).toEqual(['Pontszám', 'Helyes', 'Átlag idő', 'Legjobb sorozat']);
  expect([k[0][1], k[1][1], k[3][1]]).toEqual(['15', '1 / 2', '1']);
  expect(k[2][1]).toMatch(/^2,\dmp$/); // a mértékegység külön elem (kpi-unit)
  expect(errRows(qb)).toEqual([['ありませんでした', 'Múlt + Tagadó · Lejárt az idő', 'arimasu · élettelen']]);
  expect([...qb.querySelectorAll('.re-actions button')].map(text)).toEqual(['Még egyszer', 'Vissza']);
  expect(text(qb)).not.toMatch(BAD);
  expect(ms.bestScore).toBe(15);
  expect(ms.rounds.at(-1)).toMatchObject({ mode: 'drill', total: 2, correct: 1, score: 15 });

  // Még egyszer: mind a 10 kártya, megkeverve; időkorlát nélkül nincs sáv; kilépés válasz nélkül nem ment kört
  api.setMasuTime(0); api.setMasuTime(3);
  api.masuDrillAgain();
  expect(api.masuQuizState().items).toHaveLength(10);
  expect(new Set(api.masuQuizState().items)).toEqual(new Set(cards));
  expect(api.masuQuizState().limit).toBe(0);
  expect(qb.querySelector('.md-timer')).toBeNull();
  api.quitMasuQuiz();
  expect(ms.rounds).toHaveLength(rounds0 + 1);

  // Rossz válasz, majd Escape: a megkezdett kör mentődik
  api.runMasuItems('drill', [cards[0], cards[1]], { verbs: {}, time: 0 });
  expect(text(qb.querySelector('.md-verb'))).toBe('います');
  const wrong = api.masuQuizState().cur.options.findIndex(o => !o.correct);
  api.masuDrillPick(wrong);
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helytelen, nézd meg a helyes alakot');
  expect(opts()[wrong].className).toContain('is-wrong');
  const rounds1 = ms.rounds.length;
  key('Escape');
  expect(doc.body.dataset.screen).toBe('masu');
  // V13.172: a kör folytatható (Félbehagyott kör a képernyő tetején); Elvetem után félbehagyva a körök közé
  expect(ms.rounds).toHaveLength(rounds1);
  expect(doc.querySelector('#screen-masu .rr-resume')).not.toBeNull();
  api.discardRound('masu');
  expect(ms.rounds).toHaveLength(rounds1 + 1);
  expect(ms.rounds.at(-1)).toMatchObject({ mode: 'drill', total: 1, correct: 0, score: 0 });
  expect(ms.best.drill).toBe(1);
  expect(ja.practiceOptions.masu).toMatchObject({ mode: 'drill', time: 0 });

  // A haladás a képernyőn és a kártyán
  expect(text(body.querySelector('#mv-prog'))).toBe('Haladás');
  expect(text(body.querySelector('[aria-labelledby="mv-prog"] .pf-text'))).toBe('Összerakó: 3 feladat, 67% helyes. Gyorskör: 3 kártya, 33% helyes, legjobb pontszám 15. Az Összerakó hibái: ige 1, idő 1, forma 1.');
  const rows = [...body.querySelectorAll('[aria-labelledby="mv-prog"] .perf-row')].map(perfRow);
  expect(rows[0]).toEqual(['あります', 'élettelen · 2 válasz', '0%']);
  expect(rows.find(r => r[0] === '食べます')).toEqual(['食べます', 'eszik · 2 válasz', '100%']);
  api.showScreen('modules');
  expect(text(entry().querySelector('.module-meta'))).toBe('6 válasz · 50% helyes');

  // Angol módban nincs kártya, a képernyő japán módra küld
  api.setMode('english');
  expect(doc.querySelector('.masu-entry-btn')).toBeNull();
  api.renderMasuScreen();
  expect(text(body)).toBe('Az Alap igék a japán módhoz tartozik. Válts japán módra a fejlécben.');
  expect(api.startMasuRound()).toBe(false);
});
