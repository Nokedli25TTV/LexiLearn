// LexiLearn – exam/engine.js (V13.164, próbavizsgák: V13.165)
// A dolgozatok motorja, a NihonCore dolgozat-oldalának logikája 1:1-ben (tiszta: nincs DOM, nincs mentés; a nevek
// exam… előtaggal, mert a tesztkörnyezet minden modul exportját egy helyre gyűjti).
// Az N3 próbavizsga kérdései nem itt készülnek, hanem kérdésbankból (exam/bank.js); a részek, az idő és az összesítés közös.
//   · Kis teszt 4 leckénként (30 perc, 30 kérdés), nagy dolgozat 12 leckénként (60 perc, 60 kérdés); a próbavizsga
//     (kind: 'mock', N5 és N4) saját tervet (plan) és külön mért részeket (parts) hoz: a kérdések a részük szerint
//     (it.part), a részek ideje külön fut; hang nélkül a csak hallásból álló rész kimarad, és nem kerül a helyére más.
//   · A kérdések kitöltésenként a leckék anyagából állnak össze, azonos arányokkal: kb. 80% a dolgozat saját
//     leckéiből, 20% a korábbiakból (a tanulási út sorrendjében a dolgozat első leckéje előttiek, az előkészítő nélkül).
//   · Részek: gram (nyelvtan és mondatértés), part (partikulák és mondatépítés), write (ragozás és beírás), read
//     (olvasásértés: a leckék olvasmányai, szövegenként a kérdéseik egymás után), listen (hallás).
//   · Típusok: quiz (a lecke saját kérdései), read (a példamondat: mit jelent?), listen (hallás után), pattern (mit
//     fejez ki a kiemelt rész?), cloze (a hiányzó rész beírva), particle (melyik partikula hiányzik?), puzzle (a mondat
//     összerakása), conj (az addig tanult ige- és melléknév-alakok beírva), passage (az olvasmányok kérdései).
//   · A lecke mondatai: a saját készlete és a fejezet Mondat-Mester lépéseinek régi mondatai; a tanult ragozási alakok
//     a fejezetek Ragozás-lépéseiből jönnek.
// Az adat (ctx) kívülről jön: lesson(id) → a teljes lecke (course/<id>.json), sentences (mondat/sentences.json),
// patterns (mondat/patterns.json). A kérdés-elemek egyszerű adatok (mentés és folytatás után is használhatók).
import { ADJ_FORMS, VERB_FORMS, accepted, allowedForms, conjugate, explain, withKanji } from '../conj/engine.js';
import { CORE_ADJECTIVES } from '../conj/adjectives.js';
import { CORE_VERBS } from '../conj/verbs.js';
import { COURSE_INDEX } from '../core/data.js';
import { MAX_EXAM_ATTEMPTS } from '../core/merge.js';
import { isShownPart } from '../core/preview.js';
import { romajiToHiragana } from '../core/romaji.js';
import { courseLabel } from '../features/course.js';
import { say } from '../features/course-text.js';
import { kanaOf, primary } from '../kana/data.js';
import { repairSpoken } from '../listening/engine.js';
import { PATH_STEPS, PATH_UNITS } from '../path/data.js';
import { PARTICLES } from '../sentence/data.js';
import { validatePuzzle } from '../sentence/engine.js';
import { bankPlanSummary } from './bank.js';
import { EXAMS } from './data.js';
import { EXAM_N3 } from './n3.js';

export const EXAM_PASS = 0.6;
export const EXAM_MAX_ATTEMPTS = MAX_EXAM_ATTEMPTS; // az összefésülés is eddig vág
export const EXAM_SECTIONS = { vocab: 'Szókincs', gram: 'Nyelvtan és mondatértés', part: 'Partikulák és mondatépítés', write: 'Ragozás és beírás', read: 'Olvasásértés', listen: 'Hallás' };
export const EXAM_SEC_SHORT = { vocab: 'Szókincs', gram: 'Nyelvtan', part: 'Partikulák', write: 'Beírás', read: 'Olvasás', listen: 'Hallás' };
export const EXAM_SEC_ORDER = ['vocab', 'gram', 'part', 'write', 'read', 'listen'];
// kérdésszám típusonként: kis teszt / nagy dolgozat (passage: az olvasott szövegek kérdései, egy szöveg négy kérdés)
export const EXAM_PLAN = {
  quick: { quiz: 6, pattern: 4, read: 1, particle: 4, puzzle: 3, conj: 3, cloze: 2, passage: 4, listen: 3 },
  big: { quiz: 12, pattern: 8, read: 2, particle: 8, puzzle: 6, conj: 6, cloze: 4, passage: 8, listen: 6 }
};
const REVIEW_SHARE = 0.2;
export const EXAM_KIND_NAME = { quick: 'Kis teszt', big: 'Nagy dolgozat', mock: 'Próbavizsga' };
// V13.164-ben a próbavizsgák rejtve voltak; V13.165 óta minden dolgozat látszik (a halmaz a rejtéshez megmarad)
export const EXAM_HIDDEN = new Set();

