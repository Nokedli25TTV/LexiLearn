// LexiLearn – sentence/engine.js (V13.157)
// A Mondat-Mester tiszta logikája, a NihonCore Mondat-Mester motorjából (initPracticePage és a közös
// mondat-ellenőrző, NihonCorePuzzle), DOM nélkül: a szűrés (szint, mód, funkció, idő, stílus), a partikula-hely
// hibájának elemzése (a rossz és a helyes partikula, miért itt, a hibaszabály) és a mondat-puzzle ellenőrzése
// (a mondat eredeti sorrendje mindig jó; összetett állítmánynál az első igétől kötött a sorrend, előtte a
// „szó + partikula” egységek felcserélhetők). A szövegekben **X** a kiemelés (a felület emeli ki, HTML nélkül).
// A NihonCore szövegei a LexiLearn tipográfiájával (gondolatjel és felkiáltójel nélkül, „…” idézőjel); a
// „token” helyett „szó”. A szerepek magyarázata a NihonCore kilenc szerepén túl (LexiLearn-kiegészítés): az
// adat minden szerepére (a cselekvés helyszíne, az időpont, a kiindulópont, a végpont, az eszköz, az útvonal, az
// idézet, a mondat végi か, ね, よ, az adás-kapás, a feltétel, az ok, a változás eredménye, a 〜ても, 〜てはいけません
// szerkezet és a többi).
import { ERROR_RULES, PARTICLES } from './data.js';

export const LEVELS = ['N5', 'N4', 'N3'];
export const LEVEL_NAMES = { N5: 'Alapok', N4: 'Középhaladó', N3: 'Komplex' };
export const MODES = { particles: 'Partikula-kitöltő', puzzle: 'Mondat-puzzle' };
export const DIMS = {
  fn: { label: 'Funkció', values: { Affirmative: 'Állító', Negative: 'Tagadó', Question: 'Kérdő' } },
  tense: { label: 'Idő', values: { 'Non-Past': 'Jelen / jövő', Past: 'Múlt', Progressive: 'Folyamatos' } },
  reg: { label: 'Stílus', values: { Polite: 'Udvarias', Casual: 'Bizalmas' } }
};
const META_LABELS = { ...DIMS.fn.values, ...DIMS.tense.values, ...DIMS.reg.values };
export const metaLabel = v => META_LABELS[v] || v;

export const particleById = id => PARTICLES.find(p => p.id === id) || null;

// A Funkció-szűrő három értéket ismer; az N4 mondatok részletes címkéi (Desire, Condition (Tara) …) ezekre
// képződnek le (a NihonCore szerint)
export function sentenceFunction(s) {
  const f = s.metadata?.function || '';
  if (f === 'Affirmative' || f === 'Negative' || f === 'Question') return f;
  if (/Negative/.test(f)) return 'Negative';
  if (/Question|Asking/.test(f)) return 'Question';
  return 'Affirmative';
}

// Partikula-mód: csak az a mondat, amelyben van kitöltendő partikula, és mindegyik a tálcán van
const TRAY_IDS = new Set(PARTICLES.map(p => p.id));
export function particleSolvable(s) {
  const ps = s.tokens.filter(t => t.type === 'particle');
  return ps.length > 0 && ps.every(t => TRAY_IDS.has(t.romaji));
}

// opts: { level, mode, fn: { Affirmative: true, … }, tense: { … }, reg: { … } }
// V13.163: a tanulási út lépése (a NihonCore matchesIdRanges és matchesParticleFocus szabálya). Felsorolt mondatoknál
// (ids) pontosan azok; különben a leckéhez kötött mondat (lesson mező) nem kerül a körbe (az csak a saját lépésében jön
// elő), az idRanges az s_n5_NNN mondatok tartománya, a particlesOnly: minden partikula ezek közül, a particlesAny:
// legalább egy ezek közül
export function sentenceStepMatch(s, step) {
  if (!step) return true;
  if (step.ids) return step.ids.includes(s.id);
  if (s.lesson) return false;
  if (step.idRanges) {
    const m = /^s_n5_(\d+)$/.exec(s.id || '');
    if (!m) return false;
    const n = Number(m[1]);
    if (!step.idRanges.some(([a, b]) => n >= a && n <= b)) return false;
  }
  const ps = (s.tokens || []).filter(t => t.type === 'particle').map(t => t.jp);
  if (step.particlesOnly && !(ps.length && ps.every(p => step.particlesOnly.includes(p)))) return false;
  if (step.particlesAny && !ps.some(p => step.particlesAny.includes(p))) return false;
  return true;
}

