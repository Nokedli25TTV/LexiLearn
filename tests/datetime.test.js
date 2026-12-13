// V13.153: Dátum és idő gyakorló a NihonCore Dátum & Idő moduljából. A Gyakorlás fülön japán módban a „Dátum és
// idő” sor a Számlálók után; a képernyőn a tíz kategória (alapból négy; az utolsó nem kapcsolható ki), a
// válaszadás, az Olvasatok (kategóriánként, a rendhagyók kiemelve) és a haladás. A kör: választósan (négy olvasat),
// Építéssel (számrész és egység; a nem építhető kifejezés választós) vagy gépelve (romaji vagy kana, élő előnézet,
// kétlépcsős súgó; az adat romajija is jó). Hibánál a hiba felismerése és a szabály; a második helyes olvasat is
// jó. A válaszok a japán napi naplóba kerülnek, a haladás kifejezésenként; a kör végén kategóriánként.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { dtItem } from '../js/datetime/engine.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const q = id => ({ id, item: dtItem(id) });

it('Dátum és idő: belépő sor, képernyő, választós, Építés és gépelés, felismerés, napló, begyakorolt', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const today = api.todayKey();
  api.setMode('japanese');
  api.showScreen('modules');

  // A belépő kártya a Gyakorlás Modulok nézetében, a Számlálók után
  const entry = doc.querySelector('#modules-body .datetime-entry-btn');
  expect(entry.getAttribute('onclick')).toBe('openDatetimeScreen()');
  expect(entry.previousElementSibling.classList.contains('counter-entry-btn')).toBe(true);
  expect(text(entry)).toContain('Dátum és idő');
  expect(text(entry)).toContain('Hónapok, napok, időpontok és évek, sok rendhagyó olvasattal.');
  expect(text(entry.querySelector('.module-meta'))).toBe('JLPT N5 · 289 kifejezés');

  // A képernyő: tíz kategória, alapból négy bekapcsolva
  api.openDatetimeScreen();
  expect(doc.body.dataset.screen).toBe('datetime');
  expect(doc.querySelector('.bottom-nav [data-screen="modules"]').classList.contains('active')).toBe(true); // V13.174: a Modulok alatt
  expect(doc.querySelectorAll('#dt-body .dt-chip')).toHaveLength(10);
  const on = () => [...doc.querySelectorAll('#dt-body .dt-chip.is-on')].map(b => text(b.querySelector('b')));
  expect(on()).toEqual(['Hónapok', 'Napok', 'Hét napjai', 'Időpontok']);
  expect(text(doc.getElementById('dt-sub'))).toMatch(/^4 kategória ?74 kifejezés$/);
  expect(text(doc.querySelector('#dt-body .dt-chip .cj-group-lesson'))).toBe('12 elem');
  // Olvasatok: a kiválasztott kategóriák nyitható sorai, a rendhagyók kiemelve
  const refs = () => [...doc.querySelectorAll('#dt-body .dt-ref')];
  expect(refs()).toHaveLength(4);
  const months = refs()[0];
  expect(months.querySelectorAll('.dt-list li')).toHaveLength(12);
  expect([...months.querySelectorAll('.dt-list li.is-irr > span > span')].map(text)).toEqual(['しがつ', 'しちがつ', 'くがつ']);
  // kapcsolás; az utolsó nem kapcsolható ki
  api.toggleDtCategory('minutes');
  expect(ja.practiceOptions.datetime.cats).toContain('minutes');
  ['days', 'weekdays', 'times', 'minutes'].forEach(api.toggleDtCategory);
  expect(ja.practiceOptions.datetime.cats).toEqual(['months']);
  api.toggleDtCategory('months');
  expect(ja.practiceOptions.datetime.cats).toEqual(['months']);
  expect(refs()).toHaveLength(1);
  expect(text(doc.querySelector('#dt-body .kana-start'))).toBe('Kör indítása · 10 kérdés');

  // Választós kör a hónapokkal: az első rossz, a többi jó
  const st = () => api.datetimeQuizState();
  const daily0 = { ...(ja.globalStats.daily?.[today] || { a: 0, c: 0 }) };
  expect(api.startDatetimeRound()).toBe(true);
  expect(doc.body.dataset.screen).toBe('datetimequiz');
  expect(text(doc.getElementById('dtq-count'))).toBe('1 / 10');
  expect(st().items.every(x => x.item.cat === 'months')).toBe(true);
  expect(new Set(st().items.map(x => x.id)).size).toBe(10);
  const card = () => doc.querySelector('#dtq-body .dt-card');
  const q0 = st().cur.q;
  expect(text(card().querySelector('.kq-kind'))).toBe('Dátum és idő · Hónapok');
  expect(text(card().querySelector('.dt-word'))).toBe(q0.item.kanji);
  expect(text(card().querySelector('.cq-meaning'))).toBe(q0.item.hu);
  const opts = st().cur.options;
  expect(opts).toHaveLength(4);
  const wrongI = opts.findIndex(o => o !== q0.item.kana);
  api.datetimePick(wrongI);
  expect(st().answers[0].ok).toBe(false);
  const fb = text(doc.getElementById('dtq-feedback'));
  expect(fb).toContain(`Helyesen: ${q0.item.kana} ${q0.item.kanji}`);
  expect(doc.querySelector('#dtq-feedback .cj-diag')).not.toBeNull(); // a hónapoknál mindig felismerhető
  expect(doc.querySelector('#dtq-body .cq-opt.is-correct').textContent).toBe(q0.item.kana);
  expect(doc.querySelector('#dtq-body .cq-opt.is-wrong').textContent).toBe(opts[wrongI]);
  expect(doc.getElementById('dtq-next').hidden).toBe(false);
  api.datetimeNext();
  for (let i = 1; i < 10; i++) {
    api.datetimePick(st().cur.options.indexOf(st().cur.q.item.kana));
    expect(st().answers[i].ok).toBe(true);
    api.datetimeNext();
  }
  const end = doc.querySelector('#dtq-body .gq-end');
  expect(text(end.querySelector('.re-score'))).toContain('90%');
  expect(text(end.querySelector('.re-errors'))).toContain(`${q0.item.kanji} → ${q0.item.kana}`);
  const daily = ja.globalStats.daily[today];
  expect(daily.a - (daily0.a || 0)).toBe(10);
  expect(daily.c - (daily0.c || 0)).toBe(9);
  expect(ja.globalStats.studyDays[today]).toBe(true);
  expect(ja.globalStats.datetime.items[q0.id]).toMatchObject({ s: 0, c: 0, w: 1 });
  expect(ja.globalStats.datetime.totals.months).toEqual({ c: 9, w: 1 });
  expect(ja.globalStats.datetime.rounds).toHaveLength(1);
  // Hibásak újra; billentyűzet: 1–4 a válasz, Escape a kilépés; a haladás a képernyőn
  api.datetimeRetryWrong();
  expect(text(doc.getElementById('dtq-count'))).toBe('1 / 1');
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: '1' }));
  expect(st().answers).toHaveLength(1);
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }));
  expect(doc.body.dataset.screen).toBe('datetime');
  // V13.171: a félbehagyott kör folytatható, ezért még nincs a körök között (az új kör indulásakor kerül oda)
  expect(ja.globalStats.datetime.rounds).toHaveLength(1);
  expect(text(doc.querySelector('#dt-body .rr-resume'))).toContain('a kör vége, az összegzés vár');
  expect(text(doc.getElementById('dt-body'))).toContain('Haladás kategóriánként');
  expect(text(doc.getElementById('dt-body'))).toMatch(/Hónapok ?11 válasz/);

  // Építés: a számrész és az egység; a rossz összerakás felismerése; a nem építhető választós
  api.setDatetimeInput('build');
  expect(ja.practiceOptions.datetime.input).toBe('build');
  expect(text(doc.getElementById('dt-body'))).toContain('Előbb a számrészt, aztán az egységet választod');
  api.runDatetimeItems([q('m4'), q('d1'), q('min3')], 'build');
  expect(ja.globalStats.datetime.rounds).toHaveLength(2);
  expect(ja.globalStats.datetime.rounds.at(-1)).toMatchObject({ total: 1, partial: true });
  expect(st().cur.mode).toBe('build');
  const parts = () => [...doc.querySelectorAll('#dtq-body .dt-part')];
  const units = () => [...doc.querySelectorAll('#dtq-body .dt-unit')];
  expect(parts().map(text)).toContain('し');
  expect(parts().map(text)).toContain('よん');
  expect(units()).toHaveLength(4);
  expect(doc.getElementById('dtq-build-check').disabled).toBe(true);
  api.datetimeBuildCheck(); // két rész nélkül nincs ellenőrzés
  expect(st().answers).toHaveLength(0);
  const yonI = st().cur.build.parts.indexOf('よん');
  api.datetimeBuildPart(yonI);
  expect(parts()[yonI].classList.contains('is-picked')).toBe(true);
  expect(doc.getElementById('dtq-build-check').disabled).toBe(true);
  api.datetimeBuildUnit(st().cur.build.units.indexOf('がつ'));
  expect(text(doc.getElementById('dtq-build-preview'))).toBe('よん+がつ');
  expect(doc.getElementById('dtq-build-check').disabled).toBe(false);
  api.datetimeBuildCheck();
  expect(st().answers[0]).toMatchObject({ ok: false, given: 'よんがつ' });
  expect(text(doc.querySelector('#dtq-feedback .cj-diag'))).toBe('Rendhagyó olvasat. 4月: a 4月, a 7月 és a 9月 rendhagyó (し, しち, く): しがつ (nem よんがつ).');
  expect(doc.querySelector('#dtq-feedback .gq-fb-watch')).toBeNull(); // a szabály nem ismétlődik
  expect(parts()[yonI].classList.contains('is-wrong')).toBe(true);
  expect(parts()[st().cur.build.parts.indexOf('し')].classList.contains('is-correct')).toBe(true);
  api.datetimeNext();
  // 1日 (ついたち) nem építhető: választós
  expect(st().cur.mode).toBe('choice');
  expect(doc.querySelector('#dtq-body .dt-build')).toBeNull();
  api.datetimePick(st().cur.options.indexOf('ついたち'));
  expect(st().answers[1].ok).toBe(true);
  api.datetimeNext();
  // 3分: a ふ / ぷ választás
  expect(st().cur.build.units).toEqual(expect.arrayContaining(['ふん', 'ぷん']));
  api.datetimeBuildPart(st().cur.build.parts.indexOf('さん'));
  api.datetimeBuildUnit(st().cur.build.units.indexOf('ぷん'));
  api.datetimeBuildCheck();
  expect(st().answers[2].ok).toBe(true);
  expect(text(doc.getElementById('dtq-feedback'))).toContain('Helyes さんぷん 3分');
  api.datetimeNext();
  expect(doc.querySelector('#dtq-body .gq-end')).not.toBeNull();
  api.datetimeQuizDone();

  // Gépelés: élő előnézet, romaji és kana, az adat romajija, a hibás alak felismerése
  api.setDatetimeInput('type');
  api.startDatetimeRound();
  const input = () => doc.getElementById('dtq-input');
  input().value = 'shigatsu';
  api.datetimePreview();
  expect(doc.getElementById('dtq-preview').textContent).toBe('しがつ');
  api.quitDatetimeQuiz();
  api.runDatetimeItems([q('m4'), q('wd_fri')], 'type');
  input().value = 'yongatsu';
  api.datetimeSubmitTyped({ preventDefault() {} });
  expect(st().answers[0].ok).toBe(false);
  expect(text(doc.querySelector('#dtq-feedback .cj-diag'))).toMatch(/^Rendhagyó olvasat\. /);
  expect(text(doc.querySelector('#dtq-feedback .cj-yours'))).toBe('Te よんがつ');
  expect(doc.getElementById('dtq-input').classList.contains('is-wrong')).toBe(true);
  api.datetimeNext();
  input().value = 'kinyoubi'; // a kanája きにょうび lenne: az adat romajija is jó
  api.datetimeSubmitTyped({ preventDefault() {} });
  expect(st().answers[1].ok).toBe(true);
  expect(text(doc.getElementById('dtq-feedback'))).toContain('Helyes きんようび 金曜日');
  api.datetimeNext();
  api.datetimeQuizDone();

  // Súgó (két lépés) és a második helyes olvasat
  api.runDatetimeItems([q('m4'), q('durh7')], 'type');
  const streak = ja.globalStats.datetime.items.m4?.s || 0;
  api.datetimeHint();
  expect(text(doc.getElementById('dtq-hints'))).toBe('Olvasat rendhagyó');
  api.datetimeHint();
  expect(text(doc.getElementById('dtq-hints'))).toBe('Olvasat rendhagyó Eleje しが…');
  expect(doc.getElementById('dtq-hint').hasAttribute('disabled')).toBe(true);
  input().value = 'しがつ';
  api.datetimeSubmitTyped({ preventDefault() {} });
  expect(st().answers[0]).toMatchObject({ ok: true, hinted: true });
  expect(text(doc.getElementById('dtq-feedback'))).toContain('Helyes · súgóval しがつ 4月');
  expect(ja.globalStats.datetime.items.m4.s).toBe(streak); // súgóval nem nő a sorozat
  api.datetimeNext();
  input().value = 'nanajikan';
  api.datetimeSubmitTyped({ preventDefault() {} });
  expect(st().answers[1]).toMatchObject({ ok: true, right: 'ななじかん' });
  expect(text(doc.querySelector('#dtq-feedback .cj-alt'))).toBe('A しちじかん is jó.');
  expect(ja.globalStats.datetime.totals.durations).toEqual({ c: 1, w: 0 });
  api.datetimeNext();
  expect(doc.querySelector('#dtq-body .gq-end')).not.toBeNull();
  api.datetimeQuizDone();

  // Begyakorolt: 3 egymás utáni helyes
  ja.globalStats.datetime.items.m5 = { s: 2, c: 2, w: 0 };
  expect(api.recordDatetimeAnswer('m5', true).justMastered).toBe(true);
  expect(api.datetimeLevel('m5')).toBe('mastered');
  api.showScreen('modules');
  expect(text(doc.querySelector('#modules-body .datetime-entry-btn'))).toContain('1 kifejezés begyakorolva · 289 kifejezés');

  // Angol módban nincs belépő; a képernyő helyett a Kezdőlap nyílik (V13.174), a képernyő maga figyelmeztet
  api.setMode('english');
  expect(doc.querySelector('#modules-body .datetime-entry-btn')).toBeNull();
  api.openDatetimeScreen();
  expect(doc.body.dataset.screen).toBe('home');
  api.renderDatetimeScreen();
  expect(text(doc.getElementById('dt-body'))).toContain('A dátum és idő gyakorló a japán módhoz tartozik.');
});
