// LexiLearn: a Firestore szabályainak próbája a hivatalos emulátorral (npm run check:rules). A valódi felhőhöz nem fordul.
// Java 21 kell hozzá. Az emulátort a Google tárhelyéről tölti le, és az ellenőrző összegét is megnézi.
//   RULES=fajl.rules        más szabály kipróbálása (pl. a Firebase Console-ból kimásolt éles szöveg)
//   EMULATOR_JAR=fajl.jar   már letöltött emulátor
// Az emulátor aláírás nélküli tokent is elfogad, így bármelyik „felhasználó” nevében lehet kérni, fiók nélkül.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './browser-lib.mjs';

const EMULATOR = { file: 'cloud-firestore-emulator-v1.20.2.jar', sha256: '4a117fc297b1441eac1b7756e80442e86ef88865b9e3caf6f59eabf83da574f8' };
const RULES = path.resolve(process.env.RULES || path.join(ROOT, 'firestore.rules'));
const PROJECT = 'lexi-proba';

async function emulatorJar() {
  if (process.env.EMULATOR_JAR) return path.resolve(process.env.EMULATOR_JAR);
  const dir = path.join(tmpdir(), 'lexilearn-emulator'), file = path.join(dir, EMULATOR.file);
  const intact = () => existsSync(file) && createHash('sha256').update(readFileSync(file)).digest('hex') === EMULATOR.sha256;
  if (intact()) return file;
  mkdirSync(dir, { recursive: true });
  const res = await fetch(`https://storage.googleapis.com/firebase-preview-drop/emulator/${EMULATOR.file}`);
  if (!res.ok) throw new Error(`az emulátor nem tölthető le (HTTP ${res.status})`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  if (!intact()) { rmSync(file); throw new Error('az emulátor ellenőrző összege nem egyezik'); }
  return file;
}
const freePort = () => new Promise((ok, fail) => { const s = createServer(); s.on('error', fail); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

// Egy szabállyal elindít egy emulátort; user: { uid, email } vagy null (bejelentkezés nélkül)
async function withRules(jar, file, fn) {
  const port = await freePort(), base = `http://127.0.0.1:${port}/v1/projects/${PROJECT}/databases/(default)/documents`;
  let log = '';
  const java = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', 'java') : 'java';
  const child = spawn(java, ['-jar', jar, '--host', '127.0.0.1', '--port', String(port), '--rules', file], { stdio: ['ignore', 'pipe', 'pipe'] });
  child.on('error', e => { log += e.message; });
  [child.stdout, child.stderr].forEach(s => s.on('data', d => { log += d; }));
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const token = u => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: u.uid, user_id: u.uid, email: u.email, email_verified: true, aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, iat: 1, exp: 4102444800, firebase: { sign_in_provider: 'google.com', identities: {} } })}.`;
  // a read a szövegmezőket is visszaadja, így nemcsak az látszik, hogy a kérés átment, hanem az is, hogy mi áll a felhőben
  const send = async (user, method, url, body) => {
    const headers = { 'content-type': 'application/json' };
    if (user) headers.authorization = `Bearer ${user === 'owner' ? 'owner' : token(user)}`;
    const res = await fetch(base + url, { method, headers, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  const call = async (...a) => (await send(...a)).status;
  call.read = async (user, url) => { const { status, body } = await send(user, 'GET', url); return { status, json: body.fields?.json?.stringValue, at: body.fields?.at?.stringValue, kind: body.fields?.kind?.stringValue }; };
  try {
    const until = Date.now() + 40000;
    while (!await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) {
      if (Date.now() > until || child.exitCode !== null) throw new Error(`az emulátor nem indult el: ${log.slice(-400)}`);
      await new Promise(ok => setTimeout(ok, 200));
    }
    return await fn(call);
  } finally { child.kill(); }
}

const A = { uid: 'uid-a', email: 'kozos@example.com' }, B = { uid: 'uid-b', email: 'kozos@example.com' }; // azonos e-mail, más UID
const D = { uid: 'uid-fejleszto', email: 'kozos@example.com' }; // az admins gyűjteményben szerepel; az e-mailje A-éval azonos
const doc = text => ({ fields: { kind: { stringValue: text } } });
const pack = (json = '{}', more = {}) => ({ fields: { at: { stringValue: '2026-12-25T10:00:00Z' }, json: { stringValue: json }, ...more } });
const REG = '/dev/registry';
const NAME = p => `projects/${PROJECT}/databases/(default)/documents${p}`;
const OK = 200, DENIED = 403, MISSING = 404, WRONG = 0;
// Akkora és olyan szöveg, mint a valódi nyilvántartás: ékezet, idézőjel, sortörés, japán írás
const REAL = JSON.stringify({ _format: 'lexilearn_kozpont_1', at: '2026-12-27T10:00:00.000Z', data: { tasks: Array.from({ length: 2500 }, (_, i) => ({ id: `LL-${i}`, title: `„Őrült ütvefúró” \\ "idézet" ${i}`, why: '日本語の語彙\nmásodik sor, 🗾 jel' })) } });
// [név, várt állapot, kérés]
const CASES = [
  ['a saját adatát olvassa', OK, c => c(A, 'GET', '/users/uid-a/data/v2_manifest')],
  ['a saját adatát írja', OK, c => c(A, 'PATCH', '/users/uid-a/data/v2_japanese_w0', doc('words'))],
  ['a saját gyűjteményét listázza', OK, c => c(A, 'GET', '/users/uid-a/data')],
  ['a saját dokumentumait egy tranzakcióban írja', OK, c => c(A, 'POST', ':commit', { writes: ['v2_manifest', 'v2_japanese_meta'].map(id => ({ update: { name: NAME(`/users/uid-a/data/${id}`), ...doc('x') } })) })],
  // A spanyol adatcsoport dokumentumaira a mai szabály érvényes, szabálymódosítás nélkül
  ['a saját spanyol dokumentumait egy tranzakcióban írja', OK, c => c(A, 'POST', ':commit', { writes: ['v2_es_manifest', 'v2_spanish_meta', 'v2_spanish_w0'].map(id => ({ update: { name: NAME(`/users/uid-a/data/${id}`), ...doc('x') } })) })],
  ['a saját spanyol jegyzékét olvassa', OK, c => c(A, 'GET', '/users/uid-a/data/v2_es_manifest')],
  ['más UID spanyol jegyzékét olvassa', DENIED, c => c(B, 'GET', '/users/uid-a/data/v2_es_manifest')],
  ['más UID spanyol haladását felülírja', DENIED, c => c(B, 'PATCH', '/users/uid-a/data/v2_spanish_w0', doc('idegen'))],
  ['más UID adatát olvassa', DENIED, c => c(B, 'GET', '/users/uid-a/data/v2_manifest')],
  ['más UID gyűjteményét listázza', DENIED, c => c(B, 'GET', '/users/uid-a/data')],
  ['más UID adatát felülírja', DENIED, c => c(B, 'PATCH', '/users/uid-a/data/v2_manifest', doc('idegen'))],
  ['más UID alá új dokumentumot hoz létre', DENIED, c => c(B, 'POST', '/users/uid-a/data?documentId=uj', doc('idegen'))],
  ['más UID egyetlen mezőjét módosítja', DENIED, c => c(B, 'PATCH', '/users/uid-a/data/v2_manifest?updateMask.fieldPaths=kind', doc('idegen'))],
  ['más UID adatát törli', DENIED, c => c(B, 'DELETE', '/users/uid-a/data/v2_manifest')],
  ['egy tranzakcióban a sajátja mellé másét is írja', DENIED, c => c(B, 'POST', ':commit', { writes: ['uid-b', 'uid-a'].map(u => ({ update: { name: NAME(`/users/${u}/data/v2_manifest`), ...doc('idegen') } })) })],
  ['bejelentkezés nélkül olvas', DENIED, c => c(null, 'GET', '/users/uid-a/data/v2_manifest')],
  ['bejelentkezés nélkül listáz', DENIED, c => c(null, 'GET', '/users/uid-a/data')],
  ['bejelentkezés nélkül ír', DENIED, c => c(null, 'PATCH', '/users/uid-a/data/v2_manifest', doc('idegen'))],
  ['minden felhasználó adatát egyszerre kéri le', DENIED, c => c(A, 'POST', ':runQuery', { structuredQuery: { from: [{ collectionId: 'data', allDescendants: true }] } })],
  ['a felhasználók listáját kéri', DENIED, c => c(A, 'GET', '/users')],
  ['a saját users/<uid> dokumentumát írja (az app nem használja)', DENIED, c => c(A, 'PATCH', '/users/uid-a', doc('x'))],
  ['más gyűjteménybe ír', DENIED, c => c(A, 'PATCH', '/config/app', doc('x'))],
  ['más gyűjteményből olvas', DENIED, c => c(A, 'GET', '/config/app')],
  // Fejlesztői központ: csak az admins gyűjteményben szereplő UID, és csak ezt az egy dokumentumot
  ['fejlesztő: a központ adatát olvassa', OK, c => c(D, 'GET', REG)],
  ['fejlesztő: a központ adatát frissíti', OK, c => c(D, 'PATCH', REG, pack('{"uj":1}'))],
  ['fejlesztő: az első feltöltés', OK, async c => { await c('owner', 'DELETE', REG); return c(D, 'PATCH', REG, pack()); }],
  // A Console-ban kézzel törölt dokumentum helyreállítása: a törlés után üres választ ad (nem elutasítást), az első feltöltés pontosan azt
  // az adatot teszi vissza, amit az adatfájl tartalmaz, és sem a tanulók haladásához, sem a fejlesztők listájához nem nyúl
  ['fejlesztő: a törölt központ olvasása üres, nem elutasított', MISSING, async c => { await c('owner', 'DELETE', REG); const got = await c(D, 'GET', REG); await c('owner', 'PATCH', REG, pack()); return got; }],
  ['fejlesztő: a törölt központ újraépítése után az adat betűre azonos, más dokumentum nem változott', OK, async c => {
    const others = async () => JSON.stringify([await c.read('owner', '/users/uid-a/data/v2_manifest'), await c.read('owner', '/admins/uid-fejleszto')]), before = await others();
    await c('owner', 'DELETE', REG);
    if (await c(D, 'PATCH', REG, pack(REAL)) !== OK) return WRONG;
    const got = await c.read(D, REG);
    return got.json === REAL && got.at === pack().fields.at.stringValue && await others() === before ? got.status : WRONG;
  }],
  ['fejlesztő: a központ adatát törli', DENIED, c => c(D, 'DELETE', REG)],
  ['fejlesztő: idegen mezőt is ír', DENIED, c => c(D, 'PATCH', REG, pack('{}', { mas: { stringValue: 'x' } }))],
  ['fejlesztő: hiányos adatot ír', DENIED, c => c(D, 'PATCH', REG, { fields: { json: { stringValue: '{}' } } })],
  ['fejlesztő: szöveg helyett számot ír', DENIED, c => c(D, 'PATCH', REG, { fields: { at: { stringValue: 'x' }, json: { integerValue: '1' } } })],
  ['fejlesztő: túl nagy adatot ír', DENIED, c => c(D, 'PATCH', REG, pack('x'.repeat(1000000)))],
  ['fejlesztő: a dev gyűjteményt listázza', DENIED, c => c(D, 'GET', '/dev')],
  ['fejlesztő: a dev gyűjteménybe mást ír', DENIED, c => c(D, 'PATCH', '/dev/mas', pack())],
  ['fejlesztő: más tanuló haladását olvassa', DENIED, c => c(D, 'GET', '/users/uid-a/data/v2_manifest')],
  ['fejlesztő: más tanuló haladását felülírja', DENIED, c => c(D, 'PATCH', '/users/uid-a/data/v2_manifest', doc('idegen'))],
  ['fejlesztő: a fejlesztők listáját kéri', DENIED, c => c(D, 'GET', '/admins')],
  ['fejlesztő: másnak ad jogot', DENIED, c => c(D, 'PATCH', '/admins/uid-a', doc('x'))],
  ['más fiók (azonos e-mail): a központ adatát olvassa', DENIED, c => c(A, 'GET', REG)],
  ['más fiók: a központ adatát felülírja', DENIED, c => c(A, 'PATCH', REG, pack())],
  ['más fiók: a központ adatát létrehozza', DENIED, async c => { await c('owner', 'DELETE', REG); const got = await c(A, 'PATCH', REG, pack()); await c('owner', 'PATCH', REG, pack()); return got; }],
  ['más fiók: magának ad jogot', DENIED, c => c(A, 'PATCH', '/admins/uid-a', doc('x'))],
  ['más fiók: egy tranzakcióban ad jogot magának, és ír', DENIED, c => c(A, 'POST', ':commit', { writes: [{ update: { name: NAME('/admins/uid-a'), ...doc('x') } }, { update: { name: NAME(REG), ...pack() } }] })],
  ['más fiók: megnézi, szerepel-e a fejlesztők közt', DENIED, c => c(A, 'GET', '/admins/uid-a')],
  ['más fiók: a fejlesztőt törli a listáról', DENIED, c => c(A, 'DELETE', '/admins/uid-fejleszto')],
  ['bejelentkezés nélkül: a központ adatát olvassa', DENIED, c => c(null, 'GET', REG)],
  ['bejelentkezés nélkül: a központ adatát írja', DENIED, c => c(null, 'PATCH', REG, pack())],
  ['bejelentkezés nélkül: jogot ad', DENIED, c => c(null, 'PATCH', '/admins/uid-a', doc('x'))]
];
const runCases = (jar, file) => withRules(jar, file, async call => {
  for (const [url, body] of [['/users/uid-a/data/v2_manifest', doc('eredeti')], ['/admins/uid-fejleszto', doc('fejleszto')], [REG, pack()]]) if (await call('owner', 'PATCH', url, body) !== OK) throw new Error('az előkészítés nem sikerült');
  const out = [];
  for (const [name, want, fn] of CASES) { const got = await fn(call); out.push({ name, want, got, ok: got === want }); }
  return out;
});

const jar = await emulatorJar();
const dir = mkdtempSync(path.join(tmpdir(), 'lexi-rules-'));
// Önellenőrzés: ugyanezek a próbák egy hibás szabályt észrevesznek-e
const LOOSE = {
  'bárki, aki be van jelentkezve': 'match /users/{userId}/data/{docId} { allow read, write: if request.auth != null; }',
  'olvasás mindenkinek': 'match /users/{userId}/data/{docId} { allow read; allow write: if request.auth.uid == userId; }',
  'e-mail alapú azonosítás': "match /users/{userId}/data/{docId} { allow read, write: if request.auth.token.email == 'kozos@example.com'; }",
  'minden más út is nyitva': 'match /users/{userId}/data/{docId} { allow read, write: if request.auth.uid == userId; } match /{path=**} { allow read, write: if request.auth != null; }',
  'a központ minden bejelentkezettnek': 'match /dev/registry { allow read, write: if request.auth != null; }',
  'a központ e-mail alapján': "match /dev/registry { allow read, write: if request.auth.token.email == 'kozos@example.com'; }",
  'bárki fejlesztővé teheti magát': 'match /admins/{uid} { allow read, write: if request.auth.uid == uid; }',
  'a fejlesztő mindenhez hozzáfér': 'match /{path=**} { allow read, write: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid)); }'
};
let failed = 0;
try {
  console.log(`Firestore-szabályok próbája: ${path.relative(ROOT, RULES)}\n`);
  const loose = Object.entries(LOOSE).map(([name, body], i) => { const file = path.join(dir, `${i}.rules`); writeFileSync(file, `rules_version = '2';\nservice cloud.firestore { match /databases/{database}/documents { ${body} } }\n`); return [name, file]; });
  const own = await runCases(jar, RULES);
  own.forEach(r => { if (!r.ok) failed++; console.log(`  ${r.ok ? 'rendben' : 'HIBA   '}  ${r.name}: ${r.want === OK ? 'engedélyezve' : r.want === MISSING ? 'nincs ilyen dokumentum' : 'elutasítva'}${r.ok ? '' : ` kellene, a válasz ${r.got}`}`); });
  console.log('\n  Önellenőrzés: szándékosan hibás szabályok');
  for (const [name, file] of loose) {
    const caught = (await runCases(jar, file)).filter(r => r.want === DENIED && !r.ok).length; // csak az számít, amit elutasítani kellett volna
    if (!caught) failed++;
    console.log(`  ${caught ? 'rendben' : 'HIBA   '}  „${name}”: ${caught ? `${caught} próba jelzi` : 'egyik próba sem jelzi'}`);
  }
  console.log(`\nFirestore-szabályok: ${CASES.length + loose.length - failed}/${CASES.length + loose.length} rendben`);
} finally { rmSync(dir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
