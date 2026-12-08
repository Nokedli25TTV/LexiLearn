// LexiLearn – masu/engine.js (V13.161)
// Az Alap igék tiszta motorja, a NihonCore „Alap igék (Masu forma)” moduljából (initModulePage): az alak (verbEngine:
// tő + toldalék + kérdő か), az Összerakó feladatkészlete a szűrők szerint (buildMatrixTaskPool), a feladat magyar
// mondata és a jelzése (composeMatrixPrompt, composeMatrixContext), az ellenőrzés mezőnként (submitMatrix), és a
// Gyorskör négy lehetősége (generateDrillOptions) a pontjával. Eltérés: egy körben egy feladat csak egyszer jön, amíg
// a kiválasztott alakok engedik (a NihonCore véletlenül, ismétléssel húzott), és a magyar mondatok ragozva.
// A nevek masu… előtaggal, mert a tesztkörnyezet minden modul exportját egy helyre gyűjti.
import {
  MASU_CATEGORIES, MASU_POLARITIES, MASU_PROMPTS, MASU_QUESTION, MASU_SENTENCES, MASU_SUFFIXES, MASU_TENSES, MASU_VERB_ORDER, MASU_VERBS
} from './data.js';

export const MASU_MATRIX_PTS = 10; // a NihonCore összesítője: helyes feladatonként 10
export const MASU_DRILL_PTS = 10;
export const MASU_DRILL_FAST_MS = 1500; // ennél gyorsabb helyes válasz: +5
export const MASU_DRILL_FAST_BONUS = 5;

const shuffle = (arr, rnd = Math.random) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Az alak: tő + toldalék (+ か); a részek külön is (a bemutató kiemeli a toldalékot)
export function masuForm({ verb, tense, polarity, question }) {
  const v = MASU_VERBS[verb];
  const s = MASU_SUFFIXES[`${tense}_${polarity}`];
  if (!v || !s) return null;
  const q = question ? MASU_QUESTION : null;
  return {
    roman: v.stemRoman + s.roman + (q ? q.roman : ''),
    jp: v.stemJp + s.jp + (q ? q.jp : ''),
    parts: { stem: { roman: v.stemRoman, jp: v.stemJp }, suffix: { roman: s.roman, jp: s.jp }, question: q ? { roman: q.roman, jp: q.jp } : null }
  };
}
// A szótári (most, állító) masu-alak: a gyakorlóban az ige neve japánul
export const masuDictForm = verb => masuForm({ verb, tense: 'Non-past', polarity: 'Affirmative', question: false })?.jp || '';

// A szűrők: igék, idő, polaritás, forma (kijelentő és kérdő); mindegyikből legalább egy
export const masuDefaultFilters = () => ({
  verbs: Object.fromEntries(MASU_VERB_ORDER.map(v => [v, true])),
  tense: { 'Non-past': true, Past: true },
  polarity: { Affirmative: true, Negative: true },
  question: { false: true, true: true }
});

// A kiválasztható alakok (a NihonCore sorrendjében: ige, idő, polaritás, kijelentő előbb)
export function masuPool(f) {
  const pool = [];
  for (const verb of MASU_VERB_ORDER) {
    if (!f.verbs?.[verb]) continue;
    for (const tense of MASU_TENSES) {
      if (!f.tense?.[tense]) continue;
      for (const polarity of MASU_POLARITIES) {
        if (!f.polarity?.[polarity]) continue;
        for (const question of [false, true]) {
          if (!f.question?.[String(question)]) continue;
          pool.push({ verb, tense, polarity, question });
        }
      }
    }
  }
  return pool;
}
export const MASU_COMBO_TOTAL = MASU_VERB_ORDER.length * 8;

const formIndex = (tense, polarity) => (tense === 'Non-past' ? 0 : 2) + (polarity === 'Affirmative' ? 0 : 1);

// A feladat magyar mondata: az ige alakja és a tárgy, hely vagy alany (subjectIdx a listából)
export function masuPrompt(state, subjectIdx = 0) {
  const p = MASU_PROMPTS[state.verb];
  if (!p) return '';
  const forms = state.question && p.ask ? p.ask : p.forms;
  const verb = forms[formIndex(state.tense, state.polarity)];
  const subj = p.subjects[((subjectIdx % p.subjects.length) + p.subjects.length) % p.subjects.length];
  const punct = state.question ? '?' : '.';
  return p.order === 'subject' ? `${subj} ${verb}${punct}` : `${verb} ${subj}${punct}`;
}

