// LexiLearn – pilot-v178/lapok.mjs (V13.178 pilot)
// A lektori és a tanulói lapok az öt új szöveg forrásából (pilot-v178/src). A lapokat kézzel ne javítsd:
// a forrást javítsd, futtasd újra a qa.mjs-t és ezt, és a változást írd be az allapot.md naplójába.
//
// Futtatás a repó gyökeréből:
//   node pilot-v178/lapok.mjs
// Kimenet (pilot-v178/):
//   lektori-lap.md           2. kapu, magyarul: bekezdésenként a japán szöveg, a kana nézet és a fordítás, a nyelvtani
//                            megjegyzések, a kérdések, a szólap pontosításai, a célzott kérdések és az eldöntött pontok
//   lektor-kiserolap-ja.md   2. kapu, japánul: kísérőlap az anyanyelvi lektornak, a japán szövegekkel
//   tanuloi-n5.txt           3. kapu: N5 tanulói lap (napló)
//   tanuloi-n4-1.txt         3. kapu: N4 tanulói lap (hirdetmény, párbeszéd, levél és e-mail)
//   tanuloi-n4-2.txt         3. kapu: N4 tanulói lap (folytatásos történet)
//   tanuloi-kulcs.txt        a kérdések megoldása a szervezőnek (a tanuló nem kapja meg)
// Csak a pilot-v178/ mappába ír.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSources } from '../tools/build-reading.mjs';
import { kanjiText, kanjiView, kanaView } from '../js/reading/text.js';
import { spaced, learnerCheck, baseline } from './qa.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, 'src');
const DATE = '2026-12-17';

