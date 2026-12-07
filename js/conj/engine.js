// LexiLearn – conj/engine.js (V13.145, V13.150)
// A ragozás-gyakorló motorja (tiszta, DOM nélkül). A szó csoportja a szómagyarázat szófajából jön
// (word_notes.js pos: „u-ige (1. csoport)”, „ru-ige (2. csoport)”, „rendhagyó ige (3. csoport), する-ige”,
// „i-melléknév”, „na-melléknév”), a ragozás szabályból készül, kanával. A kivételek: いく (いって), ある
// (ない), az udvarias igék (いらっしゃる → いらっしゃいます), する / くる, いい (よくない).
// Minden alakhoz rövid magyarázat (melyik szabály), és választós módhoz csapdák: a másik csoport
// szabályával vagy rossz て-hangváltozással képzett alakok.
// V13.150 (a NihonCore Ragozójából): műveltető-szenvedő alak (a rövid ～される is jó), az alak bontása tőre és
// toldalékra (split: a súgóhoz és az Építéshez), az Építés lehetőségei (a tő a godan sorai közül, a toldalék
// egy kis készletből), és a hibás válasz felismerése (diagnose: másik alak, csoport-tévesztés, ál-ru-ige,
// rendhagyó て-alak, hiányzó kis っ vagy zöngésítés, rossz tő, rossz toldalék, elírás), jelenként eltéréssel.

const A = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' };
const I = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
const E = { う: 'え', く: 'け', ぐ: 'げ', す: 'せ', つ: 'て', ぬ: 'ね', ぶ: 'べ', む: 'め', る: 'れ' };
const O = { う: 'お', く: 'こ', ぐ: 'ご', す: 'そ', つ: 'と', ぬ: 'の', ぶ: 'ぼ', む: 'も', る: 'ろ' };
const TE = { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' };
const TE_GROUP = { う: 'う, つ, る → って', つ: 'う, つ, る → って', る: 'う, つ, る → って', む: 'む, ぶ, ぬ → んで', ぶ: 'む, ぶ, ぬ → んで', ぬ: 'む, ぶ, ぬ → んで', く: 'く → いて', ぐ: 'ぐ → いで', す: 'す → して' };

// Az alakok; group: a képernyő csoportja (egy választó egy csoportot kapcsol), lesson: a Dekiru-lecke,
// ahol először szerepel
const VERB_FORMS = {
  masu: { label: 'ます-alak', group: 'polite' },
  masen: { label: 'ません (tagadó)', group: 'polite' },
  mashita: { label: 'ました (múlt)', group: 'polite' },
  masendeshita: { label: 'ませんでした (múlt tagadó)', group: 'polite' },
  te: { label: 'て-alak', group: 'te' },
  nai: { label: 'ない-alak (tagadó)', group: 'plain' },
  ta: { label: 'た-alak (múlt)', group: 'plain' },
  nakatta: { label: 'なかった (múlt tagadó)', group: 'plain' },
  tai: { label: 'たい (akarás)', group: 'tai' },
  vol: { label: 'szándékos (～よう)', group: 'vol' },
  pot: { label: 'lehetőség (～られる / ～える)', group: 'pot' },
  ba: { label: 'feltételes (～ば)', group: 'ba' },
  pass: { label: 'szenvedő (～れる / ～られる)', group: 'pass' },
  imp: { label: 'parancsoló', group: 'imp' },
  caus: { label: 'műveltető (～せる / ～させる)', group: 'caus' },
  causpass: { label: 'műveltető-szenvedő (～させられる)', group: 'causpass' }
};
const ADJ_FORMS = {
  neg: { label: 'tagadó', group: 'adj' },
  past: { label: 'múlt', group: 'adj' },
  pastneg: { label: 'múlt tagadó', group: 'adj' },
  te: { label: 'て-alak (összekötő)', group: 'adj' }
};
const GROUPS = [
  { key: 'polite', name: 'Udvarias', sub: 'ます, ません, ました, ませんでした', lesson: 5 },
  { key: 'adj', name: 'Melléknevek', sub: 'tagadó, múlt, összekötő', lesson: 9 },
  { key: 'te', name: 'て-alak', sub: 'たべて, かいて, よんで', lesson: 9 },
  { key: 'plain', name: 'Egyszerű', sub: 'ない, た, なかった', lesson: 11 },
  { key: 'tai', name: 'Akarás', sub: '～たい', lesson: 8 },
  { key: 'vol', name: 'Szándékos', sub: '～よう, ～おう', lesson: 26 },
  { key: 'pot', name: 'Lehetőség', sub: '～られる, ～える', lesson: 27 },
  { key: 'ba', name: 'Feltételes', sub: '～ば', lesson: 28 },
  { key: 'pass', name: 'Szenvedő', sub: '～れる, ～られる', lesson: 36 },
  { key: 'imp', name: 'Parancsoló', sub: 'かけ, たべろ, しろ', lesson: 43 },
  { key: 'caus', name: 'Műveltető', sub: '～せる, ～させる', lesson: 45 },
  { key: 'causpass', name: 'Műveltető-szenvedő', sub: '～せられる, ～させられる', lesson: 47 }
];
GROUPS.sort((a, b) => a.lesson - b.lesson);

// A szótári bejegyzésből a ragozandó tő: a zárójeles környezet (〔めがねを〕はずす) leválik, a na-melléknév
// (な) jele elmarad, a kettős alakból (いい/よい) az első; a toldalék-bejegyzés (～すぎる) nem ragozható
function conjBase(entry) {
  let s = String(entry || '').trim();
  if (/^[～~]/.test(s)) return null;
  s = s.split('/')[0].trim();
  let context = '';
  const m = s.match(/^[(（]([^)）]*)[)）]s*(.+)$/);
  if (m) { context = m[1]; s = m[2]; }
  s = s.replace(/[(（]な[)）]$/, '');
  if (!/^[ぁ-ゖァ-ヶー]+$/.test(s)) return null;
  return { base: s, context };
}