export function filterSentences(list, opts) {
  return (list || []).filter(s => {
    if (s.level !== opts.level) return false;
    if (opts.mode === 'particles' && !particleSolvable(s)) return false;
    if (opts.step && !sentenceStepMatch(s, opts.step)) return false;
    if (!opts.fn[sentenceFunction(s)]) return false;
    if (!opts.tense[s.metadata.tense]) return false;
    if (!opts.reg[s.metadata.register]) return false;
    return true;
  });
}

export const slotIndices = s => s.tokens.map((t, i) => (t.type === 'particle' ? i : -1)).filter(i => i >= 0);
export const sentenceJp = s => s.tokens.map(t => t.jp).join('');

/* ── Partikula-kitöltő: a hibás hely elemzése ─────────────────────────────── */

export function explainRole(role, s, slotIdx, expected) {
  let noun = null;
  for (let i = slotIdx - 1; i >= 0; i--) {
    if (s.tokens[i].type === 'word') { noun = s.tokens[i]; break; }
  }
  const n = noun?.hu ? `„${noun.hu}”` : 'az előtte álló szó';
  const verb = s.tokens.find(t => t.type === 'verb');
  const v = verb?.hu || 'a cselekvés';
  const p = `**${expected.jp}**`;
  switch (role) {
    case 'topic': return `A ${p} azért helyes, mert ${n} itt a mondat témája: róla beszélünk.`;
    case 'subject': return `A ${p} azért helyes, mert ${n} itt új vagy hangsúlyos információ: fókuszt jelöl.`;
    case 'object': return `A ${p} azért helyes, mert ${n} itt a közvetlen tárgy: amit ${v}.`;
    case 'location': return `A ${p} azért helyes, mert ${n} jelöli a helyszínt, ahol ${v}.`;
    case 'goal': return `A ${p} azért helyes, mert ${n} a cselekvés célpontja: ahova vagy akihez ${v}.`;
    case 'tool': return `A ${p} azért helyes, mert ${n} az eszköz, amivel ${v}.`;
    case 'direction': return `A ${p} azért helyes, mert ${n} jelöli az irányt, amerre ${v}.`;
    case 'companion': return `A ${p} azért helyes, mert ${n} a társ, akivel együtt ${v}.`;
    case 'possession': return `A ${p} azért helyes, mert ${n} birtokos kapcsolatban áll a következő szóval.`;
    // LexiLearn-kiegészítés
    case 'location of action': return `A ${p} azért helyes, mert ${n} a cselekvés helyszíne: itt történik, hogy ${v}.`;
    case 'means': return `A ${p} azért helyes, mert ${n} az eszköz vagy a mód, amivel ${v}.`;
    case 'time': return `A ${p} azért helyes, mert ${n} egy időpont: ekkor ${v}.`;
    case 'source': return `A ${p} azért helyes, mert ${n} a kiindulópont: honnan, kitől vagy mettől.`;
    case 'until': return `A ${p} azért helyes, mert ${n} a végpont: meddig (hely vagy idő).`;
    case 'route': return `A ${p} azért helyes, mert ${n} az útvonal, amin végig halad a mozgás.`;
    case 'quotation': return `A ${p} azért helyes, mert előtte az idézett gondolat vagy mondás áll.`;
    case 'question': return `A mondat végi ${p} kérdéssé teszi az állítást.`;
    case 'confirmer': return `A mondat végi ${p} egyetértést vagy megerősítést vár („ugye?”).`;
    case 'assertion': return `A mondat végi ${p} nyomatékosít: olyat közöl, amit a másik még nem tud.`;
    case 'receiver': return `A ${p} azért helyes, mert ${n} a címzett: neki szól az adás vagy a szívesség.`;
    case 'giver': return `A ${p} azért helyes, mert ${n} az, akitől kapunk (もらいます): a tárgyat vagy a szívességet ő adja.`;
    case 'agent': return `A ${p} azért helyes, mert ${n} az, aki a cselekvést ténylegesen végzi (szenvedő szerkezetben vagy kérésnél).`;
    case 'purpose': return `A ${p} azért helyes, mert ${n} a mozgás célja: azért megyünk, hogy ezt tegyük (勉強に行きます: tanulni megyek).`;
    case 'result': return `A ${p} azért helyes, mert ${n} a változás eredménye: ez lesz belőle (〜になります, 〜にします).`;
    case 'target': case 'target/for': case 'target location': return `A ${p} azért helyes, mert ${n} a cselekvés célpontja: erre vagy ehhez irányul.`;
    case 'direction/into': return `A ${p} azért helyes, mert ${n} a mozgás célpontja: ahova belépünk.`;
    case 'means/state': return `A ${p} azért helyes, mert ${n} a mód vagy az állapot, amelyben a cselekvés történik.`;
    case 'accompaniment': return `A ${p} azért helyes, mert ${n} a társ, akivel együtt történik a cselekvés.`;
    case 'and': return `A ${p} azért helyes, mert két főnevet köt össze: „és”.`;
    case 'inclusion': return `A ${p} azért helyes, mert ${n} mellett hozzáadást jelöl: „is”.`;
    case 'even/also': return `A ${p} itt a 〜ても szerkezet része: 〜てもいいです („szabad …”), 〜ても („még ha … is”).`;
    case 'even_in': return `A ${p} azért helyes, mert szélső esetet jelöl: „még … is”.`;
    case 'any': return `A ${p} azért helyes, mert a kérdőszóval együtt „bármi”, „bárki”, „bármikor” a jelentése.`;
    case 'example': return `A ${p} azért helyes, mert lazán példát hoz: „például”, „vagy valami”.`;
    case 'condition': case 'condition (na-adj)': return `A ${p} azért helyes, mert feltételt vezet be: „ha …, akkor …”.`;
    case 'condition (natural)': return `A ${p} azért helyes, mert természetes következményt jelöl: „ha …, (mindig) …”.`;
    case 'reason': return `A ${p} azért helyes, mert okot ad meg: „mert …”, „ezért …”.`;
    case 'but': return `A ${p} azért helyes, mert két tagmondatot köt össze ellentéttel: „de”.`;
    case 'object_of_understanding': case 'object_of_potential/understanding': return `A ${p} azért helyes, mert ${n} a megértés vagy a képesség tárgya: わかります, できます mellett が áll.`;
    case 'nominalizer': return `A ${p} azért helyes, mert főnévvé teszi az előtte álló igét (聞くの: „a hallgatás”).`;
    case 'topic (prohibition)': return `A ${p} itt a 〜てはいけません („nem szabad …”) szerkezet része.`;
    case 'about (ni tsuite)': return `A ${p} itt a 〜について („valamiről”) szerkezet része.`;
    case 'comparison': return `A ${p} itt a 〜のようです („olyan, mint …”) szerkezet része.`;
    case 'context': return `A ${p} itt a 〜の代わりに („valaki helyett”) szerkezet része.`;
    default: return `A ${p} a megfelelő partikula ezen a helyen.`;
  }
}

