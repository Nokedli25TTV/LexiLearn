import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// A firebase-sync.js a Firebase SDK-t CDN URL-ről importálja; a tesztekben memóriabeli utánzatok jönnek helyette
const SDK = 'https://www.gstatic.com/firebasejs/10.13.2/';

// A tesztek rögzített helyi időt használnak (tests/harness/env.js: FIXED_NOW = 2026.09.29. 10:00 helyi idő),
// a golden kimenet magyar időzónában készült. UTC-s gépen (felhő, CI) az időbélyegek 2 órával eltérnének,
// ezért minden tesztfolyamat a magyar időzónában fut. A forks pool a gyerekfolyamatoknak továbbadja.
process.env.TZ = 'Europe/Budapest';
const fake = name => fileURLToPath(new URL(`./tests/fakes/${name}.js`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: ['firebase-app', 'firebase-auth', 'firebase-firestore'].map(name => ({ find: SDK + name + '.js', replacement: fake(name) }))
  },
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost:5599/', pretendToBeVisual: true } },
    include: ['tests/**/*.test.js'],
    // A tesztfájl végén megvárja az app függő időzítőit (lásd a fájlt)
    setupFiles: ['tests/setup/settle-timers.js'],
    testTimeout: 30000,
    // Minden tesztfájl saját, tiszta környezetet kap (a modulok állapota nem szivárog át)
    isolate: true,
    pool: 'forks'
  }
});
