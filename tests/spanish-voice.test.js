// A spanyol kiejtés: a Google-hang es-ES kóddal (a rövid „es” amerikai kiejtést ad), a készülék hangja csak spanyolországi lehet.
// A többi nyelv kérése és tartaléka változatlan.
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { bootSpanish } from './harness/spanish.js';
import { FIXED_NOW } from './harness/env.js';

let api, win, audio, spoken, voices = [];
beforeAll(async () => {
  ({ api, win } = await bootSpanish({ cloud: false }));
  spoken = [];
  Object.defineProperty(win, 'speechSynthesis', { configurable: true, value: { speaking: false, pending: false, speak: u => spoken.push(u), cancel: vi.fn(), getVoices: () => voices } });
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  audio = api._getTTSAudio();
  audio.play = () => new Promise(() => {});
  vi.useRealTimers();
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(FIXED_NOW));
}, 60000);
afterEach(() => { spoken.length = 0; });
const silence = () => vi.advanceTimersByTime(api.TTS_START_TIMEOUT_MS * api.TTS_ATTEMPTS);
const voice = (name, lang) => ({ name, lang });

it('a Google-hang spanyolországi, a névelővel és az ékezettel együtt mondja ki a szót; a többi nyelvé változatlan', () => {
  api.setMode('spanish');
  api.speakWord('la habitación');
  const url = new URL(audio.src);
  expect(url.searchParams.get('tl')).toBe('es-ES');
  expect(url.searchParams.get('q')).toBe('la habitación');
  expect(audio.src).not.toContain('ttsspeed');
  expect(api.googleTtsUrl('station', 'en')).toContain('&tl=en&');
  expect(api.googleTtsUrl('állomás', 'hu')).toContain('&tl=hu&');
  expect(api.googleTtsUrl('えき', 'ja')).toContain('&tl=ja&client=gtx&ttsspeed=0.85');
  api.speakWord('szoba', true);
  expect(new URL(audio.src).searchParams.get('tl')).toBe('hu');
});

it('tartaléknak csak az es-ES hang jó: ha csak mexikói van, inkább nem szól, és megírja', () => {
  api.setMode('spanish');
  voices = [voice('Paulina', 'es-MX'), voice('Mónica', 'es-ES'), voice('Samantha', 'en-US')];
  api.speakWord('la casa');
  silence();
  expect(spoken.map(u => [u.text, u.lang, u.voice.name])).toEqual([['la casa', 'es-ES', 'Mónica']]);
  spoken.length = 0;
  voices = [voice('Paulina', 'es-MX'), voice('Samantha', 'en-US')];
  const failed = vi.fn();
  api.speakWord('la casa', false, { onError: failed });
  silence();
  expect(spoken).toEqual([]);
  expect(failed).toHaveBeenCalledTimes(1);
  expect(win.document.getElementById('toast').textContent).toContain('A kiejtés most nem érhető el.');
  const log = api.ttsDiagnostics().join('\n');
  expect(log).toContain('es-ES 0');
  expect(log).toContain('nincs es-ES hang');
  // Üres lista: még tölthet (Android), a nyelv akkor is es-ES
  voices = [];
  api.speakWord('la casa');
  silence();
  expect(spoken.map(u => u.lang)).toEqual(['es-ES']);
});

it('más nyelven a tartalék ugyanaz, mint eddig, és a napló nem említi a spanyolt', () => {
  api.setMode('english');
  voices = [voice('Daniel', 'en-GB')];
  api.speakWord('station');
  silence();
  expect(spoken.map(u => [u.lang, u.voice.name])).toEqual([['en-US', 'Daniel']]);
  expect(api.ttsDiagnostics()[0]).not.toContain('es-ES');
});
