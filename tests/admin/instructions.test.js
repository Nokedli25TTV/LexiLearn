// Az MI-eszközök szabályfájljai (CLAUDE.md, AGENTS.md, .claude/rules/*.md): rövidek maradnak, minden hivatkozásuk él, és a terület
// fájljaihoz tényleg a hozzájuk tartozó szabály töltődik be. Ha egy fájl, fejezet, parancs vagy függvény neve megváltozik, ez a
// teszt jelzi, hogy a szabály elavult. A paths minták jelentése: https://code.claude.com/docs/en/memory
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ROOT } from '../../tools/admin-git.mjs';

const read = f => readFileSync(ROOT + f, 'utf8');
const files = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
const MAIN = 'CLAUDE.md', AGENTS = 'AGENTS.md', DIR = '.claude/rules/', RULES = files.filter(f => f.startsWith(DIR) && f.endsWith('.md'));
const ALWAYS = ['release.md', 'security.md'];          // paths nélkül: minden munkánál betöltődnek
const OUTSIDE = ['Co-Authored-By'];                      // nem a mi kódunk neve
const LOCAL = ['admin/data/github.json', 'admin/export/', 'olvasmanyok-2/src']; // helyben keletkeznek, nincsenek a tárolóban

// Perjel nélkül bármelyik mappában illeszkedik, perjellel a gyökértől számít
function globRe(glob) {
  const anchored = glob.replace(/\/$/, '').includes('/');
  const body = glob.replace(/^\//, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\/|\*\*|\*/g, m => (m === '**/' ? '(?:.*/)?' : m === '**' ? '.*' : '[^/]*'));
  return new RegExp(`^${anchored ? '' : '(?:.*/)?'}${body}$`);
}

function parseRule(text) {
  const head = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!head) return { paths: null, body: text };
  const [first, ...rest] = head[1].split('\n'), paths = rest.map(l => /^ {2}- "([^"]+)"$/.exec(l)?.[1]);
  if (first !== 'paths:' || !paths.length || paths.includes(undefined)) throw new Error(`hibás fejléc: ${head[1]}`);
  return { paths, body: text.slice(head[0].length) };
}