// A szó ragozási osztálya a szófajból (és a kanából); null: nem ragozzuk
function classify(kana, pos) {
  const p = String(pos || '');
  if (!p || /\//.test(p)) return null; // kétféle csoport (きる: felvesz / vág)
  if (/i-melléknév/.test(p) && kana.endsWith('い')) return 'iadj';
  if (/na-melléknév/.test(p)) return 'naadj';
  if (/rendhagyó ige/.test(p)) {
    if (kana.endsWith('する')) return 'suru';
    if (kana.endsWith('くる')) return 'kuru';
    return null;
  }
  if (/ru-ige/.test(p) && kana.endsWith('る')) return 'ru';
  if (/u-ige/.test(p) && I[kana.slice(-1)]) {
    if (/rendhagyó ます-alakkal/.test(p)) return 'honor';
    if (/mint az いく/.test(p) || kana === 'いく' || /[てで]いく$/.test(kana)) return 'iku';
    return 'u';
  }
  return null;
}
const isAdj = cls => cls === 'iadj' || cls === 'naadj';
const formsFor = cls => (isAdj(cls) ? ADJ_FORMS : VERB_FORMS);

// Állapotot jelentő igék és az udvarias igék: nincs akaró, szándékos, lehetőség, szenvedő, műveltető
// (és a létigéknek parancsoló) alakjuk; ezeket nem kérdezzük
const STATIVE = new Set(['ある', 'できる', 'わかる', 'みえる', 'きこえる', 'いる']);
const LIMITED = ['masu', 'masen', 'mashita', 'masendeshita', 'te', 'nai', 'ta', 'nakatta', 'ba'];
function allowedForms(kana, cls) {
  if (!cls) return [];
  if (isAdj(cls)) return Object.keys(ADJ_FORMS);
  if (kana === 'いる' && cls === 'ru') return [...LIMITED, 'tai', 'vol', 'imp'];
  if (STATIVE.has(kana)) return LIMITED;
  if (cls === 'honor') return [...LIMITED, 'imp'];
  return Object.keys(VERB_FORMS);
}

// A ru-ige toldalékai (a る helyén), a する és a くる alakjai
const RU_SUFFIX = { masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', te: 'て', nai: 'ない', ta: 'た', nakatta: 'なかった', tai: 'たい', vol: 'よう', pot: 'られる', ba: 'れば', pass: 'られる', imp: 'ろ', caus: 'させる', causpass: 'させられる' };
const SURU = { masu: 'します', masen: 'しません', mashita: 'しました', masendeshita: 'しませんでした', te: 'して', nai: 'しない', ta: 'した', nakatta: 'しなかった', tai: 'したい', vol: 'しよう', pot: 'できる', ba: 'すれば', pass: 'される', imp: 'しろ', caus: 'させる', causpass: 'させられる' };
const KURU = { masu: 'きます', masen: 'きません', mashita: 'きました', masendeshita: 'きませんでした', te: 'きて', nai: 'こない', ta: 'きた', nakatta: 'こなかった', tai: 'きたい', vol: 'こよう', pot: 'こられる', ba: 'くれば', pass: 'こられる', imp: 'こい', caus: 'こさせる', causpass: 'こさせられる' };

// Az ige alakjai (kanával)
function verbForm(kana, cls, form) {
  const last = kana.slice(-1);
  const stem = kana.slice(0, -1);
  const masuStem = cls === 'ru' ? stem : cls === 'suru' ? `${kana.slice(0, -2)}し` : cls === 'kuru' ? `${kana.slice(0, -2)}き`
    : cls === 'honor' ? `${stem}い` : stem + I[last];
  if (['masu', 'masen', 'mashita', 'masendeshita'].includes(form)) {
    return masuStem + { masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした' }[form];
  }
  if (cls === 'ru') {
    return stem + RU_SUFFIX[form];
  }
  if (cls === 'suru') {
    const s = kana.slice(0, -2);
    return s + SURU[form];
  }
  if (cls === 'kuru') {
    const s = kana.slice(0, -2);
    return s + KURU[form];
  }
  // u-ige (és az いく, ある, udvarias igék)
  const neg = kana === 'ある' ? '' : stem + A[last];
  switch (form) {
    case 'te': return cls === 'iku' ? `${stem}って` : stem + TE[last];
    case 'ta': return cls === 'iku' ? `${stem}った` : stem + TE[last].replace('て', 'た').replace('で', 'だ');
    case 'nai': return `${neg}ない`;
    case 'nakatta': return `${neg}なかった`;
    case 'tai': return `${masuStem}たい`;
    case 'vol': return `${stem + O[last]}う`;
    case 'pot': return `${stem + E[last]}る`;
    case 'ba': return `${stem + E[last]}ば`;
    case 'pass': return `${stem + A[last]}れる`;
    case 'imp': return cls === 'honor' ? `${stem}い` : stem + E[last];
    case 'caus': return `${stem + A[last]}せる`;
    case 'causpass': return `${stem + A[last]}せられる`;
    default: return null;
  }
}

function adjForm(kana, cls, form) {
  if (cls === 'naadj') return kana + { neg: 'じゃない', past: 'だった', pastneg: 'じゃなかった', te: 'で' }[form];
  const base = kana.endsWith('いい') ? `${kana.slice(0, -2)}よ` : kana.slice(0, -1); // いい → よくない
  return base + { neg: 'くない', past: 'かった', pastneg: 'くなかった', te: 'くて' }[form];
}

function conjugate(kana, cls, form) {
  if (!cls) return null;
  if (isAdj(cls)) return ADJ_FORMS[form] ? adjForm(kana, cls, form) : null;
  return VERB_FORMS[form] ? verbForm(kana, cls, form) : null;
}

// Elfogadott válaszok (a ではない ugyanaz, mint a じゃない; az u-ige műveltető-szenvedő alakjának rövid
// változata: まつ → またせられる / またされる, a す-re végződőknél nincs)
function accepted(kana, cls, form) {
  const main = conjugate(kana, cls, form);
  if (!main) return [];
  const out = [main];
  if (cls === 'naadj' && /じゃ/.test(main)) out.push(main.replace('じゃ', 'では'));
  if (form === 'causpass' && (cls === 'u' || cls === 'iku') && !kana.endsWith('す')) out.push(main.replace(/せられる$/, 'される'));
  return out;
}

// A kandzsis alak: ha a szó kandzsis írásának vége a kanával egyezik (食べる / たべる → 食べて)
function withKanji(kanji, kana, conj) {
  if (!kanji || /[・／/,、(（]/.test(kanji) || !conj) return null;
  let n = 0;
  while (n < kanji.length && n < kana.length && kanji[kanji.length - 1 - n] === kana[kana.length - 1 - n]) n++;
  if (!n) return null;
  const kanjiHead = kanji.slice(0, kanji.length - n);
  const kanaHead = kana.slice(0, kana.length - n);
  if (!kanjiHead || !conj.startsWith(kanaHead)) return null;
  return kanjiHead + conj.slice(kanaHead.length);
}

const CLASS_NAME = { u: 'u-ige', iku: 'u-ige (mint az いく)', honor: 'u-ige, udvarias', ru: 'ru-ige', suru: 'する-ige', kuru: 'くる', iadj: 'i-melléknév', naadj: 'na-melléknév' };

// A szabály egy mondatban (a válasz után, hibánál)
function explain(kana, cls, form) {
  const last = kana.slice(-1);
  const name = CLASS_NAME[cls];
  if (cls === 'iadj') {
    const ii = kana.endsWith('いい') ? ' Az いい töve よ: よくない, よかった.' : '';
    return `${name}: az い helyett ${{ neg: 'くない', past: 'かった', pastneg: 'くなかった', te: 'くて' }[form]}.${ii}`;
  }
  if (cls === 'naadj') return `${name}: a szó után ${{ neg: 'じゃない (ではない)', past: 'だった', pastneg: 'じゃなかった', te: 'で' }[form]}.`;
  if (cls === 'suru') return `${name}: a する ragozódik (${SURU[form]}).`;
  if (cls === 'kuru') return `${name}: rendhagyó, a tő hangja is változik (${KURU[form]}).`;
  if (cls === 'ru') return `${name}: a る elmarad, utána ${RU_SUFFIX[form]}.`;
  // u-ige
  if (['masu', 'masen', 'mashita', 'masendeshita', 'tai'].includes(form)) {
    return cls === 'honor' ? `${name}: a ます-tő い-re végződik (${kana.slice(0, -1)}い).` : `${name}: ${last} → ${I[last]} (i-sor), utána ${{ masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', tai: 'たい' }[form]}.`;
  }
  if (form === 'te' || form === 'ta') {
    if (cls === 'iku') return `${name}: kivétel, いって / いった.`;
    const rule = TE_GROUP[last];
    return `${name}: ${form === 'ta' ? rule.replace(/て/g, 'た').replace(/で/g, 'だ') : rule}.`;
  }
  if (form === 'nai' || form === 'nakatta') return kana === 'ある' ? 'ある: kivétel, a tagadása ない.' : `${name}: ${last} → ${A[last]} (a-sor), utána ${form === 'nai' ? 'ない' : 'なかった'}${last === 'う' ? ' (az う-ból わ lesz)' : ''}.`;
  if (form === 'vol') return `${name}: ${last} → ${O[last]} (o-sor) + う.`;
  if (form === 'pot') return `${name}: ${last} → ${E[last]} (e-sor) + る.`;
  if (form === 'ba') return `${name}: ${last} → ${E[last]} (e-sor) + ば.`;
  if (form === 'imp') return cls === 'honor' ? `${name}: a parancsoló alak い-re végződik.` : `${name}: ${last} → ${E[last]} (e-sor).`;
  if (form === 'pass') return `${name}: ${last} → ${A[last]} (a-sor) + れる.`;
  if (form === 'caus') return `${name}: ${last} → ${A[last]} (a-sor) + せる.`;
  if (form === 'causpass') return `${name}: ${last} → ${A[last]} (a-sor) + せられる${last === 'す' ? ' (a す-re végződőknek nincs rövid alakja)' : `; beszédben rövidebben: ${kana.slice(0, -1) + A[last]}される`}.`;
  return '';
}

// Csapdák a választós módhoz: a másik csoport szabálya, rossz て-hangváltozás, más alak
function distractors(kana, cls, form) {
  const right = conjugate(kana, cls, form);
  const ok = new Set(accepted(kana, cls, form));
  const out = new Set();
  const add = s => { if (s && !ok.has(s)) out.add(s); };
  if (cls === 'u' || cls === 'iku' || cls === 'honor') {
    if (kana.endsWith('る')) add(verbForm(kana, 'ru', form));
    if (form === 'te' || form === 'ta') {
      const stem = kana.slice(0, -1);
      Object.values(TE).forEach(t => add(stem + (form === 'ta' ? t.replace('て', 'た').replace('で', 'だ') : t)));
      add(`${stem + I[kana.slice(-1)]}${form === 'ta' ? 'た' : 'て'}`);
    }
    if (form === 'nai') { add(`${kana.slice(0, -1) + I[kana.slice(-1)]}ない`); add(`${kana}ない`); }
    if (form === 'causpass') add(`${kana.slice(0, -1) + A[kana.slice(-1)]}させられる`);
  } else if (cls === 'ru') {
    add(verbForm(kana, 'u', form));
    if (form === 'pot') add(`${kana.slice(0, -1)}れる`);
  } else if (cls === 'suru') {
    const s = kana.slice(0, -2);
    add(s + { te: 'すて', nai: 'すない', ta: 'すた', pot: 'しれる', ba: 'しれば', vol: 'そう', pass: 'しられる', caus: 'しさせる', causpass: 'しさせられる', imp: 'せ', tai: 'すたい', masu: 'すます' }[form]);
  } else if (cls === 'kuru') {
    const s = kana.slice(0, -2);
    add(s + { te: 'くて', nai: 'きない', ta: 'くた', pot: 'きられる', ba: 'これば', vol: 'きよう', imp: 'きろ', masu: 'くます', causpass: 'きさせられる' }[form]);
  } else if (cls === 'iadj') {
    add(`${kana}じゃない`); add(`${kana}くない`); add(`${kana.slice(0, -1)}だった`); add(`${kana}かった`);
  } else if (cls === 'naadj') {
    add(`${kana}くない`); add(`${kana}かった`); add(`${kana}じゃなかった`); add(`${kana}くて`);
  }
  // más alakok ugyanabból a szóból
  Object.keys(formsFor(cls)).forEach(f => { if (f !== form) add(conjugate(kana, cls, f)); });
  return [...out];
}

/* ── V13.150: tő és toldalék, Építés, a hiba felismerése ─────── */

const COLS = { a: A, i: I, e: E, o: O };
// Az alak a godan melyik sorából képződik, és mi a toldalék (u-ige); a ru-igénél a tő a る nélkül
const U_SPLIT = {
  masu: ['i', 'ます'], masen: ['i', 'ません'], mashita: ['i', 'ました'], masendeshita: ['i', 'ませんでした'], tai: ['i', 'たい'],
  nai: ['a', 'ない'], nakatta: ['a', 'なかった'], pass: ['a', 'れる'], caus: ['a', 'せる'], causpass: ['a', 'せられる'],
  vol: ['o', 'う'], pot: ['e', 'る'], ba: ['e', 'ば'], imp: ['e', '']
};
const ADJ_SPLIT = { iadj: { neg: 'くない', past: 'かった', pastneg: 'くなかった', te: 'くて' }, naadj: { neg: 'じゃない', past: 'だった', pastneg: 'じゃなかった', te: 'で' } };

// Az alak tőre és toldalékra bontva ({ stem, suffix, col? }); a rendhagyóknál (する, くる, udvarias igék) null
function split(kana, cls, form) {
  const last = kana.slice(-1);
  const stem = kana.slice(0, -1);
  if (cls === 'iadj') return ADJ_SPLIT.iadj[form] ? { stem: kana.endsWith('いい') ? `${kana.slice(0, -2)}よ` : stem, suffix: ADJ_SPLIT.iadj[form] } : null;
  if (cls === 'naadj') return ADJ_SPLIT.naadj[form] ? { stem: kana, suffix: ADJ_SPLIT.naadj[form] } : null;
  if (cls === 'ru') return RU_SUFFIX[form] ? { stem, suffix: RU_SUFFIX[form] } : null;
  if (cls !== 'u' && cls !== 'iku') return null;
  if (form === 'te' || form === 'ta') {
    const t = cls === 'iku' ? 'って' : TE[last];
    return { stem, suffix: form === 'ta' ? t.replace('て', 'た').replace('で', 'だ') : t };
  }
  if (kana === 'ある' && (form === 'nai' || form === 'nakatta')) return null;
  const sp = U_SPLIT[form];
  return sp ? { stem: stem + COLS[sp[0]][last], suffix: sp[1], col: sp[0] } : null;
}

// Építés: tő + toldalék. Csak a szabályos igék, és csak a sorváltós alakok (a て / た-alak, a parancsoló és a
// műveltető-szenvedő nem: ott nem egy sor + toldalék a kérdés)
const BUILD_FORMS = new Set(['masu', 'masen', 'mashita', 'masendeshita', 'tai', 'nai', 'nakatta', 'vol', 'pot', 'ba', 'pass', 'caus']);
function buildable(kana, cls, form) {
  if (!BUILD_FORMS.has(form) || !(cls === 'u' || cls === 'iku' || cls === 'ru')) return false;
  return !!split(kana, cls, form);
}

// Az Építés lehetőségei: u-igénél a tő az a, i, u, e, o sorból (öt gomb), ru-igénél egy (a る nélkül);
// a toldalék a helyes és legfeljebb négy másik alak toldaléka, keverve
const U_SUFFIXES = ['ます', 'ません', 'ました', 'ませんでした', 'たい', 'ない', 'なかった', 'う', 'る', 'ば', 'れる', 'せる'];
const RU_SUFFIXES = ['ます', 'ません', 'ました', 'ませんでした', 'たい', 'ない', 'なかった', 'よう', 'られる', 'れば', 'させる'];
function buildOptions(kana, cls, form, rand = Math.random) {
  if (!buildable(kana, cls, form)) return null;
  const sp = split(kana, cls, form);
  const last = kana.slice(-1);
  const stem = kana.slice(0, -1);
  const stems = cls === 'ru'
    ? [{ col: 'ru', kana: stem }]
    : ['a', 'i', 'u', 'e', 'o'].map(col => ({ col, kana: col === 'u' ? kana : stem + COLS[col][last] }));
  const pool = (cls === 'ru' ? RU_SUFFIXES : U_SUFFIXES).filter(x => x !== sp.suffix);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const suffixes = [sp.suffix, ...pool.slice(0, 4)];
  for (let i = suffixes.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [suffixes[i], suffixes[j]] = [suffixes[j], suffixes[i]]; }
  return { stems, suffixes, stem: cls === 'ru' ? 'ru' : sp.col, suffix: sp.suffix };
}

// Levenshtein-távolság (rövid szavakra)
function distance(a, b) {
  const x = [...a], y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[y.length];
}

// Jelenkénti eltérés (leghosszabb közös részsorozat): given: a beírt jelek (ok: a helyesben is ott van),
// right: a helyes alak jelei (ok: a beírtban is ott volt)
function charDiff(given, right) {
  const x = [...given], y = [...right];
  const L = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const g = x.map(ch => ({ ch, ok: false }));
  const r = y.map(ch => ({ ch, ok: false }));
  let i = 0, j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) { g[i].ok = true; r[j].ok = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return { given: g, right: r };
}

// A hibás válasz (kanával) felismerése: { title, text } vagy null (ha nem ismerhető fel)
function diagnose(kana, cls, form, given, opts = {}) {
  const g = String(given || '');
  const right = conjugate(kana, cls, form);
  if (!g || !right || accepted(kana, cls, form).includes(g)) return null;
  const forms = formsFor(cls);
  const label = f => forms[f].label;
  // 1. rendhagyó て-alak (いく), hiányzó kis っ, hiányzó zöngésítés (előbb, mint a másik alak: a まて parancsoló
  // alak is, de a まって helyett a kis っ maradt ki)
  if (cls === 'iku' && (form === 'te' || form === 'ta') && g === `${kana.slice(0, -1)}い${form === 'ta' ? 'た' : 'て'}`) {
    return { title: 'Rendhagyó て-alak', text: 'Az いく kivétel: いって, いった (nem いいて).' };
  }
  if (right.includes('っ') && g === right.replace('っ', '')) return { title: 'Hiányzó kis っ', text: `A(z) ${right} kis っ-val írandó.` };
  if (/[でだ]/.test(right) && g === right.replace(/で(?!.*で)/, 'て').replace(/だ(?!.*だ)/, 'た')) return { title: 'Hiányzó zöngésítés', text: 'A む, ぶ, ぬ végűeknél んで / んだ, a ぐ végűeknél いで / いだ: itt で (だ) kell, nem て (た).' };
  // 2. az ige (melléknév) egy másik alakja
  const other = Object.keys(forms).find(f => f !== form && accepted(kana, cls, f).includes(g));
  if (other) return { title: 'Másik alak', text: `Ez egy másik alak: ${label(other)}. A kért alak: ${label(form)}.` };
  // 3. csoport-tévesztés
  if ((cls === 'u' || cls === 'iku') && kana.endsWith('る') && g === verbForm(kana, 'ru', form)) {
    return opts.pseudo
      ? { title: 'Ál-ru-ige', text: `A(z) ${kana} úgy néz ki, mint egy ru-ige, de u-ige: a る nem marad el, hanem sort vált.` }
      : { title: 'Csoport-tévesztés', text: `A(z) ${kana} u-ige, nem ru-ige: a る nem marad el, hanem sort vált.` };
  }
  if (cls === 'ru' && g === verbForm(kana, 'u', form)) return { title: 'Csoport-tévesztés', text: `A(z) ${kana} ru-ige, nem u-ige: a る elmarad, a tő nem vált sort.` };
  if (cls === 'iadj' && g === adjForm(kana, 'naadj', form)) return { title: 'Melléknév-tévesztés', text: `A(z) ${kana} i-melléknév, nem na-melléknév: az い helyére jön a toldalék.` };
  if (cls === 'naadj' && kana.endsWith('い') && g === adjForm(kana, 'iadj', form)) return { title: 'Melléknév-tévesztés', text: `A(z) ${kana} na-melléknév, bár い-re végződik: a szó nem változik, utána jön a toldalék.` };
  // 4. rossz sor, rossz toldalék vagy rossz tő
  const sp = split(kana, cls, form);
  if (sp) {
    if (sp.col) {
      const last = kana.slice(-1);
      const stem = kana.slice(0, -1);
      const used = ['a', 'i', 'u', 'e', 'o'].find(c => c !== sp.col && g === (c === 'u' ? kana : stem + COLS[c][last]) + sp.suffix);
      if (used) return { title: 'Rossz sor', text: `Ehhez az alakhoz az ${sp.col}-sor kell (${sp.stem}), nem az ${used}-sor (${used === 'u' ? kana : stem + COLS[used][last]}).` };
    }
    if (sp.stem && g.startsWith(sp.stem) && g.length > sp.stem.length) return { title: 'Rossz toldalék', text: `A tő jó (${sp.stem}), a toldalék viszont ${sp.suffix || '(nincs)'}, nem ${g.slice(sp.stem.length)}.` };
    if (sp.suffix && g.endsWith(sp.suffix) && g.length > sp.suffix.length) return { title: 'Rossz tő', text: `A toldalék jó (${sp.suffix}), a tő viszont ${sp.stem}, nem ${g.slice(0, -sp.suffix.length)}.` };
  }
  // 5. elírás
  if (distance(g, right) <= (right.length > 4 ? 2 : 1)) return { title: 'Majdnem', text: 'Csak egy-két jel csúszott el.' };
  return null;
}

export { ADJ_FORMS, GROUPS, VERB_FORMS, accepted, allowedForms, buildOptions, buildable, charDiff, classify, conjBase, conjugate, diagnose, distractors, explain, formsFor, isAdj, split, withKanji };
