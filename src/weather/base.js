import { CamBase } from '../cameras/base.js';
import { WCSS } from './styles.js';
export class Wx extends CamBase {
  constructor() {
    super();
    this.shadowRoot.querySelector('style').append(WCSS);
  }
  setConfig(c) {
    if (!c.entity) throw new Error('Choose a weather entity');
    this.c = c;
    this.f = {};
    this.k = null;
    if (this._iv) {
      this.stop();
      this.begin();
    }
  }
  getGridOptions() {
    return { columns: 12, rows: 'auto', min_columns: 6 };
  }
  info() {
    this.dispatchEvent(
      new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: this.c.entity } }),
    );
  }
  begin() {
    this.subs = {};
    for (const [t, e] of this.want()) this.sub(t, e);
    this.listen && this.listen();
    this.draw();
  }
  sub(t, e) {
    const T = this.subs,
      key = t + e;
    if (T[key]) return;
    const p = (T[key] = this._h.connection.subscribeMessage(
      (m) => {
        if (this.subs !== T) return;
        this.f[t] = m.forecast || [];
        this.err = 0;
        this.draw();
      },
      { type: 'weather/subscribe_forecast', forecast_type: t, entity_id: e },
    ));
    p.catch(() => {
      if (this.subs !== T) return;
      delete T[key];
      this.err = 1;
      this.draw();
    });
  }
  stop() {
    for (const p of Object.values(this.subs || {})) p.then((u) => u()).catch(() => {});
    this.subs = null;
  }
  poll() {
    for (const [t, e] of this.want()) this.sub(t, e);
    this.draw();
  }
  tick() {
    const s = this._h.states[this.c.entity],
      l = this._h.themes?.darkMode;
    if (this._iv && (s !== this._s || l !== this._d)) {
      this._s = s;
      this._d = l;
      this.draw();
    }
  }
  put(o) {
    if (o === this.k) return false;
    this.k = o;
    this.m.classList.toggle('lt', this._h.themes?.darkMode === false);
    this.m.innerHTML = o;
    return true;
  }
  wait() {
    return `<div class="msg">${this.err ? 'Can’t load the forecast right now.' : this.got ? 'No forecast right now.' : 'Loading…'}</div>`;
  }
}
