// V13.162: a Kana mód a NihonCore kana trénerével összevetve. Új kérdésfajta a párosítás (öt jel, öt olvasat egy
// táblán): kapcsoló a Gyakorlás fülön, a számláló a táblát annyi kérdésnek veszi, ahány jel van rajta, a hibás pár
// a jelnél számít, a Nem tudom megmutatja a maradékot; a kör vége, a hibásak újra táblán, a statisztika sora.
// Rossz válasznál a visszajelzés azt is megmondja, mi az, amit választottál vagy beírtál. A napi napló érintetlen.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Kana párosítás és a rossz válasz magyarázata', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const studyBefore = JSON.stringify(ja.globalStats.studyDays || {});
  const dailyBefore = JSON.stringify(ja.globalStats.daily || {});
  const Q = () => api.kanaQuizState();
  const fb = () => text(doc.getElementById('kq-feedback'));
  const btn = (side, ch) => doc.querySelector(`#kq-body .kq-mbtn[data-side="${side}"][data-ch="${ch}"]`);
  const pick = (side, ch) => api.kanaMatchPick(side, (side === 'k' ? Q().cur.left : Q().cur.right).findIndex(k => k.char === ch));

  // Gyakorlás fül: a Párosítás kapcsoló és a leírása; csak párosítással
  api.setMode('kana');
  api.showScreen('dashboard');
  const toggles = () => [...doc.querySelectorAll('#kana-practice .kana-dir')].map(t => text(t));
  expect(toggles()).toContain('Párosítás かな ↔ romaji');
  expect(text(doc.querySelector('#kana-practice'))).not.toContain('Öt jel és öt olvasat');
  api.toggleKanaDir('match');
  api.toggleKanaDir('read');
  expect(ja.practiceOptions.kana.dirs).toEqual(['match']);
  expect(text(doc.querySelector('#kana-practice'))).toContain('Öt jel és öt olvasat egy táblán');
  // húsz hiragana alapjel, a を nélkül (azonos hangzású az お-val), hogy a hibásak táblája biztosan egy legyen
  api.setKanaOpts({ count: 10, order: 'random', input: 'choice', sel: [...'あいうえおかきくけこさしすせそたちつてと'] });
  api.showScreen('dashboard');
  expect(text(doc.querySelector('#kana-practice .kana-start'))).toBe('Kör indítása · 10 kérdés');

  // A kör: két tábla, öt-öt jel; a számláló kérdésben számol
  expect(api.startKanaRound()).toBe(true);
  expect(Q().items).toHaveLength(2);
  expect(Q().items.every(q => q.dir === 'match' && q.board.length === 5)).toBe(true);
  expect(text(doc.getElementById('kq-count'))).toBe('1–5 / 10');
  expect(text(doc.querySelector('.kq-card .kq-kind'))).toBe('Hiragana · párosítás');
  expect(text(doc.querySelector('.kq-card .kq-task'))).toBe('Párosítsd a jeleket az olvasatukkal.');
  expect(doc.querySelectorAll('#kq-body .kq-mbtn[data-side="k"]')).toHaveLength(5);
  expect(doc.querySelectorAll('#kq-body .kq-mbtn[data-side="r"]')).toHaveLength(5);
  const board1 = Q().items[0].board;
  expect(doc.querySelector('#kq-body .kq-mbtn[data-side="k"]').getAttribute('lang')).toBe('ja');
  expect(new Set([...doc.querySelectorAll('#kq-body .kq-mbtn[data-side="r"]')].map(b => b.textContent))).toEqual(new Set(board1.map(ch => api.kanaOf(ch).romaji)));

  // Kijelölés: ugyanazon az oldalon átvált, újra koppintva megszűnik; a számgombok itt nem választanak
  const [a, b, c2] = board1;
  pick('k', a);
  expect(btn('k', a).getAttribute('aria-pressed')).toBe('true');
  pick('k', b);
  expect(btn('k', a).getAttribute('aria-pressed')).toBe('false');
  expect(btn('k', b).classList.contains('is-picked')).toBe(true);
  pick('k', b);
  expect(doc.querySelectorAll('#kq-body .kq-mbtn.is-picked')).toHaveLength(0);
  api.kanaPick(0);
  expect(Q().cur.done).toBe(false);

  // Hibás pár: a jel (a) a b olvasatával; a jelnél számít, a pár egy pillanatra piros
  pick('k', a);
  pick('r', b);
  expect(fb()).toBe(`${a} nem ${api.kanaOf(b).romaji}`);
  expect(btn('k', a).classList.contains('is-miss')).toBe(true);
  expect(btn('r', b).classList.contains('is-miss')).toBe(true);
  expect(btn('k', a).disabled).toBe(false);
  // Helyes párok, az olvasattal kezdve is; a kész pár letiltva
  pick('r', c2);
  pick('k', c2);
  expect(fb()).toBe(`${c2} · ${api.kanaOf(c2).romaji}`);
  expect(btn('k', c2).classList.contains('is-paired')).toBe(true);
  expect(btn('r', c2).disabled).toBe(true);
  board1.filter(ch => ch !== c2).forEach(ch => { pick('k', ch); pick('r', ch); });
  expect(Q().cur.done).toBe(true);
  expect(fb()).toBe(`Elhibázott pár: ${a} ${api.kanaOf(a).romaji}`);
  // a tábla végén az elsőre el nem talált pár mindkét gombja jelölve, a többi nem
  expect([...doc.querySelectorAll('#kq-body .kq-mbtn.is-missed')].map(x => `${x.dataset.side}${x.dataset.ch}`).sort()).toEqual([`k${a}`, `r${a}`]);
  expect(doc.getElementById('kq-next').hidden).toBe(false);
  expect(api.levelOf(a)).toBe('bad');
  expect(board1.filter(ch => ch !== a).every(ch => api.itemStats(ch)?.s === 1)).toBe(true);
  expect(ja.globalStats.kana.totals['h-match']).toMatchObject({ c: 4, w: 1 });

  // Második tábla: egy helyes pár, aztán Nem tudom; a maradék négy megmutatva, hibásnak számít
  api.kanaNext();
  expect(text(doc.getElementById('kq-count'))).toBe('6–10 / 10');
  const board2 = Q().items[1].board;
  pick('k', board2[0]);
  pick('r', board2[0]);
  api.kanaDontKnow();
  expect(doc.querySelectorAll('#kq-body .kq-mbtn.is-revealed')).toHaveLength(8);
  expect(doc.querySelectorAll('#kq-body .kq-mbtn.is-paired')).toHaveLength(2);
  expect(doc.querySelectorAll('#kq-body .kq-mbtn.is-missed')).toHaveLength(8);
  expect(fb()).toContain('Elhibázott párok:');
  expect(ja.globalStats.kana.totals['h-match']).toMatchObject({ c: 5, w: 5 });

  // Vége: 10 kérdés, 5 helyes; a Nem ült listában a párosítás és amit a hibás pár olvasata volt
  api.kanaNext();
  const end = doc.querySelector('#kq-body .kana-end');
  expect(text(end.querySelector('.re-subtitle'))).toBe('Hiragana · párosítás · 10 kérdés');
  expect(text(end.querySelector('.re-score'))).toContain('50%');
  const errs = [...end.querySelectorAll('.re-errors .re-err')];
  expect(errs).toHaveLength(5);
  expect(text(errs[0].querySelector('.re-err-word [lang="ja"]'))).toBe(a);
  expect(text(errs[0].querySelector('.re-err-kind'))).toBe('párosítás');
  expect(text(errs[0].querySelector('.re-err-meaning'))).toBe(`${api.kanaOf(a).romaji} · te: ${api.kanaOf(b).romaji}`);
  expect(text(errs[1].querySelector('.re-err-meaning'))).toBe(api.kanaOf(errs[1].querySelector('.re-err-word [lang="ja"]').textContent).romaji); // Nem tudom: nincs „te”
  expect(ja.globalStats.kana.rounds.at(-1)).toMatchObject({ total: 10, correct: 5, dirs: ['match'] });

  // Hibásak újra: az öt hibás egy táblán
  api.kanaRetryWrong();
  expect(Q().items).toHaveLength(1);
  expect(Q().items[0].board.slice().sort()).toEqual([a, ...board2.slice(1)].sort());
  expect(text(doc.getElementById('kq-count'))).toBe('1–5 / 5');
  api.quitKanaQuiz();

  // Statisztika: a párosítás saját sora
  api.showScreen('stats');
  expect(text(doc.getElementById('kana-stats'))).toContain('Hiragana · párosítás');

  // A rossz válasz magyarázata: olvasás választósan (A tsu a つ olvasata.)
  api.setKanaOpts({ dirs: ['read'], count: 5, input: 'choice' });
  api.startKanaRound();
  let cur = Q().cur;
  let wrong = cur.options.find(o => o !== cur.k);
  api.kanaPick(cur.options.indexOf(wrong));
  const art = w => (/^[aeiou]/.test(w) ? 'az' : 'a');
  const Art = w => (art(w) === 'az' ? 'Az' : 'A');
  expect(fb()).toContain(`Helyesen: ${cur.k.char}`);
  expect(text(doc.querySelector('#kq-feedback .kq-why'))).toBe(`${Art(wrong.romaji)} ${wrong.romaji} ${art(wrong.romaji)} ${wrong.char} olvasata.`);
  // a Nem tudomnál nincs magyarázat
  api.kanaNext();
  api.kanaDontKnow();
  expect(doc.querySelector('#kq-feedback .kq-why')).toBeNull();
  api.quitKanaQuiz();

  // Felismerés (romaji → jel): A ツ olvasata tsu.
  api.setKanaOpts({ dirs: ['rec'] });
  api.startKanaRound();
  cur = Q().cur;
  wrong = cur.options.find(o => o !== cur.k);
  api.kanaPick(cur.options.indexOf(wrong));
  expect(text(doc.querySelector('#kq-feedback .kq-why'))).toBe(`${Art(wrong.romaji)} ${wrong.char} olvasata ${wrong.romaji}.`);
  api.quitKanaQuiz();

  // Gépelve: egy másik jel olvasata, vagy egyiké sem
  api.setKanaOpts({ dirs: ['read'], input: 'type' });
  api.startKanaRound();
  cur = Q().cur;
  const other = cur.k.char === 'つ' ? api.kanaOf('か') : api.kanaOf('つ');
  doc.getElementById('kq-input').value = ` ${other.romaji.toUpperCase()}`;
  api.kanaSubmitTyped({ preventDefault() {} });
  expect(text(doc.querySelector('#kq-feedback .kq-why'))).toBe(`${Art(other.romaji)} ${other.romaji} ${art(other.romaji)} ${other.char} olvasata.`);
  api.kanaNext();
  doc.getElementById('kq-input').value = 'xyz';
  api.kanaSubmitTyped({ preventDefault() {} });
  expect(text(doc.querySelector('#kq-feedback .kq-why'))).toBe('A xyz egyik hiragana jel olvasata sem.');
  api.quitKanaQuiz();

  // A napi napló és a tanult napok érintetlenek (a Kana mód döntése)
  expect(JSON.stringify(ja.globalStats.studyDays || {})).toBe(studyBefore);
  expect(JSON.stringify(ja.globalStats.daily || {})).toBe(dailyBefore);
});
