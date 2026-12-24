// LexiLearn – tools/build-es.mjs
// A spanyol tananyag adatfájljai. Csak akkor ír, ha az ellenőrzés hibátlan.
//
//   node tools/build-es.mjs            es-src/ → es/words.json, es/verbs.json, es/grammar.json, es/lessons/esNNN.json és js/spanish/index.js
//   node tools/build-es.mjs --check    csak ellenőriz, nem ír
// A docs/SPANYOL-ATNEZES-SZAVAK.md és -NYELVTAN.md táblázatait is frissíti, így az átnézési példány mindig a kész adatot mutatja.
//
// A nyelvtan és a leckefeladatok (es-src/grammar.json, es-src/lessons/wNN.json) szabályai: tools/es-lessons.mjs.
// Forrás: es-src/words/wNN.json (egy hét 72 szava, leckénként 12), es-src/topics.json (a témakörök neve) és es-src/small-words.json: a példamondatok funkciószavai
// (function, a leckével, amelytől szerepelhetnek), a nyelvtani leckéből a szó kártyája előtt ismert alakok (grammar), a tulajdonnevek
// (names), és a gyakori szavak, amelyek egy tanult szótól egy betűben térnek el (similar): ezeket a válaszellenőrzés nem veszi elírásnak.
// es-src/verbs.json: az igék ragozási adatai (js/spanish/conjugate.js írja le a mezőket). Az appba csak a már szókártyával bíró igék kerülnek.
// A kész szó mezői: docs/SPANYOL-SPECIFIKACIO.md, 8. pont. A base, az ipa, a diff és a review mezőt az építő teszi hozzá.
// A js/spanish/index.js a tartalom kivonata: ebből tudja az app és a service worker, hogy új változat kell.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGION_IN, editDistance, spanishForms, spanishText } from '../js/core/answer.js';
import { PERSONS, conjugate } from '../js/spanish/conjugate.js';
import { spanishIpa } from './es-ipa.mjs';
import { buildLesson, buildPoints, checkGrammar, grammarReview, grammarText, lessonText } from './es-lessons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'es-src');
export const WORDS_FILE = path.join(ROOT, 'es', 'words.json');
export const VERBS_FILE = path.join(ROOT, 'es', 'verbs.json');
export const GRAMMAR_FILE = path.join(ROOT, 'es', 'grammar.json');
export const lessonFile = id => path.join(ROOT, 'es', 'lessons', `${id}.json`);
export const INDEX_FILE = path.join(ROOT, 'js', 'spanish', 'index.js');
export const REVIEW_FILE = path.join(ROOT, 'docs', 'SPANYOL-ATNEZES-SZAVAK.md');
export const GRAMMAR_REVIEW_FILE = path.join(ROOT, 'docs', 'SPANYOL-ATNEZES-NYELVTAN.md');

const PER_LESSON = 12;
const FIELDS = ['id', 'lesson', 'topic', 'pos', 'g', 'en', 'pl', 'fem', 'femHu', 'hu', 'alt', 'verb', 'irregular', 'forms', 'rection', 'ipa', 'ex', 'note'];
const KINDS = { n: 'főnév', adj: 'melléknév', v: 'ige', num: 'szám', adv: 'határozószó', phr: 'kifejezés' };
// Hetenként a témakörök szószáma: docs/SPANYOL-TANTERV.md, 7. pont
const TOPICS = { 1: { 1: 52, 2: 16, 10: 4 }, 2: { 1: 48, 2: 18, 7: 4, 10: 2 } };
// Az -ar igék többes száma a 13. leckében jön; addig a példamondatokban csak az egyes szám szerepelhet
const AR_PLURAL_FROM = 13;
const BAD_TEXT = /[–—!]|\p{Extended_Pictographic}|\s{2}|^\s|\s$/u;

