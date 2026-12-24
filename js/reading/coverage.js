// LexiLearn – reading/coverage.js (Olvasmányok 2.0, docs/OLVASMANYOK-2.md 7. pont)
// A szövegek személyes szókincsfedettsége: a szöveg szavaiból mennyi van a megtanultak közt.
//  - Csak olvas: megnyitáskor számol, semmit nem tárol, nem ír és nem szinkronizál.
//  - A szólista az indexben van (reading_index.js READING_WORDS, a tools/build-reading.mjs wordsEntry írja):
//    { w: { n: [a szókártya kanája, …] }, g: { n: [kártya nélküli szó, …] } }, n az előfordulások száma. A tulajdonnév,
//    a szám és a nyelvtani elem egyikben sincs; a ragozott alak a szótári alakja kártyáján áll. Hogy egy szó melyik
//    kártyához tartozik, a build dönti el (tools/reading-cards.mjs), itt nincs találgatás: a szövegbeli 今 (most) a g
//    listában áll, ezért soha nem kapja meg a nappali (居間) kártyáját.
//  - A kártyát a kanája azonosítja (w.en), nem az id: a kézzel felvett szó a régi id-ját tartja meg.
//  - Ismert szó a megtanult szó (isLearnedWord, mint a Statisztikában); az elkezdett (Tudom) és az elolvasott nem az.
//  - A százalék lefelé kerekít: a 100% tényleg minden szót jelent. Ugyanez a szabály a tools/vocab-coverage.mjs-ben;
//    a kettő egyezését a tests/reading-library-coverage.test.js őrzi.
import { READING_WORDS } from '../core/data.js';
import { appData } from '../core/state.js';
import { isLearnedWord, isStartedWord } from '../goal/jlpt.js';

const cardsOf = () => appData.japanese?.words || [];
const pct = (part, all) => (all ? Math.floor((100 * part) / all) : null);
const listOf = id => (Object.hasOwn(READING_WORDS, id) ? READING_WORDS[id] : null);

// A japán szókártyák kana szerint; egy képernyő kirajzolásakor egyszer készül el
function cardMap() {
  const map = new Map();
  for (const w of cardsOf()) if (!map.has(w.en)) map.set(w.en, w);
  return map;
}

// Van-e már megtanult japán szó (e nélkül a képernyők nem írnak százalékot)
const hasLearned = () => cardsOf().some(isLearnedWord);

// percent: a szövegben álló szavak (előfordulások) közül az ismertek aránya; uniquePercent: a különböző szavaké.
// null, ha a szövegnek nincs szólistája
function textCoverage(id, cards = cardMap()) {
  const list = listOf(id);
  if (!list) return null;
  let total = 0, known = 0, unique = 0, uniqueKnown = 0;
  for (const [n, kanas] of Object.entries(list.w)) for (const kana of kanas) {
    const card = cards.get(kana);
    total += Number(n); unique++;
    if (card && isLearnedWord(card)) { known += Number(n); uniqueKnown++; }
  }
  for (const [n, words] of Object.entries(list.g)) { total += Number(n) * words.length; unique += words.length; }
  return { total, known, percent: pct(known, total), unique, uniqueKnown, uniquePercent: pct(uniqueKnown, unique) };
}

// A szöveg ismeretlen szavai szótári alakban, az Ismeretlen szavak jelölése kapcsolóhoz. Ugyanabból a listából, mint a
// százalék, ezért a szövegben pontosan annyi szó jelölt, amennyi a százalékból hiányzik. A több alakú kártya
// (いい/よい) mindkét alakja benne van; a tulajdonnév, a szám és a nyelvtani elem soha.
function unknownWords(id, cards = cardMap()) {
  const list = listOf(id), out = new Set();
  if (!list) return out;
  for (const kana of Object.values(list.w).flat()) {
    const card = cards.get(kana);
    if (!card || !isLearnedWord(card)) kana.split('/').forEach(k => out.add(k));
  }
  for (const word of Object.values(list.g).flat()) out.add(word);
  return out;
}

// A szövegbeli szó állapota a szólaphoz: 'learned' | 'learning' | 'new', vagy null, ha a szó nem számít a fedettségbe,
// vagy nincs (megfelelő) kártyája. kana: a kártya kanája (words.js cardOf).
function textWordState(id, kana, cards = cardMap()) {
  const list = listOf(id), card = cards.get(kana);
  if (!list || !card || !Object.values(list.w).some(kanas => kanas.includes(kana))) return null;
  return isLearnedWord(card) ? 'learned' : isStartedWord(card) ? 'learning' : 'new';
}

export { cardMap, hasLearned, textCoverage, textWordState, unknownWords };
