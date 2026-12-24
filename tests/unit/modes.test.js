// V13.178: a nyelvek, módok és adatcsoportok központi leírása (js/core/modes.js). Három dolgot őriz: a mentett adat nevei és
// sorrendje nem változhat; az ismeretlen vagy új nyelv sehol nem válik csendben japánná; új nyelvi lista nem kerülhet a leírás mellé.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_MODES, DATA_GROUPS, DEFAULT_MODE, LANG_AREAS, LANG_INFO, MODE_INFO, WORD_MODES, byLang, groupOfLang, groupOfMode, isKnownMode, langInfoOf, langOfMode, modeInfo } from '../../js/core/modes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('a leírás tartalma', () => {
  it('három nyelv és hét terület van, a választó sorrendjében; a spanyol fejlesztés alatt áll', () => {
    expect(Object.keys(LANG_INFO)).toEqual(['english', 'japanese', 'spanish']);
    expect(ALL_MODES).toEqual(['english', 'japanese', 'kanji', 'radicals', 'kana', 'reading', 'spanish']);
    expect(WORD_MODES).toEqual(['english', 'japanese', 'kanji', 'radicals', 'spanish']);
    expect(LANG_AREAS).toEqual({ english: ['english'], japanese: ['japanese', 'kanji', 'radicals', 'kana', 'reading'], spanish: ['spanish'] });
    expect(Object.keys(LANG_INFO).filter(lang => LANG_INFO[lang].preview)).toEqual(['spanish']);
    expect(DEFAULT_MODE).toBe('english');
  });

  it('a mentett adat nevei és a módok sorrendje rögzített', () => {
    expect(DATA_GROUPS).toEqual({
      core: {
        modes: ['english', 'japanese', 'kanji', 'radicals'],
        keys: {
          words: 'lexi_words', stats: 'lexi_stats', playlists: 'lexi_playlists', rev: 'lexi_rev', shared: 'lexi_shared', unsaved: 'lexi_unsaved',
          settings: 'lexi_settings', syncBase: 'lexi_cloudsync_base', syncMeta: 'lexi_cloudsync_meta'
        },
        lock: 'lexi-store', cloudLock: 'lexi-cloud',
        cloud: { manifest: 'v2_manifest', legacy: 'snapshot', prefix: 'v2_' }
      },
      spanish: {
        modes: ['spanish'],
        keys: {
          words: 'lexi_es_words', stats: 'lexi_es_stats', playlists: 'lexi_es_playlists', rev: 'lexi_es_rev', shared: 'lexi_es_shared', unsaved: 'lexi_es_unsaved',
          settings: 'lexi_es_settings', syncBase: 'lexi_es_cloudsync_base', syncMeta: 'lexi_es_cloudsync_meta'
        },
        lock: 'lexi-es-store', cloudLock: 'lexi-es-cloud',
        cloud: { manifest: 'v2_es_manifest', legacy: null, prefix: 'v2_' },
        keepUnknown: true
      }
    });
  });

  it('két adatcsoportnak nincs közös kulcsa, zárja vagy felhődokumentuma', () => {
    const names = Object.values(DATA_GROUPS).flatMap(g => [...Object.values(g.keys), g.lock, g.cloudLock, g.cloud.manifest, ...(g.cloud.legacy ? [g.cloud.legacy] : []), ...g.modes.map(m => g.cloud.prefix + m)]);
    expect(new Set(names).size).toBe(names.length);
  });

  it('minden mód egy adatcsoporthoz tartozik, a nem szavas is a nyelvéhez; ismeretlen névhez nincs csoport', () => {
    expect(Object.fromEntries(ALL_MODES.map(m => [m, groupOfMode(m)]))).toEqual({ english: 'core', japanese: 'core', kanji: 'core', radicals: 'core', kana: 'core', reading: 'core', spanish: 'spanish' });
    expect(Object.keys(LANG_INFO).map(groupOfLang)).toEqual(['core', 'core', 'spanish']);
    for (const x of ['german', '', null, undefined, 'constructor', '__proto__']) expect([groupOfMode(x), groupOfLang(x)]).toEqual([null, null]);
  });

  it('minden szavas mód pontosan egy adatcsoportban van, más mód egyikben sem', () => {
    const grouped = Object.values(DATA_GROUPS).flatMap(g => g.modes);
    expect([...grouped].sort()).toEqual([...WORD_MODES].sort());
  });

  it('minden mód teljes: nyelv, felirat, egység, terület; a szavas módoknál a gyakorlás feliratai is', () => {
    for (const [mode, m] of Object.entries(MODE_INFO)) {
      expect(LANG_INFO, mode).toHaveProperty(m.lang);
      for (const k of ['label', 'unit']) expect(m[k], `${mode}.${k}`).toBeTruthy();
      for (const k of ['name', 'desc', 'glyph']) expect(m.area[k], `${mode}.area.${k}`).toBeTruthy();
      if (m.words) for (const k of ['newItems', 'column', 'ask', 'answer', 'idPrefix']) expect(m[k], `${mode}.${k}`).toBeTruthy();
      if (LANG_INFO[m.lang].lessons) expect(m.lessonName, `${mode}.lessonName`).toBeTruthy();
    }
    for (const [lang, l] of Object.entries(LANG_INFO)) {
      for (const k of ['name', 'adjective', 'desc', 'flag', 'speech', 'levelSystem', 'typeHint']) expect(l[k], `${lang}.${k}`).toBeTruthy();
      expect(l.levels, lang).toContain(l.defaultLevel);
    }
  });
});

