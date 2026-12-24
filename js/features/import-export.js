// LexiLearn – features/import-export.js
// (V13.3: az egykori app.js-ből bontva; a kód változatlan, csak az import/export sorok újak)
import { DATA_GROUPS, LANG_INFO, byLang, langInfoOf, langOfMode, modeInfo } from '../core/modes.js';
import { currentMode, state } from '../core/state.js';
import { LIMITS, backupLangs, readBackup } from '../core/backup.js';
import { replaceLocal, setSharedPart, stores, withoutMark } from '../core/local-store.js';
import { slotKey } from '../core/profile.js';
import { _migrateMonolithToSplit, saveWords, stableWordId } from '../core/storage.js';
import { applyFilters, renderDashboard } from '../library/list.js';
import { askInModal } from '../ui/ask.js';
import { closeModal, showToast } from '../ui/toast.js';
import { downloadText, escHtml } from '../core/util.js';
import { todayKey } from '../core/dates.js';
import { wordWriting } from './kanji-links.js';

const KEY = DATA_GROUPS.core.keys; // a mentésfájl alapja ennek az adatcsoportnak a tartalma
const EXTRA_GROUPS = Object.keys(DATA_GROUPS).filter(name => name !== 'core');

/* ══════════════════════════════════════════════════════
   IMPORT / EXPORT
══════════════════════════════════════════════════════ */
const PARTS = ['words', 'stats', 'playlists', 'settings'];
const readParts = async keys => Object.fromEntries(await Promise.all(PARTS.map(async part => [part, await localforage.getItem(slotKey(keys[part]))])));

