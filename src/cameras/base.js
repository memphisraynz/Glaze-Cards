import { BASE_CSS } from '../shared/styles.js';
import { Feed } from './feed.js';
import { fc, nm, ready, shape, sign, what } from './frigate.js';
import { CCSS } from './styles.js';
import { Talk } from './talk.js';
import { loadFont } from '../shared/font.js';
import { Skin } from '../shared/theme.js';
import { ago, clock, dayOf } from '../shared/time.js';
import { ic } from '../shared/util.js';
export class CamBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML =
      `<style>${BASE_CSS}${CCSS}</style><div class="ph br cm"></div><dialog class="vw"></dialog>`;
    this.d = this.shadowRoot.querySelector('dialog');
    this.m = this.shadowRoot.querySelector('.cm');
    this.d.addEventListener('close', () => {
      this.v?.talk?.gone();
      clearInterval(this.v?.tm);
      this.d.innerHTML = '';
      this.v = null;
    });
  }
  set hass(h) {
    const f = !this._h;
    this._h = h;
    if (Skin.els.has(this)) Skin.paint(h);
    if (f && this.isConnected) this.start();
    this.tick && this.tick();
    if (this.v) {
      if (this.v.live) this.feedStream(this.v.live);
      this.head();
    }
  }
  connectedCallback() {
    loadFont();
    Skin.add(this);
    if (this._h) this.start();
  }
  disconnectedCallback() {
    Skin.del(this);
    clearInterval(this._iv);
    this._iv = 0;
    this.v?.talk?.gone();
    if (this.d.open) this.d.close();
    this.stop && this.stop();
  }
  start() {
    if (this._iv) return;
    this.begin();
    this._iv = setInterval(() => {
      if (!document.hidden) this.poll();
    }, 45000);
  }
  feedStream(el) {
    const s = this._h.states[el.eid];
    el.hass = this._h;
    if (s && el.stateObj !== s) el.stateObj = s;
  }
  async stream(box, id, big) {
    const el0 = (box.dataset.t = String(Math.random()));
    try {
      await ready(id);
    } catch (e) {
      return null;
    }
    if (!box.isConnected || box.dataset.t != el0 || !this._h.states[id]) return null;
    const el = document.createElement('ha-camera-stream');
    el.eid = id;
    el.muted = true;
    el.controls = false;
    el.fitMode = big ? 'contain' : 'cover';
    el.allowExoPlayer = false;
    this.feedStream(el);
    box.append(el);
    return el;
  }
  view(cam, ev) {
    this.d.innerHTML = `<div class="ph br cm"><div class="veil in" data-c="1"></div><div class="pop sheet in"><div class="gr"></div><header><h2></h2><button class="ib" data-c="1" aria-label="Close" title="Close">${ic('chevron-down')}</button></header><div class="main"><section class="vc ${cam.color}"><div class="vid"><div class="pl"></div><span class="tag"><i></i><span></span></span><button class="live" hidden>Live</button><button class="xf" aria-label="Leave full screen">${ic('fullscreen-exit')}</button></div><div class="bar"><button class="pp"></button><div class="scr" hidden><input type="range" min="0" max="1" step="any" value="0" aria-label="Position in the clip"><span class="tm"></span></div><div class="ft2"><h2></h2><span class="s"></span></div><div class="tb" hidden></div><button class="snd"></button><button class="fs" aria-label="Full screen" title="Full screen">${ic('fullscreen')}</button></div><button class="cl" data-c="1" aria-label="Close" title="Close">${ic('close')}</button></section><div class="side"></div></div></div></div>`;
    const q = (s) => this.d.querySelector(s),
      v = (this.v = { cam }),
      box = q('.vid'),
      rg = q('.scr input');
    for (const b of this.d.querySelectorAll('[data-c]')) b.onclick = () => this.d.close();
    q('.live').onclick = () => this.play(null);
    q('.snd').onclick = () => this.sound(!v.snd);
    q('.fs').onclick = async () => {
      const m = this.film();
      try {
        if (!box.requestFullscreen) return m?.webkitEnterFullscreen?.();
        await box.requestFullscreen();
        await screen.orientation?.lock?.('landscape');
      } catch (e) {}
    };
    q('.xf').onclick = () => document.exitFullscreen();
    box.onfullscreenchange = () => {
      if (v.clip) v.clip.controls = this.shadowRoot.fullscreenElement === box;
    };
    q('.pp').onclick = () => {
      const m = this.film();
      if (!m) return;
      if (m.paused) {
        if (v.ev) {
          if (m.ended) m.currentTime = 0;
        } else if (m.seekable.length && !m.srcObject) {
          const a = m.seekable.start(0),
            b = m.seekable.end(m.seekable.length - 1);
          if (isFinite(b)) m.currentTime = Math.max(a, b - 3);
        }
        v.hold = 0;
        m.play().catch(() => {});
      } else {
        v.hold = 1;
        m.pause();
      }
      this.head();
      setTimeout(() => this.v === v && this.time(), 60);
    };
    rg.oninput = () => {
      const m = this.film();
      if (m && isFinite(m.duration)) m.currentTime = rg.value * m.duration;
      this.time();
    };
    shape(this._h, cam.entity).then((r) => {
      if (r && this.v === v) q('.vc').style.setProperty('--ar', r);
    });
    const f = (v.feed = new Feed(
        q('.side'),
        () => this._h,
        [cam],
        (e) => this.play(e),
        false,
      )),
      dr = f.draw.bind(f);
    f.draw = () => {
      dr();
      this.head();
    };
    if (!cam.no_talk && this._h.states[cam.entity]?.attributes.camera_name) {
      v.talk = new Talk(
        q('.tb'),
        () => this._h,
        cam,
        (on) => this.sound(on),
      );
      v.talk.note = () => this.head();
    }
    f.sel = ev?.id;
    f.draw();
    if (!this.d.open) this.d.showModal();
    f.load();
    this.play(ev);
  }
  /* the <video> inside Home Assistant's player */
  film() {
    const w = (r) => {
        for (const e of r.querySelectorAll('*')) {
          if (e.localName == 'video') return e;
          const x = e.shadowRoot && w(e.shadowRoot);
          if (x) return x;
        }
        return null;
      },
      b = this.d.querySelector('.pl');
    return b && w(b);
  }
  sound(on) {
    const v = this.v;
    if (!v) return;
    v.snd = on;
    const l = v.live || v.clip,
      m = this.film(),
      b = this.d.querySelector('.snd');
    if (l) l.muted = !on;
    if (m) m.muted = !on;
    b.innerHTML = ic(on ? 'volume-high' : 'volume-off');
    b.title = 'Sound';
    b.setAttribute('aria-label', 'Sound');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  }
  time() {
    const m = this.film(),
      q = (s) => this.d.querySelector(s),
      p = m && m.readyState > 1 ? m.paused : !!this.v.hold,
      d = m && isFinite(m.duration) ? m.duration : 0,
      b = q('.pp');
    if (b.dataset.p != String(p)) {
      b.dataset.p = p;
      b.innerHTML = ic(p ? 'play' : 'pause');
      b.title = p ? 'Play' : 'Pause';
      b.setAttribute('aria-label', b.title);
    }
    const x = d ? m.currentTime / d : 0,
      r = q('.scr input');
    r.value = x;
    r.style.setProperty('--p', x * 100);
    const t = Math.floor(m?.currentTime || 0);
    q('.tm').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }
  head() {
    const v = this.v,
      h = this._h;
    if (!v) return;
    const q = (s) => this.d.querySelector(s),
      ev = v.ev,
      s = h.states[v.cam.entity],
      off = !s || s.state == 'unavailable',
      l = v.feed?.l,
      put = (e, t) => {
        if (e.textContent != t) e.textContent = t;
      },
      d = ev && dayOf(h, ev.start_time);
    for (const e of this.d.querySelectorAll('h2')) put(e, nm(h, v.cam));
    /* a clip is described on the picture, so its slider gets the whole row */
    put(
      q('.ft2 .s'),
      ev
        ? ''
        : v.talk?.say
          ? v.talk.say
          : this.hot && v.cam === this.cam
            ? 'Someone’s there now'
            : l?.length
              ? what(l[0]) + ', ' + ago(h, l[0].start_time)
              : l
                ? 'Nothing recorded'
                : ' ',
    );
    put(
      q('.tag span'),
      v.bad
        ? 'Clip no longer available'
        : ev
          ? what(ev) + ', ' + (d.length > 9 ? d : d.toLowerCase()) + ' ' + clock(h, ev.start_time)
          : off
            ? 'Offline'
            : v.hold
              ? 'Paused'
              : 'Live',
    );
    q('.vc').classList.toggle('clip', !!ev);
    q('.tag').classList.toggle('off', !!ev || off || !!v.hold);
  }
  async play(ev) {
    const v = this.v,
      h = this._h,
      q = (s) => this.d.querySelector(s),
      box = q('.pl');
    clearInterval(v.tm);
    box.replaceChildren();
    box.style.backgroundImage = '';
    v.live = v.clip = null;
    v.bad = v.hold = 0;
    v.ev = ev;
    if (ev) v.talk?.end();
    q('.tb').hidden = !!ev || !v.talk;
    q('.scr').hidden = !ev;
    q('.live').hidden = !ev;
    this.sound(false);
    this.time();
    v.tm = setInterval(() => this.time(), 250);
    v.feed.sel = ev?.id;
    v.feed.l && v.feed.draw();
    this.head();
    if (!ev) {
      const p = h.states[v.cam.entity]?.attributes.entity_picture;
      if (p) box.style.backgroundImage = `url("${p}")`;
      const el = await this.stream(box, v.cam.entity, true);
      if (this.v === v && !v.ev && el?.isConnected) {
        v.live = el;
        el.muted = !v.snd;
      }
      return;
    }
    box.dataset.t = '';
    try {
      const f = fc(h, v.cam.entity),
        e = ev.end_time || Date.now() / 1000,
        url = await sign(
          h,
          `/api/frigate/${f.inst}/vod/${f.cam}/start/${Math.floor(ev.start_time - 3)}/end/${Math.ceil(e + 3)}/index.m3u8`,
        );
      await ready(v.cam.entity);
      await customElements.whenDefined('ha-hls-player');
      if (this.v !== v || v.ev !== ev) return;
      const el = document.createElement('ha-hls-player');
      Object.assign(el, {
        hass: h,
        url,
        controls: this.shadowRoot.fullscreenElement === q('.vid'),
        muted: !v.snd,
        autoPlay: true,
        playsInline: true,
        fitMode: 'contain',
      });
      box.append(el);
      v.clip = el;
    } catch (x) {
      if (this.v === v && v.ev === ev) {
        v.bad = 1;
        this.head();
      }
    }
  }
}
