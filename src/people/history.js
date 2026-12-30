export const kind = (v) => (v == 'home' ? 'home' : v == 'not_home' ? 'out' : /\bcar\b/i.test(v) ? 'car' : 'place'),
  place = (v) => (v == 'home' ? 'Home' : v == 'not_home' ? 'Out' : v);
/* history → tidy stretches; a tracker flicking for under 2 minutes is not a trip */
export const stretches = (rows, a, b) => {
  let l = [];
  rows.forEach((x, i) => {
    const s = Math.max(a, x.lu ?? x.lc),
      e = Math.min(b, i + 1 < rows.length ? (rows[i + 1].lu ?? rows[i + 1].lc) : b);
    if (e > s && !['unknown', 'unavailable', ''].includes(x.s)) l.push({ v: x.s, s, e });
  });
  const join = (l) =>
    l.reduce((o, x) => {
      const p = o[o.length - 1];
      if (p && p.v == x.v) p.e = x.e;
      else o.push({ ...x });
      return o;
    }, []);
  l = join(l);
  for (;;) {
    let k = -1;
    l.forEach((x, i) => {
      const n = x.e - x.s;
      if (
        l.length > 1 &&
        n < 120 &&
        !(i == l.length - 1 && b > Date.now() / 1000 - 60) &&
        (k < 0 || n < l[k].e - l[k].s)
      )
        k = i;
    });
    if (k < 0) break;
    if (k) l[k - 1].e = l[k].e;
    else l[1].s = l[0].s;
    l.splice(k, 1);
    l = join(l);
  }
  return l;
};
