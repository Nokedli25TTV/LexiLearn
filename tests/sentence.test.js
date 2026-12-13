// V13.157: Mondat-Mester a NihonCore Mondat-Mester moduljából. A Gyakorlás Modulok nézetében a Nyelvtan után; a
// képernyőn szint (N5, N4, N3), mód (Partikula-kitöltő, Mondat-puzzle), fókusz (funkció, idő, stílus; soronként
// legalább egy), segítség (romaji, magyar szójelentés), kör hossza (3, 5, 10, 20) és a haladás; a mondatok az első
// megnyitáskor töltődnek be (hibánál Újra). Partikula-kitöltő: a kijelölt helyre a tálcáról, a következő üres
// hely magától kijelölődik, a kitöltött hely koppintásra kiürül; hibánál helyenként miért nem jó, mi a helyes,
// miért itt, Plusz. Mondat-puzzle: koppintással a válaszba és vissza, húzással a válaszon belül is; a
// felcserélt párok is jók, a hibás sorrendnél a hiba címe, magyarázata és tippje. A válaszok a napi naplóba
// kerülnek; egy mondat 3 egymás utáni helyes után begyakorolt (módonként), a kör végén a begyakorolt és a nem
// ült mondatok; Enter: ellenőrzés és tovább, Escape: kilépés.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { filterSentences, particleSolvable } from '../js/sentence/engine.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const tick = () => new Promise(r => setTimeout(r, 0));

