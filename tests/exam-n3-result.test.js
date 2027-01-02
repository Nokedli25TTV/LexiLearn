// LL-037: az N3 próbavizsga eredménye a valódi appban. Amit véd:
//   · a hang nélküli, 74 kérdéses kitöltés nem teljes vizsga: a hallás „nem mért”, nem nulla; se sikeres, se sikertelen, és becslés sincs belőle;
//   · mind a 102 kérdéssel és megszólaló hanggal mindhárom terület mért, és a lista, a lobbi, az eredménylap, a modulkártya meg a Statisztika
//     ugyanarra a kitöltésre ugyanazt mondja (60% összesen, 40% területenként);
//   · a becslés a legutóbbi, legfeljebb három teljes, vizsga-módú kitöltésből készül, és mindenhol ott áll, hogy nem hivatalos pontszám;
//   · a korábbi kitöltések egymás mellett, a gyenge szavak és szerkezetek koppintható listában;
// A rejtett N3 kitöltéseit a tests/exam-n3-hidden.test.js nézi.
// A hangfájlok még nincsenek meg: a teljes vizsgát itt a leírás átállítása (voice) teszi lehetővé, valódi hang nélkül.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { EXAM_N3 } from '../js/exam/n3.js';

const BANK = JSON.parse(readFileSync(path.join(import.meta.dirname, '../n3/bank.json'), 'utf8'));
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const words = el => [...el.children].map(text).join(' ');
const DAY = 86400000;
const T0 = new Date(2026, 11, 1, 10).getTime();

let api, win, doc;
const R = () => api.examQuizState();
const ja = () => win.appData.japanese;
const lobby = () => doc.getElementById('ex-body');
const end = () => doc.getElementById('exq-body');
const stats = () => doc.getElementById('exam-stats');
const row = () => lobby().querySelectorAll('.ex-row')[14];
const mode = exam => { if (exam !== (ja().practiceOptions?.exam?.examMode !== false)) api.toggleExamSetting('examMode'); };
const levelOf = el => text(el.querySelector('.ex-ready .is-on'));
const spaced = el => [...el.childNodes].flatMap(n => (n.nodeType === 1 && n.children.length ? [spaced(n)] : [text(n)])).filter(Boolean).join(' ');
const table = el => [...el.querySelectorAll('.ex-cmp tbody tr, .ex-cmp tfoot tr')].map(tr => [...tr.children].map(spaced));
// egy tárolt kitöltés: [nyelvi ismeretek, olvasás, hallás] jó válaszai; a hallás null, ha kimaradt
const att = (i, [lang, read, listen], more) => {
  const gram = Math.min(23, lang);
  return {
    id: `n${i}`, ts: T0 + i * DAY, exam: 'n3', kind: 'mock', examMode: true, timeUp: false, durationMs: (80 + i) * 60000, limitMs: 100 * 60000,
    total: listen === null ? 74 : 102, correct: lang + read + (listen || 0),
    sections: { vocab: [lang - gram, 35], gram: [gram, 23], read: [read, 16], ...(listen === null ? {} : { listen: [listen, 28] }) },
    lessons: {}, opts: { romaji: false, hu: false, audio: true }, ...(listen === null ? {} : { heard: true }), wrong: [], ...more
  };
};
const openLobby = async () => { api.openExam('n3'); await vi.waitFor(() => expect(lobby().querySelector('#ex-start')).not.toBeNull()); };
const openList = () => { api.openExamScreen(); return row(); };
const openStats = () => { api.showScreen('stats'); api.switchStatsTab('exams'); return stats(); };
const card = () => openStats().querySelector('[data-exam="n3"]');
// végigírja a megkezdett kört: a good(kérdés, sorszám) szerinti válaszokkal
function answerAll(good) {
  for (let i = 0; i < R().items.length; i++) {
    if (doc.querySelector('#exq-body .ex-break')) api.examStartPart();
    const it = R().items[i];
    api.examPick(it.options.findIndex(o => (o === it.answer) === good(it, i)));
    if (!R().examMode) { api.examNext(); continue; }
    if (it.sec === 'listen') { api.examSubmit(); continue; } // a hallásban nincs visszalépés, a válasz azonnal végleges
    if (R().items[i + 1]?.part === it.part) { api.examStep(1); continue; }
    api.examOverview();
    api.examClosePart();
  }
}

