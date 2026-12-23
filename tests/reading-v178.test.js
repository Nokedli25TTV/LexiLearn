// V13.178: az olvasmányok buildjének bővítése, külön próbaszövegekkel (tests/fixtures/reading-v178/):
//  - négy új műfaj (levél, párbeszéd, hirdetmény, napló), a levél és a napló több, címes fejezetből is állhat;
//  - a párbeszéd beszélői (@cast) és a bekezdés beszélője; beszélő nélkül elbeszélő bekezdés (döntés: 2026-12-17);
//  - sortörés a bekezdésen belül (a forrásban önálló „/”), és a „：” írásjel;
//  - a hosszú fejezet (legalább 200 szó vagy 10 bekezdés) olvasás közbeni kérdései (?>): 1–3, egymástól legalább
//    4 bekezdésnyire, a fejezetben összesen legalább 4 kérdés (D és E pont);
//  - a forrásfájlok sorrendje a sorszám szerint, a könyvtárban előbb az N5, aztán az N4;
//  - az új leckéhez rendelt és olvasati kivételek, a にかけて funkciószó, és a szólap magyar jelentése annál a
//    kivételnél, amely a szókincsben nincs meg (よろしく, なさる).
// A valódi szövegek a pilot-v178/ mappában készülnek, és csak a lektori és a tanulói ellenőrzés lezárása után kerülnek
// a reading-src/ mappába (a felhasználó feltétele, 2026-12-17); ezért itt csak próbaszöveg szerepel.
import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { INLINE, LESSON_EXCEPTIONS, LONG_CHAPTER, LONG_QUESTION_MIN, MULTI_CHAPTER, READING_EXCEPTIONS, TYPES, checkText, extraJson, isLongChapter, parseExtra, parseNote, textJson, vocabLevel, wordCount } from '../tools/reading-lib.mjs';
import { byFileNo, indexEntry, questionHash, readSources } from '../tools/build-reading.mjs';
import { FUNC, LINE, PUNCT, kanaText, kanjiText } from '../js/reading/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'tests/fixtures/reading-v178');
const items = readSources(DIR);
const byId = Object.fromEntries(items.map(x => [x.t.id, x]));
const src = f => readFileSync(path.join(DIR, f), 'utf8');
const base = f => textJson(parseNote(src(f)));
const DIALOGUE = '2-n5-proba-parbeszed.txt', LETTER = '3-n4-proba-level.txt', DIARY = '9-n5-proba-nikki.txt';
const LONG = '10-n5-proba-hosszu.txt', NOTICE = '11-n4-proba-hirdetmeny.txt';
// A kiegészítő réteg hibái egy módosítás után (fn a parseExtra eredményét és a szöveget kapja)
const extraErrors = (f, fn = () => {}) => { const t = base(f); const x = parseExtra(src(`extra/${f}`)); return extraJson(t, fn(x, t) || x).errors; };
// A szöveg hibái egy módosítás után
const textErrors = (f, fn = () => {}) => { const t = base(f); return checkText(fn(t) || t).errors; };

