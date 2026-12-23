// LexiLearn – tools/reading-cards.mjs (Olvasmányok 2.0, docs/OLVASMANYOK-2.md 7. pont)
// Az olvasmányok szavainak és a japán szókártyáknak az összekötése, a személyes szókincsfedettséghez.
//
//   node tools/reading-cards.mjs [mappa]    szövegenként a számolandó szavak, a kártya nélküliek, az azonosítási
//                                           ütközések és a mintatanulók fedettsége (csak kiír, semmit nem módosít)
//
// Mi micsoda (wordKinds):
//   func    partikula, kopula, toldalék (js/reading/text.js FUNC),        nem számít
//           és N3-as szövegben a nyelvtani elem (@phrase, reading-lib.mjs PHRASES)
//   number  szám és számláló („#” szótári alak)                           nem számít
//   name    tulajdonnév (@name; a hat régi szövegnél az OLD_NAMES)        nem számít
//   gloss   szómagyarázatos szó: a jelentését nem a szókártya adja        számít, mindig ismeretlen
//   card    tartalmi szó, a szókártyája a kanája alapján                  számít, a kártya állapota szerint
//   nocard  tartalmi szó, amelynek nincs kártyája                         számít, mindig ismeretlen
//
// Miért marad ki a szómagyarázatos szó a kártyákból: a 今 (いま) az 居間 (nappali), a 日 (ひ) a 火 (tűz) kártyájára esne, és
// aki azt megtanulta, annál a „most” tévesen ismert lenne. Kivétel csak kézzel: az új szövegeknél a @card sor (a JSON
// vocab.linked listája), a régieknél a GLOSS_CARDS.
//
// Az azonosító a kanából jön (ja_<kana>, mint az app stableWordId-ja), nem a tárolt kártya id-jából: a kézzel vagy
// importtal felvett szó (jp_man_, jp_imp_) később szótári szó lehet, és megtartja a régi id-ját.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUNC, PUNCT, isWord, kanaView, kanjiView, lemmaOf, surf } from '../js/reading/text.js';
import { ALL_WORDS, lessonSenses } from './reading-lib.mjs';
import { coverage } from './vocab-coverage.mjs';