// Egy rossz hely: { placed, expected, context, rule } (rule: a hibaszabály szövege, ha illik)
export function analyseSlot(s, slotIdx, fillId) {
  const tok = s.tokens[slotIdx];
  const expected = particleById(tok.romaji);
  const placed = fillId ? particleById(fillId) : null;
  const verb = s.tokens.find(t => t.type === 'verb');
  const verbRomaji = verb ? verb.romaji : '';
  const rule = placed ? ERROR_RULES.find(r => {
    if (r.put !== placed.id) return false;
    if (r.role && r.role !== tok.role) return false;
    if (r.expected && r.expected !== expected.id) return false;
    if (r.verbs && !r.verbs.some(x => verbRomaji.includes(x))) return false;
    return true;
  }) : null;
  return { slotIdx, placed, expected, context: explainRole(tok.role, s, slotIdx, expected), rule: rule ? rule.message : null };
}

// A kitöltés ellenőrzése: fill = { slotIdx: particleId | null }
export function checkParticles(s, fill) {
  const perSlot = slotIndices(s).map(i => ({ slotIdx: i, expectedId: s.tokens[i].romaji, fillId: fill[i] ?? null, ok: fill[i] === s.tokens[i].romaji }));
  return { ok: perSlot.every(x => x.ok), perSlot };
}

/* ── Mondat-puzzle: a sorrend ellenőrzése (a NihonCore közös mondat-ellenőrzője) ── */

export function extractPhrases(tokens) {
  const phrases = [];
  let current = [];
  for (const t of tokens) {
    if (t.type === 'verb') {
      if (current.length) phrases.push(current);
      phrases.push([t]);
      current = [];
    } else if (t.type === 'particle') {
      current.push(t);
      if (t.romaji !== 'no') { phrases.push(current); current = []; }
    } else {
      current.push(t);
    }
  }
  if (current.length) phrases.push(current);
  return phrases;
}
const phraseKey = phrase => phrase.map(t => `${t.type}:${t.romaji}|${t.jp}`).join(',');
const sameTok = (a, b) => a.type === b.type && a.jp === b.jp;

