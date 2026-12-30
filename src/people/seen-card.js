import { Activity } from '../cameras/activity-card.js';
import { CamBase } from '../cameras/base.js';
import { fc, normCams, thumb } from '../cameras/frigate.js';
import { COL, F, HUE, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { clock, dayOf, fmt } from '../shared/time.js';
import { esc } from '../shared/util.js';
export class Seen extends CamBase {
  setConfig(c) {
    this.ppl = (c.people || [])
      .map((x) => (typeof x == 'string' ? { name: x } : x))
      .filter((x) => x && x.name)
      .map((x, i) => ({ ...x, color: COL.some((o) => o.value == x.color) ? x.color : HUE[i % 5] }));
    this.cams = normCams(c.cameras);
    if (!this.ppl.length || !this.cams.length) throw new Error('Add names and cameras');
    this.c = c;
    this.l = null;
    if (this._iv) this.begin();
  }
  getCardSize() {
    return 3;
  }
  getGridOptions() {
    return { columns: 12, rows: 'auto', min_columns: 6 };
  }
  static getStubConfig(h) {
    return { people: [{ name: 'Name' }], cameras: Activity.getStubConfig(h).cameras };
  }
  static getConfigForm() {
    const f = Activity.getConfigForm();
    return form([
      F(
        'people',
        {
          object: {
            multiple: true,
            label_field: 'name',
            fields: {
              name: { label: 'Name, as Frigate knows it', required: true, selector: { text: {} } },
              color: { label: 'Colour', selector: { select: { mode: 'dropdown', options: COL } } },
            },
          },
        },
        'People',
      ),
      ...f.schema,
    ]);
  }
  begin() {
    this.m.onclick = (e) => {
      const b = e.target.closest('[data-n]'),
        v = b && this.l?.[+b.dataset.n];
      if (v) this.view(v.c, v);
    };
    this.draw();
    this.poll();
  }
  async poll() {
    const h = this._h,
      by = {};
    for (const c of this.cams) {
      const f = fc(h, c.entity);
      (by[f.inst] = by[f.inst] || {})[f.cam] = c;
    }
    try {
      const l = await Promise.all(
        this.ppl.map(async (p) => {
          let best = null;
          for (const inst in by) {
            let r = await h.callWS({
              type: 'frigate/events/get',
              instance_id: inst,
              cameras: Object.keys(by[inst]),
              sub_labels: [p.name],
              limit: 1,
            });
            if (typeof r == 'string') r = JSON.parse(r);
            const e = r[0];
            if (e && (!best || e.start_time > best.start_time))
              best = {
                id: e.id,
                camera: e.camera,
                start_time: e.start_time,
                end_time: e.end_time,
                inst,
                c: by[inst][e.camera],
                data: { sub_labels: [p.name], objects: ['person'], detections: [e.id] },
              };
          }
          return best;
        }),
      );
      const s = JSON.stringify(l);
      if (s != this.s || !this.l) {
        this.s = s;
        this.l = l;
        this.err = 0;
        this.draw();
      }
    } catch (e) {
      this.err = 1;
      if (!this.l) this.draw();
    }
    this.v?.feed.load();
  }
  draw() {
    const h = this._h;
    this.m.innerHTML = `<div class="pan"><div class="hdr"><b>Last seen on camera</b></div>${
      this.err && !this.l
        ? '<div class="msg">Can’t reach Frigate right now.</div>'
        : `<div class="seen">${this.ppl
            .map((p, i) => {
              const v = this.l?.[i],
                d = v && dayOf(h, v.start_time);
              return `<button class="${p.color}" data-n="${i}" ${v ? '' : 'disabled'}><span class="ph2">${v ? '' : esc(p.name[0])}</span><b>${esc(p.name)}</b><span class="s">${!this.l ? '…' : !v ? 'Not lately' : esc((d == 'Today' ? '' : d == 'Yesterday' ? 'Yesterday ' : fmt(h, v.start_time, { weekday: 'short', day: 'numeric', month: 'short' }) + ' ') + clock(h, v.start_time))}</span></button>`;
            })
            .join('')}</div>`
    }</div>`;
    this.m.querySelectorAll('[data-n]').forEach((b, i) => {
      const v = this.l?.[i];
      if (v)
        thumb(h, v).then(
          (p) => {
            b.querySelector('.ph2').style.backgroundImage = `url("${p}")`;
          },
          () => {
            b.querySelector('.ph2').textContent = this.ppl[i].name[0];
          },
        );
    });
  }
}

register('glaze-seen-card', Seen, { name: 'Glaze last seen', description: 'When Frigate last recognised each person' });
