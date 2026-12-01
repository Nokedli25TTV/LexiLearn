// V13.111: a JLPT N3 szavak példamondatai (japanese_sentences3.js). Minden mondat egy N3 szóhoz tartozik,
// és csak egy mondat van szavanként (a régi fájlokban még mondat nélküli szavakhoz). A kana felolvasás a
// furiganás mondat olvasata, a kitöltős mondat a felolvasás a szó helyén ___BLANK___-kel, az írott alak
// benne van a mondatban, és a mondatépítő 3–7 darabra tudja bontani. V13.131 óta a szólista minden
// szavához van mondat (DONE_UPTO = a teljes lista).
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { bootApp } from './harness/boot.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {}, console: { log() {} } };
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['jlpt_n3_words.js', 'dekiru.js', 'dekiru2.js', 'japanese_sentences.js', 'japanese_sentences2.js', 'japanese_sentences3.js', 'data-registry.js']) {
  vm.runInContext(readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const D = ctx.window.LEXI_DATA;
const N3S = vm.runInContext('JAPANESE_SENTENCES_N3', ctx);
const N3 = vm.runInContext('N3_WORDS', ctx);
const N3_KANA = new Set(N3.map(w => w.kana));
const ALL = D.japaneseSentenceLessons.flat();
const RUBY = /<ruby>([^<]+)<rt>([^<]+)<\/rt><\/ruby>/g;
const KANJI = /[一-龯㐀-䶿々]/;
const FIELDS = ['baseWord', 'sentenceWithBlank', 'fullSentenceHTML', 'ttsSentence', 'correctAnswer', 'hungarian'];
const bare = w => w.replace(/^[(（][^)）]*[)）]/, '').replace(/[()（）～〜]/g, '');
const DONE_UPTO = N3.length; // V13.131: az N3 szólista minden szava kész (1–20. adag)

it('N3 példamondatok: adat', () => {
  expect(N3S.length).toBeGreaterThanOrEqual(1941); // 1–20. adag
  const bad = (name, test) => expect(N3S.filter(s => !test(s)).map(s => `${name}: ${s.baseWord}`)).toEqual([]);
  bad('mezők', s => Object.keys(s).every(k => FIELDS.includes(k)) && FIELDS.every(k => typeof s[k] === 'string' && s[k].trim()));
  bad('N3 szó', s => N3_KANA.has(s.baseWord));
  bad('felolvasás = furigana olvasata', s => s.ttsSentence === s.fullSentenceHTML.replace(RUBY, (_, w, r) => r));
  bad('kitöltős mondat', s => s.sentenceWithBlank.split('___BLANK___').length === 2 &&
    s.sentenceWithBlank.replace('___BLANK___', bare(s.baseWord)) === s.ttsSentence);
  bad('írott alak a mondatban', s => s.fullSentenceHTML.replace(RUBY, (_, w) => w).includes(s.correctAnswer));
  bad('kana felolvasás', s => !KANJI.test(s.ttsSentence) && !KANJI.test(s.sentenceWithBlank) && !/[<>]/.test(s.ttsSentence));
  bad('3–7 darab', s => {
    const n = s.ttsSentence.split(/\s+/).length;
    return n >= 3 && n <= 7 && s.fullSentenceHTML.split(/\s+/).length === n;
  });
  bad('fordítás', s => /[.?!]$/.test(s.hungarian) && !/[—]|--/.test(s.hungarian) && !/\p{Extended_Pictographic}/u.test(s.hungarian));
  bad('nincs koreai írásjel', s => !/[ᄀ-ᇿ㄰-㆏가-힯]/.test(FIELDS.map(f => s[f]).join(' ')));
  // szavanként egy mondat: se ebben a fájlban, se a régiekben nincs még egy ugyanarra a szóra
  const words = N3S.map(s => s.baseWord);
  expect(words.filter((w, i) => words.indexOf(w) !== i)).toEqual([]);
  const older = new Set(ALL.filter(s => !N3S.includes(s)).map(s => s.baseWord));
  expect(words.filter(w => older.has(w))).toEqual([]);
  // a kész szakasz minden szavának van mondata (bármelyik fájlban)
  const has = new Set(ALL.map(s => s.baseWord));
  expect(N3.slice(0, DONE_UPTO).filter(w => !has.has(w.kana)).map(w => w.kana)).toEqual([]);
});

it('az N3 mondatok az appban: mondatépítő, kiemelés, kana lehetőségek', async () => {
  const { api, win } = await bootApp();
  api.setMode('japanese');
  const ja = win.appData.japanese;
  const word = ja.words.find(w => w.en === 'はげます');
  expect(api.buildableSentences(word, 'japanese')).toHaveLength(1);
  // az okuriganás írott alak (励ます) szakasza kiemelve
  expect(api.getExampleSentence(word).html).toContain('<span class="fc-highlight"><ruby>励<rt>はげ</rt></ruby>ます</span>');

  // mondatkiegészítő, olvasás irány: a lehetőségek kana alakúak, a mondatba az írott alak kerül
  const other = ja.words.find(w => w.en === 'かしこい');
  ja.practice = {
    type: 'sentenceFill', roundNumber: 1, roundWords: [word.id, other.id], currentIdx: 0,
    errorList: [], roundCorrect: 0, roundWrong: 0, sessionCorrect: 0, sessionWrong: 0,
    roundStartTime: Date.now(), sessionStartTime: Date.now(), currentSentenceObj: null
  };
  api.showScreen('practice');
  api.showQuestion();
  const options = [...win.document.querySelectorAll('.opt-btn')].map(b => b.textContent);
  expect(options).toContain('はげます');
  expect(options).not.toContain('励ます');
  api.checkSentenceAnswer(win.document.querySelector('.opt-btn'), 'はげます');
  expect(win.document.getElementById('blank-space').textContent).toBe('励ます');
});