describe('V13.178 build: a próbaszövegek', () => {
  it('mind az öt próbaszöveg átmegy az ellenőrzésen', () => {
    expect(Object.fromEntries(items.map(x => [x.t.id, x.check.errors]))).toEqual(Object.fromEntries(items.map(x => [x.t.id, []])));
  });

  it('a sorrend: a fájl sorszáma számként (a 10 a 9 után), a könyvtárban előbb az N5, aztán az N4', () => {
    expect(['10-a.txt', '2-b.txt', '11-c.txt', '9-d.txt', '1-e.txt'].sort(byFileNo)).toEqual(['1-e.txt', '2-b.txt', '9-d.txt', '10-a.txt', '11-c.txt']);
    expect(items.map(x => x.file)).toEqual([DIALOGUE, DIARY, LONG, LETTER, NOTICE]);
    expect(items.map(x => x.t.jlpt)).toEqual(['N5', 'N5', 'N5', 'N4', 'N4']);
  });

  it('a műfajok: a régi három és a négy új; a levél és a napló legalább egy, címes fejezet, a többi pontosan egy', () => {
    expect(TYPES).toEqual(['story', 'news', 'serial', 'letter', 'dialogue', 'notice', 'diary', 'article']);
    expect(MULTI_CHAPTER).toEqual({ serial: 2, letter: 1, diary: 1 });
    expect(items.map(x => `${x.t.type} ${x.t.chapters.length}`)).toEqual(['dialogue 1', 'diary 2', 'story 1', 'letter 2', 'notice 1']);
    for (const f of [LETTER, DIARY]) for (const c of base(f).chapters) expect(c.title && c.titleHu, `${f} ${c.id}`).toBeTruthy();
  });
});

describe('V13.178 build: a párbeszéd beszélői', () => {
  it('a JSON-ban a cast a szöveg kulcsai végén (a réteg előtt), a beszélő a bekezdés azonosítója után', () => {
    const t = byId['n5-proba-parbeszed'].t;
    expect(Object.keys(t)).toEqual(['id', 'type', 'jlpt', 'title', 'titleHu', 'lead', 'chapters', 'cast', 'vocab', 'notes', 'questions']);
    expect(t.cast).toEqual([{ name: '先生[せんせい]', hu: 'tanár' }, { name: '学生[がくせい]', hu: 'diák' }]);
    const paras = t.chapters[0].paras;
    expect(Object.keys(paras[1])).toEqual(['id', 'sp', 'w', 'hu']);
    expect(paras.map(p => p.sp || null)).toEqual([null, '先生[せんせい]', '学生[がくせい]', '先生[せんせい]']);
    // az elbeszélő bekezdés a régi alakú: nincs sp kulcsa
    expect(Object.keys(paras[0])).toEqual(['id', 'w', 'hu']);
  });

  it('a nem párbeszéd szövegnek nincs cast kulcsa, a bekezdésének nincs sp kulcsa', () => {
    for (const x of items.filter(i => i.t.type !== 'dialogue')) {
      expect(x.t.cast, x.t.id).toBeUndefined();
      expect(x.t.chapters.flatMap(c => c.paras).some(p => 'sp' in p), x.t.id).toBe(false);
    }
  });

  const errorCases = {
    'ismeretlen beszélő': [DIALOGUE, t => { t.chapters[0].paras[1].sp = '母[はは]'; }],
    'a beszélő nem szólal meg': [DIALOGUE, t => { t.chapters[0].paras[2].sp = '先生[せんせい]'; }],
    'egy beszélős párbeszéd': [DIALOGUE, t => { t.cast = t.cast.slice(0, 1); for (const p of t.chapters[0].paras) if (p.sp) p.sp = t.cast[0].name; }],
    'ismétlődő beszélő': [DIALOGUE, t => { t.cast.push({ ...t.cast[0] }); }],
    'beszélő magyar név nélkül': [DIALOGUE, t => { t.cast[0].hu = ''; }],
    'felkiáltójel a beszélő magyar nevében': [DIALOGUE, t => { t.cast[1].hu = 'diák!'; }],
    'szint feletti kandzsi a beszélő nevében (駅 N4 egy N5 szövegben)': [DIALOGUE, t => { t.cast[0].name = '駅[えき]の人[ひと]'; for (const p of t.chapters[0].paras) if (p.sp === '先生[せんせい]') p.sp = t.cast[0].name; }],
    'beszélő és cast nem párbeszédben': [DIALOGUE, t => { t.type = 'story'; }],
    'beszélő egy levél bekezdésén': [LETTER, t => { t.chapters[0].paras[0].sp = 'アンナ'; }]
  };
  for (const [name, [f, fn]] of Object.entries(errorCases)) {
    it(`jelzi: ${name}`, () => { expect(textErrors(f, fn).length).toBeGreaterThan(0); });
  }

  it('a forrás: „p2 név:” a beszélő, a „p1:” elbeszélés; a hibás sor hibát dob', () => {
    const t = parseNote('@id n5-x\n@cast アンナ = Anna\n# c1\np1: あめ です 。\n= Esik.\np2 アンナ: はい 。\n= Igen.');
    expect(t.chapters[0].paras.map(p => p.sp || null)).toEqual([null, 'アンナ']);
    expect(t.cast).toEqual([{ name: 'アンナ', hu: 'Anna' }]);
    expect(() => parseNote('@id n5-x\n# c1\np2 アンナ うそ: はい')).toThrow(/Értelmezhetetlen/);
  });
});