// LL-036: az N3 próbavizsga (exam/n3.js) a lista végén, kérdésbankból; amíg fejlesztés alatt áll (hidden), csak bekapcsolva látszik
const ALL = [...EXAMS, EXAM_N3];
const BY_ID = new Map(ALL.map(e => [e.id, e]));
export const examById = id => BY_ID.get(id) || null;
export const examIds = () => [...BY_ID.keys()];
export const examIsShown = ex => !EXAM_HIDDEN.has(ex.id) && (!ex.hidden || isShownPart(ex.id));
export const examsShown = () => ALL.filter(examIsShown);
export const examIsBank = ex => !!ex?.bank;
export const examSecName = (ex, sec) => ex?.secNames?.[sec] || EXAM_SECTIONS[sec];
export const examPlanOf = ex => ex.plan || EXAM_PLAN[ex.kind === 'big' ? 'big' : 'quick'];
export const examIsMock = ex => !!ex && ex.kind === 'mock';
export const examKindName = ex => EXAM_KIND_NAME[ex.kind] || 'Dolgozat';
export const examPct = (c, t) => (t ? Math.round((c / t) * 100) : 0);

const rand = rnd => (typeof rnd === 'function' ? rnd : Math.random);
function shuffle(arr, rnd) {
  const r = rand(rnd);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const plain = s => String(s ?? '').replace(/([㐀-鿿々〆ヶ]+)\[([ぁ-ゖー]+)\]/g, '$1');

/* ── Leckék, fejezetek ─────────────────────────────────────── */

const LESSON_META = new Map(COURSE_INDEX.map(l => [l.id, l]));
// a leckék sorrendje a tanulási úton (a lecke magyarázat-lépése szerint)
export const EXAM_LESSON_ORDER = [];
PATH_STEPS.forEach(s => { if (s.module === 'lesson' && s.round === 'check' && !EXAM_LESSON_ORDER.includes(s.lesson)) EXAM_LESSON_ORDER.push(s.lesson); });
export const examLessonName = id => courseLabel(id) || id;
// a lecke rövid neve a lobbiban: „1. Bemutatkozás”, a különleges leckénél a címe
export function examLessonChip(id) {
  const l = LESSON_META.get(id);
  if (!l) return id;
  return l.label ? plain(l.title) : `${l.no}. ${plain(l.title)}`;
}
// az ismétlés leckéi: a tanulási úton a dolgozat első leckéje előttiek (az előkészítő és a saját leckék nélkül)
export function examReviewLessons(ex) {
  const first = EXAM_LESSON_ORDER.indexOf(ex.lessons[0]);
  return first <= 0 ? [] : EXAM_LESSON_ORDER.slice(0, first).filter(id => id !== 'l0' && !ex.lessons.includes(id));
}
const STEP_BY_ID = new Map(PATH_STEPS.map(s => [s.id, s]));
const unitOf = id => PATH_UNITS.find(u => u.steps.includes(`${id}-lesson`)) || null;
const stepsOf = id => { const u = unitOf(id); return u ? u.steps.map(sid => STEP_BY_ID.get(sid)).filter(Boolean) : []; };
export function examLessonRange(ex) {
  const first = LESSON_META.get(ex.lessons[0]);
  const last = LESSON_META.get(ex.lessons[ex.lessons.length - 1]);
  return first && last ? `${first.no}–${last.no}. lecke` : '';
}

/* ── Kérdés-készletek leckénként ───────────────────────────── */

const TRAY_JP = PARTICLES.map(p => p.jp);
// mely partikulák nem lehetnek rossz válaszok (mert azon a helyen is elfogadhatók lennének)
const NEAR = {
  'は': ['が', 'も'], 'が': ['は', 'も'], 'を': ['は', 'も'], 'に': ['へ', 'は', 'も', 'で'], 'へ': ['に', 'は', 'も'], 'で': ['は', 'も', 'に'],
  'も': ['は', 'が', 'を'], 'と': ['も', 'は', 'や'], 'の': [], 'から': ['は', 'も'], 'まで': ['は', 'も', 'に'], 'か': ['ね', 'よ'], 'ね': ['よ', 'か'], 'よ': ['ね', 'か'],
  'なら': ['は', 'も'], 'でも': ['は', 'も']
};
const COMMON = ['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の', 'から', 'まで'];
const tokensOf = s => s.tokens.map(t => ({ type: t.type, jp: t.jp, romaji: t.romaji }));

// A dolgozat egy összeállításának készletei (a ctx adatából, leckénként tárolva)
function makeSource(ctx) {
  const cache = new Map();
  const memo = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
  const lesson = id => (ctx.lesson && ctx.lesson(id)) || null;
  const sentences = ctx.sentences || [];
  const patterns = ctx.patterns || [];

  // a lecke mondatai: a saját készlete + a fejezet Mondat-Mester lépéseinek régi mondatai
  const sentencesFor = id => memo(`sent:${id}`, () => {
    const out = sentences.filter(s => s.lesson === id);
    const seen = new Set(out.map(s => s.id));
    stepsOf(id).filter(st => st.module === 'sentence' && st.preset).forEach(st => {
      const p = st.preset;
      if (!p.ids && !p.idRanges && !p.particlesOnly && !p.particlesAny) return;
      sentences.forEach(s => {
        if (seen.has(s.id) || s.lesson) return;
        let ok = false;
        if (p.ids) ok = p.ids.includes(s.id);
        else if (p.idRanges) { const m = /^s_n5_(\d+)$/.exec(s.id); ok = !!m && p.idRanges.some(r => +m[1] >= r[0] && +m[1] <= r[1]); } else {
          if (s.level !== (p.level || 'N5')) return;
          const ps = s.tokens.filter(t => t.type === 'particle').map(t => t.jp);
          ok = ps.length > 0 && (!p.particlesOnly || ps.every(x => p.particlesOnly.includes(x))) && (!p.particlesAny || ps.some(x => p.particlesAny.includes(x)));
        }
        if (ok) { seen.add(s.id); out.push(s); }
      });
    });
    return out;
  });
  const examplesFor = id => memo(`ex:${id}`, () => {
    const l = lesson(id);
    const out = [];
    if (l) l.points.forEach((p, pi) => (p.examples || []).forEach((e, ei) => { if (e.jp && e.hu) out.push({ lesson: id, id: `${id}:${pi}:${ei}`, jp: e.jp, romaji: e.romaji || '', hu: e.hu }); }));
    return out;
  });
  const patternsFor = id => memo(`pat:${id}`, () => patterns.filter(p => p.lesson === id && p.examples?.length));
  // a lecke olvasmánya: szöveg + kérdések a tartalmáról
  const passageOf = id => { const r = lesson(id)?.reading; return r && Array.isArray(r.text) && r.text.length && Array.isArray(r.questions) && r.questions.length ? r : null; };
  // az addig tanult ragozási alakok: a fejezetek Ragozás-lépéseiből (az ige alakjai és témái, a melléknévé a típussal)
  function conjSetup(ids) {
    const forms = new Set();
    const themes = new Set();
    const adj = new Set();
    ids.forEach(id => stepsOf(id).forEach(st => {
      if (st.module !== 'conj' || !st.preset) return;
      (st.preset.forms || []).forEach(f => { if (f.includes(':')) adj.add(f); else forms.add(f); });
      if ((st.preset.forms || []).some(f => !f.includes(':'))) (st.preset.themes || []).forEach(t => themes.add(t));
    }));
    return { forms: [...forms], themes: [...themes], adjForms: [...adj] };
  }

  // egy lecke jelöltjei egy kérdéstípushoz (a válaszlehetőségek később készülnek)
  function candidates(type, id) {
    return memo(`${type}:${id}`, () => {
      const out = [];
      if (type === 'quiz' || type === 'quizjp') {
        (lesson(id)?.quiz || []).forEach((q, i) => {
          if (!q || !q.a || !q.wrong || q.wrong.length < 2) return;
          if (type === 'quizjp' && !(q.jp && /＿/.test(q.jp))) return; // csak a hiányos japán mondatos kérdések
          out.push({ type: 'choice', sec: 'gram', kind: 'quiz', lesson: id, key: `lesson:${id}:${i}`, prompt: q.q, jp: q.jp || '', answer: q.a, options: [q.a, ...q.wrong.slice(0, 3)], why: q.why || '' });
        });
      } else if (type === 'read' || type === 'listen') {
        examplesFor(id).forEach(e => out.push(type === 'read'
          ? { type: 'choice', sec: 'gram', kind: 'read', lesson: id, key: `read:${e.id}`, ex: e, prompt: 'Mit jelent ez a mondat?', jp: e.jp, romaji: e.romaji, answer: e.hu }
          : { type: 'choice', sec: 'listen', kind: 'listen', lesson: id, key: `listen:${e.id}`, ex: e, prompt: 'Hallgasd meg: mit jelent?', say: say(e.jp), answer: e.hu }));
      } else if (type === 'pattern' || type === 'cloze') {
        patternsFor(id).forEach(p => p.examples.forEach((ex, i) => {
          if (!Array.isArray(ex.cloze) || !ex.answer) return;
          const base = { lesson: id, group: `pe:${p.id}:${i}`, patternId: p.id, cloze: ex.cloze.slice(0, 2), fill: ex.answer, hu: ex.hu, why: `${p.label}: ${p.summary}` };
          out.push(type === 'pattern'
            ? { type: 'choice', sec: 'gram', kind: 'pattern', key: `pat:${p.id}:${i}`, prompt: 'Mit fejez ki a kiemelt rész?', answer: p.summary, ...base }
            : { type: 'typed', sec: 'write', kind: 'cloze', key: `cloze:${p.id}:${i}`, prompt: 'Írd be a hiányzó részt.', answerKana: ex.answer, answerShow: ex.answer, ...base });
        }));
      } else if (type === 'particle') {
        sentencesFor(id).forEach(s => s.tokens.forEach((t, ti) => {
          if (t.type !== 'particle' || !TRAY_JP.includes(t.jp) || !NEAR[t.jp]) return;
          out.push({ type: 'choice', sec: 'part', kind: 'particle', lesson: id, key: `par:${s.id}:${ti}`, group: s.id, tokens: tokensOf(s), blank: ti, prompt: 'Melyik partikula hiányzik?', hu: s.translation, answer: t.jp });
        }));
      } else if (type === 'puzzle') {
        sentencesFor(id).forEach(s => {
          if (s.tokens.length < 4 || s.tokens.length > 9) return;
          out.push({ type: 'tokens', sec: 'part', kind: 'puzzle', lesson: id, key: `puz:${s.id}`, group: s.id, tokens: tokensOf(s), prompt: 'Rakd össze a mondatot.', hu: s.translation });
        });
      }
      return out;
    });
  }
  return { lesson, patterns, sentencesFor, examplesFor, patternsFor, passageOf, conjSetup, candidates };
}

/* ── A dolgozat összeállítása ─────────────────────────────── */

// n elem, a leckék között egyenletesen elosztva (egy mondat, egy minta-példa csak egyszer)
function pickSpread(byLesson, n, used, rnd) {
  const lessons = shuffle(Object.keys(byLesson), rnd);
  const picked = [];
  const bags = {};
  lessons.forEach(l => { bags[l] = shuffle(byLesson[l], rnd); });
  let moved = true;
  while (picked.length < n && moved) {
    moved = false;
    for (let i = 0; i < lessons.length && picked.length < n; i++) {
      const bag = bags[lessons[i]];
      while (bag.length) {
        const it = bag.pop();
        const g = it.group || it.key;
        if (used[it.key] || used[`g:${g}`] || (it.ex && used[`ex:${it.ex.id}`])) continue;
        used[it.key] = true;
        used[`g:${g}`] = true;
        if (it.ex) used[`ex:${it.ex.id}`] = true;
        picked.push({ ...it });
        moved = true;
        break;
      }
    }
  }
  return picked;
}
function draw(src, type, n, mainIds, revIds, used, rnd) {
  if (n <= 0) return [];
  const pool = ids => { const m = {}; ids.forEach(id => { const c = src.candidates(type, id); if (c.length) m[id] = c; }); return m; };
  const mainPool = pool(mainIds);
  const revPool = pool(revIds);
  const wantRev = Object.keys(revPool).length ? Math.round(n * REVIEW_SHARE) : 0;
  let out = pickSpread(revPool, wantRev, used, rnd);
  out = out.concat(pickSpread(mainPool, n - out.length, used, rnd));
  if (out.length < n) out = out.concat(pickSpread(revPool, n - out.length, used, rnd)); // ha a saját leckékből nem telik ki
  return out;
}

// kana → romaji a kijelzéshez (a kana-tábla olvasatával; っ: kettőzött mássalhangzó, ー: az előző magánhangzó; a
// magában álló は, へ, を partikulaként)
const SMALL = { 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o' };
const PARTICLE_READ = { 'は': 'wa', 'へ': 'e', 'を': 'o' };
export function examRomaji(kana, { particle = false } = {}) {
  const s = String(kana || '').replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  if (particle && PARTICLE_READ[s]) return PARTICLE_READ[s];
  let out = '';
  let gem = false;
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    let r = null;
    if (two.length === 2 && kanaOf(two)) { r = primary(kanaOf(two).romaji); i++; } else if (s[i] === 'っ') { gem = true; continue; } else if (s[i] === 'ー') {
      r = (out.match(/[aiueo]$/) || [''])[0];
    } else if (SMALL[s[i]]) r = SMALL[s[i]];
    else if (kanaOf(s[i])) r = primary(kanaOf(s[i]).romaji);
    else r = s[i];
    if (gem && r) { out += r.startsWith('ch') ? 't' : r[0]; gem = false; }
    out += r;
  }
  return out;
}
const PURE_KANA = /^[ぁ-ゖァ-ヺー]+$/;

const ADJ_TYPE = { iadj: 'i-melléknév', naadj: 'na-melléknév' };
const pick = (list, rnd) => list[Math.floor(rand(rnd)() * list.length)];
// a beírható válaszok: a fő alak, a változatai (ではありません / じゃありません …) és a kanjis írásuk
function conjAnswers(w, form) {
  const kana = accepted(w.kana, w.cls, form);
  const kanji = kana.map(k => withKanji(w.kanji, w.kana, k)).filter(Boolean);
  return [...new Set([...kana, ...kanji])];
}
const wordOf = w => ({ id: w.id, kanji: w.kanji, kana: w.kana, romaji: examRomaji(w.kana), hu: w.hu });

// melléknév-ragozás: az addig tanult melléknév-alakok (a fejezetek melléknév-lépéseiből)
function adjItems(src, n, mainIds, revIds, used, rnd) {
  if (n <= 0 || !CORE_ADJECTIVES.length) return [];
  const setup = src.conjSetup(mainIds);
  const all = src.conjSetup(revIds.concat(mainIds));
  const ok = f => { const [cls, form] = f.split(':'); return !!ADJ_TYPE[cls] && !!ADJ_FORMS[form] && form !== 'type'; };
  const forms = (setup.adjForms.length ? setup.adjForms : all.adjForms).filter(ok);
  if (!forms.length) return [];
  const older = all.adjForms.filter(f => !forms.includes(f) && ok(f));
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 300) {
    const useOld = older.length && rand(rnd)() < REVIEW_SHARE;
    const f = pick(useOld ? older : forms, rnd);
    const [cls, form] = f.split(':');
    const a = pick(CORE_ADJECTIVES.filter(x => x.cls === cls), rnd);
    const key = `adj:${a?.id}:${f}`;
    if (!a || used[key] || used[`adj:${a.id}`]) continue;
    const res = conjugate(a.kana, a.cls, form);
    if (!res) continue;
    used[key] = true;
    used[`adj:${a.id}`] = true;
    out.push({
      type: 'typed', sec: 'write', kind: 'conj', lesson: '', key, word: wordOf(a), form: f, formName: `${ADJ_TYPE[cls]}, ${ADJ_FORMS[form].label}`,
      prompt: 'Ragozd a melléknevet.', answerKana: res, answerRomaji: examRomaji(res), answerAlts: conjAnswers(a, form), answerShow: res, why: explain(a.kana, a.cls, form)
    });
  }
  return out;
}
function conjItems(src, n, mainIds, revIds, used, rnd) {
  if (n <= 0) return [];
  const setup = src.conjSetup(mainIds);
  const all = src.conjSetup(revIds.concat(mainIds));
  const forms = (setup.forms.length ? setup.forms : all.forms).filter(f => VERB_FORMS[f]);
  // ha már melléknév-alak is volt, a ragozós kérdések harmada melléknév (ige-alak nélkül mind az)
  const hasAdj = (setup.adjForms.length || all.adjForms.length) && CORE_ADJECTIVES.length;
  const adjN = !hasAdj ? 0 : !forms.length ? n : Math.max(1, Math.round(n / 3));
  const adj = adjItems(src, adjN, mainIds, revIds, used, rnd);
  n -= adj.length;
  if (!forms.length || n <= 0) return adj;
  const themes = setup.themes.length ? setup.themes : all.themes;
  let verbs = CORE_VERBS.filter(v => !themes.length || themes.includes(v.theme || 'daily'));
  if (verbs.length < 6) verbs = CORE_VERBS.slice();
  // a korábban tanult alakok is előjöhetnek (ismétlés), de ritkábban
  const older = all.forms.filter(f => !forms.includes(f) && VERB_FORMS[f]);
  const out = [];
  const bag = shuffle(verbs, rnd);
  let guard = 0;
  while (out.length < n && bag.length && guard++ < 400) {
    const v = bag.pop();
    const useOld = older.length && rand(rnd)() < REVIEW_SHARE;
    const form = pick(useOld ? older : forms, rnd);
    const key = `conj:${v.id}:${form}`;
    if (used[key] || !allowedForms(v.kana, v.cls).includes(form)) continue;
    const res = conjugate(v.kana, v.cls, form);
    if (!res) continue;
    used[key] = true;
    out.push({
      type: 'typed', sec: 'write', kind: 'conj', lesson: '', key, word: wordOf(v), form, formName: VERB_FORMS[form].label,
      prompt: 'Ragozd az igét.', answerKana: res, answerRomaji: examRomaji(res), answerAlts: conjAnswers(v, form), answerShow: res, why: explain(v.kana, v.cls, form)
    });
  }
  return out.concat(adj);
}

