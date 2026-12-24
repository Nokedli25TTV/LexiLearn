// V13.178: az olvasó új elemei a próbaszövegekkel (tests/fixtures/reading-v178/, a harness readingFixtures
// beállításával). A valódi szövegek a lektori és a tanulói ellenőrzés után jönnek; a reading-src/ addig változatlan
// (a felhasználó szabálya, 2026-12-17).
//  - a négy új műfaj neve és a több fejezetes szöveg fejezetszáma a meta sorban (a régi szövegeknél is);
//  - a párbeszéd beszélője: a sor előtt, a nézet szerint, nem koppintható, nem szó; a fordításban a magyar neve;
//  - sortörés a bekezdésen belül (japánul és a fordításban), a „：” írásjel;
//  - a hosszú fejezet szövegbeli kérdései: összecsukott sor a bekezdés után, nyitás, válasz, a fejezet végi
//    összesítő, Ugrás a kérdéshez, egyetlen mentés, Újra; a Kérdések olvasás közben kapcsoló; újrarajzolás és
//    újranyitás után az állapot marad.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const FIX = 'tests/fixtures/reading-v178';
const DIALOGUE = 'n5-proba-parbeszed', DIARY = 'n5-proba-nikki', LONG = 'n5-proba-hosszu', LETTER = 'n4-proba-level', NOTICE = 'n4-proba-hirdetmeny';
const FIXTURES = [DIALOGUE, DIARY, LONG, LETTER, NOTICE];
const KEY = 'lexi_reading_attempts_v1';
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
let api, win, doc, today;
const $ = id => doc.getElementById(id);
const ja = () => win.appData.japanese;
const rec = id => ja().globalStats.reading?.texts?.[id];
const row = qi => $(`rd-iq-${qi}`);
const btn = qi => row(qi).querySelector('.rd-iq-btn');
const body = qi => $(`rd-iq-body-${qi}`);
const endIds = () => [...doc.querySelectorAll('#rd-quiz .rd-qlist > .rd-q')].map(el => el.id);
// A görgetés a jsdom-ban nincs: a hívásokat feljegyezzük
function trackScroll(fn) {
  const calls = [];
  const proto = win.HTMLElement.prototype;
  const had = Object.prototype.hasOwnProperty.call(proto, 'scrollIntoView'), prev = proto.scrollIntoView;
  proto.scrollIntoView = function (o) { calls.push([this, o]); };
  try { fn(); } finally { if (had) proto.scrollIntoView = prev; else delete proto.scrollIntoView; }
  return calls;
}

beforeAll(async () => {
  ({ api, win } = await bootApp({ readingFixtures: FIX }));
  doc = win.document;
  today = api.todayKey();
  api.setMode('japanese');
  api.openAreaPicker();
  api.chooseArea('reading');
});

beforeEach(() => {
  api.readingBack();
  for (const id of FIXTURES) for (const c of api.textMeta(id).ch) api.clearAttempt(id, c.id);
  localStorage.removeItem(KEY);
  ja().practiceOptions.reading = {};
  if (ja().globalStats.reading) ja().globalStats.reading.texts = {};
});