beforeAll(async () => {
  ({ api, win } = await bootApp({ before: w => w.localStorage.setItem('lexi_preview_n3', '1') }));
  doc = win.document;
  api._getTTSAudio().play = () => new Promise(() => {});
  api.setMode('japanese');
}, 60000);
beforeEach(() => {
  if (R() && !R().done) api.quitExamQuiz();
  localStorage.removeItem('lexi_exam_run_n3');
  EXAM_N3.voice = false;
  ja().globalStats.exams = [];
  api.openExamScreen();
  mode(true);
});
afterAll(() => { EXAM_N3.voice = false; });

describe('hang nélkül: 74 kérdés', () => {
  it('csupa jó válasszal sem teljes vizsga: a hallás nem mért, nincs siker, nincs becslés', async () => {
    await openLobby();
    expect(text(lobby())).toContain('A próbavizsgához itt összesen 60% kell, és minden területen legalább 40%. Amíg a hallás nem mérhető, ez nem teljes vizsga, és nem derül ki belőle, hogy sikerülne-e.');
    expect(api.startExam()).toBe(true);
    expect(R().items).toHaveLength(74);
    answerAll(() => true);
    expect(text(end().querySelector('.re-title'))).toBe('Vége a próbavizsgának');
    expect(text(end().querySelector('.goal-label'))).toBe('A mért területek');
    expect(text(end().querySelector('.goal-count'))).toBe('74 / 74 · 100%');
    expect(end().querySelector('.re-score').classList.contains('is-done')).toBe(false);
    expect(text(end().querySelector('.ex-note'))).toBe('Ez nem teljes vizsga, mert nem mért terület: hallás. Ebből nem lehet megmondani, hogy a teljes vizsga sikerülne-e.');
    const areas = [...end().querySelectorAll('.ex-area')];
    expect(areas.map(words)).toEqual(['Nyelvi ismeretek 58 / 58100%  Szókincs 35 / 35 · Nyelvtan 23 / 23', 'Olvasás 16 / 16100% ', 'Hallás nem mért 28 kérdés kimaradt, mert a hanganyag még készül.']);
    expect(areas.map(a => !!a.querySelector('.perf-track'))).toEqual([true, true, false]); // üres sáv sincs: az nullának látszana
    expect(text(areas[2])).not.toMatch(/\b0\b|%/);
    expect(end().querySelector('.ex-ready')).toBeNull();
    expect(text(end().querySelector('#ex-ready').parentElement)).toContain('Még nincs becslés. Ehhez legalább egy teljes, vizsga-módú kitöltés kell, amelyben mind a három terület mért. A hallás hanganyaga még készül');
    expect(ja().globalStats.exams).toHaveLength(1);
    expect(ja().globalStats.exams[0]).toMatchObject({ exam: 'n3', total: 74, correct: 74, sections: { vocab: [35, 35], gram: [23, 23], read: [16, 16] }, wrong: [] });
    expect(ja().globalStats.exams[0].sections.listen).toBeUndefined();

    // a lista, a lobbi, a modulkártya és a Statisztika sem mondja sikeresnek vagy 100%-osnak
    expect(openList().classList.contains('is-passed')).toBe(false);
    expect(text(row().querySelector('.ex-row-score'))).toBe('–');
    expect(row().querySelector('.ex-row-score').getAttribute('aria-label')).toBe('Teljes kitöltés még nincs');
    expect(text(row().querySelector('.ex-row-sub'))).toContain('74 kérdés · 1 kitöltés · utoljára ');
    await openLobby();
    expect(text(lobby().querySelector('.ex-history-head'))).toBe('1 kitöltés, teljes vizsga még nincs köztük');
    expect(table(lobby())[0].slice(1)).toEqual(['100%', '100%', 'nem mért', '100% 74 / 74']);
    expect(lobby().querySelector('.ex-cmp-all').classList.contains('is-ok')).toBe(false);
    expect(lobby().querySelector('.ex-ready')).toBeNull();
    expect(card().querySelector('.ex-ready')).toBeNull();
    expect(text(card().querySelector('.viz-note'))).toBe('1 kitöltés · teljes vizsga még nincs köztük');
    expect(text(card().querySelector('.exs-best'))).toBe('–');
    expect([...stats().querySelectorAll('.exs-kpis .kpi')].map(words)).toEqual(['Kitöltés 1 összesen', 'Megírt dolgozat 1/ 15 legalább egyszer', 'Sikeres 0 legalább egyszer', 'Átlagos eredmény – teljes kitöltés még nincs']);
  });

  it('gyakorló módban a leírt párbeszéd sem hallás, és a kitöltés nem számít a becslésbe', async () => {
    mode(false);
    await openLobby();
    expect(api.startExam()).toBe(true);
    expect(R().items).toHaveLength(102);
    answerAll(() => true);
    expect(text(end().querySelector('.ex-area.is-none'))).toBe('Hallásnem mértA párbeszédeket olvastad, nem hallgattad: 28 / 28 jó válasz, de ez nem hallásértés.');
    expect(text(end().querySelector('.goal-count'))).toBe('74 / 74 · 100%');
    expect(text(end().querySelector('#ex-ready').parentElement)).toContain('A gyakorló kitöltés nem számít bele.');
    expect(end().querySelector('.ex-ready')).toBeNull();
    expect(ja().globalStats.exams[0].heard).toBeUndefined();
  });
});