const json = file => JSON.parse(readFileSync(file, 'utf8'));
export function readSource(dir = SRC) {
  const weekFiles = part => readdirSync(path.join(dir, part)).filter(f => /^w\d\d\.json$/.test(f)).sort().map(f => json(path.join(dir, part, f)));
  return { weeks: weekFiles('words'), lessonWeeks: weekFiles('lessons'), grammar: json(path.join(dir, 'grammar.json')), small: json(path.join(dir, 'small-words.json')), topics: json(path.join(dir, 'topics.json')), verbs: json(path.join(dir, 'verbs.json')) };
}

const isNoun = w => w.pos === 'n';
const baseOf = (text, w) => {
  const [first, ...rest] = text.split(' ');
  return isNoun(w) && rest.length && ['el', 'la', 'los', 'las'].includes(first) ? rest.join(' ') : text;
};

// A többes szám a szabály szerint: magánhangzó + s; z → c + es; mássalhangzó + es. Az utolsó szótag ékezete elmarad (alemán, alemanes),
// és az n végű, utolsó előtti hangsúlyos szó ékezetet kap (joven, jóvenes): ezt a kettőt a forrás írja le, itt ékezet nélkül hasonlítunk.
const plain = s => s.normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]/g, '').normalize('NFC');
const pluralOf = s => plain(/[aeiouáéó]$/.test(s) ? `${s}s` : /z$/.test(s) ? `${s.slice(0, -1)}ces` : `${s}es`);

// Alak → a lecke, amelytől szerepelhet: a szókártyák alakjai, a funkciószavak, a nyelvtani leckéből korábban ismert alakok, a nevek
function knownFrom({ weeks, small }) {
  const from = new Map();
  const allow = (form, lesson) => form.split(' ').forEach(f => { if (!from.has(f) || from.get(f) > lesson) from.set(f, lesson); });
  weeks.flatMap(w => w.words).forEach(w => {
    spanishForms(w).forEach(({ form, kind }, i) => {
      const plural = kind === 'conjugated' && w.verb === 'ar' && i > 3; // 0: a főnévi igenév, 1–3: egyes szám
      allow(form, plural ? Math.max(AR_PLURAL_FROM, w.lesson) : w.lesson);
    });
  });
  small.function.forEach(f => f.w.forEach(t => allow(spanishText(t), f.from)));
  small.grammar.forEach(f => f.w.forEach(t => allow(t, f.from)));
  small.names.forEach(n => allow(spanishText(n), 1));
  return from;
}

/** A nyelvtan és a leckefeladatok szabályai (tools/es-lessons.mjs) */
export function checkLessons(source) {
  const from = knownFrom(source);
  const words = source.weeks.flatMap(w => w.words);
  const notYet = (form, lesson) => (from.get(form) <= lesson ? '' : from.has(form) ? ` (${from.get(form)}. lecke)` : ' (ismeretlen)');
  const formsOf = v => PERSONS.map(person => ({ person, form: conjugate(v, 'pres', person).form }));
  const verbs = buildVerbs(source);
  return checkGrammar({ grammar: source.grammar, lessons: source.lessonWeeks.flatMap(w => w.lessons), words, verbs }, notYet, BAD_TEXT, formsOf);
}