/* ── Szövegenkénti adatok: jel, műfaj, lap, célzott kérdések, eldöntött pontok, eltérések, tanulói kérdések ── */
const META = {
  'n4-anna-no-hikkoshi': {
    no: 'T1', kind: 'folytatásos történet', kindJa: '連載の物語（4章）', sheet: 'n4-2',
    items: [
      'c1/p3: 「わたしもいっしょにさがしてあげるよ。」 Barátnők között természetes-e a ～てあげる? (A 22. lecke csak az idősebbnek, felettesnek mondott formától óv.)',
      'c1/p4: ～し、～し kétszer egymás után (近いし、新しいし / せまいし、高いし). Nem hat-e gépiesnek?',
      'c1/p1 ことになっています (szabály) és c1/p9 ことになりました (így alakult): természetes-e a két forma ugyanabban a fejezetben?',
      'c2/p4: 三がい (さんがい). A fordítás „a harmadik szinten”, egyezően a V13.176 tosho döntésével (にかい = a második szinten).',
      'c2/p8: igeidők: あります / すきました / 見つかりません. Elbeszélésben természetes-e a jelen és a múlt váltakozása?',
      'c3/p3, c3/p8: ごみを出す. A szólap pontosítása: „itt: kiviszi (a szemetet)”. Jó-e a magyar?',
      'おばあさん: a 3. és a 4. fejezetben a szomszéd idős asszony (szólap: „itt: idős asszony, a szomszéd néni”), a c2/p5-ben Anna nagymamája (おばあさんのカップ, szólap: nagymama). Nem félreérthető?',
      'c3/p7, c3/p10: a néni beszéde (～のよ, ～の). Idős nőhöz illő, természetes?',
      'c4/p6: 「前にも同じことを言ったよ。」 visszautal az N5 „あたらしい友だち” c2/p6-ra (「いつかハンガリーに行きたいです。」). Érthető-e az előzmény ismerete nélkül is?'
    ],
    decided: [
      'A történet Anna és Jui szálát folytatja (a vázlat jóváhagyása).',
      'Az 1. fejezet szövegközi kérdései a p4 és a p8 után állnak. A jóváhagyó üzenet p4-et és p7-et említ, de a p4 és a p7 csak három bekezdésnyire van egymástól, a szabály legalább négyet kér; a vázlat is a p7–p8 tartományra, a p8 utánra tette a második kérdést.',
      'A c4/p6 visszautalása valódi mondatra épül: n5-atarashii-tomodachi c2/p6, 「いつかハンガリーに行きたいです。」 (a szabadnapjukon, nem az első találkozáskor).',
      'いつか szómagyarázattal (a leckében csak „ötödike”), 日 szómagyarázattal (a szókincsben csak 火 = tűz).'
    ],
    changed: [
      'c3/p1: a vázlatban あいさつ és おかし. Egyik sincs a leckékben, ezért: ハンガリーのチョコレートを持って、となりの人に会いに行きました.'
    ],
    learner: [
      'Mindig tudtad, ki beszél az idézeteknél? ☐ igen ☐ nem. Ha nem, hol nem?',
      'A szöveg közbeni kérdések segítettek, vagy megzavartak az olvasásban?',
      'A はりました szó jelentése (3. fejezet, 9. bekezdés):',
      'A 4. fejezet 6. bekezdésében Anna ezt mondja: 「前にも同じことを言ったよ。」 Érthető volt? (Olvastad az N5-ös „あたらしい友だち” olvasmányt? ☐ igen ☐ nem)'
    ]
  },
  'n4-tegami-to-meeru': {
    no: 'T2', kind: 'levél és e-mail', kindJa: '手紙とメール（3部）', sheet: 'n4-1',
    items: [
      'A levél formája (c1/p1, c1/p8): はいけい és けいぐ kanával, mert a 拝啓, 敬具 kandzsija szint feletti. A záró sorok rendje: けいぐ / dátum / aláírás / címzett (山田先生, 様 nélkül, mert a 先生 maga a megszólítás). Helyes-e a sorrend és a sortörés?',
      'c1/p1: évszakos köszöntés és お元気でいらっしゃいますか. Volt diák levelében a tanárának természetes?',
      'c1/p3 教えてくださいました, c1/p7 お体を大切になさってください: tiszteleti formák (なさる: 38. lecke, leckéhez rendelt kivétel).',
      'c1/p6: しゃしんを一まい入れます (a 同封します helyett, amely nem tanult). Elfogadható?',
      'c2: a tanárnő válasza vegyíti a formákat (ありがとう。うれしかったです。). Tanár volt diáknak: természetes?',
      'c2/p4: メールで教えてあげてください, harmadik személy (az új diák) javára. A megjegyzés így magyarázza; rendben?',
      'c3: e-mail barátnőnek, közvetlen stílus (元気？, ～って, ～ね, ～よ). c3/p5: そぼ helyett おばあちゃん lenne természetesebb? (A そぼ a 13. leckében tanult; az おばあちゃん nem, szómagyarázat kellene.)',
      'c3/p4: はしの上から見る町. A kana nézetben egyértelmű, hogy híd (19. lecke), nem pálcika (23. lecke)?',
      'Idővonal: Anna április 1-jén érkezett (T5), egy évig maradt; a levél április 10-i, egy hónapja van otthon; まださむい日 április elején Magyarországon.'
    ],
    decided: [
      'はいけい és けいぐ kanával, a dátum és az aláírás külön sorban (a vázlat jóváhagyása: célzott lektori kérdés).',
      'なさる: leckéhez rendelt kivétel (38. lecke, tiszteleti igék).',
      'A 日 szómagyarázattal (a szókincsben csak 火 = tűz).'
    ],
    changed: [
      'c3/p7: ピアノの先生 (a vázlatban となりのおばあさん). A T1 4. fejezetében Anna zongorázni tanul a nénitől; így a két történet összeér, és az e-mailben nem áll egymás mellett az おばあさん és a そぼ (c3/p5).',
      'A dátumok: április 10. és április 25. Az idővonal miatt: egy év Japánban április 1-jétől, egy hónapja otthon, まださむい日.'
    ],
    learner: [
      'Érthető volt, ki kinek ír, és mikor? (levél, válaszlevél, e-mail)',
      'A levél formai elemei (はいけい, けいぐ, a dátum és a nevek külön sorban) zavartak vagy segítettek?',
      'A はし szó jelentése (3. fejezet, 4. bekezdés):',
      'A 3. fejezet (e-mail) közvetlen stílusa (元気？, ～って, ～ね, ～よ) érthető volt?'
    ]
  },
  'n4-kouban-de': {
    no: 'T3', kind: 'párbeszéd', kindJa: '会話', sheet: 'n4-1',
    items: [
      'c1/p4: かばんを上のたなにあげました. A のせる nem tanult; az あげる (30. lecke: felemel) természetes-e itt?',
      'c1/p8: 知らない人にとられたかもしれません。どうしよう。 Természetes-e (szenvedő alak tárggyal, 37. lecke)?',
      'c1/p9, c1/p11: 駅にとどけられることが多いです / よっつめの駅にとどけられたそうです. Természetes-e? Szólap: „itt: lead (a talált holmit)”.',
      'c1/p9 お待ちください, c1/p13 お名前と電話ばんごうをお書きください: rendőr udvarias kérése (16. lecke, 5. pont). Rendben?',
      'c1/p15: 上のたなをもういちど見るといいですよ (37. lecke, 7. pont): tanács. Természetes?',
      'c1/p16: おまわりさんのおかげで、たすかりました. Rendőrnek mondva természetes?',
      'Beszélők: a rendőr és Maria udvariasan beszél; a どうしよう Maria saját magának mondott szava. A p1, p10, p16 elbeszélés, beszélő nélkül.'
    ],
    decided: [
      'Az elbeszélő bekezdéseknek nincs beszélője (p1, p10, p16; a vázlat jóváhagyása).',
      'Leckéhez rendelt kivételek: すみません (1. lecke), さいご (10. lecke, 8. pont; újra a 37. leckében), おかげ (24. lecke, 7. pont; jóváhagyva 2026-12-17).'
    ],
    changed: [
      'Vonat (電車) a vázlat busza helyett: az elveszett holmit az állomáson adják le (駅にとどけられる), és a 37. lecke saját párbeszéde is vonaton elvesztett pénztárcáról szól (財布が駅に届けられたそうだよ).',
      '16 bekezdés (a vázlatban 15): a p16 zárja a jelenetet (köszönet, Maria az állomásra siet).'
    ],
    learner: [
      'Mindig tudtad, ki beszél? ☐ igen ☐ nem. Ha nem, melyik bekezdésnél?',
      'A szöveg közbeni kérdések (a 6. és a 11. bekezdés után) segítettek, vagy megzavartak az olvasásban?',
      'Az お待ちください és az お書きください udvarias kérés érthető volt?'
    ]
  },
  'n4-natsumatsuri': {
    no: 'T4', kind: 'hirdetmény', kindJa: 'お知らせ', sheet: 'n4-1',
    items: [
      'A hirdetmény formája: megszólítás (さくら町のみなさんへ), adatsorok (日時：… / ばしょ：…), aláírás (さくら町やくしょ). Természetes-e?',
      'c1/p1: 夏まつりがおこなわれます (szenvedő alak, a dolog az alany, 36. lecke). Szólap: „itt: megrendez (ünnepséget)”.',
      'c1/p3: みんなでおどりましょう, 七時半から八時にかけて (36. lecke, 4. pont), ジュースをさしあげます (18. lecke, 5. pont). Természetes-e egy hivatal hirdetményében?',
      'c1/p6: egyértelmű-e, hogy esőben a fesztivál és a tűzijáték is másnapra kerül (まつりも花火も)?',
      'c1/p5: 八月一日までに (ついたち, olvasati kivétel), もうしこんでください.'
    ],
    decided: [
      'c1/p6: a halasztás mindkét eseményre vonatkozik, ezt a szöveg kimondja (a vázlat jóváhagyása).',
      'A にかけて funkciószó lett (a ～から～にかけて miatt).',
      'A 日 szómagyarázattal (a szókincsben csak 火 = tűz).'
    ],
    changed: [],
    learner: [
      'Gyorsan megtaláltad a fesztivál időpontját és helyszínét? ☐ igen ☐ nem',
      'Egyértelmű volt, mi történik, ha esik az eső?'
    ]
  },
  'n5-anna-no-nikki': {
    no: 'T5', kind: 'napló', kindJa: '日記（3日分）', sheet: 'n5',
    items: [
      'Naplóstílus: rövid alak (～た, ～だ), egyszerű mondatok, szigorúan az 1–24. lecke. Természetes-e?',
      'c3/p4: おかあさんから「きれいね。」とメールがきた. Naplóban a saját anyára a 母 lenne pontos, de a はは nem tanult. Elfogadható az おかあさん?',
      'Kanával írt szavak: りょう (szómagyarázattal, 25. lecke), にちようび, はなみ, ひこうき. Nem nehezíti túl az olvasást?',
      'A dátumok: 四月一日 (ついたち), 四月三日 (みっか), 四月七日 (なのか): olvasati kivételek.',
      'c3/p5: 日本のはるはとてもいいとおもう. A fordítás szabad: „Szerintem a japán tavasz nagyon szép.”'
    ],
    decided: [
      'Szigorúan az 1–24. lecke; az egyszerű naplóstílus fontosabb a változatos nyelvtannál (a vázlat jóváhagyása).',
      'ぜんぶ: régi leckéhez rendelt kivétel (4. lecke, ぜんぶで).'
    ],
    changed: [],
    learner: [
      'A naplóban Anna rövid alakban ír (ついた, だった). Zavart ez az olvasásban? ☐ nem ☐ kicsit ☐ igen',
      'A はな szó jelentése (3. fejezet, 2. bekezdés):',
      'A はる szó jelentése (3. fejezet, 5. bekezdés):'
    ]
  }
};

