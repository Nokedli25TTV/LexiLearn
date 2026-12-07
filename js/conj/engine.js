// LexiLearn – conj/engine.js (V13.145)
// A ragozás-gyakorló motorja (tiszta, DOM nélkül). A szó csoportja a szómagyarázat szófajából jön
// (word_notes.js pos: „u-ige (1. csoport)”, „ru-ige (2. csoport)”, „rendhagyó ige (3. csoport), する-ige”,
// „i-melléknév”, „na-melléknév”), a ragozás szabályból készül, kanával. A kivételek: いく (いって), ある
// (ない), az udvarias igék (いらっしゃる → いらっしゃいます), する / くる, いい (よくない).
// Minden alakhoz rövid magyarázat (melyik szabály), és választós módhoz csapdák: a másik csoport
// szabályával vagy rossz て-hangváltozással képzett alakok.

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
  caus: { label: 'műveltető (～せる / ～させる)', group: 'caus' }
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
  { key: 'caus', name: 'Műveltető', sub: '～せる, ～させる', lesson: 45 }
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
  if (kana === 'いる') return [...LIMITED, 'tai', 'vol', 'imp'];
  if (STATIVE.has(kana)) return LIMITED;
  if (cls === 'honor') return [...LIMITED, 'imp'];
  return Object.keys(VERB_FORMS);
}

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
    return stem + { te: 'て', nai: 'ない', ta: 'た', nakatta: 'なかった', tai: 'たい', vol: 'よう', pot: 'られる', ba: 'れば', pass: 'られる', imp: 'ろ', caus: 'させる' }[form];
  }
  if (cls === 'suru') {
    const s = kana.slice(0, -2);
    return s + { te: 'して', nai: 'しない', ta: 'した', nakatta: 'しなかった', tai: 'したい', vol: 'しよう', pot: 'できる', ba: 'すれば', pass: 'される', imp: 'しろ', caus: 'させる' }[form];
  }
  if (cls === 'kuru') {
    const s = kana.slice(0, -2);
    return s + { te: 'きて', nai: 'こない', ta: 'きた', nakatta: 'こなかった', tai: 'きたい', vol: 'こよう', pot: 'こられる', ba: 'くれば', pass: 'こられる', imp: 'こい', caus: 'こさせる' }[form];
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

// Elfogadott válaszok (a ではない ugyanaz, mint a じゃない)
function accepted(kana, cls, form) {
  const main = conjugate(kana, cls, form);
  if (!main) return [];
  const out = [main];
  if (cls === 'naadj' && /じゃ/.test(main)) out.push(main.replace('じゃ', 'では'));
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
  if (cls === 'suru') return `${name}: a する ragozódik (${{ masu: 'します', masen: 'しません', mashita: 'しました', masendeshita: 'しませんでした', te: 'して', nai: 'しない', ta: 'した', nakatta: 'しなかった', tai: 'したい', vol: 'しよう', pot: 'できる', ba: 'すれば', pass: 'される', imp: 'しろ', caus: 'させる' }[form]}).`;
  if (cls === 'kuru') return `${name}: rendhagyó, a tő hangja is változik (${{ masu: 'きます', masen: 'きません', mashita: 'きました', masendeshita: 'きませんでした', te: 'きて', nai: 'こない', ta: 'きた', nakatta: 'こなかった', tai: 'きたい', vol: 'こよう', pot: 'こられる', ba: 'くれば', pass: 'こられる', imp: 'こい', caus: 'こさせる' }[form]}).`;
  if (cls === 'ru') return `${name}: a る elmarad, utána ${{ masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', te: 'て', nai: 'ない', ta: 'た', nakatta: 'なかった', tai: 'たい', vol: 'よう', pot: 'られる', ba: 'れば', pass: 'られる', imp: 'ろ', caus: 'させる' }[form]}.`;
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
  return '';
}

// Csapdák a választós módhoz: a másik csoport szabálya, rossz て-hangváltozás, más alak
function distractors(kana, cls, form) {
  const right = conjugate(kana, cls, form);
  const out = new Set();
  const add = s => { if (s && s !== right) out.add(s); };
  if (cls === 'u' || cls === 'iku' || cls === 'honor') {
    if (kana.endsWith('る')) add(verbForm(kana, 'ru', form));
    if (form === 'te' || form === 'ta') {
      const stem = kana.slice(0, -1);
      Object.values(TE).forEach(t => add(stem + (form === 'ta' ? t.replace('て', 'た').replace('で', 'だ') : t)));
      add(`${stem + I[kana.slice(-1)]}${form === 'ta' ? 'た' : 'て'}`);
    }
    if (form === 'nai') { add(`${kana.slice(0, -1) + I[kana.slice(-1)]}ない`); add(`${kana}ない`); }
  } else if (cls === 'ru') {
    add(verbForm(kana, 'u', form));
    if (form === 'pot') add(`${kana.slice(0, -1)}れる`);
  } else if (cls === 'suru') {
    const s = kana.slice(0, -2);
    add(s + { te: 'すて', nai: 'すない', ta: 'すた', pot: 'しれる', ba: 'しれば', vol: 'そう', pass: 'しられる', caus: 'しさせる', imp: 'せ', tai: 'すたい', masu: 'すます' }[form]);
  } else if (cls === 'kuru') {
    const s = kana.slice(0, -2);
    add(s + { te: 'くて', nai: 'きない', ta: 'くた', pot: 'きられる', ba: 'これば', vol: 'きよう', imp: 'きろ', masu: 'くます' }[form]);
  } else if (cls === 'iadj') {
    add(`${kana}じゃない`); add(`${kana}くない`); add(`${kana.slice(0, -1)}だった`); add(`${kana}かった`);
  } else if (cls === 'naadj') {
    add(`${kana}くない`); add(`${kana}かった`); add(`${kana}じゃなかった`); add(`${kana}くて`);
  }
  // más alakok ugyanabból a szóból
  Object.keys(formsFor(cls)).forEach(f => { if (f !== form) add(conjugate(kana, cls, f)); });
  return [...out];
}

export { ADJ_FORMS, GROUPS, VERB_FORMS, accepted, allowedForms, classify, conjBase, conjugate, distractors, explain, formsFor, isAdj, withKanji };
