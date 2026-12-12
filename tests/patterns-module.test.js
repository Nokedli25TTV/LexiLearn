// V13.159: Nyelvtani minták a NihonCore Nyelvtani minták moduljából. A Gyakorlás Modulok nézetében a Nyelvtan után
// (型, olívazöld csempe); a képernyőn szint (N5, N4, N3; több is), kategóriák (chipekkel, Mind vagy Egyik sem), mód
// (Felismerés, Kiegészítés, Fordítás), segítség (romaji, magyar), kör hossza (5, 8, 15, 30), ütemezés (ismétlés-
// ütemezés, adaptív) és a haladás (módonként, gyenge minták, az ütemezés lépcsői és törlése). A minták az első
// megnyitáskor töltődnek be (hibánál Újra). Felismerés: a kiemelt rész melyik minta, négy lehetőség; Kiegészítés: a
// hiány kanával vagy romajival, élő kana-előnézettel, hibánál jelenként az eltérés; Fordítás: a tálca elemeiből
// (koppintás, húzás), csapdákkal. Súgó kétszer (−3 pont egyenként), Nem tudom. A válaszok a napi naplóba kerülnek;
// az ismétlés-ütemező minden válasznál lép; 3 egymás utáni helyes után begyakorolt; a kör végén pontosság, pont,
// sorozat, súgó, mintánként, a nem ült minták, hibásak újra; kilépéskor a megkezdett kör mentődik.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const tick = () => new Promise(r => setTimeout(r, 0));
// a furigana nélküli szöveg (a ruby olvasata nélkül)
const bare = el => {
  if (!el) return '';
  const c = el.cloneNode(true);
  c.querySelectorAll('rt').forEach(r => r.remove());
  return text(c);
};
const plain = s => s.replace(/([㐀-鿿々〆ヶ]+)\[([ぁ-ゖー]+)\]/g, '$1');

