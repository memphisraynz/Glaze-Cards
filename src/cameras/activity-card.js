import { CamBase } from './base.js';
import { Feed } from './feed.js';
import { normCams } from './frigate.js';
import { COL, EN, F, HUE, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
export class Activity extends CamBase {
  setConfig(c) {
    this.cams = normCams(c.cameras);
    if (!this.cams.length) throw new Error('Add a camera');
    this.c = c;
    if (this._iv) this.begin();
  }
  getCardSize() {
    return 10;
  }
  getGridOptions() {
    return { columns: 12, rows: 'auto', min_columns: 6 };
  }
  static getStubConfig(h) {
    return {
      cameras: Object.values(h?.states || {})
        .filter((s) => s.entity_id.startsWith('camera.') && s.attributes.client_id)
        .map((s, i) => ({ entity: s.entity_id, name: s.attributes.friendly_name, color: HUE[i % 5] })),
    };
  }
  static getConfigForm() {
    return form([
      F(
        'cameras',
        {
          object: {
            multiple: true,
            label_field: 'name',
            fields: {
              entity: { label: 'Camera', required: true, selector: EN('camera') },
              name: { label: 'Name', selector: { text: {} } },
              color: { label: 'Colour', selector: { select: { mode: 'dropdown', options: COL } } },
              no_talk: { label: 'Hide the talk button', selector: { boolean: {} } },
            },
          },
        },
        'Cameras',
      ),
    ]);
  }
  begin() {
    const r = document.createElement('div');
    this.m.replaceChildren(r);
    this.feed = new Feed(
      r,
      () => this._h,
      this.cams,
      (v) => this.view(v.c, v),
      true,
    );
    this.feed.draw();
    this.feed.load();
  }
  poll() {
    this.feed.load();
    this.v?.feed.load();
  }
}

register('glaze-activity-card', Activity, { name: 'Glaze camera activity', description: 'Recent visits from Frigate' });
