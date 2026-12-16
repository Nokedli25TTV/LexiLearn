// Bekezdésenként: melyik leckéig épít a szöveg (szókincs a leckék szerint, nyelvtan a GRAMMAR listából).
// Csak olvas; a reading/*.json fájlokat nem írja.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { vocabLevel, kanaView, FUNC } from './pilot/lib.mjs';
import { GRAMMAR, grammarOf } from './pilot/qa.mjs';
const D = fileURLToPath(new URL('./pilot/reading/', import.meta.url));
const ids = process.argv.slice(2);
const num = l => (l[0] === 'k' ? { k: +l.slice(1) } : { l: +l.slice(1) });
for (const id of ids) {
  const t = JSON.parse(readFileSync(D + id + '.json', 'utf8'));
  console.log(`\n== ${id}`);
  let tmax = 0;
  for (const c of t.chapters) for (const p of c.paras) {
    const items = [];
    for (const u of p.w) {
      const s = Array.isArray(u) ? u[0] : u;
      if (/^[。、？！「」『』（）]$/.test(s)) continue;
      const lemma = Array.isArray(u) ? u[1] : kanaView(s);
      if (lemma === '#' || FUNC.has(lemma)) continue;
      if (t.gloss?.[s.replace(/\[[^\]]+\]/g, '')] || t.gloss?.[lemma]) continue;
      const v = vocabLevel(lemma);
      if (v) items.push({ what: lemma, lesson: v.lesson });
      else if (!/^[ァ-ヺー]+$/.test(lemma)) items.push({ what: lemma, lesson: '?' });
    }
    for (const g of grammarOf(p.w)) { const G = GRAMMAR.find(x => x.id === g); if (!G) continue; const n = num(G.lesson); items.push({ what: G.name, lesson: n.l ?? `K${n.k}` }); }
    const late = items.filter(x => typeof x.lesson === 'number' && x.lesson >= 15).sort((a, b) => b.lesson - a.lesson);
    const m = Math.max(0, ...items.map(x => (typeof x.lesson === 'number' ? x.lesson : 0)));
    tmax = Math.max(tmax, m);
    console.log(`${c.id}/${p.id}  max ${m}. lecke   ${late.map(x => `${x.what}(${x.lesson})`).join(', ')}${items.some(x => x.lesson === '?' || /^K/.test(x.lesson)) ? '   egyéb: ' + items.filter(x => x.lesson === '?' || /^K/.test(x.lesson)).map(x => `${x.what}(${x.lesson})`).join(', ') : ''}`);
  }
  console.log(`összesen: legkésőbbi lecke ${tmax}`);
}
