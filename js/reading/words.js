// LexiLearn – reading/words.js (V13.177)
// Az olvasó szóinformációja.
//  - A szövegben koppintható minden tartalmi szó (a partikulák és toldalékok, az írásjelek, valamint a szám és
//    számláló kivételével); a szavak nem fókuszálhatók, a billentyűzetes és képernyőolvasós út a bekezdés alatti
//    Szavak lista, amely ugyanezt mutatja gombokként; ahol a szövegben mást jelent a szó, mint a kártyán, ott az „Itt:” sor is.
//  - A szó lapja: a szó a szövegbeli alakjában, az olvasata és a szótári alakja, a jelentés a leckéből (a több
//    jelentésű szavaknál a szöveghez választott jelentés, ahol kell, „Itt:” pontosítással), a lecke, a kandzsik
//    (jelentés, kun és on olvasat), Meghallgatom és Megjelölöm. A szómagyarázatos szó a szómagyarázatot mutatja.
//  - A jelentés a szöveg JSON-jának vocab kulcsából jön (a build oldja fel a leckék szólistáiból, lásd
//    tools/reading-lib.mjs extraJson), így offline is megvan.
//  - Olvasmányok 2.0: a szó tanulási állapota (Megtanult, Tanulás alatt, Még nem tanult), ha a szó számít a
//    szókincsfedettségbe (coverage.js); a leckéhez nem tartozó szónál a lecke helyén a JLPT-szintje.
//  - A Megjelölöm a japán szókártya lecke-fókusz jelölése (w.lessonFocus, a gyakorlókártya zászlójával azonos):
//    a szó a leckéje fókusz listájába kerül, a Szókincs és a gyakorlás ugyanazt az állapotot látja, és a felhővel is
//    szinkronizál. A kártyát a kana alapján keressük a japán szókincsben (a több alakú kártyánál, pl. いい/よい, az
//    egyik alak is elég); ha nincs kártya, a gomb nem jelenik meg. A kártya leckéje dönti el, melyik fókusz listába
//    kerül (a lecke nélküli kártya a Lecke nélkül listába, ahogy a gyakorlásban is).
import { KANJI_DATA } from '../core/data.js';
import { appData } from '../core/state.js';
import { escHtml, jsArg } from '../core/util.js';
import { toggleLessonFocus } from '../features/bookmarks.js';
import { lessonFocusKeys, lessonFocusLabel, lessonLabel } from '../library/filters.js';
import { UI_ICONS } from '../library/menus.js';
import { speakWord } from '../practice/tts.js';
import { textWordState } from './coverage.js';
import { FUNC, PUNCT, RUBY, isWord, kanaView, kanjiView, lemmaOf, surf } from './text.js';

const SPEAKER = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';

// A koppintható szóegység: tartalmi szó (nem írásjel, nem partikula vagy toldalék, nem szám és számláló)
const isTappable = u => isWord(u) && !PUNCT.test(kanaView(surf(u))) && lemmaOf(u) !== '#' && !FUNC.has(lemmaOf(u));

// Egy szóegység adatai a szöveg JSON-jából (where: 'c1/p2')
function wordData(t, where, u) {
  const s = surf(u), lemma = lemmaOf(u);
  const gloss = t.gloss?.[kanjiView(s)] || t.gloss?.[lemma] || null;
  const v = gloss ? null : t.vocab?.senses?.[where]?.[lemma] || t.vocab?.senses?.['*']?.[lemma] || t.vocab?.words?.[lemma] || null;
  return { s, lemma, kanji: kanjiView(s), kana: kanaView(s), gloss, hu: gloss || v?.hu || '', l: Number.isInteger(v?.l) ? v.l : null, here: v?.here || '' };
}

