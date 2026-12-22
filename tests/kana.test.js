// V13.139: a Kana mód. A fejléc ötödik módja; a Kezdőlap a kana-tábla a haladással, a Gyakorlás a kör
// beállításai (gyorsválasztó, kérdésfajták, válaszadás, sorrend, kérdésszám), a Statisztika a kana-statisztika.
// A kör választós és gépelős kérdésekkel, a végén összesítés és a hibásak újra. A haladás a japán mód
// statisztikájában él (globalStats.kana), de a konzisztenciát és a napi naplót nem érinti; 3 egymás utáni
// helyes válasz után egy kana megtanult. A Profil szavas beállításai Kana módban rejtve.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Kana mód: tábla, beállítások, kör, megtanult, eredmény, statisztika, a konzisztencia érintetlen', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  const studyBefore = JSON.stringify(ja.globalStats.studyDays || {});
  const dailyBefore = JSON.stringify(ja.globalStats.daily || {});
  const historyBefore = (ja.globalStats.sessionHistory || []).length;

  // Módváltás: a fejléc területválasztója, a body jelzése, a Kezdőlapon a tábla (hiragana, 107 jel)
  api.setMode('kana');
  expect(doc.body.classList.contains('mode-kana')).toBe(true);
  expect(doc.getElementById('area-pick').dataset.area).toBe('kana'); // V13.166: a fejléc területválasztója
  expect(doc.querySelector('#area-pick .nav-pick-label').textContent).toBe('Kana');
  api.showScreen('home');
  const cells = () => [...doc.querySelectorAll('#kana-home .kt-cell')];
  expect(cells()).toHaveLength(107);
  expect(text(cells()[0])).toBe('あa');
  expect(text(doc.querySelector('#kana-home .goal'))).toContain('0 / 214');
  expect(text(doc.querySelector('#kana-home .cta-learn'))).toContain('46 kana kiválasztva · 20 kérdés');
  api.setKanaTable('k');
  expect(text(cells()[0])).toBe('アa');
  expect(ja.practiceOptions.kana.table).toBe('k');
  api.setKanaTable('h');

  // Gyakorlás fül: alapból a hiragana alapjelek; a gyorsválasztó csoportonként vált
  api.showScreen('dashboard');
  const matrix = () => [...doc.querySelectorAll('#kana-practice .kq-cell')];
  expect(matrix()).toHaveLength(8);
  expect(matrix()[0].classList.contains('is-all')).toBe(true);
  expect(text(doc.querySelector('#kana-practice .kana-sel-line'))).toContain('46 kana kiválasztva');
  api.toggleKanaGroup('k', 'yoon');
  expect(text(doc.querySelector('#kana-practice .kana-sel-line'))).toContain('82 kana kiválasztva · Hiragana 46 · Katakana 36');
  api.toggleKanaGroup('k', 'yoon');
  expect(ja.practiceOptions.kana.sel).toHaveLength(46);

  // Kérdésfajták: legalább egy marad
  api.toggleKanaDir('rec');
  expect(ja.practiceOptions.kana.dirs).toEqual(['read', 'rec']);
  api.toggleKanaDir('read');
  api.toggleKanaDir('rec');
  expect(ja.practiceOptions.kana.dirs).toEqual(['rec']); // az utolsó nem kapcsolható ki
  api.toggleKanaDir('read');
  api.setKanaInput('type');
  api.setKanaOrder('random');
  api.stepKanaCount(-5);
  expect(ja.practiceOptions.kana).toMatchObject({ input: 'type', order: 'random', count: 15 });
  expect(text(doc.querySelector('#kana-practice .kana-start'))).toBe('Kör indítása · 15 kérdés');

  // Válogatás a táblából: egy kana, egy sor
  api.openKanaSelect();
  expect(doc.body.dataset.screen).toBe('kanasel');
  api.toggleKanaChar('あ');
  expect(ja.practiceOptions.kana.sel).not.toContain('あ');
  api.toggleKanaRow('かきくけこ');
  expect(ja.practiceOptions.kana.sel.filter(ch => 'かきくけこ'.includes(ch))).toEqual([]);
  api.toggleKanaRow('きゃきゅきょ');
  expect(ja.practiceOptions.kana.sel).toEqual(expect.arrayContaining(['きゃ', 'きゅ', 'きょ']));
  api.toggleKanaRow('きゃきゅきょ');
  api.toggleKanaRow('かきくけこ');
  api.toggleKanaChar('あ');
  expect(ja.practiceOptions.kana.sel).toHaveLength(46);
  api.kanaSelectBack();

  // A kör: 15 kérdés, olvasás gépelve, felismerés választósan; az első rossz, a többi jó
  expect(api.startKanaRound()).toBe(true);
  expect(doc.body.dataset.screen).toBe('kanaquiz');
  expect(text(doc.getElementById('kq-count'))).toBe('1 / 15');
  // V13.178: a sorozat a válasz állapotához kötött: előtte semmi nem utal rá, a helyes válasz után a friss érték áll ott
  const NO_HINT = /egymás után helyes|Legutóbb hibás|Új/;
  const answerCurrent = ok => {
    const c = api.kanaQuizState().cur;
    expect(doc.querySelector('#kq-body .kq-streak')).toBeNull();
    expect(text(doc.querySelector('#kq-body .kq-card'))).not.toMatch(NO_HINT);
    const screen = doc.getElementById('screen-kana-quiz').classList;
    expect([screen.contains('is-choice'), screen.contains('is-next')]).toEqual([!c.typed, false]);
    if (c.typed) {
      doc.getElementById('kq-input').value = ok ? c.k.accept[0].toUpperCase() : 'xyz';
      api.kanaSubmitTyped({ preventDefault() {} });
    } else {
      const i = c.options.findIndex(o => (ok ? o === c.k : o !== c.k));
      expect(c.options).toHaveLength(4);
      expect(new Set(c.options.map(o => (c.q.dir === 'read' ? o.romaji : o.char))).size).toBe(4);
      api.kanaPick(i);
    }
    expect(text(doc.querySelector('#kq-body .kq-streak'))).toBe(ok ? `${api.itemStats(c.k.char).s} egymás után helyes` : '');
    expect(screen.contains('is-next')).toBe(!ok);
    return c;
  };
  const first = answerCurrent(false);
  expect(doc.getElementById('kq-next').hidden).toBe(false);
  expect(text(doc.getElementById('kq-feedback'))).toContain(`Helyesen: ${first.k.char}`);
  expect(api.levelOf(first.k.char)).toBe('bad');
  api.kanaNext();
  for (let i = 1; i < 15; i++) { answerCurrent(true); api.kanaNext(); }

  // Vége: összesítés, a rossz a Nem ült listában, a kör elmentve
  const end = doc.querySelector('#kq-body .kana-end');
  expect(end).not.toBeNull();
  expect(doc.getElementById('screen-kana-quiz').className).not.toMatch(/is-choice|is-next/);
  expect(text(end.querySelector('.re-score'))).toContain('93%');
  expect(text(end.querySelector('.re-errors'))).toContain(first.k.char);
  const kana = ja.globalStats.kana;
  expect(kana.rounds).toHaveLength(1);
  expect(kana.rounds[0]).toMatchObject({ total: 15, correct: 14, input: 'type' });
  expect(Object.values(kana.totals).reduce((n, t) => n + t.c + t.w, 0)).toBe(15);

  // Hibásak újra: egy kérdéses kör ugyanarról
  api.kanaRetryWrong();
  expect(text(doc.getElementById('kq-count'))).toBe('1 / 1');
  expect(api.kanaQuizState().cur.k.char).toBe(first.k.char);
  api.quitKanaQuiz();
  expect(doc.body.dataset.screen).toBe('dashboard');

  // Megtanult: 3 egymás utáni helyes; a rossz válasz nulláz
  api.recordKanaAnswer('ヌ', 'read', true);
  api.recordKanaAnswer('ヌ', 'rec', true);
  expect(api.levelOf('ヌ')).toBe('good');
  expect(api.recordKanaAnswer('ヌ', 'read', true).justMastered).toBe(true);
  expect(api.levelOf('ヌ')).toBe('mastered');
  api.recordKanaAnswer('ヌ', 'read', false);
  expect(api.levelOf('ヌ')).toBe('bad');
  ['ヌ', 'ヌ', 'ヌ'].forEach(ch => api.recordKanaAnswer(ch, 'read', true));
  api.showScreen('home');
  api.setKanaTable('k'); // a ヌ nem volt a körben (a hiragana alapjelek közül kérdezett)
  expect(doc.querySelector('#kana-home .kt-cell[aria-label^="ヌ"]').classList.contains('lv-mastered')).toBe(true);
  expect(text(doc.querySelector('#kana-home .goal'))).toContain('1 / 214');

  // Statisztika: megtanult, pontosság, állapot, legtöbbet hibázott, legutóbbi körök
  api.showScreen('stats');
  const stats = doc.getElementById('kana-stats');
  expect(text(stats.querySelector('.kpi'))).toContain('1/ 214');
  expect([...stats.querySelectorAll('.viz-title')].map(h => h.textContent)).toEqual(['Állapot', 'Pontosság kérdésfajtánként', 'Legtöbbet hibázott', 'Legutóbbi körök']);
  api.practiceHardestKana();
  expect(doc.body.dataset.screen).toBe('dashboard');
  expect(ja.practiceOptions.kana.sel.length).toBeGreaterThan(0);
  expect(ja.practiceOptions.kana.order).toBe('smart');

  // A konzisztencia, a napi napló és a gyakorlási előzmények érintetlenek
  expect(JSON.stringify(ja.globalStats.studyDays || {})).toBe(studyBefore);
  expect(JSON.stringify(ja.globalStats.daily || {})).toBe(dailyBefore);
  expect((ja.globalStats.sessionHistory || []).length).toBe(historyBefore);

  // Profil: a szavas módok beállításai Kana módban rejtve
  api.showScreen('profile');
  expect([...doc.querySelectorAll('[data-word-setting]')].every(s => s.hidden)).toBe(true);

  // Vissza japán módba: a szavas nézet, a beállítások látszanak
  api.setMode('japanese');
  expect(doc.body.classList.contains('mode-kana')).toBe(false);
  api.showScreen('profile');
  expect([...doc.querySelectorAll('[data-word-setting]')].some(s => s.hidden)).toBe(false);
  api.showScreen('home');
  expect(doc.getElementById('kana-home').innerHTML).not.toBe(''); // a kana nézet megmarad, csak rejtve
});
