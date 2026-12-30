import { RoomBase } from '../rooms/base.js';
import { COL, EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { clock, dayOf, fmt } from '../shared/time.js';
import { esc, ic, words } from '../shared/util.js';
/* a person, or a zone such as Home with the names of whoever is there */
export class Person extends RoomBase {
  setConfig(c) {
    if (!c.entity) throw new Error('Choose a person');
    this.style_ = 'tile';
    super.setConfig({ ...c, layout: 'popups', rooms: [] });
  }
  getCardSize() {
    return 3;
  }
  getGridOptions() {
    return this.c?.entity.startsWith('zone.')
      ? { columns: 12, rows: 'auto', min_columns: 6, min_rows: 1 }
      : { columns: 6, rows: 3, min_columns: 6, min_rows: 1 };
  }
  static getStubConfig(h) {
    return { entity: Object.keys(h?.states || {}).find((e) => e.startsWith('person.')) || '', color: 'amber' };
  }
  static getConfigForm() {
    return form([
      F('entity', EN(['person', 'zone']), 'Person or place', 1),
      F('name', { text: {} }, 'Name'),
      F('color', { select: { mode: 'dropdown', options: COL } }, 'Colour'),
      F('battery', EN('sensor'), 'Phone battery'),
    ]);
  }
  body() {
    const c = this.c,
      x = this.e(c.entity),
      zone = c.entity.startsWith('zone.'),
      h = this.h || this.offsetHeight || 72,
      flat = h < 140,
      col = COL.some((o) => o.value == c.color) ? c.color : 'amber',
      name = c.name || x.a.friendly_name || c.entity;
    let st,
      away = false,
      av;
    if (zone) {
      const n = (x.a.persons || []).map((p) => this.e(p).a.friendly_name || p.split('.')[1]);
      st = n.length ? words(n) + (n.length > 1 ? ' are here' : ' is here') : 'Nobody here';
      av = `<span class="av">${ic(x.a.icon || 'mdi:home')}</span>`;
    } else {
      const v = x.state,
        raw = this._h.states[c.entity],
        since = raw ? Date.parse(raw.last_changed) / 1000 : 0;
      away = v != 'home';
      const w =
        v == 'home'
          ? 'Home'
          : v == 'not_home'
            ? 'Out'
            : this.na(c.entity)
              ? 'Not sure'
              : (/\bcar\b/i.test(v) ? 'In ' : 'At ') + v;
      let t = '';
      if (since && !this.na(c.entity)) {
        const d = dayOf(this._h, since);
        t =
          ' since ' +
          (d == 'Today' ? '' : d == 'Yesterday' ? 'yesterday ' : fmt(this._h, since, { weekday: 'short' }) + ' ') +
          clock(this._h, since);
      }
      st = w + t;
      const p = x.a.entity_picture;
      av = p
        ? `<span class="av" style="background-image:url('${esc(p)}')"></span>`
        : `<span class="av">${esc(name[0] || '?')}</span>`;
    }
    let bt = '';
    if (c.battery && !this.na(c.battery) && !zone) {
      const n = Math.round(+this.e(c.battery).state);
      if (n >= 0)
        bt = `<span class="bt ${n <= 20 ? 'low' : ''}" aria-label="Phone battery ${n}%">${ic(n <= 20 ? 'battery-alert-variant-outline' : 'cellphone')}${n}%</span>`;
    }
    return `<button class="per ${col} ${flat ? 'flat' : ''} ${away ? 'away' : ''}" data-i="${c.entity}">${av}<span class="tx2"><b>${esc(name)}</b><span class="s">${esc(st)}</span></span>${bt}</button>`;
  }
}

register('glaze-person-card', Person, { name: 'Glaze person', description: 'Where someone is, or who is home' });
