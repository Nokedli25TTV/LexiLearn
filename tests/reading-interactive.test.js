// V13.177: interaktív olvasás a teljes appban. A szövegben a tartalmi szavak koppinthatók (span.rd-w, a partikulák,
// írásjelek, a szám és számláló nem); a szó lapja a jelentést (a szöveghez választott jelentést, „Itt:” pontosítással),
// az olvasatot, a szótári alakot, a leckét, a kandzsikat mutatja, Meghallgatom és Megjelölöm gombbal (a szómagyarázatos
// szónál nincs jelölés). Bekezdésenként Szavak lista (a billentyűzetes út) és, ahol van, Nyelvtan panel. Egyszeri tipp.
// A lap az olvasóból elmenve bezárul; a hibás hívások (ismeretlen bekezdés, index, panel) nem csinálnak semmit.
import { expect, it } from 'vitest';
import { bootApp } from './harness/boot.js';

const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

it('Olvasmányok: szólap, Szavak, Nyelvtan, tipp, Meghallgatom, Megjelölöm, ellenőrzött hívások', async () => {
  const { api, win } = await bootApp();
  const doc = win.document;
  const $ = id => doc.getElementById(id);
  const ja = () => win.appData.japanese;
  const modal = $('rd-word-modal');
  const isOpen = () => modal.classList.contains('open');
  const sheet = sel => doc.querySelector(`#rd-word-body ${sel}`);
  const chips = () => [...doc.querySelectorAll('#rd-word-body .wi-chip')].map(text);

  // A lap helye az index.html-ben: rejtve, inert, párbeszédablak a címre hivatkozva
  expect(modal.getAttribute('aria-hidden')).toBe('true');
  expect(modal.hasAttribute('inert')).toBe(true);
  const dialog = modal.querySelector('[role="dialog"]');
  expect(dialog.getAttribute('aria-modal')).toBe('true');
  expect(dialog.getAttribute('aria-labelledby')).toBe('rd-word-title');

  api.setMode('japanese');
  api.openAreaPicker();
  api.chooseArea('reading');
  await api.openReading('n5-ame-no-hi');
  const t = await api.loadReadingText('n5-ame-no-hi');
  const wordsBefore = JSON.stringify(api._buildSaveObjects().words);

  // A szöveg koppintható szavai: csak a tartalmi szavak, a szöveg maga változatlan
  const spans = c => [...doc.querySelectorAll(`#rd-c1-${c} .rd-w`)];
  expect(spans('p2').map(s => s.textContent)).toEqual(['となり', '小さい', '子ども', 'いました', 'その', '子ども', 'かさ', 'もっていませんでした']);
  expect(spans('p2').map(s => Number(s.dataset.i))).toEqual(t.chapters[0].paras[1].w.map((u, i) => (api.isTappable(u) ? i : -1)).filter(i => i >= 0));
  expect(doc.querySelector('#rd-c1-p2 .rd-ja').textContent).toBe('となりに小さい子どもがいました。その子どもはかさをもっていませんでした。');
  const tappable = t.chapters[0].paras.reduce((n, p) => n + p.w.filter(u => api.isTappable(u)).length, 0);
  expect(doc.querySelectorAll('#reader-root .rd-w')).toHaveLength(tappable);
  expect(doc.querySelectorAll('#reader-root .rd-w[tabindex]')).toHaveLength(0); // a billentyűzetes út a Szavak lista
  expect([...doc.querySelectorAll('#reader-root .rd-w.rd-gl')].map(s => s.textContent)).toEqual(Array(6).fill('マリア')); // p1, p3, p4 (2), p6 (2)
  // a szám és számláló (一本) nem koppintható
  const p4 = t.chapters[0].paras[3].w;
  const num = p4.findIndex(u => api.lemmaOf(u) === '#');
  expect(num).toBeGreaterThan(-1);
  expect(doc.querySelector(`#rd-c1-p4 .rd-w[data-i="${num}"]`)).toBeNull();

  // Egyszeri tipp a szöveg fölött
  expect(text(doc.querySelector('#reader-root .rd-tip'))).toContain('Koppints egy szóra: jelentés, olvasat, lecke.');
  expect(api.readingOpts().tip).toBe(false);

  // Koppintás a szövegben (a dokumentum kattintáskezelője): いました, a jelentés a szöveghez választott (いる, 3. lecke)
  spans('p2')[3].click();
  expect(isOpen()).toBe(true);
  expect(modal.getAttribute('aria-hidden')).toBe('false');
  expect(modal.hasAttribute('inert')).toBe(false);
  expect(text($('rd-word-title'))).toBe('いました');
  expect(sheet('.wi-sub')).toBeNull(); // kandzsi nélkül nincs külön olvasat
  expect(text(sheet('.rd-lemma'))).toBe('Szótári alak: いる');
  expect(text(sheet('.wi-meaning'))).toBe('van, létezik (élőlény)');
  expect(sheet('.rd-here')).toBeNull();
  expect(chips()).toEqual(['Dekiru 3. lecke', 'Még nem tanult']); // Olvasmányok 2.0: a szó tanulási állapota
  expect(spans('p2')[3].classList.contains('is-active')).toBe(true);
  // a kártya két leckéhez tartozik (azonos kana): mindkét fókusz listába kerül
  expect(text(sheet('.rd-flag-note'))).toBe('A megjelölt szó a Dekiru 3. lecke, Dekiru 25. lecke · 2. könyv fókusz listáiba kerül (Szókincs, gyakorlás).');
  expect(sheet('.rd-flag').getAttribute('aria-pressed')).toBe('false');
  expect(sheet('.rd-flag').getAttribute('aria-describedby')).toBe('rd-flag-note');
  expect(text(sheet('.rd-flag'))).toBe('Megjelölöm');
  // az első megnyitás a tippet is lezárja (eszközönként megjegyezve)
  expect(doc.querySelector('#reader-root .rd-tip')).toBeNull();
  expect(ja().practiceOptions.reading.tip).toBe(true);
  expect(api.readingOpts().tip).toBe(true);

  // Meghallgatom: a szó kanája japán hangon
  const audio = api._getTTSAudio();
  audio.play = () => Promise.resolve();
  expect(text(sheet('.rd-say'))).toBe('Meghallgatom');
  api.speakReadingWord();
  expect(audio.src).toContain('tl=ja');
  expect(decodeURIComponent(audio.src)).toContain('q=いました');

  // Escape: bezárul, a kiemelés eltűnik
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(isOpen()).toBe(false);
  expect(modal.getAttribute('aria-hidden')).toBe('true');
  expect(modal.hasAttribute('inert')).toBe(true);
  expect(doc.querySelector('#reader-root .rd-w.is-active')).toBeNull();

  // Kandzsis szó: olvasat, kandzsi szakasz (a kandzsi adatból), a szótári alak sor nincs (a kana a szótári alak)
  api.openReadingWord('c1/p1', 4);
  expect(text($('rd-word-title'))).toBe('雨');
  expect(text(sheet('.wi-sub'))).toBe('あめ');
  expect(sheet('.rd-lemma')).toBeNull();
  expect(text(sheet('.wi-meaning'))).toBe('eső');
  expect(chips()).toEqual(['Dekiru 8. lecke', 'Még nem tanult']);
  const k = api.KANJI_DATA.find(x => x.kanji === '雨');
  expect([...doc.querySelectorAll('#rd-word-body .rd-kanji li b')].map(text)).toEqual(['雨']);
  expect(text(sheet('.rd-kmean'))).toBe(k.meaning);
  // a háttérre koppintva bezárul
  modal.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  expect(isOpen()).toBe(false);

  // Szómagyarázatos szó: a magyarázat, Szómagyarázat címke, nincs jelölés
  api.openReadingWord('c1/p1', 7);
  expect(text(sheet('.wi-meaning'))).toBe('Maria (női név)');
  expect(chips()).toEqual(['Szómagyarázat']);
  expect(sheet('.rd-flag')).toBeNull();
  expect(sheet('.rd-flag-note')).toBeNull();
  api.toggleReadingWordFocus();
  expect(JSON.stringify(api._buildSaveObjects().words) === wordsBefore).toBe(true);

  // Megjelölöm: a japán szókártya lecke-fókusz jelölése, ugyanaz a visszajelzés, mint a gyakorlásban
  api.openReadingWord('c1/p1', 4);
  const ame = ja().words.find(w => w.en === 'あめ');
  expect(api.cardOf('あめ')).toBe(ame);
  expect(ame.lessonFocus).toBeFalsy();
  api.toggleReadingWordFocus();
  expect(ame.lessonFocus).toBe(true);
  expect(sheet('.rd-flag').getAttribute('aria-pressed')).toBe('true');
  expect(sheet('.rd-flag').classList.contains('is-on')).toBe(true);
  expect(text(sheet('.rd-flag'))).toBe('Megjelölöm'); // a felirat nem változik, az állapotot az aria-pressed mondja
  expect(text(sheet('.rd-flag-note'))).toBe('Megjelölve: a Dekiru 8. lecke fókusz listáján van (Szókincs, gyakorlás).');
  expect(text($('toast'))).toBe('Hozzáadva: Dekiru 8. lecke fókusz listája');
  expect(api._buildSaveObjects().words.japanese.find(w => w.id === ame.id).lessonFocus).toBe(true);
  api.toggleReadingWordFocus();
  expect(ame.lessonFocus).toBe(false);
  expect(text($('toast'))).toBe('Eltávolítva: Dekiru 8. lecke fókusz listája');
  expect(sheet('.rd-flag').getAttribute('aria-pressed')).toBe('false');
  api.closeReadingWord();

  // A leckéhez nem rendelt kártya (ありがとう): a Lecke nélkül listába kerül, ahogy a gyakorlásban is
  const thanks = t.chapters[0].paras[4].w.findIndex(u => api.lemmaOf(u) === 'ありがとう');
  api.openReadingWord('c1/p5', thanks);
  expect(chips()).toEqual(['Dekiru 1. lecke', 'Még nem tanult']);
  expect(text(sheet('.rd-flag-note'))).toBe('A megjelölt szó a Lecke nélkül fókusz listájába kerül (Szókincs, gyakorlás).');
  api.closeReadingWord();
  // a több alakú kártya (いい/よい) bármelyik alakkal megtalálható; ismeretlen szóhoz nincs kártya
  expect(api.cardOf('いい')?.id).toBe('ja_いい_よい');
  expect(api.cardOf('よい')?.id).toBe('ja_いい_よい');
  expect(api.cardOf('nincs-ilyen')).toBeNull();

  // Hibás hívások: partikula, írásjel, ismeretlen index, fejezet vagy bekezdés, nem szám
  for (const [w, i] of [['c1/p2', 1], ['c1/p2', 6], ['c1/p2', 99], ['c1/p2', -1], ['c1/p2', 'x'], ['c1/p4', num], ['c9/p1', 0], ['c1/p99', 0], ['', 0], [null, 0], ['__proto__', 0]]) {
    api.openReadingWord(w, i);
    expect(isOpen(), `${w} ${i}`).toBe(false);
  }

  // Szavak: a bekezdés szavai gombokként, ismétlés nélkül, a lap ugyanígy nyílik
  const wordsBtn = c => doc.querySelector(`#rd-c1-${c} .rd-words-btn`);
  expect(doc.querySelectorAll('#reader-root .rd-words-btn')).toHaveLength(6);
  expect(text(wordsBtn('p1'))).toBe('Szavak');
  expect(wordsBtn('p1').getAttribute('aria-expanded')).toBe('false');
  expect(wordsBtn('p1').getAttribute('aria-controls')).toBe('rd-words-c1-p1');
  expect($('rd-words-c1-p1').hidden).toBe(true);
  api.toggleReadingPanel('w', 'c1/p1');
  expect($('rd-words-c1-p1').hidden).toBe(false);
  expect(text(wordsBtn('p1'))).toBe('Szavak elrejtése');
  expect(wordsBtn('p1').getAttribute('aria-expanded')).toBe('true');
  const rows = c => [...doc.querySelectorAll(`#rd-words-c1-${c} .rd-wrow`)];
  expect(rows('p1').map(r => r.querySelector('b').textContent)).toEqual(['今日', 'あさ', '雨', 'マリア', 'えき', '電車', 'まっていました']);
  expect(rows('p1').map(r => text(r.querySelector('.rd-wmean')))).toEqual(['ma', 'reggel', 'eső', 'Maria (női név)', 'állomás, pályaudvar', '(villany)vonat', 'vár']);
  expect(rows('p1').map(r => text(r.querySelector('.rd-wlemma')))).toEqual(['きょう', '', 'あめ', '', '', 'でんしゃ', 'まつ']);
  expect(rows('p1')[2].getAttribute('onclick')).toBe('openReadingWord("c1/p1", 4)');
  api.toggleReadingPanel('w', 'c1/p2');
  expect(rows('p2').map(r => r.querySelector('b').textContent)).toEqual(['となり', '小さい', '子ども', 'いました', 'その', 'かさ', 'もっていませんでした']);
  api.toggleReadingPanel('w', 'c1/p2');
  expect($('rd-words-c1-p2').hidden).toBe(true);
  expect(text(wordsBtn('p2'))).toBe('Szavak');

  // Nyelvtan: csak ahol van megjegyzés; a Fordítás gombok száma változatlan
  expect([...doc.querySelectorAll('#reader-root .rd-note-btn')].map(b => b.closest('.rd-para').id)).toEqual(['rd-c1-p3', 'rd-c1-p4']);
  expect($('rd-notes-c1-p1')).toBeNull();
  expect(doc.querySelectorAll('#reader-root .rd-tr-btn')).toHaveLength(6);
  api.toggleReadingPanel('n', 'c1/p3');
  const n3 = $('rd-notes-c1-p3');
  expect(n3.hidden).toBe(false);
  expect(text(doc.querySelector('#rd-c1-p3 .rd-note-btn'))).toBe('Nyelvtan elrejtése');
  expect(text(n3.querySelector('.rd-note-title'))).toBe('Válasz tagadó kérdésre: はい／いいえ');
  expect([...n3.querySelectorAll('.rd-note-title [lang="ja"]')].map(x => x.textContent)).toEqual(['はい／いいえ']);
  expect(text(n3.querySelector('.rd-note-text'))).toContain('Baráti beszédben a はい helyett うん, az いいえ helyett ううん áll, ugyanezzel a logikával.');
  expect([...n3.querySelectorAll('.rd-ex-ja')].map(text)).toEqual([
    '「かさが ないの？」「うん、ないよ。」', '「かさが ないの？」「ううん、あるよ。」',
    '「かさが ないんですか。」「はい、ないんです。」', '「かさが ないんですか。」「いいえ、あります。」'
  ]);
  expect([...n3.querySelectorAll('.rd-ex-hu')].map(text)).toEqual([
    '„Nincs esernyőd?” „Nincs.” (baráti)', '„Nincs esernyőd?” „De, van.” (baráti)', '„Nincs esernyője?” „Nincs.” (udvarias)', '„Nincs esernyője?” „De, van.” (udvarias)'
  ]);
  expect([...n3.querySelectorAll('.rd-note-refs li')].map(text)).toEqual(['A mondatban: Közvetlen stílus (12. lecke)', 'Kapcsolódó: ～では ありませんか (4. lecke)']);
  api.toggleReadingPanel('n', 'c1/p4');
  const n4 = $('rd-notes-c1-p4');
  expect(n4.querySelector('.rd-note-text').innerHTML).toContain('<ruby>一本<rt>いっぽん</rt></ruby>');
  expect(n4.querySelector('.rd-ex-ja').innerHTML).toBe('コーヒーをもう<ruby>一杯<rt>いっぱい</rt></ruby>いかがですか。');
  expect([...n4.querySelectorAll('.rd-note-refs li')].map(text)).toEqual(['A mondatban: もう + mennyiség (23. lecke)', 'Ellenpélda: もう・まだ (14. lecke)']);

  // Kana nézet: a nyitott panelek maradnak, a megjegyzés kanával, a szavak a nézet alakjában
  api.setReadingScript('kana');
  expect($('rd-notes-c1-p4').hidden).toBe(false);
  expect($('rd-notes-c1-p4').querySelector('ruby')).toBeNull();
  expect(text($('rd-notes-c1-p4').querySelector('.rd-note-text'))).toContain('もう いっぽん = még egy');
  expect(rows('p1').map(r => r.querySelector('b').textContent)).toEqual(['きょう', 'あさ', 'あめ', 'マリア', 'えき', 'でんしゃ', 'まっていました']);
  expect(spans('p1').map(s => s.textContent)).toEqual(['きょう', 'あさ', 'あめ', 'マリア', 'えき', 'でんしゃ', 'まっていました']);
  api.openReadingWord('c1/p1', 4);
  expect(text($('rd-word-title'))).toBe('雨'); // a lap mindkét alakot mutatja
  api.closeReadingWord();
  api.setReadingScript('kanji');

  // Hibás panelhívások: ismeretlen fajta, megjegyzés nélküli bekezdés, másik fejezet, ismeretlen bekezdés
  const panelState = () => [...doc.querySelectorAll('#reader-root .rd-words, #reader-root .rd-notes')].map(el => `${el.id}:${el.hidden}`).join(',');
  const before = panelState();
  for (const [kind, key] of [['x', 'c1/p1'], ['n', 'c1/p1'], ['w', 'c2/p1'], ['w', 'c1/p99'], ['w', '__proto__'], ['w', null]]) api.toggleReadingPanel(kind, key);
  expect(panelState()).toBe(before);

  // A tipp bezárható gombbal is; a mentett beállítás csak a true értéket fogadja el
  ja().practiceOptions.reading = { ...ja().practiceOptions.reading, tip: 'igen' };
  expect(api.readingOpts().tip).toBe(false);
  api.renderReader();
  expect(doc.querySelector('#reader-root .rd-tip')).not.toBeNull();
  api.dismissReadingTip();
  expect(doc.querySelector('#reader-root .rd-tip')).toBeNull();
  expect(ja().practiceOptions.reading.tip).toBe(true);

  // Az olvasóból elmenve a lap bezárul (Vissza, más képernyő), a panelek a következő megnyitásra zárva
  api.openReadingWord('c1/p2', 0);
  expect(isOpen()).toBe(true);
  api.readingBack();
  expect(isOpen()).toBe(false);
  expect(modal.hasAttribute('inert')).toBe(true);
  await api.openReading('n5-ame-no-hi');
  expect($('rd-words-c1-p1').hidden).toBe(true);
  expect($('rd-notes-c1-p3').hidden).toBe(true);
  api.openReadingWord('c1/p2', 0);
  api.showScreen('stats');
  expect(isOpen()).toBe(false);
  expect(api.sheetWord()).toBeNull();

  // Több jelentésű szó „Itt:” pontosítással (az új bolt megnyílik: できる, 21. lecke)
  await api.openReading('n5-pan-no-mise');
  const pan = await api.loadReadingText('n5-pan-no-mise');
  api.openReadingWord('c1/p1', pan.chapters[0].paras[0].w.findIndex(u => api.lemmaOf(u) === 'できる'));
  expect(text($('rd-word-title'))).toBe('できます');
  expect(text(sheet('.wi-meaning'))).toBe('elkészül, felépül, megépül');
  expect(text(sheet('.rd-here'))).toBe('Itt: megnyílik (az új bolt)');
  expect(chips()).toEqual(['Dekiru 21. lecke', 'Még nem tanult']);
  expect(text(sheet('.rd-flag-note'))).toBe('A megjelölt szó a Dekiru 16. lecke, Dekiru 21. lecke fókusz listáiba kerül (Szókincs, gyakorlás).');
  api.readingBack();

  // A be- és kikapcsolt jelölés után egy szó sincs megjelölve; más területen az olvasó műveletei nem csinálnak semmit
  expect(ja().words.filter(w => w.lessonFocus).map(w => w.id)).toEqual([]);
  api.openAreaPicker(); api.chooseArea('japanese');
  const wordsNow = JSON.stringify(api._buildSaveObjects().words);
  api.openReadingWord('c1/p1', 4);
  api.toggleReadingPanel('w', 'c1/p1');
  api.toggleReadingWordFocus();
  expect(isOpen()).toBe(false);
  expect(JSON.stringify(api._buildSaveObjects().words) === wordsNow).toBe(true);
});
