// V13.152: Számlálók gyakorló a NihonCore Számláló moduljából. A Gyakorlás fülön japán módban a „Számlálók” sor a
// Ragozás után; a képernyőn a számlálók kategóriánként (alapból kilenc; az utolsó nem kapcsolható ki), a
// válaszadás, az Olvasatok (1–10, a rendhagyók kiemelve) és a haladás. A kör: választósan (négy olvasat), két
// lépésben (számláló, aztán olvasat) vagy gépelve (romaji vagy kana, élő előnézet, súgó). Hibánál a hiba
// felismerése, a hangváltozás szabálya és a számláló leírása; az elfogadott további számláló (ペン: つ) is jó.
// A válaszok a japán napi naplóba kerülnek, a haladás olvasatonként (hon|3); a kör végén számlálónként.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { ITEMS } from '../js/counter/data.js';
import { naive, reading } from '../js/counter/engine.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Számlálók: belépő sor, képernyő, választós, két lépés és gépelés, felismerés, napló, begyakorolt', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('modules');

  // A belépő kártya a Gyakorlás Modulok nézetében, a Ragozás után
  const entry = doc.querySelector('#modules-body .counter-entry-btn');
  expect(entry.getAttribute('onclick')).toBe('openCounterScreen()');
  expect(entry.previousElementSibling.classList.contains('conj-entry-btn')).toBe(true);
  expect(text(entry)).toContain('Számlálók');
  expect(text(entry)).toContain('本, 枚, 冊, 人 és a többi: az olvasatok 1-től 10-ig.');
  expect(text(entry.querySelector('.module-meta'))).toBe('JLPT N5–N3 · 12 számlálószó');

  // A képernyő: a számlálók öt kategóriában, alapból kilenc bekapcsolva
  api.openCounterScreen();
  expect(doc.body.dataset.screen).toBe('counter');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  expect([...doc.querySelectorAll('#cn-body .cj-sublabel')].map(text)).toEqual(['Élőlények', 'Tárgyak', 'Általános', 'Italok és adagok', 'Helyek és események']);
  const on = () => [...doc.querySelectorAll('#cn-body .cn-chip.is-on')].map(b => text(b.querySelector('b')));
  expect(on()).toEqual(['人 nin', '匹 hiki', '枚 mai', '本 hon', '冊 satsu', '足 soku', '台 dai', 'つ tsu', '個 ko']);
  expect(text(doc.getElementById('cn-sub'))).toMatch(/^9 számláló ?\d+ tárgy$/);
  expect(text(doc.querySelector('#cn-body .cn-chip .cj-group-lesson'))).toMatch(/^\d+ tárgy$/);
  // Olvasatok: a kiválasztott számlálók nyitható sorai, a rendhagyók kiemelve
  const hon = [...doc.querySelectorAll('#cn-body .cn-ref')].find(d => text(d.querySelector('summary b')) === '本');
  expect(hon.querySelectorAll('.cn-grid li')).toHaveLength(10);
  expect([...hon.querySelectorAll('.cn-grid li.is-irr span')].map(text)).toEqual(['いっぽん', 'さんぼん', 'ろっぽん', 'はっぽん', 'じゅっぽん']);
  expect(text(hon.querySelector('.cn-ref-items'))).toContain('鉛筆 ceruza');
  // kapcsolás; az utolsó nem kapcsolható ki
  api.toggleCounter('hai');
  expect(ja.practiceOptions.counter.counters).toContain('hai');
  ['nin', 'hiki', 'mai', 'satsu', 'soku', 'dai', 'tsu', 'ko', 'hai'].forEach(api.toggleCounter);
  expect(ja.practiceOptions.counter.counters).toEqual(['hon']);
  api.toggleCounter('hon');
  expect(ja.practiceOptions.counter.counters).toEqual(['hon']);
  expect(doc.querySelectorAll('#cn-body .cn-ref')).toHaveLength(1);
  expect(text(doc.querySelector('#cn-body .kana-start'))).toBe('Kör indítása · 10 kérdés');

  // Választós kör a 本-val: az első rossz, a többi jó
  const st = () => api.counterQuizState();
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  expect(api.startCounterRound()).toBe(true);
  expect(doc.body.dataset.screen).toBe('counterquiz');
  expect(text(doc.getElementById('cnq-count'))).toBe('1 / 10');
  expect(st().items.every(q => q.cid === 'hon')).toBe(true);
  expect(new Set(st().items.map(q => q.n)).size).toBe(10);
  const card = () => doc.querySelector('#cnq-body .cn-card');
  const q0 = st().cur.q;
  expect(text(card().querySelector('.kq-kind'))).toBe(`Számláló · ${q0.item.level}`);
  expect(text(card().querySelector('.cn-num'))).toBe(String(q0.n));
  expect(text(card().querySelector('.cq-meaning'))).toBe(`${q0.n} ${q0.item.hu}`);
  const opts = st().cur.options;
  expect(opts).toHaveLength(4);
  const right0 = reading('hon', q0.n);
  const wrongI = opts.findIndex(o => o !== right0);
  api.counterPick(wrongI);
  expect(st().answers[0].ok).toBe(false);
  const fb = text(doc.getElementById('cnq-feedback'));
  expect(fb).toContain(`Helyesen: ${right0} ${q0.n}本`);
  expect(fb).toContain('本 (hon): Toll, ceruza, üveg, fa');
  expect(doc.querySelector('#cnq-feedback .cj-diag')).not.toBeNull();
  expect(doc.querySelector('#cnq-body .cq-opt.is-correct').textContent).toBe(right0);
  expect(doc.getElementById('cnq-next').hidden).toBe(false);
  api.counterNext();
  for (let i = 1; i < 10; i++) {
    const q = st().cur.q;
    api.counterPick(st().cur.options.indexOf(reading('hon', q.n)));
    expect(st().answers[i].ok).toBe(true);
    api.counterNext();
  }
  const end = doc.querySelector('#cnq-body .gq-end');
  expect(text(end.querySelector('.re-score'))).toContain('90%');
  expect(text(end.querySelector('.re-errors'))).toContain(`${q0.item.jp} ${q0.n} → ${right0}`);
  const daily = ja.globalStats.daily[today];
  expect(daily.a - (daily0.a || 0)).toBe(10);
  expect(daily.c - (daily0.c || 0)).toBe(9);
  expect(ja.globalStats.studyDays[today]).toBe(true);
  expect(ja.globalStats.counters.items[`hon|${q0.n}`]).toMatchObject({ s: 0, c: 0, w: 1 });
  expect(ja.globalStats.counters.totals.hon).toEqual({ c: 9, w: 1 });
  expect(ja.globalStats.counters.rounds).toHaveLength(1);
  // Hibásak újra; vissza: a haladás a képernyőn
  api.counterRetryWrong();
  expect(text(doc.getElementById('cnq-count'))).toBe('1 / 1');
  api.quitCounterQuiz();
  expect(doc.body.dataset.screen).toBe('counter');
  expect(text(doc.getElementById('cn-body'))).toContain('Haladás számlálónként');
  expect(text(doc.getElementById('cn-body'))).toContain('本 hon10 válasz 90%');

  // Két lépés: a számlálók gombjai (legalább négy), a rossz számláló felismerése
  api.setCounterInput('two');
  expect(ja.practiceOptions.counter.input).toBe('two');
  api.startCounterRound();
  const pills = () => [...doc.querySelectorAll('#cnq-body .cn-pill')];
  expect(pills().length).toBeGreaterThanOrEqual(4);
  expect(doc.getElementById('cnq-check').disabled).toBe(true);
  api.counterSubmitTyped({ preventDefault() {} }); // számláló nélkül nincs ellenőrzés
  expect(st().answers).toHaveLength(0);
  const q1 = st().cur.q;
  const maiI = st().cur.pills.indexOf('mai');
  api.counterChoose(maiI);
  expect(pills()[maiI].classList.contains('is-picked')).toBe(true);
  expect(doc.getElementById('cnq-check').disabled).toBe(false);
  doc.getElementById('cnq-input').value = `${['', 'ichi', 'ni', 'san', 'yon', 'go', 'roku', 'nana', 'hachi', 'kyuu', 'juu'][q1.n]}mai`;
  api.counterSubmitTyped({ preventDefault() {} });
  expect(st().answers[0].ok).toBe(false);
  expect(doc.querySelector('#cnq-feedback .cj-diag').textContent).toContain('Rossz számláló.');
  expect(doc.querySelector('#cnq-feedback .cj-diag').textContent).toContain('számlálója 本, nem 枚');
  expect(pills()[maiI].classList.contains('is-wrong')).toBe(true);
  expect(pills()[st().cur.pills.indexOf('hon')].classList.contains('is-correct')).toBe(true);
  api.counterNext();
  // jó számláló, romaji olvasat
  const q2 = st().cur.q;
  api.counterChoose(st().cur.pills.indexOf('hon'));
  doc.getElementById('cnq-input').value = reading('hon', q2.n);
  api.counterSubmitTyped({ preventDefault() {} });
  expect(st().answers[1].ok).toBe(true);
  api.quitCounterQuiz();

  // Gépelés: élő előnézet, a hangváltozás felismerése, a súgó, az elfogadott további számláló
  api.setCounterInput('type');
  ['tsu', 'hon'].forEach(api.toggleCounter); // csak a つ
  expect(ja.practiceOptions.counter.counters).toEqual(['tsu']);
  api.toggleCounter('hon'); // 本 és つ
  api.startCounterRound();
  const input = () => doc.getElementById('cnq-input');
  input().value = 'ippon';
  api.counterPreview();
  expect(doc.getElementById('cnq-preview').textContent).toBe('いっぽん');
  api.quitCounterQuiz();
  // a naiv alak (いちほん): a hangváltozás felismerése, a beírt és a helyes alak jelölve
  const pencil = ITEMS.find(i => i.id === 'enpitsu');
  api.runCounterItems([{ cid: 'hon', n: 1, id: 'hon|1', item: pencil }], 'type', ['hon']);
  input().value = 'ichihon';
  api.counterSubmitTyped({ preventDefault() {} });
  expect(st().answers[0].ok).toBe(false);
  expect(text(doc.querySelector('#cnq-feedback .cj-diag'))).toBe('Hangváltozás. 1本: a szám vége kis っ lesz, és a h-ból p (いっぽん, nem いちほん).');
  expect(text(doc.querySelector('#cnq-feedback .cj-yours'))).toBe('Te いちほん');
  expect([...doc.querySelectorAll('#cnq-feedback mark.cj-add')].map(m => m.textContent).join('')).toBe('っぽ');
  expect(text(doc.querySelector('#cnq-feedback .cj-vnote'))).toMatch(/^本 \(hon\): /);
  api.quitCounterQuiz();

  // Súgó és a ペン つ-val: célzott kör
  api.runCounterItems([{ cid: 'hon', n: 3, id: 'hon|3', item: ITEMS.find(i => i.id === 'pen') }, { cid: 'hon', n: 2, id: 'hon|2', item: pencil }], 'type', ['hon']);
  const streak3 = ja.globalStats.counters.items['hon|3']?.s || 0;
  api.counterHint();
  expect(text(doc.getElementById('cnq-hints'))).toBe('Számláló 本 hosszú, vékony tárgyak');
  input().value = 'mittsu';
  api.counterSubmitTyped({ preventDefault() {} });
  expect(st().answers[0]).toMatchObject({ ok: true, hinted: true });
  const fb2 = text(doc.getElementById('cnq-feedback'));
  expect(fb2).toContain('Helyes · súgóval みっつ 三つ');
  expect(text(doc.querySelector('#cnq-feedback .cj-alt'))).toBe('A つ is jó. A toll számlálója főleg 本: さんぼん');
  expect(ja.globalStats.counters.items['hon|3'].s).toBe(streak3); // súgóval nem nő a sorozat
  api.counterNext();
  input().value = 'にほん';
  api.counterSubmitTyped({ preventDefault() {} });
  expect(st().answers[1].ok).toBe(true);
  api.counterNext();
  expect(doc.querySelector('#cnq-body .gq-end')).not.toBeNull();
  api.counterQuizDone();

  // Begyakorolt: 3 egymás utáni helyes
  ja.globalStats.counters.items['mai|5'] = { s: 2, c: 2, w: 0 };
  expect(api.recordCounterAnswer('mai', 5, true).justMastered).toBe(true);
  expect(api.counterLevel('mai|5')).toBe('mastered');
  api.showScreen('modules');
  expect(text(doc.querySelector('#modules-body .counter-entry-btn'))).toContain('olvasat begyakorolva · 12 számlálószó');

  // Angol módban nincs belépő; a képernyő helyett a Kezdőlap nyílik (V13.174), a képernyő maga figyelmeztet
  api.setMode('english');
  expect(doc.querySelector('#modules-body .counter-entry-btn')).toBeNull();
  api.openCounterScreen();
  expect(doc.body.dataset.screen).toBe('home');
  api.renderCounterScreen();
  expect(text(doc.getElementById('cn-body'))).toContain('A számlálók gyakorló a japán módhoz tartozik.');
});
