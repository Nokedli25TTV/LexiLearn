// Spanyol tanulás az első 144 szóval, végig a valódi képernyőkön: napi adag → gyakorlás → megtanult → ismétlés, mindkét irányban;
// a válasz utáni jelzések, az ékezetgombok, a rossz válaszok és a szólap. (A válaszellenőrző szabályai: tests/unit/answer-spanish.test.js)
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootSpanish, coreKeys, openSpanish, wait } from './harness/spanish.js';

const TODAY = '2026-09-29';
let api, win, es, doc;
const $ = id => doc.getElementById(id);
const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
const word = en => es.words.find(w => w.en === en);
const area = () => $('question-area');
// Egy kör a megadott szavakkal, a megadott irányban és típussal
const practice = (type, direction, ...list) => {
  Object.assign(es.practiceOptions, { type, count: 'all', order: 'az' });
  es.direction = direction;
  es.selectedIds = new Set(list.map(en => word(en).id));
  win.startPractice();
};
const leave = () => { es.practice = null; win.appData.japanese.practice = null; win.showScreen('home'); };
const type = (en, answer) => { $('hardcore-input').value = answer; win.checkHardcoreAnswer(word(en).id); return text($('hardcore-feedback')); };

beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  ({ api, win, es } = await bootSpanish({ cloud: false }));
  doc = win.document;
  await openSpanish(api);
}, 60000);

describe('napi adag', () => {
  it('az első lecke szavaival indul, a kártyán kiejtés, alakok és példa; a Tudom elkezdi a szót, kártyát nem ad', () => {
    expect(api.getNewWordPool().slice(0, 3).map(w => w.lesson)).toEqual([1, 1, 1]);
    win.startLearnSession();
    const p = es.practice, first = es.words.find(w => w.id === p.queue[0]);
    expect(first.en).toBe('hola');
    expect(doc.querySelector('.learn-front .learn-word[lang="es"]').textContent).toBe('hola');
    expect(text(doc.querySelector('.learn-front'))).not.toContain('szia'); // elöl nincs válasz
    const back = doc.querySelector('.learn-back');
    expect(text(back)).toContain('szia');
    expect(back.querySelector('[lang="es-fonipa"]').textContent).toBe(first.ipa);
    expect(text(back.querySelector('.learn-example'))).toContain(first.ex.hu);
    expect(back.querySelector('.learn-example [lang="es"] .fc-highlight')).not.toBeNull();
    const n = p.batchIds.length;
    for (let i = 0; i < n; i++) api.resolveLearnCard(true);
    expect(es.words.filter(w => w.stats.introducedAt === TODAY)).toHaveLength(n);
    expect(es.words.filter(w => w.stats.srs || w.stats.learnedAt)).toEqual([]);
    expect(api.getTodayWords()).toHaveLength(n);
  });

  it('a főnév hátoldalán a többes szám, a párosnál a nőnemű alak is ott van', () => {
    es.practice = null;
    const show = en => { es.practice = { type: 'learn', queue: [word(en).id], batchIds: [word(en).id], learnedIds: [], againIds: [] }; api.showLearnCard(); return text(doc.querySelector('.learn-back .es-forms')); };
    expect(show('la mesa')).toBe('többes számban las mesas');
    expect(show('el amigo')).toBe('nőnemben la amiga, többes számban los amigos');
    expect(show('hola')).toBe('');
  });
});