describe('V13.178 build: sortörés és „：”', () => {
  it('az önálló „/” a JSON-ban sortörés ("\\n"); nem szó, a kana nézetben előtte és utána sincs szóköz', () => {
    const w = byId['n4-proba-level'].t.chapters[0].paras[1].w;
    expect(w.slice(-2)).toEqual([LINE, 'アンナ']);
    expect(LINE).toBe('\n');
    expect(PUNCT.test(LINE)).toBe(true);
    expect(wordCount(w)).toBe(w.length - 3); // a 、 a 。 és a sortörés nem szó
    expect(kanaText(w)).toBe('らいげつ、また てがみを かきます。\nアンナ');
    expect(kanjiText(w)).toBe('来月、また手紙を書きます。\nアンナ');
  });

  it('a „：” írásjel: nem szó, előtte és utána nincs szóköz a kana nézetben', () => {
    const w = byId['n4-proba-hirdetmeny'].t.chapters[0].paras[1].w;
    expect(PUNCT.test('：')).toBe(true);
    expect(kanaText(w)).toBe('ひ：どようび\nじかん：じゅうじから じゅうにじまで');
  });

  it('a fordításban a szóközök közti „ / ” sortörés ("\\n"); a többi „/” (pl. km/h) marad', () => {
    expect(byId['n4-proba-level'].t.chapters.map(c => c.paras[1].hu)).toEqual(['Jövő hónapban megint írok levelet.\nAnna', 'Találkozzunk újra.\nA tanárod']);
    const hu = line => parseNote(`@id n4-x\n# c1\np1: あめ です 。 / アンナ\n= ${line}`).chapters[0].paras[0].hu;
    expect(hu('Esik. / Anna')).toBe('Esik.\nAnna');
    expect(hu('Esik.  /  Anna')).toBe('Esik.\nAnna');
    expect(hu('Esik, 5 km/h a szél.')).toBe('Esik, 5 km/h a szél.');
    // a japán sortörés mellett a fordítás sortörés nélkül is rendben (a hirdetmény próbaszövege)
    expect(byId['n4-proba-hirdetmeny'].t.chapters[0].paras[1].hu).not.toContain('\n');
    expect(textErrors(NOTICE)).toEqual([]);
  });

  const huCases = {
    'a fordításban több sortörés, mint a japánban': [LETTER, t => { t.chapters[0].paras[1].hu = 'Jövő hónapban\nmegint írok\nAnna'; }],
    'a fordításban sortörés, a japánban nincs': [LETTER, t => { t.chapters[0].paras[0].hu = 'Tanárnő, hogy van?\nÉn minden nap tanulok japánul.'; }],
    'magányos „/” a fordítás elején': [LETTER, t => { t.chapters[0].paras[0].hu = '/ Tanárnő, hogy van?'; }],
    'magányos „/” a fordítás végén': [LETTER, t => { t.chapters[0].paras[0].hu = 'Tanárnő, hogy van? /'; }]
  };
  for (const [name, [f, fn]] of Object.entries(huCases)) {
    it(`jelzi: ${name}`, () => { expect(textErrors(f, fn).length).toBeGreaterThan(0); });
  }
  it('a forrásban: a sor végi „ /” magányos marad, és a build jelzi', () => {
    const t = textJson(parseNote('@id n4-x\n@type story\n@jlpt N4\n@title あめ\n@titleHu Eső\n@lead Próba.\n# c1\np1: あめ です 。 / アンナ\n= Esik. /'));
    expect(t.chapters[0].paras[0].hu).toBe('Esik. /');
    expect(checkText(t).errors.join(' ')).toMatch(/magányos „\/” a fordításban: c1\/p1/);
  });

  const errorCases = {
    'sortörés a bekezdés elején': t => { t.chapters[0].paras[0].w.unshift(LINE); },
    'sortörés a bekezdés végén': t => { t.chapters[0].paras[0].w.push(LINE); },
    'két sortörés egymás után': t => { const w = t.chapters[0].paras[1].w; w.splice(w.indexOf(LINE), 0, LINE); }
  };
  for (const [name, fn] of Object.entries(errorCases)) {
    it(`jelzi: ${name}`, () => { expect(textErrors(LETTER, fn).length).toBeGreaterThan(0); });
  }
});

