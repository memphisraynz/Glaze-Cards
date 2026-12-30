import { CamBase } from '../cameras/base.js';
import { nm } from '../cameras/frigate.js';
import { kind, place, stretches } from './history.js';
import { COL, EN, F, HUE, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { clock, dayOf, midnight, span } from '../shared/time.js';
import { esc, ic } from '../shared/util.js';
export class Day extends CamBase {
  setConfig(c) {
    this.ppl = (c.people || [])
      .map((x) => (typeof x == 'string' ? { entity: x } : x))
      .filter((x) => x && x.entity)
      .map((x, i) => ({ ...x, color: COL.some((o) => o.value == x.color) ? x.color : HUE[i % 5] }));
    if (!this.ppl.length) throw new Error('Add a person');
    this.c = c;
    this.back = 0;
    this.sel = null;
    if (this._iv) this.begin();
  }
  getCardSize() {
    return 4;
  }
  getGridOptions() {
    return { columns: 12, rows: 'auto', min_columns: 6 };
  }
  static getStubConfig(h) {
    return {
      people: Object.keys(h?.states || {})
        .filter((e) => e.startsWith('person.'))
        .map((entity, i) => ({ entity, name: h.states[entity].attributes.friendly_name, color: HUE[i % 5] })),
    };
  }
  static getConfigForm() {
    return form([
      F(
        'people',
        {
          object: {
            multiple: true,
            label_field: 'name',
            fields: {
              entity: { label: 'Person', required: true, selector: EN('person') },
              name: { label: 'Name', selector: { text: {} } },
              color: { label: 'Colour', selector: { select: { mode: 'dropdown', options: COL } } },
            },
          },
        },
        'People',
      ),
    ]);
  }
  begin() {
    this.m.onclick = (e) => {
      const b = e.target.closest('[data-b],[data-g]');
      if (!b || b.disabled) return;
      if (b.dataset.b) {
        this.back = Math.max(0, Math.min(7, this.back + +b.dataset.b));
        this.sel = null;
        this.l = null;
        this.draw();
        this.poll();
      } else {
        this.sel = this.sel == b.dataset.g ? null : b.dataset.g;
        this.draw();
      }
    };
    this.draw();
    this.poll();
  }
  tick() {
    const k = this.ppl.map((x) => this._h.states[x.entity]?.state).join();
    if (this.k !== undefined && k != this.k && !this.back) setTimeout(() => this.isConnected && this.poll(), 1500);
    this.k = k;
  }
  async poll() {
    const h = this._h,
      a = midnight(h, this.back),
      b = Math.min(a + 86400, Date.now() / 1000),
      q = (this.q = (this.q || 0) + 1);
    try {
      const r = await h.callWS({
        type: 'history/history_during_period',
        start_time: new Date(a * 1000).toISOString(),
        end_time: new Date(b * 1000).toISOString(),
        entity_ids: this.ppl.map((x) => x.entity),
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      if (q != this.q) return;
      this.a = a;
      this.l = this.ppl.map((x) => stretches(r[x.entity] || [], a, b));
      this.err = 0;
    } catch (e) {
      if (q != this.q) return;
      this.err = 1;
    }
    this.draw();
  }
  draw() {
    const h = this._h,
      a = this.a ?? midnight(h, this.back),
      t = dayOf(h, midnight(h, this.back) + 43200);
    let o = `<div class="pan"><div class="hdr"><b>${esc(t)}</b><button class="nav" data-b="1" aria-label="Day before" ${this.back >= 7 ? 'disabled' : ''}>${ic('chevron-left')}</button><button class="nav" data-b="-1" aria-label="Day after" ${this.back ? '' : 'disabled'}>${ic('chevron-right')}</button></div>`;
    this.ppl.forEach((x, i) => {
      const l = this.l?.[i],
        s = this.sel && this.sel.startsWith(i + ':') ? l?.[+this.sel.slice(2)] : null;
      let say = this.err && !l ? 'Can’t load this day' : !l ? 'Loading…' : !l.length ? 'No history' : '';
      if (s) say = `${place(s.v)}, ${clock(h, s.s)} to ${Date.now() / 1000 - s.e < 90 ? 'now' : clock(h, s.e)}`;
      else if (l && l.length) {
        const trips = l.filter((x, i) => i && l[i - 1].v == 'home' && x.v != 'home').length,
          at = l.filter((x) => x.v == 'home').reduce((n, x) => n + x.e - x.s, 0);
        say =
          (trips ? trips + (trips > 1 ? ' trips' : ' trip') : at ? 'No trips' : 'Away') +
          (at ? ', home ' + span(at) : '');
      }
      o += `<div class="wh ${x.color}"><div class="l"><span>${esc(nm(h, x))}</span><span class="s">${esc(say)}</span></div><div class="trk">${(
        l || []
      )
        .map((y, j) => {
          const w = (y.e - y.s) / 864,
            k = kind(y.v);
          return `<button class="${k} ${this.sel == i + ':' + j ? 'sel' : ''}" data-g="${i}:${j}" style="left:${((y.s - a) / 864).toFixed(3)}%;width:${w.toFixed(3)}%" aria-label="${esc(nm(h, x) + ' ' + place(y.v) + ' from ' + clock(h, y.s) + ' to ' + clock(h, y.e))}">${w > 7 ? ic(k == 'home' ? 'home' : k == 'car' ? 'car' : k == 'place' ? Object.values(h.states).find((z) => z.entity_id.startsWith('zone.') && z.attributes.friendly_name == y.v)?.attributes.icon || 'map-marker' : 'walk') : ''}</button>`;
        })
        .join('')}</div></div>`;
    });
    this.m.innerHTML =
      o +
      `<div class="axis"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div></div>`;
  }
}

register('glaze-day-card', Day, { name: 'Glaze day', description: 'Where people have been, as a timeline' });
