// LL-036: az N3 próbavizsga a valódi appban, hang nélkül. Kapcsoló nélkül sehol nem látszik. Bekapcsolva (?n3=be):
//   · vizsga-mód: két rész (a hallás a hangfájlokig kimarad), részen belül szabad lépkedés, áttekintés, lezárás rákérdezéssel, lejárat
//     részenként; a napi naplóba minden kérdés egyszer, a rész lezárásakor kerül;
//   · gyakorló mód: mind a 102 kérdés, a párbeszédek leírva, azonnali magyarázattal és a bizonyíték kiemelésével;
//   · mentés és folytatás a rész közepéről, a szünetből, és a kérdésbank betöltése nélkül is;
//   · a mentett körből visszaolvasott szöveg nem fut kódként.
// Az eredmény területenkénti értékelését, mentését és összehasonlítását a tests/exam-n3-result.test.js ellenőrzi (LL-037).
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const tick = () => new Promise(r => setTimeout(r, 0));
const MIN = 60000;
const KEY = 'lexi_exam_run_n3';

let api, win, doc, body, realFetch;
const R = () => api.examQuizState();
const q = s => doc.querySelector(`#exq-body ${s}`);
const all = s => [...doc.querySelectorAll(`#exq-body ${s}`)];
const count = () => text(doc.getElementById('exq-count'));
const clock = () => text(doc.getElementById('exq-clock'));
const saved = () => JSON.parse(localStorage.getItem(KEY) || 'null');
const inBreak = () => !!q('.ex-break');
const day = () => win.appData.japanese.globalStats.daily?.[api.todayKey()] || { a: 0, c: 0 };
const right = it => it.options.indexOf(it.answer);
const wrong = it => it.options.findIndex(o => o !== it.answer);
const later = ms => vi.setSystemTime(Date.now() + ms);
const practice = on => { if (on === (win.appData.japanese.practiceOptions?.exam?.examMode !== false)) api.toggleExamSetting('examMode'); };
const start = () => { api.openExam('n3'); expect(api.startExam()).toBe(true); };

beforeAll(async () => {
  ({ api, win } = await bootApp({ before: w => w.localStorage.setItem('lexi_preview_n3', '1') }));
  doc = win.document;
  body = doc.getElementById('ex-body');
  realFetch = globalThis.fetch;
  api._getTTSAudio().play = () => new Promise(() => {});
  api.setMode('japanese');
}, 60000);
beforeEach(() => {
  if (R() && !R().done) api.quitExamQuiz();
  localStorage.removeItem(KEY);
  globalThis.fetch = realFetch;
  practice(false);
});

describe('betöltés és lobbi', () => {
  it('hibás vagy hiányos kérdésbankkal a vizsga nem indul, az Újra gombbal pótolható', async () => {
    const answers = [
      async () => { throw new Error('offline'); },
      async () => ({ ok: false, status: 404, json: async () => ({}) }),
      async () => ({ ok: true, status: 200, json: async () => ({ items: [], texts: [], audio: [] }) })
    ];
    for (const f of answers) {
      globalThis.fetch = async u => (String(u).startsWith('n3/') ? f() : realFetch(u));
      api.openExam('n3');
      if (body.querySelector('.ex-retry-load')) api.examReload();
      await vi.waitFor(() => expect(body.querySelector('.ex-retry-load')).not.toBeNull());
      expect(text(body.querySelector('.lt-note'))).toContain('A vizsga kérdései most nem töltődtek be.');
      expect(api.startExam()).toBe(false);
    }
    globalThis.fetch = realFetch;
    api.examReload();
    await vi.waitFor(() => expect(body.querySelector('#ex-start')).not.toBeNull());
    expect(text(body.querySelector('#ex-start'))).toBe('Kezdés · 74 kérdés');
  });
  it('a lista végén áll; a lobbi a két mód szerint igaz szöveget ír', () => {
    api.openExamScreen();
    const rows = [...body.querySelectorAll('.ex-row')];
    expect(rows).toHaveLength(15);
    expect(text(rows[14].querySelector('.ex-row-title'))).toBe('N3 próbavizsga');
    expect(text(rows[14].querySelector('.ex-row-kicker'))).toBe('Próbavizsga · 100 perc · fejlesztés alatt');
    api.openExam('n3');
    expect(text(doc.getElementById('ex-sub'))).toBe('Próbavizsga100 perc74 kérdés');
    let t = text(body);
    expect(t).toContain('100 perced van (30 perc + 70 perc)');
    expect(t).toContain('visszaléphetsz');
    expect(t).toContain('A hallás hanganyaga még készül, ezért ez a rész most kimarad.');
    expect(t).toContain('Anyanyelvi lektor nem nézte át őket.');
    expect([...body.querySelectorAll('.ex-part')]).toHaveLength(2 + 12);
    practice(true);
    t = text(body);
    expect(t).toContain('a párbeszédeket most olvasod');
    expect(t).toContain('3. rész: Hallás');
    expect([...body.querySelectorAll('.ex-part')]).toHaveLength(3 + 17);
    // ami a többi próbavizsgánál igaz, itt nem az
    ['szókincs- és írásjegy-része', 'más kérdésekből', 'Hanggal', 'leckék'].forEach(s => expect(t).not.toContain(s));
  });
});

