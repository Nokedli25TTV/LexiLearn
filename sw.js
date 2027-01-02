/* ══════════════════════════════════════════════════════
   LexiLearn V10.5 – Service Worker
   Stratégiák:
     index.html  → Network-first (mindig a legfrissebb UI); V13.178: a válasz nem kerül a gyorsítótárba,
                   offline a saját verzió előtöltött lapja jön
     JS/CSS/ikonok → Cache-first (villámgyors indulás); V13.178: csak a saját verzió gyorsítótárából, a ?v=<saját verzió>
                   kérés az előtöltött (verzió nélküli) fájlt kapja, a más verziójú kérés a hálózatra megy, tárolás nélkül
     kanjivg/*.json → Cache-first, külön, verziófüggetlen cache-ben (V13.9)
     hang (Range / audio), Firestore, kiejtés → nem nyúl hozzá (V13.25)
     Tanulási adatok → SOHA nem kerülnek ide (IndexedDB kezeli)
══════════════════════════════════════════════════════ */

const CACHE_NAME = 'lexilearn-v13-177';
// A vonássorrend-adat (1,7 MB) igény szerint töltődik le, és az app frissítései túlélik.
// Ha a tools/build-kanjivg.mjs újragenerálja a fájlokat, ezt a nevet kell léptetni.
const KANJIVG_CACHE = 'lexilearn-kanjivg-1';
// V13.148: a leckék (course/<id>.json?v=<kivonat>) saját cache-ben, verziófüggetlenül: egy lecke csak akkor
// töltődik le újra, ha a tartalma változott (más a kivonat az URL-ben); a régi változatot ilyenkor eldobja
const COURSE_CACHE = 'lexilearn-course-1';
// V13.178: a service worker saját verziója a gyorsítótár nevéből (lexilearn-v13-178 → 13.178). Az index.html ?v= paraméterei
// és az import map ugyanezt a nevet viselik (tests/version.test.js), így az app ezzel veti össze a saját verzióját.
const VERSION = CACHE_NAME.slice('lexilearn-v'.length).replace(/-/g, '.');