describe('minden szó minden kártyán', () => {
  it('egyik szó egyik felülete sem hiányos (undefined, [object, üres jelölés)', () => {
    const bad = [];
    const look = (where, w, el) => { if (/undefined|\[object|lang=""|NaN/.test(el.innerHTML) || /\bnull\b/.test(el.textContent)) bad.push(`${where}: ${w.en}`); };
    es.words.forEach(w => {
      es.practice = { type: 'learn', queue: [w.id], batchIds: [w.id], learnedIds: [], againIds: [] };
      api.showLearnCard();
      look('új szó', w, area());
      if (!area().querySelector('.learn-example .fc-highlight')) bad.push(`a példában nincs kiemelve: ${w.en}`);
      for (const direction of ['en-hu', 'hu-en']) for (const t of ['classic', 'hardcore', 'flashcard3d', 'listening']) {
        practice(t, direction, w.en);
        look(`${t} ${direction}`, w, area());
      }
      win.openWordInfo(w.id);
      look('szólap', w, $('word-info-body'));
      if (!text($('word-info-body')).includes(w.hu)) bad.push(`szólap jelentés: ${w.en}`);
      win.closeWordInfo();
    });
    leave();
    expect(bad).toEqual([]);
  }, 60000);

  it('négy különböző lehetőség van, és a rossz válasz egyike sem jó: nincs közös jelentés, sem más szó ugyanarra', () => {
    const bad = [], byHu = hu => es.words.find(w => w.hu === hu), byEn = en => word(en);
    const parts = w => w.hu.split(/[,;]/).map(s => s.replace(/\(.*?\)/g, '').trim());
    for (const w of es.words) for (const enHu of [true, false]) for (let k = 0; k < 3; k++) {
      const list = api.getSmartDistractors(w, 3, enHu), all = [enHu ? w.hu : w.en, ...list];
      if (new Set(all).size !== 4) bad.push(`${w.en}: ${all.join(' | ')}`);
      list.map(enHu ? byHu : byEn).forEach(o => {
        if (parts(o).some(m => parts(w).includes(m)) || [w, o].some((x, i, xs) => (x.alt || []).some(a => a.w === xs[1 - i].en))) bad.push(`${w.en} helyett ${o.en} is jó`);
      });
    }
    expect(bad).toEqual([]);
    // Főnév mellett csak főnév: a névelő nem árulja el a választ
    expect(new Set(api.getSmartDistractors(word('la mesa'), 3, false).map(en => word(en).pos))).toEqual(new Set(['n']));
  });

  it('hallásnál az azonos hangzású szó nem lehet rossz válasz, és a válasz után a szó a kiejtésével látszik', () => {
    practice('listening', 'en-hu', 'la mesa');
    expect(text(area())).toContain('HALLÁS · SPANYOL → MAGYAR');
    expect(text(area())).not.toContain('mesa');
    api.checkAnswer(null, null, 'asztal');
    expect(text($('listen-word'))).toBe('la mesa/ˈme.sa/');
    expect($('listen-word').querySelector('.listen-src').getAttribute('lang')).toBe('es');
  });
});

describe('gépelős gyakorlás', () => {
  it('magyar → spanyol: spanyol mező javítás nélkül, fölötte a hét betű; a gombok a kurzorhoz írnak', () => {
    practice('hardcore', 'hu-en', 'el año');
    const input = $('hardcore-input');
    expect(['lang', 'autocorrect', 'autocapitalize', 'spellcheck', 'autocomplete', 'placeholder'].map(a => input.getAttribute(a))).toEqual(['es', 'off', 'off', 'false', 'off', 'Gépeld be spanyolul...']);
    const keys = [...doc.querySelectorAll('.es-keys .es-key')];
    expect(keys.map(b => b.textContent)).toEqual(['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ']);
    expect(keys.every(b => b.type === 'button')).toBe(true);
    expect(doc.querySelector('.es-keys').getAttribute('aria-label')).toBe('Spanyol betűk');
    expect(doc.querySelector('.es-keys').compareDocumentPosition(input) & 4).toBe(4); // a mező fölött
    input.value = 'el ao';
    input.setSelectionRange(4, 4);
    win.typeSpanishLetter('ñ');
    expect([input.value, input.selectionStart]).toEqual(['el año', 5]);
    win.typeSpanishLetter('<'); // csak a hét betű
    expect(input.value).toBe('el año');
    expect(type('el año', input.value)).toBe('Helyes el año');
    expect(keys.every(b => b.disabled)).toBe(true);
    win.typeSpanishLetter('á'); // a válasz után már nem ír
    expect(input.value).toBe('el año');
  });

  it.each([
    ['el bolígrafo', 'el boligrafo', true, 'Elfogadva. Ékezettel: el bolígrafo.'],
    ['la mesa', 'mesa', true, 'Elfogadva. Névelővel: la mesa.'],
    ['la mesa', 'el mesa', false, 'A szó jó, a névelője la.'],
    ['el ordenador', 'la computadora', true, 'Latin-Amerikában így mondják. Spanyolországban: el ordenador.'],
    ['tener', 'tengo', false, 'Ez ragozott alak. A szótári alak: tener.'],
    ['la mesa', 'las mesas', false, 'Ez a többes szám. Egyes számban: la mesa.'],
    ['doce', 'dos', false, 'Másik szó: dos. Jelentése: kettő, két.']
  ])('%s, beírva: %s', (en, answer, ok, verdict) => {
    const before = word(en).stats.totalCorrect;
    practice('hardcore', 'hu-en', en);
    const said = type(en, answer);
    expect(said).toContain(verdict);
    expect(said.startsWith('A helyes válasz:')).toBe(!ok);
    if (ok) expect(said.split(en).length - 1, 'a kártya alakja egyszer áll ott').toBe(1);
    expect(word(en).stats.totalCorrect - before).toBe(ok ? 1 : 0);
    expect(doc.querySelector('#hardcore-feedback [lang="es"]')).not.toBeNull();
  });

  it('feladásnál csak a helyes válasz látszik, értékelés nélkül', () => {
    practice('hardcore', 'hu-en', 'la mesa');
    api.revealHardcoreAnswer(word('la mesa').id);
    expect(text($('hardcore-feedback'))).toMatch(/^A helyes válasz:la mesa/);
    expect(text($('hardcore-feedback'))).not.toContain('Nem ez volt');
  });

  it('spanyol → magyar: egy tanult másik szó jelentése nem elírás, és nincsenek ékezetgombok', () => {
    practice('hardcore', 'en-hu', 'once');
    expect(doc.querySelector('.es-keys')).toBeNull();
    expect(doc.querySelector('.q-word').getAttribute('lang')).toBe('es');
    expect(type('once', 'tizennégy')).toMatch(/^A helyes válasz:tizenegy/);
    practice('hardcore', 'en-hu', 'once');
    expect(type('once', 'tizenegi')).toMatch(/^Helyes/);
  });

  it('a beírt szöveg sehol sem kerül HTML-ként az oldalra', () => {
    practice('hardcore', 'hu-en', 'la mesa');
    type('la mesa', '<img src=x onerror=alert(1)>');
    expect(area().querySelector('img')).toBeNull();
  });
});

describe('megtanulás és ismétlés', () => {
  it('öt egymás utáni jó válasz után megtanult, és kártyát kap; a kör vége nem beszél JLPT-ről', () => {
    const w = word('la mesa');
    Object.assign(w.stats, { streak: 4 });
    practice('classic', 'en-hu', 'la mesa');
    api.checkAnswer(null, 'asztal', 'asztal');
    expect(api.isLearnedWord(w)).toBe(true);
    expect(w.stats.srs?.due).toBeTruthy();
    es.practice.currentIdx = 1;
    api.showRoundEnd();
    expect(text($('screen-round-end'))).toContain('1 új megtanult szó');
    expect(text($('screen-round-end'))).not.toMatch(/JLPT|Dekiru/);
  });

  describe('ismétlés', () => {
    const card = () => ({ due: TODAY, s: 9, d: 5, last: '2026-09-20', reps: 3, lapses: 0 });
    beforeEach(() => {
      es.words.forEach(w => { delete w.stats.srs; delete w.stats.srsRev; });
      es.globalStats.reviewStyle = 'type';
    });
    const review = (en, { rev = false, style = 'type' } = {}) => {
      const w = word(en);
      Object.assign(w.stats, { streak: 5, totalCorrect: 5, learnedAt: '2026-09-10', srs: { ...card(), ...(rev ? { due: '2026-10-20', last: '2026-09-27' } : {}) } });
      if (rev) w.stats.srsRev = card();
      es.globalStats.reviewStyle = style;
      win.startReviewSession();
      return w;
    };
    const answer = value => { $('review-input').value = value; win.submitReviewAnswer(); return text($('review-verdict')); };

    it('spanyol → magyar, gépelve: hibatűrő, és a kártya a kiejtéssel fordul meg', () => {
      review('la mesa');
      expect(doc.querySelector('.es-keys')).toBeNull();
      expect($('review-input').getAttribute('lang')).toBeNull();
      expect(answer('asztal')).toBe('Helyes.');
      expect(text(doc.querySelector('.learn-back'))).toContain('/ˈme.sa/');
      win.rateReview(3);
      expect(word('la mesa').stats.srs).toMatchObject({ reps: 4, last: TODAY });
    });

    it('választva: négy lehetőség, a rossz után a helyes kiemelve', () => {
      review('la mesa', { style: 'choice' });
      expect(doc.querySelectorAll('.review-options .opt-btn')).toHaveLength(4);
      win.pickReviewOption(es.practice.card.correct);
      expect(text($('review-verdict'))).toBe('Helyes.');
    });

    it.each([
      ['la mesa', 'pass', 'Helyes.'],
      ['una mesa', 'pass', 'Elfogadva. Határozott névelővel: la mesa.'],
      ['el mesa', 'miss', 'A szó jó, a névelője la.'],
      ['valami', 'miss', 'Nem ez volt. A helyes válasz a kártyán.'],
      ['silla', 'miss', 'Másik szó: silla. Jelentése: szék. A helyes válasz a kártyán.']
    ])('magyar → spanyol, beírva: %s', (typed, result, verdict) => {
      review('la mesa', { rev: true });
      expect(text(doc.querySelector('.review-card .learn-front'))).toBe('Magyar → spanyolasztal');
      expect(doc.querySelectorAll('.review-ask .es-key')).toHaveLength(7);
      expect([$('review-input').getAttribute('lang'), $('review-input').placeholder]).toEqual(['es', 'Spanyolul']);
      expect(answer(typed)).toBe(verdict);
      expect(es.practice.card.answer).toBe(result);
      const form = $('review-verdict').querySelector('b');
      if (form) expect(form.getAttribute('lang')).toBe('es');
    });

    it('az „Elírás volt, tudtam” a spanyolnál is felülbírálja a hibásat', () => {
      review('la mesa', { rev: true });
      answer('valami');
      win.acceptReviewAnswer();
      expect([es.practice.card.answer, text($('review-verdict'))]).toEqual(['pass', 'Elfogadva.']);
      win.rateReview(3);
      expect(word('la mesa').stats.srsRev.reps).toBe(4);
    });
  });
});

describe('szólap', () => {
  it('ige: a hat jelen idejű alak, a vonzat és a megjegyzés', () => {
    win.openWordInfo(word('ser').id);
    const body = $('word-info-body');
    expect([...body.querySelectorAll('.wi-label')].map(text)).toEqual(['Használat', 'Jelen idő', 'Példa']);
    expect([...body.querySelectorAll('.es-rows dd')].map(text)).toEqual(['soy', 'eres', 'es', 'somos', 'sois', 'son']);
    expect([...body.querySelectorAll('.wi-chip')].map(text)).toEqual(['Ige', 'Rendhagyó', 'Témakör: bemutatkozás, család, emberek', 'A1 · Spanyol 2. lecke', 'Lektorálatlan']);
    expect(text(body)).toContain('ser de + hely');
    win.closeWordInfo();
  });

  it('főnév: nem, nőnemű pár a saját jelentésével, regionális szavak az országgal', () => {
    win.openWordInfo(word('el señor').id);
    expect(text($('word-info-body').querySelector('.es-rows'))).toBe('Nőnembenla señora = hölgy, asszonyTöbbes számbanlos señores');
    win.openWordInfo(word('el ordenador').id);
    expect(text($('word-info-body').querySelector('.wi-chip'))).toBe('Főnév, hímnem');
    expect([...$('word-info-body').querySelectorAll('.wi-sec')].map(text).find(t => t.startsWith('Más szóval'))).toBe('Más szóvalLatin-Amerikala computadoraChile, Kolumbiael computador');
    win.closeWordInfo();
  });

  it('hibás választás után a két szó egymás mellett, spanyol jelöléssel', () => {
    practice('classic', 'en-hu', 'la mesa');
    api.checkAnswer(null, 'szék', 'asztal');
    const other = $('miss-note').querySelector('b[lang]');
    expect([other.getAttribute('lang'), other.textContent]).toEqual(['es', 'la silla']);
  });
});

describe('keresés és a többi nyelv', () => {
  it('a szólistában ékezet és ñ nélkül is megtalálható a szó', () => {
    const found = s => { es.filters.search = s; const r = es.words.filter(w => api.wordMatchesFilters(w)).map(w => w.en); es.filters.search = ''; return r; };
    expect(found('boligrafo')).toEqual(['el bolígrafo']);
    expect(found('ano')).toContain('el año');
    expect(found('asztal')).toEqual(['la mesa']);
  });

  it('a spanyol tanulás a japán és angol tárhoz nem nyúlt; ott a feliratok és a típusok a régiek', async () => {
    const core = coreKeys(win);
    await win.saveWords();
    await win.saveStats();
    expect(coreKeys(win)).toEqual(core);
    api.setMode('japanese');
    expect(api.practiceTypesFor('japanese').map(t => t.value)).toEqual(['classic', 'hardcore', 'sentenceFill', 'flashcard3d', 'listening', 'sentenceBuild']);
    expect(api.practiceTypesFor('english').map(t => t.value)).toEqual(['classic', 'hardcore', 'sentenceFill', 'flashcard3d', 'listening', 'sentenceBuild']);
    expect(api.practiceTypesFor('kanji').map(t => t.value)).toEqual(['classic', 'hardcore', 'sentenceFill', 'flashcard3d', 'writing']);
    expect([api.optionAttrs('table'), api.optionAttrs('asztal', '')]).toEqual(['class="opt-btn"', 'class="opt-btn"']);
    const { japanese: ja, english: en } = win.appData;
    // Minden beépített szónak van szövege: a szűrés náluk semmit sem hagy ki
    expect([ja, en, win.appData.kanji, win.appData.radicals].flatMap(d => d.words).filter(w => !api.hasText(w))).toEqual([]);
    ja.direction = 'hu-en';
    Object.assign(ja.practiceOptions, { type: 'hardcore', count: 'all' });
    ja.selectedIds = new Set([ja.words[0].id]);
    win.startPractice();
    expect($('hardcore-input').placeholder).toBe('Gépeld be japánul vagy romajival...');
    expect([$('hardcore-input').getAttribute('lang'), doc.querySelector('.es-keys')]).toEqual([null, null]);
    leave();
    await wait(10);
  });
});
