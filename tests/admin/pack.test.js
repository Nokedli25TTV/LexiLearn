// Az app fejlesztői paneljének adatfájlja (npm run admin:data): a panel elfogadja, és hibás vagy magánadatot tartalmazó nyilvántartásból nem készül
import { expect, it } from 'vitest';
import { PACK_FORMAT, buildPack } from '../../tools/admin-export.mjs';
import { readData } from '../../tools/admin-git.mjs';
import { _devTest } from '../../js/app/dev-panel.js';

const data = readData();
it('a valódi nyilvántartásból készült adatfájlt a panel elfogadja, és elfér egy dokumentumban', () => {
  const text = buildPack(data, null, new Date('2026-12-25T10:00:00Z')), pack = _devTest.parsePack(text);
  expect(pack).toEqual({ _format: PACK_FORMAT, at: '2026-12-25T10:00:00.000Z', data, snapshot: null });
  expect(Buffer.byteLength(text)).toBeLessThan(600000);
});
it('e-mail-címmel, kulccsal vagy hibás hivatkozással nem készül el', () => {
  const bad = change => () => buildPack({ ...data, tasks: data.tasks.map((t, i) => (i ? t : { ...t, ...change })) }, null);
  expect(bad({ why: 'valaki@example.com' })).toThrow('nem készült el');
  expect(bad({ why: 'ghp_' + 'a'.repeat(30) })).toThrow('nem készült el');
  expect(bad({ milestone: 'nincs-ilyen' })).toThrow('nem készült el');
});
