import { RoomBase } from './base.js';
import { COL, EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { esc, ic } from '../shared/util.js';
export class Room extends RoomBase {
  setConfig(c) {
    this.style_ = ['stack', 'risers'].includes(c.style) ? c.style : 'tile';
    super.setConfig({ layout: this.style_ == 'tile' ? 'popups' : this.style_, rooms: [{ ...c, id: 'room' }] });
    if (this.style_ == 'stack' && this.open === undefined) this.open = null;
  }
  getCardSize() {
    return 3;
  }
  getGridOptions() {
    return this.style_ == 'tile'
      ? { columns: 6, rows: 3, min_columns: 6, min_rows: 2 }
      : { columns: 'full', rows: 'auto', min_columns: 12 };
  }
  static getStubConfig() {
    return { name: 'New room', color: 'teal' };
  }
  static getConfigForm() {
    return form([
      F('name', { text: {} }, 'Name', 1),
      F('color', { select: { mode: 'dropdown', options: COL } }, 'Colour'),
      F(
        'style',
        {
          select: {
            mode: 'dropdown',
            options: [
              { value: 'tile', label: 'Tile' },
              { value: 'stack', label: 'Band that opens' },
              { value: 'risers', label: "Band that shows what's on" },
            ],
          },
        },
        'Style',
      ),
      F('light', EN('light'), 'Light'),
      F('light_steps', { number: { min: 0, max: 8, step: 1, mode: 'box' } }, 'Light levels (empty for a slider)'),
      F('fan', EN('fan'), 'Fan'),
      F('ac', EN('climate'), 'Air con'),
      F('wake', EN('input_datetime'), 'Wake-up time'),
      F(
        'toggles',
        {
          object: {
            multiple: true,
            label_field: 'name',
            fields: {
              name: { label: 'Name', required: true, selector: { text: {} } },
              entity: { label: 'Device', required: true, selector: EN(['light', 'switch', 'input_boolean', 'fan']) },
              icon: { label: 'Icon', selector: { icon: {} } },
              popup_only: { label: 'Only show when the room is open', selector: { boolean: {} } },
            },
          },
        },
        'Extra buttons',
      ),
      {
        name: 'icons',
        type: 'expandable',
        flatten: true,
        title: 'Icons',
        schema: [F('light_icon', { icon: {} }, 'Light icon'), F('fan_icon', { icon: {} }, 'Fan icon')],
      },
    ]);
  }
  body() {
    const r = this.c.rooms[0],
      w = this.w || this.offsetWidth || 185,
      h = this.h || this.offsetHeight || 184,
      n = this.rows(r),
      S = this.style_,
      hd = (x = '') =>
        `<div class="hd"><div><h2>${esc(r.name)}</h2><span class="s">${esc(this.st(r))}</span></div>${x}</div>`,
      op = `<button class="open" data-o="room" aria-label="Open ${esc(r.name)}"${S == 'stack' ? ` aria-expanded="${this.open == 'room'}"` : ''}></button>`;
    if (S == 'tile') {
      if (w >= 290 && h >= n * 58 + 84) return `<section class="k ${r.color}">${hd()}${this.ct(r)}</section>`;
      const t = r.ac && this.e(r.ac).a.temperature,
        W = w >= 300;
      return `<section class="k ${r.color} ${w < 176 ? 'nr' : ''} ${h < 140 ? 'sm' : ''}">${op}<h2>${esc(r.name)}</h2><span class="s">${esc(this.st(r))}</span>${W && r.ac && this.isOn(r.ac) && t != null ? `<b class="big">${t}°</b>` : ''}<div class="ft">${this.bs(r)}${W && r.ac ? this.pm(r) : ''}</div></section>`;
    }
    if (w >= 820) return `<section class="sh bd ${w < 1150 ? 'tight' : ''} ${r.color}">${hd()}${this.ct(r)}</section>`;
    if (S == 'stack') {
      const o = this.open == 'room';
      return `<section class="sh ${r.color}">${op}${hd(o ? ic('chevron-up') : this.bs(r))}${o ? this.ct(r, null, this.fresh ? 'in' : '') : ''}</section>`;
    }
    const k = ['light', 'fan', 'ac'].filter((k) => r[k] && this.isOn(r[k]));
    return `<section class="sh ${r.color} ${k.length ? 'live' : ''}">${op}${hd(this.bs(r))}${k.length ? this.ct(r, k) : ''}</section>`;
  }
}

register('glaze-room-card', Room, { name: 'Glaze room', description: 'One room: light, fan, air con and extras' });
