import { len, nm, reviews, thumb, what } from './frigate.js';
import { clock, dayOf } from '../shared/time.js';
import { esc } from '../shared/util.js';
/* a list of visits, used by the activity card and the viewer */
export class Feed {
  constructor(root, get, cams, pick, chips) {
    this.r = root;
    this.get = get;
    this.cams = cams;
    this.pick = pick;
    this.f = 'all';
    this.chips = chips;
    this.n = 12;
    this.l = null;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-q],[data-e],[data-more]');
      if (!b) return;
      if (b.dataset.q) {
        this.f = b.dataset.q;
        this.n = 12;
        this.l = null;
        this.draw();
        this.load();
      } else if (b.dataset.more) {
        this.n += 12;
        this.load();
      } else {
        const v = this.l.find((v) => v.id == b.dataset.e);
        v && this.pick(v);
      }
    });
  }
  async load() {
    const h = this.get();
    if (!h) return;
    const q = (this.q = (this.q || 0) + 1),
      f = this.f,
      cs = f.startsWith('c:') ? this.cams.filter((c) => c.entity == f.slice(2)) : this.cams;
    try {
      const l = await reviews(h, cs, { limit: this.n, ...(f.startsWith('l:') ? { labels: [f.slice(2)] } : {}) });
      if (q != this.q) return;
      this.err = 0;
      const s = JSON.stringify(l.map((v) => [v.id, v.end_time, v.data?.sub_labels]));
      if (this.l && s == this.s) return;
      this.s = s;
      this.l = l;
    } catch (e) {
      if (q != this.q) return;
      this.err = 1;
    }
    this.draw();
  }
  draw() {
    const h = this.get();
    if (!h) return;
    const L = [
        ['all', 'All'],
        ...(this.cams.length > 1 ? this.cams.map((c) => ['c:' + c.entity, nm(h, c)]) : []),
        ['l:person', 'People'],
        ['l:car', 'Cars'],
        ['l:package', 'Packages'],
      ],
      x = this.r.querySelector('.chips')?.scrollLeft || 0;
    let day = '',
      o = this.chips
        ? `<div class="chips" role="group" aria-label="Filter">${L.map(([k, t]) => `<button data-q="${esc(k)}" class="${k == this.f ? 'on' : ''}" aria-pressed="${k == this.f}">${esc(t)}</button>`).join('')}</div>`
        : '';
    if (!this.l) o += `<div class="msg">${this.err ? 'Can’t reach Frigate right now.' : 'Loading…'}</div>`;
    else if (!this.l.length) o += '<div class="msg">Nothing recorded.</div>';
    else {
      for (const v of this.l) {
        const d = dayOf(h, v.start_time);
        if (d != day) {
          o += `<div class="day">${esc(d)}</div>`;
          day = d;
        }
        o += `<button class="ev ${v.c.color} ${this.sel == v.id ? 'on' : ''}" data-e="${esc(v.id)}"><span class="th"></span><span class="tx"><b>${esc(what(v))}</b><span class="s">${esc((this.cams.length > 1 ? nm(h, v.c) + ', ' : '') + clock(h, v.start_time) + ' · ' + len(v))}</span></span>${this.cams.length > 1 ? '<span class="dot"></span>' : ''}</button>`;
      }
      if (this.l.length >= this.n) o += '<button class="moreb" data-more="1">Show older</button>';
    }
    this.r.innerHTML = o;
    const c = this.r.querySelector('.chips');
    if (c) c.scrollLeft = x;
    [...this.r.querySelectorAll('.ev')].forEach((b, i) =>
      thumb(h, this.l[i]).then(
        (p) => {
          b.querySelector('.th').style.backgroundImage = `url("${p}")`;
        },
        () => {},
      ),
    );
  }
}
