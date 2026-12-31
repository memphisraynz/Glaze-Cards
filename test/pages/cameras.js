(async () => {
  const o = [],
    W = (ms) => new Promise((r) => setTimeout(r, ms)),
    ck = (n, a) => o.push((a ? 'ok ' : 'FAIL ') + n);
  try {
    customElements.define('ha-camera-stream', class extends HTMLElement {});
    customElements.define('ha-hls-player', class extends HTMLElement {});
    let mode = 'ok',
      gum = 0,
      live = [],
      got = [];
    const ac = new AudioContext();
    navigator.mediaDevices.getUserMedia = async () => {
      gum++;
      await W(60);
      if (mode == 'deny') throw Object.assign(new Error(), { name: 'NotAllowedError' });
      const d = ac.createMediaStreamDestination();
      live.push(d.stream.getAudioTracks()[0]);
      return d.stream;
    };
    window.socks = [];
    window.WebSocket = class {
      constructor(u) {
        this.u = u;
        this.readyState = 0;
        socks.push(this);
        setTimeout(() => {
          this.readyState = 1;
          this.onopen?.();
        }, 20);
      }
      close() {
        this.readyState = 3;
        this.pc?.close();
      }
      async send(x) {
        const m = JSON.parse(x);
        got.push(m.type);
        if (m.type == 'webrtc/offer') {
          if (mode == 'none') return this.onmessage({ data: JSON.stringify({ type: 'error', value: 'x' }) });
          const pc = (this.pc = new RTCPeerConnection());
          pc.onicecandidate = (e) =>
            e.candidate &&
            this.onmessage?.({ data: JSON.stringify({ type: 'webrtc/candidate', value: e.candidate.candidate }) });
          await pc.setRemoteDescription({ type: 'offer', sdp: m.value });
          if (mode == 'inactive') pc.getTransceivers()[0].direction = 'inactive';
          await pc.setLocalDescription(await pc.createAnswer());
          this.onmessage({ data: JSON.stringify({ type: 'webrtc/answer', value: pc.localDescription.sdp }) });
        } else this.pc?.addIceCandidate({ candidate: m.value, sdpMid: '0' }).catch(() => {});
      }
    };
    const ev = {
      id: 'r1',
      camera: 'front_door',
      start_time: Date.now() / 1000 - 600,
      end_time: Date.now() / 1000 - 580,
      data: { objects: ['person'], detections: ['d1'] },
    };
    const H = {
      states: {
        'camera.front_door': {
          entity_id: 'camera.front_door',
          state: 'recording',
          attributes: { camera_name: 'front_door', client_id: 'frigate', friendly_name: 'Front Door' },
        },
      },
      config: {},
      locale: {},
      hassUrl: (p) => 'https://ha.test' + p,
      callWS: async (m) =>
        m.type == 'auth/sign_path'
          ? { path: m.path + (m.path.includes('?') ? '&' : '?') + 'authSig=x' }
          : m.reviewed
            ? []
            : [ev],
    };
    const make = (x) => {
      const e = document.createElement('glaze-camera-card');
      e.setConfig({ entity: 'camera.front_door', name: 'Front Door', color: 'amber', ...x });
      e.hass = H;
      document.body.append(e);
      return e;
    };
    const c = make({}),
      R = c.shadowRoot;
    await W(150);
    const open = async () => {
      R.querySelector('.cam').click();
      await W(150);
    };
    await open();
    const q = (s) => R.querySelector('dialog ' + s),
      B = () => q('.tb button'),
      P = (t) => B().dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, button: 0 })),
      txt = () => q('.tb b').textContent,
      sub = () => q('.tb .s').textContent,
      vid = () => q('ha-camera-stream');
    const u = async (f, ms = 4000) => {
      const e = Date.now() + ms;
      while (Date.now() < e) {
        if (f()) return true;
        await W(20);
      }
      return false;
    };
    await W(500); // let it finish sliding up
    const box = B().getBoundingClientRect();
    ck(
      'bar on screen ' + [innerWidth, innerHeight, Math.round(box.top), Math.round(box.bottom)],
      box.bottom <= innerHeight &&
        box.height == 40 &&
        box.width == 40 &&
        q('.vc').contains(B()) &&
        (innerWidth >= 900 || q('.side').getBoundingClientRect().top >= q('.vc').getBoundingClientRect().bottom),
    );
    ck(
      'controls inside the card',
      [...R.querySelectorAll('.vc button')]
        .filter((e) => e.offsetWidth)
        .every((e) => {
          const r = e.getBoundingClientRect(),
            k = q('.vc').getBoundingClientRect();
          return r.left >= k.left && r.right <= k.right && r.bottom <= k.bottom && e.scrollWidth <= e.clientWidth + 1;
        }),
    );
    ck('says who was last ' + q('.ft2 .s').textContent, /^Person, 10 min ago$/.test(q('.ft2 .s').textContent));
    ck(
      'name once, one slim row',
      innerHeight <= 560
        ? q('.vc h2').offsetHeight > 0 && !q('header').offsetHeight
        : q('header h2').textContent == 'Front Door' && !q('.vc h2').offsetHeight && q('.bar').offsetHeight == 52,
    );
    q('.snd').click();
    ck('sound on', !vid().muted && q('.snd').getAttribute('aria-pressed') == 'true');
    q('.snd').click();
    ck('sound off', vid().muted && q('.snd').getAttribute('aria-pressed') == 'false');
    {
      const cl = innerHeight <= 560 ? '.cl' : 'header [data-c]',
        X = (s) => q(s).getBoundingClientRect(),
        k = X('.bar');
      ck(
        'button places',
        X('.pp').left - k.left < 20 &&
          k.right - X('.fs').right < 20 &&
          X('.snd').left - B().getBoundingClientRect().right == 4 &&
          X('.fs').left - X('.snd').right == 4 &&
          X(cl).bottom < X('.fs').top &&
          X(cl).width > 0,
      );
    }
    if (innerHeight > 560) {
      await W(600); // let it finish sliding up
      const r = q('.pop').getBoundingClientRect();
      ck(
        'a sheet, clear of the top ' + [r.top, r.bottom].map(Math.round),
        r.top >= (innerWidth < 900 ? 56 : 28) && r.bottom <= innerHeight && q('header').offsetHeight > 0,
      );
      q('.veil').click();
      await W(80);
      if (innerWidth < 900) {
        R.querySelector('.cam').click();
        const tops = [];
        for (let i = 0; i < 4; i++) {
          await new Promise(requestAnimationFrame);
          tops.push(Math.round(q('.pop').getBoundingClientRect().top));
        }
        ck('slides from the very bottom ' + tops, tops[0] > innerHeight - 40);
        await W(600);
        q('.veil').click();
      }
      ck('tap outside closes', !R.querySelector('dialog').open);
      await W(80);
      await open();
    }
    ck(
      'icons are named',
      [...R.querySelectorAll('.bar button,.cl')].every((e) => e.title),
    );
    ck('mic untouched until pressed', gum == 0 && socks.length == 0);
    P('pointerdown');
    await W(10);
    ck('asks first', txt() == 'Allow the microphone');
    ck('talks', await u(() => txt() == 'Talking'));
    ck('mic open', live[0].enabled && q('.ft2 .s').textContent == 'Talking');
    ck('their sound off while talking', vid().muted === true);
    ck('signed link', /^ws.*mse.api.ws.src=front_door&authSig=x$/.test(socks[0].u));
    await W(400);
    P('pointerup');
    ck('let go mutes at once', !live[0].enabled && txt() == 'Hold to talk');
    ck('hear the reply', vid().muted === false);
    P('pointerdown');
    ck('second press instant', txt() == 'Talking' && gum == 1);
    P('pointerup');
    ck('tap stays on', txt() == 'Microphone is on' && live[0].enabled && vid().muted === false);
    P('pointerdown');
    P('pointerup');
    ck('tap again off', txt() == 'Hold to talk' && !live[0].enabled);
    B().click();
    ck('keyboard', txt() == 'Microphone is on');
    const X2 = (s) => q(s).getBoundingClientRect();
    q('.side .ev').click();
    await W(80);
    ck('opening a clip stops the mic', live[0].readyState == 'ended' && q('.tb').hidden && socks[0].readyState == 3);
    ck(
      'clip controls',
      !q('.scr').hidden &&
        !q('.live').hidden &&
        /^Person, (today|yesterday) /.test(q('.tag').textContent) &&
        q('header h2').textContent == 'Front Door' &&
        X2('.scr').width > 150 &&
        X2('.live').left > X2('.tag').right &&
        vid() == null &&
        !!q('ha-hls-player'),
    );
    ck(
      'clip pills fit',
      [...R.querySelectorAll('.bar button')].every((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    q('.live').click();
    await W(100);
    ck(
      'back for live',
      !q('.tb').hidden && q('.scr').hidden && q('.live').hidden && q('.vc h2').textContent == 'Front Door' && !!vid(),
    );
    P('pointerdown');
    await u(() => txt() == 'Talking');
    P('pointercancel');
    ck('interrupted hold stops', !live[1].enabled && txt() == 'Hold to talk');
    P('pointerdown');
    q('[data-c]').click();
    await W(80);
    ck('closing stops the mic', live[1].readyState == 'ended' && socks[1].readyState == 3);
    await open();
    P('pointerdown');
    await W(10);
    q('[data-c]').click();
    await W(200);
    ck('closed while asking: mic released', live[2].readyState == 'ended' && socks.length == 2);
    await open();
    P('pointerdown');
    await u(() => txt() == 'Talking');
    socks.at(-1).onclose();
    ck('lost connection', live[3].readyState == 'ended' && /lost/.test(sub()) && txt() == 'Hold to talk');
    P('pointerup');
    for (const [m, re] of [
      ['deny', /blocked/],
      ['none', /can.t play/i],
      ['inactive', /can.t play/i],
    ]) {
      mode = m;
      P('pointerdown');
      ck(
        m,
        (await u(() => re.test(sub()))) &&
          txt() == 'Hold to talk' &&
          re.test(q('.ft2 .s').textContent) &&
          q('.ft2 .s').getBoundingClientRect().height <= 36,
      );
      P('pointerup');
      ck(m + ' stays off', txt() == 'Hold to talk');
    }
    mode = 'ok';
    P('pointerdown');
    await u(() => txt() == 'Talking');
    ck('works after errors', live.at(-1).enabled);
    c.remove();
    ck('leaving the page stops the mic', live.at(-1).readyState == 'ended');
    ck(
      'every mic released',
      live.every((t) => t.readyState == 'ended'),
    );
    const n = make({ no_talk: true });
    await W(80);
    n.shadowRoot.querySelector('.cam').click();
    await W(80);
    ck('can be hidden', n.shadowRoot.querySelector('.tb').hidden);
  } catch (e) {
    o.push('ERR ' + e.stack);
  }
  document.title = 'T:' + o.join(' | ');
})();