it('Nyelvtani minták: kártya, betöltés, beállítások, felismerés, kiegészítés, fordítás, súgó, napló, ütemező, eredmény', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('dashboard'); api.setPracticeView('modules');

  // A kártya a Modulok nézetben, a Nyelvtan után, a Mondat-Mester előtt
  const entry = () => doc.querySelector('#practice-modules .patterns-entry-btn');
  expect(entry().getAttribute('onclick')).toBe('openPatternsScreen()');
  expect(entry().previousElementSibling.classList.contains('grammar-entry-btn')).toBe(true);
  expect(entry().nextElementSibling.classList.contains('sentence-entry-btn')).toBe(true);
  expect(text(entry().querySelector('.module-icon'))).toBe('型');
  expect(entry().querySelector('.module-icon').className).toBe('module-icon is-olive');
  expect(text(entry().querySelector('.module-phase'))).toBe('Mintázatok');
  expect(text(entry().querySelector('.module-title'))).toBe('Nyelvtani minták');
  expect(text(entry().querySelector('.module-desc'))).toBe('Mondatszintű minták: felismerés, kiegészítés, fordítás.');
  expect(text(entry().querySelector('.module-meta'))).toBe('JLPT N5–N3 · 283 minta');

  // Betöltési hiba: magától nem próbálkozik újra; az Újra gomb újranyitja
  const fetch0 = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('offline'); };
  api.openPatternsScreen();
  expect(doc.body.dataset.screen).toBe('patterns');
  expect(doc.querySelector('.bottom-nav [data-screen="dashboard"]').classList.contains('active')).toBe(true);
  const body = doc.getElementById('pt-body');
  const cta = () => body.querySelector('.kana-start .cta-learn');
  expect(text(cta())).toBe('Minták betöltése');
  expect(cta().disabled).toBe(true);
  await tick(); await tick();
  expect(text(body.querySelector('.kana-start .lt-note'))).toBe('A minták most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
  await tick();
  expect(calls).toBe(1);
  expect(body.querySelector('.pt-retry').getAttribute('onclick')).toBe('openPatternsScreen()');
  expect(api.startPatternsRound()).toBe(false);
  globalThis.fetch = fetch0;
  api.openPatternsScreen();
  const all = await api.loadPatterns(); await tick();
  expect(all).toHaveLength(283);
  expect(api.loadedPatterns()).toBe(all);
  const P = id => all.find(p => p.id === id);
  const tara = P('tara');
  const nara = P('nara');
  const eba = P('eba');
  const temo = P('temo');
  const taraEx = tara.examples[0];

  // A képernyő: alapból minden szint és kategória, Felismerés, 8 kártya, az ütemezés ki, a segítség be
  expect([...doc.querySelectorAll('#pt-sub > span')].map(text)).toEqual(['283 / 283 minta', '1065 / 1065 példamondat']);
  expect([...body.querySelectorAll('.pf-title')].map(text)).toEqual(['Szint', 'Kategóriák', 'Mód', 'Segítség', 'Kör hossza', 'Ütemezés']);
  const levelChips = () => [...body.querySelectorAll('[aria-labelledby="pt-level"] .chip')];
  expect(levelChips().map(c => [text(c), c.getAttribute('aria-pressed')])).toEqual([['N5 92', 'true'], ['N4 138', 'true'], ['N3 53', 'true']]);
  const catChips = () => [...body.querySelectorAll('.pt-cats .chip')];
  expect(catChips()).toHaveLength(32);
  expect(catChips().every(c => c.getAttribute('aria-pressed') === 'true')).toBe(true);
  expect(text(catChips()[1])).toBe('Feltétel 5');
  expect(catChips()[1].getAttribute('title')).toBe('ha …, akkor');
  const allBtn = () => body.querySelector('.pt-all');
  expect(text(allBtn())).toBe('Egyik sem');
  const active = () => [...body.querySelectorAll('.segmented button.active')].map(text);
  expect(active()).toEqual(['Felismerés', '8']);
  const switches = () => [...body.querySelectorAll('.pf-toggle[role="switch"]')].map(s => [text(s), s.getAttribute('aria-checked')]);
  expect(switches()).toEqual([['Ismétlés-ütemezés', 'false'], ['Adaptív gyakorlás', 'false']]);
  const helpers = () => [...body.querySelectorAll('[aria-labelledby="pt-help"] .chip')].map(c => [text(c), c.getAttribute('aria-pressed')]);
  expect(helpers()).toEqual([['Romaji', 'true'], ['Magyar fordítás', 'true']]);
  expect(text(cta())).toBe('Kör indítása · 8 kártya');
  expect(text(body)).toContain('A gyengébb mintákat akár háromszor gyakrabban hozza (legalább 10 megválaszolt kártya után; eddig 0). Az ismétlés-ütemezés felülírja.');
  expect(text(body)).not.toMatch(/—|!/);
  expect(body.querySelector('#pt-prog')).toBeNull(); // még nincs haladás

  // Szint: legalább egy marad; a kategóriák a kiválasztott szintek mintáival
  api.togglePatternsLevel('N5'); api.togglePatternsLevel('N3');
  expect(levelChips().map(c => c.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  expect([...doc.querySelectorAll('#pt-sub > span')].map(text)).toEqual(['138 / 283 minta', '530 / 1065 példamondat']);
  api.togglePatternsLevel('N4');
  expect(text(doc.getElementById('toast'))).toBe('Szint: legalább egy maradjon bekapcsolva.');
  expect(levelChips().map(c => c.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  expect(catChips().length).toBeLessThan(32);
  expect(catChips().map(text)).toContain('Feltétel 5');
  // Egyik sem: nincs minta, a gomb Mind lesz; aztán csak a Feltétel
  api.setPatternsCategories('none');
  expect(catChips().every(c => c.getAttribute('aria-pressed') === 'false')).toBe(true);
  expect(text(allBtn())).toBe('Mind');
  expect(text(cta())).toBe('Nincs kiválasztott minta');
  expect(cta().disabled).toBe(true);
  api.togglePatternsCategory('conditional');
  expect([...doc.querySelectorAll('#pt-sub > span')].map(text)).toEqual(['5 / 283 minta', '10 / 1065 példamondat']);
  api.setPatternsCount('5'); api.setPatternsCount('7'); api.setPatternsMode('nincs'); api.togglePatternsCategory('nincs'); api.togglePatternsLevel('N9');
  expect(active()).toEqual(['Felismerés', '5']);
  expect(text(cta())).toBe('Kör indítása · 5 kártya');
  const opts = ja.practiceOptions.patterns;
  expect(opts).toMatchObject({ mode: 'recognition', count: 5, srs: false, adaptive: false, romaji: true, hu: true, jlpt: { N5: false, N4: true, N3: false } });
  expect(Object.entries(opts.cats).filter(([, v]) => v).map(([k]) => k)).toEqual(['conditional']);
  api.togglePatternsOption('romaji'); api.togglePatternsOption('nincs');
  expect(helpers()).toEqual([['Romaji', 'false'], ['Magyar fordítás', 'true']]);
  api.togglePatternsOption('romaji');

  // Kör: 5 kártya, a Feltétel öt N4 mintája, mind különböző; fejléc és alsó menü nélkül
  api.startPatternsRound();
  expect(doc.body.dataset.screen).toBe('patternsquiz');
  expect(text(doc.getElementById('ptq-count'))).toBe('1 / 5');
  let R = api.patternsQuizState();
  expect(R.cards.map(c => c.pattern.id).sort()).toEqual(['baai_wa', 'eba', 'nara', 'tara', 'to_conditional']);
  let card = R.cards[0];
  expect(text(doc.querySelector('#ptq-body .kq-kind'))).toBe('Felismerés · JLPT N4');
  expect(bare(doc.querySelector('.pt-sentence'))).toBe(plain(card.example.jp));
  expect(bare(doc.querySelector('.pt-sentence .pt-hl'))).toBe(plain(api.highlightParts(card.example)[1]));
  expect(text(doc.querySelector('.pt-romaji'))).toBe(card.example.romaji);
  expect(text(doc.querySelector('.ls-prompt'))).toBe('Mit fejez ki a kiemelt rész?');
  let optBtns = () => [...doc.querySelectorAll('#ptq-body .pt-opt')];
  expect(optBtns()).toHaveLength(4);
  expect(optBtns().map(b => bare(b.querySelector('.pt-opt-label')))).toContain(plain(card.pattern.label));
  expect(optBtns().every(b => b.querySelector('small'))).toBe(true);

  // Saját kártyák: felismerés a 〜たら mintán, rögzített lehetőségekkel
  const recCard = (pattern = tara) => ({
    pattern, ex: 0, example: pattern.examples[0], srsId: pattern.id,
    options: [{ pattern: nara, correct: false }, { pattern: tara, correct: pattern === tara }, { pattern: eba, correct: false }, { pattern: temo, correct: false }]
  });
  api.runPatternCards([recCard(), recCard(), recCard(), recCard()], { mode: 'recognition', romaji: true, hu: true });
  // Súgó: első a kategória (a felismerésnél az összefoglaló nélkül), második a szerkezet; aztán letiltva
  api.patternsHint();
  const hints = () => doc.getElementById('ptq-hints');
  expect(hints().hidden).toBe(false);
  expect(text(hints())).toBe('Kategória Feltétel');
  api.patternsHint();
  expect([...hints().querySelectorAll('p')].map(bare)).toEqual(['Kategória Feltétel', `Szerkezet ${plain(tara.structure)}`]);
  expect(doc.getElementById('ptq-hint').disabled).toBe(true);
  api.patternsHint();
  expect(api.patternsQuizState().cur.hint).toBe(2);
  // Helyes (két súgóval): 10 − 6 = 4 pont; a napló, a haladás, az ütemező (súgóval csak egy lépcső)
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  api.patternsPick(1);
  const fb = () => doc.getElementById('ptq-feedback');
  expect(bare(fb().querySelector('.gq-fb-line'))).toBe('Helyes 〜たら +4 pont');
  expect(fb().querySelector('.cj-diag')).toBeNull();
  expect(bare(fb().querySelector('.pt-pattern-head'))).toBe(`〜たら ${plain(tara.summary)}`);
  expect(fb().querySelector('.pt-why')).toBeNull(); // helyesnél csak az összefoglaló
  expect(bare(fb().querySelector('.pt-full-jp'))).toBe(plain(taraEx.jp));
  expect(text(fb().querySelector('.pt-full-ro'))).toBe(taraEx.romaji);
  expect(text(fb().querySelector('.pt-full-hu'))).toBe(taraEx.hu);
  expect(optBtns().map(b => b.className.split(' ').pop())).toEqual(['is-dim', 'is-correct', 'is-dim', 'is-dim']);
  expect(optBtns().every(b => b.disabled)).toBe(true);
  expect(doc.getElementById('ptq-dunno').disabled).toBe(true);
  expect(doc.getElementById('ptq-next').hidden).toBe(false);
  expect(ja.globalStats.daily[today]).toMatchObject({ a: daily0.a + 1, c: daily0.c + 1 });
  expect(ja.globalStats.studyDays[today]).toBe(true);
  const pt = ja.globalStats.patterns;
  expect(pt.items.tara).toMatchObject({ s: 1, c: 1, w: 0, t: today });
  expect(pt.totals.recognition).toEqual({ c: 1, w: 0 });
  expect(pt.srs.tara).toMatchObject({ b: 1, r: 1, l: 0 });
  expect(pt.best).toBe(1);
  // a felolvasás a mondat kanáján
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});
  api.patternsSpeak();
  expect(decodeURIComponent(audio.src)).toContain(`q=${taraEx.kana}`);

  // Rokon minta (〜なら): a hiba szövege, a választott piros, a helyes zöld; hibánál a szerkezet és a magyarázat is
  api.patternsNext();
  api.patternsPick(0);
  expect(bare(fb().querySelector('.gq-fb-line'))).toBe('Helyesen: 〜たら');
  expect(bare(fb().querySelector('.cj-diag'))).toBe(`Rokon mintázattal kevered. A 〜なら hasonló, de itt a 〜たら kell. A 〜なら: ${plain(nara.summary)}`);
  expect(bare(fb().querySelector('.cj-diag .ls-ok'))).toBe('〜たら');
  expect(bare(fb().querySelector('.cj-diag .ls-bad'))).toBe('〜なら');
  expect([...fb().querySelectorAll('.pt-why dt')].map(text)).toEqual(['Szerkezet', 'Magyarázat']);
  expect(bare(fb().querySelector('.pt-why dd'))).toBe(plain(tara.structure));
  expect(optBtns().map(b => b.className.split(' ').pop())).toEqual(['is-wrong', 'is-correct', 'is-dim', 'is-dim']);
  expect(pt.items.tara).toMatchObject({ s: 0, c: 1, w: 1 });
  expect(pt.errors).toEqual({ contrast_confused: 1 });
  expect(pt.srs.tara).toMatchObject({ b: 0, l: 1 });
  // Nem rokon minta (〜ても): másik mintázat
  api.patternsNext();
  api.patternsPick(3);
  expect(bare(fb().querySelector('.cj-diag'))).toBe(`Másik mintázat. Ez egy másik mintázat. A ${plain(temo.label)}: ${plain(temo.summary)} Itt a helyes: 〜たら.`);
  // Billentyűk: 1–4 választ, Enter tovább
  win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  expect(text(doc.getElementById('ptq-count'))).toBe('4 / 4');
  win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: '2', bubbles: true }));
  expect(bare(fb().querySelector('.gq-fb-line'))).toBe('Helyes 〜たら +10 pont');
  api.patternsNext();

  // A kör vége: pontosság, pont, sorozat, súgó, mintánként, a nem ült minták (egyszer)
  const quiz = doc.getElementById('screen-patterns-quiz');
  expect(quiz.classList.contains('is-end')).toBe(true);
  const end = doc.getElementById('ptq-body');
  expect(text(end.querySelector('.re-title'))).toBe('Kör vége');
  expect(text(end.querySelector('.re-subtitle'))).toMatch(/^Nyelvtani minták · Felismerés · 4 kártya · \d+ mp$/);
  expect(text(end.querySelector('.goal-count'))).toBe('50% helyes');
  expect([...end.querySelectorAll('.ls-kpis .kpi')].map(k => [text(k.querySelector('dt')), text(k.querySelector('dd'))])).toEqual([
    ['Helyes', '2'], ['Pont', '14'], ['Legjobb sorozat', '1'], ['Súgó', '2×']
  ]);
  expect(text(end.querySelector('.pt-breakdown summary'))).toBe('Mintánként · 1');
  expect(end.querySelector('.pt-breakdown').open).toBe(true); // kevés mintánál nyitva
  expect([...end.querySelectorAll('.pt-breakdown .perf-row')].map(r => [bare(r.querySelector('.perf-name > span')), text(r.querySelector('.perf-name small')), text(r.querySelector('.perf-pct'))])).toEqual([['〜たら', '2 / 4 helyes', '50%']]);
  expect(text(end.querySelector('.re-errors .detail-title'))).toBe('Nem ült · 1');
  expect([...end.querySelectorAll('.re-errors .re-err')].map(r => [bare(r.querySelector('.re-err-word > span')), text(r.querySelector('.re-err-kind'))])).toEqual([['〜たら', 'Feltétel · N4 · Rokon mintázattal kevered']]);
  expect(text(end.querySelector('.re-actions .cta-learn'))).toBe('Hibásak újra · 1 minta');
  expect(pt.rounds.at(-1)).toMatchObject({ date: today, mode: 'recognition', total: 4, correct: 2, score: 14 });
  expect(text(end)).not.toMatch(/—|!/);
  // Hibásak újra: ugyanabban a módban, másik példával
  api.patternsRetryWrong();
  R = api.patternsQuizState();
  expect(R.cards.map(c => [c.pattern.id, c.ex])).toEqual([['tara', 1]]);
  expect(R.cards[0].options).toHaveLength(4);
  expect(quiz.classList.contains('is-end')).toBe(false);
  // Kilépés a kör közben: a megkezdett kör mentődik
  api.patternsPick(R.cards[0].options.findIndex(o => o.correct));
  const rounds0 = pt.rounds.length;
  api.quitPatternsQuiz();
  expect(doc.body.dataset.screen).toBe('patterns');
  // V13.172: a kör folytatható (Félbehagyott kör a képernyő tetején); Elvetem után félbehagyva a körök közé
  expect(pt.rounds).toHaveLength(rounds0);
  expect(doc.querySelector('#screen-patterns .rr-resume')).not.toBeNull();
  api.discardRound('patterns');
  expect(pt.rounds).toHaveLength(rounds0 + 1);
  expect(pt.rounds.at(-1)).toMatchObject({ mode: 'recognition', total: 1, correct: 1 });

  // Kiegészítés: a hiány, a magyar, élő kana-előnézet, romajival is; súgó: kategória és összefoglaló, aztán az első jel
  api.setPatternsMode('cloze');
  expect(active()).toEqual(['Kiegészítés', '5']);
  const clozeCard = ex => ({ pattern: tara, ex, example: tara.examples[ex], srsId: `tara:${ex}` });
  api.runPatternCards([clozeCard(0), clozeCard(0), clozeCard(0), clozeCard(0), clozeCard(0)], { mode: 'cloze', romaji: true, hu: true });
  expect(bare(doc.querySelector('#ptq-body .kq-kind'))).toBe('Kiegészítés · Feltétel · JLPT N4 · 〜たら');
  expect(doc.querySelector('.pt-sentence .pt-gap')).not.toBeNull();
  expect(bare(doc.querySelector('.pt-sentence'))).toBe(plain(`${taraEx.cloze[0]}${taraEx.cloze[1]}`));
  expect(text(doc.querySelector('.pt-hu'))).toBe(taraEx.hu);
  expect(doc.querySelector('.pt-romaji')).toBeNull(); // a romaji elárulná a választ
  expect(text(doc.querySelector('.ls-prompt'))).toBe('Mi áll a hiány helyén?');
  const input = () => doc.getElementById('ptq-input');
  input().value = 'ttara'; api.patternsPreview();
  expect(text(doc.getElementById('ptq-preview'))).toBe('ったら');
  api.patternsHint();
  expect(bare(hints())).toBe(`Kategória Feltétel: ${plain(tara.summary)}`);
  api.patternsHint();
  expect(text(hints().querySelector('p:last-child'))).toBe('Első jel っ…');
  api.patternsSubmit({ preventDefault() {} });
  expect(input().disabled).toBe(true);
  expect(input().classList.contains('is-correct')).toBe(true);
  // a 〜たら sorozata a felismerésből 2 volt (módtól függetlenül mintánként): most 3, begyakorolt
  expect(bare(fb().querySelector('.gq-fb-line'))).toBe('Helyes · begyakorolt ったら +6 pont');
  expect(pt.srs['tara:0']).toMatchObject({ b: 1, r: 1 });
  expect(pt.totals.cloze).toEqual({ c: 1, w: 0 });
  // elírás: jelenként az eltérés
  api.patternsNext();
  input().value = '  '; api.patternsSubmit();
  expect(api.patternsQuizState().cur.done).toBe(false);
  input().value = 'ったらば'; api.patternsSubmit();
  expect(input().classList.contains('is-wrong')).toBe(true);
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyesen: ったら');
  expect(text(fb().querySelector('.cj-diag'))).toBe('Közel jó. Pár karakter csúszott el. Helyes: ったら.');
  expect(text(fb().querySelector('.ls-diff-key'))).toBe('Eltérés: fent a beírt, lent a helyes');
  expect([...fb().querySelectorAll('.ls-col')].map(c => [...c.children].map(x => `${x.className}:${text(x)}`))).toEqual([
    ['is-eq:っ', 'is-eq:っ'], ['is-eq:た', 'is-eq:た'], ['is-eq:ら', 'is-eq:ら'], ['is-sub:ば', 'is-gap:·']
  ]);
  // rokon minta beírva (なら)
  api.patternsNext();
  input().value = 'nara'; api.patternsSubmit();
  expect(bare(fb().querySelector('.cj-diag'))).toBe(`Rokon mintázattal kevered. A 〜なら hasonló, de itt a ったら kell. A 〜なら: ${plain(nara.summary)}`);
  expect(fb().querySelector('.ls-diff')).toBeNull();
  // Nem tudom
  api.patternsNext();
  api.patternsDontKnow();
  expect(text(fb().querySelector('.cj-diag'))).toBe('Nincs válasz. A helyes: ったら.');
  expect(doc.getElementById('ptq-hint').disabled).toBe(true);
  expect(pt.errors).toMatchObject({ typo: 1, contrast_confused: 2, empty: 1, wrong_pattern: 1 });
  // Escape: kilépés, a megkezdett kör mentődik
  api.patternsNext();
  win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(doc.body.dataset.screen).toBe('patterns');
  expect(doc.querySelector('#screen-patterns .rr-resume')).not.toBeNull(); // V13.172: folytatható; Elvetem után a körök közé
  api.discardRound('patterns');
  expect(pt.rounds.at(-1)).toMatchObject({ mode: 'cloze', total: 4, correct: 1, partial: true });

  // Fordítás: a magyar mondat, a tálca a mondat elemeivel és csapdákkal; koppintással és húzással
  api.setPatternsMode('translate');
  const trCard = () => ({ pattern: tara, ex: 0, example: taraEx, srsId: 'tara', tray: api.translateTray(tara, taraEx, [tara, nara, eba], all) });
  api.runPatternCards([trCard(), trCard()], { mode: 'translate', romaji: true, hu: true });
  expect(bare(doc.querySelector('#ptq-body .kq-kind'))).toBe('Fordítás · Feltétel · JLPT N4 · 〜たら');
  expect(text(doc.querySelector('.pt-task'))).toBe(`Fordítsd le japánra ${taraEx.hu}`);
  R = api.patternsQuizState();
  const tray = R.cards[0].tray;
  expect(tray.traps.length).toBeGreaterThan(0);
  expect(text(doc.querySelector('.pt-tray-label'))).toBe(`Tálca ${tray.traps.length} csapda is van benne`);
  const pool = () => [...doc.querySelectorAll('#ptq-pool .pt-piece')].map(text);
  const answerPieces = () => [...doc.querySelectorAll('#ptq-answer .pt-piece')];
  expect(pool().sort()).toEqual(tray.items.map(i => i.kana).sort());
  expect(text(doc.querySelector('#ptq-answer .mm-empty'))).toBe('Koppints a tálca elemeire a helyes sorrendben.');
  const check = () => doc.getElementById('ptq-build-check');
  expect(check().disabled).toBe(true);
  const idx = kana => tray.items.findIndex(i => i.kana === kana);
  // a helyes sorrend koppintással; egy elem vissza a tálcára, majd húzással a helyére
  taraEx.tokens.forEach(k => api.patternsMove(idx(k)));
  expect(answerPieces().map(text)).toEqual(taraEx.tokens);
  api.patternsMove(idx('あめが'));
  expect(answerPieces().map(text)).toEqual(taraEx.tokens.slice(1));
  api.patternsDrop(idx('あめが'), 'answer', 0);
  expect(answerPieces().map(text)).toEqual(taraEx.tokens);
  expect(check().disabled).toBe(false);
  api.patternsCheck();
  expect(bare(fb().querySelector('.gq-fb-line'))).toBe('Helyes 〜たら +14 pont');
  expect(answerPieces().every(b => b.classList.contains('is-correct') && b.disabled)).toBe(true);
  expect(doc.getElementById('ptq-checkbar').hidden).toBe(true);
  // rossz sorrend: részpont a helyén álló elemekért
  api.patternsNext();
  ['ふったら', 'あめが', '、', 'うちに', 'います', '。'].forEach(k => api.patternsMove(idx(k)));
  // Enter: ellenőrzés
  win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  expect(bare(fb().querySelector('.gq-fb-line'))).toBe('Helyesen: 〜たら +4 pont');
  expect(text(fb().querySelector('.cj-diag'))).toBe('Jó elemek, rossz sorrend. 4 / 6 elem áll a helyén.');
  expect([...fb().querySelectorAll('.pt-yours')].map(text)).toEqual(['A te mondatod ふったら あめが 、 うちに います 。', 'Helyesen あめが ふったら 、 うちに います 。']);
  expect(answerPieces().map(b => b.className.split(' ').pop())).toEqual(['is-wrong', 'is-wrong', 'is-correct', 'is-correct', 'is-correct', 'is-correct']);
  expect(pt.totals.translate).toEqual({ c: 1, w: 1 });
  expect(pt.errors.wrong_order).toBe(1);
  api.patternsNext();
  expect(text(doc.querySelector('#ptq-body .re-title'))).toBe('Kör vége');
  expect(pt.rounds.at(-1)).toMatchObject({ mode: 'translate', total: 2, correct: 1, score: 18 });
  api.patternsQuizDone();

  // Begyakorolt: 3 egymás után helyes; a kártya meta sora
  api.runPatternCards([recCard(), recCard(), recCard()], { mode: 'recognition', romaji: false, hu: false });
  expect(doc.querySelector('.pt-romaji')).toBeNull();
  expect(doc.querySelector('.pt-opt small')).toBeNull(); // a magyar segítség nélkül az összefoglaló sem látszik
  [0, 1].forEach(() => { api.patternsPick(1); api.patternsNext(); });
  api.patternsPick(1);
  expect(bare(fb().querySelector('.gq-fb-line'))).toBe('Helyes · begyakorolt 〜たら +10 pont');
  api.patternsNext();
  expect(text(doc.querySelector('#ptq-body .re-learned .detail-title'))).toBe('Begyakorolt ebben a körben · 1');
  expect(text(doc.querySelector('#ptq-body .re-title'))).toBe('Hibátlan kör');
  api.patternsQuizDone();
  expect(doc.body.dataset.screen).toBe('patterns');

  // A haladás a képernyőn: módonként, a gyenge minták, az ütemezés lépcsői, törlés megerősítéssel
  const prog = () => body.querySelector('[aria-labelledby="pt-prog"]');
  expect(text(prog().querySelector('.pf-text'))).toMatch(/^\d+ válasz, \d+% helyes\. Leghosszabb sorozat: 3\. 1 minta begyakorolt \(3 egymás után helyes\)\.$/);
  expect([...prog().querySelectorAll(':scope > .perf-row .perf-name > span')].map(text)).toEqual(['Felismerés', 'Kiegészítés', 'Fordítás']);
  expect(text(prog().querySelector('.pt-boxes summary'))).toBe('Ismétlés-ütemezés · 2 elem');
  expect(prog().querySelectorAll('.pt-boxes .perf-row')).toHaveLength(6);
  expect(text(body)).not.toMatch(/—|!/);
  // az ütemezés jegyzete: esedékes és új
  api.setPatternsMode('recognition');
  api.togglePatternsOption('srs');
  expect(switches()[0]).toEqual(['Ismétlés-ütemezés', 'true']);
  expect(text(body)).toMatch(/Most \d+ esedékes és \d+ új minta\./);
  let asked = '';
  win.confirm = msg => { asked = msg; return false; };
  api.resetPatternsSchedule();
  expect(asked).toBe('Biztosan törlöd az ismétlés-ütemezést (2 elem)? A haladásod megmarad.');
  expect(Object.keys(pt.srs)).toHaveLength(2);
  win.confirm = () => true;
  api.resetPatternsSchedule();
  expect(pt.srs).toEqual({});
  expect(prog().querySelector('.pt-boxes')).toBeNull();
  api.showScreen('dashboard'); api.setPracticeView('modules');
  expect(text(entry().querySelector('.module-meta'))).toBe('1 minta begyakorolva · 283 minta');

  // Angol módban nincs kártya, a képernyő japán módra küld
  api.setMode('english');
  expect(doc.querySelector('.patterns-entry-btn')).toBeNull();
  api.renderPatternsScreen();
  expect(text(body)).toBe('A Nyelvtani minták a japán módhoz tartozik. Válts japán módra a fejlécben.');
  expect(api.startPatternsRound()).toBe(false);
});
