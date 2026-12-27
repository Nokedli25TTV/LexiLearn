// Közös segédek a fejlesztői központ eszközeihez: az adatfájlok betöltése és a helyi git olvasása. Csak olvas.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDocsOnly } from '../admin/js/derive.js';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..') + sep;
export const DATA_FILES = ['settings', 'projects', 'roadmap', 'tasks', 'worklog', 'releases', 'tests', 'history', 'activity'];
export const APP_FILES = ['js', 'index.html', 'sw.js', 'firebase-sync.js', 'style.css', 'recover.html', 'manifest.json', 'data-registry.js'];

export const readData = (dir = ROOT + 'admin/data/') => Object.fromEntries(DATA_FILES.map(n => [n, JSON.parse(readFileSync(`${dir}${n}.json`, 'utf8'))]));

export const git = (...args) => execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
export const tryGit = (...args) => { try { return git(...args); } catch { return null; } };
export const hasCommit = ref => tryGit('cat-file', '-e', `${ref}^{commit}`) !== null;
export const isAncestor = (a, b) => tryGit('merge-base', '--is-ancestor', a, b) !== null;

// A két hivatkozás közötti commitok, a legrégebbi elöl; a szerző neve és címe nem kerül bele
export function commitsBetween(from, to) {
  const out = git('-c', 'core.quotepath=off', 'log', '--reverse', '--abbrev=7', '--name-only', '--format=%x01%h%x02%cI%x02%s%x02%B%x03', `${from}..${to}`);
  return out.split('\x01').filter(Boolean).map(block => {
    const [head, names] = block.split('\x03'), [sha, date, subject, message] = head.split('\x02');
    const files = names.split('\n').filter(Boolean);
    return { sha: sha.slice(0, 7), date, subject, message, files, docsOnly: isDocsOnly(files) };
  });
}
export const filesAt = ref => git('-c', 'core.quotepath=off', 'ls-tree', '-r', '--name-only', ref).split('\n').filter(Boolean);
export function grepAt(ref, words) {
  if (!words.length) return [];
  const out = tryGit('grep', '-liE', words.join('|'), ref, '--', ...APP_FILES);
  return out ? out.split('\n').filter(Boolean).map(l => l.slice(l.indexOf(':') + 1)) : [];
}