describe('vizsga-mód', () => {
  it('részen belül szabad a lépkedés, a válasz a lezárásig módosítható, és csak a lezáráskor számít', () => {
    start();
    const before = { ...day() };
    expect(R().items).toHaveLength(74);
    expect([count(), clock()]).toEqual(['1 / 35', '30:00']);
    expect(doc.getElementById('exq-dunno')).toBeNull();
    expect(q('#exq-prev').disabled).toBe(true);
    // helyes, aztán kihagyott, aztán rossz válasz
    api.examPick(right(R().items[0]));
    expect(text(q('#exq-overview'))).toBe('Áttekintés · 1 / 35 megvan');
    api.examStep(1); api.examStep(1);
    expect(count()).toBe('3 / 35');
    api.examPick(wrong(R().items[2]));
    // visszalépés: a korábbi válasz kijelölve, és módosítható
    api.examStep(-1); api.examStep(-1);
    expect(R().idx).toBe(0);
    expect(all('.gq-opt').findIndex(b => b.classList.contains('is-picked'))).toBe(right(R().items[0]));
    api.examStep(-1);
    expect(R().idx).toBe(0);
    api.examPick(wrong(R().items[0])); api.examPick(right(R().items[0]));
    // közben sem eredmény, sem naplózott válasz, sem visszajelzés nincs
    expect(R().results).toHaveLength(0);
    expect([day().a, day().c]).toEqual([before.a, before.c]);
    expect(text(q('#exq-feedback'))).toBe('');
    api.examDontKnow(); api.examSubmit(); api.examNext();
    expect([R().idx, R().results.length]).toEqual([0, 0]);

    // áttekintés: két megválaszolt kérdés, ugrás a számokkal
    api.examOverview();
    expect(text(q('#exq-over-title'))).toBe('2 / 35 kérdés megvan');
    expect(all('.ex-over-grid .ex-over-q')).toHaveLength(35);
    expect(all('.ex-over-grid .is-done').map(text)).toEqual(['1', '3']);
    expect(all('.ex-over-grid .ex-over-q')[1].getAttribute('aria-label')).toBe('2. kérdés, üres');
    api.examGoto(40); // másik rész: nem lehet
    expect(R().idx).toBe(0);
    expect(all('.ex-over-grid .ex-over-q')[1].getAttribute('onclick')).toBe('examGoto(1)');
    api.examGoto(1);
    expect(count()).toBe('2 / 35');
    api.examPick(right(R().items[1]));

    // az utolsó kérdés után az áttekintés jön; üres kérdéssel a lezárás rákérdez
    api.examGoto(34);
    expect(text(q('#exq-step'))).toBe('Áttekintés');
    api.examStep(1);
    expect(text(q('#exq-close-part'))).toBe('A rész lezárása');
    api.examClosePart();
    expect(inBreak()).toBe(false);
    expect(text(q('#exq-over-warn'))).toBe('32 kérdés üres, és hibának számít. Utána ehhez a részhez nem lehet visszatérni.');
    expect(text(q('#exq-close-part'))).toBe('Lezárom így');
    api.examClosePart();
    expect(inBreak()).toBe(true);
    expect(R().results).toHaveLength(35);
    expect(R().results.map(r => r.errorCode).slice(0, 4)).toEqual([null, null, 'wrong_choice', 'dont_know']);
    // a napló: a három megválaszolt kérdés egyszer, az üresek nélkül
    expect([day().a - before.a, day().c - before.c]).toEqual([3, 2]);
    expect(text(q('.ex-break-next'))).toContain('2. rész: Nyelvtan és olvasás 39 kérdés · 70 perc');
    // a szünetben nincs visszaút
    api.examGoto(0); api.examStep(-1); api.examOverview();
    expect(inBreak()).toBe(true);
    api.examStartPart();
    expect([count(), clock(), R().idx]).toEqual(['1 / 39', '70:00', 35]);
    api.examStep(-1); api.examGoto(0);
    expect(R().idx).toBe(35);
  });

  it('lejáratkor a beírt válaszok számítanak, a többi megválaszolatlan; az utolsó rész után az eredmény jön', async () => {
    start();
    const before = { ...day() };
    api.examPick(right(R().items[0]));
    api.examGoto(5);
    api.examPick(right(R().items[5]));
    api.examOverview(); // az áttekintésben is jár az óra
    later(30 * MIN + 1000);
    await vi.waitFor(() => expect(inBreak()).toBe(true), { timeout: 3000 });
    expect(text(q('.kq-kind'))).toBe('Lejárt az idő');
    expect(R().results.map(r => r.errorCode).slice(0, 7)).toEqual([null, 'timeout', 'timeout', 'timeout', 'timeout', null, 'timeout']);
    expect(day().a - before.a).toBe(2);
    api.examStartPart();
    for (let i = 35; i < 74; i++) { api.examPick(right(R().items[i])); api.examStep(1); }
    expect(text(q('#exq-over-title'))).toBe('39 / 39 kérdés megvan');
    expect(text(q('#exq-close-part'))).toBe('A vizsga befejezése');
    const examsBefore = (win.appData.japanese.globalStats.exams || []).length;
    const pathBefore = JSON.stringify(win.appData.japanese.globalStats.path || null);
    api.examClosePart(); // nincs üres kérdés: nem kérdez rá
    expect(text(q('.re-title'))).toBe('Vége a próbavizsgának');
    expect(text(q('.goal-count'))).toBe('41 / 74 · 55%');
    expect(all('.ex-area-val').map(el => text(el.lastElementChild || el))).toEqual(['43%', '100%', 'nem mért']);
    expect(text(q('.ex-note'))).toBe('Ez nem teljes vizsga, mert nem mért terület: hallás. Ebből nem lehet megmondani, hogy a teljes vizsga sikerülne-e.');
    expect(q('#ex-by-lesson')).toBeNull();
    expect(all('.ex-rev')).toHaveLength(33);
    // a fordítások a számozott hiányokkal kitöltve, a hanganyagok nélkül
    expect(all('.ex-review-sum').map(text)).toEqual(['Hibáid és a helyes válaszok (33)', 'Az olvasott szövegek fordítása']);
    expect(all('.ex-fill')).toHaveLength(5);
    expect(all('.ex-review .ex-table')).toHaveLength(2);
    // a kitöltés egyszer mentődik, és a tanulási út nem változik
    expect(win.appData.japanese.globalStats.exams).toHaveLength(examsBefore + 1);
    expect(JSON.stringify(win.appData.japanese.globalStats.path || null)).toBe(pathBefore);
    expect(saved()).toBeNull();
    // Hibáim újra: gyakorló módban, részek nélkül
    api.examRetry();
    expect([R().retry, R().examMode, R().items.length, count()]).toEqual([true, false, 33, '1 / 33']);
    expect(doc.getElementById('exq-dunno')).not.toBeNull();
    expect(q('#exq-overview')).toBeNull();
  });

  it('a romaji és a magyar segítség ki van kapcsolva, akkor is, ha a beállításban be van', () => {
    expect(win.appData.japanese.practiceOptions.exam.romaji).toBe(true);
    start();
    for (let i = 0; i < 74; i++) {
      if (i === 35) { api.examOverview(); api.examClosePart(); api.examClosePart(); api.examStartPart(); }
      if (i !== 35 && i) api.examGoto(i);
      expect(R().idx).toBe(i);
      expect(all('.ex-hint-hu, .ex-ro, .ex-line-hu')).toHaveLength(0);
      expect(all('.gq-opt')).toHaveLength(R().items[i].options.length);
    }
  });

  it('mentés és folytatás a rész közepéről, a szünetből, és a kérdésbank nélkül is', async () => {
    start();
    api.examPick(1); api.examGoto(7); api.examPick(2);
    later(4 * MIN);
    api.quitExamQuiz();
    expect(saved()).toMatchObject({ exam: 'n3', at: 7, draft: { 0: 1, 7: 2 }, results: [], leftMs: 26 * MIN });
    expect(text(body.querySelector('.ex-resume-sub'))).toBe('2 / 74 kérdés megvan · 26:00 van hátra a részből (vizsga-mód)');
    const st = saved();
    // egy másik app-indítás: a bank nem érhető el, a mentett körnek mégis mindene megvan
    globalThis.fetch = async () => { throw new Error('offline'); };
    later(60 * MIN); // a távollét nem számít bele
    expect(api.resumeExam()).toBe(true);
    expect([R().idx, R().draft, clock(), count()]).toEqual([7, { 0: 1, 7: 2 }, '26:00', '8 / 35']);
    expect(all('.gq-opt')[2].classList.contains('is-picked')).toBe(true);
    api.examOverview(); api.examClosePart(); api.examClosePart();
    expect(inBreak()).toBe(true);
    api.quitExamQuiz();
    expect(saved().draft).toBeUndefined();
    expect(text(body.querySelector('.ex-resume-sub'))).toBe('35 / 74 kérdés megvan · a következő rész előtt (vizsga-mód)');
    expect(api.resumeExam()).toBe(true);
    expect(inBreak()).toBe(true);
    expect(R().results).toHaveLength(35);
    api.examStartPart();
    // szöveghez tartozó kérdésnél a szöveg is a mentésből jön
    api.examGoto(53);
    expect(R().items[53].kind).toBe('grammar_text');
    expect(all('.ex-num')).toHaveLength(5);
    expect(text(q('.ex-num.is-active'))).toBe('1');
    api.quitExamQuiz();
    // sérült mentés: az idegen vagy lehetetlen válasz kimarad, és egy kérdés sem számít kétszer
    localStorage.setItem(KEY, JSON.stringify({ ...st, at: 999, draft: { 0: 1, 3: 77, 40: 0, x: 1 }, results: [{ i: 0, correct: true, sec: 'vocab', kind: 'kanji_read', given: 'x' }] }));
    api.openExam('n3');
    expect(api.resumeExam()).toBe(true);
    expect([R().idx, R().draft, R().results.length]).toEqual([0, { 0: 1 }, 0]);
  });
});

