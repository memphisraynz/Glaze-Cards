export const fmt = (h, t, o) =>
  new Intl.DateTimeFormat(h.locale?.language || 'en-AU', { timeZone: h.config?.time_zone, ...o }).format(
    new Date(t * 1000),
  );
export const clock = (h, t) =>
  fmt(h, t, { hour: 'numeric', minute: '2-digit', ...(h.locale?.time_format == '24' ? { hourCycle: 'h23' } : {}) });
export const dayOf = (h, t) => {
  const k = (x) => fmt(h, x, { year: 'numeric', month: '2-digit', day: '2-digit' }),
    n = Date.now() / 1000;
  return k(t) == k(n)
    ? 'Today'
    : k(t) == k(n - 86400)
      ? 'Yesterday'
      : fmt(h, t, { weekday: 'long', day: 'numeric', month: 'long' });
};
export const ago = (h, t) => {
  const m = Math.round((Date.now() / 1000 - t) / 60);
  return m < 1
    ? 'just now'
    : m < 60
      ? m + ' min ago'
      : m < 360
        ? Math.round(m / 60) + ' hr ago'
        : (dayOf(h, t) == 'Today'
            ? ''
            : dayOf(h, t) == 'Yesterday'
              ? 'yesterday '
              : fmt(h, t, { weekday: 'short' }) + ' ') + clock(h, t);
};
export const midnight = (h, back) => {
  const n = Math.floor(Date.now() / 1000),
    p = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: h.config?.time_zone,
        hourCycle: 'h23',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
        .formatToParts(new Date(n * 1000))
        .map((x) => [x.type, +x.value]),
    );
  return n - p.hour * 3600 - p.minute * 60 - p.second - back * 86400;
};
export const span = (s) => {
  const m = Math.round(s / 60);
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
};
