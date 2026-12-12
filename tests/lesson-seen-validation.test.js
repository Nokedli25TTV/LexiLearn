// V13.173 javítás (regresszió): a visszaolvasott lapkövetés (lexi_course_seen_v1) csak a lecke mostani, valódi
// lapkulcsaival érvényes. Egy formailag rendben lévő, a mostani kivonattal mentett bejegyzés sem fogadható el, ha
// olyan kulcsot tartalmaz, ami nem a lecke lapja („madeup”, „rule:99”, az előkészítő lecke nem létező „quick:2”-je),
// vagy ha a lapszáma nem a leckéé. Ilyen bejegyzésből nem lehet teljesített tananyag: sem az állapotban, sem a
// „Tananyag folytatása” helyében, sem az olvasó javító írásában (a szinkronizált courseContent nem íródik, küldetés és
// értesítő sincs). A firstUnseenLap is csak érvényes lapkövetésből dolgozik. Ha az index lapjai hiányoznak vagy
// hibásak, a lapkövetés semmit nem fogad el és nem ír.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootApp } from './harness/boot.js';
import { courseReady } from './harness/course.js';
import { FIXED_NOW } from './harness/env.js';

const SEEN = 'lexi_course_seen_v1';
const seenRaw = () => JSON.parse(localStorage.getItem(SEEN) || '{}');
const putSeen = o => localStorage.setItem(SEEN, JSON.stringify(o));
const OLD_DAY = '2026-09-01';

let api, win, doc, gs;
beforeAll(async () => {
  ({ api, win } = await bootApp());
  doc = win.document;
  win.speechSynthesis = { speak: () => {}, cancel: () => {}, speaking: false, pending: false, getVoices: () => [] };
}, 30000);
beforeEach(() => {
  vi.setSystemTime(new Date(FIXED_NOW));
  api.setMode('japanese');
  api.closeGrammar();
  gs = win.appData.japanese.globalStats;
  delete gs.courseRounds; delete gs.courseContent; delete gs.grammarRead;
  localStorage.removeItem(SEEN);
});

