import { readFileSync } from 'node:fs';
import { checkText } from './lib.mjs';
const base = JSON.parse(readFileSync(new URL('reading/n5-ame-no-hi.json', import.meta.url), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(base));
const yama = () => JSON.parse(readFileSync(new URL('reading/n4-yama-no-ue-no-mise.json', import.meta.url), 'utf8'));
const cases = {
  'elírt olvasat (電車[でんさ])': t => { t.chapters[0].paras[0].w[14] = '電車[でんさ]'; },
  'szint feletti kandzsi (駅 N4 egy N5 szövegben)': t => { t.chapters[0].paras[0].w[10] = '駅[えき]'; },
  'zárójel nélküli kandzsi (雨)': t => { t.chapters[0].paras[0].w[4] = '雨'; },
  'katakana a zárójelben (雨[アメ])': t => { t.chapters[0].paras[0].w[4] = '雨[アメ]'; },
  'ismeretlen szó, szómagyarázat nélkül': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ぴよぴよ'); },
  // a szókincs szintje a leckékből jön (2026-12-13): a はじめて a 7. leckében van, ezért N5; helyette:
  'szint feletti szó (ひっこす, először a 26. leckében)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ひっこす'); },
  'N5 címkés, de csak a Dekiru 2-ben (さる, 38. lecke)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'さる'); },
  'N5 címkés, de leckéhez nincs rendelve (みず)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'みず'); },
  'ismétlődő bekezdés-azonosító': t => { t.chapters[0].paras[1].id = 'p1'; },
  'hiányzó fordítás': t => { t.chapters[0].paras[2].hu = ''; },
  'rossz műfaj': t => { t.type = 'poem'; },
  'túl sok szómagyarázat': t => { t.gloss = { ...t.gloss, かさ: 'esernyő', えき: 'állomás', あさ: 'reggel', まど: 'ablak' }; },
  // a jelentés-ellenőrzés nyomán (2026-12-16): a kana alapú szintellenőrzés ezt átengedné (おく = letesz, 21. lecke)
  'nem tanított jelentés szómagyarázat nélkül (おく, yama)': () => { const t = yama(); delete t.gloss['おく']; return t; }
};
let ok = 0;
for (const [name, fn] of Object.entries(cases)) {
  let t = clone(); t = fn(t) || t;
  const r = checkText(t);
  console.log(`${r.errors.length ? 'jelzi  ' : 'NEM JELZI'}  ${name}${r.errors.length ? ': ' + r.errors[0].slice(0, 90) : ''}`);
  if (r.errors.length) ok++;
}
console.log(`${ok} / ${Object.keys(cases).length} hibát jelzett`);
// Amit NEM szabad jelezni: N4 címkés, de a Dekiru 1-ben tanított szó, és leckére hivatkozó kivétel
const fine = {
  'いっしょに (N4 címke, 5. lecke) N5 szövegben': t => { t.chapters[0].paras[0].w.splice(2, 1, 'いっしょに'); },
  'こたえる (N4 címke, 22. lecke) N5 szövegben': t => { t.chapters[0].paras[0].w.splice(2, 1, ['こたえました', 'こたえる']); },
  'ありがとう (leckére hivatkozó kivétel)': t => { t.chapters[0].paras[0].w.splice(2, 1, 'ありがとう'); }
};
let fineOk = 0;
for (const [name, fn] of Object.entries(fine)) {
  const t = clone(); fn(t);
  const r = checkText(t);
  console.log(`${r.errors.length ? 'TÉVESEN JELZI' : 'nem jelzi'}  ${name}${r.errors.length ? ': ' + r.errors[0].slice(0, 90) : ''}`);
  if (!r.errors.length) fineOk++;
}
console.log(`${fineOk} / ${Object.keys(fine).length} helyes esetet engedett át`);
if (ok !== Object.keys(cases).length || fineOk !== Object.keys(fine).length) process.exitCode = 1;
