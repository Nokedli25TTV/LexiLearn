// LexiLearn – tools/es-lessons.mjs
// A spanyol nyelvtan és a leckefeladatok ellenőrzője és építője; a tools/build-es.mjs hívja.
//
// Forrás: es-src/grammar.json { points, twins } és es-src/lessons/wNN.json (egy hét hat leckéje). A magyar szövegben a spanyol részt
// kapcsos zárójel jelöli: {me llamo}. A feladat mezői:
//   id     állandó, a haladás ehhez kötődik: új feladat a lecke végére kerül, törölt feladat azonosítója nem kerül újra elő
//   t      mean (jelentés), choice (nyelvtani választás), cloze (kiegészítés), order (mondatépítés), fix (hibajavítás)
//   g      a nyelvtani elemek; az első a fő elem
//   q, hu  a kérdés (___ a hely) és a magyar mondat; ask: a kérdés szövege, ha nem mondat; odd: a hibás mondat nem létező szavai
//   a, d   a jó válaszok (az első a megoldás) és a rossz választási lehetőségek; extra: a fölösleges szócsempék
//   why    a magyarázat
import { spanishText } from '../js/core/answer.js';

export const TASK_KINDS = { mean: 'Jelentés', choice: 'Választás', cloze: 'Kiegészítés', order: 'Mondatépítés', fix: 'Hibajavítás' };
const TASK_FIELDS = ['id', 't', 'g', 'ask', 'q', 'hu', 'a', 'd', 'extra', 'odd', 'why'];
const POINT_FIELDS = ['id', 'lesson', 'level', 'use', 'title', 'pattern', 'text', 'table', 'verb', 'ex', 'trap', 'odd'];
const USES = ['aktív', 'fordulat', 'felismerés', 'kiegészítő'];
const GAP = '___';
const MIN_TASKS = 6; // elemenként legalább ennyi feladat kell, hogy az elemre szűrt kör ne ugyanazt a néhányat ismételje

const plainMarks = s => String(s).replace(/[{}]/g, '');
const spanishParts = s => [...String(s).matchAll(/\{([^{}]*)\}/g)].map(m => m[1]);
const tokensOf = s => spanishText(s).split(' ').filter(Boolean);
export const fillGap = (q, answer) => q.replace(GAP, answer);
// A kitöltött, jó mondatok: ezeken fut az egyeztetés ellenőrzése is
export const solutionsOf = t => (t.t === 'mean' ? [t.q] : t.q?.includes(GAP) ? t.a.map(a => fillGap(t.q, a)) : t.a);

/* ── Egyeztetés: névelő, birtokos névmás + főnév; névmás + ige ─────────── */
const DET = {
  el: 'ms', la: 'fs', los: 'mp', las: 'fp', un: 'ms', una: 'fs', unos: 'mp', unas: 'fp', mi: 's', tu: 's', su: 's', mis: 'p', tus: 'p', sus: 'p',
  nuestro: 'ms', nuestra: 'fs', nuestros: 'mp', nuestras: 'fp', cuántos: 'mp', cuántas: 'fp'
};
const SUBJECT = { yo: '1s', tú: '2s', él: '3s', ella: '3s', usted: '3s', nosotros: '1p', nosotras: '1p', ellos: '3p', ellas: '3p', ustedes: '3p' };
function nounForms(words) {
  const forms = new Map();
  const add = (text, tag) => { const f = spanishText(text).replace(/^(el|la|los|las) /, ''); if (!forms.has(f)) forms.set(f, new Set()); forms.get(f).add(tag); };
  words.filter(w => w.pos === 'n').forEach(w => {
    const plural = /^l[ao]s /.test(w.en);
    add(w.en, `${w.g}${plural ? 'p' : 's'}`);
    if (w.pl) add(w.pl, `${w.g}p`);
    if (w.fem) { add(w.fem, 'fs'); add(`${w.fem}s`, 'fp'); }
    if (w.en === `el ${spanishText(w.fem || '').replace(/^la /, '')}`) add(w.pl, 'fp'); // estudiante, policía: mindkét nem
  });
  return forms;
}
function agreementErrors(sentence, nouns, persons) {
  const t = tokensOf(sentence), errors = [];
  t.forEach((word, i) => {
    const next = t[i + 1];
    const want = DET[word], tags = next && nouns.get(next);
    if (want && tags && ![...tags].some(tag => tag.endsWith(want) || tag === want)) errors.push(`„${word} ${next}” nem illik össze`);
    if (SUBJECT[word] && persons.has(next) && !persons.get(next).has(SUBJECT[word])) errors.push(`„${word} ${next}” nem illik össze`);
  });
  return errors;
}

