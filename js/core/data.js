// LexiLearn – core/data.js
// A statikus szótár-adatok egyetlen forrása a modulok számára. A klasszikus data fájlok
// (data.js, dekiru.js, …) + a data-registry.js töltik fel a window.LEXI_DATA-t; itt csak
// kiolvassuk. Tesztben a window.LEXI_DATA közvetlenül is beállítható.
const raw = (typeof window !== 'undefined' && window.LEXI_DATA) || {};

const SAMPLE_WORDS = raw.sampleWords || [];
const JAPANESE_WORDS = raw.japaneseWords || [];
const KANJI_DATA = raw.kanjiData || [];
const RADICALS_DATA = raw.radicalsData || [];   // V13.23
const KANJI_RADICALS = raw.kanjiRadicals || {}; // V13.23: kandzsi → [[látható alak, radikál], …]
const RADICAL_LESSONS = raw.radicalLessons || []; // V13.24: [{ lesson, radicals, text, kanji }] halmozott lefedettség
const KANJI_FREQ = raw.kanjiFreq || {};           // V13.24: kandzsi → szövegbeli előfordulás
const KANJI_FREQ_TOTAL = raw.kanjiFreqTotal || 0;
const english_sentences2 = raw.englishSentences || [];
const WORD_NOTES = raw.wordNotes || {};         // V13.33: szómagyarázatok (kana → { pos, use, watch, rel })
const COURSE_INDEX = raw.courseIndex || [];     // V13.148: a leckék indexe ([{ id, no, book, title, lead, h, points }])
const READING_INDEX = raw.readingIndex || [];   // V13.176: az olvasmányok indexe ([{ id, type, jlpt, title, titleHu, lead, words, kanji, h, ch, ks? }])
const READING_WORDS = raw.readingWords || {};   // Olvasmányok 2.0: szöveg → { w, g }, a szókincsfedettség szólistája (reading/coverage.js)
const GRAMMAR_N3 = raw.grammarN3 || [];         // V13.134: N3 nyelvtan témakörönként ([{ id, title, points }])
const KANJI_NOTES = raw.kanjiNotes || {};       // V13.66: kandzsi jegyzetek (kandzsi → { parts, mn, kun, on })
const TRAVEL_PLAN = raw.travelPlan || null;
const TRAVEL_PLAN_KANJI = raw.travelPlanKanji || null;
const MY_CUSTOM_LISTS = raw.myCustomLists;
const DEKIRU_LESSONS = raw.dekiruLessons || [];
// A leckénkénti mondatlisták egy tömbbe fűzve (korábban: loadJapaneseSentences + eval)
const JAPANESE_SENTENCES = (raw.japaneseSentenceLessons || []).flat();

console.log(`[LexiLearn] ÖSSZES mondat betöltve: ${JAPANESE_SENTENCES.length} db`);

export {
  SAMPLE_WORDS, JAPANESE_WORDS, KANJI_DATA, KANJI_FREQ, KANJI_FREQ_TOTAL, KANJI_RADICALS, RADICAL_LESSONS, RADICALS_DATA, english_sentences2, TRAVEL_PLAN, TRAVEL_PLAN_KANJI,
  MY_CUSTOM_LISTS, DEKIRU_LESSONS, JAPANESE_SENTENCES, WORD_NOTES, COURSE_INDEX, READING_INDEX, READING_WORDS, GRAMMAR_N3, KANJI_NOTES
};
