// LexiLearn – reading/views.js (V13.176, V13.177, V13.178)
// Az Olvasmányok terület képernyői. A terület a japán nyelv része (a fejléc területválasztójából, a fejlécben
// „Olvasás”); ilyenkor a Kezdőlap a könyvtárat, a Statisztika az olvasás haladását mutatja (body.mode-reading),
// a Gyakorlás és a Modulok nem látszik.
//  - Könyvtár (Kezdőlap): a Folytatás az utoljára megkezdett szövegre, szint szerinti szűrő, a szövegek listája
//    (cím, magyar cím, szint, műfaj, terjedelem, állapot). Online az első megnyitás után a háttérben minden
//    szöveg letöltődik (a service worker eltárolja), hogy offline is olvasható legyen.
//  - Olvasó (alképernyő): Kandzsi és Kana nézet (a kana szóközökkel tagolva, a build egyértelműsítéseivel),
//    bekezdésenként rejtett fordítás, a fejezet szómagyarázatai, fejezetváltás, a végén Elolvastam.
//    A pozíció fejezetváltáskor, görgetéskor (1 mp után) és a lap elhagyásakor mentődik.
//  - Statisztika: elolvasott és megkezdett szövegek, elolvasott szavak, szintenként, a legutóbb olvasottak.
// V13.177: interaktív olvasás.
//  - A szövegben a tartalmi szavakra koppintva a szó lapja nyílik (words.js); bekezdésenként Fordítás, Szavak (a
//    bekezdés szavai listában, a billentyűzetes út) és, ahol van, Nyelvtan (a bekezdés nyelvtani megjegyzése, a leckék
//    pontjaira hivatkozva). Egyszeri tipp a szóra koppintásról (eszközönként).
//  - A fejezet végén szövegértési kérdések (quiz.js); az eredmény a könyvtár sorában (Kérdések k/n, a legutóbbi) és a
//    Statisztikában (Szövegértés: minden befejezett próbálkozás összesen) látszik. Az Elolvastam ettől független.
// V13.178: új műfajok (Levél, Párbeszéd, Hirdetmény, Napló), a több fejezetes szöveg meta sorában a fejezetszám.
//  - Párbeszéd: a beszélő neve a sor előtt (a nézet szerint), a fordítás előtt a magyar neve; nem koppintható, nem szó.
//  - Sortörés a bekezdésen belül (a hirdetmény adatsorai, a levél zárása): a japánban és, ha a fordításban is van, ott.
//  - A hosszú fejezet szövegbeli kérdései a bekezdés után, összecsukott sorként; a Szövegértés blokkban a Kérdések
//    olvasás közben kapcsoló (quiz.js). A félbehagyott próbálkozás az eszközön marad (attempts.js).
// Olvasmányok 2.0 (docs/OLVASMANYOK-INTEGRACIO.md):
//  - Állandó furigana: az N3-as szövegben a szint fölötti kandzsi és a nevek fölött mindig ott az olvasat (ja-html.js
//    fixedRuby, a szöveg ruby listájából); a nyelvtani hivatkozás az N3 nyelvtan témakörére is mutathat; Ismertető műfaj.
//  - A könyvtár szintenként csoportosít; a sorban a becsült olvasási idő, az ismert szavak aránya (coverage.js, csak ha
//    már van megtanult szó) és a Lektorálatlan jelölés, ami egyedül az index review mezőjéből jön.
//  - Az olvasó fejlécében ugyanez: a becsült idő, a Lektorálatlan jelölés és egy lenyitható sor az ismert szavak
//    arányával; benne az Ismeretlen szavak jelölése kapcsoló (alapból ki).
import { fmtDay, fmtNum } from '../core/dates.js';
import { GRAMMAR_N3, READING_INDEX } from '../core/data.js';
import { currentMode } from '../core/state.js';
import { escHtml, jsArg } from '../core/util.js';
import { courseLabel } from '../features/course.js';
import { showScreen } from '../ui/screens.js';
import { showToast } from '../ui/toast.js';
import { cardMap, hasLearned, textCoverage, unknownWords } from './coverage.js';
import { answerQuiz, jumpInline, quizParts, resetQuiz, restartQuiz, toggleInline } from './quiz.js';
import { fixedRuby, jaPart, rubyText } from './ja-html.js';
import { FUNC, LINE, NO_SPACE_AFTER, PUNCT, kanaView, kanjiView, lemmaOf, surf } from './text.js';
import { LEVELS, markDone, quizLatest, readingOpts, readingSummary, resumeTarget, savePosition, setReadingOpts, textMeta, textState, validPos } from './store.js';
import { closeWordSheet, isTappable, openWordSheet, speakSheetWord, toggleSheetFocus, wordListHtml } from './words.js';

const ARROW = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
const CHEVRON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
const BACK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const TYPE_NAME = { story: 'Történet', news: 'Hír', serial: 'Folytatásos', letter: 'Levél', dialogue: 'Párbeszéd', notice: 'Hirdetmény', diary: 'Napló', article: 'Ismertető' };
const LEVEL_NAME = { all: 'Mind', N5: 'N5', N4: 'N4', N3: 'N3' };
// A becsült olvasási idő tempója, szó percenként. Feltételezés, nem mérés: ezért áll előtte „kb.”
const PACE = { N5: 40, N4: 50, N3: 60 };
const minutes = m => Math.max(1, Math.ceil(m.words / (PACE[m.jlpt] || PACE.N5)));

