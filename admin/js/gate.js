// A kiadási folyamat számításai: mi hiányzik a jelölt élesítéséhez, és melyik feladat hol áll. Tiszta függvények; a kapu
// (tools/release-gate.mjs) és a Kiadások oldal ugyanezt használja, így a felület nem mondhat mást, mint ami a main előtt áll.
import { STATUS, MAIN_RULES, approvalValid, guardValid, commitsOfTask, contains, releaseState, dayOf, short } from './derive.js';
import { SUITE_KEYS } from './stats.js';

// A kiadási őr tételei, és hogy melyik réteg találta őket
export const KIND = {
  'feladat-nelkul': 'Nincs feladata', 'tiltott-projekt': 'Tiltott projekt commitja', 'zarolt-commit': 'Zárolt munka más fájlt is érint', befejezetlen: 'Le nem zárt feladat commitja',
  'tiltott-fajl': 'Tiltott projekt fájlja', 'zarolt-fajl': 'Külön döntésre váró fájl', 'tiltott-szoveg': 'Tiltott projekt szövege az app-kódban', 'nem-eloretekerheto': 'Nem tekerhető előre',
  'folosleges-kivetel': 'Érvénytelen vagy fölösleges kivétel'
};
export const LAYERS = [
  ['Nyilvántartás', 'Minden commitnak lezárt feladata van, engedélyezett projektből.', ['feladat-nelkul', 'tiltott-projekt', 'zarolt-commit', 'befejezetlen']],
  ['Útvonal', 'Nincs benne tiltott projekt fájlja vagy zárolt fájl.', ['tiltott-fajl', 'zarolt-fajl']],
  ['Szöveg', 'Az app kódjában nincs tiltott projekt szövege.', ['tiltott-szoveg']],
  ['Előzmény és kivétel', 'Az éles verzió folytatása, és minden kivétele szükséges.', ['nem-eloretekerheto', 'folosleges-kivetel']]
];
export const layersOf = guard => LAYERS.map(([title, rule, kinds]) => ({ title, rule, problems: (guard?.problems || []).filter(p => kinds.includes(p.kind)) }));

// Egy commit CI-je akkor teljes, ha mind az öt tesztcsoport lefutott, és egyikben sincs sikertelen
export const fullGreen = run => run?.result === 'sikeres' && SUITE_KEYS.every(k => run[k]?.[0] > 0 && run[k][1] === 0);
const lastRun = (tests, commit, on = () => true) => tests.filter(t => t.commit === commit && t.result !== 'megszakitva' && on(t)).sort((a, b) => a.date.localeCompare(b.date)).at(-1) || null;

// Egy kiadás útja, lépésenként: kesz, hianyzik, hiba vagy ismeretlen. Az első öt a kapu: mind kell a main előreléptetéséhez.
// live: { commit, commits } az éles állapot; tip: a kiadási ág vége a GitHubon (undefined: nem ismert, null: nincs ilyen ág)
export function releaseSteps(release, { tests = [], live = null, tip, main = 'main' } = {}) {
  const c = release.candidate ? short(release.candidate) : null, shipped = !!c && !!live?.commits?.map(short).includes(c), out = [];
  const step = (id, title, state, text) => out.push({ id, title, state, text });
  if (!c) step('jelolt', 'Jelölt', 'hianyzik', 'Még nincs kijelölt commit.');
  else if (tip !== undefined && !shipped && tip !== c) step('jelolt', 'Jelölt', 'hiba', tip ? `A ${release.branch} ág vége ${tip}, a jelölt ${c}.` : `A ${release.branch || 'kiadási'} ág nincs a GitHubon.`);
  else step('jelolt', 'Jelölt', 'kesz', `${c}${release.branch ? `, a ${release.branch} ágon` : ''}`);

  if (shipped) step('alap', 'Az éles verzióra épül', 'kesz', `Az alapja ${short(release.base)}.`);
  else if (!live?.commit) step('alap', 'Az éles verzióra épül', 'ismeretlen', 'Az éles commit nem ismert, mert nincs GitHub-adat.');
  else if (short(live.commit) !== short(release.base)) step('alap', 'Az éles verzióra épül', 'hiba', `Az éles commit ${short(live.commit)}, a jelölt alapja ${short(release.base)}. Az éles verzióról induló új jelölt kell.`);
  else step('alap', 'Az éles verzióra épül', 'kesz', `Az alapja a mostani éles commit, ${short(release.base)}.`);

  if (!c || !release.guard || release.guard.candidate !== c) step('or', 'Kiadási őr', 'hianyzik', 'Ezt a jelöltet az őr még nem nézte.');
  else step('or', 'Kiadási őr', guardValid(release) ? 'kesz' : 'hiba', guardValid(release) ? `${release.guard.commits} commit, ${release.guard.tasks.length} kész feladat, tiltott vagy zárolt tartalom nincs.` : `${release.guard.problems.length} tétel miatt megállította.`);

  const run = c && (lastRun(tests, c, t => t.branch !== main) || lastRun(tests, c));
  if (!run) step('ci', 'Teljes CI', 'hianyzik', 'Ezen a commiton még nincs befejezett futás.');
  else step('ci', 'Teljes CI', fullGreen(run) ? 'kesz' : run.result === 'sikeres' ? 'hianyzik' : 'hiba', fullGreen(run) ? `Mind az öt tesztcsoport sikeres, ${dayOf(run.date)}, ${run.branch}.` : run.result === 'sikeres' ? 'A futás nem tartalmazza mind az öt tesztcsoportot.' : `A legutóbbi futás elbukott, ${dayOf(run.date)}.`);

  if (!release.approval) step('jovahagyas', 'Jóváhagyás', 'hianyzik', 'Pontosan erre a commitra szóló kiadási jóváhagyás kell. A fejlesztési engedély nem az.');
  else if (!approvalValid(release)) step('jovahagyas', 'Jóváhagyás', 'hiba', release.approval.commit ? `A jóváhagyás a(z) ${release.approval.commit} commitra szól, nem a jelöltre. Új jóváhagyás kell.` : 'A jóváhagyás nem nevez meg commitot.');
  else step('jovahagyas', 'Jóváhagyás', 'kesz', `${release.approval.date}, a(z) ${c} commitra.`);

  if (shipped) step('eles', 'Élesben', 'kesz', release.started ? `A ${main} ág ${release.started} óta tartalmazza.` : `A ${main} ág tartalmazza.`);
  else step('eles', 'Élesben', live ? 'hianyzik' : 'ismeretlen', live ? `A ${main} ág előreléptetése külön lépés, a jóváhagyás nem indítja el.` : 'Az éles állapothoz GitHub-adat kell.');
  const after = shipped && lastRun(tests, c, t => t.branch === main);
  step('utana', 'Ellenőrzés élesítés után', after ? (fullGreen(after) ? 'kesz' : 'hiba') : 'hianyzik', after ? `A ${main} ág CI-je ${fullGreen(after) ? 'sikeres' : 'elbukott'}, ${dayOf(after.date)}.` : `A ${main} ág CI-je még nem futott le ezen a commiton.`);
  return out;
}
const GATE = ['jelolt', 'alap', 'or', 'ci', 'jovahagyas'];
export function gateOf(steps) {
  const own = steps.filter(s => GATE.includes(s.id)), open = own.filter(s => s.state !== 'kesz');
  return { open, ready: !open.length, state: !open.length ? 'nyitva' : open.some(s => s.state === 'hiba') ? 'hiba' : 'var', shipped: steps.find(s => s.id === 'eles').state === 'kesz' };
}