// A jelzés a mondat alatt (a NihonCore composeMatrixContext-je): élettelen / élő, fogyasztás vagy mozgás, az idő, a
// polaritás és a forma
export function masuContext(state) {
  const cat = MASU_VERBS[state.verb]?.cat;
  const first = cat === 'existence' ? (state.verb === 'arimasu' ? 'élettelen' : 'élő') : cat === 'consumption' ? 'fogyasztás' : cat === 'movement' ? 'mozgás' : state.verb;
  return [first, state.tense === 'Past' ? 'múlt' : 'jelen', state.polarity === 'Affirmative' ? 'állító' : 'tagadó', state.question ? 'kérdő' : 'kijelentő'].join(' · ');
}

// A bemutató példamondata az alakhoz: a japán (az ige előtti rész, múltban a múlt idejű változata, ha van; az alak; 。
// vagy ？) és a magyar fordítás ugyanabban az időben, polaritásban és formában
export function masuExample(state) {
  const ex = MASU_SENTENCES[state.verb];
  const form = masuForm(state);
  if (!ex || !form) return null;
  const before = state.tense === 'Past' && ex.beforePast ? ex.beforePast : ex.before;
  const hu = (state.question ? ex.hu.q : ex.hu.s)[formIndex(state.tense, state.polarity)];
  return { before, jp: before + form.jp + (state.question ? '？' : '。'), hu };
}

export const masuStateKey = s => `${s.verb}|${s.tense}|${s.polarity}|${s.question ? 'q' : 's'}`;

// Az Összerakó köre: count feladat a készletből, megkeverve, ismétlés nélkül; ha több kell, mint ahány alak van,
// újrakeverve folytatódik. Mindegyikhez véletlen tárgy, hely vagy alany.
export function masuMatrixTasks(pool, count, rnd = Math.random) {
  if (!pool.length || count < 1) return [];
  const out = [];
  let deck = [];
  while (out.length < count) {
    if (!deck.length) deck = shuffle(pool, rnd);
    const expected = deck.shift();
    const n = MASU_PROMPTS[expected.verb]?.subjects.length || 1;
    const subjectIdx = Math.floor(rnd() * n);
    out.push({ expected, subjectIdx, prompt: masuPrompt(expected, subjectIdx), context: masuContext(expected) });
  }
  return out;
}

// Az ellenőrzés mezőnként (ige, idő, polaritás, kérdő); helyes, ha mind egyezik
export function masuCheck(expected, attempt) {
  const fields = {
    verb: attempt.verb === expected.verb,
    tense: attempt.tense === expected.tense,
    polarity: attempt.polarity === expected.polarity,
    question: !!attempt.question === !!expected.question
  };
  return { fields, ok: Object.values(fields).every(Boolean) };
}

// A Gyorskör lehetőségei: a helyes alak és három zavaró (másik idő, másik polaritás, a kérdő ki vagy be), megkeverve
export function masuDrillOptions(card, rnd = Math.random) {
  const exp = { verb: card.verb, tense: card.tense, polarity: card.polarity, question: !!card.question };
  const states = [
    { ...exp, correct: true },
    { ...exp, tense: exp.tense === 'Non-past' ? 'Past' : 'Non-past', correct: false },
    { ...exp, polarity: exp.polarity === 'Affirmative' ? 'Negative' : 'Affirmative', correct: false },
    { ...exp, question: !exp.question, correct: false }
  ];
  return shuffle(states.map(s => ({ ...masuForm(s), correct: s.correct })), rnd);
}
export const masuDrillPoints = (correct, ms) => (correct ? MASU_DRILL_PTS + (ms < MASU_DRILL_FAST_MS ? MASU_DRILL_FAST_BONUS : 0) : 0);
export const masuShuffle = shuffle;

// A kategória igéi és állapota a szűrőkben: be, ha legalább egy igéje be van kapcsolva
export const masuCategoryOn = (cat, verbs) => MASU_CATEGORIES.find(c => c.id === cat)?.verbs.some(v => verbs[v]) || false;
