// Olvasmányok 2.0, 2. fázis, második adag: a három új, lektorálatlan N4-es szöveg (reading-src; a könyvtárban 2026-12-24 óta).
//  - hibátlanok, a könyvtárban vannak, és mindenhol lektorálatlannak jelöltek;
//  - a tartalmuk az, amit a docs/OLVASMANYOK-ATNEZES-N4.md jegyzőkönyve átnézett (ujjlenyomat);
//  - a fedettségük a jegyzőkönyv táblázata, az ütköző szavak (今, 立てる) nem kapnak idegen kártyát;
//  - az app megjeleníti őket, és közben a szókártyák, az ismétlés és a többi szöveg haladása nem változik.
import { beforeAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';
import { readSources } from '../tools/build-reading.mjs';
import { ALL_WORDS } from '../tools/reading-lib.mjs';
import { cardId, collisions, contentWords, knownUpToLesson, wordKinds } from '../tools/reading-cards.mjs';
import { coverage, knownIds } from '../tools/vocab-coverage.mjs';
import { kanaText, kanjiText } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const all = readSources().filter(x => x.t.format === 2); // a könyvtár tizenkét új szövege
const items = all.filter(x => x.t.id.startsWith('n4-'));
const DOC = read('docs/OLVASMANYOK-ATNEZES-N4.md');
const JOB = 'n4-hajimete-no-arubaito', MEAL = 'n4-nihon-no-shokuji', TRIP = 'n4-ryokou-no-shippai';
const text = id => items.find(x => x.t.id === id).t;
const questions = t => Object.values(t.questions).flat();
const wait = ms => new Promise(r => setTimeout(r, ms));

describe('a három szöveg', () => {
  it('hibátlan, N4-es, saját, lektorálatlan; három nyelvtani megjegyzés, négy vagy öt kérdés, mindegyikhez magyarázat', () => {
    expect(items.map(x => [x.t.id, x.t.type, x.t.topic, questions(x.t).length, x.check.errors])).toEqual([[JOB, 'story', 'work', 4, []], [MEAL, 'article', 'food', 5, []], [TRIP, 'story', 'travel', 5, []]]);
    for (const { t } of items) {
      expect(t).toMatchObject({ format: 2, jlpt: 'N4', origin: 'own', review: 'none' });
      expect(t.chapters.length).toBe(1);
      for (const q of questions(t)) { expect(q.a.length).toBe(3); expect(new Set(q.a).size).toBe(3); expect(q.why).toMatch(/「.+」/); }
      expect(Object.values(t.notes).flat().length).toBe(3);
    }
  });

  it('a helyes válasz nem árulja el magát a hosszával: legfeljebb a kérdések harmadánál a leghosszabb', () => {
    const qs = items.flatMap(x => questions(x.t));
    const longest = qs.filter(q => q.a.slice(1).every(a => a.length < q.a[0].length));
    expect(qs.length).toBe(14);
    expect(longest.length).toBeLessThanOrEqual(qs.length / 3);
  });

  it('a könyvtárban van: az indexben lektorálatlan jelöléssel, a reading/ mappában a forrásból épített JSON-nal; az előtöltésben nincs', () => {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext(read('reading_index.js') + '\nthis.I = READING_INDEX;', ctx);
    expect(ctx.I.length).toBe(18);
    for (const { t, text: json } of items) {
      expect(ctx.I.filter(x => x.id === t.id).map(x => [x.jlpt, x.review])).toEqual([['N4', 'none']]);
      expect(read(`reading/${t.id}.json`), t.id).toBe(json);
      expect(existsSync(path.join(ROOT, 'olvasmanyok-2/src', items.find(x => x.t === t).file)), t.id).toBe(false);
      for (const f of ['sw.js', 'index.html']) expect(read(f).includes(t.id)).toBe(false);
    }
  });

  it('a tartalom az, amit a jegyzőkönyv átnézett: bármelyik változás új átnézést kér', () => {
    for (const x of items) expect(DOC, x.t.id).toContain(`| \`${x.t.id}\` | \`${createHash('sha256').update(x.text).digest('hex').slice(0, 12)}\` |`);
  });

  it('a kandzsi és a kana nézet ugyanaz a mondat: a kandzsi nélküli részek betűre egyeznek', () => {
    for (const { t } of items) for (const p of t.chapters[0].paras) {
      const pattern = kanjiText(p.w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[一-龯々]+/g, '[ぁ-ん]+');
      expect(kanaText(p.w, new Set()).replace(/ /g, ''), `${t.id} ${p.id}`).toMatch(new RegExp(`^${pattern}$`));
    }
  });
});

describe('szókártyák és fedettség', () => {
  it('leckénként haladó mintatanulók: a jegyzőkönyv táblázata', () => {
    const every = new Set(ALL_WORDS.map(w => cardId(w.kana)));
    const row = t => [...[6, 12, 24, 48].map(l => knownUpToLesson(l)), every].map(known => { const c = coverage(contentWords(t), known); return `${c.percent} / ${c.uniquePercent}`; });
    for (const { t } of items) expect(DOC, t.id).toContain(`| ${t.titleHu} | ${row(t).join(' | ')} |`);
  });

  it('a különböző szavak száma az ellenőrzőé: a 立てる ragozott alakjai egy szónak számítanak', () => {
    for (const x of all) expect(contentWords(x.t).length, x.t.id).toBe(Number(/(\d+) különböző tartalmi szó/.exec(x.check.notes.join())[1]));
    const forms = new Set(wordKinds(text(MEAL)).filter(w => w.lemma === 'たてる').map(w => w.form));
    expect(forms.size).toBeGreaterThan(1);
    expect(contentWords(text(MEAL)).filter(w => w.key.startsWith('たてる')).map(w => [w.id, w.n])).toEqual([[null, wordKinds(text(MEAL)).filter(w => w.lemma === 'たてる').length]]);
  });

  it('a 今 nem kapja meg a nappali, a 立てる az épít kártyáját: ezért mindig ismeretlenek', () => {
    const blocked = items.flatMap(x => collisions(x.t).filter(c => c.kind === 'blocked').map(c => `${x.t.id} ${c.lemma}`));
    expect(blocked.sort()).toEqual([`${MEAL} いま`, `${MEAL} たてる`, `${TRIP} いま`].sort());
    for (const [id, lemma] of [[MEAL, 'いま'], [MEAL, 'たてる'], [TRIP, 'いま']]) {
      const hits = wordKinds(text(id)).filter(w => w.lemma === lemma);
      expect(hits.length, `${id} ${lemma}`).toBeGreaterThan(0);
      expect(hits.every(w => w.kind === 'gloss' && w.id === null), `${id} ${lemma}`).toBe(true);
    }
  });
});

describe('az appban', () => {
  let api, win, $;
  beforeAll(async () => {
    ({ api, win } = await bootApp());
    $ = s => document.querySelector(s);
    for (let i = 0; i < 200 && !win.appData.japanese.words.length; i++) await wait(10);
  }, 30000);
  const open = async id => { win.setMode('reading'); await win.openReading(id); };

  it('a könyvtár tizennyolc szövege között; megnyitva a teljes szöveg, kandzsival és kanával, a végén minden kérdés', async () => {
    win.setMode('reading');
    expect(document.querySelectorAll('#reading-home .rd-row').length).toBe(18);
    for (const { t } of items) {
      await open(t.id);
      for (const p of t.chapters[0].paras) {
        win.setReadingScript('kanji');
        expect($(`#rd-c1-${p.id} .rd-ja`).textContent.replace(/\s/g, ''), `${t.id} ${p.id}`).toBe(kanjiText(p.w));
        win.setReadingScript('kana');
        expect($(`#rd-c1-${p.id} .rd-ja`).textContent.replace(/\s/g, ''), `${t.id} ${p.id} kana`).toBe(kanaText(p.w, new Set()).replace(/ /g, ''));
      }
      win.setReadingScript('kanji');
      expect(document.querySelectorAll('#rd-quiz .rd-q').length).toBe(questions(t).length);
    }
  });

  it('a szólap minden szónál jelentést ad, a több jelentésűeknél a szövegbelit', async () => {
    const bad = [];
    for (const { t } of items) {
      await open(t.id);
      for (const p of t.chapters[0].paras) for (const el of document.querySelectorAll(`#rd-c1-${p.id} .rd-w`)) {
        el.click();
        const hu = $('#rd-word-body')?.textContent.replace(/\s+/g, ' ').trim() || '';
        if (!$('#rd-word-modal').classList.contains('open') || hu.length < 3 || /undefined|null|NaN/.test(hu)) bad.push(`${t.id} ${p.id} ${el.textContent}: ${hu}`);
        win.closeReadingWord();
      }
    }
    expect(bad).toEqual([]);
    const meaning = async (id, para, word, part = '#rd-word-body .wi-meaning') => {
      await open(id);
      [...document.querySelectorAll(`#rd-c1-${para} .rd-w`)].find(e => e.textContent.replace(/\s/g, '') === word).click();
      const s = $(part).textContent.replace(/\s+/g, ' ');
      win.closeReadingWord();
      return s;
    };
    expect(await meaning(JOB, 'p6', 'たくや')).toContain('Takuja (férfinév)');
    expect(await meaning(JOB, 'p6', 'わってしまいました')).toContain('eltör');
    expect(await meaning(MEAL, 'p2', '飲む')).toMatch(/^iszik/);
    expect(await meaning(MEAL, 'p3', 'はし')).toMatch(/pálcika/);
    expect(await meaning(MEAL, 'p3', 'はし')).not.toMatch(/híd/);
    expect(await meaning(MEAL, 'p3', '立ててはいけません')).toMatch(/beleállít/);
    expect(await meaning(MEAL, 'p6', '今')).toContain('most');
    expect(await meaning(TRIP, 'p3', 'もどる')).toContain('visszatér');
    expect(await meaning(TRIP, 'p5', 'とれませんでした')).toContain('fényképet készít');
    expect(await meaning(TRIP, 'p6', '今')).not.toContain('nappali');
    expect(await meaning(TRIP, 'p3', 'ほうこう')).toContain('irány');
    expect(await meaning(TRIP, 'p3', '切れていました', '#rd-word-body')).toContain('Itt: でんちがきれる: lemerül'); // a kártyán: elszakad
  });

  it('végigolvasva és megválaszolva csak a saját eredményük mentődik: a kártyák, az ismétlés és a többi szöveg állása változatlan', async () => {
    const ja = win.appData.japanese;
    ja.words.forEach((w, i) => { if (i % 4 === 0) { w.stats.practiceLearnedAt = '2026-09-01'; w.stats.srs = { due: '2026-10-05', s: 5, d: 5, last: '2026-09-01', reps: 1, lapses: 0 }; } });
    ja.globalStats.reading = { texts: { 'n5-ame-no-hi': { s: 'done', n: 1, q: { c1: { l: { k: 2, n: 3 }, b: { k: 3, n: 3 }, a: { k: 5, n: 6 } } } } } };
    const others = () => { const { reading, ...rest } = ja.globalStats; return JSON.stringify([ja.words, rest, reading.texts['n5-ame-no-hi']]); };
    const before = others();
    const percent = t => coverage(contentWords(t), knownIds(ja.words, w => cardId(w.en), api.isLearnedWord)).percent;
    const cov = items.map(x => percent(x.t));
    for (const { t } of items) {
      const n = questions(t).length;
      await open(t.id);
      for (let i = 0; i < n; i++) api.answerReadingQuiz(i, 0); // a jsdomban az onclick szövege nem fut: a kattintás a böngészős próbáé (3i)
      expect($('#rd-quiz-result').textContent).toContain(`${n} / ${n}`);
      api.finishReading();
      await wait(20);
      expect(ja.globalStats.reading.texts[t.id]).toMatchObject({ s: 'done', q: { c1: { l: { k: n, n } } } });
    }
    expect(others()).toBe(before);
    expect(items.map(x => percent(x.t))).toEqual(cov); // az elolvasás önmagában nem tesz szót ismertté
  });
});