describe('V13.178: könyvtár és meta sor', () => {
  it('a próbaszövegek a könyvtárban; az új műfajok neve, több fejezetnél a fejezetszám (a régi szövegeknél is)', () => {
    api.renderReadingHome();
    expect(api.readingSummary().total).toBe(23); // a könyvtár tizennyolc szövege és az öt próbaszöveg
    const meta = id => text(doc.querySelector(`[data-text="${id}"] small`));
    // Olvasmányok 2.0: a szint a csoport címében áll, a hossz helyén a becsült idő (N5: 40, N4: 50 szó percenként)
    const tail = id => { const m = api.textMeta(id); return `kb. ${Math.ceil(m.words / (m.jlpt === 'N5' ? 40 : 50))} perc`; };
    expect(meta(DIALOGUE)).toBe(`Párbeszéd · ${tail(DIALOGUE)}`);
    expect(meta(DIARY)).toBe(`Napló, 2 fejezet · ${tail(DIARY)}`);
    expect(meta(LONG)).toBe(`Történet · ${tail(LONG)}`);
    expect(meta(LETTER)).toBe(`Levél, 2 fejezet · ${tail(LETTER)}`);
    expect(meta(NOTICE)).toBe(`Hirdetmény · ${tail(NOTICE)}`);
    expect(meta('n4-yama-no-ue-no-mise')).toBe('Folytatásos, 3 fejezet · kb. 7 perc');
    expect(meta('n5-atarashii-tomodachi')).toBe(`Folytatásos, 2 fejezet · ${tail('n5-atarashii-tomodachi')}`);
    expect(meta('n5-ame-no-hi')).toBe(`Történet · ${tail('n5-ame-no-hi')}`);
  });

  it('az olvasó fejlécében ugyanez a meta sor; a levél és a napló fejezetcímmel', async () => {
    await api.openReading(LETTER);
    expect(text(doc.querySelector('.rd-title-hu span'))).toBe(`N4 · Levél · 2 fejezet · ${api.textMeta(LETTER).words} szó · kb. ${Math.ceil(api.textMeta(LETTER).words / 50)} perc`);
    expect(text(doc.querySelector('.rd-chapter .rd-kicker'))).toBe('1. fejezet / 2');
    expect(text(doc.querySelector('.rd-chapter h2'))).toBe('先生へ');
    expect(text(doc.querySelector('.rd-chapter p'))).toBe('A tanárnak');
    expect(text(doc.querySelector('.rd-nav .rd-next .cta-sub'))).toBe('2. fejezet · Annának');
    api.readingBack();
    await api.openReading(DIARY);
    expect(text(doc.querySelector('.rd-chapter h2'))).toBe('四月五日');
    expect(text(doc.querySelector('.rd-chapter p'))).toBe('Április 5.');
    api.readingChapter(1);
    expect(text(doc.querySelector('.rd-chapter h2'))).toBe('四月三十日');
    expect(api.quizRun()).toMatchObject({ c: 'c2', picked: [null, null] });
  });
});

describe('V13.178: párbeszéd', () => {
  it('a beszélő a sor előtt, a nézet szerint; nem koppintható és nem szó; a fordítás előtt a magyar neve', async () => {
    await api.openReading(DIALOGUE);
    const t = await api.loadReadingText(DIALOGUE);
    const sp = p => doc.querySelector(`#rd-c1-${p} .rd-ja .rd-sp`);
    const hu = p => $(`rd-tr-c1-${p}`);
    expect(sp('p1')).toBeNull(); // elbeszélés: beszélő nélkül
    expect(['p2', 'p3', 'p4'].map(p => text(sp(p)))).toEqual(['先生：', '学生：', '先生：']);
    expect(doc.querySelector('#rd-c1-p2 .rd-ja').firstElementChild).toBe(sp('p2'));
    expect(sp('p2').querySelector('.rd-w')).toBeNull();
    // a szavak indexe a bekezdés szóegységeié (a beszélő nem egység)
    const p2 = t.chapters[0].paras[1];
    expect([...doc.querySelectorAll('#rd-c1-p2 .rd-w')].map(w => Number(w.dataset.i))).toEqual(p2.w.map((u, i) => (api.isTappable(u) ? i : -1)).filter(i => i >= 0));
    // koppintás a beszélőre: nincs szólap
    sp('p2').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
    expect(api.isWordSheetOpen()).toBe(false);
    // a Szavak listában sincs
    api.toggleReadingPanel('w', 'c1/p2');
    expect([...doc.querySelectorAll('#rd-words-c1-p2 .rd-wrow b')].map(b => b.textContent)).not.toContain('先生');
    // a fordítás: a magyar név nagy kezdőbetűvel, kettősponttal
    expect(text(hu('p2'))).toBe('Tanár: Ma mit olvasol?');
    expect(text(hu('p3'))).toBe('Diák: Egy japán nyelvű könyvet olvasok.');
    expect(text(hu('p2').querySelector('.rd-sp-hu'))).toBe('Tanár:');
    expect(hu('p1').querySelector('.rd-sp-hu')).toBeNull();
    // kana nézetben a beszélő is kanával
    api.setReadingScript('kana');
    expect(['p2', 'p3'].map(p => text(sp(p)))).toEqual(['せんせい：', 'がくせい：']);
    expect(text(hu('p2'))).toBe('Tanár: Ma mit olvasol?');
    // a beszélő nélküli szöveg kana alakja a beszélő nélkül ugyanaz, mint a build kanaText-je
    expect(text(doc.querySelector('#rd-c1-p2 .rd-ja')).replace(/^せんせい：/, '')).toBe(api.kanaText(p2.w).replace(/\s+/g, ' '));
  });
});

