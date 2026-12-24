// LexiLearn – app/cloud-store.js
// V13.4: a felhő adat több Firestore dokumentumban (users/{uid}/data/...), az egykori
// egyetlen "snapshot" dokumentum 1 MiB-os korlátja helyett.
//
//   v2_manifest            kis index: updatedAt + minden rész hash-e (ezt figyeli a listener)
//   v2_{mód}_meta          globalStats + dailyQuests + saját listák
//   v2_{mód}_w0 … w7       a mentett szavak, id hash szerint 8 vödörbe osztva
//
// Mentéskor csak a megváltozott részek íródnak (a manifesttel együtt, egy atomi batch-ben).
// A régi "snapshot" dokumentum érintetlen marad biztonsági mentésnek; az első V2 szinkron
// eszközönként egyszer megnézi, hátha egy még régi verziójú eszköz frissebbet írt bele.
//
// V13.178: a mentés tranzakció: csak akkor ír, ha a felhő még az, amit az eszköz utoljára látott. Ha közben más írt,
// conflict-ot ad vissza, és a hívó (firebase-sync.js) előbb betölti és összefésüli. Offline a mentés azonnal elbukik
// (nem marad sorban álló, később mindent felülíró írás). A manifest merge: 1 jele: összefésülve írt eszköz.
//
// A Firestore függvényeket kívülről kapja (fs), így Firestore nélkül is tesztelhető. Azt is, melyik adatcsoport módjait és
// dokumentumait kezeli (group, core/modes.js: DATA_GROUPS); a fenti nevek a core csoportéi, és ez az alapértelmezés.

import { DATA_GROUPS } from '../core/modes.js';
import { stableStringify } from '../core/merge.js';

const CORE = DATA_GROUPS.core;
const LANGS = CORE.modes;
const WORD_BUCKETS = 8;
const MANIFEST_ID = CORE.cloud.manifest;
const LEGACY_ID = CORE.cloud.legacy;
const PART_WARN_BYTES = 800 * 1024; // Firestore dokumentum limit: 1 MiB

// FNV-1a, 32 bit
function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

function bucketOf(id) { return hashString(String(id)) % WORD_BUCKETS; }

const metaId = (lang, group) => `${group.cloud.prefix}${lang}_meta`;
const bucketId = (lang, b, group) => `${group.cloud.prefix}${lang}_w${b}`;

function partIdsFor(lang, group = CORE) {
  return [metaId(lang, group), ...Array.from({ length: WORD_BUCKETS }, (_, b) => bucketId(lang, b, group))];
}

// { words:{lang:[]}, stats:{lang:{…}}, playlists:{lang:[]} }  →  { partId: dokumentum }
function splitSnapshot(snap, group = CORE) {
  const parts = {};
  group.modes.forEach(lang => {
    // V13.23: egy régi eszköz mentéséből hiányzó mód (pl. radicals) kimarad: nem írunk helyette üreset,
    // ami beolvasáskor törölné az új eszközön meglévő adatait
    if (!snap.words?.[lang] && !snap.stats?.[lang] && !snap.playlists?.[lang]) return;
    parts[metaId(lang, group)] = { lang, kind: 'meta', stats: snap.stats?.[lang] || null, playlists: snap.playlists?.[lang] || [] };
    for (let b = 0; b < WORD_BUCKETS; b++) parts[bucketId(lang, b, group)] = { lang, kind: 'words', words: [] };
    (snap.words?.[lang] || []).forEach(w => parts[bucketId(lang, bucketOf(w.id), group)].words.push(w));
  });
  return parts;
}

// A részekből újra az összefésülés által várt alak (mély másolat, hogy a cache ne
// keveredjen össze az élő appData objektumaival)
function joinParts(parts, updatedAt, group = CORE) {
  const snap = { words: {}, stats: {}, playlists: {}, updatedAt };
  Object.keys(parts).sort().forEach(id => {
    const p = parts[id];
    if (!p || !group.modes.includes(p.lang)) return;
    if (p.kind === 'meta') {
      if (p.stats) snap.stats[p.lang] = p.stats;
      snap.playlists[p.lang] = p.playlists || [];
    } else if (p.kind === 'words') {
      (snap.words[p.lang] ||= []).push(...(p.words || []));
    }
  });
  return JSON.parse(JSON.stringify(snap));
}

function hashParts(parts) {
  const out = {};
  Object.keys(parts).forEach(id => { out[id] = hashString(stableStringify(parts[id])).toString(16); });
  return out;
}

// Első V2 szinkron egy eszközön: melyik felhő állapotból induljunk?
// Legfrissebb nyer (kliens updatedAt), ahogy eddig is.
function chooseInitialSource(manifest, legacy) {
  if (!manifest && !legacy) return 'empty';
  if (!manifest) return 'legacy';
  if (!legacy) return 'v2';
  return (legacy.updatedAt || 0) > (manifest.updatedAt || 0) ? 'legacy' : 'v2';
}

// A 20 legutóbbi eszköz elég
const lastWriters = w => Object.fromEntries(Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 20));