// Mint a js/core/storage.js stableWordId('ja', kana); az egyezést a tests/reading-cards.test.js ellenőrzi az app kártyáin
export const cardId = kana => 'ja_' + String(kana).replace(/[/.#$[\]\s]/g, '_').slice(0, 200);

// A hat megjelent szöveg tulajdonnevei: a forrásuk lektorált, ezért itt állnak, nem @name sorban
export const OLD_NAMES = {
  'n5-ame-no-hi': ['マリア'],
  'n5-pan-no-mise': ['こむぎ', '中山'],
  'n5-atarashii-tomodachi': ['アンナ', 'ゆい'],
  'n4-densha-no-tegami': ['ひろと', '山本'],
  'n4-toshokan-yoru': ['田中'],
  'n4-yama-no-ue-no-mise': ['ユキ', 'みどり屋', 'はるこ']
};
// Szómagyarázatos szó, amelynek a kártyája mégis ugyanazt jelenti: szöveg → { szótári alak: indoklás }
export const GLOSS_CARDS = {
  'n4-yama-no-ue-no-mise': { なくなる: 'a kártyán az eltűnik mellett a 亡くなる (meghal) is szerepel' }
};

const KANAS = new Set(ALL_WORDS.map(w => w.kana));
const SLASH = [...KANAS].filter(k => k.includes('/'));
// A szó kártyájának kanája, ahogy az olvasó is keresi: a pontos kana, különben a több alakú kártya (いい/よい)
export const cardKana = lemma => (KANAS.has(lemma) ? lemma : SLASH.find(k => k.split('/').includes(lemma)) || null);

const linked = (t, lemma) => !!(GLOSS_CARDS[t.id]?.[lemma] || t.vocab?.linked?.includes(lemma));

/* Egy szöveg minden szóegysége a fajtájával: [{ where, form, lemma, kind, id }] */
export function wordKinds(t) {
  const names = new Set(t.names || OLD_NAMES[t.id] || []);
  const out = [];
  for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
    const s = surf(u), form = kanjiView(s), lemma = lemmaOf(u), where = `${c.id}/${p.id}`;
    if (!isWord(u) || PUNCT.test(kanaView(s))) continue;
    const add = (kind, id = null) => out.push({ where, form, lemma, kind, id });
    if (lemma === '#') add('number');
    else if (FUNC.has(lemma) || t.phrases?.includes(lemma)) add('func');
    else if (names.has(form) || names.has(lemma)) add('name');
    else {
      const kana = cardKana(lemma), glossed = !!(t.gloss?.[form] || t.gloss?.[lemma]);
      if (glossed && !linked(t, lemma)) add('gloss');
      else if (kana) add('card', cardId(kana));
      else add('nocard');
    }
  }
  return out;
}

/* A számolandó szavak a fedettséghez: [{ id, key, n }], az első előfordulás sorrendjében. A kártyához nem köthető,
   szómagyarázatos szót a magyarázata azonosítja: a ragozott alakjai (立てて, 立てないように) egy szó, a külön írásmóddal
   magyarázott 今 és 日 pedig külön szó marad. */
export function contentWords(t) {
  const map = new Map();
  for (const w of wordKinds(t)) {
    if (!['card', 'gloss', 'nocard'].includes(w.kind)) continue;
    const key = w.id ?? `${w.lemma}|${w.kind === 'gloss' ? (t.gloss[w.form] ? w.form : w.lemma) : ''}`;
    if (map.has(key)) map.get(key).n++;
    else map.set(key, { id: w.id, key: w.id ? w.lemma : key, n: 1 });
  }
  return [...map.values()];
}

/* Az azonosítási ütközések: ahol a kana több szót takar, vagy a szövegbeli szó más, mint a kártya.
   blocked: a szómagyarázatos szó kanáján létezik kártya, de más szóé → nem kötjük össze (különben tévesen ismert lenne)
   senses:  a kártya több tanított jelentést visz (はし: híd és pálcika) → az ismertség a kártyáé, nem a jelentésé
   merged:  a kártya két írásmódú, külön szót egyesít (いか: 以下・烏賊) */
export function collisions(t) {
  const seen = new Set(), out = [];
  for (const w of wordKinds(t)) {
    if (!['card', 'gloss'].includes(w.kind) || seen.has(w.lemma + w.kind)) continue;
    seen.add(w.lemma + w.kind);
    const kana = cardKana(w.lemma);
    if (!kana) continue;
    const recs = ALL_WORDS.filter(x => x.kana === kana);
    const hu = [...new Set(recs.map(x => x.hu))];
    const row = { lemma: w.lemma, form: w.form, where: w.where, id: cardId(kana), hu };
    if (w.kind === 'gloss') out.push({ kind: 'blocked', ...row });
    else if (recs.some(x => /・/.test(x.kanji || '')) || new Set(recs.map(x => x.kanji).filter(Boolean)).size > 1) out.push({ kind: 'merged', ...row });
    else if (lessonSenses(w.lemma).length > 1) out.push({ kind: 'senses', ...row });
  }
  return out;
}

// Mintatanuló: aki az adott leckéig minden szót megtanult
export const knownUpToLesson = lesson => new Set(ALL_WORDS.filter(w => w.lesson?.some(l => l <= lesson)).map(w => cardId(w.kana)));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { readSources, SRC } = await import('./build-reading.mjs');
  const all = new Set([...KANAS].map(cardId));
  for (const { t } of readSources(process.argv[2] ? path.resolve(process.argv[2]) : SRC)) {
    const kinds = wordKinds(t), words = contentWords(t);
    const count = k => kinds.filter(w => w.kind === k).length;
    const show = known => { const c = coverage(words, known); return `${c.percent}/${c.uniquePercent}`; };
    console.log(`${t.id}: ${kinds.length} szó = ${count('func')} funkciószó + ${count('number')} szám + ${count('name')} név + ${count('gloss')} szómagyarázatos + ${count('nocard')} kártya nélküli + ${count('card')} kártyás`);
    console.log(`   szövegfedettség/egyedi szavak: 6. leckéig ${show(knownUpToLesson(6))}, 12. ${show(knownUpToLesson(12))}, 24. ${show(knownUpToLesson(24))}, 48. ${show(knownUpToLesson(48))}, minden kártya ${show(all)}`);
    const none = [...new Set(kinds.filter(w => w.kind === 'gloss' || w.kind === 'nocard').map(w => w.form))];
    if (none.length) console.log(`   mindig ismeretlen: ${none.join(' ')}`);
    for (const c of collisions(t)) console.log(`   ${c.kind === 'blocked' ? 'más szó kártyája, nem kötjük' : c.kind === 'merged' ? 'egyesített kártya' : 'több jelentés'}: ${c.form} (${c.lemma}, ${c.where}): ${c.hu.join(' | ')}`);
  }
}