/**
 * Az összes szabály. Üres tömb, ha minden rendben.
 * @param {{ grammar: object, lessons: object[], words: object[], verbs: object[] }} source a hetek egy listában
 * @param {(form: string, lesson: number) => string} notYet '' vagy az ok, amiért az alak abban a leckében még nem szerepelhet
 * @param {RegExp} badText a szövegben tiltott jelek
 * @param {(verb: object) => { form: string, person: string }[]} formsOf az ige jelen idejű alakjai
 */
export function checkGrammar({ grammar, lessons, words, verbs }, notYet, badText, formsOf) {
  const errors = [];
  const points = new Map(grammar.points.map(p => [p.id, p]));
  const nouns = nounForms(words);
  const persons = new Map();
  verbs.forEach(v => formsOf(v).forEach(({ form, person }) => form.split(' ').forEach(f => { if (!persons.has(f)) persons.set(f, new Set()); persons.get(f).add(person); })));

  const checkText = (say, texts) => texts.filter(Boolean).forEach(text => {
    if (badText.test(plainMarks(text))) say(`gondolatjel, felkiáltójel, képjel vagy fölösleges szóköz: „${text}”`);
    if ((text.match(/\{/g) || []).length !== (text.match(/\}/g) || []).length) say(`páratlan kapcsos zárójel: „${text}”`);
    if (/[<>&]/.test(text)) say(`tiltott jel: „${text}”`);
    if (text !== text.normalize('NFC')) say('nem NFC alakú szöveg');
  });
  const checkSpanish = (say, lesson, texts, odd = []) => texts.forEach(text => tokensOf(text).filter(w => !odd.includes(w)).forEach(w => {
    const why = notYet(w, lesson);
    if (why) say(`még nem tanult szó: „${w}”${why} („${text}”)`);
  }));
  const checkSentence = (say, text) => {
    if ((text.match(/\?/g) || []).length !== (text.match(/¿/g) || []).length) say(`a spanyol kérdés eleje is kérdőjelet kap: „${text}”`);
    if (/[.?]$/.test(text) && !/^[¿]?(\p{Lu}|_)/u.test(text)) say(`a mondat nagybetűvel kezdődik: „${text}”`);
  };

  // Nyelvtani elemek
  if (points.size !== grammar.points.length) errors.push('nyelvtan: ismétlődő azonosító');
  grammar.points.forEach((p, i) => {
    const say = text => errors.push(`${p.id}: ${text}`);
    Object.keys(p).filter(k => !POINT_FIELDS.includes(k)).forEach(k => say(`ismeretlen mező: ${k}`));
    if (!/^[a-z][a-z-]*$/.test(p.id)) say('hibás azonosító');
    if (i && p.lesson < grammar.points[i - 1].lesson) say('az elemek nem leckesorrendben állnak');
    if (!USES.includes(p.use) || !['A1', 'A2'].includes(p.level)) say('hiányzó vagy ismeretlen elvárás vagy szint');
    if (!p.title || !p.pattern || !p.text?.length || !(p.ex?.length >= 2) || p.trap?.length !== 3) {
      say('hiányzó rész: cím, minta, szöveg, legalább két példa vagy a tipikus hiba');
      return; // a hiányos elem többi vizsgálata félrevezető volna
    }
    if (!p.table && !p.verb && !['ser-de', 'foglalkozas', 'tengo-anos', 'kerdoszavak'].includes(p.id)) say('hiányzik a táblázat');
    const cells = p.table ? [...p.table.head, ...p.table.rows.flat()] : [];
    if (p.table && p.table.rows.some(r => r.length !== p.table.head.length)) say('a táblázat sorai nem egyforma hosszúak');
    if (p.verb && !verbs.some(v => v.inf === p.verb.inf)) say(`ismeretlen ige: ${p.verb.inf}`);
    checkText(say, [p.title, ...p.text, ...cells, ...p.ex.map(e => e[1]), p.trap[2]]);
    // Az odd a hibás mondat nem létező és a magyarázatban csak megemlített, később tanult szava (a {ser} neve, az {él} és az {el} különbsége)
    checkSpanish(say, p.lesson, [p.pattern, ...p.ex.map(e => e[0]), p.trap[1], ...cells.flatMap(spanishParts)]);
    checkSpanish(say, p.lesson, [p.trap[0], ...[...p.text, p.trap[2]].flatMap(spanishParts)], p.odd);
    [...p.ex.map(e => e[0]), p.trap[0], p.trap[1]].forEach(s => checkSentence(say, s));
    [...p.ex.map(e => e[0]), p.trap[1]].forEach(s => agreementErrors(s, nouns, persons).forEach(say));
    if (![...p.ex.flat(), p.trap[0], p.trap[1], p.trap[2]].every(s => /[.?]$/.test(plainMarks(s)))) say('a példák és a magyarázat írásjellel végződnek');
    const count = lessons.flatMap(l => l.tasks).filter(t => t.g?.includes(p.id)).length;
    if (count < MIN_TASKS) say(`${count} feladat, legalább ${MIN_TASKS} kell`);
  });

  // Leckék
  const ids = new Set(), texts = new Map();
  lessons.forEach((l, i) => {
    const say = text => errors.push(`${l.no}. lecke: ${text}`);
    if (l.no !== i + 1) say('a leckék nem folytonos sorrendben állnak');
    checkText(say, [l.titleHu, l.goal]);
    if (!l.title || !l.titleHu || !/[.]$/.test(l.goal || '')) say('hiányzó cím vagy cél');
    const own = grammar.points.filter(p => p.lesson === l.no).map(p => p.id);
    if (JSON.stringify(own) !== JSON.stringify(l.grammar)) say(`a lecke új nyelvtana: ${own.join(', ') || 'nincs'}`);
    if (l.back.some(n => n >= l.no)) say('csak korábbi leckére hivatkozhat vissza');
    own.forEach(id => { if (!l.tasks.some(t => t.g[0] === id)) say(`nincs feladat az új elemhez: ${id}`); });
    l.tasks.forEach(t => checkTask(l, t));
  });

  function checkTask(l, t) {
    const say = text => errors.push(`${t.id || `${l.no}. lecke`}: ${text}`);
    Object.keys(t).filter(k => !TASK_FIELDS.includes(k)).forEach(k => say(`ismeretlen mező: ${k}`));
    if (!new RegExp(`^es${String(l.no).padStart(3, '0')}-\\d\\d$`).test(t.id || '')) say('hibás azonosító');
    if (ids.has(t.id)) say('ismétlődő azonosító');
    ids.add(t.id);
    if (!TASK_KINDS[t.t]) return say(`ismeretlen feladattípus: ${t.t}`);
    if (!t.g?.length) say('hiányzik a nyelvtani elem');
    (t.g || []).forEach(g => { if (!points.has(g)) say(`ismeretlen nyelvtani elem: ${g}`); else if (points.get(g).lesson > l.no) say(`későbbi nyelvtani elem: ${g}`); });
    if (!t.why || !/[.?]$/.test(plainMarks(t.why).replace(/[)]$/, ''))) say('hiányzik a magyarázat, vagy nem mondat');
    if (!t.a?.length) return say('hiányzik a jó válasz');
    const key = `${t.t}|${t.q || t.hu}|${t.a[0]}`;
    if (texts.has(key)) say(`ugyanaz a feladat: ${texts.get(key)}`);
    texts.set(key, t.id);
    const same = (x, y) => (t.t === 'mean' ? x.toLowerCase() === y.toLowerCase() : spanishText(x) === spanishText(y));
    const options = t.t === 'order' ? [] : t.d || [];
    const need = { mean: 3, order: 0 }[t.t] ?? 2;
    if (options.length !== need) say(`${need} rossz választási lehetőség kell`);
    [...t.a, ...options].forEach((x, i, all) => { if (all.findIndex(y => same(x, y)) !== i) say(`ismétlődő válasz: „${x}”`); });
    if (t.t !== 'mean' && !t.hu) say('hiányzik a magyar mondat');
    if (t.t === 'mean' && (t.hu || t.a.length !== 1)) say('a jelentéskérdésnek egy jó válasza van, és nem írjuk ki a fordítását');
    checkText(say, [t.hu, t.ask, t.why, ...(t.t === 'mean' ? [...t.a, ...options] : [])]);
    if (t.t === 'mean') {
      const longest = Math.max(...options.map(x => x.length)), shortest = Math.min(...options.map(x => x.length));
      if (t.a[0].length > longest * 1.25 || t.a[0].length < shortest * 0.75) say('a jó válasz a hosszáról felismerhető');
    }

    // Kérdés és hely
    const gaps = (t.q?.match(/___/g) || []).length;
    if (['choice', 'cloze'].includes(t.t) && !t.ask && gaps !== 1) say('a kérdésben egy hely (___) kell');
    if (t.ask && (t.q || t.t !== 'choice')) say('az ask csak választásnál, mondat helyett állhat');
    if (['mean', 'fix'].includes(t.t) && (!t.q || gaps)) say('hiányzik a mondat, vagy hely van benne');
    if (t.t === 'order' && t.q) say('a mondatépítésnek nincs spanyol kérdése');
    if (t.odd && t.t !== 'fix') say('nem létező szó csak a hibajavítás kérdésében állhat');

    // Csak tanult szó; a jó mondatban az egyeztetés is
    checkSpanish(say, l.no, [t.q || '', ...(t.t === 'mean' ? [] : [...t.a, ...options]), ...(t.extra || [])], t.odd);
    if (t.odd && t.a.some(x => tokensOf(x).some(w => t.odd.includes(w)))) say('a jó válaszban nem létező szó áll');
    checkSpanish(say, l.no, spanishParts(t.why), t.odd);
    solutionsOf(t).forEach(s => { checkSentence(say, s); agreementErrors(s, nouns, persons).forEach(say); });
    if (t.t === 'fix') {
      checkSentence(say, t.q);
      if (t.a.some(x => same(x, t.q)) || options.some(x => same(x, t.q))) say('a hibás mondat a válaszok közt is szerepel');
    }
    if (t.t === 'order') {
      const tiles = [...tokensOf(t.a[0]), ...(t.extra || [])];
      if (!t.extra?.length) say('legalább egy fölösleges szócsempe kell');
      if (tokensOf(t.a[0]).length < 3) say('a mondat rövidebb három szónál');
      (t.extra || []).forEach(x => { if (tokensOf(t.a[0]).includes(spanishText(x))) say(`a fölösleges csempe a mondatban is szerepel: ${x}`); });
      t.a.slice(1).forEach(x => { const left = [...tiles]; tokensOf(x).forEach(w => { const at = left.indexOf(w); if (at < 0) say(`a másik jó sorrend nem rakható ki: „${x}”`); else left.splice(at, 1); }); });
    } else if (t.extra) say('fölösleges csempe csak a mondatépítésnél lehet');
  }

  // Ikeralakok: az ékezet nélküli párjuk egy tanult szónak
  Object.entries(grammar.twins).forEach(([form, hu]) => {
    if (form !== spanishText(form) || form !== form.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) errors.push(`ikeralakok: „${form}” nem ékezet nélküli alak`);
    if (!hu || badText.test(hu)) errors.push(`ikeralakok: „${form}” jelentése hiányzik vagy hibás`);
  });
  return errors;
}