const ITEMS_JA = {
  'n4-anna-no-hikkoshi': [
    'c1/p3「わたしもいっしょにさがしてあげるよ。」：友だち同士の「～てあげる」は自然ですか。',
    'c1/p4「近いし、新しいし」「せまいし、高いし」：「～し」が二回続きますが、不自然ではありませんか。',
    'c1/p1「帰ることになっています」（規則）と c1/p9「ひっこすことになりました」の使い分けは自然ですか。',
    'c2/p8「あります／すきました／見つかりません」：物語の中で現在形と過去形が混ざりますが、自然ですか。',
    '「おばあさん」が二人を指します。c2/p5 はアンナの祖母（おばあさんのカップ）、3章と4章は隣の部屋のおばあさんです。分かりにくくありませんか。',
    'c3/p7・c3/p10 おばあさんの話し方（～のよ、～の）は自然ですか。',
    'c4/p6「前にも同じことを言ったよ。」：前の読み物（N5「あたらしい友だち」）で、ゆいが「いつかハンガリーに行きたいです。」と言っています。'
  ],
  'n4-tegami-to-meeru': [
    '手紙の形式（c1/p1・c1/p8）：「拝啓」「敬具」はレベル外の漢字なので、ひらがなで書いています。後付けの順序（けいぐ／日付／署名／宛名「山田先生」）と改行は正しいですか。',
    'c1/p1 時候のあいさつと「お元気でいらっしゃいますか」は、元留学生から先生への手紙として自然ですか。',
    'c1/p6「しゃしんを一まい入れます」（「同封します」は未習）は許容範囲ですか。',
    '2部（先生の返事）：「ありがとう。うれしかったです。」のように普通体と丁寧体が混ざります。先生から元学生への手紙として自然ですか。',
    'c2/p4「そのときのことを、メールで教えてあげてください。」は自然ですか。',
    '3部（友だちへのメール）：c3/p5「そぼも、ゆいに会いたいって。」の「そぼ」は硬すぎませんか（「おばあちゃん」は未習語です）。',
    'c3/p4「はしの上から見る町」：かな表示でも「橋」と分かりますか。'
  ],
  'n4-kouban-de': [
    '場面：作成時の案ではバスでしたが、「駅にとどけられる」が自然なので電車にしました。',
    'c1/p4「かばんを上のたなにあげました」：「のせる」は未習語です。「あげる」で自然ですか。',
    'c1/p8「知らない人にとられたかもしれません。どうしよう。」は自然ですか。',
    'c1/p9「駅にとどけられることが多いです」、c1/p11「よっつめの駅にとどけられたそうです」は自然ですか。',
    'c1/p9「ここで少しお待ちください」、c1/p13「お名前と電話ばんごうをお書きください」：警察官の言葉づかいとして自然ですか。',
    'c1/p15「上のたなをもういちど見るといいですよ」は自然ですか。',
    'c1/p16「おまわりさんのおかげで、たすかりました。」は自然ですか。'
  ],
  'n4-natsumatsuri': [
    'お知らせの形式：宛名（さくら町のみなさんへ）、項目（日時：…／ばしょ：…）、差出人（さくら町やくしょ）は自然ですか。',
    'c1/p1「ことしも夏まつりがおこなわれます」「子どももおとなも、だれでもむりょうで来ることができます」は自然ですか。',
    'c1/p3「みんなでおどりましょう」「七時半から八時にかけて、花火があがります」「ゆかたを着て来た人には、ジュースをさしあげます」は、役所のお知らせとして自然ですか。',
    'c1/p6：雨の場合、まつりと花火の両方が次の日になることが、はっきり分かりますか。'
  ],
  'n5-anna-no-nikki': [
    '日記の文体（普通体、短い文）として自然ですか。N5（1～24課）の範囲だけで書いています。',
    'c3/p4「おかあさんから『きれいね。』とメールがきた。」：日記で自分の母を「おかあさん」と書くのは自然ですか（「はは」は未習語です）。',
    'ひらがなの多さ（りょう、にちようび、はなみ、ひこうき など）で読みにくくなっていませんか。'
  ]
};