describe('a lapkövetés csak a lecke valódi lapjait fogadja el', () => {
  it('formailag érvényes, de nem létező lapkulcs: nincs teljesített tananyag, a bejegyzés hiányzónak számít', () => {
    const h = api.courseMeta(4).h;
    const laps = api.courseMeta(4).laps;
    const n = laps.length;
    const fakes = [
      ['csak egy kitalált kulcs, a lapszám hozzá igazítva', { h, n: 1, s: ['madeup'], d: OLD_DAY }],
      ['nem létező szerkezet', { h, n: 1, s: ['rule:99'], d: OLD_DAY }],
      ['valódi kulcs, de nem a lecke lapszáma', { h, n: 1, s: ['overview'], d: OLD_DAY }],
      ['a lecke lapszáma, egy lap kitalált kulcsra cserélve', { h, n, s: [...laps.slice(0, -1), 'rule:99'], d: OLD_DAY }],
      ['a lecke lapszáma, kitalált kulccsal a végén', { h, n, s: laps.map(x => (x === 'glance' ? 'madeup' : x)), d: OLD_DAY }],
      ['minden valódi lap és egy kitalált is', { h, n: n + 1, s: [...laps, 'madeup'], d: OLD_DAY }],
      ['részleges haladás kitalált kulccsal', { h, n, s: ['overview', 'madeup'] }],
      ['a gyors kérdés nem létező szerkezethez', { h, n, s: ['overview', 'quick:99'] }]
    ];
    for (const [name, entry] of fakes) {
      putSeen({ l4: entry });
      expect(api.courseSeenEntry('l4'), name).toBeNull();
      const st = api.lessonStatus(4);
      expect(st.content, name).toEqual({ done: false, date: null, seen: null, total: null });
      expect(api.lessonNextStep(st).label, name).toBe('A tananyag elolvasása');
      // a Tananyag folytatása a lecke első lapjára visz, nem tekinti a leckét kész vagy részben látottnak
      expect(api.firstUnseenLap(4, laps), name).toBe('overview');
      expect(api.firstUnseenLap(4), name).toBe('overview');
    }

    // Az előkészítő lecke 3. szerkezetéhez nincs gyors kérdés: a „quick:2” formailag jó, de nem a lecke lapja
    const l0 = api.courseMeta('l0');
    expect(l0.laps).not.toContain('quick:2');
    putSeen({ l0: { h: l0.h, n: l0.laps.length, s: [...l0.laps.slice(0, -1), 'quick:2'], d: OLD_DAY } });
    expect(api.courseSeenEntry('l0')).toBeNull();
    expect(api.lessonStatus('l0').content.done).toBe(false);

    // Ellenpróba: a lecke valódi lapjaival ugyanez érvényes (részben és teljesen)
    putSeen({ l4: { h, n, s: laps.slice(0, 3) } });
    expect(api.lessonStatus(4).content).toEqual({ done: false, date: null, seen: 3, total: n });
    expect(api.firstUnseenLap(4, laps)).toBe(laps[3]);
    putSeen({ l4: { h, n, s: [...laps].reverse(), d: OLD_DAY } }); // bármilyen sorrendben
    expect(api.lessonStatus(4).content).toEqual({ done: true, date: OLD_DAY, seen: n, total: n });
    expect(api.firstUnseenLap(4, laps)).toBeNull();
  });

  it('a lapkövetés írása: a hamis bejegyzés nem teljesít, kikerül a tárból; más lapsorral nem ír és nem számol', () => {
    const h = api.courseMeta(4).h;
    const laps = api.courseMeta(4).laps;
    putSeen({ l4: { h, n: 1, s: ['madeup'], d: OLD_DAY } });
    // a régi kódban itt „már teljesített” válasz jött (és ebből íródott volna a szinkronizált nap)
    expect(api.noteLapSeen(4, 'overview', laps)).toEqual({ seen: 1, total: laps.length, done: false, date: null, now: false });
    expect(seenRaw().l4).toEqual({ h, n: laps.length, s: ['overview'] });

    // részleges hamis bejegyzés: a kitalált kulcs nem marad meg, csak az érvényes lap
    putSeen({ l4: { h, n: laps.length, s: ['overview', 'rule:99'] } });
    expect(api.noteLapSeen(4, 'dialogue', laps)).toMatchObject({ seen: 1, done: false });
    expect(seenRaw().l4.s).toEqual(['dialogue']);

    // nem a lecke lapja, illetve az olvasó lapsora nem a leckéé: nem ír, nem számol
    localStorage.removeItem(SEEN);
    expect(api.noteLapSeen(4, 'madeup', laps)).toBeNull();
    expect(api.noteLapSeen(4, 'rule:99', laps)).toBeNull();
    expect(api.noteLapSeen(4, 'overview', [...laps, 'madeup'])).toBeNull();
    expect(api.noteLapSeen(4, 'overview', laps.slice(1))).toBeNull();
    expect(api.firstUnseenLap(4, ['madeup'])).toBeNull();
    expect(localStorage.getItem(SEEN)).toBeNull();
  });

  it('az olvasóban: a hamis „kész” bejegyzésből nem lesz szinkronizált teljesítés, küldetés és értesítő sem', async () => {
    const meta = api.courseMeta(1);
    const progress = () => JSON.stringify(win.appData.japanese.dailyQuests || null);
    putSeen({ l1: { h: meta.h, n: 1, s: ['madeup'], d: OLD_DAY } });
    const quests = progress();
    api.showScreen('grammar');
    await api.openGrammar(1);
    expect((await courseReady(api)).state).toBe('ready');
    expect(api.grammarReaderState().laps[api.grammarStepIndex()].id).toBe('overview');
    // az első lap után: egy lap látott, a tananyag nincs kész, a szinkronizált nap nem íródott
    expect(gs.courseContent?.l1).toBeUndefined();
    expect(gs.grammarRead?.['1']).toBeUndefined();
    expect(doc.getElementById('toast').textContent).not.toContain('Tananyag teljesítve');
    expect(progress()).toBe(quests);
    expect(api.lessonStatus(1).content).toEqual({ done: false, date: null, seen: 1, total: meta.laps.length });
    expect(seenRaw().l1).toEqual({ h: meta.h, n: meta.laps.length, s: ['overview'] });
    // az Ellenőrizd magad lapon a Tananyag folytatása a második lapra visz
    await api.openGrammar(1, 'rounds');
    const go = doc.querySelector('#gr-slot .ls-go');
    expect(go.textContent.trim()).toBe(`Tananyag folytatása · 1 / ${meta.laps.length} lap`);
    expect(go.getAttribute('onclick')).toBe(`grammarGo(${api.grammarReaderState().laps.findIndex(l => l.id === meta.laps[1])})`);
    api.closeGrammar();
  });

  it('ha az index lapjai hiányoznak vagy hibásak, a lapkövetés semmit nem fogad el és nem ír', () => {
    const meta = api.courseMeta(4);
    const laps = meta.laps;
    putSeen({ l4: { h: meta.h, n: laps.length, s: laps, d: OLD_DAY } });
    expect(api.lessonStatus(4).content.done).toBe(true);
    try {
      for (const broken of [undefined, [], ['overview', 'overview'], ['<b>'], 'overview']) {
        meta.laps = broken;
        expect(api.courseLapIdsOf('l4')).toBeNull();
        expect(api.courseSeenEntry('l4')).toBeNull();
        expect(api.lessonStatus(4).content.done).toBe(false);
        expect(api.firstUnseenLap(4)).toBeNull();
        expect(api.noteLapSeen(4, 'overview', laps)).toBeNull();
      }
      expect(seenRaw().l4.d).toBe(OLD_DAY); // a tárhoz nem nyúlt
    } finally {
      meta.laps = laps;
    }
    expect(api.lessonStatus(4).content.done).toBe(true);
  });
});