// device: az eszköz azonosítója. A manifest writers mezője eszközönként az utolsó beért mentést őrzi: egy félbeszakadt
// mentésről így később, más eszközök írása után is eldönthető, hogy beért-e.
function createCloudStore({ fs, db, uid, device = null, log = console, group = CORE }) {
  const { manifest: manifestId, legacy: legacyId } = group.cloud; // legacy: null, ha a csoportnak nincs régi dokumentuma
  const ref = id => fs.doc(db, 'users', uid, 'data', id);
  let knownUpdatedAt;          // a felhő manifest updatedAt-je, amit utoljára láttunk / írtunk (null: a felhő üres)
  let pendingUpdatedAt = null; // épp íródó saját mentés (a listener echo-jának elnyomásához)
  let knownHashes = {};        // a felhőben lévő részek hash-e (a manifestből)
  const cache = {};            // partId → { hash, data }

  const read = async id => { const d = await fs.getDoc(ref(id)); return d.exists() ? d.data() : null; };
  const copy = v => JSON.parse(JSON.stringify(v));

  async function fetchFromManifest(manifest) {
    const ids = Object.keys(manifest.parts || {});
    const need = ids.filter(id => cache[id]?.hash !== manifest.parts[id]);
    const docs = await Promise.all(need.map(read));
    need.forEach((id, i) => { cache[id] = { hash: manifest.parts[id], data: docs[i] }; });
    Object.keys(cache).forEach(id => { if (!ids.includes(id)) delete cache[id]; });
    knownHashes = { ...manifest.parts };
    knownUpdatedAt = manifest.updatedAt;
    const parts = {};
    ids.forEach(id => { if (cache[id].data) parts[id] = copy(cache[id].data); });
    return { snap: joinParts(parts, manifest.updatedAt, group), trusted: manifest.merge === 1, writers: manifest.writers || {}, fetched: need.length };
  }

  // Betöltés. firstOnThisDevice: az eszköz még nem szinkronizált V2-vel → a régi doc-ot is megnézzük.
  async function load({ firstOnThisDevice }) {
    const manifest = await read(manifestId);
    const legacy = legacyId && (firstOnThisDevice || !manifest) ? await read(legacyId) : null;
    const source = chooseInitialSource(manifest, legacy);
    if (source === 'v2') return { source, ...(await fetchFromManifest(manifest)) };
    knownUpdatedAt = manifest ? manifest.updatedAt : null;
    if (source === 'legacy') return { source, snap: legacy };
    return { source, snap: null };
  }

  // Mi változna a felhőben ezzel az állapottal
  function diff(snap) {
    const parts = splitSnapshot(snap, group);
    const hashes = hashParts(parts);
    const changed = Object.keys(parts).filter(id => knownHashes[id] !== hashes[id]);
    return { parts, hashes, changed, same: !changed.length && Object.keys(knownHashes).length === Object.keys(hashes).length };
  }

  async function save(snap, plan = diff(snap)) {
    const { parts, hashes, changed, same } = plan;
    // Semmi sem változott → nem írunk (különben két eszköz a végtelenségig visszhangozná egymást)
    if (same) return { written: 0, bytes: 0, skipped: true };
    // A mentés azonosítója is: mindig nagyobb, mint amit a felhőben láttunk (eltérő órájú eszközöknél is egyedi)
    const updatedAt = Math.max(snap.updatedAt || 0, (knownUpdatedAt || 0) + 1);
    let bytes = 0;
    changed.forEach(id => {
      const size = JSON.stringify(parts[id]).length;
      bytes += size;
      if (size > PART_WARN_BYTES) log.warn(`[CloudStore] A(z) ${id} rész ${(size / 1024).toFixed(0)} KB, közel az 1 MiB limithez.`);
    });
    pendingUpdatedAt = updatedAt;
    let written = false;
    try { written = await fs.runTransaction(db, async tx => {
      const d = await tx.get(ref(manifestId));
      const old = d.exists() ? d.data() : null;
      if ((old?.updatedAt ?? null) !== (knownUpdatedAt ?? null)) return false; // közben más írta (vagy még be sem töltöttük)
      changed.forEach(id => tx.set(ref(id), parts[id]));
      const writers = device ? lastWriters({ ...old?.writers, [device]: updatedAt }) : { ...old?.writers };
      tx.set(ref(manifestId), { version: 2, merge: 1, updatedAt: updatedAt, parts: hashes, writers, serverUpdatedAt: fs.serverTimestamp() });
      return true;
    }); } finally { pendingUpdatedAt = null; }
    if (!written) return { written: 0, bytes: 0, conflict: true };
    changed.forEach(id => { cache[id] = { hash: hashes[id], data: copy(parts[id]) }; });
    knownHashes = hashes;
    knownUpdatedAt = updatedAt;
    return { written: changed.length, bytes, updatedAt };
  }

  // Más eszközről érkező változás jelzése: csak a manifestet figyeljük; a letöltés és az összefésülés a hívóé (load)
  function watch(onChange, onError) {
    return fs.onSnapshot(ref(manifestId), d => {
      if (!d.exists() || d.metadata?.hasPendingWrites) return;
      const m = d.data();
      if (!m?.updatedAt || m.updatedAt === knownUpdatedAt || m.updatedAt === pendingUpdatedAt) return;
      onChange(m.updatedAt);
    }, onError);
  }

  return { load, save, diff, watch };
}

export {
  LANGS, WORD_BUCKETS, MANIFEST_ID, LEGACY_ID,
  stableStringify, hashString, bucketOf, partIdsFor, splitSnapshot, joinParts, hashParts,
  chooseInitialSource, createCloudStore
};