export const PUZZLE_TITLES = {
  incomplete: 'Hiányos megoldás',
  verb_not_at_end: 'Az ige nincs a mondat végén',
  verb_in_middle: 'Az ige rossz helyen áll',
  particle_first: 'Partikula a mondat elején',
  particle_after_verb: 'Partikula az ige után',
  particle_after_particle: 'Két partikula egymás után',
  pair_broken: 'Szétválasztott szó és partikula',
  predicate_order: 'A mondat vége kötött sorrendű'
};
const PAIR_BROKEN = {
  valid: false, errorType: 'pair_broken',
  message: 'Egy szó és a partikulája szét van választva; ezek mindig együtt maradnak.',
  hint: 'A „szó + partikula” a japánban mindig egymás mellett áll (például **寿司を**, **公園に**).'
};

// order: a tokenek indexei a válasz sorrendjében → { valid, errorType?, message?, hint? }
export function validatePuzzle(order, s) {
  const tokens = order.map(i => s.tokens[i]);
  const orig = s.tokens;
  if (tokens.length !== orig.length) {
    return { valid: false, errorType: 'incomplete', message: 'Még nincs minden szó a válasz helyén.', hint: 'Koppints a maradék szavakra.' };
  }
  // A mondat eredeti sorrendje mindig helyes (az azonos szövegű tokenek felcserélhetők)
  if (tokens.every((t, i) => sameTok(t, orig[i]))) return { valid: true };

  // Összetett állítmány vagy mellékmondat (行く つもりです · 撮って も いいですか · 作る なら …): az első igétől
  // kötött a sorrend
  const firstVerb = orig.findIndex(t => t.type === 'verb');
  if (firstVerb !== orig.length - 1) {
    const cut = firstVerb < 0 ? orig.length - 1 : firstVerb;
    const tailOk = tokens.slice(cut).every((t, i) => sameTok(t, orig[cut + i]));
    if (!tailOk) {
      return {
        valid: false, errorType: 'predicate_order',
        message: `Az első igétől kezdve a sorrend kötött: **${orig.slice(cut).map(t => t.jp).join(' ')}**. Ezek ebben a sorrendben zárják a mondatot.`,
        hint: 'Az előtte álló „szó + partikula” párok sorrendje szabad, de a pár tagjai együtt maradnak.'
      };
    }
    const headKeys = arr => extractPhrases(arr.slice(0, cut)).map(phraseKey).sort().join('||');
    return headKeys(tokens) === headKeys(orig) ? { valid: true } : PAIR_BROKEN;
  }

  const last = tokens[tokens.length - 1];
  if (last.type !== 'verb') {
    return { valid: false, errorType: 'verb_not_at_end', message: 'A japán mondatban az ige **mindig a mondat végén** áll.', hint: `Az ige itt: **${orig.find(t => t.type === 'verb').jp}**; tedd a legvégére.` };
  }
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i].type === 'verb') {
      return { valid: false, errorType: 'verb_in_middle', message: 'Egyetlen ige van a mondatban, és annak a **legvégén** kell állnia.', hint: `A **${tokens[i].jp}** most a ${i + 1}. helyen van; tedd a végére.` };
    }
  }
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type !== 'particle') continue;
    const prev = tokens[i - 1];
    if (!prev) return { valid: false, errorType: 'particle_first', message: `A **${t.jp}** partikula nem állhat a mondat elején.`, hint: 'Partikula előtt mindig a hozzá tartozó szó áll.' };
    if (prev.type === 'verb') return { valid: false, errorType: 'particle_after_verb', message: `A **${t.jp}** partikula nem állhat ige után: az ige a mondat végén áll.`, hint: '' };
    if (prev.type === 'particle' && prev.romaji !== 'no') {
      return { valid: false, errorType: 'particle_after_particle', message: `Két partikula (a の kivételével) nem állhat egymás után. A **${t.jp}** előtti **${prev.jp}** másik szóhoz tartozik.`, hint: '' };
    }
  }
  const userKeys = extractPhrases(tokens).map(phraseKey).sort().join('||');
  const origKeys = extractPhrases(orig).map(phraseKey).sort().join('||');
  return userKeys === origKeys ? { valid: true } : PAIR_BROKEN;
}
