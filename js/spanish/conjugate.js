// LexiLearn – spanish/conjugate.js
// Spanyol ragozómotor (docs/SPANYOL-SPECIFIKACIO.md, 7. pont). Tiszta számítás: ige, igeidő és személy → alak és magyarázat.
// Az ige adata csak azt írja le, ami nem jön ki szabályból (es-src/verbs.json):
//   inf       főnévi igenév; a visszaható -se végű (levantarse)
//   change    tőhangváltás: 'e>ie', 'o>ue', 'e>i', 'u>ue', vagy ékezet a tőben: 'i>í', 'u>ú'
//   pres      a jelen idő eltérő alakjai: { '1s': 'tengo' } vagy mind a hat tömbben
//   indef     mind a hat alak (ser, ir, dar, ver); pret: rendhagyó múlt idejű tő (tuv-, dij-)
//   imperf    mind a hat alak (ser, ir, ver)
//   part, ger a rendhagyó participium és gerundium
//   tu, usted a rendhagyó felszólító alak (di; vaya)
// A condicional nem tananyag (D2), ezért itt sincs.
const PERSONS = ['1s', '2s', '3s', '1p', '2p', '3p'];
const PERSON_NAMES = { '1s': 'yo', '2s': 'tú', '3s': 'él, ella, usted', '1p': 'nosotros', '2p': 'vosotros', '3p': 'ellos, ustedes' };
const COMMAND_NAMES = { '2s': 'tú', '3s': 'usted', '2p': 'vosotros', '3p': 'ustedes' };
// lesson: ettől a leckétől tananyag (docs/SPANYOL-TANTERV.md, 4. pont)
const TENSES = {
  pres: { name: 'Jelen idő', es: 'presente', lesson: 1 },
  ira: { name: 'Közeljövő', es: 'ir a + infinitivo', lesson: 31 },
  perf: { name: 'Közelmúlt', es: 'pretérito perfecto', lesson: 37 },
  indef: { name: 'Lezárt múlt', es: 'pretérito indefinido', lesson: 43 },
  imperf: { name: 'Folyamatos múlt', es: 'pretérito imperfecto', lesson: 55 },
  ger: { name: 'Éppen most', es: 'estar + gerundio', lesson: 56 },
  imp: { name: 'Felszólítás', es: 'imperativo', lesson: 79, persons: ['2s', '3s', '2p', '3p'] }
};
const personsOf = tense => TENSES[tense].persons || PERSONS;
const personName = (tense, person) => (tense === 'imp' ? COMMAND_NAMES : PERSON_NAMES)[person];

const REFLEXIVE = ['me', 'te', 'se', 'nos', 'os', 'se'];
const PRES = { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] };
const INDEF = { ar: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'], er: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'] };
const STRONG = ['e', 'iste', 'o', 'imos', 'isteis', 'ieron'];
const IMPERF = { ar: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'], er: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'] };
const HABER = ['he', 'has', 'ha', 'hemos', 'habéis', 'han'];
const VOY = ['voy', 'vas', 'va', 'vamos', 'vais', 'van'];
const ESTOY = ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'];
const ACCENT = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };

/* ── Az ige felbontása ───────────────────────────────────── */
function analyse(verb) {
  const reflexive = /se$/.test(verb.inf);
  const inf = reflexive ? verb.inf.slice(0, -2) : verb.inf;
  const type = inf.slice(-2).normalize('NFD').replace(/\u0301/, '').normalize('NFC');
  const [from, to] = (verb.change || '').split('>');
  return { inf, reflexive, type, stem: inf.slice(0, -2), from, to };
}

// A tőhangváltás a tő utolsó ilyen betűjén: pref-e-r → pref-ie-r, emp-e-z → emp-ie-z
function shift(stem, from, to) {
  const at = from ? stem.lastIndexOf(from) : -1;
  return at < 0 ? stem : stem.slice(0, at) + to + stem.slice(at + from.length);
}
// Az -ir igék második, gyenge váltása (gerundium, a lezárt múlt 3. személye): e → i, o → u
const weak = ({ stem, type, from }) => (type === 'ir' && ['e', 'o'].includes(from) ? shift(stem, from, { e: 'i', o: 'u' }[from]) : stem);