describe('gyakorló mód', () => {
  it('mind a 102 kérdés végigmegy, két szünettel, azonnali magyarázattal; a párbeszéd leírva, a bizonyíték kiemelve', () => {
    practice(true);
    start();
    expect(R().items).toHaveLength(102);
    const seen = {};
    let breaks = 0;
    for (let i = 0; i < 102; i++) {
      if (inBreak()) { breaks++; api.examStartPart(); }
      const it = R().items[R().idx];
      expect(R().idx).toBe(i);
      const first = !seen[it.kind];
      seen[it.kind] = (seen[it.kind] || 0) + 1;
      expect(text(q('#exq-ask'))).not.toBe('');
      expect(q('.ex-text') !== null).toBe(!!it.source);
      if (first && it.kind === 'kanji_read') { expect(all('.ex-jp .ex-u')).toHaveLength(1); expect(q('.ex-hint-hu')).not.toBeNull(); expect(all('.ex-ro')).toHaveLength(4); }
      if (first && ['context', 'paraphrase', 'usage'].includes(it.kind)) expect(q('.ex-hint-hu')).toBeNull(); // itt a fordítás maga a válasz volna
      if (it.kind === 'context' || it.kind === 'grammar_form') expect(all('.ex-jp .ex-gap').length).toBeGreaterThan(0);
      if (it.kind === 'grammar_order') expect([all('.ex-jp .ex-slot').length, all('.ex-jp .ex-slot.is-star').length]).toEqual([4, 1]);
      if (it.sec === 'listen') {
        const src = R().sources[it.source];
        expect(all('.ex-line')).toHaveLength(src.lines?.length || 0);
        expect(q('.ex-scene') !== null).toBe(!!src.scene);
      }
      const good = i % 3 !== 0;
      api.examPick(good ? right(it) : wrong(it));
      expect(text(q('.gq-fb-line'))).toBe(good ? 'Így van' : 'Nézzük meg együtt');
      expect(all('.lq-why')).toHaveLength(good ? 1 : 2); // rossz válasznál annak a saját magyarázata is
      expect(all('.is-proof')).toHaveLength(it.from?.length || 0);
      if (it.kind === 'grammar_order') expect(all('#exq-feedback .ex-slot.is-full').map(text)).toHaveLength(4);
      api.examNext();
    }
    expect(breaks).toBe(2);
    expect(Object.keys(seen)).toHaveLength(17);
    expect(text(q('.goal-count'))).toBe('49 / 74 · 66%'); // az olvasott párbeszéd nem hallás: a 28 kérdés nem számít bele
    expect(all('.ex-area-name').map(text)).toEqual(['Nyelvi ismeretek', 'Olvasás', 'Hallás']);
    expect(text(q('.ex-area.is-none'))).toBe('Hallásnem mértA párbeszédeket olvastad, nem hallgattad: 19 / 28 jó válasz, de ez nem hallásértés.');
    expect(all('.ex-review-sum').map(text).slice(1)).toEqual(['Az olvasott szövegek fordítása', 'A hanganyagok szövege és fordítása']);
    expect(saved()).toBeNull();
    // se „undefined”, se feloldatlan jelölés nem látszik
    expect(text(doc.getElementById('exq-body'))).not.toMatch(/undefined|null|\{|\}|\[|\]/);
  });

  it('kilépés és folytatás mindhárom részből és mindkét szünetből: ugyanaz a kérdés, a szövegével, és a korábbi válaszok megvannak', () => {
    practice(true);
    start();
    const leaveAndBack = () => {
      const at = [R().idx, inBreak(), R().items.map(it => it.key).join(), R().results.map(r => `${r.key}:${r.given}`).join(), text(q('#exq-ask')), all('.ex-s, .ex-line').length];
      api.quitExamQuiz();
      expect(api.resumeExam()).toBe(true);
      expect([R().idx, inBreak(), R().items.map(it => it.key).join(), R().results.map(r => `${r.key}:${r.given}`).join(), text(q('#exq-ask')), all('.ex-s, .ex-line').length]).toEqual(at);
      return at[1] ? 'szünet' : `${R().items[R().idx].part + 1}. rész`;
    };
    const seen = [];
    for (let i = 0; i < 102; i++) {
      if (inBreak()) { seen.push(leaveAndBack()); api.examStartPart(); }
      if ([4, 55, 70, 80, 101].includes(i)) seen.push(leaveAndBack());
      api.examPick(i % 3);
      api.examNext();
    }
    expect(seen).toEqual(['1. rész', 'szünet', '2. rész', '2. rész', 'szünet', '3. rész', '3. rész']);
    expect(text(q('.re-title'))).toBe('Vége a próbavizsgának');
    expect(R().results).toHaveLength(102);
  });

  it('a mentett körből visszaolvasott szöveg szövegként jelenik meg, nem kódként', () => {
    practice(true);
    start();
    api.quitExamQuiz();
    const st = saved();
    const evil = '<img src=x onerror="window.__n3=1">';
    st.items = st.items.map(it => ({
      ...it, prompt: evil, answer: evil, options: [evil, `${evil}2`, `${evil}3`], why: evil, hu: evil, notes: [[`${evil}2`, evil]],
      ...(it.jp ? { jp: `{${evil}}（　　）★` } : {}), ...(it.pieces ? { pieces: [evil, evil, evil, evil] } : {}), from: ['1"] , x', 1]
    }));
    Object.values(st.sources).forEach(s => {
      ['title', 'titleHu', 'scene', 'sceneHu'].forEach(k => { if (s[k]) s[k] = evil; });
      if (s.words) s.words = [{ jp: evil, hu: evil }];
      if (s.lines) s.lines = [{ who: evil, jp: evil, hu: evil }];
      if (s.text) s.text = [{ jp: evil, hu: evil, par: true }, { rows: [[evil, evil], [evil, evil]], huRows: [[evil], [evil]] }];
    });
    localStorage.setItem(KEY, JSON.stringify(st));
    api.openExam('n3');
    expect(api.resumeExam()).toBe(true);
    for (let i = 0; i < 102; i++) {
      if (inBreak()) api.examStartPart();
      expect(all('img')).toHaveLength(0);
      api.examPick(1);
      expect(all('img')).toHaveLength(0);
      api.examNext();
    }
    expect(q('.ex-end')).not.toBeNull();
    expect(all('img')).toHaveLength(0);
    expect(win.__n3).toBeUndefined();
  });
});

it('a tanulás adatai: a vizsga egyetlen szó ismétlését sem érinti', async () => {
  const before = JSON.stringify(win.appData.japanese.words.map(w => w.stats || null));
  start();
  api.examPick(0); api.examOverview(); api.examClosePart(); api.examClosePart();
  api.quitExamQuiz();
  await tick();
  expect(JSON.stringify(win.appData.japanese.words.map(w => w.stats || null))).toBe(before);
});
