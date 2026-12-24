// Olvasmányok 2.0, 2. fázis, harmadik adag: a hat új, lektorálatlan N3-as szöveg (reading-src; a könyvtárban 2026-12-24 óta).
//  - hibátlanok, a könyvtárban vannak, és mindenhol lektorálatlannak jelöltek;
//  - tényleg N3-asak: N3-as szókártyák, az N3 nyelvtan pontjai, a nehezebb kandzsi fölött állandó furigana (ruby lista);
//  - a tartalmuk az, amit a docs/OLVASMANYOK-ATNEZES-N3.md jegyzőkönyve átnézett (ujjlenyomat), a fedettségük a táblázata;
//  - a valódi szövegbe ültetett hibákat az ellenőrző jelzi;
//  - az app megjeleníti őket (fejezetek, beszélők, szövegbeli kérdések), és közben a szókártyák, az
//    ismétlés és a többi szöveg haladása nem változik.
import { beforeAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';
import { readSources } from '../tools/build-reading.mjs';
import { ALL_WORDS, GRAMMAR, PHRASES, checkText, extraJson, parseExtra, parseNote, textJson } from '../tools/reading-lib.mjs';
import { cardId, collisions, contentWords, knownUpToLesson, wordKinds } from '../tools/reading-cards.mjs';
import { coverage, knownIds } from '../tools/vocab-coverage.mjs';
import { isWord, kanaText, kanjiText, kanjiView, surf } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const all = readSources().filter(x => x.t.format === 2); // a könyvtár tizenkét új szövege
const items = all.filter(x => x.t.id.startsWith('n3-'));
const DOC = read('docs/OLVASMANYOK-ATNEZES-N3.md');
const WORK = 'n3-nihon-no-hatarakikata', SNS = 'n3-sns-to-wakamono', TOWN = 'n3-machi-no-mirai', TOURISM = 'n3-kankouchi-no-henka', AI = 'n3-ai-to-watashitachi', STORY = 'n3-chiisana-ketsudan';
const FILES = { [WORK]: '18-n3-hatarakikata', [SNS]: '19-n3-sns', [TOWN]: '20-n3-machi', [TOURISM]: '21-n3-kankouchi', [AI]: '22-n3-ai', [STORY]: '23-n3-ketsudan' };
const text = id => items.find(x => x.t.id === id).t;
const questions = t => Object.values(t.questions).flat();
const notes = t => Object.values(t.notes).flat();
const paras = t => t.chapters.flatMap(c => c.paras.map(p => ({ c: c.id, ...p })));
const wait = ms => new Promise(r => setTimeout(r, ms));
// Az elem szövege az állandó furigana olvasatai nélkül (üres, ha nincs ilyen elem)
const plain = el => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent.replace(/\s/g, ''); };

