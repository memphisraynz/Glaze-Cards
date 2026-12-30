import { RoomBase } from './base.js';
import { COL, EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { cap, esc, ic } from '../shared/util.js';
export class Outside extends RoomBase {
  setConfig(c) {
    this.style_ = 'tile';
    super.setConfig({ ...c, layout: 'popups', rooms: [] });
  }
  getCardSize() {
    return 2;
  }
  getGridOptions() {
    return { columns: 12, rows: 'auto', min_columns: 6, min_rows: 1 };
  }
  static getStubConfig(h) {
    return {
      name: 'Outside',
      color: 'sky',
      gate: Object.keys(h?.states || {}).find((e) => e.startsWith('cover.')) || '',
    };
  }
  static getConfigForm() {
    return form([
      F('name', { text: {} }, 'Name'),
      F('color', { select: { mode: 'dropdown', options: COL } }, 'Colour'),
      F('gate', EN('cover'), 'Gate'),
      F('pump', EN('switch'), 'Pump'),
    ]);
  }
  /* the gate takes a moment to report back: show what was asked, and ignore a double tap */
  tap(id) {
    if (id !== this.c.gate || this.na(id)) return super.tap(id);
    const n = Date.now();
    if (this.p && n - this.p.t < 3000) return;
    const s = this.e(id).state;
    this.p = { t: n, from: s };
    clearTimeout(this._p);
    this._p = setTimeout(() => {
      this.p = null;
      this.draw();
    }, 15000);
    const q = super.tap(id);
    if (q && q.catch)
      q.catch(() => {
        this.p = null;
        this.draw();
      });
    this.draw();
    return q;
  }
  body() {
    const c = this.c,
      w = this.w || this.offsetWidth || 360,
      h = this.h || this.offsetHeight || 72,
      tall = h >= 118 || w < 300,
      a = [],
      col = ['teal', 'amber', 'plum', 'green', 'blue', 'sky'].includes(c.color) ? c.color : 'sky';
    let b = '';
    if (c.gate) {
      const s = this.e(c.gate).state,
        na = this.na(c.gate);
      if (this.p && s != this.p.from) {
        this.p = null;
        clearTimeout(this._p);
      }
      const mv = s == 'opening' || s == 'closing',
        open = s != 'closed' && !na,
        go = this.p
          ? this.p.from == 'closed'
            ? 'Opening…'
            : 'Closing…'
          : mv
            ? cap(s) + '…'
            : na
              ? 'Gate offline'
              : open
                ? 'Close gate'
                : 'Open gate';
      a.push('Gate ' + (na ? 'offline' : s));
      b += `<button class="gt ${open ? 'on' : ''} ${na ? 'na' : ''}" data-t="${c.gate}" data-m="${c.gate}">${ic(open ? 'gate-open' : 'gate')}${esc(go)}</button>`;
    }
    if (c.pump) {
      const p = this.isOn(c.pump);
      if (p) a.push('pump on');
      b += `<button class="ib ${p ? 'on' : ''} ${this.na(c.pump) ? 'na' : ''}" data-i="${c.pump}" aria-label="Pump ${p ? 'on' : 'off'}">${ic('water-pump')}</button>`;
    }
    return `<section class="out ${col} ${tall ? 'tall' : ''} ${tall && w < 230 ? 'slim' : ''} ${tall && w < 172 ? 'xs' : ''}"><div class="nm2"><h2>${esc(c.name || 'Outside')}</h2><span class="s">${esc(cap(a.join(', ')))}</span></div><div class="row">${b}</div></section>`;
  }
}

register('glaze-outside-card', Outside, { name: 'Glaze outside', description: 'Gate button and pump' });
