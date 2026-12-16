// Minden tartalmi szó a hat szövegben: a szókincs összes jelentése a kana alapján (lecke, magyar jelentés).
// Arra való, hogy kézzel ellenőrizzük: a szöveg azt a jelentést használja-e, amelyet a lecke tanít.
// Csak olvas.
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { kanaView, kanjiView, FUNC } from './pilot/lib.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)); // a LexiLearn repó gyökere
const ctx = {}; vm.createContext(ctx);
let src = '';
for (const f of ['japanese_words.js', 'dekiru.js', 'dekiru2.js', 'jlpt_n3_words.js']) src += readFileSync(ROOT + f, 'utf8') + '\n';
src += ';this.ALL=[...JAPANESE_WORDS,...N3_WORDS,...DEKIRU_2_WORDS];for(let i=1;i<=60;i++){try{this.ALL.push(...eval("DEKIRU_L"+i))}catch(e){}}';
vm.runInContext(src, ctx);
const M = new Map();
for (const w of ctx.ALL) for (const k of (w.kana || '').split('/')) { if (!M.has(k)) M.set(k, []); M.get(k).push(`${w.hu}${w.lesson?.length ? ' [' + Math.min(...w.lesson) + ']' : ' [-]'}`); }
const D = fileURLToPath(new URL('./pilot/reading/', import.meta.url));
for (const f of readdirSync(D).sort()) {
  const t = JSON.parse(readFileSync(D + f, 'utf8'));
  const seen = new Map();
  for (const c of t.chapters) for (const p of c.paras) for (const u of p.w) {
    const s = Array.isArray(u) ? u[0] : u;
    if (/^[。、？！「」『』（）]$/.test(s)) continue;
    const lemma = Array.isArray(u) ? u[1] : kanaView(s);
    if (lemma === '#' || FUNC.has(lemma)) continue;
    if (t.gloss?.[kanjiView(s)] || t.gloss?.[lemma]) continue;
    const key = kanjiView(s) + '→' + lemma;
    if (!seen.has(key)) seen.set(key, `${c.id}/${p.id}`);
  }
  console.log(`\n== ${t.id}`);
  for (const [k, where] of seen) { const lemma = k.split('→')[1]; const ms = [...new Set(M.get(lemma) || ['NINCS'])]; console.log(`${where.padEnd(7)} ${k}  ::  ${ms.join(' | ')}`); }
}
