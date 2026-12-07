// V13.150: a ragozás gyakorló a NihonCore Ragozójával. Az Alapigék köre (168 ige témák szerint, alapból
// mindennapok és mozgás), a műveltető-szenvedő alakcsoport, az Építés (tő + toldalék, csak az építhető alakok),
// a súgó (a súgós helyes válasz nem visz közelebb a begyakoroláshoz), a hiba felismerése jelenkénti
// eltéréssel, az alapigék példamondata, alakonkénti bontás a kör végén, és a Statisztika az alapigékkel.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Ragozás: alapigék, Építés, súgó, hibafelismerés, alakonként', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  api.setMode('japanese');
  api.openConjScreen();
  const st = () => api.conjQuizState();
  const body = () => doc.getElementById('cq-body');

  // Alapszavak (V13.151: az igék és a melléknevek): a témák, alapból az igéknél kettő és a két melléknév-téma;
  // az utolsó téma nem kapcsolható ki
  api.setConjScope('core');
  const themes = () => [...doc.querySelectorAll('#cj-body .cj-themes .cj-group')];
  expect(themes()).toHaveLength(9);
  expect(themes().filter(b => b.classList.contains('is-on')).map(b => text(b.querySelector('b')))).toEqual(['Mindennapok', 'Mozgás', 'i-melléknevek', 'na-melléknevek']);
  expect(text(themes()[0].querySelector('.cj-group-lesson'))).toBe('58 ige');
  expect(text(doc.getElementById('cj-sub'))).toContain('83 ige');
  api.toggleConjTheme('weather');
  expect(ja.practiceOptions.conj.themes).toEqual(['daily', 'movement', 'weather', 'iadj', 'naadj']);
  ['daily', 'movement', 'weather', 'iadj', 'naadj'].forEach(api.toggleConjTheme);
  expect(ja.practiceOptions.conj.themes).toEqual(['naadj']);
  ['daily', 'movement', 'naadj'].forEach(api.toggleConjTheme);
  expect(api.scopeWords('core').every(x => x.core && ['daily', 'movement'].includes(x.theme))).toBe(true);

  // A műveltető-szenvedő csoport a 47. leckénél
  const cp = [...doc.querySelectorAll('#cj-body .cj-groups:not(.cj-themes) .cj-group')].find(b => text(b.querySelector('b')) === 'Műveltető-szenvedő');
  expect(text(cp.querySelector('.cj-group-lesson'))).toBe('47. lecke');

  // Építés: csak építhető alakok (u- és ru-igék, sorváltós alakok); a tő és a toldalék gombjai
  api.setConjInput('build');
  expect([...doc.querySelectorAll('#cj-body .segmented [aria-checked="true"]')].map(text)).toEqual(['Alapszavak', 'Építés']);
  expect(api.startConjRound()).toBe(true);
  expect(st().items.every(q => ['u', 'iku', 'ru'].includes(q.cls) && !['te', 'ta', 'imp', 'causpass'].includes(q.form))).toBe(true);
  let c = st().cur;
  expect(c.mode).toBe('build');
  const stems = () => [...body().querySelectorAll('.cj-stem')];
  const sufs = () => [...body().querySelectorAll('.cj-suf')];
  expect(stems()).toHaveLength(c.q.cls === 'ru' ? 1 : 5);
  expect(sufs()).toHaveLength(5);
  expect(body().querySelector('#cj-hint')).toBeNull(); // Építésnél nincs súgó
  const check = () => doc.getElementById('cj-build-check');
  if (c.q.cls !== 'ru') expect(check().disabled).toBe(true);
  // rossz tő, jó toldalék
  const rightStem = c.build.stems.findIndex(x => x.col === c.build.stem);
  const rightSuf = c.build.suffixes.indexOf(c.build.suffix);
  if (c.q.cls !== 'ru') {
    api.conjBuildStem((rightStem + 1) % 5);
    expect(stems()[(rightStem + 1) % 5].classList.contains('is-picked')).toBe(true);
    expect(check().disabled).toBe(true);
  }
  api.conjBuildSuffix(rightSuf);
  expect(check().disabled).toBe(false);
  expect(text(doc.getElementById('cj-build-preview'))).toContain(c.build.suffix);
  api.conjBuildCheck();
  const a0 = st().answers[0];
  expect(a0.ok).toBe(c.q.cls === 'ru');
  expect(body().querySelectorAll('.cj-stem.is-correct')).toHaveLength(1);
  expect(body().querySelectorAll('.cj-suf.is-correct')).toHaveLength(1);
  if (!a0.ok) {
    expect(body().querySelector('.cj-stem.is-wrong')).not.toBeNull();
    expect(text(body().querySelector('.cj-diag'))).not.toBe('');
    expect(text(body().querySelector('.cj-ex'))).toContain(c.q.w.ex.hu); // az alapige példamondata
  }
  // a többi helyesen, Enterrel
  for (let i = 1; i < st().items.length; i++) {
    api.conjNext();
    c = st().cur;
    api.conjBuildStem(c.build.stems.findIndex(x => x.col === c.build.stem));
    api.conjBuildSuffix(c.build.suffixes.indexOf(c.build.suffix));
    win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(st().answers[i].ok).toBe(true);
  }
  api.conjNext();
  expect(body().querySelector('.gq-end')).not.toBeNull();
  api.quitConjQuiz();

  // Gépelés: súgó (tő, aztán toldalék); a súgós helyes válasz helyes, de a sorozat nem nő
  api.setConjInput('type');
  api.practiceConjIds(['かえる（帰る）|nai', 'およぐ|te', 'かえる（帰る）|masu']);
  expect(st().items.map(q => q.base)).toEqual(expect.arrayContaining(['かえる', 'およぐ']));
  const goTo = (base, form) => { while (!(st().cur.q.base === base && st().cur.q.form === form)) { api.conjDontKnow(); api.conjNext(); } };
  // a kör keverve indul: újraindítjuk, amíg az első a 帰る ない-alakja
  for (let k = 0; k < 50 && !(st().cur.q.w.en === 'かえる（帰る）' && st().cur.q.form === 'nai'); k++) api.practiceConjIds(['かえる（帰る）|nai', 'およぐ|te', 'かえる（帰る）|masu']);
  c = st().cur;
  expect(c.q.w.en).toBe('かえる（帰る）');
  expect(text(body().querySelector('.cq-word'))).toBe('帰る');
  expect(text(body().querySelector('.cq-reading'))).toBe('かえる');
  expect(text(body().querySelector('.kq-kind'))).toBe('Ige · N5');
  expect(doc.getElementById('cj-hints').hidden).toBe(true);
  api.conjHint();
  expect(text(doc.getElementById('cj-hints'))).toBe('Tő かえら');
  api.conjHint();
  expect(text(doc.getElementById('cj-hints'))).toBe('Tő かえら Toldalék ない');
  expect(doc.getElementById('cj-hint').disabled).toBe(true);
  doc.getElementById('cq-input').value = 'kaeranai';
  api.conjSubmitTyped({ preventDefault() {} });
  expect(text(doc.getElementById('cq-feedback'))).toContain('Helyes · súgóval');
  expect(ja.globalStats.conjugation.items['かえる（帰る）|nai']).toMatchObject({ s: 0, c: 1, w: 0 });
  api.conjNext();

  // Hibás gépelés: az ál-ru-ige felismerése, a beírt alak eltérése, a példamondat
  goTo('かえる', 'masu');
  doc.getElementById('cq-input').value = 'kaemasu';
  api.conjSubmitTyped({ preventDefault() {} });
  expect(text(body().querySelector('.cj-diag'))).toContain('Ál-ru-ige.');
  expect(body().querySelector('.cj-yours')).not.toBeNull();
  expect([...body().querySelectorAll('.gq-fb-line mark.cj-add')].map(text).join('')).toBe('り');
  expect(text(body().querySelector('.cj-ex'))).toContain('家に帰ります。');
  api.conjNext();
  // て-alak: hiányzó zöngésítés, a hibás jel áthúzva
  goTo('およぐ', 'te');
  doc.getElementById('cq-input').value = 'oyoite';
  api.conjSubmitTyped({ preventDefault() {} });
  expect(text(body().querySelector('.cj-diag'))).toContain('Hiányzó zöngésítés.');
  expect([...body().querySelectorAll('.cj-yours mark.cj-del')].map(text)).toEqual(['て']);
  api.conjNext();

  // Vége: alakonként (három alak)
  const bd = body().querySelector('.cj-breakdown');
  expect(bd).not.toBeNull();
  expect(bd.querySelectorAll('.perf-row')).toHaveLength(3);
  api.quitConjQuiz();

  // A Statisztika ismeri az alapigék kulcsát
  const hard = api.conjStatsSummary(20).hardest;
  expect(hard.find(h => h.id === 'かえる（帰る）|masu')).toMatchObject({ base: 'かえる', right: 'かえります' });
});