const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
const isReading = () => currentMode === 'reading';
const jaTitle = (s, script) => escHtml(script === 'kana' ? kanaView(s) : kanjiView(s));
// Az olvasó fejléce; V13.178: a több fejezetes szövegnél a fejezetszám is („N4 · Folytatásos · 3 fejezet · 334 szó · kb. 7 perc”)
const metaLine = m => `${m.jlpt} · ${TYPE_NAME[m.type] || ''}${m.ch.length > 1 ? ` · ${m.ch.length} fejezet` : ''} · ${fmtNum(m.words)} szó · kb. ${minutes(m)} perc`;
// A könyvtár sora: a szint a csoport címében áll („Folytatásos, 3 fejezet · kb. 7 perc”)
const listLine = m => `${TYPE_NAME[m.type] || ''}${m.ch.length > 1 ? `, ${m.ch.length} fejezet` : ''} · kb. ${minutes(m)} perc`;
// Lektorálatlan: anyanyelvi lektor még nem ellenőrizte. Egyetlen forrása az adat (a forrásfájl @review sora).
const isUnreviewed = m => m.review === 'none';
const unreviewedTag = m => (isUnreviewed(m) ? '<span class="rd-unrev">Lektorálatlan</span>' : '');
const joinAnd = list => (list.length > 1 ? `${list.slice(0, -1).join(', ')} és ${list.at(-1)}` : list.join(''));
const chapterLabel = (m, c) => { const i = m.ch.findIndex(x => x.id === c); return m.ch.length > 1 ? `${i + 1}. fejezet` : ''; };

