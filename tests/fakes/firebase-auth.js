// A gstatic Firebase Auth helyettesítője: a teszt a globalThis.__fakeAuth.emit(user)-rel "jelentkezik be"
const listeners = [];
globalThis.__fakeAuth = { emit: user => Promise.all(listeners.map(cb => cb(user))) };
export function getAuth() { return {}; }
export class GoogleAuthProvider { params = {}; setCustomParameters(p) { this.params = p; return this; } }
// A Google-ablakot a teszt adja: globalThis.__fakeAuth.popup(provider) → a belépő fiók
export async function signInWithPopup(_auth, provider) {
  if (!globalThis.__fakeAuth.popup) throw new Error('A tesztben nincs popup');
  const user = await globalThis.__fakeAuth.popup(provider);
  await globalThis.__fakeAuth.emit(user);
  return { user };
}
export async function signOut() { await globalThis.__fakeAuth.emit(null); }
export function onAuthStateChanged(_auth, cb) { listeners.push(cb); return () => {}; }