describe('ismeretlen mód és nyelv', () => {
  it.each(['german', '', null, undefined, 42, 'constructor', '__proto__', 'toString'])('%s: nincs nyelve, és egyik nyelv ágát sem kapja', mode => {
    expect(isKnownMode(mode)).toBe(false);
    expect(modeInfo(mode)).toBeNull();
    expect(langOfMode(mode)).toBeNull();
    expect(langInfoOf(mode)).toBeNull();
    expect(() => byLang(mode, { english: 1, japanese: 2 })).toThrow(/Nincs ág ehhez a nyelvhez/);
  });

  it('a hiányzó nyelvi ág hiba, a meglévő a módé', () => {
    expect(byLang('kanji', { english: 1, japanese: 2 })).toBe(2);
    expect(byLang('english', { english: 1, japanese: 2 })).toBe(1);
    expect(() => byLang('english', { japanese: 2 })).toThrow(/english/);
    expect(() => byLang('spanish', { english: 1, japanese: 2 })).toThrow(/Nincs ág ehhez a nyelvhez: spanish/); // a spanyol sem kap angol vagy japán működést
  });
});

describe('a kódban nincs másik nyelvi lista és rejtett japán ág', () => {
  const files = dir => readdirSync(path.join(ROOT, dir)).flatMap(name => {
    const rel = `${dir}/${name}`;
    return statSync(path.join(ROOT, rel)).isDirectory() ? files(rel) : name.endsWith('.js') ? [rel] : [];
  });
  const sources = [...files('js'), 'firebase-sync.js'].filter(f => f !== 'js/core/modes.js')
    .map(f => [f, readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')]);
  const hits = re => sources.flatMap(([f, text]) => text.split('\n').filter(line => re.test(line)).map(line => `${f}: ${line.trim().slice(0, 140)}`));

  it('a módok listája csak a leírásban áll', () => {
    // A kételemű lista nem az: a gyakorlástípusok így írják le, melyik módban van hozzájuk tananyag (library/dock.js)
    expect(hits(/\[\s*'english'\s*,\s*'japanese'\s*,/)).toEqual([]);
    expect(hits(/\[\s*'japanese'\s*,\s*'kanji'\s*,\s*'radicals'/)).toEqual([]);
  });

  it('„nem angol, tehát japán” elágazás nincs', () => {
    expect(hits(/!==?\s*'english'/)).toEqual([]);
    expect(hits(/===?\s*'english'\s*\?/)).toEqual([]);
  });

  it('a mentés és a felhő nevei csak a leírásban állnak', () => {
    // A recover.html (az apptól független visszaállító lap) nem tartozik ide: saját listát tart
    expect(hits(/['"`]lexi_(es_)?(words|stats|playlists|rev|shared|unsaved|cloudsync_base|cloudsync_meta)['"`]/)).toEqual([]);
    expect(hits(/['"`](v2_manifest|v2_es_manifest|v2_|snapshot|lexi-cloud|lexi-es-cloud)['"`]/)).toEqual([]);
  });
});
