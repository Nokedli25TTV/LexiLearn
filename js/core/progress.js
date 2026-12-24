// LexiLearn – core/progress.js
// Van-e a tanulónak saját haladása a megadott módokban: szó, amelyhez hozzányúlt vagy amelyet ő vett fel, tanulási napló vagy
// saját lista. A fiókváltás kérdése (app/accounts.js), a mentés (core/storage.js) és a szinkron (firebase-sync.js) ugyanezt nézi.
// A napi feladatok és a beállított napi cél önmagukban nem haladás.
import { isBlankWord, isBuiltIn } from './merge.js';
import { appData } from './state.js';

const ACTIVITY = ['studyDays', 'daily', 'sessionHistory', 'grammarRead', 'courseContent', 'reading'];
const filled = v => !!v && typeof v === 'object' && Object.keys(v).length > 0;
const ownWord = w => !isBuiltIn(w) || !isBlankWord(w);
const ownList = p => p.source !== 'data_js';

function progressOf(modes) {
  const words = [], stats = [], lists = [];
  modes.forEach(lang => {
    const d = appData[lang], gs = d.globalStats || {};
    d.words.filter(ownWord).forEach(w => words.push([lang, w.id, w.stats, !!w.bookmarked, !!w.lessonFocus]));
    ACTIVITY.forEach(k => { if (filled(gs[k])) stats.push([lang, k, gs[k]]); });
    (d.playlists || []).filter(ownList).forEach(p => lists.push([lang, p]));
  });
  return { words, stats, lists, days: new Set(modes.flatMap(lang => Object.keys(appData[lang].globalStats?.studyDays || {}))).size };
}

const hasProgress = modes => modes.some(lang => {
  const d = appData[lang], gs = d.globalStats || {};
  return d.words.some(ownWord) || ACTIVITY.some(k => filled(gs[k])) || (d.playlists || []).some(ownList);
});

export { hasProgress, progressOf };
