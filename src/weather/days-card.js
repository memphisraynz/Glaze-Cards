import { EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { WX, deg, esc, ic, num } from '../shared/util.js';
import { Wx } from './base.js';
import { wAt, wDay, wi } from './forecast.js';
export class WxDays extends Wx {
  static getStubConfig(h) {
    return {
      entity:
        Object.keys(h?.states || {}).find(
          (e) => e.startsWith('weather.') && h.states[e].attributes.supported_features & 1,
        ) || '',
    };
  }
  static getConfigForm() {
    return form([F('entity', EN('weather'), 'Daily forecast from', 1)]);
  }
  getCardSize() {
    return 6;
  }
  want() {
    return [['daily', this.c.entity]];
  }
  listen() {
    this.m.onclick = (e) => {
      const b = e.target.closest('[data-g]');
      if (b) dispatchEvent(new CustomEvent('glaze-weather-day', { detail: b.dataset.g }));
    };
  }
  draw() {
    const h = this._h,
      n = wAt(h, Date.now()).d;
    this.got = !!this.f.daily;
    const l = (this.f.daily || [])
        .map((x) => ({ ...x, d: wAt(h, x.datetime).d }))
        .filter((x) => x.d >= n && (num(x.temperature) || x.condition)),
      T = l.flatMap((x) => [x.temperature, x.templow]).filter(num),
      a = Math.min(...T),
      z = Math.max(...T),
      p = (t) => (z == a ? 0 : ((t - a) / (z - a)) * 100);
    this.put(
      `<div class="pan"><div class="hdr"><b>Coming days</b></div>${
        l.length
          ? l
              .map((x) => {
                const r = num(x.precipitation_probability) ? Math.round(x.precipitation_probability) : null,
                  both = num(x.temperature) && num(x.templow),
                  w = wDay(h, x.d);
                return `<button class="dy" data-g="${x.d}" aria-label="${esc(`${wDay(h, x.d, 1)}: ${WX[x.condition] || ''}, ${num(x.templow) ? 'low ' + deg(x.templow) + ', ' : ''}high ${deg(x.temperature)}${r == null ? '' : ', ' + r + '% chance of rain'}. Show the hours`)}"><b>${esc(w)}</b>${x.condition ? ic(wi(x.condition)) : '<span></span>'}<span class="r ${r >= 30 ? 'wet' : ''}">${r == null ? '' : ic('water') + r + '%'}</span><span class="lo">${deg(x.templow)}</span><span class="rg">${both ? `<i style="left:${p(x.templow).toFixed(1)}%;right:${(100 - p(x.temperature)).toFixed(1)}%;min-width:8px"></i>` : ''}</span><span class="hi">${deg(x.temperature)}</span></button>`;
              })
              .join('')
          : this.wait()
      }</div>`,
    );
  }
}

register('glaze-days-card', WxDays, { name: 'Glaze coming days', description: 'Daily forecast' });
