// A spanyol adatcsoport tesztjeinek közös részei. Az 1b fázisban még nincs spanyol szó az appban, ezért a haladás itt keletkezik,
// pontosan olyan alakban, ahogy az app a többi nyelvét tárolja.
import { bootApp } from './boot.js';
import { createFakeFirestore } from '../fakes/firestore.js';

export const wait = ms => new Promise(r => setTimeout(r, ms));
export const until = async (check, ms = 9000) => { for (let t = 0; t < ms; t += 25) { if (await check()) return true; await wait(25); } return false; };
export const switchOn = () => localStorage.setItem('lexi_preview_spanish', '1');
export const modeNow = async () => (await import('../../js/core/state.js')).currentMode; // az api a betöltéskori értéket adná
export const copy = v => JSON.parse(JSON.stringify(v));

// Egy szó haladással; built: beépített (a következő fázis szavai ilyenek lesznek)
export const esWord = (en, ok = 1, { built = false, at = 1790000000000, ...more } = {}) => ({
  id: `${built ? 'es' : 'es_man'}_${en}`, en, hu: `${en} (jelentés)`, tags: [], diff: 'A1', ...(built ? { source: 'data_js', lesson: 1 } : {}), bookmarked: false,
  stats: { streak: ok, totalCorrect: ok, totalWrong: 0, lastAttempt: at, introducedAt: '2026-09-28' }, ...more
});
export const esStats = (day = '2026-09-28', a = 4) => ({ totalSessions: 1, totalCorrect: a, totalWrong: 0, sessionHistory: [], studyDays: { [day]: true }, recordStreak: 1, daily: { [day]: { a, c: a, k: 0, g: 0, s: 60 } } });

// Minden spanyol nyom a helyi tárakban és a felhőben
export const esKeys = win => [...Object.keys(win.localforage.__dump()), ...Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))].filter(k => k.includes('_es_')).sort();
export const esDocs = f => [...f.docs.keys()].map(k => k.split('/').at(-1)).filter(k => k.includes('_es_') || k.includes('spanish')).sort();
export const coreKeys = win => Object.fromEntries(Object.entries(win.localforage.__dump()).filter(([k]) => !k.includes('_es_') && k !== 'lexi_profiles').map(([k, v]) => [k, JSON.stringify(v)]));
export const coreDocs = f => Object.fromEntries([...f.docs].filter(([k]) => !k.includes('_es_') && !k.includes('spanish')).map(([k, v]) => [k, JSON.stringify(v)]));

export async function bootSpanish({ on = true, before = null, cloud = true } = {}) {
  const f = createFakeFirestore();
  globalThis.__fakeFirestore = f;
  const { api, win } = await bootApp({ before: async w => { if (on) switchOn(); if (before) await before(w); } });
  if (cloud) await import('../../firebase-sync.js');
  return { api, win, f, es: win.appData.spanish };
}
// Egy másik eszköz ugyanazzal a fiókkal, a mai felhőtár-kóddal
export const device = (api, f, group = 'spanish', name = 'telefon') => api.createCloudStore({ ...f, uid: 'u1', device: name, group: api.DATA_GROUPS[group] });
export const loadFrom = async store => (await store.load({ firstOnThisDevice: false })).snap;