// olvasásértés: egész szövegek a kérdéseikkel (a szöveg sorrendjében), amíg n kérdés össze nem jön; előbb a dolgozat
// saját leckéiből, és csak ha ott nincs elég, a korábbiakból
function passageItems(src, n, mainIds, revIds, rnd) {
  const out = [];
  const take = ids => shuffle(ids.filter(src.passageOf), rnd).forEach(id => {
    if (out.length >= n) return;
    src.passageOf(id).questions.slice(0, n - out.length).forEach((q, i) => {
      if (!q || !q.a || !q.wrong || q.wrong.length < 2) return;
      out.push({ type: 'choice', sec: 'read', kind: 'passage', lesson: id, key: `rd:${id}:${i}`, prompt: q.q, jp: q.jp || '', answer: q.a, options: [q.a, ...q.wrong.slice(0, 3)], why: q.why || '' });
    });
  });
  if (n > 0) { take(mainIds); if (out.length < n) take(revIds); }
  return out;
}

// válaszlehetőségek a választós kérdésekhez
function finishChoice(it, scope, src, rnd) {
  if (it.kind === 'quiz' || it.kind === 'passage') { it.options = shuffle(it.options, rnd); return it; }
  if (it.kind === 'read' || it.kind === 'listen') {
    const others = shuffle(scope.examples.filter(e => e.hu !== it.answer && e.id !== it.ex.id), rnd);
    const opts = [it.answer];
    // hasonló hosszú mondatok előre: így a hossz nem árulja el a választ
    others.sort((a, b) => Math.abs(a.hu.length - it.answer.length) - Math.abs(b.hu.length - it.answer.length));
    shuffle(others.slice(0, 8), rnd).forEach(e => { if (opts.length < 4 && !opts.includes(e.hu)) opts.push(e.hu); });
    it.options = shuffle(opts, rnd);
    it.why = it.ex.romaji ? `${plain(it.ex.jp)} (${it.ex.romaji})` : plain(it.ex.jp);
    return it;
  }
  if (it.kind === 'pattern') {
    const all = src.patterns;
    const p = all.find(x => x.id === it.patternId);
    const opts = [it.answer];
    const add = list => shuffle(list, rnd).forEach(x => { if (opts.length < 4 && x.id !== p.id && !opts.includes(x.summary)) opts.push(x.summary); });
    add(scope.patterns.filter(x => (p.contrasts || []).includes(x.id)));
    add(scope.patterns.filter(x => x.lesson === p.lesson));
    add(scope.patterns);
    add(all.filter(x => x.jlpt === p.jlpt));
    add(all);
    it.options = shuffle(opts, rnd);
    return it;
  }
  if (it.kind === 'particle') {
    const near = NEAR[it.answer] || [];
    const opts = [it.answer];
    shuffle(COMMON.filter(x => x !== it.answer && !near.includes(x)), rnd).forEach(x => { if (opts.length < 4) opts.push(x); });
    it.options = shuffle(opts, rnd);
    const def = PARTICLES.find(p => p.jp === it.answer);
    it.why = def ? `${it.answer}: ${def.explain}.` : '';
    return it;
  }
  return it;
}

