// LexiLearn – exam/bank-load.js (LL-036, LL-037)
// Az N3 kérdésbankja (n3/bank.json): az első kéréskor töltődik le, utána a memóriából, offline a service worker tárából jön. A vizsga és a
// gyenge szavak listája is innen kéri. Hiányos bankot nem ad vissza: abból nem készülhetne teljes vizsga.
import { bankGaps } from './bank.js';
import { N3_BANK_HASH, N3_BANK_URL } from './n3.js';

let _bank = null;
export const loadedBank = () => _bank;
export function loadBank(ex) {
  if (_bank) return Promise.resolve(_bank);
  return fetch(`${N3_BANK_URL}?v=${N3_BANK_HASH}`)
    .then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
    .then(bank => {
      const gaps = bankGaps(ex, bank);
      if (gaps.length) throw new Error(`Hiányos kérdésbank: ${gaps.map(g => `${g.type} ${g.have}/${g.need}`).join(', ')}`);
      return (_bank = bank);
    });
}