describe('V13.178: sortörés és „：”', () => {
  const segs = el => el.innerHTML.split('<br>').map(h => h.replace(/<[^>]+>/g, ''));

  it('a levél záró sora: sortörés a japánban és a fordításban; a sortörés nem szó', async () => {
    await api.openReading(LETTER);
    const t = await api.loadReadingText(LETTER);
    const w = t.chapters[0].paras[1].w;
    const jaP = doc.querySelector('#rd-c1-p2 .rd-ja');
    expect(segs(jaP)).toEqual(['来月、また手紙を書きます。', 'アンナ']);
    expect(segs(jaP).join('\n')).toBe(api.kanjiText(w));
    expect([...jaP.querySelectorAll('.rd-w')].map(x => Number(x.dataset.i))).not.toContain(w.indexOf('\n'));
    expect(t.chapters[0].paras[1].hu).toBe('Jövő hónapban megint írok levelet.\nAnna');
    expect(segs($('rd-tr-c1-p2'))).toEqual(['Jövő hónapban megint írok levelet.', 'Anna']);
    // sortörés nélküli bekezdésben nincs <br>
    expect(doc.querySelectorAll('#rd-c1-p1 br')).toHaveLength(0);
    api.setReadingScript('kana');
    expect(segs(doc.querySelector('#rd-c1-p2 .rd-ja'))).toEqual(['らいげつ、また てがみを かきます。', 'アンナ']);
  });

  it('a hirdetmény adatsorai: „：” után nincs szóköz, és törési lehetőség; a fordítás sortörés nélkül is rendben', async () => {
    await api.openReading(NOTICE);
    const t = await api.loadReadingText(NOTICE);
    expect(segs(doc.querySelector('#rd-c1-p2 .rd-ja'))).toEqual(['日：土曜日', '時間：十時から十二時まで']);
    expect(text($('rd-tr-c1-p2'))).toBe('Nap: szombat. Idő: tíztől tizenkettőig.');
    expect($('rd-tr-c1-p2').querySelector('br')).toBeNull();
    api.setReadingScript('kana');
    const jaP = doc.querySelector('#rd-c1-p2 .rd-ja');
    expect(segs(jaP)).toEqual(['ひ：どようび', 'じかん：じゅうじから じゅうにじまで']);
    expect(jaP.innerHTML).toContain('：<wbr>');
    expect([...jaP.querySelectorAll('.rd-w')].map(x => x.textContent)).not.toContain('：');
    expect(api.kanaText(t.chapters[0].paras[1].w)).toBe('ひ：どようび\nじかん：じゅうじから じゅうにじまで');
  });

  it('minden próbaszöveg minden bekezdése: a megjelenített kana szöveg azonos a build kanaText-jével', async () => {
    for (const id of FIXTURES) {
      const t = await api.loadReadingText(id);
      const ks = api.textMeta(id).ks || {};
      for (const c of t.chapters) for (const p of c.paras) {
        const split = new Set(ks[`${c.id}/${p.id}`] || []);
        expect(api.kanaParaText(p.w, split), `${id} ${c.id}/${p.id}`).toBe(api.kanaText(p.w, split));
      }
    }
  });
});

