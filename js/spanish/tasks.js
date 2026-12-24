// LexiLearn – spanish/tasks.js
// A spanyol gyakorlómodulok körei: melyik kérdés jöhet, milyen sorrendben, milyen lehetőségekkel (docs/SPANYOL-SPECIFIKACIO.md, 6. pont).
// Tiszta számítás; a haladást és a tananyagot a hívó adja.
import { spanishText } from '../core/answer.js';
import { shuffle } from '../core/util.js';
import { TENSES, conjugate, personsOf, regularized } from './conjugate.js';

const TASK_KINDS = { mean: 'Jelentés', choice: 'Választás', cloze: 'Kiegészítés', order: 'Mondatépítés', fix: 'Hibajavítás' };
const LESSONS_PER_WEEK = 6;

/* ── Miből ───────────────────────────────────────────────── */
// scope: 'started' (elkezdett leckék), 'all' (minden meglévő lecke) vagy a hét száma. A visszaadott függvény azt mondja meg, hogy
// kérdezhető-e az, amihez a megadott leckék mind kellenek. Egy hétbe az tartozik, aminek az utolsó hozzávalója akkor jött.
function scopeTest(scope, { started, lessons }) {
  if (scope === 'started') return need => need.every(n => started.has(n));
  if (scope === 'all') return need => need.every(n => lessons.has(n));
  return need => need.every(n => lessons.has(n)) && Math.ceil(Math.max(...need) / LESSONS_PER_WEEK) === Number(scope);
}

// A ragozott alakok kérdései. A többes szám csak az igéhez megadott leckétől jön (pluralFrom), a vosotros csak kérésre
const conjId = (inf, tense, person) => `${inf}|${tense}|${person}`;
function conjItems(verbs, fits, vosotros = false) {
  return verbs.flatMap(verb => Object.keys(TENSES).flatMap(tense => personsOf(tense)
    .filter(p => (vosotros || p !== '2p') && fits([verb.lesson, TENSES[tense].lesson, (p.endsWith('p') && verb.pluralFrom) || 1]))
    .map(person => ({ id: conjId(verb.inf, tense, person), verb, tense, person }))));
}
// Egy mentett azonosítóból; null, ha ilyen ige vagy alak nincs
function conjItem(id, verbs) {
  const [inf, tense, person] = String(id).split('|');
  const verb = verbs.find(v => v.inf === inf);
  return verb && Object.hasOwn(TENSES, tense) && personsOf(tense).includes(person) ? { id: conjId(inf, tense, person), verb, tense, person } : null;
}
const taskItem = task => ({ id: task.id, task });

/* ── Sorrend ─────────────────────────────────────────────── */
// Előre kerül, amit legutóbb elrontott; aztán ami még nem volt; végül a látottak, a legrégebbitől. A kör ezekből áll, keverve
function pickItems(items, statOf, size) {
  const rank = x => {
    const s = statOf(x);
    if (!s || !(s.c + s.w)) return { group: 1, t: '', s: 0 };
    return { group: s.s ? 2 : 0, t: s.t, s: s.s };
  };
  const ranked = shuffle(items).map(x => ({ x, r: rank(x) }));
  ranked.sort((a, b) => a.r.group - b.r.group || (a.r.t < b.r.t ? -1 : a.r.t > b.r.t ? 1 : 0) || a.r.s - b.r.s);
  return shuffle(ranked.slice(0, size).map(r => r.x));
}

/* ── Lehetőségek ─────────────────────────────────────────── */
// A rossz lehetőségek: a szabályos alak a rendhagyó helyett, és ugyanannak az igének a többi személye, előbb a már tanultak
function conjOptions({ verb, tense, person }, vosotros = false) {
  const right = conjugate(verb, tense, person);
  const seen = new Set([right.form, ...right.alt]);
  const others = shuffle(personsOf(tense).filter(p => p !== person && (vosotros || p !== '2p')));
  const taught = p => !(p.endsWith('p') && verb.pluralFrom);
  const wrong = [regularized(verb, tense, person), ...[...others.filter(taught), ...others.filter(p => !taught(p))].map(p => conjugate(verb, tense, p).form)]
    .filter(form => form && !seen.has(form) && seen.add(form)).slice(0, 3);
  return shuffle([right.form, ...wrong]);
}
const taskOptions = task => shuffle([task.a[0], ...task.d]);

/* ── Mondatépítés: mi a baj a kirakott mondattal ─────────── */
const less = (list, from) => { const rest = [...from]; return list.filter(w => { const i = rest.indexOf(w); if (i < 0) return true; rest.splice(i, 1); return false; }); };
// A legközelebbi jó válaszhoz mérve: { missing, extra }; ha mindkettő üres, csak a sorrend rossz
function orderDiff(given, answers) {
  const got = spanishText(given).split(' ');
  return answers.map(a => { const want = spanishText(a).split(' '); return { missing: less(want, got), extra: less(got, want) }; })
    .reduce((best, d) => (d.missing.length + d.extra.length < best.missing.length + best.extra.length ? d : best));
}

export { LESSONS_PER_WEEK, TASK_KINDS, conjItem, conjItems, conjOptions, orderDiff, pickItems, scopeTest, taskItem, taskOptions };
