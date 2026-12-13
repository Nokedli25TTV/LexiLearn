// V13.160: Szabad fordítás a NihonCore Szabad fordítás moduljából. A Gyakorlás Modulok nézetében a Dátum és idő után
// (作, palaszürke csempe); a képernyőn szint (N5, N4, N3; több is, alapból N5), forrás (Nyelvtani minták, Mondat-Mester;
// legalább egy), segítség (romaji), kör hossza (3, 6, 10, 20) és a haladás (ítéletenként). A mondatok az első
// megnyitáskor töltődnek be (hibánál Újra). A kártyán a magyar mondat, alatta szabad beírás kanával vagy romajival (élő
// kana, legalább 3 jel, Enter: ellenőrzés, Shift+Enter: új sor). Ötfokú ítélet pontokkal (16, 12, 8, 4, 0), szavankénti
// eltérés jelmagyarázattal, a mintamondat, a minta; „Az én válaszom is helyes” (a „Közel jó” pontjáig); Nem tudom. A
// válaszok a napi naplóba kerülnek; a kör végén pontosság, pont, sorozat, elfogadva, ítéletenként, a gyakorolandók,
// hibásak újra; kilépéskor a megkezdett kör mentődik.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const perfRow = r => [text(r.querySelector('.perf-name > span')), text(r.querySelector('.perf-name small')), text(r.querySelector('.perf-pct'))];
const tick = () => new Promise(r => setTimeout(r, 0));
const bare = el => {
  if (!el) return '';
  const c = el.cloneNode(true);
  c.querySelectorAll('rt').forEach(r => r.remove());
  return text(c);
};
const key = (k, extra = {}) => ({ key: k, shiftKey: false, isComposing: false, preventDefault() {}, ...extra });

