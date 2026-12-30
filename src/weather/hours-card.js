import { EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { deg, esc, ic, num, uniq } from '../shared/util.js';
import { Wx } from './base.js';
import { wAt, wDay, wHr, wi } from './forecast.js';
export class WxHours extends Wx {
  static getStubConfig(h) {
    return {
      entity:
        Object.keys(h?.states || {}).find(
          (e) => e.startsWith('weather.') && h.states[e].attributes.supported_features & 2,
        ) || '',
    };
  }
  static getConfigForm() {
    return form([F('entity', EN('weather'), 'Hourly forecast from', 1)]);
  }
  getCardSize() {
    return 4;
  }
  want() {
    return [['hourly', this.c.entity]];
  }
  listen() {
    this.m.onclick = (e) => {
      const b = e.target.closest('[data-b]');
      if (b && !b.disabled) this.step(+b.dataset.b);
    };
    if (!this._go) {
      this._go = (e) => this.go(e.detail, true);
      addEventListener('glaze-weather-day', this._go);
    }
  }
  stop() {
    super.stop();
    removeEventListener('glaze-weather-day', this._go);
    this._go = null;
  }
  first(d) {
    return this.l.findIndex((x) => x.d == d);
  }
  go(d, show) {
    const i = this.l ? this.first(d) : -1,
      s = this.m.querySelector('.strip');
    if (i < 0 || !s) return;
    s.scrollTo({ left: i * 54, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    if (show) {
      const r = this.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight) this.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }
  step(n) {
    const D = uniq(this.l.map((x) => x.d)),
      i = D.indexOf(this.cur) + n;
    if (D[i]) this.go(D[i]);
  }
  /* the heading names the day under the left edge */
  head() {
    const s = this.m.querySelector('.strip');
    if (!s) return;
    const end = s.scrollLeft + s.clientWidth >= s.scrollWidth - 2 && s.scrollLeft > 0,
      x = end ? this.l.at(-1) : this.l[Math.min(this.l.length - 1, Math.floor((s.scrollLeft + 27) / 54))];
    if (!x) return;
    this.cur = x.d;
    const D = uniq(this.l.map((x) => x.d));
    this.m.querySelector('.hdr b').textContent = wDay(this._h, x.d, 1);
    this.m.querySelector('[data-b="-1"]').disabled = s.scrollLeft < 2;
    this.m.querySelector('[data-b="1"]').disabled = end || x.d == D.at(-1);
  }
  draw() {
    const h = this._h,
      n = wAt(h, Date.now());
    this.got = !!this.f.hourly;
    const l = (this.f.hourly || [])
      .map((x) => ({ ...x, ...wAt(h, x.datetime) }))
      .filter((x) => num(x.temperature) && (x.d > n.d || (x.d == n.d && x.h >= n.h)));
    while (l.length && !l.at(-1).condition) l.pop();
    const st = h.states[this.c.entity]?.attributes.temperature;
    if (l[0] && l[0].d == n.d && l[0].h == n.h && num(st)) l[0].temperature = st;
    this.l = l;
    if (!l.length)
      return void this.put(`<div class="pan hrs"><div class="hdr"><b>Hourly</b></div>${this.wait()}</div>`);
    const T = l.map((x) => +x.temperature),
      lo = Math.min(...T),
      hi = Math.max(...T),
      y = (t) => 24 + (hi == lo ? 20 : ((hi - t) / (hi - lo)) * 42),
      pts = T.map((t, i) => [i * 54 + 27, y(t)]);
    const path =
      'M' +
      pts
        .map((p, i) =>
          i
            ? `C${p[0] - 27},${pts[i - 1][1].toFixed(1)} ${p[0] - 27},${p[1].toFixed(1)} ${p[0]},${p[1].toFixed(1)}`
            : p.join(),
        )
        .join('');
    const o = `<div class="pan hrs"><div class="hdr"><b>Today</b><button class="nav" data-b="-1" aria-label="Day before">${ic('chevron-left')}</button><button class="nav" data-b="1" aria-label="Next day">${ic('chevron-right')}</button></div><div class="strip" tabindex="0" role="group" aria-label="Hourly forecast"><div class="tk"><svg width="${l.length * 54}" height="72" aria-hidden="true"><path d="${path}" fill="none" stroke="var(--temp)" stroke-width="2.5" stroke-linecap="round"/><circle cx="27" cy="${pts[0][1].toFixed(1)}" r="5" fill="var(--temp)"/></svg>${l
      .map((x, i) => {
        const r = num(x.precipitation_probability) ? Math.round(x.precipitation_probability) : null,
          nd = i && l[i - 1].d != x.d,
          w = wDay(h, x.d);
        return `<div class="hr ${nd ? 'nd' : ''}"><span class="t">${i == 0 && x.d == n.d && x.h == n.h ? 'Now' : nd ? esc(w == 'Tomorrow' ? new Intl.DateTimeFormat(h.locale?.language || 'en-AU', { timeZone: 'UTC', weekday: 'short' }).format(new Date(x.d + 'T00:00Z')) : w.split(' ')[0]) : wHr(h, x.h)}</span>${x.condition ? ic(wi(x.condition, x.is_daytime)) : ''}<span class="v" style="top:${(54 + pts[i][1] - 27).toFixed(1)}px">${deg(x.temperature)}</span><span class="p">${r ? `<i style="height:${Math.max(2, r * 0.24).toFixed(1)}px"></i>` : ''}</span><span class="r ${r >= 30 ? 'wet' : ''}">${r == null ? '' : r + '%'}</span></div>`;
      })
      .join('')}</div></div></div>`;
    const old = this.m.querySelector('.strip'),
      at = old && old.scrollLeft > 27 && this.L ? this.L[Math.floor(old.scrollLeft / 54)] : null;
    if (this.put(o)) {
      const s = this.m.querySelector('.strip');
      s.addEventListener('scroll', () => this.head(), { passive: true });
      if (at) {
        const i = l.findIndex((x) => x.d == at.d && x.h == at.h);
        if (i > 0) s.scrollLeft = i * 54;
      }
    }
    this.L = l;
    this.head();
  }
}

register('glaze-hours-card', WxHours, { name: 'Glaze hourly forecast', description: 'Hour by hour, scrolls sideways' });
