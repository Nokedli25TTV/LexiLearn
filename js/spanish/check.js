// LexiLearn – spanish/check.js
// Pontos válaszellenőrzés a ragozáshoz és a nyelvtani feladatokhoz (docs/SPANYOL-SPECIFIKACIO.md, 7. pont). Tiszta számítás.
// Szigorúbb, mint a szókártyáé (core/answer.js: checkSpanish): itt az alak a kérdés, ezért elírás nem fér bele. Egyedül a hiányzó
// ékezet (és az n az ñ helyett) fogadható el, és csak akkor, ha így nem lesz belőle másik létező alak: hablabamos igen, hablo a habló
// helyett nem.
import { foldSpanish, spanishText } from '../core/answer.js';

const words = s => s.split(' ');

/**
 * @param {string} input
 * @param {string[]} answers az összes jó válasz; az első a kiírt megoldás
 * @param {(form: string) => string} [known] egy létező alak magyarázata, vagy '' (a tanult szavak, ragozott alakok és a kézi jegyzék)
 * @returns {{ ok: boolean, kind: 'exact'|'accent'|'other'|'wrong', form: string, typed: string, other?: string, about?: string }}
 */
function checkExact(input, answers, known = () => '') {
  const typed = spanishText(input);
  const targets = answers.map(form => ({ form, text: spanishText(form) }));
  const result = (ok, kind, form = answers[0], more = {}) => ({ ok, kind, form, typed, ...more });
  if (!typed) return result(false, 'wrong');
  const exact = targets.find(t => t.text === typed);
  if (exact) return result(true, 'exact', exact.form);
  const folded = targets.find(t => foldSpanish(t.text) === foldSpanish(typed));
  if (folded) {
    // Szavanként: a hiányzó ékezettel melyik szóból lett másik létező szó
    const want = words(folded.text), got = words(typed);
    const other = got.length === want.length ? got.find((w, i) => w !== want[i] && known(w)) : undefined;
    return other ? result(false, 'other', folded.form, { other, about: known(other) }) : result(true, 'accent', folded.form);
  }
  // Egyetlen szó tér el, és az is létezik: meg lehet mondani, mit írt be a tanuló (Mi padre trabajo…: trabajar, jelen idő, yo)
  for (const { form, text } of targets) {
    const want = words(text), got = words(typed);
    const off = got.length === want.length ? got.filter((w, i) => foldSpanish(w) !== foldSpanish(want[i])) : [];
    if (off.length === 1 && known(off[0])) return result(false, 'other', form, { other: off[0], about: known(off[0]) });
  }
  return known(typed) ? result(false, 'other', answers[0], { other: typed, about: known(typed) }) : result(false, 'wrong');
}

const PRONOUNS = { '1s': ['yo'], '2s': ['tú'], '3s': ['él', 'ella', 'usted'], '1p': ['nosotros', 'nosotras'], '2p': ['vosotros', 'vosotras'], '3p': ['ellos', 'ellas', 'ustedes'] };
// A ragozónál a személyes névmással együtt is jó (yo hablo), ha az a kérdezett személy
function dropPronoun(input, person) {
  const [first, ...rest] = words(spanishText(input));
  return rest.length && PRONOUNS[person]?.includes(first) ? rest.join(' ') : input;
}

export { PRONOUNS, checkExact, dropPronoun };
