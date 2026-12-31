(async () => {
  const o = [],
    W = (ms) => new Promise((r) => setTimeout(r, ms)),
    ck = (n, a) => o.push((a ? 'ok ' : 'FAIL ') + n);
  try {
    const s = structuredClone(ST),
      els = [],
      h = () => ({
        states: s,
        callService: async (d, sv, data, t) => {
          calls.push([d + '.' + sv, data, t && t.entity_id]);
        },
      });
    const mk = (t, c, w, hh) => {
      const d = document.createElement('div');
      d.style.cssText = `width:${w}px;${hh ? `height:${hh}px` : ''}`;
      document.body.append(d);
      const e = document.createElement(t);
      e.setConfig(Object.freeze({ type: 'custom:' + t, ...c }));
      e.hass = h();
      d.append(e);
      els.push(e);
      return e;
    };
    const R = Object.fromEntries(CFG.rooms.map((r) => [r.id, r])),
      q = (e, x) => e.shadowRoot.querySelector(x),
      k = (e, x) => q(e, x).click();
    const m = mk('glaze-room-card', { ...R.main }, 185, 184),
      l = mk('glaze-room-card', { ...R.living, style: 'stack' }, 377),
      z = mk('glaze-room-card', { ...R.kids, style: 'risers' }, 377),
      g = mk('glaze-more-badge', { gate: CFG.gate, pump: CFG.pump, announce: CFG.announce }, 44, 36),
      n = mk('glaze-room-card', { name: 'New' }, 185, 184),
      big = mk('glaze-room-card', { ...R.living }, 500, 300);
    await W(200);
    k(m, '[data-t^=light]');
    ck('tile light on', calls.at(-1)[0] == 'light.turn_on');
    k(m, '.open');
    ck('tile opens dialog', q(m, 'dialog').open && q(m, 'dialog h2').textContent == 'Main Bedroom');
    k(m, 'dialog [data-f$="|3"]');
    ck('fan 60 in dialog', calls.at(-1)[1].percentage == 60 && q(m, 'dialog').open);
    k(m, 'dialog [data-d$="|1"]');
    await W(600);
    ck('temp sent', calls.at(-1)[0] == 'climate.set_temperature');
    q(m, 'dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    ck('esc closes', !q(m, 'dialog').open);
    k(m, '.open');
    await W(60);
    const pop = q(m, 'dialog .pop');
    s[R.main.light].state = 'on';
    s[R.main.light].last_updated = 99;
    m.hass = h();
    await W(60);
    ck('an update does not cut the slide short', q(m, 'dialog .pop') === pop && pop.getAnimations().length == 1);
    await W(600);
    ck('and shows afterwards', q(m, 'dialog .pop') !== pop && !q(m, 'dialog .pop').getAnimations().length);
    q(m, 'dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    k(l, '.open');
    ck('band opens in place', !!q(l, '.rm .ct') && !q(l, 'dialog').open);
    k(l, '.open');
    ck('band closes', !q(l, '.rm .ct'));
    k(z, '.open');
    ck('riser dialog', q(z, 'dialog').open);
    k(z, 'dialog [data-i]');
    ck('info closes dialog', infos.at(-1) == 'input_datetime.wake_up' && !q(z, 'dialog').open);
    k(g, '[data-o]');
    ck('badge dialog', q(g, 'dialog').open);
    k(g, 'dialog [data-t^=cover]');
    ck('gate toggles', calls.at(-1)[0] == 'cover.toggle');
    q(g, '.txt').value = 'hi';
    q(g, '.txt').dispatchEvent(new Event('input', { bubbles: true }));
    k(g, '[data-say]');
    await W(30);
    ck('announce', calls.at(-1)[2] == 'script.announce' && !q(g, 'dialog').open);
    const lr = mk('glaze-room-card', { ...R.living, light_steps: 5 }, 500, 300);
    await W(30);
    const LI = R.living.light,
      ls = s[LI];
    ls.state = 'off';
    ls.attributes.brightness = null;
    const lk = (n) => k(lr, `.rm [data-l="${LI}|${n}|5"]`),
      push = () => {
        ls.last_updated = Math.random();
        lr.hass = h();
      },
      onl = () => q(lr, '.rm [data-l].on')?.textContent;
    push();
    ck('light off shown', onl() == 'Off' && !q(lr, '.rm input[type=range]'));
    let c0 = calls.length;
    lk(3);
    ck('level 3 = 60%', calls.at(-1)[1].brightness_pct == 60 && onl() == '3');
    ls.state = 'on';
    ls.attributes.brightness = 51;
    push();
    await W(1700);
    ck('asks again when it drops to 1', calls.length == c0 + 2 && calls.at(-1)[1].brightness_pct == 60);
    ls.attributes.brightness = 153;
    push();
    await W(4300);
    ck('shows real 3', onl() == '3' && q(lr, '.s').textContent.includes('light 3'));
    c0 = calls.length;
    lk(5);
    ls.attributes.brightness = 255;
    push();
    await W(1700);
    ck('no repeat when right', calls.length == c0 + 1);
    c0 = calls.length;
    lk(4);
    lk(0);
    ls.state = 'off';
    ls.attributes.brightness = null;
    push();
    await W(1700);
    ck('off stays off', calls.length == c0 + 2 && calls.at(-1)[0] == 'light.turn_off' && onl() == 'Off');
    for (const N of [1, 2, 3, 4, 5]) {
      const pc = N * 20,
        raw = Math.fround(Math.fround(Math.round((255 * pc) / 100) / 255) * 5);
      if (Math.trunc(raw) != N) o.push('FAIL firmware rounding ' + N + ' ' + raw);
    }
    s['person.a'] = {
      entity_id: 'person.a',
      state: 'home',
      last_changed: new Date().toISOString(),
      attributes: { friendly_name: 'Ann' },
    };
    s['person.b'] = {
      entity_id: 'person.b',
      state: 'not_home',
      last_changed: new Date(Date.now() - 864e5).toISOString(),
      attributes: { friendly_name: 'Bob' },
    };
    s['zone.home'] = {
      entity_id: 'zone.home',
      state: '1',
      attributes: { friendly_name: 'Home', persons: ['person.a'] },
    };
    const pa = mk('glaze-person-card', { entity: 'person.a' }, 185, 184),
      pb = mk('glaze-person-card', { entity: 'person.b' }, 185, 184),
      pz = mk('glaze-person-card', { entity: 'zone.home' }, 377);
    await W(30);
    const T = (e) => q(e, '.s').textContent;
    ck('person home ' + T(pa), /^Home since \d/.test(T(pa)));
    ck('person out ' + T(pb), /^Out since yesterday/.test(T(pb)) && q(pb, '.away'));
    ck('zone one', T(pz) == 'Ann is here');
    s['zone.home'].attributes.persons = ['person.a', 'person.b'];
    s['zone.home'].last_updated = 2;
    pz.hass = h();
    ck('zone two', T(pz) == 'Ann and Bob are here');
    s['zone.home'].attributes.persons = [];
    s['zone.home'].last_updated = 3;
    pz.hass = h();
    ck('zone none', T(pz) == 'Nobody here');
    s['person.b'].state = 'School';
    s['person.b'].last_updated = 4;
    pb.hass = h();
    ck('at zone', T(pb).startsWith('At School'));
    k(pa, '.per');
    ck('person info', infos.at(-1) == 'person.a');
    const ot = mk('glaze-outside-card', { gate: CFG.gate, pump: CFG.pump }, 377);
    await W(30);
    const n0 = calls.length;
    k(ot, '.gt');
    k(ot, '.gt');
    ck('outside gate once', calls.length == n0 + 1 && calls.at(-1)[0] == 'cover.toggle' && calls.at(-1)[2] == CFG.gate);
    ck('says opening', q(ot, '.gt').textContent.includes('Opening'));
    s[CFG.gate].state = 'open';
    s[CFG.gate].last_updated = 1;
    ot.hass = h();
    ck('then close gate', q(ot, '.gt').textContent.includes('Close gate'));
    k(ot, '.ib');
    ck('pump only info', infos.at(-1) == CFG.pump && calls.length == n0 + 1);
    s[CFG.gate].state = 'closed';
    for (const [w, hh] of [
      [150, 184],
      [185, 184],
      [320, 72],
      [377, 72],
      [512, 184],
      [512, 72],
    ])
      for (const st of ['closed', 'open', 'unavailable']) {
        s[CFG.gate].state = st;
        const e = mk('glaze-outside-card', { gate: CFG.gate, pump: CFG.pump }, w, hh);
        e.w = w;
        e.h = hh;
        e.draw(1);
        const R0 = e.getBoundingClientRect();
        if (
          [...e.shadowRoot.querySelectorAll('.rm button')].some((b) => {
            const x = b.getBoundingClientRect();
            return x.right > R0.right + 1 || x.bottom > R0.bottom + 1 || b.scrollWidth > b.clientWidth + 1;
          })
        )
          o.push('FAIL outside fit ' + [w, hh, st]);
        e.parentElement.remove();
      }
    s[CFG.gate].state = 'closed';
    ck('new empty room ok', q(n, 'h2').textContent == 'New');
    ck('bigger tile shows all controls', !!q(big, '.rm .ct'));
    for (const st of ['tile', 'stack', 'risers'])
      for (const w of [150, 185, 377, 700, 900, 1400]) {
        if (st != 'tile' && w < 377) continue;
        for (const r of CFG.rooms)
          for (const a of [0, 1]) {
            a ? all(s) : 0;
            const e = mk('glaze-room-card', { ...r, style: st, light_steps: 5 }, w, st == 'tile' ? 184 : 0);
            e.w = w;
            e.draw(1);
            await W(5);
            const c = e.getBoundingClientRect(),
              bad = [...e.shadowRoot.querySelectorAll('.rm button:not(.open)')].filter((b) => {
                const x = b.getBoundingClientRect();
                return (
                  getComputedStyle(b).visibility != 'hidden' &&
                  (x.right > c.right + 1 || x.bottom > c.bottom + 1 || b.scrollWidth > b.clientWidth + 1)
                );
              });
            if (bad.length) o.push('FAIL fit ' + [st, w, r.name, a, bad.map((b) => b.textContent.trim())]);
            e.parentElement.remove();
            for (const k in s) s[k] = structuredClone(ST[k]);
          }
      }
    o.push('fit checked');
  } catch (e) {
    o.push('ERR ' + e.stack);
  }
  document.title = 'T:' + o.join(' | ');
})();
