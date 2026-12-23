// LexiLearn – tools/vocab-coverage.mjs (Olvasmányok 2.0, docs/OLVASMANYOK-2.md 7. pont)
// A személyes szókincsfedettség számítása, nyelvtől függetlenül. Nincs importja, és semmit nem ír: a szavakat és a
// megtanult szavak halmazát kapja, számokat ad vissza. A japán szövegből a szólistát a tools/reading-cards.mjs adja.
//
// A szólista egy eleme: { id, n } – id: a szókártya azonosítója, vagy null, ha a szónak nincs (megfelelő) kártyája;
//                                   key: a szó maga (a kártya nélküli szavakat ez különbözteti meg); n: hányszor fordul elő.
//
// Fő mutató (percent): a szövegben ennyi szóelőfordulás ismert, a tartalmi szavak közül. Kiegészítő mutató
// (uniquePercent): a különböző szavak közül ennyi ismert. Mindkettő lefelé kerekít, így a 100% tényleg mindent jelent,
// és a 0% sem csúszik fel. Üres szólistánál nincs százalék (null).
const pct = (part, all) => (all ? Math.floor((100 * part) / all) : null);

export function coverage(words, known) {
  let total = 0, knownTotal = 0;
  const unique = new Map(); // id vagy kártya nélküli szó → ismert-e
  for (const { id, key, n = 1 } of words) {
    const is = id != null && known.has(id); // kártya nélkül mindig ismeretlen
    total += n;
    if (is) knownTotal += n;
    unique.set(id ?? `?${key}`, is);
  }
  const uniqueKnown = [...unique.values()].filter(Boolean).length;
  return {
    total, known: knownTotal, percent: pct(knownTotal, total),
    unique: unique.size, uniqueKnown, uniquePercent: pct(uniqueKnown, unique.size)
  };
}

// A megtanult kártyák azonosítói: a kártyák listája, a kártya azonosítója és a „megtanult” szabály (az appban isLearnedWord)
export function knownIds(cards, idOf, isLearned) {
  const out = new Set();
  for (const c of cards) if (isLearned(c)) out.add(idOf(c));
  return out;
}