/* ── Segédek ── */
const sha16 = f => createHash('sha256').update(readFileSync(f, 'utf8')).digest('hex').slice(0, 16);
const lessonNo = unit => unit.replace(/^l/, '');
const ROLE = { szerkezet: 'szerkezet', kapcsolodo: 'kapcsolódó', ellenpelda: 'ellenpélda', szo: 'szó' };
const refText = r => `${lessonNo(r.unit)}. lecke, ${r.point + 1}. pont (${kanjiView(r.title)}), ${ROLE[r.role] || r.role}`;
const chapterNo = c => Number(c.id.slice(1));
// Cím kandzsival, mögötte zárójelben kanával (ha van benne kandzsi)
const withKana = s => (kanjiView(s) === kanaView(s) ? kanjiView(s) : `${kanjiView(s)} (${kanaView(s)})`);
const paraNo = p => Number(p.id.slice(1));
// A válaszok sorrendje rögzített, de nem mindig az első a jó: a kérdés szövegéből számolt permutáció
const PERMS = [[0, 1, 2], [1, 0, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0]];
function options(q) {
  const h = createHash('sha256').update(q.q).digest();
  const perm = PERMS[h[0] % PERMS.length];
  return { list: perm.map(i => q.a[i]), correct: 'ABC'[perm.indexOf(0)] };
}
const anchorOf = q => q.to || q.p;
const dot = s => (/[.?:]$/.test(s) ? s : s + '.'); // a megjegyzés címe után pont, ha nincs ott írásjel
const kanjiLines = p => kanjiText(p.w).split('\n');
const kanaLines = p => spaced(p.w).split('\n').map(s => s.trim());
const speakerHu = (t, sp) => (t.cast || []).find(c => c.name === sp)?.hu || sp;
const chapLabel = (t, c) => (t.chapters.length > 1 ? `${chapterNo(c)}. fejezet` : '');
const where = (t, c, p) => (t.chapters.length > 1 ? `${chapterNo(c)}. fejezet, ${paraNo(p)}. bekezdés` : `${paraNo(p)}. bekezdés`);