describe('mindhárom terület mért: 102 kérdés', () => {
  it('a hanggal végigírt vizsga értékelhető: területek, becslés egyetlen kitöltésből', async () => {
    EXAM_N3.voice = true;
    await openLobby();
    expect(text(lobby().querySelector('#ex-start'))).toBe('Kezdés · 102 kérdés');
    expect(api.startExam()).toBe(true);
    expect(R().items).toHaveLength(102);
    answerAll((it, i) => i % 4 !== 0); // 76 / 102
    expect(ja().globalStats.exams[0].heard).toBe(true);
    expect(text(end().querySelector('.goal-label'))).toBe('Eredmény');
    expect(text(end().querySelector('.goal-count'))).toBe('76 / 102 · 74%');
    expect(text(end().querySelector('.re-title'))).toBe('Megvan a próbavizsga');
    expect(text(end().querySelector('.ex-note'))).toBe('A próbavizsgához itt összesen 60% kell, és minden területen legalább 40%: megvan.');
    expect([...end().querySelectorAll('.ex-area-val b')].map(text)).toEqual(['74%', '75%', '75%']);
    expect(end().querySelector('.ex-area.is-none')).toBeNull();
    expect(levelOf(end())).toBe('Közel vagy');
    expect(text(end().querySelector('.ex-ready-src'))).toContain('Ez becslés, nem hivatalos JLPT-pontszám. Egyetlen teljes, vizsga-módú kitöltésből készült, ezért bizonytalan');
  });

  it('egy gyenge terület: 60% fölött sem sikeres, és ezt mind az öt felület ugyanúgy mondja', async () => {
    EXAM_N3.voice = true;
    ja().globalStats.exams = [att(0, [50, 14, 11])]; // 75 / 102 = 73%, de a hallás 39%
    expect(openList().classList.contains('is-passed')).toBe(false);
    expect(text(row().querySelector('.ex-row-score'))).toBe('73%');
    await openLobby();
    expect(text(lobby().querySelector('.ex-history-head'))).toBe('Legjobb teljes vizsga: 73% · 1 kitöltés');
    expect(lobby().querySelector('.ex-cmp-all').classList.contains('is-ok')).toBe(false);
    expect(levelOf(lobby())).toBe('Még gyakorolni kell');
    expect(text(lobby())).toContain('A következő fokozathoz összesen 60% kell, és minden területen 40% (ez alatt: hallás).');
    expect(card().querySelector('.exs-best').classList.contains('is-ok')).toBe(false);
    expect(text(card().querySelector('.ex-area.is-low'))).toBe('Hallás11 / 2839% 40% alatt');
    expect(words([...stats().querySelectorAll('.exs-kpis .kpi')][2])).toBe('Sikeres 0 legalább egyszer');
    // eggyel több jó válasszal (12 / 28 = 42%) mindenhol megvan
    ja().globalStats.exams = [att(0, [50, 14, 12])];
    expect(openList().classList.contains('is-passed')).toBe(true);
    await openLobby();
    expect(lobby().querySelector('.ex-cmp-all').classList.contains('is-ok')).toBe(true);
    expect(levelOf(lobby())).toBe('Közel vagy');
    expect(card().querySelector('.exs-best').classList.contains('is-ok')).toBe(true);
    expect(words([...stats().querySelectorAll('.exs-kpis .kpi')][2])).toBe('Sikeres 1 legalább egyszer');
  });

  it('a becslés a legutóbbi három teljes, vizsga-módú kitöltésből készül; a gyakorló és a hiányos kimarad', async () => {
    ja().globalStats.exams = [
      att(0, [10, 2, 2]), // a negyedik visszafelé: már nem számít
      att(1, [45, 11, 19]), att(2, [46, 12, 20]),
      att(3, [58, 16, 28], { examMode: false }), att(4, [58, 16, null]),
      att(5, [47, 13, 21])
    ];
    await openLobby();
    expect(levelOf(lobby())).toBe('Felkészült');
    const src = text(lobby().querySelector('.ex-ready-src'));
    expect(src).toContain('Ez becslés, nem hivatalos JLPT-pontszám. Az utolsó 3 teljes, vizsga-módú kitöltésedből készült (2026. 12. 02., 2026. 12. 03., 2026. 12. 06.).');
    expect(text(lobby().querySelector('#ex-ready').parentElement)).toContain('Összesen 76%: nyelvi ismeretek 79%, olvasás 75%, hallás 71%.');
    expect(text(card().querySelector('.ex-ready-src'))).toBe(src);
  });
});