// Ugyanaz a hang más betűvel, ha a rag magánhangzója megváltozik
function beforeE(stem) { // c → qu, g → gu, z → c
  if (/c$/.test(stem)) return `${stem.slice(0, -1)}qu`;
  if (/g$/.test(stem)) return `${stem}u`;
  return /z$/.test(stem) ? `${stem.slice(0, -1)}c` : stem;
}
function beforeO(stem, type) { // -er, -ir igék o és a előtt: g → j, gu → g, c → zc vagy z, ui → uy
  if (/gu$/.test(stem)) return stem.slice(0, -1);
  if (/g$/.test(stem)) return `${stem.slice(0, -1)}j`;
  if (/[aeiou]c$/.test(stem)) return `${stem.slice(0, -1)}zc`;
  if (/c$/.test(stem)) return `${stem.slice(0, -1)}z`;
  return type === 'ir' && /u$/.test(stem) ? `${stem}y` : stem;
}
const addsY = ({ stem, type }) => type === 'ir' && /[^gq]u$/.test(stem); // construir: construyes
const openStem = stem => /[aeo]$/.test(stem) || /[^gq]u$/.test(stem); // leer, construir: a rag i-je y lesz két magánhangzó közt

// A hangsúlyos magánhangzó ékezetet kap, amikor a szó egy névmással hosszabb lesz (levanta → levántate, duchando → duchándome)
function stressed(form) {
  if (/[áéíóú]/.test(form)) return form;
  const nuclei = [];
  for (const m of form.replace(/([gq])u(?=[ei])/g, '$1_').matchAll(/[iu]?[aeo][iu]?|[iu]+/g)) nuclei.push([m.index, m[0]]);
  if (nuclei.length < 2) return form;
  const [at, group] = nuclei[/[aeiouns]$/.test(form) ? nuclei.length - 2 : nuclei.length - 1];
  const inner = group.search(/[aeo]/), i = at + (inner < 0 ? group.length - 1 : inner);
  return form.slice(0, i) + ACCENT[form[i]] + form.slice(i + 1);
}

/* ── Igeidők ─────────────────────────────────────────────── */
function present(verb, i) {
  const v = analyse(verb);
  const own = Array.isArray(verb.pres) ? verb.pres[i] : verb.pres?.[PERSONS[i]];
  if (own) return { form: own, irregular: true, rule: Array.isArray(verb.pres) || i ? 'own' : 'ownYo' };
  const changes = v.from && ![3, 4].includes(i);
  let stem = changes ? shift(v.stem, v.from, v.to) : v.stem;
  let rule = changes ? 'change' : 'regular';
  if (!i && v.type !== 'ar') { const next = beforeO(stem, v.type); if (next !== stem) rule = 'spelling'; stem = next; }
  else if (addsY(v) && ![3, 4].includes(i)) { stem += 'y'; rule = 'spelling'; }
  const end = PRES[v.type][i];
  return { form: stem + end, irregular: rule !== 'regular', rule, stem, end };
}

function indefinite(verb, i) {
  if (verb.indef) return { form: verb.indef[i], irregular: true, rule: 'own' };
  const v = analyse(verb);
  if (verb.pret) {
    const end = i === 5 && /j$/.test(verb.pret) ? 'eron' : STRONG[i];
    const stem = i === 2 && /ic$/.test(verb.pret) ? `${verb.pret.slice(0, -1)}z` : verb.pret; // hice, hizo
    return { form: stem + end, irregular: true, rule: 'strong', stem, end };
  }
  if (v.type === 'ar') {
    const stem = i ? v.stem : beforeE(v.stem);
    return { form: stem + INDEF.ar[i], irregular: stem !== v.stem, rule: stem !== v.stem ? 'spelling' : 'regular', stem, end: INDEF.ar[i] };
  }
  const third = i === 2 || i === 5, stem = third ? weak(v) : v.stem;
  let end = INDEF.er[i], rule = stem !== v.stem ? 'change' : 'regular';
  if (openStem(v.stem)) {
    if (third) { end = end.replace('i', 'y'); rule = 'spelling'; }
    else if (/[aeo]$/.test(v.stem)) end = end.replace(/^i/, 'í');
  }
  return { form: stem + end, irregular: rule !== 'regular', rule, stem, end };
}

function imperfect(verb, i) {
  if (verb.imperf) return { form: verb.imperf[i], irregular: true, rule: 'own' };
  const v = analyse(verb), end = IMPERF[v.type === 'ar' ? 'ar' : 'er'][i];
  return { form: v.stem + end, irregular: false, rule: 'regular', stem: v.stem, end };
}

