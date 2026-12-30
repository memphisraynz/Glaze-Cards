export const wi = (c, day) =>
  !c
    ? ''
    : c == 'exceptional'
      ? 'alert-circle-outline'
      : c == 'partlycloudy'
        ? day === false
          ? 'weather-night-partly-cloudy'
          : 'weather-partly-cloudy'
        : c == 'clear-night' || (c == 'sunny' && day === false)
          ? 'weather-night'
          : 'weather-' + c;
/* the bureau's times come without a zone and are already local; anything else is moved to the home's zone */
export const wAt = (h, s) => {
  if (typeof s == 'string' && !/(Z|[+-]\d\d:?\d\d)$/.test(s)) return { d: s.slice(0, 10), h: +s.slice(11, 13) || 0 };
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: h.config?.time_zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(s))
      .map((x) => [x.type, x.value]),
  );
  return { d: `${p.year}-${p.month}-${p.day}`, h: +p.hour };
};
export const wGap = (a, b) => Math.round((Date.parse(b + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / 864e5);
export const wDay = (h, d, long) => {
  const n = wGap(wAt(h, Date.now()).d, d);
  return n == 0
    ? 'Today'
    : n == 1
      ? 'Tomorrow'
      : new Intl.DateTimeFormat(h.locale?.language || 'en-AU', {
          timeZone: 'UTC',
          weekday: long ? 'long' : 'short',
          ...(long ? { day: 'numeric', month: 'long' } : { day: 'numeric' }),
        }).format(new Date(d + 'T00:00Z'));
};
export const wHr = (h, n) =>
  h.locale?.time_format == '24' ? String(n).padStart(2, '0') + ':00' : (n % 12 || 12) + (n < 12 ? ' am' : ' pm');