async function exportData() {
  try {
    // Mind a 4 kulcs tartalmát összegyűjtjük, és egyetlen JSON-ba csomagoljuk
    const { words, stats, playlists, settings } = await readParts(KEY);
    if (!words && !stats) { showToast('Nincs mit menteni.'); return; }
    // Visszafelé kompatibilis export formátum (egyetlen JSON)
    const exportObj = { _format: 'lexilearn_v10_5', words: withoutMark(words), stats: withoutMark(stats), playlists: withoutMark(playlists), settings };
    // A külön tárú nyelvek (spanyol) a többi mód mellé kerülnek, ha van haladásuk; egy korábbi verzió ezeket kihagyja
    for (const name of EXTRA_GROUPS) {
      if (!(await stores[name].hasData())) continue;
      const { modes, keys } = DATA_GROUPS[name], own = await readParts(keys);
      PARTS.forEach(part => modes.forEach(m => { if (own[part]?.[m]) exportObj[part] = { ...exportObj[part], [m]: own[part][m] }; }));
    }
    const blob = new Blob([JSON.stringify(exportObj)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LexiLearn_Mentes_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Biztonsági mentés letöltve');
  } catch(e) {
    showToast('A mentés nem sikerült.');
    console.warn('[LexiLearn] Export hiba:', e);
  }
}

// Ha a fájlban vagy ezen az eszközön külön tárú nyelv is van, előbb kiírjuk, mi van a fájlban, és mi cserélődik le
const enumerate = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} és ${list.at(-1)}`;
async function confirmRestore(backup) {
  const here = [];
  for (const name of EXTRA_GROUPS) if (!backup.extra?.[name] && await stores[name].hasData()) here.push(name);
  if (!backup.extra && !here.length) return true;
  const text = document.getElementById('restore-text');
  if (!text) return true;
  const stays = here.map(name => LANG_INFO[langOfMode(DATA_GROUPS[name].modes[0])].adjective);
  text.textContent = `Ezeknek a nyelveknek a haladása van benne: ${enumerate(backupLangs(backup))}. A visszatöltés az ezen az eszközön lévő haladásukat lecseréli.`
    + (stays.length ? ` A ${enumerate(stays)} haladásod nincs a fájlban, ezért változatlan marad.` : '');
  return askInModal('restore-modal', 'restore').answer;
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function(e) {
    try {
      // V13.178: előbb az egész fájl ellenőrzése (core/backup.js); ami nem LexiLearn-mentés, az semmit sem ír felül
      const backup = readBackup(e.target.result);
      if (!backup) { showToast('Ez nem érvényes mentésfájl. A haladásod nem változott.'); return; }
      if (!(await confirmRestore(backup))) { showToast('A visszatöltés elmaradt. A haladásod nem változott.'); return; }
      const parsed = backup.data;
      if (backup.format === 'split') {
        // Új split-formátum: közvetlen visszaírás a 4 kulcsba
        await Promise.all([
          replaceLocal(parsed),
          setSharedPart({ ...parsed, backup: true }), // a mentés egy fiókban is meglehet: ne adódjon hozzá újra
          parsed.settings  ? localforage.setItem(slotKey(KEY.settings),  parsed.settings)  : Promise.resolve(),
          ...Object.entries(backup.extra || {}).flatMap(([name, part]) => [
            stores[name].replaceLocal(part),
            stores[name].setSharedPart({ ...part, backup: true }),
            part.settings ? localforage.setItem(slotKey(DATA_GROUPS[name].keys.settings), { open: false, ...part.settings }) : Promise.resolve()
          ])
        ]);
      } else {
        // Régi monolit formátum: migráció menet közben
        await setSharedPart({ ...(await _migrateMonolithToSplit(parsed)), backup: true });
      }
      showToast(backup.dropped ? `Adatok betöltve, ${backup.dropped} hibás szó kimaradt. Újraindítás…` : 'Adatok betöltve, újraindítás…');
      setTimeout(() => location.reload(), 1500);
    } catch(err) {
      console.warn('[LexiLearn] Mentés betöltése:', err);
      showToast('A mentés betöltése nem sikerült.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// Ahova nem vehető fel szó: a radikálok listája rögzített, a spanyol szótár még készül, a szótár nélküli területeken (Kana,
// Olvasmányok) pedig a felvett szó nem mentődne el. Ilyenkor kiírja, mit tehet a tanuló, és true-t ad.
function refuseNewWords(importing) {
  const info = modeInfo(currentMode);
  if (currentMode === 'radicals') showToast(`A 214 radikál rögzített lista, ide nem lehet ${importing ? 'importálni' : 'új elemet felvenni'}. Válts másik módra.`);
  else if (!info.words) showToast(`${info.label}: itt nincs saját szótár. ${importing ? 'Az importáláshoz' : 'Új szóhoz'} válts a Szókincsre.`);
  else if (info.ownWords === false) showToast(`A ${langInfoOf(currentMode).adjective} szótár még készül: ide most nem lehet ${importing ? 'importálni' : 'új szót felvenni'}.`);
  else return false;
  return true;
}

function openImportModal() {
  if (refuseNewWords(true)) return;
  const ta = document.getElementById('import-textarea');
  const mod = document.getElementById('import-modal');
  if(ta && mod) {
    ta.value = '';
    mod.classList.add('open');
  } else {
    showToast('Az importálás most nem érhető el.');
  }
}

function doImport() {
  if (refuseNewWords(true)) return;
  const text = document.getElementById('import-textarea').value.trim();
  if (!text) return;
  // V13.178: korlátos sorszám és hossz; a meglévő szavak halmazban (soronkénti keresésnél egy hosszú lista lefagyasztotta az appot)
  const rows = text.split('\n').filter(l => l.trim());
  if (rows.length > LIMITS.rows) { showToast(`Egyszerre legfeljebb ${LIMITS.rows} sor importálható.`); return; }
  const known = new Set(state.words.map(w => w.en.toLowerCase()));
  const isNew = en => { const k = en.toLowerCase(); if (known.has(k)) return false; known.add(k); return true; };
  // Nyelvenként más oszlopok: az angolnál nincs romaji
  const addRow = byLang(currentMode, {
    english: ([en, hu, tagsStr, diffStr]) => {
      if (!en||!hu) return false;
      const tags = tagsStr ? tagsStr.split(/[,;]/).map(t=>t.trim().toLowerCase()).filter(Boolean) : [];
      if (!isNew(en)) return false;
      state.words.push({ id: stableWordId('en_imp', en), en, hu, tags, diff: migrateDiff(diffStr), syn:'', sentence:'', bookmarked:false, stats:{streak:0,totalCorrect:0,totalWrong:0,lastAttempt:null} });
      return true;
    },
    japanese: ([en, hu, romaji, tagsStr, diffStr]) => {
      if (!en||!hu) return false;
      const tags = tagsStr ? tagsStr.split(/[,;]/).map(t=>t.trim().toLowerCase()).filter(Boolean) : [];
      if (!isNew(en)) return false;
      state.words.push({ id: stableWordId('jp_imp', en), en, hu, romaji: romaji || '', tags, diff: migrateDiff(diffStr), sentence:'', bookmarked:false, stats:{streak:0,totalCorrect:0,totalWrong:0,lastAttempt:null} });
      return true;
    }
  });
  let added = 0, tooLong = 0;
  rows.forEach(line=>{
    if (line.length > LIMITS.text || line.split(',')[0].length > LIMITS.name) { tooLong++; return; }
    const parts = line.split(',').map(p=>p.trim().replace(/^"|"$/g,''));
    if (parts.length >= 2 && addRow(parts)) added++;
  });
  saveWords(); closeModal('import-modal'); renderDashboard();
  showToast(added + ' elem importálva' + (tooLong ? `, ${tooLong} túl hosszú sor kimaradt` : ''));
}

function openAddModal() {
  if (refuseNewWords(false)) return;
  const addEn = document.getElementById('add-en');
  const addHu = document.getElementById('add-hu');
  const addTags = document.getElementById('add-tags');
  const addSyn = document.getElementById('add-syn');
  const addSentence = document.getElementById('add-sentence');
  
  if(addEn) addEn.value = '';
  if(addHu) addHu.value = '';
  if(addTags) addTags.value = '';
  if(addSyn) addSyn.value = '';
  if(addSentence) addSentence.value = '';

  const lblEn = document.getElementById('lbl-add-en');
  const lblSyn = document.getElementById('lbl-add-syn');
  const diffSelect = document.getElementById('add-diff');
  const title = document.getElementById('add-modal-title');
  const { levels, defaultLevel } = langInfoOf(currentMode);
  if (diffSelect) diffSelect.innerHTML = levels.map(l => `<option value="${l}"${l === defaultLevel ? ' selected' : ''}>${l}</option>`).join('');

  if (currentMode === 'english') {
    if(title) title.innerText = 'Új angol szó';
    if(lblEn) lblEn.innerText = 'Angol szó';
    if(lblSyn) lblSyn.innerText = 'Szinonima (opcionális)';
  } else if (currentMode === 'japanese') {
    if(title) title.innerText = 'Új japán szó';
    if(lblEn) lblEn.innerText = 'Kana (Japán szó)';
    if(lblSyn) lblSyn.innerText = 'Romaji (Kötelező!)';
  } else if (currentMode === 'kanji') {
    if(title) title.innerText = 'Új kandzsi';
    if(lblEn) lblEn.innerText = 'Kandzsi (Jel)';
    if(lblSyn) lblSyn.innerText = 'On / Kun olvasat (vagy Romaji)';
  }

  const modal = document.getElementById('add-modal');
  if(modal) modal.classList.add('open');
}

function doAddWord() {
  if (refuseNewWords(false)) return;
  const enInput = document.getElementById('add-en');
  const huInput = document.getElementById('add-hu');
  const tagsInput = document.getElementById('add-tags');
  const diffInput = document.getElementById('add-diff');
  const synInput = document.getElementById('add-syn');
  const sentInput = document.getElementById('add-sentence');
  
  if (!enInput || !huInput) return;

  const en = enInput.value.trim();
  const hu = huInput.value.trim();
  const tagsRaw = tagsInput ? tagsInput.value.trim() : '';
  const diff = diffInput ? diffInput.value : langInfoOf(currentMode).defaultLevel;
  const synOrRomaji = synInput ? synInput.value.trim() : '';
  const sentence = sentInput ? sentInput.value.trim() : '';

  if (!en || !hu) { showToast('Az első két mezőt ki kell tölteni.'); return; }

  if (en.length > LIMITS.name || [hu, tagsRaw, synOrRomaji, sentence].some(t => t.length > LIMITS.text)) { showToast('Túl hosszú szöveg.'); return; }

  const tags = tagsRaw ? tagsRaw.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean) : [];

  if (state.words.some(w => w.en.toLowerCase() === en.toLowerCase())) {
    showToast('Ez a szó már szerepel a szótáradban.'); return;
  }

  if (currentMode === 'english') {
    state.words.push({ id: stableWordId('en_man', en), en, hu, tags, diff, syn: synOrRomaji, sentence, bookmarked:false, stats:{streak:0,totalCorrect:0,totalWrong:0,lastAttempt:null} });
  } else if (currentMode === 'japanese') {
    if (!synOrRomaji) { showToast('Japán szónál a romaji is kell.'); return; }
    state.words.push({ id: stableWordId('jp_man', en), en, hu, romaji: synOrRomaji, tags, diff, sentence, bookmarked:false, stats:{streak:0,totalCorrect:0,totalWrong:0,lastAttempt:null} });
  } else if (currentMode === 'kanji') {
    state.words.push({ id: stableWordId('kj_man', en), en, hu, romaji: synOrRomaji, onyomi: '', kunyomi: '', lesson: 'Egyéb', tags, diff, sentence, bookmarked:false, stats:{streak:0,totalCorrect:0,totalWrong:0,lastAttempt:null} });
  }

  saveWords();
  closeModal('add-modal');
  applyFilters(); 
  showToast('Sikeresen hozzáadva: ' + en);
}

/* ══════════════════════════════════════════════════════
   HIÁNYZÓ FÜGGVÉNY: migrateDiff (FIX #1)
   Hiba: doImport() meghívta, de soha nem volt definiálva → ReferenceError
══════════════════════════════════════════════════════ */
function migrateDiff(d) {
  const { levels, defaultLevel } = langInfoOf(currentMode);
  return levels.includes(d) ? d : defaultLevel;
}

/* ══════════════════════════════════════════════════════
   V13.18: ANKI EXPORT – a kijelölt szavak Anki szöveges importfájlként
   (tabulátorral tagolt, fejlécsorokkal: elválasztó, HTML, címkeoszlop).
   Japánnál elöl az írásmód és a kana, hátul a jelentés és a romaji.
══════════════════════════════════════════════════════ */
const ankiField = s => escHtml(String(s ?? '').replace(/[\t\r\n]+/g, ' ').trim());
const ankiTag = s => String(s ?? '').trim().replace(/\s+/g, '_');

function ankiRow(w, mode) {
  let front = ankiField(w.en), back = ankiField(w.hu);
  if (mode === 'japanese') {
    const writing = wordWriting(w);
    front = writing ? `${ankiField(writing)}<br>${ankiField(w.en)}` : ankiField(w.en);
    if (w.romaji) back += `<br>${ankiField(w.romaji)}`;
  } else if (mode === 'spanish') {
    if (w.ipa) back += `<br>${ankiField(w.ipa)}`;
  } else if (mode === 'kanji' || mode === 'radicals') {
    back += `<br>On: ${ankiField(w.onyomi || '–')} · Kun: ${ankiField(w.kunyomi || '–')}`;
    if (mode === 'radicals' && w.romaji) back += `<br>${ankiField(w.romaji)}`; // a busu-név
  }
  const lessons = (Array.isArray(w.lesson) ? w.lesson : [w.lesson]).filter(l => l !== undefined && l !== null && l !== '');
  const prefix = mode === 'kanji' ? 'Kanji_lecke_' : mode === 'radicals' ? 'Radikal_vonas_' : mode === 'spanish' ? 'Spanyol_lecke_' : 'Dekiru_';
  const tags = ['LexiLearn', `LexiLearn::${mode}`, w.diff, ...lessons.map(l => prefix + l), ...(w.tags || [])].filter(Boolean).map(ankiTag);
  return [front, back, [...new Set(tags)].join(' ')].join('\t');
}

function buildAnkiExport(words, mode) {
  return ['#separator:tab', '#html:true', '#tags column:3', ...words.map(w => ankiRow(w, mode))].join('\n') + '\n';
}

function exportSelectedToAnki() {
  const words = state.words.filter(w => state.selectedIds.has(w.id));
  if (words.length === 0) { showToast('Előbb jelölj ki szavakat.'); return; }
  downloadText(`LexiLearn-anki-${currentMode}-${todayKey()}.txt`, buildAnkiExport(words, currentMode));
  showToast(`${words.length} szó exportálva. Ankiban: Fájl → Importálás.`);
}

export { buildAnkiExport, doAddWord, doImport, exportData, exportSelectedToAnki, importData, migrateDiff, openAddModal, openImportModal };
