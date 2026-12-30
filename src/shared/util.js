export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const ic = (n) => `<ha-icon icon="${esc(n.includes(':') ? n : 'mdi:' + n)}" aria-hidden="true"></ha-icon>`;
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const WX = {
  'clear-night': 'Clear',
  cloudy: 'Cloudy',
  fog: 'Fog',
  hail: 'Hail',
  lightning: 'Lightning',
  'lightning-rainy': 'Storms',
  partlycloudy: 'Partly cloudy',
  pouring: 'Pouring',
  rainy: 'Rain',
  snowy: 'Snow',
  'snowy-rainy': 'Sleet',
  sunny: 'Sunny',
  windy: 'Windy',
  'windy-variant': 'Windy',
  exceptional: 'Weather warning',
};
export const uniq = (a) => [...new Set(a)],
  words = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');
export const num = (x) => x != null && x !== '' && isFinite(x),
  deg = (x) => (num(x) ? Math.round(x) + '°' : '–');