/** Az összes szabály. Üres tömb, ha minden rendben. */
export function checkWords({ weeks, small, topics: names, verbs }) {
  const errors = [];
  const words = weeks.flatMap(w => w.words);
  const say = (w, text) => errors.push(`${w.id || w.en}: ${text}`);

  // Hetek, leckék, témakörök
  weeks.forEach(({ week, words: list }) => {
    const lessons = Array.from({ length: 6 }, (_, i) => (week - 1) * 6 + i + 1);
    lessons.forEach(n => { const c = list.filter(w => w.lesson === n).length; if (c !== PER_LESSON) errors.push(`${n}. lecke: ${c} szó ${PER_LESSON} helyett`); });
    list.filter(w => !lessons.includes(w.lesson)).forEach(w => say(w, `nem a(z) ${week}. hét leckéje: ${w.lesson}`));
    const topics = {};
    list.forEach(w => { topics[w.topic] = (topics[w.topic] || 0) + 1; });
    if (JSON.stringify(topics) !== JSON.stringify(TOPICS[week])) errors.push(`${week}. hét témakörei: ${JSON.stringify(topics)}, a tanterv szerint ${JSON.stringify(TOPICS[week])}`);
    Object.keys(topics).filter(t => !names[t] || BAD_TEXT.test(names[t]) || names[t] !== names[t].toLowerCase()).forEach(t => errors.push(`a(z) ${t}. témakör neve hiányzik vagy hibás`));
    if (list.some((w, i) => i && w.lesson < list[i - 1].lesson)) errors.push(`${week}. hét: a szavak nem leckesorrendben állnak`);
  });

  // Egyediség
  const seen = { id: new Map(), en: new Map(), hu: new Map() };
  const once = (kind, key, w) => { if (seen[kind].has(key)) say(w, `ismétlődő ${kind}: ${key} (${seen[kind].get(key).id})`); else seen[kind].set(key, w); };
  words.forEach(w => {
    once('id', w.id, w);
    once('en', w.en, w);
    // Azonos magyar jelentésnél a fordított kártyára két jó válasz volna, ezért csak egymás elfogadott változatainál lehet
    String(w.hu).split(/\s*,\s*(?![^(]*\))/).forEach(part => {
      const other = seen.hu.get(part);
      const pair = other && [w, other].every((a, i, both) => (a.alt || []).some(x => x.w === both[1 - i].en));
      if (other && !pair) say(w, `ugyanaz a jelentés: „${part}” (${other.id})`); else seen.hu.set(part, w);
    });
  });

  // Mezők szavanként
  words.forEach(w => {
    Object.keys(w).filter(k => !FIELDS.includes(k)).forEach(k => say(w, `ismeretlen mező: ${k}`));
    if (!/^es_[a-z0-9_]+$/.test(w.id || '')) say(w, 'hibás azonosító');
    if (!KINDS[w.pos]) say(w, `ismeretlen szófaj: ${w.pos}`);
    if (!w.hu || !w.en) say(w, 'hiányzik a szó vagy a jelentése');
    if (/[,;/]/.test(w.en)) say(w, 'a szóban nem lehet vessző vagy perjel');
    if (!Array.isArray(w.ex) || w.ex.length !== 2 || w.ex.some(t => !t)) say(w, 'hiányzik a példamondat vagy a fordítása');
    if (JSON.stringify(w) !== JSON.stringify(w).normalize('NFC')) say(w, 'nem NFC alakú szöveg');
    [w.en, w.hu, w.pl, w.fem, w.femHu, w.note, w.rection, ...(w.ex || [])].filter(Boolean).forEach(t => { if (BAD_TEXT.test(t)) say(w, `gondolatjel, felkiáltójel, képjel vagy fölösleges szóköz: „${t}”`); });
    if (w.note && w.note.length > 200) say(w, 'a megjegyzés hosszabb 200 jelnél');
    if (w.ex && !w.ex.every(t => /[.?]$/.test(t))) say(w, 'a példamondat és a fordítása írásjellel végződik');
    if (w.ex && (w.ex[0].match(/\?/g) || []).length !== (w.ex[0].match(/¿/g) || []).length) say(w, 'a spanyol kérdés eleje is kérdőjelet kap (¿)');
    (w.alt || []).forEach(a => { if (!a.w || (a.where && !REGION_IN[a.where])) say(w, `ismeretlen terület: ${a.where}`); });
    if (w.femHu && !w.fem) say(w, 'femHu csak nőnemű pár mellett állhat');

    const base = baseOf(w.en, w);
    if (isNoun(w)) {
      const article = w.en === base ? '' : w.en.split(' ')[0];
      if (!['m', 'f'].includes(w.g)) say(w, 'a főnévnek nem kell (m vagy f)');
      if (!article && !/^\p{Lu}/u.test(w.en)) say(w, 'a főnév névelővel áll, csak a tulajdonnév nem');
      if (article && ({ el: 'm', los: 'm', la: 'f', las: 'f' }[article]) !== w.g) say(w, `a névelő (${article}) és a nem (${w.g}) nem illik össze`);
      if (['el', 'la'].includes(article)) {
        if (!w.pl) say(w, 'hiányzik a többes szám');
        else if (plain(w.pl) !== `${article === 'el' ? 'los' : 'las'} ${pluralOf(base)}`) say(w, `a többes szám nem szabályos: ${w.pl}`);
      } else if (w.pl) say(w, 'többes számú szónak vagy tulajdonnévnek nincs külön többes száma');
      if (w.fem && !/^la /.test(w.fem)) say(w, 'a nőnemű pár névelővel áll (la)');
    }
    if (w.pos === 'adj') {
      if (!w.pl || plain(w.pl) !== pluralOf(base)) say(w, `hiányzó vagy nem szabályos többes szám: ${w.pl}`);
      if (/o$/.test(base) && w.fem !== `${base.slice(0, -1)}a`) say(w, `a nőnemű alak: ${base.slice(0, -1)}a`);
      if (!w.fem && !w.note) say(w, 'az egyalakú melléknévnél a megjegyzés mondja meg, hogy nőnemben is ugyanaz');
    }
    if (w.pos === 'v') {
      if (!w.verb || (w.forms || []).length !== 6) say(w, 'az igéhez ragozási minta és hat jelen idejű alak kell');
      const verb = verbs.find(v => v.inf === w.en);
      if (!verb) say(w, 'az ige ragozási adata hiányzik (es-src/verbs.json)');
      else {
        const forms = PERSONS.map(p => conjugate(verb, 'pres', p));
        if (forms.map(f => f.form).join() !== (w.forms || []).join()) say(w, `a ragozómotor alakjai: ${forms.map(f => f.form).join(', ')}`);
        if (forms.some(f => f.irregular) !== !!w.irregular) say(w, 'a rendhagyó jelölés nem egyezik a ragozómotoréval');
        if (!w.irregular && w.verb !== w.en.replace(/se$/, '').slice(-2)) say(w, `a ragozási minta nem ${w.verb}`);
      }
    }
    if (['phr', 'adv'].includes(w.pos) && !w.note) say(w, 'a kifejezéshez és a határozószóhoz használati megjegyzés kell');
  });

  // Példamondat: csak a leckéig tanult szó, alak és funkciószó; a szó maga (vagy egy alakja) szerepel benne
  const from = knownFrom({ weeks, small });
  words.forEach(w => {
    const text = spanishText(String(w.ex?.[0] || '').replace(/«[^»]*»/g, ' '));
    text.split(' ').forEach(t => { if (!(from.get(t) <= w.lesson)) say(w, `a példamondatban még nem tanult szó: „${t}”${from.has(t) ? ` (${from.get(t)}. lecke)` : ''}`); });
    const forms = [...spanishForms(w).map(f => f.form), ...(isNoun(w) ? [] : [`${baseOf(w.fem || w.en, w)}s`])];
    if (!forms.some(f => ` ${text} `.includes(` ${f} `)) && !(w.id === 'es_uno')) say(w, 'a példamondatban nem szerepel a szó');
  });

  // Hasonló szavak: ne legyen köztük tanult alak, és tényleg közel álljanak egy tanult szóhoz vagy egy kifejezés szavához
  const own = new Set(words.flatMap(w => spanishForms(w).map(f => f.form)));
  const near = [...new Set([...own].flatMap(f => f.split(' ')))].map(plain);
  Object.entries(small.similar).forEach(([form, hu]) => {
    if (own.has(form)) errors.push(`hasonló szavak: a(z) „${form}” tanult alak`);
    if (!hu || BAD_TEXT.test(hu)) errors.push(`hasonló szavak: „${form}” jelentése hiányzik vagy hibás`);
    if (form !== spanishText(form)) errors.push(`hasonló szavak: „${form}” nem kisbetűs, írásjel nélküli alak`);
    if (!near.some(n => editDistance(n, plain(form), 1) <= 1)) errors.push(`hasonló szavak: „${form}” egyik tanult szóhoz sem áll közel`);
  });
  return errors;
}

