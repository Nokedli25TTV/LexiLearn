// A main előtti kapu: egy jelölt csak akkor mehet élesbe, ha minden feltétele teljesül. Használat:
//   npm run release:gate [-- --release V13.180]     tételes kiírás; a kilépési kód 0, ha mehet, 1, ha nem
//   node tools/release-gate.mjs --ci                ugyanez a GitHub Actions kimenetéhez (kiadasi-or.yml)
// Csak olvas: a main ágat nem lépteti, jóváhagyást nem ír. Az őrt a jelöltön újra lefuttatja, az elmentett eredménynek nem hisz.
import { pathToFileURL } from 'node:url';
import { short } from '../admin/js/derive.js';
import { KIND, gateOf, releaseSteps } from '../admin/js/gate.js';
import { git, readData, tryGit, hasCommit, isAncestor } from './admin-git.mjs';
import { checkData } from './admin-check.mjs';
import { runGuard } from './release-guard.mjs';

// Az ágak vége a GitHubon most, nem a helyi másolat szerint, egyetlen kérésben. Hiányzó ágnál null; hálózat nélkül az egész null
export function remoteTips(...branches) {
  const out = tryGit('ls-remote', 'origin', ...branches.map(b => `refs/heads/${b}`));
  if (out === null) return null;
  const at = new Map(out.split('\n').filter(Boolean).map(l => l.split('\t')).map(([sha, ref]) => [ref, short(sha)]));
  return branches.map(b => at.get(`refs/heads/${b}`) || null);
}

export function checkGate(data, release) {
  const { liveBranch: main } = data.settings, [liveTip, tip] = remoteTips(main, release.branch || 'nincs-ag') || [], guard = release.candidate ? runGuard(data, release) : null;
  const live = liveTip && hasCommit(liveTip) ? { commit: liveTip, commits: guard && isAncestor(release.candidate, liveTip) ? [liveTip, release.candidate] : [liveTip] } : null;
  const steps = releaseSteps({ ...release, guard }, { tests: data.tests, live, tip, main }), gate = gateOf(steps), errors = checkData(data);
  if (!errors.length) return { steps, guard, ...gate };
  // hibás nyilvántartás alapján semmi nem mehet ki
  const broken = { id: 'nyilvantartas', title: 'Nyilvántartás', state: 'hiba', text: `${errors.length} hiba, az első: ${errors[0]}` };
  return { steps: [broken, ...steps], guard, open: [broken, ...gate.open], ready: false, state: 'hiba', shipped: gate.shipped };
}

const MARK = { kesz: 'rendben ', hianyzik: 'hiányzik', hiba: 'HIBA    ', ismeretlen: 'ismeretlen' };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ci = process.argv.includes('--ci'), at = process.argv.indexOf('--release'), data = readData();
  const release = at < 0 ? data.releases.releases.at(-1) : data.releases.releases.find(r => r.id === process.argv[at + 1]);
  if (!release) { console.error(`Nincs ilyen kiadás: ${process.argv[at + 1]}`); process.exit(2); }
  const g = checkGate(data, release), text = g.shipped ? `${release.id} már élesben van, nincs élesítésre váró jelölt.` : g.ready ? `${release.id}: minden feltétel teljesül, az élesítés engedélyezett.` : `${release.id}: ${g.open.map(s => s.title).join(', ')}`;
  if (ci) {
    // egy sor egy kulcs; a commit azonosítója a git kimenete, nem a nyilvántartás szövege
    const sha = release.candidate && tryGit('rev-parse', '--verify', `${release.candidate}^{commit}`)?.trim();
    console.log([`commit=${sha || ''}`, `state=${g.shipped || !sha ? 'skip' : { nyitva: 'success', hiba: 'failure', var: 'pending' }[g.state]}`, `text=${text.replace(/\s+/g, ' ').slice(0, 135)}`].join('\n'));
    process.exit(0);
  }
  console.log(`${release.id}, jelölt: ${release.candidate || 'nincs'}, alap: ${release.base}`);
  for (const s of g.steps) console.log(`  ${MARK[s.state]}  ${s.title}: ${s.text}`);
  if (g.guard && !g.guard.ok) for (const p of g.guard.problems.slice(0, 12)) console.log(`      ${KIND[p.kind]}: ${p.item}  ${p.text}`);
  if (!g.shipped && g.guard) {
    const files = git('-c', 'core.quotepath=off', 'diff', '--name-status', release.base, release.candidate).split('\n').filter(Boolean);
    console.log(`  Módosított fájlok az éles verzióhoz képest: ${files.length}${process.argv.includes('--files') ? '\n' + files.map(f => '    ' + f.replace('\t', '  ')).join('\n') : ' (felsorolás: --files)'}`);
  }
  console.log(g.shipped ? text : g.ready ? `Mehet: ${text}` : `Nem mehet. Nyitott feltétel: ${g.open.map(s => s.title).join(', ')}.`);
  process.exit(g.ready || (g.shipped && g.state !== 'hiba') ? 0 : 1);
}