// A dolgozat kérdései. opts: { audio } (hang nélkül a hallás helyére olvasós kérdés kerül; a próbavizsgából a hallás
// rész kimarad), rnd: véletlenszám-függvény (a tesztekhez)
export function buildExam(ex, ctx, { audio = true, rnd } = {}) {
  const src = makeSource(ctx);
  const mainIds = ex.lessons.slice();
  const revIds = examReviewLessons(ex);
  const plan = { ...examPlanOf(ex) };
  const mock = examIsMock(ex);
  if (!audio) { if (!mock) plan.read = (plan.read || 0) + (plan.listen || 0); plan.listen = 0; }
  const target = Object.values(plan).reduce((s, v) => s + v, 0);
  const used = {};
  const scope = { examples: [], patterns: [] };
  revIds.concat(mainIds).forEach(id => { scope.examples = scope.examples.concat(src.examplesFor(id)); scope.patterns = scope.patterns.concat(src.patternsFor(id)); });

  let items = passageItems(src, plan.passage || 0, mainIds, revIds, rnd);
  ['listen', 'read', 'pattern', 'cloze', 'particle', 'puzzle', 'quiz'].forEach(t => {
    items = items.concat(draw(src, mock && t === 'quiz' ? 'quizjp' : t, plan[t] || 0, mainIds, revIds, used, rnd));
  });
  items = items.concat(conjItems(src, plan.conj || 0, mainIds, revIds, used, rnd));
  // ami egy típusból nem telt ki (pl. még nincs tanult igealak), azt a leckék saját kérdései pótolják
  if (items.length < target) items = items.concat(draw(src, 'quiz', target - items.length, mainIds, revIds, used, rnd));
  if (items.length < target) items = items.concat(draw(src, 'read', target - items.length, mainIds, revIds, used, rnd));
  items.forEach(it => { if (it.type === 'choice') finishChoice(it, scope, src, rnd); });
  items = items.filter(it => it.type !== 'choice' || it.options?.length >= 3);
  // próbavizsga: a mondatértés is az olvasás részhez tartozik (rövid mondatok, utánuk a szövegek)
  if (mock) items.forEach(it => { if (it.kind === 'read') it.sec = 'read'; });
  // részenként, a részen belül kevert sorrendben (az olvasásértés kérdései a szövegük szerint együtt maradnak)
  let ordered = [];
  EXAM_SEC_ORDER.forEach(sec => {
    const part = items.filter(it => it.sec === sec);
    ordered = ordered.concat(sec === 'read' ? shuffle(part.filter(it => it.kind !== 'passage'), rnd).concat(part.filter(it => it.kind === 'passage')) : shuffle(part, rnd));
  });
  const parts = ex.parts || [];
  ordered.forEach(it => { const i = parts.findIndex(pt => pt.secs.includes(it.sec)); it.part = i < 0 ? 0 : i; });
  return ordered;
}

