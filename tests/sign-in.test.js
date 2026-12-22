// Belépés a valódi firebase-sync.js-sel: a Google mindig kérdezze meg, melyik fiókkal (V13.178). Enélkül egyetlen
// bejelentkezett Google-fióknál választó nélkül azzal léptet be, és közös eszközön nem lehet másik fiókra váltani.
import { it, expect } from 'vitest';
import { bootApp } from './harness/boot.js';
import { createFakeFirestore } from './fakes/firestore.js';

it('minden belépés kéri a Google fiókválasztóját, kilépés után is', async () => {
  globalThis.__fakeFirestore = createFakeFirestore();
  const { win } = await bootApp();
  await import('../firebase-sync.js');
  const asked = [];
  globalThis.__fakeAuth.popup = provider => { asked.push(provider.params); return { uid: 'u1', email: 'teszt@example.com' }; };
  expect((await win.LexiFirebase.signInGoogle()).uid).toBe('u1');
  await win.LexiFirebase.signOut();
  await win.LexiFirebase.signInGoogle();
  expect(asked).toEqual([{ prompt: 'select_account' }, { prompt: 'select_account' }]);
}, 30000);