describe('a hat szöveg', () => {
  it('hibátlan, N3-as, saját, lektorálatlan; a műfaj, a fejezetek, a kérdések és a megjegyzések száma', () => {
    expect(items.map(x => [x.t.id, x.t.type, x.t.topic, x.t.chapters.length, questions(x.t).length, notes(x.t).length, x.check.errors])).toEqual([
      [WORK, 'article', 'work', 1, 6, 4, []], [SNS, 'diary', 'society', 4, 8, 4, []], [TOWN, 'news', 'society', 1, 5, 4, []],
      [TOURISM, 'article', 'travel', 1, 6, 4, []], [AI, 'dialogue', 'society', 1, 6, 5, []], [STORY, 'serial', 'daily', 3, 7, 5, []]]);
    for (const { t, check } of items) {
      expect(t).toMatchObject({ format: 2, jlpt: 'N3', origin: 'own', review: 'none' });
      expect(check.words).toBeGreaterThanOrEqual(200);
      expect(check.words).toBeLessThanOrEqual(350);
      for (const q of questions(t)) { expect(q.a.length).toBe(3); expect(new Set(q.a).size).toBe(3); expect(q.why).toMatch(/「.+」/); }
    }
  });

  it('tényleg N3-as: legalább 12 különböző N3-as szó, és szövegenként legalább két megjegyzés az N3 nyelvtanról', () => {
    for (const { t, check } of items) {
      expect(Number(/N3-as szó: (\d+)/.exec(check.notes.join())[1]), t.id).toBeGreaterThanOrEqual(12);
      expect(notes(t).filter(n => n.refs.some(r => GRAMMAR.has(r.unit))).length, t.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('a helyes válasz nem árulja el magát a hosszával: legfeljebb a kérdések harmadánál a leghosszabb, és ugyanennyinél a legrövidebb', () => {
    const qs = items.flatMap(x => questions(x.t));
    expect(qs.length).toBe(38);
    expect(qs.filter(q => q.a.slice(1).every(a => a.length < q.a[0].length)).length).toBeLessThanOrEqual(qs.length / 3);
    expect(qs.filter(q => q.a.slice(1).every(a => a.length > q.a[0].length)).length).toBeLessThanOrEqual(qs.length / 3);
  });

  it('a könyvtárban van: az indexben lektorálatlan jelöléssel, a reading/ mappában a forrásból épített JSON-nal; az előtöltésben nincs', () => {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext(read('reading_index.js') + '\nthis.I = READING_INDEX;', ctx);
    expect(ctx.I.length).toBe(18);
    for (const { t, text: json } of items) {
      expect(ctx.I.filter(x => x.id === t.id).map(x => [x.jlpt, x.review])).toEqual([['N3', 'none']]);
      expect(read(`reading/${t.id}.json`), t.id).toBe(json);
      expect(existsSync(path.join(ROOT, 'olvasmanyok-2/src', items.find(x => x.t === t).file)), t.id).toBe(false);
      for (const f of ['sw.js', 'index.html']) expect(read(f).includes(t.id)).toBe(false);
    }
  });

  it('a tartalom az, amit a jegyzőkönyv átnézett: bármelyik változás új átnézést kér', () => {
    for (const x of items) expect(DOC, x.t.id).toContain(`| \`${x.t.id}\` | \`${createHash('sha256').update(x.text).digest('hex').slice(0, 12)}\` |`);
  });

  it('a kandzsi és a kana nézet ugyanaz a mondat: a kandzsi nélküli részek betűre egyeznek', () => {
    for (const { t } of items) for (const p of paras(t)) {
      const pattern = kanjiText(p.w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[一-龯々]+/g, '[ぁ-ん]+');
      expect(kanaText(p.w, new Set()).replace(/ /g, ''), `${t.id} ${p.c}/${p.id}`).toMatch(new RegExp(`^${pattern}$`));
    }
  });
});

describe('állandó furigana (D3)', () => {
  it('a ruby lista a kandzsiadatból külön kiszámolva is ugyanaz: minden N2-es, N1-es vagy listán kívüli kandzsi és minden név', () => {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext(read('kanji_data.js') + '\n;this.K = KANJI_DATA;', ctx);
    const level = new Map(ctx.K.map(k => [k.kanji, k.jlpt]));
    expect(level.size).toBeGreaterThan(1500);
    const hard = c => !['N5', 'N4', 'N3'].includes(level.get(c));
    for (const { t } of items) {
      const names = new Set([...(t.names || []), ...(t.cast || []).map(c => kanjiView(c.name))]);
      const want = new Set((t.cast || []).map(c => c.name));
      for (const p of paras(t)) for (const u of p.w) {
        if (!isWord(u)) continue;
        for (const [whole, kanji] of surf(u).matchAll(/([一-龯々]+)\[[ぁ-ん]+\]/g)) if (names.has(kanjiView(surf(u))) || [...kanji].some(hard)) want.add(whole);
      }
      expect([...t.ruby].sort(), t.id).toEqual([...want].sort());
      // a címekben nincs furigana, ezért ott nem állhat nehezebb kandzsi
      for (const s of [t.title, ...t.chapters.map(c => c.title || '')]) for (const c of s.replace(/\[[^\]]*\]/g, '')) if (/[一-龯]/.test(c)) expect(hard(c), `${t.id} cím: ${c}`).toBe(false);
    }
    expect(text(WORK).ruby).toContain('上司[じょうし]');
    expect(text(TOWN).ruby).toEqual(expect.arrayContaining(['月野町[つきのまち]', '森[もり]', '工房[こうぼう]']));
    expect(text(AI).ruby).toEqual(expect.arrayContaining(['佐藤[さとう]', '木村[きむら]']));
  });

  it('az N5-ös és N4-es szövegekben nincs ruby lista', () => {
    for (const { t } of readSources().filter(x => !x.t.id.startsWith('n3-'))) expect(t).not.toHaveProperty('ruby');
  });
});

describe('a valódi szövegekbe ültetett hibák', () => {
  const problems = (id, edit = s => s, editExtra = s => s) => {
    const t = textJson(parseNote(edit(read(`reading-src/${FILES[id]}.txt`))));
    const errors = [...checkText(t).errors];
    try { errors.push(...extraJson(t, parseExtra(editExtra(read(`reading-src/extra/${FILES[id]}.txt`)))).errors); } catch (e) { errors.push(e.message); }
    return errors.join('\n');
  };
  const swap = (from, to) => s => { expect(s.includes(from), `nincs a forrásban: ${from}`).toBe(true); return s.replace(from, to); };

  it('hiba nélkül üres a lista', () => { for (const id of Object.keys(FILES)) expect(problems(id), id).toBe(''); });

  it.each([
    ['szint fölötti kandzsi a címben', WORK, '@title 日本[にほん]の働[はたら]き方[かた]', '@title 日本[にほん]の上司[じょうし]', /szint feletti kandzsi: 司/],
    ['nehezebb kandzsi téves olvasata', WORK, '上司[じょうし]', '上司[じょうす]', /nem levezethető olvasat: 上司\[じょうす\]/],
    ['levezethető, de nem létező olvasat', WORK, '上司[じょうし]', '上司[うえし]', /a szint leckéiben nincs.*うえし/],
    ['nyelvtani elem rossz alakon', TOWN, '{にたいして}', '{とともに}', /a nyelvtani elem alakja: 対して→とともに/],
    ['nem használt nyelvtani elem', WORK, '@phrase につれて', '@phrase たびに = valahányszor\n@phrase につれて', /fölösleges szómagyarázat vagy név.*たびに/],
    ['nyelvtani elem magyarázat nélkül', WORK, /@phrase につれて = .*\n/, '', /につれて/],
    ['kártyás szó nyelvtani elemként', WORK, '@phrase につれて', '@phrase ところが = azonban\n@phrase につれて', /szókártyája van, szóként kell számolni: ところが/]
  ])('%s', (_, id, from, to, want) => {
    expect(problems(id, s => { const out = s.replace(from, to); expect(out).not.toBe(s); return out; })).toMatch(want);
  });

  it('kevés kérdés egy fejezetben, téves idézet, eltérő példamondat', () => {
    const extra = read(`reading-src/extra/${FILES[STORY]}.txt`);
    const block = extra.match(/^\?[>]? c1\/p2 \|[^]*?\n\n/m)[0];
    expect(problems(STORY, undefined, swap(block, ''))).toMatch(/a c1 fejezetnek 1 kérdése van \(2–6\)/);
    expect(problems(STORY, undefined, swap('何[なに]もしなければ', '何[なに]かしなければ'))).toMatch(/idéz/);
    const ex = extra.match(/^ex: n3-[a-z]+ \d+ \d+ \| .*$/m)[0];
    expect(problems(STORY, undefined, swap(ex, ex.replace(/ = .*/, ' = Valami egészen más mondat.')))).not.toBe('');
  });
});

describe('szókártyák és fedettség', () => {
  it('leckénként haladó mintatanulók: a jegyzőkönyv táblázata', () => {
    const every = new Set(ALL_WORDS.map(w => cardId(w.kana)));
    const row = t => [...[6, 12, 24, 48].map(l => knownUpToLesson(l)), every].map(known => { const c = coverage(contentWords(t), known); return `${c.percent} / ${c.uniquePercent}`; });
    for (const { t } of items) expect(DOC, t.id).toContain(`| ${t.titleHu} | ${row(t).join(' | ')} |`);
  });

  it('kézzel számolva is ugyanaz: szóegységenként összeadva, partikula, szám, név és nyelvtani elem nélkül', () => {
    const known = knownUpToLesson(24);
    for (const { t } of items) {
      const units = wordKinds(t).filter(w => ['card', 'gloss', 'nocard'].includes(w.kind));
      const hit = units.filter(w => w.id && known.has(w.id)).length;
      const c = coverage(contentWords(t), known);
      expect(contentWords(t).reduce((s, w) => s + w.n, 0), t.id).toBe(units.length);
      expect(c.percent, t.id).toBe(Math.floor((100 * hit) / units.length));
    }
  });

  it('a nyelvtani elemek nem számítanak szókincsnek, akkor sem, ha minden kártya megvan', () => {
    let n = 0;
    for (const { t } of items) for (const w of wordKinds(t).filter(x => t.phrases.includes(x.lemma))) { expect(w, `${t.id} ${w.form}`).toMatchObject({ kind: 'func', id: null }); expect(PHRASES).toHaveProperty(w.lemma); n++; }
    expect(n).toBeGreaterThan(40);
    for (const { t } of items) expect(contentWords(t).some(w => t.phrases.includes(w.key.split('|')[0])), t.id).toBe(false);
  });

  it('az azonos kanájú más szó kártyája nem számít: 今 (nappali), 日 (tűz), 鳴る (válik)', () => {
    const blocked = items.flatMap(x => collisions(x.t).filter(c => c.kind === 'blocked').map(c => `${x.t.id} ${c.lemma}`));
    expect(blocked.sort()).toEqual([`${WORK} いま`, `${WORK} ひ`, `${TOWN} いま`, `${TOWN} ひ`, `${TOURISM} いま`, `${STORY} いま`, `${STORY} ひ`, `${STORY} なる`].sort());
    for (const b of blocked) {
      const [id, lemma] = b.split(' ');
      expect(wordKinds(text(id)).filter(w => w.lemma === lemma && w.kind === 'gloss').every(w => w.id === null), b).toBe(true);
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
  // Minden fejezeten végigmegy: fn(fejezet); a végén az utolsó fejezeten áll
  const eachChapter = async (t, fn) => {
    await open(t.id);
    for (let k = 0; k < t.chapters.length; k++) { if (k) api.readingChapter(1); await fn(t.chapters[k], k); }
  };

  it('a könyvtár tizennyolc szövege között; minden fejezet teljes szövege látszik, kandzsival és kanával, a kérdésekkel', async () => {
    win.setMode('reading');
    expect(document.querySelectorAll('#reading-home .rd-row').length).toBe(18);
    for (const { t } of items) await eachChapter(t, c => {
      for (const script of ['kanji', 'kana']) {
        win.setReadingScript(script);
        for (const p of c.paras) {
          const el = $(`#rd-${c.id}-${p.id} .rd-ja`), sp = plain(el.querySelector('.rd-sp'));
          const want = script === 'kana' ? kanaText(p.w, new Set()).replace(/ /g, '') : kanjiText(p.w);
          expect(plain(el).slice(sp.length), `${t.id} ${c.id}/${p.id} ${script}`).toBe(want);
        }
      }
      win.setReadingScript('kanji');
      const n = t.questions[c.id].length;
      expect(document.querySelectorAll('#reader-root .rd-q').length, `${t.id} ${c.id}`).toBe(n);
      if (t.chapters.length > 1) expect($('.rd-chapter').textContent).toContain(c.titleHu);
    });
  });

  it('a párbeszédben minden megszólalás előtt a beszélő áll, a keretszövegnél senki', async () => {
    await open(AI);
    const got = text(AI).chapters[0].paras.map(p => plain($(`#rd-c1-${p.id} .rd-sp`)) || '-');
    expect(got).toEqual(['-', '佐藤：', '木村：', '佐藤：', '木村：', '佐藤：', '木村：', '佐藤：', '木村：', '佐藤：', '木村：', '佐藤：', '-']);
    expect($('#rd-c1-p2 .rd-sp-hu').textContent).toContain('Szató');
  });

  it.each([WORK, SNS, TOWN, TOURISM, AI, STORY])('a szólap minden szónál jelentést ad: %s', async id => {
    const bad = [], { t } = items.find(x => x.t.id === id);
    await eachChapter(t, c => {
      for (const p of c.paras) for (const el of document.querySelectorAll(`#rd-${c.id}-${p.id} .rd-w`)) {
        el.click();
        const hu = $('#rd-word-body')?.textContent.replace(/\s+/g, ' ').trim() || '';
        if (!$('#rd-word-modal').classList.contains('open') || hu.length < 3 || /undefined|null|NaN/.test(hu)) bad.push(`${t.id} ${c.id}/${p.id} ${el.textContent}: ${hu}`);
        win.closeReadingWord();
      }
    });
    expect(bad).toEqual([]);
  });

  it('a több jelentésű szavaknál a szólap a szövegbeli jelentést adja', async () => {
    const meaning = async (id, where, word, part = '#rd-word-body .wi-meaning') => {
      const [c, p] = where.split('/');
      await open(id);
      while ($('.rd-prev')) api.readingChapter(-1);
      for (let k = 1; k < Number(c.slice(1)); k++) api.readingChapter(1);
      [...document.querySelectorAll(`#rd-${c}-${p} .rd-w`)].find(e => plain(e) === word).click();
      const s = $(part).textContent.replace(/\s+/g, ' ');
      win.closeReadingWord();
      return s;
    };
    expect(await meaning(WORK, 'c1/p5', 'つれて')).toMatch(/ahogy/);
    expect(await meaning(WORK, 'c1/p6', '今')).toContain('most');
    expect(await meaning(WORK, 'c1/p6', '今')).not.toContain('nappali');
    expect(await meaning(SNS, 'c2/p1', 'いられない')).toMatch(/megállni/);
    expect(await meaning(TOWN, 'c1/p2', 'まま')).toMatch(/ahogy van/);
    expect(await meaning(TOURISM, 'c1/p4', '預かり', '#rd-word-body')).toMatch(/őriz|átvesz|megőr/);
    expect(await meaning(AI, 'c1/p9', 'おそれがある')).toMatch(/veszély/);
    expect(await meaning(STORY, 'c1/p1', '鳴った')).toMatch(/megszólal/);
    expect(await meaning(STORY, 'c1/p2', '亡くなった')).toMatch(/meghal/);
  });

  it('végigolvasva és megválaszolva fejezetenként a saját eredményük mentődik: a kártyák, az ismétlés és a többi szöveg állása változatlan', async () => {
    const ja = win.appData.japanese;
    ja.words.forEach((w, i) => { if (i % 4 === 0) { w.stats.practiceLearnedAt = '2026-09-01'; w.stats.srs = { due: '2026-10-05', s: 5, d: 5, last: '2026-09-01', reps: 1, lapses: 0 }; } });
    ja.globalStats.reading = { texts: { 'n5-ame-no-hi': { s: 'done', n: 1, q: { c1: { l: { k: 2, n: 3 }, b: { k: 3, n: 3 }, a: { k: 5, n: 6 } } } } } };
    const others = () => { const { reading, ...rest } = ja.globalStats; return JSON.stringify([ja.words, rest, reading.texts['n5-ame-no-hi']]); };
    const before = others();
    const percent = t => coverage(contentWords(t), knownIds(ja.words, w => cardId(w.en), api.isLearnedWord)).percent;
    const cov = items.map(x => percent(x.t));
    for (const { t } of items) {
      await eachChapter(t, c => {
        const n = t.questions[c.id].length;
        for (let i = 0; i < n; i++) api.answerReadingQuiz(i, 0); // a jsdomban az onclick szövege nem fut: a kattintás a böngészős próbáé (3i)
        expect($('#rd-quiz-result').textContent, `${t.id} ${c.id}`).toContain(`${n} / ${n}`);
      });
      api.finishReading();
      await wait(20);
      const st = ja.globalStats.reading.texts[t.id];
      expect(st.s).toBe('done');
      for (const c of t.chapters) expect(st.q[c.id].l, `${t.id} ${c.id}`).toMatchObject({ k: t.questions[c.id].length, n: t.questions[c.id].length });
    }
    expect(others()).toBe(before);
    expect(items.map(x => percent(x.t))).toEqual(cov); // az elolvasás önmagában nem tesz szót ismertté
  });
});