// Mit ígér a lobbi: a terv szerinti darabszámok részenként. passages: van-e olvasmány a dolgozat (vagy a korábbi)
// leckéinél (különben a helyére saját kérdés kerül)
export function examPlanSummary(ex, { audio = true, passages = true } = {}) {
  if (examIsBank(ex)) return bankPlanSummary(ex, { audio });
  const p = examPlanOf(ex);
  const n = k => p[k] || 0;
  const rd = passages ? n('passage') : 0;
  const listen = audio ? n('listen') : 0;
  if (examIsMock(ex)) return { gram: n('quiz') + n('pattern') + (n('passage') - rd), part: n('particle') + n('puzzle'), write: n('conj') + n('cloze'), read: rd + n('read'), listen };
  return { gram: n('quiz') + n('pattern') + n('read') + (audio ? 0 : n('listen')) + (n('passage') - rd), part: n('particle') + n('puzzle'), write: n('conj') + n('cloze'), read: rd, listen };
}
// külön mért részek (próbavizsga); hang nélkül a csak hallásból álló rész kimarad
export const examParts = (ex, { audio = true } = {}) => (ex.parts || []).filter(pt => audio || pt.secs.join() !== 'listen');
export const examMinutes = (ex, o = {}) => (ex.parts ? examParts(ex, o).reduce((s, pt) => s + pt.minutes, 0) : ex.minutes || (ex.kind === 'big' ? 60 : 30));
export const examCount = (ex, o = {}) => Object.values(examPlanSummary(ex, o)).reduce((a, v) => a + v, 0);
// egy rész ideje percben (részek nélkül a dolgozat ideje)
export const examPartMinutes = (ex, i) => (ex.parts ? ex.parts[i]?.minutes || 0 : examMinutes(ex));
// egy kitöltés részei a kérdései szerint (hang nélkül a hallás rész nincs benne): { i, title, minutes, count }
export function examRunParts(ex, items) {
  const idx = [...new Set(items.map(it => it.part || 0))].sort((a, b) => a - b);
  return idx.map(i => ({ i, title: ex.parts?.[i]?.title || '', minutes: examPartMinutes(ex, i), count: items.filter(it => (it.part || 0) === i).length }));
}
// a kitöltés időkerete percben: a benne lévő részek ideje összesen
export const examRunMinutes = (ex, items) => examRunParts(ex, items).reduce((s, p) => s + p.minutes, 0);