describe('V13.178: a hosszú fejezet szövegbeli kérdései', () => {
  it('összecsukott sor a válasz bekezdése után; a fejezet végén az összesítő, a többi kérdés és a kapcsoló', async () => {
    await api.openReading(LONG);
    const t = await api.loadReadingText(LONG);
    expect(t.questions.c1.map(q => !!q.inline)).toEqual([false, true, false, true, false]);
    expect([...doc.querySelectorAll('#reader-root .rd-body > *')].map(el => el.id)).toEqual([
      'rd-c1-p1', 'rd-c1-p2', 'rd-c1-p3', 'rd-iq-1', 'rd-c1-p4', 'rd-c1-p5', 'rd-c1-p6', 'rd-c1-p7', 'rd-iq-3', 'rd-c1-p8', 'rd-c1-p9', 'rd-c1-p10'
    ]);
    for (const qi of [1, 3]) {
      expect(text(btn(qi))).toBe('Ellenőrző kérdés');
      expect(btn(qi).getAttribute('aria-expanded')).toBe('false');
      expect(btn(qi).getAttribute('aria-controls')).toBe(`rd-iq-body-${qi}`);
      expect(body(qi).hidden).toBe(true);
      expect(row(qi).className).toBe('rd-iq');
      // ugyanaz a kérdéselem, mint a fejezet végén: kérdés, három válasz a próbálkozás sorrendjében
      expect(text(row(qi).querySelector(`#rd-q-${qi} .rd-q-text`))).toBe(t.questions.c1[qi].q);
      expect([...row(qi).querySelectorAll('.rd-opt')].map(b => b.textContent)).toEqual(api.quizRun().order[qi].map(oi => t.questions.c1[qi].a[oi]));
    }
    // billentyűzet: a sor gombja a bekezdés eszközei után, a következő bekezdés előtt
    const buttons = [...doc.querySelectorAll('#reader-root button')];
    const tools = [...doc.querySelectorAll('#rd-c1-p3 .rd-para-tools button')];
    expect(buttons.indexOf(btn(1))).toBe(buttons.indexOf(tools.at(-1)) + 1);
    // a fejezet végén
    expect(text($('rd-quiz-sub'))).toBe('5 kérdés, ebből 2 a szövegben');
    expect(endIds()).toEqual(['rd-q-0', 'rd-q-2', 'rd-q-4']);
    const sw = doc.querySelector('#rd-quiz .rd-iq-switch');
    expect(sw.getAttribute('role')).toBe('switch');
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(text(sw)).toBe('Kérdések olvasás közben');
    expect(text($('rd-iq-wait'))).toBe('A szövegben még 2 kérdés vár. Ugrás a kérdéshez');
    expect(text($('rd-quiz-result'))).toBe('');
    // a fejezet vége az Elolvastam: a kérdések nem tartják vissza
    expect(doc.querySelector('.rd-nav .rd-done')).not.toBeNull();
  });

  it('nyitás, válasz, összecsukás; az állapot újrarajzolás után is marad; a mentés az eszközön', async () => {
    await api.openReading(LONG);
    const t = await api.loadReadingText(LONG);
    api.toggleReadingInline(1);
    expect(btn(1).getAttribute('aria-expanded')).toBe('true');
    expect(body(1).hidden).toBe(false);
    expect(row(1).classList.contains('is-open')).toBe(true);
    expect(api.quizRun().open).toEqual([1]);
    const w = api.quizRun().order[1].find(oi => oi !== 0);
    api.answerReadingQuiz(1, w);
    expect(text(btn(1))).toBe('Ellenőrző kérdés · Nem jó');
    expect(row(1).classList.contains('is-wrong')).toBe(true);
    expect(body(1).hidden).toBe(false); // válasz után nyitva marad: látszik a visszajelzés
    expect(text(row(1).querySelector('.rd-q-fb'))).toBe(`Nem jó. A helyes válasz: ${t.questions.c1[1].a[0]}`);
    expect(doc.activeElement).toBe(row(1).querySelector('.rd-q-fb'));
    expect(row(1).querySelector('.rd-q-ref').getAttribute('onclick')).toBe('readingJump("c1", "p3", "p3")');
    expect(row(1).querySelectorAll('.rd-opt:disabled')).toHaveLength(3);
    expect(text($('rd-iq-wait'))).toBe('A szövegben még 1 kérdés vár. Ugrás a kérdéshez');
    expect(JSON.parse(localStorage.getItem(KEY))[`${LONG}/c1`].p).toEqual([null, w, null, null, null]);
    expect(rec(LONG).q).toBeUndefined();
    // összecsukható, újra kinyitható, a válasz megmarad
    api.toggleReadingInline(1);
    expect(body(1).hidden).toBe(true);
    expect(btn(1).getAttribute('aria-expanded')).toBe('false');
    expect(text(btn(1))).toBe('Ellenőrző kérdés · Nem jó');
    api.toggleReadingInline(1);
    expect(body(1).hidden).toBe(false);
    // hibás index: nem csinál semmit
    for (const qi of [9, -1, 'x', 0]) expect(api.toggleInline(qi)).toBe(false);
    // újrarajzolás (kana nézet, fordítás mindenhol): a nyitott sor nyitva, a válasz megvan
    api.setReadingScript('kana');
    api.toggleReadingTr();
    expect(body(1).hidden).toBe(false);
    expect(body(3).hidden).toBe(true);
    expect(text(btn(1))).toBe('Ellenőrző kérdés · Nem jó');
    expect(api.quizRun()).toMatchObject({ open: [1], picked: [null, w, null, null, null] });
    api.toggleReadingTr();
    api.setReadingScript('kanji');
    // újranyitva: a válasz visszajön, a sor összecsukva (a nyitottság nem mentődik)
    api.readingBack();
    await api.openReading(LONG);
    expect(api.quizRun()).toMatchObject({ open: [], picked: [null, w, null, null, null] });
    expect(text(btn(1))).toBe('Ellenőrző kérdés · Nem jó');
    expect(body(1).hidden).toBe(true);
    expect(text($('rd-iq-wait'))).toBe('A szövegben még 1 kérdés vár. Ugrás a kérdéshez');
  });

  it('Ugrás a kérdéshez: az első megválaszolatlan szövegbeli kérdéshez görget, kinyitja, a fókusz az első válaszon', async () => {
    await api.openReading(LONG);
    let calls = trackScroll(() => api.readingInlineJump());
    expect(calls.map(([el, o]) => [el.id, o])).toEqual([['rd-iq-1', { block: 'center' }]]);
    expect(body(1).hidden).toBe(false);
    expect(doc.activeElement).toBe(row(1).querySelector('.rd-opt'));
    api.answerReadingQuiz(1, 0);
    calls = trackScroll(() => api.readingInlineJump());
    expect(calls.map(([el]) => el.id)).toEqual(['rd-iq-3']);
    expect(api.quizRun().open).toEqual([1, 3]);
    expect(doc.activeElement).toBe(row(3).querySelector('.rd-opt'));
    // a kinyitott sort nem csukja be
    calls = trackScroll(() => api.readingInlineJump());
    expect(body(3).hidden).toBe(false);
    api.answerReadingQuiz(3, 0);
    expect(text($('rd-iq-wait'))).toBe('');
    expect(trackScroll(() => api.readingInlineJump())).toEqual([]); // nincs több
  });

  it('az eredmény egyetlen próbálkozás, egyszer mentve; az Újra a szövegbeli kérdéseket is újraindítja', async () => {
    await api.openReading(LONG);
    const qh = api.textMeta(LONG).ch[0].qh;
    api.toggleReadingInline(1);
    api.answerReadingQuiz(1, api.quizRun().order[1].find(oi => oi !== 0));
    api.answerReadingQuiz(0, 0);
    api.answerReadingQuiz(2, 0);
    api.answerReadingQuiz(4, 0);
    expect(rec(LONG).q).toBeUndefined();
    expect(text($('rd-quiz-result'))).toBe('');
    api.answerReadingQuiz(3, 0); // a szövegbeli kérdés az utolsó
    const res = { k: 4, n: 5, d: today, h: qh };
    expect(rec(LONG).q).toEqual({ c1: { l: res, b: res, a: { k: 4, n: 5 } } });
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(text(btn(3))).toBe('Ellenőrző kérdés · Helyes');
    expect(row(3).classList.contains('is-right')).toBe(true);
    expect(text($('rd-quiz-result'))).toBe('4 / 5 helyes válasz Újra');
    expect(text($('rd-quiz-sub'))).toBe('5 kérdés, ebből 2 a szövegben · Legutóbb: 4/5');
    expect(text($('rd-iq-wait'))).toBe('');
    for (let qi = 0; qi < 5; qi++) api.answerReadingQuiz(qi, 1);
    expect(rec(LONG).q.c1.a).toEqual({ k: 4, n: 5 });
    // a könyvtárban és a Statisztikában is egy próbálkozás
    expect(api.quizLatest(LONG)).toEqual({ k: 4, n: 5 });
    expect(api.readingSummary().quiz).toEqual({ k: 4, n: 5 });
    // Újra: a sorok összecsukva, felirat nélkül; minden kérdés újra megválaszolható
    api.restartReadingQuiz();
    expect(api.quizRun()).toMatchObject({ picked: [null, null, null, null, null], open: [], saved: false });
    for (const qi of [1, 3]) {
      expect(text(btn(qi))).toBe('Ellenőrző kérdés');
      expect(body(qi).hidden).toBe(true);
      expect(row(qi).className).toBe('rd-iq');
      expect(row(qi).querySelectorAll('.rd-opt:disabled')).toHaveLength(0);
    }
    expect(text($('rd-iq-wait'))).toBe('A szövegben még 2 kérdés vár. Ugrás a kérdéshez');
    expect(text($('rd-quiz-result'))).toBe('');
    expect(doc.activeElement).toBe(doc.querySelector('#rd-q-0 .rd-opt'));
    for (let qi = 0; qi < 5; qi++) api.answerReadingQuiz(qi, 0);
    expect(rec(LONG).q.c1).toEqual({ l: { ...res, k: 5 }, b: { ...res, k: 5 }, a: { k: 9, n: 10 } });
  });

  it('az Elolvastam a megválaszolatlan kérdésekkel is működik; a félbehagyott próbálkozás megmarad', async () => {
    await api.openReading(LONG);
    api.answerReadingQuiz(0, 0);
    api.finishReading();
    expect(rec(LONG)).toMatchObject({ s: 'done' });
    expect(rec(LONG).q).toBeUndefined();
    await api.openReading(LONG);
    expect(api.quizRun().picked).toEqual([0, null, null, null, null]);
  });
});

