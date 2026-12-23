// V13.178: a かわいい (3. lecke) szabályos i-melléknév, bár いい-re végződik. A Ragozás gyakorló korábban az いい kivétele
// szerint kapott alakot (かわよくない) várta helyes válasznak. Itt a valódi kör, mindhárom válaszmódban; a motor
// tesztjei: tests/unit/conj-engine.test.js.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Ragozás: a かわいい mindhárom válaszmódban かわいくない, a かわよくない hibás; a korábbi haladás megmarad', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const ja = win.appData.japanese;
  api.setMode('japanese');
  api.openConjScreen();
  const st = () => api.conjQuizState();
  const feedback = () => text(doc.getElementById('cq-feedback'));
  ja.globalStats.conjugation = { items: { 'かわいい|neg': { s: 1, c: 1, w: 0, t: '2026-09-01' } }, totals: {}, rounds: [] };
  expect(api.conjWords().find(x => x.base === 'かわいい').cls).toBe('iadj');

  api.setConjInput('choice');
  api.practiceConjIds(['かわいい|neg']);
  expect(st().cur.options).toContain('かわいくない');
  expect(st().cur.options).not.toContain('かわよくない');
  api.conjPick(st().cur.options.indexOf('かわいくない'));
  expect(st().answers[0]).toMatchObject({ ok: true, right: 'かわいくない' });
  expect(ja.globalStats.conjugation.items['かわいい|neg']).toMatchObject({ s: 2, c: 2, w: 0 }); // a régi haladás folytatódik
  api.quitConjQuiz();

  api.setConjInput('type');
  const typed = v => { api.practiceConjIds(['かわいい|past']); doc.getElementById('cq-input').value = v; api.conjSubmitTyped({ preventDefault() {} }); return st().answers[0].ok; };
  expect(typed('kawaikatta')).toBe(true);
  api.quitConjQuiz();
  expect(typed('kawayokatta')).toBe(false);
  expect(feedback()).toContain('かわいかった');
  expect(feedback()).toContain('Rossz tő');
  expect(feedback()).not.toContain('Az いい töve');
  api.quitConjQuiz();

  api.setConjInput('build');
  api.practiceConjIds(['かわいい|polneg']);
  const b = st().cur.build;
  expect(b.stems.map(x => x.kana)).toEqual(['かわい']);
  api.conjBuildStem(0); api.conjBuildSuffix(b.suffixes.indexOf('くないです')); api.conjBuildCheck();
  expect(st().answers[0]).toMatchObject({ ok: true, right: 'かわいくないです' });
  api.quitConjQuiz();
}, 60000);