describe('összehasonlítás és gyenge pontok', () => {
  it('a kitöltések egymás mellett, a legfrissebb felül; a változás az előző ugyanolyan módúhoz, a nem mért terület szám nélkül', async () => {
    ja().globalStats.exams = [att(0, [29, 8, null]), att(1, [40, 12, null], { examMode: false }), att(2, [35, 6, null], { timeUp: true })];
    await openLobby();
    expect(table(lobby())).toEqual([
      ['2026. 12. 03. vizsga · 82:00 · lejárt', '60%', '37% 40% alatt', 'nem mért', '55% 41 / 74'],
      ['2026. 12. 02. gyakorló · 81:00', '68%', '75%', 'nem mért', '70% 52 / 74'],
      ['2026. 12. 01. vizsga · 80:00', '50%', '50%', 'nem mért', '50% 37 / 74'],
      ['Változás előző vizsga óta', '+10 százalékpont', '−13 százalékpont', '– nem mérhető össze', '+5 százalékpont']
    ]);
    expect([...lobby().querySelectorAll('.ex-cmp tfoot .delta')].map(e => e.className)).toEqual(['delta is-up', 'delta is-down', 'delta is-up']);
    // tíz kitöltésből az utolsó hat látszik
    ja().globalStats.exams = Array.from({ length: 10 }, (_, i) => att(i, [30 + i, 8, null]));
    await openLobby();
    expect(lobby().querySelectorAll('.ex-cmp tbody tr')).toHaveLength(6);
    expect(text(lobby().querySelector('.ex-history-head'))).toBe('10 kitöltés, teljes vizsga még nincs köztük');
  });

  it('a gyenge szavak és szerkezetek a hibás válaszokból, a többször hibás elöl; koppintásra a magyarázat nyílik', async () => {
    const word = BANK.items.filter(q => q.type === 'kanji_read');
    const gram = BANK.items.filter(q => q.type === 'grammar_form');
    const read = BANK.items.find(q => q.type === 'read_short');
    ja().globalStats.exams = [
      att(0, [29, 8, null], { wrong: [word[3].id] }), // a negyedik visszafelé: nem számít
      att(1, [29, 8, null], { wrong: [word[0].id, word[1].id, gram[0].id] }),
      att(2, [29, 8, null], { wrong: [word[1].id, read.id] }),
      att(3, [29, 8, null], { wrong: [word[1].id, gram[0].id, 'nincs-ilyen'], late: [word[2].id] })
    ];
    await openLobby();
    const box = lobby().querySelector('#ex-weak-t').parentElement;
    expect([...box.querySelectorAll('.ex-weak-h')].map(text)).toEqual(['Szavak 2', 'Nyelvtani szerkezetek 1']);
    const items = [...box.querySelectorAll('.ex-weak-item')];
    const kana = q => ja().words.find(w => w.en === q.src);
    expect(items.map(b => text(b.querySelector('.ex-weak-n')))).toEqual(['3×', '', '2×']);
    expect(items[0].querySelector('.ex-weak-ja').textContent).toContain(kana(word[1]).kanji || kana(word[1]).en);
    expect(text(items[0].querySelector('.ex-weak-hu'))).toBe(kana(word[1]).hu);
    expect(text(box.querySelector('.pf-text'))).toBe('Az utolsó 3 kitöltés hibás válaszai szerint. Koppintásra megnyílik a magyarázat. A szám azt mutatja, hány kitöltésben volt hibás.');
    // az inline kezelők a valódi függvényeket hívják
    const click = b => new Function(...Object.keys({ openWordInfo: 1, openGrammar: 1 }), `return ${b.getAttribute('onclick')}`)(api.openWordInfo, api.openGrammar);
    click(items[0]);
    expect(text(doc.getElementById('word-info-word'))).toContain(kana(word[1]).en);
    api.closeWordInfo();
    await click(items[2]);
    expect(doc.getElementById('grammar-modal').classList.contains('open')).toBe(true);
    expect(text(doc.getElementById('grammar-body'))).toContain(text(items[2].querySelector('.ex-weak-hu')));
    api.closeGrammar();
  });

  it('a bank mind az 58 szó- és nyelvtani kérdéséhez tartozik megnyitható szó vagy szerkezet', async () => {
    const asked = BANK.items.filter(q => q.src);
    ja().globalStats.exams = [att(0, [0, 0, null], { wrong: BANK.items.map(q => q.id) })];
    await openLobby();
    const box = lobby().querySelector('#ex-weak-t').parentElement;
    expect(asked).toHaveLength(58);
    expect(box.querySelectorAll('.ex-weak-item')).toHaveLength(new Set(asked.map(q => q.src)).size);
    expect([...box.querySelectorAll('.ex-weak-more summary')].map(text)).toEqual(['További 29 szó', expect.stringMatching(/^További \d+ szerkezet$/)]);
    expect(text(box)).not.toMatch(/undefined|null/);
  });
});

it('JLPT-pontszám sehol nem jelenik meg, és minden becslés mellett ott áll, hogy az', async () => {
  EXAM_N3.voice = true;
  ja().globalStats.exams = [att(0, [50, 14, 25]), att(1, [30, 8, 14])];
  await openLobby();
  for (const el of [lobby(), card()]) {
    expect(levelOf(el)).not.toBe('');
    expect(text(el)).toContain('Ez becslés, nem hivatalos JLPT-pontszám.');
    expect(text(el)).not.toMatch(/\b(60|180) (pont|\/)|\/ ?(60|180)\b|\bpont(ja|od|szám(od|a))\b/);
    expect(text(el)).not.toMatch(/—|!|undefined|null|NaN/);
  }
});