/* ── A szövegek betöltése (reading/<id>.json, a kivonattal; a service worker cache-first tárolja) ── */
const _loaded = new Map();
const _pending = new Map();
function loadReadingText(id) {
  const meta = textMeta(id);
  if (!meta) return Promise.reject(new Error('Nincs ilyen szöveg'));
  if (_loaded.has(id)) return Promise.resolve(_loaded.get(id));
  if (_pending.has(id)) return _pending.get(id);
  const p = fetch(`reading/${id}.json?v=${meta.h}`)
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(t => {
      if (!t || t.id !== id || !Array.isArray(t.chapters)) throw new Error('Hibás szöveg');
      _loaded.set(id, t); _pending.delete(id); return t;
    })
    .catch(e => { _pending.delete(id); throw e; });
  _pending.set(id, p);
  return p;
}
// Offline olvasáshoz: a könyvtár első megnyitása után minden szöveg letöltődik, egyszerre egy; offline nem indul el
let _prefetched = false;
function prefetchReading() {
  if (_prefetched || typeof fetch !== 'function' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  _prefetched = true;
  const queue = READING_INDEX.map(m => m.id);
  const next = () => { const id = queue.shift(); if (id) loadReadingText(id).catch(() => {}).finally(next); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(next, { timeout: 4000 }); else setTimeout(next, 1500);
}

/* ── Könyvtár (Kezdőlap) ─────────────────────────────────── */
function statusHtml(m) {
  const st = textState(m.id);
  if (!st) return '<span class="rd-status is-new">Új</span>';
  if (st.s === 'done') return `<span class="rd-status is-done">${CHECK}Elolvasva</span>`;
  const i = m.ch.findIndex(x => x.id === st.c);
  return `<span class="rd-status is-progress">${m.ch.length > 1 ? `${i + 1} / ${m.ch.length} fejezet` : 'Folyamatban'}</span>`;
}

function renderReadingHome() {
  const o = readingOpts();
  const levels = LEVELS.filter(l => READING_INDEX.some(m => m.jlpt === l));
  const level = levels.includes(o.level) ? o.level : 'all'; // olyan mentett szint, amelyhez nincs szöveg: Mind
  const list = READING_INDEX.filter(m => level === 'all' || m.jlpt === level);
  const resume = resumeTarget();
  const firstNew = list.find(m => !textState(m.id));
  let cta = '';
  if (resume) {
    const m = textMeta(resume), st = textState(resume);
    const ch = chapterLabel(m, st.c);
    cta = `<button class="cta-learn rd-cta" onclick="openReading(${jsArg(resume)})">
        <span class="cta-main">Folytatás</span>
        <span class="cta-sub">${escHtml(m.titleHu)}${ch ? ` · ${ch}` : ''}</span>
        <span class="cta-arrow" aria-hidden="true">${ARROW}</span>
      </button>`;
  } else if (firstNew) {
    cta = `<button class="cta-learn rd-cta" onclick="openReading(${jsArg(firstNew.id)})">
        <span class="cta-main">Olvasás</span>
        <span class="cta-sub">${escHtml(firstNew.titleHu)} · ${firstNew.jlpt}</span>
        <span class="cta-arrow" aria-hidden="true">${ARROW}</span>
      </button>`;
  }
  const cards = cardMap(), any = hasLearned();
  const rowHtml = m => {
    const cov = any ? textCoverage(m.id, cards) : null;
    const extra = [cov ? `<span class="rd-cov"><b>${cov.percent}%</b> ismert szó</span>` : '', unreviewedTag(m)].join('');
    const ql = quizLatest(m.id); // V13.177: a legutóbbi eredmény, ha minden fejezet kérdéseire válaszolt
    return `
      <li><button type="button" class="rd-row" data-text="${escHtml(m.id)}" onclick="openReading(${jsArg(m.id)})">
        <span class="rd-main">
          <b lang="ja">${jaTitle(m.title, o.script)}</b>
          <span class="rd-hu">${escHtml(m.titleHu)}</span>
          <small>${escHtml(listLine(m))}${ql ? ` · <span class="rd-qtag">Kérdések ${ql.k}/${ql.n}</span>` : ''}</small>
          ${extra ? `<small class="rd-extra">${extra}</small>` : ''}
        </span>
        ${statusHtml(m)}
        ${CHEVRON}
      </button></li>`;
  };
  const groups = levels.filter(l => level === 'all' || l === level).map(l => {
    const texts = list.filter(m => m.jlpt === l);
    return `
      <section class="rd-group" aria-labelledby="rd-lv-${l}">
        <h2 class="rd-group-title" id="rd-lv-${l}">${l} <span>${texts.length} szöveg</span></h2>
        <ul class="lt-list rd-list">${texts.map(rowHtml).join('')}</ul>
      </section>`;
  }).join('');
  const s = readingSummary();
  const allRead = level === 'all' ? `Mind a ${READING_INDEX.length} szöveget elolvastad.` : `Az ${LEVEL_NAME[level]} szint minden szövegét elolvastad.`;
  const notes = ['A szövegek a szint szavaira és kandzsijaira épülnek, a többi szó a fejezet végén szómagyarázatot kap. Az ismert szavak aránya csak a szókincset méri, a nyelvtant nem.'];
  if (!any) notes.push('Az ismert szavak aránya akkor jelenik meg, amikor már van megtanult szavad.');
  if (list.some(isUnreviewed)) notes.push('A Lektorálatlan jelölésű szöveget anyanyelvi lektor még nem ellenőrizte.');
  setHtml('reading-home', `
    <div class="rd-page">
      <header class="kana-head">
        <h1 class="page-title">Olvasmányok</h1>
        <p class="kana-sub">${READING_INDEX.length} szöveg · ${joinAnd(levels)}${s.done ? ` · ${s.done} elolvasva` : ''}</p>
      </header>
      ${cta || (READING_INDEX.length ? `<p class="lt-note">${allRead} Újraolvasáshoz válassz a listából.</p>` : '')}
      <div class="segmented segmented-sm rd-levels" role="group" aria-label="Szint">
        ${['all', ...levels].map(l => `<button type="button" class="${level === l ? 'active' : ''}" aria-pressed="${level === l}" onclick="setReadingLevel(${jsArg(l)})">${LEVEL_NAME[l]}</button>`).join('')}
      </div>
      ${groups}
      ${notes.map(n => `<p class="lt-note">${n}</p>`).join('')}
    </div>`);
  prefetchReading();
}
function setReadingLevel(l) { if (LEVELS.includes(l)) { setReadingOpts({ level: l }); renderReadingHome(); } }

/* ── Olvasó ──────────────────────────────────────────────── */
let _cur = null; // { id, c, open: Set(bekezdés-kulcs: nyitott fordítás), panels: Set('w:c1/p1' | 'n:c1/p1': nyitott Szavak / Nyelvtan) }
let _scrollTimer = null;

// Egy bekezdés japán szövege: a kana nézet a tagolás szóközeivel (lásd text.js kanaText), a magyarázott szavak
// jelölve; írásjel után sortörési lehetőség. V13.177: a koppintható szavak egy-egy span-ban (data-i: a szóegység
// indexe); a kattintást a #reader-root kezeli (lásd lent), a billentyűzetes út a bekezdés Szavak listája.
// V13.178: a sortörés (LINE) <br>; utána nincs szóköz, és a „：” után sem (text.js NO_SPACE_AFTER, mint a kanaText).
// ruby: az állandó furiganát kapó részek (Set), vagy null. unknown: a jelölendő ismeretlen szavak szótári alakja (Set, lásd
// coverage.js unknownWords), vagy null; a jelölt szó a pontozott aláhúzás helyett folyamatosat kap.
function paraHtml(units, script, splitAt, gloss, ruby = null, unknown = null) {
  let out = '', plain = '';
  units.forEach((u, i) => {
    if (u === LINE) { out += '<br>'; plain += '\n'; return; }
    const s = surf(u), l = lemmaOf(u);
    const k = script === 'kana' ? kanaView(s) : kanjiView(s);
    if (script === 'kana') {
      const content = !PUNCT.test(kanaView(s)) && !FUNC.has(l);
      if ((content || splitAt.has(i)) && plain && !NO_SPACE_AFTER.test(plain)) { out += ' '; plain += ' '; }
    }
    const g = gloss && (gloss[kanjiView(s)] || gloss[l]);
    const html = fixedRuby(s, script, ruby);
    out += isTappable(u) ? `<span class="rd-w${unknown?.has(l) ? ' rd-unk' : g ? ' rd-gl' : ''}" data-i="${i}">${html}</span>` : html;
    plain += k;
    if (script === 'kana' && /[、。？！」』：]$/.test(k)) out += '<wbr>';
  });
  return out;
}

// A fejezet szómagyarázatai, az első előfordulás sorrendjében; a forma a nézethez igazodik
function chapterGloss(t, ch, script) {
  const seen = new Map();
  if (!t.gloss) return [];
  for (const p of ch.paras) for (const u of p.w) {
    const s = surf(u), l = lemmaOf(u);
    const key = t.gloss[kanjiView(s)] ? kanjiView(s) : t.gloss[l] ? l : null;
    if (!key || seen.has(key)) continue;
    const form = key === l ? l : script === 'kana' ? kanaView(s) : key;
    seen.set(key, { form, g: t.gloss[key] });
  }
  return [...seen.values()];
}

/* ── Nyelvtani megjegyzés (V13.177) ─────────────────────── */
// A magyarázat japán része furiganával (ja-html.js); a kana nézetben csak a kana.
const REF_ROLE = { szerkezet: 'A mondatban', kapcsolodo: 'Kapcsolódó', ellenpelda: 'Ellenpélda', szo: 'A szó' };
// A hivatkozás helye: a lecke, vagy az N3 nyelvtan témaköre (n3-<azonosító>, grammar_n3.js)
function refPlace(unit) {
  if (!String(unit).startsWith('n3-')) return courseLabel(unit);
  const topic = GRAMMAR_N3.find(g => `n3-${g.id}` === unit);
  return topic ? `N3 nyelvtan, ${topic.title}` : 'N3 nyelvtan';
}
const refText = r => (r.role === 'szo' ? `${r.word} (${refPlace(r.unit)} szólistája)` : `${r.title} (${refPlace(r.unit)})`);
function notesHtml(notes, script) {
  return notes.map(n => `
        <section class="rd-note">
          <h4 class="rd-note-title">${jaPart(n.title, script)}</h4>
          <p class="rd-note-text">${jaPart(n.text, script)}</p>
          ${n.ex?.length ? `<ul class="rd-note-ex" aria-label="Példák">${n.ex.map(e => `<li><span class="rd-ex-ja" lang="ja">${rubyText(e.ja, script)}</span><span class="rd-ex-hu">${escHtml(e.hu)}</span></li>`).join('')}</ul>` : ''}
          <ul class="rd-note-refs" aria-label="A leckékben">${n.refs.map(r => `<li><b>${REF_ROLE[r.role] || ''}:</b> ${jaPart(refText(r), script)}</li>`).join('')}</ul>
        </section>`).join('');
}

// V13.178: a párbeszéd beszélője: a japán név a nézet szerint, a magyar név a beszélők listájából (nagy kezdőbetűvel)
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);
function speaker(t, sp, script, ruby) {
  if (!sp) return null;
  const hu = t.cast?.find(c => c.name === sp)?.hu || kanjiView(sp);
  return { ja: fixedRuby(sp, script, ruby), hu: capital(hu) };
}
// V13.178: a fordítás sortörése (a forrásban „ / ”, a JSON-ban \n)
const huHtml = s => escHtml(s).replace(/\n/g, '<br>');

// Az ismert szavak aránya a fejlécben, lenyitható részletekkel; megtanult szó nélkül nincs (a könyvtár írja, miért)
function coverHtml(cov, o) {
  if (!cov) return '';
  return `
      <details class="inspect-suspended rd-cover"${_cur.cover ? ' open' : ''}>
        <summary><span><b>${cov.percent}%</b> ismert szó</span></summary>
        <p>Megtanult szavaid a szövegben: ${fmtNum(cov.total)} szóból ${fmtNum(cov.known)}, a különböző szavakat egyszer számolva ${fmtNum(cov.unique)} szóból ${fmtNum(cov.uniqueKnown)}. A nevek, a számok és a nyelvtani elemek nem számítanak bele, és a százalék a nyelvtan ismeretét nem méri.</p>
        <button type="button" class="pf-toggle rd-mark" role="switch" aria-checked="${o.mark}" onclick="toggleReadingMark()"><span>Ismeretlen szavak jelölése</span><span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span></button>
      </details>`;
}

function readerHtml(t, meta, st) {
  const o = readingOpts();
  const ch = t.chapters.find(c => c.id === st.c) || t.chapters[0];
  const ci = t.chapters.indexOf(ch);
  const last = ci === t.chapters.length - 1;
  const ks = meta.ks || {};
  const ruby = new Set(t.ruby || []);
  const cards = cardMap(), cov = hasLearned() ? textCoverage(t.id, cards) : null;
  const unknown = cov && o.mark ? unknownWords(t.id, cards) : null;
  const qp = quizParts(t, ch.id); // V13.178: a szövegbeli kérdések a bekezdésük után, a többi a fejezet végén
  const paras = ch.paras.map(p => {
    const key = `${ch.id}/${p.id}`, id = `${ch.id}-${p.id}`;
    const open = o.tr || _cur.open.has(key);
    const wOpen = _cur.panels.has(`w:${key}`), nOpen = _cur.panels.has(`n:${key}`);
    const notes = t.notes?.[key] || [];
    const sp = speaker(t, p.sp, o.script, ruby);
    return `
      <section class="rd-para" id="rd-${id}" data-c="${escHtml(ch.id)}" data-p="${escHtml(p.id)}">
        <p class="rd-ja${o.script === 'kana' ? ' is-kana' : ''}" lang="ja">${sp ? `<span class="rd-sp">${sp.ja}：</span>` : ''}${paraHtml(p.w, o.script, new Set(ks[key] || []), t.gloss, ruby, unknown)}</p>
        <p class="rd-tr" id="rd-tr-${id}"${open ? '' : ' hidden'}>${sp ? `<span class="rd-sp-hu">${escHtml(sp.hu)}:</span> ` : ''}${huHtml(p.hu)}</p>
        <div class="rd-para-tools">
          ${o.tr ? '' : `<button type="button" class="rd-tr-btn" aria-expanded="${open}" aria-controls="rd-tr-${id}" onclick="toggleReadingPara(${jsArg(key)})">${open ? 'Fordítás elrejtése' : 'Fordítás'}</button>`}
          <button type="button" class="rd-tool-btn rd-words-btn" aria-expanded="${wOpen}" aria-controls="rd-words-${id}" onclick="toggleReadingPanel('w', ${jsArg(key)})">${wOpen ? 'Szavak elrejtése' : 'Szavak'}</button>
          ${notes.length ? `<button type="button" class="rd-tool-btn rd-note-btn" aria-expanded="${nOpen}" aria-controls="rd-notes-${id}" onclick="toggleReadingPanel('n', ${jsArg(key)})">${nOpen ? 'Nyelvtan elrejtése' : 'Nyelvtan'}</button>` : ''}
        </div>
        <div class="rd-words" id="rd-words-${id}"${wOpen ? '' : ' hidden'}>${wOpen ? wordListHtml(t, key, p.w, o.script) : ''}</div>
        ${notes.length ? `<div class="rd-notes" id="rd-notes-${id}" role="region" aria-label="Nyelvtan"${nOpen ? '' : ' hidden'}>${notesHtml(notes, o.script)}</div>` : ''}
      </section>${qp.after[p.id] || ''}`;
  }).join('');
  const gl = chapterGloss(t, ch, o.script);
  const glossHtml = gl.length ? `
      <section class="rd-gloss" aria-label="Szómagyarázat">
        <h3 class="rd-gloss-title">Szómagyarázat</h3>
        <dl>${gl.map(x => `<div><dt lang="ja">${escHtml(x.form)}</dt><dd>${escHtml(x.g)}</dd></div>`).join('')}</dl>
      </section>` : '';
  const prevBtn = ci > 0 ? `<button type="button" class="btn-quiet rd-prev" onclick="readingChapter(-1)">Előző fejezet</button>` : '';
  const doneSt = textState(t.id);
  const nextBtn = last
    ? `<button class="cta-learn rd-done" onclick="finishReading()">
        <span class="cta-main">Elolvastam</span>
        <span class="cta-sub">${doneSt?.s === 'done' && doneSt.d ? `Először elolvasva: ${fmtDay(doneSt.d)}` : 'A könyvtárban Elolvasva jelölést kap'}</span>
        <span class="cta-arrow" aria-hidden="true">${CHECK}</span>
      </button>`
    : `<button class="cta-review rd-next" onclick="readingChapter(1)">
        <span class="cta-main">Következő fejezet</span>
        <span class="cta-sub">${ci + 2}. fejezet · ${escHtml(t.chapters[ci + 1].titleHu || '')}</span>
      </button>`;
  return `
    <header class="jl-screen-head rd-head">
      <button class="goal-back" onclick="readingBack()" aria-label="Vissza: Olvasmányok">${BACK}<span>Olvasmányok</span></button>
      <h1 class="rd-title" lang="ja">${jaTitle(t.title, o.script)}</h1>
      <p class="rd-title-hu">${escHtml(t.titleHu)} · <span>${escHtml(metaLine(meta))}</span>${isUnreviewed(meta) ? ` ${unreviewedTag(meta)}` : ''}</p>
      <p class="rd-lead">${escHtml(t.lead)}</p>${coverHtml(cov, o)}
    </header>
    <div class="rd-tools">
      <div class="segmented segmented-sm" role="group" aria-label="Írás">
        <button type="button" class="${o.script === 'kanji' ? 'active' : ''}" aria-pressed="${o.script === 'kanji'}" onclick="setReadingScript('kanji')"><span lang="ja">漢字</span> Kandzsi</button>
        <button type="button" class="${o.script === 'kana' ? 'active' : ''}" aria-pressed="${o.script === 'kana'}" onclick="setReadingScript('kana')"><span lang="ja">かな</span> Kana</button>
      </div>
      <button class="pf-toggle rd-tr-all" role="switch" aria-checked="${o.tr}" onclick="toggleReadingTr()"><span>Fordítás mindenhol</span><span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span></button>
    </div>
    ${t.chapters.length > 1 ? `
    <div class="rd-chapter">
      <span class="rd-kicker">${ci + 1}. fejezet / ${t.chapters.length}</span>
      <h2 lang="ja">${jaTitle(ch.title || '', o.script)}</h2>
      <p>${escHtml(ch.titleHu || '')}</p>
    </div>` : ''}
    ${o.tip ? '' : `<div class="rd-tip" role="note"><p>Koppints egy szóra: jelentés, olvasat, lecke.</p><button type="button" class="inspector-close rd-tip-close" onclick="dismissReadingTip()" aria-label="Tipp bezárása">×</button></div>`}
    <div class="rd-body${ruby.size && o.script === 'kanji' ? ' has-ruby' : ''}">${paras}</div>
    ${glossHtml}
    ${qp.end}
    <div class="rd-nav">${prevBtn}${nextBtn}</div>`;
}

function renderReader() {
  const root = document.getElementById('reader-root');
  if (!root || !_cur) return;
  const t = _loaded.get(_cur.id), meta = textMeta(_cur.id);
  if (!t || !meta) return;
  const st = { ...(textState(_cur.id) || validPos(meta, null, null)), c: _cur.c };
  _cur.cover = !!root.querySelector('.rd-cover')?.open; // újrarajzoláskor a lenyitott sor nyitva marad
  root.innerHTML = readerHtml(t, meta, st);
}

function readerError() {
  setHtml('reader-root', `
    <header class="jl-screen-head rd-head">
      <button class="goal-back" onclick="readingBack()" aria-label="Vissza: Olvasmányok">${BACK}<span>Olvasmányok</span></button>
    </header>
    <div class="rd-error" role="alert">
      <p class="lt-note">Ez a szöveg még nincs letöltve erre az eszközre. Csatlakozz az internethez, és nyisd meg újra.</p>
      <button type="button" class="btn-quiet" onclick="readingBack()">Vissza a könyvtárhoz</button>
    </div>`);
}

function scrollToPara(c, p) {
  const el = document.getElementById(`rd-${c}-${p}`);
  if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start' });
  else if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
}

async function openReading(id) {
  const meta = textMeta(id);
  if (!meta) return;
  const st = textState(id) || validPos(meta, null, null);
  _cur = { id, c: st.c, open: new Set(), panels: new Set() };
  showScreen('reader');
  setHtml('reader-root', '<p class="lt-note rd-loading">Betöltés…</p>');
  try { await loadReadingText(id); } catch (e) { if (_cur?.id === id) readerError(); return; }
  if (_cur?.id !== id) return;
  // a befejezett szöveg újranyitva az elejéről indul; a félbehagyott ott, ahol abbamaradt
  const start = st.s === 'done' ? validPos(meta, null, null) : { c: st.c, p: st.p };
  _cur.c = start.c;
  savePosition(id, start.c, start.p);
  renderReader();
  if (start.p !== meta.ch.find(x => x.id === start.c).paras[0]) scrollToPara(start.c, start.p);
}

// Az éppen olvasott bekezdés: az utolsó, amelyiknek a teteje a képernyő felső harmadánál feljebb van
function currentPara() {
  const paras = [...document.querySelectorAll('#reader-root .rd-para')];
  if (!paras.length) return null;
  const limit = (window.innerHeight || 800) / 3;
  let cur = paras[0];
  for (const el of paras) { if (el.getBoundingClientRect().top <= limit) cur = el; else break; }
  return { c: cur.dataset.c, p: cur.dataset.p };
}
function saveReaderPos() {
  if (!_cur || document.body.dataset.screen !== 'reader' || !_loaded.has(_cur.id)) return;
  const pos = currentPara();
  if (pos) savePosition(_cur.id, pos.c, pos.p);
}
function onReaderScroll() {
  if (document.body.dataset.screen !== 'reader') return;
  clearTimeout(_scrollTimer);
  _scrollTimer = setTimeout(saveReaderPos, 1000);
}

function readingChapter(delta) {
  const t = _cur && _loaded.get(_cur.id);
  if (!t) return;
  const i = t.chapters.findIndex(c => c.id === _cur.c) + delta;
  if (i < 0 || i >= t.chapters.length) return;
  _cur.c = t.chapters[i].id;
  savePosition(_cur.id, _cur.c, t.chapters[i].paras[0].id);
  renderReader();
  if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
}

function finishReading() {
  const t = _cur && _loaded.get(_cur.id);
  if (!t) return;
  clearTimeout(_scrollTimer);
  closeWordSheet(); resetQuiz();
  markDone(_cur.id);
  showToast(`Elolvasva: ${t.titleHu}`);
  _cur = null;
  showScreen('home');
}

function readingBack() {
  clearTimeout(_scrollTimer);
  closeWordSheet(); resetQuiz();
  saveReaderPos();
  _cur = null;
  showScreen('home');
}

function setReadingScript(s) {
  if (s !== 'kanji' && s !== 'kana') return;
  const pos = currentPara();
  setReadingOpts({ script: s });
  if (_cur) { renderReader(); if (pos && pos.c === _cur.c) scrollToPara(pos.c, pos.p); }
}
function toggleReadingTr() {
  setReadingOpts({ tr: !readingOpts().tr });
  if (_cur) renderReader();
}
// Olvasmányok 2.0: az ismeretlen szavak jelölése; a kapcsoló a helyén marad, és rajta a fókusz
function toggleReadingMark() {
  setReadingOpts({ mark: !readingOpts().mark });
  if (!_cur) return;
  renderReader();
  document.querySelector('#reader-root .rd-mark')?.focus({ preventScroll: true });
}
function toggleReadingPara(key) {
  if (!_cur) return;
  if (_cur.open.has(key)) _cur.open.delete(key); else _cur.open.add(key);
  const [c, p] = String(key).split('/');
  const tr = document.getElementById(`rd-tr-${c}-${p}`);
  const btn = tr?.parentElement?.querySelector('.rd-tr-btn');
  const open = _cur.open.has(key);
  if (tr) tr.hidden = !open;
  if (btn) { btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Fordítás elrejtése' : 'Fordítás'; }
}

/* ── V13.177: Szavak, Nyelvtan, szólap, tipp, kérdések ──── */
const PANEL = { w: { box: 'rd-words', btn: '.rd-words-btn', on: 'Szavak elrejtése', off: 'Szavak' }, n: { box: 'rd-notes', btn: '.rd-note-btn', on: 'Nyelvtan elrejtése', off: 'Nyelvtan' } };
// A bekezdés aktuális fejezetbeli adatai (csak az éppen olvasott fejezet bekezdései)
function curPara(key) {
  const t = _cur && _loaded.get(_cur.id);
  const [c, p] = String(key).split('/');
  if (!t || c !== _cur.c) return null;
  const para = t.chapters.find(x => x.id === c)?.paras.find(x => x.id === p);
  return para ? { t, c, p, para } : null;
}
function toggleReadingPanel(kind, key) {
  const cfg = PANEL[kind], cp = curPara(key);
  if (!cfg || !cp || (kind === 'n' && !cp.t.notes?.[key]?.length)) return;
  const k = `${kind}:${key}`;
  const open = !_cur.panels.has(k);
  if (open) _cur.panels.add(k); else _cur.panels.delete(k);
  const box = document.getElementById(`${cfg.box}-${cp.c}-${cp.p}`);
  if (!box) return;
  if (kind === 'w' && open) box.innerHTML = wordListHtml(cp.t, key, cp.para.w, readingOpts().script);
  box.hidden = !open;
  const btn = box.parentElement?.querySelector(cfg.btn);
  if (btn) { btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? cfg.on : cfg.off; }
}

// A szó lapja (a szövegből koppintva vagy a Szavak listából); az első megnyitás a tippet is lezárja
function openReadingWord(where, i) {
  const cp = curPara(where);
  if (!cp || !openWordSheet(cp.t, `${cp.c}/${cp.p}`, Number(i))) return;
  if (!readingOpts().tip) dismissReadingTip();
}
function dismissReadingTip() {
  if (!readingOpts().tip) setReadingOpts({ tip: true });
  document.querySelector('#reader-root .rd-tip')?.remove();
}

function answerReadingQuiz(qi, oi) { const t = _cur && _loaded.get(_cur.id); if (t) answerQuiz(t, Number(qi), Number(oi)); }
function restartReadingQuiz() { const t = _cur && _loaded.get(_cur.id); if (t) restartQuiz(t); }
// V13.178: a szövegbeli kérdés sora (kinyitás, összecsukás), Ugrás a kérdéshez, és a Kérdések olvasás közben kapcsoló
function toggleReadingInline(qi) { if (_cur) toggleInline(Number(qi)); }
function readingInlineJump() { const t = _cur && _loaded.get(_cur.id); if (t) jumpInline(t); }
function toggleReadingInlineMode() {
  setReadingOpts({ iq: !readingOpts().iq });
  if (!_cur) return;
  renderReader();
  // a kapcsoló a helyén marad a képernyőn, és rajta a fókusz
  const sw = document.querySelector('#reader-root .rd-iq-switch');
  if (!sw) return;
  if (typeof sw.scrollIntoView === 'function') sw.scrollIntoView({ block: 'center' });
  sw.focus({ preventScroll: true });
}

// Megnézem a szövegben: a válasz bekezdéséhez görget, és a bekezdés(eke)t rövid ideig kiemeli
let _flashTimer = null;
function readingJump(c, p, to) {
  const cp = curPara(`${c}/${p}`);
  if (!cp) return;
  const ids = cp.t.chapters.find(x => x.id === cp.c).paras.map(x => x.id);
  const a = ids.indexOf(cp.p), b = Math.max(a, ids.indexOf(to || cp.p));
  document.querySelectorAll('#reader-root .rd-para.is-flash').forEach(el => el.classList.remove('is-flash'));
  ids.slice(a, b + 1).forEach(id => document.getElementById(`rd-${cp.c}-${id}`)?.classList.add('is-flash'));
  clearTimeout(_flashTimer);
  _flashTimer = setTimeout(() => document.querySelectorAll('#reader-root .rd-para.is-flash').forEach(el => el.classList.remove('is-flash')), 2600);
  scrollToPara(cp.c, cp.p);
  const first = document.getElementById(`rd-${cp.c}-${cp.p}`);
  if (first) { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
}

/* ── Statisztika ─────────────────────────────────────────── */
function renderReadingStats() {
  const s = readingSummary();
  const kpi = (label, value, sub, unit = '') => `
    <div class="kpi"><dt class="kpi-label">${label}</dt><dd class="kpi-value">${value}${unit ? `<span class="kpi-unit">${unit}</span>` : ''}</dd>${sub ? `<dd class="kpi-sub">${sub}</dd>` : ''}</div>`;
  const kpis = `
    <dl class="kpi-strip rd-kpis">
      ${kpi('Elolvasva', s.done, s.done ? 'végigolvasott szöveg' : 'még egy sem', `/ ${s.total}`)}
      ${kpi('Folyamatban', s.progress, s.progress ? 'megkezdett szöveg' : '')}
      ${kpi('Elolvasott szavak', fmtNum(s.words), s.done ? 'a végigolvasott szövegekben' : '')}
    </dl>`;
  if (!s.recent.length) {
    setHtml('reading-stats', `
      <div class="stats rd-stats">
        <header class="stats-head"><h1 class="page-title">Statisztika</h1><p class="stats-scope">Olvasmányok</p></header>
        ${kpis}
        <p class="lt-note">Még nem nyitottál meg olvasmányt. Az első szöveg után itt látszik, mit olvastál és mit hagytál félbe.</p>
      </div>`);
    return;
  }
  const levelRows = Object.entries(s.levels).filter(([, v]) => v.total).map(([lv, v]) => `
      <div class="perf-row">
        <span class="perf-name">${lv}<small>${v.done} / ${v.total} szöveg elolvasva</small></span>
        <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${v.done / v.total})"></span></span>
        <span class="perf-pct">${Math.round((v.done / v.total) * 100)}%</span>
      </div>`).join('');
  const recent = s.recent.slice(0, 8).map(({ id, st }) => {
    const m = textMeta(id);
    const what = st.s === 'done' ? `Elolvasva${st.n > 1 ? `, ${st.n}×` : ''}` : m.ch.length > 1 ? `${chapterLabel(m, st.c)} / ${m.ch.length}` : 'Folyamatban';
    return `<li><button type="button" class="rd-row is-compact" onclick="openReading(${jsArg(id)})">
        <span class="rd-main"><b>${escHtml(m.titleHu)}</b><small>${m.jlpt} · ${escHtml(what)}</small></span>
        <span class="rd-when">${st.t ? escHtml(fmtDay(st.t)) : ''}</span>
        ${CHEVRON}
      </button></li>`;
  }).join('');
  setHtml('reading-stats', `
    <div class="stats rd-stats">
      <header class="stats-head"><h1 class="page-title">Statisztika</h1><p class="stats-scope">Olvasmányok</p></header>
      ${kpis}
      <section class="rd-stat-block" aria-label="Szintenként">
        <h2 class="detail-title">Szintenként</h2>
        ${levelRows}
      </section>
      ${s.quiz.n ? `
      <section class="rd-stat-block rd-quiz-stat" aria-label="Szövegértés">
        <h2 class="detail-title">Szövegértés</h2>
        <div class="perf-row">
          <span class="perf-name">Helyes válasz<small>${fmtNum(s.quiz.k)} / ${fmtNum(s.quiz.n)} kérdés</small></span>
          <span class="perf-track"><span class="perf-fill" style="transform: scaleX(${s.quiz.k / s.quiz.n})"></span></span>
          <span class="perf-pct">${Math.round((s.quiz.k / s.quiz.n) * 100)}%</span>
        </div>
        <p class="lt-note">Minden befejezett próbálkozás beleszámít, az újrapróbált fejezeteké is.</p>
      </section>` : ''}
      <section class="rd-stat-block" aria-label="Legutóbb olvasott">
        <h2 class="detail-title">Legutóbb olvasott</h2>
        <ul class="lt-list rd-list">${recent}</ul>
      </section>
    </div>`);
}

// A lap elhagyásakor (háttérbe kerülés, bezárás) a pozíció mentődik
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', onReaderScroll, { passive: true });
  window.addEventListener('pagehide', saveReaderPos);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveReaderPos(); });
  // V13.177: koppintás a szöveg egy szavára (a szavak nem fókuszálhatók; a billentyűzetes út a Szavak lista)
  document.addEventListener('click', e => {
    const w = e.target?.closest?.('#reader-root .rd-w');
    const sec = w?.closest('.rd-para');
    if (sec) openReadingWord(`${sec.dataset.c}/${sec.dataset.p}`, Number(w.dataset.i));
  });
}

