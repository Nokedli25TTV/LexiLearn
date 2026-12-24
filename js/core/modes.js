// LexiLearn – core/modes.js
// V13.178: a nyelvek, a tanulási módok és az adatcsoportok egyetlen leírása. Minden más modul innen tudja, milyen nyelv és mód
// létezik, melyik mód melyik nyelvé, és melyik adat hova mentődik. Tiszta adat, import nélkül: a felhő (app/cloud-store.js) és a
// mentésfájl ellenőrzése (core/backup.js, a visszaállító lapon is) az app többi része nélkül használja.
//
// Szabály: ami itt nem szerepel, az nem létezik. Az ismeretlen mód nyelve null (nem a japán), a hiányzó nyelvi ág hiba (byLang).

/* ── Nyelvek ─────────────────────────────────────────────── */
// speech: a kiejtés nyelve és a lang jelölés (hogy melyik ország hangja, azt a practice/tts.js tudja: a spanyol es-ES);
// latin: latin betűs írás; levels: a szintek a szűrő sorrendjében, defaultLevel: egy szint nélkül felvett szóé;
// lessons: a szavai leckékhez tartoznak (leckeszűrő, lecke fókusz lista); typeHint: a gépelős fordított kártya felirata;
// preview: fejlesztés alatt álló nyelv, a tanulók elől rejtve; az értéke a kapcsolója neve (core/preview.js)
const LANG_INFO = {
  english: {
    name: 'Angol', adjective: 'angol', desc: 'Angol nyelv tanulása', flag: 'gb', speech: 'en', latin: true,
    levelSystem: 'CEFR', levels: ['B1', 'B2', 'C1', 'C2'], defaultLevel: 'B2', lessons: false, typeHint: 'Angolul'
  },
  japanese: {
    name: 'Japán', adjective: 'japán', desc: 'Japán nyelv tanulása', flag: 'jp', speech: 'ja', latin: false,
    levelSystem: 'JLPT', levels: ['N5', 'N4', 'N3', 'N2', 'N1'], defaultLevel: 'N5', lessons: true, typeHint: 'Japánul (romajival is lehet)'
  },
  spanish: {
    name: 'Spanyol', adjective: 'spanyol', desc: 'Spanyol nyelv tanulása', flag: 'es', speech: 'es', latin: true,
    levelSystem: 'CEFR', levels: ['A1', 'A2'], defaultLevel: 'A1', lessons: true, typeHint: 'Spanyolul', preview: 'spanyol'
  }
};

/* ── Tanulási módok (területek) ──────────────────────────── */
// words: szavas mód, saját szavakkal és mentett haladással. A Kana és az Olvasmányok nem az: a haladásuk a japán mód
// statisztikájában él (globalStats.kana, globalStats.reading), itt csak a választó és a feliratok miatt vannak.
// unit: „12 szó”; newItems: „Új szavak tanulása”; char: egy írásjegyes mód (nagy jel, on/kun olvasat); column: az idegen
// nyelvű oszlop neve a statisztikában; ask / answer: a kérdés iránya a gyakorlásban; idPrefix: a beépített szavak azonosítójának
// eleje; reverse: van-e fordított ismétlőkártya (srs/schedule.js), reversePerDay: naponta legfeljebb hány új, ha nem a szokásos 5;
// lessonName: a lecke neve; ownWords: false, ha saját szó még nem vehető fel;
// modules: van Modulok menüpontja (features/modules-screen.js);
// practice: a gyakorlástípusok, ha még nem mindegyikhez van tananyag (library/dock.js); area: a területválasztó kártyája
const MODE_INFO = {
  english: {
    lang: 'english', words: true, label: 'Angol', unit: 'szó', newItems: 'szavak',
    column: 'Angol', ask: 'ANGOL', answer: 'ANGOL', idPrefix: 'en', reverse: true,
    area: { name: 'Szókincs', desc: 'Szavak, ismétlés, FSRS', glyph: 'Aa', book: true }
  },
  japanese: {
    lang: 'japanese', words: true, label: 'Japán', unit: 'szó', newItems: 'szavak',
    column: 'Kana', ask: 'KANA', answer: 'JAPÁN', idPrefix: 'ja', reverse: true, lessonName: 'Dekiru', modules: true,
    area: { name: 'Szókincs', desc: 'Szavak, ismétlés, FSRS', glyph: 'あ', book: true }
  },
  // A kandzsinál az Írás gyakorlás a fordított irány
  kanji: {
    lang: 'japanese', words: true, label: 'Kandzsi', unit: 'kanji', newItems: 'kandzsik',
    column: 'Kandzsi', ask: 'KANJI', answer: 'KANJI', idPrefix: 'kj', reverse: false, lessonName: 'Kanji', char: true,
    area: { name: 'Kandzsi', desc: 'Írásjegyek és olvasatok', glyph: '漢' }
  },
  // V13.23: a 214 Kangxi-radikál (a KanjiRadical projektből)
  radicals: {
    lang: 'japanese', words: true, label: 'Radikálok', unit: 'radikál', newItems: 'radikálok',
    column: 'Radikál', ask: 'RADIKÁL', answer: 'RADIKÁL', idPrefix: 'rad', reverse: false, lessonName: 'Radikál', char: true,
    area: { name: 'Radikál', desc: 'Írásjegyek alkotóelemei', glyph: '部' }
  },
  kana: {
    lang: 'japanese', words: false, label: 'Kana', unit: 'kana', lessonName: 'Dekiru',
    area: { name: 'Kana', desc: 'Hiragana és katakana', glyph: 'かな' }
  },
  // V13.176: a fejlécben a rövid név (360 px-en az „Olvasmányok” nem fér el)
  reading: {
    lang: 'japanese', words: false, label: 'Olvasmányok', unit: 'szó', lessonName: 'Dekiru',
    area: { name: 'Olvasmányok', short: 'Olvasás', desc: 'Történetek és hírek', glyph: '本' }
  },
  // A szavai igény szerint töltődnek le (spanish/words.js). A Mondat-kiegészítő és a Mondatépítő a leckék mondataival jön
  // (docs/SPANYOL-SPECIFIKACIO.md, 17. pont)
  spanish: {
    lang: 'spanish', words: true, label: 'Spanyol', unit: 'szó', newItems: 'szavak',
    column: 'Spanyol', ask: 'SPANYOL', answer: 'SPANYOL', idPrefix: 'es', reverse: true, reversePerDay: 8, lessonName: 'Spanyol', ownWords: false, modules: true,
    practice: ['classic', 'hardcore', 'flashcard3d', 'listening'],
    area: { name: 'Szókincs', desc: 'Szavak, ismétlés, FSRS', glyph: 'Ññ', book: true }
  }
};