const STATIC_ASSETS = [
  './index.html',
  // V13.178: a navigációs válasz már nem kerül a gyorsítótárba, ezért az adat-visszaállító lap előre: offline is megnyílik
  './recover.html',
  './style.css',
  // V13.3: ES modulok (js/) + adat-regiszter
  './js/app/accounts.js', // V13.178
  './js/app/auth-ui.js',
  './js/app/cloud-store.js',
  './js/app/dev-panel.js', // a fejlesztői panel; a központ kódja szándékosan nincs itt
  './js/app/sw.js',
  './js/core/data.js',
  './js/core/dates.js',
  './js/core/round-runs.js',
  './js/core/state.js',
  './js/core/modes.js', // V13.178: a nyelvek, módok és adatcsoportok leírása
  './js/core/preview.js', // V13.178: fejlesztés alatt álló nyelv kapcsolója
  './js/core/progress.js', // V13.178: van-e saját haladás egy adatcsoportban
  './js/core/storage.js',
  './js/core/util.js',
  './js/core/romaji.js',
  './js/core/answer.js', // V13.31
  './js/core/counters.js', // V13.32
  './js/core/store-check.js', // HB-04
  './js/core/local-store.js', './js/core/merge.js', './js/core/profile.js', './js/core/backup.js', // V13.178: két ablak és a felhő összefésülése
  './js/features/word-info.js', // V13.33
  './js/features/grammar.js', // V13.35
  './js/features/practice-views.js', // V13.155
  './js/features/modules-screen.js', // V13.174
  './js/features/course.js',
  './js/features/course-reader.js', // V13.148
  './js/features/course-quiz.js', // V13.149
  './js/features/course-text.js', // V13.149
  './js/features/lesson-status.js', // V13.173
  './js/features/course-laps.js', // V13.173
  './js/features/bookmarks.js',
  './js/goal/jlpt.js',
  './js/goal/radical-path.js',
  './js/goal/view.js',
  './js/features/import-export.js',
  './js/features/kanji-links.js',
  './js/features/learning-inspector.js',
  './js/features/leeches.js',
  './js/features/profile.js',
  './js/features/quests.js',
  './js/features/quest-launcher.js',
  './js/features/reminder.js',
  './js/features/streak.js',
  './js/features/strokes.js',
  './js/habit/goal.js',
  './js/habit/home.js',
  './js/habit/learn.js',
  './js/habit/review.js',
  './js/library/dock.js',
  './js/library/filters.js',
  './js/library/list.js',
  './js/library/menus.js',
  './js/library/playlists.js',
  './js/main.js',
  './js/practice/engine.js',
  './js/practice/flashcard.js',
  './js/practice/resume.js',
  './js/practice/sentence-build.js',
  './js/practice/tts.js',
  './js/practice/writing.js',
  './js/practice/lesson-test.js', // V13.35
  './js/practice/lesson-test-run.js', // V13.175
  './js/practice/lesson-tests-screen.js', // V13.124
  './js/features/grammar-screen.js', // V13.134
  './js/features/grammar-match.js', // V13.141
  './js/features/grammar-practice.js',
  './js/conj/engine.js', // V13.145
  './js/conj/practice.js',
  './js/conj/verbs.js', // V13.150
  './js/conj/adjectives.js', // V13.151
  './js/counter/data.js', // V13.152
  './js/counter/engine.js',
  './js/counter/practice.js',
  './js/datetime/data.js', // V13.153
  './js/datetime/engine.js',
  './js/datetime/practice.js',
  './js/sentence/data.js', // V13.157 (a mondatok: mondat/sentences.json, a leckék tárában)
  './js/sentence/engine.js',
  './js/sentence/practice.js',
  './js/listening/data.js', // V13.158 (a Mondatok mód mondatai: mondat/listening.json, a leckék tárában)
  './js/listening/engine.js',
  './js/listening/practice.js',
  './js/patterns/data.js', // V13.159 (a minták: mondat/patterns.json, a leckék tárában)
  './js/patterns/engine.js',
  './js/patterns/practice.js',
  './js/production/engine.js', // V13.160 (a mondatok a Nyelvtani minták és a Mondat-Mester adatából)
  './js/production/practice.js',
  './js/masu/data.js', // V13.161 (a NihonCore Alap igék adata)
  './js/masu/engine.js',
  './js/masu/practice.js',
  './js/path/data.js', // V13.163 (a tanulási út: a NihonCore útjának lépései és fejezetei)
  './js/path/engine.js',
  './js/path/session.js',
  './js/path/view.js',
  './js/exam/bank.js', // LL-036 (az N3 próbavizsga: kérdésbank, nézetek, a vizsga leírása)
  './js/exam/bank-view.js',
  './js/exam/n3.js',
  './js/exam/bank-load.js', // LL-037 (az N3 eredménye: területek, felkészültség, összehasonlítás)
  './js/exam/score.js',
  './js/exam/score-view.js',
  './js/exam/data.js', // V13.164 (a dolgozatok: a NihonCore kis tesztjei, nagy dolgozatai és próbavizsgái)
  './js/exam/engine.js',
  './js/exam/practice.js',
  './js/exam/stats.js', // V13.165 (a Statisztika Dolgozatok füle)
  './js/stats/grammar-stats.js', // V13.146
  './js/kana/data.js', // V13.139
  './js/kana/store.js',
  './js/kana/views.js',
  './js/kana/quiz.js',
  './js/reading/text.js', // V13.176
  './js/reading/store.js',
  './js/reading/views.js',
  './js/reading/words.js', // V13.177
  './js/reading/quiz.js',
  './js/reading/attempts.js', // V13.178 (a félbehagyott szövegértési próbálkozás az eszközön)
  './js/reading/coverage.js', // Olvasmányok 2.0: személyes szókincsfedettség
  './js/reading/ja-html.js', // Olvasmányok 2.0: a furiganás és vegyes szöveg közös megjelenítése
  './js/spanish/cards.js', // a spanyol szó a kártyákon, a szólapon és a válasz után
  './js/spanish/check.js', // pontos válaszellenőrzés a ragozáshoz és a nyelvtani feladatokhoz
  './js/spanish/conjugate.js', // a spanyol ragozómotor
  './js/spanish/index.js', // a spanyol tananyag indexe; maga a tananyag (es/) nincs előtöltve
  './js/spanish/lessons.js', // a spanyol nyelvtan és leckefeladatok betöltése
  './js/spanish/modules.js', // a spanyol gyakorlómodulok oldalai és a nyelvtani magyarázatok
  './js/spanish/practice.js', // a spanyol modulok köre
  './js/spanish/progress.js', // a spanyol modulok haladása
  './js/spanish/stats.js', // a spanyol nyelvtan és ragozás a Statisztikában
  './js/spanish/tasks.js', // a körök kérdései és lehetőségei
  './js/spanish/words.js', // a spanyol szavak betöltése és beépítése
  './js/srs/fsrs.js',
  './js/srs/schedule.js',
  './js/stats/model.js',
  './js/stats/view.js',
  './js/stats/insights.js',
  './js/stats/week.js',
  './js/ui/ask.js', // V13.178: eldöntendő kérdés párbeszédablakban
  './js/ui/confetti.js',
  './js/ui/module-card.js', // V13.154
  './js/ui/motion.js',
  './js/ui/romaji-peek.js', // V13.142
  './js/ui/screens.js',
  './js/ui/store-error.js', // HB-04
  './js/ui/nav.js', // V13.166 (nyelv és tanulási terület a fejlécben)
  './js/ui/swipe.js',
  './js/ui/theme.js',
  './js/ui/toast.js',
  './js/ui/viewport-fix.js',
  './firebase-sync.js',
  './data.js',
  './japanese_words.js',
  './jlpt_n3_words.js',
  './dekiru.js',
  './dekiru2.js',
  './kanji_data.js',
  './radicals_data.js',
  './japanese_sentences.js',
  './japanese_sentences2.js',
  './japanese_sentences3.js', // V13.111
  './english_sentences2.js',
  './word_notes.js', // V13.33
  './course_index.js', // V13.148
  './reading_index.js', // V13.176
  './grammar_n3.js', // V13.134
  './kanji_notes.js', // V13.66
  './data-registry.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './favicon.ico',
  './vendor/localforage-1.10.0.min.js', // HB-04: a telepítés része: nélküle az új verzió el sem indul, és a régi marad érvényben
  // V13.178: a Firebase SDK (a firebase-sync.js importjai; a két nagyobb csak a firebase-app.js-t importálja) is előre.
  // Eddig csak az első megnyitás utáni újratöltéskor került a gyorsítótárba; újratöltés nélkül offline hiányozna.
  'https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js'
];