it('Mondat-Mester: kártya, betöltés, beállítások, partikula-kitöltő, puzzle, napló, begyakorolt', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('modules');

  // A kártya a Modulok nézetben, a Nyelvtan után
  const entry = () => doc.querySelector('#modules-body .sentence-entry-btn');
  expect(entry().getAttribute('onclick')).toBe('openSentenceScreen()');
  expect(entry().previousElementSibling.classList.contains('patterns-entry-btn')).toBe(true); // V13.159: a Nyelvtani minták után
  expect(text(entry().querySelector('.module-icon'))).toBe('句');
  expect(entry().querySelector('.module-icon').className).toBe('module-icon is-teal');
  expect(text(entry().querySelector('.module-phase'))).toBe('Mondatépítés');
  expect(text(entry().querySelector('.module-title'))).toBe('Mondat-Mester');
  expect(text(entry().querySelector('.module-meta'))).toBe('JLPT N5–N3 · 627 mondat');

  // Betöltési hiba: üzenet és Újra (magától nem próbálkozik újra); az Újra betölti
  const fetch0 = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('offline'); };
  api.openSentenceScreen();
  expect(doc.body.dataset.screen).toBe('sentence');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  expect(text(doc.getElementById('mm-body'))).toBe('Mondatok betöltése');
  await tick(); await tick();
  expect(text(doc.querySelector('#mm-body .lt-note'))).toBe('A mondatok most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
  await tick(); await tick();
  expect(calls).toBe(1);
  const retry = doc.querySelector('#mm-body .mm-retry');
  expect(retry.getAttribute('onclick')).toBe('openSentenceScreen()');
  globalThis.fetch = fetch0;
  api.openSentenceScreen();
  await api.loadSentences(); await tick();
  const list = api.loadedSentences();
  expect(list).toHaveLength(627);

  // A beállítások: alapból N5, Partikula-kitöltő, minden fókusz, mindkét segítség, 5 mondat
  const body = doc.getElementById('mm-body');
  expect([...body.querySelectorAll('.pf-title')].map(text)).toEqual(['Szint', 'Mód', 'Fókusz', 'Segítség', 'Kör hossza']);
  const ALL = { fn: { Affirmative: true, Negative: true, Question: true }, tense: { 'Non-Past': true, Past: true, Progressive: true }, reg: { Polite: true, Casual: true } };
  const n5p = filterSentences(list, { level: 'N5', mode: 'particles', ...ALL });
  expect([...doc.querySelectorAll('#mm-sub > span')].map(text)).toEqual([`${n5p.length} megfelelő mondat`, '627 összesen']);
  expect(text(body.querySelector('#mm-level ~ .cj-note'))).toBe('Alapok: 224 mondat.');
  const active = () => [...body.querySelectorAll('.segmented button.active')].map(text);
  expect(active()).toEqual(['N5', 'Partikula-kitöltő', '5']);
  expect([...body.querySelectorAll('.cj-sublabel')].map(text)).toEqual(['Funkció', 'Idő', 'Stílus']);
  const chips = () => [...body.querySelectorAll('.mm-chips .chip')];
  expect(chips().map(c => [text(c).replace(/ \d+$/, ''), c.getAttribute('aria-pressed')])).toEqual([
    ['Állító', 'true'], ['Tagadó', 'true'], ['Kérdő', 'true'], ['Jelen / jövő', 'true'], ['Múlt', 'true'], ['Folyamatos', 'true'],
    ['Udvarias', 'true'], ['Bizalmas', 'true'], ['Romaji', 'true'], ['Magyar szójelentés', 'true']
  ]);
  expect(text(chips()[1].querySelector('.chip-count'))).toBe(String(n5p.filter(s => api.sentenceFunction(s) === 'Negative').length));
  expect(text(body.querySelector('.kana-start'))).toBe('Kör indítása · 5 mondat');
  expect(text(body)).not.toMatch(/—|!/);

  // Szint, mód, fókusz (az utolsó nem kapcsolható ki), segítség, kör hossza: mentve
  api.setSentenceLevel('N4');
  api.setSentenceMode('puzzle');
  expect(active()).toEqual(['N4', 'Mondat-puzzle', '5']);
  api.toggleSentenceFocus('reg', 'Casual');
  api.toggleSentenceFocus('reg', 'Polite');
  expect(ja.practiceOptions.sentence.reg).toEqual({ Polite: true, Casual: false });
  expect(text(doc.getElementById('toast'))).toBe('Stílus: legalább egy maradjon bekapcsolva.');
  api.toggleSentenceFocus('reg', 'Casual');
  api.toggleSentenceHelper('romaji');
  expect(ja.practiceOptions.sentence.romaji).toBe(false);
  api.toggleSentenceHelper('romaji');
  api.setSentenceCount(3);
  expect(ja.practiceOptions.sentence).toMatchObject({ level: 'N4', mode: 'puzzle', count: 3, romaji: true, hu: true });
  expect(text(body.querySelector('.kana-start'))).toBe('Kör indítása · 3 mondat');
  // a kör a beállítások szerint
  expect(api.startSentenceRound()).toBe(true);
  expect(doc.body.dataset.screen).toBe('sentencequiz');
  expect(api.sentenceQuizState().items).toHaveLength(3);
  expect(api.sentenceQuizState().items.every(s => s.level === 'N4')).toBe(true);
  expect(text(doc.getElementById('mmq-count'))).toBe('1 / 3');
  api.quitSentenceQuiz();
  expect(doc.body.dataset.screen).toBe('sentence');
  api.setSentenceLevel('N5'); api.setSentenceMode('particles');
  api.startSentenceRound();
  expect(api.sentenceQuizState().items.every(s => s.level === 'N5' && particleSolvable(s))).toBe(true);
  api.quitSentenceQuiz();

  // Partikula-kitöltő: 私 は 寿司 を 食べます
  const s1 = list.find(s => s.id === 's_n5_001');
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  api.runSentenceItems([s1], 'particles');
  const qb = doc.getElementById('mmq-body');
  expect(text(qb.querySelector('.kq-kind'))).toBe('N5 · Állító · Jelen / jövő');
  expect(text(qb.querySelector('.mm-tr'))).toBe('Én sushit eszem.');
  expect([...qb.querySelectorAll('.mm-tok .mm-jp')].map(text)).toEqual(['私', '寿司', '食べます']);
  expect(text(qb.querySelector('.mm-tok .mm-ro'))).toBe('watashi');
  expect(qb.querySelector('.mm-tok .mm-hu')).not.toBeNull();
  expect(qb.querySelectorAll('#mmq-tray .mm-particle')).toHaveLength(16);
  const slots = () => [...qb.querySelectorAll('.mm-slot')];
  const check = () => doc.getElementById('mmq-check');
  expect(slots().map(b => b.className)).toEqual(['mm-slot is-active', 'mm-slot']);
  expect(check().disabled).toBe(true);
  api.sentencePick('ga');
  expect(slots().map(b => [text(b.querySelector('span')), b.classList.contains('is-active')])).toEqual([['が', false], ['？', true]]);
  api.sentencePick('wo');
  expect(check().disabled).toBe(false);
  api.sentencePick('mo'); // minden hely kitöltve: nem cserél
  expect(text(doc.getElementById('toast'))).toBe('Minden hely kitöltve: koppints egy helyre a cseréhez.');
  api.sentenceSlot(3); // kiürül és kijelölt
  expect(slots().map(b => text(b.querySelector('span')))).toEqual(['が', '？']);
  expect(check().disabled).toBe(true);
  api.sentencePick('wo');
  api.sentenceCheck();
  const st = () => api.sentenceQuizState();
  expect(st().answers[0].ok).toBe(false);
  expect(slots().map(b => b.className.replace('mm-slot ', ''))).toEqual(['is-filled is-wrong', 'is-filled is-correct']);
  const fb = doc.getElementById('mmq-feedback');
  expect(text(fb.querySelector('.gq-fb-line'))).toBe('Helyesen:');
  expect(text(fb.querySelector('.mm-full-jp'))).toBe('私は寿司を食べます');
  expect([...fb.querySelectorAll('.mm-full-jp mark')].map(text)).toEqual(['は', 'を']);
  expect(fb.querySelectorAll('.mm-err')).toHaveLength(1);
  expect(text(fb.querySelector('.mm-err-head'))).toBe('1. partikula: te が, helyesen は');
  expect([...fb.querySelectorAll('.mm-why dt')].map(text)).toEqual(['Miért nem jó?', 'Mi a helyes?', 'Miért itt?', 'Plusz']);
  expect(text(fb.querySelector('.mm-why'))).toContain('itt a mondat témája');
  expect(fb.querySelector('.mm-why b[lang="ja"]')).not.toBeNull();
  expect(text(fb)).not.toMatch(/\*\*/);
  expect(doc.getElementById('mmq-next').hidden).toBe(false);
  expect(doc.getElementById('mmq-checkbar').hidden).toBe(true);
  expect([...qb.querySelectorAll('#mmq-tray .mm-particle')].every(b => b.disabled)).toBe(true);
  // a napló, a tanult nap és a haladás
  expect(ja.globalStats.daily[today].a).toBe(daily0.a + 1);
  expect(ja.globalStats.daily[today].c).toBe(daily0.c);
  expect(ja.globalStats.studyDays[today]).toBe(true);
  expect(ja.globalStats.sentences.items['particles|s_n5_001']).toEqual({ s: 0, c: 0, w: 1, t: today });
  api.sentenceNext();
  // a kör vége
  const end = () => doc.querySelector('#mmq-body .round-end');
  expect(doc.getElementById('screen-sentence-quiz').classList.contains('is-end')).toBe(true);
  expect(text(end().querySelector('.re-title'))).toBe('Kör vége');
  expect(text(end().querySelector('.re-subtitle'))).toBe('Mondat-Mester · Partikula-kitöltő · 1 mondat');
  expect(text(end().querySelector('.re-errors .detail-title'))).toBe('Nem ült · 1');
  expect(text(end().querySelector('.re-errors .re-err-meaning'))).toBe('Én sushit eszem.');
  expect(text(end().querySelector('.re-actions .cta-learn'))).toBe('Hibásak újra · 1 mondat');
  expect(ja.globalStats.sentences.rounds.at(-1)).toMatchObject({ date: today, mode: 'particles', total: 1, correct: 0 });
  // Hibásak újra: háromszor helyesen → begyakorolt
  for (let k = 0; k < 3; k++) {
    if (k === 0) api.sentenceRetryWrong(); else api.runSentenceItems([s1], 'particles');
    api.sentencePick('wa'); api.sentencePick('wo');
    // Enter: ellenőrzés
    doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter' }));
    expect(st().answers.at(-1).ok).toBe(true);
    api.sentenceNext();
  }
  expect(ja.globalStats.sentences.items['particles|s_n5_001']).toMatchObject({ s: 3, c: 3, w: 1 });
  expect(text(end().querySelector('.re-title'))).toBe('Hibátlan kör');
  expect(text(end().querySelector('.re-learned .detail-title'))).toBe('Begyakorolt ebben a körben · 1');
  expect(end().querySelector('.re-errors')).toBeNull();
  expect([...end().querySelectorAll('.re-actions button')].map(text)).toEqual(['Új kör', 'Vissza']);
  api.sentenceQuizDone();
  expect(doc.body.dataset.screen).toBe('sentence');
  expect([...body.querySelectorAll('.perf-row .perf-name span')].map(text)).toEqual(['Partikula-kitöltő']);
  expect(text(body.querySelector('#mm-prog + .pf-text'))).toBe('1 mondat begyakorolt (3 egymás után helyes).');
  expect(api.sentenceEntryHtml()).toContain('1 mondat begyakorolva · 627 mondat');

  // Nem tudom (partikula): minden hely hibás, a helyes mondat látszik
  api.runSentenceItems([s1], 'particles');
  api.sentenceDontKnow();
  expect(st().answers[0].ok).toBe(false);
  expect(doc.querySelectorAll('#mmq-feedback .mm-err')).toHaveLength(2);
  expect(text(doc.querySelector('#mmq-feedback .mm-err-head'))).toBe('1. partikula: helyesen は');
  expect([...doc.querySelectorAll('#mmq-feedback .mm-why dt')].map(text).slice(0, 2)).toEqual(['Mi a helyes?', 'Miért itt?']);
  api.quitSentenceQuiz();

  // Mondat-puzzle: koppintással a válaszba és vissza; a felcserélt párok is jók
  api.runSentenceItems([s1], 'puzzle');
  expect(text(doc.querySelector('#mmq-body .kq-kind'))).toBe('N5 · Állító · Jelen / jövő · Udvarias');
  const pool = () => [...doc.querySelectorAll('#mmq-pool .mm-piece')].map(b => Number(b.dataset.i));
  const ans = () => [...doc.querySelectorAll('#mmq-answer .mm-piece')].map(b => Number(b.dataset.i));
  expect(pool().sort()).toEqual([0, 1, 2, 3, 4]);
  expect(pool()).not.toEqual([0, 1, 2, 3, 4]);
  expect(text(doc.querySelector('#mmq-answer .mm-empty'))).toBe('Koppints a szavakra a helyes sorrendben.');
  [2, 3, 0, 1].forEach(api.sentenceMove);
  expect(ans()).toEqual([2, 3, 0, 1]);
  expect(check().disabled).toBe(true);
  api.sentenceMove(0); // vissza a tálcára
  expect(ans()).toEqual([2, 3, 1]);
  api.sentenceDrop(0, 'answer', 2); // húzás a válasz 3. helyére
  expect(ans()).toEqual([2, 3, 0, 1]);
  api.sentenceDrop(2, 'answer', 4); // a válaszon belül hátrébb
  expect(ans()).toEqual([3, 0, 1, 2]);
  api.sentenceDrop(2, 'answer', 0);
  expect(ans()).toEqual([2, 3, 0, 1]);
  api.sentenceMove(4);
  expect(check().disabled).toBe(false);
  api.sentenceCheck();
  expect(st().answers[0].ok).toBe(true);
  expect(text(doc.querySelector('#mmq-feedback .kq-ok'))).toBe('Helyes');
  expect(text(doc.querySelector('#mmq-feedback .mm-full-jp'))).toBe('寿司を私は食べます');
  expect(text(doc.querySelector('#mmq-feedback .gq-fb-watch'))).toBe('Az eredeti sorrend: 私は寿司を食べます. A „szó + partikula” párok sorrendje itt szabad.');
  expect([...doc.querySelectorAll('#mmq-answer .mm-piece')].every(b => b.classList.contains('is-correct') && b.disabled)).toBe(true);
  expect(ja.globalStats.sentences.items['puzzle|s_n5_001']).toMatchObject({ s: 1, c: 1, w: 0 });
  api.sentenceNext();
  // hibás sorrend: az ige elöl
  api.runSentenceItems([s1], 'puzzle');
  [4, 0, 1, 2, 3].forEach(api.sentenceMove);
  api.sentenceCheck();
  expect(st().answers[0].ok).toBe(false);
  expect(text(doc.querySelector('#mmq-feedback .cj-diag'))).toBe('Az ige nincs a mondat végén. A japán mondatban az ige mindig a mondat végén áll.');
  expect(text(doc.querySelector('#mmq-feedback .gq-fb-watch'))).toBe('Az ige itt: 食べます; tedd a legvégére.');
  expect(text(doc.querySelector('#mmq-feedback .mm-full-jp'))).toBe('私は寿司を食べます');
  expect([...doc.querySelectorAll('#mmq-answer .mm-piece')].every(b => b.classList.contains('is-wrong'))).toBe(true);
  // a hibás válaszban a helyén álló szó zöld (a mondat eredeti sorrendjéhez mérve)
  api.sentenceNext();
  api.runSentenceItems([s1], 'puzzle');
  [0, 1, 4, 2, 3].forEach(api.sentenceMove);
  api.sentenceCheck();
  expect([...doc.querySelectorAll('#mmq-answer .mm-piece')].map(b => b.classList.contains('is-correct'))).toEqual([true, true, false, false, false]);
  expect(text(doc.querySelector('#mmq-feedback .cj-diag'))).toMatch(/^Az ige nincs a mondat végén\./);
  // a Nem tudom a tálca címsorában
  expect(doc.querySelector('.mm-tray-head #mmq-dunno').disabled).toBe(true);
  // Escape: kilépés a képernyőre
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }));
  expect(doc.body.dataset.screen).toBe('sentence');
  expect(ja.globalStats.sentences.totals).toEqual({ particles: { c: 3, w: 2 }, puzzle: { c: 1, w: 2 } });

  // A kártyán a begyakorolt mondatok: a Nem tudom után a sorozat újraindul, így most egy sincs
  expect(ja.globalStats.sentences.items['particles|s_n5_001'].s).toBe(0);
  api.showScreen('modules');
  expect(text(entry().querySelector('.module-meta'))).toBe('JLPT N5–N3 · 627 mondat');

  // Angol módban a képernyő japán módra küld; a módváltás a körből (V13.174) a Kezdőlapra visz, mert más területen
  // nincs Modulok, és a Mondat-Mester képernyője sem nyílik meg
  api.openSentenceScreen();
  api.startSentenceRound();
  api.setMode('english');
  expect(doc.body.dataset.screen).toBe('home');
  api.showScreen('sentence');
  expect(doc.body.dataset.screen).toBe('home');
  api.renderSentenceScreen();
  expect(text(doc.getElementById('mm-body'))).toBe('A Mondat-Mester a japán módhoz tartozik. Válts japán módra a fejlécben.');
  expect(api.startSentenceRound()).toBe(false);
});