/* ── Építés ──────────────────────────────────────────────── */
/** A mondat szócsempéi: írásjel nélkül, a mondatkezdő nagybetű nélkül, a tulajdonnév nagybetűjével */
export const tilesOf = (sentence, extra, names) => [
  ...sentence.replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim().split(/\s+/).map(w => (names.has(w) ? w : w.toLowerCase())), ...extra
];

export function buildLesson(week, level, lesson, names) {
  const { no, title, titleHu, goal, grammar, back, tasks } = lesson;
  return {
    id: `es${String(no).padStart(3, '0')}`, no, week, level, review: 'unreviewed', title, titleHu, goal, grammar, back,
    tasks: tasks.map(({ extra, odd, ...t }) => { // az odd csak az ellenőrzőé
      void odd;
      return t.t === 'order' ? { ...t, tiles: tilesOf(t.a[0], extra, names) } : t;
    })
  };
}
export const buildPoints = grammar => ({ points: grammar.points.map(({ odd, ...p }) => { void odd; return { ...p, review: 'unreviewed' }; }), twins: grammar.twins });

export const lessonText = l => { const { tasks, ...head } = l; return `{ ${JSON.stringify(head).slice(1, -1)}, "tasks": [\n${tasks.map(t => JSON.stringify(t)).join(',\n')}\n] }\n`; };
export const grammarText = g => `{ "points": [\n${g.points.map(p => JSON.stringify(p)).join(',\n')}\n], "twins": ${JSON.stringify(g.twins)} }\n`;

