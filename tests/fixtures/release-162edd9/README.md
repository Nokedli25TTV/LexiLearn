# A kiadott verzió kliense a vegyes verziójú tesztekhez

- `cloud-store.js`: a 162edd9 commit `js/app/cloud-store.js` fájljának változatlan másolata. A `tests/mixed-version.test.js` ezzel
  játssza a régi eszközt; a teszt az ujjlenyomatát is ellenőrzi, hogy senki ne javítsa át véletlenül.

Az app nem használja, a service worker nem gyorsítótárazza.
