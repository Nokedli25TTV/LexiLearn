// V13.148: segédek a leckékhez (a nyelvtani olvasó lapjai). A lecke a course/<id>.json-ból töltődik
// (a boot.js fetch-je a lemezről adja), ezért a megnyitás után meg kell várni a betöltést.
const wait = ms => new Promise(r => setTimeout(r, ms));

// Megvárja, hogy az olvasó betöltse a leckét (vagy hibát jelezzen)
export async function courseReady(api) {
  for (let i = 0; i < 300 && api.grammarReaderState().state === 'loading'; i++) await wait(5);
  return api.grammarReaderState();
}

// Végiglapoz a nyitott olvasón: a gyors kérdésekre az első lehetőséget választja, a végén a Befejezés zár
export function finishReader(api, max = 200) {
  for (let i = 0; i < max && api.isGrammarOpen(); i++) {
    const s = api.grammarReaderState();
    const lap = s.laps[s.step];
    if (lap?.kind === 'quick' && lap.quick.pick === null) api.courseQuickPick(0);
    api.grammarStep(1);
  }
  return !api.isGrammarOpen();
}
