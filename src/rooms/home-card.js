import { BASE_CSS } from '../shared/styles.js';
import { loadFont } from '../shared/font.js';
import { register } from '../shared/register.js';
import { WX, cap, esc, ic } from '../shared/util.js';
export class HomeCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.R = {};
    this.opt = {};
    this.open = null;
    this.fresh = 0;
    this.drag = 0;
    this.msg = '';
  }
  setConfig(c) {
    if (!Array.isArray(c.rooms)) throw new Error('rooms is required');
    const K = ['teal', 'amber', 'plum', 'green', 'blue', 'sky'];
    c = {
      ...c,
      rooms: c.rooms.filter(Boolean).map((r, i) => ({
        ...r,
        id: String(r.id || 'room' + i),
        name: r.name || 'Room',
        color: K.includes(r.color) ? r.color : K[i % 5],
        light_steps: r.light_steps > 1 ? Math.min(8, Math.round(r.light_steps)) : 0,
        toggles: (r.toggles || [])
          .filter((t) => t && t.entity)
          .map((t) => ({ ...t, name: t.name || 'Switch', icon: t.icon || 'toggle-switch' })),
      })),
    };
    this.c = c;
    this.L = c.layout || 'popups';
    if (this.L == 'stack' && this.open == null) this.open = undefined;
    this.sig = null;
    if (this._h) this.draw();
  }
  getCardSize() {
    return 12;
  }
  set preview(v) {
    this._pv = v;
    this.fit();
  }
  get preview() {
    return this._pv;
  }
  static getConfigForm() {
    const e = (d) => ({ entity: { filter: { domain: d } } }),
      t = { text: {} },
      o = (label, selector, required) => ({ label, selector, required: !!required }),
      L = {
        layout: 'Layout',
        rooms: 'Rooms (drag to reorder)',
        active_first: 'Move rooms with something on to the top',
        other: 'Weather, gate and pump',
        weather: 'Weather',
        gate: 'Gate',
        pump: 'Pump',
        rain: 'Rainfall today',
      };
    return {
      schema: [
        {
          name: 'rooms',
          selector: {
            object: {
              multiple: true,
              label_field: 'name',
              fields: {
                name: o('Name', t, 1),
                color: o('Colour', {
                  select: {
                    mode: 'dropdown',
                    options: [
                      ['teal', 'Coral'],
                      ['amber', 'Violet'],
                      ['plum', 'Lilac'],
                      ['green', 'Peach'],
                      ['blue', 'Pale lavender'],
                    ].map(([value, label]) => ({ value, label })),
                  },
                }),
                light: o('Light', e('light')),
                fan: o('Fan', e('fan')),
                ac: o('Air con', e('climate')),
                fan_icon: o('Fan icon', { icon: {} }),
                light_icon: o('Light icon', { icon: {} }),
                wake: o('Wake-up time', e('input_datetime')),
                toggles: o('Extra buttons', {
                  object: {
                    multiple: true,
                    label_field: 'name',
                    fields: {
                      name: o('Name', t, 1),
                      entity: o('Device', e(['light', 'switch', 'input_boolean', 'fan']), 1),
                      icon: o('Icon', { icon: {} }),
                      popup_only: o('Only show when the room is open', { boolean: {} }),
                    },
                  },
                }),
              },
            },
          },
        },
        {
          name: 'layout',
          selector: {
            select: {
              mode: 'dropdown',
              options: [
                { value: 'popups', label: 'Glaze (tiles)' },
                { value: 'stack', label: 'Glazed stack' },
                { value: 'risers', label: 'Risers' },
              ],
            },
          },
        },
        { name: 'active_first', selector: { boolean: {} } },
        {
          name: 'other',
          type: 'expandable',
          flatten: true,
          title: L.other,
          schema: [
            { name: 'weather', selector: e('weather') },
            { name: 'gate', selector: e('cover') },
            { name: 'pump', selector: e('switch') },
            { name: 'rain', selector: e('sensor') },
          ],
        },
      ],
      computeLabel: (x) => L[x.name] || x.name,
    };
  }
  set hass(h) {
    this._h = h;
    const s = this.ids()
      .map((i) => {
        const e = h.states[i];
        return e ? e.state + e.last_updated : '-';
      })
      .join();
    if (s === this.sig) return;
    this.sig = s;
    for (const k in this.opt) if (this.opt[k].until < Date.now() || this.opt[k].ok(h.states[k])) delete this.opt[k];
    this.draw();
  }
  ids() {
    if (this._ids && this._idc === this.c) return this._ids;
    const a = [],
      w = (o) => {
        for (const v of Object.values(o))
          typeof v == 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(v) ? a.push(v) : v && typeof v == 'object' && w(v);
      };
    w(this.c);
    this._idc = this.c;
    return (this._ids = a);
  }
  connectedCallback() {
    loadFont().then(() => this.fit());
    this._f = () => this.fit();
    addEventListener('resize', this._f);
    this._ro = new ResizeObserver(this._f);
    if (this.parentElement) this._ro.observe(this.parentElement);
    requestAnimationFrame(this._f);
    this.bind();
  }
  disconnectedCallback() {
    removeEventListener('resize', this._f);
    this._ro && this._ro.disconnect();
    clearTimeout(this._t);
    clearTimeout(this._to);
  }
  fit() {
    if (!this.isConnected || this.shadowRoot.activeElement?.classList.contains('txt')) return;
    const r = this.getBoundingClientRect(),
      H = Math.max(520, Math.floor(innerHeight - Math.max(0, r.top) - (this._pv ? 84 : 0)));
    const D = r.width >= 1000;
    if (H !== this.H || D !== this.D) {
      this.H = H;
      this.D = D;
      this.style.setProperty('--H', H + 'px');
      if (this._h) this.draw();
    }
  }
  /* state */
  e(id) {
    const s = this._h.states[id],
      o = this.opt[id];
    if (!s) return { state: 'unavailable', a: {} };
    return o ? { state: o.state ?? s.state, a: { ...s.attributes, ...o.a } } : { state: s.state, a: s.attributes };
  }
  na(id) {
    return ['unavailable', 'unknown'].includes(this.e(id).state);
  }
  isOn(id) {
    const s = this.e(id).state;
    return !['off', 'unavailable', 'unknown', 'closed', 'idle'].includes(s);
  }
  lv(id) {
    const x = this.e(id);
    return this.isOn(id) ? (x.a.brightness != null ? Math.max(1, Math.round(x.a.brightness / 2.55)) : 100) : 0;
  }
  ll(id, N) {
    const x = this.e(id);
    return this.isOn(id)
      ? x.a.brightness != null
        ? Math.max(1, Math.min(N, Math.round((x.a.brightness / 255) * N)))
        : N
      : 0;
  }
  fs(id) {
    const x = this.e(id);
    return this.isOn(id) ? Math.max(1, Math.min(5, Math.ceil((x.a.percentage ?? 20) / 20))) : 0;
  }
  mode(id) {
    const s = this.e(id).state;
    return s == 'cool'
      ? 'Cooling'
      : s == 'heat'
        ? 'Heating'
        : s == 'dry'
          ? 'Drying'
          : s == 'fan_only'
            ? 'Fan only'
            : s == 'off'
              ? 'Air con off'
              : this.na(id)
                ? 'Unavailable'
                : 'Auto';
  }
  on(r) {
    return this.btns(r)
      .concat((r.toggles || []).filter((t) => t.popup_only).map((t) => ({ e: t.entity })))
      .some((b) => this.isOn(b.e));
  }
  btns(r) {
    const a = [];
    if (r.fan) a.push({ k: 'fan', e: r.fan, n: 'Fan', i: r.fan_icon || 'ceiling-fan' });
    if (r.light) a.push({ k: 'light', e: r.light, n: 'Light', i: r.light_icon || 'lightbulb' });
    if (r.ac) a.push({ k: 'ac', e: r.ac, n: 'Air con', i: 'air-conditioner' });
    for (const t of r.toggles || []) if (!t.popup_only) a.push({ k: 'tg', e: t.entity, n: t.name, i: t.icon });
    return a;
  }
  wake(r) {
    if (!r.wake || this.na(r.wake)) return '';
    const [h, m] = this.e(r.wake).state.split(':');
    return `${+h}:${m}`;
  }
  idle(r) {
    if (r.ac) {
      const t = this.e(r.ac).a.current_temperature;
      if (t != null) return t + '° inside';
    }
    const w = this.wake(r);
    return w ? 'Up at ' + w : 'Off';
  }
  st(r) {
    const a = [];
    if (r.ac && this.isOn(r.ac)) {
      const s = this.e(r.ac).state,
        t = this.e(r.ac).a.temperature;
      a.push(
        this.mode(r.ac) +
          (t == null || s == 'fan_only' || s == 'dry' ? '' : (s == 'cool' || s == 'heat' ? ' to ' : ', ') + t + '°'),
      );
    }
    if (r.light && this.isOn(r.light))
      a.push(
        r.light_steps
          ? 'light ' + this.ll(r.light, r.light_steps)
          : this.e(r.light).a.brightness != null
            ? `light ${this.lv(r.light)}%`
            : 'light on',
      );
    if (r.fan && this.isOn(r.fan)) a.push('fan ' + this.fs(r.fan));
    for (const t of r.toggles || []) if (this.isOn(t.entity)) a.push(t.name + ' on');
    return cap(a.join(', ')) || this.idle(r);
  }
  /* html */
  ib(r, b) {
    const on = this.isOn(b.e);
    return `<button class="ib ${on ? 'on' : ''} ${this.na(b.e) ? 'na' : ''}" data-t="${b.e}" data-m="${b.e}" aria-pressed="${on}" aria-label="${esc(r.name)} ${esc(b.n)}">${ic(b.i)}</button>`;
  }
  bs(r) {
    return `<div class="bs">${this.btns(r)
      .map((b) => this.ib(r, b))
      .join('')}</div>`;
  }
  pm(r) {
    return `<div class="pm"><button class="ib" data-d="${r.ac}|-1" aria-label="Cooler">${ic('minus')}</button><button class="ib" data-d="${r.ac}|1" aria-label="Warmer">${ic('plus')}</button></div>`;
  }
  row(r, k) {
    if (k == 'light' && r.light_steps) {
      const N = r.light_steps,
        v = this.ll(r.light, N);
      return `<div class="rw sg ${this.na(r.light) ? 'na' : ''}">${ic(r.light_icon || 'lightbulb')}${Array.from({ length: N + 1 }, (_, n) => `<button class="${v == n ? 'on' : ''}" data-l="${r.light}|${n}|${N}" data-m="${r.light}" aria-pressed="${v == n}" aria-label="Light ${n || 'off'}">${n || 'Off'}</button>`).join('')}</div>`;
    }
    if (k == 'light') {
      const v = this.lv(r.light);
      return `<div class="rw ${this.na(r.light) ? 'na' : ''}"><div class="f" style="width:${v}%;${v ? '' : 'display:none'}"></div><div class="t"><span class="ic ${v ? 'dk' : ''}">${ic(r.light_icon || 'lightbulb')}</span><span class="nm ${v > 32 ? 'dk' : v ? 'hd0' : ''}">Light</span><em class="${v > 92 ? 'dk' : ''}">${v ? v + '%' : 'Off'}</em></div><input type="range" min="0" max="100" step="5" value="${v}" data-r="${r.light}" aria-label="${esc(r.name)} brightness"></div>`;
    }
    if (k == 'fan') {
      const v = this.fs(r.fan);
      return `<div class="rw sg ${this.na(r.fan) ? 'na' : ''}">${ic(r.fan_icon || 'ceiling-fan')}${[0, 1, 2, 3, 4, 5].map((n) => `<button class="${v == n ? 'on' : ''}" data-f="${r.fan}|${n}" data-m="${r.fan}" aria-pressed="${v == n}" aria-label="Fan ${n || 'off'}">${n || 'Off'}</button>`).join('')}</div>`;
    }
    const t = this.e(r.ac).a.temperature;
    return `<div class="rw ac">${this.ib(r, { e: r.ac, n: 'Air con', i: 'air-conditioner' })}<button class="lab" data-i="${r.ac}" aria-label="Air con modes">${this.mode(r.ac)}</button><button class="ib" data-d="${r.ac}|-1" aria-label="Cooler">${ic('minus')}</button><b>${t == null ? '–' : t + '°'}</b><button class="ib" data-d="${r.ac}|1" aria-label="Warmer">${ic('plus')}</button></div>`;
  }
  ct(r, only, cls = '') {
    const ks = (only || ['light', 'fan', 'ac']).filter((k) => r[k]),
      x = only ? [] : [...(r.toggles || [])],
      w = only ? '' : this.wake(r);
    return `<div class="ct ${cls}">${ks.map((k) => this.row(r, k)).join('')}${x.length || w ? `<div class="tg">${x.map((t) => `<button class="${this.isOn(t.entity) ? 'on' : ''} ${this.na(t.entity) ? 'na' : ''}" data-t="${t.entity}" data-m="${t.entity}" aria-pressed="${this.isOn(t.entity)}">${ic(t.icon)}${esc(t.name)}</button>`).join('')}${w ? `<button data-i="${r.wake}" aria-label="Wake-up time">${ic('alarm')}${w}</button>` : ''}</div>` : ''}</div>`;
  }
  rows(r) {
    return ['light', 'fan', 'ac'].filter((k) => r[k]).length + ((r.toggles || []).length || r.wake ? 1 : 0);
  }
  top() {
    const c = this.c,
      w = this.e(c.weather),
      a = [];
    const ch = (at, i, t) => a.push([at, i, t]),
      b = c.bins || {},
      g = this.e(c.gate);
    if (c.gate && !this.na(c.gate) && g.state != 'closed') ch('data-o="say"', 'gate-open', 'Gate ' + g.state);
    if (c.pump && this.isOn(c.pump)) ch(`data-i="${c.pump}"`, 'water-pump', 'Pump on');
    if (
      c.washer &&
      this.e(c.washer.show).state == 'on' &&
      this.isOn(c.washer.entity) &&
      !/(^|_)off$/.test(this.e(c.washer.entity).state)
    )
      ch(
        `data-i="${c.washer.entity}"`,
        'washing-machine',
        cap(this.e(c.washer.entity).state.replace('device_state_', '').replace(/_/g, ' ')),
      );
    if (b.recycle && this.e(b.recycle).state == 'on') ch(`data-i="${b.recycle}"`, 'recycle', 'Recycling');
    else if (b.garden && this.e(b.garden).state == 'on') ch(`data-i="${b.garden}"`, 'leaf', 'Garden bin');
    if (c.rain && parseFloat(this.e(c.rain).state) > 0)
      ch(`data-i="${c.rain}"`, 'weather-pouring', this.e(c.rain).state + ' mm');
    const t = w.a.temperature,
      few = a.length < 2;
    return `<div class="top"><button class="wx" data-i="${c.weather}"><b>${t == null ? '–' : Math.round(t) + '°'}</b>${few ? `<span class="s">${esc(WX[w.state] || cap(w.state))}</span>` : ''}</button><div class="al">${a.map(([at, i, t], n) => `<button ${at} class="${n ? 'io' : ''}" aria-label="${esc(t)}">${ic(i)}${n ? '' : `<span>${esc(t)}</span>`}</button>`).join('')}<button class="io more" data-o="say" aria-label="Gate, pump and announcements">${ic('dots-horizontal')}</button></div></div>`;
  }
  gp() {
    const g = this.e(this.c.gate),
      p = this.isOn(this.c.pump);
    return `<div class="tg">${this.c.gate ? `<button class="${g.state != 'closed' && !this.na(this.c.gate) ? 'on' : ''}" data-t="${this.c.gate}" data-m="${this.c.gate}">${ic(g.state == 'closed' ? 'gate' : 'gate-open')}Gate ${esc(g.state)}</button>` : ''}${this.c.pump ? `<button class="${p ? 'on' : ''}" data-i="${this.c.pump}">${ic('water-pump')}Pump ${p ? 'on' : 'off'}</button>` : ''}</div>`;
  }
  pop() {
    const o = this.open,
      say = o == 'say';
    if (!o || (this.L == 'stack' && !say)) return '';
    const r = say ? null : this.c.rooms.find((r) => r.id == o);
    if (!say && (!r || this.D)) return '';
    const f = this.fresh ? 'in' : '',
      S = this.c.announce;
    const head = (n, s) =>
      `<div class="gr"></div><header><div><h2>${n}</h2><span class="s">${s}</span></div><button class="ib" data-x="1" aria-label="Close">${ic('chevron-down')}</button></header>`;
    if (!say)
      return `<div class="veil ${f}" data-x="1"></div><div class="pop bright ${r.color} ${this.on(r) ? 'on' : ''} ${f}" role="dialog" aria-label="${esc(r.name)}">${head(esc(r.name), esc(this.st(r)))}${this.ct(r)}</div>`;
    if (!S || !S.message)
      return `<div class="veil ${f}" data-x="1"></div><div class="pop gz clay ${f}" role="dialog" aria-label="Gate and pump">${head('Everything else', 'Gate and pump')}<div class="ct">${this.gp()}</div></div>`;
    const vs = this.e(S.voice),
      v = this.e(S.volume),
      pc = Math.round(v.state * 100);
    return `<div class="veil ${f}" data-x="1"></div><div class="pop gz clay ${f}" role="dialog" aria-label="Gate, pump and announcements">${head('Everything else', 'Gate, pump and announcements')}<div class="ct">${this.gp()}<input class="txt" maxlength="${this.e(S.message).a.max || 100}" value="${esc(this.msg)}" autocomplete="off" enterkeyhint="send" aria-label="Message" placeholder="Say something…"><div class="rw"><div class="f" style="width:${pc}%"></div><div class="t"><span class="ic dk">${ic('volume-high')}</span><span class="nm ${pc > 38 ? 'dk' : 'hd0'}">Volume</span><em class="${pc > 92 ? 'dk' : ''}">${pc}%</em></div><input type="range" min="10" max="100" step="5" value="${pc}" data-v="${S.volume}" aria-label="Volume"></div><div class="tg"><label>${ic('account-voice')}<select data-s="${S.voice}" aria-label="Voice">${(vs.a.options || []).map((x) => `<option value="${esc(x)}" ${x == vs.state ? 'selected' : ''}>${esc(x.replace('en_', ''))}</option>`).join('')}</select></label><button class="on" data-say="1">${ic('send')}Send</button></div></div></div>`;
  }
  popups() {
    return (
      this.top() +
      `<div class="gd">${this.sorted()
        .map((r, i) => {
          const t = r.ac && this.e(r.ac).a.temperature;
          return `<section class="k gz ${r.color} ${this.on(r) ? 'on' : ''} ${i ? '' : 'wide'}"><button class="open" data-o="${r.id}" aria-label="Open ${esc(r.name)}"></button><h2>${esc(r.name)}</h2><span class="s">${esc(this.st(r))}</span>${!i && r.ac && this.isOn(r.ac) && t != null ? `<b class="big">${t}°</b>` : ''}<div class="ft">${this.bs(r)}${!i && r.ac ? this.pm(r) : ''}</div></section>`;
        })
        .join('')}</div>`
    );
  }
  stack() {
    if (this.open === undefined) this.open = (this.c.rooms.find((r) => this.on(r)) || {}).id ?? null;
    if (this.open != 'say') this._lr = this.open;
    const R = this.sorted(),
      o = R.find((r) => r.id == (this.open == 'say' ? this._lr : this.open)),
      av = (this.H || 700) - 62 - 10 - (o ? this.rows(o) * 58 + 8 : 0);
    this.vars = `--h:${Math.max(56, Math.min(150, Math.floor(av / R.length)))}px;--so:${av / R.length < 56 ? 'auto' : 'hidden'}`;
    return (
      this.top() +
      `<div class="st">${R.map((r, i) => {
        const q = r === o;
        return `<section class="sh gz ${r.color} ${this.on(r) ? 'on' : ''} ${i == R.length - 1 ? 'last' : ''}"><button class="open" data-o="${r.id}" aria-label="Open ${esc(r.name)}" aria-expanded="${q}"></button><div class="hd"><div><h2>${esc(r.name)}</h2><span class="s">${esc(this.st(r))}</span></div>${q ? ic('chevron-up') : this.bs(r)}</div>${q ? this.ct(r, null, this.fresh ? 'in' : '') : ''}</section>`;
      }).join('')}</div>`
    );
  }
  wide() {
    const hd = (r) => `<div class="hd"><h2>${esc(r.name)}</h2><span class="s">${esc(this.st(r))}</span></div>`,
      P = this.L == 'popups',
      R = this.sorted();
    return (
      this.top() +
      `<div class="${P ? 'gd' : 'bands'}">${R.map((r) => `<section class="${P ? 'k' : 'sh'} ${r.color}">${hd(r)}${this.ct(r)}</section>`).join('')}</div>`
    );
  }
  sorted() {
    return this.c.active_first ? [...this.c.rooms].sort((a, b) => this.on(b) - this.on(a)) : this.c.rooms;
  }
  risers() {
    const R = this.sorted(),
      n = R.filter((r) => this.on(r)).length,
      H = (this.H || 700) - 62 - 10;
    let hi = 68,
      h = 80,
      left = Math.floor((H - n * (h + 8) - (R.length - n) * hi) / 58);
    if (left < 0) {
      left = 0;
      h = hi = Math.floor(H / R.length);
    } else {
      const need = R.filter((r) => this.on(r)).reduce(
          (t, r) => t + ['light', 'fan', 'ac'].filter((k) => r[k] && this.isOn(r[k])).length,
          0,
        ),
        sp = Math.max(
          0,
          Math.min(44, Math.floor((H - n * (h + 8) - (R.length - n) * hi - 58 * Math.min(left, need)) / R.length)),
        );
      h += sp;
      hi += sp;
    }
    this.vars = `--h:${h}px;--hi:${hi}px`;
    return (
      this.top() +
      `<div class="st">${R.map((r, i) => {
        const L = this.on(r),
          k = L ? ['light', 'fan', 'ac'].filter((k) => r[k] && this.isOn(r[k])).slice(0, left) : [];
        left -= k.length;
        const s = L ? (k.length ? '' : this.st(r)) : this.idle(r);
        return `<section class="sh ${r.color} ${L ? 'live' : 'idle'} ${i == R.length - 1 ? 'last' : ''}"><button class="open" data-o="${r.id}" aria-label="Open ${esc(r.name)}"></button><div class="hd"><div><h2>${esc(r.name)}</h2>${s && s != 'Off' ? `<span class="s">${esc(s)}</span>` : ''}</div>${this.bs(r)}</div>${k.length ? this.ct(r, k) : ''}</section>`;
      }).join('')}</div>`
    );
  }
  draw(force) {
    if (!this._h || !this.c) return;
    if (!force && (this.drag || this.shadowRoot.activeElement?.matches('.txt,select'))) return;
    this.vars = '';
    const b = this.D ? this.wide() : this[this.L] ? this[this.L]() : this.popups(),
      h = b + this.pop(),
      y = this.shadowRoot.querySelector('.st')?.scrollTop || 0;
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}</style><div class="ph br ${this.D ? 'desk w-' : ''}${this.L}" style="${this.vars}">${h}</div>`;
    this.fresh = 0;
    if (y) this.shadowRoot.querySelector('.st').scrollTop = y;
  }
  /* actions */
  call(d, s, data, id) {
    return this._h.callService(d, s, data, id ? { entity_id: id } : undefined);
  }
  set(id, state, a, ok) {
    this.opt[id] = { state, a: a || {}, ok, until: Date.now() + 4000 };
    clearTimeout(this._to);
    this._to = setTimeout(() => {
      for (const k in this.opt) if (this.opt[k].until <= Date.now()) delete this.opt[k];
      this.draw();
    }, 4100);
    this.draw();
  }
  info(id) {
    this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: id } }));
  }
  tap(id) {
    clearTimeout(this._lt);
    if (this.na(id)) return this.info(id);
    const d = id.split('.')[0],
      on = this.isOn(id);
    if (d == 'climate') {
      const K = 'glaze-mode-' + id;
      let m = 'off';
      if (on) {
        try {
          localStorage.setItem(K, this.e(id).state);
        } catch (e) {}
      } else {
        try {
          m = localStorage.getItem(K);
        } catch (e) {
          m = null;
        }
        if (!(this.e(id).a.hvac_modes || []).includes(m) || m == 'off') m = 'cool';
      }
      this.set(id, m, {}, (s) => s?.state == m);
      return this.call('climate', 'set_hvac_mode', { hvac_mode: m }, id);
    }
    if (d == 'cover') return this.call('cover', 'toggle', {}, id);
    const n = on ? 'off' : 'on';
    this.set(id, n, {}, (s) => s?.state == n);
    return this.call(d, 'turn_' + n, {}, id);
  }
  bright(id, v) {
    if (!v) {
      this.set(id, 'off', {}, (s) => s?.state == 'off');
      return this.call('light', 'turn_off', {}, id);
    }
    this.set(
      id,
      'on',
      { brightness: v * 2.55 },
      (s) => s?.state == 'on' && Math.abs(s.attributes.brightness / 2.55 - v) < 2,
    );
    return this.call('light', 'turn_on', { brightness_pct: v }, id);
  }
  /* some fan lights drop back to their lowest level right after switching on, so check once and ask again */
  level(id, n, N) {
    clearTimeout(this._lt);
    if (!n) return this.bright(id, 0);
    const b = Math.round((255 * Math.round((n * 100) / N)) / 100),
      ask = () => this.call('light', 'turn_on', { brightness_pct: Math.round((n * 100) / N) }, id),
      near = (s) =>
        s?.state == 'on' && s.attributes.brightness != null && Math.round((s.attributes.brightness / 255) * N) == n;
    this.set(id, 'on', { brightness: b }, () => false);
    this._lt = setTimeout(() => {
      const s = this._h.states[id];
      if (s?.state == 'on' && !near(s)) ask();
    }, 1500);
    return ask();
  }
  speed(id, n) {
    if (!n) {
      this.set(id, 'off', {}, (s) => s?.state == 'off');
      return this.call('fan', 'turn_off', {}, id);
    }
    this.set(id, 'on', { percentage: n * 20 }, (s) => s?.state == 'on' && s.attributes.percentage == n * 20);
    return this.call('fan', 'set_percentage', { percentage: n * 20 }, id);
  }
  temp(id, n) {
    const x = this.e(id);
    if (this.na(id) || x.a.temperature == null) return;
    const v = Math.max(x.a.min_temp ?? 16, Math.min(x.a.max_temp ?? 30, x.a.temperature + n));
    this.set(id, undefined, { temperature: v }, (s) => s?.attributes.temperature == v);
    clearTimeout(this._t);
    this._t = setTimeout(() => this.call('climate', 'set_temperature', { temperature: v }, id), 500);
  }
  async say() {
    const S = this.c.announce,
      m = this.msg.trim();
    if (!m) return;
    await this.call('input_text', 'set_value', { value: m }, S.message);
    await this.call('script', 'turn_on', {}, S.script);
    this.msg = '';
    this.open = this.L == 'stack' ? this._lr : null;
    this.draw(1);
  }
  bind() {
    if (this._b) return;
    this._b = 1;
    const s = this.shadowRoot;
    let hold,
      held = 0,
      x0,
      y0;
    s.addEventListener('pointerdown', (e) => {
      held = 0;
      clearTimeout(hold);
      x0 = e.clientX;
      y0 = e.clientY;
      if (e.target.type == 'range') this.drag = 1;
      const m = e.target.closest('[data-m]');
      if (m)
        hold = setTimeout(() => {
          held = 1;
          this.hap('medium');
          this.info(m.dataset.m);
        }, 500);
    });
    s.addEventListener('pointermove', (e) => {
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(hold);
    });
    for (const n of ['pointerup', 'pointercancel'])
      s.addEventListener(n, () => {
        clearTimeout(hold);
        if (this.drag)
          setTimeout(() => {
            if (this.drag) {
              this.drag = 0;
              this.draw();
            }
          }, 60);
      });
    s.addEventListener('contextmenu', (e) => {
      if (!e.target.matches('.txt')) e.preventDefault();
    });
    s.addEventListener('click', (e) => {
      if (held) {
        held = 0;
        return;
      }
      const b = e.target.closest('[data-t],[data-d],[data-f],[data-l],[data-i],[data-o],[data-x],[data-say]');
      if (!b) return;
      this.hap('light');
      const d = b.dataset;
      if (d.t) this.tap(d.t);
      else if (d.d) {
        const [i, n] = d.d.split('|');
        this.temp(i, +n);
      } else if (d.f) {
        const [i, n] = d.f.split('|');
        this.speed(i, +n);
      } else if (d.l) {
        const [i, n, N] = d.l.split('|');
        this.level(i, +n, +N);
      } else if (d.i) this.info(d.i);
      else if (d.say) this.say();
      else {
        const n = d.o && d.o != this.open ? d.o : this.open == 'say' && this.L == 'stack' ? this._lr : null;
        this.open = n;
        this.fresh = 1;
        this.draw(1);
      }
    });
    s.addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches('.txt')) {
        this.msg = t.value;
        return;
      }
      if (t.type != 'range') return;
      this.drag = 1;
      const v = +t.value,
        w = t.parentNode,
        q = (c) => w.querySelector(c),
        lim = t.dataset.v ? 38 : 32;
      q('.f').style.display = v ? '' : 'none';
      q('.f').style.width = v + '%';
      q('em').textContent = v ? v + '%' : 'Off';
      q('.nm').classList.toggle('dk', v > lim);
      q('.nm').classList.toggle('hd0', v > 0 && v <= lim);
      q('.ic').classList.toggle('dk', v > 0);
      q('em').classList.toggle('dk', v > 92);
    });
    s.addEventListener('change', (e) => {
      const t = e.target;
      if (t.type == 'range') {
        this.drag = 0;
        const v = +t.value;
        if (t.dataset.r) this.bright(t.dataset.r, v);
        else {
          this.set(t.dataset.v, String(v / 100), {}, (s) => +s?.state == v / 100);
          this.call('input_number', 'set_value', { value: v / 100 }, t.dataset.v);
        }
      } else if (t.dataset.s) {
        this.call('input_select', 'select_option', { option: t.value }, t.dataset.s);
        t.blur();
      }
    });
    s.addEventListener('keydown', (e) => {
      if (e.key == 'Enter' && e.target.matches('.txt')) this.say();
      if (e.key == 'Escape' && this.open) {
        this.open = null;
        this.draw(1);
      }
    });
    s.addEventListener('focusout', (e) => {
      if (e.target.matches('.txt')) setTimeout(() => this.fit(), 300);
    });
  }
  hap(t) {
    this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: t }));
  }
}

register('glaze-home-card', HomeCard, {
  name: 'Glaze Home',
  description: 'Single-screen home dashboard',
  preview: false,
});