function participle(verb) {
  if (verb.part) return verb.part;
  const { stem, type } = analyse(verb);
  if (type === 'ar') return `${stem}ado`;
  return `${stem}${/[aeo]$/.test(stem) ? 'í' : 'i'}do`; // leído, de construido
}

function gerund(verb) {
  if (verb.ger) return verb.ger;
  const v = analyse(verb);
  if (v.type === 'ar') return `${v.stem}ando`;
  return `${weak(v)}${openStem(v.stem) ? 'yendo' : 'iendo'}`;
}

// Állító felszólítás. A tú alakja a jelen idő 3. személye, az usted és az ustedes a yo-alak tövéből jön
function command(verb, person) {
  const v = analyse(verb);
  if (person === '2p') {
    const base = `${v.inf.slice(0, -1)}d`;
    if (!v.reflexive) return { form: base, irregular: false, rule: 'regular' };
    return { form: `${v.type === 'ir' ? `${v.inf.slice(0, -2)}í` : v.inf.slice(0, -1)}os`, irregular: false, rule: 'regular' };
  }
  let form, rule;
  if (person === '2s') {
    form = verb.tu || present(verb, 2).form;
    rule = verb.tu ? 'own' : v.from ? 'change' : 'regular';
  } else {
    if (verb.usted) form = verb.usted;
    else if (v.type === 'ar') form = `${beforeE(present(verb, 0).form.slice(0, -1))}e`;
    else form = `${present(verb, 0).form.slice(0, -1)}a`;
    rule = verb.usted ? 'own' : present(verb, 0).irregular ? 'fromYo' : beforeE(v.stem) !== v.stem && v.type === 'ar' ? 'spelling' : 'regular';
    if (person === '3p') form = `${stripAccent(form, verb.usted)}n`;
  }
  if (v.reflexive) form = `${stressed(form)}${person === '2s' ? 'te' : 'se'}`;
  return { form, irregular: rule !== 'regular', rule };
}
// dé → den, esté → estén: egy szótagos alaknál a többes számban nem kell ékezet
const stripAccent = (form, own) => (own && /^[^aeiouáéíóú]*[áéíóú]$/.test(form) ? form.normalize('NFD').replace(/\u0301/g, '').normalize('NFC') : form);

/**
 * Egy alak.
 * @returns {{ form: string, alt: string[], irregular: boolean, rule: string, stem?: string, end?: string }}
 *   alt: ugyanolyan jó másik alak (voy a ducharme, me voy a duchar)
 */
function conjugate(verb, tense, person) {
  const i = PERSONS.indexOf(person), v = analyse(verb);
  if (i < 0 || !TENSES[tense] || !personsOf(tense).includes(person)) return null;
  const pron = v.reflexive ? `${REFLEXIVE[i]} ` : '';
  const simple = r => ({ alt: [], ...r, form: pron + r.form });
  if (tense === 'pres') return simple(present(verb, i));
  if (tense === 'indef') return simple(indefinite(verb, i));
  if (tense === 'imperf') return simple(imperfect(verb, i));
  if (tense === 'perf') return { form: `${pron}${HABER[i]} ${participle(verb)}`, alt: [], irregular: !!verb.part, rule: verb.part ? 'own' : 'regular' };
  if (tense === 'ira') return { form: `${VOY[i]} a ${v.inf}${pron.trim()}`, alt: pron ? [`${pron}${VOY[i]} a ${v.inf}`] : [], irregular: false, rule: 'regular' };
  if (tense === 'ger') {
    const g = gerund(verb), regular = `${v.stem}${v.type === 'ar' ? 'ando' : 'iendo'}`;
    return { form: `${pron}${ESTOY[i]} ${g}`, alt: pron ? [`${ESTOY[i]} ${stressed(g)}${pron.trim()}`] : [], irregular: g !== regular, rule: g === regular ? 'regular' : verb.ger ? 'own' : 'change' };
  }
  return { alt: [], ...command(verb, person) };
}

// A szabályos alak a rendhagyóhoz: ezt írja be a legtöbb tanuló (yo teno, yo sabo). A választós kérdés rossz lehetőségeihez
function regularized(verb, tense, person) {
  const plainVerb = { inf: verb.inf };
  return conjugate(plainVerb, tense, person)?.form;
}

