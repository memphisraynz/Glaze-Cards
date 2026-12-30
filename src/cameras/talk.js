import { fc, sign } from './frigate.js';
import { ic } from '../shared/util.js';
/* talk through a camera's speaker: Frigate passes the microphone on over WebRTC. Hold = push to talk, tap = stays on */
export class Talk {
  constructor(bar, get, cam, sound) {
    this.get = get;
    this.cam = cam;
    this.sound = sound;
    this.want = '';
    this.st = '';
    this.err = '';
    bar.innerHTML = `<button><span class="mi">${ic('microphone')}</span><span class="tx"><b></b><span class="s" role="status"></span></span></button>`;
    const b = (this.b = bar.firstChild);
    let t = 0,
      down = false;
    b.addEventListener('pointerdown', (e) => {
      if (e.button || down) return;
      try {
        b.setPointerCapture(e.pointerId);
      } catch (x) {}
      if (this.want) {
        this.set('');
        return;
      }
      down = true;
      t = performance.now();
      this.set('hold');
    });
    const up = (c) => {
      if (!down) return;
      down = false;
      if (this.want) this.set(!c && performance.now() - t < 350 ? 'on' : '');
    };
    b.addEventListener('pointerup', () => up(false));
    b.addEventListener('pointercancel', () => up(true));
    b.addEventListener('lostpointercapture', () => up(true));
    b.addEventListener('click', (e) => {
      if (!e.detail && !e.pointerType) this.set(this.want ? '' : 'on');
    });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    this.vis = () => {
      if (document.hidden && this.st != 'ask') this.end();
    };
    document.addEventListener('visibilitychange', this.vis);
    this.draw();
  }
  set(w) {
    this.want = w;
    clearTimeout(this.idle);
    if (w) {
      this.err = '';
      if (!this.st) this.open();
    } else if (this.st == 'ready') this.idle = setTimeout(() => this.end(), 15000);
    this.apply();
  }
  apply() {
    const on = !!this.want && this.st == 'ready';
    if (this.track) this.track.enabled = on;
    if (on && !this.was) navigator.vibrate?.(25);
    if (on != this.was || (on && this.want != this.ww))
      on ? this.sound(this.want == 'on') : this.was && this.sound(true);
    this.was = on;
    this.ww = this.want;
    this.draw();
  }
  draw() {
    const on = this.was,
      w = this.want,
      c = w && !on,
      T = c
        ? [this.st == 'ask' ? 'Allow the microphone' : 'Connecting…', 'Wait a moment before you speak']
        : on
          ? w == 'on'
            ? ['Microphone is on', 'Tap to turn it off']
            : ['Talking', 'Let go to stop']
          : ['Hold to talk', this.err || 'Or tap to leave the microphone on'];
    this.b.classList.toggle('talking', !!on);
    this.b.setAttribute('aria-pressed', !!on);
    this.b.querySelector('b').textContent = T[0];
    this.b.querySelector('.s').textContent = T[1];
    this.b.title = T[0];
    this.say = w ? T[0] : this.err;
    this.note?.();
  }
  async open() {
    const n = (this.n = (this.n || 0) + 1),
      ok = () => n == this.n,
      fail = (m) => {
        if (!ok()) return;
        this.end();
        this.err = m;
        this.draw();
        setTimeout(() => {
          if (this.err == m) {
            this.err = '';
            this.draw();
          }
        }, 6000);
      };
    if (!navigator.mediaDevices?.getUserMedia) {
      this.st = 'ask';
      return fail('Needs a secure (https) link');
    }
    this.st = 'ask';
    this.draw();
    let ms;
    try {
      ms = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (e) {
      return fail(
        e.name == 'NotFoundError'
          ? 'No microphone found'
          : e.name == 'NotAllowedError'
            ? 'Microphone is blocked'
            : 'Microphone isn’t available',
      );
    }
    if (!ok()) {
      ms.getTracks().forEach((t) => t.stop());
      return;
    }
    this.ms = ms;
    this.track = ms.getAudioTracks()[0];
    this.track.enabled = false;
    this.track.onended = () => fail('Microphone disconnected');
    this.st = 'join';
    this.draw();
    this.to = setTimeout(() => fail('Couldn’t connect. Try again'), 12000);
    try {
      const h = this.get(),
        f = fc(h, this.cam.entity),
        p = await sign(h, `/api/frigate/${f.inst}/mse/api/ws?src=${encodeURIComponent(f.cam)}`);
      if (!ok()) return;
      const pc = (this.pc = new RTCPeerConnection({
          iceServers: [{ urls: 'stun:stun.home-assistant.io:3478' }],
          bundlePolicy: 'max-bundle',
        })),
        tr = pc.addTransceiver(this.track, { direction: 'sendonly', streams: [ms] }),
        ws = (this.ws = new WebSocket(
          new URL(h.hassUrl ? h.hassUrl(p) : p, location.href).href.replace(/^http/, 'ws'),
        )),
        q = [];
      let rd = false,
        sent = false;
      const tell = (type, value) => ws.readyState == 1 && ws.send(JSON.stringify({ type, value })),
        add = (c) => pc.addIceCandidate({ candidate: c, sdpMid: '0' }).catch(() => {}),
        early = [];
      pc.onicecandidate = (e) => {
        if (!e.candidate) return;
        sent ? tell('webrtc/candidate', e.candidate.candidate) : q.push(e.candidate.candidate);
      };
      pc.onconnectionstatechange = () => {
        if (!ok()) return;
        if (pc.connectionState == 'connected') {
          clearTimeout(this.to);
          this.st = 'ready';
          this.set(this.want);
        } else if (pc.connectionState == 'failed')
          fail(this.st == 'ready' ? 'Connection lost. Try again' : 'Couldn’t connect. Try again');
      };
      ws.onopen = async () => {
        try {
          await pc.setLocalDescription(await pc.createOffer());
          tell('webrtc/offer', pc.localDescription.sdp);
          sent = true;
          q.splice(0).forEach((c) => tell('webrtc/candidate', c));
        } catch (e) {
          fail('Couldn’t connect. Try again');
        }
      };
      ws.onmessage = async (e) => {
        if (!ok() || typeof e.data != 'string') return;
        try {
          const m = JSON.parse(e.data);
          if (m.type == 'webrtc/answer') {
            await pc.setRemoteDescription({ type: 'answer', sdp: m.value });
            if (!ok()) return;
            if (!/send/.test(tr.currentDirection || '')) return fail('Can’t play your voice');
            rd = true;
            early.splice(0).forEach(add);
          } else if (m.type == 'webrtc/candidate') rd ? add(m.value) : early.push(m.value);
          else if (m.type == 'error') fail('Can’t play your voice');
        } catch (x) {
          fail('Couldn’t connect. Try again');
        }
      };
      ws.onerror = ws.onclose = () => {
        if (ok()) fail(this.st == 'ready' ? 'Connection lost. Try again' : 'Couldn’t connect. Try again');
      };
    } catch (e) {
      fail('Couldn’t connect. Try again');
    }
  }
  end() {
    this.n = (this.n || 0) + 1;
    clearTimeout(this.to);
    clearTimeout(this.idle);
    this.want = '';
    this.st = '';
    this.ms?.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    this.pc?.close();
    if (this.ws) {
      this.ws.onclose = this.ws.onerror = null;
      this.ws.close();
    }
    this.ms = this.track = this.pc = this.ws = null;
    this.apply();
  }
  gone() {
    this.end();
    document.removeEventListener('visibilitychange', this.vis);
  }
}