/** A kész adat: { topics, words, others } – a topics a témakörök neve, az others a funkciószavak és a hasonló szavak jelentése a válaszellenőrzéshez */
export function buildData({ weeks, small, topics }) {
  const words = weeks.flatMap(w => w.words).map(w => {
    const base = baseOf(w.en, w);
    const out = { id: w.id, en: w.en, base, hu: w.hu, pos: w.pos };
    ['g', 'pl', 'fem', 'femHu'].forEach(k => { if (w[k]) out[k] = w[k]; });
    out.ipa = w.ipa || spanishIpa(base);
    out.ex = { es: w.ex[0], hu: w.ex[1] };
    Object.assign(out, { lesson: w.lesson, topic: w.topic, diff: 'A1' });
    ['alt', 'verb', 'irregular', 'forms', 'rection', 'note'].forEach(k => { if (w[k]) out[k] = w[k]; });
    out.review = 'unreviewed';
    return out;
  });
  const others = {};
  small.function.forEach(f => f.w.forEach(t => { others[t] = f.hu; }));
  Object.assign(others, small.similar);
  return { topics, words, others };
}

/** Az appba kerülő igék: amelyiknek már van szókártyája. from: a nyelvtana korábbi leckében jön, mint a kártyája (ser). pluralFrom: a többes száma csak ettől a leckétől tananyag */
export function buildVerbs({ weeks, verbs }) {
  const cards = new Map(weeks.flatMap(w => w.words).filter(w => w.pos === 'v').map(w => [w.en, w]));
  const lesson = v => v.from || cards.get(v.inf).lesson;
  return verbs.filter(v => cards.has(v.inf)).sort((a, b) => lesson(a) - lesson(b)).map(({ inf, from, ...rest }) => {
    const card = cards.get(inf);
    return { inf, id: card.id, hu: card.hu, lesson: from || card.lesson, ...(card.verb === 'ar' && card.lesson < AR_PLURAL_FROM ? { pluralFrom: AR_PLURAL_FROM } : {}), ...rest };
  });
}
export const verbsText = verbs => `{ "verbs": [\n${verbs.map(v => JSON.stringify(v)).join(',\n')}\n] }\n`;

