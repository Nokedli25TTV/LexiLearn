// LexiLearn: biztonsági ellenőrzés valódi böngészőben (npm run check:security). A leírás és az eredmények: docs/BIZTONSAG.md.
// A kártékony adat az app saját útjain jut be (mentés betöltése, szövegimport, visszaállító lap), utána a próba végigjárja a
// képernyőket. Külső szolgáltatáshoz nem fordul. Csak néhány csoport: ONLY=xss,stored,import,recover,limits,cache,account
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { ROOT, externalOf, isOldCdn, loadPlaywright, startServer } from './browser-lib.mjs';
import { createCloud } from './browser-cloud.mjs';

const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const CACHE_NAME = /const CACHE_NAME = '([^']+)'/.exec(readFileSync(path.join(ROOT, 'sw.js'), 'utf8'))[1];
const MODES = ['english', 'japanese', 'kanji', 'radicals'];
// A próbák függetlenek (mindegyik külön, friss profilban fut), ezért egyszerre több megy: JOBS, alapból a magok fele, 2 és 4 között.
// Az időt mérő próbák (limits) a végén, egyedül futnak.
const JOBS = Number(process.env.JOBS) || Math.min(4, Math.max(2, Math.floor(availableParallelism() / 2)));
const results = [], queue = [];
const check = (group, name, fn) => { if (!ONLY || ONLY.has(group)) queue.push({ group, name, fn }); };
async function run({ group, name, fn }) {
  let bad;
  try { bad = [].concat(await fn()).filter(Boolean); } catch (e) { bad = [`a próba elakadt: ${String(e?.message || e).split('\n')[0]}`]; }
  results.push(!bad.length);
  console.log(`  ${bad.length ? 'HIBA   ' : 'rendben'}  [${group}] ${name}${bad.length ? `\n           ${bad.join('\n           ')}` : ''}`);
}
async function runAll() {
  const alone = queue.filter(t => t.group === 'limits'), rest = queue.filter(t => t.group !== 'limits');
  await Promise.all(Array.from({ length: JOBS }, async () => { while (rest.length) await run(rest.shift()); }));
  for (const t of alone) await run(t);
}

/* ── A figyelő: lefutott-e, vagy lefuthatna-e idegen kód ──
   A jelölt szöveg egyszerre próbál kitörni az elem tartalmából, az attribútumból és az inline onclick szövegéből.
   html:<mező> – a jelölt <img> elemként jött létre; js:<mező> – az on… kezelőben a jel a szövegen kívülre, kódként került. */
const mark = f => `${f}"><img src="data:," data-xss="${f}" onerror="xssrun(1)">');xssjs_${f}();('`;
const watcher = () => {
  const hits = window.__xss = new Set();
  window.xssrun = () => hits.add('lefutott');
  const bare = code => code.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, '');
  const look = el => {
    if (el.nodeType !== 1) return;
    [el, ...el.querySelectorAll('*')].forEach(n => {
      if (n.hasAttribute('data-xss')) hits.add('html:' + n.getAttribute('data-xss'));
      for (const a of n.attributes) if (/^on/.test(a.name)) { const m = /xssjs_(\w+)/i.exec(bare(a.value)); if (m) hits.add('js:' + m[1]); }
    });
  };
  new MutationObserver(list => list.forEach(m => (m.type === 'attributes' ? look(m.target) : m.addedNodes.forEach(look))))
    .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['onclick', 'data-xss'] });
};

/* ── Kártékony mentés ─────────────────────────────────── */
const day = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const word = (lang, i, tag, over = {}) => ({
  id: `sec_${lang}_${i}`, en: `sec${lang}${i}`, hu: `jelentés ${lang} ${i}`, romaji: 'romaji', onyomi: 'on', kunyomi: 'kun', syn: 'syn', sentence: 'sentence', tags: ['cimke'], diff: lang === 'english' ? 'B2' : 'N5',
  lesson: '1', source: 'manual', bookmarked: true, lessonFocus: true,
  stats: { streak: 1, totalCorrect: 3, totalWrong: 9, lastAttempt: Date.now() - 864e5, learnedAt: day(-9), introducedAt: day(-9), srs: { due: day(-1), s: 5, d: 5, last: day(-6), reps: 3, lapses: 1 } }, ...over
});
const backup = (make = {}) => {
  const b = { _format: 'lexilearn_v10_5', words: {}, stats: {}, playlists: {}, settings: { lastMode: 'japanese', uiVersion: 13, theme: 'dark' } };
  MODES.forEach(lang => {
    b.words[lang] = Array.from({ length: 6 }, (_, i) => word(lang, i, '', make.word?.(lang, i)));
    b.playlists[lang] = [{ id: 'pl_1', name: 'Lista', icon: '', source: 'user', wordIds: b.words[lang].map(w => w.id), ...make.list?.(lang) }];
    b.stats[lang] = {
      globalStats: { totalSessions: 2, totalCorrect: 5, totalWrong: 4, recordStreak: 3, studyDays: { [day(0)]: true, [day(-1)]: true }, practiceStreakRule: true,
        sessionHistory: [{ date: '2026. 09. 01. 10:00:00', rounds: 1, correct: 3, wrong: 1, total: 4, time: 60, words: 4 }], daily: { [day(0)]: { a: 5, c: 4, k: 0, g: 0, s: 50, r: 5, rp: 4 } }, ...make.stats?.(lang) },
      dailyQuests: { date: day(0), list: [{ id: 'q1', type: 'solve', target: 5, progress: 1, completed: false, title: 'Feladat', desc: 'Leírás', params: {} }], ...make.quests?.(lang) }
    };
  });
  return b;
};