function ordered(items) {
  const byNo = id => Number(META[id].no.slice(1));
  return [...items].sort((a, b) => byNo(a.t.id) - byNo(b.t.id));
}

/* ── 1. Lektori lap (magyarul) ── */
function lektoriLap(items) {
  const L = [];
  L.push('# V13.178 pilot: nyelvi lektori lap (2. kapu)', '');
  L.push(`A lapot a \`node pilot-v178/lapok.mjs\` állítja elő a forrásból (pilot-v178/src), ${DATE}. Kézzel ne javítsd: a forrást javítsd, futtasd újra, és a változást írd be az allapot.md naplójába. A forrás ellenőrzőösszege szövegenként a fejlécben áll; ez azonosítja a lektorált változatot.`, '');
  L.push('## Kinek szól', '');
  L.push('- A felhasználónak és a mindkét nyelvet értő lektornak: bekezdésenként a japán szöveg (kandzsi nézet), a kana nézet és a magyar fordítás, a nyelvtani megjegyzések, a kérdések és a szólap pontosításai.');
  L.push('- A japán anyanyelvi lektor a `lektor-kiserolap-ja.md` lapot kapja: japánul, a japán szövegekkel és a célzott kérdésekkel. A magyar tartalmat (fordítás, megjegyzés, kérdés) ő nem ellenőrzi.');
  L.push('- Az észrevételek az `allapot.md` észrevétel-naplójába kerülnek, azonosítóval (például L-T3-01).', '');
  L.push('## Szempontok', '');
  L.push('A legfontosabb szempont a természetes japán nyelvhasználat (a felhasználó döntése, 2026-12-17). Ha egy mondat átmegy a gépi ellenőrzőn, az csak annyit jelent, hogy a szavai és a nyelvtana megvan a leckékben; attól még nem biztos, hogy természetes, és az sem, hogy megfelelő az adott tanulói szinten. A nem természetes mondatot akkor is jelezd, ha a természetes változathoz szint feletti szó vagy szerkezet kellene; a megoldásról (átfogalmazás, szómagyarázat) az észrevétel-napló alapján döntünk.', '');
  ['Természetes-e a japán mondat, és megfelelő-e az adott tanulói szinten (N5 vagy N4).',
    'Beszélői stílus: ki beszél kivel, illik-e a helyzethez az udvarias vagy a közvetlen forma, és következetes-e.',
    'Műfaj: a levél, az e-mail, a hirdetmény, a napló és a párbeszéd formája.',
    'Nyelvtan és írásmód: partikulák, igeidők, kana és kandzsi, írásjelek, sortörések.',
    'A kana nézet tagolása (szóközök): segíti-e az olvasást.',
    'A magyar fordítás hűsége és természetessége.',
    'A nyelvtani megjegyzések: helyes-e a japán példa és a magyarázat, illik-e a hivatkozott lecke.',
    'A kérdések: a jó válasz egyértelműen a szövegből következik, a rossz válaszok egyértelműen rosszak; jó helyen áll-e a szövegközi kérdés.',
    'A szólap pontosításai („itt:” sorok) és a szómagyarázatok: pontosak-e.'
  ].forEach((s, i) => L.push(`${i + 1}. ${s}`));
  L.push('');
  L.push('## Közös tudnivalók', '');
  L.push('- Szint: N5 = 1–24. lecke, N4 = 25–48. lecke (az app saját beosztása). Egy szó szintjét az első kifejezett tanítási helye adja; ami nincs leckében, szómagyarázatot vagy indokolt kivételt kap. A kandzsik szintje külön ellenőrzés.');
  L.push('- A szint feletti kandzsit kana helyettesíti; ez szándékos (például はいけい, けいぐ, りょう).');
  L.push('- A kana nézet szóközei csak a megjelenítést szolgálják (mondatrészenként).');
  L.push('- Leckéhez rendelt kivételek, új: すみません (1. lecke), よろしく (1. lecke), さいご (10. lecke), なさる (38. lecke), おかげ (24. lecke). Régiek: ありがとう, こんにちは, ぜんぶ, もういちど, つもり, つぎ.');
  L.push('- Olvasati kivételek, új: 一日[ついたち], 三日[みっか], 七日[なのか], 来[こ]. Új funkciószó: にかけて.');
  L.push('- A 日 (ひ, nap) mindhárom szövegben szómagyarázatot kap, mert a szókincsben a ひ csak a 火 (tűz, 20. lecke): lásd jelentes-ellenorzes.md.');
  L.push('- Jelölés: „c1/p4” = 1. fejezet, 4. bekezdés. A beszélő neve a bekezdés előtt áll (a párbeszédben).', '');

  for (const { t, file } of ordered(items)) {
    const m = META[t.id];
    const words = t.chapters.reduce((a, c) => a + c.paras.length, 0);
    L.push(`## ${m.no} · ${kanjiView(t.title)} · ${t.titleHu} (${t.jlpt}, ${m.kind})`, '');
    L.push(`- Azonosító: \`${t.id}\`; forrás: \`src/${file}\` (${sha16(path.join(SRC, file))}), kiegészítő réteg: \`src/extra/${file}\` (${sha16(path.join(SRC, 'extra', file))})`);
    L.push(`- ${t.chapters.length} fejezet, ${words} bekezdés; bevezető: ${t.lead}`);
    if (t.gloss) L.push(`- Szómagyarázat: ${Object.entries(t.gloss).map(([w, g]) => `${w} = ${g}`).join('; ')}`);
    if (t.cast?.length) L.push(`- Szereplők: ${t.cast.map(c => `${c.name} (${c.hu})`).join(', ')}`);
    L.push('');
    L.push('### Célzott kérdések', '');
    m.items.forEach((s, i) => L.push(`${i + 1}. ${s}`));
    L.push('');
    L.push('### Eldöntött pontok', '');
    m.decided.forEach(s => L.push(`- ${s}`));
    L.push('');
    if (m.changed.length) {
      L.push('### Eltérés a vázlattól (a felhasználó jóváhagyta, 2026-12-17)', '');
      m.changed.forEach(s => L.push(`- ${s}`));
      L.push('');
    }
    const here = t.vocab?.senses || {};
    for (const c of t.chapters) {
      L.push(t.chapters.length > 1 ? `### ${chapterNo(c)}. fejezet: ${kanjiView(c.title)} · ${c.titleHu}` : '### A szöveg', '');
      const qs = t.questions?.[c.id] || [];
      for (const p of c.paras) {
        const key = `${c.id}/${p.id}`;
        L.push(`**${key}**${p.sp ? ` · ${p.sp} (${speakerHu(t, p.sp)})` : ''}\\`);
        L.push(kanjiLines(p).join('\\\n') + '\\');
        L.push(kanaLines(p).join('\\\n') + '\\');
        L.push(`*${p.hu}*`, '');
        for (const n of t.notes?.[key] || []) {
          L.push(`> Nyelvtani megjegyzés: **${dot(kanjiView(n.title))}** ${kanjiView(n.text)} (${n.refs.map(refText).join('; ')})`, '');
        }
        const sense = Object.entries(here[key] || {}).filter(([, s]) => s.here);
        if (sense.length) L.push(`> Szólap: ${sense.map(([w, s]) => `${w}: ${s.hu} (${s.l}. lecke), ${s.here}`).join('; ')}`, '');
        for (const q of qs.filter(x => anchorOf(x) === p.id)) {
          const span = q.to ? `${q.p}–${q.to}` : q.p;
          L.push(`> Kérdés (${q.inline ? 'a szövegben, a bekezdés után' : 'a fejezet végén'}; alapja: ${span}): **${q.q}** Jó: ${q.a[0]} Rossz: ${q.a[1]} / ${q.a[2]}`, '');
        }
      }
    }
    const star = Object.entries(here['*'] || {}).filter(([, s]) => s.here);
    if (star.length) L.push(`Szólap, az egész szövegre: ${star.map(([w, s]) => `${w}: ${s.hu} (${s.l}. lecke), ${s.here}`).join('; ')}`, '');
  }
  return L.join('\n');
}

