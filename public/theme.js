// Ustawia tryb dzienny albo nocny przed pierwszym malowaniem strony, żeby nocą nie błysnęła na jasno.
// Osobny plik, bo skrypty inline są zablokowane. Dalej trybem zarządza src/app/core/theme.ts.
(() => {
  let choice = null;
  try {
    choice = localStorage.getItem('theme');
  } catch {
    // Zablokowana pamięć przeglądarki: zostaje ustawienie systemu.
  }
  const night = choice ? choice === 'night' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = night ? 'night' : 'day';
})();