it('Szabad fordítás: kártya, betöltés, beállítások, beírás, ítéletek, elfogadás, napló, eredmény, mentés', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('modules');

  // A kártya a Modulok nézetben, a Dátum és idő után, a Hallás & Kiejtés előtt
  const entry = () => doc.querySelector('#modules-body .production-entry-btn');
  expect(entry().getAttribute('onclick')).toBe('openProductionScreen()');
  // V13.174: a Nyelvtan és mondatok csoport utolsó kártyája, a Mondat-Mester után
  expect(entry().closest('.mods-group').getAttribute('aria-labelledby')).toBe('mods-grammar');
  expect(entry().previousElementSibling.classList.contains('sentence-entry-btn')).toBe(true);
  expect(entry().nextElementSibling).toBeNull();
  expect(text(entry().querySelector('.module-icon'))).toBe('作');
  expect(entry().querySelector('.module-icon').className).toBe('module-icon is-slate');
  expect(text(entry().querySelector('.module-phase'))).toBe('Magyarról japánra');
  expect(text(entry().querySelector('.module-title'))).toBe('Szabad fordítás');
  expect(text(entry().querySelector('.module-desc'))).toBe('Magyar mondatból japánt írsz, segítség nélkül.');
  expect(text(entry().querySelector('.module-meta'))).toBe('JLPT N5–N3 · 1692 mondat');

  // Betöltési hiba: magától nem próbálkozik újra; az Újra gomb újranyitja
  const fetch0 = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('offline'); };
  api.openProductionScreen();
  expect(doc.body.dataset.screen).toBe('production');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  const body = doc.getElementById('pd-body');
  const cta = () => body.querySelector('.kana-start .cta-learn');
  expect(text(cta())).toBe('Mondatok betöltése');
  expect(cta().disabled).toBe(true);
  await tick(); await tick();
  expect(text(body.querySelector('.kana-start .lt-note'))).toBe('A mondatok most nem töltődtek be. Ellenőrizd az internetkapcsolatot, és próbáld újra.');
  await tick();
  expect(calls).toBe(2); // a minták és a Mondat-Mester adata, egyszer-egyszer
  expect(body.querySelector('.pd-retry').getAttribute('onclick')).toBe('openProductionScreen()');
  expect(api.startProductionRound()).toBe(false);
  globalThis.fetch = fetch0;
  api.openProductionScreen();
  await api.loadProduction(); await tick();
  expect(api.loadedPatterns()).toHaveLength(283);
  expect(api.loadedSentences()).toHaveLength(627);

  // A képernyő: alapból N5, mindkét forrás, romaji, 6 mondat; haladás még nincs
  const sub = () => text(doc.getElementById('pd-sub'));
  expect(sub()).toBe('551 / 1692 mondat');
  expect(text(body.querySelector('.pd-intro'))).toBe('A legnehezebb mód: a magyar mondatot teljes japán mondatra fordítod, kanával vagy romajival. A visszajelzés megmutatja, mennyire jártál közel, és szavanként, hol tér el a válaszod.');
  expect([...body.querySelectorAll('.pf-title')].map(text)).toEqual(['Szint', 'Forrás', 'Segítség', 'Kör hossza']);
  const chips = id => [...body.querySelectorAll(`[aria-labelledby="${id}"] .chip`)].map(c => [text(c), c.getAttribute('aria-pressed')]);
  expect(chips('pd-level')).toEqual([['N5 551', 'true'], ['N4 831', 'false'], ['N3 310', 'false']]);
  expect(chips('pd-src')).toEqual([['Nyelvtani minták 327', 'true'], ['Mondat-Mester 224', 'true']]);
  expect(chips('pd-help')).toEqual([['Romaji', 'true']]);
  const active = () => [...body.querySelectorAll('.segmented .active')].map(text);
  expect(active()).toEqual(['6']);
  expect(text(cta())).toBe('Kör indítása · 6 mondat');
  expect(cta().disabled).toBe(false);
  expect(body.querySelector('#pd-prog')).toBeNull();
  expect(text(body)).not.toMatch(/—|!|\p{Extended_Pictographic}/u);

  // Szint és forrás: legalább egy marad; a számok a másik választáshoz igazodnak
  api.toggleProductionLevel('N5');
  expect(text(doc.getElementById('toast'))).toBe('Szint: legalább egy maradjon bekapcsolva.');
  expect(chips('pd-level')[0]).toEqual(['N5 551', 'true']);
  api.toggleProductionLevel('N4');
  expect(sub()).toBe('1382 / 1692 mondat');
  expect(chips('pd-src')).toEqual([['Nyelvtani minták 857', 'true'], ['Mondat-Mester 525', 'true']]);
  api.toggleProductionSource('grammar');
  expect(sub()).toBe('525 / 1692 mondat');
  expect(chips('pd-level')).toEqual([['N5 224', 'true'], ['N4 301', 'true'], ['N3 102', 'false']]);
  api.toggleProductionSource('sentences');
  expect(text(doc.getElementById('toast'))).toBe('Forrás: legalább egy maradjon bekapcsolva.');
  api.toggleProductionSource('grammar');
  api.setProductionCount('10'); api.setProductionCount('7'); api.toggleProductionLevel('N9'); api.toggleProductionSource('nincs');
  api.toggleProductionRomaji(); api.toggleProductionRomaji();
  expect(active()).toEqual(['10']);
  expect(text(cta())).toBe('Kör indítása · 10 mondat');
  expect(ja.practiceOptions.production).toEqual({ count: 10, romaji: true, jlpt: { N5: true, N4: true, N3: false }, sources: { grammar: true, sentences: true } });

  // Kör: 10 különböző mondat az N5 és N4 szintről; fejléc és alsó menü nélkül
  api.startProductionRound();
  expect(doc.body.dataset.screen).toBe('productionquiz');
  expect(text(doc.getElementById('pdq-count'))).toBe('1 / 10');
  let R = api.productionQuizState();
  expect(R.cards).toHaveLength(10);
  expect(new Set(R.cards.map(c => c.id)).size).toBe(10);
  expect(R.cards.every(c => ['N5', 'N4'].includes(c.jlpt))).toBe(true);
  const c0 = R.cards[0];
  expect(bare(doc.querySelector('#pdq-body .kq-kind'))).toBe(['Szabad fordítás', `JLPT ${c0.jlpt}`, ...(c0.pattern ? [bare(Object.assign(doc.createElement('span'), { innerHTML: api.ja(c0.pattern.label) }))] : [])].join(' · '));
  expect(text(doc.querySelector('.pd-task-label'))).toBe('Fordítsd le japánra');
  expect(text(doc.querySelector('.pd-hu'))).toBe(c0.hu);
  const input = () => doc.getElementById('pdq-input');
  expect(input().tagName).toBe('TEXTAREA');
  expect(input().getAttribute('placeholder')).toBe('pl. あめがふったら、うちにいます。');
  expect(text(doc.querySelector('.pd-input-label'))).toBe('A fordításod kanával vagy romajival');
  expect(doc.getElementById('pdq-check').disabled).toBe(true);
  expect(doc.getElementById('pdq-feedback').innerHTML.trim()).toBe('');

  // Saját kártyák
  const pool = api.prodPool(api.loadedPatterns(), api.loadedSentences(), { jlpt: { N5: true, N4: true, N3: true }, sources: { grammar: true, sentences: true } });
  const C = id => pool.find(c => c.id === id);
  const omou = C('grm_to_omou_0'); // あしたはあめがふるとおもいます。
  const s1 = C('sm_s_n5_001'); // わたしはすしをたべます
  const tara = C('grm_tara_0'); // あめがふったら、うちにいます。
  api.runProductionCards([omou, s1, s1, tara, omou], { romaji: true });
  const fb = () => doc.getElementById('pdq-feedback');
  const chipsOf = () => [...fb().querySelectorAll('.pd-toks')].map(row => [...row.querySelectorAll('.pd-tok')].map(t => [text(t), t.className.replace('pd-tok ', '')]));
  const type = v => { input().value = v; api.productionInput(); };

  // 1. Majdnem: élő kana, legalább 3 jel; Enter ellenőriz, Shift+Enter nem
  expect(bare(doc.querySelector('#pdq-body .kq-kind'))).toBe('Szabad fordítás · JLPT N4 · 〜と思う');
  type('as');
  expect(text(doc.getElementById('pdq-preview'))).toBe('あ');
  expect(doc.getElementById('pdq-check').disabled).toBe(true);
  type('ashita wa ame ga furu to omoimas');
  expect(text(doc.getElementById('pdq-preview'))).toBe('あしたわあめがふるとおもいま');
  expect(doc.getElementById('pdq-check').disabled).toBe(false);
  type('あしたは');
  expect(text(doc.getElementById('pdq-preview'))).toBe(''); // kanás beírásnál nincs előnézet
  type('ashita wa ame ga furu to omoimas');
  api.productionKey(key('Enter', { shiftKey: true }));
  expect(api.productionQuizState().cur.done).toBe(false);
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  api.productionKey(key('Enter'));
  expect(api.productionQuizState().cur.done).toBe(true);
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Majdnem +12 pont');
  expect(fb().querySelector('.pd-verdict').className).toBe('pd-verdict is-good');
  expect(text(fb().querySelector('.pd-sub'))).toBe('Egy-két karakter csúszott. Nézd meg.');
  expect([...fb().querySelectorAll('.pd-diff-label')].map(text)).toEqual(['A tiéd szavanként']);
  expect(chipsOf()).toEqual([[['あしたは', 'is-correct'], ['あめが', 'is-correct'], ['ふると', 'is-correct'], ['おも', 'is-correct'], ['います → います', 'is-typo']]]);
  expect(text(fb().querySelector('.pd-tok.is-typo .pd-ch-ins'))).toBe('す');
  expect([...fb().querySelectorAll('.pd-legend > span')].map(text)).toEqual(['A helyén', 'Elírás']);
  expect(text(fb().querySelector('.pd-model-label'))).toBe('Helyes mondat');
  expect(text(fb().querySelector('.pd-model-jp'))).toBe('あしたはあめがふるとおもいます。');
  expect(text(fb().querySelector('.pd-model-ro'))).toBe('ashita wa ame ga furu to omoimasu.');
  expect(text(fb().querySelector('.pd-model-hu'))).toBe('Azt gondolom, holnap esni fog.');
  expect(bare(fb().querySelector('.pd-pattern'))).toBe('〜と思う Vélemény: „azt gondolom, hogy …”.');
  expect(doc.getElementById('pdq-accept')).toBeNull(); // helyesnél nem kell
  expect(input().disabled).toBe(true);
  expect(input().classList.contains('is-correct')).toBe(true);
  expect(doc.getElementById('pdq-checkbar').hidden).toBe(true);
  expect(doc.getElementById('pdq-preview').hidden).toBe(true); // ellenőrzés után az élő kana eltűnik
  expect(doc.getElementById('pdq-dunno').disabled).toBe(true);
  expect(text(doc.getElementById('pdq-next'))).toBe('Tovább');
  expect(doc.getElementById('pdq-next').hidden).toBe(false);
  expect(ja.globalStats.daily[today]).toMatchObject({ a: daily0.a + 1, c: daily0.c + 1 });
  expect(ja.globalStats.studyDays[today]).toBe(true);
  const pd = ja.globalStats.production;
  expect(pd).toMatchObject({ totals: { c: 1, w: 0 }, verdicts: { close: 1 }, accepted: 0, best: 1 });
  api.productionSubmit(); // a lezárt kártya nem változik
  expect(pd.totals).toEqual({ c: 1, w: 0 });

  // 2. Közel jó, aztán „Az én válaszom is helyes” (8 pont marad, a kártya helyes, a napló is)
  api.productionNext();
  expect(text(doc.getElementById('pdq-count'))).toBe('2 / 5');
  expect(bare(doc.querySelector('#pdq-body .kq-kind'))).toBe('Szabad fordítás · JLPT N5');
  type('watashi wa sushi o nomimasu');
  api.productionSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Közel jó +8 pont');
  expect(fb().querySelector('.pd-verdict').className).toBe('pd-verdict is-mid');
  expect(chipsOf()).toEqual([[['わたしは', 'is-correct'], ['すしを', 'is-correct'], ['たべのみます → たべます', 'is-typo']]]);
  expect([...fb().querySelectorAll('.pd-tok.is-typo .pd-ch-del')].map(text)).toEqual(['の', 'み']);
  expect([...fb().querySelectorAll('.pd-tok.is-typo .pd-ch-ins')].map(text)).toEqual(['た', 'べ']);
  expect(fb().querySelector('.pd-pattern')).toBeNull(); // a Mondat-Mester mondatánál nincs minta
  expect(text(doc.getElementById('pdq-accept'))).toBe('Az én válaszom is helyes');
  expect(input().classList.contains('is-wrong')).toBe(true);
  expect(pd.totals).toEqual({ c: 1, w: 1 });
  const daily1 = { ...ja.globalStats.daily[today] };
  api.productionAccept();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Elfogadva +8 pont');
  expect(text(fb().querySelector('.pd-sub'))).toBe('Helyesnek jelölted. Vesd össze a mintamondattal, hátha tanulsz belőle egy másik megoldást.');
  expect(doc.getElementById('pdq-accept')).toBeNull();
  expect(input().classList.contains('is-correct')).toBe(true);
  expect(pd).toMatchObject({ totals: { c: 2, w: 0 }, verdicts: { close: 1, near: 1 }, accepted: 1 });
  expect(ja.globalStats.daily[today]).toMatchObject({ a: daily1.a, c: daily1.c + 1 });
  R = api.productionQuizState();
  expect([R.score, R.streak]).toEqual([20, 1]);
  api.productionAccept(); // egyszer
  expect(pd.accepted).toBe(1);

  // 3. Rossz (kanás beírás, kiejtés szerinti わ), hiányzó szavak; túl rövid beírás nem ellenőrizhető; elfogadva
  api.productionNext();
  type('ab');
  api.productionSubmit();
  expect(api.productionQuizState().cur.done).toBe(false);
  type('わたしわすしをたべます');
  api.productionSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Nézzük meg együtt +0 pont');
  expect(fb().querySelector('.pd-verdict').className).toBe('pd-verdict is-bad');
  expect(text(fb().querySelector('.pd-sub'))).toBe('Lent látod a mintamondatot. Ha a tiéd is jó, jelöld helyesnek.');
  expect([...fb().querySelectorAll('.pd-diff-label')].map(text)).toEqual(['A tiéd szavanként', 'Hiányzik']);
  expect(chipsOf()).toEqual([[['わたしわすしを', 'is-wrong'], ['たべます', 'is-misplaced']], [['わたしは', 'is-missing'], ['すしを', 'is-missing']]]);
  expect([...fb().querySelectorAll('.pd-legend > span')].map(text)).toEqual(['Máshol a mondatban', 'Nem illik']);
  api.productionAccept();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Elfogadva +8 pont');

  // 4. Nem tudom: semleges, nincs eltérés és elfogadás; a felolvasás a mintamondat kanája
  api.productionNext();
  api.productionDontKnow();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Nem baj, nézd meg a megoldást +0 pont');
  expect(fb().querySelector('.pd-verdict').className).toBe('pd-verdict is-neutral');
  expect(fb().querySelector('.pd-sub')).toBeNull();
  expect(fb().querySelector('.pd-diff')).toBeNull();
  expect(doc.getElementById('pdq-accept')).toBeNull();
  expect(input().disabled).toBe(true);
  expect(input().className).toBe('kq-input pd-input');
  api.productionAccept();
  expect(api.productionQuizState().answers[3]).toMatchObject({ ok: false, accepted: false, dontKnow: true, verdict: 'wrong', points: 0 });
  const audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});
  api.productionSpeak();
  await tick();
  expect(decodeURIComponent(audio.src)).toContain('q=あめがふったら、うちにいます。');

  // 5. Tökéletes kandzsival; Enter a kártya után: Eredmények
  api.productionNext();
  expect(text(doc.getElementById('pdq-next'))).toBe('Eredmények');
  type('明日は雨が降ると思います');
  api.productionSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Tökéletes +16 pont');
  expect(text(fb().querySelector('.pd-sub'))).toBe('Pontos volt.');
  expect(fb().querySelector('.pd-diff')).toBeNull();
  win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

  // A kör vége
  const end = doc.getElementById('pdq-body');
  expect(doc.getElementById('screen-production-quiz').classList.contains('is-end')).toBe(true);
  expect(text(end.querySelector('.re-title'))).toBe('Kör vége');
  expect(text(end.querySelector('.re-subtitle'))).toMatch(/^Szabad fordítás · 5 mondat · \d+ mp$/);
  expect(text(end.querySelector('.goal-count'))).toBe('80% helyes');
  expect([...end.querySelectorAll('.re-kpis .kpi')].map(k => [text(k.querySelector('dt')), text(k.querySelector('dd'))])).toEqual([['Helyes', '4'], ['Pont', '44'], ['Legjobb sorozat', '1'], ['Elfogadva', '2']]);
  expect(text(end.querySelector('#pd-res'))).toBe('Eredmények');
  expect([...end.querySelectorAll('.pd-results .perf-row')].map(perfRow)).toEqual([['Tökéletes', '1 / 5', '20%'], ['Majdnem', '1 / 5', '20%'], ['Elfogadva', '2 / 5', '40%'], ['Nézzük meg együtt', '1 / 5', '20%']]);
  expect(text(end.querySelector('.re-errors .detail-title'))).toBe('Gyakorold még · 1');
  expect([...end.querySelectorAll('.re-errors .re-err')].map(r => [text(r.querySelector('.re-err-word > span')), text(r.querySelector('.re-err-kind')), text(r.querySelector('.re-err-meaning'))])).toEqual([['あめがふったら、うちにいます。', 'JLPT N4 · Nem tudom', 'Ha esik, otthon maradok.']]);
  expect([...end.querySelectorAll('.re-actions button')].map(text)).toEqual(['Hibásak újra · 1 mondat', 'Új kör', 'Vissza']);
  expect(text(end)).not.toMatch(/—|!|\p{Extended_Pictographic}/u);
  expect(pd.rounds.at(-1)).toMatchObject({ date: today, total: 5, correct: 4, score: 44 });
  expect(pd).toMatchObject({ totals: { c: 4, w: 1 }, verdicts: { close: 1, near: 1, wrong: 2, perfect: 1 }, accepted: 2, best: 1 });
  const rounds0 = pd.rounds.length;

  // Hibásak újra: ugyanaz a mondat; kilépés válasz nélkül nem ment kört
  api.productionRetryWrong();
  expect(doc.body.dataset.screen).toBe('productionquiz');
  expect(doc.getElementById('screen-production-quiz').classList.contains('is-end')).toBe(false);
  expect(api.productionQuizState().cards).toEqual([tara]);
  api.quitProductionQuiz();
  expect(doc.body.dataset.screen).toBe('production');
  expect(pd.rounds).toHaveLength(rounds0);

  // Kilépés (Escape) egy megkezdett körből: a kör mentődik
  api.runProductionCards([s1, s1], { romaji: false });
  type('watashi wa sushi o tabemasu');
  api.productionSubmit();
  expect(text(fb().querySelector('.gq-fb-line'))).toBe('Tökéletes +16 pont');
  expect(fb().querySelector('.pd-model-ro')).toBeNull(); // romaji nélkül
  win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(doc.body.dataset.screen).toBe('production');
  // V13.172: a kör folytatható (Félbehagyott kör a képernyő tetején); Elvetem után félbehagyva a körök közé
  expect(pd.rounds).toHaveLength(rounds0);
  expect(doc.querySelector('#screen-production .rr-resume')).not.toBeNull();
  api.discardRound('production');
  expect(pd.rounds).toHaveLength(rounds0 + 1);
  expect(pd.rounds.at(-1)).toMatchObject({ total: 1, correct: 1, score: 16 });

  // A haladás a képernyőn és a kártyán
  expect(text(body.querySelector('#pd-prog'))).toBe('Haladás');
  expect(text(body.querySelector('[aria-labelledby="pd-prog"] .pf-text'))).toBe('6 fordítás, 83% helyes (Tökéletes, Majdnem és elfogadva). Leghosszabb sorozat: 1. 2 válaszodat jelölted helyesnek.');
  expect([...body.querySelectorAll('[aria-labelledby="pd-prog"] .perf-row')].map(perfRow)).toEqual([['Tökéletes', '16 pont', '2'], ['Majdnem', '12 pont', '1'], ['Közel jó', '8 pont', '1'], ['Nézzük meg együtt', '0 pont', '2']]);
  api.showScreen('modules');
  expect(text(entry().querySelector('.module-meta'))).toBe('6 fordítás · 83% helyes');

  // Angol módban nincs kártya, a képernyő japán módra küld
  api.setMode('english');
  expect(doc.querySelector('.production-entry-btn')).toBeNull();
  api.renderProductionScreen();
  expect(text(body)).toBe('A Szabad fordítás a japán módhoz tartozik. Válts japán módra a fejlécben.');
  expect(api.startProductionRound()).toBe(false);

  // Ha egy mondat kétszer jön (kevés mondatnál), a gyakorolandók sora a hibás válasz ítéletét mutatja, nem az elsőét
  api.setMode('japanese');
  api.runProductionCards([s1, s1], { romaji: true });
  type('watashi wa sushi o tabemasu');
  api.productionSubmit();
  api.productionNext();
  type('わたしわすしをたべます');
  api.productionSubmit();
  api.productionNext();
  const end2 = doc.getElementById('pdq-body');
  expect(text(end2.querySelector('.re-errors .detail-title'))).toBe('Gyakorold még · 1');
  expect([...end2.querySelectorAll('.re-errors .re-err')].map(r => text(r.querySelector('.re-err-kind')))).toEqual(['JLPT N5 · Nézzük meg együtt']);
  api.productionRetryWrong();
  expect(api.productionQuizState().cards).toEqual([s1]);
});