export const COLUMNS = [
  { id: 'nem-kesz', title: 'Tesztelésre vár', states: ['nem-kesz'] }, { id: 'kiadasra-var', title: 'Kiadásra vár', states: ['kiadasra-var', 'reszben-eles'] },
  { id: 'jovahagyva', title: 'Jóváhagyva', states: ['jovahagyva'] }, { id: 'eles', title: 'Éles', states: ['eles'] }, { id: 'kizart', title: 'Kizárt', states: ['kizart', 'kulon-dontes'] }
];
// Minden kiadandó feladat pontosan egy oszlopban, az indokával. Ami csak leírás vagy a központ kódja, az nem kerül be, csak a száma.
export function releaseBoard(data, snapshot = null) {
  const list = data.releases.releases, ctx = { releases: list, snapshot }, state = new Map(data.tasks.map(t => [t.id, releaseState(t, ctx)]));
  const project = new Map(data.projects.map(p => [p.id, p])), carrier = t => list.find(r => r.guard?.tasks?.includes(t.id));
  const ported = Object.assign({}, ...list.map(r => r.ported || {})), live = new Set((snapshot?.live?.commits || []).map(short)), known = new Map((snapshot?.commits || []).map(c => [c.sha, c]));
  const why = t => {
    const r = carrier(t), s = state.get(t.id), done = t.subtasks.filter(x => x.done).length;
    if (s === 'nem-kesz') return `${STATUS[t.status]}${t.subtasks.length ? `, ${done} / ${t.subtasks.length} részfeladat kész` : ''}`;
    if (s === 'jovahagyva') return `${r.id}, jóváhagyva ${r.approval.date}`;
    if (s === 'eles') return r ? `${r.id}${r.started ? `, ${r.started}` : ''}` : 'Az éles verzió része';
    if (s === 'reszben-eles') return `Részben éles. Hiányzik: ${commitsOfTask(t, snapshot?.commits).filter(c => !known.get(c)?.docsOnly && !known.get(c)?.toolOnly && !contains(live, c, ported)).join(', ')}`;
    if (s === 'kiadasra-var') return r ? `A ${r.id} jelöltjében van, a jóváhagyás hiányzik` : 'Kész, de egyik jelöltben sincs benne';
    if (s === 'kulon-dontes') return data.releases.holds.find(x => x.task === t.id)?.reason || 'Külön döntésre vár';
    return `${project.get(t.project)?.name}: nem kiadható projekt`;
  };
  const newest = (a, b) => (b.closed || b.opened).localeCompare(a.closed || a.opened) || b.id.localeCompare(a.id);
  return { columns: COLUMNS.map(c => ({ ...c, tasks: data.tasks.filter(t => c.states.includes(state.get(t.id))).sort(newest).map(t => ({ task: t, why: why(t) })) })), rest: data.tasks.filter(t => state.get(t.id) === 'nincs-kiadando').length };
}

// A main ág védelme a GitHubon: mi hiányzik abból, amit a .github/main-vedelem.json előír
export function protectionOf(protection, needed = []) {
  if (!protection) return null;
  const rules = new Set(protection.rules), checks = new Set(protection.checks);
  const items = [
    ...['Az előzménye nem írható át', 'Az ág nem törölhető'].map((title, i) => ({ title, on: rules.has(MAIN_RULES[i]) })),
    ...needed.map(name => ({ title: `Kötelező ellenőrzés: ${name}`, on: checks.has(name) }))
  ];
  return { items, on: items.every(i => i.on), any: items.some(i => i.on) };
}
