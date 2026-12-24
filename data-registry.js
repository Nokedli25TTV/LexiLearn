/* LexiLearn – adat-regiszter (klasszikus script, a data fájlok UTÁN töltődik)
   V13.3: a korábbi eval('DEKIRU_L' + i) helyett itt, kifejezetten gyűjtjük össze a
   data fájlok globális konstansait egy objektumba. A modulok (js/core/data.js) csak ezt
   olvassák, így a data fájlok formátuma változatlan marad (kézzel szerkeszthetők).
   A Dekiru 2 egységes listája külön fájlban van; a lesson tömb tartja meg a leckecímkéket. */
window.LEXI_DATA = {
  sampleWords:      typeof SAMPLE_WORDS !== 'undefined' ? SAMPLE_WORDS : [],
  // V13.7: a JLPT N3 szókincs (jlpt_n3_words.js) a japán szavakhoz csatlakozik
  japaneseWords:    [...(typeof JAPANESE_WORDS !== 'undefined' ? JAPANESE_WORDS : []), ...(typeof N3_WORDS !== 'undefined' ? N3_WORDS : [])],
  kanjiData:        typeof KANJI_DATA !== 'undefined' ? KANJI_DATA : [],
  // V13.23: Radikálok mód (radicals_data.js, előállítja: tools/build-radicals.mjs)
  radicalsData:     typeof RADICALS_DATA !== 'undefined' ? RADICALS_DATA : [],
  kanjiRadicals:    typeof KANJI_RADICALS !== 'undefined' ? KANJI_RADICALS : {},
  // V13.24: Radikál-útvonal
  radicalLessons:   typeof RADICAL_LESSONS !== 'undefined' ? RADICAL_LESSONS : [],
  kanjiFreq:        typeof KANJI_FREQ !== 'undefined' ? KANJI_FREQ : {},
  kanjiFreqTotal:   typeof KANJI_FREQ_TOTAL !== 'undefined' ? KANJI_FREQ_TOTAL : 0,
  // V13.33: a japán szavak kézzel írt tudnivalói (word_notes.js), kana szerint
  wordNotes:        typeof WORD_NOTES !== 'undefined' ? WORD_NOTES : {},
  // V13.148: a leckék indexe (course_index.js; a teljes lecke a course/<id>.json-ban)
  courseIndex:      typeof COURSE_INDEX !== 'undefined' ? COURSE_INDEX : [],
  // V13.176: az olvasmányok indexe (reading_index.js; a teljes szöveg a reading/<id>.json-ban)
  readingIndex:     typeof READING_INDEX !== 'undefined' ? READING_INDEX : [],
  // Olvasmányok 2.0: a szövegek szólistája a szókincsfedettséghez (reading_index.js)
  readingWords:     typeof READING_WORDS !== 'undefined' ? READING_WORDS : {},
  // V13.134: N3 nyelvtan témakörönként (grammar_n3.js)
  grammarN3:        typeof GRAMMAR_N3 !== 'undefined' ? GRAMMAR_N3 : [],
  // V13.66: a kandzsik kézzel írt jegyzetei (kanji_notes.js), kandzsi szerint
  kanjiNotes:       typeof KANJI_NOTES !== 'undefined' ? KANJI_NOTES : {},
  englishSentences: typeof english_sentences2 !== 'undefined' ? english_sentences2 : [],
  travelPlan:       typeof TRAVEL_PLAN !== 'undefined' ? TRAVEL_PLAN : null,
  travelPlanKanji:  typeof TRAVEL_PLAN_KANJI !== 'undefined' ? TRAVEL_PLAN_KANJI : null,
  myCustomLists:    typeof MY_CUSTOM_LISTS !== 'undefined' ? MY_CUSTOM_LISTS : undefined,
  dekiruLessons: [
    typeof DEKIRU_L1 !== 'undefined' ? DEKIRU_L1 : null,
    typeof DEKIRU_L2 !== 'undefined' ? DEKIRU_L2 : null,
    typeof DEKIRU_L3 !== 'undefined' ? DEKIRU_L3 : null,
    typeof DEKIRU_L4 !== 'undefined' ? DEKIRU_L4 : null,
    typeof DEKIRU_L5 !== 'undefined' ? DEKIRU_L5 : null,
    typeof DEKIRU_L6 !== 'undefined' ? DEKIRU_L6 : null,
    typeof DEKIRU_L7 !== 'undefined' ? DEKIRU_L7 : null,
    typeof DEKIRU_L8 !== 'undefined' ? DEKIRU_L8 : null,
    typeof DEKIRU_L9 !== 'undefined' ? DEKIRU_L9 : null,
    typeof DEKIRU_L10 !== 'undefined' ? DEKIRU_L10 : null,
    typeof DEKIRU_L11 !== 'undefined' ? DEKIRU_L11 : null,
    typeof DEKIRU_L12 !== 'undefined' ? DEKIRU_L12 : null,
    typeof DEKIRU_L13 !== 'undefined' ? DEKIRU_L13 : null,
    typeof DEKIRU_L14 !== 'undefined' ? DEKIRU_L14 : null,
    typeof DEKIRU_L15 !== 'undefined' ? DEKIRU_L15 : null,
    typeof DEKIRU_L16 !== 'undefined' ? DEKIRU_L16 : null,
    typeof DEKIRU_L17 !== 'undefined' ? DEKIRU_L17 : null,
    typeof DEKIRU_L18 !== 'undefined' ? DEKIRU_L18 : null,
    typeof DEKIRU_L19 !== 'undefined' ? DEKIRU_L19 : null,
    typeof DEKIRU_L20 !== 'undefined' ? DEKIRU_L20 : null,
    typeof DEKIRU_L21 !== 'undefined' ? DEKIRU_L21 : null,
    typeof DEKIRU_L22 !== 'undefined' ? DEKIRU_L22 : null,
    typeof DEKIRU_L23 !== 'undefined' ? DEKIRU_L23 : null,
    typeof DEKIRU_L24 !== 'undefined' ? DEKIRU_L24 : null,
    typeof DEKIRU_L25 !== 'undefined' ? DEKIRU_L25 : null,
    typeof DEKIRU_L26 !== 'undefined' ? DEKIRU_L26 : null,
    typeof DEKIRU_L27 !== 'undefined' ? DEKIRU_L27 : null,
    typeof DEKIRU_L28 !== 'undefined' ? DEKIRU_L28 : null,
    typeof DEKIRU_L29 !== 'undefined' ? DEKIRU_L29 : null,
    typeof DEKIRU_L30 !== 'undefined' ? DEKIRU_L30 : null
  ].filter(Boolean).concat(typeof DEKIRU_2_WORDS !== 'undefined' ? [DEKIRU_2_WORDS] : []),
  japaneseSentenceLessons: [
    typeof JAPANESE_SENTENCES_L1 !== 'undefined' ? JAPANESE_SENTENCES_L1 : null,
    typeof JAPANESE_SENTENCES_L2 !== 'undefined' ? JAPANESE_SENTENCES_L2 : null,
    typeof JAPANESE_SENTENCES_L3 !== 'undefined' ? JAPANESE_SENTENCES_L3 : null,
    typeof JAPANESE_SENTENCES_L4 !== 'undefined' ? JAPANESE_SENTENCES_L4 : null,
    typeof JAPANESE_SENTENCES_L5 !== 'undefined' ? JAPANESE_SENTENCES_L5 : null,
    typeof JAPANESE_SENTENCES_L6 !== 'undefined' ? JAPANESE_SENTENCES_L6 : null,
    typeof JAPANESE_SENTENCES_L7 !== 'undefined' ? JAPANESE_SENTENCES_L7 : null,
    typeof JAPANESE_SENTENCES_L8 !== 'undefined' ? JAPANESE_SENTENCES_L8 : null,
    typeof JAPANESE_SENTENCES_L9 !== 'undefined' ? JAPANESE_SENTENCES_L9 : null,
    typeof JAPANESE_SENTENCES_L10 !== 'undefined' ? JAPANESE_SENTENCES_L10 : null,
    typeof JAPANESE_SENTENCES_L11 !== 'undefined' ? JAPANESE_SENTENCES_L11 : null,
    typeof JAPANESE_SENTENCES_L12 !== 'undefined' ? JAPANESE_SENTENCES_L12 : null,
    typeof JAPANESE_SENTENCES_L13 !== 'undefined' ? JAPANESE_SENTENCES_L13 : null,
    typeof JAPANESE_SENTENCES_L14 !== 'undefined' ? JAPANESE_SENTENCES_L14 : null,
    typeof JAPANESE_SENTENCES_L15 !== 'undefined' ? JAPANESE_SENTENCES_L15 : null,
    typeof JAPANESE_SENTENCES_L16 !== 'undefined' ? JAPANESE_SENTENCES_L16 : null,
    typeof JAPANESE_SENTENCES_L17 !== 'undefined' ? JAPANESE_SENTENCES_L17 : null,
    typeof JAPANESE_SENTENCES_L18 !== 'undefined' ? JAPANESE_SENTENCES_L18 : null,
    typeof JAPANESE_SENTENCES_L19 !== 'undefined' ? JAPANESE_SENTENCES_L19 : null,
    typeof JAPANESE_SENTENCES_L20 !== 'undefined' ? JAPANESE_SENTENCES_L20 : null,
    typeof JAPANESE_SENTENCES_L21 !== 'undefined' ? JAPANESE_SENTENCES_L21 : null,
    typeof JAPANESE_SENTENCES_L22 !== 'undefined' ? JAPANESE_SENTENCES_L22 : null,
    typeof JAPANESE_SENTENCES_L23 !== 'undefined' ? JAPANESE_SENTENCES_L23 : null,
    typeof JAPANESE_SENTENCES_L24 !== 'undefined' ? JAPANESE_SENTENCES_L24 : null,
    typeof JAPANESE_SENTENCES_L25 !== 'undefined' ? JAPANESE_SENTENCES_L25 : null,
    typeof JAPANESE_SENTENCES_L26 !== 'undefined' ? JAPANESE_SENTENCES_L26 : null,
    typeof JAPANESE_SENTENCES_L27 !== 'undefined' ? JAPANESE_SENTENCES_L27 : null,
    typeof JAPANESE_SENTENCES_L28 !== 'undefined' ? JAPANESE_SENTENCES_L28 : null,
    typeof JAPANESE_SENTENCES_L29 !== 'undefined' ? JAPANESE_SENTENCES_L29 : null,
    typeof JAPANESE_SENTENCES_L30 !== 'undefined' ? JAPANESE_SENTENCES_L30 : null,
    typeof JAPANESE_SENTENCES_BOOK2 !== 'undefined' ? JAPANESE_SENTENCES_BOOK2 : null,
    typeof JAPANESE_SENTENCES_N3 !== 'undefined' ? JAPANESE_SENTENCES_N3 : null // V13.111: az N3 szavak mondatai
  ].filter(l => Array.isArray(l))
};
