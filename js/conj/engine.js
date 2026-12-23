// LexiLearn – conj/engine.js (V13.145, V13.150, V13.151)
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
// V13.151 (a NihonCore Melléknév moduljából): a melléknevek udvarias alakjai (たかいです, たかくないです,
// しずかではありません, しずかでした …, a na-melléknév főnév előtt: しずかな), a típuskérdés (i- vagy
// na-melléknév?), az Építés a melléknevekre (az いい-nél két tő: い / よ), és a melléknév-hibák: いい-kivétel,
// hiányzó な, hiányzó です, i / na tévesztés; a じゃ / では és a くありません változat is jó.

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
  neg: { label: 'egyszerű tagadó', group: 'adj' },
  past: { label: 'egyszerű múlt', group: 'adj' },
  pastneg: { label: 'egyszerű múlt tagadó', group: 'adj' },
  te: { label: 'て-alak (összekötő)', group: 'adj' },
  pol: { label: 'udvarias jelen', group: 'adjpol' },
  polneg: { label: 'udvarias tagadó', group: 'adjpol' },
  polpast: { label: 'udvarias múlt', group: 'adjpol' },
  polpastneg: { label: 'udvarias múlt tagadó', group: 'adjpol' },
  mod: { label: 'főnév előtt', group: 'adjpol' },
  type: { label: 'i- vagy na-melléknév?', group: 'adjtype' }
};
// A melléknevek toldalékai (az i-melléknévnél az い helyén; a jelen udvarias alak az い-vel: たか + いです)
const ADJ_SUFFIX = {
  iadj: { neg: 'くない', past: 'かった', pastneg: 'くなかった', te: 'くて', pol: 'いです', polneg: 'くないです', polpast: 'かったです', polpastneg: 'くなかったです' },
  naadj: { neg: 'じゃない', past: 'だった', pastneg: 'じゃなかった', te: 'で', pol: 'です', polneg: 'ではありません', polpast: 'でした', polpastneg: 'ではありませんでした', mod: 'な' }
};
const TYPE_NAME = { iadj: 'i-melléknév', naadj: 'na-melléknév' };
const GROUPS = [
  { key: 'polite', name: 'Udvarias', sub: 'ます, ません, ました, ませんでした', lesson: 5 },
  { key: 'adjpol', name: 'Melléknév, udvarias', sub: 'たかいです, しずかではありません', lesson: 8 },
  { key: 'adjtype', name: 'i vagy na?', sub: 'きれい, ゆうめい, おおきい', lesson: 8 },
  { key: 'adj', name: 'Melléknév, egyszerű', sub: 'たかくない, しずかだった, ～くて', lesson: 9 },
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
  if (cls === 'iadj') return Object.keys(ADJ_FORMS).filter(f => f !== 'mod'); // csak a na-melléknév kap な-t
  if (cls === 'naadj') return Object.keys(ADJ_FORMS);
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

// Az いい és a belőle képzett szavak (かっこいい, きもちいい): csak ezek ragozódnak a よい tövéből. A かわいい (可愛い) is
// いい-re végződik, de szabályos i-melléknév: かわいくない, かわいかった
const isIi = kana => kana.endsWith('いい') && !kana.endsWith('かわいい');
// Az i-melléknév töve: az い nélkül; az いい (és a belőle képzett szavak) töve よ (よくない), kivéve a jelen
// udvarias alakot (いいです)
const adjStem = (kana, form) => (form !== 'pol' && isIi(kana) ? `${kana.slice(0, -2)}よ` : kana.slice(0, -1));
function adjForm(kana, cls, form) {
  const suf = ADJ_SUFFIX[cls]?.[form];
  if (suf === undefined) return null;
  return cls === 'naadj' ? kana + suf : adjStem(kana, form) + suf;
}

// A típuskérdés (type) válasza a típus neve (i-melléknév / na-melléknév), nem kana
function conjugate(kana, cls, form) {
  if (!cls) return null;
  if (isAdj(cls)) return form === 'type' ? TYPE_NAME[cls] : ADJ_FORMS[form] ? adjForm(kana, cls, form) : null;
  return VERB_FORMS[form] ? verbForm(kana, cls, form) : null;
}

// Elfogadott válaszok (a ではない ugyanaz, mint a じゃない; az u-ige műveltető-szenvedő alakjának rövid
// változata: まつ → またせられる / またされる, a す-re végződőknél nincs). V13.151: az udvarias tagadó
// változatai: しずかではありません / じゃありません / じゃないです / ではないです, たかくないです / たかくありません
function accepted(kana, cls, form) {
  const main = conjugate(kana, cls, form);
  if (!main) return [];
  const out = [main];
  if (cls === 'naadj' && /じゃ/.test(main)) out.push(main.replace('じゃ', 'では'));
  if (cls === 'naadj' && form === 'polneg') out.push(`${kana}じゃありません`, `${kana}じゃないです`, `${kana}ではないです`);
  if (cls === 'naadj' && form === 'polpastneg') out.push(`${kana}じゃありませんでした`, `${kana}じゃなかったです`, `${kana}ではなかったです`);
  if (cls === 'iadj' && form === 'polneg') out.push(`${adjStem(kana, form)}くありません`);
  if (cls === 'iadj' && form === 'polpastneg') out.push(`${adjStem(kana, form)}くありませんでした`);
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
  if (form === 'type') {
    return cls === 'iadj'
      ? `${kana}: i-melléknév. い-re végződik, és maga ragozódik (${adjForm(kana, cls, 'neg')}, ${adjForm(kana, cls, 'past')}).`
      : `${kana}: na-melléknév${kana.endsWith('い') ? ', bár い-re végződik' : ''}. Nem ragozódik: főnév előtt ${kana}な, utána です, tagadva ${kana}じゃない.`;
  }
  if (cls === 'iadj') {
    if (form === 'pol') return `${name}: a szótári alak után です (${kana}です).`;
    const ii = isIi(kana) ? ' Az いい töve よ: よくない, よかった.' : '';
    const alt = { polneg: ' (vagy くありません)', polpastneg: ' (vagy くありませんでした)' }[form] || '';
    return `${name}: az い helyett ${ADJ_SUFFIX.iadj[form]}${alt}.${ii}`;
  }
  if (cls === 'naadj') {
    if (form === 'mod') return `${name}: főnév előtt a szó után な áll (${kana}な + főnév).`;
    const alt = { neg: ' (ではない)', polneg: ' (beszédben じゃありません)', polpastneg: ' (beszédben じゃありませんでした)' }[form] || '';
    return `${name}: a szó után ${ADJ_SUFFIX.naadj[form]}${alt}.`;
  }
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
  } else if (isAdj(cls)) {
    // V13.151: a másik melléknévtípus szabálya, a megmaradt い, az いい töve, a hiányzó な / です; aztán ugyanannak
    // a szónak a többi alakja ugyanabból a csoportból (udvarias kérdésre udvarias alakok)
    if (form === 'type') return [TYPE_NAME[cls === 'iadj' ? 'naadj' : 'iadj']];
    const iSuf = ADJ_SUFFIX.iadj[form];
    if (cls === 'iadj') {
      add(`${kana}${ADJ_SUFFIX.naadj[form]}`);
      add(`${kana}${iSuf}`);
      if (isIi(kana) && form !== 'pol') add(kana.slice(0, -1) + iSuf);
      if (form === 'pol') add(`${kana.slice(0, -1)}です`);
    } else {
      if (iSuf) add(kana + iSuf);
      if (iSuf && kana.endsWith('い')) add(adjForm(kana, 'iadj', form));
      if (form === 'mod') { add(kana); add(`${kana}の`); }
    }
    const g = ADJ_FORMS[form].group;
    Object.keys(ADJ_FORMS).forEach(f => { if (f !== form && f !== 'type' && ADJ_FORMS[f].group === g) add(conjugate(kana, cls, f)); });
    if (out.size < 3) Object.keys(ADJ_FORMS).forEach(f => { if (f !== form && f !== 'type') add(conjugate(kana, cls, f)); });
    return [...out];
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

// Az alak tőre és toldalékra bontva ({ stem, suffix, col? }); a rendhagyóknál (する, くる, udvarias igék) null
function split(kana, cls, form) {
  const last = kana.slice(-1);
  const stem = kana.slice(0, -1);
  if (isAdj(cls)) {
    const suf = ADJ_SUFFIX[cls][form];
    return suf === undefined ? null : { stem: cls === 'iadj' ? adjStem(kana, form) : kana, suffix: suf };
  }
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
// műveltető-szenvedő nem: ott nem egy sor + toldalék a kérdés); V13.151: a melléknevek minden alakja (a
// típuskérdés nem)
const BUILD_FORMS = new Set(['masu', 'masen', 'mashita', 'masendeshita', 'tai', 'nai', 'nakatta', 'vol', 'pot', 'ba', 'pass', 'caus']);
function buildable(kana, cls, form) {
  if (isAdj(cls)) return form !== 'type' && !!split(kana, cls, form);
  if (!BUILD_FORMS.has(form) || !(cls === 'u' || cls === 'iku' || cls === 'ru')) return false;
  return !!split(kana, cls, form);
}

// Az Építés lehetőségei: u-igénél a tő az a, i, u, e, o sorból (öt gomb), ru-igénél egy (a る nélkül);
// a toldalék a helyes és legfeljebb négy másik alak toldaléka, keverve. A tő: { col, kana, label }; note: a
// tő sorának magyarázata. V13.151: melléknévnél egy tő (az いい-nél kettő: い / よ), a toldalék a helyes, a
// másik melléknévtípus ugyanilyen alakjának toldaléka (csapda), és ugyanannak a csoportnak a többi toldaléka
const U_SUFFIXES = ['ます', 'ません', 'ました', 'ませんでした', 'たい', 'ない', 'なかった', 'う', 'る', 'ば', 'れる', 'せる'];
const RU_SUFFIXES = ['ます', 'ません', 'ました', 'ませんでした', 'たい', 'ない', 'なかった', 'よう', 'られる', 'れば', 'させる'];
function buildOptions(kana, cls, form, rand = Math.random) {
  if (!buildable(kana, cls, form)) return null;
  const sp = split(kana, cls, form);
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (isAdj(cls)) {
    const ii = cls === 'iadj' && isIi(kana);
    const stems = cls === 'naadj' ? [{ col: 'na', kana, label: 'tő' }]
      : ii ? [{ col: 'i', kana: kana.slice(0, -1), label: 'い-tő' }, { col: 'yo', kana: `${kana.slice(0, -2)}よ`, label: 'よ-tő' }]
        : [{ col: 'adj', kana: kana.slice(0, -1), label: 'tő' }];
    const trap = cls === 'iadj' ? ADJ_SUFFIX.naadj[form] : ADJ_SUFFIX.iadj[form] ?? 'の';
    const g = ADJ_FORMS[form].group;
    const own = Object.keys(ADJ_SUFFIX[cls]).filter(f => ADJ_FORMS[f].group === g).map(f => ADJ_SUFFIX[cls][f]).filter(x => x !== sp.suffix && x !== trap);
    const suffixes = mix([sp.suffix, ...(trap && trap !== sp.suffix ? [trap] : []), ...mix(own)].slice(0, 5));
    const note = cls === 'naadj' ? 'na-melléknév: a szó nem változik' : ii ? 'melyik tő?' : 'i-melléknév: az い elmarad';
    return { stems, suffixes, stem: cls === 'naadj' ? 'na' : ii ? (form === 'pol' ? 'i' : 'yo') : 'adj', suffix: sp.suffix, note };
  }
  const last = kana.slice(-1);
  const stem = kana.slice(0, -1);
  const stems = cls === 'ru'
    ? [{ col: 'ru', kana: stem, label: 'tő' }]
    : ['a', 'i', 'u', 'e', 'o'].map(col => ({ col, kana: col === 'u' ? kana : stem + COLS[col][last], label: `${col}-sor` }));
  const pool = mix((cls === 'ru' ? RU_SUFFIXES : U_SUFFIXES).filter(x => x !== sp.suffix));
  const suffixes = mix([sp.suffix, ...pool.slice(0, 4)]);
  return { stems, suffixes, stem: cls === 'ru' ? 'ru' : sp.col, suffix: sp.suffix, note: cls === 'ru' ? 'ru-ige: a る elmarad' : 'melyik sor?' };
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
  if (!g || !right || form === 'type' || accepted(kana, cls, form).includes(g)) return null;
  const forms = formsFor(cls);
  const label = f => forms[f].label;
  // 1. rendhagyó て-alak (いく), hiányzó kis っ, hiányzó zöngésítés (előbb, mint a másik alak: a まて parancsoló
  // alak is, de a まって helyett a kis っ maradt ki)
  if (cls === 'iku' && (form === 'te' || form === 'ta') && g === `${kana.slice(0, -1)}い${form === 'ta' ? 'た' : 'て'}`) {
    return { title: 'Rendhagyó て-alak', text: 'Az いく kivétel: いって, いった (nem いいて).' };
  }
  if (right.includes('っ') && g === right.replace('っ', '')) return { title: 'Hiányzó kis っ', text: `A(z) ${right} kis っ-val írandó.` };
  if (!isAdj(cls) && /[でだ]/.test(right) && g === right.replace(/で(?!.*で)/, 'て').replace(/だ(?!.*だ)/, 'た')) return { title: 'Hiányzó zöngésítés', text: 'A む, ぶ, ぬ végűeknél んで / んだ, a ぐ végűeknél いで / いだ: itt で (だ) kell, nem て (た).' };
  // V13.151: melléknév: az いい töve よ, a na-melléknév főnév előtt な-t kap, az udvarias alak です-re végződik
  if (cls === 'iadj' && isIi(kana) && form !== 'pol' && g === kana.slice(0, -1) + ADJ_SUFFIX.iadj[form]) {
    return { title: 'いい-kivétel', text: kana === 'いい' ? `Az いい ragozott alakjai a よい tövéből képződnek: ${right} (nem ${g}).` : `A(z) ${kana} az いい-ből képződik, ezért a よい tövéből ragozódik: ${right}.` };
  }
  if (cls === 'naadj' && form === 'mod' && (g === kana || g === `${kana}の`)) return { title: 'Hiányzó な', text: `Főnév előtt a na-melléknév után な áll: ${kana}な + főnév${g === kana ? '' : ' (a の két főnév között áll)'}.` };
  if (isAdj(cls) && form.startsWith('pol') && `${g}です` === right) return { title: 'Hiányzó です', text: `Az udvarias alak végére です kell: ${right}.` };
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
  if (cls === 'iadj' && accepted(kana, 'naadj', form).includes(g)) return { title: 'Melléknév-tévesztés', text: `A(z) ${kana} i-melléknév, nem na-melléknév: az い helyére jön a toldalék (${right}).` };
  if (cls === 'naadj' && ADJ_SUFFIX.iadj[form] && (g === kana + ADJ_SUFFIX.iadj[form] || (kana.endsWith('い') && g === adjForm(kana, 'iadj', form)))) {
    return { title: 'Melléknév-tévesztés', text: `A(z) ${kana} na-melléknév${kana.endsWith('い') ? ', bár い-re végződik' : ''}: a szó nem változik, utána jön a toldalék (${ADJ_SUFFIX.naadj[form]}).` };
  }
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