/* ── 2. Kísérőlap az anyanyelvi lektornak (japánul) ── */
function kiserolap(items) {
  const L = [];
  L.push('# LexiLearn 読み物（V13.178）ネイティブチェックのお願い', '');
  L.push(`作成日：${DATE}　このページは \`pilot-v178/lapok.mjs\` で原稿から作っています。各読み物の見出しの下の番号（チェックサム）で版を区別します。`, '');
  L.push('## アプリと読み物について', '');
  L.push('- LexiLearn は、ハンガリー語を母語とする学習者のための日本語学習アプリです。今回の読み物は5本（N5が1本、N4が4本）です。');
  L.push('- 語彙と文法は、アプリの課に合わせています（N5＝1～24課、N4＝25～48課）。課で習っていない語は使わないか、ハンガリー語の注をつけています。');
  L.push('- レベル外の漢字はひらがなで書いています（例：はいけい、けいぐ、りょう）。ひらがな書きが不自然に見えるところもありますが、これは意図的です。読みにくいところがあれば教えてください。');
  L.push('- アプリには漢字表示とかな表示があります。かな表示では、文節ごとにスペースを入れています（下の5）。');
  L.push('- 内容理解の問題と文法の解説はハンガリー語なので、今回の確認には含みません。');
  L.push('- アンナ（ハンガリー人の留学生）とゆいの話は、前の読み物（N5「あたらしい友だち」）の続きです。', '');
  L.push('## 確認していただきたい点', '');
  L.push('いちばん大切なのは、日本語として自然かどうかです。アプリの機械的なチェックで確かめているのは、語彙と文法が課の範囲内かどうかだけです。チェックを通った文でも、自然な日本語だとは限りませんし、そのレベル（N5・N4）の学習者に合っているとも限りません。自然な言い方にするとレベル外の言葉が必要になる場合も、遠慮なく教えてください。', '');
  ['日本語として自然か。そのレベルの学習者にとって適切か。',
    '話し手と文体：だれがだれに話しているか、丁寧体と普通体が場面に合っているか。',
    'ジャンルの形式：手紙・メール、お知らせ、日記、会話として自然か。',
    '文法と表記：助詞、時制、かなと漢字の使い分け、句読点、改行。',
    'かな表示の区切り（スペース）が読みやすいか。',
    '各読み物の「特に確認したい点」。'
  ].forEach((s, i) => L.push(`${i + 1}. ${s}`));
  L.push('');
  L.push('## コメントの書き方', '');
  L.push('番号（例：T3 c1/p4 は「T3の1章4段落」）、該当箇所、コメント、修正案（あれば）を書いてください。問題がない読み物にも、一言いただけると助かります。', '');
  L.push('| 番号 | 該当箇所 | コメント | 修正案 |', '|---|---|---|---|', '| T3 c1/p4 | 上のたなにあげました | （例） | 上のたなにのせました |', '');
  for (const { t, file } of ordered(items)) {
    const m = META[t.id];
    L.push(`## ${m.no} ${kanjiView(t.title)}（${t.jlpt}、${m.kindJa}）`, '');
    L.push(`版：${sha16(path.join(SRC, file))}`, '');
    L.push('### 特に確認したい点', '');
    ITEMS_JA[t.id].forEach((s, i) => L.push(`${i + 1}. ${s}`));
    L.push('');
    L.push('### 本文', '');
    for (const c of t.chapters) {
      if (t.chapters.length > 1) L.push(`#### ${chapterNo(c)}. ${kanjiView(c.title)}`, '');
      for (const p of c.paras) {
        L.push(`**${c.id}/${p.id}**${p.sp ? `（${p.sp}）` : ''}\\`);
        L.push(kanjiLines(p).join('\\\n') + '\\');
        L.push(kanaLines(p).join('\\\n'), '');
      }
    }
  }
  return L.join('\n');
}