/* ── TELEPÍTÉS ────────────────────────────────────────── */
self.addEventListener('install', event => {
  console.log('[SW] Telepítés – statikus fájlok cache-be mentése...');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      const local    = STATIC_ASSETS.filter(u => !u.startsWith('http'));
      const external = STATIC_ASSETS.filter(u =>  u.startsWith('http'));
      // V13.22: cache: 'reload' – a böngésző HTTP-gyorsítótárát (GitHub Pages: 10 perc) megkerülve, különben
      // egy friss kiadás után a verziószám nélküli modulok régi példánya kerülhetne az új cache-be,
      // és a következő verzióig ott is maradna (cache-first)
      // V13.167: a külső fájl CORS-kéréssel jön (a kiszolgálója engedi). A korábbi no-cors kérés átlátszatlan
      // (0-s állapotú) választ adott, amit a cache.add() mindig elutasít: a fájl így sosem került a cache-be, és
      // offline csak a böngésző saját gyorsítótárából jöhetett. A CORS-os válasz az oldal sima <script> kérésére is jó.
      return cache.addAll(local.map(u => new Request(u, { cache: 'reload' }))).then(() =>
        Promise.allSettled(
          external.map(url =>
            cache.add(new Request(url, { mode: 'cors', credentials: 'omit' })).catch(() =>
              console.warn('[SW] Külső CDN cache sikertelen:', url)
            )
          )
        )
      );
    })
  );
  self.skipWaiting();
});

/* ── AKTIVÁLÁS: régi cache-ek takarítása ─────────────── */
self.addEventListener('activate', event => {
  console.log('[SW] Aktiválás – régi cache verziók törlése...');
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME && k !== KANJIVG_CACHE && k !== COURSE_CACHE).map(k => {
        console.log('[SW] Régi cache törölve:', k);
        return caches.delete(k);
      }))
    ).then(() => self.clients.claim())
  );
  // V13.178: az átvétel (clients.claim) az első megnyitáskor sem tölti újra az oldalt: a js/app/sw.js csak akkor
  // jelez, ha egy korábbi vezérlőt egy más verziójú vált fel, és akkor is csak értesítőt mutat
});

/* ── ÜZENETKEZELŐ: frissítési parancs az apptól (js/app/sw.js) ── */
self.addEventListener('message', event => {
  // V13.178: az app megkérdezi az új vezérlő verzióját (js/app/sw.js): azonos verziónál nincs teendő, eltérőnél értesítő
  if (event.data?.type === 'GET_VERSION') {
    event.ports?.[0]?.postMessage({ type: 'VERSION', version: VERSION });
    return;
  }
  // A V13.177 oldalainak Frissítés gombja is ezt küldi; a telepítés amúgy is azonnal aktivál (skipWaiting)
  if (event.data?.type === 'SKIP_WAITING') {
    console.log('[SW] SKIP_WAITING üzenet fogadva – azonnali frissítés.');
    self.skipWaiting();
  }
});

/* V13.25: a külső kérések közül csak ezek a hosztok kerülnek a cache-be (betűk, Firebase SDK).
   Minden mást (a kiejtés hangja, a Firestore) a böngésző kezel, a service worker nem nyúl hozzá.
   V13.167: a zászlók kiszolgálója (flagcdn.com) kikerült: a V13.166 óta a zászlók az index.html SVG-i. */
const CACHEABLE_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com']);