const code = [...files.filter(f => /^(js|tools|admin\/js|admin\/data|tests\/harness|tests\/grammar-n3)/.test(f)), 'sw.js', 'firebase-sync.js', 'style.css'].map(read).join('\n');
const scripts = JSON.parse(read('package.json')).scripts;
const headings = file => read(file).split('\n').filter(l => /^#{1,4} /.test(l));

// Ami a szövegben nem él: hiányzó fájl vagy minta, ismeretlen npm-parancs, megszűnt fejezet, megszűnt név, betöltő @hivatkozás
function deadLinks(text) {
  const out = [], flat = text.replace(/\s*\n\s*/g, ' ');
  const blocks = [...text.matchAll(/```\w*\n([\s\S]*?)```/g)].map(m => m[1].replace(/#.*$/gm, '')), prose = text.replace(/```[\s\S]*?```/g, '');
  const spans = [...prose.matchAll(/`([^`\n]+)`/g)].map(m => m[1]);
  for (const s of [...blocks, ...spans]) {
    for (const [, name] of s.matchAll(/npm run ([\w:-]+)/g)) if (!scripts[name]) out.push(`npm run ${name}`);
    for (const raw of s.split(/\s+/)) {
      const word = raw.replace(/[,;]$/, '');
      if (LOCAL.includes(word) || /[…<>$'"(){}=:]/.test(word)) continue;
      if (/^\.?[\w-]+(\/[\w.*-]+)*\/?$/.test(word) && (word.includes('/') || /\.(m?js|json|md|html|css|rules|txt|yml)$/.test(word))) {
        const re = globRe(word.endsWith('/') ? word + '**' : word);
        if (!files.some(f => re.test(f) || f.startsWith(word + '/'))) out.push(word);
      }
    }
  }
  for (const s of spans) {
    const name = /^(?:--)?([A-Za-z_][\w.-]*\w)(?:\(\))?$/.exec(s)?.[1];
    if (name && !/[/]|\.(m?js|json|md|html|css|rules|txt)$/.test(s) && /[A-Z_]|\(\)$|^--/.test(s) && !OUTSIDE.includes(name) && !code.includes(name)) out.push(s);
  }
  for (const [, file, list] of flat.matchAll(/`(docs\/[\w-]+\.md)` → ((?:„[^”]+”(?:, | és )?)+)/g)) {
    for (const [, title] of list.matchAll(/„([^”]+)”/g)) if (!files.includes(file) || !headings(file).some(h => h.includes(title))) out.push(`${file} → ${title}`);
  }
  for (const [, ref] of prose.replace(/`[^`\n]*`/g, '').matchAll(/(?:^|\s)(@[\w~./-]+)/gm)) if (ref !== `@${AGENTS}`) out.push(ref); // az egyetlen megengedett betöltő hivatkozás
  return out;
}

const rules = Object.fromEntries(RULES.map(f => [f.slice(DIR.length), parseRule(read(f))]));
const loadedFor = file => Object.keys(rules).filter(n => rules[n].paths?.some(p => globRe(p).test(file))).sort();

describe('CLAUDE.md: a rövid belépési pont', () => {
  const text = read(MAIN), lines = t => t.split('\n').length;
  it('a kötelező fejléccel kezdődik', () => {
    expect(text.startsWith('# CLAUDE.md\n\nThis file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.\n')).toBe(true);
  });
  it('ami minden munkánál betöltődik, együtt is legfeljebb 200 sor és 16 KB', () => {
    const all = [text, read(AGENTS), ...ALWAYS.map(n => rules[n].body)];
    expect(all.reduce((n, t) => n + lines(t), 0)).toBeLessThanOrEqual(200);
    expect(all.reduce((n, t) => n + Buffer.byteLength(t), 0)).toBeLessThanOrEqual(16384);
  });
  it('az AGENTS.md-t külön sorban álló hivatkozással tölti be', () => { expect(text.split('\n').filter(l => l.includes('@'))).toEqual([`@${AGENTS}`]); });
  it('minden szabályfájlt megnevez', () => { for (const f of RULES) expect(text).toContain(`\`${f}\``); });
});

describe('AGENTS.md: ki mit tehet, és mi számít jóváhagyásnak', () => {
  const text = read(AGENTS), part = title => text.split(/^## /m).find(p => p.startsWith(title)) || '';
  it('a ChatGPT csak olvashat, és nem írhat jóváhagyást', () => {
    expect(part('ChatGPT')).toMatch(/^ChatGPT: csak olvasás\n/);
    for (const s of ['Nem hozhat létre, nem módosíthat és nem törölhet', 'Nem készíthet', 'Nem rögzíthet jóváhagyást', 'ami nem olvasás, az tilos']) expect(part('ChatGPT')).toContain(s);
  });
  it('a Claude Code a main ághoz, a release ághoz és a fejlesztéshez külön engedélyt kér', () => {
    for (const s of ['kifejezetten engedélyezett feladatokat', 'kifejezett előkészítési engedéllyel', 'külön, konkrét kiadási jóváhagyással', 'nem feltételezhet és nem találhat ki']) expect(part('Claude Code')).toContain(s);
  });
  it('a három engedély külön áll, és a jóváhagyás pontos commitra szól', () => {
    expect([...part('Jóváhagyás').matchAll(/^\| ([^|]+) \| [^|]+ \| [^|]+ \|$/gm)].map(m => m[1])).toEqual(['Fajta', 'Fejlesztési engedély', 'Release-előkészítési engedély', 'Élesítési jóváhagyás']);
    expect(part('Jóváhagyás')).toContain('mindig pontos commitra és konkrét műveletre');
  });
  it('a közös szabályokra hivatkozik, és a többi fájl sem mond mást a spanyolról és a pilotról', () => {
    for (const f of ['CLAUDE.md', '.claude/rules/release.md', '.claude/rules/security.md']) expect(text).toContain(f);
    expect(read(DIR + 'release.md')).toMatch(/a spanyol és a `pilot-v178\/` a felhasználó külön engedélyéig/);
  });
});

describe('.claude/rules', () => {
  it('a biztonsági és a kiadási szabály mindig érvényes, a többi útvonalhoz kötött', () => {
    expect(Object.keys(rules).filter(n => !rules[n].paths).sort()).toEqual(ALWAYS);
  });
  it('minden minta illeszkedik legalább egy létező fájlra, és egyik szabály sem hosszabb 70 sornál', () => {
    for (const [name, { paths, body }] of Object.entries(rules)) {
      expect(body.split('\n').length, name).toBeLessThanOrEqual(70);
      for (const p of paths || []) expect(files.some(f => globRe(p).test(f)), `${name}: ${p}`).toBe(true);
    }
  });
  it.each([
    ['js/srs/fsrs.js', ['architecture.md', 'vocabulary.md']],
    ['js/core/merge.js', ['architecture.md', 'data-sync.md']],
    ['js/core/storage.js', ['architecture.md', 'data-sync.md', 'vocabulary.md']],
    ['firebase-sync.js', ['architecture.md', 'data-sync.md']],
    ['firestore.rules', ['data-sync.md']],
    ['style.css', ['frontend.md']],
    ['js/stats/view.js', ['architecture.md', 'frontend.md']],
    ['js/kana/data.js', ['architecture.md']],
    ['js/conj/engine.js', ['architecture.md', 'grammar.md']],
    ['js/exam/practice.js', ['architecture.md', 'frontend.md', 'grammar.md']],
    ['js/reading/words.js', ['architecture.md', 'frontend.md', 'reading.md']],
    ['js/spanish/modules.js', ['architecture.md', 'frontend.md', 'spanish.md']],
    ['data.js', ['vocabulary.md']],
    ['jlpt_n3_words.js', ['vocabulary.md']],
    ['grammar_n3.js', ['grammar.md']],
    ['course/l12.json', ['grammar.md']],
    ['reading-src/extra/1-n5-ame.txt', ['reading.md']],
    ['pilot-v178/KEZDES.md', ['reading.md']],
    ['es-src/verbs.json', ['spanish.md']],
    ['tests/review.test.js', ['testing.md']],
    ['tests/admin/guard.test.js', ['registry.md', 'testing.md']],
    ['admin/data/tasks.json', ['registry.md']],
    ['admin/js/tasks.js', ['frontend.md', 'registry.md']],
    ['tools/release-guard.mjs', ['registry.md']],
    ['README.md', []]
  ])('%s: %j', (file, expected) => {
    expect(files).toContain(file);
    expect(loadedFor(file)).toEqual(expected);
  });
  it('a szabályfájlok a fejlesztői eszközhöz tartoznak, ezért kiadásba nem kerülnek', () => {
    const tool = JSON.parse(read('admin/data/projects.json')).find(p => p.id === 'eszkoz');
    expect(tool.releasable).toBe(false);
    for (const f of [MAIN, AGENTS, ...RULES]) expect(tool.paths.some(p => new RegExp(p).test(f)), f).toBe(true);
  });
  it('az app minden kódfájljához tartozik szabály', () => {
    expect(files.filter(f => /^(js|admin|tools|tests)\/.+\.m?js$|^[\w-]+\.(js|html|css)$/.test(f) && !loadedFor(f).length)).toEqual([]);
  });
});

describe('a hivatkozások és az ismétlések', () => {
  it.each([MAIN, AGENTS, ...RULES])('%s: minden megnevezett fájl, parancs, fejezet és függvény létezik', f => { expect(deadLinks(read(f))).toEqual([]); });
  it('a próba észreveszi az elavult hivatkozást', () => {
    expect(deadLinks('Lásd `js/nincs/ilyen.js`, `npm run nincsilyen`, `nemLetezoNev()`, `docs/BIZTONSAG.md` → „Nincs ilyen fejezet”, @docs/BIZTONSAG.md'))
      .toEqual(['js/nincs/ilyen.js', 'npm run nincsilyen', 'nemLetezoNev()', 'docs/BIZTONSAG.md → Nincs ilyen fejezet', '@docs/BIZTONSAG.md']);
  });
  it('ugyanaz a mondat nem áll két fájlban, és személyes cím egyikben sincs', () => {
    const seen = new Map();
    for (const f of [MAIN, AGENTS, ...RULES]) {
      const text = parseRule(read(f)).body;
      expect(text, f).not.toMatch(/[\w.+-]+@[\w-]+\.\w{2,}/);
      for (const s of text.replace(/\s+/g, ' ').split(/(?<=[.:;])\s/).filter(x => x.length > 45)) {
        expect(seen.get(s), `${f}: ${s}`).toBeUndefined();
        seen.set(s, f);
      }
    }
  });
});