describe('V13.178 build: a fejezetszabály az új műfajokban', () => {
  const errorCases = {
    'levél cím nélküli fejezettel': [LETTER, t => { delete t.chapters[1].title; delete t.chapters[1].titleHu; }],
    'napló cím nélküli fejezettel': [DIARY, t => { delete t.chapters[0].title; }],
    'hirdetmény két fejezettel': [NOTICE, t => { t.chapters.push({ ...t.chapters[0], id: 'c2' }); }],
    'párbeszéd két fejezettel': [DIALOGUE, t => { t.chapters.push({ ...t.chapters[0], id: 'c2' }); }],
    'levél fejezet nélkül': [LETTER, t => { t.chapters = []; }]
  };
  for (const [name, [f, fn]] of Object.entries(errorCases)) {
    it(`jelzi: ${name}`, () => { expect(textErrors(f, fn).length).toBeGreaterThan(0); });
  }
  it('nem jelzi: egy fejezetes levél címmel', () => {
    expect(textErrors(LETTER, t => { t.chapters = t.chapters.slice(0, 1); })).toEqual([]);
  });
});

describe('V13.178 build: az olvasás közbeni kérdések (?>)', () => {
  it('a hosszú fejezet: legalább 200 szó vagy 10 bekezdés', () => {
    expect(LONG_CHAPTER).toEqual({ words: 200, paras: 10 });
    expect(INLINE).toEqual({ min: 1, max: 3, gap: 4 });
    expect(LONG_QUESTION_MIN).toBe(4);
    const long = base(LONG).chapters[0];
    expect(long.paras).toHaveLength(10);
    expect(isLongChapter(long)).toBe(true);
    expect(isLongChapter({ paras: long.paras.slice(0, 9) })).toBe(false);
    // 200 szó 9 bekezdésben is hosszú
    const many = { paras: [{ w: Array.from({ length: 200 }, () => 'あめ') }] };
    expect(isLongChapter(many)).toBe(true);
    expect(isLongChapter({ paras: [{ w: Array.from({ length: 199 }, () => 'あめ') }] })).toBe(false);
  });

  it('a JSON: az olvasás közbeni kérdés inline jelölést kap a végén, a többi a régi alakú; a kivonat ezt is tartalmazza', () => {
    const { t, text } = byId['n5-proba-hosszu'];
    const list = t.questions.c1;
    expect(list.map(q => [q.p, !!q.inline])).toEqual([['p1', false], ['p3', true], ['p5', false], ['p7', true], ['p9', false]]);
    expect(Object.keys(list[1])).toEqual(['p', 'q', 'a', 'inline']);
    expect(Object.keys(list[0])).toEqual(['p', 'q', 'a']);
    const e = indexEntry(t, text);
    expect(e.ch[0]).toMatchObject({ q: 5, qh: questionHash(list) });
    expect(questionHash(list.map(({ inline, ...q }) => q))).not.toBe(e.ch[0].qh);
  });

  it('a forrás: a „?>” sor olvasás közbeni kérdés, a „?” a fejezet végi', () => {
    const x = parseExtra('@text n5-x\n? c1/p1 | Mi?\n+ a\n- b\n- c\n?> c1/p4-p5 | Hol?\n+ a\n- b\n- c');
    expect(x.questions.map(q => [q.p, q.to || null, !!q.inline])).toEqual([['p1', null, false], ['p4', 'p5', true]]);
  });

  it('a változatlan réteg hibátlan', () => { expect(extraErrors(LONG)).toEqual([]); });

  const inl = x => x.questions.filter(q => q.inline);
  const errorCases = {
    'két olvasás közbeni kérdés 3 bekezdésnyire (p3 és p6)': [LONG, x => { inl(x)[1].p = 'p6'; x.questions.sort((a, b) => Number(a.p.slice(1)) - Number(b.p.slice(1))); }],
    'tartománynál az utolsó bekezdés számít (p3-p4 és p7: 3 bekezdés)': [LONG, x => { inl(x)[0].to = 'p4'; }],
    'olvasás közbeni kérdés az utolsó bekezdés után': [LONG, x => { const q = x.questions.at(-1); q.p = 'p10'; q.inline = true; }],
    'négy olvasás közbeni kérdés': [LONG, x => { x.questions.forEach(q => { q.inline = true; }); }],
    'hosszú fejezet olvasás közbeni kérdés nélkül': [LONG, x => { x.questions.forEach(q => { delete q.inline; }); }],
    'hosszú fejezet négynél kevesebb kérdéssel (3)': [LONG, x => { x.questions = x.questions.filter(q => q.p !== 'p1' && q.p !== 'p9'); }],
    'olvasás közbeni kérdés rövid fejezetben': [DIALOGUE, x => { x.questions[0].inline = true; }],
    'olvasás közbeni kérdés a levél rövid fejezetében': [LETTER, x => { x.questions[0].inline = true; }]
  };
  for (const [name, [f, fn]] of Object.entries(errorCases)) {
    it(`jelzi: ${name}`, () => { expect(extraErrors(f, fn).length).toBeGreaterThan(0); });
  }
  const fineCases = {
    'egy olvasás közbeni kérdés elég': [LONG, x => { delete inl(x)[1].inline; }],
    'pontosan 4 bekezdés távolság (p3 és p7)': [LONG, () => {}],
    'három olvasás közbeni kérdés 4 bekezdésnyire (p1, p5, p9)': [LONG, x => { inl(x).forEach(q => { delete q.inline; }); for (const p of ['p1', 'p5', 'p9']) x.questions.find(q => q.p === p).inline = true; }]
  };
  for (const [name, [f, fn]] of Object.entries(fineCases)) {
    it(`nem jelzi: ${name}`, () => { expect(extraErrors(f, fn)).toEqual([]); });
  }
});

