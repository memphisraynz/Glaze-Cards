import { COL, EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { WX, cap, deg, esc, ic, num } from '../shared/util.js';
import { Wx } from './base.js';
import { wAt, wi } from './forecast.js';
export class WxNow extends Wx {
  static getStubConfig(h) {
    return { entity: Object.keys(h?.states || {}).find((e) => e.startsWith('weather.')) || '', color: 'sky' };
  }
  static getConfigForm() {
    return form([
      F('entity', EN('weather'), 'Weather now', 1),
      F('daily', EN('weather'), 'Daily forecast from'),
      F('color', { select: { mode: 'dropdown', options: COL } }, 'Colour'),
    ]);
  }
  getCardSize() {
    return 3;
  }
  want() {
    return this.c.daily ? [['daily', this.c.daily]] : [];
  }
  listen() {
    this.m.onclick = (e) => {
      if (e.target.closest('button')) this.info();
    };
  }
  draw() {
    const h = this._h,
      s = h.states[this.c.entity],
      a = s?.attributes || {},
      t = wAt(h, Date.now()).d,
      d = (this.f.daily || []).find((x) => wAt(h, x.datetime).d == t),
      col = COL.some((o) => o.value == this.c.color) ? this.c.color : 'sky',
      x = [];
    if (num(a.humidity)) x.push([Math.round(a.humidity) + '%', 'Humidity']);
    if (num(a.wind_speed))
      x.push([
        Math.round(a.wind_speed) + ' ' + (a.wind_speed_unit || ''),
        'Wind' + (typeof a.wind_bearing == 'string' ? ' ' + a.wind_bearing : ''),
      ]);
    if (num(a.wind_gust_speed)) x.push([Math.round(a.wind_gust_speed) + ' ' + (a.wind_speed_unit || ''), 'Gusts']);
    if (d && num(d.precipitation_probability)) x.push([Math.round(d.precipitation_probability) + '%', 'Rain today']);
    const off = !s || s.state == 'unavailable' || s.state == 'unknown',
      l = off ? '' : num(a.apparent_temperature) ? 'Feels like ' + deg(a.apparent_temperature) : '',
      r = d
        ? [num(d.templow) ? 'Low ' + deg(d.templow) : '', num(d.temperature) ? 'High ' + deg(d.temperature) : '']
            .filter(Boolean)
            .join(', ')
            .replace(', H', ', h')
        : '';
    this.put(
      `<button class="now ${col}"><span class="up"><span class="big" style="flex:none">${off ? '–' : deg(a.temperature)}</span><span><b>${esc(off ? 'Weather offline' : WX[s.state] || cap(s.state))}</b><span class="s">${esc(l)}</span><span class="s">${esc(r)}</span></span>${off ? '' : ic(wi(s.state, a.is_daytime))}</span>${x.length ? `<span class="fx">${x.map(([v, n]) => `<span><b>${esc(v)}</b><span class="s">${esc(n)}</span></span>`).join('')}</span>` : ''}</button>`,
    );
  }
}

register('glaze-weather-card', WxNow, {
  name: 'Glaze weather now',
  description: 'Temperature and conditions right now',
});
