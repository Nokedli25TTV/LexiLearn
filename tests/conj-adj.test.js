// V13.151: a ragozás gyakorló a NihonCore Melléknév moduljával. Az Alapszavak köre a melléknevekkel (két téma,
// kis címkék alatt), a melléknév-csoportok (udvarias, i vagy na?), a figyelmeztetés, ha a melléknevekhez nincs
// csoport; a típuskérdés két gombbal (a típus nem látszik a kártyán), a megjegyzés és a példamondat; gépelésnél
// a „dewa” では, az elfogadott változat (じゃありません) kiírva; a melléknév-tévesztés felismerése; Építés az
// いい két tövével és a na-melléknév főnév előtti alakjával.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Ragozás: melléknevek (udvarias alakok, i vagy na?, változatok, Építés)', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  api.setMode('japanese');
  api.openConjScreen();
  const st = () => api.conjQuizState();
  const body = () => doc.getElementById('cq-body');
  const typeIn = v => { doc.getElementById('cq-input').value = v; api.conjSubmitTyped({ preventDefault() {} }); };

  // Alapszavak: a témák két címke alatt; melléknév-csoport nélkül figyelmeztetés
  api.setConjScope('core');
  expect([...doc.querySelectorAll('#cj-body .cj-sublabel')].map(text)).toEqual(['Igék', 'Melléknevek']);
  const adjThemes = [...doc.querySelectorAll('#cj-body .cj-themes')][1].querySelectorAll('.cj-group');
  expect([...adjThemes].map(b => text(b.querySelector('.cj-group-lesson')))).toEqual(['109 melléknév', '40 melléknév']);
  expect(text(doc.getElementById('cj-sub'))).toContain('149 melléknév');
  expect(text(doc.getElementById('cj-body'))).toContain('A melléknevek a fenti melléknév-csoportokkal');
  // csak melléknevek, csak a melléknév-csoportok
  ['daily', 'movement'].forEach(api.toggleConjTheme);
  ['adjpol', 'adjtype', 'polite', 'te', 'plain'].forEach(api.toggleConjGroup);
  expect(ja.practiceOptions.conj.groups).toEqual(['adjpol', 'adjtype']);
  const chips = [...doc.querySelectorAll('#cj-body .cj-groups:not(.cj-themes) .cj-group')].map(b => text(b.querySelector('b')));
  expect(chips.slice(1, 3)).toEqual(['Melléknév, udvarias', 'i vagy na?']);
  expect(text(doc.getElementById('cj-body'))).not.toContain('A melléknevek a fenti melléknév-csoportokkal');
  api.setConjInput('choice');
  expect(api.startConjRound()).toBe(true);
  expect(st().items.every(q => ['iadj', 'naadj'].includes(q.cls) && ['adjpol', 'adjtype'].includes(q.group))).toBe(true);
  api.quitConjQuiz();

  // A típuskérdés: két gomb, a kártyán nem látszik a típus; hibánál a szabály, a megjegyzés, a példamondat
  api.practiceConjIds(['きれい|type']);
  let c = st().cur;
  expect(c.mode).toBe('choice');
  expect(text(body().querySelector('.kq-kind'))).toBe('Melléknév · N5');
  expect(text(body().querySelector('.cq-word'))).toBe('きれい');
  expect([...body().querySelectorAll('.cj-type-opt b')].map(text)).toEqual(['i-melléknév', 'na-melléknév']);
  api.conjPick(0);
  expect(st().answers[0].ok).toBe(false);
  expect(body().querySelector('.cj-type-opt.is-correct b').textContent).toBe('na-melléknév');
  expect(text(doc.getElementById('cq-feedback'))).toContain('Helyesen: na-melléknév');
  expect(text(body().querySelector('.gq-fb-watch'))).toContain('bár い-re végződik');
  expect(text(body().querySelector('.cj-vnote'))).toContain('gyakori csapda');
  expect(text(body().querySelector('.cj-ex'))).toContain('きれいな花です。');
  expect(body().querySelector('.cj-diag')).toBeNull();
  expect(ja.globalStats.conjugation.items['きれい|type']).toMatchObject({ s: 0, c: 0, w: 1 });
  expect(ja.globalStats.conjugation.totals.adjtype).toEqual({ c: 0, w: 1 });
  api.quitConjQuiz();

  // Gépelés: a típuskérdés gépelésnél is két gomb; a „dewa” では; a じゃありません is jó, és kiírja
  api.setConjInput('type');
  api.practiceConjIds(['おおきい|type']);
  expect(st().cur.mode).toBe('choice');
  win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true }));
  expect(st().answers[0].ok).toBe(true);
  api.quitConjQuiz();
  api.practiceConjIds(['しずか|polneg']);
  expect(text(body().querySelector('.kq-kind'))).toBe('na-melléknév · N5');
  expect(text(body().querySelector('.cq-target'))).toContain('udvarias tagadó');
  typeIn('shizuka dewa arimasen');
  expect(st().answers[0].ok).toBe(true);
  expect(body().querySelector('.cj-alt')).toBeNull();
  api.quitConjQuiz();
  api.practiceConjIds(['しずか|polneg']);
  typeIn('shizuka ja arimasen');
  expect(st().answers[0].ok).toBe(true);
  expect(text(body().querySelector('.cj-alt'))).toBe('A te alakod is jó: しずかじゃありません');
  expect(text(doc.getElementById('cq-feedback'))).toContain('静かではありません');
  api.quitConjQuiz();
  // a melléknév-tévesztés, a súgó (tő, toldalék)
  api.practiceConjIds(['たかい|polpast']);
  api.conjHint(); api.conjHint();
  expect(text(doc.getElementById('cj-hints'))).toBe('Tő たか Toldalék かったです');
  typeIn('takai deshita');
  expect(text(body().querySelector('.cj-diag'))).toContain('Melléknév-tévesztés.');
  expect(body().querySelector('.cj-yours')).not.toBeNull();
  api.quitConjQuiz();

  // Építés: az いい két töve; a rossz tő felismerése
  api.setConjInput('build');
  api.practiceConjIds(['いい|polneg']);
  c = st().cur;
  expect(c.mode).toBe('build');
  expect(body().querySelector('.cj-build-stems').classList.contains('is-two')).toBe(true);
  expect([...body().querySelectorAll('.cj-stem')].map(b => `${text(b.querySelector('small'))}:${text(b.querySelector('span'))}`)).toEqual(['い-tő:い', 'よ-tő:よ']);
  expect(text(body().querySelector('.cj-build-label'))).toContain('melyik tő?');
  expect(doc.getElementById('cj-build-check').disabled).toBe(true);
  api.conjBuildStem(0);
  api.conjBuildSuffix(c.build.suffixes.indexOf('くないです'));
  api.conjBuildCheck();
  expect(st().answers[0].ok).toBe(false);
  expect(text(body().querySelector('.cj-diag'))).toContain('いい-kivétel.');
  api.quitConjQuiz();
  // a na-melléknév főnév előtt: egy tő (kijelölve), a の csapda
  api.practiceConjIds(['しずか|mod']);
  c = st().cur;
  expect(c.pick.stem).toBe(0);
  expect(text(body().querySelector('.cj-build-label'))).toContain('na-melléknév: a szó nem változik');
  api.conjBuildSuffix(c.build.suffixes.indexOf('の'));
  api.conjBuildCheck();
  expect(text(body().querySelector('.cj-diag'))).toContain('Hiányzó な.');
  api.quitConjQuiz();
  // Építéskor a kör csak építhető alakokat kér (a típuskérdés nem)
  expect(api.startConjRound()).toBe(true);
  expect(st().items.every(q => q.form !== 'type')).toBe(true);
  api.quitConjQuiz();

  // A Statisztika ismeri a melléknevek kulcsát
  const hard = api.conjStatsSummary(20).hardest;
  expect(hard.find(h => h.id === 'きれい|type')).toMatchObject({ base: 'きれい', right: 'na-melléknév' });
});