/** A kész nyelvtan és a kész leckék: { grammar, lessons } */
export function buildLessons({ weeks, small, lessonWeeks, grammar }) {
  const names = new Set([...small.names, ...weeks.flatMap(w => w.words).map(w => w.en).filter(en => /^\p{Lu}/u.test(en))]);
  return { grammar: buildPoints(grammar), lessons: lessonWeeks.flatMap(({ week, level, lessons }) => lessons.map(l => buildLesson(week, level, l, names))) };
}

export const wordsText = data => `{\n"topics": ${JSON.stringify(data.topics)},\n"words": [\n${data.words.map(w => JSON.stringify(w)).join(',\n')}\n],\n"others": ${JSON.stringify(data.others)}\n}\n`;
export const hashOf = text => createHash('sha1').update(text).digest('hex').slice(0, 10);

export function indexSource(data, verbs, { grammar, lessons }) {
  const text = wordsText(data);
  const withWords = [...new Set(data.words.map(w => w.lesson))];
  return `// LexiLearn – spanish/index.js (GENERÁLT FÁJL, ne szerkeszd kézzel; előállítja: node tools/build-es.mjs)
// A spanyol tananyag indexe: mi tölthető le, és a tartalom kivonata. Maga a tananyag igény szerint jön az es/ mappából.
export const SPANISH_WORDS = { file: 'es/words.json', hash: '${hashOf(text)}', count: ${data.words.length}, lessons: ${withWords.length}, bytes: ${Buffer.byteLength(text)} };
export const SPANISH_VERBS = { file: 'es/verbs.json', hash: '${hashOf(verbsText(verbs))}', count: ${verbs.length} };
export const SPANISH_GRAMMAR = { file: 'es/grammar.json', hash: '${hashOf(grammarText(grammar))}', count: ${grammar.points.length} };
export const SPANISH_LESSONS = [
${lessons.map(l => `  { id: '${l.id}', no: ${l.no}, week: ${l.week}, title: ${JSON.stringify(l.title)}, titleHu: ${JSON.stringify(l.titleHu)}, tasks: ${l.tasks.length}, hash: '${hashOf(lessonText(l))}' }`).join(',\n')}
];
`;
}

