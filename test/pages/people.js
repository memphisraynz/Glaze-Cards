(async () => {
  const o = [],
    W = (ms) => new Promise((r) => setTimeout(r, ms)),
    ck = (n, a) => o.push((a ? 'ok ' : 'FAIL ') + n);
  try {
    const s = structuredClone(ST),
      now = Date.now() / 1000,
      d0 = new Date();
    d0.setHours(0, 0, 0, 0);
    const a = d0 / 1000,
      q = [];
    s['person.a'] = { entity_id: 'person.a', state: 'home', attributes: { friendly_name: 'Ann' } };
    s['camera.x'] = { entity_id: 'camera.x', state: 'idle', attributes: { client_id: 'frigate', camera_name: 'x' } };
    const L = now - a;
    const hist = [
      { s: 'home', lu: a - 500 },
      { s: 'not_home', lu: a + L * 0.1 },
      { s: 'home', lu: a + L * 0.1 + 30 },
      { s: 'Family Car', lu: a + L * 0.3 },
      { s: 'School', lu: a + L * 0.4 },
      { s: 'home', lu: a + L * 0.6 },
      { s: 'unavailable', lu: a + L * 0.7 },
      { s: 'home', lu: a + L * 0.71 },
      { s: 'not_home', lu: now - 40 },
    ];
    const h = () => ({
      states: s,
      locale: { language: 'en-AU' },
      config: {},
      callWS: async (m) => {
        q.push(m);
        if (m.type.startsWith('history')) return { 'person.a': hist };
        if (m.type == 'auth/sign_path') return { path: m.path };
        if (m.type == 'frigate/events/get')
          return JSON.stringify(
            m.sub_labels[0] == 'Ann' ? [{ id: '1', camera: 'x', start_time: now - 60, end_time: now - 50 }] : [],
          );
        return [];
      },
    });
    const mk = (t, c, w) => {
      const d = document.createElement('div');
      d.style.width = w + 'px';
      document.body.append(d);
      const e = document.createElement(t);
      e.setConfig(Object.freeze(c));
      e.hass = h();
      d.append(e);
      return e;
    };
    const d = mk('glaze-day-card', { people: ['person.a'] }, 377),
      z = mk('glaze-seen-card', { people: [{ name: 'Ann' }, { name: 'Zed' }], cameras: ['camera.x'] }, 377);
    await W(100);
    const Q = (x) => [...d.shadowRoot.querySelectorAll(x)];
    ck(
      'stretches ' +
        Q('.trk button')
          .map((b) => b.className.trim())
          .join('/'),
      Q('.trk button')
        .map((b) => b.className.trim())
        .join('/') ==
        (L > 1500
          ? 'home/car/place/home/out'
          : Q('.trk button')
              .map((b) => b.className.trim())
              .join('/')),
    );
    ck('summary ' + Q('.wh .s')[0].textContent, /2 trips, home/.test(Q('.wh .s')[0].textContent));
    Q('.trk button')[2].click();
    ck('tap says ' + Q('.wh .s')[0].textContent, Q('.wh .s')[0].textContent.startsWith('School, '));
    Q('.trk button')[4].click();
    ck('last is now', Q('.wh .s')[0].textContent.endsWith('to now'));
    ck('no future day', Q('[data-b="-1"]')[0].disabled);
    Q('[data-b="1"]')[0].click();
    await W(60);
    ck(
      'yesterday',
      Q('.hdr b')[0].textContent == 'Yesterday' &&
        Math.abs(new Date(q.filter((m) => m.type.startsWith('history')).at(-1).start_time) / 1000 - (a - 86400)) < 2,
    );
    const B = [...z.shadowRoot.querySelectorAll('[data-n]')];
    ck(
      'seen',
      B[0].querySelector('.ph2').style.backgroundImage.includes('thumbnail/1') &&
        B[1].disabled &&
        B[1].textContent.includes('Not lately'),
    );
  } catch (e) {
    o.push('ERR ' + e.stack.slice(0, 300));
  }
  document.title = 'T:' + o.join(' | ');
})();
