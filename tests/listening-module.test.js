// V13.158: Hallás & Kiejtés a NihonCore Hallás & Kiejtés moduljából. A Gyakorlás Modulok nézetében a Dátum és idő
// után (聴, rózsaszín csempe); a képernyőn mód (Felismerés, Diktálás, Mondatok), lejátszási tempó (Kezdő 0,75×,
// Haladó 0,9×, Profi 1,0×; Mondatoknál mindig természetes), kör hossza (5, 8, 15, 30), adaptív kapcsoló és a
// haladás (módonként, a hangcsapdák hibái). A kártyán a Lejátszás és a Lassan gomb a tempóval (a hang a Google
// felolvasóján, a tempó a lejátszás sebessége); ha a hang nem szól, a szöveg látszik, és a gombok letiltódnak.
// Felismerés: négy lehetőség, a pár másik tagjánál a csapda magyarázata. Diktálás: romaji élő kana-előnézettel,
// hibánál a mora-bontás. Mondatok: a mondatok az első kiválasztáskor töltődnek be (hibánál Újra), a magyar
// fordítás a kártyán. A válaszok a napi naplóba kerülnek; 3 egymás utáni helyes után begyakorolt; adaptív módban a
// hibás kártya visszatér; a kör végén pontosság, pont, sorozat, lejátszások, kategóriánként, a nem ült kártyák.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const tick = () => new Promise(r => setTimeout(r, 0));