let _kanji = null;
const kanjiOf = c => { if (!_kanji) _kanji = new Map(KANJI_DATA.map(k => [k.kanji, k])); return _kanji.get(c) || null; };
// A szó kártyája a japán szókincsben (ugyanaz, amelyet a Szókincs és a gyakorlás mutat): a pontos kana, különben
// a több alakú kártya egyik alakja (pl. いい/よい)
function cardOf(lemma) {
  const words = appData.japanese?.words || [];
  return words.find(w => w.en === lemma) || words.find(w => String(w.en).includes('/') && w.en.split('/').includes(lemma)) || null;
}
// A Megjelölöm alatti sor: melyik fókusz listába kerül (több lecke szava mindegyikébe)
function flagNote(card, on) {
  const keys = lessonFocusKeys(card);
  const where = keys.map(lessonFocusLabel).join(', ');
  const many = keys.length > 1;
  return on ? `Megjelölve: a ${where} fókusz ${many ? 'listáin' : 'listáján'} van (Szókincs, gyakorlás).`
    : `A megjelölt szó a ${where} fókusz ${many ? 'listáiba' : 'listájába'} kerül (Szókincs, gyakorlás).`;
}

/* ── A bekezdés Szavak listája ─────────────────────────── */
function wordListHtml(t, where, units, script) {
  const seen = new Set();
  const rows = [];
  units.forEach((u, i) => {
    if (!isTappable(u)) return;
    const d = wordData(t, where, u);
    const key = `${d.kanji}|${d.lemma}`;
    if (seen.has(key)) return;
    seen.add(key);
    const form = script === 'kana' ? d.kana : d.kanji;
    rows.push(`<li><button type="button" class="rd-wrow" onclick="openReadingWord(${jsArg(where)}, ${i})">
        <b lang="ja">${escHtml(form)}</b>${d.lemma !== form ? `<span class="rd-wlemma" lang="ja">${escHtml(d.lemma)}</span>` : ''}
        <span class="rd-wmean">${escHtml(d.hu)}${d.here ? ` <span class="rd-whint">Itt: ${escHtml(d.here)}</span>` : ''}</span>
      </button></li>`);
  });
  return rows.length ? `<ul class="rd-wlist" aria-label="A bekezdés szavai">${rows.join('')}</ul>` : '';
}

/* ── A szó lapja ───────────────────────────────────────── */
const STATE_LABEL = { learned: 'Megtanult', learning: 'Tanulás alatt', new: 'Még nem tanult' };
let _sheet = null; // { id: a szöveg, where, i, d, returnFocus }
const modal = () => document.getElementById('rd-word-modal');

// A lap címkéi: a lecke (vagy Szómagyarázat, vagy lecke nélkül a kártya JLPT-szintje) és a szó tanulási állapota
function sheetChips(id, d) {
  const card = cardOf(d.lemma), state = card && textWordState(id, card.en);
  const from = d.gloss ? 'Szómagyarázat' : d.l ? lessonLabel(d.l) : state && /^N[1-5]$/.test(card.diff) ? `JLPT ${card.diff}` : '';
  return [from, STATE_LABEL[state]].filter(Boolean);
}

function sheetHtml(id, d) {
  const card = d.gloss ? null : cardOf(d.lemma);
  const on = !!card?.lessonFocus;
  const kanji = [...new Set([...d.s.matchAll(RUBY)].flatMap(m => [...m[1]]))].map(kanjiOf).filter(Boolean);
  const chips = sheetChips(id, d);
  const kanjiRows = kanji.map(k => `
        <li><b lang="ja">${escHtml(k.kanji)}</b><span class="rd-kmean">${escHtml(k.meaning || '')}</span>
          <span class="rd-kread">${k.kunyomi ? `kun <span lang="ja">${escHtml(k.kunyomi)}</span>` : ''}${k.kunyomi && k.onyomi ? ' · ' : ''}${k.onyomi ? `on <span lang="ja">${escHtml(k.onyomi)}</span>` : ''}</span></li>`).join('');
  return `
    <div class="wi-head">
      <div class="wi-title">
        <div class="wi-word" id="rd-word-title" lang="ja">${escHtml(d.kanji)}</div>
        ${d.kana !== d.kanji ? `<div class="wi-sub" lang="ja">${escHtml(d.kana)}</div>` : ''}
      </div>
      <button type="button" class="inspector-close" onclick="closeReadingWord()" aria-label="Bezárás">×</button>
    </div>
    ${d.lemma !== d.kana ? `<p class="rd-lemma">Szótári alak: <span lang="ja">${escHtml(d.lemma)}</span></p>` : ''}
    <p class="wi-meaning">${escHtml(d.hu || 'Ehhez a szóhoz nincs jelentés.')}</p>
    ${d.here ? `<p class="rd-here"><b>Itt:</b> ${escHtml(d.here)}</p>` : ''}
    ${chips.length ? `<div class="wi-chips">${chips.map(c => `<span class="wi-chip">${escHtml(c)}</span>`).join('')}</div>` : ''}
    ${kanji.length ? `<section class="wi-sec"><h3 class="wi-label">Kandzsi</h3><ul class="rd-kanji">${kanjiRows}</ul></section>` : ''}
    <div class="rd-word-actions">
      <button type="button" class="btn-quiet rd-say" onclick="speakReadingWord()">${SPEAKER}<span>Meghallgatom</span></button>
      ${card ? `<button type="button" class="btn-quiet rd-flag${on ? ' is-on' : ''}" aria-pressed="${on}" aria-describedby="rd-flag-note" onclick="toggleReadingWordFocus()">${UI_ICONS.flag}<span>Megjelölöm</span></button>` : ''}
    </div>
    ${card ? `<p class="rd-flag-note" id="rd-flag-note">${escHtml(flagNote(card, on))}</p>` : ''}`;
}

