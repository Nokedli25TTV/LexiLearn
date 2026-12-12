// V13.35: a lecke nyelvtana a teljes appal. V13.62 óta teljes képernyős, lapozható olvasó: fent töltődő csík
// és Tartalom, alul Vissza / Következő, az utolsó lapon Befejezés. Escape bezárja (nyitott Tartalomnál előbb azt).
// V13.148: a leckék a NihonCore tananyaga. A lecke a megnyitáskor töltődik be (course/<id>.json), a lapjai:
// áttekintés, párbeszéd (végig lejátszható, „Csak japánul”), megjegyzések, szerkezetenként szabály, példák és egy
// gyors kérdés (válasz nélkül nem lehet továbblépni), kifejezések, szavak, kultúra, összefoglaló és (V13.149)
// Ellenőrizd magad. A romaji egy kapcsolóval jelenik meg; az olvasó a legutóbbi lapon folytatja. Angol módban
// nincs nyelvtan.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';
import { courseReady } from './harness/course.js';

const key = (win, k) => win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true }));

it('lecke sor a Gyakorlás fülön, betöltés, lapok, gyors kérdés, tartalom, folytatás, bezárás', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  api.setMode('japanese');
  const slot = doc.getElementById('lesson-tools-slot');
  const modal = doc.getElementById('grammar-modal');
  const body = doc.getElementById('grammar-body');
  const step = () => body.querySelector('.gr-step');
  const count = () => doc.getElementById('gr-count').textContent;
  const kicker = () => doc.getElementById('gr-kicker').textContent;
  const next = () => doc.getElementById('gr-next');

  // Egy lecke kiválasztva: a lecke sora a zárás előtt, a szerkezetek számával
  api.setLessonFilter('4');
  const row = slot.querySelector('.lesson-grammar-btn');
  expect(row).not.toBeNull();
  expect(slot.firstElementChild).toBe(row);
  expect(row.textContent.replace(/\s+/g, ' ')).toContain('4. lecke: Vásárlás és idő');
  expect(row.textContent).toContain('Nyelvtan és párbeszéd · 8 szerkezet');
  expect(row.getAttribute('onclick')).toBe('openGrammar(4)');

  // Betöltési hiba: üzenet és Újra gomb, a lapozás tiltva
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
  expect(await api.openGrammar(7)).toBe(false);
  expect(modal.classList.contains('open')).toBe(true);
  expect(body.querySelector('.cr-status-text').textContent).toContain('nem töltődött be');
  expect(body.querySelector('.cr-status .gr-practice-btn').getAttribute('onclick')).toBe('openGrammar(7)');
  expect(next().disabled).toBe(true);
  expect(doc.getElementById('gr-prev').disabled).toBe(true);
  globalThis.fetch = realFetch;
  api.closeGrammar();

  // Az olvasó: amíg töltődik, üzenet; utána az áttekintés
  const opening = api.openGrammar(4);
  expect(body.querySelector('.cr-status').getAttribute('aria-busy')).toBe('true');
  expect(await opening).toBe(true);
  expect(modal.classList.contains('open')).toBe(true);
  expect(doc.documentElement.classList.contains('gr-lock')).toBe(true);
  expect(doc.getElementById('grammar-title').textContent).toBe('4. lecke · Vásárlás és idő');
  const st = api.grammarReaderState();
  // 15 fő lap: áttekintés, párbeszéd, 8 szabály, kifejezések, szavak, kultúra, összefoglaló, Ellenőrizd magad;
  // összesen 32 lap
  expect(st.mains).toBe(15);
  expect(st.laps).toHaveLength(32);
  expect(count()).toBe('1 / 15');
  expect(kicker()).toBe('Áttekintés');
  expect(step().querySelector('.cr-title').textContent).toBe('Vásárlás és idő');
  expect(step().querySelector('.cr-badge').textContent).toBe('4');
  expect(step().querySelectorAll('.cr-cando li').length).toBeGreaterThan(0);
  expect(doc.getElementById('gr-prev').disabled).toBe(true);
  expect(doc.getElementById('gr-fill').style.transform).toBe(`scaleX(${1 / 32})`);
  expect(body.querySelector('.gr-track').getAttribute('aria-valuemax')).toBe('15');
  expect(doc.getElementById('gr-kicker-tool').innerHTML).toBe(''); // az áttekintésen nincs romaji

  // Párbeszéd: soronként felolvasás, romaji kapcsoló (alapból rejtve), csak japánul
  api.grammarStep(1);
  expect(count()).toBe('2 / 15');
  expect(kicker()).toBe('Párbeszéd');
  expect(step().querySelectorAll('.cr-lines .gr-ex')).toHaveLength(11);
  expect(step().querySelector('.cr-who').textContent).toBe('Eladó');
  expect(step().querySelector('.gr-speak').getAttribute('onclick')).toBe("courseSay('d.0')");
  expect(api.courseText('d.0')).toBe('いらっしゃいませ。');
  const romajiBtn = () => doc.querySelector('#gr-kicker-tool .cr-romaji-btn');
  expect(romajiBtn().getAttribute('aria-pressed')).toBe('false');
  expect(modal.classList.contains('show-romaji')).toBe(false);
  api.toggleCourseRomaji();
  expect(modal.classList.contains('show-romaji')).toBe(true);
  expect(romajiBtn().getAttribute('aria-pressed')).toBe('true');
  expect(win.appData.japanese.practiceOptions.courseRomaji).toBe(true);
  api.toggleCourseRomaji();
  expect(modal.classList.contains('show-romaji')).toBe(false);
  api.courseDialogueJp();
  const dlg = doc.getElementById('cr-dialogue');
  expect(dlg.classList.contains('is-jp-only')).toBe(true);
  expect(doc.getElementById('cr-dlg-hint').textContent).toContain('Koppints');
  api.courseLinePeek(2);
  expect(dlg.querySelectorAll('.gr-ex')[2].classList.contains('is-peek')).toBe(true);
  api.courseDialogueJp();
  expect(dlg.classList.contains('is-jp-only')).toBe(false);
  expect(win.appData.japanese.practiceOptions.courseDlgJp).toBe(false);

  // A megjegyzések lapja nem fő lap: a számláló marad
  api.grammarStep(1);
  expect(count()).toBe('2 / 15');
  expect(kicker()).toBe('Párbeszéd · megjegyzések');

  // Az első szerkezet: szabály (minta, táblázat), aztán a példák
  api.grammarStep(1);
  expect(count()).toBe('3 / 15');
  expect(kicker()).toBe('1. szerkezet · Szabály');
  expect(step().querySelector('.cr-point-no').textContent).toBe('1');
  expect(step().querySelector('.gr-pattern').textContent).toBe('～を ください');
  expect(step().querySelector('.cr-table table')).not.toBeNull();
  api.grammarStep(1);
  expect(kicker()).toBe('1. szerkezet · Példák');
  expect(step().querySelectorAll('.gr-examples .gr-ex')).toHaveLength(5);
  expect(step().querySelector('.gr-speak').getAttribute('onclick')).toBe("courseSay('e.0.0')");
  expect(step().querySelector('.cr-mistake .cr-mis.is-bad')).not.toBeNull();
  expect(api.courseText('e.0.0')).toMatch(/^[぀-ヿー、。！？]+$/); // a felolvasás kanával
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
  expect(() => api.courseSay('e.0.0')).not.toThrow();

  // Gyors kérdés: válasz nélkül nem lehet továbblépni (gomb, nyíl, húzás); az 1–4 billentyű választ
  api.grammarStep(1);
  expect(kicker()).toBe('Gyors kérdés');
  expect(next().disabled).toBe(true);
  expect(step().querySelectorAll('.gq-opt')).toHaveLength(4);
  api.grammarStep(1);
  key(win, 'ArrowRight');
  expect(kicker()).toBe('Gyors kérdés');
  const days = Object.keys(win.appData.japanese.globalStats.studyDays || {}).length;
  key(win, '2');
  expect(step().querySelectorAll('.gq-opt:disabled')).toHaveLength(4);
  expect(step().querySelectorAll('.gq-opt.is-correct')).toHaveLength(1);
  expect(step().querySelector('.cr-quick-fb .cr-quick-why').textContent.length).toBeGreaterThan(0);
  expect(step().querySelector('.cr-dont-know')).toBeNull();
  expect(Object.keys(win.appData.japanese.globalStats.studyDays).length).toBeGreaterThanOrEqual(Math.max(1, days));
  expect(next().disabled).toBe(false);
  api.grammarStep(-1);
  api.grammarStep(1);
  expect(step().querySelectorAll('.gq-opt:disabled')).toHaveLength(4); // a válasz megmarad
  // „Nem tudom”: a helyes válasz látszik
  api.grammarStep(1); api.grammarStep(1); api.grammarStep(1);
  expect(kicker()).toBe('Gyors kérdés');
  api.courseQuickPick(-1);
  expect(step().querySelector('.cr-quick-fb-title').textContent).toBe('Ez a helyes válasz');
  expect(step().querySelectorAll('.gq-opt.is-correct')).toHaveLength(1);

  // Tartalom: a fő lapok, ugrás; a nyitott Tartalom alatt az előző és a következő lecke
  api.toggleGrammarToc();
  const toc = doc.getElementById('gr-toc');
  expect(toc.hidden).toBe(false);
  expect(doc.getElementById('gr-toc-btn').getAttribute('aria-expanded')).toBe('true');
  const items = [...toc.querySelectorAll('.gr-toc-item')];
  expect(items).toHaveLength(15);
  expect(items.map(b => b.querySelector('.gr-toc-pattern').textContent).slice(0, 3)).toEqual(['Áttekintés', 'Párbeszéd', '～を ください']);
  expect(items[3].classList.contains('is-current')).toBe(true); // a 2. szerkezet gyors kérdése a 2. szerkezethez tartozik
  expect(items[3].getAttribute('aria-current')).toBe('step');
  const nav = [...toc.querySelectorAll('.gr-nav-btn')].map(b => [b.textContent.trim(), b.getAttribute('onclick')]);
  expect(nav).toEqual([['3. lecke', 'openGrammar(3)'], ['5. lecke', 'openGrammar(5)']]);
  api.grammarGo(Number(items[5].dataset.step));
  expect(toc.hidden).toBe(true);
  expect(count()).toBe('6 / 15');
  expect(kicker()).toBe('4. szerkezet · Szabály');

  // Az összefoglaló: a sorok a szabályra ugranak
  api.grammarGo(30);
  expect(count()).toBe('14 / 15');
  const glance = [...step().querySelectorAll('.cr-glance-row')];
  expect(glance).toHaveLength(8);
  expect(glance[0].getAttribute('onclick')).toBe('grammarGo(3)');

  // V13.149: az utolsó lap az Ellenőrizd magad: a lecke három köre és a szerkezetek gyakorlása; Befejezés,
  // alatta a következő lecke (a gyakorlás itt a lapon van, nem alatta)
  api.grammarStep(1);
  expect(count()).toBe('15 / 15');
  expect(kicker()).toBe('Ellenőrzés');
  expect(next().textContent).toBe('Befejezés');
  const rounds = [...step().querySelectorAll('.cr-round')];
  expect(rounds.map(b => b.querySelector('b').textContent)).toEqual(['Ellenőrző kör', 'Hallás utáni kör', 'Olvasás', 'Szerkezetek gyakorlása']);
  expect(rounds.map(b => b.getAttribute('onclick'))).toEqual(["startCourseRound(4, 'check')", "startCourseRound(4, 'listen')", "startCourseRound(4, 'read')", 'practiceGrammarUnit(4)']);
  expect(rounds[3].textContent).toMatch(/\d+ szerkezet a példamondatokban/);
  expect(body.querySelector('#gr-after .gr-practice-btn')).toBeNull();
  expect(body.querySelector('.gr-next-lesson').textContent).toContain('5. lecke: ');
  key(win, 'ArrowRight');
  expect(modal.classList.contains('open')).toBe(true); // az utolsó lapon a nyíl nem zár be
  api.toggleGrammarToc(true);
  key(win, 'Escape');
  expect(doc.getElementById('gr-toc').hidden).toBe(true);
  expect(modal.classList.contains('open')).toBe(true);

  // Befejezés: bezárja az olvasót. V13.173: a lecke tananyaga nem teljesített, mert a Tartalomból ugrottunk ide (több lap
  // és gyors kérdés kimaradt); a régi elolvasva jelölés sem íródik (a teljesítés: tests/lesson-content-done.test.js)
  expect(api.grammarReadOn(4)).toBeNull();
  api.grammarStep(1);
  expect(modal.classList.contains('open')).toBe(false);
  expect(doc.documentElement.classList.contains('gr-lock')).toBe(false);
  expect(api.grammarReadOn(4)).toBeNull();
  expect(api.lessonStatus(4).content.done).toBe(false);
  expect(api.lessonStatus(4).content.seen).toBeGreaterThan(0);
  expect(api.lessonStatus(4).content.seen).toBeLessThan(api.lessonStatus(4).content.total);

  // Folytatás: a lecke a legutóbbi lapján nyílik; a befejezett lecke elölről; a szerkezet a szabály lapján
  await api.openGrammar(1);
  expect(doc.getElementById('grammar-title').textContent).toBe('1. lecke · Bemutatkozás');
  expect(api.grammarStepIndex()).toBe(0);
  expect([...body.querySelectorAll('#gr-toc .gr-nav-btn')].map(b => b.textContent.trim())).toEqual(['Előkészítő lecke', '2. lecke']);
  api.grammarGo(4);
  api.closeGrammar();
  await api.openGrammar(1);
  expect(api.grammarStepIndex()).toBe(4);
  expect(api.openGrammarLesson()).toBe(1);
  await api.openGrammar(4);
  expect(api.grammarStepIndex()).toBe(0);
  await api.openGrammar(4, 2);
  expect(kicker()).toBe('3. szerkezet · Szabály');

  // Az előkészítő és a kiegészítő leckék szöveges kulccsal
  await api.openGrammar('l0');
  expect(doc.getElementById('grammar-title').textContent).toBe('Előkészítő lecke · Az írás és a kiejtés');
  expect(step().querySelector('.cr-badge').textContent).toBe('あ');
  expect([...body.querySelectorAll('#gr-toc .gr-nav-btn')].map(b => b.getAttribute('onclick'))).toEqual(['openGrammar(1)']);
  await api.openGrammar('k8');
  expect(doc.getElementById('grammar-title').textContent).toBe('8. kiegészítő lecke · Ha úgy adódik');
  expect([...body.querySelectorAll('#gr-toc .gr-nav-btn')].map(b => b.getAttribute('onclick'))).toEqual(["openGrammar('k7')"]);
  expect(step().querySelector('.cr-eyebrow').textContent).toContain('Kiegészítő · JLPT N4');

  // Escape bezárja
  key(win, 'Escape');
  expect(modal.classList.contains('open')).toBe(false);

  // Nem létező lecke: nincs nyelvtan, az olvasó nem nyílik meg
  expect(api.hasGrammar(99)).toBe(false);
  expect(await api.openGrammar(99)).toBe(false);
  expect(modal.classList.contains('open')).toBe(false);

  // Több lecke kiválasztva: nincs lecke sor (V13.124); a modulok (V13.155 óta) a Modulok nézetben, így a hely üres
  api.setLessonFilter('4');
  api.toggleLesson('5');
  expect(slot.querySelector('.lesson-grammar-btn')).toBeNull();
  expect(slot.hidden).toBe(true);
  expect(slot.querySelector('.module-card')).toBeNull();

  // Angol módban nincs nyelvtan
  api.setMode('english');
  expect(api.hasGrammar(4)).toBe(false);
  api.setMode('japanese');
  expect(api.hasGrammar(4)).toBe(true);
  expect((await courseReady(api)).state).toBe('ready');
});
