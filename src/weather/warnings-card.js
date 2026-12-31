import { EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { ago } from '../shared/time.js';
import { esc, ic } from '../shared/util.js';
import { Wx } from './base.js';
import { active, hide, isWarnings } from './warnings.js';
const link = (s) =>
  esc(s).replace(
    /https:\/\/[^\s<]*[^\s<.,;)]/g,
    (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.replace(/^https:\/\/(www\.)?/, '')}</a>`,
  );
export class WxWarnings extends Wx {
  constructor() {
    super();
    this.open = new Set();
  }
  static getStubConfig(h) {
    return { entity: isWarnings(h) };
  }
  static getConfigForm() {
    return form([F('entity', EN('sensor'), 'Warnings sensor', 1)]);
  }
  set preview(v) {
    this._p = v;
    if (this._iv) this.draw();
  }
  getCardSize() {
    return 1;
  }
  want() {
    return [];
  }
  listen() {
    this.m.onclick = (e) => {
      const b = e.target.closest('[data-w]');
      if (!b) return;
      const i = b.dataset.w;
      if (!this.open.delete(i)) this.open.add(i);
      this.draw();
      [...this.m.querySelectorAll('[data-w]')].find((x) => x.dataset.w == i)?.focus();
    };
  }
  draw() {
    const h = this._h,
      l = active(h.states[this.c.entity]);
    hide(this, !l.length && !this._p, 'card');
    this.put(
      l.length
        ? `<div class="wns">${l
            .map((w) => {
              const o = this.open.has(w.id),
                s = [w.level, w.issued ? (o ? 'issued ' : '') + ago(h, w.issued) : ''].filter(Boolean).join(', ');
              return `<section class="wn ${o ? 'op ' : ''}${w.marine ? 'sea' : 'teal'}"><button data-w="${esc(w.id)}" aria-expanded="${o}" aria-label="${esc(`${w.name}, ${s}`)}">${ic(w.icon)}<span><b>${esc(o ? w.name : w.name.replace(/ warning$/i, ''))}</b><span class="s">${esc(s[0]?.toUpperCase() + s.slice(1))}</span></span>${o ? ic('chevron-up') : ''}</button>${o ? `<div class="wt">${w.text.map((t) => `<p>${link(t)}</p>`).join('')}${w.url ? `<p><a href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">Full warning</a></p>` : ''}</div>` : ''}</section>`;
            })
            .join('')}</div>`
        : '<div class="pan"><div class="msg">No warnings right now.</div></div>',
    );
  }
}

register('glaze-warnings-card', WxWarnings, {
  name: 'Glaze weather warnings',
  description: 'Current Bureau of Meteorology warnings. Hidden when there are none',
});