function renderSheet() {
  const body = document.getElementById('rd-word-body');
  if (body && _sheet) body.innerHTML = sheetHtml(_sheet.id, _sheet.d);
}

// A koppintott szó kiemelése a szövegben, amíg a lap nyitva van
function markActive(where, i) {
  document.querySelectorAll('#reader-root .rd-w.is-active').forEach(el => el.classList.remove('is-active'));
  if (!where) return;
  const [c, p] = where.split('/');
  document.querySelector(`#rd-${c}-${p} .rd-w[data-i="${Number(i)}"]`)?.classList.add('is-active');
}

// A szó lapja; false, ha nincs ilyen koppintható szó (ismeretlen bekezdés vagy index)
function openWordSheet(t, where, i) {
  const [c, p] = String(where).split('/');
  const u = t?.chapters?.find(x => x.id === c)?.paras.find(x => x.id === p)?.w?.[i];
  const host = modal();
  if (!u || !isTappable(u) || !host) return false;
  const wasOpen = host.classList.contains('open');
  _sheet = { id: t.id, where: `${c}/${p}`, i, d: wordData(t, `${c}/${p}`, u), returnFocus: wasOpen ? _sheet?.returnFocus || null : document.activeElement };
  renderSheet();
  host.classList.add('open');
  host.setAttribute('aria-hidden', 'false');
  host.removeAttribute('inert');
  markActive(_sheet.where, i);
  setTimeout(() => host.querySelector('.inspector-close')?.focus({ preventScroll: true }), 30);
  return true;
}

function closeWordSheet() {
  const host = modal();
  if (!host || !host.classList.contains('open')) { _sheet = null; return; }
  host.classList.remove('open');
  host.setAttribute('aria-hidden', 'true');
  host.setAttribute('inert', '');
  markActive(null);
  const back = _sheet?.returnFocus;
  _sheet = null;
  if (back && back !== document.body && document.contains(back)) {
    try { back.focus({ preventScroll: true }); } catch (e) { /* régi böngésző */ }
  }
}

function speakSheetWord() { if (_sheet) speakWord(_sheet.d.kana); }

// Megjelölöm: a szókártya lecke-fókusz jelölése (toggleLessonFocus: ugyanaz a mentés és visszajelzés, mint a gyakorlásban)
function toggleSheetFocus() {
  if (!_sheet || _sheet.d.gloss) return;
  const card = cardOf(_sheet.d.lemma);
  if (!card) return;
  toggleLessonFocus(card.id);
  renderSheet();
  modal()?.querySelector('.rd-flag')?.focus({ preventScroll: true });
}

const isWordSheetOpen = () => !!modal()?.classList.contains('open');
const sheetWord = () => (_sheet ? { where: _sheet.where, i: _sheet.i, ..._sheet.d } : null);

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isWordSheetOpen()) { e.preventDefault(); closeWordSheet(); }
  });
  // A sötétített háttérre koppintva bezárul
  document.addEventListener('click', e => {
    const host = modal();
    if (host && e.target === host && isWordSheetOpen()) closeWordSheet();
  });
}

export { cardOf, closeWordSheet, isTappable, isWordSheetOpen, openWordSheet, sheetWord, speakSheetWord, toggleSheetFocus, wordData, wordListHtml };
