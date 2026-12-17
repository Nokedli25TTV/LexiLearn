// LexiLearn – tools/reading-senses.mjs (V13.176, V13.178; a pilot jelentes-szures.mjs-éből)
// Minden olvasmány minden szómagyarázat nélküli tartalmi szava, a szókincs összes jelentésével (kana szerint,
// a lecke számával; [-] = leckéhez nem rendelt). Arra való, hogy kézzel ellenőrizzük: a szöveg azt a jelentést
// használja-e, amelyet a lecke tanít. Új szövegnél ennek átnézése a technikai ellenőrzés kötelező lépése
// (döntés, 2026-12-16); ha egy szó nem tanított jelentésben áll, szómagyarázat kell, és a szó a
// tools/reading-lib.mjs UNTAUGHT_SENSES listájába kerül. Csak olvas.
//
//   node tools/reading-senses.mjs > reading-senses.txt
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUNC, PUNCT, kanaView, kanjiView, surf } from '../js/reading/text.js';
import { ALL_WORDS } from './reading-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const M = new Map();
for (const w of ALL_WORDS) for (const k of (w.kana || '').split('/')) { if (!M.has(k)) M.set(k, []); M.get(k).push(`${w.hu}${w.lesson?.length ? ' [' + Math.min(...w.lesson) + ']' : ' [-]'}`); }

export function senseList(dir = path.join(ROOT, 'reading')) {
  const out = [];
  for (const f of readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
    const t = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    const seen = new Map();
    for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
      const s = surf(u);
      if (PUNCT.test(s)) continue; // V13.178: a „：” és a sortörés is (text.js PUNCT)
      const lemma = Array.isArray(u) ? u[1] : kanaView(s);
      if (lemma === '#' || FUNC.has(lemma)) continue;
      if (t.gloss?.[kanjiView(s)] || t.gloss?.[lemma]) continue;
      const key = kanjiView(s) + '→' + lemma;
      if (!seen.has(key)) seen.set(key, `${c.id}/${p.id}`);
    }
    out.push('', `== ${t.id}`);
    for (const [k, where] of seen) { const lemma = k.split('→')[1]; const ms = [...new Set(M.get(lemma) || ['NINCS'])]; out.push(`${where.padEnd(7)} ${k}  ::  ${ms.join(' | ')}`); }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(senseList().join('\n'));
