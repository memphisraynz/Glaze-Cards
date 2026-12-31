import { EN, F, form } from '../shared/editor.js';
import { loadFont } from '../shared/font.js';
import { register } from '../shared/register.js';
import { esc, ic } from '../shared/util.js';
import { active, hide, isWarnings } from './warnings.js';
const CSS = `:host{display:block}:host([hidden]){display:none}button{font:500 14px/20px GlazeOutfit,Outfit,system-ui,sans-serif;height:36px;border:0;border-radius:18px;padding:0 14px 0 10px;display:flex;align-items:center;gap:6px;white-space:nowrap;cursor:pointer;background:#f4694c;color:#1d1430;-webkit-tap-highlight-color:transparent}button.sea{background:#c5b2f3}button.no{opacity:.5}:focus-visible{outline:2px solid var(--primary-text-color,#fff);outline-offset:2px}ha-icon{--mdc-icon-size:18px;display:grid;place-items:center;width:18px;height:18px;line-height:0}`;
export class WarningBadge extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style><button></button>`;
    this.b = this.shadowRoot.querySelector('button');
    this.b.onclick = () =>
      this.dispatchEvent(
        new CustomEvent('ll-custom', {
          bubbles: true,
          composed: true,
          detail: {
            action: 'fire-dom-event',
            glaze_weather: {
              entity: this.c.weather,
              daily: this.c.daily,
              color: this.c.color,
              warnings: this.c.entity,
            },
          },
        }),
      );
  }
  static getStubConfig(h) {
    return { entity: isWarnings(h) };
  }
  static getConfigForm() {
    return form([
      F('entity', EN('sensor'), 'Warnings sensor', 1),
      F('weather', EN('weather'), 'Weather now and hourly, for the pop-up'),
      F('daily', EN('weather'), 'Daily forecast, for the pop-up'),
      F('marine', { boolean: {} }, 'Also show for marine warnings'),
    ]);
  }
  setConfig(c) {
    if (!c.entity) throw new Error('Choose a warnings sensor');
    this.c = c;
    if (this._h) this.draw();
  }
  set hass(h) {
    this._h = h;
    this.draw();
  }
  set preview(v) {
    this._p = v;
    if (this._h) this.draw();
  }
  connectedCallback() {
    loadFont();
    /* warnings run out between updates from the sensor */
    this._t = setInterval(() => this._h && this.draw(), 60000);
  }
  disconnectedCallback() {
    clearInterval(this._t);
  }
  draw() {
    if (!this.c) return;
    const l = active(this._h.states[this.c.entity]).filter((w) => this.c.marine || !w.marine),
      w = l[0],
      n = w ? w.name.replace(/ warning$/i, '') + (l.length > 1 ? ` +${l.length - 1}` : '') : 'No warnings',
      o = ic(w ? w.icon : 'alert') + `<span>${esc(n)}</span>`;
    hide(this, !w && !this._p, 'badge');
    if (o === this.k) return;
    this.k = o;
    this.b.className = w ? (w.marine ? 'sea' : '') : 'no';
    this.b.setAttribute('aria-label', w ? `${l.map((x) => x.name).join(', ')}. Show details` : n);
    this.b.innerHTML = o;
  }
}

register(
  'glaze-warning-badge',
  WarningBadge,
  { name: 'Glaze weather warning', description: 'Appears only while a warning is current. Tap for details' },
  'customBadges',
);
