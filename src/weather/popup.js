import { BASE_CSS } from '../shared/styles.js';
import { loadFont } from '../shared/font.js';
import { register } from '../shared/register.js';
import { Skin } from '../shared/theme.js';
import { ic } from '../shared/util.js';
/* the weather pop-up: any badge or card whose tap action is fire-dom-event with glaze_weather opens it over the page */
export const WPCSS = `:host{display:contents}dialog{border:0;padding:0;margin:0;background:none;width:100vw;height:100dvh;max-width:none;max-height:none;overflow:hidden;overscroll-behavior:contain}dialog::backdrop{background:none}dialog .ph{height:100%;background:none;color:var(--primary-text-color)}.pop.wxp{background:var(--primary-background-color);padding:10px 8px calc(12px + env(safe-area-inset-bottom,0px));scrollbar-width:none}.wxp .gr{margin-bottom:6px}.wxp header{margin:0 6px 10px 12px}.wxp .ib{background:var(--card-background-color)!important}.wxg{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}.wxg>div{display:grid;gap:8px;align-content:start;min-width:0}
.desk .pop.wxp{width:min(960px,94vw);margin-left:calc(min(960px,94vw)/-2);padding:10px 20px 20px}.desk .wxg{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.desk .wxg>div{gap:14px}.desk .wxp h2{font-size:28px}:focus-visible{outline-color:var(--primary-text-color)}`;
export class WxPop extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }
  connectedCallback() {
    loadFont();
    const c = this.c,
      s = this.shadowRoot;
    s.innerHTML = `<style>${BASE_CSS}${WPCSS}</style><dialog aria-label="Weather"><div class="ph br"><div class="veil in" data-x="1"></div><div class="pop wxp in"><div class="gr"></div><header><h2>Weather</h2><button class="ib" data-x="1" aria-label="Close">${ic('chevron-down')}</button></header><div class="wxg"><div class="l"></div><div class="r"></div></div></div></div></dialog>`;
    this.cards = [
      ['glaze-warnings-card', { entity: c.warnings }, '.l', 'warn'],
      ['glaze-weather-card', { entity: c.entity, daily: c.daily, color: c.color || 'sky' }, '.l', 'now'],
      ['glaze-hours-card', { entity: c.entity }, '.l', 'hours'],
      ['glaze-days-card', { entity: c.daily }, '.r', 'days'],
    ]
      .filter((x) => x[1].entity)
      .map(([t, k, q, n]) => {
        const e = document.createElement(t);
        e.setAttribute('pop', n);
        e.setConfig(k);
        return [e, q];
      });
    this.sync();
    for (const [e, q] of this.cards) s.querySelector(q).append(e);
    s.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) this.remove();
    });
    s.addEventListener('hass-more-info', (e) => {
      e.stopPropagation();
      const d = e.detail;
      this.remove();
      this.ha.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: d }));
    });
    const d = s.querySelector('dialog');
    d.addEventListener('close', () => this.remove());
    this._z = () => s.querySelector('.ph').classList.toggle('desk', innerWidth >= 1000);
    this._z();
    addEventListener('resize', this._z);
    this._n = () => this.remove();
    addEventListener('location-changed', this._n);
    addEventListener('popstate', this._n);
    d.showModal();
    this._t = setInterval(() => this.sync(), 1000);
  }
  disconnectedCallback() {
    clearInterval(this._t);
    removeEventListener('resize', this._z);
    removeEventListener('location-changed', this._n);
    removeEventListener('popstate', this._n);
  }
  sync() {
    const h = this.ha.hass;
    if (!h || h === this._h) return;
    this._h = h;
    for (const [k, v] of Object.entries(Skin.pal(h.themes?.darkMode !== false))) this.style.setProperty(k, v);
    for (const [e] of this.cards) e.hass = h;
  }
}
addEventListener('ll-custom', (e) => {
  const c = e.detail?.glaze_weather,
    ha = document.querySelector('home-assistant');
  if (!c || !ha || document.querySelector('glaze-weather-pop')) return;
  const p = document.createElement('glaze-weather-pop');
  p.c = c;
  p.ha = ha;
  document.body.append(p);
});

register('glaze-weather-pop', WxPop);