/** Az átnézési jegyzőkönyv szótáblázata, leckénként */
export function reviewTable(data) {
  const lessons = [...new Set(data.words.map(w => w.lesson))];
  return lessons.map(n => [`### ${n}. lecke`, '', '| Szó | Többes szám, nőnemű alak, változat | Jelentés | IPA | Példamondat |', '|---|---|---|---|---|', ...data.words.filter(w => w.lesson === n).map(w => {
    const forms = [w.pl, w.fem && (w.femHu ? `${w.fem} (${w.femHu})` : w.fem), ...(w.forms || []), ...(w.alt || []).map(a => (a.where ? `${a.w} (${a.where})` : a.w))].filter(Boolean).join(', ');
    return `| **${w.en}** | ${forms} | ${w.hu}${w.note ? `<br>_${w.note}_` : ''} | ${w.ipa} | ${w.ex.es}<br>${w.ex.hu} |`;
  })].join('\n')).join('\n\n');
}
const MARK = '<!-- szótáblázat: node tools/build-es.mjs -->';
export const withTable = (doc, data) => `${doc.slice(0, doc.indexOf(MARK) + MARK.length)}\n\n${reviewTable(data)}\n`;
const TASK_MARK = '<!-- feladatok: node tools/build-es.mjs -->';
export const withTasks = (doc, source) => `${doc.slice(0, doc.indexOf(TASK_MARK) + TASK_MARK.length)}\n\n${grammarReview(source.grammar, source.lessonWeeks.flatMap(w => w.lessons))}\n`;

/** Minden kész fájl: { fájl: szöveg } */
export function buildFiles(source) {
  const data = buildData(source), verbs = buildVerbs(source), course = buildLessons(source);
  return {
    [WORDS_FILE]: wordsText(data), [VERBS_FILE]: verbsText(verbs), [GRAMMAR_FILE]: grammarText(course.grammar),
    ...Object.fromEntries(course.lessons.map(l => [lessonFile(l.id), lessonText(l)])),
    [INDEX_FILE]: indexSource(data, verbs, course),
    [REVIEW_FILE]: withTable(readFileSync(REVIEW_FILE, 'utf8'), data),
    [GRAMMAR_REVIEW_FILE]: withTasks(readFileSync(GRAMMAR_REVIEW_FILE, 'utf8'), source)
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const source = readSource();
  const errors = [...checkWords(source), ...checkLessons(source)];
  const count = list => list.reduce((n, x) => n + x, 0);
  errors.forEach(e => console.log(`HIBA  ${e}`));
  console.log(`${count(source.weeks.map(w => w.words.length))} szó, ${source.grammar.points.length} nyelvtani elem, ${count(source.lessonWeeks.flatMap(w => w.lessons).map(l => l.tasks.length))} feladat, ${errors.length} hiba`);
  if (errors.length) process.exit(1);
  if (!process.argv.includes('--check')) {
    Object.entries(buildFiles(source)).forEach(([file, text]) => {
      mkdirSync(path.dirname(file), { recursive: true });
      if (!existsSync(file) || readFileSync(file, 'utf8') !== text) { writeFileSync(file, text); console.log(`→ ${path.relative(ROOT, file)} (${Buffer.byteLength(text)} bájt)`); }
    });
  }
}
