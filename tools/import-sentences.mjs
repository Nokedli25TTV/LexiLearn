// LexiLearn – tools/import-sentences.mjs (V13.157)
// A Mondat-Mester adata: a NihonCore Mondat-Mester modulja (627 tokenizált mondat N5–N3, 16 partikula, a partikula-
// hibák szabályai), 1:1-ben.
//
//   node tools/import-sentences.mjs <NihonCore js/data/sentences.js> <NihonCore js/data/core.js>
//
// Egyszeri átvétel. A mondatok (NIHONCORE_SENTENCES) a mondat/sentences.json-ba kerülnek (a modul első
// megnyitásakor töltődik be, a service worker verziófüggetlenül tárolja; az URL-ben a tartalom kivonata). Egy mondat:
// { id, level, lesson?, translation, tokens: [{ type: word | particle | verb, jp, romaji, hu?, role?, kana?,
// semantic? }], metadata: { function, form, tense, register } }, változatlanul; a magyar szövegben az egyenes
// idézőjel helyén „…”. A partikulák (NIHONCORE_PARTICLES) és a hibaszabályok (PARTICLE_ERROR_RULES) a
// js/sentence/data.js-be, a mondatok száma szintenként és a kivonat mellé. A szabályok szövegében a <strong>X</strong>
// helyén **X** (a felület maga emeli ki, HTML nélkül). A tipográfia a LexiLearné: a gondolatjel helyén kettőspont
// vagy pontosvessző, „…” idézőjel. Javítás: a と leírása a NihonCore-ban „társalgást jelöl”; itt „társat jelöl”.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_JSON = path.join(ROOT, 'mondat', 'sentences.json');
const OUT_JS = path.join(ROOT, 'js', 'sentence', 'data.js');

const [src, coreSrc] = process.argv.slice(2);
if (!src || !coreSrc) {
  console.error('Használat: node tools/import-sentences.mjs <NihonCore js/data/sentences.js> <NihonCore js/data/core.js>');
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${readFileSync(coreSrc, 'utf8')}\n${readFileSync(src, 'utf8')}
this.S = NIHONCORE_SENTENCES; this.P = NIHONCORE_PARTICLES; this.R = PARTICLE_ERROR_RULES;`, ctx);

// a NihonCore-ban „X" (magyar nyitó, egyenes záró) és "X" is előfordul: előbb az előbbi, aztán a maradék pár
const quotes = s => String(s ?? '').replace(/„([^”"„]*)"/g, '„$1”').replace(/"([^"]*)"/g, '„$1”');
const strong = s => String(s).replace(/<strong>(.*?)<\/strong>/g, '**$1**');

const sentences = ctx.S.map(s => {
  const out = { id: s.id, level: s.level };
  if (s.lesson) out.lesson = s.lesson;
  out.translation = quotes(s.translation);
  out.tokens = s.tokens.map(t => {
    const o = { type: t.type, jp: t.jp, romaji: t.romaji };
    if (t.hu) o.hu = quotes(t.hu);
    if (t.role) o.role = t.role;
    if (t.kana) o.kana = t.kana;
    if (t.semantic) o.semantic = t.semantic;
    return o;
  });
  out.metadata = { function: s.metadata.function, form: s.metadata.form, tense: s.metadata.tense, register: s.metadata.register };
  return out;
});
const ids = new Set(sentences.map(s => s.id));
if (ids.size !== sentences.length) throw new Error('Ismétlődő mondat-azonosító');

const FIX = { to: { hint: 'Társ („X-szel”)', explain: 'társat jelöl („X-szel / -vel együtt”)' } };
const particles = ctx.P.map(p => ({
  id: p.id, jp: p.jp, romaji: p.romaji,
  hint: FIX[p.id]?.hint || quotes(p.hint).replace(/\s+—\s+/g, ': '),
  short: quotes(p.shortPurpose),
  explain: FIX[p.id]?.explain || quotes(p.fullExplain).replace(/"\/"/g, '” / „').replace(/\s+—\s+/g, ': ')
}));
const rules = ctx.R.map(r => {
  const o = { put: r.putParticle };
  if (r.expectedRole) o.role = r.expectedRole;
  if (r.expectedParticle) o.expected = r.expectedParticle;
  if (r.onlyIfVerbContains) o.verbs = [...r.onlyIfVerbContains];
  o.message = strong(r.message).replace(/\s+—\s+/g, '; ');
  return o;
});

const json = `[\n${sentences.map(s => JSON.stringify(s)).join(',\n')}\n]\n`;
const hash = createHash('sha1').update(json).digest('hex').slice(0, 10);
const levels = {};
sentences.forEach(s => { levels[s.level] = (levels[s.level] || 0) + 1; });

mkdirSync(path.dirname(OUT_JSON), { recursive: true });
mkdirSync(path.dirname(OUT_JS), { recursive: true });
writeFileSync(OUT_JSON, json);
const js = `// LexiLearn – sentence/data.js (V13.157)
// A Mondat-Mester adata: a NihonCore Mondat-Mester modulja 1:1-ben (tools/import-sentences.mjs; GENERÁLT FÁJL).
// A ${sentences.length} mondat a mondat/sentences.json-ban (a modul első megnyitásakor töltődik be; az URL-ben a
// kivonat: SENTENCES_HASH). PARTICLES: a tálca ${particles.length} partikulája (id = a token romajija; hint: rövid
// súgó, short: egy szóval, explain: a teljes magyarázat). ERROR_RULES: a partikula-hibák szabályai (put: a rossz
// partikula; role: a hely szerepe; expected: a helyes partikula; verbs: csak ha az ige romajija ezek egyikét
// tartalmazza; message: a magyarázat, **…** = kiemelés).
export const SENTENCES_URL = 'mondat/sentences.json';
export const SENTENCES_HASH = '${hash}';
export const SENTENCE_COUNT = ${sentences.length};
export const SENTENCE_LEVELS = ${JSON.stringify(levels)};

export const PARTICLES = [
${particles.map(p => `  ${JSON.stringify(p)}`).join(',\n')}
];

export const ERROR_RULES = [
${rules.map(r => `  ${JSON.stringify(r)}`).join(',\n')}
];
`;
writeFileSync(OUT_JS, js);
console.log(`${sentences.length} mondat (${Object.entries(levels).map(([k, v]) => `${k}: ${v}`).join(', ')}), ${particles.length} partikula, ${rules.length} szabály → ${path.relative(ROOT, OUT_JSON)} (${hash}), ${path.relative(ROOT, OUT_JS)}`);