/* ── Adatcsoportok ───────────────────────────────────────── */
// Egy csoport módjai együtt mentődnek és együtt szinkronizálódnak: saját helyi kulcsok (fiókonként utótaggal, profile.js),
// saját zár és saját felhőjegyzék. A nevek és a módok sorrendje a mentett adat része: nem változhat, mert a már meglévő
// eszközök és felhődokumentumok ezt ismerik (tests/storage-format.test.js őrzi).
// A spanyolnak saját csoportja van: egy régebbi verziójú eszköz a közös jegyzéket az általa ismert módokkal írja újra, a spanyol
// ott elveszne. Így a régi eszköz nem látja és nem törli.
// keepUnknown: a beépített szó haladása akkor is megmarad, ha ez a verzió még nem ismeri a szót (egy frissebb eszközről, tárból
// vagy mentésből jött). Enélkül egy lemaradt verzió a saját mentésével kihagyná a felhőből.
const DATA_GROUPS = {
  core: {
    modes: ['english', 'japanese', 'kanji', 'radicals'],
    keys: {
      words: 'lexi_words', stats: 'lexi_stats', playlists: 'lexi_playlists', rev: 'lexi_rev', shared: 'lexi_shared', unsaved: 'lexi_unsaved',
      settings: 'lexi_settings', syncBase: 'lexi_cloudsync_base', syncMeta: 'lexi_cloudsync_meta'
    },
    lock: 'lexi-store', cloudLock: 'lexi-cloud',
    cloud: { manifest: 'v2_manifest', legacy: 'snapshot', prefix: 'v2_' }
  },
  spanish: {
    modes: ['spanish'],
    keys: {
      words: 'lexi_es_words', stats: 'lexi_es_stats', playlists: 'lexi_es_playlists', rev: 'lexi_es_rev', shared: 'lexi_es_shared', unsaved: 'lexi_es_unsaved',
      settings: 'lexi_es_settings', syncBase: 'lexi_es_cloudsync_base', syncMeta: 'lexi_es_cloudsync_meta'
    },
    lock: 'lexi-es-store', cloudLock: 'lexi-es-cloud',
    cloud: { manifest: 'v2_es_manifest', legacy: null, prefix: 'v2_' },
    keepUnknown: true
  }
};

/* ── Lekérdezések ────────────────────────────────────────── */
const DEFAULT_MODE = 'english';
const ALL_MODES = Object.keys(MODE_INFO);
const WORD_MODES = ALL_MODES.filter(m => MODE_INFO[m].words);
// Nyelvenként a tanulási területek, a választó sorrendjében
const LANG_AREAS = Object.fromEntries(Object.keys(LANG_INFO).map(lang => [lang, ALL_MODES.filter(m => MODE_INFO[m].lang === lang)]));

const modeInfo = mode => (typeof mode === 'string' && Object.hasOwn(MODE_INFO, mode) ? MODE_INFO[mode] : null);
const isKnownMode = mode => !!modeInfo(mode);
// Az ismeretlen mód nyelve és nyelvi leírása null
const langOfMode = mode => modeInfo(mode)?.lang ?? null;
const langInfoOf = mode => LANG_INFO[langOfMode(mode)] ?? null;
// Nyelvenként az adatcsoport neve. A nem szavas módoké is a nyelvéé (a Kana és az Olvasmányok haladása a japán mód statisztikájában él)
const GROUP_OF_LANG = Object.fromEntries(Object.keys(LANG_INFO).map(lang => [lang, Object.keys(DATA_GROUPS).find(g => DATA_GROUPS[g].modes.some(m => MODE_INFO[m].lang === lang))]));
const groupOfLang = lang => (typeof lang === 'string' && Object.hasOwn(GROUP_OF_LANG, lang) ? GROUP_OF_LANG[lang] : null);
const groupOfMode = mode => groupOfLang(langOfMode(mode));

// Nyelvenkénti elágazás. A mód nyelvének ága; ha nincs ilyen ág (vagy ismeretlen a mód), hiba: egy új nyelv ne kapjon
// észrevétlenül egy másik nyelvhez írt működést.
function byLang(mode, branches) {
  const lang = langOfMode(mode);
  if (lang === null || !Object.hasOwn(branches, lang)) throw new Error(`Nincs ág ehhez a nyelvhez: ${lang ?? 'ismeretlen'} (${String(mode)} mód)`);
  return branches[lang];
}

export { ALL_MODES, DATA_GROUPS, DEFAULT_MODE, LANG_AREAS, LANG_INFO, MODE_INFO, WORD_MODES, byLang, groupOfLang, groupOfMode, isKnownMode, langInfoOf, langOfMode, modeInfo };