it('Hallás & Kiejtés: kártya, beállítások, lejátszás, felismerés, diktálás, mondatok, napló, eredmény', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('modules');

  // A kártya a Modulok nézetben, a Dátum és idő után (V13.160: köztük a Szabad fordítás)
  const entry = () => doc.querySelector('#modules-body .listening-entry-btn');
  expect(entry().getAttribute('onclick')).toBe('openListeningScreen()');
  // V13.174: a Modulok képernyőn a Hallás csoport egyetlen kártyája
  expect(entry().closest('.mods-group').getAttribute('aria-labelledby')).toBe('mods-listening');
  expect(entry().previousElementSibling).toBeNull();
  expect(entry().nextElementSibling).toBeNull();
  expect(text(entry().querySelector('.module-icon'))).toBe('聴');
  expect(entry().querySelector('.module-icon').className).toBe('module-icon is-rose');
  expect(text(entry().querySelector('.module-phase'))).toBe('Hallás');
  expect(text(entry().querySelector('.module-title'))).toBe('Hallás & Kiejtés');
  expect(text(entry().querySelector('.module-desc'))).toBe('Hosszú magánhangzó, kis っ és mora: felismerés, diktálás, mondatok.');
  expect(text(entry().querySelector('.module-meta'))).toBe('134 hanganyag · 1065 mondat');

  // A képernyő: alapból Felismerés, Kezdő, 8 kártya, adaptív ki
  api.openListeningScreen();
  expect(doc.body.dataset.screen).toBe('listening');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  expect([...doc.querySelectorAll('#ls-sub > span')].map(text)).toEqual(['134 hanganyag', '1065 mondat']);
  const body = doc.getElementById('ls-body');
  expect([...body.querySelectorAll('.pf-title')].map(text)).toEqual(['Mód', 'Lejátszási tempó', 'Kör hossza', 'Adaptív gyakorlás']);
  const active = () => [...body.querySelectorAll('.segmented button.active')].map(text);
  expect(active()).toEqual(['Felismerés', 'Kezdő', '8']);
  expect(text(body)).toContain('Kezdő: lassú audio (0,75×). A tempó csak a lejátszás sebessége, mindig a teljes készleten gyakorolsz; a Lassan gomb 0,6×.');
  const sw = () => body.querySelector('.pf-toggle[role="switch"]');
  expect(sw().getAttribute('aria-checked')).toBe('false');
  const cta = () => body.querySelector('.kana-start .cta-learn');
  expect(text(cta())).toBe('Kör indítása · 8 kártya');
  expect(text(body)).not.toMatch(/—|!/);
  expect(body.querySelector('#ls-prog')).toBeNull(); // még nincs haladás

  api.setListeningTier('intermediate'); api.setListeningCount('5'); api.toggleListeningAdaptive();
  expect(active()).toEqual(['Felismerés', 'Haladó', '5']);
  expect(sw().getAttribute('aria-checked')).toBe('true');
  expect(ja.practiceOptions.listening).toEqual({ mode: 'recognition', tier: 'intermediate', count: 5, adaptive: true });
  api.toggleListeningAdaptive();
  api.setListeningTier('nincs'); api.setListeningCount('7'); api.setListeningMode('nincs');
  expect(ja.practiceOptions.listening).toEqual({ mode: 'recognition', tier: 'intermediate', count: 5, adaptive: false });

  // Kör: 5 kártya, fejléc és alsó menü nélkül; a hang nem indul magától
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});
  audio.src = 'about:blank';
  api.startListeningRound();
  expect(doc.body.dataset.screen).toBe('listeningquiz');
  expect(text(doc.getElementById('lsq-count'))).toBe('1 / 5');
  expect(audio.src).toBe('about:blank');
  let R = api.listeningQuizState();
  expect(R.cards).toHaveLength(5);
  expect(new Set(R.cards.map(c => c.item.id)).size).toBe(5);
  let item = R.cards[0].item;
  expect(text(doc.querySelector('#lsq-body .kq-kind'))).toBe(`Felismerés · ${api.categoryName(item.category)}`);
  expect(text(doc.querySelector('.ls-prompt'))).toBe('Mit hallottál?');
  const opts = [...doc.querySelectorAll('#lsq-body .ls-opt')];
  expect(opts).toHaveLength(4);
  expect(opts.map(b => text(b.querySelector('.ls-opt-jp')))).toContain(item.text);
  expect(doc.getElementById('lsq-play').classList.contains('is-pulse')).toBe(true);
  expect(text(doc.getElementById('lsq-slow'))).toBe('Lassan 0,6×');

  // Lejátszás: a Google-hang természetes tempóban, a sebesség a választott tempó; lassan 0,6×
  api.listeningPlay();
  expect(decodeURIComponent(audio.src)).toContain(`q=${item.text}`);
  expect(audio.src).not.toContain('ttsspeed');
  expect(audio.playbackRate).toBe(0.9);
  expect(doc.getElementById('lsq-play').classList.contains('is-pulse')).toBe(false);
  expect(text(doc.getElementById('lsq-replays'))).toBe('');
  api.listeningPlay(true);
  expect(audio.playbackRate).toBe(0.6);
  expect(text(doc.getElementById('lsq-replays'))).toBe('2× lejátszva');
  // a többi kiejtés (szavak) a megszokott, lassított Google-hangon, 1× sebességgel
  api.speakWord('えき');
  expect(audio.src).toContain('ttsspeed=0.85');
  expect(audio.playbackRate).toBe(1);

  // Helyes válasz: Helyes, a romaji és a jelentés, Tovább; a napló és a haladás
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  const right = opts.findIndex(b => text(b.querySelector('.ls-opt-jp')) === item.text);
  api.listeningPick(right);
  const fb = () => doc.getElementById('lsq-feedback');
  expect(text(fb().querySelector('.gq-fb-line'))).toBe(`Helyes ${item.text}`);
  expect(text(fb().querySelector('.ls-meaning'))).toBe(`${item.romaji} ${item.hu}`);
  expect(fb().querySelector('.cj-diag')).toBeNull();
  expect(opts[right].classList.contains('is-correct')).toBe(true);
  expect(opts.every(b => b.disabled)).toBe(true);
  expect(doc.getElementById('lsq-next').hidden).toBe(false);
  expect(ja.globalStats.daily[today]).toMatchObject({ a: daily0.a + 1, c: daily0.c + 1 });
  expect(ja.globalStats.studyDays[today]).toBe(true);
  const ls = ja.globalStats.listening;
  expect(ls.items[`recognition|${item.id}`]).toMatchObject({ s: 1, c: 1, w: 0, t: today });
  expect(ls.totals.recognition).toEqual({ c: 1, w: 0 });
  expect(ls.groups[item.category]).toEqual({ c: 1, w: 0 });
  expect(ls.replays).toBe(2);
  expect(ls.best).toBe(1);

  // A pár másik tagja: a csapda magyarázata (ビール ≠ ビル), a választott piros
  const biiru = api.lessonById('au_p_biiru');
  const biru = api.lessonById('au_p_biru');
  const pairCard = { item: biiru, options: [{ lesson: biru, correct: false }, { lesson: biiru, correct: true }, { lesson: api.lessonById('au_p_yuki'), correct: false }, { lesson: api.lessonById('au_p_ie'), correct: false }] };
  api.runListeningCards([pairCard], { mode: 'recognition', tier: 'beginner', adaptive: false });
  api.listeningPick(0);
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyesen: ビール');
  expect(text(fb().querySelector('.ls-meaning'))).toBe(`biiru ${biiru.hu}`);
  expect(text(fb().querySelector('.cj-diag'))).toBe('Hosszú magánhangzó. Nem hallottad meg a hosszú magánhangzót. A japánban a hanghossz jelentéskülönbséget okoz: ビール ≠ ビル.');
  expect(text(fb().querySelector('.cj-diag .ls-ok'))).toBe('ビール');
  expect(text(fb().querySelector('.cj-diag .ls-bad'))).toBe('ビル');
  const pairOpts = [...doc.querySelectorAll('#lsq-body .ls-opt')];
  expect(pairOpts.map(b => b.className.split(' ').pop())).toEqual(['is-wrong', 'is-correct', 'is-dim', 'is-dim']);
  expect(ls.traps).toEqual({ long_vowel: 1, sokuon: 0, mora: 0 });
  expect(ls.items['recognition|au_p_biiru']).toMatchObject({ s: 0, w: 1 });

  // A hang nem szól (a Google-hang elutasítva, az eszköznek nincs japán hangja): a szöveg látszik, a gombok letiltódnak
  api.runListeningCards([pairCard], { mode: 'recognition', tier: 'beginner', adaptive: false });
  audio.play = () => Promise.reject(Object.assign(new Error('blokkolva'), { name: 'NotAllowedError' }));
  const voices0 = win.speechSynthesis.getVoices;
  win.speechSynthesis.getVoices = () => [{ lang: 'en-US', name: 'English' }];
  api.listeningPlay();
  expect(audio.playbackRate).toBe(0.75);
  await tick(); await tick();
  expect(doc.getElementById('lsq-fallback').hidden).toBe(false);
  expect(text(doc.getElementById('lsq-fallback'))).toBe('A hang most nem érhető el. A szöveg: ビール');
  expect(doc.getElementById('lsq-play').disabled).toBe(true);
  expect(doc.getElementById('lsq-slow').disabled).toBe(true);
  api.listeningDontKnow();
  expect(doc.getElementById('lsq-replay').disabled).toBe(true);
  // Nem tudom: hibás felismerés, a helyes a magyarázatban (a jelentés sora nélkül)
  expect(fb().querySelector('.ls-meaning')).toBeNull();
  expect(text(fb().querySelector('.cj-diag'))).toBe(`Hibás felismerés. Nem ezt hallottad. A helyes: ビール (biiru): ${biiru.hu}.`);
  audio.play = () => new Promise(() => {});
  win.speechSynthesis.getVoices = voices0;

  // Diktálás: élő kana-előnézet, a mora-bontás; kanával is beírható
  api.setListeningMode('dictation');
  expect(active()).toEqual(['Diktálás', 'Haladó', '5']);
  const tooka = api.lessonById('au_d10');
  api.runListeningCards([{ item: tooka }, { item: tooka }, { item: api.lessonById('au_d3') }], { mode: 'dictation', tier: 'beginner', adaptive: true });
  expect(text(doc.querySelector('#lsq-body .kq-kind'))).toBe('Diktálás · Dátum');
  expect(text(doc.querySelector('.ls-prompt'))).toBe('Írd le romajival, amit hallottál');
  const input = () => doc.getElementById('lsq-input');
  input().value = 'toka'; api.listeningPreview();
  expect(text(doc.getElementById('lsq-preview'))).toBe('とか');
  api.listeningSubmit({ preventDefault() {} });
  expect(input().disabled).toBe(true);
  expect(input().classList.contains('is-wrong')).toBe(true);
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyesen: とおか');
  expect(text(fb().querySelector('.cj-diag'))).toBe('Hosszú magánhangzó. Nem hallottad meg a hosszú magánhangzót. A japánban a hanghossz jelentéskülönbséget okoz: とおか ≠ とか.');
  expect(text(fb().querySelector('.ls-diff-key'))).toBe('Mora-bontás: fent a beírt, lent a helyes');
  expect([...fb().querySelectorAll('.ls-col')].map(c => [...c.children].map(x => `${x.className}:${text(x)}`))).toEqual([
    ['is-eq:と', 'is-eq:と'], ['is-gap:·', 'is-miss:お'], ['is-eq:か', 'is-eq:か']
  ]);
  // adaptív: a hibás kártya két kártyával később visszatér
  R = api.listeningQuizState();
  expect(R.cards).toHaveLength(4);
  expect(R.cards[3]).toMatchObject({ item: tooka, again: true });
  expect(text(doc.getElementById('lsq-count'))).toBe('1 / 4');
  expect(R.penalty).toBeCloseTo(0.1);
  // a nehézség lassítja a normál tempót (Kezdő 0,75× → 0,65×)
  api.listeningNext();
  api.listeningPlay();
  expect(audio.playbackRate).toBeCloseTo(0.65);
  input().value = 'トーカ'; api.listeningSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyes とおか');
  // üres beküldés: nem válasz
  api.listeningNext();
  input().value = '  '; api.listeningSubmit();
  expect(api.listeningQuizState().cur.done).toBe(false);
  input().value = 'mika'; api.listeningSubmit();
  expect(text(fb().querySelector('.cj-diag'))).toMatch(/^Kis っ \(促音\)\. Lemaradt a kis っ \(sokuon\)\./);
  expect(api.listeningQuizState().cards.map(c => c.item.id)).toEqual(['au_d10', 'au_d10', 'au_d3', 'au_d10', 'au_d3']);
  api.listeningNext();
  input().value = 'tooka'; api.listeningSubmit();
  api.listeningNext();
  input().value = 'mikka'; api.listeningSubmit();
  api.listeningNext();

  // A kör vége: pontosság, pont, sorozat, lejátszás, kategóriánként, a nem ült kártyák (egyszer)
  const quiz = doc.getElementById('screen-listening-quiz');
  expect(quiz.classList.contains('is-end')).toBe(true);
  const end = doc.getElementById('lsq-body');
  expect(text(end.querySelector('.re-title'))).toBe('Kör vége');
  expect(text(end.querySelector('.re-subtitle'))).toMatch(/^Hallás & Kiejtés · Diktálás · 5 kártya · \d+ mp$/);
  expect(text(end.querySelector('.goal-count'))).toBe('60% helyes');
  expect([...end.querySelectorAll('.ls-kpis .kpi')].map(k => [text(k.querySelector('dt')), text(k.querySelector('dd'))])).toEqual([
    ['Helyes', '3'], ['Pont', '36'], ['Legjobb sorozat', '2'], ['Lejátszás', '1×']
  ]);
  expect(text(end.querySelector('.cj-breakdown .detail-title'))).toBe('Kategóriánként');
  expect([...end.querySelectorAll('.cj-breakdown .perf-row')].map(r => [text(r.querySelector('.perf-name > span')), text(r.querySelector('.perf-name small')), text(r.querySelector('.perf-pct'))])).toEqual([['Dátum', '3 / 5 helyes', '60%']]);
  expect(text(end.querySelector('.re-errors .detail-title'))).toBe('Nem ült · 2');
  expect([...end.querySelectorAll('.re-errors .re-err')].map(r => [text(r.querySelector('.re-err-word > span')), text(r.querySelector('.re-err-kind')), text(r.querySelector('.re-err-meaning'))])).toEqual([
    ['とおか', 'tooka · nem とか', 'tizedike (10.) · Hosszú magánhangzó'], ['みっか', 'mikka · nem みか', 'harmadika (3.) · Kis っ (促音)']
  ]);
  expect(text(end.querySelector('.re-actions .cta-learn'))).toBe('Hibásak újra · 2 kártya');
  expect(ls.rounds.at(-1)).toMatchObject({ date: today, mode: 'dictation', total: 5, correct: 3, score: 36 });
  expect(text(end)).not.toMatch(/—|!/);
  api.listeningRetryWrong();
  expect(api.listeningQuizState().cards.map(c => c.item.id).sort()).toEqual(['au_d10', 'au_d3']);
  expect(quiz.classList.contains('is-end')).toBe(false);

  // Begyakorolt: 3 egymás után helyes (módonként); a kártya meta sora
  api.runListeningCards([{ item: tooka }, { item: tooka }], { mode: 'dictation', tier: 'beginner', adaptive: false });
  // a とおか sorozata eddig 2 (トーカ, tooka): most lesz 3
  expect(ja.globalStats.listening.items['dictation|au_d10'].s).toBe(2);
  input().value = 'tooka'; api.listeningSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyes · begyakorolt とおか');
  api.listeningNext();
  input().value = 'tooka'; api.listeningSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyes とおか');
  api.listeningNext();
  expect(text(doc.querySelector('#lsq-body .re-learned .detail-title'))).toBe('Begyakorolt ebben a körben · 1');
  expect(text(doc.querySelector('#lsq-body .re-title'))).toBe('Hibátlan kör');
  api.listeningQuizDone();
  expect(doc.body.dataset.screen).toBe('listening');
  expect(text(body.querySelector('#ls-prog + .pf-text'))).toMatch(/^\d+ válasz, \d+% helyes\. Leghosszabb sorozat: \d+\. 1 kártya begyakorolt \(3 egymás után helyes\)\.$/);
  expect([...body.querySelectorAll('.ls-traps li')].map(text)).toEqual(['Hosszú magánhangzó 2', 'Kis っ 1', 'Mora 0']);
  expect([...body.querySelectorAll('#ls-prog ~ .perf-row .perf-name > span')].map(text)).toEqual(['Felismerés', 'Diktálás']);
  api.showScreen('modules');
  expect(text(entry().querySelector('.module-meta'))).toBe('1 kártya begyakorolva · 134 hanganyag');

  // Mondatok: betöltési hiba (magától nem próbálkozik újra), Újra; a tempó itt mindig természetes
  const fetch0 = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('offline'); };
  api.openListeningScreen();
  api.setListeningMode('pro');
  expect(text(cta())).toBe('Mondatok betöltése');
  expect(cta().disabled).toBe(true);
  await tick(); await tick();
  expect(text(body.querySelector('.kana-start .lt-note'))).toBe('A mondatok most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
  await tick();
  expect(calls).toBe(1);
  expect(body.querySelector('.ls-retry').getAttribute('onclick')).toBe('openListeningScreen()');
  expect(api.startListeningRound()).toBe(false);
  globalThis.fetch = fetch0;
  api.openListeningScreen();
  await api.loadProSentences(); await tick();
  expect(text(cta())).toBe('Kör indítása · 5 mondat');
  expect(active()).toEqual(['Mondatok', '5']); // a tempó választója itt nincs
  expect(text(body)).toContain('Mondatoknál mindig természetes tempó (1,0×), a Lassan gomb 0,75×: a lassítás a mondat dallamát rontaná. Szintenként: N5 327, N4 530, N3 208 mondat.');
  api.startListeningRound();
  expect(api.listeningQuizState().cards).toHaveLength(5);
  const list = await api.loadProSentences();
  expect(list).toHaveLength(1065);
  const tara = list.find(s => s.id === 'tara_0');
  api.runListeningCards([{ item: tara }], { mode: 'pro', tier: 'beginner', adaptive: false });
  expect(text(doc.querySelector('#lsq-body .kq-kind'))).toBe('Mondatok · N4 · 〜たら');
  expect(text(doc.querySelector('.ls-context'))).toBe('Magyarul Ha esik, otthon maradok.');
  expect(text(doc.getElementById('lsq-slow'))).toBe('Lassan 0,75×');
  expect(input().getAttribute('placeholder')).toBe('pl. ame ga futtara, uchi ni imasu');
  api.listeningPlay();
  expect(audio.playbackRate).toBe(1);
  api.listeningPlay(true);
  expect(audio.playbackRate).toBe(0.75);
  input().value = 'ame ga futtara uchi ni imasu'; api.listeningSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyes あめがふったら、うちにいます。');
  expect(ls.groups.N4).toEqual({ c: 1, w: 0 });
  expect(ls.totals.pro).toEqual({ c: 1, w: 0 });
  api.listeningNext();
  expect(text(doc.querySelector('#lsq-body .cj-breakdown .detail-title'))).toBe('Szintenként');
  expect(text(doc.querySelector('#lsq-body .re-actions .cta-learn'))).toBe('Új kör');

  // Billentyűk: 1–4 választ, Enter tovább, Escape kilép (a megkezdett kör mentődik)
  api.setListeningMode('recognition');
  api.runListeningCards([pairCard, pairCard], { mode: 'recognition', tier: 'beginner', adaptive: false });
  const rounds0 = ls.rounds.length;
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: '2' }));
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Helyes ビール');
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter' }));
  expect(text(doc.getElementById('lsq-count'))).toBe('2 / 2');
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }));
  expect(doc.body.dataset.screen).toBe('listening');
  // V13.172: a kör folytatható (Félbehagyott kör a képernyő tetején); Elvetem után félbehagyva a körök közé
  expect(ls.rounds).toHaveLength(rounds0);
  expect(doc.querySelector('#screen-listening .rr-resume')).not.toBeNull();
  api.discardRound('listening');
  expect(ls.rounds).toHaveLength(rounds0 + 1);
  expect(ls.rounds.at(-1)).toMatchObject({ total: 1, correct: 1, partial: true });

  // Angol módban nincs kártya, a képernyő a japán módra küld
  api.setMode('english');
  expect(api.listeningEntryHtml()).toBe('');
  api.renderListeningScreen();
  expect(text(body)).toBe('A Hallás & Kiejtés a japán módhoz tartozik. Válts japán módra a fejlécben.');
});
