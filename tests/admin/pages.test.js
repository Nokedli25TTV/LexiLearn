// A fejlesztői központ 2. fázisának három nyilvántartási oldala.
import { describe, it, expect } from 'vitest';
import { readData } from '../../tools/admin-git.mjs';
import { roadmap } from '../../admin/js/roadmap.js';
import { worklog } from '../../admin/js/worklog.js';
import { tasksPage } from '../../admin/js/tasks.js';
import { releaseState, RELEASE_STATE } from '../../admin/js/derive.js';
const data = readData();
const snapshot = { commits: [
 { sha: 'abcdef1234567', message: 'Olvasó fejlesztés\n\nFeladat: LL-002', subject: 'Olvasó fejlesztés' },
 { sha: '1234567abcdef', message: 'Szinkron javítás\n\nFeladat: LL-006', subject: 'Szinkron javítás' }
]};
describe('Roadmap', () => {
 it('minden mérföldkövet és a tényleges feladatszámot mutatja', () => {
  const page=roadmap(data); expect(page.textContent).toContain('Olvasmányok 2.0');
  expect(page.textContent).toContain('Japán kiadás, V13.178'); expect(page.textContent).toContain('Spanyol A1–A2');
  expect(page.querySelectorAll('.roadmap-card')).toHaveLength(data.roadmap.length); expect(page.querySelector('[data-w]')).not.toBeNull();
 });
 it('a függőségeket és a specifikáció hivatkozását is megjeleníti', () => {
  const page=roadmap(data); expect(page.textContent).toContain('Szinkron, fiókok, biztonság');
  expect(page.textContent).toContain('docs/OLVASMANYOK-2.md');
 });
});
describe('Munkanapló', () => {
 it('nap szerint csoportosít és a bejegyzéseket a feladatokhoz köti', () => {
  const page=worklog(data,snapshot); expect(page.querySelectorAll('.log-day').length).toBeGreaterThan(0);
  expect(page.textContent).toContain('Olvasó: új műfajok'); expect(page.textContent).toContain('LL-002'); expect(page.textContent).toContain('abcdef1');
 });
 it('dátum és projekt szerint szűrhető, és a szűrő törölhető', () => {
  const page=worklog(data,snapshot), date=page.querySelector('[data-filter="day"]'), project=page.querySelector('[data-filter="project"]');
  date.value='2026-12-17'; date.dispatchEvent(new Event('change')); expect(page.querySelectorAll('.log-day')).toHaveLength(1);
  project.value='spanyol'; project.dispatchEvent(new Event('change')); expect(page.textContent).toContain('Nincs bejegyzés');
  page.querySelector('button').click(); expect(page.textContent).toContain('Olvasó: új műfajok');
 });
});
describe('Feladatok', () => {
 it('a teljes feladatlistát mutatja, részletekkel és kiadási állapottal', () => {
  const page=tasksPage(data,snapshot); expect(page.querySelectorAll('.task-card')).toHaveLength(data.tasks.length);
  expect(page.textContent).toContain('Részfeladatok');
  // a felirat a nyilvántartásból számolt állapot, nem egy adott napon érvényes szöveg
  for(const task of data.tasks) {
   const card=[...page.querySelectorAll('.task-card')].find(c=>c.querySelector('.task-title .muted').textContent.startsWith(task.id+' '));
   expect(card.querySelector('.task-badges').textContent, task.id).toContain(RELEASE_STATE[releaseState(task,{releases:data.releases.releases,snapshot})]);
  }
 });
 it('azonosító és projekt alapján szűr, és az üres eredményt jelzi', () => {
  const page=tasksPage(data,snapshot), search=page.querySelector('[data-filter="query"]'), project=page.querySelector('[data-filter="project"]');
  search.value='HB-02'; search.dispatchEvent(new Event('input')); expect(page.querySelectorAll('.task-card')).toHaveLength(1);
  expect(page.textContent).toContain('HB-02'); project.value='spanyol'; project.dispatchEvent(new Event('change'));
  expect(page.querySelectorAll('.task-card')).toHaveLength(0); expect(page.textContent).toContain('Nincs a szűrésnek megfelelő feladat');
 });
 it('a támadó szöveg is sima szövegként jelenik meg', () => {
  const altered=structuredClone(data); altered.tasks[0].title='<img src=x onerror=alert(1)>';
  const page=tasksPage(altered,snapshot); expect(page.querySelector('img')).toBeNull(); expect(page.textContent).toContain('<img src=x onerror=alert(1)>');
 });
});