/* ── Magyarázat ──────────────────────────────────────────── */
const ENDINGS = { ar: '-ar', er: '-er', ir: '-ir' };
function explain(verb, tense, person) {
  const c = conjugate(verb, tense, person), v = analyse(verb);
  if (!c) return '';
  const who = personName(tense, person);
  const refl = v.reflexive && !['imp', 'ira'].includes(tense) ? ` A visszaható névmás (${REFLEXIVE[PERSONS.indexOf(person)]}) az ige előtt áll.` : '';
  const kind = `${ENDINGS[v.type]} végű ige`;
  const letters = 'A hang ugyanaz marad, ezért változik az írás.';
  const simple = {
    regular: () => `Szabályos ${kind}: a tő (${c.stem}-) és a rag (-${c.end}).`,
    change: () => `Tőhangváltás (${v.from} → ${tense === 'pres' ? v.to : { e: 'i', o: 'u' }[v.from]}): ${c.stem}- + -${c.end}.${tense === 'pres' ? ' A nosotros és a vosotros alakban nem változik.' : ' Csak a harmadik személyekben.'}`,
    spelling: () => `Szabályos rag (-${c.end}), de a tő ${c.stem}- lesz. ${letters}`,
    ownYo: () => 'Csak a yo-alak rendhagyó, ezt külön kell megtanulni.',
    own: () => 'Rendhagyó alak, ezt külön kell megtanulni.',
    strong: () => `Rendhagyó múlt idejű tő: ${verb.pret}-. A rag hangsúlytalan, ezért nincs rajta ékezet.`
  };
  if (['pres', 'indef', 'imperf'].includes(tense)) return simple[c.rule]() + refl;
  if (tense === 'perf') return `A haber jelen ideje (${HABER[PERSONS.indexOf(person)]}) és a participium: ${participle(verb)}${verb.part ? ', ez rendhagyó' : ''}. A participium minden személyben ugyanaz.${refl}`;
  if (tense === 'ira') return `Az ir jelen ideje (${VOY[PERSONS.indexOf(person)]}), utána a és a főnévi igenév.${c.alt.length ? ` A névmás a végére kerül, vagy az egész elé: ${c.alt[0]}.` : ''}`;
  if (tense === 'ger') return `Az estar jelen ideje (${ESTOY[PERSONS.indexOf(person)]}) és a gerundium: ${gerund(verb)}.${c.alt.length ? ` A névmás a gerundium végén is állhat: ${c.alt[0]}.` : ''}`;
  const attach = v.reflexive ? ' A névmás a szó végére kerül.' : '';
  if (person === '2p') return `A főnévi igenév r-je helyett d${v.reflexive ? ', névmással ez is kiesik' : ''}. Spanyolországban használják.`;
  if (c.rule === 'own') return `Rendhagyó felszólító alak (${who}), ezt külön kell megtanulni.${attach}`;
  if (person === '2s') return `Tegezve a felszólítás ugyanaz, mint a jelen idő harmadik személye.${attach}`;
  return `Magázva a yo-alak tövéből: ${conjugate(verb, 'pres', '1s').form.split(' ').at(-1)}, a rag ${v.type === 'ar' ? 'e' : 'a'}${person === '3p' ? 'n' : ''}.${c.rule === 'spelling' ? ` ${letters}` : ''}${attach}`;
}

/* ── Alakjegyzék és ellenőrzés ───────────────────────────── */
// Minden ige minden alakja: alak → [{ inf, tense, person }]. Az összetett alak egészben kerül be (he hablado)
function formIndex(verbs) {
  const index = new Map();
  const add = (form, at) => { if (!index.has(form)) index.set(form, []); index.get(form).push(at); };
  verbs.forEach(verb => Object.keys(TENSES).forEach(tense => personsOf(tense).forEach(person => {
    const c = conjugate(verb, tense, person);
    [c.form, ...c.alt].forEach(form => add(form, { inf: verb.inf, tense, person }));
  })));
  return index;
}

const describe = ({ inf, tense, person }) => `${inf}, ${TENSES[tense].name.toLowerCase()}, ${personName(tense, person)}`;

export { PERSONS, PERSON_NAMES, TENSES, conjugate, describe, explain, formIndex, gerund, participle, personName, personsOf, regularized, stressed };