describe('V13.178 build: új kivételek, a にかけて és a szólap magyar jelentése', () => {
  // Egy fejezet, egy bekezdés a forrás formátumában, a kiegészítő rétegben két kérdéssel
  const mini = (jlpt, body) => {
    const id = `${jlpt.toLowerCase()}-mini`;
    const t = textJson(parseNote(`@id ${id}\n@type story\n@jlpt ${jlpt}\n@title テスト\n@titleHu Próba\n@lead Próbaszöveg.\n# c1\np1: ${body}\n= Próba.`));
    const q = n => `? c1/p1 | ${n}. kérdés?\n+ a\n- b\n- c\n`;
    return { t, check: checkText(t), extra: extraJson(t, parseExtra(`@text ${id}\n\n${q(1)}\n${q(2)}`)) };
  };

  it('az új leckéhez rendelt kivételek a régiek mellett, indoklással', () => {
    for (const k of ['ありがとう', 'こんにちは', 'ぜんぶ', 'もういちど', 'つもり', 'つぎ']) expect(LESSON_EXCEPTIONS[k]).toBeTruthy();
    const fresh = { すみません: 1, よろしく: 1, さいご: 10, なさる: 38, おかげ: 24 };
    for (const [k, l] of Object.entries(fresh)) {
      expect(LESSON_EXCEPTIONS[k].lesson).toBe(l);
      expect(LESSON_EXCEPTIONS[k].why.length).toBeGreaterThan(10);
    }
  });

  it('a kivétel leckéje adja a szintet: a なさる (38. lecke) N4-ben rendben, N5-ben szint feletti', () => {
    expect(vocabLevel('なさる')).toMatchObject({ lesson: 38, exception: true });
    const body = 'からだ を たいせつ に なさってください{なさる} 。';
    expect(mini('N4', body).check.errors).toEqual([]);
    expect(mini('N5', body).check.errors.join(' ')).toMatch(/なさる/);
  });

  it('a szólap magyar jelentése: a szókincsé, és csak a szókincsben nem szereplő kivételnél a kivételé', () => {
    const { extra } = mini('N4', 'よろしく つたえてください{つたえる} 。 からだ を たいせつ に なさってください{なさる} 。');
    expect(extra.errors).toEqual([]);
    expect(extra.json.vocab.words.よろしく).toEqual({ l: 1, hu: LESSON_EXCEPTIONS.よろしく.hu });
    expect(extra.json.vocab.words.なさる).toEqual({ l: 38, hu: LESSON_EXCEPTIONS.なさる.hu });
    // a すみません a szókincsben is megvan (lecke nélkül), a kivételnek nincs saját jelentése: a szókincsé látszik
    expect(LESSON_EXCEPTIONS.すみません.hu).toBeUndefined();
    const s = mini('N5', 'すみません 。').extra.json.vocab.words.すみません;
    expect(s.l).toBe(1);
    expect(typeof s.hu).toBe('string');
    expect(s.hu.length).toBeGreaterThan(0);
  });

  it('a にかけて funkciószó: nem kerül a szólistába, a kana nézetben az előző szóhoz tapad', () => {
    expect(FUNC.has('にかけて')).toBe(true);
    const { t, check, extra } = mini('N4', '七時[しちじ]{#} から 八時[はちじ]{#} にかけて 、 はなび が あがります{あがる} 。');
    expect(check.errors).toEqual([]);
    expect(extra.errors).toEqual([]);
    expect(extra.json.vocab.words.にかけて).toBeUndefined();
    expect(kanaText(t.chapters[0].paras[0].w)).toBe('しちじから はちじにかけて、はなびが あがります。');
  });

  it('az új olvasati kivételek: ついたち, みっか, なのか és a くる ない-töve (こ)', () => {
    const keys = ['一日[ついたち]', '三日[みっか]', '七日[なのか]', '来[こ]'];
    for (const k of keys) expect(READING_EXCEPTIONS[k]).toBeTruthy();
    const body = '四月[しがつ]一日[ついたち]{#} と 三日[みっか]{#} と 七日[なのか]{#} に は 、 来[こ]ないでください{くる} 。';
    expect(mini('N4', body).check.errors).toEqual([]);
    // a kivétel nélkül a ついたち olvasat nem vezethető le a kandzsiadatból
    const saved = READING_EXCEPTIONS[keys[0]];
    try {
      delete READING_EXCEPTIONS[keys[0]];
      expect(mini('N4', body).check.errors.join(' ')).toMatch(/nem levezethető olvasat: 一日\[ついたち\]/);
    } finally {
      READING_EXCEPTIONS[keys[0]] = saved;
    }
  });
});