/** Az átnézési jegyzőkönyv táblázatai: minden elem és feladat, ahogy az appba kerül */
export function grammarReview(grammar, lessons) {
  const cell = s => String(s).replace(/\{([^{}]*)\}/g, '**$1**').replace(/\|/g, '\\|').replace(/___/g, '\\_\\_\\_');
  const points = grammar.points.map(p => `| ${p.lesson} | **${p.title}**<br>\`${p.id}\`, ${p.level}, ${p.use} | ${p.text.map(cell).join('<br>')} | ${p.ex.map(([es, hu]) => `**${es}** ${hu}`).join('<br>')} | ~~${p.trap[0]}~~<br>**${p.trap[1]}**<br>${cell(p.trap[2])} |`);
  const tasks = lessons.map(l => [`#### ${l.no}. lecke: ${l.title}`, '', '| Azonosító | Típus | Feladat | Jó válasz | Rossz lehetőségek, fölösleges szavak | Magyarázat |', '|---|---|---|---|---|---|', ...l.tasks.map(t =>
    `| ${t.id} | ${TASK_KINDS[t.t]}<br>${t.g.join(', ')} | ${[t.ask, t.q, t.hu].filter(Boolean).map(cell).join('<br>')} | ${t.a.map(cell).join('<br>')} | ${(t.d || t.extra || []).map(cell).join('<br>')} | ${cell(t.why)} |`)].join('\n'));
  return ['### Nyelvtani elemek', '', '| Lecke | Elem | Magyarázat | Példák | Tipikus hiba |', '|---|---|---|---|---|', ...points, '', '### Feladatok', '', tasks.join('\n\n')].join('\n');
}