/* ── A válasz ellenőrzése ─────────────────────────────────── */

const normK = s => String(s || '').replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60)).replace(/[\s　、。？！?!「」・]/g, '');
// a beírt szöveg kanája: romajinál átírva (a „dewa” では); kanával és kanjival úgy marad
export const examInputKana = raw => {
  const s = String(raw || '').trim();
  return /[a-z]/i.test(s) ? romajiToHiragana(s.toLowerCase(), { dash: '' }).replace(/でわ/g, 'では') : s;
};
// beírt válasz: kana vagy romaji; a kiejtés szerint írt partikula, a változat és a kanjis alak is jó
export function examCheckTyped(it, raw) {
  const shown = examInputKana(raw);
  const un = normK(shown);
  if (!un) return { ok: false, shown };
  if ((it.answerAlts || []).some(a => normK(a) === un)) return { ok: true, shown };
  const target = normK(it.answerKana);
  return { ok: repairSpoken(un, target) === target, shown };
}
// a mondat-puzzle: a tokenek sorrendje (indexek) a Mondat-Mester szabályaival
export const examCheckPuzzle = (it, order) => !!validatePuzzle(order, { tokens: it.tokens }).valid;
// a helyes válasz szövege
export const examAnswerText = it => (it.type === 'tokens' ? it.tokens.map(t => t.jp).join(' ') : it.type === 'typed' ? it.answerShow : it.answer);
// a választható lehetőség romajija (a magában álló kana szónál; a partikulánál a kiejtése)
export function examOptionRomaji(it, o) {
  if (it.kind === 'particle') return PARTICLES.find(p => p.jp === o)?.romaji || '';
  return PURE_KANA.test(o) ? examRomaji(o) : '';
}