/* ── 3. Tanulói lapok és a megoldókulcs ── */
const SHEETS = {
  n5: { file: 'tanuloi-n5.txt', title: 'N5', level: 'N5 (Dekiru 1, 1–24. lecke)' },
  'n4-1': { file: 'tanuloi-n4-1.txt', title: 'N4, 1. lap', level: 'N4 (Dekiru 2, 25–48. lecke)' },
  'n4-2': { file: 'tanuloi-n4-2.txt', title: 'N4, 2. lap', level: 'N4 (Dekiru 2, 25–48. lecke)' }
};
const SHEET_ORDER = { 'n4-natsumatsuri': 1, 'n4-kouban-de': 2, 'n4-tegami-to-meeru': 3 };
const RULE = '='.repeat(72);
const indent = (s, n) => s.split('\n').map(l => ' '.repeat(n) + l).join('\n');

function learnerSheet(sheet, list, base, key) {
  const S = SHEETS[sheet];
  const L = [];
  L.push(`LexiLearn olvasmányok, V13.178 pilot: tanulói próba (${S.title})`);
  L.push(`Szint: ${S.level}. Változat: ${DATE}; ${list.map(({ t, file }) => `${META[t.id].no} ${sha16(path.join(SRC, file))}`).join(', ')}`);
  L.push('');
  L.push('Köszönjük, hogy kipróbálod az új olvasmányokat. Minden bekezdés két sorban áll: fent kandzsival, alatta kanával, ahogy az app két nézete mutatja. Szótárt ne használj; ha egy szót nem ismersz, a szöveg végén írd fel. A „Kérdés olvasás közben” jelűekre a bekezdés után válaszolj, a többire a fejezet végén. A nyelvtani megjegyzést csak akkor olvasd el, ha elakadtál. A ☐ helyére tegyél X-et.');
  L.push('');
  L.push('Hányadik leckénél tartasz?');
  L.push('');
  key.push(`${S.file}`);
  list.forEach(({ t }, ti) => {
    const m = META[t.id];
    key.push(`  ${ti + 1}. ${kanjiView(t.title)} (${m.no})`);
    let qn = 0;
    L.push(RULE);
    L.push(`${ti + 1}. ${withKana(t.title)} · ${t.titleHu} (${m.kind}, ${t.jlpt})`);
    L.push(t.lead);
    if (t.gloss) L.push(`Szómagyarázat: ${Object.entries(t.gloss).map(([w, g]) => `${w} = ${g}`).join('; ')}`);
    if (t.cast?.length) L.push(`Szereplők: ${t.cast.map(c => `${c.name} = ${c.hu}`).join(', ')}`);
    L.push(RULE);
    for (const c of t.chapters) {
      if (t.chapters.length > 1) L.push('', `-- ${chapterNo(c)}. fejezet: ${withKana(c.title)} · ${c.titleHu}`);
      L.push('');
      const qs = t.questions?.[c.id] || [];
      const ask = (q, label) => {
        qn++;
        const o = options(q);
        L.push(`   K${qn}. ${label}${q.q}`);
        o.list.forEach((a, i) => L.push(`       ☐ ${'ABC'[i]}) ${a}`));
        L.push('');
        key.push(`    K${qn} (${where(t, c, { id: anchorOf(q) })}${q.inline ? ', olvasás közben' : ''}): ${o.correct}) ${q.a[0]}`);
      };
      for (const p of c.paras) {
        const head = `[${paraNo(p)}] ${p.sp ? p.sp + ': ' : ''}`;
        const kj = kanjiLines(p), kn = kanaLines(p);
        L.push(head + kj[0]);
        kj.slice(1).forEach(l => L.push(' '.repeat(head.length) + l));
        kn.forEach(l => L.push(' '.repeat(head.length) + l));
        for (const n of t.notes?.[`${c.id}/${p.id}`] || []) L.push(indent(`Nyelvtani megjegyzés: ${dot(kanjiView(n.title))} ${kanjiView(n.text)}`, head.length));
        L.push('');
        for (const q of qs.filter(x => x.inline && anchorOf(x) === p.id)) ask(q, 'Kérdés olvasás közben: ');
      }
      const end = qs.filter(x => !x.inline);
      if (end.length) {
        L.push(`   Kérdések${t.chapters.length > 1 ? ` (${chapterNo(c)}. fejezet)` : ''}`);
        L.push('');
        end.forEach(q => ask(q, ''));
      }
    }
    L.push(`Visszajelzés: ${kanjiView(t.title)}`);
    L.push('');
    L.push('Bekezdésenkénti értés:');
    for (const c of t.chapters) {
      if (t.chapters.length > 1) L.push(`  ${chapLabel(t, c)}`);
      for (const p of c.paras) L.push(`  ${String(paraNo(p)).padStart(2)}. ☐ igen  ☐ részben  ☐ nem`);
    }
    L.push('');
    L.push('Kandzsi nézet: el tudtad olvasni a kandzsis szavakat? Melyik okozott gondot?');
    L.push('');
    const r = learnerCheck(t, base);
    for (const x of r.long) {
      const [w] = x.split(' ');
      const [cid, pid] = w.split('/');
      const start = x.slice(x.indexOf(':') + 2, x.indexOf(':') + 14);
      L.push(`Hosszú mondat (${where(t, { id: cid }, { id: pid })}: ${start}…): ☐ könnyen  ☐ nehezen követhető`);
      L.push('');
    }
    m.learner.forEach(s => { L.push(s); L.push(''); });
    L.push('Volt olyan kérdés, amelyik nem volt egyértelmű? (a K-szám és az ok)');
    L.push('');
    L.push('A nyelvtani megjegyzések: ☐ nem néztem meg  ☐ megnéztem, segített  ☐ megnéztem, nem segített');
    L.push('');
    L.push('Ismeretlen szavak (ha volt):');
    L.push('');
    L.push('Hol akadtál el?');
    L.push('');
    L.push('A szöveg nehézsége: ☐ könnyű  ☐ éppen jó  ☐ nehéz');
    L.push('Olvasási idő (perc):');
    L.push('');
  });
  key.push('');
  return L.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const items = readSources(SRC);
  for (const { t } of items) if (!META[t.id] || !ITEMS_JA[t.id]) throw new Error(`nincs lapadat: ${t.id}`);
  writeFileSync(path.join(HERE, 'lektori-lap.md'), lektoriLap(items) + '\n');
  writeFileSync(path.join(HERE, 'lektor-kiserolap-ja.md'), kiserolap(items) + '\n');
  const base = baseline();
  const key = ['A tanulói lapok kérdéseinek megoldása (a szervezőnek; a tanuló nem kapja meg).', `Előállítja: node pilot-v178/lapok.mjs, ${DATE}. A betű a lapon látható sorrendet követi.`, ''];
  for (const sheet of Object.keys(SHEETS)) {
    const list = items.filter(({ t }) => META[t.id].sheet === sheet).sort((a, b) => (SHEET_ORDER[a.t.id] || 0) - (SHEET_ORDER[b.t.id] || 0));
    writeFileSync(path.join(HERE, SHEETS[sheet].file), learnerSheet(sheet, list, base, key) + '\n');
  }
  writeFileSync(path.join(HERE, 'tanuloi-kulcs.txt'), key.join('\n') + '\n');
  console.log('Kész: lektori-lap.md, lektor-kiserolap-ja.md, tanuloi-n5.txt, tanuloi-n4-1.txt, tanuloi-n4-2.txt, tanuloi-kulcs.txt');
}