describe('V13.178: a Kérdések olvasás közben kapcsoló', () => {
  it('kikapcsolva minden kérdés a fejezet végén (mint a V13.177-ben); a futó próbálkozás marad; az eszközön mentődik', async () => {
    await api.openReading(LONG);
    api.toggleReadingInline(1);
    api.answerReadingQuiz(1, 0);
    const run = api.quizRun();
    const calls = trackScroll(() => api.toggleReadingInlineMode());
    const sw = doc.querySelector('#rd-quiz .rd-iq-switch');
    expect(ja().practiceOptions.reading.iq).toBe(false);
    expect(api.readingOpts().iq).toBe(false);
    expect(doc.querySelectorAll('#reader-root .rd-iq')).toHaveLength(0);
    expect(endIds()).toEqual(['rd-q-0', 'rd-q-1', 'rd-q-2', 'rd-q-3', 'rd-q-4']);
    expect(text($('rd-quiz-sub'))).toBe('5 kérdés');
    expect($('rd-iq-wait')).toBeNull();
    // a kapcsoló látszik (kikapcsolva), rajta a fókusz, a képernyőn a helyén
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(doc.activeElement).toBe(sw);
    expect(calls.map(([el, o]) => [el, o])).toEqual([[sw, { block: 'center' }]]);
    // a próbálkozás változatlan; a már megválaszolt szövegbeli kérdés a fejezet végén is megválaszolva
    expect(api.quizRun()).toEqual(run);
    expect(text(doc.querySelector('#rd-q-1 .rd-q-fb'))).toBe('Helyes.');
    api.answerReadingQuiz(3, 0);
    expect($('rd-q-3').classList.contains('is-right')).toBe(true);
    // újranyitva is kikapcsolva
    api.readingBack();
    await api.openReading(LONG);
    expect(doc.querySelectorAll('#reader-root .rd-iq')).toHaveLength(0);
    expect(api.quizRun().picked).toEqual([null, 0, null, 0, null]);
    // vissza bekapcsolva: a sorok a válaszokkal
    trackScroll(() => api.toggleReadingInlineMode());
    expect(ja().practiceOptions.reading.iq).toBe(true);
    expect(text(btn(1))).toBe('Ellenőrző kérdés · Helyes');
    expect(text(btn(3))).toBe('Ellenőrző kérdés · Helyes');
    expect(endIds()).toEqual(['rd-q-0', 'rd-q-2', 'rd-q-4']);
    expect(text($('rd-iq-wait'))).toBe('');
    expect(text($('rd-quiz-sub'))).toBe('5 kérdés, ebből 2 a szövegben');
  });

  it('csak ott látszik, ahol van szövegbeli kérdés; a hibás beállítás bekapcsoltnak számít', async () => {
    for (const id of [DIALOGUE, DIARY, LETTER, NOTICE, 'n5-ame-no-hi']) {
      await api.openReading(id);
      expect(doc.querySelector('#reader-root .rd-iq-switch'), id).toBeNull();
      expect(doc.querySelector('#reader-root .rd-iq'), id).toBeNull();
      expect(text($('rd-quiz-sub')), id).toMatch(/^\d+ kérdés$/);
      api.readingBack();
    }
    for (const bad of ['nem', 0, null, 'false']) {
      ja().practiceOptions.reading = { iq: bad };
      await api.openReading(LONG);
      expect(doc.querySelectorAll('#reader-root .rd-iq'), String(bad)).toHaveLength(2);
      api.readingBack();
    }
  });

  it('több bekezdéses válasznál a sor a tartomány utolsó bekezdése után áll', () => {
    const q = (p, extra = {}) => ({ p, q: `${p}?`, a: ['a', 'b', 'c'], ...extra });
    const t = { id: 'x-proba', questions: { c1: [q('p1'), q('p3', { to: 'p5', inline: true }), q('p6')] } };
    const parts = api.quizParts(t, 'c1');
    expect(Object.keys(parts.after)).toEqual(['p5']);
    expect(parts.after.p5).toContain('id="rd-iq-1"');
    expect(parts.end).toContain('3 kérdés, ebből 1 a szövegben');
    api.resetQuiz();
  });
});