/* ── Kitöltések ───────────────────────────────────────────── */

// Egy befejezett dolgozat összesítése (részenként és leckénként [helyes, összes])
export function examTally(results) {
  const sections = {};
  const lessons = {};
  results.forEach(r => {
    (sections[r.sec] = sections[r.sec] || [0, 0])[1]++;
    if (r.correct) sections[r.sec][0]++;
    if (r.lesson) { (lessons[r.lesson] = lessons[r.lesson] || [0, 0])[1]++; if (r.correct) lessons[r.lesson][0]++; }
  });
  return { total: results.length, correct: results.filter(r => r.correct).length, sections, lessons };
}
// A gyenge leckék: 60% alatt, legalább két kérdéssel, a tanulási út sorrendjében
export const examWeakLessons = lessons => Object.keys(lessons)
  .filter(l => lessons[l][1] >= 2 && examPct(lessons[l][0], lessons[l][1]) < EXAM_PASS * 100)
  .sort((a, b) => EXAM_LESSON_ORDER.indexOf(a) - EXAM_LESSON_ORDER.indexOf(b));
// V13.178: a tárolt lista sorrendje nem feltétlenül az idő sorrendje (egy korábbi verziójú eszköz összefésülésekor a másik eszköz
// kitöltései a helyiek után kerülnek; LL-037 óta a js/core/merge.js időrendbe teszi), ezért ami a sorrendre épül, innen kéri
const byTime = (a, b) => (a?.ts || 0) - (b?.ts || 0);
export const examAttemptsInOrder = list => (Array.isArray(list) ? list : []).filter(a => a && a.exam && a.total).sort(byTime);
// a kitöltések listája a tárban (a legrégebbiek esnek ki, az új mindig bekerül)
export function examPushAttempt(list, att, max = EXAM_MAX_ATTEMPTS) {
  const all = Array.isArray(list) ? list : [];
  const oldest = new Set(all.slice().sort(byTime).slice(0, Math.max(0, all.length + 1 - max)));
  return [...all.filter(a => !oldest.has(a)), att];
}
// a változás az első kitöltés óta (a lobbi szövege)
export function examTrendText(mine) {
  if (mine.length < 2) return '';
  const first = examPct(mine[0].correct, mine[0].total);
  const last = examPct(mine[mine.length - 1].correct, mine[mine.length - 1].total);
  if (last > first) return `Az első kitöltés óta +${last - first} százalékpont.`;
  if (last < first) return `Az első kitöltésed ${first}% volt, a legutóbbi ${last}%.`;
  return `Az első és a legutóbbi kitöltésed egyformán ${last}%.`;
}