// A showScreen hívja minden képernyőváltáskor (még a váltás előtt): az olvasóból elmenve a pozíció mentődik, a szólap
// bezárul, a futó kérdés-próbálkozás a memóriából törlődik (V13.178: a félbehagyott állása az eszközön marad, attempts.js)
const readingOnScreen = key => {
  if (key === 'reader') return;
  closeWordSheet();
  resetQuiz();
  if (_cur) { clearTimeout(_scrollTimer); saveReaderPos(); _cur = null; }
};

export {
  answerReadingQuiz, dismissReadingTip, finishReading, isReading, kanaParaText, loadReadingText, openReading, openReadingWord, paraHtml, readingBack,
  readingChapter, readingInlineJump, readingJump, readingOnScreen, renderReader, renderReadingHome, renderReadingStats, restartReadingQuiz, setReadingLevel,
  setReadingScript, toggleReadingInline, toggleReadingInlineMode, toggleReadingMark, toggleReadingPanel, toggleReadingPara, toggleReadingTr
};
export { closeWordSheet as closeReadingWord, speakSheetWord as speakReadingWord, toggleSheetFocus as toggleReadingWordFocus };
// A tesztekhez: egy bekezdés megjelenített kana szövege (a jelölés nélkül; V13.178: a sortörés \n, mint a kanaText-ben)
function kanaParaText(units, splitAt) { return paraHtml(units, 'kana', splitAt, null).replace(/<br>/g, '\n').replace(/<[^>]+>/g, ''); }
