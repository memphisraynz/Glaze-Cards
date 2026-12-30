import { CamBase } from './base.js';
import { nm, normCams, reviews, shape, what } from './frigate.js';
import { COL, EN, F, form } from '../shared/editor.js';
import { register } from '../shared/register.js';
import { ago } from '../shared/time.js';
import { ic } from '../shared/util.js';
export class Cam extends CamBase {
  setConfig(c) {
    if (!c.entity) throw new Error('Choose a camera');
    this.c = c;
    this.cam = normCams([c])[0];
    if (this._iv) {
      this.stop();
      this.begin();
    }
  }
  getCardSize() {
    return 5;
  }
  getGridOptions() {
    return { columns: 12, rows: 'auto', min_columns: 6 };
  }
  static getStubConfig(h) {
    return { entity: Object.keys(h?.states || {}).find((e) => e.startsWith('camera.')) || '', color: 'teal' };
  }
  static getConfigForm() {
    return form([
      F('entity', EN('camera'), 'Camera', 1),
      F('name', { text: {} }, 'Name'),
      F('color', { select: { mode: 'dropdown', options: COL } }, 'Colour'),
      F('person', EN('binary_sensor'), 'Person sensor'),
      F('still', { boolean: {} }, 'Show a still picture instead of live video (saves data)'),
      F('no_talk', { boolean: {} }, 'Hide the talk button'),
    ]);
  }
  begin() {
    this.last = undefined;
    this.m.innerHTML = `<button class="cam ${this.cam.color}"><span class="vid"><span class="tag"><i></i><span></span></span></span><span class="ft2"><span><b></b><span class="s"></span></span><span class="go">${ic('arrow-expand')}</span></span></button>`;
    this.m.firstChild.onclick = () => this.view(this.cam);
    this.pic();
    shape(this._h, this.c.entity);
    if (!this.c.still)
      this.stream(this.m.querySelector('.vid'), this.c.entity).then((e) => {
        this.lv = e;
        this.nov = !e;
        this.tick();
      });
    this.tick();
    this.poll();
  }
  stop() {
    this.lv = null;
    this.m.innerHTML = '';
  }
  pic() {
    const p = this._h.states[this.c.entity]?.attributes.entity_picture;
    if (p) this.m.querySelector('.vid').style.backgroundImage = `url("${p}${this.c.still ? '&t=' + Date.now() : ''}")`;
  }
  async poll() {
    if (this.c.still) this.pic();
    try {
      this.last = (await reviews(this._h, [this.cam], { limit: 1 }))[0] || null;
    } catch (e) {}
    this.tick();
    this.v?.feed.load();
  }
  tick() {
    const b = this.m.firstChild;
    if (!b) return;
    const h = this._h,
      s = h.states[this.c.entity],
      off = !s || s.state == 'unavailable',
      hot = this.c.person && h.states[this.c.person]?.state == 'on',
      q = (x) => b.querySelector(x);
    if (this.lv) this.feedStream(this.lv);
    if (hot !== this.hot && this.hot !== undefined) setTimeout(() => this.isConnected && this.poll(), 4000);
    this.hot = hot;
    b.classList.toggle('hot', !!hot);
    q('.tag').classList.toggle('off', off);
    q('.tag span').textContent = off ? 'Offline' : this.c.still || this.nov ? 'Photo' : 'Live';
    q('b').textContent = nm(h, this.cam);
    q('.ft2 .s').textContent = hot
      ? 'Someone’s there now'
      : this.last
        ? what(this.last) + ', ' + ago(h, this.last.start_time)
        : this.last === null
          ? 'Nothing recorded'
          : ' ';
    b.setAttribute('aria-label', 'Open ' + nm(h, this.cam));
  }
}

register('glaze-camera-card', Cam, { name: 'Glaze camera', description: 'Live camera with its last visitor' });