async function main() {
  const pw = loadPlaywright();
  if (!pw) { console.error('Ehhez a Playwright kell: npm ci, majd npx playwright install chromium'); process.exit(2); }
  const srv = await startServer(), BASE = `http://127.0.0.1:${srv.port}/`, browser = await pw.chromium.launch();
  // Friss profil; errors: az app el nem kapott kivételei
  async function world(fn, { sw = false, cloud = null } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: 'reduce', serviceWorkers: sw ? 'allow' : 'block' });
    await ctx.route(u => !!externalOf(u.href), r => r.abort('blockedbyclient'));
    await ctx.route(u => isOldCdn(u.href), r => r.abort('blockedbyclient')); // HB-04: a könyvtár a tárolóból jön
    if (cloud) await cloud.attach(ctx);
    await ctx.addInitScript(watcher);
    const errors = [];
    const tab = async (url = 'index.html') => {
      const page = await ctx.newPage();
      page.on('pageerror', e => { if (!externalOf(String(e?.message))) errors.push(String(process.env.VERBOSE ? e?.stack : e?.message || e)); });
      page.on('dialog', d => d.accept().catch(() => {}));
      await page.goto(BASE + url, { waitUntil: 'load' });
      if (url === 'index.html') await ready(page);
      return page;
    };
    try { return await fn({ ctx, tab, errors }); } finally { await ctx.close(); }
  }
  const ready = async page => {
    await page.waitForFunction(() => window.appData?.japanese?.words?.length > 0 && !!document.body.dataset.screen && typeof window.startReviewSession === 'function', null, { timeout: 20000 });
    await page.waitForTimeout(400);
  };
  const toast = page => page.evaluate(() => document.getElementById('toast')?.textContent.trim() || '');
  // Az app saját mentés-betöltő útja; igaz, ha elfogadta (ilyenkor újratölt)
  const importFile = async (page, content, name = 'mentes.json') => {
    const loaded = page.waitForEvent('load', { timeout: 6000 }).then(() => true, () => false);
    await page.locator('#file-import').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)) });
    await page.waitForTimeout(500);
    const message = await toast(page);
    const accepted = /betöltve/i.test(message) && await loaded;
    if (accepted) await ready(page);
    return { accepted, message };
  };
  const hits = page => page.evaluate(() => [...window.__xss]);

  /* ── Végigjárás ─────────────────────────────────────── */
  const walk = async (page, langs = MODES) => {
    const all = new Set(), stuck = new Set();
    for (const lang of langs) {
      const res = await page.evaluate(async lang => {
        const wait = ms => new Promise(ok => setTimeout(ok, ms)), failed = [];
        const go = async (name, fn, ms = 25) => { try { await fn(); } catch (e) { failed.push(`${name}: ${e.message}`); } await wait(ms); };
        const own = () => window.appData[lang].words.filter(w => w.source !== 'data_js' && w.source !== 'dekiru');
        const ids = own().map(w => w.id);
        await go('mód', () => window.setMode(lang), 80);
        for (const s of ['home', 'dashboard', 'stats', 'profile', 'modules', 'week']) await go(s, () => (s === 'week' ? window.showWeekScreen() : window.showScreen(s)), 60);
        await go('lista', () => window.showScreen('dashboard'));
        await go('keresés', () => { const s = document.getElementById('search-input'); if (s) { s.value = 'sec'; s.dispatchEvent(new Event('input', { bubbles: true })); } window.applyFilters(); }, 350);
        for (const m of ['lesson', 'status', 'day', 'tags', 'diff', 'list', 'sort']) { await go('menü ' + m, () => window.toggleFilterMenu(m, document.querySelector('#filter-bar button') || document.body)); await go('zár', () => window.closeFilterMenu()); }
        await go('mondatok', () => window.switchViewTab('sentences'), 60);
        await go('szavak', () => window.switchViewTab('words'));
        for (const id of ids.slice(0, 2)) { await go('szólap', () => window.openWordInfo(id)); await go('zár', () => window.closeModal('word-info-modal')); }
        for (const kind of ['learned', 'practice', 'practiceJlpt', 'streak', 'streak1', 'daily', 'mature', 'suspended', 'learning']) await go('lista ' + kind, () => window.openWordInspector(kind, lang));
        await go('sor', () => window.openReviewQueue()); await go('bontás', () => window.openStatsBreakdown()); await go('nehéz', () => window.openLeeches());
        document.querySelectorAll('.modal-overlay.open, .modal.open').forEach(m => m.classList.remove('open'));
        const st = window.appData[lang];
        for (const type of ['classic', 'hardcore', 'sentenceFill', 'flashcard3d', 'listening', 'sentenceBuild', 'writing', 'quickQuiz']) for (const dir of ['en-hu', 'hu-en']) {
          await go(`${type} ${dir}`, () => { st.selectedIds = new Set(ids); st.direction = dir; st.practiceOptions = { type, count: 10, order: 'random' }; window.startPractice(); }, 40);
          const cur = () => st.practice.roundWords[st.practice.currentIdx];
          await go('szem', () => { if (cur()) { window.toggleEye(cur()); window.toggleEye(cur()); } });
          // csak élő kérdésnél: ha ehhez a gyakorláshoz nincs anyag, a képernyőn az előző, már befejezett kör gombja maradhat
          const b = cur() && document.querySelector('#screen-practice .dont-know');
          if (b) await go('nem tudom', () => b.click(), 30);
          await go('kártya', () => document.getElementById('flashcard-3d')?.click());
          if (dir === 'hu-en') { await go('vége', () => { st.practice.errorList = ids.slice(0, 3); st.practice.currentIdx = st.practice.roundWords.length; window.finishSession(); }, 40); }
        }
        for (const style of ['self', 'choice', 'typed', 'mixed']) {
          await go('ismétlés ' + style, () => { window.showScreen('home'); window.setReviewStyle(style); window.startReviewSession(); }, 60);
          for (const sel of ['.review-opt', '#review-card', '.review-reveal']) await go(sel, () => document.querySelector(sel)?.click(), 30);
        }
        await go('tanulás', () => window.startLearnSession(), 60); await go('kártya', () => document.getElementById('learn-card')?.click(), 40);
        for (const s of ['home', 'stats', 'goal', 'lessons']) await go(s, () => window.showScreen(s), 60);
        for (const f of ['openLessonTests', 'openGrammarScreen', 'openKanaSelect', 'openConjScreen', 'openCounterScreen', 'openDatetimeScreen', 'openSentenceScreen', 'openListeningScreen', 'openPatternsScreen', 'openProductionScreen', 'openPathScreen', 'openExamScreen', 'openMasuScreen']) await go(f, () => window[f](), 40);
        await go('napi feladat', () => window.openQuest('q1'), 40);
        if (lang === 'japanese') { // a dolgozatok eredményei: a Statisztika füle, a lista és a lobbi (az N3-é csak a kapcsolójával)
          await go('dolgozatok füle', () => { window.showScreen('stats'); window.switchStatsTab('exams'); }, 60);
          await go('dolgozatok', () => window.openExamScreen(), 40);
          for (const id of ['t04', 'n3']) await go('lobbi ' + id, async () => { if (window.openExam(id)) for (let i = 0; i < 100 && !document.querySelector('#ex-start'); i++) await wait(50); }, 60);
        }
        return { hits: [...window.__xss], failed };
      }, lang);
      res.hits.forEach(h => all.add(h)); res.failed.forEach(f => stuck.add(`${lang} ${f}`));
    }
    return { hits: [...all].sort(), stuck: [...stuck] };
  };
  const showN3 = ctx => ctx.addInitScript(() => localStorage.setItem('lexi_preview_n3', '1'));
  const attack = (make, langs, { n3 = false } = {}) => world(async ({ ctx, tab }) => {
    if (n3) await showN3(ctx);
    const page = await tab();
    const r = await importFile(page, backup(make));
    if (!r.accepted) return [`a mentést nem fogadta el (${r.message}), a próba nem érvényes`];
    const w = await walk(page, langs);
    return [...w.hits, ...w.stuck];
  });
  // Ugyanaz, de a betöltés szűrése nélkül, egyenesen a tárba írva: így jönne egy régebbi verzióval mentett, egy másik ablakból
  // vagy a felhőből származó adat. Itt a kiírásnak önmagában kell védettnek lennie.
  const stored = (make, langs, { n3 = false } = {}) => world(async ({ ctx, tab }) => {
    if (n3) await showN3(ctx);
    const p = await tab('recover.html');
    await p.evaluate(async b => { for (const k of ['words', 'stats', 'playlists', 'settings']) await localforage.setItem('lexi_' + k, b[k]); }, backup(make));
    await p.close();
    const page = await tab(), n = await page.evaluate(() => window.appData.japanese.words.filter(w => /^sec_|^id"/.test(w.id)).length);
    if (n !== 6) return [`a 6 szóból ${n} töltődött be, a próba nem érvényes`];
    const w = await walk(page, langs);
    if (process.env.VERBOSE) console.log(w.stuck.join('\n'));
    return w.hits;
  });

  console.log('Biztonsági ellenőrzés\n');
  const text = (lang, i) => Object.fromEntries(['en', 'hu', 'romaji', 'onyomi', 'kunyomi', 'syn', 'sentence'].map(f => [f, mark(f) + i]));
  for (const lang of MODES) check('xss', `saját szavak szöveges mezői, ${lang}`, () => attack({ word: text }, [lang]));
  for (const lang of MODES) check('xss', `szóazonosító, szint, lecke, címke, ${lang}`, () => attack({ word: (l, i) => ({ id: mark('id') + i, diff: mark('diff'), lesson: mark('lesson'), tags: [mark('tag')], kanji: mark('kanji') }) }, [lang]));
  check('xss', 'saját listák neve, ikonja, azonosítója', () => attack({ list: () => ({ id: mark('listid'), name: mark('listname'), icon: mark('icon') }) }));
  const M = mark('szam'), info = (l, i) => ({ id: mark('id') + i, diff: mark('diff'), lesson: mark('lesson'), tags: [mark('tag')], kanji: mark('kanji') });
  const sets = { 'saját szavak szöveges mezői': { word: text }, 'szóazonosító, szint, lecke, címke': { word: info } };
  for (const [name, make] of Object.entries(sets)) for (const lang of MODES) check('stored', `${name}, ${lang}`, () => stored(make, [lang]));
  // HB-04: ami nem olvasható ki a tárból, attól az app nem indul el; a hibaképernyő és a visszaállító lap sem írhatja ki nyersen
  check('stored', 'sérült tár: a hibaképernyő és a visszaállító lap sem futtatja a tárolt szöveget, és semmit sem ír felül', () => world(async ({ ctx, tab, errors }) => {
    const out = [], bad = mark('serult');
    for (const [key, value] of [['lexi_words', bad], ['lexi_words', { japanese: bad }], ['lexi_stats', { japanese: bad }], ['lexi_playlists', { english: bad }], ['lexi_words', { japanese: [bad, null, { id: bad }] }]]) {
      const p = await tab('recover.html');
      await p.evaluate(async ([k, v]) => { await localforage.clear(); await localforage.setItem(k, v); if (k !== 'lexi_words') await localforage.setItem('lexi_words', { japanese: [] }); window.runDiagnostic(); }, [key, value]);
      await p.waitForTimeout(300);
      out.push(...(await hits(p)).map(h => `visszaállító lap: ${h}`));
      const page = await ctx.newPage();
      await page.goto(BASE + 'index.html', { waitUntil: 'load' });
      const shown = await page.locator('#store-error').waitFor({ timeout: 8000 }).then(() => true, () => false);
      if (!shown) out.push(`${key}: az app elindult a sérült adattal (${JSON.stringify(value).slice(0, 40)})`);
      out.push(...(await hits(page)).map(h => `hibaképernyő: ${h}`));
      if (JSON.stringify(await p.evaluate(k => localforage.getItem(k), key)) !== JSON.stringify(value)) out.push(`${key}: a tárolt adat megváltozott`);
      await p.close(); await page.close();
    }
    return [...out, ...errors];
  }));
  // LL-036: a félbehagyott N3 próbavizsga a kérdések szövegével együtt van a localStorage-ben; visszaolvasva minden nézetében szöveg marad
  for (const examMode of [false, true]) check('stored', `félbehagyott N3 próbavizsga kártékony szövegekkel, ${examMode ? 'vizsga-mód' : 'gyakorló mód'}: lobbi, minden kérdés, magyarázat, áttekintés, eredmény`, () => world(async ({ ctx, tab, errors }) => {
    await showN3(ctx);
    const page = await tab();
    const open = on => page.evaluate(async on => {
      const wait = async sel => { for (let i = 0; i < 200 && !document.querySelector(sel); i++) await new Promise(ok => setTimeout(ok, 50)); return !!document.querySelector(sel); };
      window.setMode('japanese');
      if (on !== null && (window.appData.japanese.practiceOptions?.exam?.examMode !== false) !== on) window.toggleExamSetting('examMode');
      window.openExam('n3');
      return wait('#screen-exam #ex-start');
    }, on);
    if (!await open(examMode)) return ['az N3 lobbija nem nyílt meg, a próba nem érvényes'];
    const names = ['prompt', 'answer', 'rossz', 'miert', 'magyar', 'mondat', 'darab', 'cim', 'helyzet', 'beszelo', 'sor', 'szo', 'fejlec', 'cella', 'bizonyitek'];
    const made = await page.evaluate(m => {
      window.startExam(); window.quitExamQuiz();
      const key = Object.keys(localStorage).find(k => k.startsWith('lexi_exam_run') && k.endsWith('n3')), st = JSON.parse(localStorage.getItem(key) || 'null');
      if (!st) return 0;
      st.items = st.items.map(it => ({ ...it, prompt: m.prompt, answer: m.answer, options: [m.answer, m.rossz, `${m.rossz}2`], why: m.miert, hu: m.magyar, notes: [[m.rossz, m.miert]], from: [m.bizonyitek, 1],
        ...(it.jp ? { jp: `{${m.mondat}}（　　）★ ${m.mondat}` } : {}), ...(it.pieces ? { pieces: Array(4).fill(m.darab) } : {}) }));
      Object.values(st.sources).forEach(s => {
        for (const k of ['title', 'titleHu']) if (s[k]) s[k] = m.cim;
        for (const k of ['scene', 'sceneHu']) if (s[k]) s[k] = m.helyzet;
        if (s.words) s.words = [{ jp: m.szo, hu: m.szo }];
        if (s.lines) s.lines = [{ who: m.beszelo, jp: m.sor, hu: m.sor }];
        if (s.text) s.text = [{ jp: m.sor, hu: m.sor, par: true }, { rows: [[m.fejlec, m.fejlec], [m.cella, m.cella]], huRows: [[m.fejlec], [m.cella]] }];
      });
      if (st.examMode) st.draft = { 0: 1, 2: 0 };
      localStorage.setItem(key, JSON.stringify(st));
      return st.items.length;
    }, Object.fromEntries(names.map(n => [n, mark(n)])));
    await page.reload({ waitUntil: 'load' }); await ready(page);
    await open(null);
    const walked = await page.evaluate(async () => {
      const tick = () => new Promise(ok => setTimeout(ok, 0)), $ = s => document.querySelector(`#exq-body ${s}`);
      if (!window.resumeExam()) return 'a mentett kör nem folytatható';
      let n = 0;
      for (let guard = 0; guard < 400 && !$('.ex-end'); guard++) {
        if ($('#exq-part-start')) window.examStartPart();
        else if ($('.ex-over')) window.examClosePart();
        else { $('.gq-opt')?.click(); n++; if ($('#exq-step')) { if (n % 9 === 0) { window.examOverview(); await tick(); window.examGoto(Number(/\d+/.exec($('.ex-over-q.is-here').getAttribute('onclick'))[0])); } window.examStep(1); } else window.examNext(); }
        await tick();
      }
      document.querySelectorAll('#exq-body details').forEach(d => { d.open = true; });
      await new Promise(ok => setTimeout(ok, 300));
      return $('.ex-end') ? n : 'nem ért a végére';
    });
    const bad = await hits(page);
    await page.evaluate(() => window.examRetry()); await page.waitForTimeout(100);
    return [made === (examMode ? 74 : 102) && walked === made ? '' : `a ${made} kérdésből ${walked}, a próba nem érvényes`, ...bad, ...(await hits(page)).map(h => `hibáim újra: ${h}`), ...errors];
  }));
  for (const [group, go] of [['xss', attack], ['stored', stored]]) check(group, 'szöveg a szavak számai és dátumai helyén', () => go({ word: () => ({ stats: { streak: M, totalCorrect: M, totalWrong: M, lastAttempt: M, learnedAt: M, introducedAt: M, practiceLearnedAt: M, srs: { due: day(-1), s: M, d: M, last: M, reps: M, lapses: M } } }) }));
  for (const [group, go] of [['xss', attack], ['stored', stored]]) check(group, 'szöveg a statisztika számai és dátumai helyén', () => go({ stats: () => ({
    totalSessions: M, totalCorrect: M, totalWrong: M, recordStreak: M, dailyGoal: M, reviewBatch: M, reviewStyle: M, streakRestores: M, weekSeen: M, lastStudiedTopic: M, radicalGoal: M,
    sessionHistory: [{ date: M, rounds: M, correct: M, wrong: M, total: M, time: M, words: M, topic: M }], daily: { [day(0)]: { a: M, c: M, k: M, g: M, s: M, r: M, rp: M }, [M]: { a: 1 } },
    studyDays: { [day(0)]: true, [M]: true }, lessonTests: { 1: { best: M, pct: M, date: M, n: M, closed: M, history: [{ date: M, total: M, pct: M }] } }, jlptGoal: { date: M, target: M },
    conjugation: { items: { [M]: { c: M, w: M, s: M, t: M } } }, kana: { items: { [M]: { c: M, w: M, s: M, t: M } } }, path: { [M]: M }, reading: { texts: { [M]: { q: M } } }
  }) }));
  // LL-037: a dolgozatok kitöltései minden mezőjükben szöveggel, és jó pontszámú kitöltések kártékony részletekkel
  const attempt = (exam, over) => ({ id: M, ts: Date.now(), exam, kind: M, examMode: true, timeUp: false, durationMs: 1, limitMs: 1, total: 102, correct: 90, sections: { vocab: [30, 35], gram: [20, 23], read: [14, 16], listen: [26, 28] }, heard: true, lessons: { l1: [1, 4] }, opts: {}, wrong: ['n3-kr-001'], ...over });
  const attempts = ['t04', 'n3'].flatMap(exam => [attempt(exam, { total: M, correct: M }), attempt(exam, { ts: M, durationMs: M, limitMs: M, timeUp: M, examMode: M, heard: M }),
    attempt(exam, { sections: { vocab: [M, M], gram: [M, M], read: [M, M], listen: [M, M], [M]: [1, 1] }, lessons: { l1: [M, M], [M]: [0, 4] } }), attempt(exam, { sections: M, lessons: M, wrong: M, opts: M }), attempt(exam, { wrong: [M, { k: M, s: M, l: M, c: M }], late: [M] }), attempt(M)]);
  for (const [group, go] of [['xss', attack], ['stored', stored]]) check(group, 'dolgozatok kitöltéseinek minden mezője (Statisztika, lista, lobbi, N3 is)', () => go({ stats: () => ({ exams: attempts }) }, ['japanese'], { n3: true }));
  for (const [group, go] of [['xss', attack], ['stored', stored]]) check(group, 'napi feladatok szövegei', () => go({ quests: () => ({ list: [{ id: mark('qid'), type: 'solve', target: mark('target'), progress: mark('progress'), completed: false, title: mark('qtitle'), desc: mark('qdesc'), params: { wordId: mark('wid'), lesson: mark('qlesson') } }] }) }));
  check('xss', 'szövegimport és kézi hozzáadás', () => world(async ({ tab }) => {
    const page = await tab(), out = [];
    for (const lang of ['english', 'japanese', 'kanji']) {
      await page.evaluate(([l, en, hu]) => {
        window.setMode(l); window.openImportModal(); document.getElementById('import-textarea').value = Array.from({ length: 4 }, (_, i) => `${en}${i},${hu}${i},r,t`).join('\n'); window.doImport();
      }, [lang, mark('en'), mark('hu')]);
      out.push(...(await walk(page, [lang])).hits.map(h => `${lang} ${h}`));
    }
    return out;
  }));

  check('xss', 'aposztrófos és idézőjeles válasz is kattintható, és jónak számít', () => world(async ({ tab, errors }) => {
    const page = await tab(), bad = [];
    const r = await importFile(page, backup({ word: (l, i) => ({ en: `don't "${i}" \\ <b>&amp;`, hu: `ne 'tedd' ${i} "így" \\ & <i>` }) }));
    if (!r.accepted) return [`a mentést nem fogadta el (${r.message})`];
    for (const type of ['classic', 'listening']) for (const dir of ['en-hu', 'hu-en']) {
      const got = await page.evaluate(async ([type, dir]) => {
        window.setMode('english');
        const st = window.appData.english, w = st.words.find(x => x.id === 'sec_english_0');
        st.selectedIds = new Set([w.id]); st.direction = dir; st.practiceOptions = { type, count: 10, order: 'random' }; window.startPractice();
        await new Promise(ok => setTimeout(ok, 80));
        const want = type === 'listening' || dir === 'en-hu' ? w.hu : w.en, b = [...document.querySelectorAll('#screen-practice .opt-btn')].find(x => x.textContent.trim() === want);
        const before = w.stats.totalCorrect;
        b?.click();
        return b ? w.stats.totalCorrect - before : 'nincs ilyen gomb';
      }, [type, dir]);
      if (got !== 1) bad.push(`${type} ${dir}: ${got === 0 ? 'a jó válasz nem számított' : got}`);
    }
    return bad.concat(errors);
  }));

  /* ── Import: szerkezet, prototípus ───────────────────── */
  const words = page => page.evaluate(() => window.appData.japanese.words.filter(w => /^sec_/.test(w.id)).length);
  const good = async page => { const r = await importFile(page, backup()); if (!r.accepted || await words(page) !== 6) throw new Error(`az ép mentés nem töltődött be: ${r.message}`); };
  for (const [name, content] of Object.entries({
    'üres objektum': '{}', 'üres lista': '[]', 'szám': '5', 'null': 'null', 'idegen JSON': '{"name":"valami","items":[1,2,3]}', 'jó jelölés, adat nélkül': '{"_format":"lexilearn_v10_5"}',
    'szavak listája helyett szöveg': '{"_format":"lexilearn_v10_5","words":{"japanese":"abc"},"stats":{}}', 'statisztika helyett szöveg': '{"_format":"lexilearn_v10_5","words":"x","stats":"y","playlists":3}', 'nem JSON': 'LexiLearn'
  })) check('import', `hibás mentés (${name}): visszautasítja, a meglévő haladás megmarad`, () => world(async ({ tab, errors }) => {
    const page = await tab();
    await good(page);
    const r = await importFile(page, content), bad = [];
    if (r.accepted || /betöltve/i.test(r.message)) bad.push(`elfogadta: „${r.message}”`);
    await page.reload({ waitUntil: 'load' }); await ready(page);
    const n = await words(page);
    if (n !== 6) bad.push(`a 6 saját szóból ${n} maradt`);
    return bad.concat(errors);
  }));
  check('import', 'részben hibás mentés (null szó, hiányzó stats, rossz típusok): az app elindul és használható', () => world(async ({ tab, errors }) => {
    const page = await tab(), b = backup();
    MODES.forEach(l => { b.words[l].push(null, 5, {}, { id: 'x1', en: 'x1' }, { id: 7, en: 8, hu: 9, stats: 'x', tags: 'y' }, { id: 'x2', en: 'x2', hu: 'x2', stats: { srs: 'z' }, tags: [null, 3] });
      b.playlists[l].push(null, 'x', { id: 'p2', name: 'n' }); b.stats[l].globalStats.sessionHistory = 'x'; b.stats[l].globalStats.studyDays = [1]; b.stats[l].globalStats.daily = 'x'; b.stats[l].dailyQuests = { date: 5, list: 'x' }; });
    b.settings = { lastMode: '__proto__', japanese: { filters: { diff: 5, tags: 'x', lesson: {} }, selectedIds: 5, practiceOptions: 'x' } };
    const r = await importFile(page, b);
    if (!r.accepted) return []; // a teljes visszautasítás is jó
    const w = await walk(page);
    return [...w.hits, ...new Set([...errors, ...w.stuck])].slice(0, 12);
  }));
  const poison = '{"polluted":"igen","isAdmin":true}';
  const dirty = JSON.stringify(backup()).replace(/"streak":1/g, `"__proto__":${poison},"constructor":{"prototype":${poison}},"streak":1`)
    .replace(/"totalSessions":2/g, `"totalSessions":2,"__proto__":${poison},"constructor":{"prototype":${poison}},"grammarRead":{"__proto__":${poison}}`).replace(/"_format"/, `"__proto__":${poison},"_format"`).replace(/"settings":\{/, `"settings":{"__proto__":${poison},"japanese":{"filters":{"__proto__":${poison}},"practiceOptions":{"__proto__":${poison}}},`);
  const polluted = page => page.evaluate(() => ['polluted', 'isAdmin'].filter(k => k in {} || k in [] || k in (() => {})).map(k => `Object.prototype.${k} beszennyezve`));
  check('import', 'prototípus-szennyezés mentésből: betöltés, végigjárás, másik megnyitott ablak', () => world(async ({ tab }) => {
    const first = await tab(), other = await tab(), bad = [];
    await importFile(first, dirty);
    bad.push(...await polluted(first));
    await other.evaluate(() => window.dispatchEvent(new Event('focus'))); await other.waitForTimeout(900);
    bad.push(...(await polluted(other)).map(x => `másik ablak: ${x}`));
    await walk(first, ['japanese']);
    bad.push(...(await polluted(first)).map(x => `használat után: ${x}`));
    return bad;
  }));

  /* ── Visszaállító lap ────────────────────────────────── */
  const recover = async (tab, content) => { const p = await tab('recover.html'); await p.waitForTimeout(400); await p.locator('#file-import').setInputFiles({ name: '<img src=x data-xss="fajlnev">.json', mimeType: 'application/json', buffer: Buffer.from(content) }); await p.waitForTimeout(700); return p; };
  check('recover', 'kártékony mentés és fájlnév a visszaállító lapon', () => world(async ({ tab }) => {
    const bad = [], p = await recover(tab, JSON.stringify(backup({ word: text, stats: () => ({ sessionHistory: { length: M } }) })));
    bad.push(...await hits(p));
    const q = await tab('recover.html'); await q.waitForTimeout(400); await q.evaluate(() => window.runDiagnostic()); bad.push(...await hits(q), ...await polluted(q));
    return bad;
  }));
  for (const [name, content] of Object.entries({ 'üres objektum': '{}', 'idegen JSON': '{"name":"valami"}', 'jó jelölés, rossz adat': '{"_format":"lexilearn_v10_5","words":"x","stats":"y"}' })) check('recover', `hibás mentés (${name}): a meglévő haladás megmarad`, () => world(async ({ tab }) => {
    const page = await tab();
    await good(page);
    const p = await recover(tab, content);
    await p.close(); await page.reload({ waitUntil: 'load' }); await ready(page);
    const n = await words(page);
    return n === 6 ? [] : [`a 6 saját szóból ${n} maradt`];
  }));

  /* ── Lefagyasztó bemenetek ───────────────────────────── */
  check('limits', 'óriás bemenet az importnál, a keresésnél és a gépelős válasznál: egyik sem fagyaszt le 2 mp-nél tovább', () => world(async ({ tab, errors }) => {
    const page = await tab();
    await importFile(page, backup());
    const slow = await page.evaluate(async () => {
      const out = [], time = (name, fn) => { const t = performance.now(); fn(); const ms = Math.round(performance.now() - t); if (ms > 2000) out.push(`${name}: ${ms} ms`); };
      const imp = text => { window.openImportModal(); document.getElementById('import-textarea').value = text; window.doImport(); };
      const search = q => { document.getElementById('search-input').value = q; window.applyFilters(); };
      window.setMode('english'); window.showScreen('dashboard');
      ['('.repeat(1e5), 'a'.repeat(1e5), '.*'.repeat(500), ' '.repeat(1e5) + 'x'].forEach(q => time(`keresés (${q.slice(0, 3)}…)`, () => search(q)));
      search('');
      const n = window.appData.english.words.length;
      time('egy 1 MB-os sor', () => imp('x'.repeat(1e6) + ',y')); time('100 000 zárójel jelentésként', () => imp('zarojel,' + '('.repeat(1e5)));
      if (window.appData.english.words.length !== n) out.push('a túl hosszú sor bekerült a szótárba');
      time('20 000 sor', () => imp(Array.from({ length: 20000 }, (_, i) => `sor${i},b${i}`).join('\n')));
      if (window.appData.english.words.length !== n + 20000) out.push('az ép sorok nem kerültek be');
      // Két alak, mert a böngészők motorja nem ugyanott lassú (Chromiumban a szóközök, Node alatt a zárójelek fagyasztottak)
      for (const [name, text] of [['40 000 szóköz', 'a' + ' '.repeat(4e4) + 'b'], ['100 000 zárójel', '('.repeat(1e5)]]) {
        const st = window.appData.english, w = st.words.find(x => x.id === 'sec_english_0');
        st.selectedIds = new Set([w.id]); st.direction = 'en-hu'; st.practiceOptions = { type: 'hardcore', count: 10, order: 'random' }; window.startPractice();
        await new Promise(ok => setTimeout(ok, 80));
        const input = document.getElementById('hardcore-input');
        if (!input || input.disabled) { out.push('nincs beviteli mező, a próba nem érvényes'); continue; }
        input.value = text; time(`${name} válaszként`, () => window.checkHardcoreAnswer(w.id));
        if (!input.disabled) out.push('a válasz nem jutott el az ellenőrzésig');
      }
      return out;
    });
    return slow.concat(errors);
  }));

  /* ── Gyorsítótár ─────────────────────────────────────── */
  check('cache', 'a gyorsítótárban csak az app fájljai vannak: sem haladás, sem fiók, sem felhőválasz', () => world(async ({ tab, ctx }) => {
    let served = 0;
    await ctx.route(/firestore\.googleapis\.com|identitytoolkit|translate\.google/, r => { served++; return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"titok":"TITKOS-VALASZ"}' }); });
    const page = await tab();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 });
    await importFile(page, backup({ word: (l, i) => ({ hu: `TITKOS-HALADAS ${l}${i}` }) }));
    await page.evaluate(async () => { for (const u of ['https://firestore.googleapis.com/v1/projects/p/databases/x/documents/users/u/data/v2_manifest', 'https://identitytoolkit.googleapis.com/v1/accounts:lookup', 'https://translate.googleapis.com/x', './nincs-ilyen.js', './js/main.js?v=0.0.1']) await fetch(u).catch(() => {}); window.showScreen('stats'); });
    await page.waitForTimeout(500);
    const seen = await page.evaluate(async () => { const out = []; for (const name of await caches.keys()) { const c = await caches.open(name); for (const r of await c.keys()) { const res = await c.match(r); out.push({ name, url: r.url, status: res.status, secret: /\.(js|json|html)(\?|$)/.test(r.url) ? /TITKOS-/.test(await res.text()) : false }); } } return out; });
    const okHost = u => u.startsWith(BASE) || /^https:\/\/(www\.gstatic\.com|fonts\.(googleapis|gstatic)\.com)\//.test(u);
    return [served ? '' : 'a felhőkérés nem történt meg, a próba nem érvényes', seen.length > 100 ? '' : `csak ${seen.length} fájl van a tárban`,
      ...seen.filter(x => !okHost(x.url)).map(x => `idegen hoszt: ${x.url}`), ...seen.filter(x => x.secret).map(x => `felhasználói adat: ${x.url}`), ...seen.filter(x => x.status !== 200).map(x => `hibás válasz tárolva: ${x.url}`),
      ...seen.filter(x => /[?&]v=0\.0\.1/.test(x.url)).map(x => `más verzió: ${x.url}`), ...[...new Set(seen.map(x => x.name))].filter(n => n !== CACHE_NAME && !/^lexilearn-(kanjivg|course)-/.test(n)).map(n => `ismeretlen tár: ${n}`)];
  }, { sw: true }));

  /* ── Fiókazonosítás ──────────────────────────────────── */
  check('account', 'azonos e-mail, más UID: külön tár és külön felhő, az e-mail sehol sem azonosít', () => {
    const cloud = createCloud(), OLD = { uid: 'uid-regi', email: 'kozos@example.com', displayName: 'A' }, NEW = { uid: 'uid-idegen', email: 'kozos@example.com', displayName: 'A' };
    return world(async ({ ctx, tab }) => {
      await ctx.addInitScript(u => { if (localStorage.getItem('proba_auth') === null) localStorage.setItem('proba_auth', JSON.stringify(u)); }, OLD);
      let page = await tab(); const bad = [], until = async f => { for (let i = 0; i < 60; i++) { if (await f()) return true; await page.waitForTimeout(200); } return false; };
      const flag = p => p.evaluate(() => window.appData.japanese.words.filter(w => w.stats.totalCorrect === 77).length);
      await page.waitForTimeout(1000);
      const id = await page.evaluate(() => { const w = window.appData.japanese.words[0]; w.stats.totalCorrect = 77; window.setMode('japanese'); window.toggleBookmark(w.id); return w.id; });
      if (!await until(() => cloud.word('japanese', id, OLD.uid)?.stats.totalCorrect === 77)) return ['a kiindulás nem ért fel a felhőbe, a próba nem érvényes'];
      await page.evaluate(u => localStorage.setItem('proba_auth', JSON.stringify(u)), NEW);
      await page.close(); page = await tab(); await page.waitForTimeout(5000);
      if (await flag(page)) bad.push('az azonos e-mailű idegen fiók látja a másik haladását');
      if (cloud.of(NEW.uid).some(d => JSON.stringify(d).includes('"totalCorrect":77'))) bad.push('a haladás az idegen fiók felhőjébe került');
      if (cloud.word('japanese', id, OLD.uid)?.stats.totalCorrect !== 77) bad.push('az eredeti fiók felhője megváltozott');
      if (cloud.denied) bad.push(`${cloud.denied} kérés ment másik fiók mappájába`);
      if ([...cloud.docs.keys()].some(p => p.includes('@') || !/^users\/uid-(regi|idegen)\/data\//.test(p))) bad.push('nem UID alapú út a felhőben');
      await page.evaluate(u => localStorage.setItem('proba_auth', JSON.stringify(u)), OLD);
      await page.close(); page = await tab(); await page.waitForTimeout(1500);
      if (await flag(page) !== 1) bad.push('az eredeti fiók haladása visszaváltás után hiányzik');
      return bad;
    }, { cloud });
  });

  await runAll();
  await browser.close(); await srv.stop();
  const ok = results.filter(Boolean).length;
  console.log(`\nBiztonsági ellenőrzés: ${ok}/${results.length} rendben`);
  process.exit(ok === results.length ? 0 : 1);
}
main();
