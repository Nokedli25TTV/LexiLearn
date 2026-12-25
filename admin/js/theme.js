// A téma még a kirajzolás előtt beáll: a választott, vagy annak híján a rendszeré
(function () {
  let saved = null;
  try { saved = localStorage.getItem('kozpont_tema'); } catch { /* a tárhely tiltva: marad a rendszer témája */ }
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
