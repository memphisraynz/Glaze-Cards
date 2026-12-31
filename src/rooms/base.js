import { BASE_CSS } from '../shared/styles.js';
import { HomeCard } from './home-card.js';
import { RCSS } from './styles.js';
import { loadFont } from '../shared/font.js';
import { Skin } from '../shared/theme.js';
/* one card per room, for Sections views */
export class RoomBase extends HomeCard {
  constructor() {
    super();
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}${RCSS}</style><div class="ph br rm"></div><dialog></dialog>`;
    this.shadowRoot.querySelector('dialog').addEventListener('cancel', (e) => {
      e.preventDefault();
      this.open = null;
      this.draw(1);
    });
  }
  set preview(v) {
    this._pv = v;
  }
  get preview() {
    return this._pv;
  }
  connectedCallback() {
    loadFont();
    Skin.add(this);
    this.bind();
    this.w = Math.round(this.offsetWidth);
    this.h = Math.round(this.offsetHeight);
    if (this._h) this.draw();
    this._ro = new ResizeObserver(() => {
      const w = Math.round(this.offsetWidth),
        h = Math.round(this.offsetHeight);
      if (w !== this.w || (h !== this.h && this.style_ == 'tile')) {
        this.w = w;
        this.h = h;
        this.draw();
      }
    });
    this._ro.observe(this);
    this._l = setTimeout(() => this.lap(), 300);
  }
  set hass(h) {
    super.hass = h;
    if (Skin.els.has(this)) Skin.paint(h);
  }
  disconnectedCallback() {
    Skin.del(this);
    clearTimeout(this._lt);
    clearTimeout(this._aw);
    this._ro && this._ro.disconnect();
    clearTimeout(this._t);
    clearTimeout(this._to);
    clearTimeout(this._l);
    const d = this.shadowRoot.querySelector('dialog');
    if (d.open) d.close();
    if (this.style_ != 'stack') this.open = null;
  }
  fit() {}
  info(id) {
    if (this.dlg()) {
      this.open = null;
      this.draw(1);
    }
    super.info(id);
  }
  dlg() {
    return this.shadowRoot.querySelector('dialog').open;
  }
  /* overlap onto the next card only when that is a band too */
  lap() {
    let on = false;
    if (this.style_ == 'stack' || this.style_ == 'risers') {
      let n = this;
      while (
        n &&
        n.localName != 'hui-grid-section' &&
        !(n.classList && n.classList.contains('card') && n.nextElementSibling)
      ) {
        n = n.parentElement || (n.getRootNode() || {}).host;
      }
      const x = n && n.nextElementSibling,
        y = x && (x.localName == 'glaze-room-card' ? x : x.querySelector('glaze-room-card'));
      on = !!(y && y.style_ && y.style_ != 'tile' && !this._pv);
    }
    this.shadowRoot.querySelector('.rm').classList.toggle('lap', on);
  }
  draw(force) {
    if (!this._h || !this.c) return;
    if (!force && (this.drag || this.shadowRoot.activeElement?.matches('.txt,select'))) return;
    const s = this.shadowRoot,
      m = s.querySelector('.rm'),
      d = s.querySelector('dialog');
    /* redrawing would cut the opening slide short, so updates wait for it */
    const left = d.open && !force ? this._up - performance.now() : 0;
    clearTimeout(this._aw);
    if (left > 0) {
      this._aw = setTimeout(() => this.draw(), left);
      return;
    }
    m.innerHTML = this.body();
    const p = this.pop();
    if (p) {
      d.innerHTML = `<div class="ph br ${innerWidth >= 1000 ? 'desk' : ''}">${p}</div>`;
      if (!d.open) {
        d.showModal();
        this._up = performance.now() + 440;
      }
    } else {
      if (d.open) d.close();
      d.innerHTML = '';
    }
    this.fresh = 0;
    clearTimeout(this._l);
    this._l = setTimeout(() => this.lap(), 60);
  }
}