/* ── FETCH: kettős stratégia ─────────────────────────── */
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // V13.25: hang és videó soha nem megy át a service workeren: az <audio> Range fejléccel kér, és a Safari a
  // service workeren átadott, nem részleges (200) választ nem mindig játssza le. A kiejtés kérése így közvetlen.
  if (event.request.headers.has('range') || event.request.destination === 'audio' || event.request.destination === 'video') return;
  if (url.origin !== self.location.origin && !CACHEABLE_HOSTS.has(url.hostname)) return;
  // A fejlesztői központ a tanulói app gyorsítótárába nem kerül be, és offline sem az app lapja jön helyette (js/app/dev-panel.js)
  if (event.request.destination === 'iframe' || (url.origin === self.location.origin && url.pathname.includes('/admin/'))) return;

  const isNavigation = event.request.mode === 'navigate' || event.request.destination === 'document';

  /* V13.9: vonássorrend (kanjivg/n5.json … n1.json): cache-first a saját cache-ben */
  if (url.origin === self.location.origin && url.pathname.includes('/kanjivg/')) {
    event.respondWith(
      caches.open(KANJIVG_CACHE).then(async cache => {
        const cached = await cache.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        const networkRes = await fetch(event.request);
        if (networkRes && networkRes.ok) await cache.put(event.request, networkRes.clone());
        return networkRes;
      })
    );
    return;
  }

  /* V13.148: leckék: cache-first a pontos URL-re (a kivonattal); új változatnál a régi kimegy.
     V13.157: a Mondat-Mester mondatai (mondat/sentences.json) ugyanígy; V13.158: a Hallás & Kiejtés mondatai
     (mondat/listening.json) is; V13.159: a Nyelvtani minták (mondat/patterns.json) is; V13.176: az olvasmányok (reading/<id>.json) is; LL-036: az N3
     próbavizsga kérdésbankja (n3/bank.json) is.
     A spanyol tananyag (es/*.json) is; ennek a már letöltött régebbi változata is jó, ha az új most nem érhető el: nélküle egy frissítés
     után, kapcsolat nélkül az egész nyelv üres volna */
  const isSpanish = /\/es\/(?:lessons\/)?[\w-]+\.json$/.test(url.pathname);
  if (url.origin === self.location.origin && (isSpanish || url.pathname.includes('/course/') || url.pathname.includes('/mondat/') || /\/(?:reading|n3)\/[\w-]+\.json$/.test(url.pathname))) {
    event.respondWith(
      caches.open(COURSE_CACHE).then(async cache => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const older = () => (isSpanish ? cache.match(event.request, { ignoreSearch: true }) : undefined);
        let networkRes;
        try { networkRes = await fetch(event.request); } catch (err) {
          const res = await older();
          if (res) return res;
          throw err;
        }
        if (networkRes && !networkRes.ok) networkRes = (await older()) || networkRes;
        else if (networkRes) {
          await cache.put(event.request, networkRes.clone());
          const old = (await cache.keys()).filter(r => { const u = new URL(r.url); return u.pathname === url.pathname && u.search !== url.search; });
          await Promise.all(old.map(r => cache.delete(r)));
        }
        return networkRes;
      })
    );
    return;
  }

  if (isNavigation) {
    /* index.html: Network-first. V13.178: a válasz nem kerül a gyorsítótárba. Korábban igen, és ha a kiadás után a még
       régi service worker alatt nyílt meg az új lap, az felülírta az előtöltött index.html-t: offline az új lap a régi
       verzió fájljaival indult volna. Offline a saját verzió előtöltött lapja jön (a recover.html is előtöltött). */
    event.respondWith(
      fetch(event.request).catch(async () => {
        console.log('[SW] Offline: a lap a saját gyorsítótárból.');
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(event.request, { ignoreSearch: true })) || cache.match('./index.html');
      })
    );
  } else {
    /* Statikus fájlok: Cache-first. V13.178: csak a saját verzió gyorsítótárából. A ?v=<saját verzió> kérés (index.html,
       import map) az előtöltött, verzió nélküli fájlt kapja, így az első megnyitás utáni újratöltés nélkül is indul
       offline. A más verziójú kérés a hálózatra megy, és nem kerül a tárba: régi és új fájl nem keveredhet. */
    const v = url.origin === self.location.origin ? url.searchParams.get('v') : null;
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        const exact = await cache.match(event.request);
        if (exact) return exact;
        if (v === VERSION) {
          const pre = await cache.match(event.request, { ignoreSearch: true });
          if (pre) return pre;
        }
        const networkRes = await fetch(event.request);
        if (v !== null && v !== VERSION) return networkRes;
        if (!networkRes || networkRes.status !== 200 || networkRes.type === 'opaque') return networkRes;
        cache.put(event.request, networkRes.clone()).catch(() => {});
        return networkRes;
      })
    );
  }
});
